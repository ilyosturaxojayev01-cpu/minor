import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, useGLTF } from "@react-three/drei";
import * as THREE from "three";

/* ============ Protsedural teksturalar (canvas) ============ */
const cache = new Map();
function paint(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d");
  const r = (a, b) => a + Math.random() * (b - a);
  const fill = (col) => { g.fillStyle = col; g.fillRect(0, 0, S, S); };
  const speck = (n, lo, hi, sz = 2, al = 1) => { for (let i = 0; i < n; i++) { const v = r(lo, hi) | 0; g.fillStyle = `rgba(${v},${v},${v},${al})`; g.fillRect(r(0, S), r(0, S), sz, sz); } };
  if (kind === "brick") {
    fill("#b9b9b9");
    for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const v = r(190, 245) | 0; g.fillStyle = `rgb(${v},${v - 10},${v - 18})`; g.fillRect(x * 64 + (y % 2 ? 32 : 0) + 2, y * 32 + 2, 60, 28); }
    speck(900, 120, 255, 2, 0.35);
  } else if (kind === "block") {
    fill("#c8c8c8"); g.strokeStyle = "#9a9a9a"; g.lineWidth = 3;
    for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) g.strokeRect(x * 64 + (y % 2 ? 32 : 0), y * 32, 64, 32);
    speck(1400, 170, 250, 2, 0.4);
  } else if (kind === "facade") {
    fill("#e4e4e4"); speck(1200, 190, 250, 2, 0.3);
    g.fillStyle = "#f7f7f7"; g.fillRect(58, 44, 140, 164);
    const gr = g.createLinearGradient(0, 52, 0, 200); const lit = Math.random() < 0.45;
    gr.addColorStop(0, lit ? "#ffe6a8" : "#7fa6c9"); gr.addColorStop(1, lit ? "#ffc766" : "#1d3550");
    g.fillStyle = gr; g.fillRect(66, 52, 124, 148);
    g.fillStyle = "#f7f7f7"; g.fillRect(124, 52, 8, 148); g.fillRect(66, 112, 124, 7);
    g.fillStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.moveTo(66, 52); g.lineTo(120, 52); g.lineTo(66, 120); g.fill();
    g.fillStyle = "#bdbdbd"; g.fillRect(50, 208, 156, 8);
  } else if (kind === "asphalt") {
    fill("#4e5258"); speck(4000, 60, 140, 2, 0.6); speck(300, 150, 200, 1, 0.5);
  } else if (kind === "wood") {
    fill("#d9b98a");
    for (let x = 0; x < S; x += 32) { g.fillStyle = "rgba(60,35,10,.55)"; g.fillRect(x, 0, 3, S); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(90,55,20,${r(0.05, 0.18)})`; g.fillRect(x + r(4, 28), r(0, S), 1.5, r(20, 90)); } }
  } else if (kind === "board") {
    fill("#2c5b46"); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,255,255,${r(0.03, 0.14)})`; g.lineWidth = r(1, 4); g.beginPath(); g.moveTo(r(0, S), r(0, S)); g.lineTo(r(0, S), r(0, S)); g.stroke(); }
    g.fillStyle = "rgba(255,255,255,.75)"; g.font = "bold 30px sans-serif"; g.fillText("a² + b² = c²", 30, 80); g.fillText("Mavzu: Fizika", 30, 150);
  } else if (kind === "concrete") {
    fill("#c4c4c4"); speck(2500, 150, 235, 2, 0.5); g.strokeStyle = "rgba(0,0,0,.18)"; g.lineWidth = 3; g.strokeRect(1, 1, S - 2, S - 2);
  } else if (kind === "field") {
    fill("#6d4a2a"); for (let y = 0; y < S; y += 16) { g.fillStyle = y % 32 ? "#4e341c" : "#7d5832"; g.fillRect(0, y, S, 9); } speck(1500, 40, 120, 2, 0.4);
  }
  cache.set(kind, c); return c;
}
function makeTex(kind, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(paint(kind)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export const useTex = (k, rx, ry) => useMemo(() => makeTex(k, rx, ry), [k, rx, ry]);
const dark = (c, f = 0.6) => "#" + new THREE.Color(c).multiplyScalar(f).getHexString();

/* ============ Kichik yordamchilar ============ */
const B = ({ p = [0, 0, 0], s = [1, 1, 1], c = "#fff", m = 0.15, r = 0.6, e, ei = 0, rot, rad = 0.04 }) => (
  <RoundedBox args={s} radius={rad} smoothness={3} position={p} rotation={rot} castShadow receiveShadow>
    <meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e || "#000"} emissiveIntensity={ei} />
  </RoundedBox>
);
const C = ({ p = [0, 0, 0], r = 0.3, h = 1, c = "#fff", m = 0.15, ro = 0.6, rot, e, ei = 0, seg = 24 }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow><cylinderGeometry args={[r, r, h, seg]} />
    <meshStandardMaterial color={c} metalness={m} roughness={ro} emissive={e || "#000"} emissiveIntensity={ei} /></mesh>
);

/* ============ Tashqi .glb model (bo'lsa) ============ */
export const CAR_GLB = { url: "/models/car.glb", scale: 1, rotY: 0 };
const existsCache = new Map();
function useExists(url) {
  const [ok, setOk] = useState(existsCache.get(url)?.v === true);
  useEffect(() => {
    let e = existsCache.get(url);
    if (!e) {
      e = { v: false, p: fetch(url, { method: "HEAD" }).then((r) => r.ok && !(r.headers.get("content-type") || "").includes("text/html")).catch(() => false) };
      e.p.then((v) => { e.v = v; });
      existsCache.set(url, e);
    }
    let off = false; e.p.then((v) => { if (!off) setOk(v); });
    return () => { off = true; };
  }, [url]);
  return ok;
}
function Glb({ url, scale = 1, rotY = 0 }) {
  const { scene } = useGLTF(url); const o = useMemo(() => { const c = scene.clone(true); c.traverse((x) => { if (x.isMesh) { x.castShadow = x.receiveShadow = true; } }); return c; }, [scene]);
  return <primitive object={o} scale={scale} rotation={[0, rotY, 0]} />;
}

/* ============ Haqqoniy mashina ============ */
let _plate = null;
function plateTex() {
  if (_plate) return _plate;
  const c = document.createElement("canvas"); c.width = 256; c.height = 64; const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 64); g.strokeStyle = "#111"; g.lineWidth = 4; g.strokeRect(2, 2, 252, 60);
  g.fillStyle = "#111"; g.font = "bold 40px sans-serif"; g.textAlign = "center"; g.fillText("01 A 777 AA", 128, 46);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; _plate = t; return t;
}
let _carGeo = null;
export function CarModel({ color = "#dc2626", beacon = false }) {
  const has = useExists(CAR_GLB.url);
  const { body, glass } = useMemo(() => {
    if (_carGeo) return _carGeo;
    const s = new THREE.Shape();
    s.moveTo(-2.05, 0.32); s.lineTo(2.05, 0.32); s.lineTo(2.1, 0.7); s.quadraticCurveTo(2.1, 0.88, 1.7, 0.92); s.lineTo(0.75, 1.0);
    s.lineTo(0.25, 1.46); s.lineTo(-1.15, 1.46); s.lineTo(-1.65, 1.0); s.lineTo(-2.0, 0.96); s.quadraticCurveTo(-2.1, 0.9, -2.1, 0.7); s.closePath();
    const b = new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 4, curveSegments: 14 }); b.translate(0, 0, -0.8);
    const gs = new THREE.Shape(); gs.moveTo(0.68, 1.04); gs.lineTo(0.27, 1.42); gs.lineTo(-1.12, 1.42); gs.lineTo(-1.58, 1.04); gs.closePath();
    const gl = new THREE.ExtrudeGeometry(gs, { depth: 1.82, bevelEnabled: false }); gl.translate(0, 0, -0.91);
    _carGeo = { body: b, glass: gl }; return _carGeo;
  }, []);
  const plate = useMemo(plateTex, []);
  if (has) return <Glb url={CAR_GLB.url} scale={CAR_GLB.scale} rotY={CAR_GLB.rotY} />;
  return (
    <group>
      <mesh geometry={body} castShadow receiveShadow><meshPhysicalMaterial color={color} metalness={0.6} roughness={0.28} clearcoat={1} clearcoatRoughness={0.08} /></mesh>
      <mesh geometry={glass} castShadow><meshPhysicalMaterial color="#10202e" metalness={0.2} roughness={0.05} clearcoat={1} /></mesh>
      {[-1, 1].flatMap((a) => [-1, 1].map((b) => (
        <group key={a + "_" + b} position={[a * 1.3, 0.38, b * 0.8]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow><cylinderGeometry args={[0.38, 0.38, 0.3, 24]} /><meshStandardMaterial color="#141414" roughness={0.95} /></mesh>
          <mesh position={[0, b * 0.0 + 0.0, 0]}><cylinderGeometry args={[0.24, 0.24, 0.32, 20]} /><meshStandardMaterial color="#cfd6dd" metalness={0.9} roughness={0.2} /></mesh>
          <mesh position={[0, 0.17 * b, 0]}><cylinderGeometry args={[0.07, 0.07, 0.04, 12]} /><meshStandardMaterial color="#555" metalness={0.8} /></mesh>
        </group>
      )))}
      {[-0.52, 0.52].map((z) => <B key={"h" + z} p={[2.1, 0.74, z]} s={[0.1, 0.16, 0.38]} c="#fffbe0" e="#fff2a0" ei={3} rad={0.03} />)}
      {[-0.52, 0.52].map((z) => <B key={"t" + z} p={[-2.12, 0.78, z]} s={[0.08, 0.14, 0.4]} c="#ff2a2a" e="#ff0000" ei={2.2} rad={0.03} />)}
      <B p={[2.13, 0.52, 0]} s={[0.08, 0.2, 0.9]} c="#111" rad={0.03} />
      <B p={[2.14, 0.38, 0]} s={[0.12, 0.12, 1.5]} c="#1a1a1a" rad={0.04} />
      <B p={[-2.14, 0.38, 0]} s={[0.12, 0.12, 1.5]} c="#1a1a1a" rad={0.04} />
      <mesh position={[-2.17, 0.55, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.5, 0.125]} /><meshStandardMaterial map={plate} /></mesh>
      {[-1, 1].map((z) => <B key={"m" + z} p={[0.55, 1.07, z * 1.0]} s={[0.14, 0.1, 0.16]} c={color} m={0.5} rad={0.03} />)}
      {[-1, 1].map((z) => <B key={"d" + z} p={[-0.3, 0.9, z * 0.89]} s={[0.02, 0.5, 0.02]} c="#00000066" />)}
      {[-1, 1].map((z) => <B key={"hd" + z} p={[0.25, 0.95, z * 0.9]} s={[0.22, 0.04, 0.03]} c="#c9d1d8" m={0.9} />)}
      {beacon && <mesh position={[-0.4, 1.58, 0]}><sphereGeometry args={[0.18, 12, 12]} /><meshStandardMaterial color="#f00" emissive="#f00" emissiveIntensity={4} /></mesh>}
    </group>
  );
}

/* ============ Lokatsiya jismlari (props) ============ */
export function kindOf(prof, def) {
  if (def[7]) return def[7];
  const [x, z, w, h, d, c] = def;
  if (c === "#0f5132") return "board";
  if (prof.traffic && w >= 50) return "road";
  if (h < 0.3) return prof.id === "fermer" ? "field" : "concrete";
  if (w <= 0.6 && h >= 4) return "pole";
  if (prof.id === "harbiy") return h <= 1.6 ? "sandbag" : h >= 3 && w <= 4 ? "tent" : "concrete";
  if (prof.id === "fermer") return h >= 3 ? "barn" : "hay";
  if (prof.id === "quruvchi" && w >= 8) return "blockwall";
  if (d <= 0.5 && w >= 8) return h >= 4 ? "wall" : "brick";
  if (h >= 3 && w >= 3) return "building";
  return "crate";
}
const FaceBox = ({ size, y, cfront, cside, map, mapSide, extra }) => (
  <mesh position={[0, y, 0]} castShadow receiveShadow><boxGeometry args={size} />
    {[mapSide, mapSide, null, null, map, map].map((m, i) => <meshStandardMaterial key={i} attach={`material-${i}`} color={m ? cfront : cside} map={m || undefined} roughness={0.9} />)}{extra}</mesh>
);
function Building({ w, h, d, c }) {
  const f = useTex("facade", Math.max(1, w / 2.6), Math.max(1, h / 2.8)), s = useTex("facade", Math.max(1, d / 2.6), Math.max(1, h / 2.8));
  return (<group>
    <FaceBox size={[w, h, d]} y={h / 2} cfront={c} cside={dark(c)} map={f} mapSide={s} />
    <B p={[0, h + 0.12, 0]} s={[w + 0.3, 0.24, d + 0.3]} c="#8d8d8d" r={0.9} />
    {w >= 4 && <><B p={[0, 1, d / 2 + 0.04]} s={[1.3, 2, 0.1]} c="#4b3426" r={0.7} /><B p={[0, 2.15, d / 2 + 0.2]} s={[2, 0.12, 0.6]} c="#6b7280" /></>}
  </group>);
}
function Wall({ w, h, d, c, kind }) {
  const t = useTex(kind === "wall" ? "facade" : kind === "blockwall" ? "block" : "brick", Math.max(1, w / (kind === "wall" ? 2.6 : 2)), Math.max(1, h / (kind === "wall" ? 2.8 : 2)));
  return (<group><FaceBox size={[w, h, d]} y={h / 2} cfront={c} cside={dark(c)} map={t} mapSide={t} /><B p={[0, h + 0.06, 0]} s={[w + 0.1, 0.12, d + 0.1]} c="#9a9a9a" r={0.9} /></group>);
}
function Road({ w, d }) {
  const t = useTex("asphalt", w / 6, d / 6);
  return (<group><mesh position={[0, 0.03, 0]} receiveShadow><boxGeometry args={[w, 0.06, d]} /><meshStandardMaterial map={t} roughness={0.95} /></mesh>
    {[-1, 1].map((s) => <B key={s} p={[0, 0.1, s * (d / 2 + 0.25)]} s={[w, 0.2, 0.5]} c="#b8b8b8" r={0.9} />)}</group>);
}
function Board({ w, h, d }) {
  const t = useTex("board", 1, 1);
  return (<group position={[0, h / 2 + 0.6, 0]}><B s={[w, h, d]} c="#7a5230" r={0.7} /><mesh position={[0, 0, d / 2 + 0.01]}><planeGeometry args={[w - 0.5, h - 0.5]} /><meshStandardMaterial map={t} roughness={0.9} /></mesh>
    <B p={[0, -h / 2 - 0.08, d / 2 + 0.1]} s={[w - 0.5, 0.08, 0.25]} c="#7a5230" /></group>);
}
function Pole({ h }) { return (<group><C p={[0, h / 2, 0]} r={0.22} h={h} c="#6b4f2a" ro={0.95} />
  <B p={[0, h - 0.8, 0]} s={[3.2, 0.2, 0.2]} c="#5c4325" />{[-1.4, 0, 1.4].map((x) => <C key={x} p={[x, h - 0.55, 0]} r={0.1} h={0.35} c="#d0d6dc" m={0.2} />)}</group>); }
function Sandbags({ w, h, d, c }) {
  const rows = Math.max(1, Math.round(h / 0.34)), n = Math.max(1, Math.round(w / 0.9)), els = [];
  for (let y = 0; y < rows; y++) for (let i = 0; i < n; i++) {
    const v = 0.85 + ((i * 7 + y * 13) % 5) * 0.05; els.push(<B key={y + "_" + i} p={[-w / 2 + 0.45 + i * (w / n) + (y % 2 ? 0.4 : 0), 0.17 + y * 0.33, 0]} s={[0.9, 0.34, d * 0.9]} c={"#" + new THREE.Color("#a99468").multiplyScalar(v).getHexString()} r={1} rad={0.14} />);
  }
  return <group>{els}</group>;
}
function Tent({ w, h, d, c }) { return (<group><B p={[0, h * 0.22, 0]} s={[w, h * 0.44, d]} c={c} r={1} /><mesh position={[0, h * 0.44 + h * 0.28, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[w * 0.78, h * 0.56, 4]} /><meshStandardMaterial color={c} roughness={1} /></mesh><B p={[0, h * 0.18, d / 2 + 0.02]} s={[w * 0.35, h * 0.34, 0.06]} c="#1f2a14" /></group>); }
function Barn({ w, h, d }) {
  const t = useTex("wood", w / 3, h / 3), a = 0.45, hw = w / 2, L = hw / Math.cos(a) + 0.3;
  const tri = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(0, hw * Math.tan(a)); return s; }, [hw]);
  return (<group><FaceBox size={[w, h, d]} y={h / 2} cfront="#a8442f" cside="#7e2f20" map={t} mapSide={t} />
    {[-1, 1].map((s) => <mesh key={s} position={[s * hw / 2, h + (hw / 2) * Math.tan(a) + 0.05, 0]} rotation={[0, 0, -s * a]} castShadow><boxGeometry args={[L, 0.18, d + 0.7]} /><meshStandardMaterial color="#4a4a4a" roughness={0.8} /></mesh>)}
    {[d / 2, -d / 2].map((z, i) => <mesh key={i} position={[0, h, z + (i ? -0.01 : 0.01)]} rotation={[0, i ? Math.PI : 0, 0]}><shapeGeometry args={[tri]} /><meshStandardMaterial map={t} color="#a8442f" side={THREE.DoubleSide} /></mesh>)}
    <B p={[0, 1.2, d / 2 + 0.05]} s={[2, 2.4, 0.1]} c="#e8e0d0" /></group>);
}
function Field({ w, d }) { const t = useTex("field", w / 3, d / 3); return <mesh position={[0, 0.04, 0]} receiveShadow><boxGeometry args={[w, 0.08, d]} /><meshStandardMaterial map={t} roughness={1} /></mesh>; }
function Hay({ w, h }) { return (<group>{[-0.8, 0.8].map((x) => <C key={x} p={[x, 0.75, 0]} r={0.75} h={1.4} c="#d9b44a" ro={1} rot={[0, 0, Math.PI / 2]} />)}<C p={[0, 1.7, 0]} r={0.75} h={1.4} c="#cfa83f" ro={1} rot={[0, 0, Math.PI / 2]} /></group>); }
function Crate({ w, h, d, c }) {
  const wood = c === "#a16207" || c === "#a1620f"; const t = useTex(wood ? "wood" : "concrete", Math.max(1, w / 2), Math.max(1, h / 2));
  return <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial map={t} color={wood ? "#c98a3a" : c} roughness={0.9} /></mesh>;
}
function Sign({ text, w, h, d }) {
  const t = useMemo(() => { const cv = document.createElement("canvas"); cv.width = 512; cv.height = 96; const g = cv.getContext("2d");
    g.fillStyle = "#13294b"; g.fillRect(0, 0, 512, 96); g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(4, 4, 504, 88);
    g.fillStyle = "#fff"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 50, 490);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx; }, [text]);
  const sw = Math.min(w * 0.85, 9);
  return <mesh position={[0, Math.min(h - 0.8, 4.2), d / 2 + 0.1]}><planeGeometry args={[sw, sw * 96 / 512]} /><meshStandardMaterial map={t} emissive="#ffffff" emissiveMap={t} emissiveIntensity={0.35} /></mesh>;
}
function Flag({ w, h }) {
  return (<group position={[w / 2 - 0.5, h, 0]}><C p={[0, 1.6, 0]} r={0.05} h={3.2} c="#ddd" m={0.8} />
    {[["#1d70b8", 3.05], ["#ffffff", 2.85], ["#1eb53a", 2.65]].map(([c, y], i) => <mesh key={i} position={[0.45, y, 0]}><planeGeometry args={[0.9, 0.2]} /><meshStandardMaterial color={c} side={THREE.DoubleSide} /></mesh>)}</group>);
}
function Tower({ h, c }) {
  return (<group>{[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, z], i) => <C key={i} p={[x * 1.1, h / 2, z * 1.1]} r={0.12} h={h} c="#5b4a30" ro={1} />)}
    {[0.3, 0.55, 0.8].map((k) => <B key={k} p={[0, h * k, 0]} s={[2.4, 0.1, 2.4]} c="#6b5b3a" />)}
    <B p={[0, h + 0.8, 0]} s={[3.2, 1.6, 3.2]} c={c} r={1} /><B p={[0, h + 1.0, 1.62]} s={[2.4, 0.5, 0.05]} c="#10202e" />
    <mesh position={[0, h + 2.1, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[2.8, 1.1, 4]} /><meshStandardMaterial color="#3b4220" roughness={1} /></mesh></group>);
}
function Truck({ w, h, d, c }) {
  return (<group><B p={[w * 0.33, h * 0.45, 0]} s={[w * 0.3, h * 0.8, d]} c={c} m={0.4} r={0.5} /><B p={[w * 0.4, h * 0.6, 0]} s={[w * 0.12, h * 0.35, d * 0.9]} c="#10202e" m={0.2} r={0.1} />
    <B p={[-w * 0.16, h * 0.55, 0]} s={[w * 0.62, h * 0.9, d * 0.95]} c={dark(c, 0.8)} r={0.9} />
    {[-0.3, 0.05, 0.4].map((k) => [-1, 1].map((z) => <C key={k + "_" + z} p={[w * k, h * 0.2, z * d * 0.5]} r={h * 0.2} h={0.3} c="#141414" ro={1} rot={[Math.PI / 2, 0, 0]} />))}</group>);
}
function Crane({ h }) {
  return (<group><B p={[0, h / 2, 0]} s={[0.8, h, 0.8]} c="#f59e0b" m={0.3} /><B p={[0, h + 0.2, 0]} s={[12, 0.5, 0.6]} c="#f59e0b" m={0.3} />
    <B p={[-6.5, h + 0.1, 0]} s={[1.6, 1.2, 1]} c="#6b7280" /><B p={[0, h + 1.1, 0]} s={[0.8, 1.6, 0.8]} c="#f59e0b" />
    <C p={[4, h - 3, 0]} r={0.03} h={6} c="#222" /><B p={[4, h - 6.2, 0]} s={[0.4, 0.4, 0.4]} c="#dc2626" /><B p={[0, 0.3, 0]} s={[3, 0.6, 3]} c="#9ca3af" /></group>);
}

/* ============ Ichiga kiriladigan bino (devor + tom + eshik) ============ */
export const PLAYER = { x: 0, z: 0 }; // o'yinchi o'rni (bino tomini yashirish uchun)
function Hall({ w, h, d, c, label }) {
  const T = 0.5, DW = 4, DH = Math.min(3, h - 0.8), seg = (w - DW) / 2;
  const f = useTex("facade", Math.max(1, w / 2.6), Math.max(1, h / 2.8)), s = useTex("facade", Math.max(1, d / 2.6), Math.max(1, h / 2.8));
  const fs = useTex("facade", Math.max(1, seg / 2.6), Math.max(1, h / 2.8)), fl = useTex("facade", Math.max(1, DW / 2.6), Math.max(1, (h - DH) / 2.8));
  const g = useRef(), roof = useRef(), v = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!g.current || !roof.current) return; g.current.getWorldPosition(v);
    roof.current.visible = !(Math.abs(PLAYER.x - v.x) < w / 2 - 0.2 && Math.abs(PLAYER.z - v.z) < d / 2 - 0.2);
  });
  const wall = (key, size, pos, map, mapSide) => <group key={key} position={pos}><FaceBox size={size} y={0} cfront={c} cside={dark(c)} map={map} mapSide={mapSide} /></group>;
  return (
    <group ref={g}>
      {wall("n", [w, h, T], [0, h / 2, -d / 2 + T / 2], f, s)}
      {wall("w", [T, h, d], [-w / 2 + T / 2, h / 2, 0], f, s)}
      {wall("e", [T, h, d], [w / 2 - T / 2, h / 2, 0], f, s)}
      {wall("sl", [seg, h, T], [-(DW / 2 + seg / 2), h / 2, d / 2 - T / 2], fs, s)}
      {wall("sr", [seg, h, T], [DW / 2 + seg / 2, h / 2, d / 2 - T / 2], fs, s)}
      {wall("lin", [DW, h - DH, T], [0, DH + (h - DH) / 2, d / 2 - T / 2], fl, s)}
      <mesh position={[0, 0.12, 0]} receiveShadow><boxGeometry args={[w - T, 0.02, d - T]} /><meshStandardMaterial color="#d9d4c7" roughness={0.9} /></mesh>
      <group ref={roof}><B p={[0, h + 0.15, 0]} s={[w + 0.4, 0.3, d + 0.4]} c="#8d8d8d" r={0.9} /></group>
      <B p={[0, 0.2, d / 2 + 0.6]} s={[DW, 0.08, 1.2]} c="#b8b8b8" r={0.9} />
      <pointLight position={[0, h - 1, 0]} intensity={22} distance={Math.max(w, d) * 0.9} decay={1.6} color="#fff4e0" />
      {label && <Sign text={label} w={Math.min(w, 14)} h={h} d={d} />}
    </group>
  );
}
function Computer() {
  const wallTex = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const g = cv.getContext("2d");
    g.fillStyle = "#06121f"; g.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i * 3 + j * 5) % 7 ? "#0e3a5a" : "#1f5f3a"; g.fillRect(8 + j * 126, 8 + i * 62, 118, 54); g.fillStyle = "#ef4444"; g.fillRect(14 + j * 126, 14 + i * 62, 6, 6); }
    g.fillStyle = "#7dd3fc"; g.font = "bold 20px sans-serif"; g.fillText("CCTV", 440, 246);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <group>
      <B p={[0, 0.75, 0]} s={[3, 0.12, 1.2]} c="#6b4f2a" r={0.7} />
      {[-1.4, 1.4].map((x) => <B key={x} p={[x, 0.37, 0]} s={[0.1, 0.75, 1.0]} c="#4b3a22" />)}
      <B p={[0, 1.22, -0.2]} s={[1.3, 0.75, 0.07]} c="#111" /><B p={[0, 0.95, -0.2]} s={[0.12, 0.3, 0.1]} c="#222" />
      <mesh position={[0, 1.22, -0.16]}><planeGeometry args={[1.2, 0.65]} /><meshStandardMaterial color="#0b3a5c" emissive="#38bdf8" emissiveIntensity={1.1} /></mesh>
      <B p={[0, 0.83, 0.3]} s={[0.7, 0.04, 0.22]} c="#222" />
      <B p={[0, 0.5, 1.0]} s={[0.6, 0.08, 0.6]} c="#1f2937" /><B p={[0, 0.95, 1.28]} s={[0.6, 0.8, 0.08]} c="#1f2937" /><C p={[0, 0.25, 1.0]} r={0.05} h={0.5} c="#555" />
      <mesh position={[0, 2.5, -0.7]}><planeGeometry args={[4.4, 2.2]} /><meshStandardMaterial map={wallTex} emissive="#ffffff" emissiveMap={wallTex} emissiveIntensity={0.8} /></mesh>
    </group>
  );
}

/* Shtab ichidagi to'siq (eshik oralig'i bilan) va qamoqxona panjarasi */
export const PART_DOOR = { off: 3, w: 2.5 };
function Partition({ w, h, d, c }) {
  const n0 = -d / 2, g0 = PART_DOOR.off - PART_DOOR.w / 2, g1 = PART_DOOR.off + PART_DOOR.w / 2, n1 = d / 2, dh = Math.min(2.6, h - 0.5);
  return (
    <group>
      <B p={[0, h / 2, (n0 + g0) / 2]} s={[w, h, g0 - n0]} c={c} r={0.9} />
      {n1 - g1 > 0.01 && <B p={[0, h / 2, (g1 + n1) / 2]} s={[w, h, n1 - g1]} c={c} r={0.9} />}
      <B p={[0, dh + (h - dh) / 2, PART_DOOR.off]} s={[w, h - dh, PART_DOOR.w]} c={c} r={0.9} />
      <B p={[0, dh, PART_DOOR.off]} s={[w + 0.1, 0.08, PART_DOOR.w + 0.1]} c="#4b3426" />
    </group>
  );
}
function Bars({ w, h, d }) {
  const n = Math.round(w / 0.32);
  return (
    <group>
      {Array.from({ length: n + 1 }).map((_, i) => <mesh key={i} position={[-w / 2 + (i * w) / n, h / 2, 0]} castShadow><cylinderGeometry args={[0.035, 0.035, h, 8]} /><meshStandardMaterial color="#2a2d33" metalness={0.85} roughness={0.35} /></mesh>)}
      {[0.12, 1.0, h - 0.08].map((y) => <B key={y} p={[0, y, 0]} s={[w, 0.09, d]} c="#1b1d22" m={0.8} />)}
      <B p={[0, h + 0.05, 0]} s={[w, 0.1, d + 0.2]} c="#111" />
    </group>
  );
}
export function PropMesh({ prof, def }) {
  const [x, z, w, h, d, c, label] = def, k = kindOf(prof, def);
  return (<group position={[x, 0, z]}>
    {k === "building" && <Building w={w} h={h} d={d} c={c} />}
    {k === "hall" && <Hall w={w} h={h} d={d} c={c} label={label} />}{k === "computer" && <Computer />}{k === "partition" && <Partition w={w} h={h} d={d} c={c} />}{k === "bars" && <Bars w={w} h={h} d={d} />}
    {k === "barracks" && <><Building w={w} h={h} d={d} c={c} /><Flag w={w} h={h} /></>}
    {label && (k === "building" || k === "barracks") && <Sign text={label} w={w} h={h} d={d} />}
    {(k === "wall" || k === "brick" || k === "blockwall") && <Wall w={w} h={h} d={d} c={k === "blockwall" ? "#ffffff" : c} kind={k} />}
    {k === "road" && <Road w={w} d={d} />}{k === "board" && <Board w={w} h={h} d={d} />}{k === "pole" && <Pole h={h} />}
    {k === "sandbag" && <Sandbags w={w} h={h} d={d} c={c} />}{k === "tent" && <Tent w={w} h={h} d={d} c={c} />}
    {k === "tower" && <Tower h={h} c={c} />}{k === "truck" && <Truck w={w} h={h} d={d} c={c} />}{k === "crane" && <Crane h={h} />}
    {k === "barn" && <Barn w={w} h={h} d={d} />}{k === "field" && <Field w={w} d={d} />}{k === "hay" && <Hay w={w} h={h} />}
    {(k === "crate" || k === "concrete") && <Crate w={w} h={h} d={d} c={c} />}
  </group>);
}

export function TankModel({ color = "#556b2f", burnt = false, scale = 1 }) {
  const c = burnt ? "#1c1c1c" : color;
  return (<group scale={scale}>
    <B p={[0, 0.85, 0]} s={[2.3, 0.7, 4.3]} c={c} m={0.3} r={0.55} rad={0.15} />
    <B p={[0, 0.95, 2.25]} s={[2.0, 0.5, 0.7]} c={c} m={0.3} r={0.55} rot={[0.45, 0, 0]} />
    {[-1, 1].map((sd) => (<group key={sd} position={[sd * 1.45, 0, 0]}>
      <B p={[0, 0.55, 0]} s={[0.7, 0.85, 4.8]} c="#262626" r={0.9} rad={0.3} />
      {[-1.8, -0.9, 0, 0.9, 1.8].map((zz) => <C key={zz} p={[sd * 0.37, 0.48, zz]} r={0.34} h={0.12} c="#3a3a3a" rot={[0, 0, Math.PI / 2]} />)}
    </group>))}
    <C p={[0, 1.55, -0.2]} r={1.0} h={0.55} c={c} m={0.3} ro={0.55} seg={28} />
    <B p={[0, 1.55, 0.95]} s={[1.1, 0.6, 0.8]} c={c} m={0.3} />
    <C p={[0, 1.58, 2.8]} r={0.12} h={3.6} c="#2b2f2b" m={0.6} ro={0.4} rot={[Math.PI / 2, 0, 0]} />
    <C p={[0, 1.58, 4.6]} r={0.19} h={0.35} c="#222" m={0.6} rot={[Math.PI / 2, 0, 0]} />
    <C p={[-0.45, 1.95, -0.55]} r={0.28} h={0.12} c={c} /><C p={[0.7, 2.6, -1.0]} r={0.02} h={2.2} c="#222" />
    {!burnt && <B p={[0, 1.2, -2.1]} s={[1.8, 0.3, 0.4]} c="#3a3a30" r={1} />}
  </group>);
}

export function Tree({ p, s = 1 }) {
  const g = ["#2f7d32", "#3b9140", "#2a6d2e"];
  return (<group position={p} scale={s}><C p={[0, 1, 0]} r={0.25} h={2} c="#5b3b1e" ro={1} />
    {[[0, 2.6, 0, 1.4], [0.3, 3.4, 0.1, 1.05], [-0.1, 4.1, 0, 0.7]].map(([x, y, z, r], i) => <mesh key={i} position={[x, y, z]} castShadow><icosahedronGeometry args={[r, 1]} /><meshStandardMaterial color={g[i]} roughness={1} flatShading /></mesh>)}</group>);
}

/* ============ Vazifa obyektlari (tafsilotli modellar) ============ */
export function TargetModel({ label, color, size, done }) {
  const L = label.toLowerCase();
  const T = useRef(); useFrame((s) => { if (T.current) T.current.intensity = 1.5 + Math.sin(s.clock.elapsedTime * 6) * 0.8; });
  if (/kazarma/.test(L)) return <group><B p={[0, 1.1, 0]} s={[1.5, 2.2, 0.15]} c="#3b2a1a" /><mesh position={[0, 1.1, 0.12]}><boxGeometry args={[1.8, 2.4, 0.04]} /><meshBasicMaterial color="#22c55e" transparent opacity={0.2} /></mesh></group>;
  if (/tankka/.test(L)) return done ? null : <TankModel scale={0.95} />;
  if (/dushman tank/.test(L)) return <TankModel color="#7b7a66" burnt={done} scale={0.95} />;
  if (/daftar/.test(L)) return <group>{[["#2563eb", 0], ["#16a34a", 0.1], ["#dc2626", 0.2]].map(([c, y], i) => <B key={i} p={[0.05 * i, 0.06 + y, 0]} s={[0.9, 0.1, 0.65]} c={c} />)}</group>;
  if (/dori/.test(L)) return <group><B p={[0, 0.06, 0]} s={[0.9, 0.04, 0.7]} c="#f8fafc" /><C p={[0.25, 0.28, 0]} r={0.14} h={0.4} c="#f59e0b" ro={0.4} /><C p={[0.25, 0.5, 0]} r={0.15} h={0.06} c="#fff" /><B p={[-0.2, 0.1, 0]} s={[0.4, 0.06, 0.5]} c="#e5e7eb" /></group>;
  if (/yong'in avtomobil/.test(L)) return <group><Truck w={6} h={2.4} d={2.4} c="#dc2626" /><B p={[-0.3, 2.6, 0]} s={[3.2, 0.12, 0.5]} c="#d1d5db" m={0.8} /><B p={[2.1, 2.3, 0]} s={[0.4, 0.15, 1.6]} c="#2563eb" e="#2563eb" ei={2} /></group>;
  if (/mijoz/.test(L)) return <group><C p={[0, 0.8, 0]} r={0.95} h={0.08} c="#c98a3a" ro={0.7} /><C p={[0, 0.4, 0]} r={0.08} h={0.8} c="#5b3b1e" />{[-0.45, 0.45].map((x) => <group key={x}><C p={[x, 0.86, 0]} r={0.22} h={0.03} c="#f8fafc" /><mesh position={[x, 0.95, 0]}><sphereGeometry args={[0.14, 12, 8]} /><meshStandardMaterial color="#d97706" /></mesh></group>)}</group>;
  if (/hosil/.test(L)) return <group><C p={[0, 0.25, 0]} r={0.55} h={0.5} c="#8b5a2b" ro={1} />{[[-0.2, 0.2], [0.2, 0.1], [0, -0.25], [0.15, -0.1], [-0.25, -0.1]].map(([x, z], i) => <mesh key={i} position={[x, 0.55, z]} castShadow><sphereGeometry args={[0.17, 12, 10]} /><meshStandardMaterial color="#dc2626" roughness={0.4} /></mesh>)}</group>;
  if (/transformator/.test(L)) return <group><B p={[0, 0.9, 0]} s={[1.5, 1.8, 1.3]} c="#7b8794" m={0.5} />{[-0.45, 0, 0.45].map((x) => <C key={x} p={[x, 2.05, 0]} r={0.1} h={0.5} c="#e5e7eb" m={0.2} />)}<B p={[0, 1.1, 0.67]} s={[0.5, 0.35, 0.02]} c="#facc15" /></group>;
  if (/shina/.test(L)) return <group><mesh position={[0, 0.5, 0]} castShadow><torusGeometry args={[0.45, 0.2, 16, 28]} /><meshStandardMaterial color="#141414" roughness={1} /></mesh><C p={[0, 0.5, 0]} r={0.3} h={0.1} c="#cfd6dd" m={0.9} ro={0.2} rot={[Math.PI / 2, 0, 0]} /></group>;
  if (/sement/.test(L)) return <group><B p={[0, 0.4, 0]} s={[0.9, 0.8, 0.5]} c="#9ca3af" r={1} rad={0.12} /><B p={[0, 0.5, 0.26]} s={[0.5, 0.25, 0.02]} c="#dc2626" /></group>;
  if (/radar/.test(L)) return <group><C p={[0, 1.2, 0]} r={0.08} h={2.4} c="#555" m={0.8} /><mesh position={[0, 2.5, 0]} rotation={[-0.9, 0, 0]} castShadow><sphereGeometry args={[0.8, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.3]} /><meshStandardMaterial color="#c0392b" side={THREE.DoubleSide} metalness={0.4} roughness={0.4} /></mesh><B p={[0, 0.2, 0]} s={[1.2, 0.4, 1.2]} c="#444" /><mesh position={[0, 3.1, 0]}><sphereGeometry args={[0.08]} /><meshStandardMaterial color="#f00" emissive="#f00" emissiveIntensity={4} /></mesh></group>;
  if (/radio/.test(L)) return <group><B p={[0, 0.4, 0]} s={[1.1, 0.8, 0.6]} c="#3a4a2a" m={0.3} /><C p={[0.4, 1.3, 0]} r={0.03} h={1.4} c="#222" m={0.8} /><B p={[-0.15, 0.5, 0.31]} s={[0.5, 0.3, 0.02]} c="#7cf09a" e="#7cf09a" ei={1.2} /><C p={[0.3, 0.45, 0.32]} r={0.09} h={0.08} c="#d4a017" rot={[Math.PI / 2, 0, 0]} /></group>;
  if (/yarador|tibbiy/.test(L)) return <group><B p={[0, 0.3, 0]} s={[1.3, 0.6, 0.9]} c="#f4f4f4" /><B p={[0, 0.62, 0.0]} s={[0.5, 0.04, 0.14]} c="#d11" /><B p={[0, 0.62, 0.0]} s={[0.14, 0.04, 0.5]} c="#d11" /></group>;
  if (/aralashtir/.test(L)) return <group><C p={[0, 0.75, 0]} r={0.55} h={0.9} c="#e0a31b" m={0.4} rot={[0, 0, 0.35]} /><B p={[0, 0.15, 0]} s={[1.2, 0.3, 0.9]} c="#444" /><C p={[0.35, 1.35, 0]} r={0.35} h={0.1} c="#8a8f98" m={0.8} rot={[0, 0, 0.35]} /></group>;
  if (/gazoblok/.test(L)) return <group>{[0, 1, 2].map((i) => <B key={i} p={[0, 0.2 + i * 0.4, 0]} s={[1.6, 0.4, 0.8]} c="#ecebe6" r={0.95} />)}<B p={[0.1, 1.4, 0]} s={[1.4, 0.35, 0.7]} c="#e5e3dc" r={0.95} /></group>;
  if (/uroven|sath/.test(L)) return <group><B p={[0, 0.12, 0]} s={[1.7, 0.24, 0.3]} c="#22c55e" m={0.3} /><B p={[0, 0.26, 0.0]} s={[0.4, 0.06, 0.18]} c="#fde68a" e="#fde68a" ei={0.6} /></group>;
  if (/lavabo|qo'l/.test(L)) return <group><B p={[0, 0.45, 0]} s={[1.4, 0.9, 0.8]} c="#f1f5f9" /><B p={[0, 0.93, 0]} s={[1.0, 0.1, 0.5]} c="#cbd5e1" m={0.6} /><C p={[0, 1.2, -0.25]} r={0.04} h={0.5} c="#d0d6dc" m={0.9} ro={0.2} /><C p={[0, 1.42, -0.1]} r={0.03} h={0.3} c="#d0d6dc" m={0.9} ro={0.2} rot={[Math.PI / 2, 0, 0]} /></group>;
  if (/bemor|ko'rik/.test(L)) return <group><B p={[0, 0.45, 0]} s={[2.5, 0.12, 1.2]} c="#e5e7eb" m={0.5} />{[[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]].map(([x, z], i) => <C key={i} p={[x, 0.22, z]} r={0.05} h={0.45} c="#9ca3af" m={0.8} />)}<B p={[0, 0.62, 0]} s={[2.4, 0.22, 1.1]} c="#e8f0ff" r={1} rad={0.1} /><mesh position={[-0.2, 0.95, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><capsuleGeometry args={[0.22, 1.0, 6, 12]} /><meshStandardMaterial color="#8ec5e8" /></mesh><mesh position={[-1.0, 0.98, 0]}><sphereGeometry args={[0.22, 16, 12]} /><meshStandardMaterial color="#f1c27d" /></mesh></group>;
  if (/jurnal|davomat/.test(L)) return <group><B p={[0, 0.06, 0]} s={[0.9, 0.12, 0.65]} c="#b91c1c" /><B p={[0.02, 0.07, 0]} s={[0.84, 0.1, 0.6]} c="#f5f5f4" /></group>;
  if (/doska|mavzu/.test(L)) return <group><C p={[0, 0.06, 0]} r={0.05} h={0.5} c="#f8fafc" ro={1} rot={[0, 0, Math.PI / 2]} /><C p={[0.4, 0.06, 0.1]} r={0.05} h={0.4} c="#fde68a" ro={1} rot={[0, 0.5, Math.PI / 2]} /></group>;
  if (/o'quvchi/.test(L)) return <group><B p={[0, 0.5, 0]} s={[0.8, 0.08, 0.8]} c="#a16207" /><B p={[0, 0.95, -0.4]} s={[0.8, 0.8, 0.08]} c="#a16207" />{[[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].map(([x, z], i) => <C key={i} p={[x, 0.25, z]} r={0.04} h={0.5} c="#444" m={0.7} />)}<mesh position={[0, 1.15, 0]} castShadow><capsuleGeometry args={[0.25, 0.4, 6, 12]} /><meshStandardMaterial color="#fbbf24" /></mesh><mesh position={[0, 1.75, 0]} castShadow><sphereGeometry args={[0.25, 16, 12]} /><meshStandardMaterial color="#e0ac69" /></mesh></group>;
  if (/uy vazifa/.test(L)) return <group><B p={[0, 0.05, 0]} s={[0.9, 0.1, 0.65]} c="#16a34a" /><B p={[0.02, 0.06, 0]} s={[0.8, 0.08, 0.58]} c="#f8fafc" /></group>;
  if (/gidrant/.test(L)) return <group><C p={[0, 0.55, 0]} r={0.22} h={1.1} c="#dc2626" m={0.4} /><C p={[0, 1.15, 0]} r={0.27} h={0.12} c="#b91c1c" m={0.4} /><C p={[0.28, 0.75, 0]} r={0.1} h={0.2} c="#e5e7eb" m={0.8} rot={[0, 0, Math.PI / 2]} /><C p={[-0.28, 0.75, 0]} r={0.1} h={0.2} c="#e5e7eb" m={0.8} rot={[0, 0, Math.PI / 2]} /><C p={[0, 0.05, 0]} r={0.3} h={0.1} c="#7f1d1d" m={0.4} /></group>;
  if (/jihoz/.test(L)) return <group><B p={[0, 0.4, 0]} s={[1.2, 0.8, 0.9]} c="#eab308" m={0.3} /><mesh position={[0, 0.82, 0]}><sphereGeometry args={[0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#dc2626" /></mesh></group>;
  if (/traktor/.test(L)) return <group><B p={[0.2, 0.9, 0]} s={[1.8, 0.8, 0.9]} c="#c8281e" m={0.5} /><B p={[-0.5, 1.5, 0]} s={[0.9, 0.7, 0.9]} c="#9fb7cc" m={0.3} /><B p={[-0.5, 1.9, 0]} s={[1.0, 0.08, 1.0]} c="#c8281e" />{[[-0.7, 0.55, 0.55, 0.55], [-0.7, 0.55, -0.55, 0.55], [0.9, 0.35, 0.5, 0.35], [0.9, 0.35, -0.5, 0.35]].map(([x, y, z, r], i) => <C key={i} p={[x, y, z]} r={r} h={0.3} c="#141414" ro={1} rot={[Math.PI / 2, 0, 0]} />)}</group>;
  if (/urug/.test(L)) return <group><mesh position={[0, 0.35, 0]} scale={[1, 0.9, 0.7]} castShadow><sphereGeometry args={[0.55, 16, 12]} /><meshStandardMaterial color="#d6b97b" roughness={1} /></mesh><C p={[0, 0.78, 0]} r={0.08} h={0.12} c="#8b5a2b" ro={1} /></group>;
  if (/sug'or/.test(L)) return <group><C p={[0, 0.5, 0]} r={0.4} h={1} c="#0ea5e9" m={0.5} /><C p={[0, 1.05, 0]} r={0.2} h={0.1} c="#9ca3af" m={0.8} /><C p={[0.6, 0.3, 0]} r={0.09} h={0.8} c="#334155" m={0.6} rot={[0, 0, Math.PI / 2]} /></group>;
  if (/qozon|qovur/.test(L)) return <group><C p={[0, 0.45, 0]} r={0.75} h={0.9} c="#111827" m={0.6} ro={0.5} /><mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.75, 0.05, 8, 28]} /><meshStandardMaterial color="#222" metalness={0.8} /></mesh><C p={[0, 0.8, 0]} r={0.66} h={0.05} c="#b45309" ro={0.7} />{[-1, 1].map((s) => <mesh key={s} position={[s * 0.8, 0.8, 0]}><torusGeometry args={[0.12, 0.04, 8, 14]} /><meshStandardMaterial color="#222" metalness={0.8} /></mesh>)}</group>;
  if (/guruch/.test(L)) return <group><B p={[0, 0.4, 0]} s={[0.8, 0.8, 0.5]} c="#f8f5e6" r={1} rad={0.12} /><B p={[0, 0.5, 0.26]} s={[0.5, 0.25, 0.02]} c="#2563eb" /></group>;
  if (/to'g'rang|taxta/.test(L)) return <group><B p={[0, 0.06, 0]} s={[1.5, 0.12, 0.9]} c="#c98a3a" r={0.8} />{[-0.3, 0, 0.3].map((x, i) => <C key={i} p={[x, 0.2, 0.1 * i - 0.1]} r={0.06} h={0.4} c="#f97316" rot={[0, 0.4 * i, Math.PI / 2]} />)}<B p={[0.55, 0.15, -0.2]} s={[0.5, 0.03, 0.08]} c="#d0d6dc" m={0.9} r={0.2} /></group>;
  if (/rubilnik/.test(L)) return <group><B p={[0, 0.7, 0]} s={[1.3, 1.4, 0.3]} c="#9aa3ad" m={0.5} /><B p={[0, 0.95, 0.17]} s={[0.12, 0.45, 0.1]} c="#dc2626" /><B p={[0, 0.5, 0.16]} s={[0.7, 0.3, 0.03]} c="#1f2937" /></group>;
  if (/tester/.test(L)) return <group><B p={[0, 0.2, 0]} s={[0.7, 0.4, 0.35]} c="#eab308" /><B p={[0, 0.3, 0.18]} s={[0.4, 0.18, 0.02]} c="#a7f3d0" e="#a7f3d0" ei={1} /></group>;
  if (/sim/.test(L)) return <group>{[0, 1, 2].map((i) => <mesh key={i} position={[0, 0.12 + i * 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.38, 0.1, 10, 24]} /><meshStandardMaterial color={i === 1 ? "#dc2626" : "#f97316"} roughness={0.5} /></mesh>)}</group>;
  if (/tokni yoq/.test(L)) return <group><B p={[0, 0.4, 0]} s={[0.8, 0.8, 0.3]} c="#374151" /><C p={[0, 0.5, 0.17]} r={0.14} h={0.08} c="#22c55e" e="#22c55e" ei={1.5} rot={[Math.PI / 2, 0, 0]} /></group>;
  if (/skaner/.test(L)) return <group><B p={[0, 0.2, 0]} s={[0.7, 0.4, 0.3]} c="#1d4ed8" m={0.4} /><B p={[0, 0.3, 0.16]} s={[0.4, 0.2, 0.02]} c="#7dd3fc" e="#7dd3fc" ei={1.2} /></group>;
  if (/domkrat/.test(L)) return <group><B p={[0, 0.1, 0]} s={[1.0, 0.2, 0.8]} c="#f59e0b" m={0.5} /><C p={[0, 0.45, 0]} r={0.12} h={0.5} c="#cbd5e1" m={0.9} ro={0.2} /><B p={[0, 0.72, 0]} s={[0.5, 0.08, 0.4]} c="#f59e0b" m={0.5} /></group>;
  if (/moy/.test(L)) return <group><C p={[0, 0.55, 0]} r={0.4} h={1.1} c="#eab308" m={0.5} ro={0.4} /><C p={[0, 1.12, 0]} r={0.12} h={0.08} c="#111" /><C p={[0, 0.3, 0]} r={0.41} h={0.04} c="#a16207" m={0.6} /><C p={[0, 0.8, 0]} r={0.41} h={0.04} c="#a16207" m={0.6} /></group>;
  if (/kuzatuv/.test(L)) return <group>{[0, 1, 2].map((r) => [-0.8, 0, 0.8].map((x, i) => <B key={r + "_" + i} p={[x + (r % 2 ? 0.4 : 0), 0.18 + r * 0.34, 0]} s={[0.85, 0.34, 1.3]} c="#a99468" r={1} rad={0.14} />))}</group>;
  if (/chorraha/.test(L)) return <group><C p={[0, 0.1, 0]} r={0.9} h={0.2} c="#2563eb" ro={0.6} /><C p={[0, 0.21, 0]} r={0.7} h={0.02} c="#f8fafc" /></group>;
  if (/o'chiring/.test(L)) return <mesh><boxGeometry args={size} /><meshBasicMaterial visible={false} /></mesh>;
  if (/suring/.test(L)) return <group><B p={[0, 0.07, 0]} s={[size[0], 0.14, size[2]]} c="#2b2f36" r={1} /><B p={[-1, 0.18, 0]} s={[0.5, 0.06, 0.25]} c="#9ca3af" m={0.8} /></group>;
  return <B p={[0, size[1] / 2, 0]} s={size} c={color} />;
}
