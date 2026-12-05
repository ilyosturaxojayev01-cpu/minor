import { useEffect, useRef, useState } from "react";

async function api(path, body) {
  const r = await fetch("/api/2fa/" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || "Server xatosi"), { wait: j.wait }); return j;
}

/* 2-bosqich: emailga yuborilgan 6 xonali kodni kiriting */
export default function TwoFactor({ user, onVerified, onLogout }) {
  const [code, setCode] = useState(""), [err, setErr] = useState(""), [info, setInfo] = useState("Kod yuborilmoqda..."), [busy, setBusy] = useState(false), [wait, setWait] = useState(0);
  const sent = useRef(false);

  async function send() {
    setErr(""); setBusy(true);
    try { const j = await api("send", { email: user.email }); setInfo(j.dev ? "SMTP sozlanmagan (sinov rejimi): kod server terminalida (npm run dev oynasida) chiqdi." : `6 xonali kod ${user.email} manziliga yuborildi. Pochtangizni (Spam papkasini ham) tekshiring.`); setWait(30); }
    catch (e) { setErr(e.message); if (e.wait) setWait(e.wait); setInfo(""); }
    setBusy(false);
  }
  useEffect(() => { if (!sent.current) { sent.current = true; send(); } }, []);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);

  async function verify(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await api("verify", { email: user.email, code }); onVerified(); } catch (e2) { setErr(e2.message); }
    setBusy(false);
  }
  return (
    <div className="page" style={{ maxWidth: 440 }}>
      <h1>🔐 Tasdiqlash</h1>
      <form className="box" onSubmit={verify}>
        <p className="muted">{info}</p>
        <input inputMode="numeric" autoFocus maxLength={6} placeholder="6 xonali kod" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} style={{ letterSpacing: 8, fontSize: 24, textAlign: "center" }} />
        {err && <div className="err">{err}</div>}
        <div className="row" style={{ marginTop: 10, flexWrap: "wrap" }}>
          <button disabled={busy || code.length !== 6}>Tasdiqlash</button>
          <button type="button" className="ghost" disabled={busy || wait > 0} onClick={send}>{wait > 0 ? `Qayta yuborish (${wait})` : "Kodni qayta yuborish"}</button>
        </div>
      </form>
      <button className="ghost" onClick={onLogout}>← Boshqa akkaunt bilan kirish</button>
    </div>
  );
}
