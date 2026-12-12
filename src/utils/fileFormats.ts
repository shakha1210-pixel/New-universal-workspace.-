import type { FileKind } from '../types/markdown';

export const UNIVERSAL_FILE_EXTENSIONS = [
  'md',
  'markdown',
  'mdx',
  'txt',
  'html',
  'htm',
  'json',
  'csv',
  'tsv',
  'xml',
  'yaml',
  'yml',
  'css',
  'js',
  'jsx',
  'ts',
  'tsx',
  'py',
  'sql',
  'sh',
  'log',
  'ini',
  'env',
];

export function getFileExtension(filename: string): string {
  const base = filename.trim().split(/[/\\]/).pop() ?? '';
  const dotIdx = base.lastIndexOf('.');
  if (dotIdx <= 0 || dotIdx === base.length - 1) return '';
  return base.slice(dotIdx + 1).toLowerCase();
}

export function normalizeFilename(filename: string, defaultExtension = 'md'): string {
  const trimmed = filename.trim() || `yangi-hujjat.${defaultExtension}`;
  const ext = getFileExtension(trimmed);
  if (ext) return trimmed;
  return `${trimmed}.${defaultExtension}`;
}

export function detectFileKind(filename: string): FileKind {
  const ext = getFileExtension(filename);
  if (!ext || ext === 'md' || ext === 'markdown' || ext === 'mdx') {
    return 'markdown';
  }
  if (ext === 'csv' || ext === 'tsv') {
    return 'csv';
  }
  if (ext === 'json') {
    return 'json';
  }
  if (ext === 'html' || ext === 'htm') {
    return 'html';
  }
  if (ext === 'txt' || ext === 'log' || ext === 'ini' || ext === 'env') {
    return 'text';
  }
  return 'code';
}

export function getFileKindLabel(kind: FileKind, filename: string): string {
  const ext = getFileExtension(filename);
  switch (kind) {
    case 'markdown':
      return 'Markdown';
    case 'csv':
      return ext === 'tsv' ? 'TSV jadval' : 'CSV jadval';
    case 'json':
      return 'JSON ma’lumot';
    case 'html':
      return 'HTML sahifa';
    case 'text':
      return 'Matn fayli';
    case 'code':
      return ext ? `${ext.toUpperCase()} kodi` : 'Kod fayli';
  }
}

export function parseCsvToRows(raw: string, delimiterOverride?: string): string[][] {
  const text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!text) return [];

  const delimiter = delimiterOverride ?? (text.includes('\t') && !text.includes(',') ? '\t' : ',');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n') {
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);

  return rows;
}

export function formatJsonPretty(raw: string): { ok: true; formatted: string } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(raw);
    return { ok: true, formatted: JSON.stringify(parsed, null, 2) };
  } catch (err) {
    return { ok: false, error: (err as Error).message || "Noto'g'ri JSON sintaksisi" };
  }
}
