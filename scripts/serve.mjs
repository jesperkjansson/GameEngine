// Serves the built app as any plain web host would: node scripts/serve.mjs <folder> <port>
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";

const [folder = "out", port = "3000"] = process.argv.slice(2);
const root = resolve(folder);
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".txt": "text/plain", ".ico": "image/x-icon" };
const isFile = (p) => existsSync(p) && statSync(p).isFile();

createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  const file = [join(root, path), join(root, `${path}.html`), join(root, path, "index.html")].find((p) => p.startsWith(root) && isFile(p));
  res.writeHead(file ? 200 : 404, { "Content-Type": TYPES[extname(file ?? ".html")] ?? "application/octet-stream" });
  createReadStream(file ?? join(root, "404.html")).pipe(res);
}).listen(Number(port), () => console.log(`http://localhost:${port}`));
