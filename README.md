# Profession Simulator (React + Three.js + Firebase)

## Ishga tushirish
1. `npm install`
2. Firebase Console'da loyiha oching → **Authentication → Email/Password** ni yoqing → **Firestore Database** yarating.
3. `.env.example` ni `.env` ga nusxalab, Firebase kalitlarini kiriting.
4. `npm run dev` — o'yin http://localhost:5173 da ochiladi.
5. Deploy: `npm run build && firebase deploy` (firestore.rules ham yuklanadi).

## Boshqaruv
WASD / strelkalar — yurish (Shift — yugurish); sichqonchani bosib turib sudrash — kamerani aylantirish; g'ildirak — masofa; sichqoncha — obyektni bosish; **F** — mashinaga o'tirish/tushish (mashinada: W/S gaz-tormoz, A/D burilish, Space qo'l tormozi). Intervyuda javobni klaviaturadan yozing (yoki 🎤 tugmasi, Chrome).
Javobda "?" bo'lsa — AI savolingizga javob beradi.

## Tuzilma
- `src/data/professions.js` — 4 ta kasb: lokatsiya, uniforma, ish obyektlari (actions), daraja tizimi (yangi kasb qo'shish oson)
- `src/game/` — 3D sahna, AI, intervyu, shartnoma
- Firestore: `users/{uid}` → `{ name, email, progress: { [kasbId]: { hired, score } } }`

## Haqiqiy 3D modellar
`public/models/car.glb` faylini qo'ysangiz, yo'ldagi mashinalar shu modelga almashadi (masshtab: `src/game/models.jsx` → `CAR_GLB`).
Bepul (CC0) modellar: kenney.nl, quaternius.com, poly.pizza.

## Yangiliklar
- Harbiy kasbi olib tashlandi. Kasblar: politsiya, quruvchi, o'qituvchi, shifokor.
- Vazifalar ketma-ketligi yo'q (erkin rejim). Har bir kasbda daraja va lavozim tizimi, xizmat guvohnomasi (ekran burchagida).
- Politsiya: 30 ta to'g'ri bayonnoma → 2-daraja → tintuv huquqi. Progress Firestore'da saqlanadi.

## Bitta katta shahar
- `src/game/city.js` — shahar rejasi: 3x3 kvartal, 4 ta gorizontal + 4 ta vertikal ko'cha (16 chorraha), kasb hududlari, to'qnashuv qutilari, tashkilot avtomobillari joyi. Kasb joyini o'zgartirish: `DISTRICT`.
- `src/game/City.jsx` — yo'llar, zebra, to'xtash chiziqlari, svetoforlar, yo'laklar, daraxtlar, binolar.
- `src/game/Traffic.jsx` — yo'ldagi mashinalar (svetofor va oldidagi mashinaga qarab to'xtaydi) va piyodalar (zebradan faqat qizil chiroqda o'tadi).
- `src/game/vehicles.jsx` — 4 ta tashkilot avtomobili (politsiya, qurilish yuk mashinasi, maktab avtobusi, tez yordam).
- `src/game/World.jsx` — sahna, o'yinchi, sichqoncha kamerasi, mashina haydash.

## Politsiya: shtab, kameralar, radar
- Shtab ichiga kiriladi (eshik janubda); ichidagi kompyuterni bosing → 16 ta kamera ro'yxati, avtomobil tanlab «Jarima yozish» (tezlik yoki OSAGO).
- Unvonlar: Kichik serjant → (15 jarima) → Leytenant → (20 jarima + 5 tintuv) → Mayor → (30 jarima + 10 radar jarimasi) → Polkovnik (`professions.js` → `levelFn`). Har unvonda forma o'zgaradi (`uniformFor`).
- Leytenantdan: tintuv va 🔗 kishanlash (qidiruvdagi shaxs/avtomobil yoki tintuvda noqonuniy narsa). Kishanlangan shaxs ortingizdan yuradi, politsiya mashinasiga (F) o'tiradi, shtabdagi qamoqxona panjarasini bosing.
- Radar Mayordan: R tugmasi yoki o'ng paneldagi tugma, so'ng avtomobilni bosing.
- Har kasb faqat o'z tashkiloti avtomobilini haydaydi (`Player.enter` da tekshiriladi).

## Akkaunt va 2 faktorli kirish
- Daraja/unvon akkauntga (Firestore) va zaxira sifatida brauzerga saqlanadi. Server saqlamasa, o'yinda ogohlantirish chiqadi. Firestore bazasini yarating va `firebase deploy --only firestore:rules` ni bajaring.
- Kirishda emailga 6 xonali kod yuboriladi: `npm install`, `.env` ga `SMTP_*` qiymatlarini yozing (`.env.example` ga qarang), keyin `npm run dev` (kod serveri Vite ichida ishlaydi). SMTP bo'lmasa, kod `npm run dev` terminalida chiqadi (faqat sinov uchun). Alohida server: `npm run server`.

## Yo'llar, chegara (KPP), qo'shimcha kuchlar, avtoparklar
- Yo'llar halqa shaklida tutashgan (boshi berk ko'cha yo'q); mashinalar chorrahalarda o'ngga buriladi, halqa burchaklarida chapga (`Traffic.jsx` → `startTurn`). Svetoforlar o'zgarishsiz.
- 2 ta chegara posti: g'arbda KPP-1 (`z=-52`, `x=-205`) va janubda KPP-2 (`x=52`, `z=205`), `city.js` → `GATES`. Har birida shlagbaum, kabina, darvoza va qurolli askarli harbiy minora (`Gates.jsx`).
- KPP vazifasi: kabinani bosing → 5 xil avtomobil navbatga keladi → har birini bosib hujjat, tintuv natijasi va (yuk mashinasida) yuk ro'yxatini ko'ring → «Ruxsat berish» (shlagbaum ochiladi), «Orqaga qaytarish» yoki «Qo'shimcha kuchlarni chaqirish». 5 tadan kamida 4 ta to'g'ri qaror = vazifa muvaffaqiyatli (`Game.jsx` → `kppDecide`).
- Ko'tarilish: Kichik serjant → Leytenant: 15 jarima + 2 KPP; Leytenant → Mayor: 20 jarima + 5 tintuv + 5 KPP; Mayor → Polkovnik: 30 jarima + 10 radar jarimasi + 7 KPP.
- Hujjat tekshirishda har qanday unvonda «Qo'shimcha kuchlarni chaqirish» bor (qidiruvdagi shaxs/avtomobil yoki tintuvda noqonuniy narsa): NPC politsiya mashinada kelib qoidabuzarni olib ketadi.
- Avtoparklar `city.js` → `FLEET`: politsiya 6 (patrul, SUV, mahbuslar furgoni, zirhli, evakuator, maxsus kuchlar mikroavtobusi), quruvchi 6, maktab 5, shifoxona 6. `C` belgili yuk mashinalari uchun C toifa imtihoni (3 savol) topshiriladi.

## Jarima, evakuator va jarima maydonchasi
- Hujjat tekshiruvida bo'limlar alohida: **📝 Jarima yozish** (🚛 evakuator sabablari: noto'g'ri parkovka, guvohnoma muddati, OSAGO muddati, toifa yo'q; boshqalar: qizil chiroq, radarda tezlik — Mayordan, texnik pasport raqami mos emas), **🔗 Kishanlash** va **🚨 Qo'shimcha kuchlar** (sabab: qidiruvda yoki tintuvda noqonuniy buyum), **🔍 Tintuv**.
- Evakuator sabablaridan biri bo'yicha jarima yozilgach **🚛 Evakuator chaqirish** chiqadi: evakuator mashinani ortib shimoldagi **Jarima maydonchasi**ga (12 o'rin) olib boradi (`World.jsx` → `TowUnit`, `city.js` → `LOT`).
- Shaharda 12 ta noto'g'ri to'xtagan avtomobil bor (`city.js` → `PARKED`): maysazor, yo'lak, eshik oldi va hokazo. Olib ketilgan mashina 4 daqiqadan keyin qaytadi.
- Shahar yo'llarida yuk mashinalari ham yuradi (6 ta); ularda hujjatlar C toifa va yuk mashinasi markasiga mos chiqadi.

## Telefon va planshet
- Sensorli qurilma avtomatik aniqlanadi (`src/device.js`): chapda **joystick** (yurish; mashinada: yuqoriga — gaz, pastga — orqaga/tormoz, yon tomonga — burilish), o'ngda tugmalar: **🚗** mashinaga o'tirish/tushish (F), **⚡** yugurish, **🛑** tormoz (mashinada), **📡** radar (Mayordan). Kamera — ekranni bir barmoq bilan sudrash, masofa — ikki barmoq (pinch).
- Kichik ekranda panellar yig'ilgan: yuqoridagi 🪪 (guvohnoma), 📋 (imkoniyatlar), 💬 (AI hamkasb), ⛶ (to'liq ekran). AI xabarlari qisqa bildirishnoma sifatida chiqadi.
- Sensorli qurilmada yengil grafika: pastroq piksel zichligi, kichik soya xaritasi, antialiasing o'chiq.
- Telefonda sinash: kompyuterda `npm run dev -- --host`, so'ng telefon brauzerida `http://<kompyuter-IP>:5173` (bir Wi-Fi tarmog'ida). Mikrofon va to'liq ekran uchun HTTPS (masalan, Cloudflare Tunnel) kerak bo'lishi mumkin.
