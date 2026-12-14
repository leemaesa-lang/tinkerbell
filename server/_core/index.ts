import "dotenv/config";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { consumerPhoneIdentities, consumerProfiles } from "../../drizzle/schema";
import { getDb } from "../db";
import express from "express";
import { createServer } from "http";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { publicPlatformScript } from "./publicConfig";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { mountDevelopmentCors, registerPublicApiRoutes } from "./public-api";
import { selectApiSurface } from "./api-surface";
import { coreAppRouter } from "./core-app-router";
import { initializeMembershipBilling, registerMembershipRoutes } from "../membership";
import { startCouponExpirySettlementWorker } from "../../merchant/server/business/coupon-expiry-worker";
import { registerKmAdminCouponBridgeApi, registerKmAdminCouponBridgeBodyParser } from "./km-admin-coupon-bridge-api";

async function startServer() {
  const app = express();
  const server = createServer(app);
  const nodeEnv = process.env.NODE_ENV;
  const isDevelopment = nodeEnv === "development";
  const apiSurface = await selectApiSurface(nodeEnv, coreAppRouter, {
    loadPreviewRouter: async () => (await import("../routers")).appRouter,
    loadConsumerMockRouter: async () => (await import("../mock/consumer-routes")).consumerMockRouter,
    loadBusinessMockRouter: async () => (await import("../mock/business-rest")).businessMockRestRouter,
    loadPreviewNotificationScheduler: async () =>
      (await import("../mock/notification-scheduler")).startPreviewNotificationScheduler,
  });
  const consumerProductionRouter = nodeEnv === "production"
    || (nodeEnv === "staging" && process.env.TINKERBELL_STAGING_AUTH_ENABLED === "1")
    ? (await import("../../consumer/server/consumer-api")).consumerApiRouter
    : undefined;
  const registeredTrpcProcedurePaths = new Set(Object.keys(apiSurface.apiRouter._def.procedures));

  // Keep wildcard CORS scoped to the development Preview Mock API only.
  mountDevelopmentCors(app, nodeEnv, registeredTrpcProcedurePaths);
  // Keep the service-to-service coupon bridge small even though normal uploads allow larger JSON bodies.
  registerKmAdminCouponBridgeBodyParser(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  registerMembershipRoutes(app);
  registerKmAdminCouponBridgeApi(app, nodeEnv);

  // GET-only HQ monitor proxy; fixed to the two approved public app APIs.
  const proxyHqReadOnlyJson = async (res: import("express").Response, url: string) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const upstream = await fetch(url, { method: "GET", headers: { Accept: "application/json" }, cache: "no-store", redirect: "error", signal: controller.signal });
      const raw = await upstream.text();
      if (Buffer.byteLength(raw) > 1000000) return res.status(502).set("Cache-Control", "no-store").json({ ok: false, httpStatus: 502, error: "upstream_response_too_large" });
      let payload: unknown;
      try { payload = raw ? JSON.parse(raw) : null; } catch { return res.status(502).set("Cache-Control", "no-store").json({ ok: false, httpStatus: 502, error: "upstream_returned_non_json" }); }
      return res.status(upstream.status).set("Cache-Control", "no-store").json({ ok: upstream.ok, httpStatus: upstream.status, ...(upstream.ok ? { payload } : { error: upstream.status === 401 || upstream.status === 403 ? "merchant_auth_required" : "upstream_http_error" }) });
    } catch (error) {
      return res.status(502).set("Cache-Control", "no-store").json({ ok: false, httpStatus: 502, error: error instanceof Error && error.name === "AbortError" ? "upstream_timeout" : "upstream_unreachable" });
    } finally { clearTimeout(timer); }
  };
  app.get("/api/v1/hq-readonly/consumer-coupons", (_req, res) => proxyHqReadOnlyJson(res, "https://tkb.ai.kr/api/v1/consumer/coupons"));
  // Public consumer projection only: approved, currently claimable coupons; no merchant drafts.
  app.get("/api/v1/hq-readonly/merchant-coupons", (_req, res) => proxyHqReadOnlyJson(res, "https://tkb.ai.kr/api/v1/consumer/coupons"));

  // Fail closed: this aggregate remains disabled until protected by HQ admin auth and same-origin checks.
  app.get("/api/v1/hq-readonly/consumer-member-summary", (_req, res) =>
    res.status(404).set("Cache-Control", "no-store").json({ ok: false, error: "hq_member_summary_disabled" })
  );

  registerPublicApiRoutes(app, {
    nodeEnv,
    trpcMiddleware: createExpressMiddleware({ router: apiSurface.apiRouter, createContext }),
    registeredTrpcProcedurePaths,
    publicPlatformScript,
    registerOAuthRoutes,
    mockRoutes: apiSurface.mockRoutes,
    consumerProductionRouter,
  });

  // development mode uses Vite, production mode serves static files
  if (isDevelopment) {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  const host = process.env.HOST?.trim() || "0.0.0.0";
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, host, () => {
    console.log(`Server listening on ${host}:${port}`);
    if (isDevelopment) apiSurface.startPreviewNotificationScheduler?.();
    if (nodeEnv === "production") startCouponExpirySettlementWorker();
    void initializeMembershipBilling().catch(() => {
      console.warn("Membership renewal schedule is not ready; checkout will retry registration.");
    });
  });
}

startServer().catch(error => { console.error(error); process.exit(1); });
