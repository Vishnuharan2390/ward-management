// Claude (optional): better questions, answers to question papers, grading your answers, a spoken lecture, a tutor to ask doubts,
// questions from outside the book (Claude's own knowledge) and from the web (web search). Uses the person's own API key,
// kept only on this phone. Official Anthropic SDK, bundled in vendor/anthropic.mjs.
import { DB } from './db.js';

export const MODEL = 'claude-opus-5-6';
const BETAS = ['server-side-fallback-2026-07-01']; // a declined request is re-run on another model inside the same call
let client = null, clientKey = '';
export async function hasKey() { return !!(await DB.setting('apiKey')); }
async function getClient() {
  const key = await DB.setting('apiKey');
  if (!key) throw new Error('Add your Claude API key in Settings first');
  if (!client || clientKey !== key) {
    const { Anthropic } = await import('../vendor/anthropic.mjs');
    client = new Anthropic({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 2 });
    clientKey = key;
  }
  return client;
}
// rough cost, to ask before a big request ($4 / $20 per million tokens)
export const estimate = (inChars, outTokens = 6000) => (inChars / 4) * 4e-6 + outTokens * 20e-6;

const textOf = (msg) => msg.content.filter((b) => b.type === 'text').map((b) => b.text).join('');
function check(msg) {
  if (msg.stop_reason === 'refusal') throw new Error('Claude declined this request' + (msg.stop_details?.explanation ? ': ' + msg.stop_details.explanation : ''));
  if (msg.stop_reason === 'max_tokens') throw new Error('The answer was too long and got cut off — try a smaller topic');
}
function niceError(e) {
  const s = e?.status;
  if (s === 401) return new Error('The API key was not accepted — check it in Settings');
  if (s === 429) return new Error('Too many requests right now — wait a minute and try again');
  if (s === 400 && /credit|balance/i.test(e.message)) return new Error('Your Claude account has no credit left (console.anthropic.com → Billing)');
  if (s >= 500) return new Error('Claude is busy — try again in a moment');
  return e instanceof Error ? e : new Error(String(e));
}
const SYS_BOOK = 'You are an expert medical teacher helping a doctor study. The material comes from their own textbook; [p N] marks the start of page N.';

// one request that must come back as JSON matching `schema`
async function json({ system, user, schema, effort = 'medium', cacheSystem = false }) {
  const c = await getClient();
  const sys = Array.isArray(system) ? system : [{ type: 'text', text: system }];
  if (cacheSystem) sys[sys.length - 1] = { ...sys[sys.length - 1], cache_control: { type: 'ephemeral' } };
  for (let attempt = 0; attempt < 2; attempt++) {
    let msg;
    try {
      msg = await c.beta.messages.create({
        model: MODEL, max_tokens: 16000, betas: BETAS, fallbacks: 'default',
        output_config: { effort, format: { type: 'json_schema', schema } },
        system: sys, messages: [{ role: 'user', content: user }],
      });
    } catch (e) { throw niceError(e); }
    if (msg.stop_reason === 'schema_enforcement_failed') continue; // discard and ask once more
    check(msg);
    return JSON.parse(textOf(msg));
  }
  throw new Error('Claude could not produce the questions — try again');
}
// a request with web search; the reply ends with a JSON block, which we read (or have tidied into JSON)
async function withWeb({ system, user, schema, effort = 'medium' }) {
  const c = await getClient();
  const messages = [{ role: 'user', content: user + '\n\nEnd your reply with the result as one JSON object in a ```json block, matching this JSON schema:\n' + JSON.stringify(schema) }];
  let msg;
  for (let turn = 0; turn < 4; turn++) {
    try {
      msg = await c.beta.messages.create({
        model: MODEL, max_tokens: 16000, betas: BETAS, fallbacks: 'default', output_config: { effort },
        system, messages, tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 5 }],
      });
    } catch (e) { throw niceError(e); }
    if (msg.stop_reason !== 'pause_turn') break; // a long search: send it back so it carries on
    messages.push({ role: 'assistant', content: msg.content });
  }
  check(msg);
  const text = textOf(msg);
  const fenced = text.match(/```json\s*([\s\S]+?)```/)?.[1] || text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  try { return JSON.parse(fenced); } catch { /* tidy below */ }
  return json({ system: 'Turn the notes into JSON exactly matching the schema. Keep every question and source.', user: text, schema, effort: 'low' });
}

// ---- schemas
const S = (props, req = Object.keys(props)) => ({ type: 'object', properties: props, required: req, additionalProperties: false });
const str = { type: 'string' }, int = { type: 'integer' }, bool = { type: 'boolean' };
const arr = (items) => ({ type: 'array', items });
const SOURCE = { type: 'string', enum: ['book', 'claude', 'web'] };
const SET_SCHEMA = S({
  summary: str,
  keypoints: arr(S({ point: str, page: int, source: SOURCE, url: str })),
  flashcards: arr(S({ q: str, a: str, page: int, source: SOURCE, url: str })),
  mcqs: arr(S({ q: str, options: arr(str), answer: int, why: str, page: int, source: SOURCE, url: str })),
  truefalse: arr(S({ s: str, answer: bool, why: str, page: int, source: SOURCE, url: str })),
  viva: arr(S({ label: str, q: str, a: str, page: int, source: SOURCE, url: str })),
});
const scopeText = {
  book: 'Use ONLY the textbook text. Every item has source "book" and the page it comes from; url "".',
  beyond: 'Mostly from the textbook (source "book", with its page), plus about a third from your own knowledge of the subject that a good examiner would also ask — recent changes, related topics, standard classifications, eponyms (source "claude", page 0, url ""). Never contradict the book without saying so in the answer.',
  web: 'Mostly from the textbook (source "book", with its page). Also search the web for current guidelines, recent evidence and commonly asked exam / viva questions on this topic, and add about a third of the items from what you find (source "web", page 0, url = the page you used). Say in the answer if the web disagrees with the book.',
};
// questions for one topic
export async function makeSet({ title, text, scope = 'book', rounds = false }) {
  const system = [{ type: 'text', text: SYS_BOOK }, { type: 'text', text: `TOPIC: ${title}\n\nTEXTBOOK TEXT:\n${text}` }];
  const user = `Make study material for this topic for a doctor preparing for exams${rounds ? ' and for questions asked on ward rounds / presentations' : ''}.
${scopeText[scope]}
- summary: 6–10 lines, the topic in brief.
- keypoints: the 12–20 most important, examinable facts (numbers, "most common", classifications, investigation / treatment of choice, complications).
- flashcards: 20–30, short question → crisp answer.
- mcqs: 15–20 single-best-answer, 4 options each, answer = index 0–3 of the correct option, why = one or two lines explaining it. Plausible wrong options. Vary which index is correct.
- truefalse: 10 statements, about half false (false ones changed in one important detail), why = the correct fact.
- viva: ${rounds ? '15–20' : '8–12'} questions a professor would ask on rounds, in the usual order (definition, classification, causes / mechanism, clinical features, examination, investigations, management, complications, recent advances), label = that heading, a = a model answer in short points.
Page numbers are the [p N] where the fact appears (0 when not from the book).`;
  return scope === 'web' ? withWeb({ system, user, schema: SET_SCHEMA }) : json({ system, user, schema: SET_SCHEMA, cacheSystem: true });
}

// answer a question (from a paper or typed) from the best pages of the books, optionally with Claude's own knowledge / the web
const ANSWER_SCHEMA = S({ answer: str, points: arr(str), pages: arr(S({ book: str, page: int })), extra: str, sources: arr(S({ title: str, url: str })) });
export async function answer({ question, marks, passages, scope = 'book' }) {
  const ctx = passages.map((x) => `[${x.bookTitle} p ${x.page}]\n${x.text}`).join('\n\n');
  const system = [{ type: 'text', text: SYS_BOOK + ' Passages are labelled [Book title p N].' }, { type: 'text', text: 'PASSAGES:\n' + ctx }];
  const size = marks >= 10 ? 'a long-answer (essay) answer as a structured outline with headings — the way to write it in a 10-mark university exam' : marks >= 5 ? 'a short-note answer (5 marks)' : 'a short, precise answer';
  const user = `Question${marks ? ` (${marks} marks)` : ''}: ${question}\n\nWrite ${size}. Base it on the passages and cite them in pages. ${scope === 'book' ? 'If the passages do not cover something, put what is missing in "extra", from your own knowledge, clearly marked.' : scope === 'web' ? 'Also search the web for current guidelines / evidence; put what you add in "extra" and list the sites in sources.' : 'Add relevant points from your own knowledge in "extra".'} points = the 5–10 key points an examiner looks for.`;
  return scope === 'web' ? withWeb({ system, user, schema: ANSWER_SCHEMA }) : json({ system, user, schema: ANSWER_SCHEMA, cacheSystem: true });
}
// grade what I answered (typed or said)
const GRADE_SCHEMA = S({ score: int, outOf: int, good: arr(str), missing: arr(str), wrong: arr(str), modelAnswer: str });
export function grade({ question, mine, reference, marks = 10 }) {
  return json({
    system: SYS_BOOK + ' You are a fair but strict examiner.',
    user: `Question (${marks} marks): ${question}\n\nReference from the textbook / model answer:\n${reference}\n\nThe student's answer:\n${mine}\n\nMark it out of ${marks}: what was right (good), what was missing, what was wrong, and a short model answer.`,
    schema: GRADE_SCHEMA, effort: 'low',
  });
}
// read a photo / scanned page: plain text of a book page, or the questions of a question paper
const PAPER_SCHEMA = S({ title: str, year: int, questions: arr(S({ no: str, text: str, marks: int, options: arr(str) })) });
export async function readImage(dataUrl, mode = 'page') {
  const [, media, data] = dataUrl.match(/^data:(image\/\w+);base64,(.+)$/) || [];
  if (!data) throw new Error('Not a picture');
  const image = { type: 'image', source: { type: 'base64', media_type: media, data } };
  if (mode === 'paper') return json({ system: 'You read exam question papers exactly.', user: [image, { type: 'text', text: 'Read every question on this question paper. no = its number as printed (e.g. "3", "2b"), marks = marks if printed else 0, options = MCQ options if any. title = the exam name, year = the year (0 if not printed).' }], schema: PAPER_SCHEMA, effort: 'low' });
  const c = await getClient();
  let msg;
  try {
    msg = await c.beta.messages.create({ model: MODEL, max_tokens: 8000, betas: BETAS, fallbacks: 'default', output_config: { effort: 'low' },
      messages: [{ role: 'user', content: [image, { type: 'text', text: 'Transcribe all the text on this textbook page exactly, in reading order. Plain text only; describe any figure in one line in [square brackets].' }] }] });
  } catch (e) { throw niceError(e); }
  check(msg);
  return textOf(msg);
}
// a spoken lesson: short paragraphs to read aloud, with a question every few
const LECTURE_SCHEMA = S({ segments: arr(S({ say: str, ask: str, answer: str })) });
export function lecture({ title, text, scope = 'book', minutes = 10 }) {
  return json({
    system: [{ type: 'text', text: SYS_BOOK }, { type: 'text', text: `TOPIC: ${title}\n\nTEXTBOOK TEXT:\n${text}` }], cacheSystem: true,
    user: `Teach me this topic out loud, like a good professor on a ward round — about ${minutes} minutes of speech. Plain spoken English: no bullet symbols, no tables, spell out abbreviations the first time, say numbers clearly. 12–25 segments of 2–5 sentences each, in a sensible order (what it is, why it matters, classification, features, investigations, management, complications, the key points to remember). After every 2–3 segments set "ask" to one quick question to check I followed, with its short "answer"; otherwise ask and answer are "". ${scope === 'book' ? 'Stay with the textbook.' : 'You may add a little from your own knowledge where it helps, and say so.'}`,
    schema: LECTURE_SCHEMA,
  });
}
// questions likely to come, from past papers + the book's topics
const PREDICT_SCHEMA = S({ questions: arr(S({ q: str, marks: int, why: str, topic: str })) });
export function predict({ papers, topics }) {
  return json({
    system: 'You are an experienced examiner of postgraduate medical exams.',
    user: `Past question papers:\n${papers}\n\nTopics in the student's books:\n${topics}\n\nList 20 questions likely to be asked next time: repeated themes, topics not asked for a while, important topics never asked. marks = 10 / 5 / 2 style, why = one line, topic = the book topic it belongs to (exact title from the list, or "").`,
    schema: PREDICT_SCHEMA,
  });
}
// the tutor: ask doubts about a topic, streamed as it writes; history = [{role, content}]
export async function tutor({ title, text, history, onText, web = false }) {
  const c = await getClient();
  const params = {
    model: MODEL, max_tokens: 8000, betas: BETAS, fallbacks: 'default', output_config: { effort: 'medium' },
    system: [{ type: 'text', text: SYS_BOOK + ' Answer the doctor’s questions about this topic clearly and briefly (spoken style if they are listening), citing pages as (p N). Say when something comes from outside the book.' },
      { type: 'text', text: `TOPIC: ${title}\n\nTEXTBOOK TEXT:\n${text}`, cache_control: { type: 'ephemeral' } }],
    messages: history,
    ...(web ? { tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 3 }] } : {}),
  };
  try {
    const stream = c.beta.messages.stream(params);
    stream.on('text', (t) => onText?.(t));
    const msg = await stream.finalMessage();
    check(msg);
    return textOf(msg);
  } catch (e) { throw niceError(e); }
}
// a quick check that the key works
export async function testKey() {
  const c = await getClient();
  try {
    const msg = await c.beta.messages.create({ model: MODEL, max_tokens: 200, betas: BETAS, fallbacks: 'default', output_config: { effort: 'low' }, messages: [{ role: 'user', content: 'Reply with the single word OK.' }] });
    check(msg);
    return textOf(msg).trim();
  } catch (e) { throw niceError(e); }
}
