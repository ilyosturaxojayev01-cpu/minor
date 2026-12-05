import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { CarModel } from "./models.jsx";
import { DumpTruck, BoxTruck, FlatTruck } from "./vehicles.jsx";
import { TRUCK_MODELS } from "./documents.js";
import { Person } from "./Person.jsx";
import { R, STOP, axisState, timeToGreen, lightT, rng } from "./city.js";
const HALF = R[R.length - 1] + 6; // piyodalar harakat chegarasi

const CAR_HALF = 1.9;
const COLORS = ["#2563eb", "#f59e0b", "#f8fafc", "#111827", "#84cc16", "#14b8a6", "#7c3aed", "#9ca3af", "#ea580c", "#0ea5e9"];
const SHIRTS = ["#e11d48", "#65a30d", "#f59e0b", "#0ea5e9", "#a855f7", "#14b8a6", "#f97316", "#64748b"];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MODELS = ["Chevrolet Nexia", "Chevrolet Cobalt", "Chevrolet Gentra", "Chevrolet Spark", "Daewoo Matiz", "Chevrolet Malibu", "Kia K5", "Hyundai Accent"];
const pad2 = (n) => String(n).padStart(2, "0");
const dateIn = (days) => { const d = new Date(Date.now() + days * 864e5); return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`; };
const LET = "ABCDEFGHKLMNPRSTUXY";
const mkPlate = (r) => `${pad2(1 + Math.floor(r() * 90))} ${LET[Math.floor(r() * 19)]} ${100 + Math.floor(r() * 899)} ${LET[Math.floor(r() * 19)]}${LET[Math.floor(r() * 19)]}`;

/* ---------- Avtomobillar: yo'llar tarmog'i halqa shaklida tutashgan, mashinalar chorrahalarda burilib davom etadi ---------- */
const ARC_IN = 6, TURN_P = 0.3, FIRST = R[0], LAST = R[R.length - 1];
const lanePos = (axis, dir, c) => (axis === "H" ? (dir > 0 ? c + 3 : c - 3) : (dir > 0 ? c - 3 : c + 3));
const RIGHT = { H1: ["V", 1], V1: ["H", -1], "H-1": ["V", -1], "V-1": ["H", 1] };
const LEFT = { H1: ["V", -1], V1: ["H", 1], "H-1": ["V", 1], "V-1": ["H", -1] };
// Yangi yo'nalishda (axis2, dir2) davom etish mumkinmi? (old yo'l koordinatasi c dan keyin chorraha bormi)
const canGo = (dir2, c) => (dir2 > 0 ? c < LAST : c > FIRST);
const bez = (a, b, c, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };

function makeCars() {
  const rand = rng(7), lanes = [];
  R.forEach((c) => {
    lanes.push({ axis: "H", c, dir: 1, lat: c + 3 }); lanes.push({ axis: "H", c, dir: -1, lat: c - 3 });
    lanes.push({ axis: "V", c, dir: 1, lat: c - 3 }); lanes.push({ axis: "V", c, dir: -1, lat: c + 3 });
  });
  const cars = []; let n = 0;
  lanes.forEach((ln, li) => {
    const count = li < 12 ? 2 : 1, used = [];
    for (let k = 0; k < count; k++) {
      let s = 0, tries = 0;
      do { s = FIRST + 22 + rand() * (LAST - FIRST - 44); tries++; }
      while (tries < 60 && (R.some((c) => Math.abs(s - c) < 18) || used.some((u) => Math.abs(u - s) < 30)));
      used.push(s); n++;
      const violator = li === 4 && k === 0; // politsiya kvartali yonidagi qoidabuzar (qizil, mayoqli)
      const isTruck = !violator && [3, 7, 11, 15, 19, 24].includes(n), vkind = isTruck ? ["dump", "boxtruck", "flat"][n % 3] : undefined; // shahar ichida yuk mashinalari
      const speeder = !violator && !isTruck && rand() < 0.3, osagoBad = !violator && rand() < 0.22; // kameralar/radar aniqlaydigan qoidabuzarlar
      cars.push({ id: violator ? "violator" : "car" + n, ...ln, s, v: 0, vmax: speeder ? 18 + rand() * 4 : isTruck ? 8 + rand() * 3 : 9 + rand() * 5, vkind, half: isTruck ? 3.4 : 1.9,
        plate: mkPlate(rand), model: isTruck ? TRUCK_MODELS[vkind === "dump" ? "dump" : vkind === "flat" ? "flat" : "boxtruck"][n % 4] : MODELS[Math.floor(rand() * MODELS.length)], osagoBad, osago: osagoBad ? dateIn(-(5 + Math.floor(rand() * 300))) : dateIn(60 + Math.floor(rand() * 600)),
        color: violator ? "#dc2626" : COLORS[Math.floor(rand() * COLORS.length)], violator, x: 0, z: 0, hd: 0, mode: "line", passed: null, ref: null });
    }
  });
  return cars;
}

function startTurn(a, cint, cars, force) {
  // Tanlov: to'g'ri (yoki imkoni bo'lsa o'ngga burilish); to'g'ri yo'l tugasa — o'ngga, bo'lmasa chapga (halqa burchaklarida)
  const key = a.axis + a.dir;
  const hasStraight = a.dir > 0 ? cint < LAST : cint > FIRST;
  const [ra, rd] = RIGHT[key], [la, ld] = LEFT[key];
  const rightOk = canGo(rd, a.c), leftOk = canGo(ld, a.c);
  let pick = null;
  if (hasStraight) { if (rightOk && Math.random() < TURN_P) pick = [ra, rd]; }
  else pick = rightOk ? [ra, rd] : leftOk ? [la, ld] : null;
  if (!pick) return false;
  const [axis2, dir2] = pick, lat2 = lanePos(axis2, dir2, cint), c2 = cint, s2 = a.c + dir2 * ARC_IN;
  // chiqish polosasi band bo'lsa burilmaymiz (majburiy burilishda kutamiz)
  const busy = cars.some((o) => o !== a && !o.disabled && (o.mode === "line" ? o.axis === axis2 && o.lat === lat2 && o.dir === dir2 && Math.abs(o.s - s2) < 8 + a.half + o.half : o.next && o.next.axis === axis2 && o.next.lat === lat2 && o.next.dir === dir2 && Math.abs(o.next.s - s2) < 8 + a.half + o.half));
  if (busy && !force) return hasStraight ? false : "blocked";
  const P0 = a.axis === "H" ? [a.s, a.lat] : [a.lat, a.s]; // (x, z)
  const P2 = axis2 === "H" ? [s2, lat2] : [lat2, s2];
  const P1 = a.axis === "H" ? [lat2, a.lat] : [a.lat, lat2]; // eski va yangi polosa chiziqlarining kesishgan nuqtasi
  let len = 0, prev = P0; for (let i = 1; i <= 8; i++) { const q = bez(P0, P1, P2, i / 8); len += Math.hypot(q[0] - prev[0], q[1] - prev[1]); prev = q; }
  a.mode = "arc"; a.t = 0; a.len = len; a.arc = { P0, P1, P2 };
  a.next = { axis: axis2, dir: dir2, c: c2, lat: lat2, s: s2, passed: axis2 + c2 + ":" + a.c };
  return true;
}

export function Cars({ interactive, heldId, playerRef, onClick, onHover, trafficRef }) {
  const cars = useMemo(() => makeCars(), []);
  trafficRef.current = cars;
  const held = useRef(heldId); held.current = heldId;

  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05), t = lightT(), H = axisState("H", t), V = axisState("V", t), P = playerRef.current;
    cars.forEach((a) => {
      if (a.disabled) return;
      if (a.mode === "arc") { // chorrahada burilish (Bezye egri chizig'i bo'ylab)
        a.v += clamp(Math.min(a.vmax, 6) - a.v, -9 * dt, 3.2 * dt);
        a.t += (a.v * dt) / a.len;
        if (a.t >= 1) { Object.assign(a, a.next, { mode: "line", arc: null, next: null }); }
        else {
          const [x, z] = bez(a.arc.P0, a.arc.P1, a.arc.P2, a.t), [x2, z2] = bez(a.arc.P0, a.arc.P1, a.arc.P2, Math.min(1, a.t + 0.02));
          a.x = x; a.z = z; a.hd = Math.atan2(x2 - x, z2 - z);
          if (a.ref) { a.ref.position.set(a.x, 0, a.z); a.ref.rotation.y = a.hd; }
          return;
        }
      }
      let vDes = a.vmax; const st = a.axis === "H" ? H : V;
      if (a.wait) { if (startTurn(a, a.wait, cars) === true) a.wait = null; else vDes = 0; }
      // 1) svetofor: keyingi to'xtash chizig'i
      let best = Infinity;
      for (const c of R) { const sd = (c - a.s) * a.dir - STOP - a.half; if (sd >= -0.5 && sd < best) best = sd; }
      if (best < 70 && (st === "r" || (st === "y" && best > (a.v * a.v) / 12))) vDes = Math.min(vDes, best < 0.4 ? 0 : Math.sqrt(2 * 5 * (best - 0.3)));
      // 2) oldidagi mashina (xuddi shu polosada)
      for (const o of cars) {
        if (o === a || o.disabled || o.mode === "arc" || o.axis !== a.axis || o.lat !== a.lat || o.dir !== a.dir) continue;
        const g = (o.s - a.s) * a.dir; if (g <= 0) continue;
        const gap = g - (a.half + o.half + 0.8); if (gap < 70) vDes = Math.min(vDes, gap < 1.8 ? Math.min(0, o.v) : o.v + Math.sqrt(2 * 6 * (gap - 1.8)));
      }
      // 3) o'yinchi (piyoda yoki o'zi haydayotgan mashina) yo'lda bo'lsa
      const ps = a.axis === "H" ? P.x : P.z, pl = a.axis === "H" ? P.z : P.x, along = (ps - a.s) * a.dir;
      if (Math.abs(pl - a.lat) < 2.6 && along > 0 && along < 70) vDes = Math.min(vDes, along < 5 ? 0 : Math.sqrt(2 * 6 * (along - 5)));
      // 4) politsiya to'xtatgan mashina
      const isHeld = held.current === a.id || a.towing; if (isHeld) vDes = 0;
      a.v += clamp(vDes - a.v, -(isHeld ? 18 : 9) * dt, 3.2 * dt);
      a.s += a.dir * a.v * dt;
      // 5) chorraha oldida: to'g'ri / burilish
      for (const c of R) {
        const pre = (c - a.s) * a.dir;
        if (pre > -0.5 && pre <= ARC_IN) { const key = a.axis + a.c + ":" + c; if (a.passed !== key) { a.passed = key; if (startTurn(a, c, cars) === "blocked") a.wait = c; } break; }
      }
      if (a.mode === "line" && a.dir * a.s > LAST + 1) { startTurn(a, a.dir > 0 ? LAST : FIRST, cars, true); a.wait = null; } // yo'l tugagan joydan o'tib ketsa majburan buriladi
      if (a.axis === "H") { a.x = a.s; a.z = a.lat; } else { a.x = a.lat; a.z = a.s; }
      a.hd = a.axis === "H" ? (a.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (a.dir > 0 ? 0 : Math.PI);
      if (a.ref) { a.ref.position.set(a.x, 0, a.z); a.ref.rotation.y = a.hd; }
    });
  });

  return cars.map((a) => (
    <group key={a.id} ref={(el) => { a.ref = el; if (el) { el.position.set(a.x, 0, a.z); } }}
      onClick={interactive ? (e) => { if (a.disabled) return; e.stopPropagation(); onClick(a.id); } : undefined}
      onPointerOver={interactive ? () => onHover(a.violator ? "Qizil mashina" : a.vkind ? "Yuk mashinasi — hujjat tekshiruvi uchun bosing" : "Mashina — hujjat tekshiruvi uchun bosing") : undefined}
      onPointerOut={interactive ? () => onHover("") : undefined}>
      {a.vkind ? (a.vkind === "dump" ? <DumpTruck /> : a.vkind === "flat" ? <FlatTruck /> : <BoxTruck color="#e2e8f0" />) : <group scale={0.85}><group rotation-y={-Math.PI / 2}><CarModel color={a.color} beacon={a.violator} /></group></group>}
    </group>
  ));
}

/* ---------- Piyodalar: yo'laklarda yuradi, zebrada svetofor bo'yicha o'tadi ---------- */
function makeWalkers() {
  const rand = rng(21), lines = [];
  R.forEach((c) => [-8, 8].forEach((o) => { lines.push({ axis: "x", lat: c + o }); lines.push({ axis: "z", lat: c + o }); }));
  const out = [];
  for (let i = 0; i < 28; i++) {
    const ln = lines[(i * 5 + 3) % lines.length];
    out.push({ id: "ped" + (i + 1), ...ln, s: -HALF + 20 + rand() * (2 * HALF - 40), dir: rand() < 0.5 ? 1 : -1, speed: 1.3 + rand() * 0.7, v: 0, shirt: SHIRTS[i % SHIRTS.length], mv: { current: true }, ref: null, yRot: null });
  }
  return out;
}

export function Walkers({ interactive, heldId, onClick, onHover, walkersRef }) {
  const walkers = useMemo(makeWalkers, []);
  if (walkersRef) walkersRef.current = walkers;
  const held = useRef(heldId); held.current = heldId;
  useFrame((_, dt0) => {
    const dt = Math.min(dt0, 0.05), t = lightT();
    walkers.forEach((a) => {
      if (a.disabled) return;
      let go = true;
      if (held.current === a.id) go = false;
      else {
        const ax = a.axis === "x" ? "V" : "H"; // piyoda kesib o'tadigan ko'cha harakati
        for (const c of R) {
          const lo = c - 6, hi = c + 6, entering = a.dir > 0 ? (a.s <= lo && a.s > lo - 1.2) : (a.s >= hi && a.s < hi + 1.2);
          if (entering && !(axisState(ax, t) === "r" && timeToGreen(ax, t) >= 11)) { go = false; break; }
        }
      }
      a.v += ((go ? a.speed : 0) - a.v) * Math.min(1, dt * 5);
      a.s += a.dir * a.v * dt; if (a.s > HALF - 6) a.dir = -1; if (a.s < -HALF + 6) a.dir = 1;
      a.mv.current = a.v > 0.25;
      if (a.ref) {
        if (a.axis === "x") { a.ref.position.set(a.s, 0, a.lat); a.ref.rotation.y = a.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
        else { a.ref.position.set(a.lat, 0, a.s); a.ref.rotation.y = a.dir > 0 ? 0 : Math.PI; }
      }
    });
  });
  return walkers.map((a) => (
    <group key={a.id} ref={(el) => { a.ref = el; }}
      onClick={interactive ? (e) => { if (a.disabled) return; e.stopPropagation(); onClick(a.id); } : undefined}
      onPointerOver={interactive ? () => onHover("Piyoda — hujjat so'rash uchun bosing") : undefined}
      onPointerOut={interactive ? () => onHover("") : undefined}>
      <Person shirt={a.shirt} pants="#334155" skin="#e0ac69" moving={a.mv} />
    </group>
  ));
}
