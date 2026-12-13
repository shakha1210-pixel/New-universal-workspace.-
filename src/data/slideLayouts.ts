import type { SlideLayoutPreset } from '../types/markdown';

export const SLIDE_LAYOUT_PRESETS: SlideLayoutPreset[] = [
  {
    id: 'slide-cover',
    title: 'Sarlavha slaydi',
    description: 'Markazlashtirilgan bosh slayd yoki yangi bo‘lim muqovasi.',
    content: `:::center
# Taqdimot Mavzusi

==Qisqa shior yoki asosiy g‘oya shu yerda yoziladi==

Ma’ruzachi ismi · 2026-yil
:::`,
  },
  {
    id: 'slide-bullets',
    title: 'Matn va ro‘yxat',
    description: 'Asosiy fikrlar va eslatma bloki bilan klassik slayd.',
    content: `## Asosiy Xulosalar

- **Birinchi ustunlik:** Jarayonlarni avtomatlashtirish va vaqtni tejash
- **Ikkinchi ustunlik:** Aniq statistika va ==real vaqtda tahlil==
- **Uchinchi ustunlik:** Barcha qurilmalarda yuqori qulaylik

> [!TIP]
> Asosiy ma’lumotni qisqa va tushunarli bandlarda bering.`,
  },
  {
    id: 'slide-two-col',
    title: 'Ikki ustunli slayd',
    description: 'Yonma-yon taqqoslash, muammo va yechim yoki ikkita karta.',
    content: `## Muammo va Yechim

:::columns
### Mavjud muammo

- Ma’lumotlar tarqoq fayllarda saqlanadi
- Qo‘lda hisoblash ko‘p vaqt oladi
- Dizayn bir xilligi yo‘q

:::split
### Bizning yechim

- Yagona ==universal ish stoli== dasturi
- Tayyor shablonlar va slayd studiyasi
- Bir tugmada Word va HTML eksport
:::`,
  },
  {
    id: 'slide-table',
    title: 'KPI va Jadval slaydi',
    description: 'Raqamlar, moliyaviy rejalar va taqqoslash jadvali.',
    content: `## Choraklik Natijalar

| Yo‘nalish | 1-chorak | 2-chorak | O‘zgarish |
| :--- | :--- | :--- | :--- |
| Sotuv hajmi | $42 000 | $68 500 | ==+63%== |
| Faol mijozlar | 1 200 | 2 050 | +71% |
| Xarajat ulushi | 28% | 21% | -7% |`,
  },
  {
    id: 'slide-diagram',
    title: 'Diagramma slaydi',
    description: 'Vizual oqim sxemasi (Mermaid) joylashtirilgan slayd.',
    content: `## Ishlash Arxitekturasi

\`\`\`mermaid
flowchart LR
  A[G‘oya] --> B[Shablon tanlash]
  B --> C[Slaydlar studiyasi]
  C --> D[Jonli taqdimot]
\`\`\``,
  },
  {
    id: 'slide-closing',
    title: 'Yakuniy / Rahmat slaydi',
    description: 'Taqdimot yakuni, aloqa ma’lumotlari va savollar uchun.',
    content: `:::center
# E’tiboringiz uchun rahmat!

Savollaringiz bo‘lsa, mamnuniyat bilan javob beramiz.

**Aloqa:** info@kompaniya.uz · **Veb-sayt:** kompaniya.uz
:::`,
  },
];
