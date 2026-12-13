import { useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { Replace, X } from 'lucide-react';
import { findAndReplace } from '../utils/markdown';

interface EditorPaneProps {
  content: string;
  onChange: (nextContent: string) => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  showFindBar: boolean;
  onCloseFindBar: () => void;
  onCursorChange: (line: number, col: number) => void;
  onTriggerSave: () => void;
  onTriggerFormat: (action: 'bold' | 'italic') => void;
  onOpenFindBar: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

export function EditorPane({
  content,
  onChange,
  textareaRef,
  showFindBar,
  onCloseFindBar,
  onCursorChange,
  onTriggerSave,
  onTriggerFormat,
  onOpenFindBar,
  onUndo,
  onRedo,
}: EditorPaneProps) {
  const gutterRef = useRef<HTMLDivElement>(null);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [replaceFeedback, setReplaceFeedback] = useState('');

  const lineCount = useMemo(() => {
    return content === '' ? 1 : content.split(/\r?\n/).length;
  }, [content]);

  const matchCount = useMemo(() => {
    if (!findQuery) return 0;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = content.match(new RegExp(escaped, 'gi'));
    return matches ? matches.length : 0;
  }, [content, findQuery]);

  const syncScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const updateCursorPosition = () => {
    const el = textareaRef.current;
    if (!el) return;
    const pos = el.selectionStart ?? 0;
    const before = el.value.slice(0, pos);
    const lines = before.split('\n');
    const line = lines.length;
    const col = lines[lines.length - 1].length + 1;
    onCursorChange(line, col);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const isMod = e.ctrlKey || e.metaKey;

    if (isMod && e.key.toLowerCase() === 's') {
      e.preventDefault();
      onTriggerSave();
      return;
    }
    if (isMod && e.key.toLowerCase() === 'z' && !e.shiftKey) {
      e.preventDefault();
      onUndo();
      return;
    }
    if ((isMod && e.key.toLowerCase() === 'y') || (isMod && e.shiftKey && e.key.toLowerCase() === 'z')) {
      e.preventDefault();
      onRedo();
      return;
    }
    if (isMod && e.key.toLowerCase() === 'b') {
      e.preventDefault();
      onTriggerFormat('bold');
      return;
    }
    if (isMod && e.key.toLowerCase() === 'i') {
      e.preventDefault();
      onTriggerFormat('italic');
      return;
    }
    if (isMod && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      onOpenFindBar();
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;

      if (!e.shiftKey) {
        const next = `${content.slice(0, start)}  ${content.slice(end)}`;
        onChange(next);
        requestAnimationFrame(() => {
          el.selectionStart = start + 2;
          el.selectionEnd = start + 2;
        });
      } else {
        const lineStart = content.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
        if (content.slice(lineStart, lineStart + 2) === '  ') {
          const next = `${content.slice(0, lineStart)}${content.slice(lineStart + 2)}`;
          onChange(next);
          requestAnimationFrame(() => {
            const nextPos = Math.max(lineStart, start - 2);
            el.selectionStart = nextPos;
            el.selectionEnd = nextPos;
          });
        }
      }
    }
  };

  const handleReplace = (replaceAll: boolean) => {
    if (!findQuery) return;
    const res = findAndReplace(content, findQuery, replaceQuery, replaceAll, false);
    if (res.count > 0) {
      onChange(res.text);
      setReplaceFeedback(`${res.count} ta natija almashtirildi`);
    } else {
      setReplaceFeedback('Moslik topilmadi');
    }
  };

  return (
    <div className="glass-window flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between border-b border-black/8 px-4 py-1.5 text-[11px] font-medium text-neutral-600 dark:border-white/10 dark:text-neutral-300">
        <span>Muharrir oynasi</span>
        <span className="tabular-nums">{lineCount} qator</span>
      </div>

      {showFindBar && (
        <div className="flex flex-wrap items-center gap-2 border-b border-black/8 bg-white/45 px-3 py-2 dark:border-white/10 dark:bg-slate-900/45">
          <div className="flex items-center gap-1.5">
            <label htmlFor="editor-find-input" className="sr-only">
              Qidiriladigan matn
            </label>
            <input
              id="editor-find-input"
              type="text"
              value={findQuery}
              onChange={(e) => {
                setFindQuery(e.target.value);
                setReplaceFeedback('');
              }}
              placeholder="Qidirish..."
              autoFocus
              className="w-40 rounded-lg border border-black/12 bg-white/75 px-2.5 py-1 text-xs text-neutral-900 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/75 dark:text-neutral-100"
            />
            <span className="min-w-14 text-xs text-neutral-600 tabular-nums dark:text-neutral-300">
              {findQuery ? `${matchCount} ta` : ''}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <label htmlFor="editor-replace-input" className="sr-only">
              Almashtirish matni
            </label>
            <input
              id="editor-replace-input"
              type="text"
              value={replaceQuery}
              onChange={(e) => setReplaceQuery(e.target.value)}
              placeholder="Almashtirish..."
              className="w-40 rounded-lg border border-black/12 bg-white/75 px-2.5 py-1 text-xs text-neutral-900 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-slate-900/75 dark:text-neutral-100"
            />
            <button
              type="button"
              onClick={() => handleReplace(false)}
              disabled={!findQuery || matchCount === 0}
              className="flex items-center gap-1 rounded-lg border border-black/12 bg-white/70 px-2.5 py-1 text-xs font-medium text-neutral-800 whitespace-nowrap transition-colors hover:bg-white disabled:opacity-40 dark:border-white/12 dark:bg-slate-800/70 dark:text-neutral-100"
            >
              <Replace className="h-3 w-3" aria-hidden="true" />
              <span>Bittasini</span>
            </button>
            <button
              type="button"
              onClick={() => handleReplace(true)}
              disabled={!findQuery || matchCount === 0}
              className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-blue-700 disabled:opacity-40"
            >
              Barchasini
            </button>
          </div>

          {replaceFeedback && (
            <span className="text-xs text-neutral-700 dark:text-neutral-200">{replaceFeedback}</span>
          )}

          <button
            type="button"
            onClick={onCloseFindBar}
            aria-label="Qidirish panelini yopish"
            className="ml-auto rounded-lg p-1 text-neutral-600 hover:bg-black/6 hover:text-neutral-950 dark:text-neutral-300 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="hidden w-12 shrink-0 select-none overflow-hidden border-r border-black/6 bg-white/25 py-5 pr-3 text-right font-editor text-[13px] leading-[1.7] text-neutral-500 tabular-nums dark:border-white/8 dark:bg-slate-950/25 dark:text-neutral-500 sm:block"
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>

        <label htmlFor="markdown-editor-textarea" className="sr-only">
          Hujjat matn muharriri
        </label>
        <textarea
          id="markdown-editor-textarea"
          ref={textareaRef}
          value={content}
          onChange={(e) => {
            onChange(e.target.value);
            updateCursorPosition();
          }}
          onScroll={syncScroll}
          onClick={updateCursorPosition}
          onKeyUp={updateCursorPosition}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          placeholder="# Hujjat sarlavhasi&#10;&#10;Matningizni shu yerga yozing..."
          className="font-editor min-h-0 flex-1 resize-none bg-transparent px-5 py-5 text-[14px] leading-[1.7] text-neutral-900 placeholder:text-neutral-500 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
        />
      </div>
    </div>
  );
}
