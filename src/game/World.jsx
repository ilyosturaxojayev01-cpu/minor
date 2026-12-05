import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { TargetModel, PLAYER } from "./models.jsx";
import { Person } from "./Person.jsx";
import City from "./City.jsx";
import { INPUT } from "./input.js";
import { Cars, Walkers } from "./Traffic.jsx";
import { VEHICLE_MODEL, Sedan, PlainVan, BoxTruck, FlatTruck, DumpTruck, PoliceCar, TowTruck } from "./vehicles.jsx";
import { CarModel } from "./models.jsx";
import { DISTRICTS, VEHICLES, VEHICLE_SHAPE, pushOut, hallAt, camAt, CELL, R, WORLD, GATES, GATE_OPEN, gatePos, gateHeading, PARKED, LOT_SLOTS, LOT_UNLOAD, LOT_GATE } from "./city.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const SKY = "#a5d8ff", GROUND = "#7a9a62";

/* ---------- Osmon va yer sheyderlari ---------- */
const SKY_VS = `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const SKY_FS = `
uniform vec3 top; uniform vec3 bottom; uniform vec3 sun; varying vec3 vP;
void main(){
  float h = clamp(vP.y*1.4+0.15,0.0,1.0);
  vec3 c = mix(bottom, top, pow(h,0.65));
  float d = max(dot(normalize(vP), normalize(sun)),0.0);
  c += vec3(1.0,0.92,0.75)*pow(d,300.0)*2.5 + vec3(1.0,0.75,0.5)*pow(d,6.0)*0.22;
  gl_FragColor = vec4(c,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const NOISE_GLSL = `
varying vec3 vW;
float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
function groundCompile(s) {
  s.vertexShader = s.vertexShader
    .replace("#include <common>", "#include <common>\nvarying vec3 vW;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvW=(modelMatrix*vec4(transformed,1.0)).xyz;");
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", "#include <common>\n" + NOISE_GLSL)
    .replace("#include <color_fragment>", `#include <color_fragment>
      vec2 q = vW.xz + vW.y*1.7;
      float g = vn(q*0.6)*0.5 + vn(q*3.0)*0.3 + vn(q*13.0)*0.2;
      diffuseColor.rgb *= 0.78 + 0.55*g;`);
}
function skyColors(c) {
  const bottom = new THREE.Color(c).lerp(new THREE.Color("#ffffff"), 0.35);
  const top = new THREE.Color(c).offsetHSL(0.02, 0.15, -0.22);
  return { bottom, top };
}
function Sky() {
  const g = useRef(), cam = useThree((s) => s.camera);
  const u = useMemo(() => { const { top, bottom } = skyColors(SKY); return { top: { value: top }, bottom: { value: bottom }, sun: { value: new THREE.Vector3(0.5, 0.35, -0.75).normalize() } }; }, []);
  useFrame(() => g.current?.position.copy(cam.position));
  return <group ref={g}><mesh renderOrder={-100} frustumCulled={false}><sphereGeometry args={[300, 32, 16]} /><shaderMaterial side={THREE.BackSide} depthWrite={false} depthTest={false} fog={false} uniforms={u} vertexShader={SKY_VS} fragmentShader={SKY_FS} /></mesh></group>;
}

/* Quyosh nuri o'yinchi bilan birga yuradi (shahar katta, soya faqat atrofda kerak) */
function Sun({ posRef, lite }) {
  const l = useRef(), scene = useThree((s) => s.scene);
  useEffect(() => { const t = l.current.target; scene.add(t); return () => scene.remove(t); }, [scene]);
  useFrame(() => { const p = posRef.current; l.current.position.set(p.x + 25, 35, p.z + 15); l.current.target.position.set(p.x, 0, p.z); l.current.target.updateMatrixWorld(); });
  return <directionalLight ref={l} intensity={2.4} color="#fff1dc" castShadow shadow-mapSize={lite ? [1536, 1536] : [3072, 3072]} shadow-bias={-0.0004}
    shadow-camera-left={-55} shadow-camera-right={55} shadow-camera-top={55} shadow-camera-bottom={-55} shadow-camera-near={1} shadow-camera-far={130} />;
}

/* ---------- O'yinchi: yurish, sichqoncha bilan kamera, mashina haydash ---------- */
const tmp = { x: 0, z: 0 };
function Player({ prof, uniform, level, license, onNeedC, canMove, spawn, posRef, orbit, vehiclesRef, driveRef, trafficRef, apiRef, onHint }) {
  const g = useRef(), keys = useRef({}), mv = useRef(false), first = useRef(true), lastHint = useRef(""), canRef = useRef(canMove), licRef = useRef(license);
  const { camera, gl } = useThree();
  canRef.current = canMove; licRef.current = license;

  useLayoutEffect(() => { g.current.position.set(spawn[0], 0, spawn[1]); g.current.rotation.y = Math.PI; posRef.current.set(spawn[0], 0, spawn[1]); }, []);

  const nearest = () => {
    const P = g.current.position; let best = null, bd = 7.5;
    vehiclesRef.current.forEach((v) => { if (v.prof !== prof.id) return; const d = Math.hypot(v.pos.x - P.x, v.pos.z - P.z); if (d < bd) { bd = d; best = v; } });
    return best;
  };
  const enter = (id) => {
    if (!canRef.current || driveRef.current) return;
    const v = id ? vehiclesRef.current.find((x) => x.id === id) : nearest(); if (!v || v.prof !== prof.id) return; // boshqa tashkilot avtomobiliga o'tirib bo'lmaydi
    if (v.cat === "C" && !licRef.current) return onNeedC?.(v); // yuk mashinasi uchun C toifa kerak
    const P = g.current.position; if (Math.hypot(v.pos.x - P.x, v.pos.z - P.z) > 12) return;
    v.speed = 0; driveRef.current = v; mv.current = false; orbit.current.idle = 0;
  };
  const leave = () => {
    const v = driveRef.current; if (!v) return;
    const lx = Math.cos(v.heading), lz = -Math.sin(v.heading); // haydovchi (chap) tomoni
    tmp.x = v.pos.x + lx * 3.2; tmp.z = v.pos.z + lz * 3.2; pushOut(tmp, 0.5);
    g.current.position.set(tmp.x, 0, tmp.z); g.current.rotation.y = v.heading; v.speed = 0; driveRef.current = null;
  };
  apiRef.current = { enter, leave, toggle: () => (driveRef.current ? leave() : enter()) };

  useEffect(() => {
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || "");
    const down = (e) => {
      if (typing(e)) return;
      keys.current[e.code] = true;
      if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
      if (e.code === "KeyF" && !e.repeat) apiRef.current.toggle();
    };
    const up = (e) => { keys.current[e.code] = false; };
    const blur = () => { keys.current = {}; };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", blur);
    return () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }, []);

  /* Kamera: sichqonchani bosib sudrash / bir barmoq bilan sudrash — aylantirish; g'ildirak yoki ikki barmoq (pinch) — masofa */
  useEffect(() => {
    const el = gl.domElement, o = orbit.current, ptrs = new Map(); el.style.touchAction = "none";
    let pinch = 0;
    const down = (e) => {
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch {}
      if (ptrs.size === 1) { o.down = true; o.moved = 0; o.tol = e.pointerType === "touch" ? 14 : 5; }
      else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); o.moved = 999; }
    };
    const move = (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (ptrs.size >= 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 0 && d > 0) o.dist = clamp(o.dist * (pinch / d), 5, 30); pinch = d; return; }
      o.moved += Math.abs(dx) + Math.abs(dy);
      if (o.moved > (o.tol || 5)) { const k = e.pointerType === "touch" ? 0.008 : 0.006; o.yaw -= dx * k; o.pitch = clamp(o.pitch + dy * (k * 0.85), 0.1, 1.35); }
    };
    const up = (e) => { ptrs.delete(e.pointerId); try { el.releasePointerCapture(e.pointerId); } catch {} if (ptrs.size < 2) pinch = 0; if (ptrs.size === 0) o.down = false; };
    const wheel = (e) => { e.preventDefault(); o.dist = clamp(o.dist * (1 + e.deltaY * 0.001), 5, 30); };
    const ctx = (e) => e.preventDefault();
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false }); el.addEventListener("contextmenu", ctx);
    return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("wheel", wheel); el.removeEventListener("contextmenu", ctx); };
  }, [gl]);

  useFrame((s, dt0) => {
    const dt = Math.min(dt0, 0.05), k = keys.current, o = orbit.current, P = g.current.position, can = canRef.current, drv = driveRef.current;
    const key = (...c) => c.some((x) => k[x]);
    let tx, tz, dist = o.dist;

    if (drv) {
      /* ----- mashina haydash ----- */
      const sh = VEHICLE_SHAPE[drv.kind];
      const thr = can ? clamp((key("KeyW", "ArrowUp") ? 1 : 0) - (key("KeyS", "ArrowDown") ? 1 : 0) + INPUT.y, -1, 1) : 0;
      const str = can ? clamp((key("KeyA", "ArrowLeft") ? 1 : 0) - (key("KeyD", "ArrowRight") ? 1 : 0) - INPUT.x, -1, 1) : 0;
      let v = drv.speed;
      if (thr > 0) v += (v < 0 ? 26 : 10 * (1 - (v / sh.top) * 0.6)) * dt;
      else if (thr < 0) v -= (v > 0 ? 24 : 7) * dt;
      else v -= Math.sign(v) * Math.min(Math.abs(v), 3.5 * dt);
      if (can && (k.Space || INPUT.brake)) v -= Math.sign(v) * Math.min(Math.abs(v), 32 * dt);
      v = clamp(v, -7, sh.top);
      drv.heading += str * (1.9 / (1 + Math.abs(v) / 14)) * clamp(v / 4, -1, 1) * dt;
      const fx = Math.sin(drv.heading), fz = Math.cos(drv.heading);
      drv.pos.x += fx * v * dt; drv.pos.z += fz * v * dt;
      // binolar bilan to'qnashuv (old va orqa doira)
      let hit = false;
      [1, -1].forEach((sg) => {
        tmp.x = drv.pos.x + fx * sh.off * sg; tmp.z = drv.pos.z + fz * sh.off * sg; const ox = tmp.x, oz = tmp.z;
        if (pushOut(tmp, sh.r)) { drv.pos.x += tmp.x - ox; drv.pos.z += tmp.z - oz; hit = true; }
      });
      if (hit) v *= 0.55;
      // yo'ldagi mashinalar bilan to'qnashuv
      (trafficRef.current || []).forEach((a) => {
        const dx = drv.pos.x - a.x, dz = drv.pos.z - a.z, d = Math.hypot(dx, dz), lim = 2.0 + sh.r + sh.off * 0.6;
        if (d < lim && d > 0.001) { const push = (lim - d) * 0.5; drv.pos.x += (dx / d) * push; drv.pos.z += (dz / d) * push; v *= 1 - Math.min(1, dt * 4); }
      });
      drv.pos.x = clamp(drv.pos.x, -WORLD, WORLD); drv.pos.z = clamp(drv.pos.z, -WORLD, WORLD);
      drv.speed = v;
      if (drv.ref) { drv.ref.position.set(drv.pos.x, 0, drv.pos.z); drv.ref.rotation.y = drv.heading; }
      P.set(drv.pos.x, 0, drv.pos.z); g.current.visible = false; mv.current = false;
      // kamera sudralmasa, mashina orqasiga o'zi o'tib oladi
      o.idle = o.down ? 0 : (o.idle || 0) + dt;
      if (o.idle > 1.2) { const d = ((drv.heading + Math.PI - o.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; o.yaw += d * Math.min(1, dt * 2.5); }
      tx = drv.pos.x; tz = drv.pos.z; dist *= 1.35;
    } else {
      /* ----- piyoda yurish (kameraga nisbatan) ----- */
      g.current.visible = true;
      const ix = clamp((key("KeyD", "ArrowRight") ? 1 : 0) - (key("KeyA", "ArrowLeft") ? 1 : 0) + INPUT.x, -1, 1), iz = clamp((key("KeyW", "ArrowUp") ? 1 : 0) - (key("KeyS", "ArrowDown") ? 1 : 0) + INPUT.y, -1, 1), mag = Math.min(1, Math.hypot(ix, iz));
      mv.current = false;
      if (can && mag > 0.05) {
        const fx = -Math.sin(o.yaw), fz = -Math.cos(o.yaw), rx = Math.cos(o.yaw), rz = -Math.sin(o.yaw);
        const dx = rx * ix + fx * iz, dz = rz * ix + fz * iz, l = Math.hypot(dx, dz), sp = (key("ShiftLeft", "ShiftRight") || INPUT.run ? 8.5 : 5) * mag;
        P.x += (dx / l) * sp * dt; P.z += (dz / l) * sp * dt; g.current.rotation.y = Math.atan2(dx, dz); mv.current = true;
        pushOut(P, 0.45); P.x = clamp(P.x, -WORLD, WORLD); P.z = clamp(P.z, -WORLD, WORLD);
      }
      tx = P.x; tz = P.z;
    }
    posRef.current.set(P.x, 0, P.z); PLAYER.x = P.x; PLAYER.z = P.z;

    /* ----- kamera ----- */
    let pitch = o.pitch; if (!drv && hallAt(P.x, P.z)) { dist = Math.min(dist, 8); pitch = Math.max(pitch, 1.1); } // bino ichida: tom yashirin, kamera tepadan
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const want = new THREE.Vector3(tx + Math.sin(o.yaw) * cp * dist, Math.max(0.8, 1.5 + sp * dist), tz + Math.cos(o.yaw) * cp * dist);
    if (first.current) { camera.position.copy(want); first.current = false; } else camera.position.lerp(want, 1 - Math.exp(-dt * 14));
    camera.lookAt(tx, 1.3, tz);

    /* ----- yordam yozuvi (faqat o'zgarsa yuboriladi) ----- */
    let hint = "";
    if (drv) hint = `🚗 ${drv.name} · ${Math.round((Math.abs(drv.speed) * 3.6) / 5) * 5} km/soat · W/S — gaz/tormoz · A/D — burilish · Space — qo'l tormozi · F — tushish`;
    else if (can) { const n = nearest(); if (n) hint = n.cat === "C" && !licRef.current ? `F — «${n.name}» (C toifa guvohnomasi kerak)` : `F — «${n.name}»ga o'tirish`; }
    if (hint !== lastHint.current) { lastHint.current = hint; onHint?.(hint); }
  });

  const c = uniform ? (prof.uniformFor ? prof.uniformFor(level) : prof.uniform) : { shirt: "#9ca3af", pants: "#6b7280", hat: null };
  return <group ref={g}><Person {...c} moving={mv} /></group>;
}

/* ---------- Kishanlangan shaxs: politsiya ortidan yuradi, mashinaga o'tiradi ---------- */
function Suspect({ suspect, posRef, driveRef, susRef }) {
  const g = useRef(), mv = useRef(false), S = useRef({ init: false, boarded: false });
  useFrame((s, dt0) => {
    const dt = Math.min(dt0, 0.05), P = posRef.current, drv = driveRef.current, p = g.current.position, st = S.current;
    if (!st.init) { p.set(P.x + 1.5, 0, P.z + 1.5); st.init = true; }
    if (drv) { if (!st.boarded && Math.hypot(drv.pos.x - p.x, drv.pos.z - p.z) < 12) st.boarded = true; }
    else if (st.boarded) { st.boarded = false; p.set(P.x + 1.8, 0, P.z + 1.2); pushOut(p, 0.45); }
    g.current.visible = !st.boarded; mv.current = false;
    if (st.boarded) p.set(drv.pos.x, 0, drv.pos.z);
    else {
      const dx = P.x - p.x, dz = P.z - p.z, d = Math.hypot(dx, dz);
      if (d > 2.2) { const sp = Math.min(8, 3.5 + (d - 2.2) * 2); p.x += (dx / d) * sp * dt; p.z += (dz / d) * sp * dt; g.current.rotation.y = Math.atan2(dx, dz); mv.current = true; pushOut(p, 0.45); }
    }
    susRef.current = { x: p.x, z: p.z, boarded: st.boarded };
  });
  useEffect(() => () => { susRef.current = null; }, []);
  return <group ref={g}><Person shirt={suspect.shirt} pants="#374151" cuffs moving={mv} /></group>;
}

/* ---------- Chegara (KPP) avtomobillari ---------- */
function KppModel({ kind, color }) {
  if (kind === "sedan") return <Sedan color={color} />;
  if (kind === "van") return <PlainVan color={color} label="YUK" />;
  if (kind === "boxtruck") return <BoxTruck color={color} />;
  if (kind === "flat") return <FlatTruck />;
  return <DumpTruck />;
}
function KppFleet({ kppRef, list, onTap, onHover, posRef }) {
  useFrame((s, dt0) => {
    const K = kppRef.current; if (!K) return; const g = K.gate, dt = Math.min(dt0, 0.05);
    const q = K.list.filter((e) => e.state === "queue" || e.state === "waiting").sort((a, b) => a.idx - b.idx);
    q.forEach((e, slot) => {
      const target = g.barrierS - g.dir * (7 + 12 * slot), dist = (target - e.s) * g.dir;
      if (dist > 0.25) e.s += g.dir * Math.min(Math.min(12, 1 + dist * 0.9) * dt, dist);
      else if (slot === 0 && e.state === "queue") e.state = "waiting";
    });
    K.list.forEach((e) => {
      if (e.state === "passing") { e.v = Math.min(10, e.v + 6 * dt); e.s += g.dir * e.v * dt; if ((e.s - g.barrierS) * g.dir > 7) GATE_OPEN[g.id].t = 0; if ((e.s - g.exitS) * g.dir >= 0) e.state = "done"; }
      if (e.state === "returning") { e.v = Math.min(10, e.v + 6 * dt); e.s -= g.dir * e.v * dt; if ((e.s - g.startS) * g.dir <= 0) e.state = "done"; }
      if (!e.ref) return;
      const gone = e.state === "done" || e.state === "backup"; e.ref.visible = !gone;
      const p = gatePos(g, e.s, e.lat); e.ref.position.set(p.x, gone ? -500 : 0, p.z); // ketgan mashina bosishni to'smasin e.ref.rotation.y = gateHeading(g, e.state === "returning" ? -g.dir : g.dir);
    });
  });
  return list.map((e) => (
    <group key={e.idx} ref={(el) => { e.ref = el; }}
      onClick={(ev) => { if (e.state === "done" || e.state === "backup") return; ev.stopPropagation(); onTap(e.state === "waiting" ? "kpp:" + e.idx : "kppwait"); }}
      onPointerOver={() => onHover(e.state === "waiting" ? "Avtomobil — tekshirish uchun bosing" : "Avtomobil navbatda")} onPointerOut={() => onHover("")}>
      <KppModel kind={e.kind} color={e.color} />
    </group>
  ));
}

/* ---------- Qo'shimcha kuchlar: NPC politsiya mashinada keladi, qoidabuzarni olib ketadi ---------- */
const smooth = (t) => t * t * (3 - 2 * t), cl01 = (t) => Math.max(0, Math.min(1, t));
function BackupUnit({ b, onDone }) {
  const car = useRef(), o1 = useRef(), o2 = useRef(), sus = useRef(), mv = useRef(false), t0 = useRef(null);
  const geo = useMemo(() => {
    const nz = R.reduce((a, c) => (Math.abs(c - b.z) < Math.abs(a - b.z) ? c : a)), nx = R.reduce((a, c) => (Math.abs(c - b.x) < Math.abs(a - b.x) ? c : a));
    const H = Math.abs(b.z - nz) <= Math.abs(b.x - nx), T = H ? b.x : b.z, dir = T > 0 ? 1 : -1; // markazdan chekkaga qarab keladi... (yo'l ichida qoladi)
    const lane = (d) => (H ? (d > 0 ? nz + 3 : nz - 3) : (d > 0 ? nx - 3 : nx + 3));
    const s0 = T - dir * 55, s1 = T - dir * 6; // boshlanish va to'xtash nuqtasi (o'q bo'ylab)
    const pos = (s, l) => (H ? [s, l] : [l, s]), hd = (d) => (H ? (d > 0 ? Math.PI / 2 : -Math.PI / 2) : (d > 0 ? 0 : Math.PI));
    return { H, dir, lane: lane(dir), laneBack: lane(-dir), s0, s1, pos, hd };
  }, [b]);
  useFrame((s) => {
    if (t0.current === null) t0.current = s.clock.elapsedTime; const t = s.clock.elapsedTime - t0.current, G = geo;
    const stop = G.pos(G.s1, G.lane), T = [b.x, b.z], face = (r, dx, dz) => { if (r.current) r.current.rotation.y = Math.atan2(dx, dz); };
    // 0–4.5 s mashina keladi; 12–16.5 s ketadi
    let cs, lane, dirH = G.dir;
    if (t < 12) { cs = G.s0 + (G.s1 - G.s0) * smooth(cl01(t / 4.5)); lane = G.lane; } else { cs = G.s1 - G.dir * 0 + (G.s0 - G.s1) * smooth(cl01((t - 12) / 4.5)); lane = G.laneBack; dirH = -G.dir; }
    const cp = G.pos(cs, lane); car.current.position.set(cp[0], 0, cp[1]); car.current.rotation.y = G.hd(dirH);
    const door = [stop[0] + (G.H ? 0 : (T[0] > stop[0] ? 2.4 : -2.4)), stop[1] + (G.H ? (T[1] > stop[1] ? 2.4 : -2.4) : 0)];
    const walk = (from, to, k, ref, off) => { const x = from[0] + (to[0] - from[0]) * k + off, z = from[1] + (to[1] - from[1]) * k; ref.current.position.set(x, 0, z); face(ref, to[0] - from[0], to[1] - from[1]); };
    const out = t >= 4.5 && t < 11.7, going = t < 8.2;
    o1.current.visible = o2.current.visible = out;
    mv.current = (t >= 5.5 && t < 8) || (t >= 9 && t < 11.5);
    if (out) {
      const k = t < 8.2 ? smooth(cl01((t - 5.5) / 2.5)) : t < 9 ? 1 : 1 - smooth(cl01((t - 9) / 2.5));
      walk(door, [T[0] + 0.9, T[1] + 0.9], k, o1, 0); walk([door[0] + 0.8, door[1] + 0.8], [T[0] - 0.9, T[1] + 0.9], k, o2, 0);
      sus.current.visible = t >= 8;
      if (t >= 8) { walk(door, [T[0], T[1]], k, sus, 0); }
    } else sus.current.visible = false;
    if (t > 17) onDone();
  });
  const U1 = { shirt: "#8fb4e0", pants: "#0f172a", hat: "#1f2a44", stripe: 1 }, U2 = { shirt: "#5b86c4", pants: "#0f172a", hat: "#1f2a44", band: "#d4af37", stars: 2, tie: true, badge: true };
  return (
    <group>
      <group ref={car}><PoliceCar /></group>
      <group ref={o1} visible={false}><Person {...U1} moving={mv} /></group>
      <group ref={o2} visible={false}><Person {...U2} moving={mv} /></group>
      <group ref={sus} visible={false}><Person shirt="#6b7280" pants="#374151" cuffs moving={mv} /></group>
    </group>
  );
}

/* ---------- Noto'g'ri to'xtagan avtomobillar ---------- */
function ParkedCars({ list, interactive, onClick, onHover }) {
  return list.map((p) => (
    <group key={p.id} ref={(el) => { p.ref = el; if (el && !p.hidden) el.position.set(p.x, 0, p.z); }} rotation={[0, p.heading, 0]}
      onClick={interactive ? (e) => { if (p.hidden) return; e.stopPropagation(); onClick(p.id); } : undefined}
      onPointerOver={interactive ? () => { if (!p.hidden) onHover("Noto'g'ri to'xtagan avtomobil — hujjat tekshiruvi uchun bosing"); } : undefined}
      onPointerOut={interactive ? () => onHover("") : undefined}>
      <group scale={0.85}><group rotation-y={-Math.PI / 2}><CarModel color={p.color} /></group></group>
    </group>
  ));
}

/* ---------- Evakuator: mashinaga boradi, ortadi, jarima maydonchasiga olib boradi ---------- */
const nearR = (v) => R.reduce((a, c) => (Math.abs(c - v) < Math.abs(a - v) ? c : a));
function towPath(T) {
  const xa = nearR(T.x), zb = nearR(T.z), dH = Math.abs(T.z - zb), dV = Math.abs(T.x - xa);
  const raw = [LOT_UNLOAD, [LOT_UNLOAD[0], -52], [xa, -52]];
  if (dH <= dV) raw.push([xa, zb], [T.x, zb], [T.x, T.z]); else raw.push([xa, T.z], [T.x, T.z]);
  const pts = raw.filter((p, i) => i === 0 || Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) > 0.5);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, total: Math.max(1, cum[cum.length - 1] - 6) }; // mashinadan 6 m oldin to'xtaydi
}
function TowUnit({ job, onHook, onUnload, onDone }) {
  const g = useRef(), bed = useRef(), st = useRef({ d: 0, phase: "out", wait: 0, hd: null }), path = useMemo(() => towPath(job), [job]);
  useFrame((s, dt0) => {
    const dt = Math.min(dt0, 0.05), S = st.current, L = path.total, V = 18;
    if (S.phase === "out") { S.d = Math.min(L, S.d + Math.min(V, 3 + S.d * 3, 3 + (L - S.d) * 1.5) * dt); if (L - S.d < 0.05) { S.phase = "hook"; S.wait = 2.5; } }
    else if (S.phase === "hook") { if (!S.hooked) { S.hooked = true; onHook(job); bed.current.visible = true; } S.wait -= dt; if (S.wait <= 0) S.phase = "back"; }
    else if (S.phase === "back") { S.d = Math.max(0, S.d - Math.min(V, 3 + S.d * 3, 3 + (L - S.d + 8) * 1.5) * dt); if (S.d <= 0.05) { S.phase = "unload"; S.wait = 1.8; } }
    else if (S.phase === "unload") { if (!S.unloaded) { S.unloaded = true; onUnload(job); bed.current.visible = false; } S.wait -= dt; if (S.wait <= 0) { onDone(); S.phase = "gone"; g.current.visible = false; } }
    const P = path.pts, C = path.cum; let i = 1; while (i < P.length - 1 && C[i] < S.d) i++;
    const a = P[i - 1], b = P[i], len = Math.max(0.001, C[i] - C[i - 1]), t = Math.max(0, Math.min(1, (S.d - C[i - 1]) / len));
    g.current.position.set(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t);
    const back = S.phase === "back" || S.phase === "unload" || S.phase === "gone", tgt = Math.atan2(b[0] - a[0], b[1] - a[1]) + (back ? Math.PI : 0);
    if (S.hd === null) S.hd = tgt; let dd = ((tgt - S.hd + Math.PI * 3) % (Math.PI * 2)) - Math.PI; S.hd += dd * Math.min(1, dt * 7); g.current.rotation.y = S.hd;
  });
  return (
    <group ref={g}>
      <TowTruck />
      <group ref={bed} visible={false} position={[0, 1.3, -2.9]} scale={0.8}><group rotation-y={-Math.PI / 2}><CarModel color={job.color} /></group></group>
    </group>
  );
}
function LotCars({ list }) {
  return list.map((c) => { const sl = LOT_SLOTS[c.slot]; return <group key={c.slot + "_" + c.key} position={[sl.x, 0, sl.z]} scale={0.85}><group rotation-y={-Math.PI / 2}><CarModel color={c.color} /></group></group>; });
}

/* ---------- AI hamkasb ---------- */
function Npc({ call, posRef, home }) {
  const g = useRef(), mv = useRef(false);
  useFrame((s, dt) => {
    const p = g.current.position;
    const t = call ? new THREE.Vector3(posRef.current.x + 1.8, 0, posRef.current.z) : new THREE.Vector3(home[0], 0, home[1]);
    mv.current = p.distanceTo(t) > 0.3; p.lerp(t, Math.min(1, dt * 2));
    g.current.rotation.y = call ? Math.atan2(posRef.current.x - p.x, posRef.current.z - p.z) : 0;
  });
  return <group ref={g} position={[home[0], 0, home[1]]}><Person shirt="#0ea5e9" pants="#1e293b" hat="#0ea5e9" skin="#d9a066" moving={mv} /></group>;
}

/* ---------- Sahna ---------- */
export default function World({ prof, uniform, level = 1, license = false, lite = false, canMove, call, flags, heldId, onTarget, onHover, onHint, api, suspect, jailed = [] }) {
  const D = useMemo(() => DISTRICTS.find((d) => d.prof.id === prof.id), [prof.id]);
  const spawn = D.spawn;
  const posRef = useRef(new THREE.Vector3(spawn[0], 0, spawn[1]));
  const orbit = useRef({ yaw: 0, pitch: 0.5, dist: 11, moved: 0, down: false, lx: 0, ly: 0, idle: 0, tol: 5 });
  const vehiclesRef = useRef(VEHICLES.map((v) => ({ ...v, pos: new THREE.Vector3(v.x, 0, v.z), speed: 0, ref: null })));
  const driveRef = useRef(null), trafficRef = useRef([]), apiRef = useRef({});
  const fogColor = useMemo(() => skyColors(SKY).bottom, []);
  const tap = (id) => { if (orbit.current.moved > (orbit.current.tol || 5)) return; onTarget(id); }; // sudrash (kamera) bosish hisoblanmaydi
  const police = prof.id === "politsiya", walkersRef = useRef([]), susRef = useRef(null), kppRef = useRef(null);
  const [kppList, setKppList] = useState([]), [backups, setBackups] = useState([]), [tows, setTows] = useState([]), [lotCars, setLotCars] = useState([]);
  const parkedRef = useRef(null), lotNext = useRef(0);
  if (!parkedRef.current) parkedRef.current = PARKED.map((p) => ({ ...p, hidden: false, ref: null }));
  const carInfo = (a) => ({ id: a.id, plate: a.plate, model: a.model, vkind: a.vkind, color: a.color, kmh: a.v * 3.6, osago: a.osago, osagoBad: a.osagoBad, cam: camAt(a.x, a.z) });
  if (api) api.current = { getCar: (id) => { const a = (trafficRef.current || []).find((x) => x.id === id); return a ? carInfo(a) : null; }, getFeed: () => (trafficRef.current || []).filter((a) => !a.disabled).map(carInfo).filter((c) => c.cam),
    // qo'lga olingan shaxsning mashinasi/o'zi yo'ldan 90 soniyaga olib tashlanadi
    callBackup: (x, z) => setBackups((b) => [...b, { id: Date.now() + Math.random(), x: x ?? posRef.current.x, z: z ?? posRef.current.z }]),
    startKpp: (gateId, specs) => { const g = GATES.find((x) => x.id === gateId); GATE_OPEN[g.id].t = 0;
      const list = specs.map((sp, i) => ({ idx: i, kind: sp.vkind, color: sp.color, state: "queue", s: g.startS - g.dir * i * 16, lat: g.lat, v: 0, ref: null }));
      kppRef.current = { gate: g, list }; setKppList(list); },
    kppReady: (idx) => kppRef.current?.list[idx]?.state === "waiting",
    kppDecide: (idx, dec) => { const K = kppRef.current, e = K?.list[idx]; if (!e) return; const g = K.gate;
      if (dec === "allow") { e.state = "passing"; e.v = 0; GATE_OPEN[g.id].t = 1; }
      else if (dec === "return") { e.state = "returning"; e.v = 0; e.lat = 2 * g.c - g.lat; }
      else { const p = gatePos(g, e.s, e.lat); e.state = "backup"; setBackups((b) => [...b, { id: Date.now() + Math.random(), x: p.x, z: p.z }]); } },
    clearKpp: () => { kppRef.current = null; setKppList([]); GATES.forEach((g) => { GATE_OPEN[g.id].t = 0; }); },
    // Evakuator chaqirish (noto'g'ri parkovka, guvohnoma/sug'urta/toifa muammosi bo'lgan mashinalar)
    towCar: (id) => {
      const p = parkedRef.current.find((x) => x.id === id), a = (trafficRef.current || []).find((x) => x.id === id), src = p || a;
      if (!src || src.hidden || src.disabled) return false;
      if (a) a.towing = true;
      setTows((t) => [...t, { key: Date.now() + Math.random(), id, x: p ? p.x : a.x, z: p ? p.z : a.z, color: src.color }]); return true;
    },
    removeTarget: (id) => { const a = [...(trafficRef.current || []), ...(walkersRef.current || [])].find((x) => x.id === id); if (!a) return; a.disabled = true; if (a.ref) { a.ref.visible = false; a.ref.position.y = -500; } setTimeout(() => { a.disabled = false; a.v = 0; if (a.ref) { a.ref.visible = true; a.ref.position.y = 0; } }, 90000); },
    // qamash mumkinmi? (panjara yonida, qoidabuzar yoningizda va mashinadan tushgan)
    jailCheck: () => { const P = posRef.current, S = susRef.current, b = CELL.bars;
      if (!S) return { ok: false, msg: "Qamash uchun avval qoidabuzarni kishanlang." };
      if (Math.hypot(P.x - b.x, P.z - b.z) > 9) return { ok: false, msg: "Panjaraga yaqinroq keling (shtabning o'ng xonasi)." };
      if (S.boarded || Math.hypot(S.x - P.x, S.z - P.z) > 12) return { ok: false, msg: "Qoidabuzar yoningizda bo'lishi kerak (uni mashinadan tushiring)." };
      return { ok: true }; } };

  return (
    <Canvas shadows dpr={lite ? [1, 1.25] : [1, 2]} camera={{ position: [spawn[0], 6.5, spawn[1] + 10], fov: 55, near: 0.3, far: 900 }}
      gl={{ antialias: !lite, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}>
      <Sky />
      <fog attach="fog" args={[fogColor, 140, 330]} />
      <hemisphereLight args={["#cfe8ff", GROUND, 0.7]} />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.2} position={[0, 9, 4]} scale={[24, 8, 1]} onUpdate={(l) => l.lookAt(0, 0, 0)} />
        <Lightformer form="rect" intensity={1.4} color="#ffe7c2" position={[12, 3, -4]} scale={[8, 6, 1]} onUpdate={(l) => l.lookAt(0, 0, 0)} />
        <Lightformer form="rect" intensity={1.0} color="#bcd7ff" position={[-12, 3, 4]} scale={[8, 6, 1]} onUpdate={(l) => l.lookAt(0, 0, 0)} />
      </Environment>
      <Sun posRef={posRef} lite={lite} />

      <mesh rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[1600, 1600]} />
        <meshStandardMaterial color={GROUND} roughness={1} onBeforeCompile={groundCompile} customProgramCacheKey={() => "ground2"} /></mesh>

      <City />

      {/* Barcha kasblarning ish obyektlari shaharda; faqat tanlangan kasbniki ishlaydi */}
      {DISTRICTS.map((d) => d.actions.map((a) => {
        const mine = d.prof.id === prof.id, R = Math.max(a.size[0], a.size[2]) * 0.75 + 0.2, ready = mine && (!a.requires || a.requires.every((x) => flags.has(x)));
        return (
          <group key={d.prof.id + a.id} position={[a.wpos[0], 0, a.wpos[1]]}
            onClick={(e) => { e.stopPropagation(); if (mine && a.near && Math.hypot(posRef.current.x - a.wpos[0], posRef.current.z - a.wpos[1]) > a.near) return tap("toofar:" + a.label); tap(mine ? a.id : "other:" + d.prof.name); }}
            onPointerOver={() => onHover(mine ? a.label : `${a.label} — «${d.prof.name}» kasbi`)} onPointerOut={() => onHover("")}>
            <TargetModel label={a.label} color={a.color} size={a.size} done={false} />
            <mesh rotation-x={-Math.PI / 2} position={[0, 0.12, 0]}><ringGeometry args={[R, R + 0.1, 40]} />
              <meshBasicMaterial color={ready ? "#5eead4" : "#94a3b8"} transparent opacity={ready ? 0.7 : 0.25} /></mesh>
          </group>
        );
      }))}

      {/* Tashkilot avtomobillari — istalgan o'yinchi (istalgan kasb) o'tirib haydashi mumkin */}
      {vehiclesRef.current.map((v) => {
        const M = VEHICLE_MODEL[v.kind];
        return (
          <group key={v.id} ref={(el) => { v.ref = el; if (el) { el.position.set(v.pos.x, 0, v.pos.z); el.rotation.y = v.heading; } }}
            onClick={(e) => { e.stopPropagation(); if (v.prof !== prof.id) return tap("othercar:" + DISTRICTS.find((x) => x.prof.id === v.prof).prof.name); if (orbit.current.moved > (orbit.current.tol || 5)) return; apiRef.current.enter?.(v.id); }}
            onPointerOver={() => onHover(v.prof === prof.id ? `${v.name} — yaqin kelib F bosing yoki bosing` : `${v.name} (boshqa tashkilotniki)`)} onPointerOut={() => onHover("")}>
            <M />
          </group>
        );
      })}

      <Cars interactive={police} heldId={heldId} playerRef={posRef} onClick={tap} onHover={onHover} trafficRef={trafficRef} />
      <KppFleet kppRef={kppRef} list={kppList} onTap={(id) => { const K = kppRef.current; if (K) { const b = gatePos(K.gate, K.gate.barrierS, K.gate.c); if (Math.hypot(posRef.current.x - b.x, posRef.current.z - b.z) > 24) return tap("kppfar"); } tap(id); }} onHover={onHover} posRef={posRef} />
      <ParkedCars list={parkedRef.current} interactive={police} onClick={tap} onHover={onHover} />
      <LotCars list={lotCars} />
      {tows.map((j) => <TowUnit key={j.key} job={j}
        onHook={(job) => { // asl mashinani joyidan olib tashlash (240 soniyadan keyin qaytadi)
          const p = parkedRef.current.find((x) => x.id === job.id), a = (trafficRef.current || []).find((x) => x.id === job.id), o = p || a; if (!o) return;
          if (p) p.hidden = true; else { a.towing = false; a.disabled = true; }
          if (o.ref) { o.ref.visible = false; o.ref.position.y = -500; }
          setTimeout(() => { if (p) p.hidden = false; else { a.disabled = false; a.v = 0; } if (o.ref) { o.ref.visible = true; o.ref.position.y = 0; } }, 240000); }}
        onUnload={(job) => { const slot = lotNext.current++ % LOT_SLOTS.length; setLotCars((l) => [...l.filter((c) => c.slot !== slot), { key: job.key, color: job.color, slot }]); }}
        onDone={() => setTows((l) => l.filter((x) => x.key !== j.key))} />)}
      {backups.map((b) => <BackupUnit key={b.id} b={b} onDone={() => setBackups((l) => l.filter((x) => x.id !== b.id))} />)}
      {police && GATES.map((g) => <mesh key={g.id} position={[g.booth[0], 1.5, g.booth[1]]} onClick={(e) => { e.stopPropagation(); const P = posRef.current; tap(Math.hypot(P.x - g.booth[0], P.z - g.booth[1]) > 28 ? "kppfar" : "kppstart:" + g.id); }}
        onPointerOver={() => onHover(`${g.name} posti — chegara tekshiruvini boshlash`)} onPointerOut={() => onHover("")}><boxGeometry args={[5.5, 3, 5.5]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>)}
      <Walkers interactive={police} heldId={heldId} onClick={tap} onHover={onHover} walkersRef={walkersRef} />

      {/* Qamoqxona: panjarani bosing; qamalganlar panjara ortida o'tiradi */}
      {police && <mesh position={[CELL.bars.x, 1.5, CELL.bars.z]} onClick={(e) => { e.stopPropagation(); tap("jail"); }} onPointerOver={() => onHover("Panjara — qoidabuzarni qamash uchun bosing")} onPointerOut={() => onHover("")}>
        <boxGeometry args={[CELL.bars.w, 3, 0.6]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>}
      {jailed.map((j, i) => <group key={i} position={[CELL.slots[i % 3][0], 0.1, CELL.slots[i % 3][1]]}><Person shirt={j.shirt} pants="#374151" cuffs sit /></group>)}
      {suspect && <Suspect key={suspect.t} suspect={suspect} posRef={posRef} driveRef={driveRef} susRef={susRef} />}

      <Npc call={call} posRef={posRef} home={[spawn[0] + 2.5, spawn[1]]} />
      <Player prof={prof} uniform={uniform} level={level} license={license} onNeedC={(v) => onTarget("needC:" + v.name)} canMove={canMove} spawn={spawn} posRef={posRef} orbit={orbit} vehiclesRef={vehiclesRef} driveRef={driveRef} trafficRef={trafficRef} apiRef={apiRef} onHint={onHint} />

      <EffectComposer multisampling={lite ? 0 : 4}>
        <Bloom intensity={0.7} luminanceThreshold={0.85} luminanceSmoothing={0.2} mipmapBlur />
        <Vignette eskil={false} offset={0.2} darkness={0.55} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>
    </Canvas>
  );
}
