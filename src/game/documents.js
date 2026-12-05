// Har bir haydovchi va piyoda uchun tasodifiy (lekin barqaror) hujjatlar to'plami
const SALT = Math.random().toString(36).slice(2);
function hash(s) { let h = 1779033703 ^ s.length; for (let i = 0; i < s.length; i++) { h = Math.imul(h ^ s.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; }
function rng(seed) { let a = hash(seed); return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pad = (n) => String(n).padStart(2, "0");
const fmt = (d) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
const inDays = (n) => fmt(new Date(Date.now() + n * 864e5));
export const todayStr = () => fmt(new Date());

const MALE = ["Aziz", "Bobur", "Dilshod", "Jasur", "Sardor", "Otabek", "Rustam", "Ulug'bek", "Nodir", "Sherzod", "Behzod", "Anvar"];
const FEMALE = ["Malika", "Dilnoza", "Gulnora", "Madina", "Nigora", "Zilola", "Shahnoza", "Feruza", "Sevara", "Lola"];
const LAST = ["Karimov", "Rahimov", "Tursunov", "Yusupov", "Abdullayev", "Nazarov", "Ismoilov", "Saidov", "Qodirov", "Ergashev", "Xolmatov", "Mirzayev"];
const MODELS = ["Chevrolet Nexia", "Chevrolet Cobalt", "Chevrolet Gentra", "Chevrolet Spark", "Daewoo Matiz", "Chevrolet Malibu", "Kia K5", "Hyundai Accent"];

export const VIOL = {
  car: {
    license_expired: "Haydovchilik guvohnomasi muddati o'tgan",
    no_category: "Guvohnomada kerakli toifa yo'q (yengil: B, yuk mashinasi: C)",
    wrong_parking: "Noto'g'ri parkovka",
    speeding: "Radarda tezlik oshirilgan (60 km/soat dan yuqori)",
    insurance: "Sug'urta polisi (OSAGO) muddati o'tgan",
    plate_mismatch: "Texnik pasport raqami avtomobil raqamiga mos emas",
    red_light: "Qizil chiroqda o'tish",
    wanted_car: "Avtomobil qidiruvda (raqam bazasida)",
  },
  ped: {
    passport_expired: "Pasport / ID-karta muddati o'tgan",
    photo_mismatch: "Hujjatdagi shaxs (jins) ko'rinishga mos emas",
    wanted: "Shaxs qidiruv bazasida (qidiruvda)",
    no_doc: "Shaxsni tasdiqlovchi hujjat yo'q",
  },
};

const plate = (r) => `${pad(1 + Math.floor(r() * 90))} ${"ABCDEFGHKLMNPRSTUXY"[Math.floor(r() * 19)]} ${100 + Math.floor(r() * 899)} ${"ABCDEFGHKLMNPRSTUXY"[Math.floor(r() * 19)]}${"ABCDEFGHKLMNPRSTUXY"[Math.floor(r() * 19)]}`;

function gen(id, kind, n, opts = {}) {
  const r = rng(id + "#" + n + SALT), pick = (a) => a[Math.floor(r() * a.length)];
  const male = r() < 0.65, first = pick(male ? MALE : FEMALE), name = `${pick(LAST)}${male ? "" : "a"} ${first}`;
  const birth = `${pad(1 + Math.floor(r() * 28))}.${pad(1 + Math.floor(r() * 12))}.${1960 + Math.floor(r() * 45)}`;
  const okDate = () => inDays(300 + Math.floor(r() * 1500)), badDate = () => inDays(-(20 + Math.floor(r() * 450)));
  if (kind === "car") {
    const parked = id.startsWith("park");
    const pool = opts.kpp ? [null, null, null, "license_expired", "no_category", "insurance", "plate_mismatch", "wanted_car"]
      : [null, null, null, null, "license_expired", "no_category", "insurance", "plate_mismatch", "wanted_car", "red_light", ...(opts.radar ? ["speeding"] : [])];
    const issue = parked ? "wrong_parking" : id === "violator" ? "red_light" : pick(pool);
    const model = pick(MODELS), real = plate(r), techPlate = issue === "plate_mismatch" ? plate(r) : real;
    return {
      kind, name, issue, issueText: issue ? VIOL.car[issue] : null,
      observed: [`Avtomobil: ${model}, davlat raqami: ${real}`, "Avtomobil turi: yengil avtomobil (B toifa kerak)", ...(issue === "red_light" ? ["Siz ko'rdingiz: bu avtomobil qizil chiroqda o'tdi"] : []),
        ...(parked ? [`Avtomobil noto'g'ri joyda to'xtab turibdi: ${opts.place || "taqiqlangan joy"}`] : []),
        ...(opts.radar && !parked ? [`Radar ko'rsatkichi: ${issue === "speeding" ? 68 + Math.floor(r() * 30) : 28 + Math.floor(r() * 28)} km/soat (chegara 60)`] : [])],
      docs: [
        { title: "Haydovchilik guvohnomasi", rows: [["F.I.O.", name], ["Tug'ilgan sana", birth], ["Toifa", issue === "no_category" ? "A, A1" : "B, B1"], ["Raqam", `AF ${1000000 + Math.floor(r() * 8999999)}`], ["Amal qilish muddati", issue === "license_expired" ? badDate() : okDate()]] },
        { title: "Texnik pasport", rows: [["Avtomobil", model], ["Davlat raqami", techPlate], ["Egasi", name]] },
        { title: "IIV bazasi (avtomobil raqami bo'yicha)", rows: [["Davlat raqami", real], ["Holat", issue === "wanted_car" ? "QIDIRUVDA" : "Qidiruvda emas"]] },
        { title: "Sug'urta polisi (OSAGO)", rows: [["Polis raqami", `OS-${100000 + Math.floor(r() * 899999)}`], ["Amal qilish muddati", issue === "insurance" ? badDate() : okDate()]] },
      ],
    };
  }
  const issue = pick([null, null, null, "passport_expired", "photo_mismatch", "wanted", "no_doc"]);
  const g = (m) => (m ? "Erkak" : "Ayol");
  const docs = issue === "no_doc" ? [] : [
    { title: "Pasport / ID-karta", rows: [["F.I.O.", name], ["Tug'ilgan sana", birth], ["Seriya/raqam", `AA ${1000000 + Math.floor(r() * 8999999)}`], ["Hujjatdagi jinsi", g(issue === "photo_mismatch" ? !male : male)], ["Amal qilish muddati", issue === "passport_expired" ? badDate() : okDate()]] },
    { title: "IIV bazasi javobi (so'rov)", rows: [["Holat", issue === "wanted" ? "QIDIRUVDA" : "Qidiruvda emas"]] },
  ];
  return { kind, name, issue, issueText: issue ? VIOL.ped[issue] : null, observed: [`Ko'rinishi: ${g(male)}${issue === "no_doc" ? `; o'zini "${name}" deb tanishtirdi` : ""}`], docs };
}

// Tintuvda chiqadigan buyumlar: qonuniy (telefon, quloqchin, quvvatlagich, ...) va noqonuniy (pichoq, pistolet, narkotik)
const POOL = ["telefon", "quloqchin", "quvvatlagich", "hamyon", "kalitlar", "ro'molcha", "suv shishasi", "hujjatlar papkasi", "non"];
export function genIdentity(id, kind, n = 0, opts = {}) {
  const d = gen(id, kind, n, opts), r = rng(id + "s" + n + SALT);
  const items = []; for (let i = 0; i < 4; i++) { const it = POOL[Math.floor(r() * POOL.length)]; if (!items.includes(it)) items.push(it); }
  const illegal = [];
  if (!d.issue && r() < 0.4) {
    const pool = ["pichoq", "pistolet", "narkotik"].filter(() => r() < 0.5); if (!pool.length) pool.push(["pichoq", "pistolet", "narkotik"][Math.floor(r() * 3)]);
    pool.forEach((x) => illegal.push(x === "narkotik" ? `narkotik modda (${2 + Math.floor(r() * 48)} g)` : x));
  }
  const contraband = illegal.length ? illegal.join(", ") : null;
  d.search = { items: [...items, ...illegal], contraband, illegal };
  if (opts.vkind && opts.vkind !== "sedan") retype(d, opts.vkind, id); // yuk mashinasi/furgon: marka va toifa mos bo'ladi
  return d;
}

/* ---------- Chegara (KPP) tekshiruvi: avtomobil + haydovchi + (yuk mashinasi bo'lsa) yuk ro'yxati ---------- */
export const KPP_KINDS = {
  sedan: { label: "Yengil avtomobil", truck: false }, van: { label: "Furgon", truck: false },
  boxtruck: { label: "Yuk mashinasi (yopiq furgon)", truck: true }, flat: { label: "Yuk mashinasi (ochiq platforma)", truck: true }, dump: { label: "Yuk mashinasi (samosval)", truck: true },
};
const CARGO_OK = ["Sement qoplari (50 kg) — 400 dona", "Olma (yangi hosil) — 12 tonna", "Maishiy texnika (muzlatgich) — 60 dona", "Mebel — 35 komplekt", "Shisha idishlar — 800 quti", "Un (qop) — 600 dona", "Sertifikatlangan dori-darmonlar — 120 quti", "G'isht — 5000 dona", "Kiyim-kechak — 90 quti", "Sut mahsulotlari — 3 tonna", "Qurilish armaturasi — 8 tonna", "Plastik trubalar — 300 dona"];
const CARGO_BAD = ["Qurol-yarog' qutilari (hujjatsiz) — 14 quti", "Narkotik moddalar (yashiringan) — 38 kg", "Aksizsiz sigaret kartonlari — 900 blok", "Hujjatsiz valyuta — 2 sumka", "Portlovchi moddalar (ruxsatnomasiz) — 6 quti"];
export function genCargo(seed, illegal) {
  const r = rng(seed + "cargo" + SALT), list = [];
  for (let i = 0; i < 3 + Math.floor(r() * 2); i++) { const c = CARGO_OK[Math.floor(r() * CARGO_OK.length)]; if (!list.includes(c)) list.push(c); }
  if (illegal) list.splice(Math.floor(r() * (list.length + 1)), 0, CARGO_BAD[Math.floor(r() * CARGO_BAD.length)]);
  return list;
}
// Avtomobil turiga mos marka va toifa (yuk mashinasiga yengil avtomobil markasi yozilmasin)
const KPP_MODELS = { van: ["Chevrolet Damas (furgon)", "GAZ Gazel Next", "Mercedes-Benz Sprinter", "Isuzu Elf"], boxtruck: ["Isuzu NPR (yopiq furgon)", "Hyundai HD78", "Mercedes-Benz Atego", "KAMAZ-4308"], flat: ["MAN TGS (platforma)", "Volvo FH (platforma)", "FAW J6 (platforma)", "Mercedes-Benz Actros (platforma)"], dump: ["KAMAZ-6520 (samosval)", "MAN TGS (samosval)", "Howo A7 (samosval)", "Isuzu Giga (samosval)"] };
export const TRUCK_MODELS = KPP_MODELS;
export function retype(out, kind, seed) {
  const info = KPP_KINDS[kind]; if (!info) return out;
  if (info.truck) {
    out.observed = out.observed.map((o) => (o.startsWith("Avtomobil turi") ? "Avtomobil turi: yuk mashinasi (C toifa kerak)" : o));
    out.docs.forEach((doc) => doc.rows.forEach((row) => { if (row[0] === "Toifa") row[1] = out.issue === "no_category" ? "B, B1" : "B, C, C1"; }));
  } else out.observed = out.observed.map((o) => (o.startsWith("Avtomobil turi") ? `Avtomobil turi: ${info.label.toLowerCase()} (B toifa kerak)` : o));
  if (KPP_MODELS[kind]) {
    const list = KPP_MODELS[kind], m = list[Math.floor(rng("kppm" + seed + SALT)() * list.length)];
    out.observed = out.observed.map((o) => o.replace(/^Avtomobil: .*?, davlat raqami:/, `Avtomobil: ${m}, davlat raqami:`));
    out.docs.forEach((doc) => doc.rows.forEach((row) => { if (doc.title === "Texnik pasport" && row[0] === "Avtomobil") row[1] = m; }));
    out.model = m;
  }
  return out;
}
// verdict: "ok" (ruxsat), "return" (hujjat noto'liq — orqaga qaytarish), "backup" (qidiruv/kontrabanda — qo'shimcha kuchlar)
export function genKpp(seq, verdict, kind) {
  const info = KPP_KINDS[kind], r0 = rng("kppc" + seq + SALT), cargoIllegal = info.truck && verdict === "backup" && r0() < 0.85;
  let d = null;
  for (let i = 0; i < 400; i++) {
    const c = genIdentity("kpp" + seq + "_" + i, "car", 0, { kpp: true }), v = c.issue === "wanted_car" || c.search.contraband || cargoIllegal ? "backup" : c.issue ? "return" : "ok";
    d = d || c; if (v === verdict) { d = c; break; }
  }
  const out = retype(JSON.parse(JSON.stringify(d)), kind, seq);
  out.observed.unshift("Chegaradan shaharga kirmoqchi (to'liq tekshiruv talab qilinadi)");
  out.cargo = info.truck ? genCargo("kpp" + seq, cargoIllegal) : null;
  out.cargoIllegal = cargoIllegal;
  out.verdict = verdict; out.vkind = kind; out.vlabel = info.label;
  out.plate = out.observed.find((o) => o.startsWith("Avtomobil:"))?.split("raqami: ")[1] || "";
  return out;
}

/* ---------- "Jarima yozish" va "Kishanlash / Qo'shimcha kuchlar" bo'limlari (aralashmasin) ---------- */
export const TOW_KEYS = ["wrong_parking", "license_expired", "insurance", "no_category"];
export const FINE_GROUPS = {
  car: [
    { title: "🚛 Evakuator chaqiriladigan sabablar", keys: ["wrong_parking", "license_expired", "insurance", "no_category"] },
    { title: "Boshqa qoidabuzarliklar", keys: ["red_light", "speeding", "plate_mismatch"] },
  ],
  ped: [{ title: "Hujjat qoidabuzarliklari", keys: ["passport_expired", "photo_mismatch", "no_doc"] }],
};
export const ARREST_REASONS = [
  { key: "wanted", label: "Avtomobil yoki fuqaro qidiruvda" },
  { key: "contraband", label: "Tintuv vaqtida noqonuniy buyum chiqdi" },
];
