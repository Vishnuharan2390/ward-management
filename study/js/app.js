// Callus Study — the screens. Hash routes; everything stored on the phone (js/db.js).
import { DB, keepStorage, usage } from './db.js';
import { addBook, continueImport, deleteBook, renderPage, ocrPages, uid } from './import.js';
import { buildSet, cleanPages, matchRound, fuzzyEq, shuffle, hash } from './engine.js';
import * as AI from './ai.js';
import * as V from './voice.js';
import { parseQuestions, readPaper, searchBooks, bookAnswer, linkPapers, askedCounts, topicOfPage } from './pyq.js';

const $ = (s, el = document) => el.querySelector(s);
const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = (s) => h(s).replace(/\n/g, '<br>');
const main = $('#main');
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), ms); }
const busy = (on, msg = '') => { const b = $('#busy'); b.hidden = !on; $('#busy-msg').textContent = msg; };
const go = (hash) => { location.hash = hash; };
const srcTag = (x) => x?.source === 'web' ? `<a class="src web" href="${h(x.url)}" target="_blank" rel="noopener">🌐 web</a>` : x?.source === 'claude' ? '<span class="src claude">🧠 Claude</span>' : x?.p || x?.page ? `<span class="src book">📚 p ${x.p || x.page}</span>` : '';

// ---- state shared by screens
let books = [], papers = [];
async function loadAll() { books = await DB.all('books'); papers = (await DB.all('papers')).sort((a, b) => (b.year || 0) - (a.year || 0)); }
const bookOf = (id) => books.find((b) => b.id === id);
// a "topic" is a book topic, or a search topic (id s…) made of the best pages found
async function topicOf(bookId, tid) {
  if (bookId === 'search') return (await DB.get('kv', 'vt:' + tid))?.v || null;
  return bookOf(bookId)?.topics.find((t) => t.id === tid) || null;
}
async function topicPages(bookId, t) {
  if (bookId === 'search') {
    const out = [];
    for (const r of t.refs) { const p = await DB.get('pages', `${r.book}:${String(r.page).padStart(6, '0')}`); if (p) out.push({ ...p, bookTitle: bookOf(r.book)?.title }); }
    return out;
  }
  return DB.pages(bookId, t.start, Math.min(t.end, t.start + 400));
}
async function topicText(bookId, t) {
  const pages = cleanPages(await topicPages(bookId, t));
  return pages.map((p) => `[p ${p.n}]\n${p.text}`).join('\n\n');
}
const bookForSet = (bookId) => (bookId === 'search' ? { words: {}, pageCount: 1000 } : bookOf(bookId));
async function getSet(bookId, t) {
  const k = `${bookId}:${t.id}`;
  let s = await DB.get('sets', k);
  if (!s?.auto || s.v !== 3) {
    const pages = await topicPages(bookId, t);
    s = { ...(s || {}), k, v: 3, auto: buildSet(bookForSet(bookId), t, pages), at: Date.now() };
    await DB.put('sets', s);
  }
  return s;
}
// what a mode uses: Claude-made items when there are some (unless switched to the free ones), else the free ones
const useAI = (s) => s.ai && (s.prefer || 'ai') === 'ai';
function itemsOf(s, mode) {
  const a = s.auto, ai = useAI(s) ? s.ai : null;
  if (mode === 'cards') return ai ? ai.flashcards.map((c, i) => ({ id: 'a' + i + hash(c.q), q: c.q, a: c.a, p: c.page, source: c.source, url: c.url })) : a.cards;
  if (mode === 'mcq') return ai ? ai.mcqs.map((m, i) => ({ id: 'am' + i + hash(m.q), q: m.q, options: m.options, answer: m.answer, why: m.why, p: m.page, source: m.source, url: m.url })) : a.mcqs;
  if (mode === 'tf') return ai ? ai.truefalse.map((x, i) => ({ id: 'af' + i, s: x.s, answer: x.answer, why: x.why, p: x.page, source: x.source, url: x.url })) : a.tf;
  if (mode === 'rounds') return ai ? ai.viva.map((x, i) => ({ id: 'av' + i, label: x.label, q: x.q, a: x.a, p: x.page, source: x.source, url: x.url })) : a.rounds;
  if (mode === 'high') return ai ? ai.keypoints.map((x) => ({ s: x.point, p: x.page, source: x.source, url: x.url })) : a.high;
  return [];
}
async function progress(bookId, tid, ch) {
  const k = `${bookId}:${tid}`;
  const p = (await DB.get('progress', k)) || { k, seen: 0, right: 0, wrong: 0, last: 0 };
  if (ch) { Object.entries(ch).forEach(([x, v]) => { p[x] = (typeof v === 'number' && x !== 'last' ? (p[x] || 0) + v : v); }); p.last = Date.now(); await DB.put('progress', p); await DB.setting('lastTopic', { bookId, tid }); await streakTick(); }
  return p;
}
async function streakTick() {
  const today = new Date().toDateString();
  const s = (await DB.setting('streak')) || { day: '', n: 0, count: 0 };
  if (s.day !== today) { const y = new Date(Date.now() - 864e5).toDateString(); s.n = s.day === y ? s.n + 1 : 1; s.day = today; s.count = 0; }
  s.count++;
  await DB.setting('streak', s);
}

// ---- spaced repetition (SM-2)
async function srsRate(card, bookId, tid, grade) {
  const id = `${bookId}:${tid}:${card.id}`;
  const r = (await DB.get('srs', id)) || { id, ease: 2.5, ivl: 0, reps: 0, due: 0 };
  Object.assign(r, { q: card.q, a: card.a, p: card.p, bookId, tid, source: card.source || '' });
  if (grade < 3) { r.reps = 0; r.ivl = 0; r.due = Date.now() + 10 * 60e3; }
  else {
    r.ivl = r.reps === 0 ? 1 : r.reps === 1 ? (grade === 5 ? 4 : 3) : Math.round(r.ivl * r.ease * (grade === 3 ? 0.8 : grade === 5 ? 1.3 : 1));
    r.reps++;
    r.ease = Math.max(1.3, r.ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
    r.due = Date.now() + r.ivl * 864e5;
  }
  await DB.put('srs', r);
}
const dueCards = async () => (await DB.all('srs')).filter((r) => r.due <= Date.now()).sort((a, b) => a.due - b.due);

// ================================================================ screens
const routes = [];
const route = (re, fn) => routes.push([re, fn]);
let cleanup = null;
async function render() {
  V.stop(); V.keepAwake(false);
  cleanup?.(); cleanup = null;
  await loadAll();
  const hash = decodeURIComponent(location.hash.slice(1) || '/');
  for (const [re, fn] of routes) {
    const m = hash.match(re);
    if (m) { try { await fn(...m.slice(1)); } catch (e) { console.error(e); main.innerHTML = `<div class="card"><h3>Something went wrong</h3><p>${h(e.message)}</p><a class="btn" href="#/">Home</a></div>`; } break; }
  }
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', ('#' + hash).startsWith(a.getAttribute('href')) && (a.getAttribute('href') !== '#/' || hash === '/')));
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', render);

// ---------------- Home: search, due today, books, papers
route(/^\/$/, async () => {
  const due = (await dueCards()).length;
  const streak = (await DB.setting('streak')) || { n: 0, day: '' };
  const last = await DB.setting('lastTopic');
  const lastT = last && (await topicOf(last.bookId, last.tid));
  const ready = books.filter((b) => b.status === 'ready');
  const unfinished = books.filter((b) => b.status !== 'ready');
  main.innerHTML = `
    <form class="search" id="search"><input name="q" type="search" placeholder="Search a topic — e.g. supracondylar fracture" autocomplete="off" enterkeyhint="search"><button class="btn primary">Search</button>
      <button type="button" class="btn icon" id="search-mic" title="Say it">🎤</button></form>
    <div id="sugg"></div>
    <div class="row3">
      <a class="tile" href="#/review"><b>${due}</b><span>cards due today</span></a>
      <div class="tile"><b>${streak.day === new Date().toDateString() || streak.day === new Date(Date.now() - 864e5).toDateString() ? streak.n : 0}🔥</b><span>day streak</span></div>
      <a class="tile" href="#/papers"><b>${papers.length}</b><span>question papers</span></a>
    </div>
    ${lastT ? `<a class="card continue" href="#/t/${last.bookId}/${last.tid}"><span class="muted small">Continue</span><b>${h(lastT.title)}</b></a>` : ''}
    <div class="card"><div class="head"><h3>📚 My books</h3><label class="btn primary small">+ Add book<input type="file" id="add-book" accept=".pdf,.epub,.docx,.txt,.md,application/pdf,application/epub+zip" hidden></label></div>
      ${ready.length || unfinished.length ? '' : '<p class="muted">Add a textbook — PDF, EPUB, Word or text, any size. It stays on this phone.</p>'}
      <ul class="list">${[...unfinished, ...ready].map((b) => `<li><a href="#/b/${b.id}"><b>${h(b.title)}</b><span class="muted small">${b.status === 'ready' ? `${b.pageCount} pages · ${b.topics.length} topics${b.scanned ? ' · scanned' : ''}` : `⏳ ${b.done || 0} / ${b.pageCount || '?'} pages read — tap to continue`}</span></a></li>`).join('')}</ul></div>
    <div class="card"><div class="head"><h3>📝 Question papers</h3><a class="btn small" href="#/papers">Open</a></div>
      <p class="muted small">Previous year papers → questions with answers from your books, how often each topic is asked, and practice.</p></div>
    <div class="card help"><details><summary>ℹ How to use Callus Study</summary><ul>
      <li><b>Search</b> any topic — before rounds or a presentation — then tap <b>🩺 Rounds prep</b> for the questions a professor asks, with answers. <b>🎧 Listen</b> plays them aloud so you can learn walking.</li>
      <li>Every topic has flashcards, MCQs, true/false, fill-in-the-blanks, matching and key points — made on the phone, free. <b>✨ Claude</b> (Settings → API key) makes exam-quality ones, can add questions from outside the book or the web, answers question papers and marks your answers.</li>
      <li>Flashcards come back when you're about to forget them (<b>Review</b>). Add past question papers to see which topics are asked most (🔥).</li></ul></details></div>`;
  const f = $('#search');
  f.onsubmit = (e) => { e.preventDefault(); const q = f.q.value.trim(); if (q) go('#/s/' + encodeURIComponent(q)); };
  f.q.oninput = () => {
    const q = f.q.value.trim().toLowerCase();
    if (q.length < 2) { $('#sugg').innerHTML = ''; return; }
    const hits = [];
    for (const b of ready) for (const t of b.topics) if (t.title.toLowerCase().includes(q)) hits.push({ b, t });
    $('#sugg').innerHTML = hits.length ? `<ul class="list card">${hits.slice(0, 8).map(({ b, t }) => `<li><a href="#/t/${b.id}/${t.id}"><b>${h(t.title)}</b><span class="muted small">${h(b.title)} · p ${t.start}–${t.end}</span></a></li>`).join('')}</ul>` : '';
  };
  $('#search-mic').onclick = async () => {
    if (!V.canListen) return toast('Voice input is not available here — use the keyboard’s 🎤');
    f.q.placeholder = '● Listening…';
    try { const said = await V.listen({ onPartial: (t) => { f.q.value = t; } }); if (said) { f.q.value = said; f.requestSubmit(); } } catch (e) { toast(e.message); }
    f.q.placeholder = 'Search a topic — e.g. supracondylar fracture';
  };
  $('#add-book').onchange = (e) => importUI(e.target.files[0]);
});
async function importUI(file, book) {
  if (!file && !book) return;
  await keepStorage();
  busy(true, 'Opening the book…');
  const t0 = Date.now();
  try {
    const onP = (n, total) => { const eta = n > 5 ? Math.round(((Date.now() - t0) / n) * (total - n) / 1000) : null; busy(true, `Reading page ${n} of ${total}${eta ? ` · about ${eta > 90 ? Math.round(eta / 60) + ' min' : eta + ' s'} left` : ''}\nKeep this screen open.`); };
    const b = book ? await continueImport(book, file, onP) : await addBook(file, onP);
    busy(false);
    toast(`Ready — ${b.topics.length} topics found`);
    if (b.scanned) toast('This book is scanned pictures — pages will be read (OCR) when you open a topic', 5000);
    go('#/b/' + b.id);
  } catch (e) { busy(false); toast(e.message, 5000); render(); }
}

// ---------------- Search: book topics with that name + "a topic from the pages that match best"
route(/^\/s\/(.+)$/, async (q) => {
  main.innerHTML = `<div class="card"><h3>🔎 “${h(q)}”</h3><p class="muted" id="sprog">Searching your books…</p></div>`;
  const r = await searchBooks(q, { limit: 8, onProgress: (n) => { const el = $('#sprog'); if (el) el.textContent = `Searching… ${n} pages`; } });
  const vt = { id: 's' + hash(q.toLowerCase()), title: q, refs: r.pages.map((x) => ({ book: x.book.id, page: x.page })) };
  if (vt.refs.length) await DB.put('kv', { k: 'vt:' + vt.id, v: vt });
  main.innerHTML = `
    ${r.topics.length ? `<div class="card"><h3>Topics</h3><ul class="list">${r.topics.map(({ book, topic }) => `<li><a href="#/t/${book.id}/${topic.id}"><b>${h(topic.title)}</b><span class="muted small">${h(book.title)} · p ${topic.start}–${topic.end}</span></a></li>`).join('')}</ul></div>` : ''}
    ${vt.refs.length ? `<a class="card continue" href="#/t/search/${vt.id}"><span class="muted small">Study the pages that match best</span><b>“${h(q)}”</b><span class="muted small">${r.pages.map((x) => `${h(x.book.title)} p ${x.page}`).slice(0, 4).join(' · ')}</span></a>` : ''}
    ${!r.topics.length && !vt.refs.length ? `<div class="card"><p>Nothing found in your books.</p>${(await AI.hasKey()) ? `<button class="btn primary" id="ai-only">✨ Learn “${h(q)}” with Claude (no book)</button>` : '<p class="muted small">Add a book, or add a Claude key in Settings to learn topics that are not in your books.</p>'}</div>` : ''}`;
  $('#ai-only')?.addEventListener('click', async () => {
    const t = { id: 's' + hash(q.toLowerCase()), title: q, refs: [] };
    await DB.put('kv', { k: 'vt:' + t.id, v: t });
    go(`#/t/search/${t.id}`);
  });
});

// ---------------- a book: its topics
route(/^\/b\/([^/]+)$/, async (bookId) => {
  const b = bookOf(bookId);
  if (!b) return go('#/');
  if (b.status !== 'ready') {
    main.innerHTML = `<div class="card"><h3>${h(b.title)}</h3><p>${b.done || 0} of ${b.pageCount || '?'} pages read.${b.error ? ` <span class="bad">${h(b.error)}</span>` : ''}</p>
      <button class="btn primary" id="cont">Carry on reading</button> <label class="btn">Choose the file again<input type="file" id="again" hidden></label> <button class="btn bad" id="del">Delete</button></div>`;
    $('#cont').onclick = () => importUI(null, b);
    $('#again').onchange = (e) => importUI(e.target.files[0], b);
    $('#del').onclick = async () => { if (confirm('Delete this book?')) { await deleteBook(b.id); go('#/'); } };
    return;
  }
  const prog = Object.fromEntries((await DB.all('progress')).filter((p) => p.k.startsWith(b.id + ':')).map((p) => [p.k.split(':')[1], p]));
  const asked = askedCounts(papers);
  const row = (t) => {
    const p = prog[t.id];
    const a = asked[`${b.id}:${t.id}`];
    const pct = p && p.right + p.wrong ? Math.round((p.right / (p.right + p.wrong)) * 100) : null;
    return `<li class="lv${t.level}"><a href="#/t/${b.id}/${t.id}"><b>${h(t.title)}</b><span class="muted small">p ${t.start}–${t.end}${a ? ` · <span class="hot">🔥 asked ${a.n}×${a.years.size ? ' (' + [...a.years].sort().join(', ') + ')' : ''}</span>` : ''}${pct !== null ? ` · ${pct}% right` : p?.seen ? ' · started' : ''}</span></a></li>`;
  };
  main.innerHTML = `<div class="card"><div class="head"><h3>${h(b.title)}</h3><button class="btn small" id="menu">⋯</button></div>
      <p class="muted small">${b.pageCount} pages · ${b.topics.length} topics</p>
      <input type="search" id="tf" placeholder="Find a topic in this book" autocomplete="off">
      <div class="actions"><a class="btn small" href="#/exam/${b.id}">📝 Mock exam</a></div></div>
    <div class="card"><ul class="list topics" id="tl">${b.topics.map(row).join('')}</ul></div>`;
  $('#tf').oninput = (e) => { const q = e.target.value.toLowerCase(); $('#tl').innerHTML = b.topics.filter((t) => t.title.toLowerCase().includes(q)).map(row).join(''); };
  $('#menu').onclick = async () => {
    const what = prompt('Type: rename · delete', '');
    if (/^ren/i.test(what || '')) { const n = prompt('Book name', b.title); if (n) { b.title = n.trim(); await DB.put('books', b); render(); } }
    if (/^del/i.test(what || '') && confirm(`Delete “${b.title}” and everything made from it?`)) { await deleteBook(b.id); go('#/'); }
  };
});

// ---------------- a topic: all the ways to learn it
route(/^\/t\/([^/]+)\/([^/]+)$/, async (bookId, tid) => {
  const t = await topicOf(bookId, tid);
  if (!t) return go('#/');
  const b = bookOf(bookId);
  const noBook = bookId === 'search' && !t.refs.length;
  // scanned pages: read them first
  if (b?.scanned || (bookId !== 'search' && b)) {
    const pages = await topicPages(bookId, t);
    const empty = pages.filter((p) => p.text.replace(/\s/g, '').length < 25).length;
    if (empty > pages.length * 0.5 && b.hasFile) {
      const key = await AI.hasKey();
      main.innerHTML = `<div class="card"><h3>${h(t.title)}</h3><p>These ${pages.length} pages are pictures (a scanned book), so the text has to be read first.</p>
        <button class="btn primary" id="ocr">${key ? '✨ Read with Claude (best)' : 'Read on the phone (slow, ~5 s a page)'}</button>${key ? ' <button class="btn" id="ocr2">Read on the phone</button>' : ''}</div>`;
      const run = async (ai) => { busy(true, 'Reading pages…'); try { await ocrPages(b, t.start, Math.min(t.end, t.start + 400), { ai: ai ? AI : null, onProgress: (i, n) => busy(true, `Reading page ${i} of ${n}…`) }); await DB.del('sets', `${bookId}:${tid}`); busy(false); render(); } catch (e) { busy(false); toast(e.message, 5000); } };
      $('#ocr').onclick = () => run(key);
      $('#ocr2')?.addEventListener('click', () => run(false));
      return;
    }
  }
  const s = noBook ? { k: `${bookId}:${tid}`, auto: { cards: [], mcqs: [], tf: [], rounds: [], high: [], cloze: [], terms: [] }, ai: (await DB.get('sets', `${bookId}:${tid}`))?.ai } : await getSet(bookId, t);
  if (noBook && s.ai) { s.prefer = 'ai'; }
  const key = await AI.hasKey();
  const p = await progress(bookId, tid);
  const asked = askedCounts(papers)[`${bookId}:${tid}`];
  const n = (m) => itemsOf(s, m).length;
  const modes = [
    ['rounds', '🩺', 'Rounds prep', 'viva questions + answers'], ['listen', '🎧', 'Listen', 'a teacher talks you through it'],
    ['cards', '🃏', 'Flashcards', `${n('cards')} cards`], ['mcq', '✅', 'MCQs', `${n('mcq')} questions`], ['tf', '⚖', 'True / false', `${n('tf')}`],
    ['fill', '✍', 'Fill the blanks', `${s.auto.cloze.length}`], ['match', '🔗', 'Match', ''], ['high', '⭐', 'Key points', `${n('high')}`],
    ['ask', '💬', 'Ask a doubt', key ? 'Claude, with the book' : 'from the book'], ['read', '📖', 'Read', bookId === 'search' ? `${t.refs.length} pages` : `p ${t.start}–${t.end}`],
  ];
  main.innerHTML = `
    <div class="card"><div class="muted small">${bookId === 'search' ? 'Search topic' : h(b.title)}</div><h2>${h(t.title)}</h2>
      ${asked ? `<p class="hot small">🔥 Asked ${asked.n}× in your papers${asked.years.size ? ' (' + [...asked.years].sort().join(', ') + ')' : ''}</p>` : ''}
      <p class="muted small">${p.right + p.wrong ? `${p.right} right · ${p.wrong} wrong so far` : 'Not started'}${s.ai ? ` · ✨ Claude set (${{ book: 'book only', beyond: '+ Claude’s knowledge', web: '+ web' }[s.ai.scope] || ''})` : ''}</p>
      ${s.ai && !noBook ? `<div class="seg small"><button class="${useAI(s) ? 'on' : ''}" data-pref="ai">✨ Claude’s</button><button class="${useAI(s) ? '' : 'on'}" data-pref="auto">Free (on phone)</button></div>` : ''}</div>
    <div class="modes">${modes.filter(([m]) => !(noBook && ['fill', 'match', 'read'].includes(m))).map(([m, i, l, sub]) => `<a class="mode" href="#/t/${bookId}/${tid}/${m}"><span class="mi">${i}</span><b>${l}</b><span class="muted small">${sub}</span></a>`).join('')}</div>
    <div class="card ai-box"><h3>✨ Make with Claude</h3>
      ${key ? `<p class="muted small">Exam-quality flashcards, MCQs, viva questions and key points from these pages.</p>
        <div class="col"><button class="btn primary" data-make="book">From the book only</button><button class="btn" data-make="beyond">Book + Claude’s own knowledge</button><button class="btn" data-make="web">Book + Claude + the web</button></div>`
        : '<p class="muted small">Add your Claude API key in <a href="#/settings">Settings</a> to make exam-quality questions, ask questions beyond the book or from the web, and get a spoken lecture.</p>'}</div>
    ${asked ? `<div class="card"><h3>Asked before</h3><ul class="plain">${asked.qs.map((q) => `<li>${q.year ? `<b>${q.year}</b> · ` : ''}${h(q.q)}${q.marks ? ` <span class="muted">(${q.marks})</span>` : ''}</li>`).join('')}</ul></div>` : ''}`;
  main.querySelectorAll('[data-pref]').forEach((x) => { x.onclick = async () => { s.prefer = x.dataset.pref; await DB.put('sets', s); render(); }; });
  main.querySelectorAll('[data-make]').forEach((x) => { x.onclick = () => makeAI(bookId, t, s, x.dataset.make); });
});
async function makeAI(bookId, t, s, scope) {
  const text = bookId === 'search' && !t.refs.length ? '(No textbook pages — use your own knowledge of the topic; every item has source "claude".)' : await topicText(bookId, t);
  const cost = AI.estimate(text.length);
  if (cost > 0.3 && !confirm(`These pages are long — this will cost about $${cost.toFixed(2)} on your Claude account. Go ahead?`)) return;
  busy(true, `Claude is reading ${bookId === 'search' ? 'the topic' : `${Math.round(text.length / 2000)} pages`} and writing questions…\nThis takes about a minute.`);
  try {
    const ai = await AI.makeSet({ title: t.title, text, scope: bookId === 'search' && !t.refs.length ? 'beyond' : scope, rounds: true });
    s.ai = { ...ai, scope, at: Date.now() };
    s.prefer = 'ai';
    await DB.put('sets', s);
    busy(false);
    toast(`✨ ${ai.flashcards.length} cards, ${ai.mcqs.length} MCQs, ${ai.viva.length} viva questions`);
    render();
  } catch (e) { busy(false); toast(e.message, 6000); }
}

// ---------------- the modes
route(/^\/t\/([^/]+)\/([^/]+)\/(\w+)$/, async (bookId, tid, mode) => {
  const t = await topicOf(bookId, tid);
  if (!t) return go('#/');
  const s = bookId === 'search' && !t.refs.length ? { auto: { cards: [], mcqs: [], tf: [], rounds: [], high: [], cloze: [], terms: [] }, ...(await DB.get('sets', `${bookId}:${tid}`)) } : await getSet(bookId, t);
  const back = `<a class="back" href="#/t/${bookId}/${tid}">‹ ${h(t.title)}</a>`;
  const M = { rounds: roundsMode, listen: listenMode, cards: cardsMode, mcq: mcqMode, tf: tfMode, fill: fillMode, match: matchMode, high: highMode, ask: askMode, read: readMode }[mode];
  if (!M) return go(`#/t/${bookId}/${tid}`);
  await M({ bookId, tid, t, s, back });
});

// 🩺 Rounds prep: the viva sequence; tap to show answer; play all aloud; one-page sheet
async function roundsMode({ bookId, tid, t, s, back }) {
  const items = itemsOf(s, 'rounds');
  const high = itemsOf(s, 'high').slice(0, 12);
  main.innerHTML = `${back}<div class="card"><h2>🩺 Rounds prep</h2><p class="muted small">Questions a professor asks on rounds or after a presentation. Try to answer, then tap to see.</p>
      <div class="actions"><button class="btn primary" id="play">🔊 Play all aloud</button><button class="btn" id="handsfree">🎤 Quiz me by voice</button><button class="btn" id="sheet">🖨 One-page sheet</button></div></div>
    ${items.length ? items.map((x, i) => `<details class="card viva"><summary><span class="lab">${h(x.label)}</span> ${h(x.q)}</summary><div class="ans">${nl(x.a)}</div><div class="foot">${srcTag(x)} <button class="linkish" data-rate="${i}" data-g="1">✓ knew it</button> <button class="linkish" data-rate="${i}" data-g="0">✗ didn’t</button></div></details>`).join('')
      : '<div class="card"><p>No viva questions could be made from these pages. Try ✨ Make with Claude.</p></div>'}
    ${high.length ? `<div class="card"><h3>⭐ Must-know points</h3><ul class="plain">${high.map((x) => `<li>${h(x.s)} ${srcTag(x)}</li>`).join('')}</ul></div>` : ''}`;
  main.querySelectorAll('[data-rate]').forEach((b) => { b.onclick = async () => { await progress(bookId, tid, b.dataset.g === '1' ? { right: 1, seen: 1 } : { wrong: 1, seen: 1 }); b.closest('details').classList.add(b.dataset.g === '1' ? 'ok' : 'no'); b.closest('details').open = false; }; });
  $('#play').onclick = async (e) => {
    const btn = e.currentTarget;
    if (btn.dataset.on) { V.stop(); btn.dataset.on = ''; btn.textContent = '🔊 Play all aloud'; V.keepAwake(false); return; }
    btn.dataset.on = '1'; btn.textContent = '⏹ Stop'; V.keepAwake(true);
    for (const x of items) {
      if (!btn.dataset.on) break;
      if (!(await V.speak(`${x.label}. ${x.q}`))) break;
      await new Promise((r) => setTimeout(r, 4000)); // time to think
      if (!btn.dataset.on) break;
      if (!(await V.speak('Answer. ' + x.a.replace(/•/g, '')))) break;
      await new Promise((r) => setTimeout(r, 1200));
    }
    btn.dataset.on = ''; btn.textContent = '🔊 Play all aloud'; V.keepAwake(false);
  };
  $('#handsfree').onclick = () => go(`#/t/${bookId}/${tid}/listen?quiz`);
  $('#sheet').onclick = () => {
    const w = document.createElement('div');
    w.className = 'print-sheet';
    w.innerHTML = `<h1>${h(t.title)}</h1>${high.length ? `<h2>Key points</h2><ul>${high.map((x) => `<li>${h(x.s)}</li>`).join('')}</ul>` : ''}<h2>Likely questions</h2>${items.map((x) => `<p><b>${h(x.label)} — ${h(x.q)}</b><br>${nl(x.a)}</p>`).join('')}`;
    document.body.appendChild(w);
    window.print();
    setTimeout(() => w.remove(), 1000);
  };
}

// 🎧 Listen: a teacher talks you through the topic, stops to ask, listens to your answer, takes your questions
async function listenMode({ bookId, tid, t, s, back }) {
  const quizOnly = location.hash.includes('?quiz');
  const key = await AI.hasKey();
  let segs = s.lecture?.segments;
  if (!segs || quizOnly) segs = quizOnly ? itemsOf(s, 'rounds').concat(itemsOf(s, 'cards').slice(0, 15)).map((x) => ({ say: '', ask: x.q, answer: x.a })) : offlineLecture(t, s);
  let i = 0, playing = false, handsfree = true;
  const rate = (await DB.setting('rate')) || 1;
  V.setPrefs({ rate, voice: (await DB.setting('voice')) || '' });
  main.innerHTML = `${back}<div class="card teach"><h2>🎧 ${quizOnly ? 'Quiz me by voice' : 'Listen'}</h2>
      <p class="muted small">${quizOnly ? 'I ask, you answer out loud, I tell you if you’re right.' : s.lecture ? '✨ Lecture written by Claude for these pages.' : 'Read from the key sentences of the book.'} Say “repeat”, “next”, “slower”, “stop”, or ask a question any time you tap 🎤.</p>
      ${!quizOnly && key && !s.lecture && bookId !== 'search' ? '<button class="btn" id="mklec">✨ Have Claude write a proper lecture</button>' : ''}
      <div class="now" id="now"></div><div class="heard muted small" id="heard"></div>
      <div class="controls"><button class="btn" id="prev">⏮</button><button class="btn primary big" id="pp">▶ Start</button><button class="btn" id="nx">⏭</button><button class="btn" id="mic">🎤</button></div>
      <div class="actions small"><label><input type="checkbox" id="hf" checked> Wait for my answers</label> <span>Speed <button class="btn small" id="slow">−</button> <b id="rate">${rate.toFixed(1)}×</b> <button class="btn small" id="fast">+</button></span></div>
      <p class="muted small">iPhone: keep the screen on (speech stops when the phone locks). Headphones work.</p>
      <div class="prog"><div id="bar"></div></div></div>`;
  const now = $('#now'), heard = $('#heard'), pp = $('#pp');
  const show = () => { const x = segs[i]; now.innerHTML = x ? `${x.say ? `<p>${h(x.say)}</p>` : ''}${x.ask ? `<p class="ask">❓ ${h(x.ask)}</p>` : ''}` : '<p>🎉 That’s the whole topic.</p>'; $('#bar').style.width = `${Math.round((i / Math.max(1, segs.length)) * 100)}%`; };
  show();
  const stopAll = () => { playing = false; V.stop(); pp.textContent = '▶ Play'; V.keepAwake(false); };
  cleanup = stopAll;
  async function hear(prompt) {
    heard.textContent = '● listening…';
    try { const said = await V.listen({ onPartial: (x) => { heard.textContent = '● ' + x; } }); heard.textContent = said ? `You: “${said}”` : ''; return said; } catch (e) { heard.textContent = e.message; return ''; } finally { void prompt; }
  }
  async function doubt(q) {
    heard.textContent = `You asked: “${q}”`;
    let reply = '';
    if (key) {
      now.insertAdjacentHTML('beforeend', '<p class="reply" id="rep">…</p>');
      try {
        reply = await AI.tutor({ title: t.title, text: bookId === 'search' && !t.refs.length ? '(no textbook pages)' : await topicText(bookId, t), history: [{ role: 'user', content: q + '\n\n(I am listening, not reading: answer in 2–5 spoken sentences.)' }], onText: (x) => { const r = $('#rep'); if (r) r.textContent = (r.textContent === '…' ? '' : r.textContent) + x; } });
      } catch (e) { reply = e.message; }
    } else {
      const pages = (await topicPages(bookId, t)).map((p) => ({ book: bookOf(p.book) || { title: '' }, page: p.n, raw: p, score: 1 }));
      const best = bookAnswer(q, pages, 2);
      reply = best.length ? best.map((x) => x.s).join(' ') : 'I could not find that in these pages.';
      now.insertAdjacentHTML('beforeend', `<p class="reply">${h(reply)}</p>`);
    }
    await V.speak(reply);
  }
  async function loop() {
    playing = true; pp.textContent = '⏸ Pause'; V.keepAwake(true);
    while (playing && i < segs.length) {
      const x = segs[i];
      show();
      if (x.say && !(await V.speak(x.say))) break;
      if (!playing) break;
      if (x.ask) {
        if (!(await V.speak('Question. ' + x.ask))) break;
        if (handsfree && V.canListen) {
          const said = await hear();
          if (!playing) break;
          const c = V.command(said);
          if (c.cmd === 'pause') { stopAll(); break; }
          if (c.cmd === 'repeat') continue;
          if (c.cmd === 'back') { i = Math.max(0, i - 1); continue; }
          if (c.cmd === 'slower' || c.cmd === 'faster') { setRate(c.cmd === 'slower' ? -0.1 : 0.1); continue; }
          if (c.cmd === 'question') { await doubt(c.text); continue; }
          const right = c.cmd === 'answer' && fuzzyEq(said, x.answer.split('\n')[0]) || (c.cmd === 'answer' && x.answer.length > 60 && fuzzyEq(said, x.answer));
          if (c.cmd === 'answer') await progress(bookId, tid, right ? { right: 1, seen: 1 } : { wrong: 1, seen: 1 });
          await V.speak((right ? 'Correct! ' : c.cmd === 'answer' ? 'Not quite. ' : '') + 'The answer is: ' + x.answer.replace(/•/g, ''));
        } else {
          await new Promise((r) => setTimeout(r, 5000));
          if (!playing) break;
          await V.speak('Answer: ' + x.answer.replace(/•/g, ''));
        }
      }
      if (playing) i++;
    }
    if (i >= segs.length) { show(); await V.speak('That is the whole topic. Well done.'); stopAll(); }
  }
  pp.onclick = () => { if (playing) stopAll(); else loop(); };
  $('#nx').onclick = () => { V.stop(); i = Math.min(segs.length, i + 1); show(); if (playing) { playing = false; setTimeout(loop, 50); } };
  $('#prev').onclick = () => { V.stop(); i = Math.max(0, i - 1); show(); if (playing) { playing = false; setTimeout(loop, 50); } };
  $('#hf').onchange = (e) => { handsfree = e.target.checked; };
  const setRate = async (d) => { const r = Math.min(2, Math.max(0.6, +(V.setPrefs, (await DB.setting('rate')) || 1) + d)); await DB.setting('rate', +r.toFixed(1)); V.setPrefs({ rate: r }); $('#rate').textContent = r.toFixed(1) + '×'; };
  $('#slow').onclick = () => setRate(-0.1);
  $('#fast').onclick = () => setRate(0.1);
  $('#mic').onclick = async () => {
    const was = playing; stopAll();
    const said = await hear();
    const c = V.command(said);
    if (c.cmd === 'next') i++;
    else if (c.cmd === 'back') i = Math.max(0, i - 1);
    else if (c.cmd === 'slower' || c.cmd === 'faster') setRate(c.cmd === 'slower' ? -0.1 : 0.1);
    else if (c.cmd === 'question' || c.cmd === 'answer') await doubt(said);
    show();
    if (was && c.cmd !== 'pause') loop();
  };
  $('#mklec')?.addEventListener('click', async () => {
    busy(true, 'Claude is writing a lecture for this topic…');
    try { s.lecture = await AI.lecture({ title: t.title, text: await topicText(bookId, t), scope: s.ai?.scope || 'book' }); await DB.put('sets', s); busy(false); render(); } catch (e) { busy(false); toast(e.message, 6000); }
  });
}
function offlineLecture(t, s) {
  const high = itemsOf(s, 'high');
  const rounds = itemsOf(s, 'rounds');
  const segs = [{ say: `Let's go through ${t.title}.`, ask: '', answer: '' }];
  const chunks = [];
  for (let i = 0; i < high.length; i += 2) chunks.push(high.slice(i, i + 2).map((x) => x.s).join(' '));
  chunks.forEach((c, i) => {
    const q = (i + 1) % 2 === 0 ? rounds[Math.floor(i / 2)] : null;
    segs.push({ say: c, ask: q?.q || '', answer: q?.a || '' });
  });
  rounds.slice(Math.ceil(chunks.length / 2)).forEach((q) => segs.push({ say: '', ask: q.q, answer: q.a }));
  return segs;
}

// 🃏 Flashcards with spaced repetition
async function cardsMode({ bookId, tid, s, back }) {
  const all = itemsOf(s, 'cards');
  const srs = Object.fromEntries((await DB.all('srs')).filter((r) => r.id.startsWith(`${bookId}:${tid}:`)).map((r) => [r.id.split(':').pop(), r]));
  const queue = [...all.filter((c) => srs[c.id] && srs[c.id].due <= Date.now()), ...all.filter((c) => !srs[c.id])];
  flashRunner({ queue, back, title: '🃏 Flashcards', rate: (c, g) => srsRate(c, bookId, tid, g).then(() => progress(bookId, tid, g >= 3 ? { right: 1, seen: 1 } : { wrong: 1, seen: 1 })), total: all.length });
}
function flashRunner({ queue, back, title, rate, total }) {
  let i = 0;
  const draw = () => {
    const c = queue[i];
    if (!c) { main.innerHTML = `${back}<div class="card"><h2>${title}</h2><p>🎉 All done for now${total ? ` (${total} cards in this topic)` : ''}. They’ll come back in Review when it’s time.</p><a class="btn" href="#/review">Review all due cards</a></div>`; return; }
    main.innerHTML = `${back}<div class="muted small center">${i + 1} / ${queue.length}</div>
      <div class="flash" id="fc"><div class="face front">${nl(c.q)}</div><div class="face backf">${nl(c.a)}<div class="foot">${srcTag(c)}</div></div></div>
      <div class="actions center" id="acts"><button class="btn primary big" id="flip">Show answer</button> <button class="btn icon" id="say">🔊</button></div>`;
    const fc = $('#fc');
    const flip = () => { fc.classList.add('flipped'); $('#acts').innerHTML = `<button class="btn g0" data-g="1">Again</button><button class="btn g3" data-g="3">Hard</button><button class="btn g4 primary" data-g="4">Good</button><button class="btn g5" data-g="5">Easy</button>`;
      $('#acts').querySelectorAll('[data-g]').forEach((b) => { b.onclick = async () => { await rate(c, +b.dataset.g); if (+b.dataset.g < 3) queue.push(c); i++; draw(); }; }); };
    fc.onclick = flip; $('#flip').onclick = flip;
    $('#say').onclick = () => V.speak(fc.classList.contains('flipped') ? c.a : c.q);
  };
  draw();
}

// ✅ MCQs (also used by the mock exam)
async function mcqMode({ bookId, tid, s, back }) {
  const qs = shuffle(itemsOf(s, 'mcq'), Date.now() % 1000);
  if (!qs.length) { main.innerHTML = `${back}<div class="card"><p>No MCQs could be made from these pages. Try ✨ Make with Claude.</p></div>`; return; }
  mcqRunner({ qs, back, onAnswer: (ok) => progress(bookId, tid, ok ? { right: 1, seen: 1 } : { wrong: 1, seen: 1 }), bookId, tid });
}
function mcqRunner({ qs, back, onAnswer, timer, title = '✅ MCQs', bookId, tid }) {
  let i = 0, right = 0;
  const wrongs = [];
  const t0 = Date.now();
  let tick = null;
  if (timer) { tick = setInterval(() => { const left = timer * 60e3 - (Date.now() - t0); const el = $('#timer'); if (el) el.textContent = `⏱ ${Math.max(0, Math.floor(left / 60000))}:${String(Math.max(0, Math.floor(left / 1000) % 60)).padStart(2, '0')}`; if (left <= 0) { clearInterval(tick); i = qs.length; draw(); } }, 1000); cleanup = () => clearInterval(tick); }
  const draw = () => {
    const q = qs[i];
    if (!q) {
      clearInterval(tick);
      main.innerHTML = `${back}<div class="card"><h2>${right} / ${qs.length} right (${Math.round((right / qs.length) * 100)}%)</h2>
        ${wrongs.length ? `<h3>Look at these again</h3>${wrongs.map((w) => `<div class="rev"><p><b>${h(w.q)}</b></p><p class="good">✓ ${h(w.options[w.answer])}</p><p class="muted small">${h(w.why || '')} ${srcTag(w)}</p></div>`).join('')}` : '<p>🎉 All correct!</p>'}
        <div class="actions"><button class="btn primary" id="again">Try again</button></div></div>`;
      $('#again').onclick = () => render();
      return;
    }
    main.innerHTML = `${back}<div class="muted small center">${i + 1} / ${qs.length} · ${right} right <span id="timer"></span></div>
      <div class="card q"><p class="qt">${nl(q.q)}</p><div class="opts">${q.options.map((o, j) => `<button class="opt" data-j="${j}"><b>${'ABCD'[j] || j + 1}</b> ${h(o)}</button>`).join('')}</div><div id="why"></div></div>`;
    main.querySelectorAll('.opt').forEach((b) => {
      b.onclick = async () => {
        if (main.querySelector('.opt.sel')) return;
        const j = +b.dataset.j, ok = j === q.answer;
        b.classList.add('sel', ok ? 'right' : 'wrong');
        main.querySelector(`.opt[data-j="${q.answer}"]`).classList.add('right');
        if (ok) right++; else wrongs.push(q);
        await onAnswer?.(ok, q);
        $('#why').innerHTML = `<p class="${ok ? 'good' : 'bad'}">${ok ? '✓ Correct' : '✗ Not quite'}</p>${q.why ? `<p class="muted small">${h(q.why)}</p>` : ''}<div class="foot">${srcTag(q)}${bookId ? ` <a class="linkish" href="#/t/${bookId}/${tid}/ask?q=${encodeURIComponent('Explain: ' + q.q + ' — answer: ' + q.options[q.answer])}">💬 Explain</a>` : ''}</div><button class="btn primary" id="next">Next ›</button>`;
        $('#next').onclick = () => { i++; draw(); };
      };
    });
  };
  draw();
}
// ⚖ True / false
async function tfMode({ bookId, tid, s, back }) {
  const qs = shuffle(itemsOf(s, 'tf'), 5).map((x) => ({ q: x.s, options: ['True', 'False'], answer: x.answer ? 0 : 1, why: x.why, p: x.p, source: x.source, url: x.url }));
  if (!qs.length) { main.innerHTML = `${back}<div class="card"><p>Nothing to ask here yet.</p></div>`; return; }
  mcqRunner({ qs, back, title: '⚖ True / false', onAnswer: (ok) => progress(bookId, tid, ok ? { right: 1, seen: 1 } : { wrong: 1, seen: 1 }), bookId, tid });
}
// ✍ Fill in the blanks (type the missing words)
async function fillMode({ bookId, tid, s, back }) {
  const qs = shuffle(s.auto.cloze, 9);
  let i = 0, right = 0;
  const draw = () => {
    const q = qs[i];
    if (!q) { main.innerHTML = `${back}<div class="card"><h2>${right} / ${qs.length} right</h2><button class="btn primary" onclick="location.reload()">Again</button></div>`; return; }
    main.innerHTML = `${back}<div class="muted small center">${i + 1} / ${qs.length}</div><div class="card q"><p class="qt">${h(q.q)}</p>
      <form id="ff"><input name="a" autocomplete="off" autocapitalize="off" placeholder="Missing word(s)"><button class="btn primary">Check</button> <button type="button" class="btn" id="skip">Show</button></form><div id="why"></div></div>`;
    const f = $('#ff');
    f.a.focus();
    const reveal = async (ok) => { if (ok) right++; await progress(bookId, tid, ok ? { right: 1, seen: 1 } : { wrong: 1, seen: 1 }); $('#why').innerHTML = `<p class="${ok ? 'good' : 'bad'}">${ok ? '✓ Correct' : '✗'} — <b>${h(q.a)}</b></p><p class="muted small">${srcTag(q)}</p><button class="btn primary" id="next">Next ›</button>`; $('#next').onclick = () => { i++; draw(); }; f.querySelectorAll('button').forEach((b) => { b.disabled = true; }); };
    f.onsubmit = (e) => { e.preventDefault(); reveal(fuzzyEq(f.a.value, q.a)); };
    $('#skip').onclick = () => reveal(false);
  };
  if (!qs.length) { main.innerHTML = `${back}<div class="card"><p>No blanks could be made from these pages.</p></div>`; return; }
  draw();
}
// 🔗 Match terms with meanings
async function matchMode({ bookId, tid, s, back }) {
  let round = 0;
  const draw = () => {
    const r = matchRound(s.auto, round);
    if (!r) { main.innerHTML = `${back}<div class="card"><p>Not enough definitions in these pages to make a matching game.</p></div>`; return; }
    let pick = null, done = 0, miss = 0;
    main.innerHTML = `${back}<div class="card"><h2>🔗 Match</h2><p class="muted small">Tap a term, then its meaning.</p><div class="match"><div>${r.left.map((x) => `<button class="mt" data-id="${x.id}" data-side="l">${h(x.t)}</button>`).join('')}</div><div>${r.right.map((x) => `<button class="mt" data-id="${x.id}" data-side="r">${h(x.t)}</button>`).join('')}</div></div><div id="res"></div></div>`;
    main.querySelectorAll('.mt').forEach((b) => {
      b.onclick = async () => {
        if (b.classList.contains('done')) return;
        if (!pick || pick.dataset.side === b.dataset.side) { main.querySelectorAll('.mt.sel').forEach((x) => x.classList.remove('sel')); pick = b; b.classList.add('sel'); return; }
        if (pick.dataset.id === b.dataset.id) { pick.classList.add('done'); b.classList.add('done'); done++; } else { miss++; b.classList.add('shake'); setTimeout(() => b.classList.remove('shake'), 400); }
        pick.classList.remove('sel'); pick = null;
        if (done === r.left.length) { await progress(bookId, tid, { right: done, wrong: miss, seen: 1 }); $('#res').innerHTML = `<p class="good">Done with ${miss} miss${miss === 1 ? '' : 'es'}.</p><button class="btn primary" id="more">Another round</button>`; $('#more').onclick = () => { round++; draw(); }; }
      };
    });
  };
  draw();
}
// ⭐ Key points
async function highMode({ s, back }) {
  const items = itemsOf(s, 'high');
  main.innerHTML = `${back}<div class="card"><div class="head"><h2>⭐ Key points</h2><button class="btn small" id="say">🔊 Read aloud</button></div>
    ${s.ai?.summary && useAI(s) ? `<p>${nl(s.ai.summary)}</p>` : ''}
    <ul class="plain">${items.map((x) => `<li>${h(x.s)} ${srcTag(x)}</li>`).join('') || '<li class="muted">Nothing stood out — try ✨ Make with Claude.</li>'}</ul>
    ${s.auto.terms?.length ? `<h3>Key terms</h3><p>${s.auto.terms.map((x) => `<span class="chip">${h(x)}</span>`).join(' ')}</p>` : ''}</div>`;
  $('#say').onclick = (e) => { if (V.speaking()) { V.stop(); e.target.textContent = '🔊 Read aloud'; return; } e.target.textContent = '⏹ Stop'; V.speak(items.map((x) => x.s).join(' ')).then(() => { e.target.textContent = '🔊 Read aloud'; }); };
}
// 💬 Ask a doubt (Claude with the topic's pages; without a key, the best sentences from the book)
async function askMode({ bookId, tid, t, back }) {
  const key = await AI.hasKey();
  const hist = (await DB.setting('chat:' + bookId + ':' + tid)) || [];
  const pre = new URLSearchParams(location.hash.split('?')[1] || '').get('q') || '';
  main.innerHTML = `${back}<div class="card"><h2>💬 Ask a doubt</h2><p class="muted small">${key ? 'Claude answers from these pages (and its own knowledge when you tick it), citing pages.' : 'Answers come from the best matching sentences of these pages. Add a Claude key in Settings for real answers.'}</p>
      <div class="chat" id="chat">${hist.map((m) => `<div class="msg ${m.role}">${nl(typeof m.content === 'string' ? m.content.replace(/\n\n\(I am listening[^)]*\)$/, '') : '')}</div>`).join('')}</div>
      <form id="cf" class="ask"><textarea name="q" rows="2" placeholder="e.g. Why is cubitus varus the most common late complication?">${h(pre)}</textarea>
        <div class="actions"><button class="btn primary">Ask</button><button type="button" class="btn icon" id="cmic">🎤</button>${key ? '<label class="small"><input type="checkbox" name="web"> also search the web</label>' : ''}<button type="button" class="btn small" id="clear">Clear</button></div></form></div>`;
  const chat = $('#chat'), f = $('#cf');
  const add = (role, text) => { const d = document.createElement('div'); d.className = 'msg ' + role; d.textContent = text; chat.appendChild(d); d.scrollIntoView({ block: 'end' }); return d; };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const q = f.q.value.trim();
    if (!q) return;
    f.q.value = '';
    add('user', q);
    const out = add('assistant', '…');
    if (key) {
      const history = [...hist, { role: 'user', content: q }];
      try {
        const text = bookId === 'search' && !t.refs.length ? '(no textbook pages)' : await topicText(bookId, t);
        let first = true;
        const reply = await AI.tutor({ title: t.title, text, history, web: f.web?.checked, onText: (x) => { out.textContent = (first ? '' : out.textContent) + x; first = false; } });
        out.textContent = reply;
        hist.push({ role: 'user', content: q }, { role: 'assistant', content: reply });
        await DB.setting('chat:' + bookId + ':' + tid, hist.slice(-20));
      } catch (err) { out.textContent = '⚠ ' + err.message; }
    } else {
      const pages = (await topicPages(bookId, t)).map((p) => ({ book: bookOf(p.book) || { title: '' }, page: p.n, raw: p, score: 1 }));
      const best = bookAnswer(q, pages, 4);
      out.innerHTML = best.length ? best.map((x) => `<p>${h(x.s)} <span class="src book">📚 p ${x.p}</span></p>`).join('') : 'Nothing in these pages answers that.';
    }
  };
  $('#cmic').onclick = async () => { try { const said = await V.listen({ onPartial: (x) => { f.q.value = x; } }); if (said) f.requestSubmit(); } catch (err) { toast(err.message); } };
  $('#clear').onclick = async () => { await DB.setting('chat:' + bookId + ':' + tid, []); render(); };
  if (pre) f.requestSubmit();
}
// 📖 Read: the text, with page pictures for figures
async function readMode({ bookId, t, back }) {
  const pages = cleanPages(await topicPages(bookId, t));
  const b = bookOf(bookId);
  main.innerHTML = `${back}<div class="card reader"><div class="head"><h2>📖 ${h(t.title)}</h2><button class="btn small" id="say">🔊</button></div>
    ${pages.map((p) => `<div class="pg"><div class="pgno">Page ${p.n}${b?.hasFile ? ` <button class="linkish" data-img="${p.n}">🖼 show page</button>` : ''}</div><div class="pgimg" id="img${p.n}"></div>${p.text.split('\n').map((x) => `<p>${h(x)}</p>`).join('')}</div>`).join('')}</div>`;
  main.querySelectorAll('[data-img]').forEach((x) => { x.onclick = async () => { const box = $('#img' + x.dataset.img); if (box.firstChild) { box.innerHTML = ''; return; } box.textContent = 'Loading…'; const c = await renderPage(b, +x.dataset.img, 1.5); box.innerHTML = ''; if (c) { c.style.width = '100%'; box.appendChild(c); } }; });
  $('#say').onclick = () => { if (V.speaking()) return V.stop(); V.speak(pages.map((p) => p.text).join(' ')); };
}

// ---------------- Review: every card that's due
route(/^\/review$/, async () => {
  const due = await dueCards();
  flashRunner({ queue: due.map((r) => ({ ...r, id: r.id.split(':').pop() })), back: '<a class="back" href="#/">‹ Home</a>', title: '🔁 Review', rate: (c, g) => srsRate(c, c.bookId, c.tid, g) });
});

// ---------------- Mock exam from a book's topics
route(/^\/exam\/([^/]+)$/, async (bookId) => {
  const b = bookOf(bookId);
  main.innerHTML = `<a class="back" href="#/b/${bookId}">‹ ${h(b.title)}</a><div class="card"><h2>📝 Mock exam</h2>
    <form id="ex"><p class="muted small">Pick the topics (chapters include their sections).</p>
    <div class="pick">${b.topics.filter((t) => t.level === 0).map((t) => `<label><input type="checkbox" name="t" value="${t.id}"> ${h(t.title)}</label>`).join('')}</div>
    <div class="actions"><label>Questions <select name="n"><option>10</option><option selected>20</option><option>50</option><option>100</option></select></label>
    <label>Time <select name="min"><option value="0">no limit</option><option value="10">10 min</option><option value="20" selected>20 min</option><option value="60">60 min</option></select></label></div>
    <button class="btn primary">Start</button></form></div>`;
  $('#ex').onsubmit = async (e) => {
    e.preventDefault();
    const ids = [...e.target.querySelectorAll('input[name=t]:checked')].map((x) => x.value);
    if (!ids.length) return toast('Pick at least one topic');
    const chosen = b.topics.filter((t) => ids.includes(t.id) || b.topics.some((c) => ids.includes(c.id) && c.level === 0 && t.level > 0 && t.start >= c.start && t.end <= c.end));
    busy(true, 'Making the questions…');
    const pool = [];
    for (const t of chosen) { const s = await getSet(bookId, t); pool.push(...itemsOf(s, 'mcq').map((q) => ({ ...q, tid: t.id }))); }
    busy(false);
    const qs = shuffle(pool, Date.now() % 997).slice(0, +e.target.n.value);
    if (!qs.length) return toast('No MCQs in those topics');
    mcqRunner({ qs, back: `<a class="back" href="#/b/${bookId}">‹ ${h(b.title)}</a>`, title: '📝 Mock exam', timer: +e.target.min.value, onAnswer: (ok, q) => progress(bookId, q.tid, ok ? { right: 1, seen: 1 } : { wrong: 1, seen: 1 }) });
  };
});

// ---------------- Question papers
route(/^\/papers$/, async () => {
  const key = await AI.hasKey();
  const asked = askedCounts(papers);
  const top = Object.entries(asked).sort((a, b) => b[1].n - a[1].n).slice(0, 12);
  main.innerHTML = `<div class="card"><div class="head"><h2>📝 Question papers</h2><label class="btn primary small">+ Add paper<input type="file" id="addp" accept="application/pdf,image/*,.txt" multiple hidden></label></div>
      <p class="muted small">PDF, photo of the paper, or text. ${key ? 'Claude reads photos and scanned papers.' : 'Photos are read on the phone (OCR) — add a Claude key in Settings for much better reading.'}</p>
      <button class="btn small" id="paste">Paste questions instead</button></div>
    ${papers.length ? `<div class="card"><ul class="list">${papers.map((p) => `<li><a href="#/p/${p.id}"><b>${h(p.title)}</b><span class="muted small">${p.year || ''} · ${p.questions.length} questions</span></a></li>`).join('')}</ul>
      <div class="actions"><a class="btn" href="#/practice">🎯 Practise all questions</a>${key ? '<a class="btn" href="#/predict">🔮 Likely questions this year</a>' : ''}</div></div>` : ''}
    ${top.length ? `<div class="card"><h3>🔥 Most asked topics</h3><ul class="list">${top.map(([k, v]) => { const [bid, tid] = k.split(':'); const t = bookOf(bid)?.topics.find((x) => x.id === tid); return t ? `<li><a href="#/t/${bid}/${tid}"><b>${h(t.title)}</b><span class="hot small">asked ${v.n}× ${[...v.years].sort().join(', ')}</span></a></li>` : ''; }).join('')}</ul></div>` : ''}`;
  $('#addp').onchange = async (e) => {
    for (const file of e.target.files) {
      busy(true, `Reading ${file.name}…`);
      try {
        const r = await readPaper(file, { ai: key ? AI : null, onProgress: (x) => busy(true, `Reading ${file.name}… ${Math.round(x * 100)}%`) });
        const questions = r.questions || parseQuestions(r.text);
        if (!questions.length) throw new Error(`No questions found in ${file.name}`);
        await DB.put('papers', { id: 'p' + uid(), title: r.title, year: r.year, questions, added: Date.now() });
      } catch (err) { toast(err.message, 5000); }
    }
    busy(true, 'Finding each question in your books…');
    await loadAll();
    await linkPapers(papers, books.filter((b) => b.status === 'ready'), (i, n) => busy(true, `Finding question ${i} of ${n} in your books…`));
    busy(false);
    render();
  };
  $('#paste').onclick = async () => {
    const text = prompt('Paste the questions (one per line, numbered)');
    if (!text) return;
    const year = +(prompt('Year of the paper (optional)') || 0);
    const questions = parseQuestions(text);
    if (!questions.length) return toast('No numbered questions found');
    await DB.put('papers', { id: 'p' + uid(), title: `Questions ${year || ''}`.trim(), year, questions, added: Date.now() });
    await loadAll();
    busy(true, 'Finding each question in your books…');
    await linkPapers(papers, books.filter((b) => b.status === 'ready'));
    busy(false);
    render();
  };
});
route(/^\/p\/([^/]+)$/, async (pid) => {
  const p = papers.find((x) => x.id === pid);
  if (!p) return go('#/papers');
  const key = await AI.hasKey();
  main.innerHTML = `<a class="back" href="#/papers">‹ Papers</a><div class="card"><div class="head"><h2>${h(p.title)}</h2><button class="btn small bad" id="delp">Delete</button></div><p class="muted small">${p.year || ''} · ${p.questions.length} questions</p>
      <a class="btn" href="#/practice/${p.id}">🎯 Practise this paper</a></div>
    ${p.questions.map((q, i) => `<div class="card pq"><p><b>${h(q.no)}.</b> ${h(q.text)} ${q.marks ? `<span class="muted">(${q.marks} marks)</span>` : ''}</p>
      ${q.options?.length ? `<ol type="a">${q.options.map((o) => `<li>${h(o)}</li>`).join('')}</ol>` : ''}
      ${q.hits?.[0]?.topic ? `<p class="small">📚 <a href="#/t/${q.hits[0].book}/${q.hits[0].topic}">${h(q.hits[0].topicTitle)}</a> · p ${q.hits.map((x) => x.page).join(', ')}</p>` : ''}
      <div class="ansbox" id="ans${i}">${q.answer ? answerHTML(q.answer) : ''}</div>
      <div class="actions small"><button class="btn small" data-book="${i}">📚 Answer from my books</button>${key ? `<button class="btn small primary" data-ai="${i}" data-scope="book">✨ Claude’s answer</button><button class="btn small" data-ai="${i}" data-scope="web">✨ + web</button>` : ''}<button class="btn small" data-say="${i}">🔊</button></div></div>`).join('')}`;
  $('#delp').onclick = async () => { if (confirm('Delete this paper?')) { await DB.del('papers', p.id); go('#/papers'); } };
  main.querySelectorAll('[data-book]').forEach((b) => { b.onclick = async () => { const q = p.questions[+b.dataset.book]; b.textContent = 'Searching…'; const r = await searchBooks(q.text, { limit: 4 }); const best = bookAnswer(q.text, r.pages, 8); $('#ans' + b.dataset.book).innerHTML = best.length ? `<ul class="plain">${best.map((x) => `<li>${h(x.s)} <span class="src book">📚 ${h(x.bookTitle)} p ${x.p}</span></li>`).join('')}</ul>` : '<p class="muted">Not found in your books.</p>'; b.textContent = '📚 Answer from my books'; }; });
  main.querySelectorAll('[data-ai]').forEach((b) => {
    b.onclick = async () => {
      const i = +b.dataset.ai, q = p.questions[i];
      busy(true, 'Claude is writing the answer…');
      try {
        const r = await searchBooks(q.text, { limit: 5 });
        const passages = r.pages.map((x) => ({ bookTitle: x.book.title, page: x.page, text: cleanPages([x.raw])[0].text }));
        q.answer = await AI.answer({ question: q.text, marks: q.marks, passages, scope: b.dataset.scope });
        await DB.put('papers', p);
        $('#ans' + i).innerHTML = answerHTML(q.answer);
      } catch (e) { toast(e.message, 6000); }
      busy(false);
    };
  });
  main.querySelectorAll('[data-say]').forEach((b) => { b.onclick = () => { const q = p.questions[+b.dataset.say]; V.speak(q.text + (q.answer ? '. Answer. ' + q.answer.answer : '')); }; });
});
const answerHTML = (a) => `<div class="answer">${nl(a.answer)}${a.points?.length ? `<p><b>Key points</b></p><ul>${a.points.map((x) => `<li>${h(x)}</li>`).join('')}</ul>` : ''}${a.extra ? `<p class="small"><b>🧠 Beyond the book:</b> ${nl(a.extra)}</p>` : ''}<p class="small">${(a.pages || []).map((x) => `📚 ${h(x.book)} p ${x.page}`).join(' · ')}${(a.sources || []).map((s) => ` · <a href="${h(s.url)}" target="_blank" rel="noopener">🌐 ${h(s.title)}</a>`).join('')}</p></div>`;

// 🎯 Practise: a question → you answer (typed or spoken) → marked by Claude, or you compare with the book
route(/^\/practice(?:\/([^/]+))?$/, async (pid) => {
  const key = await AI.hasKey();
  const qs = shuffle((pid ? papers.filter((p) => p.id === pid) : papers).flatMap((p) => p.questions.map((q) => ({ ...q, year: p.year, paper: p }))), Date.now() % 991);
  let i = 0;
  const draw = () => {
    const q = qs[i];
    if (!q) { main.innerHTML = '<div class="card"><p>No questions yet — add a question paper.</p><a class="btn" href="#/papers">Papers</a></div>'; return; }
    main.innerHTML = `<a class="back" href="#/papers">‹ Papers</a><div class="muted small center">${i + 1} / ${qs.length}${q.year ? ' · ' + q.year : ''}</div>
      <div class="card q"><p class="qt">${h(q.text)} ${q.marks ? `<span class="muted">(${q.marks} marks)</span>` : ''}</p>
      <form id="pf"><textarea name="a" rows="6" placeholder="Write (or 🎤 say) your answer — points are fine"></textarea>
      <div class="actions"><button class="btn primary">${key ? '✨ Mark my answer' : 'Compare with the book'}</button><button type="button" class="btn icon" id="pmic">🎤</button><button type="button" class="btn icon" id="psay">🔊</button><button type="button" class="btn" id="pskip">Skip ›</button></div></form><div id="res"></div></div>`;
    const f = $('#pf');
    $('#psay').onclick = () => V.speak(q.text);
    $('#pmic').onclick = async () => { const before = f.a.value; try { const said = await V.listen({ onPartial: (x) => { f.a.value = (before ? before + ' ' : '') + x; }, timeoutMs: 30000 }); f.a.value = (before ? before + ' ' : '') + said; } catch (e) { toast(e.message); } };
    $('#pskip').onclick = () => { i++; draw(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const mine = f.a.value.trim();
      busy(true, 'Looking it up…');
      const r = await searchBooks(q.text, { limit: 4 });
      const best = bookAnswer(q.text, r.pages, 8);
      const ref = q.answer?.answer || best.map((x) => x.s).join('\n');
      if (key && mine) {
        try {
          const g = await AI.grade({ question: q.text, mine, reference: ref || '(no textbook passage found — use your own knowledge)', marks: q.marks || 10 });
          $('#res').innerHTML = `<h3>${g.score} / ${g.outOf}</h3>${g.good.length ? `<p class="good">✓ ${g.good.map(h).join('<br>✓ ')}</p>` : ''}${g.missing.length ? `<p class="bad">Missing: ${g.missing.map(h).join('; ')}</p>` : ''}${g.wrong.length ? `<p class="bad">Wrong: ${g.wrong.map(h).join('; ')}</p>` : ''}<details><summary>Model answer</summary><p>${nl(g.modelAnswer)}</p></details>`;
        } catch (err) { toast(err.message, 6000); }
      } else {
        $('#res').innerHTML = best.length ? `<h3>From your books</h3><ul class="plain">${best.map((x) => `<li>${h(x.s)} <span class="src book">📚 ${h(x.bookTitle)} p ${x.p}</span></li>`).join('')}</ul>` : '<p class="muted">Not found in your books.</p>';
      }
      busy(false);
      $('#res').insertAdjacentHTML('beforeend', '<button class="btn primary" id="pn">Next ›</button>');
      $('#pn').onclick = () => { i++; draw(); };
    };
  };
  draw();
});
// 🔮 likely questions
route(/^\/predict$/, async () => {
  main.innerHTML = '<a class="back" href="#/papers">‹ Papers</a><div class="card"><h2>🔮 Likely questions</h2><p class="muted" id="pm">Claude is looking at your past papers…</p></div>';
  const saved = await DB.setting('predict');
  const draw = (r) => { main.innerHTML = `<a class="back" href="#/papers">‹ Papers</a><div class="card"><div class="head"><h2>🔮 Likely questions</h2><button class="btn small" id="redo">↻ Again</button></div><ul class="plain">${r.questions.map((q) => `<li><b>${h(q.q)}</b> ${q.marks ? `<span class="muted">(${q.marks})</span>` : ''}<br><span class="muted small">${h(q.why)}${q.topic ? ' · ' + h(q.topic) : ''}</span></li>`).join('')}</ul></div>`; $('#redo').onclick = () => run(); };
  const run = async () => {
    try {
      const txt = papers.map((p) => `${p.title} ${p.year}:\n` + p.questions.map((q) => `${q.no}. ${q.text}${q.marks ? ` (${q.marks})` : ''}`).join('\n')).join('\n\n');
      const topics = books.flatMap((b) => b.topics.filter((t) => t.level === 0).map((t) => t.title)).slice(0, 400).join('\n');
      const r = await AI.predict({ papers: txt, topics });
      await DB.setting('predict', r);
      draw(r);
    } catch (e) { toast(e.message, 6000); }
  };
  if (saved) draw(saved); else run();
});

// ---------------- Settings
route(/^\/settings$/, async () => {
  const key = (await DB.setting('apiKey')) || '';
  const u = await usage();
  const vs = V.voices();
  const cur = (await DB.setting('voice')) || '';
  main.innerHTML = `<div class="card"><h2>⚙ Settings</h2>
      <h3>✨ Claude</h3><p class="muted small">Optional. Makes exam-quality questions, answers question papers, marks your answers, writes spoken lectures, answers doubts, adds questions from outside the book and the web. You pay Anthropic for what you use (a topic is usually a few cents). Get a key at <b>console.anthropic.com</b> → API keys. The key stays on this phone. Pages you send go to Anthropic to be answered (kept up to 30 days).</p>
      <form id="kf"><input name="k" type="password" placeholder="sk-ant-…" value="${h(key)}" autocomplete="off"><div class="actions"><button class="btn primary">Save</button><button type="button" class="btn" id="test">Test</button>${key ? '<button type="button" class="btn bad" id="rm">Remove</button>' : ''}</div></form>
      <h3>🔊 Voice</h3><label>Voice <select id="voice"><option value="">Best English voice</option>${vs.map((v) => `<option ${v.name === cur ? 'selected' : ''}>${h(v.name)}</option>`).join('')}</select></label>
      <p class="muted small">iPhone: better voices in Settings → Accessibility → Spoken Content → Voices → English (India / UK) → download an "Enhanced" one.</p>
      <button class="btn small" id="vtest">🔊 Test</button>
      <h3>💾 Storage</h3><p class="muted small">${u ? `${(u.usage / 1e6).toFixed(0)} MB used of about ${(u.quota / 1e9).toFixed(1)} GB available.` : ''} Books stay on this phone; they are not uploaded anywhere.</p>
      <div class="actions"><button class="btn small" id="exp">⬇ Back up my progress</button><label class="btn small">⬆ Restore<input type="file" id="imp" accept=".json" hidden></label></div></div>`;
  $('#kf').onsubmit = async (e) => { e.preventDefault(); await DB.setting('apiKey', e.target.k.value.trim()); toast('Saved'); render(); };
  $('#test').onclick = async () => { await DB.setting('apiKey', $('#kf').k.value.trim()); busy(true, 'Asking Claude…'); try { await AI.testKey(); toast('✓ The key works'); } catch (e) { toast(e.message, 6000); } busy(false); };
  $('#rm')?.addEventListener('click', async () => { await DB.setting('apiKey', ''); render(); });
  $('#voice').onchange = async (e) => { await DB.setting('voice', e.target.value); V.setPrefs({ voice: e.target.value }); };
  $('#vtest').onclick = () => V.speak('Supracondylar fracture of the humerus is the most common elbow fracture in children.');
  $('#exp').onclick = async () => {
    const data = { v: 1, at: Date.now(), srs: await DB.all('srs'), progress: await DB.all('progress'), papers: await DB.all('papers'), sets: (await DB.all('sets')).filter((s) => s.ai || s.lecture).map((s) => ({ k: s.k, ai: s.ai, lecture: s.lecture, prefer: s.prefer })) };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `callus-study-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  $('#imp').onchange = async (e) => {
    try {
      const d = JSON.parse(await e.target.files[0].text());
      await DB.putMany('srs', d.srs || []); await DB.putMany('progress', d.progress || []); await DB.putMany('papers', d.papers || []);
      for (const s of d.sets || []) { const cur2 = (await DB.get('sets', s.k)) || { k: s.k }; await DB.put('sets', { ...cur2, ...s }); }
      toast('Restored'); render();
    } catch (err) { toast('Could not read that backup: ' + err.message, 5000); }
  };
});

// ---------------- start
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
if (V.canSpeak) speechSynthesis.onvoiceschanged = () => {};
render();
export { render };
