import { useEffect, useState } from "react";
import { CAMERAS, LIMIT_KMH } from "./city.js";
import { todayStr } from "./documents.js";

/* Politsiya shtabidagi kompyuter: butun shahar kameralari va jarima yozish */
export default function Cctv({ getFeed, onFine, onClose }) {
  const [feed, setFeed] = useState([]), [cam, setCam] = useState(0), [sel, setSel] = useState(null);
  useEffect(() => { const up = () => setFeed(getFeed() || []); up(); const t = setInterval(up, 400); return () => clearInterval(t); }, []);
  const rows = feed.filter((c) => !cam || c.cam.id === cam).sort((a, b) => a.cam.id - b.cam.id);
  const cur = feed.find((c) => c.id === sel);
  return (
    <div className="panel modal" style={{ width: "min(760px,96vw)", maxHeight: "90vh", overflow: "auto" }}>
      <h3>🖥 Kuzatuv kameralari markazi — {CAMERAS.length} ta kamera</h3>
      <div className="muted">Bugungi sana: <b>{todayStr()}</b> · Tezlik chegarasi: <b>{LIMIT_KMH} km/soat</b>. Avtomobilni tanlang, qoidabuzarlik bo'lsa «Jarima yozish».</div>
      <div className="row" style={{ flexWrap: "wrap", gap: 4, margin: "8px 0" }}>
        <button className={cam ? "ghost" : ""} style={{ padding: "3px 9px" }} onClick={() => setCam(0)}>Hammasi</button>
        {CAMERAS.map((c) => <button key={c.id} className={cam === c.id ? "" : "ghost"} style={{ padding: "3px 9px" }} onClick={() => setCam(c.id)}>📹 {c.name}</button>)}
      </div>
      <div style={{ maxHeight: "34vh", overflow: "auto", display: "grid", gap: 4 }}>
        {rows.length === 0 && <div className="muted">Bu kameradan hozir avtomobil ko'rinmayapti.</div>}
        {rows.map((c) => (
          <div key={c.id} onClick={() => setSel(c.id)} style={{ display: "grid", gridTemplateColumns: "70px 1.2fr 1.4fr 90px 120px", gap: 8, alignItems: "center", padding: "6px 8px", borderRadius: 8, cursor: "pointer", background: sel === c.id ? "#1e3a5f" : "#0f1b2d", fontSize: 13 }}>
            <span>📹 {c.cam.name}</span><b>{c.plate}</b><span><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 5, background: c.color, marginRight: 6 }} />{c.model}</span>
            <span>{Math.round(c.kmh)} km/s</span><span>OSAGO: {c.osago}</span>
          </div>
        ))}
      </div>
      {cur && (
        <div style={{ marginTop: 10, paddingTop: 8, borderTop: "1px solid #334" }}>
          <div>Tanlangan: <b>{cur.plate}</b> — {cur.model} · hozirgi tezlik <b>{Math.round(cur.kmh)} km/soat</b> · OSAGO amal qilish muddati: <b>{cur.osago}</b></div>
          <div className="row" style={{ flexWrap: "wrap", marginTop: 6 }}>
            <button className="red" onClick={() => onFine(cur.id, "speed", cur.kmh)}>📝 Jarima yozish: tezlikni oshirish</button>
            <button className="red" onClick={() => onFine(cur.id, "osago", cur.kmh)}>📝 Jarima yozish: OSAGO muddati o'tgan</button>
          </div>
        </div>
      )}
      <div className="row" style={{ marginTop: 10 }}><button className="ghost" onClick={onClose}>Kompyuterdan turish</button></div>
    </div>
  );
}
