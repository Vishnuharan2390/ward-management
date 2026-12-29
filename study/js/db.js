// IndexedDB storage. Everything stays on this phone (books can be any size — pages are stored one by one).
const DB_NAME = 'callus-study';
const STORES = {
  books: 'id', // { id, title, kind, pageCount, topics, words, status, done, added, scanned }
  pages: 'k', // { k: `${book}:${000001}`, book, n, text }
  files: 'id', // original file (Blob) — lets an interrupted import resume and pages be shown as pictures
  sets: 'k', // made questions per topic: { k: `${book}:${topic}`, auto, ai, rounds, at }
  srs: 'id', // spaced repetition per card
  progress: 'k', // per topic: { read, seen, right, wrong, last }
  papers: 'id', // question papers { id, title, year, questions: [...] }
  kv: 'k', // settings and small things
};
let dbp = null;
function open() {
  return (dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      for (const [name, key] of Object.entries(STORES)) if (!db.objectStoreNames.contains(name)) db.createObjectStore(name, { keyPath: key });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
}
const done = (req) => new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); });
async function tx(store, mode, fn) {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode);
    let out;
    Promise.resolve(fn(t.objectStore(store))).then((v) => { out = v; });
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error || new Error('Storage aborted (phone storage full?)'));
  });
}
export const pageKey = (book, n) => `${book}:${String(n).padStart(6, '0')}`;
export const DB = {
  get: (s, k) => tx(s, 'readonly', (st) => done(st.get(k))),
  put: (s, v) => tx(s, 'readwrite', (st) => { st.put(v); }),
  putMany: (s, list) => tx(s, 'readwrite', (st) => { for (const v of list) st.put(v); }),
  del: (s, k) => tx(s, 'readwrite', (st) => { st.delete(k); }),
  all: (s) => tx(s, 'readonly', (st) => done(st.getAll())),
  // pages from..to (inclusive, 1-based)
  pages: (book, from, to) => tx('pages', 'readonly', (st) => done(st.getAll(IDBKeyRange.bound(pageKey(book, from), pageKey(book, to))))),
  delPrefix: (s, prefix) => tx(s, 'readwrite', (st) => { st.delete(IDBKeyRange.bound(prefix, prefix + '\uffff')); }),
  async setting(k, v) {
    if (v === undefined) return (await DB.get('kv', k))?.v;
    return DB.put('kv', { k, v });
  },
};
// ask the browser not to clear our storage when space is short
export async function keepStorage() {
  try { if (navigator.storage?.persist && !(await navigator.storage.persisted())) await navigator.storage.persist(); } catch { /* */ }
}
export async function usage() {
  try { const e = await navigator.storage.estimate(); return e; } catch { return null; }
}
