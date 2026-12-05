import { useState } from "react";
import { VIOL, FINE_GROUPS, ARREST_REASONS, TOW_KEYS, todayStr } from "./documents.js";

/* Hujjat tekshiruvi: 4 ta alohida bo'lim — Jarima yozish / Kishanlash / Qo'shimcha kuchlar / Tintuv */
export default function DocCheck({ data, canSearch, canCuff, canRadar, fined, onResolve, onTow, onCancel }) {
  const [mode, setMode] = useState("view"); // view | fine | cuff | backup
  const [searched, setSearched] = useState(false);
  const B = { display: "block", width: "100%", margin: "5px 0" };
  return (
    <div className="panel modal" style={{ width: "min(680px,95vw)", maxHeight: "88vh", overflow: "auto" }}>
      <h3>{data.kind === "car" ? "🚗 Haydovchi hujjatlari" : "🚶 Piyoda hujjatlari"}</h3>
      <div className="muted">Bugungi sana: <b>{todayStr()}</b></div>
      <div className="muted" style={{ margin: "6px 0" }}>{data.observed.map((o, i) => <div key={i}>👁 {o}</div>)}</div>
      {data.docs.length === 0 && <div className="m warn">Shaxs hujjat ko'rsata olmadi.</div>}
      <div style={{ display: "grid", gap: 8 }}>
        {data.docs.map((d, i) => (
          <div key={i} style={{ background: "#f8f6ee", color: "#222", borderRadius: 8, padding: 10, fontSize: 14 }}>
            <b>{d.title}</b>
            {d.rows.map(([k, v], j) => <div key={j}><span style={{ color: "#666" }}>{k}: </span>{v}</div>)}
          </div>
        ))}
      </div>
      {searched && <div className="m ai" style={{ marginTop: 8 }}>🔍 Tintuv natijasi: {data.search.items.join(", ")}.</div>}

      {fined ? (
        <div style={{ marginTop: 12 }}>
          <div className="m ai">✅ Jarima yozildi: {data.issueText}.</div>
          <div className="row" style={{ marginTop: 8, flexWrap: "wrap" }}>
            <button className="red" onClick={onTow}>🚛 Evakuator chaqirish</button>
            <button className="ghost" onClick={onCancel}>Yopish (evakuatorsiz)</button>
          </div>
        </div>
      ) : mode === "view" ? (
        <div className="row" style={{ marginTop: 12, flexWrap: "wrap" }}>
          <button className="green" onClick={() => onResolve("ok", searched)}>✅ Hujjatlar to'g'ri — ruxsat berish</button>
          <button className="red" onClick={() => setMode("fine")}>📝 Jarima yozish</button>
          {canSearch ? (!searched && <button onClick={() => setSearched(true)}>🔍 Tintuv qilish</button>) : <button className="ghost" disabled title="Leytenant unvonidan">🔒 Tintuv (Leytenantdan)</button>}
          {canCuff ? <button className="red" onClick={() => setMode("cuff")}>🔗 Kishanlash</button> : <button className="ghost" disabled title="Leytenant unvonidan">🔒 Kishanlash (Leytenantdan)</button>}
          <button className="red" onClick={() => setMode("backup")}>🚨 Qo'shimcha kuchlarni chaqirish</button>
          <button className="ghost" onClick={onCancel}>Bekor</button>
        </div>
      ) : mode === "fine" ? (
        <div style={{ marginTop: 12 }}>
          <b>📝 Jarima yozish — qoidabuzarlik turini tanlang:</b>
          {FINE_GROUPS[data.kind].map((g) => (
            <div key={g.title} style={{ margin: "8px 0" }}>
              <div className="muted">{g.title}</div>
              {g.keys.filter((k) => k !== "speeding" || canRadar).map((k) => (
                <button key={k} style={B} onClick={() => onResolve({ type: "fine", key: k }, searched)}>{VIOL[data.kind][k]}{TOW_KEYS.includes(k) ? "  🚛" : ""}</button>
              ))}
            </div>
          ))}
          <button className="ghost" onClick={() => setMode("view")}>← Orqaga</button>
        </div>
      ) : (
        <div style={{ marginTop: 12 }}>
          <b>{mode === "cuff" ? "🔗 Kishanlash" : "🚨 Qo'shimcha kuchlarni chaqirish"} — sababni belgilang:</b>
          {ARREST_REASONS.map((r) => <button key={r.key} style={B} onClick={() => onResolve({ type: mode, reason: r.key }, searched)}>{r.label}</button>)}
          {!searched && <div className="muted">Noqonuniy buyum sababini tanlash uchun avval tintuv qilish kerak.</div>}
          <button className="ghost" onClick={() => setMode("view")}>← Orqaga</button>
        </div>
      )}
    </div>
  );
}
