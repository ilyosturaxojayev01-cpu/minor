import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CarModel } from "./models.jsx";

/* Tashkilot avtomobillari. Hammasi +Z tomonga qarab quriladi (old tomon = +Z). */
const Box = ({ p, s, c, m = 0.2, r = 0.6, e, ei = 0 }) => (
  <mesh position={p} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e || "#000"} emissiveIntensity={ei} /></mesh>
);
const Cyl = ({ p, r, h, c, rot, m = 0.4 }) => <mesh position={p} rotation={rot} castShadow><cylinderGeometry args={[r, r, h, 18]} /><meshStandardMaterial color={c} metalness={m} roughness={0.5} /></mesh>;
const Wheel = ({ p, r = 0.5, w = 0.4 }) => (
  <group position={p} rotation={[0, 0, Math.PI / 2]}>
    <mesh castShadow><cylinderGeometry args={[r, r, w, 20]} /><meshStandardMaterial color="#141414" roughness={0.95} /></mesh>
    <mesh><cylinderGeometry args={[r * 0.55, r * 0.55, w + 0.02, 16]} /><meshStandardMaterial color="#cfd6dd" metalness={0.9} roughness={0.25} /></mesh>
  </group>
);
const Wheels = ({ zs, r = 0.55, x = 1.15, w = 0.45 }) => zs.flatMap((z) => [-x, x].map((sx) => <Wheel key={sx + "_" + z} p={[sx, r, z]} r={r} w={w} />));
function useLabel(text, bg, fg, w = 512, h = 128) {
  return useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d");
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `bold ${Math.round(h * 0.55)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2 + 4, w - 24);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [text, bg, fg, w, h]);
}
function SideLabel({ text, bg, fg, p, size }) {
  const t = useLabel(text, bg, fg);
  return [-1, 1].map((sd) => (
    <mesh key={sd} position={[sd * p[0], p[1], p[2]]} rotation={[0, sd * Math.PI / 2, 0]}><planeGeometry args={size} /><meshStandardMaterial map={t} roughness={0.6} /></mesh>
  ));
}
function Beacon({ p, w = 1.1, colors = ["#ff1a1a", "#1a4dff"] }) {
  const a = useRef(), b = useRef();
  useFrame((s) => { const k = Math.floor(s.clock.elapsedTime * 5) % 2; if (a.current) { a.current.emissiveIntensity = k ? 0.1 : 4; b.current.emissiveIntensity = k ? 4 : 0.1; } });
  return (
    <group position={p}>
      <mesh position={[-w / 4, 0, 0]}><boxGeometry args={[w / 2, 0.12, 0.3]} /><meshStandardMaterial ref={a} color="#400" emissive={colors[0]} emissiveIntensity={4} /></mesh>
      <mesh position={[w / 4, 0, 0]}><boxGeometry args={[w / 2, 0.12, 0.3]} /><meshStandardMaterial ref={b} color="#004" emissive={colors[1]} emissiveIntensity={0.1} /></mesh>
    </group>
  );
}
const Lights = ({ z, y = 1.0, x = 0.8, back = false }) => [-1, 1].map((sd) => <Box key={sd} p={[sd * x, y, z]} s={[0.4, 0.25, 0.06]} c={back ? "#ff2a2a" : "#fffbe0"} e={back ? "#f00" : "#fff2a0"} ei={back ? 2 : 2.5} />);

/* ---------------- Yengil avtomobillar (CarModel asosida) ---------------- */
export function Sedan({ color = "#e5e7eb", police, beacon, label, lbg, lfg, stripe, scale = 1.05 }) {
  return (
    <group scale={scale}>
      <group rotation-y={-Math.PI / 2}>
        <CarModel color={color} />
        {stripe && [-1, 1].map((z) => <Box key={z} p={[-0.1, 0.74, z * 0.9]} s={[2.4, 0.28, 0.03]} c={stripe} m={0.1} />)}
        {beacon && <group rotation-y={Math.PI / 2}><Beacon p={[0, 1.58, -0.45]} /></group>}
      </group>
      {label && <SideLabel text={label} bg={lbg} fg={lfg} p={[0.92, 0.95, -0.1]} size={[1.5, 0.3]} />}
    </group>
  );
}
export const PoliceCar = () => <Sedan color="#f8fafc" stripe="#1d4ed8" beacon label="POLITSIYA" lbg="#1d4ed8" lfg="#fff" />;

/* ---------------- Furgon / mikroavtobus (universal) ---------------- */
export function Van({ color = "#f8fafc", len = 4.6, h = 2.0, label, lbg = "#1d4ed8", lfg = "#fff", beacon, cross, stripe, barred, windows = true, roofRack }) {
  const bz = -0.5;
  return (
    <group>
      <Box p={[0, 0.72, 0]} s={[2.2, 0.35, len + 1.6]} c="#2b2f36" r={0.8} />
      <Box p={[0, 0.9 + h / 2, bz]} s={[2.3, h, len]} c={color} m={0.25} r={0.45} />
      <Box p={[0, 0.65 + 0.65 + 0.2, len / 2 + 0.55]} s={[2.3, 1.3, 1.3]} c={color} m={0.25} r={0.45} />
      <Box p={[0, 1.95, len / 2 + 1.2]} s={[2.1, 0.7, 0.05]} c="#10202e" m={0.2} r={0.1} />
      <Box p={[0, 0.85, len / 2 + 1.22]} s={[2.3, 0.4, 0.12]} c="#cbd5e1" />
      <Lights z={len / 2 + 1.22} y={1.15} />
      <Lights z={bz - len / 2 - 0.02} y={1.1} back />
      {stripe && [-1, 1].map((sd) => <Box key={sd} p={[sd * 1.16, 1.3, bz]} s={[0.03, 0.3, len]} c={stripe} />)}
      {windows && [-1, 1].map((sd) => <Box key={"w" + sd} p={[sd * 1.16, 0.9 + h * 0.72, bz + len * 0.2]} s={[0.03, 0.5, len * 0.45]} c={barred ? "#0b0f14" : "#10202e"} m={0.2} r={0.1} />)}
      {cross && [-1, 1].map((sd) => <group key={"c" + sd}><Box p={[sd * 1.16, 0.9 + h * 0.5, bz - len * 0.15]} s={[0.04, 0.9, 0.3]} c="#dc2626" /><Box p={[sd * 1.16, 0.9 + h * 0.5, bz - len * 0.15]} s={[0.04, 0.3, 0.9]} c="#dc2626" /></group>)}
      {label && <SideLabel text={label} bg={lbg} fg={lfg} p={[1.17, 0.9 + h * 0.3, bz]} size={[Math.min(len - 0.4, 3.2), 0.42]} />}
      {beacon && <Beacon p={[0, 0.9 + h + 0.06, bz + len * 0.25]} w={1.4} />}
      {roofRack && <Box p={[0, 0.9 + h + 0.1, bz]} s={[1.9, 0.08, len - 0.6]} c="#374151" />}
      <Wheels zs={[len / 2 + 0.6, bz - len / 2 + 0.7]} r={0.5} />
    </group>
  );
}
export const PrisonVan = () => <Van color="#37445c" len={5.2} h={2.1} label="MAHBUSLARNI TASHISH" lbg="#111827" lfg="#fbbf24" barred beacon stripe="#fbbf24" />;
export const OmonBus = () => <Van color="#e5e7eb" len={5.4} h={2.2} label="MAXSUS KUCHLAR" lbg="#0f172a" lfg="#ffffff" beacon stripe="#1e3a8a" />;
export const SchoolMinibus = () => <Van color="#facc15" len={5.0} h={2.1} label="MAKTAB" lbg="#facc15" lfg="#111827" stripe="#111827" />;
export const KitchenVan = () => <Van color="#e2e8f0" len={4.2} h={1.9} label="OSHXONA" lbg="#16a34a" lfg="#fff" />;
export const BuildVan = () => <Van color="#fb923c" len={4.4} h={1.9} label="QURILISH" lbg="#fb923c" lfg="#111827" roofRack />;
export const MedVan = () => <Van color="#f8fafc" len={4.4} h={2.0} label="TIBBIY YORDAM" lbg="#f8fafc" lfg="#dc2626" cross stripe="#16a34a" />;
export const Amb2 = () => <Van color="#f8fafc" len={5.6} h={2.4} label="REANIMATSIYA" lbg="#dc2626" lfg="#fff" cross beacon stripe="#dc2626" />;
export const Ambulance = () => <Van color="#f8fafc" len={4.3} h={2.1} label="TEZ YORDAM" lbg="#f8fafc" lfg="#dc2626" cross beacon stripe="#dc2626" />;
export const PlainVan = ({ color = "#e5e7eb", label = "YUK" }) => <Van color={color} len={4.4} h={1.9} label={label} lbg={color} lfg="#111827" />;

/* ---------------- Tezkor SUV, pikap ---------------- */
export function PoliceSuv() {
  return (
    <group>
      <Box p={[0, 0.9, 0]} s={[2.1, 0.9, 4.8]} c="#111827" m={0.4} r={0.35} />
      <Box p={[0, 1.65, -0.2]} s={[1.9, 0.75, 2.8]} c="#111827" m={0.4} r={0.35} />
      <Box p={[0, 1.7, 1.18]} s={[1.75, 0.6, 0.05]} c="#10202e" m={0.2} r={0.1} />
      {[-1, 1].map((sd) => <Box key={sd} p={[sd * 1.06, 1.0, 0]} s={[0.03, 0.35, 4.6]} c="#f8fafc" />)}
      <Box p={[0, 0.55, 2.42]} s={[2.1, 0.3, 0.2]} c="#374151" /><Lights z={2.42} y={1.0} /><Lights z={-2.42} y={1.0} back />
      <SideLabel text="POLITSIYA" bg="#111827" fg="#e5e7eb" p={[1.07, 1.45, -0.2]} size={[1.6, 0.3]} />
      <Beacon p={[0, 2.08, -0.2]} w={1.3} />
      <Wheels zs={[1.5, -1.5]} r={0.5} x={1.05} />
    </group>
  );
}
export function Pickup({ color = "#fb923c", label = "QURILISH" }) {
  return (
    <group>
      <Box p={[0, 0.9, 0]} s={[2.1, 0.7, 5.0]} c={color} m={0.3} r={0.5} />
      <Box p={[0, 1.55, 0.9]} s={[1.9, 0.75, 1.7]} c={color} m={0.3} r={0.5} />
      <Box p={[0, 1.6, 1.78]} s={[1.75, 0.55, 0.05]} c="#10202e" m={0.2} r={0.1} />
      {[-1, 1].map((sd) => <Box key={sd} p={[sd * 1.0, 1.4, -1.2]} s={[0.1, 0.5, 2.5]} c={color} />)}<Box p={[0, 1.4, -2.45]} s={[2.1, 0.5, 0.1]} c={color} />
      <Box p={[0, 1.0, 2.52]} s={[2.1, 0.3, 0.15]} c="#374151" /><Lights z={2.52} y={1.05} /><Lights z={-2.52} y={1.05} back />
      <SideLabel text={label} bg={color} fg="#111827" p={[1.06, 1.0, 0.9]} size={[1.4, 0.3]} />
      <Wheels zs={[1.5, -1.5]} r={0.5} x={1.05} />
    </group>
  );
}

/* ---------------- Yuk mashinalari (C toifa) ---------------- */
function Cab({ z, color = "#f97316", len = 1.9 }) {
  return (
    <group>
      <Box p={[0, 1.65, z]} s={[2.4, 1.7, len]} c={color} m={0.4} r={0.45} />
      <Box p={[0, 2.0, z + len / 2 + 0.02]} s={[2.1, 0.8, 0.05]} c="#10202e" m={0.2} r={0.1} />
      <Box p={[0, 1.0, z + len / 2 + 0.05]} s={[2.4, 0.5, 0.15]} c="#2b2f36" /><Lights z={z + len / 2 + 0.08} y={1.2} x={0.85} />
    </group>
  );
}
export function Truck({ body = "dump", cab = "#f97316", bodyColor, label, lbg, lfg, long = 0 }) {
  const L = 6.4 + long, cz = L / 2 - 1.0, bc = bodyColor || "#fbbf24";
  return (
    <group>
      <Box p={[0, 0.75, 0]} s={[2.3, 0.35, L]} c="#2b2f36" r={0.8} />
      <Cab z={cz} color={cab} />
      {body === "dump" && <><Box p={[0, 1.85, -1.0 - long / 2]} s={[2.4, 1.1, 4.0 + long]} c={bc} m={0.3} />{[-1.2, -0.4, 0.4].map((z) => <Box key={z} p={[0, 2.45, z - 0.8 - long / 2]} s={[2.5, 0.12, 0.12]} c="#b45309" />)}</>}
      {body === "mixer" && <><Cyl p={[0, 2.35, -1.2]} r={1.15} h={3.8} c="#e5e7eb" rot={[Math.PI / 2 - 0.18, 0, 0]} /><Box p={[0, 1.35, -1.2]} s={[1.6, 0.3, 3.4]} c="#475569" /></>}
      {body === "flat" && <><Box p={[0, 1.1, -1.2 - long / 2]} s={[2.4, 0.25, 4.4 + long]} c="#475569" />{[[-0.6, -0.2], [0.5, -1.8], [-0.4, -3.2]].map(([x, z], i) => <Box key={i} p={[x, 1.7, z - long / 2]} s={[1.1, 0.95, 1.1]} c={["#b45309", "#92400e", "#a16207"][i]} />)}</>}
      {body === "box" && <Box p={[0, 2.2, -1.2 - long / 2]} s={[2.45, 2.3, 4.4 + long]} c={bc} m={0.2} r={0.5} />}
      {body === "crane" && <><Box p={[0, 1.1, -1.4]} s={[2.4, 0.25, 4.0]} c="#475569" /><Box p={[0, 1.55, -2.1]} s={[1.0, 1.0, 1.0]} c="#f59e0b" /><mesh position={[0, 3.3, -0.5]} rotation={[0.9, 0, 0]} castShadow><boxGeometry args={[0.45, 0.45, 5.2]} /><meshStandardMaterial color="#f59e0b" metalness={0.4} roughness={0.5} /></mesh></>}
      {body === "tow" && <><Box p={[0, 1.1, -1.4]} s={[2.4, 0.25, 4.0]} c="#1d4ed8" /><Box p={[0, 1.6, -3.2]} s={[1.9, 0.14, 1.2]} c="#cbd5e1" /><Beacon p={[0, 2.62, cz]} w={1.0} colors={["#ffb000", "#ffb000"]} /></>}
      {label && <SideLabel text={label} bg={lbg || bc} fg={lfg || "#111827"} p={[1.22, 1.9, -1.0 - long / 2]} size={[2.6, 0.6]} />}
      <Wheels zs={[cz + 0.4, -0.6, -2.4 - long]} r={0.58} />
    </group>
  );
}
export const DumpTruck = () => <Truck body="dump" label="QURILISH" lbg="#fbbf24" />;
export const MixerTruck = () => <Truck body="mixer" cab="#f59e0b" />;
export const FlatTruck = () => <Truck body="flat" cab="#2563eb" />;
export const CraneTruck = () => <Truck body="crane" cab="#f59e0b" />;
export const TowTruck = () => <Truck body="tow" cab="#1d4ed8" label="EVAKUATOR" lbg="#1d4ed8" lfg="#fff" />;
export const SchoolCargo = () => <Truck body="box" cab="#16a34a" bodyColor="#f1f5f9" label="XO'JALIK" lbg="#16a34a" lfg="#fff" />;
export const MedCargo = () => <Truck body="box" cab="#e5e7eb" bodyColor="#f8fafc" label="DORI-DARMON" lbg="#f8fafc" lfg="#dc2626" />;
export const MobileLab = () => <Truck body="box" cab="#e5e7eb" bodyColor="#dbeafe" label="MOBIL LABORATORIYA" lbg="#1e40af" lfg="#fff" />;
export const BoxTruck = ({ color = "#e2e8f0" }) => <Truck body="box" cab="#475569" bodyColor={color} />;

/* ---------------- Maktab avtobusi ---------------- */
export function SchoolBus() {
  return (
    <group>
      <Box p={[0, 1.7, 0]} s={[2.6, 2.4, 9]} c="#facc15" m={0.2} r={0.5} />
      <Box p={[0, 1.2, 4.52]} s={[2.62, 0.18, 0.1]} c="#111827" />
      <Box p={[0, 2.35, 4.51]} s={[2.2, 0.9, 0.04]} c="#10202e" m={0.2} r={0.1} />
      {[-1, 1].map((sd) => <Box key={sd} p={[sd * 1.31, 2.15, 0]} s={[0.03, 0.8, 7.6]} c="#10202e" m={0.2} r={0.1} />)}
      {[-1, 1].map((sd) => <Box key={"b" + sd} p={[sd * 1.31, 1.35, 0]} s={[0.04, 0.12, 8.9]} c="#111827" />)}
      <Lights z={4.54} y={0.75} x={0.9} /><Lights z={-4.52} y={0.9} x={0.9} back />
      <SideLabel text="MAKTAB AVTOBUSI" bg="#facc15" fg="#111827" p={[1.32, 1.05, 0]} size={[4.6, 0.5]} />
      <Wheels zs={[3.0, -3.0]} r={0.55} />
      <Box p={[0, 3.0, 0]} s={[2.0, 0.08, 7]} c="#eab308" />
    </group>
  );
}

/* ---------------- Zirhli avtomobil (maxsus kuchlar) ---------------- */
export function Armored() {
  return (
    <group>
      <Box p={[0, 1.3, 0]} s={[2.5, 1.0, 5.8]} c="#3f4a3a" m={0.5} r={0.5} />
      <Box p={[0, 2.05, -0.3]} s={[2.2, 0.8, 3.8]} c="#3f4a3a" m={0.5} r={0.5} />
      <mesh position={[0, 1.65, 3.0]} rotation={[-0.5, 0, 0]} castShadow><boxGeometry args={[2.4, 0.15, 1.4]} /><meshStandardMaterial color="#3f4a3a" metalness={0.5} roughness={0.5} /></mesh>
      <Box p={[0, 2.1, 1.7]} s={[1.7, 0.25, 0.1]} c="#0b0f14" m={0.2} r={0.1} />
      {[-1, 1].map((sd) => <Box key={sd} p={[sd * 1.27, 2.05, -0.2]} s={[0.05, 0.25, 0.9]} c="#0b0f14" />)}
      <Cyl p={[0, 2.6, -0.8]} r={0.5} h={0.35} c="#2f3a2b" /><Box p={[0.15, 2.85, -0.4]} s={[0.12, 0.12, 1.5]} c="#111" m={0.7} />
      <mesh position={[-0.9, 3.0, -2.2]}><cylinderGeometry args={[0.02, 0.02, 2.0, 6]} /><meshStandardMaterial color="#222" /></mesh>
      <Beacon p={[0, 2.5, 1.0]} w={1.1} />
      <SideLabel text="MAXSUS KUCHLAR" bg="#1f2937" fg="#e5e7eb" p={[1.28, 1.45, 0]} size={[2.6, 0.4]} />
      <Wheels zs={[2.2, 0.2, -2.0]} r={0.7} x={1.3} w={0.6} />
    </group>
  );
}

const SD = ({ c, label, lbg, lfg, beacon, cross, stripe }) => <Sedan color={c} label={label} lbg={lbg} lfg={lfg} beacon={beacon} stripe={stripe} />;
export const VEHICLE_MODEL = {
  police: PoliceCar, suv: PoliceSuv, pvan: PrisonVan, armored: Armored, tow: TowTruck, omon: OmonBus,
  truck: DumpTruck, mixer: MixerTruck, flatbed: FlatTruck, pickup: () => <Pickup />, crane: CraneTruck, cvan: BuildVan,
  bus: SchoolBus, sminibus: SchoolMinibus, dsedan: () => <SD c="#1f2937" />, svan: KitchenVan, scargo: SchoolCargo,
  ambulance: Ambulance, amb2: Amb2, dsedan2: () => <SD c="#f8fafc" label="SHIFOKOR" lbg="#16a34a" lfg="#fff" />, medvan: MedVan, medcargo: MedCargo, lab: MobileLab,
};
