import { useState, type KeyboardEvent } from 'react';
import {
  Check,
  FilePlus2,
  FileText,
  FolderOpen,
  ListTree,
  Pencil,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { HeadingItem, MarkdownDoc } from '../types/markdown';
import { detectFileKind, getFileKindLabel, normalizeFilename } from '../utils/fileFormats';
import { computeStats } from '../utils/markdown';

interface SidebarProps {
  docs: MarkdownDoc[];
  activeDocId: string;
  outline: HeadingItem[];
  onSelectDoc: (id: string) => void;
  onCreateDoc: () => void;
  onOpenTemplates: () => void;
  onRenameDoc: (id: string, nextName: string) => void;
  onDeleteDoc: (id: string) => void;
  onOpenDiskFile: () => void;
  onOpenDiskFolder: () => void;
  onUploadFallback: () => void;
  onSelectHeading: (id: string, line: number) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  docs,
  activeDocId,
  outline,
  onSelectDoc,
  onCreateDoc,
  onOpenTemplates,
  onRenameDoc,
  onDeleteDoc,
  onOpenDiskFile,
  onOpenDiskFolder,
  onUploadFallback,
  onSelectHeading,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'files' | 'outline'>('files');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredDocs = docs.filter((doc) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return doc.name.toLowerCase().includes(q) || doc.content.toLowerCase().includes(q);
  });

  const startRename = (doc: MarkdownDoc) => {
    setEditingId(doc.id);
    setDraftName(doc.name);
    setConfirmDeleteId(null);
  };

  const commitRename = (id: string) => {
    const trimmed = draftName.trim();
    if (trimmed) {
      onRenameDoc(id, normalizeFilename(trimmed, 'md'));
    }
    setEditingId(null);
  };

  const handleRenameKey = (e: KeyboardEvent<HTMLInputElement>, id: string) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      commitRename(id);
    } else if (e.key === 'Escape') {
      setEditingId(null);
    }
  };

  return (
    <>
      {isOpenMobile && (
        <button
          type="button"
          aria-label="Yon panelni yopish"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-black/40 backdrop-blur-xs lg:hidden"
        />
      )}
      <aside
        aria-label="Hujjatlar va mundarija paneli"
        className={`glass-window fixed inset-y-2 left-2 z-40 flex w-72 shrink-0 flex-col overflow-hidden rounded-2xl transition-transform duration-200 lg:static lg:inset-auto lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-[110%]'
        }`}
      >
        <div className="flex items-center justify-between border-b border-black/8 px-3 py-2.5 dark:border-white/10">
          <div className="flex flex-1 items-center gap-1 rounded-xl bg-black/5 p-0.5 dark:bg-white/8">
            <button
              type="button"
              onClick={() => setActiveTab('files')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'files'
                  ? 'bg-white text-neutral-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fayllar ({docs.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('outline')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'outline'
                  ? 'bg-white text-neutral-950 shadow-xs dark:bg-slate-800 dark:text-white'
                  : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-white'
              }`}
            >
              <ListTree className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mundarija ({outline.length})</span>
            </button>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Panelni yopish"
            className="ml-2 rounded-lg p-1.5 text-neutral-600 hover:bg-black/6 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {activeTab === 'files' ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-2 border-b border-black/8 p-3 dark:border-white/10">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onCreateDoc}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <FilePlus2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Yangi fayl</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenTemplates}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-black/10 bg-white/70 px-2.5 py-1.5 text-xs font-medium text-neutral-800 whitespace-nowrap transition-colors hover:bg-white dark:border-white/12 dark:bg-slate-800/70 dark:text-neutral-100 dark:hover:bg-slate-800"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>Shablonlar</span>
                </button>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={onOpenDiskFile}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-black/8 bg-white/55 px-2 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-white/85 dark:border-white/10 dark:bg-slate-900/50 dark:text-neutral-200 dark:hover:bg-slate-800"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Fayl</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDiskFolder}
                  className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-black/8 bg-white/55 px-2 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-white/85 dark:border-white/10 dark:bg-slate-900/50 dark:text-neutral-200 dark:hover:bg-slate-800"
                >
                  <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Papka</span>
                </button>
                <button
                  type="button"
                  onClick={onUploadFallback}
                  title="Kompyuterdan fayl yuklash"
                  aria-label="Kompyuterdan fayl yuklash"
                  className="rounded-xl border border-black/8 bg-white/55 px-2.5 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-white/85 dark:border-white/10 dark:bg-slate-900/50 dark:text-neutral-200 dark:hover:bg-slate-800"
                >
                  Yuklash
                </button>
              </div>

              <div className="relative">
                <label htmlFor="sidebar-file-search" className="sr-only">
                  Fayllardan qidirish
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500"
                  aria-hidden="true"
                />
                <input
                  id="sidebar-file-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Fayllardan qidirish..."
                  className="w-full rounded-xl border border-black/10 bg-white/65 py-1.5 pr-2.5 pl-8 text-xs text-neutral-900 placeholder:text-neutral-500 focus:border-blue-500 focus:outline-none dark:border-white/12 dark:bg-slate-900/60 dark:text-neutral-100 dark:placeholder:text-neutral-400"
                />
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-2">
              {filteredDocs.length === 0 ? (
                <div className="px-3 py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                  {docs.length === 0
                    ? "Hozircha fayllar yo'q. Yangi hujjat yarating."
                    : "Qidiruv bo'yicha fayl topilmadi."}
                </div>
              ) : (
                <ul className="space-y-1" aria-label="Hujjatlar ro'yxati">
                  {filteredDocs.map((doc) => {
                    const isActive = doc.id === activeDocId;
                    const isDirty = doc.content !== doc.savedContent;
                    const stats = computeStats(doc.content);
                    const kindLabel = getFileKindLabel(detectFileKind(doc.name), doc.name);

                    return (
                      <li
                        key={doc.id}
                        className={`group rounded-xl transition-colors ${
                          isActive
                            ? 'bg-white/85 shadow-xs ring-1 ring-black/8 dark:bg-slate-800/85 dark:ring-white/12'
                            : 'hover:bg-white/50 dark:hover:bg-slate-800/45'
                        }`}
                      >
                        {editingId === doc.id ? (
                          <div className="flex items-center gap-1 p-1.5">
                            <input
                              type="text"
                              aria-label="Yangi fayl nomi"
                              value={draftName}
                              onChange={(e) => setDraftName(e.target.value)}
                              onKeyDown={(e) => handleRenameKey(e, doc.id)}
                              autoFocus
                              className="min-w-0 flex-1 rounded-lg border border-blue-500 bg-white px-2 py-1 text-xs text-neutral-900 focus:outline-none dark:bg-slate-900 dark:text-neutral-100"
                            />
                            <button
                              type="button"
                              aria-label="Nomni saqlash"
                              onClick={() => commitRename(doc.id)}
                              className="rounded-lg p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-1 px-2.5 py-2">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectDoc(doc.id);
                                onCloseMobile();
                              }}
                              className="min-w-0 flex-1 text-left focus-visible:outline-none"
                            >
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`truncate text-xs font-medium ${
                                    isActive
                                      ? 'text-neutral-950 dark:text-white'
                                      : 'text-neutral-800 dark:text-neutral-200'
                                  }`}
                                >
                                  {doc.name}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                                <span className="truncate">{kindLabel}</span>
                                <span aria-hidden="true">·</span>
                                <span>{stats.words} so‘z</span>
                                <span aria-hidden="true">·</span>
                                <span>{isDirty ? 'Saqlanmagan' : doc.hasDiskHandle || doc.diskPath ? 'Diskda' : 'Lokal'}</span>
                              </div>
                            </button>

                            <div className="flex shrink-0 items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                              <button
                                type="button"
                                onClick={() => startRename(doc)}
                                aria-label={`Fayl nomini o'zgartirish: ${doc.name}`}
                                title="Nomini o'zgartirish"
                                className="rounded p-1 text-neutral-500 hover:bg-black/6 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-white/10 dark:hover:text-neutral-100"
                              >
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                              </button>
                              {confirmDeleteId === doc.id ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteDoc(doc.id);
                                    setConfirmDeleteId(null);
                                  }}
                                  aria-label={`O'chirishni tasdiqlash: ${doc.name}`}
                                  className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-medium text-white hover:bg-red-700"
                                >
                                  O‘chirish
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(doc.id)}
                                  aria-label={`Faylni o'chirish: ${doc.name}`}
                                  title="O'chirish"
                                  className="rounded p-1 text-neutral-500 hover:bg-red-500/15 hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400"
                                >
                                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {outline.length === 0 ? (
              <div className="px-2 py-8 text-center text-xs text-neutral-500 dark:text-neutral-400">
                Hujjatda sarlavhalar topilmadi. <code className="font-mono"># Sarlavha</code> yozib ko‘ring.
              </div>
            ) : (
              <nav aria-label="Hujjat mundarijasi">
                <ul className="space-y-0.5">
                  {outline.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectHeading(item.id, item.line);
                          onCloseMobile();
                        }}
                        style={{ paddingLeft: `${Math.max(0, item.level - 1) * 12 + 8}px` }}
                        className="flex w-full items-center justify-between gap-2 rounded-lg py-1.5 pr-2 text-left text-xs text-neutral-800 transition-colors hover:bg-white/60 hover:text-neutral-950 dark:text-neutral-200 dark:hover:bg-slate-800/60 dark:hover:text-white"
                      >
                        <span className="truncate">{item.text}</span>
                        <span className="shrink-0 font-mono text-[10px] text-neutral-500 tabular-nums">
                          {item.line}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
