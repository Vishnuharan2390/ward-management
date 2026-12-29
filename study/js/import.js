// Book import: PDF (any size — read in slices straight from the file), EPUB, Word (.docx), text; scanned pages / photos via OCR.
import { DB, pageKey } from './db.js';
import { STOP } from './engine.js';

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.appendChild(s); });

export async function pdfjs() {
  if (!window.pdfjsLib) await loadScript('vendor/pdfjs/pdf.min.js');
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
  return window.pdfjsLib;
}
// Open a PDF without reading the whole file into memory: pdf.js asks for byte ranges, we slice the File.
export async function openPdf(blob) {
  const lib = await pdfjs();
  const transport = new lib.PDFDataRangeTransport(blob.size, new Uint8Array(0));
  transport.requestDataRange = (begin, end) => {
    blob.slice(begin, end).arrayBuffer().then((b) => transport.onDataRange(begin, new Uint8Array(b)));
  };
  return lib.getDocument({ range: transport, length: blob.size, rangeChunkSize: 1 << 20, disableAutoFetch: true, disableStream: true, isEvalSupported: false }).promise;
}

// page text: items → lines (by y), with the font size of each line (for heading detection)
function pageLines(tc) {
  const lines = [];
  let cur = null;
  for (const it of tc.items) {
    if (!('str' in it)) continue;
    const y = Math.round(it.transform[5]);
    const size = Math.round(Math.abs(it.transform[3]) || Math.hypot(it.transform[0], it.transform[1]));
    if (!cur || Math.abs(cur.y - y) > Math.max(2, size * 0.4)) { cur = { y, size, text: '' }; lines.push(cur); }
    cur.text += (cur.text && !cur.text.endsWith(' ') && !it.str.startsWith(' ') && it.str ? ' ' : '') + it.str;
    cur.size = Math.max(cur.size, size);
    if (it.hasEOL) cur = null;
  }
  return lines.map((l) => ({ ...l, text: l.text.replace(/\s+/g, ' ').trim() })).filter((l) => l.text);
}

const words = (t) => t.toLowerCase().match(/[a-z][a-z'-]{2,}/g) || [];
function countWords(map, text) { for (const w of words(text)) if (!STOP.has(w)) map.set(w, (map.get(w) || 0) + 1); }
function pruneWords(map) {
  const arr = [...map].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 60000);
  return Object.fromEntries(arr);
}

// ---- PDF
async function importPdf(book, blob, onProgress, ocr) {
  const pdf = await openPdf(blob);
  book.pageCount = pdf.numPages;
  const wc = new Map(Object.entries(book.wordsRaw || {}));
  const heads = book.heads || [];
  const sizes = book.sizes || {};
  let scanned = book.scannedPages || 0;
  let batch = [];
  for (let n = (book.done || 0) + 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const tc = await page.getTextContent();
    const lines = pageLines(tc);
    page.cleanup();
    let text = lines.map((l) => l.text).join('\n');
    if (text.replace(/\s/g, '').length < 25) scanned++;
    for (const l of lines) sizes[l.size] = (sizes[l.size] || 0) + l.text.length;
    lines.forEach((l, i) => { if (i < 6 && l.text.length >= 3 && l.text.length <= 90 && /[A-Za-z]{3}/.test(l.text)) heads.push({ n, t: l.text, s: l.size }); });
    countWords(wc, text);
    batch.push({ k: pageKey(book.id, n), book: book.id, n, text });
    if (batch.length >= 15 || n === pdf.numPages) {
      await DB.putMany('pages', batch);
      batch = [];
      Object.assign(book, { done: n, scannedPages: scanned, heads: heads.slice(-20000), sizes, wordsRaw: n % 150 === 0 ? pruneWords(wc) : book.wordsRaw });
      await DB.put('books', book);
      onProgress?.(n, pdf.numPages);
    }
  }
  book.words = pruneWords(wc);
  delete book.wordsRaw;
  book.scanned = scanned > pdf.numPages * 0.6;
  // chapters: the PDF's own bookmarks first, else large-font headings, else every 10 pages
  let topics = await outlineTopics(pdf).catch(() => []);
  if (topics.length < 2) topics = headingTopics(heads, sizes, pdf.numPages);
  if (topics.length < 2) topics = fixedTopics(pdf.numPages, 10);
  book.topics = finishTopics(topics, pdf.numPages);
  delete book.heads; delete book.sizes;
  await pdf.destroy();
}
async function outlineTopics(pdf) {
  const outline = await pdf.getOutline();
  if (!outline?.length) return [];
  const out = [];
  const walk = async (items, level) => {
    for (const it of items) {
      if (level > 2) break;
      let page = null;
      try {
        let dest = it.dest;
        if (typeof dest === 'string') dest = await pdf.getDestination(dest);
        if (Array.isArray(dest) && dest[0]) page = typeof dest[0] === 'number' ? dest[0] + 1 : (await pdf.getPageIndex(dest[0])) + 1;
      } catch { /* */ }
      if (page && it.title?.trim()) out.push({ title: it.title.trim().replace(/\s+/g, ' ').replace(/\b(of|the|and|in|to|with|for|on|at|by)([A-Z])/g, '$1 $2'), level, start: page });
      if (it.items?.length) await walk(it.items, level + 1);
    }
  };
  await walk(outline, 0);
  return out;
}
function headingTopics(heads, sizes, pages) {
  const body = +Object.entries(sizes).sort((a, b) => b[1] - a[1])[0]?.[0] || 10;
  const big = heads.filter((x) => x.s >= body * 1.3 && !/^\d+$/.test(x.t) && !/^(page|fig|table|contents)\b/i.test(x.t));
  if (!big.length) return [];
  // the two biggest size tiers → chapters (0) and sections (1)
  const tiers = [...new Set(big.map((x) => x.s))].sort((a, b) => b - a);
  const top = tiers[0];
  const out = [];
  const seen = new Set();
  for (const x of big) {
    const level = x.s >= top * 0.92 ? 0 : 1;
    const key = x.t.toLowerCase();
    if (seen.has(key + level)) continue; // running headers repeat
    seen.add(key + level);
    out.push({ title: x.t, level, start: x.n });
  }
  // too many → keep chapters only; too few chapters → promote sections
  let list = out;
  if (list.length > pages / 1.5) list = list.filter((x) => x.level === 0);
  if (!list.some((x) => x.level === 0)) list = list.map((x) => ({ ...x, level: 0 }));
  return list;
}
const fixedTopics = (pages, every) => Array.from({ length: Math.ceil(pages / every) }, (_, i) => ({ title: `Pages ${i * every + 1}–${Math.min(pages, (i + 1) * every)}`, level: 0, start: i * every + 1 }));
function finishTopics(list, pages) {
  const sorted = list.filter((x) => x.start >= 1 && x.start <= pages).sort((a, b) => a.start - b.start || a.level - b.level);
  return sorted.map((t, i) => {
    // a topic runs until the next topic of the same or a higher level
    let end = pages;
    for (let j = i + 1; j < sorted.length; j++) if (sorted[j].level <= t.level) { end = Math.max(t.start, sorted[j].start - (sorted[j].start > t.start ? 1 : 0)); break; }
    return { id: 't' + i, title: t.title.slice(0, 140), level: t.level, start: t.start, end };
  });
}

// ---- EPUB (JSZip): spine order = pages; table of contents = topics
async function zipLib() { if (!window.JSZip) await loadScript('vendor/jszip.min.js'); return window.JSZip; }
const htmlText = (html) => {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style').forEach((x) => x.remove());
  doc.querySelectorAll('p,div,li,h1,h2,h3,h4,h5,h6,tr,br,section').forEach((x) => x.append('\n'));
  return { text: (doc.body?.textContent || '').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim(), heads: [...doc.querySelectorAll('h1,h2,h3')].map((x) => ({ t: x.textContent.trim(), level: x.tagName === 'H1' ? 0 : 1 })) };
};
function splitPages(text, size = 3500) {
  const out = [];
  let cur = '';
  for (const para of text.split('\n')) {
    if (cur.length + para.length > size && cur) { out.push(cur); cur = ''; }
    cur += (cur ? '\n' : '') + para;
  }
  if (cur) out.push(cur);
  return out.length ? out : [''];
}
async function importEpub(book, blob, onProgress) {
  const JSZip = await zipLib();
  const zip = await JSZip.loadAsync(blob);
  const container = await zip.file('META-INF/container.xml')?.async('text');
  const opfPath = container?.match(/full-path="([^"]+)"/)?.[1];
  if (!opfPath) throw new Error('Not a readable EPUB');
  const base = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
  const opf = new DOMParser().parseFromString(await zip.file(opfPath).async('text'), 'application/xml');
  const items = Object.fromEntries([...opf.getElementsByTagName('item')].map((x) => [x.getAttribute('id'), x.getAttribute('href')]));
  const spine = [...opf.getElementsByTagName('itemref')].map((x) => items[x.getAttribute('idref')]).filter(Boolean);
  const t = opf.getElementsByTagName('dc:title')[0]?.textContent;
  if (t) book.title = t.trim();
  const wc = new Map();
  const topics = [];
  let n = 0;
  for (let i = 0; i < spine.length; i++) {
    const f = zip.file(decodeURIComponent(base + spine[i]).replace(/#.*$/, ''));
    if (!f) continue;
    const { text, heads } = htmlText(await f.async('text'));
    if (!text) continue;
    const pages = splitPages(text);
    const first = n + 1;
    const batch = pages.map((p) => ({ k: pageKey(book.id, ++n), book: book.id, n, text: p }));
    await DB.putMany('pages', batch);
    countWords(wc, text);
    topics.push({ title: heads[0]?.t || `Part ${i + 1}`, level: 0, start: first });
    heads.slice(1).filter((x) => x.level === 1).slice(0, 12).forEach((x) => topics.push({ title: x.t, level: 1, start: first }));
    onProgress?.(i + 1, spine.length);
  }
  book.pageCount = n;
  book.words = pruneWords(wc);
  book.topics = finishTopics(topics, n);
}

// ---- Word (.docx) and plain text
async function importDocx(book, blob) {
  const JSZip = await zipLib();
  const zip = await JSZip.loadAsync(blob);
  const xml = await zip.file('word/document.xml')?.async('text');
  if (!xml) throw new Error('Not a readable Word file');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const paras = [...doc.getElementsByTagName('w:p')].map((p) => ({
    text: [...p.getElementsByTagName('w:t')].map((t) => t.textContent).join(''),
    head: /Heading|Title/i.test(p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val') || ''),
    level: /Heading1|Title/i.test(p.getElementsByTagName('w:pStyle')[0]?.getAttribute('w:val') || '') ? 0 : 1,
  })).filter((p) => p.text.trim());
  return importParas(book, paras);
}
async function importText(book, text) {
  const paras = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => {
    const head = /^#{1,3}\s/.test(l) || (l.length < 70 && /^(\d+(\.\d+)*\.?\s+[A-Z]|[A-Z][A-Z0-9 ,'&()-]{4,}$)/.test(l.trim()));
    return { text: l.replace(/^#+\s*/, ''), head, level: /^#\s|^\d+\.?\s/.test(l) ? 0 : 1 };
  });
  return importParas(book, paras);
}
async function importParas(book, paras) {
  const wc = new Map();
  const topics = [];
  const pages = [];
  let cur = '';
  const flush = () => { if (cur) { pages.push(cur); cur = ''; } };
  for (const p of paras) {
    if (p.head) { flush(); topics.push({ title: p.text.trim(), level: p.level, start: pages.length + 1 }); }
    if (cur.length > 3500) flush();
    cur += (cur ? '\n' : '') + p.text;
    countWords(wc, p.text);
  }
  flush();
  await DB.putMany('pages', pages.map((text, i) => ({ k: pageKey(book.id, i + 1), book: book.id, n: i + 1, text })));
  book.pageCount = pages.length;
  book.words = pruneWords(wc);
  book.topics = finishTopics(topics.length >= 2 ? topics : fixedTopics(pages.length, 5), pages.length);
}

// ---- add a book
export async function addBook(file, onProgress) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const kind = file.type === 'application/pdf' || ext === 'pdf' ? 'pdf' : ext === 'epub' ? 'epub' : ext === 'docx' ? 'docx' : /^(txt|md|text)$/.test(ext) || file.type.startsWith('text/') ? 'text' : '';
  if (!kind) throw new Error('Use a PDF, EPUB, Word (.docx) or text file');
  const book = { id: 'b' + uid(), title: file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim(), kind, size: file.size, status: 'importing', done: 0, added: Date.now(), topics: [] };
  if (kind === 'pdf') {
    // keep the file so an interrupted import can carry on, and pages can be shown as pictures (figures, tables)
    try { await DB.put('files', { id: book.id, blob: file }); book.hasFile = true; } catch { book.hasFile = false; }
  }
  await DB.put('books', book);
  return continueImport(book, file, onProgress);
}
export async function continueImport(book, file, onProgress) {
  try {
    if (!file && book.hasFile) file = (await DB.get('files', book.id))?.blob;
    if (!file) throw new Error('The file is needed again to finish — add it once more');
    if (book.kind === 'pdf') {
      if (!book.title || /^\w{1,3}$/.test(book.title)) { /* keep */ }
      await importPdf(book, file, onProgress);
    } else if (book.kind === 'epub') await importEpub(book, file, onProgress);
    else if (book.kind === 'docx') await importDocx(book, file);
    else await importText(book, await file.text());
    book.status = 'ready';
    await DB.put('books', book);
    return book;
  } catch (e) {
    book.status = 'importing';
    book.error = e.message;
    await DB.put('books', book).catch(() => {});
    throw e;
  }
}
export async function deleteBook(id) {
  await DB.delPrefix('pages', id + ':');
  await DB.delPrefix('sets', id + ':');
  await DB.delPrefix('progress', id + ':');
  await DB.del('files', id);
  await DB.del('books', id);
}

// ---- pictures of pages (figures, tables, scanned books)
export async function renderPage(book, n, scale = 1.6) {
  const f = await DB.get('files', book.id);
  if (!f) return null;
  const pdf = await openPdf(f.blob);
  try {
    const page = await pdf.getPage(n);
    const vp = page.getViewport({ scale });
    const c = document.createElement('canvas');
    c.width = vp.width; c.height = vp.height;
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
    return c;
  } finally { pdf.destroy(); }
}

// ---- OCR on the phone (tesseract.js, English). Slow — a page takes a few seconds.
let worker = null;
export async function ocrImage(img, onProgress) {
  if (!window.Tesseract) await loadScript('vendor/tesseract/tesseract.min.js');
  if (!worker) {
    worker = await window.Tesseract.createWorker('eng', 1, {
      workerPath: new URL('vendor/tesseract/worker.min.js', location.href).href,
      corePath: new URL('vendor/tesseract/', location.href).href,
      langPath: new URL('vendor/tesseract/', location.href).href,
      logger: (m) => { if (m.status === 'recognizing text') onProgress?.(m.progress); },
    });
  }
  const { data } = await worker.recognize(img);
  return data.text || '';
}
// read pages that have no text layer (scanned) for a page range — by Claude when a key is set, else on the phone
export async function ocrPages(book, from, to, { ai, onProgress } = {}) {
  const pages = await DB.pages(book.id, from, to);
  const todo = pages.filter((p) => p.text.replace(/\s/g, '').length < 25 && !p.ocr);
  let i = 0;
  for (const p of todo) {
    const c = await renderPage(book, p.n, 2);
    if (!c) break;
    p.text = ai ? await ai.readImage(c.toDataURL('image/jpeg', 0.85), 'page') : await ocrImage(c);
    p.ocr = ai ? 'claude' : 'tesseract';
    await DB.put('pages', p);
    onProgress?.(++i, todo.length);
  }
  return todo.length;
}
export { uid, zipLib, splitPages };
