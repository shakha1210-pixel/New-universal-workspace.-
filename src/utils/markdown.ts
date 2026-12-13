import { Marked } from 'marked';
import DOMPurify from 'dompurify';
import type { EditorStats, FormatAction, HeadingItem } from '../types/markdown';
import { normalizeFilename } from './fileFormats';

export function slugifyHeading(text: string): string {
  const cleaned = text
    .toLowerCase()
    .trim()
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return cleaned || 'section';
}

export function extractOutline(markdown: string): HeadingItem[] {
  const lines = markdown.split(/\r?\n/);
  const headings: HeadingItem[] = [];
  const seen = new Map<string, number>();
  let inFence = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line);
    if (!match) continue;

    const level = match[1].length;
    const rawText = match[2].trim();
    const baseSlug = slugifyHeading(rawText);
    const count = seen.get(baseSlug) ?? 0;
    seen.set(baseSlug, count + 1);
    const id = count === 0 ? baseSlug : `${baseSlug}-${count}`;

    headings.push({
      id,
      level,
      text: rawText.replace(/`([^`]+)`/g, '$1').replace(/==([^=]+)==/g, '$1'),
      line: i + 1,
    });
  }

  return headings;
}

export function sanitizeHtml(html: string): string {
  if (typeof window !== 'undefined' && typeof DOMPurify?.sanitize === 'function') {
    return DOMPurify.sanitize(html, {
      USE_PROFILES: { html: true },
      ADD_ATTR: ['data-task-index', 'data-mermaid-code', 'data-callout'],
    });
  }
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

const CALLOUT_LABELS: Record<string, { type: string; label: string }> = {
  NOTE: { type: 'note', label: 'Eslatma' },
  ESLATMA: { type: 'note', label: 'Eslatma' },
  TIP: { type: 'tip', label: 'Maslahat' },
  MASLAHAT: { type: 'tip', label: 'Maslahat' },
  IMPORTANT: { type: 'important', label: 'Muhim' },
  MUHIM: { type: 'important', label: 'Muhim' },
  WARNING: { type: 'warning', label: 'Ogohlantirish' },
  OGOHLANTIRISH: { type: 'warning', label: 'Ogohlantirish' },
};

function transformCallouts(html: string): string {
  return html.replace(
    /<blockquote>\s*<p>\[!([A-Z]+)\](?:<br\s*\/?>|\s+)([\s\S]*?)<\/p>([\s\S]*?)<\/blockquote>/gi,
    (_full, rawTag: string, firstBody: string, rest: string) => {
      const meta = CALLOUT_LABELS[rawTag.toUpperCase()];
      if (!meta) return _full;
      return `<div class="md-callout md-callout-${meta.type}" data-callout="${meta.type}"><div class="md-callout-title">${meta.label}</div><div class="md-callout-body"><p>${firstBody}</p>${rest}</div></div>`;
    }
  );
}

function preprocessInlineTextDecorations(markdown: string): string {
  const parts = markdown.split(/(```[\s\S]*?```|~~~[\s\S]*?~~~|`[^`\n]+`)/g);
  return parts
    .map((part) => {
      if (!part || part.startsWith('```') || part.startsWith('~~~') || part.startsWith('`')) {
        return part;
      }
      return part
        .replace(/==([^\n=][\s\S]*?[^\n=]|[^\n=])==/g, '<mark>$1</mark>')
        .replace(/\^([^\s^][^^\n]*?)\^/g, '<sup>$1</sup>')
        .replace(/(^|[^~])~([^\s~][^~\n]*?)~(?=$|[^~])/g, '$1<sub>$2</sub>');
    })
    .join('');
}

function parseSingleMarkdownSegment(
  segment: string,
  seen: Map<string, number>,
  taskCounter: { value: number }
): string {
  const marked = new Marked({
    gfm: true,
    breaks: true,
  });

  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const plainText = text.replace(/<[^>]+>/g, '').trim();
        const baseSlug = slugifyHeading(plainText);
        const count = seen.get(baseSlug) ?? 0;
        seen.set(baseSlug, count + 1);
        const id = count === 0 ? baseSlug : `${baseSlug}-${count}`;
        return `<h${depth} id="${id}">${text}</h${depth}>\n`;
      },
      checkbox({ checked }) {
        const idx = taskCounter.value++;
        return `<input type="checkbox" data-task-index="${idx}" ${checked ? 'checked' : ''} /> `;
      },
      code({ text, lang }) {
        if ((lang || '').trim().toLowerCase() === 'mermaid') {
          const encoded = encodeURIComponent(text);
          return `<div class="md-mermaid" data-mermaid-code="${encoded}">Diagramma yuklanmoqda...</div>\n`;
        }
        return false;
      },
    },
  });

  const preprocessed = preprocessInlineTextDecorations(segment || '');
  const rawHtml = marked.parse(preprocessed) as string;
  return transformCallouts(rawHtml);
}

export function parseMarkdown(markdown: string): string {
  const seen = new Map<string, number>();
  const taskCounter = { value: 0 };
  const source = markdown || '';

  // Support :::columns ... :::split ... ::: and :::center ... ::: containers outside fenced code blocks
  const lines = source.split(/\r?\n/);
  const blocks: Array<
    | { type: 'md'; text: string }
    | { type: 'columns'; left: string; right: string }
    | { type: 'center'; text: string }
  > = [];

  let buffer: string[] = [];
  let inFence = false;
  let i = 0;

  const flushBuffer = () => {
    if (buffer.length > 0) {
      blocks.push({ type: 'md', text: buffer.join('\n') });
      buffer = [];
    }
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (/^(```|~~~)/.test(trimmed)) {
      inFence = !inFence;
      buffer.push(line);
      i++;
      continue;
    }

    if (!inFence && trimmed === ':::columns') {
      flushBuffer();
      const leftLines: string[] = [];
      const rightLines: string[] = [];
      let inRight = false;
      let innerFence = false;
      i++;

      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (/^(```|~~~)/.test(curTrim)) {
          innerFence = !innerFence;
        }
        if (!innerFence && curTrim === ':::split') {
          inRight = true;
          i++;
          continue;
        }
        if (!innerFence && curTrim === ':::') {
          i++;
          break;
        }
        if (inRight) {
          rightLines.push(cur);
        } else {
          leftLines.push(cur);
        }
        i++;
      }

      blocks.push({
        type: 'columns',
        left: leftLines.join('\n'),
        right: rightLines.join('\n'),
      });
      continue;
    }

    if (!inFence && trimmed === ':::center') {
      flushBuffer();
      const centerLines: string[] = [];
      let innerFence = false;
      i++;

      while (i < lines.length) {
        const cur = lines[i];
        const curTrim = cur.trim();
        if (/^(```|~~~)/.test(curTrim)) {
          innerFence = !innerFence;
        }
        if (!innerFence && curTrim === ':::') {
          i++;
          break;
        }
        centerLines.push(cur);
        i++;
      }

      blocks.push({ type: 'center', text: centerLines.join('\n') });
      continue;
    }

    buffer.push(line);
    i++;
  }

  flushBuffer();

  const html = blocks
    .map((block) => {
      if (block.type === 'md') {
        return parseSingleMarkdownSegment(block.text, seen, taskCounter);
      }
      if (block.type === 'center') {
        return `<div class="md-align-center">${parseSingleMarkdownSegment(block.text, seen, taskCounter)}</div>`;
      }
      const leftHtml = parseSingleMarkdownSegment(block.left, seen, taskCounter);
      const rightHtml = parseSingleMarkdownSegment(block.right, seen, taskCounter);
      return `<div class="md-columns"><div class="md-col">${leftHtml}</div><div class="md-col">${rightHtml}</div></div>`;
    })
    .join('\n');

  return sanitizeHtml(html);
}

export function toggleTaskCheckbox(markdown: string, targetIndex: number): string {
  const lines = markdown.split(/\r?\n/);
  let current = 0;
  let inFence = false;

  const updated = lines.map((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;

    const match = /^(\s*(?:[-*+]|\d+\.)\s+\[)([ xX])(\]\s+.*)$/.exec(line);
    if (!match) return line;

    if (current === targetIndex) {
      current++;
      const nextMark = match[2].toLowerCase() === 'x' ? ' ' : 'x';
      return `${match[1]}${nextMark}${match[3]}`;
    }
    current++;
    return line;
  });

  return updated.join('\n');
}

export function computeStats(markdown: string): EditorStats {
  const normalized = markdown || '';
  const trimmed = normalized.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const characters = normalized.length;
  const lines = normalized === '' ? 1 : normalized.split(/\r?\n/).length;
  const readingMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));

  return {
    words,
    characters,
    lines,
    readingMinutes,
  };
}

export function insertSnippet(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  snippet: string
): { text: string; selectionStart: number; selectionEnd: number } {
  const before = text.slice(0, selectionStart);
  const after = text.slice(selectionEnd);
  const prefix = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const suffix = after === '' || after.startsWith('\n') ? '' : '\n\n';
  const inserted = `${prefix}${snippet.trim()}${suffix}`;
  const nextText = `${before}${inserted}${after}`;
  const cursor = before.length + inserted.length;
  return { text: nextText, selectionStart: cursor, selectionEnd: cursor };
}

export function insertMarkdownTable(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  rows: number,
  cols: number
): { text: string; selectionStart: number; selectionEnd: number } {
  const safeRows = Math.max(1, Math.min(12, rows));
  const safeCols = Math.max(1, Math.min(10, cols));
  const before = text.slice(0, selectionStart);
  const after = text.slice(selectionEnd);

  const headerCells = Array.from({ length: safeCols }, (_, c) => `Ustun ${c + 1}`);
  const separatorCells = Array.from({ length: safeCols }, () => ':---');
  const bodyRows = Array.from(
    { length: safeRows },
    (_, r) => `| ${Array.from({ length: safeCols }, (__, c) => `Q${r + 1}-U${c + 1}`).join(' | ')} |`
  );

  const tableText =
    `${before.endsWith('\n') || before === '' ? '' : '\n'}` +
    `| ${headerCells.join(' | ')} |\n` +
    `| ${separatorCells.join(' | ')} |\n` +
    `${bodyRows.join('\n')}\n`;

  const nextText = `${before}${tableText}${after}`;
  const cursor = before.length + tableText.length;
  return { text: nextText, selectionStart: cursor, selectionEnd: cursor };
}

export function applyFormatting(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  action: FormatAction
): { text: string; selectionStart: number; selectionEnd: number } {
  const selected = text.slice(selectionStart, selectionEnd);
  const before = text.slice(0, selectionStart);
  const after = text.slice(selectionEnd);

  const wrap = (prefix: string, suffix: string, placeholder: string) => {
    const inner = selected || placeholder;
    const nextText = `${before}${prefix}${inner}${suffix}${after}`;
    const start = selectionStart + prefix.length;
    const end = start + inner.length;
    return { text: nextText, selectionStart: start, selectionEnd: end };
  };

  const prefixLine = (prefix: string, placeholder: string) => {
    const lineStart = text.lastIndexOf('\n', Math.max(0, selectionStart - 1)) + 1;
    const lineEndIdx = text.indexOf('\n', selectionEnd);
    const lineEnd = lineEndIdx === -1 ? text.length : lineEndIdx;
    const block = text.slice(lineStart, lineEnd);

    if (!block && !selected) {
      const nextText = `${before}${prefix}${placeholder}${after}`;
      const start = selectionStart + prefix.length;
      return { text: nextText, selectionStart: start, selectionEnd: start + placeholder.length };
    }

    const updatedBlock = block
      .split('\n')
      .map((line, i) => {
        if (prefix === '1. ') return `${i + 1}. ${line}`;
        return `${prefix}${line}`;
      })
      .join('\n');

    const nextText = `${text.slice(0, lineStart)}${updatedBlock}${text.slice(lineEnd)}`;
    return {
      text: nextText,
      selectionStart: lineStart,
      selectionEnd: lineStart + updatedBlock.length,
    };
  };

  switch (action) {
    case 'h1':
      return prefixLine('# ', 'Sarlavha 1');
    case 'h2':
      return prefixLine('## ', 'Sarlavha 2');
    case 'h3':
      return prefixLine('### ', 'Sarlavha 3');
    case 'bold':
      return wrap('**', '**', 'qalin matn');
    case 'italic':
      return wrap('*', '*', 'kursiv matn');
    case 'strike':
      return wrap('~~', '~~', 'chizilgan matn');
    case 'highlight':
      return wrap('==', '==', 'ajratilgan matn');
    case 'sup':
      return wrap('^', '^', '2');
    case 'sub':
      return wrap('~', '~', '2');
    case 'align-center': {
      const inner = selected || 'Markazlashtirilgan sarlavha yoki matn';
      const prefix = `${before.endsWith('\n') || before === '' ? '' : '\n'}:::center\n`;
      const suffix = `\n:::${after.startsWith('\n') || after === '' ? '' : '\n'}`;
      const nextText = `${before}${prefix}${inner}${suffix}${after}`;
      const start = before.length + prefix.length;
      return { text: nextText, selectionStart: start, selectionEnd: start + inner.length };
    }
    case 'code':
      return wrap('`', '`', 'kod');
    case 'codeblock': {
      const inner = selected || 'const salom = "Dunyo";';
      const prefix = `${before.endsWith('\n') || before === '' ? '' : '\n'}\`\`\`ts\n`;
      const suffix = `\n\`\`\`${after.startsWith('\n') || after === '' ? '' : '\n'}`;
      const nextText = `${before}${prefix}${inner}${suffix}${after}`;
      const start = before.length + prefix.length;
      return { text: nextText, selectionStart: start, selectionEnd: start + inner.length };
    }
    case 'mermaid': {
      const inner =
        selected ||
        `flowchart LR\n  A[G'oya] --> B[Reja]\n  B --> C[Amalga oshirish]\n  C --> D[Natija]`;
      const prefix = `${before.endsWith('\n') || before === '' ? '' : '\n'}\`\`\`mermaid\n`;
      const suffix = `\n\`\`\`${after.startsWith('\n') || after === '' ? '' : '\n'}`;
      const nextText = `${before}${prefix}${inner}${suffix}${after}`;
      const start = before.length + prefix.length;
      return { text: nextText, selectionStart: start, selectionEnd: start + inner.length };
    }
    case 'quote':
      return prefixLine('> ', 'Iqtibos matni');
    case 'callout-note': {
      const inner = selected || 'Bu muhim eslatma matni.';
      const prefix = `${before.endsWith('\n') || before === '' ? '' : '\n'}> [!NOTE]\n> `;
      const suffix = `\n`;
      const nextText = `${before}${prefix}${inner}${suffix}${after}`;
      const start = before.length + prefix.length;
      return { text: nextText, selectionStart: start, selectionEnd: start + inner.length };
    }
    case 'callout-tip': {
      const inner = selected || 'Foydali tavsiya va maslahat.';
      const prefix = `${before.endsWith('\n') || before === '' ? '' : '\n'}> [!TIP]\n> `;
      const suffix = `\n`;
      const nextText = `${before}${prefix}${inner}${suffix}${after}`;
      const start = before.length + prefix.length;
      return { text: nextText, selectionStart: start, selectionEnd: start + inner.length };
    }
    case 'callout-important': {
      const inner = selected || "Alohida e'tibor berilishi zarur bo'lgan band.";
      const prefix = `${before.endsWith('\n') || before === '' ? '' : '\n'}> [!IMPORTANT]\n> `;
      const suffix = `\n`;
      const nextText = `${before}${prefix}${inner}${suffix}${after}`;
      const start = before.length + prefix.length;
      return { text: nextText, selectionStart: start, selectionEnd: start + inner.length };
    }
    case 'callout-warning': {
      const inner = selected || "Diqqat qilinishi kerak bo'lgan jihat.";
      const prefix = `${before.endsWith('\n') || before === '' ? '' : '\n'}> [!WARNING]\n> `;
      const suffix = `\n`;
      const nextText = `${before}${prefix}${inner}${suffix}${after}`;
      const start = before.length + prefix.length;
      return { text: nextText, selectionStart: start, selectionEnd: start + inner.length };
    }
    case 'ul':
      return prefixLine('- ', 'Ro‘yxat bandi');
    case 'ol':
      return prefixLine('1. ', 'Raqamli band');
    case 'task':
      return prefixLine('- [ ] ', 'Bajariladigan vazifa');
    case 'link': {
      const label = selected || 'Havola matni';
      const insertion = `[${label}](https://example.com)`;
      const nextText = `${before}${insertion}${after}`;
      const urlStart = before.length + label.length + 3;
      return {
        text: nextText,
        selectionStart: urlStart,
        selectionEnd: urlStart + 'https://example.com'.length,
      };
    }
    case 'table':
      return insertMarkdownTable(text, selectionStart, selectionEnd, 2, 3);
    case 'hr': {
      const snippet = `${before.endsWith('\n') || before === '' ? '' : '\n'}---\n`;
      const nextText = `${before}${snippet}${after}`;
      const cursor = before.length + snippet.length;
      return { text: nextText, selectionStart: cursor, selectionEnd: cursor };
    }
  }
}

export function findAndReplace(
  text: string,
  query: string,
  replacement: string,
  replaceAll: boolean,
  caseSensitive = false
): { text: string; count: number } {
  if (!query) return { text, count: 0 };

  const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const flags = `${replaceAll ? 'g' : ''}${caseSensitive ? '' : 'i'}`;
  const regex = new RegExp(escaped, flags);

  const matches = text.match(new RegExp(escaped, `g${caseSensitive ? '' : 'i'}`));
  if (!matches || matches.length === 0) return { text, count: 0 };

  const nextText = text.replace(regex, () => replacement);
  return {
    text: nextText,
    count: replaceAll ? matches.length : 1,
  };
}

export function ensureMdExtension(filename: string): string {
  return normalizeFilename(filename, 'md');
}

export function buildHtmlExport(title: string, renderedHtml: string): string {
  const safeTitle = title.replace(/[<>&"]/g, (c) =>
    c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : '&quot;'
  );
  return `<!doctype html>
<html lang="uz">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      max-width: 820px;
      margin: 48px auto;
      padding: 0 24px;
      line-height: 1.7;
      color: #1f2328;
    }
    h1, h2 { border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; }
    mark { background: #fef08a; padding: 1px 4px; border-radius: 3px; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-family: monospace; }
    pre { background: #f8fafc; border: 1px solid #e5e7eb; padding: 16px; border-radius: 8px; overflow-x: auto; }
    pre code { background: transparent; padding: 0; }
    blockquote, .md-callout { border: 1px solid #e5e7eb; background: #f8fafc; border-radius: 8px; padding: 12px 16px; margin: 16px 0; }
    .md-callout-title { font-weight: 600; margin-bottom: 4px; }
    .md-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 16px 0; }
    .md-col { border: 1px solid #e5e7eb; border-radius: 8px; padding: 14px; }
    .md-align-center { text-align: center; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #e5e7eb; padding: 8px 12px; text-align: left; }
    th { background: #f8fafc; }
  </style>
</head>
<body>
${renderedHtml}
</body>
</html>`;
}

export function buildWordDocExport(title: string, renderedHtml: string): string {
  const safeTitle = title.replace(/[<>&"]/g, (c) =>
    c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : '&quot;'
  );
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.6; color: #111827; }
    h1 { font-size: 20pt; margin-bottom: 8pt; }
    h2 { font-size: 15pt; margin-top: 14pt; margin-bottom: 6pt; }
    h3 { font-size: 12.5pt; margin-top: 10pt; margin-bottom: 4pt; }
    mark { background-color: #fef08a; }
    .md-align-center { text-align: center; }
    table { border-collapse: collapse; width: 100%; margin: 10pt 0; }
    th, td { border: 1px solid #9ca3af; padding: 5pt 8pt; text-align: left; }
    th { background-color: #f3f4f6; font-weight: bold; }
    blockquote, .md-callout { border: 1px solid #d1d5db; background-color: #f9fafb; padding: 8pt 10pt; margin: 10pt 0; }
    pre, code { font-family: Consolas, monospace; background-color: #f3f4f6; }
  </style>
</head>
<body>
${renderedHtml}
</body>
</html>`;
}
