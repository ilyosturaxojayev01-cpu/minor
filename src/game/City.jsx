import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PropMesh, useTex } from "./models.jsx";
import { R, HW, HALF, STOP, SIDEWALK, BLOCK_SIZE, BLOCKS, DISTRICTS, FILLERS, TREES, CAMERAS, GATES, LOT, LOT_SLOTS, axisState, lightT } from "./city.js";
import Gates from "./Gates.jsx";

/* ---------- Yordamchi: instanslangan quti/silindrlar ---------- */
const dummy = new THREE.Object3D();
function fillInstances(mesh, items) {
  items.forEach(([x, y, z, sx, sy, sz, ry = 0], i) => {
    dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.count = items.length; mesh.instanceMatrix.needsUpdate = true;
}
function Inst({ items, children, castShadow = false, receiveShadow = false }) {
  const ref = useRef();
  useLayoutEffect(() => { fillInstances(ref.current, items); }, [items]);
  return <instancedMesh ref={ref} args={[null, null, Math.max(1, items.length)]} frustumCulled={false} castShadow={castShadow} receiveShadow={receiveShadow}>{children}</instancedMesh>;
}

/* ---------- Yo'l bo'laklari ---------- */
function RoadPiece({ cx, cz, w, d }) {
  const t = useTex("asphalt", Math.max(1, w / 6), Math.max(1, d / 6));
  return <mesh position={[cx, 0.03, cz]} receiveShadow><boxGeometry args={[w, 0.06, d]} /><meshStandardMaterial map={t} roughness={0.95} /></mesh>;
}
// Yo'llar halqa shaklida tutashgan (boshi berk ko'cha yo'q): faqat chorrahalar orasida; chegara KPP yo'llari alohida
const SEG = R.slice(0, -1).map((c, i) => [c + HW, R[i + 1] - HW]);
const MARK = R.slice(0, -1).map((c, i) => [c + 11, R[i + 1] - 11]);
// Qaysi chorraha tomonida yo'l bor? (zebra/to'xtash chizig'i faqat mavjud yo'l tomonida chiziladi)
const arm = (Rx, Rz, side) => {
  const ix = R.indexOf(Rx), iz = R.indexOf(Rz);
  if (side === "-x") return ix > 0 || GATES.some((g) => g.axis === "H" && g.c === Rz && g.road[0] < Rx);
  if (side === "+x") return ix < R.length - 1;
  if (side === "-z") return iz > 0;
  return iz < R.length - 1 || GATES.some((g) => g.axis === "V" && g.c === Rx && g.road[1] > Rz);
};

function buildMarks() {
  const white = [], yellow = []; const Y = 0.07;
  R.forEach((c) => {
    MARK.forEach(([a, b]) => { // markaziy qo'sh sariq va chetki oq chiziqlar
      const m = (a + b) / 2, L = b - a;
      [-0.18, 0.18].forEach((o) => { yellow.push([m, Y, c + o, L, 1, 0.12]); yellow.push([c + o, Y, m, 0.12, 1, L]); });
      [-5.6, 5.6].forEach((o) => { white.push([m, Y, c + o, L, 1, 0.15]); white.push([c + o, Y, m, 0.15, 1, L]); });
    });
  });
  GATES.forEach((g) => { // chegara yo'llari: markaziy qo'sh sariq va chetki oq chiziqlar
    const a = g.road[0] + (g.axis === "H" ? 0 : 11), b = g.road[1] - (g.axis === "H" ? 11 : 0), m = (a + b) / 2, L = b - a;
    [-0.18, 0.18].forEach((o) => yellow.push(g.axis === "H" ? [m, Y, g.c + o, L, 1, 0.12] : [g.c + o, Y, m, 0.12, 1, L]));
    [-5.6, 5.6].forEach((o) => white.push(g.axis === "H" ? [m, Y, g.c + o, L, 1, 0.15] : [g.c + o, Y, m, 0.15, 1, L]));
  });
  R.forEach((Rz) => R.forEach((Rx) => {
    // to'xtash chiziqlari (har yo'nalishdagi polosa uchun)
    if (arm(Rx, Rz, "-x")) white.push([Rx - STOP, Y, Rz + 3, 0.35, 1, 5.4]);
    if (arm(Rx, Rz, "+x")) white.push([Rx + STOP, Y, Rz - 3, 0.35, 1, 5.4]);
    if (arm(Rx, Rz, "-z")) white.push([Rx - 3, Y, Rz - STOP, 5.4, 1, 0.35]);
    if (arm(Rx, Rz, "+z")) white.push([Rx + 3, Y, Rz + STOP, 5.4, 1, 0.35]);
    // piyodalar o'tish joyi (zebra) — faqat yo'l bor tomonlarda
    for (let k = 0; k < 10; k++) {
      const o = -5 + k * 1.1;
      if (arm(Rx, Rz, "-x")) white.push([Rx - 7.5, Y, Rz + o, 3, 1, 0.6]);
      if (arm(Rx, Rz, "+x")) white.push([Rx + 7.5, Y, Rz + o, 3, 1, 0.6]);
      if (arm(Rx, Rz, "-z")) white.push([Rx + o, Y, Rz - 7.5, 0.6, 1, 3]);
      if (arm(Rx, Rz, "+z")) white.push([Rx + o, Y, Rz + 7.5, 0.6, 1, 3]);
    }
  }));
  return { white, yellow };
}

function Roads() {
  const { white, yellow } = useMemo(buildMarks, []);
  return (
    <group>
      {R.flatMap((c) => SEG.flatMap(([a, b], i) => [
        <RoadPiece key={"h" + c + i} cx={(a + b) / 2} cz={c} w={b - a} d={HW * 2} />,
        <RoadPiece key={"v" + c + i} cx={c} cz={(a + b) / 2} w={HW * 2} d={b - a} />,
      ]))}
      {R.flatMap((x) => R.map((z) => <RoadPiece key={"i" + x + "_" + z} cx={x} cz={z} w={HW * 2} d={HW * 2} />))}
      {GATES.map((g) => <RoadPiece key={"g" + g.id} cx={g.axis === "H" ? (g.road[0] + g.road[1]) / 2 : g.c} cz={g.axis === "H" ? g.c : (g.road[0] + g.road[1]) / 2} w={g.axis === "H" ? g.road[1] - g.road[0] : HW * 2} d={g.axis === "H" ? HW * 2 : g.road[1] - g.road[0]} />)}
      <Inst items={white}><boxGeometry args={[1, 0.02, 1]} /><meshStandardMaterial color="#f1f5f9" roughness={0.7} /></Inst>
      <Inst items={yellow}><boxGeometry args={[1, 0.02, 1]} /><meshStandardMaterial color="#f5c518" roughness={0.7} /></Inst>
    </group>
  );
}

/* ---------- Svetoforlar (hammasi bir xil faza bo'yicha ishlaydi) ---------- */
const LAMP = { r: ["#2a0505", "#ff2a2a"], y: ["#2a2205", "#ffc21a"], g: ["#052a0a", "#22e65a"] };
function Signals() {
  const poles = useMemo(() => { const a = []; R.forEach((Rz) => R.forEach((Rx) => [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => a.push([Rx + sx * 6.7, Rz + sz * 6.7, sx, sz]))))); return a; }, []);
  const mats = useMemo(() => {
    const m = {}; ["H", "V"].forEach((ax) => { m[ax] = {}; Object.entries(LAMP).forEach(([k, [c, e]]) => { m[ax][k] = new THREE.MeshStandardMaterial({ color: c, emissive: e, emissiveIntensity: 0.05, roughness: 0.4 }); }); }); return m;
  }, []);
  const last = useRef("");
  useFrame(() => {
    const t = lightT(), hs = axisState("H", t), vs = axisState("V", t), key = hs + vs; if (key === last.current) return; last.current = key;
    [["H", hs], ["V", vs]].forEach(([ax, st]) => ["r", "y", "g"].forEach((k) => { mats[ax][k].emissiveIntensity = st === k ? 3.2 : 0.05; }));
  });
  const stems = useMemo(() => poles.map(([x, z]) => [x, 2.5, z, 1, 1, 1]), [poles]);
  const heads = useMemo(() => poles.flatMap(([x, z]) => [[x, 4.35, z, 1, 1, 1], [x, 3.15, z, 1, 1, 1]]), [poles]);
  const lamps = useMemo(() => {
    const L = { H: { r: [], y: [], g: [] }, V: { r: [], y: [], g: [] } };
    poles.forEach(([x, z, sx, sz]) => [["r", 0.3], ["y", 0], ["g", -0.3]].forEach(([k, dy]) => {
      L.H[k].push([x + sx * 0.25, 4.35 + dy, z, 1, 1, 1]); L.V[k].push([x, 3.15 + dy, z + sz * 0.25, 1, 1, 1]);
    }));
    return L;
  }, [poles]);
  return (
    <group>
      <Inst items={stems} castShadow><cylinderGeometry args={[0.12, 0.12, 5, 8]} /><meshStandardMaterial color="#3b3f46" metalness={0.5} roughness={0.5} /></Inst>
      <Inst items={heads}><boxGeometry args={[0.45, 1.1, 0.45]} /><meshStandardMaterial color="#15181d" roughness={0.6} /></Inst>
      {["H", "V"].flatMap((ax) => ["r", "y", "g"].map((k) => (
        <Inst key={ax + k} items={lamps[ax][k]}><sphereGeometry args={[0.14, 10, 8]} /><primitive object={mats[ax][k]} attach="material" /></Inst>
      )))}
    </group>
  );
}

/* ---------- CCTV kameralar (har chorrahada, svetofor ustuni tepasida) ---------- */
function Cctv() {
  const cams = useMemo(() => CAMERAS.map((c) => { const sx = c.x > 0 ? -1 : 1, sz = c.z > 0 ? -1 : 1; return [c.x + sx * 6.7, 5.25, c.z + sz * 6.7, 1, 1, 1, Math.atan2(-sx, -sz)]; }), []);
  const lens = useMemo(() => cams.map(([x, y, z, , , , ry]) => [x + Math.sin(ry) * 0.38, y, z + Math.cos(ry) * 0.38, 1, 1, 1, ry]), [cams]);
  return (
    <group>
      <Inst items={cams} castShadow><boxGeometry args={[0.32, 0.26, 0.75]} /><meshStandardMaterial color="#e5e7eb" metalness={0.4} roughness={0.4} /></Inst>
      <Inst items={lens}><boxGeometry args={[0.12, 0.12, 0.06]} /><meshStandardMaterial color="#300" emissive="#ff2222" emissiveIntensity={2.5} /></Inst>
    </group>
  );
}

/* ---------- Jarima maydonchasi (evakuator olib kelgan mashinalar) ---------- */
function LotYard() {
  const F = 41.5, W = 83;
  const tex = useMemo(() => {
    const cv = document.createElement("canvas"); cv.width = 1024; cv.height = 192; const g = cv.getContext("2d");
    g.fillStyle = "#b91c1c"; g.fillRect(0, 0, 1024, 192); g.strokeStyle = "#fff"; g.lineWidth = 8; g.strokeRect(8, 8, 1008, 176);
    g.fillStyle = "#fff"; g.font = "bold 92px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("JARIMA MAYDONCHASI", 512, 100, 960);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  const lines = useMemo(() => LOT_SLOTS.flatMap((s) => { const x = s.x - LOT.cx, z = s.z - LOT.cz; return [[x - 2.4, 0.12, z, 0.12, 1, 5.6], [x + 2.4, 0.12, z, 0.12, 1, 5.6], [x, 0.12, z - 2.8, 4.9, 1, 0.12]]; }), []);
  const fence = (key, p, sz) => <mesh key={key} position={p} castShadow><boxGeometry args={sz} /><meshStandardMaterial color="#7b8794" metalness={0.5} roughness={0.6} /></mesh>;
  return (
    <group>
      <Inst items={lines}><boxGeometry args={[1, 0.02, 1]} /><meshStandardMaterial color="#f1f5f9" roughness={0.7} /></Inst>
      {fence("n", [0, 1, -F], [W, 2, 0.3])}{fence("w", [-F, 1, 0], [0.3, 2, W])}{fence("e", [F, 1, 0], [0.3, 2, W])}
      {fence("sl", [-23.75, 1, F], [35.5, 2, 0.3])}{fence("sr", [23.75, 1, F], [35.5, 2, 0.3])}
      {[-6, 6].map((x) => fence("p" + x, [x, 1.8, F], [0.7, 3.6, 0.7]))}
      <mesh position={[0, 4.3, F]}><boxGeometry args={[12.6, 1.8, 0.3]} /><meshStandardMaterial color="#7f1d1d" /></mesh>
      <mesh position={[0, 4.3, F + 0.17]}><planeGeometry args={[12.2, 1.6]} /><meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.4} /></mesh>
      <group position={[-30, 0, 36]}>
        {fence("b", [0, 1.3, 0], [3.6, 2.6, 3.6])}{fence("r", [0, 2.75, 0], [4.4, 0.3, 4.4])}
        <mesh position={[0, 1.6, 1.82]}><planeGeometry args={[2.4, 0.9]} /><meshStandardMaterial color="#0b3a5c" emissive="#38bdf8" emissiveIntensity={0.9} /></mesh>
      </group>
    </group>
  );
}

/* ---------- Kvartallar: yo'lak + hudud ---------- */
function Blocks() {
  return (
    <group>
      {BLOCKS.map((b) => (
        <group key={b.cx + "_" + b.cz} position={[b.cx, 0, b.cz]}>
          <mesh position={[0, 0.04, 0]} receiveShadow><boxGeometry args={[BLOCK_SIZE, 0.08, BLOCK_SIZE]} /><meshStandardMaterial color="#b9b9b9" roughness={1} /></mesh>
          <mesh position={[0, 0.095, 0]} receiveShadow><boxGeometry args={[BLOCK_SIZE - SIDEWALK * 2, 0.03, BLOCK_SIZE - SIDEWALK * 2]} />
            <meshStandardMaterial color={b.kind === "park" ? "#5d9a4a" : b.kind === "shop" ? "#a8a49a" : b.ground} roughness={1} /></mesh>
          {b.kind === "park" && <Park />}
          {b.kind === "lot" && <LotYard />}
        </group>
      ))}
    </group>
  );
}
function Park() {
  return (
    <group>
      <mesh position={[0, 0.115, 0]} receiveShadow><boxGeometry args={[84, 0.02, 4]} /><meshStandardMaterial color="#d6cdb5" roughness={1} /></mesh>
      <mesh position={[0, 0.115, 0]} receiveShadow><boxGeometry args={[4, 0.02, 84]} /><meshStandardMaterial color="#d6cdb5" roughness={1} /></mesh>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[10, 10, 0.2, 40]} /><meshStandardMaterial color="#9ca3af" roughness={0.8} /></mesh>
      <mesh position={[0, 0.31, 0]}><cylinderGeometry args={[9, 9, 0.1, 40]} /><meshStandardMaterial color="#3b82c4" metalness={0.3} roughness={0.15} /></mesh>
      <mesh position={[0, 1.2, 0]} castShadow><cylinderGeometry args={[0.6, 1, 2, 16]} /><meshStandardMaterial color="#cbd5e1" roughness={0.7} /></mesh>
      <mesh position={[0, 2.5, 0]} castShadow><sphereGeometry args={[0.7, 16, 12]} /><meshStandardMaterial color="#e2e8f0" roughness={0.5} /></mesh>
    </group>
  );
}

/* ---------- Daraxtlar (instans) ---------- */
function Trees() {
  const parts = useMemo(() => {
    const mk = (off, r) => TREES.map(([x, z, s]) => [x + off[0] * s, off[1] * s, z + off[2] * s, s, s, s]);
    return { trunk: mk([0, 1, 0]), a: mk([0, 2.6, 0]), b: mk([0.3, 3.4, 0.1]), c: mk([-0.1, 4.1, 0]) };
  }, []);
  return (
    <group>
      <Inst items={parts.trunk} castShadow><cylinderGeometry args={[0.25, 0.25, 2, 8]} /><meshStandardMaterial color="#5b3b1e" roughness={1} /></Inst>
      <Inst items={parts.a} castShadow><icosahedronGeometry args={[1.4, 1]} /><meshStandardMaterial color="#2f7d32" roughness={1} flatShading /></Inst>
      <Inst items={parts.b} castShadow><icosahedronGeometry args={[1.05, 1]} /><meshStandardMaterial color="#3b9140" roughness={1} flatShading /></Inst>
      <Inst items={parts.c} castShadow><icosahedronGeometry args={[0.7, 1]} /><meshStandardMaterial color="#2a6d2e" roughness={1} flatShading /></Inst>
    </group>
  );
}

/* ---------- Butun shahar ---------- */
export default function City() {
  return (
    <group>
      <Blocks />
      <Roads />
      <Signals />
      <Cctv />
      <Gates />
      <Trees />
      {DISTRICTS.map((D) => D.props.map((def, i) => <PropMesh key={D.prof.id + i} prof={D.prof} def={def} />))}
      {FILLERS.map((f, i) => (
        <group key={"f" + i} position={[f.x, 0, f.z]} rotation={[0, f.rot, 0]}>
          <PropMesh prof={DISTRICTS[0].prof} def={[0, 0, f.w, f.h, f.d, f.c, f.label, "building"]} />
        </group>
      ))}
    </group>
  );
}
