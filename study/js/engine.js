// The free question maker: works on the phone with no internet and no key.
// Text of a topic → sentences → key terms → flashcards, MCQs, true/false, fill-in-the-blanks, match, high-yield points,
// and viva questions for rounds (definition, classification, causes, features, investigations, treatment, complications).
export const STOP = new Set(('a about above after again against all also am an and any are aren as at be because been before being below between both but by can cannot could did do does doing down during each either else etc even ever every few for from further had has have having he her here hers him his how however i if in into is it its itself just least less like may me might more most much must my neither no nor not now of off often on once one only or other our ours out over own per rather same several shall she should since so some such than that the their theirs them then there these they this those though through thus to too under until up upon us usually very via was we well were what when where whether which while who whom whose why will with within without would yet you your also may can used use using seen see shown fig figure table chapter page cent').split(' '));
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const shuffle = (a, seed = 1) => { const r = [...a]; let x = seed; for (let i = r.length - 1; i > 0; i--) { x = (x * 9301 + 49297) % 233280; const j = Math.floor((x / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

// ---- text clean-up: joined lines, no hyphen breaks, no running headers / page numbers
const SMALL = new Set('a an and as at by for in of on or the to with from vs'.split(' '));
export function isHeading(x) {
  x = x.trim();
  if (x.length < 3 || x.length > 90 || /[.,;:]$/.test(x)) return false;
  if (/^[A-Z0-9][A-Z0-9 ,'&()\-:/]{3,}$/.test(x)) return true; // ALL CAPS
  const ws = x.split(/\s+/);
  if (ws.length > 10 || !/^([A-Z0-9]|\d+(\.\d+)*\s)/.test(x)) return false;
  const big = ws.filter((w) => !SMALL.has(w.toLowerCase()));
  return big.length > 0 && big.filter((w) => /^[A-Z0-9(]/.test(w)).length / big.length >= 0.75;
}
export function cleanPages(pages) {
  // lines that repeat on many pages are headers/footers
  const freq = new Map();
  const norm = (l) => l.toLowerCase().replace(/\d+/g, '#').trim();
  for (const p of pages) { const ls = p.text.split('\n'); for (const l of [...ls.slice(0, 2), ...ls.slice(-2)]) freq.set(norm(l), (freq.get(norm(l)) || 0) + 1); }
  const boiler = (l) => pages.length >= 4 && freq.get(norm(l)) >= Math.max(3, pages.length * 0.3);
  return pages.map((p) => {
    const ls = p.text.split('\n').filter((l, i, arr) => !((i < 2 || i >= arr.length - 2) && (boiler(l) || /^\s*\d{1,4}\s*$/.test(l))));
    let t = '';
    for (const l of ls) {
      if (!t) { t = l; continue; }
      const prev = t.slice(t.lastIndexOf('\n') + 1);
      if (isHeading(prev)) { t += '\n' + l; continue; }
      if (/-$/.test(t) && /^[a-z]/.test(l)) t = t.slice(0, -1) + l;
      else if (/[.:;!?]$/.test(t) || /^([•▪●◦\-–*]|\(?[a-z0-9]{1,2}[.)]\s)/.test(l) || l.length < 3) t += '\n' + l;
      else t += ' ' + l;
    }
    return { n: p.n, text: t.replace(/[ \t]+/g, ' ') };
  });
}
const ABBR = /\b(e\.g|i\.e|etc|vs|fig|figs|dr|mr|mrs|et al|approx|no|vol|ed|eds|st|cf|viz|ca|mm|cm|kg|mg|ml|min|max|sec|resp)\.$/i;
export function sentences(pages) {
  const out = [];
  for (const p of pages) {
    for (const para of p.text.split('\n')) {
      let buf = '';
      for (const piece of para.split(/(?<=[.!?])\s+(?=[A-Z0-9("'])/)) {
        buf = buf ? buf + ' ' + piece : piece;
        if (ABBR.test(buf) || /\b[A-Z]\.$/.test(buf)) continue;
        const s = buf.trim();
        buf = '';
        if (s.length >= 25 && s.length <= 420 && /[a-z]{3}/.test(s) && /\s/.test(s) && s.split(' ').length >= 5 && (s.match(/[A-Za-z]/g) || []).length > s.length * 0.55) out.push({ s, p: p.n });
      }
      if (buf.trim().length >= 25) out.push({ s: buf.trim(), p: p.n });
    }
  }
  return out;
}
const toks = (s) => s.toLowerCase().match(/[a-z][a-z'-]+/g) || [];
const content = (w) => w.length > 2 && !STOP.has(w);

// ---- key terms: words and 2–3 word phrases much more common in this topic than in the book overall
export function keyTerms(sents, book, limit = 40) {
  const totalBook = Object.values(book.words || {}).reduce((a, b) => a + b, 0) || 1;
  const pages = book.pageCount || 100;
  const counts = new Map();
  const display = new Map();
  for (const { s: whole } of sents) for (const s of whole.split(/[,;:()]|\s[-–]\s/)) {
    const raw = s.match(/[A-Za-z][A-Za-z'-]+/g) || [];
    const low = raw.map((w) => w.toLowerCase());
    for (let n = 1; n <= 3; n++) {
      for (let i = 0; i + n <= low.length; i++) {
        const g = low.slice(i, i + n);
        if (!content(g[0]) || !content(g[n - 1]) || g.some((w) => w.length < 3 && n === 1)) continue;
        if (n > 1 && g.some((w) => STOP.has(w) && w !== 'of')) continue;
        const k = g.join(' ');
        counts.set(k, (counts.get(k) || 0) + 1);
        if (!display.has(k) || /^[A-Z]/.test(raw[i])) display.set(k, raw.slice(i, i + n).join(' '));
      }
    }
  }
  const topicWords = sents.reduce((a, x) => a + toks(x.s).length, 0) || 1;
  const GENERIC = /^(type|types|grade|stage|group|case|cases|patient|patients|part|side|displaced|undisplaced|fractures?|figure|cent|common|usually|normal|normally)$/;
  const scored = [];
  for (const [k, c] of counts) {
    { const ps = k.split(' '); if (GENERIC.test(ps[0]) || (ps.length > 1 && GENERIC.test(ps[ps.length - 1]) && GENERIC.test(ps[0]))) continue; if (ps.length === 1 && GENERIC.test(k)) continue; }
    const n = k.split(' ').length;
    if (c < (n === 1 ? 3 : 2)) continue;
    const parts = k.split(' ');
    const bookC = Math.min(...parts.map((w) => (book.words?.[w] || 1)));
    const idf = Math.log(1 + totalBook / (bookC * 50));
    const tf = c / topicWords;
    scored.push({ k, t: display.get(k), c, score: tf * idf * (n === 1 ? 1 : n === 2 ? 2.2 : 2.6) * (/^[A-Z]/.test(display.get(k)) ? 1.3 : 1) });
  }
  scored.sort((a, b) => b.score - a.score);
  // drop single words already inside a chosen phrase
  const chosen = [];
  for (const x of scored) {
    if (chosen.some((y) => y.k.includes(x.k) || x.k.includes(y.k))) continue;
    chosen.push(x);
    if (chosen.length >= limit) break;
  }
  void pages;
  return chosen;
}

// exam / rounds cue words (what professors ask about)
const CUES = [
  [/most common(ly)?|commonest|most frequent/i, 3], [/investigation of choice|gold standard|diagnostic|confirm(s|ed)? the diagnosis/i, 3],
  [/treatment of choice|management|treated (by|with)|indicat(ed|ion)/i, 2.5], [/classif|classification|graded|grade|type [IVX\d]/i, 3],
  [/pathognomonic|characteristic|hallmark|classical(ly)?|typical(ly)?/i, 3], [/complication|sequel|leads? to|result(s)? in/i, 2],
  [/contraindicat/i, 2.5], [/earliest|first sign|first symptom|late sign/i, 2.5], [/caused by|due to|aetiolog|etiolog|risk factor/i, 2],
  [/prognos|mortality|incidence|prevalence|\d+ ?%/i, 1.5], [/never|always|must|important|key/i, 1.2], [/named after|eponym|sign\b|test\b/i, 1.5],
];
export const cueScore = (s) => CUES.reduce((a, [re, w]) => a + (re.test(s) ? w : 0), 0);

const DEF_RE = /^(?:The |An? )?([A-Z][\w'’-]*(?: [\w'’-]+){0,5}?)(?:,[^,]{0,60},)? (is defined as|refers to|means|denotes|is described as|is the term for|is|are) (an?|the|one of the|any|a type of|a form of)\s(.{12,260})$/;
const SUPER_RE = /^(?:The |An? )?([A-Z][\w'’-]*(?: [\w'’-]+){0,5}?) (?:is|are) the (most common(?:ly)?|commonest|most frequent|investigation of choice|treatment of choice|gold standard|earliest|most important|first)( [^.]{3,120}?)\.?$/i;
const CALLED_RE = /^(.{20,200}?) (?:is|are) (?:called|known as|termed|referred to as) (["“']?[A-Z]?[\w'’ -]{3,60}?["”']?)[.;,]/i;
const LIST_RE = /^(?:The )?((?:main |common |important |principal |major )?(?:causes|features|signs|symptoms|types|complications|indications|contraindications|investigations|risk factors|components|stages|principles|methods|advantages|disadvantages|aims|goals) of [\w'’ -]{3,70}?)(?: include| includes| are| is| consist of|:)\s(.{10,300})$/i;
const NUM_RE = /\b(\d+(?:\.\d+)?)\s?(%|per ?cent|mm|cm|kg|mg|ml|g\b|weeks?|days?|months?|years?|hours?|degrees?|°)/i;

export function buildSet(book, topic, rawPages) {
  const pages = cleanPages(rawPages);
  const sents = sentences(pages);
  const terms = keyTerms(sents, book);
  const termList = terms.map((t) => t.t);
  const cards = [];
  const cloze = [];
  const seen = new Set();
  const add = (list, item) => { const id = hash(item.q + '|' + item.a); if (seen.has(id)) return; seen.add(id); list.push({ id, ...item }); };

  const bad1 = /^(This|It|These|They|There|He|She|Such|Its|Type|Types|Grade|Stage|Group)$/i;
  for (const { s, p } of sents) {
    let m = s.match(SUPER_RE);
    if (m && !bad1.test(m[1].split(' ')[0])) { add(cards, { kind: 'super', q: `What is the ${m[2].toLowerCase()}${m[3]}?`, a: m[1].replace(/^(The|An?) /i, ''), p, src: s }); continue; }
    m = s.match(CALLED_RE);
    if (m) { add(cards, { kind: 'called', q: `${cap1(m[1])} is called ____.`, a: m[2].replace(/["“”']/g, ''), p, src: s }); continue; }
    m = s.match(DEF_RE);
    if (m && /^(?:is|are)$/.test(m[2]) && /^(\w+ed|seen|done|made|known|given|found|shown)\b/i.test(m[4])) m = null;
    if (m && m[1].split(' ').length <= 6 && !STOP.has(m[1].toLowerCase()) && !bad1.test(m[1].split(' ')[0])) {
      add(cards, { kind: 'def', q: `What is ${m[1].replace(/^(The|An?) /, '')}?`, a: cap1((m[3] ? m[3] + ' ' : '') + m[4]).replace(/\.$/, ''), term: m[1], p, src: s });
      continue;
    }
    m = s.match(LIST_RE);
    if (m && /,/.test(m[2])) { add(cards, { kind: 'list', q: `List the ${m[1].replace(/^the /i, '')}.`, a: m[2].replace(/\.$/, '').split(/,\s*|;\s*|\s+and\s+|\s+or\s+/).filter((x) => x.trim()).map((x) => '• ' + x.trim()).join('\n'), p, src: s }); continue; }
  }
  // fill-in-the-blank: the most important sentences, blanking a key term or a number
  const ranked = sents.map((x, i) => {
    const low = x.s.toLowerCase();
    const has = terms.filter((t) => low.includes(t.k));
    return { ...x, i, has, score: has.reduce((a, t) => a + t.score * 1000, 0) + cueScore(x.s) * 2 + (NUM_RE.test(x.s) ? 1 : 0) };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
  for (const x of ranked.slice(0, 80)) {
    const num = x.s.match(NUM_RE);
    const term = x.has.sort((a, b) => b.score - a.score)[0];
    let ans, q;
    if (term) {
      const re = new RegExp(term.k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      ans = x.s.match(re)[0];
      q = x.s.replace(re, '_____');
    } else if (num) { ans = num[0]; q = x.s.replace(num[0], '_____'); }
    if (!ans || q.length < 30) continue;
    add(cloze, { kind: num && !term ? 'num' : 'term', q, a: ans, p: x.p, src: x.s, term: term?.t });
  }
  // MCQs from the blanks: wrong options of the same kind from this topic (and neighbouring numbers)
  const mcqs = [];
  cloze.forEach((c, i) => {
    let opts;
    if (c.kind === 'num') {
      const n = parseFloat(c.a);
      const unit = c.a.replace(/^[\d.]+\s?/, '');
      const near = [...new Set([n * 2, n / 2, n + (n >= 10 ? 10 : 2), n - (n >= 10 ? 10 : 1), n * 3].map((v) => +v.toFixed(n % 1 ? 1 : 0)).filter((v) => v > 0 && v !== n))];
      opts = near.slice(0, 3).map((v) => `${v}${unit.startsWith('%') || unit === '°' ? '' : ' '}${unit}`.trim());
    } else {
      const w = c.a.split(' ').length;
      opts = shuffle(termList.filter((t) => t.toLowerCase() !== c.a.toLowerCase() && !c.src.toLowerCase().includes(t.toLowerCase()) && Math.abs(t.split(' ').length - w) <= 1), i + 7).slice(0, 3);
    }
    if (opts.length < 3) return;
    const all = shuffle([c.a, ...opts], i + 3);
    mcqs.push({ id: 'm' + c.id, q: c.q, options: all, answer: all.indexOf(c.a), why: c.src, p: c.p, src: 'book' });
  });
  // true / false: the sentence as written, or with the key term swapped
  const tf = cloze.slice(0, 40).map((c, i) => {
    const m = mcqs.find((x) => x.id === 'm' + c.id);
    const wrong = m && m.options.find((o, j) => j !== m.answer);
    const isTrue = i % 2 === 0 || !wrong;
    return { id: 'f' + c.id, s: isTrue ? c.src : c.q.replace('_____', wrong), answer: isTrue, why: c.src, p: c.p };
  });
  // high-yield points
  const high = sents.map((x) => ({ ...x, c: cueScore(x.s) })).filter((x) => x.c >= 2.5).sort((a, b) => b.c - a.c).slice(0, 30).sort((a, b) => a.p - b.p);
  const rounds = roundsQuestions(topic.title, sents, cards);
  return { cards: [...cards, ...cloze.slice(0, 40).map((c) => ({ ...c, kind: 'cloze' }))], mcqs, tf, cloze, high, terms: terms.slice(0, 25).map((t) => t.t), rounds, nSent: sents.length };
}

// ---- viva questions for rounds / presentations: the usual sequence a professor walks through, answered from the book
const VIVA = [
  ['Define', /\b(is defined as|refers to|is an?|are an?|is the term)\b/i, (t) => `Define ${t}.`],
  ['Classification', /classif|grading|graded into|staging|types of|divided into/i, (t) => `How do you classify ${t}?`],
  ['Causes', /caused by|due to|aetiolog|etiolog|risk factor|mechanism of injury|mechanism/i, (t) => `What are the causes / mechanism of ${t}?`],
  ['Clinical features', /present(s|ation)? with|symptom|sign|clinical feature|examination|tenderness|deformity/i, (t) => `What are the clinical features of ${t}?`],
  ['Investigations', /x-?ray|radiograph|\bct\b|\bmri\b|investigat|diagnos|ultrasound|blood test|biopsy/i, (t) => `How will you investigate ${t}?`],
  ['Treatment', /treat|manage|surgery|operat|fixation|conservative|cast|splint|reduction|drug|therapy/i, (t) => `How will you manage ${t}?`],
  ['Complications', /complication|sequel|non-?union|malunion|infection|stiffness|avascular|nerve injury|compartment/i, (t) => `What are the complications of ${t}?`],
  ['Most common', /most common|commonest|most frequent/i, (t) => `What is the most common … in ${t}? (high-yield)`],
  ['Prognosis', /prognos|outcome|mortality|recur/i, (t) => `What is the prognosis of ${t}?`],
];
export function roundsQuestions(title, sents, cards) {
  const t = title.replace(/^(chapter\s+)?\d+(\.\d+)*\.?\s*/i, '').trim() || title;
  const out = [];
  for (const [label, re, q] of VIVA) {
    const keyw = toks(t).filter(content);
    const onTopic = (x) => label !== 'Define' || (keyw.filter((w) => x.s.toLowerCase().slice(0, 60).includes(w)).length >= Math.min(2, keyw.length) && /^\W*(the |an? )?\w/i.test(x.s));
    const hits = sents.filter((x) => re.test(x.s) && onTopic(x)).sort((a, b) => cueScore(b.s) - cueScore(a.s)).slice(0, 4).sort((a, b) => a.p - b.p);
    if (!hits.length) continue;
    out.push({ id: 'r' + hash(label + t), label, q: q(t), a: hits.map((x) => '• ' + x.s).join('\n'), p: hits[0].p, pages: [...new Set(hits.map((x) => x.p))] });
  }
  // the topic's own definitions / lists are classic viva questions too
  for (const c of cards.filter((x) => ['def', 'list', 'super', 'called'].includes(x.kind)).slice(0, 12)) out.push({ id: 'r' + c.id, label: { list: 'List', super: 'High-yield', called: 'Name it' }[c.kind] || 'Define', q: c.q, a: c.a, p: c.p, pages: [c.p] });
  return out;
}

// ---- matching game: 5 pairs (term ↔ short meaning)
export function matchRound(set, round = 0) {
  const defs = set.cards.filter((c) => c.kind === 'def' && c.a.length < 140)
    .concat(set.cards.filter((c) => (c.kind === 'super' || c.kind === 'called') && c.a.length < 60).map((c) => ({ id: c.id, term: c.a, a: cap1(c.q.replace(/^What is the |\?$| is called ____\.$/g, '')) })));
  if (defs.length < 3) return null;
  const pick = shuffle(defs, round + 11).slice(0, 5);
  return { left: pick.map((c) => ({ id: c.id, t: c.term || c.q.replace(/^What is |\?$/g, '') })), right: shuffle(pick.map((c) => ({ id: c.id, t: c.a })), round + 5) };
}

// ---- search: topic titles first, then pages (BM25), across every book
export function bm25Score(qTerms, text, avgLen = 2500) {
  const low = text.toLowerCase();
  const len = low.length || 1;
  let s = 0;
  for (const t of qTerms) {
    let c = 0, i = -1;
    while ((i = low.indexOf(t, i + 1)) !== -1 && c < 50) c++;
    if (c) s += ((c * 2.2) / (c + 1.2 * (0.25 + 0.75 * (len / avgLen)))) * (t.includes(' ') ? 2 : 1);
  }
  return s;
}
export function queryTerms(q) {
  const ws = toks(q).filter(content);
  const out = [...ws];
  for (let i = 0; i + 1 < ws.length; i++) out.push(ws[i] + ' ' + ws[i + 1]);
  return out;
}
export const fuzzyEq = (a, b) => {
  const n = (x) => String(x).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  const A = n(a), B = n(b);
  if (!A || !B) return false;
  if (A === B || A.includes(B) || B.includes(A)) return true;
  const wa = new Set(A.split(' ').filter(content)), wb = B.split(' ').filter(content);
  return wb.length && wb.filter((w) => wa.has(w)).length / wb.length >= 0.6;
};
export { hash, shuffle };
