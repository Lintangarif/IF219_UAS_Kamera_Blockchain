import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4175);
const FRONTEND_DIR = __dirname;
const ETHERS_UMD = path.join(
  __dirname,
  "..",
  "node_modules",
  "ethers",
  "dist",
  "ethers.umd.min.js"
);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function sendFile(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Berkas tidak ditemukan.");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  // Serve ethers.js from local node_modules so the demo works offline without a CDN.
  if (urlPath === "/vendor/ethers.umd.min.js") {
    return sendFile(res, ETHERS_UMD);
  }

  const safePath = path
    .normalize(urlPath === "/" ? "/index.html" : urlPath)
    .replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(FRONTEND_DIR, safePath);

  if (!fullPath.startsWith(FRONTEND_DIR)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Akses ditolak.");
    return;
  }

  fs.stat(fullPath, (err, stats) => {
    if (!err && stats.isFile()) {
      sendFile(res, fullPath);
    } else {
      sendFile(res, path.join(FRONTEND_DIR, "index.html"));
    }
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`PhotoRegistry ITTS frontend aktif di http://127.0.0.1:${PORT}`);
});
