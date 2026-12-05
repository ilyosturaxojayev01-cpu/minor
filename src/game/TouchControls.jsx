import { useEffect, useRef, useState } from "react";
import { INPUT } from "./input.js";

const pressKey = (code) => window.dispatchEvent(new KeyboardEvent("keydown", { code })); // F / R — klaviatura tugmasi kabi ishlaydi
const R = 52;

function Joystick() {
  const base = useRef(), pid = useRef(null), [k, setK] = useState({ x: 0, y: 0 });
  const move = (e) => {
    const r = base.current.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    setK({ x: dx, y: dy });
    const m = Math.hypot(dx, dy) / R; if (m < 0.14) { INPUT.x = 0; INPUT.y = 0; } else { INPUT.x = dx / R; INPUT.y = -dy / R; }
  };
  const end = () => { pid.current = null; INPUT.x = 0; INPUT.y = 0; setK({ x: 0, y: 0 }); };
  return (
    <div ref={base} className="tc-joy"
      onPointerDown={(e) => { pid.current = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={(e) => { if (pid.current === e.pointerId) move(e); }} onPointerUp={end} onPointerCancel={end}>
      <div className="tc-knob" style={{ transform: `translate(${k.x}px, ${k.y}px)` }} />
    </div>
  );
}

/* Telefon/planshet uchun: chapda joystick, o'ngda tugmalar. Kamera — ekranni sudrab, masofa — ikki barmoq bilan */
export default function TouchControls({ driving, radar }) {
  const [run, setRun] = useState(false);
  useEffect(() => () => { INPUT.x = 0; INPUT.y = 0; INPUT.brake = false; INPUT.run = false; }, []);
  const hold = (key) => ({ onPointerDown: () => { INPUT[key] = true; }, onPointerUp: () => { INPUT[key] = false; }, onPointerCancel: () => { INPUT[key] = false; }, onPointerLeave: () => { INPUT[key] = false; } });
  return (
    <div className="tc">
      <Joystick />
      <div className="tc-btns">
        {radar && <button className="tc-btn" onPointerDown={() => pressKey("KeyR")}>📡</button>}
        {driving ? <button className="tc-btn red" {...hold("brake")}>🛑</button>
          : <button className={"tc-btn" + (run ? " on" : "")} onPointerDown={() => { INPUT.run = !INPUT.run; setRun(INPUT.run); }}>⚡</button>}
        <button className="tc-btn big" onPointerDown={() => pressKey("KeyF")}>🚗</button>
      </div>
    </div>
  );
}
