import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { TRPCError } from "@trpc/server";
import superjson from "superjson";
import {
  KM_ADMIN_COUPON_BRIDGE_PATH,
  KM_ADMIN_COUPON_BRIDGE_SECRET_ENV,
  KmAdminCouponBridgeNonceStore,
  decodeKmAdminCouponActor,
  isKmAdminCouponBridgeOperation,
  verifyKmAdminCouponBridgeRequest,
  type KmAdminCouponBridgePayload,
} from "../../shared/km-admin-coupon-bridge";
import { adminCouponsRouter } from "../../merchant/server/admin-coupons";
import { couponsRouter } from "../../merchant/server/business/coupons";
import { findAdminBridgeActorByOpenId } from "../../merchant/server/business/access";
import type { TrpcContext as MerchantTrpcContext } from "../../merchant/server/_core/context";

const STAGING_DATABASE_NAME = "tkb_staging";
const STAGING_DATABASE_PORT = "4306";
const STAGING_BUSINESS_HOST = "stage-biz.tkb.ai.kr";
const MAX_BODY_BYTES = 64 * 1024;
const nonceStore = new KmAdminCouponBridgeNonceStore();

type BridgeContext = MerchantTrpcContext & { kmAdminBridgeVerified: true };

function isLoopback(address: string | undefined): boolean {
  return address === "127.0.0.1" || address === "::1" || address === "::ffff:127.0.0.1";
}

function isStagingTarget(): boolean {
  let databaseUrl: URL;
  try {
    databaseUrl = new URL(process.env.DATABASE_URL ?? "");
  } catch {
    return false;
  }
  return process.env.NODE_ENV === "staging"
    && process.env.PORT === "4001"
    && process.env.HOST === "127.0.0.1"
    && process.env.TINKERBELL_STAGING_AUTH_ENABLED === "1"
    && process.env.TINKERBELL_STAGING_DATABASE_NAME === STAGING_DATABASE_NAME
    && databaseUrl.protocol === "mysql:"
    && databaseUrl.hostname === "127.0.0.1"
    && databaseUrl.port === STAGING_DATABASE_PORT
    && databaseUrl.pathname === `/${STAGING_DATABASE_NAME}`;
}

function header(req: Request, name: string): string {
  const value = req.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function bridgePayload(value: unknown): KmAdminCouponBridgePayload | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.operation !== "string" || !isKmAdminCouponBridgeOperation(candidate.operation)) return null;
  if (Object.keys(candidate).some(key => key !== "operation" && key !== "input")) return null;
  if (candidate.operation.endsWith(".list") && candidate.input !== undefined) return null;
  if (!candidate.operation.endsWith(".list") && candidate.input === undefined) return null;
  return candidate as KmAdminCouponBridgePayload;
}

function makeScopedRequest(req: Request): Request {
  const scoped = Object.create(req) as Request;
  const headers: Record<string, string | string[] | undefined> = {
    ...req.headers,
    host: STAGING_BUSINESS_HOST,
    origin: `https://${STAGING_BUSINESS_HOST}`,
    "x-forwarded-host": STAGING_BUSINESS_HOST,
    "x-forwarded-proto": "https",
    "sec-fetch-site": "same-origin",
  };
  Object.defineProperty(scoped, "headers", { configurable: true, value: headers });
  Object.defineProperty(scoped, "get", {
    configurable: true,
    value: (name: string) => {
      const item = headers[name.toLowerCase()];
      return Array.isArray(item) ? item[0] : item;
    },
  });
  return scoped;
}

function statusFor(code: string): number {
  switch (code) {
    case "BAD_REQUEST":
    case "PARSE_ERROR": return 400;
    case "UNAUTHORIZED": return 401;
    case "FORBIDDEN": return 403;
    case "NOT_FOUND": return 404;
    case "CONFLICT": return 409;
    case "PRECONDITION_FAILED": return 412;
    case "TOO_MANY_REQUESTS": return 429;
    case "SERVICE_UNAVAILABLE": return 503;
    default: return 500;
  }
}

function errorResponse(res: Response, status: number, code: string, message: string): void {
  res.setHeader("Cache-Control", "no-store, private, max-age=0");
  res.status(status).json({ error: { code, message } });
}

async function invokeExistingCouponProcedure(payload: KmAdminCouponBridgePayload, ctx: BridgeContext): Promise<unknown> {
  if (payload.operation.startsWith("adminCoupons.")) {
    const caller = adminCouponsRouter.createCaller(ctx);
    if (payload.operation === "adminCoupons.list") return caller.list();
    if (payload.operation === "adminCoupons.storeOptions") {
      return caller.storeOptions(payload.input as Parameters<typeof caller.storeOptions>[0]);
    }
    if (payload.operation === "adminCoupons.setCouponStatus") {
      return caller.setCouponStatus(payload.input as Parameters<typeof caller.setCouponStatus>[0]);
    }
  }

  const caller = couponsRouter.createCaller(ctx);
  if (payload.operation === "business.coupons.create") {
    return caller.create(payload.input as Parameters<typeof caller.create>[0]);
  }
  if (payload.operation === "business.coupons.updateDraft") {
    return caller.updateDraft(payload.input as Parameters<typeof caller.updateDraft>[0]);
  }
  if (payload.operation === "business.coupons.setStatus") {
    return caller.setStatus(payload.input as Parameters<typeof caller.setStatus>[0]);
  }
  throw new TRPCError({ code: "NOT_FOUND", message: "요청한 쿠폰 작업을 찾을 수 없습니다." });
}

export function registerKmAdminCouponBridgeBodyParser(app: Express): void {
  app.use(KM_ADMIN_COUPON_BRIDGE_PATH, express.json({ limit: "64kb" }));
  app.use(KM_ADMIN_COUPON_BRIDGE_PATH, (error: unknown, _req: Request, res: Response, next: NextFunction) => {
    const status = error && typeof error === "object" && "status" in error ? error.status : undefined;
    if (status === 413 || status === 400) {
      res.setHeader("Cache-Control", "no-store, private, max-age=0");
      res.status(status).json({ error: {
        code: status === 413 ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST",
        message: status === 413 ? "요청 크기가 너무 큽니다." : "요청 형식이 올바르지 않습니다.",
      } });
      return;
    }
    next(error);
  });
}

export function registerKmAdminCouponBridgeApi(app: Express, nodeEnv: string | undefined): void {
  if (nodeEnv !== "staging" || process.env.TINKERBELL_STAGING_AUTH_ENABLED !== "1") return;

  app.post(KM_ADMIN_COUPON_BRIDGE_PATH, async (req, res) => {
    res.setHeader("Cache-Control", "no-store, private, max-age=0");
    res.setHeader("Pragma", "no-cache");

    if (!isStagingTarget() || !isLoopback(req.socket.remoteAddress)) {
      errorResponse(res, 404, "NOT_FOUND", "Not Found");
      return;
    }

    const secret = process.env[KM_ADMIN_COUPON_BRIDGE_SECRET_ENV] ?? "";
    const payload = bridgePayload(req.body);
    const serializedLength = (() => {
      try { return Buffer.byteLength(JSON.stringify(req.body), "utf8"); } catch { return MAX_BODY_BYTES + 1; }
    })();
    if (!payload || serializedLength > MAX_BODY_BYTES) {
      errorResponse(res, 400, "BAD_REQUEST", "요청 형식이 올바르지 않습니다.");
      return;
    }

    const headers = {
      actorOpenId: decodeKmAdminCouponActor(header(req, "x-tinkerbell-km-admin-id")) ?? "",
      timestamp: header(req, "x-tinkerbell-km-admin-ts"),
      nonce: header(req, "x-tinkerbell-km-admin-nonce"),
      signature: header(req, "x-tinkerbell-km-admin-signature"),
    };
    const verified = verifyKmAdminCouponBridgeRequest({
      secret,
      method: req.method,
      path: req.path,
      body: payload,
      headers,
      nonceStore,
    });
    if (!verified) {
      errorResponse(res, 401, "UNAUTHORIZED", "관리자 위임 인증을 확인할 수 없습니다.");
      return;
    }

    try {
      const actor = await findAdminBridgeActorByOpenId(headers.actorOpenId);
      if (!actor) {
        errorResponse(res, 403, "FORBIDDEN", "관리자 권한이 확인되지 않습니다.");
        return;
      }

      const ctx = {
        req: makeScopedRequest(req),
        res,
        user: actor,
        kmAdminBridgeVerified: true,
      } as BridgeContext;
      const result = await invokeExistingCouponProcedure(payload, ctx);
      res.status(200).json({ result: superjson.stringify(result) });
    } catch (error) {
      if (error instanceof TRPCError) {
        errorResponse(res, statusFor(error.code), error.code, error.message);
        return;
      }
      errorResponse(res, 500, "INTERNAL_SERVER_ERROR", "쿠폰 요청을 처리하지 못했습니다.");
    }
  });
}
