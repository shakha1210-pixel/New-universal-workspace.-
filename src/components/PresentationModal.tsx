import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, LayoutGrid, X } from 'lucide-react';
import type { ThemeMode } from '../types/markdown';
import { parseMarkdown } from '../utils/markdown';
import { extractSlideTitle, splitIntoSlides } from '../utils/slides';

interface PresentationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string;
  initialSlideIndex?: number;
  appTheme?: ThemeMode;
}

type SlideTheme = 'glass' | 'light' | 'dark' | 'paper';

export function PresentationModal({
  isOpen,
  onClose,
  title,
  content,
  initialSlideIndex = 0,
  appTheme = 'light',
}: PresentationModalProps) {
  const slides = useMemo(() => splitIntoSlides(content), [content]);
  const [slideIndex, setSlideIndex] = useState(initialSlideIndex);
  const [slideTheme, setSlideTheme] = useState<SlideTheme>('glass');
  const [showOverview, setShowOverview] = useState(false);
  const slideContainerRef = useRef<HTMLDivElement>(null);

  const safeIndex = Math.min(slideIndex, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIndex] ?? '';
  const currentHtml = useMemo(() => parseMarkdown(currentSlide), [currentSlide]);
  const progressPct = slides.length > 0 ? ((safeIndex + 1) / slides.length) * 100 : 100;

  useEffect(() => {
    if (!isOpen) return;
    setSlideIndex(Math.max(0, Math.min(slides.length - 1, initialSlideIndex)));
    setShowOverview(false);
  }, [isOpen, initialSlideIndex, slides.length]);

  useEffect(() => {
    if (!isOpen || showOverview || !currentSlide.includes('```mermaid')) return;
    const container = slideContainerRef.current;
    if (!container) return;

    const nodes = container.querySelectorAll<HTMLElement>('.md-mermaid[data-mermaid-code]');
    if (nodes.length === 0) return;

    let cancelled = false;
    import('mermaid')
      .then(async (mod) => {
        if (cancelled) return;
        const mermaid = mod.default;
        const useDarkMermaid =
          slideTheme === 'dark' || (slideTheme === 'glass' && appTheme === 'dark');
        mermaid.initialize({
          startOnLoad: false,
          theme: useDarkMermaid ? 'dark' : 'default',
          securityLevel: 'strict',
        });

        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          const encoded = el.getAttribute('data-mermaid-code');
          if (!encoded) continue;
          try {
            const { svg } = await mermaid.render(
              `slide-mermaid-${Date.now()}-${i}`,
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
  }, [isOpen, showOverview, currentHtml, currentSlide, slideTheme, appTheme]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showOverview) {
          setShowOverview(false);
        } else {
          onClose();
        }
      } else if (e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setShowOverview((prev) => !prev);
      } else if (!showOverview && (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ')) {
        e.preventDefault();
        setSlideIndex((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (!showOverview && (e.key === 'ArrowLeft' || e.key === 'ArrowUp')) {
        e.preventDefault();
        setSlideIndex((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, showOverview, slides.length, onClose]);

  if (!isOpen) return null;

  const isGlass = slideTheme === 'glass';
  const themeClasses: Record<SlideTheme, string> = {
    glass:
      appTheme === 'dark'
        ? 'backdrop-mesh-dark text-slate-100 dark'
        : 'backdrop-mesh-light text-slate-900',
    light: 'bg-white text-neutral-900',
    dark: 'bg-[#0D1117] text-[#E6EDF3] dark',
    paper: 'bg-[#FAF7F0] text-[#1C1917]',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Taqdimot: ${title}`}
      className={`fixed inset-0 z-50 flex flex-col ${themeClasses[slideTheme]}`}
    >
      {/* Top Progress Bar */}
      <div className="h-1 w-full bg-black/8 dark:bg-white/10">
        <div
          className="h-full bg-blue-600 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      <div className="flex items-center justify-between border-b border-black/10 px-6 py-3 backdrop-blur-md dark:border-white/10">
        <div className="min-w-0 truncate text-xs font-medium opacity-80">{title}</div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowOverview((prev) => !prev)}
            aria-pressed={showOverview}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
              showOverview
                ? 'border-blue-600 bg-blue-600 text-white'
                : 'border-black/12 hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Barcha slaydlar (G)</span>
          </button>

          <div className="flex items-center rounded-lg border border-black/12 p-0.5 text-xs dark:border-white/12">
            {(
              [
                { id: 'glass', label: 'Shaffof' },
                { id: 'light', label: 'Oq' },
                { id: 'paper', label: 'Qog‘oz' },
                { id: 'dark', label: 'Qora' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSlideTheme(item.id)}
                className={`rounded-md px-2.5 py-1 transition-colors ${
                  slideTheme === item.id ? 'bg-blue-600 text-white' : 'opacity-75 hover:opacity-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Taqdimotdan chiqish"
            className="flex items-center gap-1 rounded-lg border border-black/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Chiqish</span>
          </button>
        </div>
      </div>

      {showOverview ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-6 sm:p-10">
          <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {slides.map((slideMd, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSlideIndex(idx);
                  setShowOverview(false);
                }}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  idx === safeIndex
                    ? 'border-blue-600 bg-blue-500/15 ring-2 ring-blue-500/40'
                    : 'border-black/10 bg-white/70 hover:bg-white/90 dark:border-white/12 dark:bg-slate-900/70 dark:hover:bg-slate-800/80'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold text-blue-600 tabular-nums dark:text-blue-400">
                  <span>Slayd {idx + 1}</span>
                </div>
                <div className="mt-2 truncate text-sm font-semibold">
                  {extractSlideTitle(slideMd, idx)}
                </div>
                <p className="mt-1.5 line-clamp-3 text-xs opacity-70">{slideMd}</p>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-6 py-8 sm:px-14">
          <div
            className={`w-full max-w-4xl ${
              isGlass
                ? 'glass-window rounded-3xl p-8 sm:p-12'
                : ''
            }`}
          >
            <div
              ref={slideContainerRef}
              className="md-prose w-full text-[18px] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: currentHtml }}
            />
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-black/10 px-6 py-3 backdrop-blur-md dark:border-white/10">
        <span className="text-xs opacity-70">O‘tish: ← va → · Panjara: G</span>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSlideIndex((prev) => Math.max(0, prev - 1))}
            disabled={safeIndex === 0}
            aria-label="Oldingi slayd"
            className="flex items-center gap-1 rounded-lg border border-black/15 px-3 py-1.5 text-xs font-medium disabled:opacity-35 hover:bg-black/5 dark:border-white/15 dark:hover:bg-white/10"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Oldingi</span>
          </button>

          <span className="min-w-16 text-center text-xs font-semibold tabular-nums">
            {safeIndex + 1} / {slides.length}
          </span>

          <button
            type="button"
            onClick={() => setSlideIndex((prev) => Math.min(slides.length - 1, prev + 1))}
            disabled={safeIndex >= slides.length - 1}
            aria-label="Keyingi slayd"
            className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-35 hover:bg-blue-700"
          >
            <span>Keyingi</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
