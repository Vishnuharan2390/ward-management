// Domain definitions: investigation parameters (the unit's standard ranges),
// work-up items, units and staff, option lists, and case helpers.

const CASE_STATUS = {
  preop: 'Pre-op',
  posted: 'Posted',
  postop: 'Post-op',
  plastic: 'Plastic T/O',
  neuro: 'Neurosurgery T/O',
  retained: 'Retained',
  discharged: 'Discharged',
};

// Departments a case can be transferred out to (and back in from, into the pre-op ward).
// The key is the case status and the tab's address (#/plastic). Add a line here for another one.
// Where a case can go from the wards. Order = the order of the buttons and of the AP / chief folders
// (after Pre-op and Post-op): retained, SICU, pay ward, then the transfer outs.
// backToWard: coming back, the case returns to the ward it left (else always the pre-op ward).
const stayWords = (where, inWhere) => ({
  outBtn: `Shift to ${where}`, outQ: (n) => `Shift ${n} to ${where}?`, outToast: (n) => `${n} shifted to ${where}`, withTag: `In ${where} since`,
  backBtn: 'Back to the ward', backBtnLong: 'Back to the ward', backQ: (n) => `Move ${n} from ${where} back to the ward?`,
  backToast: (n) => `${n} is back in the ward`, outWord: 'shifted', intro: `Cases shifted to ${where} from the pre-op or post-op ward.`,
  howTo: `To shift a case, open its e-case sheet and tap <b>Shift to ${where}</b>.`, empty: `No cases in ${where} right now.`,
  spent: inWhere, movedTo: `moved to ${where}`, backH: 'Back in the ward (last 14 days)',
});
const TRANSFER_DEPTS = {
  // Not a department: the case is kept back (out of the wards and the OT list) under "Retained cases".
  retained: {
    short: 'Retained', long: 'Retained cases', tab: 'Retained cases', status: 'Retained', btn: 'Retained', folder: 'Retained',
    say: {
      outBtn: 'Retain case', outQ: (n) => `Retain ${n}?`, outToast: (n) => `${n} retained`, withTag: 'Retained since',
      backBtn: 'Back to pre-op ward', backBtnLong: 'Back to pre-op ward', backQ: (n) => `Move ${n} from Retained cases back to the pre-op ward?`,
      backToast: (n) => `${n} is back in the pre-op ward`, outWord: 'retained', intro: 'Cases retained from the pre-op or post-op ward.',
      howTo: 'To retain a case, open its e-case sheet and tap <b>Retain case</b>.', empty: 'No retained cases right now.',
      spent: 'retained', movedTo: 'moved to Retained cases', backH: 'Back in the pre-op ward (last 14 days)',
    },
  },
  sicu: { short: 'SICU', long: 'Surgical ICU', tab: 'SICU cases', status: 'SICU', btn: 'SICU', folder: 'SICU', backToWard: true, say: stayWords('SICU', 'in SICU') },
  payward: { short: 'Pay ward', long: 'Pay ward', tab: 'Pay ward cases', status: 'Pay ward', btn: 'Pay ward', folder: 'Pay ward', backToWard: true, say: stayWords('the pay ward', 'in the pay ward') },
  neuro: { short: 'Neurosurgery', long: 'Neurosurgery', tab: 'Neurosurgery transfer outs', status: 'Neurosurgery T/O', btn: 'NS T/O', folder: 'NS T/O' },
  plastic: { short: 'Plastic', long: 'Plastic surgery', tab: 'Plastic transfer outs', status: 'Plastic T/O', btn: 'Plastic T/O', folder: 'Plastic T/O' },
  vascular: { short: 'Vascular', long: 'Vascular surgery', tab: 'Vascular transfer outs', status: 'Vascular T/O', btn: 'Vascular T/O', folder: 'Vascular T/O' },
  surgery: { short: 'Surgery', long: 'General surgery', tab: 'Surgery transfer outs', status: 'Surgery T/O', btn: 'Surgery T/O', folder: 'Surgery T/O' },
};
// Wording for one entry: its own `say`, or the transfer-out wording built from its names.
function deptSay(k) {
  const D = TRANSFER_DEPTS[k];
  return {
    outBtn: `Transfer out to ${D.short}`, outQ: (n) => `Transfer ${n} out to ${D.long}?`, outToast: (n) => `${n} transferred out to ${D.short}`,
    withTag: `With ${D.short} since`, backBtn: 'Transfer back in', backBtnLong: 'Transfer back in to pre-op ward',
    backQ: (n) => `Transfer ${n} back in from ${D.short}?`, backToast: (n) => `${n} is back in the pre-op ward`, outWord: 'out',
    intro: `Cases transferred out to ${D.long} from the pre-op or post-op ward.`,
    howTo: `To transfer a case out, open its e-case sheet and tap <b>Transfer out to ${D.short}</b>.`,
    empty: `No cases with ${D.short} right now.`, spent: `with ${D.short}`, movedTo: `moved to ${D.short}`, backH: 'Transferred back (last 14 days)',
    ...(D.say || {}),
  };
}

const ANAES = 'GA/RA';
const LEVELS = ['I', 'II', 'III', 'IV'];
const SCHEMES = ['APPROVED', 'VALIDATION', 'TO BE SUBMITTED', 'DENIED', 'NO SCHEME'];
const ROLES = ['House Surgeon', 'PG-1', 'PG-2', 'PG-3', 'Assistant Professor', 'Professor'];

const UNITS = [
  { id: 'I', chief: 'PROF. DR. PATHIARASAKUMAR MS ORTHO', aps: ['DR. KARTHIKEYAN MS ORTHO', 'DR. PARAMAGURU RAJESH MS ORTHO', 'DR. ASHOK MS ORTHO'] },
  { id: 'II', chief: 'PROF. DR. K.P. SARAVANAKUMAR MS ORTHO', aps: ['DR. SARAVANAMUTHU MS ORTHO', 'DR. CHANDRU MS ORTHO'] },
  { id: 'III', chief: 'PROF. DR. RAMANATHAN MS ORTHO', aps: ['DR. MANOJ DEEPAK MS ORTHO', 'DR. ANBARASAN MS ORTHO'] },
  // 30 Nov 2026: old Unit V's faculty → IV, old VI → V, old IV → VI
  { id: 'IV', chief: 'PROF. DR. SENTHIL KUMAR MS ORTHO', aps: ['DR. ALAGURAJESH MS ORTHO', 'DR. MOHAN RAJ MS ORTHO'] },
  { id: 'V', chief: 'PROF. DR. SINGARAVEL MS ORTHO', aps: ['DR. GOPINATH MS ORTHO', 'DR. GOPI MANOHAR DNB ORTHO'] },
  { id: 'VI', chief: 'PROF. DR. K.P. SARAVANAKUMAR MS ORTHO', aps: ['DR. BALAJI MS ORTHO', 'DR. SARAVANAN MS ORTHO'] },
];
// Built-in roster; names edited in Settings (meta.roster) take precedence.
function unitOf(id) {
  const base = UNITS.find((u) => u.id === id) || UNITS[0];
  const o = (typeof Store !== 'undefined' && Store.meta.roster?.[base.id]) || {};
  return { id: base.id, chief: o.chief || base.chief, aps: o.aps?.length ? o.aps : base.aps };
}
const allUnits = () => UNITS.map((u) => unitOf(u.id));
const unitName = (id) => 'UNIT ' + unitOf(id).id;
// OT list file name: "OT LIST UNIT I 11-11-2026" (unit number, then the date of the list).
// The message that goes with the OT list PDF on WhatsApp
const otShareText = (draft) => `GOOD MORNING SIR\nOT LIST FOR TOMORROW ${fmtDate(draft.date)} SIR\nTHANK YOU SIR`;
const otFileName = (draft) => `OT LIST UNIT ${unitOf(draft.unitId).id} ${fmtDate(draft.date).replace(/\//g, '-')}`;

// Defaults match the unit's letterhead; editable in Settings.
const DEFAULT_META = {
  institution: 'Govt. Rajaji Hospital & Madurai Medical College',
  department: 'Department of Orthopaedic Surgery & Traumatology',
  unitId: 'I',
  opd: '802',
};

// ---- Investigations ------------------------------------------------------
// Standard parameters from the unit's reference table. WBC and PLT are in ×10³/µL, as the unit's CBC chart
// writes them: WBC 11.7 (= 11,700), PLT 167 (= 1,67,000). `thou`: values are read and shown in thousands —
// older entries still read right (11700 → 11.7; PLT in lakhs 2.4 → 240; "2.4 L" → 240; "167k" → 167).
const LAB_GROUPS = [
  { k: 'cbc', label: 'CBC', params: [
    { k: 'hb', label: 'Hb', range: '10 – 17.5', unit: 'g/dL' },
    { k: 'wbc', label: 'WBC', range: '4 – 11', unit: '×10³/µL', scale: 1000, thou: true },
    { k: 'plt', label: 'PLT', range: '150 – 450', unit: '×10³/µL', scale: 1000, thou: true, lakhBelow: 10 },
  ] },
  { k: 'rft', label: 'RFT', params: [
    { k: 'rbs', label: 'RBS', range: '70 – 140', unit: 'mg/dL' },
    { k: 'urea', label: 'Urea', range: '15 – 40', unit: 'mg/dL' },
    { k: 'creat', label: 'Creat', range: '0.5 – 1.2', unit: 'mg/dL' },
    { k: 'na', label: 'Na', range: '135 – 145', unit: 'mEq/L' },
    { k: 'k', label: 'K', range: '3.5 – 5.0', unit: 'mEq/L' },
  ] },
  { k: 'lft', label: 'LFT', params: [
    { k: 'tbili', label: 'T.Bili', range: '0.2 – 1.2', unit: 'mg/dL' },
    { k: 'dbili', label: 'D.Bili', range: '0.0 – 0.3', unit: 'mg/dL' },
    { k: 'ibili', label: 'I.Bili', range: '0.1 – 1.0', unit: 'mg/dL' },
    { k: 'sgot', label: 'SGOT', range: '10 – 40', unit: 'U/L' },
    { k: 'sgpt', label: 'SGPT', range: '7 – 56', unit: 'U/L' },
    { k: 'alp', label: 'ALP', range: '44 – 147', unit: 'U/L' },
  ] },
  { k: 'inflam', label: 'Inflammatory markers', optional: true, params: [
    { k: 'esr', label: 'ESR', range: '0 – 20', unit: 'mm/hr' },
    { k: 'crp', label: 'qCRP', range: '< 5', unit: 'mg/L' },
  ] },
  { k: 'coag', label: 'Coag', long: 'Coagulation profile', optional: true, params: [
    { k: 'pt', label: 'PT', range: '11 – 16', unit: 'sec' },
    { k: 'inr', label: 'INR', range: '0.8 – 1.2', unit: '' },
    { k: 'aptt', label: 'APTT', range: '25 – 40', unit: 'sec' },
  ] },
  { k: 'vm', label: 'VM', long: 'Viral markers', params: [
    { k: 'hbsag', label: 'HBsAg', range: 'Negative', options: ['Negative', 'Positive'] },
    { k: 'hcv', label: 'HCV', range: 'Negative', options: ['Negative', 'Positive'] },
  ] },
  { k: 'vctc', label: 'VCTC', params: [
    { k: 'hiv', label: 'HIV', range: 'Non-reactive', options: ['Non-reactive', 'Reactive'] },
  ] },
];
const ALL_PARAMS = LAB_GROUPS.flatMap((g) => g.params.map((p) => ({ ...p, group: g })));

// Work-up items shown with the investigations. ECG is a tick; ECHO is text;
// PAC is a status with a note of the work pending before assessment.
const PAC_OPTIONS = ['Assessed', 'Provisionally assessed', 'Not assessed'];
const WORKUP = [
  { k: 'ecg', label: 'ECG', type: 'check' },
  // ECHO is asked for only from 40 years of age; below that it can still be written in if taken.
  { k: 'echo', label: 'ECHO', long: 'ECHO & cardio opinion', needed: (c) => !(ageYears(c) < 40) },
  { k: 'anaes', label: 'PAC', long: 'Anaesthesia assessment', type: 'pac' },
];
// Age in years from the age box ("35", "35Y", "6 MONTHS", "10 DAYS" → under a year). NaN if blank.
function ageYears(c) {
  const t = String(c?.age ?? '').trim().toUpperCase();
  const n = parseFloat(t);
  if (isNaN(n)) return NaN;
  return /MONTH|\bMOS?\b|DAY|WEEK|\bWKS?\b/.test(t) ? 0 : n; // a lone "M" is not months ("45 M" = 45 years)
}
// Is this work-up item asked for in this patient? (Blank age: yes.)
const workNeeded = (c, w) => !w.needed || w.needed(c);
function workDone(c, w) {
  const v = c.work?.[w.k];
  return w.type === 'pac' ? v === 'Assessed' : hasText(v);
}
// PAC works (one per line in work.anaesPending). Each line's tick and notes live in
// work.pacDone[pacKey(line)] = { done, note, by, at }, so editing one line keeps the others' ticks.
const pacKey = (line) => 'k_' + String(line).toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60);
const pacLines = (c) => String(c.work?.anaesPending || '').split('\n').map((l) => l.trim()).filter(Boolean);
const pacOpen = (c) => pacLines(c).filter((l) => !c.work?.pacDone?.[pacKey(l)]?.done);

function workText(c, w) {
  const v = c.work?.[w.k];
  if (w.type === 'check') return v ? 'Taken' : '';
  if (w.type === 'pac') {
    if (!v) return '';
    const open = pacOpen(c);
    return v !== 'Assessed' && open.length ? `${v} — pending: ${open.join(', ')}` : v;
  }
  return v || '';
}
const hasPreopXray = (c) => Object.values(c.images || {}).some((i) => i.kind === 'xray');

// Image types. `deck` is the slide title used in the admission-day deck.
// `admission` = taken at admission (add-case page, admission-day deck).
const IMAGE_KINDS = [
  { k: 'xray', label: 'X-ray', deck: 'X-RAY', admission: true },
  { k: 'ct', label: 'CT', deck: 'CT', admission: true },
  { k: 'mri', label: 'MRI', deck: 'MRI', admission: true },
  { k: 'wound', label: 'Wound pic', deck: 'WOUND PIC', admission: true },
  { k: 'prxray', label: 'Post-reduction X-ray', deck: 'POST-REDUCTION X-RAY' },
  { k: 'poxray', label: 'Post-op X-ray', deck: 'POST-OP X-RAY' },
  { k: 'powound', label: 'Post-op wound pic', deck: 'POST-OP WOUND PIC' },
];
const ADMISSION_KINDS = IMAGE_KINDS.filter((k) => k.admission);
// Upload buttons on the add-case page: admission pictures plus post-op X-ray.
const ADD_CASE_KINDS = IMAGE_KINDS.filter((k) => k.admission || k.k === 'poxray');
// Admission day PPT upload buttons: admission pictures + post-reduction and post-op X-rays
// (+ "Custom": each batch is its own slide, kind custom-1, custom-2…, with a title you type).
const DECK_KINDS = [...ADMISSION_KINDS, ...IMAGE_KINDS.filter((k) => k.k === 'prxray' || k.k === 'poxray')];
const imageKind = (k) => IMAGE_KINDS.find((x) => x.k === k)
  || (/^custom/.test(k) ? { k, label: 'Custom', deck: 'CUSTOM' } : { k, label: k, deck: String(k).toUpperCase() });

// Admission-day deck (same lists as the unit's admission-deck tool).
const MODES = ['MLC/RTA', 'MLC/OLD RTA', 'MLC/TTA', 'NMLC/FALL', 'MLC/FALL FROM HEIGHT', 'MLC/ASSAULT', 'NMLC/ACCIDENTAL INJURY', 'MLC/WORKSPOT INJURY', 'MLC/SELF INFLICTED', 'MLC/ELECTROCUTION'];

// One-tap opinion buttons on the e-case sheet.
const QUICK_OPINIONS = ['Plastic Surgery', 'Vascular Surgery'];
const OPINION_DEPTS = [
  'General Medicine', 'Cardiology', 'Pulmonology', 'Nephrology', 'Neurology',
  'Endocrinology', 'Diabetology', 'ENT', 'Dental', 'Psychiatry',
  'Plastic Surgery', 'Vascular Surgery', 'Neurosurgery', 'CTVS', 'General Surgery', 'Urology', 'Obstetrics & Gynaecology',
  'Medical Gastroenterology',
];

function parseNum(v, p = {}) {
  const m = String(v ?? '').trim().toLowerCase().replace(/,/g, '').match(/^[<>]?\s*(\d*\.?\d+)\s*(lakhs?|lacs?|l|k)?\b/);
  if (!m) return NaN;
  let n = parseFloat(m[1]);
  if (p.thou) {
    // in thousands (×10³/µL)
    if (m[2] === 'k') return n;
    if (m[2]) return n * 100; // lakhs
    if (n >= 1000) return n / 1000; // a full count: 11700 → 11.7
    if (p.lakhBelow && n < p.lakhBelow) return n * 100; // PLT typed in lakhs earlier: 2.4 → 240
    return n;
  }
  if (m[2] === 'k') n *= 1000;
  else if (m[2]) n *= 100000;
  else if (p.scale && n < 100) n *= p.scale;
  return n;
}

function parseRange(r) {
  const s = String(r || '').replace(/,/g, '').trim();
  let m;
  if ((m = s.match(/^<\s*=?\s*(\d*\.?\d+)/))) return { hi: +m[1] };
  if ((m = s.match(/^>\s*=?\s*(\d*\.?\d+)/))) return { lo: +m[1] };
  if ((m = s.match(/(\d*\.?\d+)\s*(?:–|-|to)\s*(\d*\.?\d+)/))) return { lo: +m[1], hi: +m[2] };
  return s ? { normal: s.toLowerCase() } : {};
}

// 'high' | 'low' | 'abn' | ''
function flagOf(value, p) {
  if (value == null || String(value).trim() === '') return '';
  const r = parseRange(p.range);
  if (r.normal) return String(value).trim().toLowerCase() === r.normal ? '' : 'abn';
  const n = parseNum(value, p);
  if (isNaN(n)) return '';
  if (r.hi != null && n > r.hi) return 'high';
  if (r.lo != null && n < r.lo) return 'low';
  return '';
}
const FLAG_MARK = { high: ' ↑', low: ' ↓', abn: '', '': '' };

// Value as shown to people: with its unit, and shorthand counts written out
// (PLT 2.4 → 2,40,000 cells/µL).
function fmtVal(v, p) {
  const raw = String(v ?? '').trim();
  if (!raw || p.options) return raw;
  let shown = raw;
  if (p.scale && /^\d*\.?\d+\s*(l|lakhs?|lacs?|k)?$/i.test(raw.replace(/,/g, ''))) {
    const n = parseNum(raw, p);
    if (!isNaN(n)) shown = p.thou ? String(Math.round(n * 10) / 10) : Math.round(n).toLocaleString('en-IN');
  }
  return p.unit ? `${shown} ${p.unit}` : shown;
}

const listOf = (map) => Object.entries(map || {})
  .map(([id, v]) => ({ id, ...v }))
  .sort((a, b) => (a.at || 0) - (b.at || 0));

function customParams(c) {
  return listOf(c.custom).map((x) => ({ k: 'x_' + x.id, label: x.label, range: x.range, unit: x.unit, custom: true }));
}

function labSets(c) {
  return listOf(c.labs).sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.at || 0) - (b.at || 0));
}

// Every dated result for the case: investigation sets and chart entries.
function allEntries(c) {
  const out = labSets(c).map((s) => ({ date: s.date || '', time: '', at: s.at || 0, v: s.v || {} }));
  for (const ch of Object.values(c.charts || {})) {
    for (const r of Object.values(ch.rows || {})) out.push({ date: r.date || '', time: r.time || '', at: r.at || 0, v: r.v || {} });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.at - b.at);
}

function latest(c, key) {
  const all = allEntries(c);
  for (let i = all.length - 1; i >= 0; i--) {
    const v = all[i].v[key];
    if (v != null && String(v).trim() !== '') return { value: String(v).trim(), date: all[i].date };
  }
  return null;
}

const hasText = (x) => x != null && String(x).trim() !== '';

function pendingList(c) {
  const out = [];
  for (const g of LAB_GROUPS) {
    if (g.optional) continue;
    const missing = g.params.filter((p) => !latest(c, p.k));
    if (missing.length === g.params.length) out.push({ kind: 'inv', text: g.label });
    else if (missing.length) out.push({ kind: 'inv', text: `${g.label}: ${missing.map((p) => p.label).join(', ')}` });
  }
  for (const p of customParams(c)) if (!latest(c, p.k)) out.push({ kind: 'inv', text: p.label });
  if (!hasPreopXray(c)) out.push({ kind: 'inv', text: 'X-ray' });
  for (const w of WORKUP) {
    if (workDone(c, w) || !workNeeded(c, w)) continue;
    const open = w.type === 'pac' ? pacOpen(c) : [];
    out.push({ kind: 'inv', text: open.length ? `PAC: ${open.join(', ')}` : w.label });
  }
  for (const o of listOf(c.opinions)) if (!hasText(o.note)) out.push({ kind: 'inv', text: o.dept + ' op.' });
  for (const t of listOf(c.tasks)) if (!t.done) out.push({ kind: 'task', text: t.text + (t.to ? ` → ${t.to}` : '') });
  return out;
}

// Ward notebook "To do's", two editable boxes shared with the e-case sheet.
// Rounds view quick-tap chips (each adds one line to the box).
const ROUND_INV_CHIPS = ['CBC', 'RFT', 'LFT', 'SERUM ELECTROLYTES', 'RBS', 'VCTC', 'VM', 'ECG', 'ECHO', 'COAGULATION PROFILE', 'CXR', 'X-RAY', 'CT', 'MRI', 'WOUND PIC'];
const ROUND_OP_CHIPS = ['CARDIOLOGY OPINION', 'GENERAL MEDICINE OPINION', 'PULMONOLOGY OPINION', 'NEPHROLOGY OPINION', 'DIABETOLOGY OPINION', 'NEUROSURGERY OPINION', 'PLASTIC SURGERY OPINION', 'VASCULAR SURGERY OPINION', 'PAC', 'BLOOD TRANSFUSION', 'DRESSING', 'WOUND WASH'];

// ---- Comorbidities (e-case sheet card): each one ticked carries years + current treatment.
const COMORBIDITIES = [
  ['T2DM', 'Type 2 diabetes'], ['S.HTN', 'Systemic hypertension'], ['TB', 'Tuberculosis'], ['ASTHMA', 'Bronchial asthma'],
  ['EPILEPSY', 'Epilepsy'], ['THYROID', 'Thyroid disorder'], ['CAD', 'Coronary artery disease'], ['CKD', 'Chronic kidney disease'],
];
const COMORB_OPINION = { 'T2DM': 'DIABETOLOGY', 'S.HTN': 'GENERAL MEDICINE', TB: 'PULMONOLOGY', ASTHMA: 'PULMONOLOGY', EPILEPSY: 'NEUROLOGY', THYROID: 'ENDOCRINOLOGY', CAD: 'CARDIOLOGY', CKD: 'NEPHROLOGY' };
// "T2DM X 5 YRS ON TAB METFORMIN 500MG BD, S.HTN X 2 YRS" (+ anything typed under Other)
function comorbText(cm = {}, other = '') {
  const parts = COMORBIDITIES.filter(([k]) => cm[k]?.on).map(([k]) => {
    const y = String(cm[k].years || '').trim();
    const rx = String(cm[k].rx || '').trim();
    return [k, y && `X ${y} ${/^\d+(\.\d+)?$/.test(y) ? (y === '1' ? 'YR' : 'YRS') : ''}`.trim(), rx && `ON ${rx}`].filter(Boolean).join(' ');
  });
  if (String(other || '').trim()) parts.push(String(other).trim());
  return parts.join(', ').toUpperCase();
}

// ---- Rounds: suggestions when a patient comes up (latest labs + comorbidities).
// Each: { line, why } where line is what goes into the Opinion / To-do box. Lines already there are left out.
function roundSuggestions(c) {
  const P = (k) => ALL_PARAMS.find((x) => x.k === k);
  const val = (k) => { const l = latest(c, k); return l ? { n: parseNum(l.value, P(k)), raw: l.value, f: flagOf(l.value, P(k)) } : null; };
  const show = (k) => { const v = val(k); return v ? `${P(k).label} ${fmtVal(v.raw, P(k))}${FLAG_MARK[v.f] || ''}` : ''; };
  const out = new Map();
  const add = (line, why) => { const cur = out.get(line); out.set(line, cur ? `${cur}; ${why}` : why); };
  const hb = val('hb');
  if (hb && hb.n < 9) add('BLOOD TRANSFUSION', `${show('hb')} (below 9)`);
  const plt = val('plt');
  if (plt && plt.f === 'low') add('PLATELET TRANSFUSION', show('plt'));
  const urea = val('urea');
  const creat = val('creat');
  if (urea?.f === 'high' || creat?.f === 'high') add('NEPHROLOGY OPINION', [urea?.f === 'high' && show('urea'), creat?.f === 'high' && show('creat')].filter(Boolean).join(', '));
  const bili = ['tbili', 'dbili', 'ibili'].map(val).some((v) => v?.f === 'high');
  const enz = ['sgot', 'sgpt'].map(val).some((v) => v?.f === 'high');
  const biliWhy = ['tbili', 'dbili', 'ibili', 'sgot', 'sgpt'].filter((k) => val(k)?.f === 'high').map(show).join(', ');
  if (bili && enz) add('MEDICAL GASTROENTEROLOGY OPINION', biliWhy);
  else if (bili) add('GENERAL MEDICINE OPINION', biliWhy);
  const na = val('na');
  const k = val('k');
  if (na && na.n < 120) add('GENERAL MEDICINE OPINION', `${show('na')} (below 120)`);
  if (k && k.n < 3) add('GENERAL MEDICINE OPINION', `${show('k')} (below 3)`);
  const rbs = val('rbs');
  if (rbs && rbs.n > 140) add('DIABETOLOGY OPINION', `${show('rbs')} (above 140)`);
  for (const [key] of COMORBIDITIES) if (c.comorb?.[key]?.on) add(`${COMORB_OPINION[key]} OPINION`, `known ${key}`);
  // leave out what is already asked for / already done
  const have = new Set([
    ...listOf(c.opinions).map(opLine),
    ...listOf(c.tasks).map((t) => String(t.text || '').toUpperCase()),
  ]);
  return [...out].filter(([line]) => !have.has(line)).map(([line, why]) => ({ line, why }));
}

const POST_INV_CHIPS = ['CBC', 'RFT', 'ESR', 'CRP', 'SERUM ELECTROLYTES', 'RBS', 'CHECK X-RAY', 'WOUND PIC', 'WOUND C/S'];
const POST_OP_CHIPS = ['DRESSING', 'SUTURE REMOVAL', 'DRAIN REMOVAL', 'PHYSIOTHERAPY', 'IV ANTIBIOTICS', 'BLOOD TRANSFUSION', 'DISCHARGE PLAN', 'GENERAL MEDICINE OPINION', 'PLASTIC SURGERY OPINION', 'VASCULAR SURGERY OPINION'];

// 1. Investigation: only what someone typed (no automatic suggestions).
function invTodoText(c) {
  return c.invTodo || '';
}
// 2. Opinion / to-do: pending opinions ("CARDIOLOGY OPINION") and open pending works, one per line.
// the line as it was typed (o.line); older opinions without one read "DEPT OPINION"
const opLine = (o) => String(o.line || '').toUpperCase() || `${String(o.dept || '').toUpperCase()} OPINION`;
const taskLine = (t) => String(t.text || '').toUpperCase();
function opTodoText(c) {
  return [...listOf(c.opinions).filter((o) => !hasText(o.note)).map(opLine), ...listOf(c.tasks).filter((t) => !t.done).map(taskLine)].join('\n');
}
// Edited box → case changes: a removed line marks that opinion obtained / that work done; a new
// line becomes an opinion if it says OPINION or starts with a department, otherwise a pending work.
function opTodoChanges(c, text, who) {
  const lines = String(text || '').split('\n').map((l) => l.trim().toUpperCase().replace(/\s+/g, ' ')).filter(Boolean);
  const left = [...lines];
  const ch = {};
  const now = Date.now();
  const take = (line) => { const i = left.indexOf(line); if (i < 0) return false; left.splice(i, 1); return true; };
  for (const o of listOf(c.opinions).filter((x) => !hasText(x.note))) if (!take(opLine(o))) ch[`opinions.${o.id}.note`] = 'OPINION OBTAINED';
  for (const t of listOf(c.tasks).filter((x) => !x.done)) {
    if (!take(taskLine(t))) Object.assign(ch, { [`tasks.${t.id}.done`]: true, [`tasks.${t.id}.doneBy`]: who, [`tasks.${t.id}.doneAt`]: now });
  }
  const depts = OPINION_DEPTS.map((d) => d.toUpperCase());
  left.forEach((line, i) => {
    const id = now.toString(36) + i + Math.random().toString(36).slice(2, 6);
    const isOp = /\b(OPINION|OPN|REFERRAL)\b/.test(line) || depts.some((d) => line.startsWith(d));
    if (isOp) {
      const dept = line.replace(/\b(OPINION|OPN|REFERRAL)\b\.?/g, ' ').replace(/^[\s:\-–]+|[\s:\-–]+$/g, '').replace(/\s+/g, ' ') || line;
      ch['opinions.' + id] = { dept, line, note: '', at: now };
    } else {
      ch['tasks.' + id] = { text: line, to: '', done: false, by: who, at: now };
    }
  });
  return ch;
}

// ---- Rounds review: what earlier rounds asked for that is still open ----
// Investigation lines are dated when first written (c.invAsked: { 'CBC': time }); lines from before
// this was kept count as earlier.
const dayStart = (iso = todayISO()) => new Date(iso + 'T00:00:00').getTime();
const invLines = (c) => String(c.invTodo || '').split('\n').map((l) => l.trim().toUpperCase()).filter(Boolean);
function invAskedNext(c, text) {
  const before = invLines(c);
  const old = c.invAsked || {};
  const now = Date.now();
  const lines = String(text || '').split('\n').map((l) => l.trim().toUpperCase()).filter(Boolean);
  return Object.fromEntries(lines.map((l) => [l, old[l] || (before.includes(l) && !c.invAsked ? 1 : now)]));
}
// Which result boxes an investigation line asks for (null = a written report).
const invParamOf = (k) => ALL_PARAMS.find((p) => p.k === k);
const INV_PARAMS = [
  [/\bCBC\b|COMPLETE BLOOD|\bHB\b|HAEMOGRAM|HEMOGRAM/, ['hb', 'wbc', 'plt']],
  [/\bRFT\b|RENAL FUNCTION|UREA|CREAT/, ['rbs', 'urea', 'creat', 'na', 'k']],
  [/ELECTROLYTE|\bNA\b|\bK\b/, ['na', 'k']],
  [/\b(RBS|GRBS|BLOOD SUGAR|SUGAR)\b/, ['rbs']],
  [/\bLFT\b|LIVER FUNCTION|BILI/, ['tbili', 'dbili', 'ibili', 'sgot', 'sgpt', 'alp']],
  [/\bESR\b.*\bCRP\b|\bCRP\b.*\bESR\b/, ['esr', 'crp']],
  [/\bESR\b/, ['esr']],
  [/\bQ?CRP\b/, ['crp']],
  [/COAG|\bPT\b|\bINR\b|\bA\s?PTT\b/, ['pt', 'inr', 'aptt']],
  [/\bVM\b|VIRAL MARKER|HBSAG|\bHCV\b/, ['hbsag', 'hcv']],
  [/\bVCTC\b|\bHIV\b|\bICTC\b/, ['hiv']],
];
function invParams(line) {
  const hit = INV_PARAMS.find(([re]) => re.test(line));
  return hit ? hit[1].map(invParamOf).filter(Boolean) : null;
}
// Imaging asked in rounds → the kind its pictures are filed under (null: no picture, e.g. chest X-ray,
// which is a PAC test, or wound C/S). On the post-op ward X-rays and wound pics are the post-op kinds.
function invImageKind(line, c) {
  const post = c?.status === 'postop';
  if (/\bCXR\b|CHEST|\bC\/S\b|CULTURE/.test(line)) return null;
  if (/\bWOUND\b.*\b(PIC|PICS|PICTURE|PHOTO|IMAGE)S?\b|\b(PIC|PHOTO)S? OF (THE )?WOUND/.test(line)) return post ? 'powound' : 'wound';
  if (/\bMRI\b/.test(line)) return 'mri';
  if (/\bCT\b|\bNCCT\b|\bCECT\b/.test(line)) return 'ct';
  if (/X[\s-]?RAY|\bXR\b|RADIOGRAPH/.test(line)) return post ? 'poxray' : 'xray';
  return null;
}

// Everything asked before today and not yet answered: investigations, opinions, other to-dos.
function earlierTodos(c, t0 = dayStart()) {
  const asked = c.invAsked || {};
  return [
    ...invLines(c).filter((l) => !(asked[l] >= t0)).map((l) => ({ kind: 'inv', key: l, line: l, at: asked[l] > 1 ? asked[l] : null, params: invParams(l), img: invImageKind(l, c) })),
    ...listOf(c.opinions).filter((o) => !hasText(o.note) && (o.at || 0) < t0).map((o) => ({ kind: 'op', key: o.id, line: opLine(o), at: o.at || null })),
    ...listOf(c.tasks).filter((t) => !t.done && (t.at || 0) < t0).map((t) => ({ kind: 'task', key: t.id, line: taskLine(t), at: t.at || null })),
  ];
}

// Work done today (results / done from "From earlier rounds" + work done typed by hand), oldest first
const workDoneToday = (c) => listOf(c.doneLog).filter((d) => (d.at || 0) >= dayStart()).sort((a, b) => (a.at || 0) - (b.at || 0));

function allTodos(c) {
  return [
    ...earlierTodos(c, Infinity),
    ...(c.work?.anaes && c.work.anaes !== 'Assessed' ? pacOpen(c).map((l) => ({ kind: 'pac', key: pacKey(l), line: `PAC: ${l.toUpperCase()}`, at: null })) : []),
  ];
}
// ---- Unit specialties: each specialty unit sees its cases from all six units (tab + weekly report).
// `on`: which text decides — the plan / procedure for operations, everything for the rest.
const SPECIALTIES = {
  arthroplasty: { report: 'ARTHROPLASTY REPORT', unit: 'I', label: 'Arthroplasty', on: 'plan',
    re: /HEMI\s?-?\s?ARTHROPLASTY|BIPOLAR|AUSTIN MOORE|\bAMP\b|THOMPSON|\bTHR\b|\bTHA\b|TOTAL HIP|\bTKR\b|\bTKA\b|TOTAL KNEE|ARTHROPLASTY|\bUKR\b|\bUKA\b|UNICONDYLAR KNEE|REVISION (THR|TKR|HIP|KNEE)/ },
  arthroscopy: { report: 'SPORTS INJURY CLINIC REPORT', unit: 'II', label: 'Arthroscopy', on: 'all',
    re: /ARTHROSCOP|\bSCOPY\b|\bACL\b|\bPCL\b|CRUCIATE|MENISC|BANKART|LATARJET|ROTATOR CUFF|\bMPFL\b|\bSLAP\b|LIGAMENT RECONSTRUCTION/ },
  tumour: { report: 'ORTHO-ONCOLOGY (TUMOUR) REPORT', unit: 'III', label: 'Tumour', on: 'all',
    re: /TUMOU?R|\bGCT\b|GIANT CELL|SARCOMA|CHONDROMA|EXOSTOSIS|BONE CYST|\bABC\b|\bUBC\b|METASTA|MYELOMA|OSTEOID OSTEOMA|CHONDROBLASTOMA|EWING|LIPOMA|NEOPLASM|LYTIC LESION|SPACE OCCUPYING|MEGAPROSTHESIS|EN ?BLOC|WIDE EXCISION/ },
  spine: { report: 'SPINE REPORT', unit: 'IV', label: 'Spine', on: 'all',
    re: /\bSPINE\b|\bSPINAL\b|VERTEBRA|\b[CDTL]\s?\d{1,2}\b|DORSOLUMBAR|THORACOLUMBAR|\bDORSAL\b|\bLUMBAR\b|BURST|PEDICLE|LAMINECTOMY|DISCECTOMY|\bPSF\b|\bTLIF\b|\bPLIF\b|\bACDF\b|SPONDYL|\bPOTT|PARAPLEGI|QUADRIPLEGI|QUADRIPARESIS|PARAPARESIS|\bIVDP\b|\bPIVD\b|CANAL STENOSIS|LISTHESIS|CORD INJURY/ },
  paediatrics: { report: 'PAEDIATRIC ORTHOPAEDICS REPORT', unit: 'V', label: 'Paediatric', on: 'all', age: 15,
    re: /\bCTEV\b|CLUB ?FOOT|\bDDH\b|PERTHES|\bSCFE\b|CEREBRAL PALSY|PAEDIATRIC|PEDIATRIC/ },
};
// Unit VI (foot & ankle — a name only; no specialty tab) compiles the weekly scheme report from every unit's OT lists (#/scheme).
const UNIT_NAMES = { VI: 'Foot & ankle' };
const SCHEME_UNIT = 'VI';
const WARDS = ['90A', '90B', '90C', '90D', '90E', '90F', '500B', '500C', '500D', 'SICU', 'PAYWARD', '99', 'TRIAGE', '101-ICU', '101A'];
// Any typed ward → exactly one of WARDS ("90-A", "90 A ORTHO 1", "ward 90a" → "90A"; "101 ICU" → "101-ICU"), else ''.
const wardKey = (w) => String(w || '').toUpperCase().replace(/PAY[\s-]*WARD/g, 'PAYWARD').replace(/\bWARD\b|\bNO\b\.?/g, '').replace(/ORTHO.*$|UNIT.*$/, '').replace(/[^A-Z0-9]/g, '');
function normWard(w) {
  const k = wardKey(w);
  if (!k) return '';
  let best = '';
  for (const x of WARDS) {
    const xk = wardKey(x);
    if ((k === xk || (k.startsWith(xk) && !/^[0-9A-F]/.test(k.slice(xk.length)))) && xk.length > wardKey(best).length) best = x;
  }
  return best;
}
const NO_SCHEME_REASONS = ['NO CMCHIS CARD', 'NOT ELIGIBLE (INCOME / RATION CARD)', 'OUT OF STATE PATIENT', 'DOCUMENTS NOT AVAILABLE', 'PATIENT NOT WILLING',
  'PROCEDURE NOT COVERED', 'IMPLANT NOT COVERED', 'SCHEME LIMIT EXHAUSTED', 'EMERGENCY — NOT REGISTERED IN TIME'];
const specOfUnit = (romanId) => Object.keys(SPECIALTIES).find((k) => SPECIALTIES[k].unit === romanId) || '';
function specsOf(c) {
  const all = String(`${c.diagnosis || ''} ${c.plan || ''} ${c.procedureDone || ''}`).toUpperCase();
  const op = String(`${c.plan || ''} ${c.procedureDone || ''}`).toUpperCase();
  return Object.entries(SPECIALTIES).filter(([, S]) => S.re.test(S.on === 'plan' ? op : all) || (S.age && ageYears(c) < S.age)).map(([k]) => k);
}

// What each person sees: the team list role decides (Settings → Team).
function viewOfRole(role) {
  const r = String(role || '').toLowerCase();
  if (/house/.test(r)) return 'hs';
  if (/professor|chief|\bap\b/.test(r)) return 'consultant';
  return 'full';
}

// The ward notebook's "To do's": pending opinions, investigations to repeat (the deranged
// ones, by name only), and the to-do list. Deranged values themselves are not listed.
function notebookTodo(c) {
  const out = [];
  for (const o of listOf(c.opinions)) if (!hasText(o.note)) out.push({ kind: 'inv', text: opLine(o) });
  const rep = [...new Set(abnormalList(c).map((x) => x.label))];
  if (rep.length) out.push({ kind: 'flag', text: 'REPEAT ' + rep.join(', ').toUpperCase() });
  for (const t of listOf(c.tasks)) if (!t.done) out.push({ kind: 'task', text: t.text + (t.to ? ` → ${t.to}` : '') });
  return out;
}

function abnormalList(c) {
  const out = [];
  const seen = new Set();
  const check = (p) => {
    if (seen.has(p.k) || p.text) return;
    seen.add(p.k);
    const l = latest(c, p.k);
    const f = l && flagOf(l.value, p);
    if (f) out.push({ kind: 'flag', label: p.label, text: `${p.label} ${fmtVal(l.value, p)}${FLAG_MARK[f]}` });
  };
  [...ALL_PARAMS, ...customParams(c)].forEach(check);
  Object.values(c.charts || {}).forEach((ch) => (ch.cols || []).forEach(check));
  return out;
}

// Rounds: every deranged latest value (viral markers left out — they go into the diagnosis),
// with its date and what to write to repeat it.
function derangedList(c) {
  const out = [];
  const seen = new Set();
  const check = (p, rep) => {
    if (seen.has(p.k) || p.text || p.options) return;
    seen.add(p.k);
    const l = latest(c, p.k);
    const f = l && flagOf(l.value, p);
    if (f) out.push({ label: p.label, text: `${p.label} ${fmtVal(l.value, p)}${FLAG_MARK[f]}`, flag: f, date: l.date, repeat: rep || p.label.toUpperCase() });
  };
  for (const g of LAB_GROUPS) {
    if (g.k === 'vm' || g.k === 'vctc') continue;
    g.params.forEach((p) => check(p, g.k === 'inflam' ? p.label.toUpperCase() : p.k === 'rbs' ? 'RBS' : g.k === 'coag' ? 'COAGULATION PROFILE' : g.label));
  }
  customParams(c).forEach((p) => check(p));
  Object.values(c.charts || {}).forEach((ch) => (ch.cols || []).forEach((p) => check(p)));
  return out;
}

// Viral markers: positives are shown in the diagnosis in brackets — (HBsAg+/HCV+/PLHA).
const VIRAL_TAG_RE = /\s*\((?:HBSAG\+|HCV\+|PLHA)(?:\s*\/\s*(?:HBSAG\+|HCV\+|PLHA))*\)/gi;
function viralTag(c) {
  const pos = (k, re) => re.test(String(latest(c, k)?.value || '').trim());
  const t = [];
  if (pos('hbsag', /^(pos|reac|\+)/i)) t.push('HBsAg+');
  if (pos('hcv', /^(pos|reac|\+)/i)) t.push('HCV+');
  if (pos('hiv', /^(reac|pos|\+)/i)) t.push('PLHA');
  return t.length ? `(${t.join('/')})` : '';
}
// The diagnosis with the viral-marker bracket brought up to date ('' tag = bracket removed).
function diagnosisWithViral(c) {
  const base = String(c.diagnosis || '').replace(VIRAL_TAG_RE, '').trim();
  const tag = viralTag(c);
  return tag ? (base ? `${base} ${tag}` : tag) : base;
}

// ---- Monitoring charts ---------------------------------------------------
const P = (k) => ALL_PARAMS.find((p) => p.k === k);
const CHART_TEMPLATES = {
  rft: {
    title: 'RFT chart',
    why: 'CKD / AKI',
    match: /\b(ckd|aki|kidney|renal|nephro)/i,
    cols: [P('urea'), P('creat'), P('na'), P('k'), { k: 'uo', label: 'Urine output', unit: 'mL/24 h', range: '> 400' }, { k: 'note', label: 'Remarks', text: true }],
  },
  inflam: {
    title: 'ESR / CRP chart',
    why: 'Wound / infection',
    match: /\b(wound|compound|open (fracture|#)|infect|osteomyelitis|cellulitis|abscess|pus|debridement|sequestrectomy|ssi)/i,
    cols: [P('esr'), P('crp'), P('wbc'), { k: 'wound', label: 'Wound status', text: true }, { k: 'note', label: 'Remarks', text: true }],
  },
  dm: {
    title: 'Diabetic chart',
    why: 'Diabetes',
    match: /\b(dm|t1dm|t2dm|diabet|niddm|iddm)/i,
    cols: [
      { k: 'fbs', label: 'FBS', unit: 'mg/dL', range: '70 – 100' },
      { k: 'ppbs', label: 'PPBS', unit: 'mg/dL', range: '< 140' },
      P('rbs'),
      { k: 'ins_m', label: 'Insulin M', unit: 'U' },
      { k: 'ins_a', label: 'Insulin A', unit: 'U' },
      { k: 'ins_n', label: 'Insulin N', unit: 'U' },
      { k: 'ins_type', label: 'Insulin type', text: true },
      { k: 'note', label: 'Remarks', text: true },
    ],
  },
};
const chartCol = (col) => ({ k: col.k, label: col.label, unit: col.unit || '', range: col.range || '', ...(col.scale ? { scale: col.scale } : {}), ...(col.thou ? { thou: true, lakhBelow: col.lakhBelow } : {}), ...(col.text ? { text: true } : {}) });

// A chart's rows, plus investigation sets that carry any of its columns
// (so an RFT chart shows the RFTs entered under Investigations too).
function chartRows(c, ch) {
  const keys = (ch.cols || []).filter((x) => !x.text).map((x) => x.k);
  const own = listOf(ch.rows).map((r) => ({ ...r, src: 'chart' }));
  const inv = labSets(c).filter((s) => keys.some((k) => hasText(s.v?.[k]))).map((s) => ({ id: s.id, date: s.date || '', time: '', at: s.at || 0, v: s.v, src: 'inv' }));
  return [...own, ...inv].sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || '') || (a.at || 0) - (b.at || 0));
}

// ---- Routine monitoring asked for on rounds (and charted automatically):
// wound cases → ESR / qCRP once a week, on the unit's fixed day = 2 days after its admission day
// (admission days: I Mon, II Tue, III Wed, IV Thu, V Fri, VI Sat → ESR days Wed, Thu, Fri, Sat, Sun, Mon);
// diabetics → FBS / PPBS every 2 days. Sunday admissions rotate between units and don't move the ESR day.
const UNIT_ADM_DOW = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 }; // 0 = Sunday
const ESR_DOW = Object.fromEntries(Object.entries(UNIT_ADM_DOW).map(([u, d]) => [u, (d + 2) % 7]));
// Sunday admission rotation: Sunday 29 Nov 2026 is Unit V; then VI, I, II … one unit each Sunday.
const SUNDAY_ADM = { date: '2026-11-29', unit: 'V' };
function sundayAdmUnit(iso) {
  const weeks = Math.round((new Date(iso + 'T00:00:00') - new Date(SUNDAY_ADM.date + 'T00:00:00')) / (7 * 864e5));
  const ids = UNITS.map((u) => u.id);
  return ids[(((ids.indexOf(SUNDAY_ADM.unit) + weeks) % ids.length) + ids.length) % ids.length];
}
const DOW_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const isWoundCase = (c) => CHART_TEMPLATES.inflam.match.test(`${c.comorbid || ''} ${c.diagnosis || ''} ${c.plan || ''} ${c.procedureDone || ''}`)
  || Object.values(c.charts || {}).some((ch) => ch.type === 'inflam');
const isCKD = (c) => CHART_TEMPLATES.rft.match.test(`${c.comorbid || ''} ${c.diagnosis || ''}`)
  || Object.values(c.charts || {}).some((ch) => ch.type === 'rft');
// the latest blood transfusion marked done (a to-do like "BLOOD TRANSFUSION" / "TRANSFUSE 1 UNIT PRBC"), as a date
const TRANSFUSION_RE = /TRANSFUS|\bPRBC\b|PACKED (RED )?CELLS|WHOLE BLOOD|\bBT\b/i;
function lastTransfusion(c) {
  const at = Math.max(0, ...listOf(c.tasks).filter((t) => t.done && TRANSFUSION_RE.test(t.text || '')).map((t) => t.doneAt || t.at || 0));
  if (!at) return '';
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const isDiabetic = (c) => CHART_TEMPLATES.dm.match.test(`${c.comorbid || ''} ${c.diagnosis || ''}`)
  || Object.values(c.charts || {}).some((ch) => ch.type === 'dm');
// the last date any of these values was entered (charts or investigation sets)
function lastValueDate(c, keys) {
  let last = '';
  const look = (date, v) => { if (date && keys.some((k) => hasText(v?.[k])) && date > last) last = date; };
  Object.values(c.charts || {}).forEach((ch) => listOf(ch.rows).forEach((r) => look(r.date, r.v)));
  labSets(c).forEach((s) => look(s.date, s.v));
  return last;
}
// What rounds should ask for today: [{ k: 'inflam' | 'dm', title, why, keys, last }]
function monitorDue(c, unitId, today = todayISO()) {
  const out = [];
  {
    // ESR / qCRP every 3 days: compound / wound cases, and any case that already has an ESR or qCRP (owner, 2 Jan 2027)
    const last = lastValueDate(c, ['esr', 'crp']);
    if (isWoundCase(c) || last) {
      const d2 = !!c.doa && Math.round((new Date(today + 'T00:00:00') - new Date(c.doa + 'T00:00:00')) / 864e5) === 2; // day 2 from admission
      const gap = last ? Math.round((new Date(today + 'T00:00:00') - new Date(last + 'T00:00:00')) / 864e5) : null;
      if (last !== today && (gap >= 3 || (!last && (d2 || (daysSince(c.doa) ?? 0) >= 2)))) {
        out.push({ k: 'inflam', title: 'ESR / qCRP', keys: [['esr', 'ESR'], ['crp', 'qCRP']], last,
          why: last ? `every 3 days — last ${fmtDate(last)}` : d2 ? `day 2 from admission (DOA ${fmtDate(c.doa)})` : 'not done yet' });
      }
    }
  }
  if (isCKD(c)) {
    const last = lastValueDate(c, ['urea', 'creat']);
    if (last !== today && (!last || daysSince(last) >= 2)) {
      out.push({ k: 'rft', title: 'RFT', keys: [['urea', 'Urea'], ['creat', 'Creat'], ['na', 'Na'], ['k', 'K']], last,
        why: last ? `CKD — every 2 days — last ${fmtDate(last)}` : 'CKD — every 2 days — not done yet' });
    }
  }
  {
    // blood transfusion done → repeat CBC the next day (asked until a CBC dated after the transfusion is in; for a week)
    const bt = lastTransfusion(c);
    const since = bt ? daysSince(bt) : null;
    if (bt && since >= 1 && since <= 7 && !(lastValueDate(c, ['hb']) > bt)) {
      out.push({ k: 'cbc', title: 'Repeat CBC', keys: [['hb', 'Hb'], ['wbc', 'WBC'], ['plt', 'PLT']], last: '',
        why: `after blood transfusion on ${fmtDate(bt)}` });
    }
  }
  if (isDiabetic(c)) {
    const last = lastValueDate(c, ['fbs', 'ppbs']);
    if (last !== today && (!last || daysSince(last) >= 2)) {
      out.push({ k: 'dm', title: 'FBS / PPBS', keys: [['fbs', 'FBS'], ['ppbs', 'PPBS']], last,
        why: last ? `every 2 days — last ${fmtDate(last)}` : 'every 2 days — not done yet' });
    }
  }
  return out;
}

// ESR / qCRP that falls due TOMORROW (not already due today) — so the sample can be taken first thing next morning
function dueTomorrow(c, unitId) {
  if (monitorDue(c, unitId).some((d) => d.k === 'inflam')) return null;
  return monitorDue(c, unitId, todayISO(1)).find((d) => d.k === 'inflam') || null;
}

function suggestedCharts(c) {
  const have = new Set(Object.values(c.charts || {}).map((ch) => ch.type));
  return Object.entries(CHART_TEMPLATES).filter(([t, tpl]) => !have.has(t) && tpl.match.test(`${c.comorbid || ''} ${c.diagnosis || ''} ${c.plan || ''}`)).map(([t]) => t);
}

function readiness(c) {
  let total = 0;
  let done = 0;
  const tick = (ok) => { total++; if (ok) done++; };
  for (const g of LAB_GROUPS) if (!g.optional) g.params.forEach((p) => tick(latest(c, p.k)));
  customParams(c).forEach((p) => tick(latest(c, p.k)));
  WORKUP.filter((w) => workNeeded(c, w)).forEach((w) => tick(workDone(c, w)));
  tick(hasPreopXray(c));
  listOf(c.opinions).forEach((o) => tick(hasText(o.note)));
  return { done, total, ready: total > 0 && done === total };
}

function ageSex(c) {
  return [c.age, c.sex].filter(Boolean).join('/');
}

// Older saves stored labs as inv.cbc.hb etc.; fold them into one dated set.
function migrateCase(c) {
  // Earlier versions kept PAC as free text: map it onto the dropdown.
  const a = c.work?.anaes;
  if (hasText(a) && !PAC_OPTIONS.includes(a)) {
    const fit = /\b(fit|assessed|asa)\b/i.test(a) && !/\b(unfit|not|pending|provision)/i.test(a);
    c.work.anaes = fit ? 'Assessed' : 'Not assessed';
    if (!fit && !hasText(c.work.anaesPending)) c.work.anaesPending = a;
  }
  if (!c.inv || c.labs) return c;
  const map = { cbc: { hb: 'hb', wbc: 'wbc', plt: 'plt' }, rft: { u: 'urea', c: 'creat', na: 'na', k: 'k' }, lft: { tbili: 'tbili', sgot: 'sgot', sgpt: 'sgpt' }, esr: { v: 'esr' }, crp: { v: 'crp' } };
  const v = {};
  for (const [g, fields] of Object.entries(map)) for (const [f, k] of Object.entries(fields)) if (hasText(c.inv[g]?.[f])) v[k] = c.inv[g][f];
  if (Object.keys(v).length) c.labs = { m0: { date: c.doa || '', at: c.createdAt || 0, v } };
  c.work ||= {};
  for (const k of ['ecg', 'echo', 'anaes']) if (hasText(c.inv[k]?.note) && !hasText(c.work[k])) c.work[k] = c.inv[k].note;
  if (hasText(c.inv.pus?.note) && !c.pus) c.pus = { organism: c.inv.pus.note };
  delete c.inv;
  return c;
}

// ---- Level of surgery (Weighted Orthopaedic Procedure List) -------------

const LEVEL_INFO = {
  IV: { title: 'High complexity / super-specialty', weight: 2.0 },
  III: { title: 'Major procedures', weight: 1.5 },
  II: { title: 'Intermediate procedures', weight: 1.0 },
  I: { title: 'Minor / day-care procedures', weight: 0.5 },
};

// [level, category, procedure, match words]
const SEED_LEVELS = [
  ['IV', 'Arthroplasty', 'Revision total hip / knee arthroplasty', 'revision thr, revision tkr, revision tha, revision tka, revision arthroplasty'],
  ['IV', 'Arthroplasty', 'Complex primary arthroplasty with bone grafting / augments', 'augment, augments, complex primary'],
  ['IV', 'Spine', 'Pedicle screw fixation', 'pedicle screw, pedicle screws, psf'],
  ['IV', 'Spine', 'TLIF / PLIF', 'tlif, plif'],
  ['IV', 'Spine', 'Scoliosis correction', 'scoliosis'],
  ['IV', 'Spine', 'Spinal decompression with instrumentation', 'decompression with instrumentation, decompression and fixation, decompression and instrumentation'],
  ['IV', 'Trauma', 'Pelvic fracture fixation', 'pelvic fracture, pelvic fixation, pelvic ring, si screw, symphysis plating'],
  ['IV', 'Trauma', 'Acetabular fracture fixation', 'acetabulum, acetabular fracture, acetabular fixation'],
  ['IV', 'Trauma', 'Neglected / malunited intra-articular fractures', 'neglected, malunited, malunion'],
  ['IV', 'Oncology', 'Limb salvage surgery (megaprosthesis)', 'megaprosthesis, limb salvage'],
  ['IV', 'Oncology', 'Resection of bone tumours', 'tumour resection, tumor resection, wide resection, en bloc resection'],
  ['IV', 'Microvascular', 'Free tissue transfer / microvascular flaps', 'free flap, free fibula, microvascular, free tissue transfer'],
  ['III', 'Joint replacement', 'Primary total knee arthroplasty (TKA)', 'tkr, tka, total knee'],
  ['III', 'Joint replacement', 'Total hip arthroplasty (THA)', 'thr, tha, total hip'],
  ['III', 'Sports medicine', 'Multi-ligament knee reconstruction (ACL + PCL/MCL)', 'multiligament, multi-ligament, multi ligament, pcl, mcl reconstruction'],
  ['III', 'Sports medicine', 'Shoulder arthroscopy (Bankart / rotator cuff repair)', 'bankart, rotator cuff, cuff repair, shoulder arthroscopy'],
  ['III', 'Trauma', 'Proximal femoral nailing (PFN)', 'pfn, pfna, proximal femoral nail, proximal femoral nailing'],
  ['III', 'Trauma', 'Hemiarthroplasty', 'hemiarthroplasty, bipolar, austin moore'],
  ['III', 'Trauma', 'Complex distal radius / pilon fractures', 'pilon, complex distal radius, intra-articular distal radius'],
  ['III', 'Trauma', 'Arthrodesis', 'arthrodesis'],
  ['III', 'Trauma', 'Hip, knee, shoulder disarticulation', 'disarticulation'],
  ['III', 'Pediatric', 'Corrective osteotomies for deformities (CTEV, DDH)', 'ctev, ddh, corrective osteotomy'],
  ['III', 'Pediatric', 'Pelvic osteotomies', 'pelvic osteotomy, salter, pemberton, dega'],
  ['III', 'Infection', 'Ilizarov ring fixator for non-union / bone transport', 'ilizarov, ring fixator, bone transport'],
  ['II', 'Basic trauma', 'Intramedullary nailing of femur / tibia / humerus', 'iln, ilin, interlocking nail, interlocking nailing, intramedullary nail, intramedullary nailing, im nail, im nailing, nailing'],
  ['II', 'Basic trauma', 'Plating of long bones', 'plating, lcp, dcp, lc-dcp, locking plate, mipo, plate osteosynthesis'],
  ['II', 'Arthroscopy', 'Diagnostic arthroscopy', 'diagnostic arthroscopy, arthroscopy'],
  ['II', 'Arthroscopy', 'Simple meniscectomy', 'meniscectomy'],
  ['II', 'Hand / foot', 'Tendon repairs', 'tendon repair, flexor tendon, extensor tendon, tendo achilles repair, ta repair'],
  ['II', 'Hand / foot', 'Triple arthrodesis', 'triple arthrodesis'],
  ['II', 'Hand / foot', 'Hallux valgus correction', 'hallux valgus, bunion'],
  ['II', 'General', 'Sequestrectomy for chronic osteomyelitis', 'sequestrectomy, saucerisation, saucerization'],
  ['II', 'General', 'Dynamic hip screw (DHS) fixation', 'dhs, dynamic hip screw'],
  ['II', 'General', 'External fixation', 'external fixator, external fixation, ex-fix, exfix, spanning fixator'],
  ['I', 'Trauma', 'K-wiring of small bones', 'k wire, k-wire, kwire, k wiring, k-wiring, crpp'],
  ['I', 'Trauma', 'Closed reduction and internal fixation (CRIF)', 'crif'],
  ['I', 'General', 'Implant removal', 'implant removal, implant exit, hardware removal'],
  ['I', 'General', 'Debridement of open fractures', 'debridement, wound debridement'],
  ['I', 'General', 'Biopsies', 'biopsy'],
  ['I', 'Soft tissue', 'Carpal tunnel release', 'carpal tunnel, ctr'],
  ['I', 'Soft tissue', 'Trigger finger', 'trigger finger, a1 pulley'],
  ['I', 'Soft tissue', 'Excision of lipoma / ganglion', 'lipoma, ganglion'],
].map(([level, category, name, kw], i) => ({
  id: 'wopl' + i,
  level,
  category,
  name,
  keywords: kw.split(',').map((x) => x.trim()).filter(Boolean),
}));

// Every match word found in the plan, as text spans. A match that sits inside
// a longer one is dropped ("arthrodesis" inside "triple arthrodesis").
function levelFor(plan, rules) {
  const hits = [];
  for (const r of Object.values(rules || {})) {
    for (const k of r.keywords || []) {
      if (!k) continue;
      const re = new RegExp(keywordRegex(k).source, 'gi');
      let m;
      while ((m = re.exec(plan || ''))) {
        const start = m.index + m[1].length;
        const end = m.index + m[0].length - m[2].length;
        hits.push({ r, start, end });
        re.lastIndex = Math.max(end, m.index + 1);
      }
    }
  }
  const kept = hits.filter((h) => !hits.some((o) => o !== h && o.start <= h.start && o.end >= h.end && o.end - o.start > h.end - h.start));
  const rules2 = [...new Set(kept.map((h) => h.r))];
  const best = rules2.reduce((a, r) => (LEVELS.indexOf(r.level) > LEVELS.indexOf(a?.level) ? r : a), null);
  return { level: best?.level || '', rule: best, matches: rules2 };
}

// ---- Implants used, read from operative notes -------------------------------
// Picks out phrases like "10MM X 250MM SHORT PFN", "6.2MM DEROTATION SCREW",
// "4.5MM 8 HOLE LCP" from free-text notes. The result is editable.
const IMPLANT_WORDS = 'tension band wiring|nails?|plates?|screws?|k-?wires?|wires?|bolts?|prosthes[ie]s|bipolar|austin moore|stems?|cups?|liners?|cages?|rods?|pins?|anchors?|endobuttons?|bone cement|fixators?|clamps?|washers?|lcp|dcp|lc-dcp|pfna?|dhs|dcs|iln|ilin|tens|philos|lrs|ex-?fix|staples?|tension band|tbw|interference screws?';
const IMPLANT_RE = new RegExp(
  `((?:\\d[\\d./]*\\s*(?:mm|cm|g|hole[sd]?)?\\s*(?:[x×*]\\s*\\d[\\d.]*\\s*(?:mm|cm)?\\s*)?)?(?:[a-z0-9.-]+\\s+){0,4}?(?:${IMPLANT_WORDS})(?:\\s+(?:${IMPLANT_WORDS}))?(?:\\s+(?:size|no\\.?|#)\\s*\\d[\\d.]*)?)\\b`, 'gi');
const IMPLANT_STOP = new Set(['with', 'and', 'using', 'used', 'fixed', 'fixation', 'inserted', 'insertion', 'was', 'were', 'is', 'a', 'an', 'the', 'by', 'of', 'over', 'into', 'then', 'distally', 'proximally', 'locked', 'locking-', 'placed', 'passed', 'applied', 'done', 'reduction', 'reduced', 'under', 'through', 'via', 'after', 'followed', 'secured', 'stabilised', 'stabilized', 'achieved', 'in', 'on', 'to', 'for', 'one', 'and/or']);
const NOT_IMPLANT = /\b(no|removed?|removal|broken|old|guide wires?|drill|wound closed|skin|sutures?)\b/i;

function extractImplants(notes) {
  const out = [];
  for (const clause of String(notes || '').split(/[\n;.](?!\d)|,\s*(?=[a-z]*\s*\d)|\band\b|\bwith\b/i)) {
    if (NOT_IMPLANT.test(clause)) continue;
    let m;
    IMPLANT_RE.lastIndex = 0;
    while ((m = IMPLANT_RE.exec(clause))) {
      const words = m[1].trim().split(/\s+/);
      while (words.length > 1 && IMPLANT_STOP.has(words[0].toLowerCase())) words.shift();
      const phrase = words.join(' ').toUpperCase().replace(/\s+([X×*])\s+/g, ' X ');
      // Keep phrases with a size, a named implant system, or a describing word
      // ("AO CLAMPS", "UNCEMENTED STEM"); drop a bare "PLATE".
      if (!/\d/.test(phrase) && words.length < 2 && !/\b(PFNA?|DHS|DCS|ILN|ILIN|TENS|PHILOS|LRS|LCP|DCP|BIPOLAR|TBW|ENDOBUTTONS?)\b/.test(phrase)) continue;
      if (!out.some((x) => x === phrase || x.includes(phrase))) {
        for (let i = out.length - 1; i >= 0; i--) if (phrase.includes(out[i])) out.splice(i, 1);
        out.push(phrase);
      }
    }
  }
  return out.join(', ');
}

// ---- Implant matching ---------------------------------------------------

function keywordRegex(k) {
  const e = k.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s*');
  return new RegExp(`(^|[^a-z0-9])${e}([^a-z0-9]|$)`, 'i');
}

// A rule matches when its procedure words (`keywords`, or else its name)
// appear in the plan, and — if it lists a `site` — that bone / region is in
// the plan or diagnosis. `exclude` words (in plan or diagnosis) veto it.
const kwHit = (list, text) => (list || []).some((k) => k && keywordRegex(k).test(text));
function matchImplants(plan, rules, diagnosis = '') {
  if (!plan) return [];
  const both = `${plan} ${diagnosis || ''}`;
  return Object.values(rules || {})
    .filter((r) => kwHit(r.keywords?.length ? r.keywords : [r.name], plan))
    .filter((r) => !r.site?.length || kwHit(r.site, both))
    .filter((r) => !kwHit(r.exclude, both))
    .sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || (a.name || '').localeCompare(b.name || ''));
}

function suggestFromPlan(plan, rules, diagnosis = '') {
  const m = matchImplants(plan, rules, diagnosis);
  // Join the matched lists, dropping repeated items (e.g. 8MM CERVICAL SCREW in short and long PFN).
  const seen = new Set();
  const items = [];
  for (const r of m) {
    // Items are separated by ", "; sizes like 8,9,10 have no space and stay whole.
    for (const part of String(r.implants || '').split(/,\s+/)) {
      const t = part.trim();
      if (!t || t.toUpperCase() === 'NIL' || seen.has(t.toUpperCase())) continue;
      seen.add(t.toUpperCase());
      items.push(t);
    }
  }
  return { matches: m, implants: items.join(', ') };
}

// ---- Previous OT lists (OT_HISTORY, js/ot-history.js) ---------------------
// A new case is compared with every past case: procedure and bone must
// agree; side, spelling and filler words are ignored. The most similar
// (most recent on a tie) gives the implants, exactly as written then.
const OT_SYNONYMS = [
  [/#/g, ' FRACTURE '], [/\bCR\s*\/\s*ORIF\b|\bCR\s*\/\s*IF\b|\bCRIF\b|\bCRPP\b/g, ' CRIF '], [/\bOSTEOSYN\s*THESIS\b|\bOSSTEOSYNTHESIS\b|\bPLATEOSTEOSYNTHESIS\b/g, ' PLATE OSTEOSYNTHESIS '],
  [/\bINTRA\s*MEDULLARY\b|\bINTRAMEDULLARY\b|\bINTERLOCKING\b|\bILN\b|\bILIN\b|\bIMIL\b|\bIM\b/g, ' IMIL '], [/\bNAILING\b|\bNAILS?\b/g, ' NAIL '],
  [/\bPLATING\b|\bPLATES\b/g, ' PLATE '], [/\bK[-\s]?WIRES?\b|\bK[-\s]?WIRING\b|\bKWIRES?\b/g, ' KWIRE '], [/\bHEMI\s*ARTHROPLASTY\b|\bBIPOLAR\b|\bAUSTIN[-\s]*MOORE\b|\bAMP\b/g, ' HEMIARTHROPLASTY '],
  [/\bNOF\b/g, ' NECK FEMUR '], [/\bIT\b|\bINTER\s*TROCHANTERIC\b|\bINTERTROCHANTER\b/g, ' INTERTROCHANTERIC '], [/\bSUB\s*TROCHANTERIC\b|\bSUBTROCHANTER\b/g, ' SUBTROCHANTERIC '],
  [/\bBB\b|\bBOTH\s*BONES?\b/g, ' BOTHBONE '], [/\bEX[-\s]?FIX\b|\bEXTERNAL\s*FIXATORS?\b|\bEXTERNAL\s*FIXATION\b/g, ' EXFIX '], [/\bTENSION\s*BAND\s*WIRING\b|\bTBW\b/g, ' TBW '],
  [/\bCANCELLOUS\s*SCREWS?\b|\bCC\s*SCREWS?\b|\bCCS\b/g, ' CCSCREW '], [/\bSUPRA\s*CONDYLAR\b|\bSUPRACONYLAR\b/g, ' SUPRACONDYLAR '], [/\bCALCANEUS\b|\bCALCANEAL\b/g, ' CALCANEUM '],
  [/\bMALLEOL\w*\b|\bBIMALLEOLAR\b|\bTRIMALLEOLAR\b/g, ' MALLEOLUS '], [/\bVERTEBRA\w*\b|\b[CDTL]\d{1,2}\b/g, ' SPINE '],
];
const OT_STOP = new Set(['LEFT', 'RIGHT', 'LT', 'RT', 'BILATERAL', 'WITH', 'AND', 'OF', 'THE', 'FOR', 'TO', 'A', 'AN', 'IN', 'ON', 'AT', 'UNDER', 'CLOSED', 'SIMPLE', 'TYPE', 'FRACTURE', 'FRACTURES', 'SIDE', 'HIP', 'JOINT', 'REGION', 'MIDDLE', 'MID', 'THIRD', '3RD', 'PROXIMAL', 'DISTAL', 'SHAFT', 'ORIF', 'CRIF', 'OPEN', 'REDUCTION', 'INTERNAL', 'FIXATION', 'OSTEOSYNTHESIS']);
// Words that decide the implants: if the new case has one, the past case must too.
const OT_KEY = ['PFN', 'PFNA', 'SHORT', 'LONG', 'DHS', 'DCS', 'IMIL', 'RETROGRADE', 'TENS', 'PLATE', 'KWIRE', 'CCSCREW', 'HEMIARTHROPLASTY', 'THR', 'TKR', 'EXFIX', 'LRS', 'ILIZAROV', 'TBW', 'PEDICLE', 'SPINE', 'EXIT', 'REMOVAL', 'ARTHROSCOPIC', 'ARTHROSCOPY', 'ACL', 'BIOPSY', 'DEBRIDEMENT', 'SSG', 'AMPUTATION', 'CERCLAGE', 'BONE', 'GRAFT', 'GRAFTING', 'HYBRID', 'RING', 'ACDF', 'ANTERIOR', 'POSTERIOR', 'REVISION', 'INJECTION', 'RECON', 'ACETABULUM', 'FEMORAL', 'GUIDED', 'ULTRASOUNDED', 'ULTRASOUND'];
const OT_BONES = ['FEMUR', 'TIBIA', 'FIBULA', 'HUMERUS', 'RADIUS', 'ULNA', 'FOREARM', 'CLAVICLE', 'MALLEOLUS', 'ANKLE', 'PATELLA', 'OLECRANON', 'CALCANEUM', 'SPINE', 'ACETABULUM', 'PELVIS', 'SCAPULA', 'METACARPAL', 'METATARSAL', 'PHALANX', 'NECK', 'INTERTROCHANTERIC', 'SUBTROCHANTERIC', 'SUPRACONDYLAR', 'LEG', 'WRIST', 'ELBOW', 'KNEE', 'SHOULDER', 'BOTHBONE'];

function otTokens(text) {
  let t = ` ${String(text || '').toUpperCase()} `;
  for (const [re, to] of OT_SYNONYMS) t = t.replace(re, to);
  return new Set(t.replace(/[^A-Z0-9]+/g, ' ').split(' ').filter((w) => w && w.length > 1 && !OT_STOP.has(w) && !/^\d+$/.test(w)));
}
const dice = (a, b) => {
  if (!a.size || !b.size) return 0;
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return (2 * n) / (a.size + b.size);
};
let otIndex = null;
function otIndexed() {
  otIndex ||= (typeof OT_HISTORY === 'undefined' ? [] : OT_HISTORY).filter((r) => r.implants).map((r) => {
    const plan = otTokens(r.plan);
    const all = new Set([...plan, ...otTokens(r.dx)]);
    return { r, plan, dx: otTokens(r.dx), all };
  });
  return otIndex;
}

// → { entry, score } or null
function matchOtHistory(plan, diagnosis, skip) {
  const qp = otTokens(plan);
  const qd = otTokens(diagnosis);
  const qa = new Set([...qp, ...qd]);
  if (!qp.size) return null;
  const keys = OT_KEY.filter((k) => qp.has(k));
  const bones = OT_BONES.filter((k) => qa.has(k));
  const scored = [];
  for (const it of otIndexed()) {
    if (it.r === skip) continue;
    if (keys.some((k) => !it.plan.has(k) && !it.dx.has(k))) continue; // different procedure
    if (bones.length && !bones.some((k) => it.all.has(k))) continue; // different bone
    // A past case with extra procedures the new one doesn't mention ("implant
    // exit WITH EXTERNAL FIXATOR") is a weaker match.
    const extra = OT_KEY.filter((k) => it.plan.has(k) && !qp.has(k)).length;
    const score = (0.65 * dice(qp, it.plan) + 0.35 * dice(qd, it.dx)) * 0.8 ** extra;
    scored.push({ entry: it.r, score });
  }
  if (!scored.length) return null;
  const top = Math.max(...scored.map((x) => x.score));
  if (top < 0.45) return null;
  // Near-ties (within 0.05) go to the most recent OT list.
  return scored.filter((x) => x.score >= top - 0.05).sort((a, b) => b.entry.date.localeCompare(a.entry.date) || b.score - a.score)[0];
}

// Implants for a plan: previous OT lists first, then the reference list.
// The unit's current wording for implants that older lists wrote differently.
const IMPLANT_NOW = [[/\b5\s*-\s*11 HOLED ASIAN DCP\b/gi, '5-10 HOLED ASIAN DCP']];
const implantNow = (t) => IMPLANT_NOW.reduce((x, [re, to]) => x.replace(re, to), String(t || ''));
function suggestImplantsFor(plan, diagnosis, rules) {
  const h = matchOtHistory(plan, diagnosis);
  if (h) return { implants: implantNow(h.entry.implants), source: 'history', entry: h.entry, score: h.score };
  const r = suggestFromPlan(plan, rules, diagnosis);
  return r.implants ? { implants: implantNow(r.implants), source: 'list', matches: r.matches } : { implants: '', source: '' };
}

const UNIT_IMPLANTS_REMOVED = ['ot2_15', 'ot2_20', 'ot2_23']; // femur shaft plating, cancellous screws, SS grafting
const UNIT_IMPLANTS_VERSION = 'ot2b';

// Standard plans, filled from the diagnosis until the plan is typed.
function defaultPlanFor(diagnosis) {
  const d = String(diagnosis || '').toUpperCase();
  const side = /\b(LEFT|LT)\b/.test(d) ? ' LEFT' : /\b(RIGHT|RT)\b/.test(d) ? ' RIGHT' : '';
  if (/SUB\s*TROCHANTER/.test(d)) return 'CR/ORIF WITH LONG PFN' + side;
  if (/INTER\s*TROCHANTER|PER\s*TROCHANTER|\bIT\b/.test(d)) return 'CR/ORIF WITH SHORT PFN' + side;
  if (/NECK\s+OF\s+(THE\s+)?FEMUR|FEMORAL\s+NECK|\bNOF\b|NECK\s+FEMUR/.test(d)) return 'HEMIARTHROPLASTY HIP' + side;
  return '';
}

// The unit's implant list (from OT_LIST_2_1.docx). Loaded once into the
// implant database; everything stays editable in Settings.
const PLATE_WORDS = ['plate', 'plating', 'plates', 'osteosynthesis', 'plateosteosynthesis', 'ossteosynthesis'];
const NAIL_WORDS = ['imil', 'iln', 'ilin', 'interlocking', 'nailing', 'nail'];
const UNIT_IMPLANTS = [
  ['Plating — radius / ulna (forearm, Galeazzi)', { keywords: PLATE_WORDS, site: ['radius', 'ulna', 'forearm', 'galeazzi', 'monteggia', 'bbfa', 'bb forearm'], exclude: ['distal radius', 'barton', 'radial head', 'giant cell tumor', 'gct'] }, '6-10 HOLED ASIAN DCP, 3.5MM CORTICAL SCREWS (10-30)'],
  ['Plating — humerus shaft', { keywords: PLATE_WORDS, site: ['shaft of humerus', 'humerus shaft', 'humeral shaft', 'shaft humerus'] }, '6-10 HOLED NARROW DCP, 8-10 HOLED NARROW LCP, 4.5MM CORTICAL SCREWS, 5MM LOCKING SCREWS'],
  ['Plating — clavicle', { keywords: PLATE_WORDS, site: ['clavicle'] }, '6-10 HOLED CLAVICULAR PLATE / RECON PLATE, 3.5MM CORTICAL SCREWS'],
  ['Volar Barton / distal radius', { keywords: [...PLATE_WORDS, 'k wire', 'k-wire', 'kwire'], site: ['barton', 'distal radius'] }, '2-3MM K WIRES, 3-5 HOLED ELLIS PLATE, 3.5MM CORTICAL SCREWS'],
  ['K-wire stabilisation (supracondylar humerus)', { keywords: ['k wire', 'k-wire', 'kwire', 'k wiring', 'crpp'], exclude: ['barton', 'distal radius', 'calcaneum', 'calcaneus'] }, '1.5 / 2.5MM K WIRES'],
  ['TENS nailing', { keywords: ['tens', 'tens nailing', 'elastic nail'] }, '2-3.5MM TENS NAILS'],
  ['Arthroscopic procedures', { keywords: ['arthroscopic', 'arthroscopy'] }, 'ARTHROSCOPIC INSTRUMENTS'],
  ['ACL reconstruction', { keywords: ['acl', 'acl reconstruction', 'aclr'] }, 'INTERFERENTIAL SCREWS'],
  ['IMIL nailing — tibia', { keywords: NAIL_WORDS, site: ['tibia', 'tibial', 'leg'], exclude: ['tens', 'femur', 'femoral'] }, '8,9,10 * 320-360MM IMIL TIBIA NAIL, 4.9MM LOCKING BOLTS'],
  ['IMIL nailing — femur', { keywords: NAIL_WORDS, site: ['femur', 'femoral'], exclude: ['tens', 'pfn', 'intertrochanteric', 'subtrochanter', 'subtrochanteric', 'tibia', 'leg'] }, '8,9,10 * 360-440MM IMIL FEMUR NAIL, 4.5MM LOCKING SCREWS'],
  ['Short PFN', { keywords: ['short pfn'] }, '8,9,10 * 250MM SHORT PFN, 8MM CERVICAL SCREW, 6.2MM DEROTATION SCREW, 4.9MM LOCKING BOLTS'],
  ['Long PFN', { keywords: ['long pfn'] }, '8,9,10 * 380-440MM LONG PFN, 8MM CERVICAL SCREW, 6.2MM DEROTATION SCREW, 4.9MM LOCKING BOLTS'],
  ['PFN (length not stated)', { keywords: ['pfn', 'pfna'], exclude: ['short pfn', 'long pfn', 'short/long pfn'] }, '8,9,10 * 250MM SHORT PFN, 8MM CERVICAL SCREW, 6.2MM DEROTATION SCREW, 4.9MM LOCKING BOLTS'],
  ['DHS', { keywords: ['dhs', 'dynamic hip screw'] }, 'DHS SYSTEM, 4-10 HOLED DHS PLATE, RICHARD SCREWS'],
  ['Plating — distal femur (supracondylar)', { keywords: [...PLATE_WORDS, 'retrograde'], site: ['supracondylar femur', 'supraconylar femur', 'distal femur', 'supracondylar # femur', 'supracondylar'], exclude: ['humerus'] }, '8-12 HOLED DFLCP / NON LOCKING PLATE, 4.5MM CORTICAL SCREWS, 4.5MM LOCKING SCREWS, 6.5MM CANCELLOUS SCREWS'],
  ['Plating — femur shaft', { keywords: PLATE_WORDS, site: ['shaft of femur', 'femur shaft', 'femoral shaft', 'shaft femur'], exclude: ['supracondylar', 'distal femur'] }, '8 HOLED NARROW DCP, 4.5MM LOCKING SCREWS'],
  ['Plating — ankle / malleoli', { keywords: [...PLATE_WORDS, 'screw fixation'], site: ['bimalleolar', 'trimalleolar', 'malleolus', 'malleolar', 'ankle'] }, '6-10 HOLED 1/3RD TUBULAR PLATE, 3.5MM CORTICAL SCREWS, 4MM MALLEOLAR SCREWS, WASHER'],
  ['Plating — distal tibia', { keywords: PLATE_WORDS, site: ['tibia', 'leg', 'distal tibia'], exclude: ['malleolus', 'malleolar', 'ankle', 'plateau'] }, '6-10 HOLED DTLCP, LOCKING SCREWS, 4MM CORTICAL SCREWS (30-60), 6-10 HOLED 1/3RD TUBULAR PLATE, 3.5MM CORTICAL SCREWS'],
  ['Bone grafting', { keywords: ['bone grafting', 'bone graft'] }, 'BONE GRAFTING INSTRUMENTS'],
  ['Hemiarthroplasty', { keywords: ['hemiarthroplasty', 'bipolar', 'austin moore', 'austin-moore', 'amp'] }, '41-53 AUSTIN-MOORE / BIPOLAR PROSTHESIS'],
  ['Cancellous screw fixation', { keywords: ['cancellous screw', 'cancellous screws', 'cc screw', 'cc screws', 'ccs'] }, '6.5MM CANCELLOUS SCREW SYSTEM'],
  ['Plating — calcaneum', { keywords: PLATE_WORDS, site: ['calcaneum', 'calcaneus', 'calcaneal'] }, 'CALCANEUM PLATE, 2MM K WIRE, 4MM CANCELLOUS SCREWS (20-50MM)'],
  ['Radial head replacement', { keywords: ['radial head replacement', 'radial head arthroplasty'] }, 'RADIAL HEAD PROSTHESIS'],
  ['Split skin grafting', { keywords: ['ss grafting', 'ssg', 'split skin graft', 'split skin grafting', 'skin grafting'] }, 'HUMPY KNIFE & BLADE'],
  ['Amputation', { keywords: ['amputation'] }, 'GIGLI SAW, SOFT TISSUE INSTRUMENTS'],
  ['Biopsy / excision / curettage / implant exit', { keywords: ['biopsy', 'excision', 'curettage', 'implant exit', 'implant removal'] }, 'SOFT TISSUE INSTRUMENTS'],
].map(([name, m, implants], i) => ({ id: 'ot2_' + String(i).padStart(2, '0'), order: i, name, keywords: m.keywords || [], site: m.site || [], exclude: m.exclude || [], implants }))
  // Removed at the unit's request (ids kept stable for the rest).
  .filter((r) => !UNIT_IMPLANTS_REMOVED.includes(r.id));

const DISPOSITIONS = {
  discharge: { label: 'Discharge', title: '', status: 'discharged', course: 'PATIENT IS BEING DISCHARGED IN A STABLE CONDITION.' },
  dar: { label: 'Discharge at request', title: '', status: 'discharged', course: 'PATIENT DISCHARGED AT REQUEST.' },
  postop: { label: 'Transfer to Post-operative Ward', title: 'TRANSFER SUMMARY', status: 'postop', course: 'PATIENT IS BEING TRANSFERRED TO THE POST-OPERATIVE WARD FOR FURTHER MANAGEMENT.' },
  // quick: no discharge summary — one tap closes the case.
  ama: { label: 'AMA', title: 'DISCHARGED AGAINST MEDICAL ADVICE (AMA)', status: 'discharged', course: 'PATIENT LEFT AGAINST MEDICAL ADVICE. THE CONSEQUENCES WERE EXPLAINED TO THE PATIENT AND ATTENDERS.', quick: true },
  absconded: { label: 'Absconded', title: 'ABSCONDED', status: 'discharged', course: 'PATIENT ABSCONDED FROM THE WARD.', quick: true },
  expired: { label: 'Expired', title: 'EXPIRED', status: 'discharged', course: 'PATIENT EXPIRED.', quick: true },
};


// ---- Discharge helpers --------------------------------------------------

const TA_DAYS = ['ஞாயிற்றுக்கிழமை', 'திங்கட்கிழமை', 'செவ்வாய்க்கிழமை', 'புதன்கிழமை', 'வியாழக்கிழமை', 'வெள்ளிக்கிழமை', 'சனிக்கிழமை'];
const EN_DAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

// Common advice lines with the Tamil line printed for the patient.
const ADVICE_PHRASES = [
  ['CONTINUE ANALGESICS AND ANTIBIOTICS', 'வலி நிவாரண மருந்துகளையும் ஆன்டிபயாடிக் மருந்துகளையும் தொடர்ந்து எடுத்துக் கொள்ளவும்.'],
  ['CONTINUE POP', 'மாவுக்கட்டைத் தொடர்ந்து அணிந்து கொள்ளவும்; ஈரமாக்க வேண்டாம்.'],
  ['CONTINUE LIMB ELEVATION', 'அடிபட்ட கை / காலை உயர்த்தி வைப்பதைத் தொடரவும்.'],
  ['ALTERNATE DAY CLEANING AND DRESSING AT NEARBY GH OR PHC', 'ஒரு நாள் விட்டு ஒரு நாள் அருகிலுள்ள அரசு மருத்துவமனை அல்லது ஆரம்ப சுகாதார நிலையத்தில் காயத்தைச் சுத்தம் செய்து கட்டுப் போட்டுக் கொள்ளவும்.'],
  ['NON-WEIGHT BEARING WALK WITH WALKER SUPPORT', 'வாக்கர் உதவியுடன், அடிபட்ட காலில் எடை போடாமல் நடக்கவும்.'],
  ['CONTINUE ANALGESICS', 'வலி நிவாரண மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.'],
  ['CONTINUE CUFF & COLLAR', 'கட்டை தொடர்ந்து கட்டிக்கொள்ளவும்.'],
  ['ACTIVE TOE / FINGER MOVEMENTS', 'விரல்களை அடிக்கடி அசைத்துக் கொண்டே இருக்கவும்.'],
  ['KEEP WOUND DRY', 'காயத்தை ஈரமில்லாமல் சுத்தமாக வைக்கவும்.'],
  ['SUTURE REMOVAL ON POD 12', 'அறுவை சிகிச்சைக்குப் பின் 12-ஆம் நாள் தையல் பிரிக்க வரவும்.'],
  ['CONTINUE DIABETIC / ANTIHYPERTENSIVE MEDICATIONS', 'சர்க்கரை / இரத்த அழுத்த மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.'],
  ['REPORT IMMEDIATELY IF PAIN, SWELLING, NUMBNESS OR DISCOLOURATION', 'வலி, வீக்கம், மரத்துப்போதல் அல்லது நிறமாற்றம் இருந்தால் உடனே மருத்துவமனைக்கு வரவும்.'],
];

// Treatment given — quick-add drug lists.
// Standard treatment for every case.
const STANDARD_TREATMENT = ['IV FLUIDS', 'ANALGESICS'];
const DRUGS_ALL = [
  ...STANDARD_TREATMENT,
  'INJ. HEPARIN 5000 IU SC BD',
  'INJ. PARACETAMOL 1G IV BD',
  'INJ. RANITIDINE 50MG IV BD',
  'INJ. TRAMADOL 100MG IV BD',
];
const DRUGS_SPINE_PELVIS = [
  'INJ. DEXAMETHASONE 8MG IV BD',
  'INJ. DERIPHYLLINE 220MG IV BD',
  'NEB. SALBUTAMOL Q8H',
  'NEB. BUDESONIDE Q12H',
  'INCENTIVE SPIROMETRY',
  'CHEST PHYSIOTHERAPY',
  'ACTIVE AND PASSIVE MOBILISATION OF ALL FOUR LIMBS',
  'LOG ROLL Q2H',
  'ALPHA BED, BBB CARE',
];
const ANTIBIOTICS = [
  'INJ. PIPTAZ 4.5G IV TDS',
  'INJ. GENTAMICIN 80MG IV BD',
  'INJ. CEFTRIAXONE 1G IV BD',
  'INJ. MEROPENEM 1G IV BD',
  'INJ. CEFOPERAZONE SULBACTAM 1.5G IV BD',
  'INJ. CLINDAMYCIN 600MG IV BD',
  'INJ. AMIKACIN 500MG IV OD',
  'INJ. VANCOMYCIN 1G IV BD',
  'T. SEPTRAN 2 BD',
  'C. DOXY BD',
  'T. CEFIXIME BD',
  'C. CEPHALEXIN BD',
  'T. PENICILLIN BD',
];
const PELVIS_RE = /\b(pelvi[sc]|acetabul\w*|sacr\w*|ilium|iliac|pubic|pubis|rami|ramus|ischi\w*|coccy\w*|symphysis|si joint|open book|vertical shear|apc\s*(i{1,3}|[1-3])|lc\s*(i{1,3}|[1-3]))\b/i;
const isSpinePelvis = (c) => /\b(spine|spinal|vertebra|vertebral|cervical spine|dorsal|lumbar|thoracolumbar|[CDTL]\d{1,2}\b)/i.test(`${c.diagnosis || ''} ${c.plan || ''}`) || PELVIS_RE.test(`${c.diagnosis || ''} ${c.plan || ''}`);
// Bed-sore risk (owner, 20 Dec 2026): spine fractures / injuries (and paraplegia / quadriplegia) and pelvic / acetabular fractures only —
// not neck of femur or trochanteric fractures, not elective spine (PIVD, canal stenosis).
const BEDSORE_SITES = ['SACRUM', 'RIGHT HEEL', 'LEFT HEEL', 'RIGHT TROCHANTER', 'LEFT TROCHANTER', 'SCAPULAE', 'OCCIPUT', 'OTHER'];
const bedsoreRisk = (c) => {
  const t = `${c.diagnosis || ''} ${c.plan || ''}`;
  if (PELVIS_RE.test(t)) return true;
  return isSpinePelvis(c) && /FRACTURE|#|BURST|WEDGE|COMPRESSION|DISLOCATION|INJURY|TRAUMA|CORD|PARAPLEGI|QUADRIPLEGI|TETRAPLEGI|PARAPARESIS|QUADRIPARESIS|ODONTOID|HANGMAN|JEFFERSON|CHANCE/i.test(t);
};
// Today's check is kept per day: c.bedsore.bs_20261118 = { status: 'none' | 'present', sites, grade, by, at }
const bedsoreKey = (iso = todayISO()) => 'bs_' + iso.replace(/-/g, '');
const isCompound = (c) => /\b(compound|open (fracture|#)|gustilo|grade\s*(i{1,3}|[1-3])[abc]?\b)/i.test(c.diagnosis || '');

// ---- Condition on discharge + discharge advice, written from the diagnosis ----------------------
// Each injured part (limb / spine / pelvis) → its usual immobilisation and the local examination.
// Tamil: how the "continue …" line is printed for the patient.
const POP_TA = 'மாவுக்கட்டைத் தொடர்ந்து அணிந்து கொள்ளவும்; ஈரமாக்க வேண்டாம்.';
const DC_SPLINTS = {
  'BELOW ELBOW SLAB': POP_TA,
  'VOLAR BELOW ELBOW SLAB': POP_TA,
  'ABOVE ELBOW SLAB': POP_TA,
  'U-SLAB': POP_TA,
  'BODY ARM BANDAGE': 'உடலோடு சேர்த்துக் கட்டிய கைக்கட்டைத் தொடர்ந்து அணிந்து கொள்ளவும்.',
  'CUFF AND COLLAR WITH FIGURE OF 8 BANDAGE': 'கை தொங்கு கட்டையும் (கஃப் அண்ட் காலர்) 8 வடிவத் தோள்பட்டைக் கட்டையும் தொடர்ந்து அணிந்து கொள்ளவும்.',
  'CUFF AND COLLAR WITH JONES STRAPPING': 'கை தொங்கு கட்டையும் (கஃப் அண்ட் காலர்) ஜோன்ஸ் கட்டையும் தொடர்ந்து அணிந்து கொள்ளவும்.',
  'CUFF AND COLLAR': 'கை தொங்கு கட்டைத் (கஃப் அண்ட் காலர்) தொடர்ந்து அணிந்து கொள்ளவும்.',
  'ABOVE KNEE SLAB': POP_TA,
  'BELOW KNEE SLAB': POP_TA,
  'TUBE SLAB': POP_TA,
  'PELVIC BINDER': 'இடுப்புக் கட்டைத் (பெல்விக் பைண்டர்) தொடர்ந்து அணிந்து கொள்ளவும்.',
  'PHILADELPHIA COLLAR': 'கழுத்துப் பட்டையைத் (பிலடெல்பியா காலர்) தொடர்ந்து அணிந்து கொள்ளவும்.',
  "TAYLOR'S BRACE": 'முதுகுப் பட்டையைத் (டெய்லர் பிரேஸ்) தொடர்ந்து அணிந்து கொள்ளவும்.',
  'LS BELT': 'இடுப்புப் பட்டையைத் (LS பெல்ட்) தொடர்ந்து அணிந்து கொள்ளவும்.',
  NONE: '',
};

// [test, part, limb, splint]; checked in order, the first match wins for each injured part.
const DC_RULES = [
  [/CERVICAL|\bC[1-7]\b/, 'spine', 'CERVICAL SPINE', 'PHILADELPHIA COLLAR'],
  [/\bL[3-5]\b|SACRUM|SACRAL|LUMBOSACRAL|\bS1\b/, 'spine', 'LUMBOSACRAL SPINE', 'LS BELT'],
  [/DORSAL|THORACIC|DORSOLUMBAR|THORACOLUMBAR|\b[DT]\d{1,2}\b|\bL[12]\b/, 'spine', 'DORSOLUMBAR SPINE', "TAYLOR'S BRACE"],
  [/LUMBAR|SPINE|SPINAL|VERTEBRA|PIVD|LISTHESIS|POTT/, 'spine', 'LUMBAR SPINE', 'LS BELT'],
  [/PELVI|ACETABUL|PUBIC|PUBIS|\bRAMI\b|\bRAMUS\b|ILIUM|ILIAC|ISCHI|COCCY|SACROILIAC|SI JOINT|SYMPHYSIS|OPEN BOOK|VERTICAL SHEAR|\bAPC\s*(I{1,3}|[1-3])\b|\bLC\s*(I{1,3}|[1-3])\b/, 'pelvis', 'PELVIS', 'PELVIC BINDER'],
  // hip fractures: AK slab unless fixed (then no immobilisation — see dcRegions)
  [/NECK (OF )?(THE )?FEMUR|FEMORAL NECK|\bNOF\b|INTER\s*TROCHANTER|PER\s*TROCHANTER|SUB\s*TROCHANTER|TROCHANTER|PROXIMAL FEMUR|\bHIP\b/, 'limb', 'LOWER LIMB', 'ABOVE KNEE SLAB', 'hip'],
  [/SHOULDER DISLOCATION|DISLOCATION (OF )?(THE )?(\w+ )?SHOULDER|PROXIMAL HUMERUS|SURGICAL NECK|NECK OF (THE )?HUMERUS|HUMERAL NECK|GREATER TUBEROSITY|ANATOMICAL NECK/, 'limb', 'UPPER LIMB', 'BODY ARM BANDAGE'],
  [/(LATERAL|DISTAL|OUTER) (THIRD |END |1\/3 )?(OF )?(THE )?CLAVICLE|CLAVICLE.*(LATERAL|DISTAL|OUTER)/, 'limb', 'UPPER LIMB', 'CUFF AND COLLAR WITH JONES STRAPPING'],
  [/CLAVICLE/, 'limb', 'UPPER LIMB', 'CUFF AND COLLAR WITH FIGURE OF 8 BANDAGE'],
  [/\bTOE\b|METATARSAL|LISFRANC|\bFOOT\b|TALUS|CALCAN|TARSAL|MALLEOL|ANKLE|PILON|PLAFOND/, 'limb', 'LOWER LIMB', 'BELOW KNEE SLAB'],
  [/PATELLA/, 'limb', 'LOWER LIMB', 'TUBE SLAB'],
  [/SUPRACONDYLAR (FRACTURE )?(OF )?(THE )?HUMERUS|INTERCONDYLAR (FRACTURE )?(OF )?(THE )?HUMERUS|DISTAL HUMERUS|CONDYLE.*HUMERUS|HUMERUS.*CONDYLE|OLECRANON|ELBOW|RADIAL HEAD|(HEAD|NECK) OF (THE )?RADIUS|MONTEGGIA|GALEAZZI|BOTH BONES? (OF )?(THE )?FOREARM|\bBBFA\b|FOREARM|SHAFT (OF )?(THE )?(RADIUS|ULNA)|\bULNA\b/, 'limb', 'UPPER LIMB', 'ABOVE ELBOW SLAB'],
  [/HUMERUS/, 'limb', 'UPPER LIMB', 'U-SLAB'],
  [/DISTAL (END )?(OF )?(THE )?RADIUS|COLLES|SMITH|BARTON|WRIST|SCAPHOID|CARPAL|METACARPAL|PHALAN|THUMB|FINGER|\bHAND\b|STYLOID/, 'limb', 'UPPER LIMB', 'BELOW ELBOW SLAB'],
  [/RADIUS/, 'limb', 'UPPER LIMB', 'ABOVE ELBOW SLAB'],
  // distal femur keeps the AK slab; a fixed femur shaft gets none (bed rest instead — see dcRegions)
  [/DISTAL FEMUR|SUPRACONDYLAR (FRACTURE )?(OF )?(THE )?FEMUR|INTERCONDYLAR (FRACTURE )?(OF )?(THE )?FEMUR|FEMORAL CONDYLE|CONDYLE (OF )?(THE )?FEMUR|HOFFA/, 'limb', 'LOWER LIMB', 'ABOVE KNEE SLAB'],
  [/FEMUR|FEMORAL/, 'limb', 'LOWER LIMB', 'ABOVE KNEE SLAB', 'femur'],
  [/FEMUR|FEMORAL|TROCHANTER|\bNOF\b|TIBIA|FIBULA|PLATEAU|KNEE|\bLEG\b|\bBBFL\b|\bHIP\b/, 'limb', 'LOWER LIMB', 'ABOVE KNEE SLAB'],
];
const DC_POWER_LEVELS = ['C5', 'C6', 'C7', 'C8', 'T1', 'L2', 'L3', 'L4', 'L5', 'S1'];

// Diagnosis → the injured parts, in order: [{ part, limb, side, splint }]
function dcRegions(c, d = {}) {
  const dx = String(c?.diagnosis || '').toUpperCase();
  const fixed = dcOperated(c || {}, d);
  // a joint replacement (TKR, THR, hemiarthroplasty) needs no slab afterwards
  const replaced = fixed && /\bTKR\b|TOTAL KNEE|\bTHR\b|TOTAL HIP|HEMIARTHROPLASTY|BIPOLAR|AUSTIN MOORE|THOMPSON/.test(String(`${d.procedure || ''} ${c?.procedureDone || ''} ${c?.plan || ''}`).toUpperCase());
  const sideIn = (t) => (/\b(BILATERAL|B\/L|BOTH SIDES?)\b/.test(t) ? 'BILATERAL' : /\b(LEFT|LT)\b/.test(t) ? 'LEFT' : /\b(RIGHT|RT)\b/.test(t) ? 'RIGHT' : '');
  const out = [];
  for (const seg of dx.split(/\bWITH\b|\+|;|,|\bALONG WITH\b|\bAND\b(?! (DISLOCATION|SUBLUXATION))/)) {
    const rule = DC_RULES.find(([re]) => re.test(seg));
    if (!rule) continue;
    const [, part, limb, usual, tag] = rule;
    const side = part === 'limb' ? sideIn(seg) || sideIn(dx) : '';
    if (out.some((r) => r.part === part && r.limb === limb && r.side === side)) continue; // one block per part and side
    // after fixation: femur shaft and pelvis / acetabulum → no slab or binder, bed rest instead
    const bed = fixed && (tag === 'femur' || part === 'pelvis');
    const none = (tag === 'hip' && fixed) || (replaced && part === 'limb' && limb === 'LOWER LIMB') || bed;
    out.push({ part, limb, side, splint: none ? 'NONE' : usual, hip: tag === 'hip', bed });
  }
  return out;
}

const dcPowerLine = (lvl, p = {}) => {
  const v = (x) => (String(x ?? '').trim() ? `${String(x).trim()}/5` : '-/5');
  return `${lvl.padEnd(6)}RT ${v(p[`pw_${lvl}R`])}    LT ${v(p[`pw_${lvl}L`])}`;
};
// Condition on discharge. splints: chosen immobilisation for each part (else the usual one);
// p: the typed power grades (pw_C5R …).
function dcConditionText(regions, splints = [], p = {}) {
  const L = ['PATIENT VITALS STABLE'];
  regions.forEach((r, i) => {
    const splint = splints[i] || r.splint;
    L.push('');
    if (r.part === 'spine') {
      L.push(`L/E OF ${r.limb}:`);
      if (splint && splint !== 'NONE') L.push(`${splint} IN SITU`);
      L.push('BULK: NORMAL', 'TONE: NORMAL', 'POWER:');
      DC_POWER_LEVELS.forEach((lvl) => L.push(dcPowerLine(lvl, p)));
    } else {
      L.push(`L/E OF ${r.part === 'pelvis' ? 'PELVIS' : `${r.side ? r.side + ' ' : ''}${r.limb}`}:`);
      if (splint && splint !== 'NONE') L.push(`${splint} IN SITU`);
      L.push('DISTAL PULSES PRESENT');
      L.push(r.limb === 'UPPER LIMB' ? 'ACTIVE FINGER MOVEMENTS PRESENT' : 'ACTIVE TOE MOVEMENTS PRESENT');
    }
  });
  if (!regions.length) L.push('', 'L/E OF', '', 'DISTAL PULSES PRESENT', 'ACTIVE FINGER / TOE MOVEMENTS PRESENT');
  return L.join('\n');
}

// A wound to look after: open fracture, wound / debridement / infection, or an operation (post-op wound).
const dcHasWound = (c) => isCompound(c) || /\b(WOUND|DEBRIDEMENT|INFECT\w*|ULCER|DEGLOVING|LACERAT\w*|ABSCESS|SEQUESTR\w*)\b/i.test(`${c.diagnosis || ''} ${c.plan || ''} ${c.procedureDone || ''}`);
const dcOperated = (c, d = {}) => !!(c.surgeryDate || d.dos || hasText(c.procedureDone) || hasText(c.opNotes));

// The usual advice: [[english, tamil], …]
function dcUsualAdvice(c, d = {}, splints = []) {
  const out = [['CONTINUE ANALGESICS', 'வலி நிவாரண மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.']];
  const wound = dcHasWound(c);
  if (wound) out.push(['CONTINUE ANTIBIOTICS', 'ஆன்டிபயாடிக் மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.']);
  if (wound || dcOperated(c, d)) out.push(['ALTERNATE DAY DRESSING AT NEARBY PHC OR GH', 'ஒரு நாள் விட்டு ஒரு நாள் அருகிலுள்ள அரசு மருத்துவமனை அல்லது ஆரம்ப சுகாதார நிலையத்தில் காயத்தைச் சுத்தம் செய்து கட்டுப் போட்டுக் கொள்ளவும்.']);
  const seen = new Set();
  dcRegions(c, d).forEach((r, i) => {
    const s = splints[i] || r.splint;
    if (!s || s === 'NONE' || seen.has(s)) return;
    seen.add(s);
    out.push([`CONTINUE ${s}`, DC_SPLINTS[s] || POP_TA]);
  });
  if (dcOperated(c, d)) dcPostopAdvice(c, d).forEach((a) => { if (!out.some((x) => x[0] === a[0])) out.push(a); });
  return out;
}

// Standard post-op mobilisation advice, by what was operated.
const DC_MOB = {
  fwbWalker: ['FULL WEIGHT BEARING WALK WITH WALKER SUPPORT', 'வாக்கர் உதவியுடன் முழு எடை போட்டு நடக்கவும்.'],
  nwbWalker: ['NON-WEIGHT BEARING WALK WITH WALKER SUPPORT', 'வாக்கர் உதவியுடன், அடிபட்ட காலில் எடை போடாமல் நடக்கவும்.'],
  hipPrec: ['HIP PRECAUTIONS: AVOID SQUATTING, CROSS-LEGGED SITTING AND LOW CHAIRS', 'குத்துக்கால் இட்டு அமர்வது, சம்மணம் போட்டு அமர்வது, தாழ்வான நாற்காலியில் அமர்வதைத் தவிர்க்கவும்.'],
  quads: ['STATIC QUADRICEPS, ANKLE PUMP AND ACTIVE TOE MOVEMENTS', 'தொடைத் தசை இறுக்கும் பயிற்சி, கணுக்கால் அசைவுப் பயிற்சி மற்றும் கால் விரல் அசைவுகளைச் செய்யவும்.'],
  kneeRom: ['KNEE RANGE OF MOTION AND QUADRICEPS STRENGTHENING EXERCISES', 'முழங்கால் மடக்கி நீட்டும் பயிற்சிகளையும் தொடைத் தசைப் பயிற்சிகளையும் செய்யவும்.'],
  elevate: ['LIMB ELEVATION', 'அறுவை சிகிச்சை செய்த கை / காலை உயர்த்தி வைக்கவும்.'],
  fingers: ['ACTIVE FINGER MOVEMENTS', 'விரல்களை அடிக்கடி அசைத்துக் கொண்டே இருக்கவும்.'],
  noLift: ['AVOID LIFTING WEIGHTS WITH THE OPERATED LIMB', 'அறுவை சிகிச்சை செய்த கையால் எடை தூக்க வேண்டாம்.'],
  pelvisNwb: ['NON-WEIGHT BEARING ON THE AFFECTED SIDE WITH WALKER SUPPORT', 'வாக்கர் உதவியுடன், அடிபட்ட பக்கக் காலில் எடை போடாமல் நடக்கவும்.'],
  bedRest: ['BED REST', 'படுக்கையில் முழு ஓய்வு எடுக்கவும்.'],
  spineMob: ['GRADUAL SITTING AND WALKING WITH BRACE AS ADVISED', 'கொடுக்கப்பட்ட பட்டையை அணிந்து, அறிவுறுத்தியபடி மெதுவாக அமர்ந்து நடக்கப் பழகவும்.'],
};
function dcPostopAdvice(c, d = {}) {
  const proc = String(`${d.procedure || ''} ${c.procedureDone || ''} ${c.plan || ''}`).toUpperCase();
  const regs = dcRegions(c, d);
  const out = [];
  const add = (k) => { if (!out.includes(DC_MOB[k])) out.push(DC_MOB[k]); };
  const arthroplasty = /HEMIARTHROPLASTY|BIPOLAR|AUSTIN MOORE|THOMPSON|\bTHR\b|TOTAL HIP/.test(proc);
  if (/\bTKR\b|TOTAL KNEE/.test(proc)) { add('fwbWalker'); add('kneeRom'); add('quads'); }
  if (regs.some((r) => r.hip) && arthroplasty) { add('fwbWalker'); add('hipPrec'); add('quads'); }
  const bed = regs.some((r) => r.bed); // fixed femur shaft or pelvis / acetabulum
  if (bed) { add('bedRest'); add('quads'); }
  if (!bed && regs.some((r) => r.part === 'limb' && r.limb === 'LOWER LIMB') && !arthroplasty && !/\bTKR\b|TOTAL KNEE/.test(proc)) { add('nwbWalker'); add('quads'); add('elevate'); }
  if (!bed && regs.some((r) => r.part === 'pelvis')) { add('pelvisNwb'); add('quads'); }
  if (regs.some((r) => r.part === 'limb' && r.limb === 'UPPER LIMB')) { add('fingers'); add('noLift'); add('elevate'); }
  if (regs.some((r) => r.part === 'spine')) add('spineMob');
  return out;
}

// Spine / pelvis advice set
const DC_SPINE_ADVICE = [
  ['LOG ROLL EVERY 2 HOURS', 'ஒவ்வொரு 2 மணி நேரத்திற்கும் ஒருமுறை உடலை ஒரே நேர்க்கோட்டில் வைத்து (லாக் ரோல்) பக்கவாட்டில் திருப்பவும்.'],
  ['ACTIVE AND PASSIVE MOBILISATION OF ALL FOUR LIMBS', 'நான்கு கை கால்களையும் தானாகவும் பிறர் உதவியுடனும் அசைத்துப் பயிற்சி செய்யவும்.'],
  ['INCENTIVE SPIROMETRY', 'ஸ்பைரோமீட்டர் கருவி மூலம் மூச்சுப் பயிற்சி செய்யவும்.'],
  ['CHEST PHYSIOTHERAPY', 'நெஞ்சுப் பிசியோதெரபி (மூச்சுப் பயிற்சிகள்) தொடர்ந்து செய்யவும்.'],
  ['BACK CARE TO PREVENT BED SORES', 'படுக்கைப் புண் வராமல் முதுகைச் சுத்தமாகவும் உலர்வாகவும் பராமரிக்கவும்.'],
];


// ---- Detailed discharge advice by type (buttons on the discharge summary; [english, tamil]) ----
// Written for Callus — the department should read the Tamil once before using it widely.
const ADV_DVT = ['COME IMMEDIATELY IF CALF PAIN, LEG SWELLING, BREATHLESSNESS OR CHEST PAIN', 'கெண்டைக்கால் வலி, கால் வீக்கம், மூச்சுத்திணறல் அல்லது நெஞ்சு வலி இருந்தால் உடனே மருத்துவமனைக்கு வரவும்.'];
const ADV_WOUND = ['COME IMMEDIATELY IF FEVER, WOUND REDNESS OR DISCHARGE FROM THE WOUND', 'காய்ச்சல், காயத்தில் சிவப்பு அல்லது காயத்திலிருந்து சீழ் / நீர் கசிவு இருந்தால் உடனே மருத்துவமனைக்கு வரவும்.'];
const DC_ADVICE_SETS = {
  upper: { label: 'Upper limb', lines: [
    ['KEEP THE ARM ELEVATED ON A PILLOW / IN AN ARM SLING', 'கையைத் தலையணை மேல் அல்லது தொட்டில் கட்டில் (Arm sling) உயர்த்தி வைக்கவும்.'],
    ['ACTIVE FINGER MOVEMENTS: MAKE A FIST AND OPEN 10 TIMES EVERY HOUR', 'ஒவ்வொரு மணி நேரமும் 10 முறை விரல்களை மடக்கி விரிக்கவும்.'],
    ['SHOULDER AND ELBOW MOVEMENTS AS ADVISED TO PREVENT STIFFNESS', 'மூட்டு இறுக்கம் வராமல் இருக்க, அறிவுறுத்தியபடி தோள்பட்டை மற்றும் முழங்கை அசைவுப் பயிற்சிகளைச் செய்யவும்.'],
    ['DO NOT LIFT WEIGHTS, PUSH OR PULL WITH THE OPERATED ARM FOR 6 WEEKS', 'அறுவை சிகிச்சை செய்த கையால் 6 வாரங்களுக்கு எடை தூக்கவோ, தள்ளவோ, இழுக்கவோ கூடாது.'],
    ['DO NOT REMOVE THE SLAB / SPLINT; KEEP IT DRY', 'கொடுக்கப்பட்ட மாவுக்கட்டை (Slab) நீங்களாகப் பிரிக்க வேண்டாம்; ஈரமாக்க வேண்டாம்.'],
    ['COME IMMEDIATELY IF THE FINGERS BECOME SWOLLEN, NUMB, BLUE / PALE OR CANNOT BE MOVED', 'விரல்கள் வீங்கினாலோ, மரத்துப் போனாலோ, நீலம் / வெளுப்பாக மாறினாலோ, அசைக்க முடியாவிட்டாலோ உடனே மருத்துவமனைக்கு வரவும்.'],
    ['AVOID DRIVING A TWO-WHEELER UNTIL THE DOCTOR ALLOWS', 'மருத்துவர் அனுமதிக்கும் வரை இரு சக்கர வாகனம் ஓட்ட வேண்டாம்.'],
  ] },
  lower: { label: 'Lower limb', lines: [
    ['NON-WEIGHT BEARING WALK WITH WALKER SUPPORT', 'வாக்கர் உதவியுடன், அடிபட்ட காலில் எடை போடாமல் நடக்கவும்.'],
    ['DO NOT PUT WEIGHT ON THE LEG UNTIL THE DOCTOR ADVISES AFTER AN X-RAY', 'எக்ஸ்ரே பார்த்து மருத்துவர் சொல்லும் வரை காலில் எடை போட வேண்டாம்.'],
    ['KEEP THE LEG ELEVATED ON 2 PILLOWS WHILE LYING', 'படுத்திருக்கும் போது காலை 2 தலையணைகள் மேல் உயர்த்தி வைக்கவும்.'],
    ['ANKLE PUMP EXERCISES 10 TIMES EVERY HOUR', 'ஒவ்வொரு மணி நேரமும் 10 முறை கணுக்காலை மேலும் கீழும் அசைக்கவும் (Ankle pump).'],
    ['STATIC QUADRICEPS EXERCISES 3 TIMES A DAY', 'தினமும் 3 முறை தொடைத் தசையை இறுக்கும் பயிற்சி (Static quadriceps) செய்யவும்.'],
    ['KNEE AND HIP BENDING EXERCISES AS ADVISED', 'அறிவுறுத்தியபடி முழங்கால், இடுப்பு மடக்கும் பயிற்சிகளைச் செய்யவும்.'],
    ['COME IMMEDIATELY IF THE TOES BECOME NUMB, BLUE OR CANNOT BE MOVED', 'கால் விரல்கள் மரத்துப் போனாலோ, நீலமாக மாறினாலோ, அசைக்க முடியாவிட்டாலோ உடனே மருத்துவமனைக்கு வரவும்.'],
    ADV_DVT,
    ['PREVENT FALLS: AVOID WET FLOORS, GO TO THE BATHROOM WITH SUPPORT', 'கீழே விழாமல் கவனமாக இருக்கவும்; ஈரமான தரையில் நடக்க வேண்டாம்; குளியலறைக்குத் துணையுடன் செல்லவும்.'],
  ] },
  spine: { label: 'Spine', lines: [
    ['WEAR THE BRACE / COLLAR WHENEVER SITTING OR WALKING', 'அமரும் போதும் நடக்கும் போதும் கொடுக்கப்பட்ட பட்டையை (Brace / Collar) அணியவும்.'],
    ['LOG ROLL WHILE TURNING IN BED; GET UP FROM THE SIDE', 'படுக்கையில் திரும்பும் போது உடலை ஒரே நேர்க்கோட்டில் வைத்துத் திரும்பவும்; பக்கவாட்டில் திரும்பி எழுந்திருக்கவும்.'],
    ['AVOID FORWARD BENDING, LIFTING WEIGHTS AND TWISTING FOR 3 MONTHS', '3 மாதங்களுக்கு முன்னோக்கிக் குனிவது, எடை தூக்குவது, இடுப்பை முறுக்குவது கூடாது.'],
    ['SIT ON A CHAIR, NOT ON THE FLOOR; USE A WESTERN TOILET', 'தரையில் அமராமல் நாற்காலியில் அமரவும்; வெஸ்டர்ன் கழிப்பறையைப் பயன்படுத்தவும்.'],
    ['ACTIVE AND PASSIVE MOBILISATION OF ALL FOUR LIMBS', 'நான்கு கை கால்களையும் தானாகவும் பிறர் உதவியுடனும் அசைத்துப் பயிற்சி செய்யவும்.'],
    ['INCENTIVE SPIROMETRY', 'ஸ்பைரோமீட்டர் கருவி மூலம் மூச்சுப் பயிற்சி செய்யவும்.'],
    ['BACK CARE TO PREVENT BED SORES', 'படுக்கைப் புண் வராமல் முதுகைச் சுத்தமாகவும் உலர்வாகவும் பராமரிக்கவும்.'],
    ['CHANGE POSITION EVERY 2 HOURS IF BEDRIDDEN', 'படுக்கையிலேயே இருந்தால் ஒவ்வொரு 2 மணி நேரத்திற்கும் ஒருமுறை நிலையை மாற்றவும்.'],
    ['CATHETER CARE / BLADDER CARE AS TAUGHT', 'கற்றுக்கொடுத்தபடி சிறுநீர்க் குழாய் (Catheter) மற்றும் சிறுநீர்ப்பை பராமரிப்பைச் செய்யவும்.'],
    ['COME IMMEDIATELY IF NEW WEAKNESS, NUMBNESS, LOSS OF BLADDER / BOWEL CONTROL OR WOUND DISCHARGE', 'கை கால்களில் புதிதாகப் பலவீனம், மரத்துப்போதல், சிறுநீர் / மலம் கட்டுப்பாடு இழப்பு அல்லது காயத்தில் கசிவு இருந்தால் உடனே மருத்துவமனைக்கு வரவும்.'],
  ] },
  pelvis: { label: 'Pelvis / acetabulum', lines: [
    ['NON-WEIGHT BEARING ON THE AFFECTED SIDE WITH WALKER SUPPORT', 'வாக்கர் உதவியுடன், அடிபட்ட பக்கக் காலில் எடை போடாமல் நடக்கவும்.'],
    ['SIT UP ONLY AS MUCH AS THE DOCTOR ALLOWS; REST IN BED OTHERWISE', 'மருத்துவர் அனுமதித்த அளவு மட்டுமே எழுந்து அமரவும்; மற்ற நேரங்களில் படுக்கையில் ஓய்வு எடுக்கவும்.'],
    ['STATIC QUADRICEPS, ANKLE PUMP AND ACTIVE TOE MOVEMENTS', 'தொடைத் தசை இறுக்கும் பயிற்சி, கணுக்கால் அசைவுப் பயிற்சி மற்றும் கால் விரல் அசைவுப் பயிற்சிகளைச் செய்யவும்.'],
    ['AVOID SQUATTING AND CROSS-LEGGED SITTING FOR 3 MONTHS', '3 மாதங்களுக்குக் குத்துக்கால் இட்டு அமர்வதையும் சம்மணம் போட்டு அமர்வதையும் தவிர்க்கவும்.'],
    ['INCENTIVE SPIROMETRY', 'ஸ்பைரோமீட்டர் கருவி மூலம் மூச்சுப் பயிற்சி செய்யவும்.'],
    ['BACK CARE TO PREVENT BED SORES', 'படுக்கைப் புண் வராமல் முதுகைச் சுத்தமாகவும் உலர்வாகவும் பராமரிக்கவும்.'],
    ['COME IMMEDIATELY IF DIFFICULTY PASSING URINE OR BLOOD IN THE URINE', 'சிறுநீர் கழிப்பதில் சிரமம் அல்லது சிறுநீரில் இரத்தம் இருந்தால் உடனே மருத்துவமனைக்கு வரவும்.'],
    ADV_DVT,
  ] },
  arthroplasty: { label: 'Arthroplasty', lines: [
    ['FULL WEIGHT BEARING WALK WITH WALKER SUPPORT', 'வாக்கர் உதவியுடன் முழு எடை போட்டு நடக்கவும்.'],
    ['HIP PRECAUTIONS: AVOID SQUATTING, CROSS-LEGGED SITTING AND LOW CHAIRS', 'குத்துக்கால் இட்டு அமர்வது, சம்மணம் போட்டு அமர்வது, தாழ்வான நாற்காலியில் அமர்வது ஆகியவற்றைத் தவிர்க்கவும்.'],
    ['HIP: DO NOT CROSS THE LEGS; KEEP A PILLOW BETWEEN THE LEGS WHILE LYING', 'இடுப்பு: கால்களைக் குறுக்காக வைக்க வேண்டாம்; படுக்கும் போது இரு கால்களுக்கும் இடையே தலையணை வைக்கவும்.'],
    ['KNEE: BEND AND STRAIGHTEN THE KNEE AS TAUGHT; AIM FOR 90 DEGREES BY 2 WEEKS', 'முழங்கால்: கற்றுக்கொடுத்தபடி முழங்காலை மடக்கி நீட்டவும்; 2 வாரங்களில் 90 டிகிரி மடக்குவதே இலக்கு.'],
    ['STATIC QUADRICEPS, ANKLE PUMP AND ACTIVE TOE MOVEMENTS', 'தொடைத் தசை இறுக்கும் பயிற்சி, கணுக்கால் அசைவுப் பயிற்சி மற்றும் கால் விரல் அசைவுப் பயிற்சிகளைச் செய்யவும்.'],
    ['USE A RAISED WESTERN TOILET AND A HIGH CHAIR WITH ARMRESTS', 'உயரமான வெஸ்டர்ன் கழிப்பறையையும், கைப்பிடியுள்ள உயரமான நாற்காலியையும் பயன்படுத்தவும்.'],
    ['CONTINUE THE BLOOD THINNER AS PRESCRIBED', 'பரிந்துரைத்தபடி இரத்தம் உறையாமல் தடுக்கும் மருந்தைத் தொடர்ந்து எடுக்கவும்.'],
    ['TELL ANY DOCTOR / DENTIST ABOUT THE JOINT REPLACEMENT BEFORE ANY PROCEDURE', 'பல் சிகிச்சை உட்பட எந்த சிகிச்சைக்கும் முன், செயற்கை மூட்டு பொருத்தியிருப்பதை மருத்துவரிடம் தெரிவிக்கவும்.'],
    ['COME IMMEDIATELY IF FEVER, WOUND DISCHARGE, SUDDEN PAIN, LEG SHORTENING OR INABILITY TO WALK', 'காய்ச்சல், காயத்தில் கசிவு, திடீர் வலி, கால் சுருங்குதல் அல்லது நடக்க இயலாமை இருந்தால் உடனே மருத்துவமனைக்கு வரவும்.'],
    ADV_DVT,
  ] },
  arthroscopy: { label: 'Arthroscopy', lines: [
    ['WEAR THE KNEE BRACE / SHOULDER IMMOBILISER AS ADVISED', 'அறிவுறுத்தியபடி முழங்கால் பட்டை / தோள்பட்டை கட்டு (Brace) அணியவும்.'],
    ['ICE PACKS FOR 15-20 MINUTES, 3-4 TIMES A DAY (WRAPPED IN A CLOTH)', 'தினமும் 3–4 முறை, 15–20 நிமிடம் ஐஸ் ஒத்தடம் கொடுக்கவும் (தோலில் நேரடியாக வைக்காமல் துணியில் சுற்றி).'],
    ['WEIGHT BEARING AS ADVISED WITH WALKER / CRUTCHES', 'அறிவுறுத்தியபடி வாக்கர் / ஊன்றுகோல் உதவியுடன் எடை போட்டு நடக்கவும்.'],
    ['STATIC QUADRICEPS, ANKLE PUMP AND ACTIVE TOE MOVEMENTS', 'தொடைத் தசை இறுக்கும் பயிற்சி, கணுக்கால் அசைவுப் பயிற்சி மற்றும் கால் விரல் அசைவுப் பயிற்சிகளைச் செய்யவும்.'],
    ['PHYSIOTHERAPY AS PER THE REHABILITATION PROTOCOL; DO NOT MISS SESSIONS', 'மறுவாழ்வுத் திட்டப்படி இயன்முறை சிகிச்சையை (Physiotherapy) தவறாமல் செய்யவும்.'],
    ['NO SPORTS, RUNNING, SQUATTING OR TWISTING UNTIL CLEARED (USUALLY 6-9 MONTHS AFTER LIGAMENT RECONSTRUCTION)', 'மருத்துவர் அனுமதிக்கும் வரை (தசைநார் சீரமைப்புக்குப் பின் பொதுவாக 6–9 மாதங்கள்) விளையாட்டு, ஓட்டம், குத்துக்கால் இட்டு அமர்வது, முறுக்குவது கூடாது.'],
    ['COME IMMEDIATELY IF FEVER, INCREASING JOINT SWELLING / PAIN OR WOUND DISCHARGE', 'காய்ச்சல், அதிகரிக்கும் மூட்டு வீக்கம் / வலி அல்லது காயத்தில் கசிவு இருந்தால் உடனே மருத்துவமனைக்கு வரவும்.'],
    ADV_DVT,
  ] },
  paeds: { label: 'Paediatric', lines: [
    ['KEEP THE CAST CLEAN AND DRY; DO NOT PUT ANYTHING INSIDE IT', 'மாவுக்கட்டைச் சுத்தமாகவும் ஈரமில்லாமலும் வைக்கவும்; அதனுள் எதையும் நுழைக்க வேண்டாம்.'],
    ["KEEP THE CHILD'S LIMB ELEVATED ON A PILLOW", 'குழந்தையின் கை / காலைத் தலையணை மேல் உயர்த்தி வைக்கவும்.'],
    ['CHECK THE FINGERS / TOES DAILY: COME IMMEDIATELY IF SWOLLEN, BLUE, COLD OR IF THE CHILD CRIES CONTINUOUSLY WITH PAIN', 'தினமும் விரல்களைப் பார்க்கவும்; வீக்கம், நீல நிறம், குளிர்ச்சி இருந்தாலோ குழந்தை வலியால் தொடர்ந்து அழுதாலோ உடனே மருத்துவமனைக்கு வரவும்.'],
    ['COME FOR CAST CHANGE / SERIAL CASTING ON THE GIVEN DATE', 'குறிப்பிட்ட தேதியில் மாவுக்கட்டு மாற்ற (Serial casting) தவறாமல் வரவும்.'],
    ['WEAR THE BRACE FOR THE ADVISED HOURS (CTEV: FULL TIME FOR 3 MONTHS, THEN AT NIGHT TILL 4 YEARS)', 'பரிந்துரைத்த நேரம் பிரேஸ் அணிவிக்கவும் (CTEV-க்கு: முதல் 3 மாதம் முழு நேரம், பின்னர் 4 வயது வரை இரவில்).'],
    ['DAILY STRETCHING EXERCISES AS TAUGHT TO THE PARENTS', 'பெற்றோருக்குக் கற்றுக்கொடுத்தபடி தினமும் நீட்டிப் பயிற்சிகளைச் (Stretching) செய்விக்கவும்.'],
    ['REGULAR FOLLOW-UP TILL GROWTH IS COMPLETE TO WATCH FOR RECURRENCE / LIMB LENGTH DIFFERENCE', 'குறைபாடு மீண்டும் வருகிறதா, கை / கால் நீள வேறுபாடு உள்ளதா எனப் பார்க்க, வளர்ச்சி முடியும் வரை தொடர்ந்து பரிசோதனைக்கு வரவும்.'],
    ['COME IMMEDIATELY IF FEVER, FOUL SMELL OR DISCHARGE FROM THE CAST', 'காய்ச்சல், மாவுக்கட்டிலிருந்து துர்நாற்றம் அல்லது கசிவு இருந்தால் உடனே மருத்துவமனைக்கு வரவும்.'],
  ] },
  tumour: { label: 'Tumour', lines: [
    ['COLLECT THE HISTOPATHOLOGY (HPE) REPORT AND BRING IT ON THE REVIEW DATE', 'திசு பரிசோதனை (HPE) முடிவைப் பெற்று, மறு பரிசோதனை நாளில் கொண்டு வரவும்.'],
    ['FURTHER TREATMENT (CHEMOTHERAPY / RADIOTHERAPY) AS PER THE HPE REPORT IN THE ONCOLOGY OPD', 'HPE முடிவைப் பொறுத்து, மேல் சிகிச்சைக்கு (கீமோதெரபி / கதிர்வீச்சு) புற்றுநோய் சிகிச்சைப் பிரிவு OPD-க்குச் செல்லவும்.'],
    ['NO WEIGHT BEARING / LIFTING WITH THE OPERATED LIMB UNTIL ADVISED (RISK OF FRACTURE)', 'எலும்பு உடையும் அபாயம் உள்ளதால், மருத்துவர் சொல்லும் வரை அறுவை சிகிச்சை செய்த கை / காலில் எடை போடவோ, தூக்கவோ கூடாது.'],
    ['GENTLE EXERCISES AS TAUGHT TO PREVENT STIFFNESS', 'மூட்டு இறுக்கம் வராமல் கற்றுக்கொடுத்த பயிற்சிகளைச் செய்யவும்.'],
    ['IF A MEGAPROSTHESIS WAS USED, FOLLOW THE JOINT REPLACEMENT PRECAUTIONS', 'செயற்கை மூட்டு பொருத்தியிருந்தால், மூட்டு மாற்று சிகிச்சைக்கான முன்னெச்சரிக்கைகளைப் பின்பற்றவும்.'],
    ['FOLLOW-UP WITH X-RAY (AND CHEST X-RAY / CT AS ADVISED) EVERY 3 MONTHS FOR 2 YEARS', '2 ஆண்டுகளுக்கு, ஒவ்வொரு 3 மாதமும் எக்ஸ்ரே (தேவைப்பட்டால் நெஞ்சு எக்ஸ்ரே / CT) உடன் தொடர் பரிசோதனைக்கு வரவும்.'],
    ['COME IMMEDIATELY IF A NEW SWELLING / LUMP, INCREASING PAIN, FEVER OR WOUND DISCHARGE', 'புதிய வீக்கம் / கட்டி, அதிகரிக்கும் வலி, காய்ச்சல் அல்லது காயத்தில் கசிவு இருந்தால் உடனே மருத்துவமனைக்கு வரவும்.'],
  ] },
};
// Which sets fit this case (highlighted on the discharge page).
function dcAdviceKinds(c, d = {}) {
  const dx = String(c?.diagnosis || '').toUpperCase();
  const proc = String(`${d.procedure || ''} ${c?.procedureDone || ''} ${c?.plan || ''}`).toUpperCase();
  const all = `${dx} ${proc}`;
  const out = new Set();
  if (/TUMOU?R|\bGCT\b|GIANT CELL|SARCOMA|CHONDROMA|EXOSTOSIS|BONE CYST|METASTA|MYELOMA|OSTEOID|EWING|NEOPLASM|LYTIC LESION|CURETTAGE|WIDE (LOCAL )?EXCISION|MEGAPROSTHESIS/.test(all)) out.add('tumour');
  if (SPECIALTIES.arthroscopy.re.test(all)) out.add('arthroscopy');
  if (SPECIALTIES.arthroplasty.re.test(proc)) out.add('arthroplasty');
  const age = parseFloat(String(c?.age ?? ''));
  if ((age < 15) || SPECIALTIES.paediatrics.re.test(all) || /TENOTOMY|PMSTR|QUADRICEPS ?PLASTY|CONTRACTURE RELEASE/.test(all)) out.add('paeds');
  dcRegions(c || {}, d).forEach((r) => {
    if (r.part === 'spine') out.add('spine');
    else if (r.part === 'pelvis') out.add('pelvis');
    else if (r.limb === 'UPPER LIMB') out.add('upper');
    else if (r.limb === 'LOWER LIMB' && !out.has('arthroplasty') && !out.has('arthroscopy')) out.add('lower');
  });
  return [...out];
}

// ---- Discharge: continue comorbidity drugs + review at the right OPD ---------------------------
// k: COMORBIDITIES key; text: how it's written in free text; drugs: names that belong to it;
// generic: the line used when no drug is listed; dept: OPD for review.
const DC_COMORB = [
  { k: 'T2DM', text: /\b(T2DM|DM|DIABET\w*|T1DM)\b/, drugs: /METFORMIN|GLIMEPIRIDE|GLICLAZIDE|GLIPIZIDE|SITAGLIPTIN|VILDAGLIPTIN|TENELIGLIPTIN|LINAGLIPTIN|DAPAGLIFLOZIN|EMPAGLIFLOZIN|PIOGLITAZONE|VOGLIBOSE|ACARBOSE|INSULIN|ACTRAPID|MIXTARD|GLARGINE|HUMAN MIXTARD/,
    generic: ['CONTINUE ANTI-DIABETIC MEDICATIONS', 'சர்க்கரை நோய் மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.'], dept: 'DIABETOLOGY' },
  { k: 'S.HTN', text: /\b(S\.?HTN|HTN|HYPERTENS\w*)\b/, drugs: /AMLODIPINE|TELMISARTAN|LOSARTAN|OLMESARTAN|ATENOLOL|METOPROLOL|BISOPROLOL|PROPRANOLOL|ENALAPRIL|RAMIPRIL|LISINOPRIL|NIFEDIPINE|CILNIDIPINE|HYDROCHLOROTHIAZIDE|CHLORTHALIDONE|PRAZOSIN|CLONIDINE/,
    generic: ['CONTINUE ANTI-HYPERTENSIVE MEDICATIONS', 'இரத்த அழுத்த மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.'], dept: 'GENERAL MEDICINE' },
  { k: 'EPILEPSY', text: /\b(EPILEP\w*|SEIZURE\w*|CONVULS\w*|SZ)\b/, drugs: /PHENYTOIN|EPTOIN|LEVETIRACETAM|LEVIPIL|VALPRO\w*|CARBAMAZEPINE|OXCARBAZEPINE|PHENOBARB\w*|CLOBAZAM|LACOSAMIDE|LAMOTRIGINE|TOPIRAMATE/,
    generic: ['CONTINUE ANTI-EPILEPTIC MEDICATIONS', 'வலிப்பு நோய் மருந்துகளைத் தவறாமல் தொடர்ந்து எடுத்துக் கொள்ளவும்.'], dept: 'NEUROLOGY' },
  { k: 'THYROID', text: /\b(THYROID|HYPOTHYROID\w*|HYPERTHYROID\w*)\b/, drugs: /THYROXINE|LEVOTHYROXINE|ELTROXIN|THYRONORM|CARBIMAZOLE|METHIMAZOLE|PROPYLTHIOURACIL/,
    generic: ['CONTINUE THYROID MEDICATIONS', 'தைராய்டு மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.'], dept: 'ENDOCRINOLOGY' },
  { k: 'CAD', text: /\b(CAD|IHD|CORONARY|MI|ANGINA|PTCA|CABG)\b/, drugs: /ASPIRIN|ECOSPRIN|CLOPIDOGREL|TICAGRELOR|ATORVASTATIN|ROSUVASTATIN|ISOSORBIDE|NITRATE|NICORANDIL|RANOLAZINE/,
    generic: ['CONTINUE CARDIAC MEDICATIONS', 'இதய நோய் மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.'], dept: 'CARDIOLOGY' },
  { k: 'CKD', text: /\b(CKD|CHRONIC KIDNEY|RENAL FAILURE)\b/, drugs: /SEVELAMER|CALCIUM ACETATE|SODIUM BICARBONATE|SODABICARB|ERYTHROPOIETIN|FUROSEMIDE|TORSEMIDE/,
    generic: ['CONTINUE RENAL MEDICATIONS AS ADVISED', 'சிறுநீரக நோய் மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.'], dept: 'NEPHROLOGY' },
  { k: 'TB', text: /\b(TB|TUBERCULOSIS|KOCH\w*|PTB)\b/, drugs: /RIFAMPICIN|ISONIAZID|PYRAZINAMIDE|ETHAMBUTOL|\bATT\b|\bAKT\b|\bHRZE\b|\bFDC\b/,
    generic: ['CONTINUE ANTI-TUBERCULOUS TREATMENT (ATT) WITHOUT INTERRUPTION', 'காசநோய் மருந்துகளை (ATT) தவறாமல் தொடர்ந்து எடுத்துக் கொள்ளவும்.'], dept: 'PULMONOLOGY' },
  { k: 'ASTHMA', text: /\b(ASTHMA\w*|BA|COPD)\b/, drugs: /SALBUTAMOL|LEVOSALBUTAMOL|BUDESONIDE|FORMOTEROL|SALMETEROL|FLUTICASONE|MONTELUKAST|TIOTROPIUM|INHALER|ROTACAP/,
    generic: ['CONTINUE INHALERS / BRONCHODILATORS', 'ஆஸ்துமா மருந்துகளையும் இன்ஹேலரையும் தொடர்ந்து பயன்படுத்தவும்.'], dept: 'PULMONOLOGY' },
];
const DC_DEPT_TA = {
  'GENERAL MEDICINE': 'பொது மருத்துவ', DIABETOLOGY: 'சர்க்கரை நோய் (டயபெட்டாலஜி)', NEUROLOGY: 'நரம்பியல் (நியூராலஜி)', ENDOCRINOLOGY: 'நாளமில்லாச் சுரப்பியல் (எண்டோக்ரைனாலஜி)',
  CARDIOLOGY: 'இதயவியல் (கார்டியாலஜி)', NEPHROLOGY: 'சிறுநீரகவியல் (நெஃப்ராலஜி)', PULMONOLOGY: 'நுரையீரல் (புல்மனாலஜி)', PSYCHIATRY: 'மனநல', 'DERMATOLOGY': 'தோல் நோய்',
};
const DC_DEPTS = Object.keys(DC_DEPT_TA);

// The patient's comorbidities with the drugs already written for them:
// [{ k, label, dept, drugs: [line], generic: [en, ta] }]. other: free-text comorbidity not in the list.
function dcComorbidities(c, d = {}) {
  const on = COMORBIDITIES.filter(([k]) => c.comorb?.[k]?.on).map(([k]) => k);
  const free = String(`${c.comorbid || ''} ${c.comorbOther || ''}`).toUpperCase();
  const keys = DC_COMORB.filter((x) => on.includes(x.k) || x.text.test(free)).map((x) => x.k);
  const lines = String(`${d.treatment || ''}\n${d.meds || ''}`).toUpperCase().split(/\n/).map((l) => l.trim()).filter(Boolean);
  const out = keys.map((k) => {
    const def = DC_COMORB.find((x) => x.k === k);
    const rx = String(c.comorb?.[k]?.rx || '').toUpperCase().split(/[\n,;]+/).map((l) => l.trim()).filter(Boolean);
    // in-hospital injections aren't continued at home (insulin is)
    const athome = (l) => !/^INJ\b|\bI\.?V\.?\b|\bI\.?M\.?\b/.test(l) || /INSULIN|ACTRAPID|MIXTARD|GLARGINE/.test(l);
    const drugs = [...new Set([...rx, ...lines.filter((l) => def.drugs.test(l) && athome(l))])];
    return { k, label: (COMORBIDITIES.find(([x]) => x === k) || [k, k])[1], dept: def.dept, drugs, generic: def.generic };
  });
  // anything typed under "Other" that isn't one of the above
  const other = String(c.comorbOther || '').toUpperCase().trim();
  if (other && !DC_COMORB.some((x) => x.text.test(other))) {
    out.push({ k: 'OTHER', label: other, dept: 'GENERAL MEDICINE', drugs: [], generic: [`CONTINUE MEDICATIONS FOR ${other}`, `${other} நோய்க்கான மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.`] });
  }
  return out;
}

// Chosen comorbidities → advice lines [[en, ta]]: continue the drugs (or the general line), then
// one review line per OPD.
function dcComorbAdvice(items) {
  const out = [];
  items.forEach((x) => {
    if (x.drugs.length) x.drugs.forEach((l) => { const drug = l.replace(/^CONTINUE\s+/, ''); out.push([`CONTINUE ${drug}`, `${drug} மருந்தைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.`]); });
    else out.push(x.generic);
  });
  const seen = new Set();
  items.forEach((x) => {
    const w = Math.max(1, parseInt(x.weeks, 10) || 1);
    const key = `${x.dept}|${w}`;
    if (!x.dept || seen.has(key)) return;
    seen.add(key);
    out.push([`REVIEW AT ${x.dept} OPD AFTER ${w} ${w === 1 ? 'WEEK' : 'WEEKS'}`, `${w} வாரம் கழித்து ${DC_DEPT_TA[x.dept] || x.dept} புறநோயாளிகள் பிரிவில் காண்பிக்கவும்.`]);
  });
  return out;
}


// ---- Tamil advice written from the English lines (the app's own phrases), e.g. for a summary typed
// elsewhere, whose Tamil often can't be read back out of the PDF.
const advKey = (s) => String(s || '').toUpperCase().replace(/^[\s*•\-–·\d.)]+/, '').replace(/[^A-Z0-9/]+/g, ' ').trim();
function advTamil(en, c = {}, d = {}) {
  const k = advKey(en);
  if (!k) return '';
  const known = [...ADVICE_PHRASES, ...DC_SPINE_ADVICE, ...Object.values(DC_ADVICE_SETS).flatMap((x) => x.lines), ...Object.values(DC_MOB), ...DC_COMORB.map((x) => x.generic),
    ...dcUsualAdvice(c, d), ...Object.entries(DC_SPLINTS).map(([s, ta]) => [`CONTINUE ${s}`, ta])];
  const hit = known.find(([e]) => advKey(e) === k);
  if (hit) return hit[1];
  // review: "REVIEW IN ORTHO OPD 802 ON MONDAY AT 8AM AFTER 2 WEEKS", "REVIEW AFTER 2 WEEKS ON MONDAY IN OPD 802" …
  if (/\bREVIEW\b/.test(k)) {
    const w = (/(\d+)\s*WEEKS?/.exec(k) || [])[1];
    const day = EN_DAYS.find((x) => k.includes(x));
    const opd = (/\bOPD\s*(?:NO\s*)?(\d{2,4})\b/.exec(k) || /\b(\d{3})\b(?!\s*WEEK)/.exec(k) || [])[1];
    const time = (/\b(\d{1,2})\s*(AM|A M)\b/.exec(k) || [])[1];
    const dept = (/REVIEW AT (.+?) OPD/.exec(k) || [])[1];
    if (dept && !/ORTHO/.test(dept) && w) return `${w} வாரம் கழித்து ${DC_DEPT_TA[dept] || dept} புறநோயாளிகள் பிரிவில் காண்பிக்கவும்.`;
    if (w || day) return reviewPhrase(w || 2, day || 'MONDAY', opd || '', time ? `${time}AM` : '8AM')[1].replace(day ? '' : `${TA_DAYS[1]} `, '');
  }
  // the usual lines, however they are worded
  const MEANS = [
    [/\bNON\s?WEIGHT BEARING\b|\bNWB\b/, /WALKER/.test(k) ? DC_MOB.nwbWalker[1] : 'அடிபட்ட காலில் எடை போட வேண்டாம்.'],
    [/\bPARTIAL WEIGHT BEARING\b|\bPWB\b/, 'வாக்கர் உதவியுடன், அடிபட்ட காலில் பாதி எடை மட்டும் போட்டு நடக்கவும்.'],
    [/\bFULL WEIGHT BEARING\b|\bFWB\b/, DC_MOB.fwbWalker[1]],
    [/ELEVAT/, 'அடிபட்ட கை / காலை உயர்த்தி வைக்கவும்.'],
    [/\bDRESSING\b/, ADVICE_PHRASES[3][1]],
    [/\bANALGESIC.*\bANTIBIOTIC|\bANTIBIOTIC.*\bANALGESIC/, ADVICE_PHRASES[0][1]],
    [/\bANTIBIOTIC/, 'ஆன்டிபயாடிக் மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.'],
    [/\bANALGESIC|PAIN ?KILLER/, 'வலி நிவாரண மருந்துகளைத் தொடர்ந்து எடுத்துக் கொள்ளவும்.'],
    [/QUADRICEPS|ANKLE PUMP/, DC_MOB.quads[1]],
    [/\b(TOE|FINGER)S?\b.*MOVEMENT|MOVE (THE )?(TOES|FINGERS)/, ADVICE_PHRASES[7][1]],
    [/WOUND\b.*\bDRY|KEEP\b.*\bDRY/, ADVICE_PHRASES[8][1]],
    [/SUTURE REMOVAL/, ADVICE_PHRASES[9][1].replace('12', (/POD\s*(\d+)/.exec(k) || [])[1] || '12')],
    [/\b(REPORT|COME)\b.*\b(PAIN|SWELLING|NUMBNESS|DISCOLOU?RATION)/, ADVICE_PHRASES[11][1]],
    [/HIP PRECAUTION|AVOID SQUATTING|CROSS[\s-]?LEGGED/, DC_MOB.hipPrec[1]],
    [/LOG ROLL/, DC_SPINE_ADVICE[0][1]],
    [/SPIROMETR/, DC_SPINE_ADVICE[2][1]],
    [/BED ?SORE|BACK CARE/, DC_SPINE_ADVICE[4][1]],
  ];
  const mean = MEANS.find(([re]) => re.test(k));
  if (mean) return mean[1];
  // any plaster / slab / cast to carry on with
  if (/^CONTINUE\b.*\b(SLAB|CAST|POP|PLASTER|BACKSLAB|BACK SLAB)\b/.test(k)) return POP_TA;
  if (/^CONTINUE\b.*\b(BRACE|BELT|COLLAR|SPLINT|BINDER)\b/.test(k)) return 'கொடுக்கப்பட்ட பட்டை / கட்டைத் தொடர்ந்து அணிந்து கொள்ளவும்.';
  return '';
}
// The Tamil for a whole advice box: [lines, lines without a Tamil phrase].
function adviceTamil(text, c, d) {
  const lines = String(text || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const ta = [];
  const missing = [];
  for (const l of lines) { const t = advTamil(l, c, d); if (t) { if (!ta.includes(t)) ta.push(t); } else missing.push(l); }
  return [ta, missing];
}
// Tamil read out of a PDF is often scrambled (the font has no text map): boxes, signs in the wrong place.
const tamilGarbled = (s) => /[^\u0B80-\u0BFF\x09\x0A\x0D\x20-\x7E\u00A0\u2013\u2014\u2018-\u201D\u2022\u00B7]/.test(s)
  || /(^|[\s(])[\u0BBE-\u0BCD]/.test(s) || /[\u0BBE-\u0BCC][\u0BBE-\u0BCD]/.test(s);

function reviewPhrase(weeks, day, opd, time = '8AM') {
  const w = Number(weeks) || 2;
  const d = EN_DAYS.indexOf(day);
  const hour = parseInt(time, 10) || 8;
  const unit = w === 1 ? 'WEEK' : 'WEEKS';
  return [
    `REVIEW IN ORTHO OPD ${opd || ''} ON ${day} AT ${time} AFTER ${w} ${unit}`.replace(/\s+/g, ' '),
    `${w} வாரம் கழித்து, ${TA_DAYS[d] || ''} காலை ${hour} மணிக்கு எலும்பு முறிவு புறநோயாளிகள் பிரிவில் (${opd || ''}) வந்து காண்பிக்கவும்.`.replace(' ()', ''),
  ];
}

const EXAM_TEMPLATE = `PT. CONSCIOUS, ORIENTED, AFEBRILE
BP:    MMHG
PR:    /MIN
SpO2:    % (RA)

SYSTEMIC EXAMINATION:
CVS: S1, S2 +
RS: B/L AE +
PA: SOFT

L/E OF
SWELLING +
TENDERNESS +
DISTAL PULSE +
ACTIVE FINGER / TOE MOVEMENTS +`;

function pastTemplate(c) {
  const known = (c.comorbid || '').trim();
  return [
    known ? `K/C/O ${known.toUpperCase()}` : '',
    'NOT A K/C/O DM/HTN/TB/BA/CAD/EPILEPSY',
    'NO H/O PREVIOUS HOSPITALISATIONS OR PAST SURGERIES',
    'NO H/O FOOD OR DRUG ALLERGIES',
  ].filter(Boolean).join('\n');
}

function managedSentence(proc) {
  const m = proc.match(/^CONSERVATIVE(?:LY)?(?: MANAGEMENT| TREATMENT)?(?: WITH)?\s*(.*?)(?: APPLICATION)?\.?$/);
  if (m) return m[1] ? `PATIENT WAS MANAGED CONSERVATIVELY WITH ${m[1]}.` : 'PATIENT WAS MANAGED CONSERVATIVELY.';
  return `PATIENT WAS MANAGED WITH ${proc}.`;
}

// Drafts the "course in hospital" paragraph from what's already in the case.
function courseTemplate(c, d) {
  const up = (x) => String(x || '').trim().toUpperCase().replace(/\s+/g, ' ');
  const ops = listOf(c.opinions).map((o) => up(o.dept));
  const operated = !!(d.dos && up(d.procedure));
  const parts = [
    'THE PATIENT WAS ADMITTED FROM TRIAGE. INITIAL MANAGEMENT WAS DONE AS PER MODIFIED ATLS PROTOCOL. NECESSARY INVESTIGATIONS WERE TAKEN.',
    up(d.diagnosis) ? `PATIENT WAS DIAGNOSED WITH ${up(d.diagnosis)}.` : '',
    operated
      ? (() => {
        // ankle block / local anaesthesia: no anaesthesia assessment, consent only
        const an = up(`${c.opBuild?.anaes || ''} ${c.opNotes || ''} ${d.opNotes || ''} ${d.procedure || ''}`);
        const local = /ANKLE BLOCK|\bLA\b|LOCAL ANA?ESTHESIA|DIGITAL BLOCK|RING BLOCK/.test(an);
        const under = !local ? ANAES : /ANKLE BLOCK/.test(an) ? 'ANKLE BLOCK' : 'LOCAL ANAESTHESIA';
        return `${local ? 'INFORMED CONSENT WAS OBTAINED.' : 'ANAESTHESIA ASSESSMENT WAS DONE AND INFORMED CONSENT WAS OBTAINED.'} ${local ? '' : 'AFTER OBTAINING FITNESS, '}PATIENT UNDERWENT ${up(d.procedure)} UNDER ${under} ON ${fmtDate(d.dos)}. POST-OPERATIVE PERIOD WAS UNEVENTFUL.`;
      })()
      : (up(d.procedure) ? managedSentence(up(d.procedure)) : ''),
    ops.length ? `EXPERT OPINIONS WERE OBTAINED FROM ${ops.length > 1 ? ops.slice(0, -1).join(', ') + ' AND ' + ops.at(-1) : ops[0]} AND ORDERS WERE FOLLOWED.` : '',
    (DISPOSITIONS[d.disposition] || DISPOSITIONS.discharge).course,
  ];
  return parts.filter(Boolean).join(' ');
}

// ---- Research library: every case sorted into diagnosis folders (a case can be in more than one) ----
// [key, label, regex, { on: 'P' = match the procedure / plan instead of the diagnosis, not: exclude regex }]
const RESEARCH_TREE = [
  { k: 'upper', label: 'Upper limb', folders: [
    ['clavicle', 'Clavicle', /CLAVIC/],
    ['shoulder', 'Shoulder dislocation / AC joint', /SHOULDER DISLOCATION|DISLOCATION (OF )?(THE )?SHOULDER|ACROMIO ?CLAVICULAR|\bACJ\b/],
    ['proxhum', 'Proximal humerus', /PROXIMAL (END (OF )?)?(THE )?HUMERUS|SURGICAL NECK|GREATER TUBEROSITY|HUMERAL HEAD/],
    ['humshaft', 'Humerus shaft', /SHAFT (OF )?(THE )?HUMERUS|HUMERUS SHAFT|HUMERAL SHAFT|MIDSHAFT HUMERUS/],
    ['disthum', 'Distal humerus / supracondylar', /SUPRACONDYLAR|INTERCONDYLAR|DISTAL (END (OF )?)?(THE )?HUMERUS|LATERAL CONDYLE|MEDIAL EPICONDYLE|CAPITELLUM/, { not: /FEMUR|FEMORAL/ }],
    ['elbow', 'Olecranon / radial head / elbow', /OLECRANON|RADIAL HEAD|RADIAL NECK|ELBOW DISLOCATION|CORONOID|TERRIBLE TRIAD|MONTEGGIA/],
    ['forearm', 'Forearm shaft (both bones)', /BOTH BONES? (OF )?(THE )?FOREARM|FOREARM|SHAFT (OF )?(THE )?(RADIUS|ULNA)|GALEAZZI/],
    ['distrad', 'Distal radius', /DISTAL (END (OF )?)?(THE )?RADIUS|\bDER\b|COLLES|SMITH'?S? FRACTURE|BARTON/],
    ['hand', 'Wrist & hand', /SCAPHOID|METACARPAL|PHALAN|CARPAL|BENNETT|THUMB|FINGER|\bHAND\b/],
  ] },
  { k: 'pelvis', label: 'Pelvis & hip', folders: [
    ['pelvis', 'Pelvis', /PELVI|SACRO ?ILIAC|PUBIC RAM|SYMPHYSIS|ILIAC WING|SACRUM/],
    ['acetab', 'Acetabulum', /ACETABUL/],
    ['nof', 'Neck of femur', /NECK (OF )?(THE )?FEMUR|\bNOF\b|FEMORAL NECK|SUBCAPITAL|TRANSCERVICAL/],
    ['it', 'Intertrochanteric', /INTER ?TROCHANTER|\bIT (FRACTURE|FEMUR)|PERTROCHANTER/],
    ['subtroch', 'Subtrochanteric', /SUB ?TROCHANTER/],
    ['hipdisl', 'Hip dislocation', /HIP DISLOCATION|DISLOCATION (OF )?(THE )?HIP/],
  ] },
  { k: 'lower', label: 'Lower limb', folders: [
    ['femshaft', 'Femur shaft', /SHAFT (OF )?(THE )?FEMUR|FEMUR SHAFT|FEMORAL SHAFT|MIDSHAFT FEMUR/],
    ['distfem', 'Distal femur', /DISTAL (END (OF )?)?(THE )?FEMUR|SUPRACONDYLAR (FRACTURE )?(OF )?(THE )?FEMUR|INTERCONDYLAR (FRACTURE )?(OF )?(THE )?FEMUR|HOFFA|FEMORAL CONDYLE/],
    ['patella', 'Patella', /PATELLA/],
    ['plateau', 'Tibial plateau / proximal tibia', /PLATEAU|PROXIMAL (END (OF )?)?(THE )?TIBIA|SCHATZKER|BICONDYLAR (FRACTURE )?(OF )?(THE )?TIBIA/],
    ['tibshaft', 'Tibia shaft / both bones leg', /SHAFT (OF )?(THE )?TIBIA|TIBIA SHAFT|TIBIAL SHAFT|BOTH BONES? (OF )?(THE )?LEG|\bBBFL\b/],
    ['pilon', 'Pilon / distal tibia', /PILON|PLAFOND|DISTAL (END (OF )?)?(THE )?TIBIA|DISTAL THIRD (OF )?(THE )?TIBIA/],
    ['ankle', 'Ankle (malleolar)', /MALLEOL|ANKLE|SYNDESMO/],
    ['foot', 'Foot (calcaneum, talus, metatarsal)', /CALCAN|TALUS|TALAR|LISFRANC|METATARS|NAVICULAR|CUBOID|\bTOES?\b/],
  ] },
  { k: 'spine', label: 'Spine', folders: [
    ['cspine', 'Cervical spine injury', /CERVICAL|\bC[1-7]\b/, { not: /DISC|SPONDYLO|MYELOPATHY/ }],
    ['dlspine', 'Dorsolumbar spine injury', /DORSAL|LUMBAR|THORACIC|DORSOLUMBAR|THORACOLUMBAR|BURST|\b[DTL]\d{1,2}\b/, { not: /PIVD|DISC|STENOSIS|LISTHESIS|POTT|SPONDYLO/ }],
    ['spinedeg', 'Degenerative / PIVD / TB spine', /PIVD|DISC (PROLAPSE|HERNIA)|CANAL STENOSIS|LISTHESIS|POTT|SPONDYLO|MYELOPATHY/],
  ] },
  { k: 'arthro', label: 'Arthroplasty', folders: [
    ['tkr', 'TKR', /\bTKR\b|\bTKA\b|TOTAL KNEE/, { on: 'P' }],
    ['thr', 'THR', /\bTHR\b|\bTHA\b|TOTAL HIP/, { on: 'P' }],
    ['hemi', 'Hemiarthroplasty (bipolar / AMP / Thompson)', /BIPOLAR|HEMI ?-?ARTHROPLASTY|AUSTIN MOORE|\bAMP\b|THOMPSON/, { on: 'P' }],
    ['ukr', 'UKR', /\bUKR\b|\bUKA\b|UNICONDYLAR KNEE/, { on: 'P' }],
    ['revision', 'Revision arthroplasty', /REVISION/, { on: 'P' }],
  ] },
  { k: 'sports', label: 'Arthroscopy & sports', folders: [
    ['acl', 'ACL / PCL', /\bACL\b|\bPCL\b|CRUCIATE/],
    ['menisc', 'Meniscus', /MENISC/],
    ['shoulderscope', 'Shoulder (Bankart, rotator cuff)', /BANKART|ROTATOR CUFF|SUPRASPINATUS|LABRAL|\bSLAP\b|RECURRENT (ANTERIOR )?(SHOULDER )?DISLOCATION/],
  ] },
  { k: 'tumour', label: 'Tumour', folders: [
    ['benign', 'Benign / tumour-like', /\bGCT\b|GIANT CELL|OSTEOCHONDROMA|EXOSTOSIS|BONE CYST|\bABC\b|\bUBC\b|ENCHONDROMA|OSTEOID OSTEOMA|FIBROUS DYSPLASIA|LIPOMA/],
    ['malignant', 'Malignant / metastasis', /SARCOMA|EWING|METASTA|MYELOMA|MALIGNAN|CARCINOMA|LYMPHOMA/],
  ] },
  { k: 'infection', label: 'Infection', folders: [
    ['osteomyel', 'Osteomyelitis', /OSTEOMYELITIS|SEQUESTR/],
    ['septic', 'Septic arthritis', /SEPTIC ARTHRITIS|PYOGENIC ARTHRITIS/],
    ['implantinf', 'Infected implant / wound', /INFECTED|WOUND DEHISCENCE|DISCHARGING SINUS|\bSSI\b/],
    ['diabfoot', 'Diabetic foot / gangrene / cellulitis', /DIABETIC FOOT|GANGRENE|CELLULITIS|NECROTISING/],
  ] },
  { k: 'paeds', label: 'Paediatric orthopaedics', folders: [
    ['ctev', 'CTEV', /CTEV|CLUB ?FOOT/],
    ['ddh', 'DDH / Perthes / SCFE', /\bDDH\b|PERTHES|\bSCFE\b|SLIPPED CAPITAL/],
    ['deformity', 'Cerebral palsy / deformity', /CEREBRAL PALSY|GENU VALGUM|GENU VARUM|CUBITUS VARUS|DEFORMITY/],
  ] },
  { k: 'others', label: 'Others', folders: [
    ['open', 'Open (compound) fractures', /COMPOUND|OPEN (FRACTURE|GRADE|INJURY)|GUSTILO|GRADE\s*(I{1,3}|[123])\s*[ABC]?\b/, { not: /OPEN BOOK|OPEN REDUCTION/ }],
    ['exit', 'Implant removal', /IMPLANT\s*(EXIT|REMOVAL)|REMOVAL\s+OF\s+(THE\s+)?(IMPLANT|PLATE|NAIL|K[\s-]?WIRE|SCREW|HARDWARE)/, { on: 'P' }],
    ['nonunion', 'Non-union / malunion', /NON ?-?UNION|MALUNION|DELAYED UNION/],
    ['softtissue', 'Tendon / soft tissue / crush', /TENDON|TENDO ?ACHILLES|CRUSH|DEGLOVING|MANGLED/],
  ] },
];
const RESEARCH_FOLDERS = Object.fromEntries(RESEARCH_TREE.flatMap((g) => g.folders.map(([k, label, re, o = {}]) => [k, { k, label, group: g.label, re, ...o }])));
// The folders a case belongs in ('unsorted' when none fits)
function researchFolders(c) {
  const D = String(c.diagnosis || '').toUpperCase();
  const P = String(`${c.procedureDone || ''} ${c.plan || ''}`).toUpperCase();
  const out = Object.values(RESEARCH_FOLDERS).filter((f) => { const t = f.on === 'P' ? P : D; return f.re.test(t) && !(f.not && f.not.test(t)); }).map((f) => f.k);
  return out.length ? out : ['unsorted'];
}
