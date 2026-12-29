// Voice: reading aloud (speechSynthesis) and listening (speech recognition) — for studying without reading.
const synth = window.speechSynthesis;
export const canSpeak = !!synth;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = !!SR;

let prefs = { rate: 1, voice: '' };
export function setPrefs(p) { prefs = { ...prefs, ...p }; }
export function voices() {
  const list = synth?.getVoices() || [];
  return list.filter((v) => /^en/i.test(v.lang)).sort((a, b) => (/IN/.test(b.lang) - /IN/.test(a.lang)) || (/premium|enhanced|natural/i.test(b.name) - /premium|enhanced|natural/i.test(a.name)));
}
const pickVoice = () => { const vs = voices(); return vs.find((v) => v.name === prefs.voice) || vs[0] || null; };
// speak text; long text is cut into sentences (iPhone stops long utterances). Resolves when finished or stopped.
let speakingId = 0;
export function speak(text, { rate } = {}) {
  if (!synth) return Promise.resolve();
  stop();
  const id = ++speakingId;
  const parts = String(text).replace(/\s+/g, ' ').match(/[^.!?;:]+[.!?;:]*|.+$/g) || [];
  const chunks = [];
  for (const p of parts) { const last = chunks[chunks.length - 1]; if (last && last.length + p.length < 220) chunks[chunks.length - 1] = last + ' ' + p; else chunks.push(p.trim()); }
  return new Promise((res) => {
    let i = 0;
    const next = () => {
      if (id !== speakingId || i >= chunks.length) return res(id === speakingId);
      const u = new SpeechSynthesisUtterance(chunks[i++].replace(/_{3,}/g, ' blank ').replace(/\bp ?(\d+)\b/g, 'page $1'));
      const v = pickVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-IN';
      u.rate = rate || prefs.rate;
      u.onend = next;
      u.onerror = next;
      synth.speak(u);
    };
    next();
  });
}
export function stop() { speakingId++; try { synth?.cancel(); } catch { /* */ } }
export const speaking = () => !!synth?.speaking;
export function pause() { try { synth?.pause(); } catch { /* */ } }
export function resume() { try { synth?.resume(); } catch { /* */ } }

// listen for one answer / question. Resolves with what was said ('' if nothing).
export function listen({ onPartial, timeoutMs = 12000 } = {}) {
  if (!SR) return Promise.reject(new Error('Listening is not available in this browser — use Safari on iPhone or Chrome'));
  return new Promise((res, rej) => {
    const rec = new SR();
    rec.lang = 'en-IN'; rec.continuous = false; rec.interimResults = true;
    let fin = '', inter = '';
    const t = setTimeout(() => { try { rec.stop(); } catch { /* */ } }, timeoutMs);
    rec.onresult = (e) => {
      inter = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) fin += ' ' + e.results[i][0].transcript; else inter += e.results[i][0].transcript; }
      onPartial?.((fin + ' ' + inter).trim());
    };
    rec.onerror = (e) => { clearTimeout(t); if (/not-allowed|service-not-allowed/.test(e.error)) rej(new Error('Microphone is blocked — allow it for this site in Settings')); else if (/no-speech|aborted/.test(e.error)) res(''); else rej(new Error('Listening stopped: ' + e.error)); };
    rec.onend = () => { clearTimeout(t); res((fin || inter).trim()); };
    try { rec.start(); } catch (e) { clearTimeout(t); rej(e); }
  });
}
// what a spoken reply means during a lesson
export function command(said) {
  const s = said.toLowerCase().trim();
  if (!s) return { cmd: 'none' };
  if (/^(stop|pause|wait)\b/.test(s)) return { cmd: 'pause' };
  if (/^(repeat|again|say (that|it) again|once more)\b/.test(s)) return { cmd: 'repeat' };
  if (/^(next|skip|go on|continue|carry on|move on)\b/.test(s)) return { cmd: 'next' };
  if (/^(back|previous|go back)\b/.test(s)) return { cmd: 'back' };
  if (/\b(slower|slow down)\b/.test(s)) return { cmd: 'slower' };
  if (/\b(faster|speed up|quicker)\b/.test(s)) return { cmd: 'faster' };
  if (/^(i )?(don'?t know|no idea|tell me|pass)\b/.test(s)) return { cmd: 'dontknow' };
  if (/\?$|^(what|why|how|when|which|who|where|explain|tell me|can you|is it|are|does|do)\b/.test(s)) return { cmd: 'question', text: said };
  return { cmd: 'answer', text: said };
}
// keep the screen on while a lesson plays (where supported)
let lock = null;
export async function keepAwake(on) {
  try {
    if (on && 'wakeLock' in navigator && !lock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); }
    if (!on && lock) { await lock.release(); lock = null; }
  } catch { /* */ }
}
