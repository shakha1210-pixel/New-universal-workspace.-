import { useEffect, useMemo, type MouseEvent, type RefObject } from 'react';
import type { PreviewLayout, ProseFont, ProseSize, ThemeMode } from '../types/markdown';
import {
  detectFileKind,
  formatJsonPretty,
  getFileExtension,
  parseCsvToRows,
} from '../utils/fileFormats';
import { parseMarkdown, sanitizeHtml } from '../utils/markdown';

interface PreviewPaneProps {
  docName: string;
  content: string;
  proseFont: ProseFont;
  proseSize: ProseSize;
  previewLayout: PreviewLayout;
  theme: ThemeMode;
  previewRef: RefObject<HTMLDivElement | null>;
  onToggleTask: (taskIndex: number) => void;
}

export function PreviewPane({
  docName,
  content,
  proseFont,
  proseSize,
  previewLayout,
  theme,
  previewRef,
  onToggleTask,
}: PreviewPaneProps) {
  const fileKind = useMemo(() => detectFileKind(docName), [docName]);

  const markdownHtml = useMemo(
    () => (fileKind === 'markdown' ? parseMarkdown(content) : ''),
    [content, fileKind]
  );

  const sanitizedHtml = useMemo(
    () => (fileKind === 'html' ? sanitizeHtml(content) : ''),
    [content, fileKind]
  );

  const csvRows = useMemo(
    () => (fileKind === 'csv' ? parseCsvToRows(content) : []),
    [content, fileKind]
  );

  const jsonCheck = useMemo(
    () => (fileKind === 'json' ? formatJsonPretty(content) : null),
    [content, fileKind]
  );

  useEffect(() => {
    if (fileKind !== 'markdown' || !content.includes('```mermaid')) return;
    const container = previewRef.current;
    if (!container) return;

    const nodes = container.querySelectorAll<HTMLElement>('.md-mermaid[data-mermaid-code]');
    if (nodes.length === 0) return;

    let cancelled = false;
    import('mermaid')
      .then(async (mod) => {
        if (cancelled) return;
        const mermaid = mod.default;
        mermaid.initialize({
          startOnLoad: false,
          theme: theme === 'dark' ? 'dark' : 'default',
          securityLevel: 'strict',
        });

        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          const encoded = el.getAttribute('data-mermaid-code');
          if (!encoded) continue;
          const code = decodeURIComponent(encoded);
          try {
            const renderId = `mermaid-${Date.now()}-${i}`;
            const { svg } = await mermaid.render(renderId, code);
            if (!cancelled) {
              el.innerHTML = svg;
            }
          } catch {
            if (!cancelled) {
              el.textContent = 'Diagramma sintaksisida xatolik mavjud.';
            }
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [markdownHtml, fileKind, content, theme, previewRef]);

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'checkbox') {
      const idxAttr = target.getAttribute('data-task-index');
      if (idxAttr !== null) {
        const idx = Number.parseInt(idxAttr, 10);
        if (!Number.isNaN(idx)) {
          onToggleTask(idx);
        }
      }
    }
  };

  const isA4 = previewLayout === 'a4' && (fileKind === 'markdown' || fileKind === 'text' || fileKind === 'html');
  const fontClass =
    proseFont === 'serif' ? 'font-prose-serif' : proseFont === 'mono' ? 'font-prose-mono' : '';
  const sizeClass =
    proseSize === 'sm' ? 'prose-size-sm' : proseSize === 'lg' ? 'prose-size-lg' : '';

  return (
    <div className="glass-window flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
      <div className="no-print flex items-center justify-between border-b border-black/8 px-4 py-1.5 text-[11px] font-medium text-neutral-600 dark:border-white/10 dark:text-neutral-300">
        <span>Oldindan ko‘rish oynasi</span>
        <span>{isA4 ? 'A4 Sahifa maketi' : 'Oynali ko‘rinish'}</span>
      </div>

      <div
        ref={previewRef}
        data-testid="markdown-preview"
        className="min-h-0 flex-1 overflow-y-auto px-5 py-7 sm:px-9"
      >
        <div className={isA4 ? 'md-a4-sheet' : 'mx-auto max-w-3xl'}>
          {content.trim() === '' ? (
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Oldindan ko‘rish uchun chap oynaga matn kiriting.
            </p>
          ) : fileKind === 'markdown' ? (
            <article
              onClick={handleClick}
              className={`md-prose ${fontClass} ${sizeClass}`}
              dangerouslySetInnerHTML={{ __html: markdownHtml }}
            />
          ) : fileKind === 'csv' ? (
            <div>
              <div className="mb-3 flex items-center justify-between text-xs text-neutral-600 tabular-nums dark:text-neutral-300">
                <span>Jadval ko‘rinishi</span>
                <span>
                  {Math.max(0, csvRows.length - 1)} qator · {csvRows[0]?.length ?? 0} ustun
                </span>
              </div>
              {csvRows.length === 0 ? (
                <p className="text-sm text-neutral-500">Jadval bo‘sh.</p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-black/10 bg-white/50 dark:border-white/12 dark:bg-slate-900/50">
                  <table className="w-full border-collapse text-left text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-black/10 bg-white/60 dark:border-white/12 dark:bg-slate-800/70">
                        {csvRows[0].map((header, idx) => (
                          <th key={idx} className="px-3 py-2 font-semibold text-neutral-900 dark:text-white">
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {csvRows.slice(1).map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="border-b border-black/8 last:border-b-0 hover:bg-white/50 dark:border-white/8 dark:hover:bg-slate-800/40"
                        >
                          {csvRows[0].map((_, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 text-neutral-800 dark:text-neutral-200">
                              {row[cIdx] ?? ''}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : fileKind === 'json' && jsonCheck ? (
            <div>
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-medium text-neutral-700 dark:text-neutral-200">JSON ko‘rinishi</span>
                <span
                  className={
                    jsonCheck.ok
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-red-600 dark:text-red-400'
                  }
                >
                  {jsonCheck.ok ? 'To‘g‘ri JSON sintaksisi' : `Xatolik: ${jsonCheck.error}`}
                </span>
              </div>
              <pre className="overflow-x-auto rounded-xl border border-black/10 bg-white/60 p-4 font-editor text-xs leading-relaxed text-neutral-900 dark:border-white/12 dark:bg-slate-900/60 dark:text-neutral-100">
                <code>{jsonCheck.ok ? jsonCheck.formatted : content}</code>
              </pre>
            </div>
          ) : fileKind === 'html' ? (
            <article
              className={`md-prose ${fontClass} ${sizeClass}`}
              dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
            />
          ) : fileKind === 'text' ? (
            <pre
              className={`whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-900 dark:text-neutral-100 ${
                proseFont === 'serif'
                  ? 'font-prose-serif'
                  : proseFont === 'mono'
                    ? 'font-prose-mono'
                    : 'font-sans'
              }`}
            >
              {content}
            </pre>
          ) : (
            <div>
              <div className="mb-3 text-xs font-medium text-neutral-600 dark:text-neutral-300">
                {(getFileExtension(docName) || 'KOD').toUpperCase()} ko‘rinishi
              </div>
              <pre className="overflow-x-auto rounded-xl border border-black/10 bg-white/60 p-4 font-editor text-xs leading-relaxed text-neutral-900 dark:border-white/12 dark:bg-slate-900/60 dark:text-neutral-100">
                <code>{content}</code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
