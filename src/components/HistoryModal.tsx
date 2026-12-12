import { useState } from 'react';
import { History, Plus, RotateCcw, X } from 'lucide-react';
import type { DocSnapshot } from '../types/markdown';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  docName: string;
  snapshots: DocSnapshot[];
  onCreateSnapshot: (label: string) => void;
  onRestoreSnapshot: (snapshot: DocSnapshot) => void;
}

export function HistoryModal({
  isOpen,
  onClose,
  docName,
  snapshots,
  onCreateSnapshot,
  onRestoreSnapshot,
}: HistoryModalProps) {
  const [label, setLabel] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const activeSnapshot =
    snapshots.find((s) => s.id === selectedId) ?? snapshots[0] ?? null;

  const formatTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleString('uz-UZ', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-2xl dark:border-[#30363D] dark:bg-[#161B22]">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4 dark:border-[#30363D]">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <div>
              <h2 id="history-modal-title" className="text-base font-semibold text-neutral-900 dark:text-white">
                Versiyalar tarixi — {docName}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Hujjatning saqlangan nuqtalarini ko‘rish va oldingi holatga qaytarish
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tarix oynasini yopish"
            className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-5 py-3 dark:border-[#30363D] dark:bg-[#0D1117]">
          <label htmlFor="snapshot-label-input" className="sr-only">
            Zaxira nusxa nomi
          </label>
          <input
            id="snapshot-label-input"
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Masalan: Yakuniy tahrirdan oldin..."
            className="min-w-48 flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs text-neutral-900 focus:border-blue-500 focus:outline-none dark:border-[#30363D] dark:bg-[#161B22] dark:text-white"
          />
          <button
            type="button"
            onClick={() => {
              onCreateSnapshot(label.trim() || 'Qo‘lda saqlangan versiya');
              setLabel('');
            }}
            className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hozirgi holatni saqlash</span>
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-12">
          <div className="overflow-y-auto border-b border-neutral-200 p-3 md:col-span-5 md:border-r md:border-b-0 dark:border-[#30363D]">
            {snapshots.length === 0 ? (
              <div className="py-10 text-center text-xs text-neutral-500 dark:text-neutral-400">
                Hali saqlangan versiyalar yo‘q. Yuqoridagi tugma orqali nusxa oling.
              </div>
            ) : (
              <ul className="space-y-1.5">
                {snapshots.map((snap) => (
                  <li key={snap.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(snap.id)}
                      className={`w-full rounded-lg border p-2.5 text-left transition-colors ${
                        activeSnapshot?.id === snap.id
                          ? 'border-blue-600 bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                          : 'border-neutral-200 bg-white hover:bg-neutral-50 dark:border-[#30363D] dark:bg-[#0D1117] dark:hover:bg-[#21262D]'
                      }`}
                    >
                      <div className="truncate text-xs font-medium text-neutral-900 dark:text-white">
                        {snap.label}
                      </div>
                      <div className="mt-0.5 text-[11px] text-neutral-500 tabular-nums dark:text-neutral-400">
                        {formatTime(snap.timestamp)} · {snap.content.length} belgi
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex min-h-0 flex-col bg-neutral-50/50 p-4 md:col-span-7 dark:bg-[#0D1117]">
            {activeSnapshot ? (
              <>
                <pre className="min-h-0 flex-1 overflow-auto rounded-lg border border-neutral-200 bg-white p-3.5 font-editor text-xs leading-relaxed text-neutral-800 dark:border-[#30363D] dark:bg-[#161B22] dark:text-neutral-200">
                  <code>{activeSnapshot.content}</code>
                </pre>
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreSnapshot(activeSnapshot);
                      onClose();
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-neutral-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Shu versiyaga qaytarish</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center text-xs text-neutral-400">
                Ko‘rish uchun chap ro‘yxatdan versiya tanlang
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
