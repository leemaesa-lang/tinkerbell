import { jsxLocPlugin } from "@builder.io/vite-plugin-jsx-loc";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin, type ViteDevServer } from "vite";
import { publicPlatformScript } from "./server/_core/publicConfig";

// =============================================================================
// Manus Debug Collector - Vite Plugin
// Writes browser logs directly to files, trimmed when exceeding size limit
// =============================================================================

const PROJECT_ROOT = import.meta.dirname;
const LOG_DIR = path.join(PROJECT_ROOT, ".manus-logs");
const MAX_LOG_SIZE_BYTES = 1 * 1024 * 1024; // 1MB per log file
const TRIM_TARGET_BYTES = Math.floor(MAX_LOG_SIZE_BYTES * 0.6); // Trim to 60% to avoid constant re-trimming

type LogSource = "browserConsole" | "networkRequests" | "sessionReplay";

function ensureLogDir() {
  if (!fs.existsSync(LOG_DIR)) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
}

function trimLogFile(logPath: string, maxSize: number) {
  try {
    if (!fs.existsSync(logPath) || fs.statSync(logPath).size <= maxSize) {
      return;
    }

    const lines = fs.readFileSync(logPath, "utf-8").split("\n");
    const keptLines: string[] = [];
    let keptBytes = 0;

    // Keep newest lines (from end) that fit within 60% of maxSize
    const targetSize = TRIM_TARGET_BYTES;
    for (let i = lines.length - 1; i >= 0; i--) {
      const lineBytes = Buffer.byteLength(`${lines[i]}\n`, "utf-8");
      if (keptBytes + lineBytes > targetSize) break;
      keptLines.unshift(lines[i]);
      keptBytes += lineBytes;
    }

    fs.writeFileSync(logPath, keptLines.join("\n"), "utf-8");
  } catch {
    /* ignore trim errors */
  }
}

function writeToLogFile(source: LogSource, entries: unknown[]) {
  if (entries.length === 0) return;

  ensureLogDir();
  const logPath = path.join(LOG_DIR, `${source}.log`);

  // Format entries with timestamps
  const lines = entries.map((entry) => {
    const ts = new Date().toISOString();
    return `[${ts}] ${JSON.stringify(entry)}`;
  });

  // Append to log file
  fs.appendFileSync(logPath, `${lines.join("\n")}\n`, "utf-8");

  // Trim if exceeds max size
  trimLogFile(logPath, MAX_LOG_SIZE_BYTES);
}

/**
 * Vite plugin to collect browser debug logs
 * - POST /__manus__/logs: Browser sends logs, written directly to files
 * - Files: browserConsole.log, networkRequests.log, sessionReplay.log
 * - Auto-trimmed when exceeding 1MB (keeps newest entries)
 */
function vitePluginManusDebugCollector(): Plugin {
  let injectDebugCollector = false;
  let removeProductionDebugAssets = false;
  let buildOutputDirectory = "";
  return {
    name: "manus-debug-collector",

    configResolved(config) {
      injectDebugCollector = config.command === "serve"
        && config.mode === "development"
        && process.env.NODE_ENV !== "production";
      removeProductionDebugAssets = config.command === "build" && config.mode === "production";
      buildOutputDirectory = config.build.outDir;
    },

    transformIndexHtml(html) {
      if (!injectDebugCollector) {
        return html;
      }
      return {
        html,
        tags: [
          {
            tag: "script",
            attrs: {
              src: "/__manus__/debug-collector.js",
            },
            injectTo: "head",
          },
        ],
      };
    },

    closeBundle() {
      if (!removeProductionDebugAssets) return;
      const debugAssets = path.resolve(buildOutputDirectory, "__manus__");
      if (fs.existsSync(debugAssets)) fs.rmSync(debugAssets, { recursive: true, force: true });
    },

    configureServer(server: ViteDevServer) {
      // POST /__manus__/logs: Browser sends logs (written directly to files)
      server.middlewares.use("/__manus__/logs", (req, res, next) => {
        if (req.method !== "POST") {
          return next();
        }

        const handlePayload = (payload: any) => {
          // Write logs directly to files
          if (payload.consoleLogs?.length > 0) {
            writeToLogFile("browserConsole", payload.consoleLogs);
          }
          if (payload.networkRequests?.length > 0) {
            writeToLogFile("networkRequests", payload.networkRequests);
          }
          if (payload.sessionEvents?.length > 0) {
            writeToLogFile("sessionReplay", payload.sessionEvents);
          }

          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ success: true }));
        };

        const reqBody = (req as { body?: unknown }).body;
        if (reqBody && typeof reqBody === "object") {
          try {
            handlePayload(reqBody);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
          return;
        }

        let body = "";
        req.on("data", (chunk) => {
          body += chunk.toString();
        });

        req.on("end", () => {
          try {
            const payload = JSON.parse(body);
            handlePayload(payload);
          } catch (e) {
            res.writeHead(400, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ success: false, error: String(e) }));
          }
        });
      });
    },
  };
}

// Static development and static publishing use the same public-value whitelist
// as Express. Runtime-only secrets never enter the browser bundle. Express keeps
// serving this path dynamically when the application server is selected.
function vitePluginPublicPlatformConfig(): Plugin {
  return {
    name: "manus-public-platform-config",
    configureServer(server) {
      server.middlewares.use("/api/platform/config.js", (_req, res) => {
        res.setHeader("Content-Type", "application/javascript");
        res.setHeader("Cache-Control", "no-store");
        res.end(publicPlatformScript());
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "api/platform/config.js", source: publicPlatformScript() });
    },
  };
}

const plugins = [vitePluginPublicPlatformConfig(), react(), tailwindcss(), jsxLocPlugin(), vitePluginManusDebugCollector()];

const stagingMode = process.env.NODE_ENV === "staging";
const stagingAuthEnabled = process.env.TINKERBELL_STAGING_AUTH_ENABLED === "1";
const stagingApiTarget = process.env.CONSUMER_API_BASE_URL || process.env.MERCHANT_TRPC_PROXY_TARGET || "http://127.0.0.1:3000";
if (stagingMode && (!stagingAuthEnabled
  || process.env.CONSUMER_API_BASE_URL !== "http://127.0.0.1:4001"
  || process.env.MERCHANT_TRPC_PROXY_TARGET !== "http://127.0.0.1:4001"
  || !process.env.TINKERBELL_STAGING_TLS_KEY || !process.env.TINKERBELL_STAGING_TLS_CERT
  || !process.env.TINKERBELL_STAGING_CONSUMER_HOST || !process.env.TINKERBELL_STAGING_BUSINESS_HOST)) {
  throw new Error("Staging Vite requires loopback API targets, stage auth boundary, and localhost TLS files.");
}
const stagingProxyHeaders = stagingMode && stagingAuthEnabled
  ? { host: process.env.TINKERBELL_STAGING_BUSINESS_HOST || "", origin: process.env.TINKERBELL_STAGING_BUSINESS_ORIGIN || "", "x-forwarded-host": process.env.TINKERBELL_STAGING_BUSINESS_HOST || "" }
  : undefined;
const stagingHttps = stagingMode
  ? {
      key: fs.readFileSync(process.env.TINKERBELL_STAGING_TLS_KEY!),
      cert: fs.readFileSync(process.env.TINKERBELL_STAGING_TLS_CERT!),
    }
  : undefined;

export default defineConfig({
  plugins,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  envDir: path.resolve(import.meta.dirname),
  root: path.resolve(import.meta.dirname, "client"),
  publicDir: path.resolve(import.meta.dirname, "client", "public"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    host: stagingMode ? "127.0.0.1" : true,
    https: stagingHttps,
    allowedHosts: [
      ".manuspre.computer",
      ".manus.computer",
      ".manus-asia.computer",
      ".manuscomputer.ai",
      ".manusvm.computer",
      "localhost",
      "127.0.0.1",
    ],
    proxy: {
      "/api": {
        target: stagingApiTarget,
        changeOrigin: stagingMode ? true : false,
        headers: stagingProxyHeaders,
        configure: (proxy) => {
          if (!stagingMode || !stagingAuthEnabled) return;
          proxy.on("proxyReq", (proxyReq) => {
            proxyReq.setHeader("host", process.env.TINKERBELL_STAGING_BUSINESS_HOST || "");
            proxyReq.setHeader("origin", process.env.TINKERBELL_STAGING_BUSINESS_ORIGIN || "");
            proxyReq.setHeader("x-forwarded-host", process.env.TINKERBELL_STAGING_BUSINESS_HOST || "");
          });
        },
      },
    },
    fs: {
      strict: true,
      allow: [
        path.resolve(import.meta.dirname, "client"),
        path.resolve(import.meta.dirname, "shared"),
        path.resolve(import.meta.dirname, "packages/region-picker"),
      ],
      deny: ["**/.*"],
    },
  },
});
