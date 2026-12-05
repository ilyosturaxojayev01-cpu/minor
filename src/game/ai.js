// Mahalliy AI o'yinchi: kalit so'zlar orqali javobni baholaydi va savollarga javob beradi.
// Kuchliroq AI kerak bo'lsa: shu funksiyalarni Firebase Cloud Function (LLM) chaqiruviga almashtiring.
// Apostrof turlari (' ʻ ’ ‘ `) farqini yo'qotadi va kalit so'zning o'zagi bo'yicha tekshiradi
const norm = (s) => s.toLowerCase().replace(/[ʻʼ’‘`´']/g, "");
export function evaluate(text, keys) {
  const t = norm(text);
  if (t.trim().length < 8) return false;
  const hit = keys.some((k) => { const n = norm(k); return t.includes(n.slice(0, Math.max(4, n.length - 2))); });
  return hit || t.trim().split(/\s+/).length >= 8; // batafsil javob ham qabul qilinadi
}

export function answerQuestion(text, prof) {
  const t = norm(text);
  const hit = prof.faq.find(([keys]) => keys.some((k) => t.includes(norm(k))));
  return hit ? hit[1] : "Yaxshi savol! Bu haqida ish jarayonida amaliy ko'rsataman.";
}

export function speak(text, on = true) {
  if (!on || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = "uz-UZ"; u.rate = 1;
  window.speechSynthesis.speak(u);
}

export function listen(onText) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return alert("Brauzeringiz ovozni tanishni qo'llamaydi (Chrome'dan foydalaning).");
  const r = new SR(); r.lang = "uz-UZ"; r.onresult = (e) => onText(e.results[0][0].transcript); r.start();
}
