import express from "express";
import { createServer } from "node:http";
import { mountDevelopmentCors } from "../_core/public-api";
import { consumerMockRouter } from "./consumer-routes";
import { startPreviewNotificationScheduler } from "./notification-scheduler";

const PREVIEW_PORT = 3104;
const EXTERNAL_PROVIDER_ENV_KEYS = [
  "PORTONE_STORE_ID",
  "PORTONE_IDENTITY_CHANNEL_KEY",
  "PORTONE_API_SECRET",
  "DANAL_CLIENT_KEY",
  "DANAL_SECRET_KEY",
  "DANAL_MERCHANT_ID",
  "PAYMENT_DATA_ENCRYPTION_KEY",
] as const;

function assertIsolatedPreviewEnvironment(): void {
  if (process.env.NODE_ENV !== "development" || process.env.PORT !== String(PREVIEW_PORT)) {
    throw new Error("Consumer Preview API는 NODE_ENV=development, PORT=3104에서만 실행할 수 있습니다.");
  }
  if (process.env.DATABASE_URL?.trim() || process.env.DRIZZLE_DATABASE_URL?.trim()) {
    throw new Error("Consumer Preview API는 DB 연결값이 비어 있을 때만 실행할 수 있습니다.");
  }
  const configuredProviderKeys = EXTERNAL_PROVIDER_ENV_KEYS.filter(key => process.env[key]?.trim());
  if (configuredProviderKeys.length > 0) {
    throw new Error("Consumer Preview API에서는 SMS·결제 공급자 인증정보를 설정할 수 없습니다.");
  }
}

function startServer(): void {
  assertIsolatedPreviewEnvironment();

  const app = express();
  const server = createServer(app);
  mountDevelopmentCors(app, "development", new Set());
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.json({ status: "ok" });
  });
  app.use("/api/v1", consumerMockRouter);
  app.use("/api", (_req, res) => {
    res.status(404).json({ error: { code: "NOT_FOUND", message: "요청한 Preview API를 찾을 수 없습니다." } });
  });

  server.on("error", error => {
    console.error("Consumer Preview API server failed:", error.message);
    process.exit(1);
  });
  server.listen(PREVIEW_PORT, "0.0.0.0", () => {
    console.log(`Isolated Consumer Preview API listening on 0.0.0.0:${PREVIEW_PORT}`);
    startPreviewNotificationScheduler();
  });
}

startServer();
