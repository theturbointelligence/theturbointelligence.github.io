// The built site in out/, served as GitHub Pages serves it, for the Playwright tests: /about is about.html, a folder is
// its index.html, and anything else is 404.html with a 404. It replaces `serve` there, which on Windows kept a file
// open for every request the browser abandoned while a page changed, and ran out of handles once the site grew.
// stream.pipeline closes the file however the request ends. Usage: tsx scripts/serve-out.ts [port]
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { pipeline } from "node:stream";

const OUT = path.join(process.cwd(), "out");
const port = Number(process.argv[2] ?? 8731);
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".xml": "application/xml",
  ".vtt": "text/vtt; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".glb": "model/gltf-binary",
};

function resolve(url: string): string | null {
  let rel: string;
  try {
    rel = decodeURIComponent(url.split(/[?#]/)[0]).replace(/^\/+/, "");
  } catch {
    return null;
  }
  for (const c of rel === "" ? ["index.html"] : [rel, `${rel}.html`, path.join(rel, "index.html")]) {
    const f = path.join(OUT, c);
    if (!f.startsWith(OUT)) return null;
    if (existsSync(f) && statSync(f).isFile()) return f;
  }
  return null;
}

createServer((req, res) => {
  const found = resolve(req.url ?? "/");
  const file = found ?? path.join(OUT, "404.html");
  res.writeHead(found ? 200 : 404, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" });
  if (req.method === "HEAD") return void res.end();
  pipeline(createReadStream(file), res, () => {});
}).listen(port, () => console.log(`serve-out: out/ on http://localhost:${port}`));
