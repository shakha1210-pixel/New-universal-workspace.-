import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bold,
  Braces,
  CheckSquare,
  Code,
  Columns2,
  Eye,
  FileCode2,
  FileText,
  Heading1,
  Heading2,
  Heading3,
  History,
  ImagePlus,
  Info,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  PenLine,
  Presentation,
  Quote,
  Redo2,
  Search,
  Strikethrough,
  Table,
  Type,
  Undo2,
  Workflow,
} from 'lucide-react';
import type { FileKind, FormatAction, PreviewLayout, ProseFont, ViewMode } from '../types/markdown';

interface ToolbarProps {
  fileKind: FileKind;
  onFormat: (action: FormatAction) => void;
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
  onToggleProseFont: () => void;
  previewLayout: PreviewLayout;
  onTogglePreviewLayout: () => void;
  showFindBar: boolean;
  onToggleFindBar: () => void;
  onOpenPresentation: () => void;
  onOpenHistory: () => void;
}

interface FormatButton {
  action: FormatAction;
  label: string;
  icon: typeof Bold;
}

const FORMAT_GROUPS: FormatButton[][] = [
  [
    { action: 'h1', label: 'Sarlavha 1', icon: Heading1 },
    { action: 'h2', label: 'Sarlavha 2', icon: Heading2 },
    { action: 'h3', label: 'Sarlavha 3', icon: Heading3 },
  ],
  [
    { action: 'bold', label: 'Qalin matn (Ctrl+B)', icon: Bold },
    { action: 'italic', label: 'Kursiv matn (Ctrl+I)', icon: Italic },
    { action: 'strike', label: 'Chizilgan matn', icon: Strikethrough },
    { action: 'code', label: 'Qator ichidagi kod', icon: Code },
  ],
  [
    { action: 'ul', label: "Belgili ro'yxat", icon: List },
    { action: 'ol', label: "Raqamli ro'yxat", icon: ListOrdered },
    { action: 'task', label: "Vazifa ro'yxati", icon: CheckSquare },
    { action: 'quote', label: 'Iqtibos', icon: Quote },
  ],
  [
    { action: 'callout-note', label: 'Eslatma bloki', icon: Info },
    { action: 'callout-warning', label: 'Ogohlantirish bloki', icon: AlertTriangle },
    { action: 'mermaid', label: 'Mermaid diagramma', icon: Workflow },
  ],
  [
    { action: 'link', label: 'Havola qo‘shish', icon: LinkIcon },
    { action: 'codeblock', label: 'Kod bloki', icon: FileCode2 },
    { action: 'hr', label: 'Slayd / Ajratuvchi chiziq', icon: Minus },
  ],
];

export function Toolbar({
  fileKind,
  onFormat,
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
  onToggleProseFont,
  previewLayout,
  onTogglePreviewLayout,
  showFindBar,
  onToggleFindBar,
  onOpenPresentation,
  onOpenHistory,
}: ToolbarProps) {
  const [showTablePicker, setShowTablePicker] = useState(false);
  const [pickerPos, setPickerPos] = useState<{ top: number; left: number }>({ top: 90, left: 320 });
  const [hoverGrid, setHoverGrid] = useState({ rows: 2, cols: 3 });
  const tablePickerRef = useRef<HTMLDivElement>(null);
  const tableButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (tablePickerRef.current && !tablePickerRef.current.contains(e.target as Node)) {
        setShowTablePicker(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const toggleTablePicker = () => {
    if (!showTablePicker && tableButtonRef.current) {
      const rect = tableButtonRef.current.getBoundingClientRect();
      setPickerPos({
        top: rect.bottom + 6,
        left: Math.min(rect.left, window.innerWidth - 180),
      });
    }
    setShowTablePicker((prev) => !prev);
  };

  const isEditorDisabled = viewMode === 'preview';

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 py-1.5 dark:border-[#30363D] dark:bg-[#0D1117]">
      <div
        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto"
        role="toolbar"
        aria-label="Hujjat formatlash tugmalari"
      >
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo || isEditorDisabled}
            aria-label="Bekor qilish (Ctrl+Z)"
            title="Bekor qilish (Ctrl+Z)"
            className="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100"
          >
            <Undo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo || isEditorDisabled}
            aria-label="Qaytarish (Ctrl+Y)"
            title="Qaytarish (Ctrl+Y)"
            className="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100"
          >
            <Redo2 className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-[#30363D]" aria-hidden="true" />
        </div>

        {FORMAT_GROUPS.map((group, groupIndex) => (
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
                  className="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </button>
              );
            })}
            <span className="mx-1 h-4 w-px bg-neutral-200 dark:bg-[#30363D]" aria-hidden="true" />
          </div>
        ))}

        <div className="relative flex shrink-0 items-center gap-0.5" ref={tablePickerRef}>
          <button
            ref={tableButtonRef}
            type="button"
            onClick={toggleTablePicker}
            disabled={isEditorDisabled}
            aria-label="Jadval qo‘shish"
            aria-expanded={showTablePicker}
            title="O‘lcham tanlab jadval qo‘shish"
            className="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100"
          >
            <Table className="h-4 w-4" aria-hidden="true" />
          </button>

          {showTablePicker && (
            <div
              style={{ top: pickerPos.top, left: pickerPos.left }}
              className="fixed z-50 rounded-lg border border-neutral-200 bg-white p-3 shadow-xl dark:border-[#30363D] dark:bg-[#161B22]"
            >
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-neutral-700 tabular-nums dark:text-neutral-200">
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
                          setShowTablePicker(false);
                        }}
                        className={`h-4 w-4 rounded-xs border transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-500/80'
                            : 'border-neutral-300 bg-neutral-100 dark:border-[#30363D] dark:bg-[#0D1117]'
                        }`}
                      />
                    );
                  })
                )}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onInsertImage}
            disabled={isEditorDisabled}
            aria-label="Rasm qo‘shish"
            title="Kompyuterdan rasm qo‘shish"
            className="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100"
          >
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
          </button>

          {fileKind === 'json' && (
            <button
              type="button"
              onClick={onFormatJson}
              disabled={isEditorDisabled}
              aria-label="JSON formatlash"
              title="JSON kodini chiroyli formatlash"
              className="ml-1 flex items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs font-medium text-neutral-700 whitespace-nowrap hover:bg-neutral-100 dark:border-[#30363D] dark:bg-[#21262D] dark:text-neutral-200"
            >
              <Braces className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Formatlash</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleFindBar}
          aria-label="Qidirish va almashtirish (Ctrl+F)"
          aria-pressed={showFindBar}
          title="Qidirish va almashtirish (Ctrl+F)"
          className={`flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
            showFindBar
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
              : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100'
          }`}
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">Qidirish</span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          aria-label="Versiyalar tarixi"
          title="Versiyalar tarixi"
          className="hidden items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-neutral-600 whitespace-nowrap transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100 sm:flex"
        >
          <History className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden xl:inline">Tarix</span>
        </button>

        <button
          type="button"
          onClick={onTogglePreviewLayout}
          aria-pressed={previewLayout === 'a4'}
          aria-label={previewLayout === 'a4' ? 'Oddiy sahifaga qaytish' : 'Word A4 sahifa ko‘rinishi'}
          title="Word A4 sahifa maketi"
          className={`hidden items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap transition-colors md:flex ${
            previewLayout === 'a4'
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
              : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100'
          }`}
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>A4 Sahifa</span>
        </button>

        <button
          type="button"
          onClick={onToggleProseFont}
          aria-label={`Ko'rish shrifti: ${proseFont === 'sans' ? 'Sans-serif' : 'Serif'}`}
          title="O'qish shriftini almashtirish"
          className="hidden items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-neutral-600 whitespace-nowrap transition-colors hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100 lg:flex"
        >
          <Type className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{proseFont === 'sans' ? 'Sans' : 'Serif'}</span>
        </button>

        {fileKind === 'markdown' && (
          <button
            type="button"
            onClick={onOpenPresentation}
            aria-label="Taqdimot rejimi (PowerPoint)"
            title="Slayd-shou taqdimot rejimida ochish"
            className="hidden items-center gap-1 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs font-medium text-neutral-800 whitespace-nowrap transition-colors hover:bg-neutral-100 dark:border-[#30363D] dark:bg-[#21262D] dark:text-neutral-100 dark:hover:bg-[#30363D] sm:flex"
          >
            <Presentation className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <span>Taqdimot</span>
          </button>
        )}

        <div
          className="flex items-center rounded-lg bg-neutral-100 p-0.5 dark:bg-[#161B22]"
          role="group"
          aria-label="Oyna ko'rinishi"
        >
          <button
            type="button"
            onClick={() => onChangeViewMode('editor')}
            aria-pressed={viewMode === 'editor'}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'editor'
                ? 'bg-white text-neutral-900 shadow-xs dark:bg-[#21262D] dark:text-white'
                : viewMode === 'split'
                  ? 'bg-white text-neutral-900 shadow-xs md:bg-transparent md:text-neutral-600 md:shadow-none md:hover:text-neutral-900 dark:bg-[#21262D] dark:text-white dark:md:bg-transparent dark:md:text-neutral-400 dark:md:hover:text-neutral-200'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
            }`}
          >
            <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Muharrir</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('split')}
            aria-pressed={viewMode === 'split'}
            className={`hidden items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors md:flex ${
              viewMode === 'split'
                ? 'bg-white text-neutral-900 shadow-xs dark:bg-[#21262D] dark:text-white'
                : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ikkala oyna</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeViewMode('preview')}
            aria-pressed={viewMode === 'preview'}
            className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
              viewMode === 'preview'
                ? 'bg-white text-neutral-900 shadow-xs dark:bg-[#21262D] dark:text-white'
                : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Ko‘rish</span>
          </button>
        </div>
      </div>
    </div>
  );
}
