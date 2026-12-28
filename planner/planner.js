// Callus Planner — a separate Home Screen app (planner/) for EVERYTHING you have to do: your own to-dos (ward or not)
// plus the ward's pending work, read live from your Callus unit (same Google sign-in — nothing to upload).
// One list, prioritised: overdue → priority → how soon it is due. Alarms, deadlines, timers, voice entry.
// Your own to-dos sync between your phones in personal/<email> (only you can read it); ward items come from the
// unit's cases (allTodos, monitorDue, tomorrow's OT) and disappear by themselves once done in Callus.
const Planner = (() => {
  const PRI = { high: ['High', 3], med: ['Medium', 2], low: ['Low', 1] };
  const pad = (n) => String(n).padStart(2, '0');
  const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const local = (d) => `${isoDay(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fmtT = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase();
  const fmtWhen = (d) => {
    const t = isoDay(d), tm = isoDay(new Date(Date.now() + 864e5));
    return `${t === isoDay() ? '' : t === tm ? 'tomorrow ' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' '}${fmtT(d)}`;
  };
  const CALLUS = new URL('../', location.href).href; // the ward app

  // ---- storage: this phone + (when signed in) the private cloud copy
  const lkey = () => `planner.v1.${Store.myEmail || 'me'}`;
  const EMPTY = () => ({ tasks: [], ward: {}, alarms: [], timers: [], sw: { acc: 0, start: 0, laps: [] }, at: 0 });
  let data = EMPTY();
  function loadLocal() {
    try { data = { ...EMPTY(), ...JSON.parse(localStorage.getItem(lkey()) || '{}') }; } catch { /* keep */ }
    try {
      const anon = localStorage.getItem('planner.v1.me');
      if (Store.myEmail && anon && !localStorage.getItem(lkey())) { data = { ...EMPTY(), ...JSON.parse(anon), fromAnon: true }; localStorage.removeItem('planner.v1.me'); persist(); }
    } catch { /* */ }
    // to-dos made in Callus's old "My to-dos" page (v269) on this phone come across once
    try {
      const old = `wm.v1.tasks.${Store.myEmail || 'me'}`;
      const list = JSON.parse(localStorage.getItem(old) || '[]');
      if (list.length) { const have = new Set(data.tasks.map((t) => t.id)); data.tasks.push(...list.filter((t) => !have.has(t.id))); localStorage.removeItem(old); persist(); }
    } catch { /* */ }
  }
  let cloudOk = null; // null unknown, true syncing, false (rules not published / offline)
  let saveT = null;
  function persist() {
    data.at = Date.now();
    try { localStorage.setItem(lkey(), JSON.stringify(data)); } catch { /* full */ }
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      if (Store.mode !== 'firebase' || cloudOk === false || data.fromAnon) return; // fromAnon: wait for the merge
      Store.personalSave(JSON.parse(JSON.stringify(data))).then(() => { cloudOk = true; }).catch(() => { cloudOk = false; draw(); });
    }, 800);
  }
  let unwatch = null;
  function watchCloud() {
    unwatch?.();
    let first = false;
    unwatch = Store.personalWatch((doc, pending) => {
      cloudOk = true;
      if (pending || !doc) { if (!doc) { delete data.fromAnon; if (data.tasks.length || data.alarms.length) persist(); } return; }
      if (!first && data.fromAnon) {
        // first look at the cloud copy: merge it with this phone's (by id), so neither side's to-dos are lost
        first = true;
        const byId = (a = [], b = []) => { const m = new Map(a.map((x) => [x.id, x])); for (const x of b) if (!m.has(x.id)) m.set(x.id, x); return [...m.values()]; };
        const newer = (doc.at || 0) > (data.at || 0) ? doc : data, older = newer === doc ? data : doc;
        const merged = { ...EMPTY(), ...newer, tasks: byId(newer.tasks, older.tasks), alarms: byId(newer.alarms, older.alarms), timers: byId(newer.timers, older.timers), ward: { ...(older.ward || {}), ...(newer.ward || {}) } };
        delete merged.fromAnon;
        data = merged; try { localStorage.setItem(lkey(), JSON.stringify(data)); } catch { /* */ }
        persist();
        draw(); return;
      }
      if ((doc.at || 0) > (data.at || 0)) { data = { ...EMPTY(), ...doc }; try { localStorage.setItem(lkey(), JSON.stringify(data)); } catch { /* */ } draw(); }
      else if ((doc.at || 0) < (data.at || 0)) persist();
    }, () => { cloudOk = false; draw(); });
  }

  // ---- ward work from Callus (live)
  const unitId = () => Store.meta.unitId;
  const nameOf = (c) => `${c.name || 'PATIENT'}${c.age ? ` ${c.age}/${String(c.sex || '').charAt(0)}` : ''}`;
  function wardItems() {
    if (Store.mode !== 'firebase' && !Store.guest && !Object.keys(Store.cases || {}).length) return [];
    const out = [];
    const today = isoDay();
    const tom = isoDay(new Date(Date.now() + 864e5));
    const at = (hh, mm) => `${today}T${pad(hh)}:${pad(mm)}`;
    const cases = Object.entries(Store.cases || {}).map(([id, c]) => ({ id, ...c }))
      .filter((c) => ['preop', 'posted', 'postop', '', undefined].includes(c.status));
    const otTomorrow = cases.filter((c) => c.status === 'posted' && c.otDate === tom);
    for (const c of cases) {
      const where = [c.ward, c.status === 'postop' ? 'post-op' : c.status === 'posted' ? `posted ${c.otDate === tom ? 'tomorrow' : c.otDate || ''}` : 'pre-op'].filter(Boolean).join(' · ');
      let items = [];
      try { items = allTodos(c); } catch { /* data.js missing */ }
      for (const it of items) {
        const old = it.at && Date.now() - it.at > 2 * 864e5;
        const label = { inv: 'Investigation', op: 'Opinion', task: 'Ward work', pac: 'PAC' }[it.kind] || 'Ward';
        out.push({ id: `w:${c.id}:${it.kind}:${it.key}`, ward: true, caseId: c.id, kind: label, text: `${it.line} — ${nameOf(c)}`, sub: where,
          pri: it.kind === 'pac' && otTomorrow.includes(c) ? 'high' : old ? 'high' : 'med', since: it.at || null,
          deadline: it.kind === 'pac' && otTomorrow.includes(c) ? at(17, 0) : '' });
      }
      try {
        for (const d of monitorDue(c, unitId(), today)) {
          out.push({ id: `w:${c.id}:due:${d.k}:${today}`, ward: true, caseId: c.id, kind: 'Due today', text: `${d.title} — ${nameOf(c)}`, sub: [where, d.why].filter(Boolean).join(' · '), pri: 'med', deadline: at(14, 0) });
        }
      } catch { /* */ }
    }
    if (otTomorrow.length) {
      const n = otTomorrow.length;
      out.push({ id: `w:ot:blood:${today}`, ward: true, kind: "Tomorrow's OT", text: `BLOOD RESERVATION — ${n} CASE${n > 1 ? 'S' : ''} FOR TOMORROW`, sub: otTomorrow.map((c) => c.name).join(', '), pri: 'high', deadline: at(13, 30), link: '#/ot/list' });
      out.push({ id: `w:ot:xray:${today}`, ward: true, kind: "Tomorrow's OT", text: 'SEND PRE-OP RADIOGRAPHS TO THE GROUP', sub: otTomorrow.map((c) => c.name).join(', '), pri: 'high', deadline: at(18, 0), link: '#/ot/list' });
    }
    // what you set on them here (priority, done for today)
    return out.map((t) => {
      const o = data.ward[t.id] || {};
      return { ...t, pri: o.pri || t.pri, doneOn: o.doneOn || '', snooze: o.snooze, fired: o.fired || {} };
    });
  }

  // ---- when things are due
  const isDone = (t) => (t.daily || t.ward ? t.doneOn === isoDay() : !!t.done);
  const hm = (v) => { const [hh, mm] = String(v).slice(-5).split(':').map(Number); const d = new Date(); d.setHours(hh, mm, 0, 0); return d; };
  const when = (t, f) => { if (!t[f]) return null; if (t.daily) return hm(t[f]); const d = new Date(t[f]); return isNaN(d) ? null : d; };
  const alarmAt = (t) => when(t, 'alarm');
  const deadlineAt = (t) => when(t, 'deadline');
  const overdue = (t) => !isDone(t) && deadlineAt(t) && deadlineAt(t) < new Date();
  function score(t) {
    const now = Date.now();
    let s = PRI[t.pri || 'med'][1] * 100;
    const soon = [deadlineAt(t), alarmAt(t), t.timerEnds ? new Date(t.timerEnds) : null].filter(Boolean).map((d) => d - now);
    if (soon.length) { const m = Math.min(...soon) / 60000; s += m < 0 ? 400 : m < 60 ? 250 : m < 180 ? 150 : m < 1440 ? 60 : 0; }
    if (t.since) s += Math.min(60, Math.floor((now - t.since) / 864e5) * 15); // the longer it waits, the higher it goes
    if (t.daily) s += 20;
    return s;
  }
  const filters = { all: () => true, ward: (t) => t.ward, mine: (t) => !t.ward };
  const st = { filter: (() => { try { return localStorage.getItem('planner.filter') || 'all'; } catch { return 'all'; } })(), edit: null, heard: '', adding: false, showDone: false };
  const everything = () => [...data.tasks, ...wardItems()];
  const ranked = () => everything().filter((t) => !isDone(t) && filters[st.filter](t)).sort((a, b) => score(b) - score(a) || (a.created || 0) - (b.created || 0));

  // ---- voice: one sentence → a filled form
  const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty five': 45, sixty: 60, ninety: 90 };
  const num = (w) => (/^\d+$/.test(w) ? +w : NUM[w] ?? null);
  function hour12(hh, mm, ap) {
    if (/p/.test(ap || '') && hh < 12) hh += 12;
    else if (/a/.test(ap || '') && hh === 12) hh = 0;
    else if (!ap && hh >= 1 && hh <= 7) hh += 12; // "at 5" = 5 PM
    return [hh, mm];
  }
  function parse(said) {
    let s = ` ${String(said).toLowerCase().replace(/[,!?]/g, ' ').replace(/\s+/g, ' ')} `;
    const out = { pri: 'med', daily: false, alarm: '', deadline: '', timer: 0, text: '' };
    const cut = (re) => { const m = s.match(re); if (m) s = s.replace(m[0], ' '); return m; };
    if (cut(/\b(very urgent|urgent(ly)?|important|high priority|top priority|priority high|asap|immediately|emergency)\b/)) out.pri = 'high';
    else if (cut(/\b(low priority|priority low|not urgent|whenever possible|if time permits|sometime)\b/)) out.pri = 'low';
    else cut(/\b(medium priority|normal priority)\b/);
    if (cut(/\b(every ?day|daily|each day|every morning|every evening|every night)\b/)) out.daily = true;
    let day = new Date();
    if (cut(/\bday after tomorrow\b/)) day = new Date(Date.now() + 2 * 864e5);
    else if (cut(/\btomorrow\b/)) day = new Date(Date.now() + 864e5);
    else cut(/\btoday\b/);
    const wd = s.match(/\b(?:on |this |next )?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/);
    if (wd) { s = s.replace(wd[0], ' '); const want = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].indexOf(wd[1]); day = new Date(); do day = new Date(day.getTime() + 864e5); while (day.getDay() !== want); }
    const tm = cut(/\b(?:in|after|within|timer(?: for| of)?|set a timer(?: for)?)\s+(half an?|\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty five|forty|sixty|ninety)\s*(minutes?|mins?|hours?|hrs?)\b/);
    if (tm) out.timer = /half/.test(tm[1]) ? 30 : (num(tm[1]) || 0) * (/^h/.test(tm[2]) ? 60 : 1);
    const TIME = /\b(at|by|before|till|until|deadline|due|around)\s+(\d{1,2})(?:[:. ](\d{2}))?\s*(a\.?m\.?|p\.?m\.?|o'?clock|in the morning|in the evening|at night)?(?=\s)/;
    let m;
    while ((m = s.match(TIME))) {
      s = s.replace(m[0], ' ');
      let hh = +m[2], mm = +(m[3] || 0);
      let ap = m[4] || '';
      if (/morning/.test(ap)) ap = 'am'; else if (/evening|night/.test(ap)) ap = 'pm'; else if (/o'?clock/.test(ap)) ap = '';
      [hh, mm] = hour12(hh, mm, ap);
      if (hh > 23 || mm > 59) continue;
      const d = new Date(day); d.setHours(hh, mm, 0, 0);
      const v = out.daily ? `${pad(hh)}:${pad(mm)}` : local(d);
      if (/by|before|till|until|deadline|due/.test(m[1])) out.deadline = v; else out.alarm = v;
    }
    const word = cut(/\b(at|by|before)\s+(noon|midday|lunch|midnight|evening|night)\b/);
    if (word) { const hh = /noon|midday|lunch/.test(word[2]) ? 12 : /midnight/.test(word[2]) ? 23 : /evening/.test(word[2]) ? 18 : 21; const d = new Date(day); d.setHours(hh, /midnight/.test(word[2]) ? 59 : 0, 0, 0); const v = out.daily ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : local(d); if (word[1] === 'at') out.alarm = v; else out.deadline = v; }
    s = s.replace(/\s+/g, ' ').replace(/\b(please|remind me( to| about)?|reminder( to)?|set( an)? alarm( to| for)?|alarm( to| for)?|add( a)? (task|to ?do)( to)?|new (task|to ?do)|to ?do|i (need|have|want) to|i must|don'?t forget to|remember to|priority)\b/g, ' ')
      .replace(/\s+/g, ' ').trim().replace(/^(to|and|then)\s+/, '').replace(/\s+(and|then)$/, '');
    out.text = s.toUpperCase();
    return out;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function listen(onText, onState) {
    if (!SR) { toast('Voice is not available here — use the keyboard’s 🎤', 4000); return null; }
    const rec = new SR();
    rec.lang = 'en-IN'; rec.continuous = false; rec.interimResults = true;
    let fin = '';
    rec.onresult = (e) => { let int = ''; for (let i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) fin += ' ' + e.results[i][0].transcript; else int += e.results[i][0].transcript; } onState?.('hearing', (fin + ' ' + int).trim()); };
    rec.onerror = (e) => { if (/not-allowed/.test(e.error)) toast('Microphone is blocked — allow it in Settings → Safari → Microphone.', 5000); else if (!/no-speech|aborted/.test(e.error)) toast('Voice stopped: ' + e.error, 3000); };
    rec.onend = () => { onState?.('end'); if (fin.trim()) onText(fin.trim()); };
    try { rec.start(); onState?.('listening'); } catch { /* running */ }
    return rec;
  }

  // ---- alarms
  let ringing = null, audio = null;
  function beep() {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audio.currentTime;
      [0, 0.25, 0.5].forEach((dt) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = 'square'; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.25, t0 + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.18); o.connect(g).connect(audio.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.2); });
    } catch { /* */ }
    try { navigator.vibrate?.([300, 150, 300]); } catch { /* */ }
  }
  const unlock = () => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { /* */ } };
  document.addEventListener('touchend', unlock, { capture: true });
  async function notify(title, body, tag) {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const opts = { body, tag, renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data: { hash: '#/' } };
    try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg?.showNotification) return reg.showNotification(title, opts); } catch { /* */ }
    try { new Notification(title, opts); } catch { /* */ }
  }
  // ring({ text }, why, { done, snooze }) — full-screen while open + a notification
  function ring(t, why, acts = {}) {
    notify(`⏰ ${why}`, t.text, 'pl-' + (t.id || why));
    if (document.hidden) return;
    stopRing();
    const box = document.createElement('div');
    box.className = 'task-alarm';
    box.innerHTML = `<div class="task-alarm-card card"><div class="task-alarm-ico">⏰</div><div class="task-alarm-why">${h(why)}</div><div class="task-alarm-text">${h(t.text)}</div>
      <div class="actions">${acts.done ? '<button class="btn primary" data-ta="done">✓ Done</button>' : ''}<button class="btn${acts.done ? '' : ' primary'}" data-ta="snooze">Snooze 10 min</button><button class="btn" data-ta="close">${acts.done ? 'Dismiss' : 'Stop'}</button></div></div>`;
    document.body.appendChild(box);
    let n = 0;
    const iv = setInterval(() => { if (++n > 40) stopRing(); else beep(); }, 1500);
    beep();
    ringing = { box, iv };
    box.onclick = (e) => {
      const a = e.target.closest('[data-ta]')?.dataset.ta;
      if (!a) return;
      if (a === 'done') acts.done?.();
      if (a === 'snooze') acts.snooze?.();
      stopRing(); draw();
    };
  }
  const ringTask = (t, why) => ring(t, why, { done: () => markDone(t, true), snooze: () => change(t, { snooze: Date.now() + 10 * 60e3 }) });
  function stopRing() { if (!ringing) return; clearInterval(ringing.iv); ringing.box.remove(); ringing = null; }
  function check() {
    const now = Date.now();
    const today = isoDay();
    for (const t of everything()) {
      if (isDone(t)) continue;
      const tag = t.daily || t.ward ? today : 'x';
      const f = { ...(t.fired || {}) };
      const fire = (k, why) => { f[k] = tag; change(t, { fired: f }); ringTask(t, why); };
      if (t.snooze && now >= t.snooze) { change(t, { snooze: 0 }); ringTask(t, 'Snoozed reminder'); continue; }
      if (t.timerEnds && now >= t.timerEnds) { change(t, { timerEnds: 0 }); ringTask(t, 'Timer finished'); continue; }
      const a = alarmAt(t);
      if (a && now >= +a && now < +a + 6 * 3600e3 && f.a !== tag) { fire('a', `Alarm · ${fmtT(a)}`); continue; }
      const d = deadlineAt(t);
      if (d && now >= +d - 30 * 60e3 && now < +d && f.d30 !== tag) { fire('d30', `Due in ${Math.max(1, Math.round((d - now) / 60e3))} min (by ${fmtT(d)})`); continue; }
      if (d && now >= +d && now < +d + (t.ward ? 3600e3 : 12 * 3600e3) && f.d !== tag) { fire('d', `Deadline now — ${fmtT(d)}`); continue; }
    }
    // the Alarms tab
    const dow = new Date().getDay();
    for (const a of data.alarms) {
      if (a.snooze && now >= a.snooze) { a.snooze = 0; persist(); ringAlarm(a, 'Snoozed alarm'); continue; }
      if (!a.on) continue;
      const days = a.days || [];
      if (days.length && !days.includes(dow)) continue;
      const at = hm(a.time);
      if (now >= +at && now < +at + 3600e3 && a.fired !== today) {
        a.fired = today;
        if (!days.length) a.on = false; // a one-time alarm switches itself off
        persist(); ringAlarm(a, `Alarm · ${fmtT(at)}`);
      }
    }
    // the Timer tab
    for (const t of data.timers) if (t.ends && !t.paused && now >= t.ends) {
      t.ends = 0; t.done = true; persist();
      ring({ id: t.id, text: t.label || `${fmtDur(t.dur)} timer` }, 'Timer finished', { snooze: () => { t.done = false; t.ends = Date.now() + 10 * 60e3; persist(); } });
    }
    tick();
    document.querySelectorAll('[data-left]').forEach((el) => { const ms = +el.dataset.left - Date.now(); el.textContent = ms > 0 ? `⏱ ${clockOf(ms)}${el.dataset.bare ? '' : ' left'}` : '⏱ done'; });
  }

  const clockOf = (ms) => { const t = Math.ceil(ms / 1000); const hh = Math.floor(t / 3600), mm = Math.floor(t / 60) % 60, ss = t % 60; return hh ? `${hh}:${pad(mm)}:${pad(ss)}` : `${mm}:${pad(ss)}`; };
  const fmtDur = (sec) => { const hh = Math.floor(sec / 3600), mm = Math.floor(sec / 60) % 60, ss = sec % 60; return [hh && `${hh} h`, mm && `${mm} min`, ss && `${ss} s`].filter(Boolean).join(' ') || '0 s'; };
  const ringAlarm = (a, why) => ring({ id: a.id, text: a.label || 'Alarm' }, why, { snooze: () => { a.snooze = Date.now() + 10 * 60e3; persist(); } });
  const swMs = () => (data.sw.acc || 0) + (data.sw.start ? Date.now() - data.sw.start : 0);
  const swFmt = (ms) => { const cs = Math.floor(ms / 10) % 100, t = Math.floor(ms / 1000); return `${Math.floor(t / 3600) ? Math.floor(t / 3600) + ':' : ''}${pad(Math.floor(t / 60) % 60)}:${pad(t % 60)}.${pad(cs)}`; };
  // every second (and faster for the stopwatch): clock hands, digital clock, stopwatch
  function tick() {
    const d = new Date();
    const q = (sel) => root?.querySelector(sel);
    const dig = q('[data-clock]');
    if (dig) dig.textContent = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).toUpperCase();
    const rot = (sel, deg) => { const el = q(sel); if (el) el.setAttribute('transform', `rotate(${deg} 100 100)`); };
    rot('#hand-h', (d.getHours() % 12) * 30 + d.getMinutes() * 0.5);
    rot('#hand-m', d.getMinutes() * 6 + d.getSeconds() * 0.1);
    rot('#hand-s', d.getSeconds() * 6);
    root?.querySelectorAll('[data-zone]').forEach((el) => { el.textContent = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: el.dataset.zone }); });
    root?.querySelectorAll('[data-tleft]').forEach((el) => { const t = data.timers.find((x) => x.id === el.dataset.tleft); if (!t) return; const ms = t.paused ? t.left : t.ends - Date.now(); el.textContent = t.done ? '0:00' : clockOf(Math.max(0, ms)); const ring2 = el.closest('.pl-timer')?.querySelector('circle.prog'); if (ring2) ring2.style.strokeDashoffset = String(301.6 * (1 - Math.max(0, ms) / (t.dur * 1000))); });
  }
  setInterval(() => { const el = root?.querySelector('[data-sw]'); if (el) el.textContent = swFmt(swMs()); }, 47);

  // ---- changes (own to-dos in data.tasks; ward items keep only your overrides in data.ward)
  function change(t, ch) {
    if (t.ward) { data.ward[t.id] = { ...(data.ward[t.id] || {}), ...ch }; }
    else { const x = data.tasks.find((y) => y.id === t.id); if (x) Object.assign(x, ch); }
    persist();
  }
  function markDone(t, on) {
    if (t.ward || t.daily) change(t, { doneOn: on ? isoDay() : '', timerEnds: 0, snooze: 0 });
    else change(t, { done: on, doneAt: on ? Date.now() : 0, timerEnds: 0, snooze: 0 });
  }
  function tidy() {
    const keep = data.tasks.filter((t) => !(t.done && t.doneAt && Date.now() - t.doneAt > 7 * 864e5));
    const live = new Set(wardItems().map((t) => t.id));
    let dirty = keep.length !== data.tasks.length;
    for (const id of Object.keys(data.ward)) if (!live.has(id) && Store.synced) { delete data.ward[id]; dirty = true; }
    data.tasks = keep;
    if (dirty) persist();
  }
  function ics(t) {
    const d = alarmAt(t) || deadlineAt(t);
    if (!d) return toast('Give it an alarm time or a deadline first', 3000);
    const s = (x) => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
    const txt = String(t.text).replace(/[,;\\]/g, (c) => '\\' + c);
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Callus//Planner//EN', 'BEGIN:VEVENT', `UID:${t.id}@callus-planner`, `DTSTAMP:${s(new Date())}`, `DTSTART:${s(d)}`, `DTEND:${s(new Date(+d + 15 * 60e3))}`,
      `SUMMARY:${txt}`, t.rrule ? `RRULE:${t.rrule}` : t.daily ? 'RRULE:FREQ=DAILY' : '', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${txt}`, 'TRIGGER:-PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
    const file = new File([body], `${String(t.text).slice(0, 30).replace(/[^\w ]+/g, '').trim() || 'to-do'}.ics`, { type: 'text/calendar' });
    try { if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {}); } catch { /* */ }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  }

  function alarmIcs(a) {
    const d = hm(a.time); if (+d < Date.now()) d.setDate(d.getDate() + 1);
    const days = a.days || [];
    while (days.length && !days.includes(d.getDay())) d.setDate(d.getDate() + 1);
    const BY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    ics({ id: a.id, text: a.label || 'ALARM', alarm: local(d), rrule: days.length === 7 ? 'FREQ=DAILY' : days.length ? `FREQ=WEEKLY;BYDAY=${days.map((x) => BY[x]).join(',')}` : '' });
  }
  // ---- drawing
  function chips(t) {
    const out = [];
    const a = alarmAt(t), d = deadlineAt(t);
    if (t.ward) out.push(`<span class="tk-chip ward">🏥 ${h(t.kind)}</span>`);
    if (t.daily) out.push('<span class="tk-chip">↻ every day</span>');
    if (a) out.push(`<span class="tk-chip">⏰ ${h(t.daily ? fmtT(a) : fmtWhen(a))}</span>`);
    if (d) out.push(`<span class="tk-chip ${overdue(t) ? 'bad' : d - Date.now() < 3600e3 ? 'warn' : ''}">${overdue(t) ? '⚠ overdue · was due' : '⌛ by'} ${h(t.daily || t.ward ? fmtT(d) : fmtWhen(d))}</span>`);
    if (t.since) { const n = Math.floor((Date.now() - t.since) / 864e5); if (n >= 1) out.push(`<span class="tk-chip ${n >= 2 ? 'warn' : ''}">waiting ${n} day${n > 1 ? 's' : ''}</span>`); }
    if (t.timerEnds) out.push(`<span class="tk-chip warn" data-left="${t.timerEnds}">⏱</span>`);
    else if (t.timer) out.push(`<span class="tk-chip">⏱ ${t.timer} min</span>`);
    if (t.snooze) out.push(`<span class="tk-chip">😴 till ${h(fmtT(new Date(t.snooze)))}</span>`);
    return out.join('');
  }
  function row(t) {
    const done = isDone(t);
    return `<li class="tk-row pri-${t.pri || 'med'}${done ? ' done' : ''}${overdue(t) ? ' over' : ''}${t.ward ? ' is-ward' : ''}">
      <label class="tk-check"><input type="checkbox" data-done="${h(t.id)}" ${done ? 'checked' : ''} aria-label="Done"></label>
      <div class="tk-body"><div class="tk-text">${h(t.text)}</div>${t.sub ? `<div class="tk-sub">${h(t.sub)}</div>` : ''}
        <div class="tk-chips"><button type="button" class="tk-pri" data-pri="${h(t.id)}" title="Change priority">${PRI[t.pri || 'med'][0]}</button>${chips(t)}</div></div>
      <div class="tk-acts">${!done && t.timer ? `<button class="icon" data-timer="${h(t.id)}">${t.timerEnds ? '⏹' : '▶'}</button>` : ''}
        ${!done && (t.alarm || t.deadline) ? `<button class="icon" data-ics="${h(t.id)}" title="Phone calendar">📅</button>` : ''}
        ${t.ward ? `<a class="icon" href="${h(CALLUS + (t.caseId ? '#/case/' + t.caseId : t.link || '#/'))}" title="Open in Callus">↗</a>`
          : `<button class="icon" data-edit="${h(t.id)}" title="Edit">✎</button><button class="icon" data-del="${h(t.id)}" title="Delete">🗑</button>`}</div></li>`;
  }
  function formHTML(t) {
    const v = t || { pri: 'med' };
    const dl = (x) => (v.daily ? (x || '').slice(-5) : x || '');
    return `<form class="card form tk-form" id="tk-form">
      <label class="span2">To-do<input name="text" value="${h(v.text || '')}" placeholder="What needs doing — ward or anything else" required autocomplete="off"></label>
      <div class="span2 tk-seg">${['high', 'med', 'low'].map((k) => `<label class="tk-segb pri-${k}"><input type="radio" name="pri" value="${k}" ${(v.pri || 'med') === k ? 'checked' : ''}> ${PRI[k][0]}</label>`).join('')}</div>
      <label class="tk-daily"><input type="checkbox" name="daily" ${v.daily ? 'checked' : ''}> Every day</label>
      <label>⏰ Alarm<input name="alarm" type="${v.daily ? 'time' : 'datetime-local'}" value="${h(dl(v.alarm))}"></label>
      <label>⌛ Deadline<input name="deadline" type="${v.daily ? 'time' : 'datetime-local'}" value="${h(dl(v.deadline))}"></label>
      <label>⏱ Timer (minutes)<input name="timer" type="number" min="0" max="1440" inputmode="numeric" value="${v.timer || ''}" placeholder="—"></label>
      <label class="tk-daily"><input type="checkbox" name="start"> Start the timer now</label>
      <div class="actions span2"><button class="btn primary">${t ? 'Save' : '+ Add'}</button><button type="button" class="btn" id="tk-cancel">Cancel</button></div>
    </form>`;
  }
  // Anyone with a Google account can use the Planner for their own to-dos; the ward part needs a Callus team.
  const noSign = () => { try { return localStorage.getItem('planner.nosign') === '1'; } catch { return false; } };
  const wardOn = () => Store.mode === 'firebase' && Store.status === 'ok';
  const gated = () => Store.mode === 'firebase' && !noSign() && !['ok', 'denied'].includes(Store.status) && !/^error/.test(Store.status);
  function gateHTML() {
    const s = Store.status;
    return `<div class="card pl-gate"><img src="icon-192.png" alt="" class="pl-logo"><h2>Callus Planner</h2>
      <p>Your to-dos in one list, in order of priority — with calendar, clock, alarms and timers. On a Callus team? Your ward’s pending work comes in by itself.</p>
      ${s === 'signed-out' ? `<button class="btn primary" id="pl-signin">Sign in with Google</button>
          <p class="muted small">Any Google account. Your list stays private and is the same on all your phones.</p>
          <button class="btn small" id="pl-nosign">Use without signing in</button><p class="muted small">(kept on this phone only)</p>`
        : s === 'unverified' ? '<p class="bad">This account’s email isn’t confirmed yet.</p><button class="btn primary" id="pl-out">Use another account</button>'
        : `<p class="muted">${s === 'connecting' ? 'Signing in' : h(s)}…</p>`}</div>`;
  }
  function acctHTML() {
    const u = Store.user;
    if (Store.mode !== 'firebase') return '';
    if (!u) return noSign() ? '<button class="btn small" id="pl-signin2">Sign in to sync</button>' : '';
    return `<button class="btn small" id="pl-acct" title="${h(u.email)}">${h((u.displayName || u.email || '').split(/[ @]/)[0])} ▾</button>`;
  }
  let root = null;
  const TABS = [['plan', '✅', 'Plan'], ['cal', '📅', 'Calendar'], ['clock', '🕐', 'Clock'], ['alarm', '⏰', 'Alarms'], ['timer', '⏱', 'Timer']];
  st.tab = (() => { try { return localStorage.getItem('planner.tab') || 'plan'; } catch { return 'plan'; } })();
  function draw() {
    if (!root) return;
    const ac = document.getElementById('pl-acctbox'); if (ac) ac.innerHTML = acctHTML();
    if (gated()) { root.innerHTML = gateHTML(); mountGate(); return; }
    tidy();
    const body = { plan: planHTML, cal: calHTML, clock: clockHTML, alarm: alarmHTML, timer: timerHTML }[st.tab] || planHTML;
    const over = ranked().filter(overdue).length;
    root.innerHTML = `<div class="pl-page">${body()}</div>
      <nav class="pl-tabs">${TABS.map(([k, i, l]) => `<button type="button" class="${st.tab === k ? 'on' : ''}" data-tab="${k}"><span class="pl-ti">${i}</span>${l}${k === 'plan' && over ? `<b class="pl-badge">${over}</b>` : ''}</button>`).join('')}</nav>`;
    mount();
    tick();
  }
  function planHTML() {
    const list = ranked();
    const all = everything();
    const next = list[0];
    const over = list.filter(overdue);
    const rest = list.filter((t) => !overdue(t));
    const done = all.filter((t) => isDone(t) && filters[st.filter](t));
    const nWard = all.filter((t) => t.ward && !isDone(t)).length, nMine = all.filter((t) => !t.ward && !isDone(t)).length;
    const notif = typeof Notification === 'undefined' ? 'none' : Notification.permission;
    const unit = wardOn() ? `Unit ${h(unitId())}` : '';
    const wardNote = Store.mode !== 'firebase' ? '' : !Store.user ? ' · not signed in — this phone only' : Store.status === 'denied' ? ' · ward: not on a Callus team' : /^error/.test(Store.status) ? ' · offline' : '';
    return `
      <div class="pl-top"><div><h2>Today</h2><div class="muted small">${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}${unit ? ` · ward: ${unit}` : h(wardNote)}${cloudOk === false && Store.mode === 'firebase' ? ' · <span class="warn-text">saved on this phone only</span>' : ''}</div></div>
        ${Store.myUnits?.length > 1 ? `<select id="pl-unit" aria-label="Ward unit">${Store.myUnits.map((k) => `<option value="${k}" ${k === Store.unitKey ? 'selected' : ''}>Unit ${UNITS[Store.unitKeys.indexOf(k)].id}</option>`).join('')}</select>` : ''}</div>
      ${notif === 'default' ? '<div class="notice">🔔 <button class="btn small primary" id="pl-allow">Allow alarms</button> so reminders reach you when the Planner is in the background.</div>' : notif === 'denied' ? '<div class="notice">🔔 Notifications are off for the Planner — alarms ring only while it is open.</div>' : ''}
      <div class="pl-add">
        <button type="button" class="btn primary pl-mic" id="pl-mic">🎤 Speak a to-do</button>
        <button type="button" class="btn" id="pl-type">⌨ Type</button>
      </div>
      <div class="muted small pl-heard" id="pl-heard">${st.heard ? `Heard: “${h(st.heard)}”` : 'Say it in one go: “urgent, call cardiology for Murugan by 4 pm” · “pay the electricity bill by Friday” · “every day at 8 am check drains” · “in 20 minutes recheck BP”'}</div>
      ${st.adding || st.edit ? formHTML(st.edit ? data.tasks.find((t) => t.id === st.edit) : st.adding === true ? null : st.adding) : ''}
      <div class="chips pl-filter">${[['all', `All (${nWard + nMine})`], ['ward', `🏥 Ward (${nWard})`], ['mine', `Mine (${nMine})`]].map(([k, l]) => `<button type="button" class="chip${st.filter === k ? ' on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
      ${next ? `<div class="card tk-next pri-${next.pri || 'med'}"><div class="muted small">DO NEXT</div><div class="tk-next-text">${h(next.text)}</div>${next.sub ? `<div class="tk-sub">${h(next.sub)}</div>` : ''}<div class="tk-chips">${chips(next)}</div>
        <div class="actions"><button class="btn primary small" data-done-btn="${h(next.id)}">✓ Done</button>${next.ward ? `<a class="btn small" href="${h(CALLUS + (next.caseId ? '#/case/' + next.caseId : next.link || '#/'))}">Open in Callus ↗</a>` : ''}</div></div>` : '<div class="card empty">Nothing left to do. 🎉</div>'}
      ${over.length ? `<div class="card"><h3 class="bad">⚠ Overdue (${over.length})</h3><ul class="tk-list">${over.map(row).join('')}</ul></div>` : ''}
      ${rest.length ? `<div class="card"><h3>In order of priority (${rest.length})</h3><ul class="tk-list">${rest.map(row).join('')}</ul></div>` : ''}
      ${done.length ? `<details class="card tk-donebox" ${st.showDone ? 'open' : ''}><summary>✓ Done today (${done.length})</summary><ul class="tk-list">${done.map(row).join('')}</ul></details>` : ''}
      <details class="page-help"><summary>ℹ How to use the Planner ▾</summary><ul>
        <li><b>🏥 Ward</b> items come by themselves from your Callus unit — pending investigations, opinions, ward works, PAC, the day’s ESR / sugars / RFT, tomorrow’s OT (blood reservation by 1:30 PM, radiographs by 6 PM). They go away once done in Callus; ticking one here only hides it for today. ↗ opens the patient in Callus.</li>
        <li><b>Mine</b>: anything else — ward or not. 🎤 and say it in one sentence: “urgent” = High, “at 5 pm” = alarm, “by 4 pm” = deadline (warns 30 min before), “in 20 minutes” = timer, “every day” = comes back each day.</li>
        <li>Tap the priority (High / Medium / Low) on any item to change it. <b>Do next</b> = overdue first, then priority, how soon it’s due and how long it has waited.</li>
        <li>Alarms ring while the Planner is open and as notifications in the background (iPhone: from the Home Screen icon, after “Allow alarms”). 📅 puts one in the phone calendar so it rings even when the app is closed.</li>
        <li>Your own to-dos are private (only your Google account sees them) and the same on all your phones.</li></ul></details>`;
  }

  // ---- Calendar: month grid; dots = to-dos with an alarm / deadline that day, OT days, alarms
  st.month = null; st.day = isoDay();
  const otOn = (day) => Object.entries(Store.cases || {}).filter(([, c]) => c.otDate === day && ['posted', 'postop'].includes(c.status)).map(([id, c]) => ({ id, ...c }));
  const dayOf = (t, f) => (t[f] && !t.daily ? String(t[f]).slice(0, 10) : '');
  function onDay(day) {
    const dow = new Date(day + 'T00:00:00').getDay();
    const future = day >= isoDay();
    const items = everything().filter((t) => dayOf(t, 'alarm') === day || dayOf(t, 'deadline') === day || (t.daily && future));
    const alarms = data.alarms.filter((a) => a.on && ((a.days || []).length ? a.days.includes(dow) : future && day === isoDay()));
    return { items, alarms, ot: otOn(day) };
  }
  function calHTML() {
    const m = st.month || isoDay().slice(0, 7);
    const [y, mo] = m.split('-').map(Number);
    const first = new Date(y, mo - 1, 1);
    const lead = (first.getDay() + 6) % 7; // Monday first
    const n = new Date(y, mo, 0).getDate();
    const cells = [];
    for (let i = 0; i < lead; i++) cells.push('<span></span>');
    for (let d = 1; d <= n; d++) {
      const day = `${m}-${pad(d)}`;
      const o = onDay(day);
      const dated = o.items.filter((t) => !t.daily);
      const dots = [dated.some((t) => !isDone(t)) && '<i class="dot todo"></i>', o.ot.length && '<i class="dot ot"></i>', dated.some((t) => overdue(t)) && '<i class="dot bad"></i>'].filter(Boolean).join('');
      cells.push(`<button type="button" class="pl-day${day === isoDay() ? ' today' : ''}${day === st.day ? ' sel' : ''}" data-day="${day}">${d}<span class="dots">${dots}</span></button>`);
    }
    const o = onDay(st.day);
    const dlabel = new Date(st.day + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
    return `<div class="card pl-cal">
        <div class="pl-cal-head"><button class="btn small" data-mon="-1">‹</button><b>${first.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</b><button class="btn small" data-mon="1">›</button></div>
        <div class="pl-grid wk">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x) => `<span>${x}</span>`).join('')}</div>
        <div class="pl-grid">${cells.join('')}</div>
        <div class="muted small pl-key"><i class="dot todo"></i> to-do <i class="dot ot"></i> OT day <i class="dot bad"></i> overdue ${m !== isoDay().slice(0, 7) || st.day !== isoDay() ? '· <button class="linkish" data-today>Today</button>' : ''}</div>
      </div>
      <div class="card"><h3>${h(dlabel)}</h3>
        ${o.ot.length ? `<div class="pl-ot">🏥 <b>OT</b> — ${o.ot.map((c) => h(c.name)).join(', ')}</div>` : ''}
        ${o.alarms.map((a) => `<div class="pl-al-line">⏰ ${h(fmtT(hm(a.time)))} · ${h(a.label || 'Alarm')}</div>`).join('')}
        ${o.items.length ? `<ul class="tk-list">${o.items.sort((a, b) => score(b) - score(a)).map(row).join('')}</ul>` : o.ot.length || o.alarms.length ? '' : '<p class="muted">Nothing on this day.</p>'}
        <div class="actions"><button class="btn primary small" data-addon="${st.day}">+ To-do on this day</button></div></div>`;
  }

  // ---- Clock: analog + digital, next alarm, a few time zones
  const ZONES = [['London', 'Europe/London'], ['Dubai', 'Asia/Dubai'], ['Singapore', 'Asia/Singapore'], ['New York', 'America/New_York']];
  function nextAlarm() {
    const now = Date.now();
    let best = null;
    for (const a of data.alarms) {
      if (!a.on) continue;
      for (let k = 0; k < 8; k++) {
        const d = hm(a.time); d.setDate(d.getDate() + k);
        if (+d <= now) continue;
        if ((a.days || []).length && !a.days.includes(d.getDay())) continue;
        if (!best || d < best.d) best = { d, a };
        break;
      }
    }
    for (const t of everything()) { if (isDone(t)) continue; const d = alarmAt(t); if (d && +d > now && (!best || d < best.d)) best = { d, a: { label: t.text } }; }
    return best;
  }
  function clockHTML() {
    const ticks = Array.from({ length: 60 }, (_, i) => { const big = i % 5 === 0; return `<line x1="100" y1="${big ? 12 : 14}" x2="100" y2="${big ? 24 : 19}" transform="rotate(${i * 6} 100 100)" class="${big ? 'big' : ''}"/>`; }).join('');
    const nums = Array.from({ length: 12 }, (_, i) => { const n = i + 1, a = (n * 30 - 90) * Math.PI / 180; return `<text x="${100 + 64 * Math.cos(a)}" y="${100 + 64 * Math.sin(a) + 6}">${n}</text>`; }).join('');
    const na = nextAlarm();
    const next = ranked()[0];
    return `<div class="card pl-clock">
        <svg viewBox="0 0 200 200" class="pl-face"><circle cx="100" cy="100" r="96" class="rim"/>${ticks}${nums}
          <line id="hand-h" x1="100" y1="100" x2="100" y2="52" class="hh"/><line id="hand-m" x1="100" y1="108" x2="100" y2="30" class="mh"/>
          <line id="hand-s" x1="100" y1="114" x2="100" y2="22" class="sh"/><circle cx="100" cy="100" r="4" class="pin"/></svg>
        <div class="pl-digital" data-clock></div>
        <div class="muted">${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        <div class="pl-nexts">
          <div>⏰ Next alarm: <b>${na ? `${h(fmtWhen(na.d))} · ${h(na.a.label || 'Alarm')}` : 'none'}</b></div>
          <div>✅ Do next: <b>${next ? h(next.text) : 'nothing left 🎉'}</b></div>
        </div>
      </div>
      <div class="card pl-zones">${ZONES.map(([l, z]) => `<div><span class="muted small">${l}</span><b data-zone="${z}"></b></div>`).join('')}</div>`;
  }

  // ---- Alarms: like the phone's clock app — time, label, repeat days, on/off
  const DOW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];
  const repeatSay = (days) => { const d = [...(days || [])].sort(); if (!d.length) return 'Once'; if (d.length === 7) return 'Every day'; if (d.join() === '1,2,3,4,5') return 'Weekdays'; if (d.join() === '0,6') return 'Weekends'; return DOW_ORDER.filter((x) => d.includes(x)).map((x) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x]).join(', '); };
  function alarmHTML() {
    const ed = st.alarmEdit === 'new' ? { time: '07:00', label: '', days: [] } : data.alarms.find((a) => a.id === st.alarmEdit);
    const list = [...data.alarms].sort((a, b) => a.time.localeCompare(b.time));
    return `${ed ? `<form class="card form" id="al-form">
        <label class="span2">Time<input type="time" name="time" value="${h(ed.time)}" required class="pl-bigtime"></label>
        <label class="span2">Label<input name="label" value="${h(ed.label || '')}" placeholder="e.g. WARD ROUNDS" autocomplete="off"></label>
        <div class="span2"><div class="muted small">Repeat (none = once)</div><div class="pl-dows">${DOW_ORDER.map((x) => `<label><input type="checkbox" name="d" value="${x}" ${(ed.days || []).includes(x) ? 'checked' : ''}><span>${DOW[x]}</span></label>`).join('')}</div>
          <div class="chips"><button type="button" class="chip" data-rep="1,2,3,4,5">Weekdays</button><button type="button" class="chip" data-rep="0,1,2,3,4,5,6">Every day</button><button type="button" class="chip" data-rep="">Once</button></div></div>
        <div class="actions span2"><button class="btn primary">Save</button><button type="button" class="btn" data-al-cancel>Cancel</button>${st.alarmEdit !== 'new' ? '<button type="button" class="btn bad" data-al-del>Delete</button>' : ''}</div></form>`
      : '<div class="actions"><button class="btn primary" data-al-new>+ New alarm</button></div>'}
      <div class="card">${list.length ? `<ul class="pl-alarms">${list.map((a) => `<li class="${a.on ? '' : 'off'}">
          <button type="button" class="pl-al-main" data-al-edit="${a.id}"><span class="pl-al-time">${h(fmtT(hm(a.time)))}</span><span class="muted small">${h(a.label || 'Alarm')} · ${h(repeatSay(a.days))}${a.snooze ? ` · 😴 till ${h(fmtT(new Date(a.snooze)))}` : ''}</span></button>
          <button type="button" class="icon" data-al-ics="${a.id}" title="Phone calendar">📅</button>
          <label class="pl-switch"><input type="checkbox" data-al-on="${a.id}" ${a.on ? 'checked' : ''}><span></span></label></li>`).join('')}</ul>` : '<p class="muted">No alarms yet.</p>'}</div>
      <p class="muted small">Alarms ring while the Planner is open (sound + vibration) and as a notification when it is in the background. A phone can’t let a web app ring once it is closed — 📅 puts the alarm into the phone’s calendar, which rings anyway.</p>`;
  }

  // ---- Timer: several countdowns at once + a stopwatch with laps
  const PRESETS = [1, 3, 5, 10, 15, 20, 30, 45, 60];
  function timerHTML() {
    const sw = data.sw;
    return `<div class="card"><h3>⏱ Timer</h3>
        <div class="pl-presets">${PRESETS.map((m) => `<button type="button" class="chip" data-preset="${m}">${m < 60 ? m + ' min' : '1 h'}</button>`).join('')}</div>
        <form id="tm-form" class="pl-tmform"><input name="h" type="number" min="0" max="23" inputmode="numeric" placeholder="h"><span>:</span><input name="m" type="number" min="0" max="59" inputmode="numeric" placeholder="min"><span>:</span><input name="s" type="number" min="0" max="59" inputmode="numeric" placeholder="sec">
          <input name="label" placeholder="Label (optional)" autocomplete="off" class="pl-tmlabel"><button class="btn primary">Start</button></form>
        <div class="pl-timers">${data.timers.map((t) => `<div class="pl-timer${t.done ? ' rang' : ''}">
          <svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="48" class="bg"/><circle cx="55" cy="55" r="48" class="prog" style="stroke-dasharray:301.6"/></svg>
          <div class="pl-tm-mid"><b data-tleft="${t.id}"></b><span class="muted small">${h(t.label || fmtDur(t.dur))}</span></div>
          <div class="pl-tm-acts">${t.done ? `<button class="btn small" data-tm-again="${t.id}">↻ Again</button>` : `<button class="btn small" data-tm-pause="${t.id}">${t.paused ? '▶' : '⏸'}</button><button class="btn small" data-tm-plus="${t.id}">+1 min</button>`}<button class="btn small" data-tm-del="${t.id}">✕</button></div></div>`).join('')}</div>
      </div>
      <div class="card pl-sw"><h3>⏲ Stopwatch</h3><div class="pl-swtime" data-sw>${swFmt(swMs())}</div>
        <div class="actions"><button class="btn primary" data-sw-go>${sw.start ? 'Stop' : swMs() ? 'Resume' : 'Start'}</button>${sw.start ? '<button class="btn" data-sw-lap>Lap</button>' : swMs() ? '<button class="btn" data-sw-reset>Reset</button>' : ''}</div>
        ${(sw.laps || []).length ? `<ol class="pl-laps" reversed>${[...sw.laps].reverse().map((l, i, arr) => `<li><span>Lap ${arr.length - i}</span><b>${swFmt(l - (sw.laps[arr.length - i - 2] || 0))}</b><span class="muted">${swFmt(l)}</span></li>`).join('')}</ol>` : ''}</div>`;
  }
  function startTimer(sec, label) {
    if (!(sec > 0)) return toast('Set a time first', 1500);
    data.timers.unshift({ id: uid(), dur: sec, label: String(label || '').toUpperCase(), ends: Date.now() + sec * 1000 });
    unlock(); persist(); draw();
  }

  const doSignIn = () => Store.signIn().catch((e) => { if (!/popup-closed|cancelled/.test(e.code || '')) toast('Sign-in failed: ' + (e.code || e.message), 4000); });
  function mountGate() {
    root.querySelector('#pl-signin')?.addEventListener('click', doSignIn);
    root.querySelector('#pl-nosign')?.addEventListener('click', () => { try { localStorage.setItem('planner.nosign', '1'); } catch { /* */ } draw(); });
    root.querySelector('#pl-out')?.addEventListener('click', () => Store.signOut());
  }
  // header: account (sign out) / "Sign in to sync"
  document.addEventListener('click', (e) => {
    if (e.target.closest('#pl-signin2')) { try { localStorage.removeItem('planner.nosign'); } catch { /* */ } doSignIn(); }
    if (e.target.closest('#pl-acct') && confirm(`Signed in as ${Store.user?.email}.\n\nSign out of the Planner?`)) { try { localStorage.removeItem('planner.nosign'); } catch { /* */ } Store.signOut(); }
  });
  function mount() {
    const $q = (s) => root.querySelector(s);
    $q('#pl-allow')?.addEventListener('click', async () => { try { await Notification.requestPermission(); } catch { /* */ } draw(); });
    $q('#pl-unit')?.addEventListener('change', (e) => Store.switchUnit(e.target.value));
    if ($q('#pl-type')) $q('#pl-type').onclick = () => { st.adding = true; st.edit = null; draw(); root.querySelector('#tk-form input[name=text]')?.focus(); };
    let rec = null;
    if ($q('#pl-mic')) $q('#pl-mic').onclick = (e) => {
      unlock();
      const btn = e.currentTarget;
      if (rec) { try { rec.stop(); } catch { /* */ } return; }
      rec = listen((said) => {
        st.heard = said;
        const p = parse(said);
        st.adding = { ...p, timerStart: !!p.timer };
        st.edit = null;
        draw();
        toast('Check it, then + Add', 2000);
      }, (s, txt) => {
        const heard = root.querySelector('#pl-heard');
        if (s === 'listening') { btn.classList.add('on'); btn.textContent = '● Listening… tap to stop'; }
        if (s === 'hearing' && heard) heard.textContent = `Hearing: “${txt}”`;
        if (s === 'end') { rec = null; btn.classList.remove('on'); btn.textContent = '🎤 Speak a to-do'; }
      });
    };
    const form = $q('#tk-form');
    if (form) {
      if (st.adding?.timerStart) form.elements.start.checked = true;
      const daily = form.elements.daily;
      daily.onchange = () => { for (const n of ['alarm', 'deadline']) { const i = form.elements[n]; const old = i.value; i.type = daily.checked ? 'time' : 'datetime-local'; i.value = daily.checked ? old.slice(-5) : old ? `${isoDay()}T${old.slice(-5)}` : ''; } };
      form.onsubmit = (e) => {
        e.preventDefault();
        const f = form.elements;
        const text = f.text.value.trim().toUpperCase();
        if (!text) return;
        const timer = Math.max(0, Math.round(+f.timer.value || 0));
        const vals = { text, pri: form.querySelector('input[name=pri]:checked')?.value || 'med', daily: f.daily.checked, alarm: f.alarm.value, deadline: f.deadline.value, timer };
        if (st.edit) { const t = data.tasks.find((x) => x.id === st.edit); if (t) Object.assign(t, vals, { fired: {} }, f.start.checked && timer ? { timerEnds: Date.now() + timer * 60e3 } : {}); }
        else data.tasks.push({ id: uid(), created: Date.now(), ...vals, fired: {}, ...(f.start.checked && timer ? { timerEnds: Date.now() + timer * 60e3 } : {}) });
        st.edit = null; st.adding = false; st.heard = '';
        persist(); unlock(); draw();
        toast('Added', 1500);
      };
      $q('#tk-cancel').onclick = () => { st.edit = null; st.adding = false; draw(); };
    }
    const af = $q('#al-form');
    if (af) af.onsubmit = (e) => {
      e.preventDefault();
      const vals = { time: af.elements.time.value, label: af.elements.label.value.trim().toUpperCase(), days: [...af.querySelectorAll('input[name=d]:checked')].map((i) => +i.value), on: true, fired: '', snooze: 0 };
      if (!vals.time) return;
      if (st.alarmEdit === 'new') data.alarms.push({ id: uid(), ...vals });
      else Object.assign(data.alarms.find((a) => a.id === st.alarmEdit) || {}, vals);
      // already past today → don't ring for today's slot
      if (+hm(vals.time) < Date.now()) Object.assign(st.alarmEdit === 'new' ? data.alarms[data.alarms.length - 1] : data.alarms.find((a) => a.id === st.alarmEdit), { fired: isoDay() });
      st.alarmEdit = null; unlock(); persist(); draw();
      const na = nextAlarm(); toast(na ? `Alarm set — rings ${fmtWhen(na.d)}` : 'Alarm set', 2500);
    };
    const tf = $q('#tm-form');
    if (tf) tf.onsubmit = (e) => { e.preventDefault(); const f = tf.elements; startTimer((+f.h.value || 0) * 3600 + (+f.m.value || 0) * 60 + (+f.s.value || 0), f.label.value.trim()); };
    const find = (id) => everything().find((t) => t.id === id);
    root.onchange = (e) => {
      const al = e.target.dataset.alOn;
      if (al) { const a = data.alarms.find((x) => x.id === al); if (a) { a.on = e.target.checked; a.snooze = 0; a.fired = e.target.checked && +hm(a.time) < Date.now() ? isoDay() : ''; persist(); draw(); } return; }
      const id = e.target.dataset.done; if (id) { const t = find(id); if (t) { markDone(t, e.target.checked); draw(); } }
    };
    root.ontoggle = null;
    root.querySelector('.tk-donebox')?.addEventListener('toggle', (e) => { st.showDone = e.target.open; });
    root.onclick = (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (d.tab) { st.tab = d.tab; st.alarmEdit = null; try { localStorage.setItem('planner.tab', d.tab); } catch { /* */ } draw(); window.scrollTo(0, 0); return; }
      // calendar
      if (d.mon) { const [y, m] = (st.month || isoDay().slice(0, 7)).split('-').map(Number); const nd = new Date(y, m - 1 + +d.mon, 1); st.month = `${nd.getFullYear()}-${pad(nd.getMonth() + 1)}`; draw(); return; }
      if (d.day) { st.day = d.day; draw(); return; }
      if ('today' in d) { st.day = isoDay(); st.month = null; draw(); return; }
      if (d.addon) { st.tab = 'plan'; st.adding = { pri: 'med', alarm: `${d.addon}T09:00`, text: '' }; st.edit = null; draw(); root.querySelector('#tk-form input[name=text]')?.focus(); return; }
      // alarms
      if ('alNew' in d) { st.alarmEdit = 'new'; draw(); return; }
      if (d.alEdit) { st.alarmEdit = d.alEdit; draw(); window.scrollTo(0, 0); return; }
      if ('alCancel' in d) { st.alarmEdit = null; draw(); return; }
      if ('alDel' in d) { data.alarms = data.alarms.filter((a) => a.id !== st.alarmEdit); st.alarmEdit = null; persist(); draw(); return; }
      if ('rep' in d) { const want = d.rep ? d.rep.split(',').map(Number) : []; root.querySelectorAll('#al-form input[name=d]').forEach((i) => { i.checked = want.includes(+i.value); }); return; }
      if (d.alIcs) { const a = data.alarms.find((x) => x.id === d.alIcs); if (a) alarmIcs(a); return; }
      // timers
      if (d.preset) { startTimer(+d.preset * 60, ''); return; }
      if (d.tmPause) { const t = data.timers.find((x) => x.id === d.tmPause); if (t) { if (t.paused) { t.ends = Date.now() + t.left; t.paused = false; } else { t.left = t.ends - Date.now(); t.paused = true; } persist(); draw(); } return; }
      if (d.tmPlus) { const t = data.timers.find((x) => x.id === d.tmPlus); if (t) { if (t.paused) t.left += 60e3; else t.ends += 60e3; t.dur += 60; persist(); tick(); } return; }
      if (d.tmDel) { data.timers = data.timers.filter((x) => x.id !== d.tmDel); persist(); draw(); return; }
      if (d.tmAgain) { const t = data.timers.find((x) => x.id === d.tmAgain); if (t) { t.done = false; t.paused = false; t.ends = Date.now() + t.dur * 1000; unlock(); persist(); draw(); } return; }
      // stopwatch
      if ('swGo' in d) { const w = data.sw; if (w.start) { w.acc = (w.acc || 0) + Date.now() - w.start; w.start = 0; } else w.start = Date.now(); persist(); draw(); return; }
      if ('swLap' in d) { (data.sw.laps ||= []).push(swMs()); persist(); draw(); return; }
      if ('swReset' in d) { data.sw = { acc: 0, start: 0, laps: [] }; persist(); draw(); return; }
      if (d.f) { st.filter = d.f; try { localStorage.setItem('planner.filter', d.f); } catch { /* */ } draw(); }
      if (d.doneBtn) { const t = find(d.doneBtn); if (t) { markDone(t, true); draw(); } }
      if (d.pri) { const t = find(d.pri); if (t) { const order = ['high', 'med', 'low']; change(t, { pri: order[(order.indexOf(t.pri || 'med') + 1) % 3] }); draw(); } }
      if (d.del && confirm('Delete this to-do?')) { data.tasks = data.tasks.filter((t) => t.id !== d.del); persist(); draw(); }
      if (d.edit) { st.edit = d.edit; st.adding = false; draw(); window.scrollTo(0, 0); }
      if (d.ics) { const t = find(d.ics); if (t) ics(t); }
      if (d.timer) { const t = find(d.timer); if (t) { change(t, { timerEnds: t.timerEnds ? 0 : Date.now() + t.timer * 60e3 }); unlock(); draw(); } }
    };
  }

  // ---- start
  let lastWho = null;
  function start(el) {
    root = el;
    loadLocal();
    Store.subscribe(() => {
      const who = Store.myEmail || 'me';
      if (who !== lastWho) { lastWho = who; loadLocal(); if (Store.mode === 'firebase' && Store.user) watchCloud(); }
      if (!root.querySelector('#tk-form') || !document.activeElement?.closest?.('#tk-form')) draw();
    });
    Store.init();
    draw();
    setInterval(check, 1000);
    setInterval(() => { if (!document.activeElement?.closest?.('#tk-form')) draw(); }, 60e3);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { check(); draw(); } });
  }
  return { start, parse, wardItems, ranked: () => ranked(), data: () => data };
})();

Planner.start(document.getElementById('planner'));
