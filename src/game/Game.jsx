import { Component, useEffect, useRef, useState } from "react";
import { loadProgress, saveProgress, writeLocal } from "../progress.js";
import World from "./World.jsx";
import DocCheck from "./DocCheck.jsx";
import Cctv from "./Cctv.jsx";
import TouchControls from "./TouchControls.jsx";
import { useDevice } from "../device.js";
import KppCheck from "./KppCheck.jsx";
import { genKpp, KPP_KINDS, TOW_KEYS } from "./documents.js";
import { LIMIT_KMH, GATES, PARKED } from "./city.js";
const EXAM = [
  { q: "Yuk mashinasini haydash uchun qaysi toifa (kategoriya) kerak?", o: ["A", "B", "C", "D"], c: 2 },
  { q: "Og'ir yuk mashinasining to'xtash masofasi yengil avtomobilga nisbatan qanday?", o: ["Qisqaroq", "Teng", "Uzunroq", "Farqi yo'q"], c: 2 },
  { q: "Yuk ortilgan mashinada burilishdan oldin tezlikni nima qilish kerak?", o: ["Oshirish", "Kamaytirish", "O'zgartirmaslik", "Signal berib oshirish"], c: 1 },
];
import { genIdentity } from "./documents.js";
import { answerQuestion, speak, listen } from "./ai.js";

class Boundary extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return <div className="page"><h2>3D sahnani yuklashda xatolik</h2><pre className="err" style={{ whiteSpace: "pre-wrap" }}>{String(this.state.err?.message || this.state.err)}</pre><button onClick={this.props.onExit}>Orqaga</button></div>;
  }
}

export const levelOf = (prof, stats) => { if (prof.levelFn) return prof.levelFn(stats); const v = stats[prof.levelStat] || 0; let l = 1; prof.levels.forEach((t, i) => { if (v >= t) l = i + 1; }); return l; };

export default function Game({ prof, user, onExit }) {
  const [phase, setPhase] = useState("loading"); // loading | contract | work
  const [msgs, setMsgs] = useState([]), [input, setInput] = useState("");
  const [uniform, setUniform] = useState(false);
  const [stats, setStats] = useState({}), [total, setTotal] = useState(0), [mistakes, setMistakes] = useState(0);
  const [flags, setFlags] = useState(new Set());
  const [call, setCall] = useState(false), [form, setForm] = useState(null), [check, setCheck] = useState(null), [held, setHeld] = useState(null);
  const [hover, setHover] = useState(""), [voice, setVoice] = useState(true), [hint, setHint] = useState(""), [cctv, setCctv] = useState(false), [radar, setRadar] = useState({ on: false, read: null });
  const [kpp, setKpp] = useState(null), [kppCheck, setKppCheck] = useState(null), [exam, setExam] = useState(null), [suspect, setSuspect] = useState(null), [jailed, setJailed] = useState([]);
  const latest = useRef(null), warned = useRef(false);
  const worldApi = useRef({});
  const dev = useDevice(), [ui, setUi] = useState({ id: false, tasks: false, chat: false }), [toast, setToast] = useState(null), toastT = useRef(null);
  const driving = hint.startsWith("🚗"), fullscreen = () => { document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.("landscape")).catch(() => {}); };
  const boxRef = useRef(), lastDone = useRef({}), counts = useRef({});
  const name = user.displayName || user.email;

  const level = levelOf(prof, stats), rank = prof.ranks[level - 1], nextAt = prof.progress ? null : prof.levels[level], statVal = stats[prof.levelStat] || 0, prog = prof.progress?.(stats, level);
  const say = (who, text) => { setMsgs((m) => [...m, { who, text }]); if (who !== "me") { speak(text, voice); setToast({ who, text }); clearTimeout(toastT.current); toastT.current = setTimeout(() => setToast(null), 8000); } };
  useEffect(() => { boxRef.current?.scrollTo(0, 1e6); }, [msgs]);

  useEffect(() => {
    let off = false;
    (async () => {
      const { data: p, err } = await loadProgress(user.uid, prof.id); // akkaunt (Firestore) + brauzer zaxirasi
      if (off) return;
      if (err && !p) setTimeout(() => say("warn", "⚠ Serverdan (Firestore) natijalarni o'qib bo'lmadi. Firebase'da Firestore bazasi yaratilganini va qoidalar (firestore.rules) e'lon qilinganini tekshiring."), 1500);
      if (p?.hired) {
        setStats(p.stats || {}); setTotal(p.total || 0); latest.current = { ...p }; setMistakes(p.mistakes || 0); setUniform(true); setPhase("work");
        setTimeout(() => say("ai", `Qaytganingiz bilan, ${name}! Siz ${p.rank || prof.ranks[0]} lavozimidasiz. Istalgan ishni xohlagan paytda bajarishingiz mumkin.`), 500);
      } else {
        setPhase("contract");
        setTimeout(() => say("ai", `Assalomu alaykum, ${name}! Siz «${prof.org}» ga ishga qabul qilinmoqdasiz. Iltimos, shartnomaga qo'l qo'ying.`), 400);
      }
    })();
    return () => { off = true; window.speechSynthesis?.cancel(); };
  }, []);

  async function save(next) {
    const data = { hired: true, stats: next.stats, total: next.total, mistakes: next.mistakes, level: next.level, rank: prof.ranks[next.level - 1], updatedAt: Date.now() };
    latest.current = data;
    const err = await saveProgress(user.uid, prof.id, data); // avval brauzerga, keyin Firestore'ga
    if (err && !warned.current) {
      warned.current = true; const code = err.code || err.message || "noma'lum";
      const hint = /permission/.test(code) ? "Firestore qoidalari ruxsat bermayapti: Firebase Console → Firestore Database → Rules bo'limiga firestore.rules mazmunini qo'yib «Publish» bosing."
        : /not-found|failed-precondition/.test(code) ? "Firestore bazasi yaratilmagan: Firebase Console → Firestore Database → «Create database» bosing."
        : /unavailable|offline/.test(code) ? "Firestore'ga ulanib bo'lmadi: internetni, reklama bloklovchini (AdBlock) va .env dagi VITE_FIREBASE_PROJECT_ID ni tekshiring."
        : "Brauzer konsolidagi (F12) «Firestore saqlash xatosi» yozuviga qarang.";
      say("warn", `⚠ Natija serverga saqlanmadi [${code}]. Hozircha shu brauzerda saqlandi. ${hint}`);
    }
  }
  useEffect(() => { // oynani yopishdan oldin ham brauzerga yozib qo'yish
    const h = () => { if (latest.current) writeLocal(user.uid, prof.id, latest.current); };
    window.addEventListener("pagehide", h); window.addEventListener("beforeunload", h); return () => { h(); window.removeEventListener("pagehide", h); window.removeEventListener("beforeunload", h); };
  }, []);

  async function accept() {
    setUniform(true); setPhase("work");
    say("ai", `Xush kelibsiz, ${name}! Sizga ${prof.name} uniformasi berildi. Lavozimingiz: ${prof.ranks[0]}. ${prof.abilities ? "" : "Obyektlarni xohlagan tartibda bosib ishlang."} Hujjatingiz ekranning chap tomonida.`);
    save({ stats: {}, total: 0, mistakes: 0, level: 1 });
  }

  function award(keys) {
    keys = [].concat(keys || []);
    const oldL = levelOf(prof, stats), ns = { ...stats };
    if (prof.progress && keys.includes("jarima") && ns.jarima == null) ns.jarima = ns.bayonnoma || 0; // eski saqlangan natijani o'tkazish
    keys.forEach((k) => { ns[k] = (ns[k] || 0) + 1; if (prof.progress && oldL >= 2 && ["jarima", "tintuv", "radar", "kpp"].includes(k)) ns["l" + oldL + "_" + k] = (ns["l" + oldL + "_" + k] || 0) + 1; });
    const nt = total + 1, newL = levelOf(prof, ns);
    setStats(ns); setTotal(nt);
    if (newL > oldL) setTimeout(() => say("ai", prof.progress ? `🎉 Tabriklaymiz! Yangi unvon: ${prof.ranks[newL - 1]}. ${prof.unlocks?.[newL] || ""}` : `🎉 Tabriklaymiz! ${newL}-daraja: ${prof.ranks[newL - 1]}. ${prof.unlocks?.[newL] || ""}`), 600);
    save({ stats: ns, total: nt, mistakes, level: newL });
  }

  function wrong(msg) {
    setMistakes((m) => m + 1); say("warn", `Xato! ${msg}`); setCall(true); setTimeout(() => setCall(false), 5000);
  }

  /* ----- Ish obyektlari (istalgan tartibda) ----- */
  function complete(a) {
    const nf = new Set(flags); (a.consumes || []).forEach((x) => nf.delete(x)); if (a.gives) nf.add(a.gives);
    setFlags(nf); say("ai", a.ok); award(a.stat ? [a.stat] : []);
  }
  function onTarget(id) {
    if (phase !== "work" || form || check) return;
    if (id.startsWith("other:")) return say("ai", `Bu obyekt «${id.slice(6)}» kasbiga tegishli. Siz hozir «${prof.name}» sifatida ishlayapsiz — o'z hududingizdagi obyektlardan foydalaning.`);
    if (id.startsWith("othercar:")) return say("ai", `Bu «${id.slice(9)}» kasbi tashkilotining avtomobili. Siz faqat o'z tashkilotingiz («${prof.org}») avtomobilini haydashingiz mumkin.`);
    if (id.startsWith("toofar:")) return say("ai", "Kompyuterga yaqinroq boring: politsiya shtabi ichiga kirib, kompyuter yoniga keling.");
    if (id.startsWith("needC:")) { if (stats.licC) return; say("ai", `«${id.slice(6)}» yuk mashinasi: haydash uchun C toifa guvohnomasi kerak. Imtihondan o'ting!`); return setExam({ i: 0, ok: 0 }); }
    if (id === "kppfar") return say("ai", "Chegara postiga yaqinroq boring (shahar chetidagi KPP). Politsiya mashinasi bilan yetib borishingiz mumkin.");
    if (id === "kppwait") return say("ai", "Avtomobil hali navbatda yoki ketmoqda. Shlagbaum oldidagi avtomobilni bosing.");
    if (id.startsWith("kppstart:")) {
      if (kpp) return say("ai", "KPP vazifasi allaqachon boshlangan. Navbatdagi avtomobilni tekshiring.");
      const gate = GATES.find((g) => g.id === Number(id.slice(9))), kinds = Object.keys(KPP_KINDS).sort(() => Math.random() - 0.5);
      const verdicts = ["ok", "ok", "return", "backup", Math.random() < 0.5 ? "ok" : Math.random() < 0.5 ? "return" : "backup"].sort(() => Math.random() - 0.5), seed = Date.now();
      const colors = ["#e5e7eb", "#2563eb", "#111827", "#f59e0b", "#84cc16", "#7c3aed", "#0ea5e9"];
      const specs = kinds.map((k, i) => ({ ...genKpp(seed + "_" + i, verdicts[i], k), color: colors[Math.floor(Math.random() * colors.length)] }));
      worldApi.current.startKpp?.(gate.id, specs); setKpp({ gate, specs, results: specs.map(() => null) });
      return say("ai", `🛃 ${gate.name}: 5 ta avtomobil navbatda. Birinchisi shlagbaumga yetib kelgach, uni bosing: hujjat, tintuv natijasi va (yuk mashinasida) yuk ro'yxatini tekshiring. Hammasi to'g'ri bo'lsa — «Ruxsat berish»; hujjat noto'liq bo'lsa — «Orqaga qaytarish»; qidiruv yoki kontrabanda bo'lsa — «Qo'shimcha kuchlarni chaqirish».`);
    }
    if (id.startsWith("kpp:")) {
      const idx = Number(id.slice(4)); if (!kpp || kpp.results[idx] !== null) return;
      if (kpp.results.slice(0, idx).some((r) => r === null)) return say("ai", "Avval navbatdagi avtomobilni tekshiring.");
      return setKppCheck(idx);
    }
    if (id === "jail") {
      if (prof.id !== "politsiya") return;
      if (!suspect) return say("ai", "Panjara: qamash uchun avval qoidabuzarni kishanlab, shtabga olib keling.");
      const r = worldApi.current.jailCheck?.(); if (!r?.ok) return say("ai", r?.msg || "Qamab bo'lmadi.");
      setJailed((j) => [...j, { shirt: suspect.shirt }].slice(-3)); setSuspect(null);
      say("ai", `✅ ${suspect.name} qamoqxonaga joylashtirildi. Yaxshi ish!`); return award(["hibs"]);
    }
    if (id === "violator" || id.startsWith("car") || id.startsWith("ped")) return radar.on ? radarShot(id) : openCheck(id);
    const a = prof.actions.find((x) => x.id === id); if (!a) return;
    if (a.computer) return setCctv(true);
    if (a.requires && !a.requires.every((r) => flags.has(r))) return wrong(a.hint || "Bu ishni hozir bajarib bo'lmaydi.");
    if (a.forms) return setForm({ a, f: a.forms[Math.floor(Math.random() * a.forms.length)] });
    complete(a);
  }
  function submitForm(i) {
    if (i === form.f.correct) { const a = form.a; setForm(null); complete(a); } else wrong(`Noto'g'ri tanlov. ${form.a.hint}`);
  }

  /* ----- Politsiya: hujjat tekshiruvi va tintuv ----- */
  function openCheck(id) {
    if (prof.id !== "politsiya") return;
    if (Date.now() - (lastDone.current[id] || 0) < 20000) return say("ai", "Bu shaxs hozirgina tekshirildi. Boshqasini to'xtating.");
    const kind = id.startsWith("ped") ? "ped" : "car", parked = id.startsWith("park");
    const info = kind === "car" ? worldApi.current.getCar?.(id) : null;
    const opts = { radar: level >= 3, place: parked ? PARKED.find((p) => p.id === id)?.place : undefined, vkind: info?.vkind };
    setHeld(id); setCheck({ id, kind, data: genIdentity(id, kind, counts.current[id] || 0, opts) });
    say("ai", parked ? "Noto'g'ri to'xtagan avtomobil haydovchisi yonida turibdi. Hujjatlarni tekshiring." : kind === "car" ? "Avtomobil to'xtatildi. Haydovchidan hujjatlarni so'rang va tekshiring." : "Piyodadan hujjat so'rang va diqqat bilan tekshiring.");
  }
  function resolveCheck(choice, searched) {
    const d = check.data, id = check.id, ped = check.kind === "ped";
    const done = () => { lastDone.current[id] = Date.now(); counts.current[id] = (counts.current[id] || 0) + 1; };
    const extra = searched && ped ? ["tintuv"] : [];
    const hasWanted = d.issue === "wanted" || d.issue === "wanted_car", hasContra = !!(searched && d.search.contraband);
    // Kishanlash / qo'shimcha kuchlar — sabab: qidiruv yoki noqonuniy buyum
    if (choice && (choice.type === "cuff" || choice.type === "backup")) {
      const okReason = choice.reason === "wanted" ? hasWanted : hasContra;
      if (!okReason) return wrong(choice.reason === "wanted" ? "Bu shaxs/avtomobil qidiruv bazasida yo'q edi. " : "Tintuvda noqonuniy buyum topilmagan edi (yoki tintuv qilinmadi). ");
      const why = choice.reason === "wanted" ? (d.issue === "wanted" ? "shaxs qidiruvda" : "avtomobil qidiruvda") : `tintuvda «${d.search.contraband}» topildi`;
      if (choice.type === "cuff") {
        if (suspect) return say("ai", "Sizda allaqachon kishanlangan shaxs bor. Avval uni shtabga olib borib qamang.");
        done(); worldApi.current.removeTarget?.(id);
        setSuspect({ t: Date.now(), name: d.name, shirt: ["#b45309", "#6b7280", "#7c2d12", "#374151"][Math.floor(Math.random() * 4)] });
        setCheck(null); setHeld(null);
        say("ai", `🔗 To'g'ri: ${d.name} kishanlandi (${why}). U sizning ortingizdan keladi. Uni politsiya avtomobiliga o'tqizing (F), shtabga olib boring va qamoqxona panjarasini bosing.`);
      } else {
        done(); worldApi.current.removeTarget?.(id); worldApi.current.callBackup?.();
        setCheck(null); setHeld(null);
        say("ai", `🚨 To'g'ri: qo'shimcha kuchlar chaqirildi (${why}). NPC politsiyachilar kelib ${d.name}ni olib ketishadi.`);
      }
      return award(["jarima", ...extra]);
    }
    // Jarima yozish — sabab: hujjat/qoidabuzarlik turi
    if (choice && choice.type === "fine") {
      if (d.issue === choice.key) {
        done(); say("ai", `To'g'ri: jarima yozildi — ${d.issueText}.`);
        award(["jarima", ...extra]);
        if (!ped && TOW_KEYS.includes(choice.key)) return setCheck({ ...check, fined: true }); // «Evakuator chaqirish» tugmasi chiqadi
        setCheck(null); setHeld(null); return;
      }
      return wrong(hasWanted ? "Bu jarima emas — shaxs/avtomobil qidiruvda: «Kishanlash» yoki «Qo'shimcha kuchlar» bo'limidan foydalaning. "
        : hasContra ? "Tintuvda noqonuniy buyum topilgan: «Kishanlash» yoki «Qo'shimcha kuchlar» kerak edi. "
        : d.issue ? `Siz boshqa kamchilik tanladingiz. Aslida: ${d.issueText}. ` : "Hujjatlar tartibda edi, jarima uchun asos yo'q. ");
    }
    // Hujjatlar to'g'ri — ruxsat berish
    if (d.issue) return wrong(hasWanted ? "Aslida qidiruvda edi — kishanlash yoki qo'shimcha kuchlar kerak edi. " : `Siz kamchilikni topolmadingiz: ${d.issueText}. `);
    if (hasContra) return wrong(`Tintuvda «${d.search.contraband}» topilgan edi — kishanlash yoki qo'shimcha kuchlar kerak edi. `);
    done(); say("ai", "To'g'ri: hujjatlar tartibda, ruxsat berildi."); setCheck(null); setHeld(null); award(["tekshiruv", ...extra]);
  }
  function callTow() {
    const r = worldApi.current.towCar?.(check.id); done_tow(r);
  }
  function done_tow(r) {
    say("ai", r ? "🚛 Evakuator chaqirildi: u mashinani «Jarima maydonchasi»ga olib ketadi." : "Evakuatorni chaqirib bo'lmadi.");
    setCheck(null); setHeld(null);
  }

  /* ----- Chegara (KPP) qarori ----- */
  function kppDecide(dec) {
    const idx = kppCheck, sp = kpp.specs[idx], need = sp.verdict === "ok" ? "allow" : sp.verdict === "return" ? "return" : "backup", correct = dec === need;
    const why = sp.verdict === "ok" ? "Hujjatlar to'liq va noqonuniy narsa yo'q — ruxsat berish kerak edi."
      : sp.verdict === "return" ? `Hujjatda muammo bor: ${sp.issueText} — orqaga qaytarish kerak edi.`
      : sp.issue === "wanted_car" ? "Avtomobil qidiruvda — qo'shimcha kuchlarni chaqirish kerak edi." : sp.cargoIllegal ? "Yukda kontrabanda/noqonuniy buyum bor — qo'shimcha kuchlarni chaqirish kerak edi." : `Tintuvda noqonuniy narsa topilgan (${sp.search.contraband}) — qo'shimcha kuchlarni chaqirish kerak edi.`;
    const res = [...kpp.results]; res[idx] = correct; setKpp({ ...kpp, results: res }); setKppCheck(null);
    worldApi.current.kppDecide?.(idx, dec);
    if (correct) say("ai", `✅ To'g'ri qaror (${idx + 1}/5): ${dec === "allow" ? "shlagbaum ochildi, avtomobil o'tib ketdi." : dec === "return" ? "avtomobil orqaga qaytarildi." : "qo'shimcha kuchlar chaqirildi."}`);
    else wrong(`${why} `);
    if (res.every((r) => r !== null)) {
      const okN = res.filter(Boolean).length;
      setTimeout(() => { worldApi.current.clearKpp?.(); setKpp(null); }, 9000);
      if (okN >= 4) { say("ai", `🛃 KPP vazifasi muvaffaqiyatli tugadi: ${okN}/5 to'g'ri qaror.`); award(["kpp"]); }
      else say("warn", `🛃 KPP vazifasi muvaffaqiyatsiz: faqat ${okN}/5 to'g'ri qaror (kamida 4 ta kerak). Qaytadan urinib ko'ring.`);
    }
  }
  function answerExam(k) {
    const ok = k === EXAM[exam.i].c, nOk = exam.ok + (ok ? 1 : 0);
    if (exam.i < EXAM.length - 1) return setExam({ i: exam.i + 1, ok: nOk });
    setExam(null);
    if (nOk >= 2) { say("ai", `🪪 Imtihondan o'tdingiz (${nOk}/${EXAM.length})! C toifa guvohnomasi berildi — endi yuk mashinalarini haydashingiz mumkin.`); award(["licC"]); }
    else say("warn", `🪪 Imtihondan o'tmadingiz (${nOk}/${EXAM.length}). Yuk mashinasiga o'tirmoqchi bo'lib qaytadan urinib ko'ring.`);
  }

  /* ----- Kompyuter (kameralar) orqali jarima ----- */
  function cameraFine(id, type, seenKmh) {
    const c = worldApi.current.getCar?.(id); if (!c) return;
    if (Date.now() - (lastDone.current["fine:" + id] || 0) < 25000) return say("ai", "Bu avtomobilga yaqinda jarima yozilgan.");
    const ok = type === "speed" ? seenKmh > LIMIT_KMH + 2 : c.osagoBad;
    if (ok) {
      lastDone.current["fine:" + id] = Date.now();
      say("ai", `To'g'ri: ${c.plate} raqamli avtomobilga jarima yozildi — ${type === "speed" ? `tezlik ${Math.round(seenKmh)} km/soat (chegara ${LIMIT_KMH})` : "OSAGO muddati o'tgan"}.`); award(["jarima"]);
    } else wrong(type === "speed" ? `Avtomobil tezligi ${Math.round(seenKmh)} km/soat — chegaradan oshmagan. ` : "OSAGO polisi amal qilib turibdi. ");
  }
  function toggleRadar() {
    if (phase !== "work" || check || form) return;
    if (level < 3) return say("ai", "Radar Mayor unvonidan beriladi. Leytenantda 20 ta jarima va 5 ta tintuv bajaring.");
    const on = !radar.on; say("ai", on ? "📡 Radar yoqildi. Avtomobilni bosing — tezligi o'lchanadi." : "Radar o'chirildi."); setRadar({ on, read: null });
  }
  function radarShot(id) {
    if (id.startsWith("ped")) return say("ai", "Radar faqat avtomobil tezligini o'lchaydi.");
    const c = worldApi.current.getCar?.(id); if (c) setRadar({ on: true, read: { id, plate: c.plate, kmh: c.kmh } });
  }
  function radarFine() {
    const r = radar.read; if (!r) return;
    if (Date.now() - (lastDone.current["fine:" + r.id] || 0) < 25000) { setRadar({ on: true, read: null }); return say("ai", "Bu avtomobilga yaqinda jarima yozilgan."); }
    lastDone.current["fine:" + r.id] = Date.now(); setRadar({ on: true, read: null });
    say("ai", `To'g'ri: radar ${Math.round(r.kmh)} km/soat ko'rsatdi (${r.plate}), jarima yozildi.`); award(["jarima", "radar"]);
  }
  useEffect(() => {
    const h = (e) => { if (e.code === "KeyR" && !e.repeat && !/^(INPUT|TEXTAREA)$/.test(e.target?.tagName || "")) toggleRadar(); };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  });

  function send(e) {
    e?.preventDefault(); const t = input.trim(); if (!t) return;
    setInput(""); say("me", t); setTimeout(() => say("ai", answerQuestion(t, prof)), 300);
  }
  async function exit() { await save({ stats, total, mistakes, level }); onExit(); }

  const ready = (a) => !a.requires || a.requires.every((x) => flags.has(x));
  return (
    <div className="game">
      <Boundary onExit={onExit}>
        <World lite={dev.touch} prof={prof} uniform={uniform} level={level} license={!!stats.licC} suspect={suspect} jailed={jailed} canMove={phase === "work" && !check && !form && !cctv && kppCheck === null && !exam} call={call} flags={flags} heldId={held} onTarget={onTarget} onHover={setHover} onHint={setHint} api={worldApi} />
      </Boundary>
      <div className="hud">
        <div className="panel top">
          <b>{prof.emoji} {prof.name}</b>{" "}
          <button className="ghost" style={{ padding: "4px 10px" }} onClick={() => { setVoice(!voice); window.speechSynthesis?.cancel(); }}>{voice ? "🔊" : "🔇"}</button>{" "}
          <button className="ghost" style={{ padding: "4px 10px" }} onClick={exit}>Chiqish</button>
          {dev.small && phase === "work" && <>{" "}
            <button className="ghost" style={{ padding: "4px 10px" }} onClick={() => setUi((u) => ({ ...u, id: !u.id }))}>🪪</button>{" "}
            <button className="ghost" style={{ padding: "4px 10px" }} onClick={() => setUi((u) => ({ ...u, tasks: !u.tasks }))}>📋</button>{" "}
            <button className="ghost" style={{ padding: "4px 10px" }} onClick={() => setUi((u) => ({ ...u, chat: !u.chat }))}>💬</button>{" "}
            <button className="ghost" style={{ padding: "4px 10px" }} onClick={fullscreen}>⛶</button></>}
        </div>
        {dev.touch && dev.portrait && <div className="panel rotate">📱 Qulay o'ynash uchun telefonni yotiq (landshaft) holatga buring</div>}
        {dev.small && toast && !ui.chat && phase !== "contract" && <div className={"panel toast m " + toast.who} onClick={() => setToast(null)}>{toast.text}</div>}

        {phase === "work" && (
          <div className={"panel idcard" + (dev.small && !ui.id ? " mhide" : "")}>
            <div className="row" style={{ gap: 10 }}>
              <div className="photo">{prof.emoji}</div>
              <div style={{ fontSize: 13, lineHeight: 1.4 }}>
                <b>🪪 XIZMAT GUVOHNOMASI</b><br />
                F.I.O.: <b>{name}</b><br />
                Tashkilot: {prof.org}<br />
                Lavozim: <b>{rank}</b><br />
                {!prof.progress && <>Daraja: <b>{level}</b><br /></>}
                Umumiy ish: <b>{total}</b> · Xatolar: {mistakes}
              </div>
            </div>
            {prog ? <><div className="muted" style={{ marginTop: 6 }}>{prog.lines.map((l, i) => <div key={i}>{l}</div>)}</div><div className="bar"><i style={{ width: `${Math.min(100, prog.pct * 100)}%` }} /></div></> : <>
            <div className="muted" style={{ marginTop: 6 }}>{prof.statLabel}: {statVal}{nextAt ? ` / ${nextAt} → ${level + 1}-daraja` : " (maksimal daraja)"}</div>
            {nextAt && <div className="bar"><i style={{ width: `${Math.min(100, ((statVal - prof.levels[level - 1]) / (nextAt - prof.levels[level - 1])) * 100)}%` }} /></div>}</>}
          </div>
        )}
        {hint && phase === "work" && <div className="panel hintbar">{hint}</div>}
        {dev.touch && phase === "work" && !check && !form && !cctv && kppCheck === null && !exam && <TouchControls driving={driving} radar={prof.id === "politsiya" && level >= 3} />}
        {hover && phase === "work" && !dev.touch && <div className="panel" style={{ left: "50%", top: 16, transform: "translateX(-50%)" }}>🖱 {hover}</div>}

        {phase === "work" && (
          <div className={"panel tasks" + (dev.small && !ui.tasks ? " mhide" : "")}><b>Imkoniyatlar</b><ul style={{ paddingLeft: 18 }}>
            {(prof.abilities || []).map((s, i) => <li key={"b" + i}>{s}</li>)}
            {prof.actions.map((a) => <li key={a.id} className={ready(a) ? "done" : ""} style={{ textDecoration: "none" }}>{ready(a) ? "🟢" : "⚪"} {a.label}</li>)}
          </ul><div className="muted">{dev.touch ? "Chapda joystick — yurish (⚡ yugurish) · ekranni sudrang — kamera · ikki barmoq — masofa · 🚗 — mashinaga o'tirish/tushish · 🛑 — tormoz" : "WASD — yurish (Shift — yugurish) · sichqonchani bosib turib sudrang — kamera · g'ildirak — masofa · F — mashinaga o'tirish/tushish"}</div></div>
        )}

        <div className={"panel chat" + (dev.small && !ui.chat ? " mhide" : "")}>
          <div className="muted" style={{ marginBottom: 4 }}>🤖 AI hamkasb {dev.small && <button className="ghost" style={{ padding: "2px 10px", float: "right" }} onClick={() => setUi((u) => ({ ...u, chat: false }))}>✕</button>}</div>
          <div className="msgs" ref={boxRef}>{msgs.map((m, i) => <div key={i} className={"m " + m.who}>{m.text}</div>)}</div>
          {phase === "work" && (
            <form className="row" onSubmit={send}>
              <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="AI hamkasbdan so'rang..." style={{ margin: 0 }} />
              <button type="button" className="ghost" onClick={() => listen(setInput)}>🎤</button><button>Yuborish</button>
            </form>
          )}
        </div>

        {phase === "contract" && (
          <div className="paper">
            <h2>MEHNAT SHARTNOMASI</h2>
            <p><b>Tashkilot:</b> {prof.org}</p>
            <p><b>Xodim:</b> {name}</p>
            <p><b>Lavozim:</b> {prof.ranks[0]}</p>
            <p>Mazkur shartnomaga ko'ra xodim yuqorida ko'rsatilgan tashkilotga «{prof.name}» yo'nalishi bo'yicha ishga qabul qilinadi, ichki tartib qoidalari va xavfsizlik talablariga rioya qilishga majbur bo'ladi. Tashkilot xodimni kasbga mos uniforma bilan ta'minlaydi. Ishlagan sari xodimning darajasi va lavozimi oshib boradi.</p>
            <p>Imzo: <span className="sign">{name}</span></p>
            <div className="row" style={{ marginTop: 16 }}>
              <button className="green" onClick={accept}>Tashkilotga Kirish</button>
              <button className="red" onClick={onExit}>Rad etish</button>
            </div>
          </div>
        )}

        {prof.id === "politsiya" && phase === "work" && (
          <div className="panel radarp">
            <button className={radar.on ? "red" : "ghost"} style={{ width: "100%" }} onClick={toggleRadar}>{level < 3 ? "📡 Radar (🔒 Mayordan)" : radar.on ? "📡 Radar yoqilgan (R)" : "📡 Radarni yoqish (R)"}</button>
            {radar.on && !radar.read && <div className="muted" style={{ marginTop: 6 }}>Avtomobilni bosing — tezligi o'lchanadi.</div>}
            {radar.read && <div style={{ marginTop: 6 }}>
              <div><b>{radar.read.plate}</b>: <b style={{ color: radar.read.kmh > LIMIT_KMH + 2 ? "#f87171" : "#4ade80" }}>{Math.round(radar.read.kmh)} km/soat</b> (chegara {LIMIT_KMH})</div>
              {radar.read.kmh > LIMIT_KMH + 2 ? <button className="red" style={{ width: "100%", marginTop: 6 }} onClick={radarFine}>📝 Jarima yozish</button> : <div className="muted">Tezlik me'yorda.</div>}
              <button className="ghost" style={{ width: "100%", marginTop: 6 }} onClick={() => setRadar({ on: true, read: null })}>Yopish</button>
            </div>}
          </div>
        )}

        {suspect && <div className="panel hintbar hb2">🔗 Kishanlangan: <b>{suspect.name}</b> — politsiya mashinasida (F) shtabga olib boring va qamoqxona panjarasini bosing</div>}

        {kpp && <div className="panel hintbar hb3">🛃 {kpp.gate.name}: tekshirildi {kpp.results.filter((r) => r !== null).length} / 5 · to'g'ri qarorlar: {kpp.results.filter(Boolean).length}</div>}

        {kppCheck !== null && <KppCheck data={kpp.specs[kppCheck]} n={kppCheck + 1} total={5} gateName={kpp.gate.name} onDecide={kppDecide} onCancel={() => setKppCheck(null)} />}

        {exam && <div className="panel modal"><h3>🪪 C toifa imtihoni ({exam.i + 1}/{EXAM.length})</h3><p>{EXAM[exam.i].q}</p>
          <div className="row" style={{ flexWrap: "wrap" }}>{EXAM[exam.i].o.map((o, k) => <button key={k} onClick={() => answerExam(k)}>{o}</button>)}</div>
          <div className="muted" style={{ marginTop: 8 }}>O'tish uchun kamida 2 ta to'g'ri javob kerak.</div><button className="ghost" style={{ marginTop: 8 }} onClick={() => setExam(null)}>Bekor</button></div>}

        {cctv && <Cctv getFeed={() => worldApi.current.getFeed?.() || []} onFine={cameraFine} onClose={() => setCctv(false)} />}

        {check && <DocCheck data={check.data} canSearch={level >= 2} canCuff={level >= 2 && !suspect} canRadar={level >= 3} fined={!!check.fined} onTow={callTow} onResolve={resolveCheck} onCancel={() => { setCheck(null); setHeld(null); }} />}

        {form && (
          <div className="panel modal">
            <h3>{form.f.title}</h3><p>{form.f.q}</p>
            {form.f.options.map((o, i) => <button key={i} style={{ display: "block", width: "100%", margin: "6px 0" }} onClick={() => submitForm(i)}>{o}</button>)}
          </div>
        )}
      </div>
    </div>
  );
}
