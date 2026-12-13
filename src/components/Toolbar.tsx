import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  AlignCenter,
  Bold,
  Braces,
  CheckSquare,
  ChevronDown,
  Code,
  Columns2,
  Eye,
  FileCode2,
  FileText,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  History,
  ImagePlus,
  Info,
  Italic,
  LayoutTemplate,
  Layers,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  PenLine,
  Plus,
  Presentation,
  Quote,
  Redo2,
  Search,
  Sparkles,
  Strikethrough,
  Subscript,
  Superscript,
  Table,
  Type,
  Undo2,
  Workflow,
} from 'lucide-react';
import { DOCUMENT_SECTIONS } from '../data/sections';
import type {
  FileKind,
  FormatAction,
  PreviewLayout,
  ProseFont,
  ProseSize,
  ViewMode,
} from '../types/markdown';

interface ToolbarProps {
  fileKind: FileKind;
  onFormat: (action: FormatAction) => void;
  onInsertSection: (snippet: string) => void;
  onInsertCustomTable: (rows: number, cols: number) => void;
  onInsertImage: () => void;
  onFormatJson: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  proseFont: ProseFont;
  onChangeProseFont: (font: ProseFont) => void;
  proseSize: ProseSize;
  onChangeProseSize: (size: ProseSize) => void;
  previewLayout: PreviewLayout;
  onTogglePreviewLayout: () => void;
  showFindBar: boolean;
  onToggleFindBar: () => void;
  onOpenPresentation: () => void;
  onOpenHistory: () => void;
}

type PopoverKind = 'text' | 'sections' | 'insert' | 'table' | null;

interface FormatButton {
  action: FormatAction;
  label: string;
  icon: typeof Bold;
}

const QUICK_GROUPS: FormatButton[][] = [
  [
    { action: 'h1', label: 'Sarlavha 1', icon: Heading1 },
    { action: 'h2', label: 'Sarlavha 2', icon: Heading2 },
    { action: 'h3', label: 'Sarlavha 3', icon: Heading3 },
  ],
  [
    { action: 'bold', label: 'Qalin matn (Ctrl+B)', icon: Bold },
    { action: 'italic', label: 'Kursiv matn (Ctrl+I)', icon: Italic },
    { action: 'strike', label: 'Chizilgan matn', icon: Strikethrough },
    { action: 'highlight', label: 'Matnni ajratish (==matn==)', icon: Highlighter },
  ],
  [
    { action: 'ul', label: "Belgili ro'yxat", icon: List },
    { action: 'ol', label: "Raqamli ro'yxat", icon: ListOrdered },
    { action: 'task', label: "Vazifa ro'yxati", icon: CheckSquare },
    { action: 'quote', label: 'Iqtibos', icon: Quote },
  ],
];

export function Toolbar({
  fileKind,
  onFormat,
  onInsertSection,
  onInsertCustomTable,
  onInsertImage,
  onFormatJson,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  viewMode,
  onChangeViewMode,
  proseFont,
  onChangeProseFont,
  proseSize,
  onChangeProseSize,
  previewLayout,
  onTogglePreviewLayout,
  showFindBar,
  onToggleFindBar,
  onOpenPresentation,
  onOpenHistory,
}: ToolbarProps) {
  const [openPopover, setOpenPopover] = useState<PopoverKind>(null);
  const [popoverPos, setPopoverPos] = useState({ top: 100, left: 240 });
  const [hoverGrid, setHoverGrid] = useState({ rows: 2, cols: 3 });

  const popoverRef = useRef<HTMLDivElement>(null);
  const textBtnRef = useRef<HTMLButtonElement>(null);
  const sectionsBtnRef = useRef<HTMLButtonElement>(null);
  const insertBtnRef = useRef<HTMLButtonElement>(null);
  const tableBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        popoverRef.current?.contains(target) ||
        textBtnRef.current?.contains(target) ||
        sectionsBtnRef.current?.contains(target) ||
        insertBtnRef.current?.contains(target) ||
        tableBtnRef.current?.contains(target)
      ) {
        return;
      }
      setOpenPopover(null);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const togglePopover = (kind: Exclude<PopoverKind, null>, btn: HTMLButtonElement | null, width = 260) => {
    if (openPopover === kind) {
      setOpenPopover(null);
      return;
    }
    if (btn) {
      const rect = btn.getBoundingClientRect();
      setPopoverPos({
        top: rect.bottom + 8,
        left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
      });
    }
    setOpenPopover(kind);
  };

  const isEditorDisabled = viewMode === 'preview' || viewMode === 'slides';

  return (
    <div className="glass-chrome flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-1.5">
      <div
        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
        role="toolbar"
        aria-label="Hujjat formatlash tugmalari"
      >
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo || viewMode === 'preview'}
            aria-label="Bekor qilish (Ctrl+Z)"
            title="Bekor qilish (Ctrl+Z)"
            className="rounded-lg p-1.5 text-neutral-700 transition-colors hover:bg-black/6 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-35 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo || viewMode === 'preview'}
            aria-label="Qaytarish (Ctrl+Y)"
            title="Qaytarish (Ctrl+Y)"
            className="rounded-lg p-1.5 text-neutral-700 transition-colors hover:bg-black/6 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-35 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="mx-1 h-4 w-px bg-black/10 dark:bg-white/12" aria-hidden="true" />
        </div>

        {QUICK_GROUPS.map((group, groupIndex) => (
          <div key={groupIndex} className="flex shrink-0 items-center gap-0.5">
            {group.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.action}
                  type="button"
                  onClick={() => onFormat(item.action)}
                  aria-label={item.label}
                  title={item.label}
                  disabled={isEditorDisabled}
                  className="rounded-lg p-1.5 text-neutral-700 transition-colors hover:bg-black/6 hover:text-neutral-950 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            })}
            <span className="mx-1 h-4 w-px bg-black/10 dark:bg-white/12" aria-hidden="true" />
          </div>
        ))}

        {/* Text Types & Typography Popover */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            ref={textBtnRef}
            type="button"
            onClick={() => togglePopover('text', textBtnRef.current, 272)}
            aria-expanded={openPopover === 'text'}
            aria-label="Matn turlari va shrift sozlamalari"
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              openPopover === 'text'
                ? 'bg-blue-600 text-white'
                : 'text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10'
            }`}
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Matn</span>
            <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
          </button>

          {/* Sections Popover */}
          <button
            ref={sectionsBtnRef}
            type="button"
            disabled={isEditorDisabled}
            onClick={() => togglePopover('sections', sectionsBtnRef.current, 290)}
            aria-expanded={openPopover === 'sections'}
            aria-label="Tayyor bo‘limlar qo‘shish"
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              openPopover === 'sections'
                ? 'bg-blue-600 text-white'
                : 'text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10'
            }`}
          >
            <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Bo‘limlar</span>
            <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
          </button>

          {/* Insert Elements Popover */}
          <button
            ref={insertBtnRef}
            type="button"
            disabled={isEditorDisabled}
            onClick={() => togglePopover('insert', insertBtnRef.current, 250)}
            aria-expanded={openPopover === 'insert'}
            aria-label="Maxsus bloklar qo‘shish"
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              openPopover === 'insert'
                ? 'bg-blue-600 text-white'
                : 'text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10'
            }`}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Qo‘shish</span>
            <ChevronDown className="h-3 w-3 opacity-70" aria-hidden="true" />
          </button>

          {/* Visual 6x6 Table Picker */}
          <button
            ref={tableBtnRef}
            type="button"
            onClick={() => togglePopover('table', tableBtnRef.current, 180)}
            disabled={isEditorDisabled}
            aria-label="Jadval qo‘shish"
            aria-expanded={openPopover === 'table'}
            title="O‘lcham tanlab jadval qo‘shish"
            className={`rounded-lg p-1.5 transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              openPopover === 'table'
                ? 'bg-blue-600 text-white'
                : 'text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10'
            }`}
          >
            <Table className="h-4 w-4" aria-hidden="true" />
          </button>

          {fileKind === 'json' && (
            <button
              type="button"
              onClick={onFormatJson}
              disabled={isEditorDisabled}
              aria-label="JSON formatlash"
              title="JSON kodini chiroyli formatlash"
              className="ml-1 flex items-center gap-1 rounded-lg border border-black/10 bg-white/60 px-2 py-1 text-xs font-medium text-neutral-800 whitespace-nowrap hover:bg-white/90 dark:border-white/12 dark:bg-slate-800/70 dark:text-neutral-100"
            >
              <Braces className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Formatlash</span>
            </button>
          )}
        </div>
      </div>

      {/* Fixed Glass Popover Portal */}
      {openPopover &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: popoverPos.top, left: popoverPos.left }}
            className="glass-chrome fixed z-50 rounded-xl p-2.5 shadow-2xl"
          >
            {openPopover === 'text' && (
              <div className="w-64 space-y-3">
                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                    O‘qish shrifti
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/5 p-0.5 dark:bg-white/8">
                    {(
                      [
                        { id: 'sans', label: 'Sans' },
                        { id: 'serif', label: 'Serif' },
                        { id: 'mono', label: 'Mono' },
                      ] as const
                    ).map((font) => (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() => onChangeProseFont(font.id)}
                        className={`rounded-md py-1 text-xs font-medium transition-colors ${
                          proseFont === font.id
                            ? 'bg-white text-neutral-950 shadow-xs dark:bg-slate-700 dark:text-white'
                            : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-300'
                        }`}
                      >
                        {font.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                    Matn o‘lchami
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/5 p-0.5 dark:bg-white/8">
                    {(
                      [
                        { id: 'sm', label: 'Kichik' },
                        { id: 'md', label: 'O‘rta' },
                        { id: 'lg', label: 'Katta' },
                      ] as const
                    ).map((size) => (
                      <button
                        key={size.id}
                        type="button"
                        onClick={() => onChangeProseSize(size.id)}
                        className={`rounded-md py-1 text-xs font-medium transition-colors ${
                          proseSize === size.id
                            ? 'bg-white text-neutral-950 shadow-xs dark:bg-slate-700 dark:text-white'
                            : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-300'
                        }`}
                      >
                        {size.label}
                      </button>
                    ))}
                  </div>
                </div>

                {!isEditorDisabled && (
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                      Qo‘shimcha matn turlari
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          onFormat('sup');
                          setOpenPopover(null);
                        }}
                        className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                      >
                        <Superscript className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Daraja (x²)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onFormat('sub');
                          setOpenPopover(null);
                        }}
                        className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                      >
                        <Subscript className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Indeks (x₂)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onFormat('align-center');
                          setOpenPopover(null);
                        }}
                        className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                      >
                        <AlignCenter className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Markazga</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onFormat('code');
                          setOpenPopover(null);
                        }}
                        className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                      >
                        <Code className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Ichki kod</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {openPopover === 'sections' && (
              <div className="w-72">
                <div className="px-1.5 pb-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  Tayyor hujjat bo‘limlari
                </div>
                <div className="max-h-72 space-y-1 overflow-y-auto">
                  {DOCUMENT_SECTIONS.map((sec) => (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        onInsertSection(sec.content);
                        setOpenPopover(null);
                      }}
                      className="w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-blue-500/12 dark:hover:bg-white/10"
                    >
                      <div className="text-xs font-semibold text-neutral-900 dark:text-white">
                        {sec.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-neutral-600 dark:text-neutral-400">
                        {sec.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {openPopover === 'insert' && (
              <div className="grid w-60 grid-cols-1 gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onFormat('callout-note');
                    setOpenPopover(null);
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <Info className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>Eslatma bloki ([!NOTE])</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFormat('callout-tip');
                    setOpenPopover(null);
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>Maslahat bloki ([!TIP])</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFormat('callout-warning');
                    setOpenPopover(null);
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span>Ogohlantirish ([!WARNING])</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFormat('mermaid');
                    setOpenPopover(null);
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <Workflow className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mermaid diagramma</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFormat('codeblock');
                    setOpenPopover(null);
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kod bloki</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFormat('link');
                    setOpenPopover(null);
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <LinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Havola qo‘shish</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenPopover(null);
                    onInsertImage();
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Kompyuterdan rasm</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onFormat('hr');
                    setOpenPopover(null);
                  }}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-neutral-800 hover:bg-black/6 dark:text-neutral-100 dark:hover:bg-white/10"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Slayd ajratgich (---)</span>
                </button>
              </div>
            )}

            {openPopover === 'table' && (
              <div className="p-0.5">
                <div className="mb-2 flex items-center justify-between text-xs font-medium text-neutral-800 tabular-nums dark:text-neutral-100">
                  <span>Jadval o‘lchami</span>
                  <span>
                    {hoverGrid.rows} × {hoverGrid.cols}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {Array.from({ length: 6 }, (_, r) =>
                    Array.from({ length: 6 }, (__, c) => {
                      const active = r + 1 <= hoverGrid.rows && c + 1 <= hoverGrid.cols;
                      return (
                        <button
                          key={`${r}-${c}`}
                          type="button"
                          aria-label={`${r + 1} qator, ${c + 1} ustun jadval`}
                          onMouseEnter={() => setHoverGrid({ rows: r + 1, cols: c + 1 })}
                          onClick={() => {
                            onInsertCustomTable(r + 1, c + 1);
                            setOpenPopover(null);
                          }}
                          className={`h-4 w-4 rounded-xs border transition-colors ${
                            active
                              ? 'border-blue-600 bg-blue-500/80'
                              : 'border-black/15 bg-white/50 dark:border-white/15 dark:bg-slate-800/70'
                          }`}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>,
          document.body
        )}

      {/* Right Workspace Actions */}
      <div className="flex w-full shrink-0 items-center justify-between gap-1 sm:w-auto sm:justify-end">
        {viewMode !== 'slides' && (
          <button
            type="button"
            onClick={onToggleFindBar}
            aria-label="Qidirish va almashtirish (Ctrl+F)"
            aria-pressed={showFindBar}
            title="Qidirish va almashtirish (Ctrl+F)"
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              showFindBar
                ? 'bg-blue-600 text-white'
                : 'text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10'
            }`}
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden xl:inline">Qidirish</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenHistory}
          aria-label="Versiyalar tarixi"
          title="Versiyalar tarixi"
          className="hidden items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10 sm:flex"
        >
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">Tarix</span>
        </button>

        {viewMode !== 'slides' && (
          <button
            type="button"
            onClick={onTogglePreviewLayout}
            aria-pressed={previewLayout === 'a4'}
            aria-label={previewLayout === 'a4' ? 'Oddiy sahifaga qaytish' : 'Word A4 sahifa ko‘rinishi'}
            title="Word A4 sahifa maketi"
            className={`hidden items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors md:flex ${
              previewLayout === 'a4'
                ? 'bg-blue-600 text-white'
                : 'text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10'
            }`}
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>A4</span>
          </button>
        )}

        {fileKind === 'markdown' && (
          <button
            type="button"
            onClick={onOpenPresentation}
            aria-label="Taqdimot rejimi (PowerPoint)"
            title="Slayd-shou taqdimot rejimida ochish"
            className="hidden items-center gap-1 rounded-lg border border-black/10 bg-white/60 px-2.5 py-1 text-xs font-medium text-neutral-800 whitespace-nowrap transition-colors hover:bg-white/90 dark:border-white/12 dark:bg-slate-800/70 dark:text-neutral-100 dark:hover:bg-slate-700/80 sm:flex"
          >
            <Presentation className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>Taqdimot</span>
          </button>
        )}

        <div
          className="flex items-center rounded-xl bg-black/5 p-0.5 dark:bg-white/8"
          role="group"
          aria-label="Oyna ko'rinishi"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('editor')}
            aria-pressed={viewMode === 'editor'}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'editor'
                ? 'bg-white text-neutral-950 shadow-xs dark:bg-slate-800 dark:text-white'
                : viewMode === 'split'
                  ? 'bg-white text-neutral-950 shadow-xs md:bg-transparent md:text-neutral-600 md:shadow-none md:hover:text-neutral-950 dark:bg-slate-800 dark:text-white dark:md:bg-transparent dark:md:text-neutral-300 dark:md:hover:text-white'
                  : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muharrir</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('split')}
            aria-pressed={viewMode === 'split'}
            className={`hidden items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors md:flex ${
              viewMode === 'split'
                ? 'bg-white text-neutral-950 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ikkala oyna</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeViewMode('preview')}
            aria-pressed={viewMode === 'preview'}
            className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'preview'
                ? 'bg-white text-neutral-950 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ko‘rish</span>
          </button>

          {fileKind === 'markdown' && (
            <button
              type="button"
              onClick={() => onChangeViewMode('slides')}
              aria-pressed={viewMode === 'slides'}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                viewMode === 'slides'
                  ? 'bg-white text-neutral-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white'
              }`}
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Slaydlar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
