// Production uchun alohida server:  node server/index.js   (dev rejimda kerak emas — vite o'zi ishlatadi)
import http from "node:http";
import fs from "node:fs";
import { twofaMiddleware } from "./twofa.js";
try { fs.readFileSync(".env", "utf8").split(/\r?\n/).forEach((l) => { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); }); } catch {}
http.createServer((req, res) => {
  if (req.url.startsWith("/api/2fa/")) { req.url = req.url.slice("/api/2fa".length); return twofaMiddleware(req, res); }
  res.statusCode = 404; res.end("Not found");
}).listen(process.env.PORT || 8787, () => console.log("2FA server: http://localhost:" + (process.env.PORT || 8787)));
