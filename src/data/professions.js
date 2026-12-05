// Erkin rejim: vazifalar ketma-ketligi yo'q. Har bir kasbda `actions` (obyektlar) istalgan paytda ishlatiladi.
// requires/gives/consumes — ish jarayoni mantiqi (xato qilsangiz AI to'g'rilab ko'rsatadi).
// levelStat + levels — daraja tizimi; ranks — lavozimlar; unlocks — yangi imkoniyatlar.
export const PROFESSIONS = [
  { id: "politsiya", name: "Politsiya", emoji: "👮", org: "IIV, Yo'l harakati xavfsizligi xizmati",
    sky: "#9ec8f0", ground: "#6b8e5a", traffic: true, spawn: [-14, -7.6], uniform: { shirt: "#8fb4e0", pants: "#0f172a", hat: "#1f2a44", stripe: 1 },
    // Unvonga qarab haqiqiy politsiya formasi: ko'ylak rangi, pogon (yulduzcha), galstuk, nishon, furajka bandi
    uniformFor: (lv) => [
      { shirt: "#8fb4e0", pants: "#0f172a", hat: "#1f2a44", stripe: 1 },
      { shirt: "#5b86c4", pants: "#0f172a", hat: "#1f2a44", band: "#d4af37", stars: 2, tie: true, badge: true },
      { shirt: "#2c4a8a", pants: "#0b1226", hat: "#14213d", band: "#d4af37", stars: 1, big: true, tie: true, badge: true },
      { shirt: "#16294f", pants: "#0b1226", hat: "#0f1b36", band: "#e5c14a", stars: 3, big: true, tie: true, badge: true },
    ][Math.min(4, Math.max(1, lv)) - 1],
    props: [[0,-4,60,0.05,6,"#2d2d2d"],[-7,3,3,4,3,"#a8a29e"],[8,4,4,5,3,"#b4a58a"],
      [-14,-12,30,5,10,"#3b4a6b","POLITSIYA SHTABI","hall"],[-14,-14.4,3,1.2,1.2,"#6b4f2a",null,"computer"],
      [-9,-12,0.5,5,9,"#cfd3da",null,"partition"],[-6.8,-12.5,6.5,3,0.3,"#222",null,"bars"],[-6.8,-14.7,6,0.5,0.9,"#a16207"],
      [20,-10,8,6,6,"#b0a58c",null,"building"],[-24,6,6,4,5,"#9aa3ad","DO'KON","building"]],
    levelStat: "jarima", statLabel: "Yozilgan jarimalar", levels: [0, 15],
    levelFn: (s) => {
      const j = s.jarima ?? s.bayonnoma ?? 0; if (j < 15 || (s.kpp || 0) < 2) return 1;
      if (!((s.l2_jarima || 0) >= 20 && (s.l2_tintuv || 0) >= 5 && (s.l2_kpp || 0) >= 5)) return 2;
      return (s.l3_jarima || 0) >= 30 && (s.l3_radar || 0) >= 10 && (s.l3_kpp || 0) >= 7 ? 4 : 3;
    },
    progress: (s, level) => {
      const j = s.jarima ?? s.bayonnoma ?? 0, c = (v, m) => Math.min(v, m);
      if (level === 1) { const k = s.kpp || 0; return { lines: [`Jarimalar: ${c(j, 15)} / 15`, `Chegara (KPP) vazifasi: ${c(k, 2)} / 2`, "→ Leytenant"], pct: (c(j, 15) / 15 + c(k, 2) / 2) / 2 }; }
      if (level === 2) { const a = s.l2_jarima || 0, t = s.l2_tintuv || 0, k = s.l2_kpp || 0;
        return { lines: [`Jarima: ${c(a, 20)} / 20`, `Tintuv (fuqaro): ${c(t, 5)} / 5`, `Chegara (KPP): ${c(k, 5)} / 5`, "→ Mayor"], pct: (c(a, 20) / 20 + c(t, 5) / 5 + c(k, 5) / 5) / 3 }; }
      if (level === 3) { const a = s.l3_jarima || 0, r = s.l3_radar || 0, k = s.l3_kpp || 0;
        return { lines: [`Jarima: ${c(a, 30)} / 30`, `Radar jarimasi: ${c(r, 10)} / 10`, `Chegara (KPP): ${c(k, 7)} / 7`, "→ Polkovnik"], pct: (c(a, 30) / 30 + c(r, 10) / 10 + c(k, 7) / 7) / 3 }; }
      return { lines: ["Eng yuqori unvon"], pct: 1 };
    },
    ranks: ["Kichik serjant", "Leytenant", "Mayor", "Polkovnik"],
    unlocks: { 2: "Leytenant unvoni va yangi forma berildi! 🔍 Endi fuqarolarni TINTUV qila olasiz va 🔗 qoidabuzarlarni KISHANLAYSIZ.", 3: "Mayor unvoni va yangi forma berildi! 📡 Endi RADAR sizniki (R tugmasi): radarni yoqib, avtomobilni bosing — tezligi o'lchanadi.", 4: "Polkovnik unvoni — eng yuqori unvon! Parad formasi berildi." },
    abilities: ["🚗 Istalgan avtomobilni bosing — to'xtatib hujjat tekshirish", "🚶 Istalgan piyodani bosing — hujjat so'rash", "🖥 Shtabdagi kompyuter — butun shahar kameralari, jarima yozish", "🚨 Qo'shimcha kuchlarni chaqirish — qidiruvdagi shaxs/avtomobil uchun", "🔍 Tintuv va 🔗 kishanlash — Leytenantdan", "🛃 Chegara KPP tekshiruvi (shtabdan uzoqda, chegarada)", "📡 Radar (R) — Mayordan"],
    faq: [[["maosh","oylik"],"Maosh unvonga qarab belgilanadi."],[["unvon","daraja","lavozim","tintuv","kishan","radar"],"Kichik serjant → Leytenant: 15 jarima + 2 ta KPP vazifasi. Leytenant → Mayor: 20 jarima + 5 tintuv + 5 ta KPP. Mayor → Polkovnik: 30 jarima + 10 radar jarimasi + 7 ta KPP. Bitta KPP vazifasida 5 ta avtomobil tekshiriladi."],[["kamera","kompyuter","shtab","qamoq","panjara"],"Shtabdagi kompyuterdan kameralarni ko'rib jarima yozasiz. Kishanlangan shaxsni mashinada shtabga olib kelib, qamoqxona panjarasini bosing."],[["forma","uniforma"],"Forma har bir unvonda yangilanadi."]],
    actions: [{ id: "computer", label: "Kompyuter — kuzatuv kameralari", pos: [-14,-14.2], size: [1.6,0.1,1.0], color: "#111827", near: 7, computer: true }] },
  { id: "quruvchi", name: "Quruvchilik mutaxassisi", emoji: "🧱", org: "«Qurilish-Invest» MChJ",
    sky: "#a5d8ff", ground: "#c2b280", spawn: [14, -6], uniform: { shirt: "#f97316", pants: "#1f2937", hat: "#facc15" },
    props: [[0,-8,12,3,0.8,"#9ca3af"],[-10,0,3,6,3,"#d1d5db"],[10,-3,4,1,4,"#a16207"],[-16,-8,2,14,2,"#facc15",null,"crane"],[14,-12,9,6,6,"#b0b0b0","QURILISH","building"],[14,2,3,1.2,2,"#a16207"],[-12,4,2,1,2,"#a16207"]],
    levelStat: "gazoblok", statLabel: "Terilgan gazoblok", levels: [0, 10, 30, 60],
    ranks: ["Shogird quruvchi", "Quruvchi", "Usta", "Prorab"],
    unlocks: { 2: "Quruvchi unvoni berildi.", 3: "Usta unvoni berildi.", 4: "Prorab — eng yuqori daraja!" },
    faq: [[["maosh","oylik"],"Maosh ish hajmi va razryadga bog'liq."],[["gazoblok"],"Gazoblok — yengil, issiqlikni yaxshi saqlovchi blok."],[["daraja","lavozim","unvon"],"Har 10/30/60 ta gazoblok terganingizda daraja oshadi."]],
    actions: [
      { id: "cement", label: "Sement qopini oling", pos: [-9,-1], size: [0.9,0.8,0.5], color: "#9ca3af", gives: "cement", ok: "Sement qopi olindi." },
      { id: "mixer", label: "Qorishmani aralashtiring", pos: [-6,-2], size: [1.4,1,1.4], color: "#78716c", requires: ["cement"], consumes: ["cement"], gives: "mix", ok: "Qorishma tayyor.", hint: "Avval sement qopini oling (kulrang qop), so'ng aralashtirgichni ishlating." },
      { id: "spread", label: "Qorishmani devor asosiga suring", pos: [0,-6.8], size: [4,0.15,0.8], color: "#374151", requires: ["mix"], consumes: ["mix"], gives: "mortar", ok: "Qorishma surildi.", hint: "Qorishma tayyor emas: avval aralashtirgichda qorishma tayyorlang." },
      { id: "block", label: "Gazoblokni qorishma ustiga qo'ying", pos: [6,-2], size: [1.6,0.8,0.8], color: "#e5e7eb", requires: ["mortar"], consumes: ["mortar"], gives: "placed", stat: "gazoblok", ok: "Gazoblok o'rnatildi (+1).", hint: "Gazoblok quruq joyga qo'yilmaydi: avval devor asosiga qorishma suring." },
      { id: "level", label: "Sathni tekshiring (uroven)", pos: [3,-5], size: [1.6,0.25,0.3], color: "#22c55e", requires: ["placed"], consumes: ["placed"], ok: "Devor tekis.", hint: "Tekshirish uchun avval gazoblok o'rnating." },
    ] },
  { id: "oqituvchi", name: "O'qituvchi", emoji: "👩‍🏫", org: "Umumiy o'rta ta'lim maktabi №1",
    sky: "#e0f2fe", ground: "#c7b89a", spawn: [0, 3], uniform: { shirt: "#7c3aed", pants: "#374151", hat: "#7c3aed" },
    props: [[0,-10.4,14,5,0.3,"#0f5132"],[-8,-2,3,0.8,1.2,"#a16207"],[8,-2,3,0.8,1.2,"#a16207"],[-8,3,3,0.8,1.2,"#a16207"],[8,3,3,0.8,1.2,"#a16207"],[-14,-2,3,0.8,1.2,"#a16207"],[14,-2,3,0.8,1.2,"#a16207"],[-14,3,3,0.8,1.2,"#a16207"],[14,3,3,0.8,1.2,"#a16207"],[-14,-8,4,3,1,"#a16207"],[0,-2.5,50,7,28,"#d9c7a0","MAKTAB №1","hall"]],
    levelStat: "dars", statLabel: "O'tilgan darslar", levels: [0, 5, 15, 30],
    ranks: ["Stajyor o'qituvchi", "O'qituvchi", "Katta o'qituvchi", "Metodist"],
    unlocks: { 2: "O'qituvchi unvoni berildi.", 3: "Katta o'qituvchi unvoni berildi.", 4: "Metodist — eng yuqori daraja!" },
    faq: [[["maosh","oylik"],"Maosh soat yuklamasi va toifaga bog'liq."],[["sinf"],"Sizga 5-sinf biriktirilgan."],[["daraja","lavozim","unvon"],"Har 5/15/30 ta dars o'tganingizda daraja oshadi."]],
    actions: [
      { id: "journal", label: "Davomatni oling (jurnal)", pos: [-5,0], size: [1,0.2,0.7], color: "#dc2626", gives: "att", ok: "Davomat olindi." },
      { id: "board", label: "Doskaga dars mavzusini yozing", pos: [0,-9.8], size: [1.4,0.3,0.3], color: "#f8fafc", requires: ["att"], gives: "topic", ok: "Mavzu yozildi.", hint: "Dars davomatdan boshlanadi: avval jurnalni bosing." },
      { id: "student", label: "O'quvchiga savol bering", pos: [8,-2], size: [1,1.6,1], color: "#fbbf24", requires: ["topic"], gives: "asked", ok: "O'quvchi javob berdi.", hint: "Savol berishdan oldin doskaga dars mavzusini yozing." },
      { id: "notebooks", label: "Mashq daftarlarini tekshiring", pos: [-14,-1], size: [0.9,0.3,0.7], color: "#2563eb", ok: "Daftarlar tekshirildi." },
      { id: "homework", label: "Uy vazifasini bering (darsni yakunlash)", pos: [-8,3], size: [1,0.2,0.7], color: "#16a34a", requires: ["topic", "asked"], consumes: ["att", "topic", "asked"], stat: "dars", ok: "Dars yakunlandi (+1 dars).", hint: "Uy vazifasi dars oxirida beriladi: davomat, mavzu va o'quvchiga savol bo'lishi kerak." },
    ] },
  { id: "shifokor", name: "Shifokor", emoji: "🩺", org: "Shahar ko'p tarmoqli kasalxonasi",
    sky: "#e8f4f8", ground: "#e5e7eb", spawn: [0, 2], uniform: { shirt: "#ffffff", pants: "#14b8a6", hat: "#ffffff" },
    props: [[-9,-7,4,1,2,"#f1f5f9"],[9,-7,4,1,2,"#f1f5f9"],[0,-10,24,4,0.3,"#bae6fd"],[0,-16,16,6,6,"#cfd8dc","KASALXONA","building"],[-9,-1,4,1,2,"#f1f5f9"],[9,-1,4,1,2,"#f1f5f9"]],
    levelStat: "tashxis", statLabel: "Davolangan bemorlar", levels: [0, 10, 30, 60],
    ranks: ["Stajyor shifokor", "Shifokor", "Katta shifokor", "Bo'lim mudiri"],
    unlocks: { 2: "Shifokor unvoni berildi.", 3: "Katta shifokor unvoni berildi.", 4: "Bo'lim mudiri — eng yuqori daraja!" },
    faq: [[["maosh","oylik"],"Maosh mutaxassislik va navbatchilikka bog'liq."],[["tashxis"],"Tashxis ko'rik va tahlillarga asoslanadi."],[["daraja","lavozim","unvon"],"Har 10/30/60 ta davolangan bemordan keyin daraja oshadi."]],
    actions: [
      { id: "sink", label: "Qo'lni yuving va dezinfeksiya qiling", pos: [-7,-3], size: [1.2,1,1], color: "#38bdf8", gives: "hyg", ok: "Qo'llar toza." },
      { id: "patient", label: "Bemorni ko'rikdan o'tkazing", pos: [6,-3], size: [2.5,0.8,1.2], color: "#fda4af", requires: ["hyg"], consumes: ["hyg"], gives: "exam", ok: "Ko'rik o'tkazildi.", hint: "Bemorga tegishdan oldin qo'lni yuving (lavabo)." },
      { id: "diag", label: "Tashxis qo'ying", pos: [0,-6], size: [1,1,1], color: "#a78bfa", requires: ["exam"], consumes: ["exam"], gives: "diag", ok: "Tashxis qo'yildi.", hint: "Tashxis ko'rikdan keyin qo'yiladi. To'g'ri javobni tanlang.",
        forms: [
          { title: "Tashxis", q: "Yuqori harorat, yo'tal, tomoq og'rig'i. Tashxis?", options: ["O'tkir respirator infeksiya","Singan oyoq","Oshqozon yarasi"], correct: 0 },
          { title: "Tashxis", q: "Qorin o'ng pastda keskin og'riq, ko'ngil aynishi, harorat. Tashxis?", options: ["Allergiya","O'tkir appenditsit","Shamollash"], correct: 1 },
          { title: "Tashxis", q: "Bosh aylanishi, yuqori qon bosimi (180/110), bosh og'rig'i. Tashxis?", options: ["Gipertoniya","Quloq yallig'lanishi","Ovqatdan zaharlanish"], correct: 0 },
          { title: "Tashxis", q: "Teri qichishi, toshmalar, aksirish — yangi ovqatdan keyin. Tashxis?", options: ["Allergik reaksiya","Singan qovurg'a","Gipertoniya"], correct: 0 },
        ] },
      { id: "recipe", label: "Bemorga dori yozing (retsept)", pos: [-4,-6], size: [0.9,0.5,0.7], color: "#f59e0b", requires: ["diag"], consumes: ["diag"], stat: "tashxis", ok: "Retsept yozildi, bemor davolandi (+1).", hint: "Retsept tashxisdan keyin yoziladi." },
    ] },
];

PROFESSIONS.forEach((p) => {
  p.info = {
    politsiya: "YHXX inspektori shahar tartibini nazorat qiladi. Ish politsiya shtabidan boshlanadi: kompyuterda shahar kameralaridan jarima yozasiz, ko'chada avtomobil/piyodani to'xtatib hujjatini tekshirasiz. Kichik serjantdan boshlab Leytenant (tintuv, kishanlash), Mayor (radar) va Polkovnik unvonlarigacha ko'tarilasiz; qoidabuzarlarni shtabdagi qamoqxonaga olib borasiz.",
    quruvchi: "Quruvchi qurilish maydonida ishlaydi: sement olish, qorishma tayyorlash, surish, gazoblok terish, uroven bilan tekshirish. Har bir terilgan gazoblok darajangizni oshiradi.",
    oqituvchi: "O'qituvchi sinfda dars o'tkazadi: davomat, mavzu, o'quvchiga savol, daftar tekshirish, uy vazifasi. Har bir yakunlangan dars darajangizni oshiradi.",
    shifokor: "Shifokor kasalxonada bemorlarni qabul qiladi: qo'l yuvish, ko'rik, tashxis, retsept. Har bir davolangan bemor darajangizni oshiradi.",
  }[p.id];
});
