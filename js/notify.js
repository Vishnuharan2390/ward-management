// Reminders (option 1: while the app is open or in the background — no server).
// For house surgeons and PGs. Per device: switched on in Settings → Reminders (localStorage wm.notify).
// Morning (from 8 AM) and evening (from 6 PM) summaries, once a day each; blood reservation for tomorrow's OT cases
// at 11:00, 12:00 and 13:30 on the day the OT list is prepared; pre-op radiographs to the group at 14:30, 16:00
// and 18:00 the same day until sent from the app (wm.v1.xrSent = today); live alerts when someone else
// adds a patient or writes Chief / Assistant orders. A tap on a notification opens that page (sw.js).
const Notify = (() => {
  const KEY = 'wm.notify';
  const DEF = { on: false, morning: true, evening: true, orders: true, admit: true, blood: true, xray: true };
  const supported = () => typeof Notification !== 'undefined';
  const read = () => { try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEF }; } };
  const write = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode */ } };
  const prefs = read;
  const set = (k, v) => { const p = read(); p[k] = v; write(p); };
  const granted = () => supported() && Notification.permission === 'granted';
  const active = () => read().on && granted();

  // Who gets them: house surgeons and PG-1/2/3 (and anyone on the local / test copy).
  const forMe = () => (typeof Store !== 'undefined' && (Store.mode === 'local' || /HOUSE|PG/i.test(String(Store.myRole || ''))));

  async function enable() {
    if (!supported()) return 'unsupported';
    let p = Notification.permission;
    if (p === 'default') p = await Notification.requestPermission();
    if (p !== 'granted') return p;
    set('on', true);
    show('Callus reminders are on', 'You will get the morning and evening ward summaries and new orders / admissions.', 'callus-on', '#/');
    return 'granted';
  }
  const disable = () => set('on', false);

  async function show(title, body, tag, hash) {
    if (!granted()) return;
    const opts = { body, tag, renotify: true, icon: 'assets/icons/icon-192.png', badge: 'assets/icons/icon-192.png', data: { hash: hash || '#/' } };
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg?.showNotification) return reg.showNotification(title, opts);
    } catch { /* fall back below */ }
    try { new Notification(title, opts); } catch { /* iPhone only allows it through the service worker */ }
  }

  // ---- what is due / pending across the active cases
  const today = () => (typeof todayISO === 'function' ? todayISO() : new Date().toISOString().slice(0, 10));
  function wardState() {
    const cases = Object.entries(Store.cases || {}).map(([id, c]) => ({ id, ...c }))
      .filter((c) => ['preop', 'posted', 'postop'].includes(c.status || 'preop'));
    const due = { inflam: 0, dm: 0, rft: 0, cbc: 0 };
    let earlier = 0;
    let inv = 0;
    let ops = 0;
    for (const c of cases) {
      try { monitorDue(c, Store.meta.unitId).forEach((d) => { due[d.k] = (due[d.k] || 0) + 1; }); } catch { /* ignore */ }
      try { earlier += earlierTodos(c).length; } catch { /* ignore */ }
      inv += String(c.invTodo || '').split('\n').filter((l) => l.trim()).length;
      ops += String(typeof opTodoText === 'function' ? opTodoText(c) : '').split('\n').filter((l) => l.trim()).length;
    }
    return { n: cases.length, due, earlier, inv, ops };
  }
  const dueLine = (due) => [due.inflam && `ESR / qCRP ${due.inflam}`, due.dm && `FBS / PPBS ${due.dm}`, due.rft && `RFT ${due.rft}`, due.cbc && `repeat CBC ${due.cbc}`].filter(Boolean).join(' · ');

  function morning() {
    const s = wardState();
    const parts = [];
    const d = dueLine(s.due);
    if (d) parts.push(`Due today: ${d}`);
    if (s.earlier) parts.push(`${s.earlier} pending from earlier rounds`);
    show('Good morning — rounds', parts.length ? parts.join('\n') : `${s.n} patients in the wards. Nothing due today.`, 'callus-morning', '#/ward');
  }
  function evening() {
    const s = wardState();
    const parts = [];
    if (s.inv) parts.push(`${s.inv} investigation${s.inv === 1 ? '' : 's'}`);
    if (s.ops) parts.push(`${s.ops} opinion${s.ops === 1 ? '' : 's'} / to-do`);
    const d = dueLine(s.due);
    if (!parts.length && !d) return; // nothing left: no evening ping
    show('Still pending today', [parts.length ? `Open: ${parts.join(', ')}` : '', d ? `Not yet entered: ${d}` : ''].filter(Boolean).join('\n'), 'callus-evening', '#/ward');
  }

  // ---- blood reservation: on the day the OT list is prepared (cases picked for tomorrow's list, or already
  // posted for tomorrow), at 11:00, 12:00 and 13:30 — each within the hour after, once a day.
  const BLOOD_SLOTS = [['blood1', 11 * 60], ['blood2', 12 * 60], ['blood3', 13 * 60 + 30]];
  function otCasesTomorrow() {
    const tom = typeof todayISO === 'function' ? todayISO(1) : '';
    const ids = new Set();
    try {
      const d = JSON.parse(localStorage.getItem((Store.guest ? 'wm.guest.' : 'wm.v1.') + 'otDraft') || 'null');
      if (d && (d.date || tom) === tom) (d.selected || []).forEach((id) => ids.add(id));
    } catch { /* no draft */ }
    for (const [id, c] of Object.entries(Store.cases || {})) if (c.status === 'posted' && c.otDate === tom) ids.add(id);
    return [...ids].map((id) => ({ id, ...(Store.cases[id] || {}) })).filter((c) => c.name);
  }
  function blood(slotLabel) {
    const list = otCasesTomorrow();
    if (!list.length) return false;
    const lines = list.slice(0, 8).map((c, i) => `${i + 1}. ${String(c.name).toUpperCase()} — ${String(c.plan || c.diagnosis || '').toUpperCase().slice(0, 60)}`);
    show(`Reserve blood for tomorrow's OT${slotLabel ? ` (${slotLabel})` : ''}`, `${list.length} case${list.length === 1 ? '' : 's'}:\n${lines.join('\n')}${list.length > 8 ? '\n…' : ''}`, 'callus-blood', '#/ot/list');
    return true;
  }

  // ---- pre-op radiographs to the group: same day, 14:30, 16:00, 18:00 — stops once sent (app.js sets wm.v1.xrSent)
  const XR_SLOTS = [['xr1', 14 * 60 + 30], ['xr2', 16 * 60], ['xr3', 18 * 60]];
  const xrSent = () => { try { return localStorage.getItem((Store.guest ? 'wm.guest.' : 'wm.v1.') + 'xrSent') === today(); } catch { return false; } };
  function xray(slotLabel) {
    const list = otCasesTomorrow();
    if (!list.length) return false;
    const lines = list.slice(0, 8).map((c, i) => `${i + 1}. ${String(c.name).toUpperCase()}`);
    show(`Send pre-op radiographs to the group${slotLabel ? ` (${slotLabel})` : ''}`, `${list.length} case${list.length === 1 ? '' : 's'} for tomorrow:\n${lines.join('\n')}${list.length > 8 ? '\n…' : ''}\nOT list → WhatsApp pre-op radiographs`, 'callus-xray', '#/ot/list');
    return true;
  }

  // ---- once-a-day summaries (checked every minute while the app is running)
  const LAST = 'wm.notify.last';
  const lastGet = () => { try { return JSON.parse(localStorage.getItem(LAST) || '{}'); } catch { return {}; } };
  const lastSet = (k) => { const l = lastGet(); l[k] = today(); try { localStorage.setItem(LAST, JSON.stringify(l)); } catch { /* ignore */ } };
  function tick() {
    if (!active() || !forMe() || !Store.synced) return;
    const p = read();
    const h = new Date().getHours();
    const l = lastGet();
    if (p.morning && h >= 8 && h < 14 && l.morning !== today()) { lastSet('morning'); morning(); }
    if (p.evening && h >= 18 && h < 23 && l.evening !== today()) { lastSet('evening'); evening(); }
    if (p.blood) {
      const now = new Date();
      const m = now.getHours() * 60 + now.getMinutes();
      BLOOD_SLOTS.forEach(([k, at], i) => {
        if (m >= at && m < at + 60 && l[k] !== today() && otCasesTomorrow().length) { lastSet(k); blood(`${i + 1} of 3`); }
      });
    }
    if (p.xray && !xrSent()) {
      const now = new Date();
      const m = now.getHours() * 60 + now.getMinutes();
      XR_SLOTS.forEach(([k, at], i) => {
        if (m >= at && m < at + 60 && l[k] !== today() && otCasesTomorrow().length) { lastSet(k); xray(`${i + 1} of 3`); }
      });
    }
  }

  // ---- live alerts: someone else adds a patient or writes Chief / Assistant orders
  let seen = null; // { ids: Set, orders: {id: text} } — the first sync is the baseline (no alerts)
  function onChange() {
    if (typeof Store === 'undefined' || !Store.synced) return;
    try { esrTomorrowPopup(); } catch { /* optional */ }
    const cases = Store.cases || {};
    if (!seen) {
      seen = { ids: new Set(Object.keys(cases)), orders: Object.fromEntries(Object.entries(cases).map(([id, c]) => [id, c.orders || ''])) };
      return;
    }
    const me = Store.who();
    const p = read();
    const on = active() && forMe();
    for (const [id, c] of Object.entries(cases)) {
      if (!seen.ids.has(id)) {
        seen.ids.add(id);
        seen.orders[id] = c.orders || '';
        if (on && p.admit && c.createdBy && c.createdBy !== me && ['preop', 'posted', 'postop', undefined].includes(c.status)) {
          show(`New patient: ${c.name || ''}`, [typeof ageSex === 'function' ? ageSex(c) : '', c.ward && `Ward ${c.ward}`, c.diagnosis].filter(Boolean).join(' · '), `callus-new-${id}`, `#/case/${id}`);
        }
        continue;
      }
      const o = c.orders || '';
      if (o !== (seen.orders[id] || '')) {
        const was = seen.orders[id] || '';
        seen.orders[id] = o;
        if (on && p.orders && o.trim() && c.updatedBy && c.updatedBy !== me) {
          const added = o.split('\n').filter((l) => l.trim() && !was.split('\n').includes(l)).join('\n') || o;
          show(`New orders: ${c.name || ''}`, added.slice(0, 300), `callus-orders-${id}`, `#/case/${id}`);
        }
      }
    }
  }

  // ---- on opening the app (house surgeons / PGs): a pop-up with the ESR / qCRP samples due TOMORROW, once a day per phone
  function esrTomorrowList() {
    return Object.entries(Store.cases || {}).map(([id, c]) => ({ id, ...c }))
      .filter((c) => ['preop', 'posted', 'postop'].includes(c.status || 'preop') && c.name)
      .map((c) => { try { return { c, d: dueTomorrow(c, Store.meta.unitId) }; } catch { return { c, d: null }; } })
      .filter((x) => x.d);
  }
  function esrTomorrowPopup(force) {
    const KEYP = 'wm.notify.esrTom';
    if (typeof Store === 'undefined' || !Store.synced || !forMe()) return;
    try { if (!force && localStorage.getItem(KEYP) === today()) return; } catch { /* ignore */ }
    const m = document.getElementById('modal');
    if (!m || !m.hidden) return; // something else is open: try again on the next change
    const list = esrTomorrowList();
    if (!list.length) return; // nothing yet (or the ward is still loading): look again on the next change
    try { localStorage.setItem(KEYP, today()); } catch { /* ignore */ }
    const e = typeof esc === 'function' ? esc : (x) => String(x ?? '');
    const tom = typeof fmtDate === 'function' ? fmtDate(todayISO(1)) : todayISO(1);
    m.innerHTML = `<div class="sheet card esr-tom" role="alertdialog" aria-labelledby="esr-tom-h">
      <div class="row-between"><h3 id="esr-tom-h">🩸 ESR / qCRP due tomorrow</h3><button type="button" class="icon" data-close>✕</button></div>
      <p><b>${e(tom)}</b> — take the samples tomorrow morning for ${list.length} patient${list.length === 1 ? '' : 's'}:</p>
      <ol class="esr-tom-list">${list.map(({ c, d }) => `<li><a href="#/case/${e(c.id)}" data-close><b>${e(String(c.name).toUpperCase())}</b></a>
        ${e([typeof ageSex === 'function' ? ageSex(c) : '', c.ward].filter(Boolean).join(' · '))}
        <div class="muted small">${e(String(c.diagnosis || '').toUpperCase().slice(0, 80))}<br>${e(d.last ? `last ESR / qCRP ${typeof fmtDate === 'function' ? fmtDate(d.last) : d.last} — every 3 days` : d.why)}</div></li>`).join('')}</ol>
      <div class="form-actions"><button type="button" class="btn primary" data-close>OK, noted</button></div>
    </div>`;
    m.hidden = false;
    m.classList.add('sheet-wrap');
    m.onclick = (ev) => {
      if (ev.target === m || ev.target.closest('[data-close]')) { m.hidden = true; m.classList.remove('sheet-wrap'); m.innerHTML = ''; m.onclick = null; }
    };
  }

  setInterval(tick, 60 * 1000);
  setTimeout(tick, 5000);
  return { esrTomorrowPopup, esrTomorrowList, supported, prefs, set, enable, disable, granted, active, forMe, onChange, tick, morning, evening, blood, xray, otCasesTomorrow, show };
})();
