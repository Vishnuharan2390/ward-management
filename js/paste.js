// 📋 Paste pictures: copy an X-ray / CT / photo anywhere (WhatsApp, Photos, a web page, a screenshot) and paste it
// into Callus. A "📋 Paste" button is added beside every picture-adding button group; on a computer Ctrl/⌘+V works too.
// The pasted pictures are handed to that group's own file input (DataTransfer + a "change" event), so every page
// keeps its usual handling (crop screen, kind, saving).
const PasteImg = (() => {
  const SKIP = '#lh-file, [data-ocr], [data-no-paste]';
  let lastGroup = null;

  const inputs = (root) => [...root.querySelectorAll('input[type="file"]')]
    .filter((i) => /image/.test(i.accept || '') && !i.matches(SKIP));
  // the buttons that belong together: an .img-adders row, else the label's parent
  const groupOf = (inp) => inp.closest('.img-adders, .ot-only-acts') || inp.closest('label')?.parentElement || inp.parentElement;
  const labelOf = (inp) => {
    const l = inp.closest('label');
    const t = (l?.getAttribute('title') || '').match(/\(([^)]+)\)/)?.[1] || (l?.textContent || '').replace(/^[+\s]+/, '').trim();
    return t || 'Picture';
  };
  // one target per kind (the rounds row has a camera and a gallery input for the same kind: take the "multiple" one)
  function targets(group) {
    const seen = new Map();
    for (const inp of inputs(group)) {
      if (groupOf(inp) !== group) continue;
      const key = Object.entries(inp.dataset).map(([k, v]) => k + '=' + v).join('&') || labelOf(inp);
      if (!seen.has(key) || (inp.multiple && !seen.get(key).multiple)) seen.set(key, inp);
    }
    return [...seen.values()];
  }

  function decorate(root = document) {
    const groups = new Set(inputs(root).map(groupOf).filter(Boolean));
    for (const g of groups) {
      if (g.querySelector(':scope > .paste-btn')) continue;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn small paste-btn';
      b.textContent = '📋 Paste';
      b.title = 'Paste a picture you copied (WhatsApp, Photos, a screenshot…)';
      g.appendChild(b);
    }
  }

  async function readClipboard() {
    if (!navigator.clipboard?.read) throw new Error('unsupported');
    const items = await navigator.clipboard.read();
    const files = [];
    let n = 0;
    for (const it of items) {
      const type = it.types.find((t) => t.startsWith('image/'));
      if (!type) continue;
      const blob = await it.getType(type);
      files.push(new File([blob], `pasted-${Date.now()}-${++n}.${(type.split('/')[1] || 'png').replace('jpeg', 'jpg')}`, { type }));
    }
    return files;
  }

  function give(inp, files) {
    const dt = new DataTransfer();
    (inp.multiple ? files : files.slice(0, 1)).forEach((f) => dt.items.add(f));
    inp.files = dt.files;
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // the page can be redrawn while the clipboard is read: find the same button row again by its inputs
  const keyOf = (g) => inputs(g).map((i) => Object.entries(i.dataset).map(([k, v]) => k + '=' + v).join('&')).join('|');
  function current(group, key) {
    if (group.isConnected) return group;
    return [...new Set(inputs(document).map(groupOf).filter(Boolean))].find((g) => keyOf(g) === key) || null;
  }

  function closeMenu() { document.querySelectorAll('.paste-menu').forEach((m) => m.remove()); }
  // several kinds in the group (X-ray / CT / MRI / wound…): ask which. The menu sits on the page (not inside the row,
  // which a redraw could replace) and finds the row and its input again when a kind is tapped.
  const dkey = (inp) => Object.entries(inp.dataset).map(([k, v]) => k + '=' + v).join('&');
  function choose(group, files) {
    const ts = targets(group);
    if (!ts.length) return;
    if (ts.length === 1) return give(ts[0], files);
    closeMenu();
    const gkey = keyOf(group);
    const m = document.createElement('div');
    m.className = 'paste-menu';
    m.setAttribute('role', 'dialog');
    m.innerHTML = `<div class="paste-menu-h">📋 ${files.length} picture${files.length === 1 ? '' : 's'} — add as:</div>`;
    ts.forEach((inp) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn small';
      b.textContent = labelOf(inp);
      const ik = dkey(inp);
      b.onclick = (e) => {
        e.stopPropagation();
        closeMenu();
        const g = current(group, gkey);
        const target = g && (inputs(g).find((x) => dkey(x) === ik && x.multiple) || inputs(g).find((x) => dkey(x) === ik));
        if (!target) return say('The page changed — tap 📋 Paste again.');
        give(target, files);
      };
      m.appendChild(b);
    });
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'btn small';
    x.textContent = 'Cancel';
    x.onclick = (e) => { e.stopPropagation(); closeMenu(); };
    m.appendChild(x);
    document.body.appendChild(m);
  }

  const say = (t) => (typeof toast === 'function' ? toast(t, 5000) : alert(t));

  document.addEventListener('click', async (e) => {
    const b = e.target.closest('.paste-btn');
    if (!b) return;
    e.preventDefault();
    const group0 = b.parentElement;
    const key = keyOf(group0);
    lastGroup = group0;
    try {
      const files = await readClipboard();
      if (!files.length) return say('No picture copied. Long-press the picture (WhatsApp / Photos) → Copy, then tap 📋 Paste.');
      const group = current(group0, key);
      if (!group) return say('The page changed — tap 📋 Paste again.');
      lastGroup = group;
      choose(group, files);
    } catch (err) {
      say(err?.message === 'unsupported'
        ? 'This browser can’t read copied pictures — use the + buttons, or on a computer press Ctrl/⌘+V.'
        : 'Couldn’t paste — tap “Paste” when the phone asks, or copy the picture again.');
    }
  });

  // computer: Ctrl/⌘+V anywhere on a page with picture buttons (not while typing in a box with text copied)
  document.addEventListener('paste', (e) => {
    const files = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    const groups = [...new Set(inputs(document).map(groupOf).filter(Boolean))].filter((g) => g.offsetParent !== null);
    const last = lastGroup && current(lastGroup, keyOf(lastGroup));
    const group = (last && groups.includes(last)) ? last
      : groups.find((g) => g.contains(document.activeElement)) || (groups.length === 1 ? groups[0] : null);
    if (!group) return groups.length ? say('Tap 📋 Paste beside the right picture buttons first, then paste.') : undefined;
    e.preventDefault();
    choose(group, files);
  });
  document.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.img-adders, .ot-only-acts');
    if (g) lastGroup = g;
    if (!e.target.closest('.paste-menu, .paste-btn')) closeMenu();
  }, true);

  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; decorate(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => decorate());

  return { decorate, choose, give };
})();
