import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { parseMarkdown } from '../utils/markdown';
import { splitIntoSlides } from '../utils/slides';

interface PresentationModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string;
}

type SlideTheme = 'light' | 'dark' | 'paper';

export function PresentationModal({ isOpen, onClose, title, content }: PresentationModalProps) {
  const slides = useMemo(() => splitIntoSlides(content), [content]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [slideTheme, setSlideTheme] = useState<SlideTheme>('light');
  const slideContainerRef = useRef<HTMLDivElement>(null);

  const safeIndex = Math.min(slideIndex, Math.max(0, slides.length - 1));
  const currentSlide = slides[safeIndex] ?? '';
  const currentHtml = useMemo(() => parseMarkdown(currentSlide), [currentSlide]);

  useEffect(() => {
    if (!isOpen) return;
    setSlideIndex(0);
  }, [isOpen, content]);

  useEffect(() => {
    if (!isOpen || !currentSlide.includes('```mermaid')) return;
    const container = slideContainerRef.current;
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
          theme: slideTheme === 'dark' ? 'dark' : 'default',
          securityLevel: 'strict',
        });

        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i];
          const encoded = el.getAttribute('data-mermaid-code');
          if (!encoded) continue;
          try {
            const { svg } = await mermaid.render(`slide-mermaid-${Date.now()}-${i}`, decodeURIComponent(encoded));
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
  }, [isOpen, currentHtml, currentSlide, slideTheme]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
        setSlideIndex((prev) => Math.min(slides.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        setSlideIndex((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, slides.length, onClose]);

  if (!isOpen) return null;

  const themeClasses: Record<SlideTheme, string> = {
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
      <div className="flex items-center justify-between border-b border-black/10 px-6 py-3 dark:border-white/10">
        <div className="min-w-0 truncate text-xs font-medium opacity-75">{title}</div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg border border-black/10 p-0.5 text-xs dark:border-white/10">
            <button
              type="button"
              onClick={() => setSlideTheme('light')}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                slideTheme === 'light' ? 'bg-blue-600 text-white' : 'opacity-70 hover:opacity-100'
              }`}
            >
              Oq
            </button>
            <button
              type="button"
              onClick={() => setSlideTheme('paper')}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                slideTheme === 'paper' ? 'bg-blue-600 text-white' : 'opacity-70 hover:opacity-100'
              }`}
            >
              Qog‘oz
            </button>
            <button
              type="button"
              onClick={() => setSlideTheme('dark')}
              className={`rounded-md px-2.5 py-1 transition-colors ${
                slideTheme === 'dark' ? 'bg-blue-600 text-white' : 'opacity-70 hover:opacity-100'
              }`}
            >
              Qora
            </button>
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

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-8 py-10 sm:px-16">
        <div
          ref={slideContainerRef}
          className="md-prose w-full max-w-4xl text-[18px] leading-relaxed"
          dangerouslySetInnerHTML={{ __html: currentHtml }}
        />
      </div>

      <div className="flex items-center justify-between border-t border-black/10 px-6 py-3 dark:border-white/10">
        <span className="text-xs opacity-65">Slaydlar orasida o‘tish: ← va → tugmalari</span>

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
