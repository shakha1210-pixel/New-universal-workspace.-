import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyFormatting,
  buildHtmlExport,
  buildWordDocExport,
  computeStats,
  extractOutline,
  findAndReplace,
  insertMarkdownTable,
  parseMarkdown,
  toggleTaskCheckbox,
} from './markdown';
import {
  detectFileKind,
  formatJsonPretty,
  normalizeFilename,
  parseCsvToRows,
} from './fileFormats';
import { splitIntoSlides } from './slides';

test('extractOutline skips fenced code blocks and deduplicates heading slugs', () => {
  const md = [
    '# Kirish',
    '```bash',
    '# Bu izoh',
    '```',
    '## Reja',
    '### Reja',
  ].join('\n');

  const outline = extractOutline(md);
  assert.equal(outline.length, 3);
  assert.deepEqual(outline[0], { id: 'kirish', level: 1, text: 'Kirish', line: 1 });
  assert.deepEqual(outline[1], { id: 'reja', level: 2, text: 'Reja', line: 5 });
  assert.deepEqual(outline[2], { id: 'reja-1', level: 3, text: 'Reja', line: 6 });
});

test('computeStats accurately counts words, characters, lines, and reading minutes', () => {
  const empty = computeStats('');
  assert.deepEqual(empty, { words: 0, characters: 0, lines: 1, readingMinutes: 0 });

  const sample = computeStats('Salom dunyo\nIkkinchi qator');
  assert.equal(sample.words, 4);
  assert.equal(sample.lines, 2);
  assert.equal(sample.readingMinutes, 1);
});

test('applyFormatting and insertMarkdownTable support callouts, mermaid, and custom dimensions', () => {
  const bold = applyFormatting('Salom dunyo', 6, 11, 'bold');
  assert.equal(bold.text, 'Salom **dunyo**');

  const callout = applyFormatting('', 0, 0, 'callout-note');
  assert.match(callout.text, /> \[!NOTE\]/);

  const customTable = insertMarkdownTable('', 0, 0, 3, 4);
  assert.match(customTable.text, /\| Ustun 1 \| Ustun 2 \| Ustun 3 \| Ustun 4 \|/);
  assert.match(customTable.text, /\| Q3-U1 \|/);
});

test('toggleTaskCheckbox flips specific checklist item without touching code blocks', () => {
  const md = [
    '- [ ] Birinchi vazifa',
    '```md',
    '- [ ] Kod ichidagi vazifa',
    '```',
    '- [x] Ikkinchi vazifa',
  ].join('\n');

  const step1 = toggleTaskCheckbox(md, 0);
  assert.match(step1, /^- \[x\] Birinchi vazifa/m);
  assert.match(step1, /^- \[ \] Kod ichidagi vazifa/m);
});

test('findAndReplace replaces single or all occurrences cleanly', () => {
  const all = findAndReplace('Salom MD, salom md!', 'salom', 'Alik', true, false);
  assert.equal(all.count, 2);
  assert.equal(all.text, 'Alik MD, Alik md!');
});

test('parseMarkdown renders GFM, callouts, mermaid blocks, and strips unsafe scripts', () => {
  const html = parseMarkdown(
    '# Test\n\n> [!NOTE]\n> Muhim eslatma\n\n```mermaid\nflowchart LR\nA-->B\n```\n\n<script>alert(1)</script>'
  );
  assert.match(html, /<h1 id="test">Test<\/h1>/);
  assert.match(html, /class="md-callout md-callout-note"/);
  assert.match(html, /data-mermaid-code=/);
  assert.doesNotMatch(html, /<script>/);
});

test('universal normalizeFilename and detectFileKind preserve non-MD extensions', () => {
  assert.equal(normalizeFilename('hisobot'), 'hisobot.md');
  assert.equal(normalizeFilename('qayd.txt'), 'qayd.txt');
  assert.equal(normalizeFilename('jadval.csv'), 'jadval.csv');
  assert.equal(normalizeFilename('sozlamalar.json'), 'sozlamalar.json');
  assert.equal(normalizeFilename('sahifa.html'), 'sahifa.html');

  assert.equal(detectFileKind('jadval.csv'), 'csv');
  assert.equal(detectFileKind('sozlamalar.json'), 'json');
  assert.equal(detectFileKind('sahifa.html'), 'html');
  assert.equal(detectFileKind('qayd.txt'), 'text');
  assert.equal(detectFileKind('index.ts'), 'code');
  assert.equal(detectFileKind('README.md'), 'markdown');
});

test('parseCsvToRows and formatJsonPretty parse structured formats cleanly', () => {
  const rows = parseCsvToRows('Ism,Lavozim,Shahar\n"Ali, Valiev",Muhandis,Toshkent\nDilnoza,Dizayner,Samarqand');
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[1], ['Ali, Valiev', 'Muhandis', 'Toshkent']);

  const okJson = formatJsonPretty('{"a":1,"b":true}');
  assert.equal(okJson.ok, true);
  const badJson = formatJsonPretty('{bad');
  assert.equal(badJson.ok, false);
});

test('splitIntoSlides splits presentation slides by --- while ignoring code blocks and frontmatter', () => {
  const deck = [
    '---',
    'title: Taqdimot',
    '---',
    '# Slayd 1',
    '```yaml',
    '---',
    '```',
    '---',
    '# Slayd 2',
    '---',
    '# Slayd 3',
  ].join('\n');

  const slides = splitIntoSlides(deck);
  assert.equal(slides.length, 3);
  assert.match(slides[0], /# Slayd 1/);
  assert.match(slides[1], /# Slayd 2/);
  assert.match(slides[2], /# Slayd 3/);
});

test('buildHtmlExport and buildWordDocExport generate safe documents', () => {
  const htmlDoc = buildHtmlExport('Mening <Hujjat>', '<p>Matn</p>');
  assert.match(htmlDoc, /<title>Mening &lt;Hujjat&gt;<\/title>/);

  const wordDoc = buildWordDocExport('Shartnoma', '<h1>Shartnoma</h1>');
  assert.match(wordDoc, /schemas-microsoft-com:office:word/);
  assert.match(wordDoc, /<h1>Shartnoma<\/h1>/);
});
