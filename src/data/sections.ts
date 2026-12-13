import type { SectionSnippet } from '../types/markdown';

export const DOCUMENT_SECTIONS: SectionSnippet[] = [
  {
    id: 'sec-hero',
    title: 'Kirish (Hero) bo‘limi',
    description: 'Markazlashtirilgan sarlavha, qisqa izoh va asosiy e’tibor bloki.',
    content: `:::center
# Loyiha yoki Hujjat Sarlavhasi

==Asosiy maqsad va qisqa tavsifni shu yerga yozing.==

**Sana:** 2026-yil · **Mas’ul:** Jamoa rahbari
:::`,
  },
  {
    id: 'sec-two-columns',
    title: 'Ikki ustunli bo‘lim',
    description: 'Yonma-yon taqqoslash, afzallik/kamchilik yoki ikkita blok.',
    content: `:::columns
### Chap ustun (Afzalliklar)

- Tezkor ishlash va lokal saqlash
- Universal fayl formatlari
- Oynali shaffof interfeys

:::split
### O‘ng ustun (Rejalar)

- Yangi jamoaviy shablonlar
- PowerPoint slayd eksporti
- Avtomatik versiyalar nazorati
:::`,
  },
  {
    id: 'sec-steps',
    title: 'Bosqichma-bosqich jarayon',
    description: 'Ketma-ket bajariladigan vazifalar va tekshiruv ro‘yxati.',
    content: `## Ish bosqichlari

1. **Tayyorgarlik** — Dastlabki talablarni yig‘ish va tasdiqlash
2. **Ishlab chiqish** — Asosiy modul va interfeysni yaratish
3. **Sinov va topshirish** — Sifat nazorati hamda yakuniy hisobot

- [x] Birinchi bosqich yakunlandi
- [ ] Ikkinchi bosqich jarayonda
- [ ] Yakuniy taqdimotga tayyorlash`,
  },
  {
    id: 'sec-kpi',
    title: 'KPI ko‘rsatkichlar jadvali',
    description: 'Natijalar, reja va o‘sish foizlari uchun tayyor jadval.',
    content: `## Asosiy ko‘rsatkichlar (KPI)

| Ko‘rsatkich | Reja | Haqiqiy natija | O‘sish |
| :--- | :--- | :--- | :--- |
| Foydalanuvchilar | 10 000 | 12 450 | ==+24.5%== |
| Samaradorlik | 95% | 98.2% | +3.2% |
| Mijoz mamnuniyati | 4.7 / 5 | 4.9 / 5 | +0.2 |`,
  },
  {
    id: 'sec-faq',
    title: 'Savol-javob (FAQ) bloki',
    description: 'Ko‘p beriladigan savollar va aniq javoblar tuzilmasi.',
    content: `## Ko‘p beriladigan savollar

**1. Fayllar qayerda saqlanadi?**
Barcha o‘zgarishlar darhol lokal xotiraga yoziladi va istalgan vaqtda kompyuter diskiga saqlanishi mumkin.

**2. Qaysi formatlar qo‘llab-quvvatlanadi?**
\`.md\`, \`.txt\`, \`.csv\`, \`.json\`, \`.html\` hamda dasturlash kod fayllari.`,
  },
  {
    id: 'sec-signature',
    title: 'Rasmiy imzo va tasdiq',
    description: 'Shartnoma yoki rasmiy xat oxiri uchun ikki tomonlama imzo.',
    content: `:::columns
**Ijrochi tomon:**

Mas’ul shaxs: ______________________
Imzo: ______________ · Sana: ____.____.2026

:::split
**Buyurtmachi tomon:**

Mas’ul shaxs: ______________________
Imzo: ______________ · M.O‘.
:::`,
  },
];
