#!/usr/bin/env node
/**
 * Single-port reverse proxy for Tailscale Serve / Funnel.
 *   API paths → Adonis API (127.0.0.1:3333)
 *   /*        → Next.js web (127.0.0.1:3000)
 */
import http from "node:http";
import { request as httpRequest } from "node:http";
import { pipeline } from "node:stream";

const PROXY_HOST = process.env.PROXY_HOST ?? "127.0.0.1";
const PROXY_PORT = Number(process.env.PROXY_PORT ?? 8787);
const WEB_TARGET = process.env.WEB_TARGET ?? "http://127.0.0.1:3000";
const API_TARGET = process.env.API_TARGET ?? "http://127.0.0.1:3333";

const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);

const API_PREFIXES = ["/health", "/search", "/songs", "/stream", "/playlists", "/spotify"];

function isApiPath(url) {
  if (!url) return false;
  const path = url.split("?")[0];
  return API_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function pickTarget(url) {
  return isApiPath(url) ? API_TARGET : WEB_TARGET;
}

function attachSocketGuard(socket) {
  if (!socket || socket.__proxyGuard) return;
  socket.__proxyGuard = true;
  socket.on("error", () => socket.destroy());
}

function sanitizeResponseHeaders(headers) {
  const out = {};
  for (const [key, value] of Object.entries(headers)) {
    if (!HOP_BY_HOP.has(key.toLowerCase()) && value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}

function proxyRequest(req, res) {
  attachSocketGuard(req.socket);

  const targetBase = pickTarget(req.url);
  const target = new URL(req.url ?? "/", targetBase);
  const headers = { ...req.headers, host: target.host };

  const proxyReq = httpRequest(
    {
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port,
      path: `${target.pathname}${target.search}`,
      method: req.method,
      headers,
    },
    (proxyRes) => {
      attachSocketGuard(proxyRes.socket);

      res.writeHead(proxyRes.statusCode ?? 502, sanitizeResponseHeaders(proxyRes.headers));
      pipeline(proxyRes, res, (error) => {
        if (error) {
          console.error(`Pipeline error: ${error.message}`);
        }
      });
    }
  );

  attachSocketGuard(proxyReq.socket);

  proxyReq.on("error", (error) => {
    console.error(`Upstream error: ${error.message}`);
    if (!res.headersSent) {
      res.writeHead(502, { "Content-Type": "text/plain" });
    }
    res.end(`Proxy error: ${error.message}`);
  });

  if (req.method === "GET" || req.method === "HEAD") {
    proxyReq.end();
    return;
  }

  pipeline(req, proxyReq, (error) => {
    if (error) {
      console.error(`Request pipeline error: ${error.message}`);
    }
  });
}

function proxyUpgrade(req, socket, head) {
  attachSocketGuard(socket);

  const targetBase = pickTarget(req.url);
  const target = new URL(req.url ?? "/", targetBase);

  const proxyReq = httpRequest({
    protocol: target.protocol,
    hostname: target.hostname,
    port: target.port,
    path: `${target.pathname}${target.search}`,
    method: req.method,
    headers: { ...req.headers, host: target.host },
  });

  proxyReq.on("upgrade", (_proxyRes, proxySocket, proxyHead) => {
    attachSocketGuard(proxySocket);
    socket.write(proxyHead.length ? proxyHead : head);
    pipeline(proxySocket, socket, () => {});
    pipeline(socket, proxySocket, () => {});
  });

  proxyReq.on("error", () => socket.destroy());
  proxyReq.end();
}

const server = http.createServer(proxyRequest);
server.on("upgrade", proxyUpgrade);
server.on("connection", (socket) => attachSocketGuard(socket));
server.on("clientError", (_err, socket) => socket.destroy());

process.on("uncaughtException", (error) => {
  console.error(`Proxy uncaught: ${error.message}`);
});

server.listen(PROXY_PORT, PROXY_HOST, () => {
  console.log(`Proxy listening on http://${PROXY_HOST}:${PROXY_PORT}`);
  console.log(`  API paths → ${API_TARGET}`);
  console.log(`  /*     → ${WEB_TARGET}`);
});
