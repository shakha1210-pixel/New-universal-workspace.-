import { useEffect, useMemo, type MouseEvent, type RefObject } from 'react';
import type { PreviewLayout, ProseFont, ThemeMode } from '../types/markdown';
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
  previewLayout: PreviewLayout;
  theme: ThemeMode;
  previewRef: RefObject<HTMLDivElement | null>;
  onToggleTask: (taskIndex: number) => void;
}

export function PreviewPane({
  docName,
  content,
  proseFont,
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

  // Dynamically render Mermaid diagrams when present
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
      .catch(() => {
        // ignore dynamic import errors
      });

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

  return (
    <div
      ref={previewRef}
      data-testid="markdown-preview"
      className={`min-h-0 flex-1 overflow-y-auto px-5 py-7 sm:px-9 ${
        isA4
          ? 'bg-neutral-200/70 dark:bg-[#090D12]'
          : 'bg-neutral-50/40 dark:bg-[#0D1117]'
      }`}
    >
      <div className={isA4 ? 'md-a4-sheet' : 'mx-auto max-w-3xl'}>
        {content.trim() === '' ? (
          <p className="text-sm text-neutral-400 dark:text-neutral-500">
            Oldindan ko‘rish uchun chap oynaga matn kiriting.
          </p>
        ) : fileKind === 'markdown' ? (
          <article
            onClick={handleClick}
            className={`md-prose ${proseFont === 'serif' ? 'font-prose-serif' : ''}`}
            dangerouslySetInnerHTML={{ __html: markdownHtml }}
          />
        ) : fileKind === 'csv' ? (
          <div>
            <div className="mb-3 flex items-center justify-between text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
              <span>Jadval ko‘rinishi</span>
              <span>
                {Math.max(0, csvRows.length - 1)} qator · {csvRows[0]?.length ?? 0} ustun
              </span>
            </div>
            {csvRows.length === 0 ? (
              <p className="text-sm text-neutral-500">Jadval bo‘sh.</p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-[#30363D]">
                <table className="w-full border-collapse text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-100 dark:border-[#30363D] dark:bg-[#161B22]">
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
                        className="border-b border-neutral-200 last:border-b-0 hover:bg-neutral-50 dark:border-[#30363D] dark:hover:bg-[#161B22]/70"
                      >
                        {csvRows[0].map((_, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 text-neutral-700 dark:text-neutral-300">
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
              <span className="font-medium text-neutral-700 dark:text-neutral-300">JSON ko‘rinishi</span>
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
            <pre className="overflow-x-auto rounded-lg border border-neutral-200 bg-white p-4 font-editor text-xs leading-relaxed text-neutral-800 dark:border-[#30363D] dark:bg-[#161B22] dark:text-neutral-200">
              <code>{jsonCheck.ok ? jsonCheck.formatted : content}</code>
            </pre>
          </div>
        ) : fileKind === 'html' ? (
          <article
            className={`md-prose ${proseFont === 'serif' ? 'font-prose-serif' : ''}`}
            dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
          />
        ) : fileKind === 'text' ? (
          <pre
            className={`whitespace-pre-wrap text-[15px] leading-relaxed text-neutral-800 dark:text-neutral-200 ${
              proseFont === 'serif' ? 'font-prose-serif' : 'font-sans'
            }`}
          >
            {content}
          </pre>
        ) : (
          <div>
            <div className="mb-3 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {(getFileExtension(docName) || 'KOD').toUpperCase()} ko‘rinishi
            </div>
            <pre className="overflow-x-auto rounded-lg border border-neutral-200 bg-white p-4 font-editor text-xs leading-relaxed text-neutral-800 dark:border-[#30363D] dark:bg-[#161B22] dark:text-neutral-200">
              <code>{content}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
