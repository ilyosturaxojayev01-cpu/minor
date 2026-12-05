import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";
import { PROFESSIONS } from "../data/professions";

export default function Select({ user, onStart, onLogout }) {
  const [sel, setSel] = useState(null);
  const [progress, setProgress] = useState({});
  useEffect(() => { getDoc(doc(db, "users", user.uid)).then((s) => s.exists() && setProgress(s.data().progress || {})).catch(() => {}); }, [user]);

  return (
    <div className="page">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <h1>Kasbni tanlang</h1>
        <div><span className="muted">{user.displayName || user.email} </span><button className="ghost" onClick={onLogout}>Chiqish</button></div>
      </div>
      <div className="grid">
        {PROFESSIONS.map((p) => (
          <div key={p.id} className={"card" + (sel?.id === p.id ? " sel" : "")} onClick={() => setSel(p)}>
            <div className="e">{p.emoji}</div><h3>{p.name}</h3>
            {progress[p.id]?.hired && <div className="muted">✔ {progress[p.id].level || 1}-daraja · {progress[p.id].rank || ""}</div>}
          </div>
        ))}
      </div>
      {sel && (
        <div className="box">
          <h3>{sel.emoji} {sel.name} haqida</h3>
          <p>{sel.info}</p>
          <b>Qila oladigan ishlar (xohlagan tartibda):</b>
          <ul>{(sel.abilities || []).concat(sel.actions.map((a) => a.label)).map((t, i) => <li key={i}>{t}</li>)}</ul>
        </div>
      )}
      <div style={{ marginTop: 20 }}>
        <button disabled={!sel} onClick={() => onStart(sel)} className="green">▶ Start {sel ? `— ${sel.name}` : ""}</button>
      </div>
    </div>
  );
}
