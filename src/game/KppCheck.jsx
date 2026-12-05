import { todayStr } from "./documents.js";

/* Chegara tekshiruvi: hujjatlar, to'liq tintuv va (yuk mashinasi bo'lsa) yuk ro'yxati */
export default function KppCheck({ data, n, total, gateName, onDecide, onCancel }) {
  return (
    <div className="panel modal" style={{ width: "min(700px,96vw)", maxHeight: "90vh", overflow: "auto" }}>
      <h3>🛃 {gateName} — avtomobil {n} / {total}</h3>
      <div className="muted">Bugungi sana: <b>{todayStr()}</b> · Turi: <b>{data.vlabel}</b></div>
      <div className="muted" style={{ margin: "6px 0" }}>{data.observed.map((o, i) => <div key={i}>👁 {o}</div>)}</div>
      <div style={{ display: "grid", gap: 8 }}>
        {data.docs.map((d, i) => (
          <div key={i} style={{ background: "#f8f6ee", color: "#222", borderRadius: 8, padding: 10, fontSize: 14 }}>
            <b>{d.title}</b>{d.rows.map(([k, v], j) => <div key={j}><span style={{ color: "#666" }}>{k}: </span>{v}</div>)}
          </div>
        ))}
      </div>
      <div className="m ai" style={{ marginTop: 8 }}>🔍 Haydovchi va avtomobilni to'liq tintuv qilish natijasi: {data.search.items.join(", ")}.</div>
      {data.cargo && (
        <div style={{ background: "#fff7e0", color: "#222", borderRadius: 8, padding: 10, marginTop: 8, fontSize: 14 }}>
          <b>📦 Shaharga olib kirilayotgan yuk ro'yxati (tekshiruv natijasi)</b>
          {data.cargo.map((c, i) => <div key={i}>• {c}</div>)}
        </div>
      )}
      <div className="row" style={{ marginTop: 12, flexWrap: "wrap" }}>
        <button className="green" onClick={() => onDecide("allow")}>✅ Ruxsat berish</button>
        <button className="red" onClick={() => onDecide("return")}>↩ Orqaga qaytarish</button>
        <button className="red" onClick={() => onDecide("backup")}>🚨 Qo'shimcha kuchlarni chaqirish</button>
        <button className="ghost" onClick={onCancel}>Bekor</button>
      </div>
    </div>
  );
}
