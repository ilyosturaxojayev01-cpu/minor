import { useState } from "react";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

const ERR = {
  "auth/email-already-in-use": "Bu email bilan akkaunt bor — «Kirish» bo'limidan kiring.",
  "auth/invalid-email": "Email noto'g'ri.",
  "auth/weak-password": "Parol kamida 6 belgi bo'lsin.",
  "auth/invalid-credential": "Email yoki parol xato.",
  "auth/user-not-found": "Bunday akkaunt topilmadi.",
  "auth/wrong-password": "Parol xato.",
};

export default function Auth({ onDone, onBack }) {
  const [mode, setMode] = useState("register");
  const [name, setName] = useState(""); const [email, setEmail] = useState(""); const [pass, setPass] = useState("");
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    try {
      if (mode === "register") {
        if (!name.trim()) throw { code: "x", message: "Ismingizni kiriting." };
        const c = await createUserWithEmailAndPassword(auth, email.trim(), pass);
        await updateProfile(c.user, { displayName: name.trim() });
        await setDoc(doc(db, "users", c.user.uid), { name: name.trim(), email: email.trim(), progress: {}, createdAt: Date.now() });
      } else await signInWithEmailAndPassword(auth, email.trim(), pass);
      onDone();
    } catch (e2) { setErr(ERR[e2.code] || e2.message || "Xatolik yuz berdi."); }
    setBusy(false);
  }

  return (
    <div className="page" style={{ maxWidth: 440 }}>
      <h1>{mode === "register" ? "Ro'yxatdan o'tish" : "Kirish"}</h1>
      <form className="box" onSubmit={submit}>
        {mode === "register" && <input placeholder="Ismingiz" value={name} onChange={(e) => setName(e.target.value)} />}
        <input type="email" required placeholder="Email manzilingiz" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input type="password" required placeholder="Parol" value={pass} onChange={(e) => setPass(e.target.value)} />
        {err && <div className="err">{err}</div>}
        <div className="row" style={{ marginTop: 10 }}>
          <button disabled={busy}>{mode === "register" ? "Ro'yxatdan o'tish" : "Kirish"}</button>
          <button type="button" className="ghost" onClick={() => { setErr(""); setMode(mode === "register" ? "login" : "register"); }}>
            {mode === "register" ? "Akkauntim bor" : "Yangi akkaunt"}
          </button>
        </div>
      </form>
      <button className="ghost" onClick={onBack}>← Orqaga</button>
    </div>
  );
}
