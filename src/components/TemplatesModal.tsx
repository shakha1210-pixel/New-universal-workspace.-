import { useState } from 'react';
import { FileCode2, FileText, Presentation, Sparkles, X } from 'lucide-react';
import { DOC_TEMPLATES } from '../data/templates';
import type { DocTemplate, TemplateCategory } from '../types/markdown';

interface TemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTemplate: (template: DocTemplate) => void;
}

const CATEGORIES: Array<{ id: TemplateCategory; label: string }> = [
  { id: 'all', label: 'Barchasi' },
  { id: 'documents', label: 'Hujjatlar (Word)' },
  { id: 'presentations', label: 'Taqdimotlar (PPT)' },
  { id: 'universal', label: 'Universal fayllar' },
];

export function TemplatesModal({ isOpen, onClose, onSelectTemplate }: TemplatesModalProps) {
  const [category, setCategory] = useState<TemplateCategory>('all');
  const [selectedId, setSelectedId] = useState<string>(DOC_TEMPLATES[0].id);

  if (!isOpen) return null;

  const filtered = DOC_TEMPLATES.filter((t) => category === 'all' || t.category === category);
  const selectedTemplate =
    filtered.find((t) => t.id === selectedId) ?? filtered[0] ?? DOC_TEMPLATES[0];

  const renderCategoryIcon = (cat: DocTemplate['category']) => {
    switch (cat) {
      case 'documents':
        return <FileText className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />;
      case 'presentations':
        return <Presentation className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />;
      case 'universal':
        return <FileCode2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="templates-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl dark:border-[#30363D] dark:bg-[#161B22]">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-[#30363D]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <div>
              <h2 id="templates-modal-title" className="text-base font-semibold text-neutral-900 dark:text-white">
                Tayyor shablonlar galereyasi
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Word hujjatlari, PowerPoint slaydlar va universal formatlar uchun boshlang‘ich andozalar
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Shablonlar oynasini yopish"
            className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-neutral-200 bg-neutral-50/70 px-5 py-2.5 dark:border-[#30363D] dark:bg-[#0D1117]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.id);
                const firstMatch = DOC_TEMPLATES.find(
                  (t) => cat.id === 'all' || t.category === cat.id
                );
                if (firstMatch) setSelectedId(firstMatch.id);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                category === cat.id
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                  : 'text-neutral-600 hover:bg-neutral-200/70 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-neutral-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-12">
          <div className="overflow-y-auto border-b border-neutral-200 p-3 md:col-span-5 md:border-r md:border-b-0 dark:border-[#30363D]">
            <ul className="space-y-1.5" aria-label="Shablonlar ro'yxati">
              {filtered.map((tpl) => {
                const isSelected = tpl.id === selectedTemplate.id;
                return (
                  <li key={tpl.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(tpl.id)}
                      className={`w-full rounded-lg border p-3 text-left transition-colors ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                          : 'border-neutral-200 bg-white hover:bg-neutral-50 dark:border-[#30363D] dark:bg-[#0D1117] dark:hover:bg-[#21262D]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          {renderCategoryIcon(tpl.category)}
                          <span className="truncate text-xs font-semibold text-neutral-900 dark:text-white">
                            {tpl.title}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                          {tpl.defaultFilename.split('.').pop()}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                        {tpl.description}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex min-h-0 flex-col bg-neutral-50/50 p-4 md:col-span-7 dark:bg-[#0D1117]">
            <div className="mb-2 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
              <span className="font-mono">{selectedTemplate.defaultFilename}</span>
              <span>{selectedTemplate.isPresentation ? 'Slayd taqdimoti' : 'Hujjat namunasi'}</span>
            </div>
            <pre className="min-h-0 flex-1 overflow-auto rounded-lg border border-neutral-200 bg-white p-4 font-editor text-xs leading-relaxed text-neutral-800 dark:border-[#30363D] dark:bg-[#161B22] dark:text-neutral-200">
              <code>{selectedTemplate.content}</code>
            </pre>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-neutral-200 px-5 py-3 dark:border-[#30363D]">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 dark:border-[#30363D] dark:bg-[#21262D] dark:text-neutral-200 dark:hover:bg-[#30363D]"
          >
            Bekor qilish
          </button>
          <button
            type="button"
            onClick={() => {
              onSelectTemplate(selectedTemplate);
              onClose();
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            Shablondan yaratish
          </button>
        </div>
      </div>
    </div>
  );
}
