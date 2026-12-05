import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { twofaMiddleware } from "./server/twofa.js";

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), "")); // SMTP_* o'zgaruvchilari serverga (brauzerga emas) o'qiladi
  // MUHIM: configureServer hech narsa qaytarmasligi kerak (funksiya qaytarsa, Vite uni "post hook" deb chaqiradi)
  const api = {
    name: "twofa-api",
    configureServer(server) { server.middlewares.use("/api/2fa", (req, res) => { twofaMiddleware(req, res); }); },
    configurePreviewServer(server) { server.middlewares.use("/api/2fa", (req, res) => { twofaMiddleware(req, res); }); },
  };
  return { plugins: [react(), api] };
});
