import "dotenv/config";
import express from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import { mountSway } from "./src/server/swayDb";

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  // Middleware de Hardening y Cabeceras HTTP Estrictas de Seguridad
  app.use((req, res, next) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self' https: data: blob: 'unsafe-inline'; script-src 'self' 'unsafe-inline' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; connect-src 'self' https: wss:; frame-ancestors 'self';"
    );
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Permissions-Policy", "geolocation=(self), camera=(self), microphone=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    if (req.secure || req.headers["x-forwarded-proto"] === "https") {
      res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
  });

  // Preserve rawBody for HMAC webhook signature verification (e.g. /api/sway/payments/webhook).
  app.use(
    express.json({
      limit: "35mb",
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString("utf8");
      },
    })
  );
  app.use(
    express.urlencoded({
      extended: false,
      limit: "1mb",
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString("utf8");
      },
    })
  );

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "scortsway", build: "sway-247" });
  });

  mountSway(app);

  // Unknown API routes always return JSON 404 instead of SPA HTML.
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "Ruta no encontrada." });
  });

  // Vite middleware for development; static dist + SPA fallback for production.
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    // Phone PWAs were stuck on old shells: never cache the HTML / SW / manifest.
    app.use((req, res, next) => {
      const p = req.path || "";
      if (
        p === "/" ||
        p === "/index.html" ||
        p === "/manifest.json" ||
        p.endsWith("sw.js") ||
        p.includes("workbox") ||
        p.includes("registerSW")
      ) {
        res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
        res.setHeader("Pragma", "no-cache");
        res.setHeader("Expires", "0");
      }
      next();
    });
    app.use(
      express.static(distPath, {
        setHeaders(res, filePath) {
          const base = path.basename(filePath);
          if (
            base === "index.html" ||
            base === "manifest.json" ||
            base.endsWith("sw.js") ||
            base.includes("workbox") ||
            base.includes("registerSW")
          ) {
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
            res.setHeader("Pragma", "no-cache");
            res.setHeader("Expires", "0");
          }
        },
      })
    );
    app.get("*", (_req, res) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = http.createServer(app);
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Scortsway server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
