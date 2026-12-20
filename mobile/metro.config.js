const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
// The wallet UI shares the authoritative pure fee helpers with the web backend.
config.watchFolders = [...(config.watchFolders ?? []), path.resolve(__dirname, "../lib")];
// Keep local browser API requests same-origin while using the real Next.js backend.
const http = require("node:http");
const upstream = new URL(process.env.MR_PREVIEW_BACKEND || "https://mrcreativist.ca");
const existingMiddleware = config.server?.enhanceMiddleware;
config.server = { ...config.server, enhanceMiddleware(middleware, server) {
  const next = existingMiddleware ? existingMiddleware(middleware, server) : middleware;
  return (req, res, done) => {
    if (!/^\/(api|uploads|images)(\/|\?|$)/.test(req.url || "")) return next(req, res, done);
    const transport = upstream.protocol === "https:" ? require("node:https") : http;
    const proxy = transport.request(new URL(req.url, upstream), {
      method: req.method, headers: { ...req.headers, host: upstream.host }
    }, (reply) => { res.writeHead(reply.statusCode || 502, reply.headers); reply.pipe(res); });
    proxy.on("error", () => { if (!res.headersSent) res.writeHead(502, { "Content-Type": "application/json" }); res.end(JSON.stringify({ error: "Backend unavailable. Try again shortly." })); });
    req.pipe(proxy);
  };
} };
module.exports = withNativeWind(config, { input: "./global.css" });
