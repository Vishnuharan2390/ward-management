// Previous year question papers: read the questions, find where each is answered in your books, count how often topics are asked.
import { DB } from './db.js';
import { openPdf, ocrImage, uid } from './import.js';
import { bm25Score, queryTerms, cleanPages, sentences, cueScore } from './engine.js';

// text → questions. Understands "1.", "Q1", "1)", "(a)", "2 b.", marks like "(10)", "[5 marks]", "10 M", MCQ options "a) … b) …".
export function parseQuestions(text) {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const qs = [];
  let cur = null;
  const START = /^(?:Q(?:uestion)?\.?\s*)?(\d{1,3})\s*[.)\]:-]?\s*(?:\(?([a-h]|i{1,3}|iv|v|vi{0,3})\)?[.)]\s*)?(?=\S)(.*)$/i;
  const SUB = /^\(?([a-h]|i{1,3}|iv|vi{0,3}|v)\)\s*(.+)$/i;
  const OPT = /^\(?([A-Da-d])[.)]\s+(.{1,200})$/;
  const MARKS = /[([]\s*(\d{1,2})\s*(?:marks?|m)?\s*[)\]]\s*$|\b(\d{1,2})\s*(?:marks?|M)\s*$/i;
  let lastNo = '';
  for (const l of lines) {
    if (/^(time|max(imum)? marks|answer (all|any)|instructions?|section|part [a-d]\b|paper\s+[ivx\d]|reg(ister)? no|seat no|\d+\s*hours?)/i.test(l) && l.length < 90) continue;
    const opt = cur && l.match(OPT);
    const essayParent = cur && (cur.essay || /short notes?|write (briefly )?(on|about)|notes on|explain|describe|discuss|answer any/i.test(cur.text));
    if (opt && !essayParent && cur.options.length < 6 && !/^\d/.test(l)) { cur.options.push(opt[2]); continue; }
    const m = l.match(START);
    const sub = !m && l.match(SUB);
    if ((m && m[3] && m[3].length > 6 && /[a-z]/i.test(m[3])) || sub) {
      const no = m ? m[1] + (m[2] || '') : lastNo.replace(/[a-z]+$/i, '') + sub[1];
      if (m) lastNo = m[1];
      cur = { id: uid(), no, text: (m ? m[3] : sub[2]), marks: 0, options: [], essay: !m && essayParent };
      qs.push(cur);
    } else if (cur && l.length > 2) cur.text += ' ' + l;
    if (cur) { const mk = cur.text.match(MARKS); if (mk) { cur.marks = +(mk[1] || mk[2]); cur.text = cur.text.replace(MARKS, '').trim(); } }
  }
  for (let k = 0; k < qs.length - 1; k++) { const each = qs[k].text.match(/\((\d{1,2})\s*[x×]\s*\d{1,2}/i); if (each) for (const q of qs.slice(k + 1)) { if (!q.no.startsWith(qs[k].no) || q.no === qs[k].no) break; if (!q.marks) q.marks = +each[1]; } }
  for (let k = 0; k < qs.length - 1; k++) if (/short notes?|notes on|:\s*$/i.test(qs[k].text) && qs[k].text.length < 60 && qs[k + 1].no.startsWith(qs[k].no) && qs[k + 1].no !== qs[k].no) qs[k].header = true;
  return qs.filter((q) => q.text.length > 5 && !q.header).map(({ essay, header, ...q }) => ({ ...q, text: q.text.replace(/\s+/g, ' ').trim() }));
}
export const yearOf = (text, name = '') => +((name + ' ' + text.slice(0, 600)).match(/\b(19[89]\d|20[0-4]\d)\b/)?.[1] || 0);

// read a paper file (PDF / photo / text) → { title, year, text }
export async function readPaper(file, { ai, onProgress } = {}) {
  const isImg = file.type.startsWith('image/');
  const name = file.name.replace(/\.[^.]+$/, '');
  if (isImg) {
    const url = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(file); });
    if (ai) { const p = await ai.readImage(await shrink(url), 'paper'); return { title: p.title || name, year: p.year || yearOf('', name), questions: p.questions.map((q) => ({ ...q, id: uid() })) }; }
    const text = await ocrImage(url, onProgress);
    return { title: name, year: yearOf(text, name), text };
  }
  if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
    const pdf = await openPdf(file);
    let text = '';
    for (let n = 1; n <= pdf.numPages; n++) {
      const tc = await (await pdf.getPage(n)).getTextContent();
      let lastY = null;
      for (const it of tc.items) { const y = Math.round(it.transform[5]); text += (lastY !== null && Math.abs(y - lastY) > 3 ? '\n' : ' ') + it.str; lastY = y; }
      text += '\n';
      onProgress?.(n / pdf.numPages);
    }
    if (text.replace(/\s/g, '').length < 40 * pdf.numPages) {
      // scanned paper: read each page as a picture
      const { renderPageOf } = await import('./pyq.js');
      const qs = [];
      let t2 = '';
      for (let n = 1; n <= pdf.numPages; n++) {
        const url = (await renderPageOf(pdf, n)).toDataURL('image/jpeg', 0.85);
        if (ai) { const p = await ai.readImage(url, 'paper'); qs.push(...p.questions.map((q) => ({ ...q, id: uid() }))); if (n === 1) t2 = `${p.title} ${p.year}`; }
        else t2 += (await ocrImage(url)) + '\n';
        onProgress?.(n / pdf.numPages);
      }
      await pdf.destroy();
      return ai ? { title: name, year: yearOf(t2, name), questions: qs } : { title: name, year: yearOf(t2, name), text: t2 };
    }
    await pdf.destroy();
    return { title: name, year: yearOf(text, name), text };
  }
  const text = await file.text();
  return { title: name, year: yearOf(text, name), text };
}
export async function renderPageOf(pdf, n, scale = 2) {
  const page = await pdf.getPage(n);
  const vp = page.getViewport({ scale });
  const c = document.createElement('canvas');
  c.width = vp.width; c.height = vp.height;
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  return c;
}
async function shrink(url, max = 2000) {
  const img = new Image();
  await new Promise((r) => { img.onload = r; img.src = url; });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.85);
}

// ---- search every book for a question / a topic. Returns the best pages and the best sentences on them.
export async function searchBooks(query, { books, limit = 6, onProgress } = {}) {
  const q = queryTerms(query);
  if (!q.length) return { pages: [], topics: [] };
  books ||= (await DB.all('books')).filter((b) => b.status === 'ready');
  const topics = [];
  const ql = query.toLowerCase();
  for (const b of books) for (const t of b.topics || []) {
    const tl = t.title.toLowerCase();
    const hit = q.filter((w) => tl.includes(w)).length;
    if (hit) topics.push({ book: b, topic: t, score: hit / q.length + (tl.includes(ql) ? 1 : 0) - t.level * 0.05 });
  }
  topics.sort((a, b) => b.score - a.score);
  const best = [];
  let done = 0;
  for (const b of books) {
    for (let from = 1; from <= b.pageCount; from += 200) {
      const pages = await DB.pages(b.id, from, Math.min(b.pageCount, from + 199));
      for (const p of pages) {
        const s = bm25Score(q, p.text);
        if (s > 0) { best.push({ book: b, page: p.n, score: s, raw: p }); best.sort((x, y) => y.score - x.score); if (best.length > limit) best.length = limit; }
      }
      done += pages.length;
      onProgress?.(done);
    }
  }
  return { topics: topics.slice(0, 8), pages: best };
}
// the best sentences from the best pages = an answer from the book (no internet needed)
export function bookAnswer(query, pages, max = 8) {
  const q = queryTerms(query);
  const sents = [];
  for (const hit of pages) {
    for (const x of sentences(cleanPages([hit.raw]))) {
      const s = bm25Score(q, x.s, 160) + cueScore(x.s) * 0.3 + hit.score * 0.05;
      if (s > 0.4) sents.push({ ...x, s2: s, bookTitle: hit.book.title, bookId: hit.book.id });
    }
  }
  return sents.sort((a, b) => b.s2 - a.s2).slice(0, max);
}
// which topic a page belongs to (the deepest one that contains it)
export const topicOfPage = (book, n) => (book.topics || []).filter((t) => t.start <= n && t.end >= n).sort((a, b) => b.level - a.level)[0] || null;

// link each question of each paper to the topics where it's answered → "asked 3× (2019, 2021, 2023)"
export async function linkPapers(papers, books, onProgress) {
  let i = 0;
  const total = papers.reduce((a, p) => a + p.questions.filter((q) => !q.linked).length, 0);
  for (const paper of papers) {
    let changed = false;
    for (const q of paper.questions) {
      if (q.linked) continue;
      const r = await searchBooks(q.text, { books, limit: 3 });
      q.hits = r.pages.map((h) => { const t = topicOfPage(h.book, h.page); return { book: h.book.id, page: h.page, topic: t?.id || '', topicTitle: t?.title || '' }; });
      q.linked = true;
      changed = true;
      onProgress?.(++i, total);
    }
    if (changed) await DB.put('papers', paper);
  }
}
export function askedCounts(papers) {
  const out = {}; // `${book}:${topic}` → { n, years:Set }
  for (const p of papers) for (const q of p.questions) {
    const h = q.hits?.[0];
    if (!h?.topic) continue;
    const k = `${h.book}:${h.topic}`;
    out[k] ||= { n: 0, years: new Set(), qs: [] };
    out[k].n++;
    if (p.year) out[k].years.add(p.year);
    out[k].qs.push({ q: q.text, year: p.year, marks: q.marks });
  }
  return out;
}
