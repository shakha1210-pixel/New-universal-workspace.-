export function extractFrontmatter(markdown: string): { frontmatter: string; body: string } {
  const lines = (markdown || '').split(/\r?\n/);
  if (lines[0]?.trim() === '---') {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === '---') {
        return {
          frontmatter: lines.slice(0, i + 1).join('\n'),
          body: lines.slice(i + 1).join('\n'),
        };
      }
    }
  }
  return { frontmatter: '', body: markdown || '' };
}

export function splitIntoSlides(markdown: string): string[] {
  const { body } = extractFrontmatter(markdown);
  const lines = body.split(/\r?\n/);
  const slides: string[] = [];
  let current: string[] = [];
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      current.push(line);
      continue;
    }

    if (!inFence && /^\s*---\s*$/.test(line)) {
      const joined = current.join('\n').trim();
      if (joined) {
        slides.push(joined);
      }
      current = [];
      continue;
    }

    current.push(line);
  }

  const tail = current.join('\n').trim();
  if (tail) {
    slides.push(tail);
  }

  if (slides.length === 0) {
    return [body.trim() || '# Bo‘sh slayd'];
  }

  return slides;
}

export function joinSlides(slides: string[], frontmatter = ''): string {
  const cleanSlides = slides.map((s) => s.trim()).filter((s) => s.length > 0);
  const deckBody = (cleanSlides.length > 0 ? cleanSlides : ['# Bo‘sh slayd']).join('\n\n---\n\n');
  if (frontmatter.trim()) {
    return `${frontmatter.trim()}\n\n${deckBody}\n`;
  }
  return `${deckBody}\n`;
}

export function extractSlideTitle(slideMd: string, index: number): string {
  const lines = (slideMd || '').split(/\r?\n/);
  let inFence = false;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (/^(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence || !line || line.startsWith(':::')) continue;

    const headingMatch = /^#{1,6}\s+(.+?)\s*#*$/.exec(line);
    if (headingMatch) {
      return headingMatch[1].replace(/[*_`=~^]/g, '').trim();
    }

    const stripped = line.replace(/^[-*>|\s]+/, '').replace(/[*_`=~^]/g, '').trim();
    if (stripped) {
      return stripped.length > 44 ? `${stripped.slice(0, 41)}...` : stripped;
    }
  }

  return `Slayd ${index + 1}`;
}

export function addSlideAt(slides: string[], afterIndex: number, templateMd: string): string[] {
  const safeIndex = Math.max(-1, Math.min(slides.length - 1, afterIndex));
  const next = [...slides];
  next.splice(safeIndex + 1, 0, templateMd.trim());
  return next;
}

export function duplicateSlideAt(slides: string[], index: number): string[] {
  if (index < 0 || index >= slides.length) return slides;
  const next = [...slides];
  next.splice(index + 1, 0, slides[index]);
  return next;
}

export function deleteSlideAt(slides: string[], index: number): string[] {
  if (slides.length <= 1 || index < 0 || index >= slides.length) return slides;
  return slides.filter((_, i) => i !== index);
}

export function moveSlide(slides: string[], fromIndex: number, toIndex: number): string[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    fromIndex >= slides.length ||
    toIndex < 0 ||
    toIndex >= slides.length
  ) {
    return slides;
  }
  const next = [...slides];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function updateSlideAt(slides: string[], index: number, nextContent: string): string[] {
  if (index < 0 || index >= slides.length) return slides;
  const next = [...slides];
  next[index] = nextContent;
  return next;
}
