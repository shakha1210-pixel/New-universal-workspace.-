import type {
  BackdropStyle,
  DocTemplate,
  MarkdownDoc,
  PreviewLayout,
  ProseFont,
  ProseSize,
  ThemeMode,
  ViewMode,
} from '../types/markdown';
import { getFileExtension, normalizeFilename, UNIVERSAL_FILE_EXTENSIONS } from './fileFormats';
import { buildHtmlExport, buildWordDocExport } from './markdown';

const DOCS_KEY = 'markdesk.docs.v1';
const ACTIVE_ID_KEY = 'markdesk.activeId.v1';
const THEME_KEY = 'markdesk.theme.v1';
const VIEW_MODE_KEY = 'markdesk.viewMode.v1';
const PROSE_FONT_KEY = 'markdesk.proseFont.v1';
const PROSE_SIZE_KEY = 'markdesk.proseSize.v1';
const PREVIEW_LAYOUT_KEY = 'markdesk.previewLayout.v1';
const BACKDROP_STYLE_KEY = 'markdesk.backdropStyle.v1';

const diskHandles = new Map<string, FileSystemFileHandle>();

export const DEFAULT_DOCS: MarkdownDoc[] = [
  {
    id: 'doc-welcome',
    name: 'Xush kelibsiz.md',
    updatedAt: 1765560000000,
    savedContent: `# MarkDesk — Universal Hujjat va Slayd Studiyasi

**MarkDesk** — bu kompyuterda **Markdown (\`.md\`)**, **matn (\`.txt\`)**, **jadval (\`.csv\`)**, **JSON**, **HTML** va kod fayllarini yozish, tahrirlash, jonli ko‘rish hamda to‘g‘ridan-to‘g‘ri **lokal xotira** va kompyuter diskiga saqlash uchun ==shaffof oynali== professional ish stoli dasturi.

## Yangi professional imkoniyatlar

:::columns
### Hujjatlar va Matn Turlari

- **Matn uslublari:** Sans, Serif va Mono shriftlar, o‘lcham tanlovi, ==ajratilgan matn==, daraja ^2^ va indeks ~2~
- **Tezkor bo‘limlar:** Hero sarlavha, ikki ustunli blok, bosqichlar, KPI jadval, FAQ va imzo
- **Word darajasi:** A4 sahifa maketi, vizual jadval yaratuvchi va **Word (.doc)** eksporti

:::split
### Real Slaydlar Studiyasi

- **Slaydlar paneli:** Har bir slaydni alohida ko‘rish, joyini almashtirish va nusxalash
- **Tayyor maketlar:** Sarlavha, ikki ustunli taqqoslash, KPI jadval va diagramma slaydlari
- **Taqdimot rejimi:** To‘liq ekranda shaffof (Glass) mavzuda namoyish etish
:::

> [!TIP]
> Yuqori paneldagi **Slaydlar** bo‘limiga o‘ting yoki **Qo‘shish → Bo‘limlar** orqali tayyor bloklarni qo‘shib ko‘ring!

## Vazifalar ro‘yxati

- [x] Universal fayl formatlarini qo‘llab-quvvatlash (\`.md\`, \`.txt\`, \`.csv\`, \`.json\`, \`.html\`)
- [x] Shaffof qalqib turuvchi oynali UI/UX dizayni
- [x] Real slaydlar studiyasi va PowerPoint uslubidagi taqdimot
- [ ] Yangi shablondan hujjat yaratish

## Jadval namunasi

| Buyruq | Tezkor tugma | Vazifasi |
| :--- | :--- | :--- |
| Saqlash | \`Ctrl + S\` | Lokal va disk xotirasiga yozish |
| Bekor qilish | \`Ctrl + Z\` | Oldingi o‘zgarishni qaytarish |
| Qaytarish | \`Ctrl + Y\` | Bekor qilingan amalni tiklash |
| Qidirish | \`Ctrl + F\` | Matn ichidan qidirish va almashtirish |

\`\`\`mermaid
flowchart LR
  A[Shablon yoki Fayl] --> B[Shaffof Muharrir]
  B --> C[Slaydlar / A4 Sahifa]
  C --> D[Diskka saqlash]
\`\`\`
`,
    content: '',
  },
  {
    id: 'doc-plan',
    name: 'Loyiha rejasi.md',
    updatedAt: 1765556400000,
    savedContent: `# Haftalik ish rejasi

Ushbu hujjat kundalik texnik yozuvlar va uchrashuv qaydlarini yuritish uchun namuna sifatida keltirilgan.

## 1. Dasturlash vazifalari

1. API hujjatlarini tartibga solish
2. Foydalanuvchi qo‘llanmasini Word (.doc) va HTML formatida eksport qilish
3. Yangi versiya uchun o‘zgarishlar jurnalini (\`CHANGELOG.md\`) yozish

> [!NOTE]
> Har bir o‘zgarish avtomatik tarzda lokal xotiraga yoziladi. Muhim nuqtalarda **Tarix** tugmasi orqali versiya saqlab qo‘yishingiz mumkin.
`,
    content: '',
  },
  {
    id: 'doc-sample-csv',
    name: 'xarajatlar.csv',
    updatedAt: 1765552800000,
    savedContent: `Sana,Kategoriya,Tavsif,Summa,Holat
2026-12-01,Dasturiy ta'minot,Server ijarasi,1450000,To'landi
2026-12-05,Marketing,Reklama xarajati,2100000,To'landi
2026-12-10,Ofis,Jihozlar xaridi,640000,Kutilmoqda`,
    content: '',
  },
].map((doc) => ({ ...doc, content: doc.savedContent, snapshots: [] }));

export function loadStoredDocs(): MarkdownDoc[] {
  try {
    const raw = localStorage.getItem(DOCS_KEY);
    if (!raw) return DEFAULT_DOCS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_DOCS;
    }
    return parsed.map((d) => ({
      id: String(d.id),
      name: String(d.name || 'hujjat.md'),
      content: String(d.content ?? ''),
      savedContent: String(d.savedContent ?? d.content ?? ''),
      updatedAt: Number(d.updatedAt || Date.now()),
      diskPath: d.diskPath ? String(d.diskPath) : undefined,
      hasDiskHandle: false,
      snapshots: Array.isArray(d.snapshots) ? d.snapshots : [],
    }));
  } catch {
    return DEFAULT_DOCS;
  }
}

export function saveStoredDocs(docs: MarkdownDoc[]): void {
  try {
    const serializable = docs.map(({ hasDiskHandle: _ignore, ...rest }) => rest);
    localStorage.setItem(DOCS_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadActiveDocId(docs: MarkdownDoc[]): string {
  try {
    const stored = localStorage.getItem(ACTIVE_ID_KEY);
    if (stored && docs.some((d) => d.id === stored)) {
      return stored;
    }
  } catch {
    // ignore
  }
  return docs[0]?.id ?? '';
}

export function saveActiveDocId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_ID_KEY, id);
  } catch {
    // ignore
  }
}

export function loadTheme(): ThemeMode {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'dark' || stored === 'light') return stored;
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: ThemeMode): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

export function loadViewMode(): ViewMode {
  try {
    const stored = localStorage.getItem(VIEW_MODE_KEY);
    if (stored === 'split' || stored === 'editor' || stored === 'preview' || stored === 'slides') {
      return stored;
    }
  } catch {
    // ignore
  }
  return 'split';
}

export function saveViewMode(mode: ViewMode): void {
  try {
    localStorage.setItem(VIEW_MODE_KEY, mode);
  } catch {
    // ignore
  }
}

export function loadProseFont(): ProseFont {
  try {
    const stored = localStorage.getItem(PROSE_FONT_KEY);
    if (stored === 'sans' || stored === 'serif' || stored === 'mono') return stored;
  } catch {
    // ignore
  }
  return 'sans';
}

export function saveProseFont(font: ProseFont): void {
  try {
    localStorage.setItem(PROSE_FONT_KEY, font);
  } catch {
    // ignore
  }
}

export function loadProseSize(): ProseSize {
  try {
    const stored = localStorage.getItem(PROSE_SIZE_KEY);
    if (stored === 'sm' || stored === 'md' || stored === 'lg') return stored;
  } catch {
    // ignore
  }
  return 'md';
}

export function saveProseSize(size: ProseSize): void {
  try {
    localStorage.setItem(PROSE_SIZE_KEY, size);
  } catch {
    // ignore
  }
}

export function loadPreviewLayout(): PreviewLayout {
  try {
    const stored = localStorage.getItem(PREVIEW_LAYOUT_KEY);
    if (stored === 'fluid' || stored === 'a4') return stored;
  } catch {
    // ignore
  }
  return 'fluid';
}

export function savePreviewLayout(layout: PreviewLayout): void {
  try {
    localStorage.setItem(PREVIEW_LAYOUT_KEY, layout);
  } catch {
    // ignore
  }
}

export function loadBackdropStyle(): BackdropStyle {
  try {
    const stored = localStorage.getItem(BACKDROP_STYLE_KEY);
    if (stored === 'glass-image' || stored === 'mesh' || stored === 'transparent') return stored;
  } catch {
    // ignore
  }
  return 'glass-image';
}

export function saveBackdropStyle(style: BackdropStyle): void {
  try {
    localStorage.setItem(BACKDROP_STYLE_KEY, style);
  } catch {
    // ignore
  }
}

export function createNewDoc(existingDocs: MarkdownDoc[], customName?: string): MarkdownDoc {
  const baseName = customName ? normalizeFilename(customName, 'md') : nextAvailableName(existingDocs, 'yangi-hujjat.md');
  const title = baseName.replace(/\.[^.]+$/, '');
  const ext = getFileExtension(baseName);
  const initialContent =
    ext === 'txt'
      ? `${title}\n\nMatningizni shu yerga yozing...\n`
      : ext === 'json'
        ? `{\n  "title": "${title}"\n}\n`
        : ext === 'csv'
          ? `Ustun 1,Ustun 2,Ustun 3\nQiymat 1,Qiymat 2,Qiymat 3\n`
          : `# ${title}\n\nYangi hujjatingizni shu yerdan yozishni boshlang.\n`;
  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: baseName,
    content: initialContent,
    savedContent: initialContent,
    updatedAt: Date.now(),
    snapshots: [],
  };
}

export function createDocFromTemplate(
  existingDocs: MarkdownDoc[],
  template: DocTemplate
): MarkdownDoc {
  const uniqueName = nextAvailableName(existingDocs, template.defaultFilename);
  return {
    id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: uniqueName,
    content: template.content,
    savedContent: template.content,
    updatedAt: Date.now(),
    snapshots: [],
  };
}

function nextAvailableName(docs: MarkdownDoc[], preferredName: string): string {
  const names = new Set(docs.map((d) => d.name.toLowerCase()));
  if (!names.has(preferredName.toLowerCase())) return preferredName;

  const ext = getFileExtension(preferredName);
  const stem = ext ? preferredName.slice(0, -(ext.length + 1)) : preferredName;
  let idx = 2;
  while (names.has(`${stem}-${idx}${ext ? `.${ext}` : ''}`.toLowerCase())) {
    idx++;
  }
  return `${stem}-${idx}${ext ? `.${ext}` : ''}`;
}

export async function openDiskFile(): Promise<{
  name: string;
  content: string;
  diskPath?: string;
  handle?: FileSystemFileHandle;
} | null> {
  if (window.electronAPI?.openFile) {
    const result = await window.electronAPI.openFile();
    if (!result) return null;
    return { name: result.name, content: result.content, diskPath: result.path };
  }

  if (typeof window !== 'undefined' && 'showOpenFilePicker' in window) {
    try {
      const picker = window.showOpenFilePicker as (opts?: unknown) => Promise<FileSystemFileHandle[]>;
      const [handle] = await picker({
        multiple: false,
        excludeAcceptAllOption: false,
        types: [
          {
            description: 'Hujjat va matn fayllari',
            accept: {
              'text/plain': UNIVERSAL_FILE_EXTENSIONS.map((ext) => `.${ext}`),
            },
          },
        ],
      });
      if (!handle) return null;
      const file = await handle.getFile();
      const content = await file.text();
      return { name: file.name, content, handle };
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return null;
      throw err;
    }
  }

  return null;
}

export async function openDiskFolder(): Promise<
  Array<{ name: string; content: string; diskPath?: string; handle?: FileSystemFileHandle }>
> {
  if (window.electronAPI?.openFolder) {
    const res = await window.electronAPI.openFolder();
    if (!res) return [];
    return res.files.map((f) => ({ name: f.name, content: f.content, diskPath: f.path }));
  }

  if (typeof window !== 'undefined' && 'showDirectoryPicker' in window) {
    try {
      const picker = window.showDirectoryPicker as () => Promise<FileSystemDirectoryHandle>;
      const dirHandle = await picker();
      const collected: Array<{
        name: string;
        content: string;
        handle: FileSystemFileHandle;
      }> = [];

      const allowedRegex = new RegExp(`\\.(${UNIVERSAL_FILE_EXTENSIONS.join('|')})$`, 'i');
      for await (const [, entry] of (dirHandle as unknown as AsyncIterable<[string, FileSystemHandle]>)) {
        if (entry.kind === 'file' && allowedRegex.test(entry.name)) {
          const fileHandle = entry as FileSystemFileHandle;
          const file = await fileHandle.getFile();
          const content = await file.text();
          collected.push({ name: file.name, content, handle: fileHandle });
        }
      }
      return collected;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return [];
      throw err;
    }
  }

  return [];
}

export function attachDiskHandle(docId: string, handle: FileSystemFileHandle): void {
  diskHandles.set(docId, handle);
}

export function releaseDiskHandle(docId: string): void {
  diskHandles.delete(docId);
}

export async function saveDocToDisk(
  doc: MarkdownDoc,
  forceSaveAs = false
): Promise<{ savedToDisk: boolean; name: string; diskPath?: string; hasHandle?: boolean }> {
  const filename = normalizeFilename(doc.name, 'md');
  const ext = getFileExtension(filename) || 'md';

  if (window.electronAPI) {
    const res = forceSaveAs
      ? await window.electronAPI.saveFileAs({ defaultName: filename, content: doc.content })
      : await window.electronAPI.saveFile({
          path: doc.diskPath,
          defaultName: filename,
          content: doc.content,
        });
    if (!res) return { savedToDisk: false, name: doc.name };
    return { savedToDisk: true, name: res.name, diskPath: res.path };
  }

  const existingHandle = !forceSaveAs ? diskHandles.get(doc.id) : undefined;
  if (existingHandle) {
    const writable = await existingHandle.createWritable();
    await writable.write(doc.content);
    await writable.close();
    return { savedToDisk: true, name: existingHandle.name, hasHandle: true };
  }

  if (typeof window !== 'undefined' && 'showSaveFilePicker' in window) {
    try {
      const savePicker = window.showSaveFilePicker as (opts?: unknown) => Promise<FileSystemFileHandle>;
      const handle = await savePicker({
        suggestedName: filename,
        excludeAcceptAllOption: false,
        types: [
          {
            description: `${ext.toUpperCase()} fayl`,
            accept: { 'text/plain': [`.${ext}`] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(doc.content);
      await writable.close();
      diskHandles.set(doc.id, handle);
      return { savedToDisk: true, name: handle.name, hasHandle: true };
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return { savedToDisk: false, name: doc.name };
      }
    }
  }

  downloadTextFile(filename, doc.content, 'text/plain;charset=utf-8');
  return { savedToDisk: true, name: filename };
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportDocumentHtml(doc: MarkdownDoc, renderedHtml: string): void {
  const base = doc.name.replace(/\.[^.]+$/, '');
  const htmlDoc = buildHtmlExport(base, renderedHtml);
  downloadTextFile(`${base}.html`, htmlDoc, 'text/html;charset=utf-8');
}

export function exportDocumentWord(doc: MarkdownDoc, renderedHtml: string): void {
  const base = doc.name.replace(/\.[^.]+$/, '');
  const wordDoc = buildWordDocExport(base, renderedHtml);
  downloadTextFile(`${base}.doc`, wordDoc, 'application/msword;charset=utf-8');
}
