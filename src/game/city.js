import { PROFESSIONS } from "../data/professions.js";
import { kindOf } from "./models.jsx";

/* =====================================================================
   BITTA KATTA SHAHAR — barcha kasblar shu xaritada.
   Yo'llar to'ri: 4 ta gorizontal + 4 ta vertikal ko'cha => 16 ta chorraha.
   Koordinatalar: x — sharq, z — janub (kamera boshida janubdan qaraydi).
   ===================================================================== */
export const K = 1.6;                 // kasb lokatsiyalaridagi masofa koeffitsienti (oldingi o'yindagi kabi)
export const R = [-156, -52, 52, 156]; // ko'cha o'qlari (x yoki z)
export const HW = 6;                  // yo'lning yarim kengligi (12 m: har yo'nalishga 1 polosa)
export const HALF = 176;              // shahar chegarasi
export const SIDEWALK = 4;            // yo'lak kengligi
export const CYCLE = 36;              // svetofor sikli (soniya)
export const STOP = 10.3;
export const LIMIT_KMH = 60;         // shahar tezlik chegarasi             // to'xtash chizig'i: chorraha markazidan masofa

export const lightT = () => (performance.now() / 1000) % CYCLE;
/* H — sharq-g'arb yo'nalishidagi (x bo'ylab) harakat, V — shimol-janub (z bo'ylab) */
export function axisState(axis, t) {
  if (axis === "H") return t < 14 ? "g" : t < 16 ? "y" : "r";
  return t >= 18 && t < 32 ? "g" : t >= 32 && t < 34 ? "y" : "r";
}
export function timeToGreen(axis, t) {
  if (axisState(axis, t) === "g") return 0;
  if (axis === "H") return CYCLE - t;
  return t < 18 ? 18 - t : 54 - t;
}

export function rng(seed) { // deterministik tasodifiy sonlar
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ---------- Kvartallar (3x3) ---------- */
const C = [-104, 0, 104];
export const BLOCK_SIZE = 92; // yo'l chetidan yo'l chetigacha (yo'lak bilan)
export const DISTRICT = { politsiya: [-104, -104], quruvchi: [104, -104], oqituvchi: [-104, 104], shifokor: [104, 104] };
export const districtOrigin = (id) => { const [cx, cz] = DISTRICT[id]; return [cx, cz + 10]; };

const SHOPS = {
  "-104,0": ["POCHTA", "APTEKA", "KUTUBXONA", "BOZOR"],
  "104,0": ["BIZNES MARKAZ", "MOLL", "KINOTEATR", "RESTORAN"],
  "0,104": ["TEATR", "MUZEY", "FITNES", "KAFE-BAR"],
};
const PALETTE = ["#c9b79c", "#9fb4c7", "#d8c3a5", "#b7c4a3", "#c7a7a1", "#a9a9b8", "#d6d1b1", "#b4c7c9"];

export const BLOCKS = [];
C.forEach((cz) => C.forEach((cx) => {
  const id = Object.keys(DISTRICT).find((k) => DISTRICT[k][0] === cx && DISTRICT[k][1] === cz);
  const key = cx + "," + cz;
  BLOCKS.push({ cx, cz, kind: id ? "prof" : key === "0,-104" ? "lot" : SHOPS[key] ? "shop" : "park", prof: id, ground: id ? PROFESSIONS.find((p) => p.id === id).ground : key === "0,-104" ? "#6b6f76" : "#bdbdbd" });
}));

/* ---------- Kasb lokatsiyalarini shaharga joylash ---------- */
export function placeProfession(p) {
  const [ox, oz] = districtOrigin(p.id);
  const props = p.props.map(([x, z, w, h, d, c, label, kind]) => {
    const wide = w >= 8 && (h < 0.3 || d <= 1);
    return [ox + x * K, oz + z * K, wide ? w * K : w, h, wide && h < 0.3 ? d * K : d, c, label, kind];
  }).filter((def, i) => kindOf(p, p.props[i]) !== "road"); // eski bitta yo'l o'rniga shahar yo'llari ishlatiladi
  const spawn = p.spawn ? [ox + p.spawn[0] * K, oz + p.spawn[1] * K] : [ox, oz + 6];
  const actions = p.actions.map((a) => ({ ...a, wpos: [ox + a.pos[0] * K, oz + a.pos[1] * K] }));
  return { prof: p, origin: [ox, oz], props, spawn, actions };
}
export const DISTRICTS = PROFESSIONS.map(placeProfession);

/* ---------- Oddiy shahar binolari ---------- */
export const FILLERS = [];
BLOCKS.filter((b) => b.kind === "shop").forEach((b, bi) => {
  const r = rng(100 + bi * 17), labels = SHOPS[b.cx + "," + b.cz];
  [[-21, -21], [21, -21], [-21, 21], [21, 21]].forEach(([ox, oz], i) => {
    const w = 24 + r() * 8, d = 22 + r() * 8, h = 10 + r() * 16;
    const face = i % 2 === 0 ? (oz > 0 ? "s" : "n") : (ox > 0 ? "e" : "w");
    const rot = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[face];
    FILLERS.push({ x: b.cx + ox, z: b.cz + oz, w, h, d, rot, c: PALETTE[Math.floor(r() * PALETTE.length)], label: labels[i] });
  });
});

/* ---------- To'qnashuv qutilari (binolar) ---------- */
export const COLLIDERS = [], HALLS = [];
DISTRICTS.forEach((D) => D.props.forEach((def, i) => {
  const k = kindOf(D.prof, def);
  if (k === "building") COLLIDERS.push({ x: def[0], z: def[1], hw: def[2] / 2 + 0.2, hd: def[4] / 2 + 0.2 });
  if (k === "bars") COLLIDERS.push({ x: def[0], z: def[1], hw: def[2] / 2 + 0.1, hd: def[4] / 2 + 0.1 });
  if (k === "partition") { // eshik oralig'i bor to'siq (uzunligi z bo'ylab)
    const [x, z, w, , d] = def;
    const a0 = z - d / 2, a1 = z + 3 - 1.25, b0 = z + 3 + 1.25, b1 = z + d / 2;
    COLLIDERS.push({ x, z: (a0 + a1) / 2, hw: w / 2 + 0.1, hd: (a1 - a0) / 2 });
    if (b1 - b0 > 0.05) COLLIDERS.push({ x, z: (b0 + b1) / 2, hw: w / 2 + 0.1, hd: (b1 - b0) / 2 });
  }
  if (k === "hall") { // ichiga kiriladigan bino: 4 ta devor (janub tomonda eshik oralig'i bor)
    const [x, z, w, h, d] = def, T = 0.5, DW = 4, seg = (w - DW) / 2;
    HALLS.push({ x, z, w, h, d, prof: D.prof.id });
    COLLIDERS.push({ x, z: z - d / 2 + T / 2, hw: w / 2, hd: T / 2 }, { x: x - w / 2 + T / 2, z, hw: T / 2, hd: d / 2 }, { x: x + w / 2 - T / 2, z, hw: T / 2, hd: d / 2 },
      { x: x - (DW / 2 + seg / 2), z: z + d / 2 - T / 2, hw: seg / 2, hd: T / 2 }, { x: x + (DW / 2 + seg / 2), z: z + d / 2 - T / 2, hw: seg / 2, hd: T / 2 });
  }
}));
export const hallAt = (x, z) => HALLS.find((h) => Math.abs(x - h.x) < h.w / 2 && Math.abs(z - h.z) < h.d / 2);
FILLERS.forEach((f) => {
  const swap = Math.abs(Math.sin(f.rot)) > 0.5;
  COLLIDERS.push({ x: f.x, z: f.z, hw: (swap ? f.d : f.w) / 2 + 0.2, hd: (swap ? f.w : f.d) / 2 + 0.2 });
});
/* Doira (r) ni quti ichidan itarib chiqarish */
export function pushOut(pos, r) {
  let hit = false;
  for (const c of COLLIDERS) {
    const nx = Math.max(c.x - c.hw, Math.min(pos.x, c.x + c.hw)), nz = Math.max(c.z - c.hd, Math.min(pos.z, c.z + c.hd));
    let dx = pos.x - nx, dz = pos.z - nz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 > 1e-6) { const d = Math.sqrt(d2), k = (r - d) / d; pos.x += dx * k; pos.z += dz * k; }
    else { // markaz quti ichida — eng yaqin tomonga chiqarish
      const ex = c.hw - Math.abs(pos.x - c.x), ez = c.hd - Math.abs(pos.z - c.z);
      if (ex < ez) pos.x += (pos.x >= c.x ? 1 : -1) * (ex + r); else pos.z += (pos.z >= c.z ? 1 : -1) * (ez + r);
    }
  }
  return hit;
}

/* ---------- Daraxtlar ---------- */
export const TREES = [];
{
  const r = rng(5), nearInter = (v) => R.some((c) => Math.abs(v - c) < 16);
  R.forEach((c) => {
    for (let s = R[0] + 14; s < R[R.length - 1] - 8; s += 22) {
      const v = s + r() * 4; if (nearInter(v)) continue;
      [-9.4, 9.4].forEach((o) => { TREES.push([v, c + o, 0.85 + r() * 0.3]); TREES.push([c + o, v, 0.85 + r() * 0.3]); });
    }
  });
  const park = BLOCKS.find((b) => b.kind === "park");
  for (let i = 0; i < 26; i++) { const a = r() * Math.PI * 2, d = 16 + r() * 24; TREES.push([park.cx + Math.cos(a) * d, park.cz + Math.sin(a) * d, 0.9 + r() * 0.5]); }
}

/* ---------- Tashkilot avtomobillari: har kasbda 5-6 xil (C — yuk mashinasi, C toifa guvohnomasi kerak) ---------- */
const FLEET = {
  politsiya: { z: -40, h: 0, list: [["police", "Patrul avtomobili", "B"], ["suv", "Tezkor SUV (Interceptor)", "B"], ["pvan", "Mahbuslarni tashish furgoni", "B"], ["armored", "Zirhli avtomobil (maxsus kuchlar)", "C"], ["tow", "Evakuator", "C"], ["omon", "Maxsus kuchlar mikroavtobusi", "B"]] },
  quruvchi: { z: 22, h: Math.PI, list: [["truck", "Samosval", "C"], ["mixer", "Beton aralashtirgich", "C"], ["flatbed", "Yuk platformali mashina", "C"], ["pickup", "Pikap", "B"], ["crane", "Kran-avtomobil", "C"], ["cvan", "Qurilish furgoni", "B"]] },
  oqituvchi: { z: 24, h: 0, list: [["bus", "Maktab avtobusi", "B"], ["sminibus", "Maktab mikroavtobusi", "B"], ["dsedan", "Direktor avtomobili", "B"], ["svan", "Oshxona furgoni", "B"], ["scargo", "Xo'jalik yuk mashinasi", "C"]] },
  shifokor: { z: 24, h: 0, list: [["ambulance", "Tez yordam", "B"], ["amb2", "Reanimatsiya avtomobili", "B"], ["dsedan2", "Shifokor avtomobili", "B"], ["medvan", "Tibbiy furgon", "B"], ["medcargo", "Dori-darmon yuk mashinasi", "C"], ["lab", "Mobil laboratoriya", "C"]] },
};
export const VEHICLES = Object.entries(FLEET).flatMap(([prof, F]) => {
  const [ox, oz] = districtOrigin(prof), n = F.list.length;
  return F.list.map(([kind, name, cat], i) => ({ id: kind, prof, kind, name, cat, x: ox + (i - (n - 1) / 2) * 12, z: oz + F.z, heading: F.h }));
});
export const VEHICLE_SHAPE = { // to'qnashuv: 2 ta doira (old/orqa); top — eng katta tezlik (m/s)
  police: { r: 1.2, off: 0.9, top: 24 }, suv: { r: 1.3, off: 1.0, top: 22 }, pvan: { r: 1.4, off: 1.4, top: 18 }, armored: { r: 1.6, off: 1.6, top: 15 }, tow: { r: 1.4, off: 1.8, top: 17 }, omon: { r: 1.4, off: 1.6, top: 19 },
  truck: { r: 1.4, off: 1.6, top: 18 }, mixer: { r: 1.4, off: 1.6, top: 16 }, flatbed: { r: 1.4, off: 2.0, top: 17 }, pickup: { r: 1.2, off: 1.0, top: 21 }, crane: { r: 1.4, off: 2.0, top: 15 }, cvan: { r: 1.4, off: 1.2, top: 19 },
  bus: { r: 1.5, off: 2.8, top: 17 }, sminibus: { r: 1.3, off: 1.4, top: 19 }, dsedan: { r: 1.1, off: 0.9, top: 23 }, svan: { r: 1.3, off: 1.2, top: 19 }, scargo: { r: 1.4, off: 1.8, top: 17 },
  ambulance: { r: 1.4, off: 1.2, top: 22 }, amb2: { r: 1.4, off: 1.6, top: 20 }, dsedan2: { r: 1.1, off: 0.9, top: 23 }, medvan: { r: 1.3, off: 1.2, top: 19 }, medcargo: { r: 1.4, off: 1.8, top: 17 }, lab: { r: 1.4, off: 1.8, top: 17 },
};

/* ---------- Davlat chegarasi: 2 ta KPP (shlagbaum) ---------- */
export const WORLD = 470; // o'yinchi harakatlana oladigan chegara
export const GATES = [
  { id: 1, name: "KPP-1 (g'arbiy chegara)", axis: "H", c: -52, dir: 1, lat: -49, barrierS: -205, startS: -300, exitS: -165, road: [-440, -162] },
  { id: 2, name: "KPP-2 (janubiy chegara)", axis: "V", c: 52, dir: -1, lat: 55, barrierS: 205, startS: 300, exitS: 165, road: [162, 440] },
];
export const GATE_OPEN = { 1: { t: 0 }, 2: { t: 0 } }; // shlagbaum maqsadi: 0 yopiq, 1 ochiq
export const gatePos = (g, s, lat = g.lat) => (g.axis === "H" ? { x: s, z: lat } : { x: lat, z: s });
export const gateHeading = (g, dir = g.dir) => (g.axis === "H" ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI));
GATES.forEach((g) => {
  const booth = gatePos(g, g.barrierS, g.c), tw = gatePos(g, g.barrierS - g.dir * 14, g.c - 12);
  g.booth = [booth.x, booth.z]; g.tower = [tw.x, tw.z];
  g.towerHeading = g.axis === "H" ? Math.PI : -Math.PI / 2; // yo'lga qarab
  COLLIDERS.push({ x: booth.x, z: booth.z, hw: g.axis === "H" ? 2.2 : 1.4, hd: g.axis === "H" ? 1.4 : 2.2 }, { x: tw.x, z: tw.z, hw: 2.2, hd: 2.2 });
});

/* ---------- Jarima maydonchasi (evakuator olib kelgan mashinalar) ---------- */
export const LOT = { cx: 0, cz: -104 };
export const LOT_SLOTS = [27, 9, -9, -27].flatMap((dx) => [-30, -14, 2].map((dz) => ({ x: LOT.cx + dx, z: LOT.cz + dz }))); // 12 ta joy
export const LOT_UNLOAD = [LOT.cx, LOT.cz + 26]; // evakuator mashinani tushiradigan joy
export const LOT_GATE = [LOT.cx, LOT.cz + 42];
{ // to'siq (janub tomonda darvoza oralig'i bor) va kabina
  const { cx, cz } = LOT, F = 41.5;
  COLLIDERS.push({ x: cx, z: cz - F, hw: F, hd: 0.3 }, { x: cx - F, z: cz, hw: 0.3, hd: F }, { x: cx + F, z: cz, hw: 0.3, hd: F },
    { x: cx - 23.75, z: cz + F, hw: 17.75, hd: 0.3 }, { x: cx + 23.75, z: cz + F, hw: 17.75, hd: 0.3 }, { x: cx - 30, z: cz + 36, hw: 2.2, hd: 2.2 });
}

/* ---------- Noto'g'ri to'xtagan (parkovka qoidabuzarlari) avtomobillar ---------- */
const PK = (x, z, heading, place) => ({ x, z, heading, place });
export const PARKED = [
  PK(-26, 16, 0.4, "Park maysazori (o't ustida)"), PK(24, -20, -0.6, "Park maysazori (o't ustida)"), PK(0, 28, 0, "Parkdagi piyodalar yo'lkasi"),
  PK(-92, 127, 0.2, "Maktab eshigi oldi (taqiqlangan zona)"), PK(118, 108, 0, "Shifoxona kirish joyi (tez yordam zonasi)"), PK(-111, -103, 0, "Politsiya shtabi kirish joyi"),
  PK(116, -105, 0, "Qurilish maydoni kirish joyi"), PK(-146.8, 30, 0, "Yo'lak (trotuar) ustida"), PK(146.8, -20, Math.PI, "Yo'lak (trotuar) ustida"),
  PK(-36, 146.8, Math.PI / 2, "Yo'lak (trotuar) ustida"), PK(60, -146.8, -Math.PI / 2, "Yo'lak (trotuar) ustida"), PK(146.8, 92, Math.PI, "Yo'lak (trotuar) ustida"),
].map((p, i) => ({ ...p, id: "park" + (i + 1), color: ["#2563eb", "#f59e0b", "#e5e7eb", "#111827", "#84cc16", "#7c3aed", "#ea580c", "#0ea5e9"][(i * 3) % 8] }));

/* ---------- Qamoqxona (politsiya shtabi ichida) ---------- */
const [PX, PZ] = districtOrigin("politsiya");
export const CELL = { bars: { x: PX - 10.88, z: PZ - 20, w: 6.5, h: 3 }, slots: [[PX - 13.1, PZ - 23.25], [PX - 10.9, PZ - 23.25], [PX - 8.7, PZ - 23.25]] };

/* ---------- Kuzatuv kameralari: har bir chorrahada (butun xarita qoplanadi) ---------- */
export const CAMERAS = [];
R.forEach((z, iz) => R.forEach((x, ix) => CAMERAS.push({ id: iz * 4 + ix + 1, name: "ABCD"[ix] + (iz + 1), x, z })));
export const CAM_RANGE = 56;
export function camAt(x, z) {
  let best = null, bd = CAM_RANGE;
  for (const c of CAMERAS) { const d = Math.hypot(c.x - x, c.z - z); if (d < bd) { bd = d; best = c; } }
  return best;
}
