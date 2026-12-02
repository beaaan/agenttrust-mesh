/**
 * Cross-platform (Windows/macOS/Linux) Open Agentic Web static server with
 * exact MVP 0.3 CORS headers on public artifacts and strict CSP on sandbox-worker.js.
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const portIdx = args.indexOf("--port");
const PORT = portIdx >= 0 ? Number(args[portIdx + 1]) : 8088;
const HOST = "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".hocon": "text/plain; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

const WORKER_CSP = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";

const server = http.createServer((req, res) => {
  const rawUrl = (req.url || "/").split("?")[0];
  const decoded = decodeURIComponent(rawUrl === "/" ? "/index.html" : rawUrl);
  const rel = decoded.replace(/^\/+/, "");
  const full = path.resolve(ROOT, rel);

  if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
    return;
  }

  const ext = path.extname(full).toLowerCase();
  const headers = {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "no-store",
  };
  if (rel.replace(/\\/g, "/") === "runtime/sandbox-worker.js") {
    headers["Content-Security-Policy"] = WORKER_CSP;
  }

  res.writeHead(200, headers);
  fs.createReadStream(full).pipe(res);
});

server.listen(PORT, HOST, () => {
  console.log(`AgentTrust Mesh listening on http://${HOST}:${PORT}/`);
});
