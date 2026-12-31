import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import handler from "./runtime/api.mjs";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
try {
  process.loadEnvFile(".env");
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}
const port = Number(process.env.PORT || 5173);
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
  ".txt": "text/plain",
};
const server = createServer(async (req, res) => {
  try {
    if (!["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host))
      return res.writeHead(403).end();
    if (req.url.split("?")[0] === "/api/studio") {
      if (
        req.headers.origin &&
        !["http://localhost:" + port, "http://127.0.0.1:" + port].includes(
          req.headers.origin,
        )
      )
        return res.writeHead(403).end();
      let raw = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 400000) return res.writeHead(413).end();
      }
      req.body = raw ? JSON.parse(raw) : {};
      return await handler(req, res);
    }
    let path = req.url.split("?")[0];
    if (path === "/") path = "/index.html";
    if (
      !/^\/[a-zA-Z0-9_./-]+$/.test(path) ||
      path.includes("..") ||
      !types[extname(path)]
    )
      return res.writeHead(404).end();
    const file = await readFile("dist" + path);
    res.writeHead(200, {
      "Content-Type": types[extname(path)],
      "X-Content-Type-Options": "nosniff",
    });
    res.end(file);
  } catch {
    res.writeHead(404).end();
  }
});
server.on("error", (e) => {
  console.error(
    e.code === "EADDRINUSE"
      ? "Port is busy. Close the old SlideForge window or set PORT=5174 in .env."
      : e.message,
  );
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () => {
  const url = "http://127.0.0.1:" + port;
  console.log(
    "SlideForge is available at " +
      url +
      "\nKeep this window open. Press Ctrl+C to stop.",
  );
  if (process.platform === "win32" && process.argv.includes("--open"))
    execFile("explorer.exe", [url]);
});
