export type ViewMode = 'split' | 'editor' | 'preview' | 'slides';
export type ThemeMode = 'light' | 'dark';
export type ProseFont = 'sans' | 'serif' | 'mono';
export type ProseSize = 'sm' | 'md' | 'lg';
export type PreviewLayout = 'fluid' | 'a4';
export type BackdropStyle = 'glass-image' | 'mesh' | 'transparent';

export type FileKind = 'markdown' | 'text' | 'html' | 'json' | 'csv' | 'code';

export type FormatAction =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'bold'
  | 'italic'
  | 'strike'
  | 'highlight'
  | 'sup'
  | 'sub'
  | 'align-center'
  | 'code'
  | 'codeblock'
  | 'quote'
  | 'callout-note'
  | 'callout-tip'
  | 'callout-important'
  | 'callout-warning'
  | 'mermaid'
  | 'ul'
  | 'ol'
  | 'task'
  | 'link'
  | 'table'
  | 'hr';

export interface DocSnapshot {
  id: string;
  timestamp: number;
  label: string;
  content: string;
}

export interface MarkdownDoc {
  id: string;
  name: string;
  content: string;
  savedContent: string;
  updatedAt: number;
  diskPath?: string;
  hasDiskHandle?: boolean;
  snapshots?: DocSnapshot[];
}

export interface HeadingItem {
  id: string;
  level: number;
  text: string;
  line: number;
}

export interface EditorStats {
  words: number;
  characters: number;
  lines: number;
  readingMinutes: number;
}

export type TemplateCategory = 'all' | 'documents' | 'presentations' | 'universal';

export interface DocTemplate {
  id: string;
  title: string;
  description: string;
  category: Exclude<TemplateCategory, 'all'>;
  defaultFilename: string;
  content: string;
  isPresentation?: boolean;
}

export interface SectionSnippet {
  id: string;
  title: string;
  description: string;
  content: string;
}

export interface SlideLayoutPreset {
  id: string;
  title: string;
  description: string;
  content: string;
}

export interface ElectronFilePayload {
  name: string;
  path: string;
  content: string;
}

export interface ElectronAPI {
  isElectron: boolean;
  platform: string;
  openFile: () => Promise<ElectronFilePayload | null>;
  openFolder: () => Promise<{ folderPath: string; files: ElectronFilePayload[] } | null>;
  saveFile: (payload: { path?: string; defaultName: string; content: string }) => Promise<{ path: string; name: string } | null>;
  saveFileAs: (payload: { defaultName: string; content: string }) => Promise<{ path: string; name: string } | null>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
