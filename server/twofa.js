// 2 faktorli autentifikatsiya: emailga 6 xonali kod yuborish va tekshirish.
// Kod serverda faqat HMAC (xesh) ko'rinishida saqlanadi, 10 daqiqa amal qiladi, 5 ta urinish, 30 soniyada bir marta yuborish.
import crypto from "node:crypto";

const codes = new Map(); // email -> { hash, exp, tries, sentAt }
const SECRET = process.env.TFA_SECRET || crypto.randomBytes(16).toString("hex");
const hash = (email, code) => crypto.createHmac("sha256", SECRET).update(email + ":" + code).digest("hex");
const json = (res, status, obj) => { res.statusCode = status; res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };

function readBody(req) {
  return new Promise((resolve) => {
    let d = ""; req.on("data", (c) => { d += c; if (d.length > 5000) req.destroy(); });
    req.on("end", () => { try { resolve(JSON.parse(d || "{}")); } catch { resolve({}); } });
  });
}

async function sendMail(to, code) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM } = process.env;
  if (!SMTP_HOST) return false; // SMTP sozlanmagan — kod server terminaliga chiqariladi (faqat sinov uchun)
  const nodemailer = (await import("nodemailer")).default;
  const port = Number(SMTP_PORT) || 587;
  const t = nodemailer.createTransport({ host: SMTP_HOST, port, secure: port === 465, auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS } : undefined });
  await t.sendMail({
    from: SMTP_FROM || SMTP_USER, to, subject: "Profession Simulator — tasdiqlash kodi",
    text: `Tasdiqlash kodingiz: ${code}\nKod 10 daqiqa amal qiladi. Agar siz kirmagan bo'lsangiz, bu xabarni e'tiborsiz qoldiring.`,
    html: `<div style="font-family:sans-serif"><h2>Profession Simulator</h2><p>Tasdiqlash kodingiz:</p><p style="font-size:32px;letter-spacing:6px"><b>${code}</b></p><p>Kod 10 daqiqa amal qiladi. Agar siz kirmagan bo'lsangiz, bu xabarni e'tiborsiz qoldiring.</p></div>`,
  });
  return true;
}

export async function twofaMiddleware(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "POST so'rov kerak." });
  const body = await readBody(req), email = String(body.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(res, 400, { error: "Email noto'g'ri." });

  if (req.url.startsWith("/send")) {
    const old = codes.get(email);
    if (old && Date.now() - old.sentAt < 30000) return json(res, 429, { error: "Kodni 30 soniyada bir marta yuborish mumkin.", wait: Math.ceil((30000 - (Date.now() - old.sentAt)) / 1000) });
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
    codes.set(email, { hash: hash(email, code), exp: Date.now() + 10 * 60000, tries: 0, sentAt: Date.now() });
    try {
      const sent = await sendMail(email, code);
      if (!sent) console.log(`\n[2FA] SMTP sozlanmagan. ${email} uchun kod: ${code}\n`);
      return json(res, 200, { ok: true, dev: !sent });
    } catch (err) { codes.delete(email); console.error("[2FA] email xatosi:", err.message); return json(res, 500, { error: "Email yuborib bo'lmadi: " + err.message }); }
  }
  if (req.url.startsWith("/verify")) {
    const e = codes.get(email), code = String(body.code || "").trim();
    if (!e || Date.now() > e.exp) return json(res, 400, { error: "Kod topilmadi yoki eskirgan. Yangi kod so'rang." });
    if (e.tries >= 5) { codes.delete(email); return json(res, 429, { error: "Urinishlar ko'p. Yangi kod so'rang." }); }
    e.tries++;
    const a = Buffer.from(hash(email, code)), b = Buffer.from(e.hash);
    if (!/^\d{6}$/.test(code) || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return json(res, 400, { error: `Kod noto'g'ri (${5 - e.tries} ta urinish qoldi).` });
    codes.delete(email); return json(res, 200, { ok: true });
  }
  return json(res, 404, { error: "Topilmadi." });
}
