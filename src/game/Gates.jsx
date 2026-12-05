import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { GATES, GATE_OPEN, gatePos } from "./city.js";
import { Person } from "./Person.jsx";

const Bx = ({ p, s, c, m = 0.2, r = 0.7, e, ei = 0 }) => <mesh position={p} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e || "#000"} emissiveIntensity={ei} /></mesh>;
function useText(text, bg, fg, w = 1024, h = 256) {
  return useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const g = cv.getContext("2d");
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16);
    g.fillStyle = fg; g.font = `bold ${Math.round(h * 0.34)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, w / 2, h / 2, w - 60);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [text, bg, fg]);
}

function Barrier({ g, sideSign, raised }) {
  const arm = useRef(), ang = useRef(raised ? 1.35 : 0);
  useFrame((s, dt) => {
    const target = raised ? 1.35 : GATE_OPEN[g.id].t * 1.35; ang.current += (target - ang.current) * Math.min(1, dt * 3);
    if (!arm.current) return;
    if (g.axis === "H") arm.current.rotation.x = -sideSign * ang.current; else arm.current.rotation.z = sideSign * ang.current;
  });
  const lat = g.c + sideSign * 1.5, pos = gatePos(g, g.barrierS, lat);
  const dirV = g.axis === "H" ? [0, 0, sideSign] : [sideSign, 0, 0]; // qo'l yo'nalishi
  return (
    <group position={[pos.x, 0, pos.z]}>
      <Bx p={[0, 0.6, 0]} s={[0.4, 1.2, 0.4]} c="#374151" />
      <group ref={arm} position={[0, 1.15, 0]}>
        {Array.from({ length: 6 }).map((_, i) => <Bx key={i} p={[dirV[0] * (0.5 + i * 0.85), 0, dirV[2] * (0.5 + i * 0.85)]} s={[g.axis === "H" ? 0.14 : 0.85, 0.14, g.axis === "H" ? 0.85 : 0.14]} c={i % 2 ? "#f8fafc" : "#dc2626"} m={0.1} />)}
      </group>
    </group>
  );
}

function Gate({ g }) {
  const sign = useText(g.name.toUpperCase() + " — DAVLAT CHEGARASI", "#0b2a6b", "#ffffff");
  const stop = useText("TO'XTANG! HUJJATLARNI TAYYORLANG", "#b91c1c", "#ffffff", 1024, 192);
  const [bx, bz] = g.booth, [tx, tz] = g.tower, boothLen = [g.axis === "H" ? 4 : 2.4, 3, g.axis === "H" ? 2.4 : 4];
  const archPos = gatePos(g, g.barrierS - g.dir * 5, g.c), faceRot = g.axis === "H" ? -g.dir * Math.PI / 2 : (g.dir > 0 ? Math.PI : 0);
  return (
    <group>
      {/* kabina (yo'l oralig'ida) */}
      <group position={[bx, 0, bz]}>
        <Bx p={[0, 1.5, 0]} s={boothLen} c="#e5e7eb" />
        <Bx p={[0, 3.1, 0]} s={[boothLen[0] + 0.8, 0.25, boothLen[2] + 0.8]} c="#1e3a8a" />
        <Bx p={[0, 1.9, 0]} s={[boothLen[0] + 0.02, 0.8, boothLen[2] + 0.02]} c="#10202e" m={0.2} r={0.1} />
      </group>
      <Barrier g={g} sideSign={1} />
      <Barrier g={g} sideSign={-1} raised />
      {/* beton to'siqlar */}
      {[-1, 1].map((sd) => [-1, 1].map((k) => { const p = gatePos(g, g.barrierS + k * 4, g.c + sd * 7.2); return <Bx key={sd + "_" + k} p={[p.x, 0.45, p.z]} s={[1.6, 0.9, 0.6]} c="#9ca3af" r={0.95} />; }))}
      {/* darvoza (portal) */}
      {[-1, 1].map((sd) => { const p = gatePos(g, g.barrierS - g.dir * 5, g.c + sd * 8); return <Bx key={sd} p={[p.x, 3, p.z]} s={[0.5, 6, 0.5]} c="#1f2937" />; })}
      <group position={[archPos.x, 5.6, archPos.z]} rotation={[0, faceRot, 0]}>
        <Bx p={[0, 0, 0]} s={[16.5, 1.5, 0.35]} c="#0b2a6b" />
        <mesh position={[0, 0, 0.2]}><planeGeometry args={[16, 1.4]} /><meshStandardMaterial map={sign} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.35} /></mesh>
      </group>
      <group position={[gatePos(g, g.barrierS - g.dir * 9, g.c - 8).x, 2.4, gatePos(g, g.barrierS - g.dir * 9, g.c - 8).z]} rotation={[0, faceRot, 0]}>
        <Bx p={[0, 0, -0.05]} s={[4.2, 1.1, 0.12]} c="#111" /><mesh position={[0, 0, 0.03]}><planeGeometry args={[4.0, 0.95]} /><meshStandardMaterial map={stop} /></mesh>
        <Bx p={[0, -1.2, -0.05]} s={[0.2, 1.4, 0.2]} c="#444" />
      </group>
      {/* harbiy minora */}
      <group position={[tx, 0, tz]}>
        {[[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]].map(([x, z], i) => <Bx key={i} p={[x, 3, z]} s={[0.3, 6, 0.3]} c="#4b5a3a" />)}
        <Bx p={[0, 3.2, 0]} s={[3.2, 0.15, 0.15]} c="#4b5a3a" /><Bx p={[0, 3.2, 0]} s={[0.15, 0.15, 3.2]} c="#4b5a3a" />
        <Bx p={[0, 6.0, 0]} s={[4.6, 0.3, 4.6]} c="#5b6b46" />
        {[[0, -2.15, 4.6, 0.12], [0, 2.15, 4.6, 0.12], [-2.15, 0, 0.12, 4.6], [2.15, 0, 0.12, 4.6]].map(([x, z, w, d], i) => <Bx key={"r" + i} p={[x, 6.6, z]} s={[w, 1.0, d]} c="#4b5a3a" />)}
        {[[-2.15, -2.15], [2.15, -2.15], [-2.15, 2.15], [2.15, 2.15]].map(([x, z], i) => <Bx key={"p" + i} p={[x, 7.6, z]} s={[0.2, 3.2, 0.2]} c="#3b4a2a" />)}
        <Bx p={[0, 9.2, 0]} s={[5.2, 0.25, 5.2]} c="#3b4a2a" />
        <Bx p={[0, 1.0, 2.5]} s={[0.12, 2.0, 0.12]} c="#555" />
        <Bx p={[0, 8.5, 1.9]} s={[0.5, 0.4, 0.6]} c="#222" e="#ffe9a8" ei={2} />
        <pointLight position={[0, 8.4, 1.6]} intensity={14} distance={30} color="#ffe9a8" />
        <group position={[0, 6.15, 0]} rotation={[0, g.axis === "H" ? 0 : Math.PI / 2, 0]}>
          <Person shirt="#4b5320" pants="#3b4a2a" hat="#3f4a1e" band="#2b3412" rifle />
        </group>
      </group>
    </group>
  );
}
export default function Gates() { return <group>{GATES.map((g) => <Gate key={g.id} g={g} />)}</group>; }
