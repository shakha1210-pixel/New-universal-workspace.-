import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  FileCode,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  History,
  Layers,
  Menu,
  MonitorDown,
  Moon,
  Presentation,
  Printer,
  Save,
  Sparkles,
  Sun,
} from 'lucide-react';
import { EditorPane } from './components/EditorPane';
import { HistoryModal } from './components/HistoryModal';
import { PresentationModal } from './components/PresentationModal';
import { PreviewPane } from './components/PreviewPane';
import { Sidebar } from './components/Sidebar';
import { SlideStudioPane } from './components/SlideStudioPane';
import { TemplatesModal } from './components/TemplatesModal';
import { Toolbar } from './components/Toolbar';
import { WindowsExeModal } from './components/WindowsExeModal';
import type {
  BackdropStyle,
  DocSnapshot,
  DocTemplate,
  FormatAction,
  MarkdownDoc,
  PreviewLayout,
  ProseFont,
  ProseSize,
  ThemeMode,
  ViewMode,
} from './types/markdown';
import {
  detectFileKind,
  formatJsonPretty,
  getFileKindLabel,
  normalizeFilename,
} from './utils/fileFormats';
import {
  applyFormatting,
  computeStats,
  extractOutline,
  insertMarkdownTable,
  insertSnippet,
  parseMarkdown,
  toggleTaskCheckbox,
} from './utils/markdown';
import {
  attachDiskHandle,
  createDocFromTemplate,
  createNewDoc,
  downloadTextFile,
  exportDocumentHtml,
  exportDocumentWord,
  loadActiveDocId,
  loadBackdropStyle,
  loadPreviewLayout,
  loadProseFont,
  loadProseSize,
  loadStoredDocs,
  loadTheme,
  loadViewMode,
  openDiskFile,
  openDiskFolder,
  releaseDiskHandle,
  saveActiveDocId,
  saveBackdropStyle,
  saveDocToDisk,
  savePreviewLayout,
  saveProseFont,
  saveProseSize,
  saveStoredDocs,
  saveTheme,
  saveViewMode,
} from './utils/storage';

const MAX_UNDO_HISTORY = 60;
const MAX_SNAPSHOTS = 15;

const LIGHT_WALLPAPER = '/src/assets/images/wallpaper_glass_light_1797099561210.jpg';
const DARK_WALLPAPER = '/src/assets/images/wallpaper_glass_dark_1797099561712.jpg';

const BACKDROP_LABELS: Record<BackdropStyle, string> = {
  'glass-image': 'Muzli oyna',
  mesh: 'Rangli tuman',
  transparent: 'Butkul shaffof',
};

export default function App() {
  const [docs, setDocs] = useState<MarkdownDoc[]>(() => loadStoredDocs());
  const [activeDocId, setActiveDocId] = useState<string>(() => loadActiveDocId(loadStoredDocs()));
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [viewMode, setViewMode] = useState<ViewMode>(() => loadViewMode());
  const [proseFont, setProseFont] = useState<ProseFont>(() => loadProseFont());
  const [proseSize, setProseSize] = useState<ProseSize>(() => loadProseSize());
  const [previewLayout, setPreviewLayout] = useState<PreviewLayout>(() => loadPreviewLayout());
  const [backdropStyle, setBackdropStyle] = useState<BackdropStyle>(() => loadBackdropStyle());
  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState(false);
  const [showFindBar, setShowFindBar] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showExeModal, setShowExeModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showPresentationModal, setShowPresentationModal] = useState(false);
  const [presentationStartIndex, setPresentationStartIndex] = useState(0);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [statusNotice, setStatusNotice] = useState<string>('');

  const [undoStacks, setUndoStacks] = useState<Record<string, string[]>>({});
  const [redoStacks, setRedoStacks] = useState<Record<string, string[]>>({});

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const activeDoc = useMemo(
    () => docs.find((d) => d.id === activeDocId) ?? docs[0] ?? null,
    [docs, activeDocId]
  );

  const activeFileKind = useMemo(
    () => (activeDoc ? detectFileKind(activeDoc.name) : 'markdown'),
    [activeDoc]
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveStoredDocs(docs);
  }, [docs]);

  useEffect(() => {
    if (activeDoc?.id) {
      saveActiveDocId(activeDoc.id);
    }
  }, [activeDoc?.id]);

  useEffect(() => {
    saveViewMode(viewMode);
  }, [viewMode]);

  useEffect(() => {
    saveProseFont(proseFont);
  }, [proseFont]);

  useEffect(() => {
    saveProseSize(proseSize);
  }, [proseSize]);

  useEffect(() => {
    savePreviewLayout(previewLayout);
  }, [previewLayout]);

  useEffect(() => {
    saveBackdropStyle(backdropStyle);
  }, [backdropStyle]);

  useEffect(() => {
    if (activeFileKind !== 'markdown' && viewMode === 'slides') {
      setViewMode('split');
    }
  }, [activeFileKind, viewMode]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const showNotice = (message: string) => {
    setStatusNotice(message);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setStatusNotice('');
    }, 3000);
  };

  const outline = useMemo(
    () => (activeDoc && activeFileKind === 'markdown' ? extractOutline(activeDoc.content) : []),
    [activeDoc, activeFileKind]
  );

  const stats = useMemo(
    () =>
      activeDoc
        ? computeStats(activeDoc.content)
        : { words: 0, characters: 0, lines: 0, readingMinutes: 0 },
    [activeDoc]
  );

  const isDirty = activeDoc ? activeDoc.content !== activeDoc.savedContent : false;
  const isElectron = Boolean(window.electronAPI?.isElectron);

  const canUndo = activeDoc ? (undoStacks[activeDoc.id]?.length ?? 0) > 0 : false;
  const canRedo = activeDoc ? (redoStacks[activeDoc.id]?.length ?? 0) > 0 : false;

  const updateActiveContent = (nextContent: string, recordUndo = true) => {
    if (!activeDoc || nextContent === activeDoc.content) return;

    if (recordUndo) {
      const prevContent = activeDoc.content;
      setUndoStacks((prev) => {
        const list = prev[activeDoc.id] ?? [];
        const updated = [...list, prevContent].slice(-MAX_UNDO_HISTORY);
        return { ...prev, [activeDoc.id]: updated };
      });
      setRedoStacks((prev) => ({ ...prev, [activeDoc.id]: [] }));
    }

    setDocs((prev) =>
      prev.map((doc) =>
        doc.id === activeDoc.id ? { ...doc, content: nextContent, updatedAt: Date.now() } : doc
      )
    );
  };

  const handleUndo = () => {
    if (!activeDoc) return;
    const stack = undoStacks[activeDoc.id] ?? [];
    if (stack.length === 0) return;

    const previous = stack[stack.length - 1];
    setUndoStacks((prev) => ({ ...prev, [activeDoc.id]: stack.slice(0, -1) }));
    setRedoStacks((prev) => ({
      ...prev,
      [activeDoc.id]: [...(prev[activeDoc.id] ?? []), activeDoc.content].slice(-MAX_UNDO_HISTORY),
    }));
    setDocs((prev) =>
      prev.map((doc) =>
        doc.id === activeDoc.id ? { ...doc, content: previous, updatedAt: Date.now() } : doc
      )
    );
  };

  const handleRedo = () => {
    if (!activeDoc) return;
    const stack = redoStacks[activeDoc.id] ?? [];
    if (stack.length === 0) return;

    const next = stack[stack.length - 1];
    setRedoStacks((prev) => ({ ...prev, [activeDoc.id]: stack.slice(0, -1) }));
    setUndoStacks((prev) => ({
      ...prev,
      [activeDoc.id]: [...(prev[activeDoc.id] ?? []), activeDoc.content].slice(-MAX_UNDO_HISTORY),
    }));
    setDocs((prev) =>
      prev.map((doc) =>
        doc.id === activeDoc.id ? { ...doc, content: next, updatedAt: Date.now() } : doc
      )
    );
  };

  const handleCreateDoc = () => {
    const nextDoc = createNewDoc(docs);
    setDocs((prev) => [nextDoc, ...prev]);
    setActiveDocId(nextDoc.id);
    if (viewMode === 'preview') setViewMode('split');
    showNotice(`"${nextDoc.name}" yaratildi`);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleCreateFromTemplate = (template: DocTemplate) => {
    const nextDoc = createDocFromTemplate(docs, template);
    setDocs((prev) => [nextDoc, ...prev]);
    setActiveDocId(nextDoc.id);
    if (template.isPresentation) {
      setViewMode('slides');
    } else if (viewMode === 'preview' || viewMode === 'slides') {
      setViewMode('split');
    }
    showNotice(`"${nextDoc.name}" shablondan yaratildi`);
    requestAnimationFrame(() => textareaRef.current?.focus());
  };

  const handleRenameDoc = (id: string, nextName: string) => {
    setDocs((prev) =>
      prev.map((doc) => (doc.id === id ? { ...doc, name: nextName, updatedAt: Date.now() } : doc))
    );
    showNotice(`Nomi "${nextName}" ga o'zgartirildi`);
  };

  const handleDeleteDoc = (id: string) => {
    releaseDiskHandle(id);
    setDocs((prev) => {
      const remaining = prev.filter((doc) => doc.id !== id);
      if (activeDocId === id) {
        setActiveDocId(remaining[0]?.id ?? '');
      }
      return remaining;
    });
    showNotice('Hujjat o‘chirildi');
  };

  const handleSave = async (forceSaveAs = false) => {
    if (!activeDoc) return;
    try {
      const result = await saveDocToDisk(activeDoc, forceSaveAs);
      if (!result.savedToDisk) return;

      setDocs((prev) =>
        prev.map((doc) =>
          doc.id === activeDoc.id
            ? {
                ...doc,
                name: result.name,
                savedContent: doc.content,
                updatedAt: Date.now(),
                diskPath: result.diskPath ?? doc.diskPath,
                hasDiskHandle: result.hasHandle ?? doc.hasDiskHandle,
              }
            : doc
        )
      );
      showNotice(`"${result.name}" diskka va lokal xotiraga saqlandi`);
    } catch {
      setDocs((prev) =>
        prev.map((doc) =>
          doc.id === activeDoc.id
            ? { ...doc, savedContent: doc.content, updatedAt: Date.now() }
            : doc
        )
      );
      showNotice('Lokal xotiraga saqlandi');
    }
  };

  const handleOpenDiskFile = async () => {
    try {
      const picked = await openDiskFile();
      if (!picked) {
        if (!('showOpenFilePicker' in window) && !window.electronAPI) {
          fileInputRef.current?.click();
        }
        return;
      }

      const newId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      if (picked.handle) {
        attachDiskHandle(newId, picked.handle);
      }

      const imported: MarkdownDoc = {
        id: newId,
        name: normalizeFilename(picked.name, 'txt'),
        content: picked.content,
        savedContent: picked.content,
        updatedAt: Date.now(),
        diskPath: picked.diskPath,
        hasDiskHandle: Boolean(picked.handle),
        snapshots: [],
      };

      setDocs((prev) => [imported, ...prev]);
      setActiveDocId(newId);
      showNotice(`"${imported.name}" ochildi`);
    } catch {
      fileInputRef.current?.click();
    }
  };

  const handleOpenDiskFolder = async () => {
    try {
      const files = await openDiskFolder();
      if (files.length === 0) {
        if (!('showDirectoryPicker' in window) && !window.electronAPI) {
          showNotice('Papka tanlash Chrome/Edge yoki .EXE ilovada ishlaydi');
        }
        return;
      }

      const importedDocs: MarkdownDoc[] = files.map((file, index) => {
        const id = `doc-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`;
        if (file.handle) {
          attachDiskHandle(id, file.handle);
        }
        return {
          id,
          name: normalizeFilename(file.name, 'txt'),
          content: file.content,
          savedContent: file.content,
          updatedAt: Date.now(),
          diskPath: file.diskPath,
          hasDiskHandle: Boolean(file.handle),
          snapshots: [],
        };
      });

      setDocs((prev) => [...importedDocs, ...prev]);
      setActiveDocId(importedDocs[0].id);
      showNotice(`${importedDocs.length} ta fayl papkadan yuklandi`);
    } catch {
      showNotice('Papkani ochishda xatolik yuz berdi');
    }
  };

  const handleFileInputUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const imported: MarkdownDoc[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const text = await file.text();
      imported.push({
        id: `doc-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        name: normalizeFilename(file.name, 'txt'),
        content: text,
        savedContent: text,
        updatedAt: Date.now(),
        snapshots: [],
      });
    }

    if (imported.length > 0) {
      setDocs((prev) => [...imported, ...prev]);
      setActiveDocId(imported[0].id);
      showNotice(`${imported.length} ta fayl yuklandi`);
    }
    e.target.value = '';
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeDoc) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      if (!dataUrl) return;
      const el = textareaRef.current;
      const start = el ? el.selectionStart : activeDoc.content.length;
      const end = el ? el.selectionEnd : activeDoc.content.length;
      const snippet = `![${file.name.replace(/\.[^.]+$/, '')}](${dataUrl})\n`;
      const next = `${activeDoc.content.slice(0, start)}${snippet}${activeDoc.content.slice(end)}`;
      updateActiveContent(next);
      showNotice(`"${file.name}" rasm qo‘shildi`);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleFormat = (action: FormatAction) => {
    if (!activeDoc || viewMode === 'preview' || viewMode === 'slides') return;
    const el = textareaRef.current;
    const start = el ? el.selectionStart : activeDoc.content.length;
    const end = el ? el.selectionEnd : activeDoc.content.length;

    const result = applyFormatting(activeDoc.content, start, end, action);
    updateActiveContent(result.text);

    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      textareaRef.current.selectionStart = result.selectionStart;
      textareaRef.current.selectionEnd = result.selectionEnd;
    });
  };

  const handleInsertSection = (snippet: string) => {
    if (!activeDoc || viewMode === 'preview' || viewMode === 'slides') return;
    const el = textareaRef.current;
    const start = el ? el.selectionStart : activeDoc.content.length;
    const end = el ? el.selectionEnd : activeDoc.content.length;

    const result = insertSnippet(activeDoc.content, start, end, snippet);
    updateActiveContent(result.text);
    showNotice('Bo‘lim qo‘shildi');

    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      textareaRef.current.selectionStart = result.selectionStart;
      textareaRef.current.selectionEnd = result.selectionEnd;
    });
  };

  const handleInsertCustomTable = (rows: number, cols: number) => {
    if (!activeDoc || viewMode === 'preview' || viewMode === 'slides') return;
    const el = textareaRef.current;
    const start = el ? el.selectionStart : activeDoc.content.length;
    const end = el ? el.selectionEnd : activeDoc.content.length;

    const result = insertMarkdownTable(activeDoc.content, start, end, rows, cols);
    updateActiveContent(result.text);

    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      textareaRef.current.selectionStart = result.selectionStart;
      textareaRef.current.selectionEnd = result.selectionEnd;
    });
  };

  const handleFormatJson = () => {
    if (!activeDoc) return;
    const res = formatJsonPretty(activeDoc.content);
    if (res.ok) {
      updateActiveContent(res.formatted);
      showNotice('JSON muvaffaqiyatli formatlandi');
    } else {
      showNotice(`JSON xatoligi: ${res.error}`);
    }
  };

  const handleToggleTask = (taskIndex: number) => {
    if (!activeDoc) return;
    const next = toggleTaskCheckbox(activeDoc.content, taskIndex);
    updateActiveContent(next);
  };

  const handleSelectHeading = (id: string, line: number) => {
    const target = previewRef.current?.querySelector(`#${CSS.escape(id)}`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (textareaRef.current && activeDoc) {
      const lines = activeDoc.content.split('\n');
      let offset = 0;
      for (let i = 0; i < Math.min(line - 1, lines.length); i++) {
        offset += lines[i].length + 1;
      }
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(offset, offset);
      setCursorPos({ line, col: 1 });
    }
  };

  const handleCreateSnapshot = (label: string) => {
    if (!activeDoc) return;
    const snapshot: DocSnapshot = {
      id: `snap-${Date.now()}`,
      timestamp: Date.now(),
      label,
      content: activeDoc.content,
    };
    setDocs((prev) =>
      prev.map((doc) =>
        doc.id === activeDoc.id
          ? {
              ...doc,
              snapshots: [snapshot, ...(doc.snapshots ?? [])].slice(0, MAX_SNAPSHOTS),
            }
          : doc
      )
    );
    showNotice('Versiya tarixga saqlandi');
  };

  const handleRestoreSnapshot = (snapshot: DocSnapshot) => {
    updateActiveContent(snapshot.content);
    showNotice(`"${snapshot.label}" versiyasi tiklandi`);
  };

  const renderForExport = () => {
    if (!activeDoc) return '';
    if (activeFileKind === 'markdown') {
      return parseMarkdown(activeDoc.content);
    }
    if (activeFileKind === 'html') {
      return activeDoc.content;
    }
    return `<pre>${activeDoc.content.replace(/[<>&]/g, (c) => (c === '<' ? '&lt;' : c === '>' ? '&gt;' : '&amp;'))}</pre>`;
  };

  const handleDownloadOriginal = () => {
    if (!activeDoc) return;
    downloadTextFile(
      normalizeFilename(activeDoc.name, 'md'),
      activeDoc.content,
      'text/plain;charset=utf-8'
    );
    setShowExportMenu(false);
    showNotice(`${activeDoc.name} yuklab olindi`);
  };

  const handleDownloadWord = () => {
    if (!activeDoc) return;
    exportDocumentWord(activeDoc, renderForExport());
    setShowExportMenu(false);
    showNotice('Word (.doc) fayl eksport qilindi');
  };

  const handleDownloadHtml = () => {
    if (!activeDoc) return;
    exportDocumentHtml(activeDoc, renderForExport());
    setShowExportMenu(false);
    showNotice('HTML fayl eksport qilindi');
  };

  const handlePrint = () => {
    setShowExportMenu(false);
    if (viewMode === 'editor' || viewMode === 'slides') {
      setViewMode('preview');
      requestAnimationFrame(() => window.print());
    } else {
      window.print();
    }
  };

  const cycleBackdrop = () => {
    const order: BackdropStyle[] = ['glass-image', 'mesh', 'transparent'];
    const next = order[(order.indexOf(backdropStyle) + 1) % order.length];
    setBackdropStyle(next);
    showNotice(`Fon: ${BACKDROP_LABELS[next]}`);
  };

  const stageBgClass =
    backdropStyle === 'transparent'
      ? theme === 'dark'
        ? 'backdrop-clear-dark'
        : 'backdrop-clear-light'
      : theme === 'dark'
        ? 'backdrop-mesh-dark'
        : 'backdrop-mesh-light';

  return (
    <div
      className={`relative flex h-screen flex-col gap-2.5 overflow-hidden p-2 text-neutral-900 sm:p-3 dark:text-slate-100 ${stageBgClass}`}
    >
      {/* Translucent Ambient Desktop Backdrop */}
      {backdropStyle === 'glass-image' && (
        <div className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
          <img
            src={theme === 'dark' ? DARK_WALLPAPER : LIGHT_WALLPAPER}
            alt=""
            referrerPolicy="no-referrer"
            className="h-full w-full scale-105 object-cover opacity-90 blur-xs"
          />
          <div
            className={`absolute inset-0 ${
              theme === 'dark' ? 'bg-slate-950/35' : 'bg-white/20'
            }`}
          />
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={handleFileInputUpload}
        className="hidden"
        aria-hidden="true"
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
        aria-hidden="true"
      />

      {/* Floating Top Application Bar */}
      <header className="glass-chrome no-print relative z-20 flex h-12 shrink-0 items-center justify-between gap-4 rounded-2xl px-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setIsSidebarOpenMobile(true)}
            aria-label="Fayllar panelini ochish"
            className="rounded-lg p-1.5 text-neutral-700 hover:bg-black/6 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <span className="text-base font-bold tracking-tight text-neutral-950 whitespace-nowrap shrink-0 dark:text-white">
            MarkDesk
          </span>

          {activeDoc && (
            <div className="hidden min-w-0 items-center gap-2 text-xs text-neutral-600 sm:flex dark:text-neutral-300">
              <span aria-hidden="true">/</span>
              <span className="max-w-44 truncate font-medium text-neutral-900 dark:text-neutral-100">
                {activeDoc.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                {getFileKindLabel(activeFileKind, activeDoc.name)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                {isDirty ? 'Saqlanmagan' : 'Saqlandi'}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={cycleBackdrop}
            aria-label={`Orqa fon rejimi: ${BACKDROP_LABELS[backdropStyle]}`}
            title="Orqa fon shaffofligini o‘zgartirish"
            className="hidden items-center gap-1.5 rounded-xl border border-black/10 bg-white/55 px-2.5 py-1.5 text-xs font-medium text-neutral-800 whitespace-nowrap transition-colors hover:bg-white/85 dark:border-white/12 dark:bg-slate-800/60 dark:text-neutral-100 dark:hover:bg-slate-800 lg:flex"
          >
            <Layers className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>{BACKDROP_LABELS[backdropStyle]}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowTemplatesModal(true)}
            className="hidden items-center gap-1.5 rounded-xl border border-black/10 bg-white/55 px-2.5 py-1.5 text-xs font-medium text-neutral-800 whitespace-nowrap transition-colors hover:bg-white/85 dark:border-white/12 dark:bg-slate-800/60 dark:text-neutral-100 dark:hover:bg-slate-800 md:flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>Shablonlar</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExeModal(true)}
            className="hidden items-center gap-1.5 rounded-xl border border-black/10 bg-white/55 px-2.5 py-1.5 text-xs font-medium text-neutral-800 whitespace-nowrap transition-colors hover:bg-white/85 dark:border-white/12 dark:bg-slate-800/60 dark:text-neutral-100 dark:hover:bg-slate-800 xl:flex"
          >
            <MonitorDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Windows .EXE</span>
          </button>

          <div className="relative" ref={exportMenuRef}>
            <button
              type="button"
              onClick={() => setShowExportMenu((prev) => !prev)}
              disabled={!activeDoc}
              aria-expanded={showExportMenu}
              aria-haspopup="menu"
              aria-label="Eksport va qo'shimcha amallar"
              className="flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/65 px-2.5 py-1.5 text-xs font-medium text-neutral-800 whitespace-nowrap transition-colors hover:bg-white disabled:opacity-40 dark:border-white/12 dark:bg-slate-800/70 dark:text-neutral-100 dark:hover:bg-slate-800"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Eksport</span>
            </button>

            {showExportMenu && (
              <div
                role="menu"
                aria-label="Eksport variantlari"
                className="glass-chrome absolute right-0 z-50 mt-2 w-60 rounded-xl p-1.5 shadow-2xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDownloadOriginal}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Asl formatda ({activeDoc?.name})</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDownloadWord}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Microsoft Word (.doc)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDownloadHtml}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <FileCode className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>HTML sahifa sifatida</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowExportMenu(false);
                    handleSave(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Boshqa nom bilan saqlash</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handlePrint}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Chop etish / PDF</span>
                </button>

                <div className="my-1 border-t border-black/8 dark:border-white/10 xl:hidden" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowExportMenu(false);
                    cycleBackdrop();
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10 lg:hidden"
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Orqa fon: {BACKDROP_LABELS[backdropStyle]}</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowExportMenu(false);
                    setShowTemplatesModal(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10 md:hidden"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Shablonlar galereyasi</span>
                </button>

                {activeFileKind === 'markdown' && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setShowExportMenu(false);
                      setPresentationStartIndex(0);
                      setShowPresentationModal(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10 sm:hidden"
                  >
                    <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Taqdimot rejimi</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowExportMenu(false);
                    setShowHistoryModal(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10 sm:hidden"
                >
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Versiyalar tarixi</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowExportMenu(false);
                    setShowExeModal(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10 xl:hidden"
                >
                  <MonitorDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Windows .EXE</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            aria-label={theme === 'light' ? "Qorong'i mavzuga o'tish" : "Yorug' mavzuga o'tish"}
            title={theme === 'light' ? "Qorong'i mavzu" : "Yorug' mavzu"}
            className="rounded-xl border border-black/10 bg-white/65 p-1.5 text-neutral-800 transition-colors hover:bg-white dark:border-white/12 dark:bg-slate-800/70 dark:text-neutral-100 dark:hover:bg-slate-800"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => handleSave(false)}
            disabled={!activeDoc}
            className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-blue-700 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saqlash</span>
          </button>
        </div>
      </header>

      {/* Floating Main Workspace */}
      <div className="relative z-10 flex min-h-0 flex-1 gap-2.5 overflow-hidden">
        <div className="no-print flex">
          <Sidebar
            docs={docs}
            activeDocId={activeDoc?.id ?? ''}
            outline={outline}
            onSelectDoc={(id) => setActiveDocId(id)}
            onCreateDoc={handleCreateDoc}
            onOpenTemplates={() => setShowTemplatesModal(true)}
            onRenameDoc={handleRenameDoc}
            onDeleteDoc={handleDeleteDoc}
            onOpenDiskFile={handleOpenDiskFile}
            onOpenDiskFolder={handleOpenDiskFolder}
            onUploadFallback={() => fileInputRef.current?.click()}
            onSelectHeading={handleSelectHeading}
            isOpenMobile={isSidebarOpenMobile}
            onCloseMobile={() => setIsSidebarOpenMobile(false)}
          />
        </div>

        <main className="flex min-w-0 flex-1 flex-col gap-2.5 overflow-hidden">
          {!activeDoc ? (
            <div className="glass-window flex flex-1 flex-col items-center justify-center rounded-2xl p-8 text-center">
              <h1 className="text-lg font-semibold text-neutral-950 dark:text-white">
                Ochiq hujjat mavjud emas
              </h1>
              <p className="mt-1.5 max-w-md text-sm text-neutral-600 dark:text-neutral-300">
                Yangi hujjat yarating, tayyor shablon tanlang yoki kompyuteringiz xotirasidagi istalgan faylni oching.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCreateDoc}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
                >
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  <span>Yangi hujjat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTemplatesModal(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/75 px-4 py-2 text-xs font-medium text-neutral-800 transition-colors hover:bg-white dark:border-white/12 dark:bg-slate-800/75 dark:text-neutral-100"
                >
                  <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>Shablondan boshlash</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenDiskFile}
                  className="flex items-center gap-1.5 rounded-xl border border-black/10 bg-white/75 px-4 py-2 text-xs font-medium text-neutral-800 transition-colors hover:bg-white dark:border-white/12 dark:bg-slate-800/75 dark:text-neutral-100"
                >
                  <FolderOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Kompyuterdan ochish</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="no-print">
                <Toolbar
                  fileKind={activeFileKind}
                  onFormat={handleFormat}
                  onInsertSection={handleInsertSection}
                  onInsertCustomTable={handleInsertCustomTable}
                  onInsertImage={() => imageInputRef.current?.click()}
                  onFormatJson={handleFormatJson}
                  onUndo={handleUndo}
                  onRedo={handleRedo}
                  canUndo={canUndo}
                  canRedo={canRedo}
                  viewMode={viewMode}
                  onChangeViewMode={setViewMode}
                  proseFont={proseFont}
                  onChangeProseFont={setProseFont}
                  proseSize={proseSize}
                  onChangeProseSize={setProseSize}
                  previewLayout={previewLayout}
                  onTogglePreviewLayout={() =>
                    setPreviewLayout((prev) => (prev === 'fluid' ? 'a4' : 'fluid'))
                  }
                  showFindBar={showFindBar}
                  onToggleFindBar={() => setShowFindBar((prev) => !prev)}
                  onOpenPresentation={() => {
                    setPresentationStartIndex(0);
                    setShowPresentationModal(true);
                  }}
                  onOpenHistory={() => setShowHistoryModal(true)}
                />
              </div>

              {viewMode === 'slides' && activeFileKind === 'markdown' ? (
                <SlideStudioPane
                  content={activeDoc.content}
                  onChange={(next) => updateActiveContent(next, true)}
                  proseFont={proseFont}
                  proseSize={proseSize}
                  theme={theme}
                  onLaunchPresentation={(startIndex) => {
                    setPresentationStartIndex(startIndex);
                    setShowPresentationModal(true);
                  }}
                />
              ) : (
                <div className="flex min-h-0 flex-1 gap-2.5 overflow-hidden">
                  {(viewMode === 'editor' || viewMode === 'split') && (
                    <div
                      className={`no-print flex min-h-0 flex-col ${
                        viewMode === 'split' ? 'w-full md:w-1/2' : 'w-full'
                      }`}
                    >
                      <EditorPane
                        content={activeDoc.content}
                        onChange={(next) => updateActiveContent(next, true)}
                        textareaRef={textareaRef}
                        showFindBar={showFindBar}
                        onCloseFindBar={() => setShowFindBar(false)}
                        onCursorChange={(line, col) => setCursorPos({ line, col })}
                        onTriggerSave={() => handleSave(false)}
                        onTriggerFormat={(action) => handleFormat(action)}
                        onOpenFindBar={() => setShowFindBar(true)}
                        onUndo={handleUndo}
                        onRedo={handleRedo}
                      />
                    </div>
                  )}

                  {(viewMode === 'preview' || viewMode === 'split') && (
                    <div
                      className={`flex min-h-0 flex-col ${
                        viewMode === 'split' ? 'hidden w-1/2 md:flex' : 'w-full'
                      }`}
                    >
                      <PreviewPane
                        docName={activeDoc.name}
                        content={activeDoc.content}
                        proseFont={proseFont}
                        proseSize={proseSize}
                        previewLayout={previewLayout}
                        theme={theme}
                        previewRef={previewRef}
                        onToggleTask={handleToggleTask}
                      />
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Floating Compact Bottom Status Bar */}
      <footer className="glass-chrome no-print relative z-10 flex h-8 shrink-0 items-center justify-between rounded-xl px-3.5 text-[11px] text-neutral-700 tabular-nums dark:text-neutral-300">
        <div className="flex items-center gap-2 overflow-hidden">
          <span className="whitespace-nowrap">
            Qator {cursorPos.line}, Ustun {cursorPos.col}
          </span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">{stats.words} so‘z</span>
          <span aria-hidden="true" className="hidden sm:inline">·</span>
          <span className="hidden whitespace-nowrap sm:inline">{stats.characters} belgi</span>
          <span aria-hidden="true" className="hidden md:inline">·</span>
          <span className="hidden whitespace-nowrap md:inline">{stats.lines} qator</span>
          {stats.readingMinutes > 0 && (
            <>
              <span aria-hidden="true" className="hidden md:inline">·</span>
              <span className="hidden whitespace-nowrap md:inline">
                ~{stats.readingMinutes} daq o‘qish
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 whitespace-nowrap">
          {statusNotice ? (
            <span className="font-medium text-blue-700 dark:text-blue-400">{statusNotice}</span>
          ) : (
            <span>
              {isElectron
                ? 'Ish stoli (.EXE)'
                : activeDoc?.hasDiskHandle || activeDoc?.diskPath
                  ? 'Diskka ulangan'
                  : 'Lokal xotira'}
            </span>
          )}
        </div>
      </footer>

      <WindowsExeModal
        isOpen={showExeModal}
        onClose={() => setShowExeModal(false)}
        isElectron={isElectron}
      />

      <TemplatesModal
        isOpen={showTemplatesModal}
        onClose={() => setShowTemplatesModal(false)}
        onSelectTemplate={handleCreateFromTemplate}
      />

      {activeDoc && (
        <>
          <PresentationModal
            isOpen={showPresentationModal}
            onClose={() => setShowPresentationModal(false)}
            title={activeDoc.name}
            content={activeDoc.content}
            initialSlideIndex={presentationStartIndex}
            appTheme={theme}
          />
          <HistoryModal
            isOpen={showHistoryModal}
            onClose={() => setShowHistoryModal(false)}
            docName={activeDoc.name}
            snapshots={activeDoc.snapshots ?? []}
            onCreateSnapshot={handleCreateSnapshot}
            onRestoreSnapshot={handleRestoreSnapshot}
          />
        </>
      )}
    </div>
  );
}
