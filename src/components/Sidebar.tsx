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
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}
      <aside
        aria-label="Hujjatlar va mundarija paneli"
        className={`fixed inset-y-0 left-0 z-40 flex w-72 shrink-0 flex-col border-r border-neutral-200 bg-neutral-100/90 backdrop-blur-sm transition-transform duration-200 dark:border-[#30363D] dark:bg-[#161B22] lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 px-3 py-2.5 dark:border-[#30363D]">
          <div className="flex flex-1 items-center gap-1 rounded-lg bg-neutral-200/70 p-0.5 dark:bg-[#0D1117]">
            <button
              type="button"
              onClick={() => setActiveTab('files')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'files'
                  ? 'bg-white text-neutral-900 shadow-xs dark:bg-[#21262D] dark:text-[#F0F6FC]'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fayllar ({docs.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('outline')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'outline'
                  ? 'bg-white text-neutral-900 shadow-xs dark:bg-[#21262D] dark:text-[#F0F6FC]'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200'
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
            className="ml-2 rounded-md p-1.5 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {activeTab === 'files' ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="space-y-2 border-b border-neutral-200 p-3 dark:border-[#30363D]">
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onCreateDoc}
                  className="flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                >
                  <FilePlus2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Yangi fayl</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenTemplates}
                  className="flex items-center justify-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-2.5 py-1.5 text-xs font-medium text-neutral-800 whitespace-nowrap transition-colors hover:bg-neutral-50 dark:border-[#30363D] dark:bg-[#21262D] dark:text-neutral-100 dark:hover:bg-[#30363D]"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <span>Shablonlar</span>
                </button>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={onOpenDiskFile}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-neutral-200 bg-white/70 px-2 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-white dark:border-[#30363D] dark:bg-[#0D1117] dark:text-neutral-300 dark:hover:bg-[#21262D]"
                >
                  <Upload className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Fayl</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenDiskFolder}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-neutral-200 bg-white/70 px-2 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-white dark:border-[#30363D] dark:bg-[#0D1117] dark:text-neutral-300 dark:hover:bg-[#21262D]"
                >
                  <FolderOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Papka</span>
                </button>
                <button
                  type="button"
                  onClick={onUploadFallback}
                  title="Kompyuterdan fayl yuklash"
                  aria-label="Kompyuterdan fayl yuklash"
                  className="rounded-lg border border-neutral-200 bg-white/70 px-2.5 py-1.5 text-xs font-medium text-neutral-700 whitespace-nowrap transition-colors hover:bg-white dark:border-[#30363D] dark:bg-[#0D1117] dark:text-neutral-300 dark:hover:bg-[#21262D]"
                >
                  Yuklash
                </button>
              </div>

              <div className="relative">
                <label htmlFor="sidebar-file-search" className="sr-only">
                  Fayllardan qidirish
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
                  aria-hidden="true"
                />
                <input
                  id="sidebar-file-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Fayllardan qidirish..."
                  className="w-full rounded-lg border border-neutral-200 bg-white py-1.5 pr-2.5 pl-8 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-blue-500 focus:outline-none dark:border-[#30363D] dark:bg-[#0D1117] dark:text-neutral-100 dark:placeholder:text-neutral-500"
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
                        className={`group rounded-lg transition-colors ${
                          isActive
                            ? 'bg-white shadow-xs ring-1 ring-neutral-200 dark:bg-[#21262D] dark:ring-[#30363D]'
                            : 'hover:bg-neutral-200/60 dark:hover:bg-[#21262D]/60'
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
                              className="min-w-0 flex-1 rounded border border-blue-500 bg-white px-2 py-1 text-xs text-neutral-900 focus:outline-none dark:bg-[#0D1117] dark:text-neutral-100"
                            />
                            <button
                              type="button"
                              aria-label="Nomni saqlash"
                              onClick={() => commitRename(doc.id)}
                              className="rounded p-1 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950"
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
                                      ? 'text-neutral-900 dark:text-white'
                                      : 'text-neutral-700 dark:text-neutral-300'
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
                                className="rounded p-1 text-neutral-500 hover:bg-neutral-200 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#30363D] dark:hover:text-neutral-100"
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
                                  className="rounded p-1 text-neutral-500 hover:bg-red-50 hover:text-red-600 dark:text-neutral-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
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
                        className="flex w-full items-center justify-between gap-2 rounded-md py-1.5 pr-2 text-left text-xs text-neutral-700 transition-colors hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-300 dark:hover:bg-[#21262D] dark:hover:text-white"
                      >
                        <span className="truncate">{item.text}</span>
                        <span className="shrink-0 font-mono text-[10px] text-neutral-400 tabular-nums">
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
