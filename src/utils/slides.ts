export function splitIntoSlides(markdown: string): string[] {
  const lines = (markdown || '').split(/\r?\n/);
  const slides: string[] = [];
  let current: string[] = [];
  let inFence = false;
  let startIdx = 0;

  // Skip leading YAML frontmatter if present
  if (lines[0]?.trim() === '---') {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === '---') {
        startIdx = i + 1;
        break;
      }
    }
  }

  for (let i = startIdx; i < lines.length; i++) {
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
    return [markdown.trim() || '# Bo‘sh slayd'];
  }

  return slides;
}
