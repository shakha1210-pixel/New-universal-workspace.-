import type { DocTemplate } from '../types/markdown';

export const DOC_TEMPLATES: DocTemplate[] = [
  // Word / Hujjatlar
  {
    id: 'tpl-cv',
    title: 'Rezyume (CV)',
    description: 'Ishga topshirish uchun tayyor tartibli shaxsiy rezyume va ko‘nikmalar jadvali.',
    category: 'documents',
    defaultFilename: 'Rezyume-CV.md',
    content: `# Sardorbek Karimov
**Full-Stack Dasturchi** · Toshkent, O‘zbekiston · sardor@example.uz · +998 90 123 45 67

---

## Qisqacha ma’lumot

5 yildan ortiq veb va ish stoli ilovalari yaratish tajribasiga ega muhandis. TypeScript, React, Node.js va ma’lumotlar bazalari bilan yuqori unumdor tizimlarni loyihalashga ixtisoslashgan.

## Ish tajribasi

### Yetakchi Frontend Muhandis — FinTech Labs
*2023-yil yanvar — hozirgacha*

- Kompaniya boshqaruv panelini React va TypeScript asosida noldan ishlab chiqdi.
- Sahifa yuklanish tezligini 42% ga oshirdi va avtomatik test qamrovini yo‘lga qo‘ydi.

### Dasturchi — Digital Solutions
*2020-yil mart — 2022-yil dekabr*

- Mijozlar uchun CRM va elektron hujjat aylanishi tizimlarini yaratdi.
- REST API va ichki hisobot modullarini optimallashtirdi.

## Texnik ko‘nikmalar

| Yo‘nalish | Texnologiyalar | Daraja |
| :--- | :--- | :--- |
| Frontend | React, TypeScript, Tailwind CSS | Yuqori |
| Backend | Node.js, Express, PostgreSQL | Yuqori |
| Ish stoli | Electron, Vite, REST API | O‘rta-yuqori |

## Ta’lim

- **Toshkent Axborot Texnologiyalari Universiteti (TATU)** — Dasturiy injiniring bakalavri (2016–2020)
`,
  },
  {
    id: 'tpl-letter',
    title: 'Rasmiy xat / Ariza',
    description: 'A4 sahifa ko‘rinishida chop etish va Word (.doc) ga eksport qilishga tayyor ariza.',
    category: 'documents',
    defaultFilename: 'Rasmiy-ariza.md',
    content: `# RASMIY ARIZA

**Kimga:** Tashkilot rahbari A. V. Alimovga  
**Kimdan:** Loyiha bo‘limi mutaxassisi B. T. Toshmatovdan  
**Sana:** 2026-yil 12-dekabr

---

## Ariza mazmuni

Hurmatli rahbar!

Sizdan 2026-yil 15-dekabrdan 22-dekabrgacha bo‘lgan muddatga navbatdagi qisqa muddatli mehnat ta’tilini berishingizni hamda loyiha bo‘yicha joriy vazifalarni vaqtincha o‘rinbosarimga biriktirishga ruxsat berishingizni so‘rayman.

> [!NOTE]
> Barcha joriy hisobotlar va texnik hujjatlar 14-dekabr kunining oxirigacha yakunlanib, topshiriladi.

---

**Imzo:** \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_  
**F.I.Sh.:** B. T. Toshmatov
`,
  },
  {
    id: 'tpl-tz',
    title: 'Texnik topshiriq (TZ)',
    description: 'Dasturiy loyiha maqsadi, funksional talablar, muddatlar va arxitektura sxemasi.',
    category: 'documents',
    defaultFilename: 'Texnik-topshiriq.md',
    content: `# Texnik Topshiriq: Korporativ Hujjatlar Tizimi

**Versiya:** 1.0 · **Holat:** Tasdiqlash jarayonida · **Mas’ul:** Mahsulot jamoasi

## 1. Loyiha maqsadi

Kompaniya xodimlari uchun ichki hujjatlarni tezkor yozish, saqlash va umumiy katalogda yuritishga mo‘ljallangan yengil dasturiy yechim yaratish.

> [!IMPORTANT]
> Tizim oflayn rejimda ham to‘liq ishlashi va fayllarni foydalanuvchining lokal diskiga saqlay olishi shart.

## 2. Funksional talablar

| ID | Talab nomi | Ustuvorlik | Kutilayotgan natija |
| :--- | :--- | :--- | :--- |
| FR-01 | Fayl yaratish va ochish | Yuqori | .md, .txt, .csv fayllarni ochish |
| FR-02 | Jonli ko‘rish va A4 maket | Yuqori | PDF va Word eksporti |
| FR-03 | Versiyalar tarixi | O‘rta | Oldingi holatga qaytish |

## 3. Ish jarayoni sxemasi

\`\`\`mermaid
flowchart LR
  A[Hujjat yaratish] --> B[Tahrirlash va ko'rish]
  B --> C{Tekshiruv}
  C -->|Tasdiqlandi| D[Lokal diskka saqlash]
  C -->|Tuzatish| B
\`\`\`

## 4. Qabul qilish mezonlari

- [ ] Barcha klaviatura tezkor tugmalari (\`Ctrl+S\`, \`Ctrl+F\`, \`Ctrl+Z\`) bexato ishlashi
- [ ] Qorong‘i va yorug‘ mavzularda matn o‘qilishi aniq bo‘lishi
`,
  },
  {
    id: 'tpl-meeting',
    title: 'Uchrashuv bayonnomasi',
    description: 'Kun tartibi, muhokama natijalari va mas’ul xodimlar vazifalar ro‘yxati.',
    category: 'documents',
    defaultFilename: 'Uchrashuv-bayonnomasi.md',
    content: `# Uchrashuv Bayonnomasi #14

**Sana:** 2026-yil 12-dekabr · **Vaqt:** 10:00 – 11:00 · **Joy:** 2-majlislar xonasi

## Ishtirokchilar

- Dilnoza Rahimova (Loyiha menejeri)
- Jasur Qodirov (Texnik rahbar)
- Kamola Rustamova (UI/UX dizayner)

## Kun tartibi

1. Yangi reliz tayyorgarligini baholash
2. Mijozlardan kelgan takliflarni saralash
3. Kelgusi hafta uchun vazifalarni taqsimlash

## Qabul qilingan qarorlar

> [!TIP]
> Eksport bo‘limiga Word (.doc) va A4 sahifa ko‘rinishi funksiyalarini ustuvor vazifa sifatida qo‘shish ma’qullandi.

## Keyingi qadamlar

- [x] Shablonlar ro‘yxatini tasdiqlash — *Dilnoza*
- [ ] Yangi interfeysni testdan o‘tkazish — *Kamola*
- [ ] Windows .exe yig‘ish skriptini tekshirish — *Jasur*
`,
  },
  {
    id: 'tpl-report',
    title: 'Loyiha hisoboti',
    description: 'KPI ko‘rsatkichlar jadvali, tahliliy xulosa va diagramma bilan boshqaruv hisoboti.',
    category: 'documents',
    defaultFilename: 'Choraklik-hisobot.md',
    content: `# IV Chorak Loyiha Hisoboti

## Asosiy ko‘rsatkichlar

| Ko‘rsatkich | Reja | Amalda | O‘sish |
| :--- | :--- | :--- | :--- |
| Faol foydalanuvchilar | 10 000 | 12 450 | +24.5% |
| O‘rtacha sessiya vaqti | 8 daq | 11.4 daq | +42.5% |
| Texnik nosozliklar | < 1% | 0.2% | Barqaror |

> [!WARNING]
> Kelgusi chorakda server yuklamasi oshishi kutilmoqda; keshlash tizimini yangilash tavsiya etiladi.

## Rivojlanish rejasi

\`\`\`mermaid
flowchart TD
  Q1[Tahlil] --> Q2[Ishlab chiqish]
  Q2 --> Q3[Ommaviy reliz]
  Q3 --> Q4[Kengaytirish]
\`\`\`
`,
  },
  // PowerPoint / Taqdimotlar
  {
    id: 'tpl-pitch',
    title: 'Startap Pitch Deck (Slaydlar)',
    description: '6 slayddan iborat PowerPoint uslubidagi investor taqdimoti. "Taqdimot" tugmasi bilan oching.',
    category: 'presentations',
    defaultFilename: 'Pitch-Deck.md',
    isPresentation: true,
    content: `# MarkDesk Studio
### Kompyuter uchun universal hujjat va taqdimot muharriri

Muallif: **Mahsulot Jamoasi** · 2026

---

## 1. Muammo nimada?

- Og‘ir ofis dasturlari sekin ochiladi va katta resurs talab qiladi.
- Oddiy matn muharrirlarida esa **jadval, diagramma va taqdimot** imkoniyatlari yo‘q.
- Fayllarni ham lokal diskda saqlash, ham tezkor HTML/Word/PDF ga aylantirish qiyin.

---

## 2. Bizning yechim — MarkDesk

- **Bir ilovada uchta imkoniyat:** Markdown/Kod muharriri + Word A4 maketi + PowerPoint slayd-shou.
- **Universal formatlar:** \`.md\`, \`.txt\`, \`.csv\`, \`.json\`, \`.html\` va dasturlash tillari.
- **To‘liq lokal:** Internet bo‘lmasa ham kompyuter diskida ishonchli ishlaydi.

---

## 3. Asosiy ustunliklarimiz

| Xususiyat | Oddiy muharrir | MarkDesk |
| :--- | :--- | :--- |
| Tezlik | O‘rtacha | Bir zumda ochiladi |
| Taqdimot rejimi | Yo‘q | O‘rnatilgan (Slaydlar) |
| Formatlar | Cheklangan | Universal |

---

## 4. Rivojlanish xaritasi

\`\`\`mermaid
flowchart LR
  A[v1.0 Lokal Muharrir] --> B[v2.0 Shablonlar va Slaydlar]
  B --> C[v3.0 Bulutli Sinxronizatsiya]
\`\`\`

---

## Rahmat!

Savol va takliflar uchun: **info@markdesk.uz**

*Taqdimotdan chiqish uchun \`Esc\` tugmasini bosing.*
`,
  },
  {
    id: 'tpl-lecture',
    title: 'O‘quv / Seminar taqdimoti',
    description: 'Dars, trening yoki ma’ruza o‘tish uchun 5 slayddan iborat taqdimot shabloni.',
    category: 'presentations',
    defaultFilename: 'Dars-taqdimoti.md',
    isPresentation: true,
    content: `# Zamonaviy Veb Texnologiyalari
### 1-dars: Toza arxitektura asoslari

O‘qituvchi: **Akmal Nurmatov**

---

## Dars rejasi

1. Modulli tuzilma nima uchun kerak?
2. Mantiqiy qatlamni interfeysdan ajratish
3. Avtomatik testlar yozish amaliyoti

---

## Asosiy tamoyil

> [!NOTE]
> Hisob-kitob va ma’lumot tahlili funksiyalarini UI komponentlardan alohida faylda saqlash kodni o‘n barobar oson test qilish imkonini beradi.

---

## Kod namunasi

\`\`\`typescript
export function hisoblash(narx: number, chegirma: number): number {
  return Math.max(0, narx - narx * (chegirma / 100));
}
\`\`\`

---

## Uyga vazifa

- [ ] Kichik modulni alohida faylga ajratish
- [ ] Kamida 3 ta unit test yozish
- [ ] Natijani Markdown hisobot shaklida topshirish
`,
  },
  // Universal fayllar
  {
    id: 'tpl-csv',
    title: 'Savdo va xarajatlar jadvali (.csv)',
    description: 'CSV formatidagi jadval. O‘ng oynada avtomatik chiroyli jadval ko‘rinishida ochiladi.',
    category: 'universal',
    defaultFilename: 'xarajatlar-jadvali.csv',
    content: `Sana,Bo'lim,Tavsif,Summa (so'm),Holat
2026-12-01,IT Infratuzilma,Server ijarasi,1450000,To'landi
2026-12-04,Marketing,Reklama kampaniyasi,2300000,To'landi
2026-12-08,Ofis,Kanselyariya jihozlari,480000,Kutilmoqda
2026-12-10,Ta'lim,Xodimlar seminari,1800000,Tasdiqlandi`,
  },
  {
    id: 'tpl-json',
    title: 'Loyiha konfiguratsiyasi (.json)',
    description: 'JSON ma’lumotlarni tahrirlash, tekshirish va chiroyli formatlash (Prettify) uchun.',
    category: 'universal',
    defaultFilename: 'sozlamalar.json',
    content: `{
  "appName": "MarkDesk",
  "version": "2.0.0",
  "language": "uz",
  "features": {
    "templates": true,
    "presentationMode": true,
    "a4PageView": true,
    "universalFiles": ["md", "txt", "csv", "json", "html"]
  },
  "storage": {
    "autoSaveLocal": true,
    "maxSnapshots": 15
  }
}`,
  },
  {
    id: 'tpl-html',
    title: 'Oddiy veb-sahifa (.html)',
    description: 'HTML kod yozish va o‘ng oynada natijasini jonli ko‘rish.',
    category: 'universal',
    defaultFilename: 'sahifa.html',
    content: `<section style="font-family: sans-serif; max-width: 640px;">
  <h1>Salom, MarkDesk!</h1>
  <p>Bu fayl to'g'ridan-to'g'ri <strong>HTML</strong> formatida yozilgan va jonli tarzda ko'rsatilmoqda.</p>
  <ul>
    <li>Tezkor tahrirlash</li>
    <li>Lokal diskka saqlash</li>
    <li>Xavfsiz ko'rish</li>
  </ul>
</section>`,
  },
  {
    id: 'tpl-txt',
    title: 'Kundalik oddiy qayd (.txt)',
    description: 'Formatlashsiz sof matnli eslatmalar va ish qaydlari uchun.',
    category: 'universal',
    defaultFilename: 'kundalik-qayd.txt',
    content: `KUNLIK QAYDLAR — 12.12.2026

1. Ertalabki reja:
   - Yangi shablonlarni ko'zdan kechirish
   - Mijoz bilan uchrashuvga taqdimot tayyorlash

2. Eslatma:
   Barcha fayllar lokal xotirada va diskda saqlanadi.`,
  },
];
