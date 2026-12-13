import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlignCenter,
  ArrowDown,
  ArrowUp,
  Columns2,
  Copy,
  List,
  Plus,
  Presentation,
  Trash2,
  Workflow,
} from 'lucide-react';
import { SLIDE_LAYOUT_PRESETS } from '../data/slideLayouts';
import type { ProseFont, ProseSize, ThemeMode } from '../types/markdown';
import { parseMarkdown } from '../utils/markdown';
import {
  addSlideAt,
  deleteSlideAt,
  duplicateSlideAt,
  extractFrontmatter,
  extractSlideTitle,
  joinSlides,
  moveSlide,
  splitIntoSlides,
  updateSlideAt,
} from '../utils/slides';

interface SlideStudioPaneProps {
  content: string;
  onChange: (nextContent: string) => void;
  proseFont: ProseFont;
  proseSize: ProseSize;
  theme: ThemeMode;
  onLaunchPresentation: (startSlideIndex: number) => void;
}

export function SlideStudioPane({
  content,
  onChange,
  proseFont,
  proseSize,
  theme,
  onLaunchPresentation,
}: SlideStudioPaneProps) {
  const { frontmatter } = useMemo(() => extractFrontmatter(content), [content]);
  const slides = useMemo(() => splitIntoSlides(content), [content]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showLayoutMenu, setShowLayoutMenu] = useState(false);
  const [menuPos, setMenuPos] = useState({ top: 140, left: 40 });

  const addBtnRef = useRef<HTMLButtonElement>(null);
  const layoutMenuRef = useRef<HTMLDivElement>(null);
  const slidePreviewRef = useRef<HTMLDivElement>(null);

  const safeIndex = Math.min(activeIndex, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIndex] ?? '';
  const currentHtml = useMemo(() => parseMarkdown(currentSlide), [currentSlide]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (
        layoutMenuRef.current &&
        !layoutMenuRef.current.contains(e.target as Node) &&
        addBtnRef.current &&
        !addBtnRef.current.contains(e.target as Node)
      ) {
        setShowLayoutMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!currentSlide.includes('```mermaid')) return;
    const container = slidePreviewRef.current;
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
          try {
            const { svg } = await mermaid.render(
              `studio-mermaid-${Date.now()}-${i}`,
              decodeURIComponent(encoded)
            );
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
  }, [currentHtml, currentSlide, theme]);

  const commitSlides = (nextSlides: string[], nextActiveIndex?: number) => {
    onChange(joinSlides(nextSlides, frontmatter));
    if (typeof nextActiveIndex === 'number') {
      setActiveIndex(Math.max(0, Math.min(nextSlides.length - 1, nextActiveIndex)));
    }
  };

  const handleAddSlideWithPreset = (presetContent: string) => {
    const nextSlides = addSlideAt(slides, safeIndex, presetContent);
    commitSlides(nextSlides, safeIndex + 1);
    setShowLayoutMenu(false);
  };

  const toggleLayoutMenu = () => {
    if (!showLayoutMenu && addBtnRef.current) {
      const rect = addBtnRef.current.getBoundingClientRect();
      setMenuPos({
        top: rect.bottom + 8,
        left: Math.max(12, Math.min(rect.left, window.innerWidth - 300)),
      });
    }
    setShowLayoutMenu((prev) => !prev);
  };

  const fontClass =
    proseFont === 'serif' ? 'font-prose-serif' : proseFont === 'mono' ? 'font-prose-mono' : '';
  const sizeClass =
    proseSize === 'sm' ? 'prose-size-sm' : proseSize === 'lg' ? 'prose-size-lg' : '';

  const appendSlideBlock = (snippet: string) => {
    const trimmed = currentSlide.trim();
    const updated = trimmed ? `${trimmed}\n\n${snippet}` : snippet;
    commitSlides(updateSlideAt(slides, safeIndex, updated));
  };

  return (
    <div
      data-testid="slide-studio"
      className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-hidden lg:flex-row"
    >
      {/* Left Miniature Slide Filmstrip */}
      <section
        aria-label="Slaydlar ro‘yxati"
        className="glass-window flex max-h-56 shrink-0 flex-col overflow-hidden rounded-2xl lg:max-h-none lg:w-60"
      >
        <div className="flex items-center justify-between gap-2 border-b border-black/8 px-3 py-2.5 dark:border-white/10">
          <div className="text-xs font-semibold text-neutral-800 tabular-nums dark:text-neutral-100">
            Slaydlar ({slides.length})
          </div>
          <button
            ref={addBtnRef}
            type="button"
            onClick={toggleLayoutMenu}
            aria-expanded={showLayoutMenu}
            className="flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-blue-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Slayd qo‘shish</span>
          </button>
        </div>

        {showLayoutMenu &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={layoutMenuRef}
              style={{ top: menuPos.top, left: menuPos.left }}
              className="glass-chrome fixed z-50 w-72 rounded-xl p-1.5 shadow-2xl"
            >
              <div className="px-2.5 py-1.5 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                Slayd maketini tanlang
              </div>
              <div className="max-h-72 space-y-1 overflow-y-auto">
                {SLIDE_LAYOUT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleAddSlideWithPreset(preset.content)}
                    className="w-full rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-blue-500/12 dark:hover:bg-white/10"
                  >
                    <div className="text-xs font-semibold text-neutral-900 dark:text-white">
                      {preset.title}
                    </div>
                    <div className="mt-0.5 text-[11px] text-neutral-600 dark:text-neutral-400">
                      {preset.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>,
            document.body
          )}

        <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2.5">
          {slides.map((slideMd, idx) => {
            const isActive = idx === safeIndex;
            const title = extractSlideTitle(slideMd, idx);
            return (
              <div
                key={idx}
                className={`group rounded-xl border p-2 transition-all ${
                  isActive
                    ? 'border-blue-500/70 bg-white/80 shadow-xs dark:border-blue-400/60 dark:bg-slate-800/80'
                    : 'border-black/6 bg-white/35 hover:bg-white/60 dark:border-white/8 dark:bg-slate-900/35 dark:hover:bg-slate-800/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className="w-full text-left focus:outline-none"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-blue-600 tabular-nums dark:text-blue-400">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="truncate text-[10px] text-neutral-500 tabular-nums dark:text-neutral-400">
                      {slideMd.split(/\r?\n/).length} qator
                    </span>
                  </div>
                  <div className="mt-1 truncate text-xs font-medium text-neutral-900 dark:text-neutral-100">
                    {title}
                  </div>
                </button>

                <div className="mt-1.5 flex items-center justify-end gap-0.5 opacity-90 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => commitSlides(moveSlide(slides, idx, idx - 1), idx - 1)}
                    aria-label={`${idx + 1}-slaydni yuqoriga ko‘tarish`}
                    title="Yuqoriga"
                    className="rounded p-1 text-neutral-600 hover:bg-black/6 disabled:opacity-30 dark:text-neutral-300 dark:hover:bg-white/10"
                  >
                    <ArrowUp className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === slides.length - 1}
                    onClick={() => commitSlides(moveSlide(slides, idx, idx + 1), idx + 1)}
                    aria-label={`${idx + 1}-slaydni pastga tushirish`}
                    title="Pastga"
                    className="rounded p-1 text-neutral-600 hover:bg-black/6 disabled:opacity-30 dark:text-neutral-300 dark:hover:bg-white/10"
                  >
                    <ArrowDown className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => commitSlides(duplicateSlideAt(slides, idx), idx + 1)}
                    aria-label={`${idx + 1}-slayddan nusxa olish`}
                    title="Nusxa olish"
                    className="rounded p-1 text-neutral-600 hover:bg-black/6 dark:text-neutral-300 dark:hover:bg-white/10"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={slides.length <= 1}
                    onClick={() =>
                      commitSlides(
                        deleteSlideAt(slides, idx),
                        Math.min(idx, Math.max(0, slides.length - 2))
                      )
                    }
                    aria-label={`${idx + 1}-slaydni o‘chirish`}
                    title="O‘chirish"
                    className="rounded p-1 text-neutral-600 hover:bg-red-500/15 hover:text-red-600 disabled:opacity-30 dark:text-neutral-300 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Active Slide Editor + Live Canvas */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2.5 xl:flex-row">
        <section
          aria-label="Slayd matn muharriri"
          className="glass-window flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 px-3.5 py-2 dark:border-white/10">
            <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-100">
              {safeIndex + 1}-slayd matni
            </span>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  appendSlideBlock(
                    `:::columns\n### Chap ustun\n- Band 1\n:::split\n### O‘ng ustun\n- Band 2\n:::`
                  )
                }
                className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10"
              >
                <Columns2 className="h-3 w-3" aria-hidden="true" />
                <span>2 ustun</span>
              </button>
              <button
                type="button"
                onClick={() => appendSlideBlock(`:::center\n# Markaziy sarlavha\n:::`)}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10"
              >
                <AlignCenter className="h-3 w-3" aria-hidden="true" />
                <span>Markaz</span>
              </button>
              <button
                type="button"
                onClick={() => appendSlideBlock(`- Asosiy band\n- Ikkinchi band`)}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10"
              >
                <List className="h-3 w-3" aria-hidden="true" />
                <span>Ro‘yxat</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  appendSlideBlock(`\`\`\`mermaid\nflowchart LR\n  A[Boshlash] --> B[Natija]\n\`\`\``)
                }
                className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-neutral-700 hover:bg-black/6 dark:text-neutral-200 dark:hover:bg-white/10"
              >
                <Workflow className="h-3 w-3" aria-hidden="true" />
                <span>Sxema</span>
              </button>
            </div>
          </div>

          <label htmlFor="active-slide-textarea" className="sr-only">
            Faol slayd matni
          </label>
          <textarea
            id="active-slide-textarea"
            value={currentSlide}
            onChange={(e) => commitSlides(updateSlideAt(slides, safeIndex, e.target.value))}
            spellCheck={false}
            placeholder="# Slayd sarlavhasi&#10;&#10;- Slayd mazmunini shu yerga yozing"
            className="font-editor min-h-0 flex-1 resize-none bg-transparent p-4 text-[13.5px] leading-relaxed text-neutral-900 placeholder:text-neutral-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </section>

        <section
          aria-label="Jonli slayd ko‘rinishi"
          className="glass-window flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl xl:flex-[1.35]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-black/8 px-3.5 py-2 dark:border-white/10">
            <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-100">
              Slayd ko‘rinishi · {safeIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => onLaunchPresentation(safeIndex)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-blue-700"
            >
              <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Shu slayddan taqdimot</span>
            </button>
          </div>

          <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-5 sm:p-8">
            <div className="w-full max-w-2xl rounded-2xl border border-black/8 bg-white/82 p-6 shadow-md backdrop-blur-md dark:border-white/12 dark:bg-slate-900/78 sm:p-9">
              <article
                ref={slidePreviewRef}
                className={`md-prose ${fontClass} ${sizeClass}`}
                dangerouslySetInnerHTML={{ __html: currentHtml }}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
