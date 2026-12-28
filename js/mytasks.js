// "My to-dos" (#/tasks): a personal prioritised checklist on this phone — priority, every-day items, alarm time,
// deadline, countdown timer — with alarms (in-app ring + notification) and voice entry ("urgent, call cardiology
// for Murugan by 4 pm", "every day at 8 am check drains", "in 20 minutes recheck BP").
// Kept per person per phone in localStorage (<prefix>tasks.<email>). Alarms ring while Callus is open or in the
// background (iPhone: Home Screen app); "📅 Phone calendar" adds a calendar event whose alert rings even when closed.
const MyTasks = (() => {
  const PRI = { high: ['High', 3], med: ['Medium', 2], low: ['Low', 1] };
  const pad = (n) => String(n).padStart(2, '0');
  const isoDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const local = (d) => `${isoDay(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const key = () => `${typeof Store !== 'undefined' && Store.guest ? 'wm.guest.' : 'wm.v1.'}tasks.${(typeof Store !== 'undefined' && Store.myEmail) || 'me'}`;
  const load = () => { try { return JSON.parse(localStorage.getItem(key()) || '[]'); } catch { return []; } };
  const save = (list) => { try { localStorage.setItem(key(), JSON.stringify(list)); } catch { /* full / private */ } };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtT = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase();
  const fmtWhen = (d) => {
    const t = isoDay(d), today = isoDay(), tm = isoDay(new Date(Date.now() + 864e5));
    return `${t === today ? '' : t === tm ? 'tomorrow ' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' '}${fmtT(d)}`;
  };

  // ---- when things are due
  const isDone = (t) => (t.daily ? t.doneOn === isoDay() : !!t.done);
  function alarmAt(t) {
    if (!t.alarm) return null;
    if (t.daily) { const [hh, mm] = t.alarm.slice(-5).split(':').map(Number); const d = new Date(); d.setHours(hh, mm, 0, 0); return d; }
    const d = new Date(t.alarm);
    return isNaN(d) ? null : d;
  }
  function deadlineAt(t) {
    if (!t.deadline) return null;
    if (t.daily) { const [hh, mm] = t.deadline.slice(-5).split(':').map(Number); const d = new Date(); d.setHours(hh, mm, 0, 0); return d; }
    const d = new Date(t.deadline);
    return isNaN(d) ? null : d;
  }
  const overdue = (t) => !isDone(t) && deadlineAt(t) && deadlineAt(t) < new Date();
  // Prioritiser: overdue first, then the score — priority, how close the deadline / alarm / timer is.
  function score(t) {
    const now = Date.now();
    let s = PRI[t.pri || 'med'][1] * 100;
    const soon = [deadlineAt(t), alarmAt(t), t.timerEnds ? new Date(t.timerEnds) : null].filter(Boolean).map((d) => d - now);
    if (soon.length) {
      const m = Math.min(...soon) / 60000;
      s += m < 0 ? 400 : m < 60 ? 250 : m < 180 ? 150 : m < 24 * 60 ? 60 : 0;
    }
    if (t.daily) s += 20;
    return s;
  }
  const ranked = (list) => list.filter((t) => !isDone(t)).sort((a, b) => score(b) - score(a) || (a.created || 0) - (b.created || 0));

  // ---- voice: one spoken sentence → a filled form
  const NUM = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, 'forty five': 45, fortyfive: 45, sixty: 60, ninety: 90 };
  const num = (w) => (/^\d+$/.test(w) ? +w : NUM[w] ?? null);
  function hour12(hh, mm, ap) {
    if (/p/.test(ap || '') && hh < 12) hh += 12;
    else if (/a/.test(ap || '') && hh === 12) hh = 0;
    else if (!ap && hh >= 1 && hh <= 7) hh += 12; // "at 5" on the ward means 5 PM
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
    if (cut(/\b(day after tomorrow)\b/)) day = new Date(Date.now() + 2 * 864e5);
    else if (cut(/\btomorrow\b/)) day = new Date(Date.now() + 864e5);
    else cut(/\btoday\b/);
    const wd = s.match(/\b(?:on |this |next )?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/);
    if (wd) { s = s.replace(wd[0], ' '); const want = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].indexOf(wd[1]); day = new Date(); do day = new Date(day.getTime() + 864e5); while (day.getDay() !== want); }
    // timer: "in 20 minutes", "after half an hour", "timer for 10 min"
    const tm = cut(/\b(?:in|after|within|timer(?: for| of)?|set a timer(?: for)?)\s+(half an?|\d+|an?|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty five|forty|sixty|ninety)\s*(minutes?|mins?|hours?|hrs?)\b/);
    if (tm) out.timer = /half/.test(tm[1]) ? 30 : (num(tm[1]) || 0) * (/^h/.test(tm[2]) ? 60 : 1);
    // clock times: "by 4 pm" = deadline, "at 5:30" / "remind me at 8" = alarm
    const TIME = /\b(at|by|before|till|until|deadline|due|around)\s+(\d{1,2})(?:[:. ](\d{2}))?\s*(a\.?m\.?|p\.?m\.?|o'?clock|in the morning|in the evening|at night)?(?=\s)/;
    let m;
    while ((m = s.match(TIME))) {
      s = s.replace(m[0], ' ');
      let hh = +m[2], mm = +(m[3] || 0);
      let ap = m[4] || '';
      if (/morning/.test(ap)) ap = 'am'; else if (/evening|night/.test(ap)) ap = 'pm'; else if (/o'?clock/.test(ap)) ap = '';
      if (!m[3] && hh > 99) { mm = hh % 100; hh = Math.floor(hh / 100); }
      [hh, mm] = hour12(hh, mm, ap);
      if (hh > 23 || mm > 59) continue;
      const d = new Date(day); d.setHours(hh, mm, 0, 0);
      const v = out.daily ? `${pad(hh)}:${pad(mm)}` : local(d);
      if (/by|before|till|until|deadline|due/.test(m[1])) out.deadline = v; else out.alarm = v;
    }
    const word = cut(/\b(?:at|by|before)\s+(noon|midday|lunch|midnight|evening|night)\b/);
    if (word) { const hh = /noon|midday|lunch/.test(word[1]) ? 12 : /midnight/.test(word[1]) ? 23 : /evening/.test(word[1]) ? 18 : 21; const d = new Date(day); d.setHours(hh, /midnight/.test(word[1]) ? 59 : 0, 0, 0); const v = out.daily ? `${pad(d.getHours())}:${pad(d.getMinutes())}` : local(d); if (/at/.test(word[0])) out.alarm = v; else out.deadline = v; }
    // what's left is the to-do itself
    s = s.replace(/\s+/g, ' ').replace(/\b(please|remind me( to| about)?|reminder( to)?|set( an)? alarm( to| for)?|alarm( to| for)?|add( a)? (task|to ?do)( to)?|new (task|to ?do)|to ?do|i (need|have|want) to|i must|don'?t forget to|remember to|priority)\b/g, ' ')
      .replace(/\s+/g, ' ').trim().replace(/^(to|and|then)\s+/, '').replace(/\s+(and|then)$/, '');
    out.text = s.toUpperCase(); // the app writes in capitals
    return out;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function listen(onText, onState) {
    if (!SR) { toast('Voice is not available in this browser — use the keyboard’s 🎤 instead', 4000); return; }
    const rec = new SR();
    rec.lang = 'en-IN';
    rec.continuous = false;
    rec.interimResults = true;
    let finalText = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += ' ' + e.results[i][0].transcript; else interim += e.results[i][0].transcript;
      }
      onState?.('hearing', (finalText + ' ' + interim).trim());
    };
    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Microphone is blocked for this site — allow it in Settings → Safari (or the browser) → Microphone.', 5000);
      else if (e.error !== 'no-speech' && e.error !== 'aborted') toast('Voice stopped: ' + e.error, 3000);
    };
    rec.onend = () => { onState?.('end'); if (finalText.trim()) onText(finalText.trim()); };
    try { rec.start(); onState?.('listening'); } catch { /* already running */ }
    return rec;
  }

  // ---- alarms
  let ringing = null;
  let audio = null;
  function beep() {
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const t0 = audio.currentTime;
      [0, 0.25, 0.5].forEach((dt) => {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = 'square'; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.25, t0 + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.18);
        o.connect(g).connect(audio.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.2);
      });
    } catch { /* no sound */ }
    try { navigator.vibrate?.([300, 150, 300]); } catch { /* ignore */ }
  }
  const unlockAudio = () => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); } catch { /* ignore */ } };
  document.addEventListener('touchend', unlockAudio, { once: true, capture: true });
  document.addEventListener('click', unlockAudio, { once: true, capture: true });

  function ring(t, why) {
    try { Notify.show(`⏰ ${why}`, t.text, 'task-' + t.id, '#/tasks'); } catch { /* reminders optional */ }
    if (document.hidden) return;
    stopRing();
    const box = document.createElement('div');
    box.className = 'task-alarm';
    box.innerHTML = `<div class="task-alarm-card card"><div class="task-alarm-ico">⏰</div><div class="task-alarm-why">${h(why)}</div><div class="task-alarm-text">${h(t.text)}</div>
      <div class="actions"><button class="btn primary" data-ta="done">✓ Done</button><button class="btn" data-ta="snooze">Snooze 10 min</button><button class="btn" data-ta="close">Dismiss</button></div></div>`;
    document.body.appendChild(box);
    let n = 0;
    const iv = setInterval(() => { if (++n > 40) stopRing(); else beep(); }, 1500);
    beep();
    ringing = { box, iv };
    box.onclick = (e) => {
      const a = e.target.closest('[data-ta]')?.dataset.ta;
      if (!a) return;
      if (a === 'done') markDone(t.id, true);
      if (a === 'snooze') update(t.id, { snooze: Date.now() + 10 * 60e3 });
      stopRing();
      if (location.hash === '#/tasks' && typeof App !== 'undefined') App.render?.();
    };
  }
  function stopRing() { if (!ringing) return; clearInterval(ringing.iv); ringing.box.remove(); ringing = null; }

  function check() {
    const list = load();
    const now = Date.now();
    const today = isoDay();
    let changed = false;
    for (const t of list) {
      if (isDone(t)) continue;
      t.fired ||= {};
      const tag = t.daily ? today : 'x';
      const fire = (k, why) => { t.fired[k] = tag; changed = true; ring(t, why); };
      if (t.snooze && now >= t.snooze) { delete t.snooze; changed = true; ring(t, 'Snoozed reminder'); continue; }
      if (t.timerEnds && now >= t.timerEnds) { delete t.timerEnds; changed = true; ring(t, 'Timer finished'); continue; }
      const a = alarmAt(t);
      if (a && now >= +a && now < +a + 6 * 3600e3 && t.fired.a !== tag) { fire('a', `Alarm · ${fmtT(a)}`); continue; }
      const d = deadlineAt(t);
      if (d && now >= +d - 30 * 60e3 && now < +d && t.fired.d30 !== tag) { fire('d30', `Due in ${Math.max(1, Math.round((d - now) / 60e3))} min (by ${fmtT(d)})`); continue; }
      if (d && now >= +d && now < +d + 12 * 3600e3 && t.fired.d !== tag) { fire('d', `Deadline now — ${fmtT(d)}`); continue; }
    }
    if (changed) save(list);
    // live countdowns on the page
    document.querySelectorAll('[data-left]').forEach((el) => {
      const ms = +el.dataset.left - Date.now();
      el.textContent = ms > 0 ? `⏱ ${Math.floor(ms / 60000)}:${pad(Math.floor(ms / 1000) % 60)} left` : '⏱ done';
    });
  }
  setInterval(check, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });

  // ---- changes
  function update(id, ch) { const list = load(); const t = list.find((x) => x.id === id); if (t) Object.assign(t, ch); save(list); }
  function markDone(id, on) {
    const list = load(); const t = list.find((x) => x.id === id);
    if (!t) return;
    if (t.daily) t.doneOn = on ? isoDay() : ''; else { t.done = on; t.doneAt = on ? Date.now() : 0; }
    if (on) delete t.timerEnds, delete t.snooze;
    save(list);
  }
  // done one-off items older than 7 days are dropped
  function tidy() { const list = load(); const keep = list.filter((t) => !(t.done && t.doneAt && Date.now() - t.doneAt > 7 * 864e5)); if (keep.length !== list.length) save(keep); }

  // phone calendar (.ics): rings even when Callus is closed
  function ics(t) {
    const d = alarmAt(t) || deadlineAt(t);
    if (!d) return toast('Give it an alarm time or a deadline first', 3000);
    const st = (x) => `${x.getFullYear()}${pad(x.getMonth() + 1)}${pad(x.getDate())}T${pad(x.getHours())}${pad(x.getMinutes())}00`;
    const end = new Date(d.getTime() + 15 * 60e3);
    const txt = String(t.text).replace(/[,;\\]/g, (c) => '\\' + c);
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Callus//My to-dos//EN', 'BEGIN:VEVENT', `UID:${t.id}@callus`, `DTSTAMP:${st(new Date())}`,
      `DTSTART:${st(d)}`, `DTEND:${st(end)}`, `SUMMARY:${txt}`, t.daily ? 'RRULE:FREQ=DAILY' : '', 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${txt}`, 'TRIGGER:-PT0M', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
    const file = new File([body], `${String(t.text).slice(0, 30).replace(/[^\w ]+/g, '').trim() || 'to-do'}.ics`, { type: 'text/calendar' });
    (window.wmOfferFile || ((f) => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); }))(file);
  }

  // ---- the page
  const st = { edit: null, heard: '', listening: false, showDone: false };
  function chips(t) {
    const out = [];
    const a = alarmAt(t), d = deadlineAt(t);
    if (t.daily) out.push('<span class="tk-chip">↻ every day</span>');
    if (a) out.push(`<span class="tk-chip">⏰ ${h(t.daily ? fmtT(a) : fmtWhen(a))}</span>`);
    if (d) out.push(`<span class="tk-chip ${overdue(t) ? 'bad' : d - Date.now() < 3600e3 ? 'warn' : ''}">${overdue(t) ? '⚠ overdue · was due' : '⌛ by'} ${h(t.daily ? fmtT(d) : fmtWhen(d))}</span>`);
    if (t.timerEnds) out.push(`<span class="tk-chip warn" data-left="${t.timerEnds}">⏱</span>`);
    else if (t.timer) out.push(`<span class="tk-chip">⏱ ${t.timer} min</span>`);
    if (t.snooze) out.push(`<span class="tk-chip">😴 snoozed till ${h(fmtT(new Date(t.snooze)))}</span>`);
    return out.join('');
  }
  function row(t) {
    const done = isDone(t);
    return `<li class="tk-row pri-${t.pri || 'med'}${done ? ' done' : ''}${overdue(t) ? ' over' : ''}">
      <label class="tk-check"><input type="checkbox" data-tk-done="${t.id}" ${done ? 'checked' : ''} aria-label="Done"></label>
      <div class="tk-body"><div class="tk-text">${h(t.text)}</div><div class="tk-chips"><span class="tk-pri">${PRI[t.pri || 'med'][0]}</span>${chips(t)}</div></div>
      <div class="tk-acts">${!done && t.timer ? `<button class="icon" data-tk-timer="${t.id}" title="${t.timerEnds ? 'Stop timer' : 'Start timer'}">${t.timerEnds ? '⏹' : '▶'}</button>` : ''}
        ${!done && (t.alarm || t.deadline) ? `<button class="icon" data-tk-ics="${t.id}" title="Add to phone calendar">📅</button>` : ''}
        <button class="icon" data-tk-edit="${t.id}" title="Edit">✎</button><button class="icon" data-tk-del="${t.id}" title="Delete">🗑</button></div></li>`;
  }
  function formHTML(t) {
    const v = t || { pri: 'med' };
    const dl = (x) => (v.daily ? (x || '').slice(-5) : x || '');
    return `<form class="card form tk-form" id="tk-form">
      <div class="tk-voice">
        <button type="button" class="btn primary tk-mic${st.listening ? ' on' : ''}" id="tk-mic">${st.listening ? '● Listening… tap to stop' : '🎤 Speak a to-do'}</button>
        <div class="muted small" id="tk-heard">${st.heard ? `Heard: “${h(st.heard)}”` : 'e.g. “Urgent, call cardiology for Murugan by 4 pm” · “Every day at 8 am check drains” · “In 20 minutes recheck BP”'}</div>
      </div>
      <label class="span2">To-do<input name="text" value="${h(v.text || '')}" placeholder="What needs doing" required autocomplete="off"></label>
      <div class="span2 tk-seg" role="radiogroup" aria-label="Priority">${Object.entries(PRI).reverse().map(([k, [l]]) => `<label class="tk-segb pri-${k}"><input type="radio" name="pri" value="${k}" ${(v.pri || 'med') === k ? 'checked' : ''}> ${l}</label>`).join('')}</div>
      <label class="tk-daily"><input type="checkbox" name="daily" ${v.daily ? 'checked' : ''}> Every day (ticks off each day, comes back tomorrow)</label>
      <label>⏰ Alarm<input name="alarm" type="${v.daily ? 'time' : 'datetime-local'}" value="${h(dl(v.alarm))}"></label>
      <label>⌛ Deadline<input name="deadline" type="${v.daily ? 'time' : 'datetime-local'}" value="${h(dl(v.deadline))}"></label>
      <label>⏱ Timer (minutes)<input name="timer" type="number" min="0" max="1440" inputmode="numeric" value="${v.timer || ''}" placeholder="—"></label>
      <label class="tk-daily"><input type="checkbox" name="start" ${v.timer && !t ? 'checked' : ''}> Start the timer now</label>
      <div class="actions span2"><button class="btn primary">${t ? 'Save changes' : '+ Add to-do'}</button>${t ? '<button type="button" class="btn" id="tk-cancel">Cancel</button>' : ''}</div>
    </form>`;
  }
  const view = {
    live: false,
    render() {
      tidy();
      const list = load();
      const open = ranked(list);
      const next = open[0];
      const overdueL = open.filter(overdue);
      const today = open.filter((t) => !overdue(t));
      const done = list.filter(isDone);
      const notif = typeof Notification === 'undefined' ? 'none' : Notification.permission;
      return `<div class="toolbar"><h2>My to-dos</h2><span class="muted small">${new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}</span></div>
        ${notif !== 'granted' ? `<div class="notice tk-perm">🔔 ${notif === 'denied' ? 'Notifications are blocked for Callus — alarms ring only while it is open. Allow them in the phone’s settings.' : 'Allow notifications so alarms reach you when Callus is in the background.'} ${notif === 'default' ? '<button class="btn small primary" id="tk-allow">Allow alarms</button>' : ''}</div>` : ''}
        ${next ? `<div class="card tk-next pri-${next.pri || 'med'}"><div class="muted small">DO NEXT</div><div class="tk-next-text">${h(next.text)}</div><div class="tk-chips">${chips(next)}</div>
          <div class="actions"><button class="btn primary small" data-tk-done-btn="${next.id}">✓ Done</button></div></div>` : ''}
        ${st.edit ? '' : formHTML(null)}
        ${st.edit ? formHTML(list.find((t) => t.id === st.edit)) : ''}
        ${overdueL.length ? `<div class="card"><h3 class="bad">⚠ Overdue (${overdueL.length})</h3><ul class="tk-list">${overdueL.map(row).join('')}</ul></div>` : ''}
        <div class="card"><h3>To do — most important first (${today.length})</h3>${today.length ? `<ul class="tk-list">${today.map(row).join('')}</ul>` : '<p class="muted">Nothing left — well done.</p>'}</div>
        ${done.length ? `<details class="card tk-donebox" ${st.showDone ? 'open' : ''}><summary>✓ Done (${done.length})</summary><ul class="tk-list">${done.map(row).join('')}</ul></details>` : ''}`;
    },
    mount(el) {
      const rerender = () => { if (typeof App !== 'undefined' && App.render) App.render(); else location.reload(); };
      const form = el.querySelector('#tk-form');
      const daily = form.elements.daily;
      daily.onchange = () => {
        for (const n of ['alarm', 'deadline']) {
          const i = form.elements[n]; const old = i.value;
          i.type = daily.checked ? 'time' : 'datetime-local';
          i.value = daily.checked ? old.slice(-5) : old ? `${isoDay()}T${old.slice(-5)}` : '';
        }
      };
      const fill = (p) => {
        if (p.text) form.elements.text.value = p.text;
        form.querySelector(`input[name=pri][value=${p.pri}]`).checked = true;
        if (daily.checked !== p.daily) { daily.checked = p.daily; daily.onchange(); }
        if (p.alarm) form.elements.alarm.value = p.alarm;
        if (p.deadline) form.elements.deadline.value = p.deadline;
        if (p.timer) { form.elements.timer.value = p.timer; form.elements.start.checked = true; }
      };
      let rec = null;
      el.querySelector('#tk-mic').onclick = (e) => {
        const btn = e.currentTarget;
        if (rec) { try { rec.stop(); } catch { /* ignore */ } return; }
        const heard = el.querySelector('#tk-heard');
        rec = listen((said) => {
          st.heard = said;
          const p = parse(said);
          fill(p);
          heard.textContent = `Heard: “${said}”`;
          if (p.text && (p.alarm || p.deadline || p.timer || p.pri !== 'med' || p.daily)) toast('Check it and tap + Add to-do', 2500);
        }, (state, txt) => {
          if (state === 'listening') { st.listening = true; btn.classList.add('on'); btn.textContent = '● Listening… tap to stop'; }
          if (state === 'hearing') heard.textContent = `Hearing: “${txt}”`;
          if (state === 'end') { st.listening = false; rec = null; btn.classList.remove('on'); btn.textContent = '🎤 Speak a to-do'; }
        });
      };
      form.onsubmit = (e) => {
        e.preventDefault();
        const f = form.elements;
        const text = f.text.value.trim();
        if (!text) return;
        const timer = Math.max(0, Math.round(+f.timer.value || 0));
        const vals = { text, pri: form.querySelector('input[name=pri]:checked')?.value || 'med', daily: f.daily.checked, alarm: f.alarm.value, deadline: f.deadline.value, timer };
        const list = load();
        if (st.edit) {
          const t = list.find((x) => x.id === st.edit);
          if (t) { Object.assign(t, vals); t.fired = {}; if (f.start.checked && timer) t.timerEnds = Date.now() + timer * 60e3; }
          st.edit = null;
        } else {
          list.push({ id: uid(), created: Date.now(), ...vals, fired: {}, ...(f.start.checked && timer ? { timerEnds: Date.now() + timer * 60e3 } : {}) });
          toast('Added' + (vals.alarm || vals.deadline || timer ? ' — the alarm will ring here' : ''), 2000);
        }
        save(list);
        st.heard = '';
        unlockAudio();
        rerender();
      };
      const cancel = el.querySelector('#tk-cancel');
      if (cancel) cancel.onclick = () => { st.edit = null; rerender(); };
      const allow = el.querySelector('#tk-allow');
      if (allow) allow.onclick = async () => { try { await Notification.requestPermission(); } catch { /* ignore */ } rerender(); };
      el.addEventListener('change', (e) => {
        const d = e.target.dataset.tkDone;
        if (d) { markDone(d, e.target.checked); rerender(); }
      });
      el.addEventListener('toggle', (e) => { if (e.target.classList?.contains('tk-donebox')) st.showDone = e.target.open; }, true);
      el.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        const ds = b.dataset;
        if (ds.tkDoneBtn) { markDone(ds.tkDoneBtn, true); rerender(); }
        if (ds.tkDel && confirm('Delete this to-do?')) { save(load().filter((t) => t.id !== ds.tkDel)); rerender(); }
        if (ds.tkEdit) { st.edit = ds.tkEdit; rerender(); window.scrollTo(0, 0); }
        if (ds.tkIcs) { const t = load().find((x) => x.id === ds.tkIcs); if (t) ics(t); }
        if (ds.tkTimer) {
          const t = load().find((x) => x.id === ds.tkTimer);
          if (t) { update(t.id, t.timerEnds ? { timerEnds: 0 } : { timerEnds: Date.now() + t.timer * 60e3 }); unlockAudio(); rerender(); }
        }
      });
    },
  };
  const openCount = () => ranked(load()).length;
  return { view, parse, load, ranked, check, openCount, overdueCount: () => load().filter(overdue).length };
})();
