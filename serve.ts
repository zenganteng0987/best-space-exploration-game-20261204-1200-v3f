// serve.ts — server statis kecil untuk tes lokal: node serve.ts -> http://localhost:8080
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const gameDir = fileURLToPath(new URL("./game/", import.meta.url));

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

const port = Number(process.env.PORT ?? 8080);

createServer(async (req, res) => {
  try {
    const raw = (req.url ?? "/").split("?")[0];
    const rel = raw === "/" || raw === "" ? "index.html" : decodeURIComponent(raw).replace(/^\//, "");
    if (rel.includes("..")) throw new Error("bad path");
    const file = await readFile(join(gameDir, rel));
    res.writeHead(200, { "content-type": types[extname(rel)] ?? "application/octet-stream" });
    res.end(file);
  } catch {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("not found");
  }
}).listen(port, () => {
  console.log("STARLIGHT PROSPECT at http://localhost:" + port);
});
