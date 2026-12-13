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
  insertSnippet,
  parseMarkdown,
  toggleTaskCheckbox,
} from './markdown';
import {
  detectFileKind,
  formatJsonPretty,
  normalizeFilename,
  parseCsvToRows,
} from './fileFormats';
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
} from './slides';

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

test('applyFormatting, insertSnippet, and insertMarkdownTable support new text types and callouts', () => {
  const bold = applyFormatting('Salom dunyo', 6, 11, 'bold');
  assert.equal(bold.text, 'Salom **dunyo**');

  const hi = applyFormatting('Salom dunyo', 6, 11, 'highlight');
  assert.equal(hi.text, 'Salom ==dunyo==');

  const sup = applyFormatting('X', 1, 1, 'sup');
  assert.equal(sup.text, 'X^2^');

  const sub = applyFormatting('H', 1, 1, 'sub');
  assert.equal(sub.text, 'H~2~');

  const centered = applyFormatting('Sarlavha', 0, 8, 'align-center');
  assert.match(centered.text, /:::center\nSarlavha\n:::/);

  const callout = applyFormatting('', 0, 0, 'callout-note');
  assert.match(callout.text, /> \[!NOTE\]/);

  const customTable = insertMarkdownTable('', 0, 0, 3, 4);
  assert.match(customTable.text, /\| Ustun 1 \| Ustun 2 \| Ustun 3 \| Ustun 4 \|/);
  assert.match(customTable.text, /\| Q3-U1 \|/);

  const inserted = insertSnippet('# Hujjat', 8, 8, '## Bo‘lim');
  assert.equal(inserted.text, '# Hujjat\n\n## Bo‘lim');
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

test('parseMarkdown renders GFM, highlight, sup/sub, columns, center, callouts, mermaid, and strips scripts', () => {
  const md = [
    '# Test',
    '',
    'Bu ==muhim== matn, H~2~O va E=mc^2^ hamda ~~eskirgan~~.',
    '',
    ':::center',
    '**Markaziy sarlavha**',
    ':::',
    '',
    ':::columns',
    '### Chap',
    'Birinchi ustun',
    ':::split',
    '### O‘ng',
    'Ikkinchi ustun',
    ':::',
    '',
    '> [!NOTE]',
    '> Muhim eslatma',
    '',
    '```mermaid',
    'flowchart LR',
    'A-->B',
    '```',
    '',
    '<script>alert(1)</script>',
  ].join('\n');

  const html = parseMarkdown(md);
  assert.match(html, /<h1 id="test">Test<\/h1>/);
  assert.match(html, /<mark>muhim<\/mark>/);
  assert.match(html, /<sub>2<\/sub>/);
  assert.match(html, /<sup>2<\/sup>/);
  assert.match(html, /<del>eskirgan<\/del>/);
  assert.match(html, /class="md-align-center"/);
  assert.match(html, /class="md-columns"/);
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

test('slide studio helpers split, join, extract titles, add, duplicate, move, update, and delete slides', () => {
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

  const { frontmatter } = extractFrontmatter(deck);
  assert.match(frontmatter, /title: Taqdimot/);

  const slides = splitIntoSlides(deck);
  assert.equal(slides.length, 3);
  assert.equal(extractSlideTitle(slides[0], 0), 'Slayd 1');

  const added = addSlideAt(slides, 0, '# Yangi slayd');
  assert.equal(added.length, 4);
  assert.equal(extractSlideTitle(added[1], 1), 'Yangi slayd');

  const duplicated = duplicateSlideAt(added, 1);
  assert.equal(duplicated.length, 5);
  assert.equal(duplicated[2], '# Yangi slayd');

  const moved = moveSlide(duplicated, 0, 2);
  assert.equal(extractSlideTitle(moved[2], 2), 'Slayd 1');

  const updated = updateSlideAt(moved, 0, '# Tahrirlangan');
  assert.equal(extractSlideTitle(updated[0], 0), 'Tahrirlangan');

  const deleted = deleteSlideAt(updated, 1);
  assert.equal(deleted.length, 4);

  const rejoined = joinSlides(deleted, frontmatter);
  assert.match(rejoined, /^---\ntitle: Taqdimot\n---/);
  assert.equal(splitIntoSlides(rejoined).length, 4);
});

test('buildHtmlExport and buildWordDocExport generate safe documents', () => {
  const htmlDoc = buildHtmlExport('Mening <Hujjat>', '<p>Matn</p>');
  assert.match(htmlDoc, /<title>Mening &lt;Hujjat&gt;<\/title>/);

  const wordDoc = buildWordDocExport('Shartnoma', '<h1>Shartnoma</h1>');
  assert.match(wordDoc, /schemas-microsoft-com:office:word/);
  assert.match(wordDoc, /<h1>Shartnoma<\/h1>/);
});
