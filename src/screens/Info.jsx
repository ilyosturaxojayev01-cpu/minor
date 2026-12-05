export default function Info({ user, onNext }) {
  return (
    <div className="page">
      <h1>🎮 Profession Simulator</h1>
      <p className="muted">3D RP formatidagi kasb simulyatori: intervyu → shartnoma → uniforma → haqiqiy ish.</p>
      <div className="box">
        <h2>Sayt haqida</h2>
        <p>Siz 4 ta kasbdan birini tanlaysiz. Har bir kasbda AI o'yinchi sizga biriktiriladi: u sizni kutib oladi va ish jarayonida xatoyingizni to'g'rilab ko'rsatadi.</p>
      </div>
      <div className="box">
        <h2>O'yin yo'riqnomasi</h2>
        <ol>
          <li>Kasbni tanlang va <b>Start</b> bosing — kasbga mos 3D lokatsiya yuklanadi.</li>
          <li>AI sizni kutib oladi va shartnoma chiqadi: <b>«Tashkilotga Kirish»</b> yoki <b>«Rad etish»</b>. Intervyu yo'q.</li>
          <li>Kirsangiz uniforma avtomatik kiyiladi va ekranning chap tomonida <b>xizmat guvohnomangiz</b> (ism, lavozim, daraja, umumiy ish) paydo bo'ladi.</li>
          <li><b>WASD</b> bilan yuring (Shift — yugurish), <b>sichqonchani bosib turib sudrab</b> kamerani aylantiring, g'ildirak bilan yaqinlashtiring. Obyektlarni sichqoncha bilan bosing. Vazifalar ketma-ketligi yo'q — xohlagan ishni xohlagan paytda bajaring.</li>
          <li>Barcha kasblar <b>bitta katta shaharda</b>: chorrahalar, svetoforlar, piyodalar o'tish joyi. Har bir tashkilotning o'z avtomobili bor (politsiya, qurilish yuk mashinasi, maktab avtobusi, tez yordam). Yaqin kelib <b>F</b> bosing — istalgan kasb egasi haydashi mumkin; yana <b>F</b> — tushish. Har tashkilotda 5-6 xil avtomobil bor; yuk mashinalarini haydash uchun <b>C toifa</b> imtihonidan o'tish kerak. Faqat o'z tashkilotingiz avtomobillariga o'tira olasiz.</li>
          <li>Ishni noto'g'ri qilsangiz AI yoningizga kelib to'g'ri usulni ko'rsatadi. To'g'ri ishlar darajangizni oshiradi (masalan, politsiyada Kichik serjant → Leytenant (tintuv, kishanlash) → Mayor (radar) → Polkovnik; ko'tarilish uchun jarimalar va chegara (KPP) vazifalari kerak).</li>
        </ol>
      </div>
      <div className="box">
        <h2>Ro'yxatdan o'tish yo'riqnomasi</h2>
        <ol>
          <li>«Boshlash» tugmasini bosing.</li>
          <li>«Ro'yxatdan o'tish» da ism, <b>email</b> va parol (kamida 6 belgi) kiriting.</li>
          <li>Akkauntingiz bo'lsa — «Kirish» bo'limidan email va parol bilan kiring.</li>
          <li>Keyin 4 ta kasb kartasi ochiladi.</li>
        </ol>
      </div>
      <button onClick={onNext}>{user ? "Davom etish →" : "Boshlash →"}</button>
    </div>
  );
}
