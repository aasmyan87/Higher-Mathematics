import fs from 'node:fs';
import path from 'node:path';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

const argv = process.argv.slice(2);
const usage = () => {
  console.error('Использование:');
  console.error('  node search.mjs <pdf> <фраза> [ещё фразы...] [--pages A-B] [--limit N|all]');
  console.error('  node search.mjs <pdf> --page <номер PDF-страницы>');
  console.error('  node search.mjs <pdf> --meta');
  console.error('  node search.mjs <pdf> --outline');
};

if (argv.length < 2) {
  usage();
  process.exit(2);
}

const file = argv[0];
const args = argv.slice(1);
const data = new Uint8Array(fs.readFileSync(file));
const doc = await pdfjs.getDocument({
  data,
  useSystemFonts: false,
  disableFontFace: true,
  verbosity: 0,
}).promise;
console.log(`PDF: ${path.basename(file)}; страниц: ${doc.numPages}`);

async function pageText(n) {
  const page = await doc.getPage(n);
  const content = await page.getTextContent();
  return content.items.map((i) => i.str + (i.hasEOL ? '\n' : ' ')).join('');
}

if (args[0] === '--meta') {
  const meta = await doc.getMetadata();
  const xmp = meta.metadata;
  const pick = (key) => {
    try { return xmp ? xmp.get(key) : null; } catch { return null; }
  };
  console.log(JSON.stringify({
    info: meta.info ?? {},
    xmp: xmp ? { title: pick('dc:title'), creator: pick('dc:creator'), subject: pick('dc:description') } : null,
  }, null, 2));
  process.exit(0);
}

if (args[0] === '--outline') {
  const outline = await doc.getOutline();
  console.log(JSON.stringify(outline ?? [], null, 2).slice(0, 4000));
  process.exit(0);
}

if (args[0] === '--page') {
  const n = Number(args[1]);
  if (!Number.isInteger(n) || n < 1 || n > doc.numPages) {
    console.error(`Нет страницы ${args[1]} (всего ${doc.numPages})`);
    process.exit(2);
  }
  console.log(`\n===== PDF-страница ${n} =====\n`);
  console.log(await pageText(n));
  process.exit(0);
}

let firstPage = 1;
let lastPage = doc.numPages;
let limit = 20;
const queries = [];

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === '--limit') {
    const value = args[i + 1];
    if (!value) {
      console.error('После --limit укажите положительное число или all.');
      process.exit(2);
    }
    i += 1;
    if (value.toLowerCase() === 'all') {
      limit = Infinity;
    } else {
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 1) {
        console.error('После --limit укажите положительное целое число или all.');
        process.exit(2);
      }
      limit = parsed;
    }
  } else if (arg === '--pages') {
    const value = args[i + 1];
    const match = value?.match(/^(\d+)-(\d+)$/);
    if (!match) {
      console.error('После --pages укажите включительный диапазон PDF-страниц, например 10-25.');
      process.exit(2);
    }
    i += 1;
    firstPage = Number(match[1]);
    lastPage = Number(match[2]);
  } else if (arg.startsWith('--')) {
    console.error(`Неизвестный параметр поиска: ${arg}`);
    usage();
    process.exit(2);
  } else {
    queries.push(arg);
  }
}

if (queries.length === 0) {
  console.error('Укажите хотя бы одну фразу для поиска.');
  usage();
  process.exit(2);
}

if (firstPage < 1 || lastPage > doc.numPages || firstPage > lastPage) {
  console.error(`Некорректный диапазон страниц ${firstPage}-${lastPage} (всего ${doc.numPages}).`);
  process.exit(2);
}

let found = 0;
let reachedLimit = false;
for (let p = firstPage; p <= lastPage; p += 1) {
  const text = await pageText(p);
  const lower = text.toLowerCase();
  for (const q of queries) {
    const idx = lower.indexOf(q.toLowerCase());
    if (idx === -1) continue;
    found += 1;
    const start = Math.max(0, idx - 180);
    const snippet = text
      .slice(start, Math.min(text.length, idx + q.length + 260))
      .replace(/\s+/g, ' ')
      .trim();
    const head = text.replace(/\s+/g, ' ').trim().slice(0, 90);
    console.log(`\n[PDF-стр. ${p}] «${q}»`);
    console.log(`начало страницы: ${head}`);
    console.log(`… ${snippet} …`);
    break;
  }
  if (found >= limit) {
    reachedLimit = true;
    break;
  }
}

const rangeNote = firstPage === 1 && lastPage === doc.numPages ? '' : ` в диапазоне ${firstPage}-${lastPage}`;
const limitNote = reachedLimit ? ` (достигнут лимит ${limit}; совпадений может быть больше)` : '';
console.log(`\nСовпавших страниц${rangeNote}: ${found}${limitNote}`);
