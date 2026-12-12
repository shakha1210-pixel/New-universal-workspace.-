import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  Download,
  FileCode,
  FilePlus2,
  FileSpreadsheet,
  FolderOpen,
  History,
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
import { TemplatesModal } from './components/TemplatesModal';
import { Toolbar } from './components/Toolbar';
import { WindowsExeModal } from './components/WindowsExeModal';
import type {
  DocSnapshot,
  DocTemplate,
  FormatAction,
  MarkdownDoc,
  PreviewLayout,
  ProseFont,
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
  loadPreviewLayout,
  loadProseFont,
  loadStoredDocs,
  loadTheme,
  loadViewMode,
  openDiskFile,
  openDiskFolder,
  releaseDiskHandle,
  saveActiveDocId,
  saveDocToDisk,
  savePreviewLayout,
  saveProseFont,
  saveStoredDocs,
  saveTheme,
  saveViewMode,
} from './utils/storage';

const MAX_UNDO_HISTORY = 60;
const MAX_SNAPSHOTS = 15;

export default function App() {
  const [docs, setDocs] = useState<MarkdownDoc[]>(() => loadStoredDocs());
  const [activeDocId, setActiveDocId] = useState<string>(() => loadActiveDocId(loadStoredDocs()));
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [viewMode, setViewMode] = useState<ViewMode>(() => loadViewMode());
  const [proseFont, setProseFont] = useState<ProseFont>(() => loadProseFont());
  const [previewLayout, setPreviewLayout] = useState<PreviewLayout>(() => loadPreviewLayout());
  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState(false);
  const [showFindBar, setShowFindBar] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showExeModal, setShowExeModal] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showPresentationModal, setShowPresentationModal] = useState(false);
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
    savePreviewLayout(previewLayout);
  }, [previewLayout]);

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
    if (viewMode === 'preview') setViewMode('split');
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
    if (!activeDoc || viewMode === 'preview') return;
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

  const handleInsertCustomTable = (rows: number, cols: number) => {
    if (!activeDoc || viewMode === 'preview') return;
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
    if (viewMode === 'editor') {
      setViewMode('preview');
      requestAnimationFrame(() => window.print());
    } else {
      window.print();
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-neutral-50 text-neutral-900 dark:bg-[#0D1117] dark:text-[#E6EDF3]">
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

      {/* Top Application Bar */}
      <header className="no-print flex h-13 shrink-0 items-center justify-between gap-4 border-b border-neutral-200 bg-white px-3 dark:border-[#30363D] dark:bg-[#161B22] sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => setIsSidebarOpenMobile(true)}
            aria-label="Fayllar panelini ochish"
            className="rounded-md p-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-white lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          <span className="text-base font-bold tracking-tight text-neutral-900 whitespace-nowrap shrink-0 dark:text-white">
            MarkDesk
          </span>

          {activeDoc && (
            <div className="hidden min-w-0 items-center gap-2 text-xs text-neutral-500 sm:flex dark:text-neutral-400">
              <span aria-hidden="true">/</span>
              <span className="max-w-44 truncate font-medium text-neutral-800 dark:text-neutral-200">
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
            onClick={() => setShowTemplatesModal(true)}
            className="hidden items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-neutral-100 dark:border-[#30363D] dark:bg-[#0D1117] dark:text-neutral-200 dark:hover:bg-[#21262D] md:flex"
          >
            <Sparkles className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>Shablonlar</span>
          </button>

          <button
            type="button"
            onClick={() => setShowExeModal(true)}
            className="hidden items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-neutral-100 dark:border-[#30363D] dark:bg-[#0D1117] dark:text-neutral-200 dark:hover:bg-[#21262D] lg:flex"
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
              className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-neutral-50 disabled:opacity-40 dark:border-[#30363D] dark:bg-[#21262D] dark:text-neutral-200 dark:hover:bg-[#30363D]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Eksport</span>
            </button>

            {showExportMenu && (
              <div
                role="menu"
                aria-label="Eksport variantlari"
                className="absolute right-0 z-50 mt-1.5 w-56 rounded-lg border border-neutral-200 bg-white p-1 shadow-lg dark:border-[#30363D] dark:bg-[#161B22]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDownloadOriginal}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#21262D]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Asl formatda ({activeDoc?.name})</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDownloadWord}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#21262D]"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Microsoft Word (.doc)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleDownloadHtml}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#21262D]"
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
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#21262D]"
                >
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Boshqa nom bilan saqlash</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handlePrint}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#21262D]"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Chop etish / PDF</span>
                </button>

                <div className="my-1 border-t border-neutral-200 dark:border-[#30363D] lg:hidden" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setShowExportMenu(false);
                    setShowTemplatesModal(true);
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#21262D] md:hidden"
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
                      setShowPresentationModal(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#21262D] sm:hidden"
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
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#21262D] sm:hidden"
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
                  className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs text-neutral-700 hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-[#21262D] lg:hidden"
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
            className="rounded-lg border border-neutral-200 bg-white p-1.5 text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-[#30363D] dark:bg-[#21262D] dark:text-neutral-200 dark:hover:bg-[#30363D]"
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
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-blue-700 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Saqlash</span>
          </button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex min-h-0 flex-1 overflow-hidden">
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

        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {!activeDoc ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <h1 className="text-lg font-semibold text-neutral-900 dark:text-white">
                Ochiq hujjat mavjud emas
              </h1>
              <p className="mt-1.5 max-w-md text-sm text-neutral-500 dark:text-neutral-400">
                Yangi hujjat yarating, tayyor shablon tanlang yoki kompyuteringiz xotirasidagi istalgan faylni oching.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCreateDoc}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700"
                >
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  <span>Yangi hujjat</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowTemplatesModal(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-[#30363D] dark:bg-[#21262D] dark:text-neutral-200 dark:hover:bg-[#30363D]"
                >
                  <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>Shablondan boshlash</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenDiskFile}
                  className="flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-[#30363D] dark:bg-[#21262D] dark:text-neutral-200 dark:hover:bg-[#30363D]"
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
                  onToggleProseFont={() =>
                    setProseFont((prev) => (prev === 'sans' ? 'serif' : 'sans'))
                  }
                  previewLayout={previewLayout}
                  onTogglePreviewLayout={() =>
                    setPreviewLayout((prev) => (prev === 'fluid' ? 'a4' : 'fluid'))
                  }
                  showFindBar={showFindBar}
                  onToggleFindBar={() => setShowFindBar((prev) => !prev)}
                  onOpenPresentation={() => setShowPresentationModal(true)}
                  onOpenHistory={() => setShowHistoryModal(true)}
                />
              </div>

              <div className="flex min-h-0 flex-1 overflow-hidden">
                {(viewMode === 'editor' || viewMode === 'split') && (
                  <div
                    className={`no-print flex min-h-0 flex-col ${
                      viewMode === 'split'
                        ? 'w-full border-r border-neutral-200 dark:border-[#30363D] md:w-1/2'
                        : 'w-full'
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
                      previewLayout={previewLayout}
                      theme={theme}
                      previewRef={previewRef}
                      onToggleTask={handleToggleTask}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </main>
      </div>

      {/* Compact Bottom Status Bar */}
      <footer className="no-print flex h-7 shrink-0 items-center justify-between border-t border-neutral-200 bg-neutral-100/80 px-3 text-[11px] text-neutral-600 tabular-nums dark:border-[#30363D] dark:bg-[#161B22] dark:text-neutral-400">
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
            <span className="font-medium text-blue-600 dark:text-blue-400">{statusNotice}</span>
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
