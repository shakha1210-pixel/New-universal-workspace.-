import { Check, Copy, MonitorDown, X } from 'lucide-react';
import { useState } from 'react';

interface WindowsExeModalProps {
  isOpen: boolean;
  onClose: () => void;
  isElectron: boolean;
}

const BUILD_COMMANDS = `npm install -D electron electron-builder
npm run build:exe`;

export function WindowsExeModal({ isOpen, onClose, isElectron }: WindowsExeModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(BUILD_COMMANDS);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exe-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-xl border border-neutral-200 bg-white p-6 shadow-xl dark:border-[#30363D] dark:bg-[#161B22]">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
              <MonitorDown className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="exe-modal-title" className="text-base font-semibold text-neutral-900 dark:text-white">
                Kompyuter uchun Windows .EXE dasturi
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {isElectron
                  ? 'Siz hozir ish stoli (Electron) rejimidasiz'
                  : 'Lokal diskka saqlash va mustaqil .EXE yig‘ish qo‘llanmasi'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Oynani yopish"
            className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-[#21262D] dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm text-neutral-700 dark:text-neutral-300">
          <p className="leading-relaxed">
            Brauzerning o‘zida ham <strong>Fayl ochish</strong>, <strong>Papka ochish</strong> va{' '}
            <strong>Saqlash (Ctrl+S)</strong> tugmalari orqali kompyuteringizdagi haqiqiy{' '}
            <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs dark:bg-[#21262D]">.md</code>{' '}
            fayllarga to‘g‘ridan-to‘g‘ri yozishingiz mumkin.
          </p>

          <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3.5 dark:border-[#30363D] dark:bg-[#0D1117]">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-800 dark:text-neutral-200">
                Windows .EXE installer va portable yaratish buyruqlari
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Nusxalandi</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Nusxalash</span>
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-neutral-800 dark:text-neutral-200">
              <code>{BUILD_COMMANDS}</code>
            </pre>
            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
              Loyihada <code className="font-mono">electron/main.cjs</code>,{' '}
              <code className="font-mono">electron/preload.cjs</code> va{' '}
              <code className="font-mono">electron-builder.yml</code> fayllari tayyorlangan. Natija{' '}
              <code className="font-mono">release/</code> papkasida <code className="font-mono">MarkDesk-1.0.0-x64.exe</code>{' '}
              bo‘lib chiqadi.
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-neutral-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
          >
            Tushunarli
          </button>
        </div>
      </div>
    </div>
  );
}
