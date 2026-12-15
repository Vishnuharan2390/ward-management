// Guest demo (temporary): sample patients so someone can look round every page without seeing the unit's
// real data. Runs in local mode on the guest's own phone only (Store.guest); nothing reaches Firebase.
// To remove guest access: delete this file, its <script> in index.html / SHELL entry in sw.js, the
// "Look around as a guest" button in the Gate view (js/app.js) and the `guest` lines in js/store.js.
const Demo = (() => {
  const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
  const ago = (h) => Date.now() - h * 3600e3;

  // a made-up "radiograph": dark film, a pale bone with a break line, labelled DEMO
  function film(label, broken = true) {
    const c = document.createElement('canvas');
    c.width = 600;
    c.height = 800;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(300, 400, 50, 300, 400, 520);
    grd.addColorStop(0, '#3a3a3a');
    grd.addColorStop(1, '#050505');
    g.fillStyle = grd;
    g.fillRect(0, 0, 600, 800);
    g.fillStyle = 'rgba(235,235,225,.85)';
    g.beginPath();
    g.ellipse(300, 130, 95, 70, 0, 0, Math.PI * 2);
    g.fill();
    g.fillRect(255, 150, 90, 520);
    g.beginPath();
    g.ellipse(300, 690, 110, 60, 0, 0, Math.PI * 2);
    g.fill();
    if (broken) {
      g.strokeStyle = '#111';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(240, 400);
      g.lineTo(290, 380);
      g.lineTo(320, 420);
      g.lineTo(360, 395);
      g.stroke();
    }
    g.fillStyle = '#fff';
    g.font = 'bold 34px sans-serif';
    g.fillText('DEMO', 24, 50);
    g.font = '24px sans-serif';
    g.fillText(label, 24, 780);
    return c.toDataURL('image/jpeg', 0.8);
  }

  // ---- demo mode: one patient of every kind, everything filled in ------------------------------------------
  const BY = 'DR. DEMO (PG-2)';
  const NORMAL = { hb: '12.6', wbc: '8.2', plt: '245', rbs: '108', urea: '26', creat: '0.9', na: '138', k: '4.1', tbili: '0.8', dbili: '0.2', ibili: '0.6', sgot: '28', sgpt: '24', alp: '88',
    esr: '18', crp: '4', pt: '13', inr: '1.0', aptt: '30', hbsag: 'Negative', hcv: 'Negative', hiv: 'Non-reactive' };
  // admission investigations (+ a repeat set when given)
  const labs = (doaDays, over = {}, repeat = null) => {
    const a = iso(doaDays + 1);
    const out = { [`d_${a.replace(/-/g, '')}`]: { date: a, at: ago(24 * -doaDays), by: BY, v: { ...NORMAL, ...over } } };
    if (repeat) { const b = iso(-1); out[`rv_${b.replace(/-/g, '')}`] = { date: b, at: ago(20), by: BY, v: repeat }; }
    return out;
  };
  const cm = (...ks) => Object.fromEntries(ks.map(([k, rx]) => [k, { on: true, rx }]));
  const op = (dept, note = '', h = 30) => ({ [`op_${dept.replace(/\W+/g, '').toLowerCase()}`]: { dept, line: `${dept} OPINION`, note, at: ago(h), ...(note ? { noteAt: ago(h - 6), noteBy: BY } : {}) } });
  const task = (text, done = false, h = 20) => ({ [`t_${text.replace(/\W+/g, '').slice(0, 12).toLowerCase()}`]: { text, done, at: ago(h), ...(done ? { doneAt: ago(h - 4) } : {}) } });
  const done = (...t) => Object.fromEntries(t.map((x, i) => [`dl_${i}`, { text: x, at: ago(3 - i * 0.5), by: 'DR. DEMO (House Surgeon)', oral: true }]));
  const cls = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? { v, say: v, at: ago(30), by: BY } : { at: ago(30), by: BY, ...v }]));
  const chart = (type, rows) => {
    const tpl = CHART_TEMPLATES[type];
    return { [`auto_${type}`]: { type, title: tpl.title, cols: tpl.cols.map(chartCol), at: ago(100), rows: Object.fromEntries(rows.map(([d, v], i) => [`r${i}`, { date: iso(d), time: '', v, at: ago(24 * -d), by: BY }])) } };
  };
  const HX = (t) => t;
  const P = { attender: 'S/O / W/O ON RECORD', phone: '9000000000', address: 'MADURAI', aadhar: '0000 0000 0000' };

  const CASES = {
    // ---------- PRE-OP WARD ----------
    d1: { ...P, name: 'MURUGAN', age: '68', sex: 'M', ipNo: '100201', ward: '90A', doa: iso(-4), status: 'preop', mode: 'ACCIDENTAL FALL AT HOME', attender: 'SELVI (WIFE)', address: 'MELUR',
      history: HX('H/O ACCIDENTAL FALL AT HOME 4 DAYS AGO. C/O PAIN LEFT HIP, UNABLE TO BEAR WEIGHT. NO H/O LOC / ENT BLEED / VOMITING.'),
      diagnosis: 'CLOSED FRACTURE NECK OF FEMUR LEFT (GARDEN IV)', plan: 'CEMENTED BIPOLAR HEMIARTHROPLASTY LEFT', level: 'III', scheme: 'APPROVED',
      comorb: cm(['T2DM', 'T. METFORMIN 500MG BD'], ['S.HTN', 'T. AMLODIPINE 5MG OD']), comorbid: 'T2DM, S.HTN',
      work: { ecg: 'Taken', echo: 'EF 55%, NO RWMA', anaes: 'Provisionally assessed', anaesPending: 'CARDIOLOGY OPINION\nCXR' }, labs: labs(-4, { hb: '9.4', rbs: '212' }, { hb: '10.1', rbs: '168' }),
      opinions: { ...op('CARDIOLOGY', '', 30), ...op('DIABETOLOGY', 'T. METFORMIN 500MG BD, INJ. ACTRAPID SLIDING SCALE. FIT FOR SURGERY FROM DM POINT OF VIEW', 50) },
      invTodo: 'CXR PA VIEW\nREPEAT CBC', invAsked: { 'CXR PA VIEW': ago(26), 'REPEAT CBC': ago(26) }, tasks: { ...task('CROSS MATCH 2 UNITS PRBC'), ...task('GET CONSENT SIGNED', true) },
      orders: 'OPTIMISE SUGARS BEFORE POSTING\nGET CARDIOLOGY FITNESS TODAY', doneLog: done('CXR TAKEN', 'SUGARS CHARTED'),
      charts: chart('dm', [[-3, { fbs: '186', ppbs: '242' }], [-1, { fbs: '142', ppbs: '198' }]]),
      classif: cls({ garden: { v: 'IV', say: 'IV' }, pauwels: { v: 'II', say: 'II' }, nofSite: { v: 'Subcapital', say: 'Subcapital' }, singh: { v: '3', say: '3' } }) },
    d2: { ...P, name: 'LAKSHMI', age: '72', sex: 'F', ipNo: '100202', ward: '90A', doa: iso(-3), status: 'posted', otDate: iso(1), mode: 'SLIP AND FALL',
      history: 'H/O SLIP AND FALL IN BATHROOM 3 DAYS AGO. C/O PAIN AND INABILITY TO BEAR WEIGHT RIGHT HIP.',
      diagnosis: 'CLOSED INTERTROCHANTERIC FRACTURE RIGHT FEMUR', plan: 'CRIF WITH PFN RIGHT', implants: 'PFN 9 X 250 MM 130°, 8MM LAG SCREW, 6.4MM DEROTATION SCREW', level: 'III', scheme: 'VALIDATION',
      comorb: cm(['S.HTN', 'T. ATENOLOL 50MG OD']), comorbid: 'S.HTN', work: { ecg: 'Taken', echo: 'EF 60%', anaes: 'Assessed' }, labs: labs(-3),
      opinions: op('GENERAL MEDICINE', 'FIT FOR SURGERY. CONTINUE T. ATENOLOL', 40), tasks: task('RESERVE 1 UNIT PRBC FOR TOMORROW'),
      classif: cls({ evansClassic: 'I unstable', boydGriffin: 'II', evans: 'III', ao31a: 'A2' }) },
    d3: { ...P, name: 'RAVI', age: '34', sex: 'M', ipNo: '100203', ward: '90B', doa: iso(-2), status: 'preop', mode: 'RTA — TWO WHEELER', history: 'H/O RTA (TWO WHEELER SKID) 2 DAYS AGO. C/O PAIN AND DEFORMITY RIGHT FOREARM.',
      diagnosis: 'CLOSED FRACTURE BOTH BONES FOREARM RIGHT', plan: 'ORIF WITH LCDCP PLATING BOTH BONES RIGHT', level: 'II', scheme: 'TO BE SUBMITTED', work: { ecg: 'Taken', anaes: 'Not assessed' }, labs: labs(-2),
      tasks: task('ABOVE ELBOW SLAB CHECK'), classif: cls({ ao22: 'A3' }) },
    d4: { ...P, name: 'SELVI', age: '38', sex: 'F', ipNo: '100204', ward: '500B', doa: iso(-4), status: 'preop', mode: 'FALL FROM HEIGHT (10 FT)',
      history: 'H/O FALL FROM HEIGHT (TERRACE) 4 DAYS AGO. C/O BACK PAIN, WEAKNESS BOTH LOWER LIMBS, URINARY RETENTION.',
      diagnosis: 'D12 BURST FRACTURE WITH PARAPLEGIA', plan: 'POSTERIOR STABILISATION D11–L1 WITH PEDICLE SCREWS AND RODS', level: 'IV', scheme: 'APPROVED',
      work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-4), tasks: { ...task('CATHETER CARE'), ...task('2 HOURLY POSITION CHANGE — BED SORE PREVENTION') },
      orders: 'MRI DORSOLUMBAR SPINE\nPOST FOR STABILISATION THIS WEEK',
      classif: cls({ tlics: { v: '7', score: 7, items: { m: 2, plc: 3, neuro: 2.01 }, say: '7 — operative (5 or more)' }, aoTL: { v: 'A4 N3', say: 'A4 N3', items: { m: 'A4', n: 'N3', x: '' } }, denis: 'Burst', frankel: 'B' }) },
    d5: { ...P, name: 'KARTHIK', age: '9', sex: 'M', ipNo: '100205', ward: '90C', doa: iso(-1), status: 'posted', otDate: iso(1), mode: 'FALL WHILE PLAYING', attender: 'RAMESH (FATHER)',
      history: 'H/O FALL ON OUTSTRETCHED HAND WHILE PLAYING. C/O PAIN, SWELLING LEFT ELBOW. DISTAL PULSES FELT.',
      diagnosis: 'CLOSED SUPRACONDYLAR FRACTURE HUMERUS LEFT (GARTLAND III)', plan: 'CRPP WITH K WIRES LEFT', implants: '1.8MM K WIRES', level: 'II', scheme: 'NO SCHEME', schemeReason: 'NO CMCHIS CARD',
      work: { ecg: '', anaes: 'Assessed' }, labs: labs(-1), classif: cls({ gartland: 'III' }) },
    d7: { ...P, name: 'ARUN', age: '24', sex: 'M', ipNo: '100207', ward: '90B', doa: iso(-1), status: 'preop', mode: 'SPORTS INJURY (FOOTBALL)', history: 'H/O TWISTING INJURY LEFT KNEE WHILE PLAYING FOOTBALL 3 MONTHS AGO. C/O INSTABILITY, GIVING WAY.',
      diagnosis: 'ACL TEAR LEFT KNEE WITH MEDIAL MENISCUS TEAR', plan: 'ARTHROSCOPIC ACL RECONSTRUCTION WITH HAMSTRING GRAFT LEFT', level: 'III', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-1),
      classif: cls({ meniscus: 'Bucket-handle', tegner: '7', lysholm: { v: '58', score: 58, say: '58 — poor' } }) },
    d11: { ...P, name: 'PANDI', age: '45', sex: 'M', ipNo: '100211', ward: '90A', doa: iso(-5), status: 'preop', mode: 'RTA — PEDESTRIAN', history: 'H/O RTA, HIT BY BUS AS PEDESTRIAN. C/O PAIN, SWELLING RIGHT KNEE.',
      diagnosis: 'CLOSED SCHATZKER VI TIBIAL PLATEAU FRACTURE RIGHT', plan: 'ORIF WITH DUAL PLATING RIGHT', level: 'IV', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-5),
      orders: 'WAIT FOR SWELLING TO SUBSIDE — WRINKLE SIGN', classif: cls({ schatzker: 'VI', hohl: 'Comminuted', tscherne: 'C2' }) },
    d12: { ...P, name: 'MEENA', age: '52', sex: 'F', ipNo: '100212', ward: '90C', doa: iso(-2), status: 'preop', mode: 'TWISTING INJURY', history: 'H/O TWISTING INJURY RIGHT ANKLE WHILE GETTING DOWN FROM BUS.',
      diagnosis: 'CLOSED BIMALLEOLAR FRACTURE RIGHT ANKLE', plan: 'ORIF — LATERAL MALLEOLUS PLATING + MEDIAL MALLEOLUS CC SCREWS RIGHT', level: 'III', scheme: 'APPROVED',
      comorb: cm(['THYROID', 'T. THYRONORM 50MCG OD']), comorbid: 'HYPOTHYROIDISM', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-2), classif: cls({ weber: 'B', laugeHansen: 'SER IV' }) },
    d13: { ...P, name: 'SURESH', age: '41', sex: 'M', ipNo: '100213', ward: '90B', doa: iso(-6), status: 'preop', mode: 'FALL FROM HEIGHT (LADDER)', history: 'H/O FALL FROM LADDER, LANDED ON BOTH HEELS.',
      diagnosis: 'CLOSED CALCANEUM FRACTURE LEFT', plan: 'ORIF WITH CALCANEAL PLATE LEFT', level: 'III', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-6),
      classif: cls({ sanders: 'III', essex: 'Joint depression', bohler: { v: '8', say: '8° — reduced (normal 20–40°)' } }) },
    d14: { ...P, name: 'VIJAY', age: '36', sex: 'M', ipNo: '100214', ward: '500B', doa: iso(-7), status: 'preop', mode: 'RTA — CAR', history: 'H/O RTA (DASHBOARD INJURY). C/O PAIN LEFT HIP.',
      diagnosis: 'BOTH COLUMN ACETABULUM FRACTURE LEFT', plan: 'ORIF WITH RECONSTRUCTION PLATES (STOPPA + KOCHER LANGENBECK) LEFT', level: 'V', scheme: 'APPROVED', work: { ecg: 'Taken', echo: 'NORMAL', anaes: 'Assessed' },
      labs: labs(-7, { hb: '9.8' }), tasks: task('BLOOD TRANSFUSION 1 UNIT PRBC', true, 30), classif: cls({ letournel: 'BC' }) },
    d15: { ...P, name: 'KUMAR', age: '29', sex: 'M', ipNo: '100215', ward: '500B', doa: iso(-3), status: 'preop', mode: 'RTA — CRUSH UNDER LORRY', history: 'H/O CRUSH INJURY PELVIS. HAEMODYNAMICALLY STABILISED IN ER WITH 2 UNITS PRBC.',
      diagnosis: 'PELVIC FRACTURE — OPEN BOOK (APC II) WITH LEFT SI JOINT DIASTASIS', plan: 'SYMPHYSEAL PLATING + SI SCREW FIXATION', level: 'V', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Provisionally assessed', anaesPending: 'REPEAT HB' },
      labs: labs(-3, { hb: '8.6' }), opinions: op('GENERAL SURGERY', 'NO INTRA-ABDOMINAL INJURY. FIT FROM SURGICAL SIDE', 60), classif: cls({ youngBurgess: 'APC II', tile: 'B1' }) },
    d16: { ...P, name: 'PRIYA', age: '27', sex: 'F', ipNo: '100216', ward: '90C', doa: iso(-2), status: 'preop', mode: 'INSIDIOUS', history: 'C/O SWELLING AND PAIN LEFT WRIST FOR 6 MONTHS, PROGRESSIVE.',
      diagnosis: 'GIANT CELL TUMOUR (GCT) DISTAL END RADIUS LEFT', plan: 'WIDE EXCISION + FIBULAR GRAFT RECONSTRUCTION LEFT', level: 'IV', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-2),
      invTodo: 'CT CHEST', invAsked: { 'CT CHEST': ago(30) }, classif: cls({ campanacci: 'III', ennekingB: '3' }) },
    d17: { ...P, name: 'MUNIYANDI', age: '61', sex: 'M', ipNo: '100217', ward: '101B', doa: iso(-9), status: 'preop', mode: 'NON-HEALING ULCER', history: 'C/O DISCHARGING ULCER RIGHT FOOT FOR 1 MONTH. K/C/O T2DM, CKD.',
      diagnosis: 'DIABETIC FOOT WITH OSTEOMYELITIS 2ND METATARSAL RIGHT, CKD', plan: 'WOUND DEBRIDEMENT + 2ND RAY AMPUTATION RIGHT', level: 'II', scheme: 'APPROVED',
      comorb: cm(['T2DM', 'INJ. ACTRAPID 8-8-8'], ['CKD', 'NEPHROLOGY FOLLOW-UP']), comorbid: 'T2DM, CKD', work: { ecg: 'Taken', echo: 'EF 50%', anaes: 'Assessed' },
      labs: labs(-9, { creat: '2.4', urea: '68', wbc: '14.2', esr: '86', crp: '48', rbs: '264' }, { creat: '2.1', wbc: '11.8' }), pus: { organism: 'Staphylococcus aureus', sensitive: 'LINEZOLID, DOXYCYCLINE' },
      opinions: op('NEPHROLOGY', 'AVOID NEPHROTOXIC DRUGS. RENAL DOSE ANTIBIOTICS', 80),
      charts: { ...chart('rft', [[-6, { urea: '72', creat: '2.6', na: '134', k: '5.1' }], [-3, { urea: '64', creat: '2.3', na: '136', k: '4.8' }]]),
        ...chart('inflam', [[-8, { esr: '92', crp: '56', wbc: '15.1', wound: 'SLOUGH, PUS DISCHARGE' }], [-2, { esr: '70', crp: '30', wbc: '12.0', wound: 'HEALTHY GRANULATION' }]]),
        ...chart('dm', [[-4, { fbs: '182', ppbs: '256' }], [-2, { fbs: '150', ppbs: '210' }]]) },
      classif: cls({ wagner: '3', cierny: { v: '3 BS', say: '3 BS', items: { a: '3', h: 'BS' } }, waldvogel: 'Vascular insufficiency' }) },
    d19: { ...P, name: 'SAROJA', age: '47', sex: 'F', ipNo: '100219', ward: '500A', doa: iso(-2), status: 'preop', mode: 'INSIDIOUS', history: 'C/O LOW BACK PAIN RADIATING TO RIGHT LEG FOR 8 MONTHS, NOT RELIEVED BY CONSERVATIVE TREATMENT.',
      diagnosis: 'L4-L5 PIVD WITH RIGHT L5 RADICULOPATHY', plan: 'L4-L5 DISCECTOMY', level: 'IV', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-2),
      classif: cls({ pfirrmann: 'IV', discMorph: 'Extrusion', odi: { v: '44', score: 44, raw: 20, items: { 0: 3, 1: 2, 2: 3, 3: 2, 4: 2, 5: 2, 6: 1, 8: 2, 9: 3 }, say: '44% — severe disability (9/10 sections)' } }) },
    d20: { ...P, name: 'RAJESH', age: '31', sex: 'M', ipNo: '100220', ward: '90B', doa: iso(-1), status: 'preop', mode: 'OLD OPERATED', history: 'OPERATED FOR FRACTURE BOTH BONES LEG RIGHT 2 YEARS AGO (IMIL NAILING). FRACTURE UNITED. C/O KNEE PAIN.',
      diagnosis: 'UNITED FRACTURE SHAFT OF TIBIA RIGHT WITH IMIL NAIL IN SITU', plan: 'IMPLANT REMOVAL (IMIL NAIL) RIGHT', level: 'II', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-1) },
    // ---------- POST-OP WARD ----------
    d6: { ...P, name: 'KAMALA', age: '66', sex: 'F', ipNo: '100206', ward: '101A', doa: iso(-8), status: 'postop', surgeryDate: iso(-3), mode: 'INSIDIOUS', history: 'C/O PAIN BOTH KNEES FOR 5 YEARS, RIGHT MORE THAN LEFT. DIFFICULTY IN WALKING AND CLIMBING STAIRS.',
      diagnosis: 'PRIMARY OSTEOARTHRITIS BOTH KNEES', plan: 'TKR RIGHT', procedureDone: 'TOTAL KNEE REPLACEMENT RIGHT', implantsUsed: 'CR KNEE (FEMUR SIZE 3, TIBIA SIZE 3, INSERT 10MM), BONE CEMENT 40G',
      surgeon: 'PROF. DEMO', assistants: 'DR. DEMO (PG-2), DR. DEMO (PG-1)', level: 'IV', scheme: 'APPROVED', comorb: cm(['S.HTN', 'T. TELMISARTAN 40MG OD']), comorbid: 'S.HTN',
      work: { ecg: 'Taken', echo: 'EF 62%', anaes: 'Assessed' }, labs: labs(-8, {}, { hb: '10.4', wbc: '9.8' }),
      opNotes: 'UNDER SPINAL ANAESTHESIA, PATIENT IN SUPINE POSITION, TOURNIQUET APPLIED.\nMIDLINE INCISION, MEDIAL PARAPATELLAR ARTHROTOMY.\nDISTAL FEMORAL AND PROXIMAL TIBIAL CUTS MADE, BALANCED FLEXION AND EXTENSION GAPS.\nCR COMPONENTS CEMENTED. PATELLA NOT RESURFACED, DENERVATED.\nWOUND WASHED, CLOSED IN LAYERS OVER DRAIN. STERILE DRESSING APPLIED.',
      tasks: task('DRAIN REMOVAL', true, 30), doneLog: done('KNEE MOBILISATION STARTED', 'DRESSING DONE'), classif: cls({ kl: '4', ahlback: 'III' }) },
    d8: { ...P, name: 'RAJU', age: '40', sex: 'M', ipNo: '100208', ward: '101A', doa: iso(-9), status: 'postop', surgeryDate: iso(-5), mode: 'RTA — TWO WHEELER', history: 'H/O RTA (TWO WHEELER VS LORRY). C/O PAIN AND DEFORMITY RIGHT THIGH.',
      diagnosis: 'CLOSED FRACTURE SHAFT OF FEMUR RIGHT', plan: 'CRIF WITH IMIL NAILING RIGHT', procedureDone: 'CRIF WITH IMIL FEMUR NAILING RIGHT', implantsUsed: 'IMIL FEMUR NAIL 11 X 380 MM, 2 X 4.9MM PROXIMAL, 2 X 4.9MM DISTAL LOCKING BOLTS',
      surgeon: 'DR. DEMO (ASST. PROF)', assistants: 'DR. DEMO (PG-3)', level: 'III', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-9),
      opNotes: 'UNDER SPINAL ANAESTHESIA, PATIENT IN SUPINE POSITION ON FRACTURE TABLE.\nCLOSED REDUCTION UNDER C-ARM.\nENTRY THROUGH PIRIFORMIS FOSSA, GUIDE WIRE PASSED, SEQUENTIAL REAMING DONE.\n11 X 380MM IMIL NAIL INSERTED.\n2 X 4.9MM LOCKING BOLTS USED FOR PROXIMAL AND 2 FOR DISTAL LOCKING.\nWOUND CLOSED IN LAYERS.',
      invTodo: 'CHECK X-RAY', invAsked: { 'CHECK X-RAY': ago(24) }, classif: cls({ winquist: 'II', ao32: 'B2' }) },
    d23: { ...P, name: 'PARVATHI', age: '64', sex: 'F', ipNo: '100223', ward: '101A', doa: iso(-6), status: 'postop', surgeryDate: iso(-2), mode: 'FALL ON OUTSTRETCHED HAND',
      diagnosis: 'CLOSED 3-PART PROXIMAL HUMERUS FRACTURE RIGHT', plan: 'ORIF WITH PHILOS PLATING RIGHT', procedureDone: 'ORIF WITH PHILOS PLATING RIGHT', implantsUsed: 'PHILOS 3 HOLE, 6 LOCKING HEAD SCREWS, 3 CORTICAL SCREWS',
      surgeon: 'DR. DEMO (ASST. PROF)', assistants: 'DR. DEMO (PG-1)', level: 'III', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-6), classif: cls({ neer: '3-part' }) },
    // ---------- TRANSFERRED OUT / RETAINED ----------
    d9: { ...P, name: 'GANESH', age: '50', sex: 'M', ipNo: '100209', ward: '500B', doa: iso(-6), status: 'plastic', plastic: { out: iso(-2), at: ago(48), by: BY, from: 'preop' }, mode: 'RTA — TWO WHEELER',
      history: 'H/O RTA. WOUND 12 X 6 CM OVER ANTERIOR LEG WITH EXPOSED BONE, PERIOSTEAL STRIPPING.',
      diagnosis: 'COMPOUND GRADE IIIB FRACTURE BOTH BONES LEG LEFT', plan: 'WOUND DEBRIDEMENT + EXTERNAL FIXATION, FLAP COVER BY PLASTIC SURGERY', procedureDone: 'WOUND DEBRIDEMENT + AO EXTERNAL FIXATION LEFT', surgeryDate: iso(-5),
      implantsUsed: '4 X 4.5MM SCHANZ PINS, AO CLAMPS, AO RODS', level: 'III', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-6, { wbc: '13.1', esr: '64', crp: '38' }),
      pus: { organism: 'Pseudomonas aeruginosa', sensitive: 'PIPERACILLIN-TAZOBACTAM, AMIKACIN' }, opinions: op('PLASTIC SURGERY', 'ACCEPTED FOR FLAP COVER', 60),
      charts: chart('inflam', [[-5, { esr: '70', crp: '42', wbc: '14.0', wound: 'CONTAMINATED' }], [-2, { esr: '58', crp: '24', wbc: '11.2', wound: 'CLEAN, BONE EXPOSED' }]]),
      classif: cls({ gustilo: 'IIIB', mess: { v: '6', score: 6, items: { energy: 3, isch: 1, six: false, shock: 1, age: 1 }, say: '6 — salvage (under 7)' }, ao42: 'C3' }) },
    d10: { ...P, name: 'VALLI', age: '78', sex: 'F', ipNo: '100210', ward: '101A', doa: iso(-7), status: 'sicu', sicu: { out: iso(-1), at: ago(24), by: BY, from: 'postop' }, surgeryDate: iso(-2),
      diagnosis: 'CLOSED FRACTURE NECK OF FEMUR RIGHT', procedureDone: 'CEMENTED BIPOLAR HEMIARTHROPLASTY RIGHT', comorb: cm(['CAD', 'T. ECOSPRIN 75MG OD'], ['S.HTN', 'T. AMLODIPINE 5MG OD']), comorbid: 'CAD, S.HTN',
      level: 'III', scheme: 'APPROVED', work: { ecg: 'Taken', echo: 'EF 40%', anaes: 'Assessed' }, labs: labs(-7, { hb: '8.9' }), classif: cls({ garden: 'III' }) },
    d18: { ...P, name: 'BALU', age: '33', sex: 'M', ipNo: '100218', ward: '500B', doa: iso(-3), status: 'neuro', neuro: { out: iso(-1), at: ago(24), by: BY, from: 'preop' }, mode: 'DIVING INTO SHALLOW WELL',
      history: 'H/O DIVING INTO A SHALLOW WELL. C/O NECK PAIN, WEAKNESS ALL FOUR LIMBS.',
      diagnosis: 'C5-C6 BILATERAL FACET DISLOCATION WITH INCOMPLETE QUADRIPARESIS', plan: 'ANTERIOR CERVICAL DISCECTOMY AND FUSION C5-C6', level: 'V', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-3),
      classif: cls({ aoSub: { v: 'C F4 N3', say: 'C F4 N3', items: { m: 'C', f: 'F4', n: 'N3' } }, slic: { v: '8', score: 8, items: { m: 4, dlc: 2, neuro: 3 }, say: '8 — operative (5 or more)' }, frankel: 'C' }) },
    d22: { ...P, name: 'BABY OF REVATHI', age: '0.3', sex: 'M', ipNo: '100222', ward: '90C', doa: iso(-10), status: 'retained', retained: { out: iso(-4), at: ago(96), by: BY, from: 'preop' }, attender: 'REVATHI (MOTHER)',
      history: 'BOTH FEET TURNED INWARDS SINCE BIRTH. ON PONSETI CASTING.', diagnosis: 'BILATERAL CTEV (IDIOPATHIC)', plan: 'PONSETI CASTING + PERCUTANEOUS TENOTOMY', level: 'I', scheme: 'NO SCHEME', schemeReason: 'NOT REQUIRED (CONSERVATIVE)',
      work: {}, labs: labs(-10), classif: cls({ pirani: { v: '4.5', score: 4.5, say: '4.5 / 6' } }) },
    // ---------- DISCHARGED (for Records, Research, Census) ----------
    d21: { ...P, name: 'ANBU', age: '55', sex: 'M', ipNo: '100221', ward: '101A', doa: iso(-12), status: 'discharged', surgeryDate: iso(-8), mode: 'FALL ON OUTSTRETCHED HAND',
      history: 'H/O FALL ON OUTSTRETCHED HAND. C/O PAIN, SWELLING, DINNER FORK DEFORMITY LEFT WRIST.',
      diagnosis: 'CLOSED INTRA-ARTICULAR FRACTURE DISTAL END RADIUS LEFT', plan: 'ORIF WITH VOLAR LOCKING PLATE LEFT', procedureDone: 'ORIF WITH VOLAR LOCKING PLATE LEFT', implantsUsed: '2.4MM VOLAR LOCKING PLATE, 4 LOCKING + 3 CORTICAL SCREWS',
      surgeon: 'DR. DEMO (ASST. PROF)', assistants: 'DR. DEMO (PG-2)', level: 'III', scheme: 'APPROVED', work: { ecg: 'Taken', anaes: 'Assessed' }, labs: labs(-12),
      opNotes: 'UNDER BRACHIAL BLOCK, SUPINE WITH ARM ON HAND TABLE.\nMODIFIED HENRY VOLAR APPROACH, PQ ELEVATED.\nFRACTURE REDUCED AND HELD WITH VOLAR LOCKING PLATE.\nPQ REPAIRED, WOUND CLOSED IN LAYERS.',
      discharge: { disposition: 'discharge', dod: iso(-3) }, classif: cls({ frykman: 'VII', fernandez: 'III', ao23: 'C2', melone: 'IIA' }) },
  };

  // ASIA exams for the spine patients (worked out with the app's own calculator)
  function asiaEx(upto, over = {}, meta = {}) {
    const L = Classify.LEVELS, K = Classify.KEY, n = L.indexOf(upto);
    const ex = { R: { m: {}, lt: {}, pp: {} }, L: { m: {}, lt: {}, pp: {} }, vac: 'No', dap: 'No', bcr: 'Present', ...meta };
    for (const s of ['R', 'L']) L.forEach((l, i) => { const ok = i <= n; ex[s].lt[l] = ok ? '2' : '0'; ex[s].pp[l] = ok ? '2' : '0'; if (K[l]) ex[s].m[l] = ok ? '5' : '0'; });
    for (const [path, v] of Object.entries(over)) { const [s, k, l] = path.split('.'); if (s === 'vac' || s === 'dap' || s === 'bcr') ex[s] = v; else ex[s][k][l] = v; }
    const r = Classify.asiaCalc(ex);
    ex.res = { ais: r.ais, nli: r.nli, uems: r.uems, lems: r.lems, lt: r.R.lt + r.L.lt, pp: r.R.pp + r.L.pp, sl: `${r.R.sl}/${r.L.sl}`, ml: `${r.R.ml}/${r.L.ml}` };
    return { at: Date.now(), by: BY, note: '', ...ex };
  }

  async function seed() {
    const cases = JSON.parse(JSON.stringify(CASES));
    try {
      const sp = { 'R.lt.S4-5': '1', 'L.lt.S4-5': '1', 'R.lt.L1': '1', 'L.lt.L1': '1' };
      cases.d4.asia = { a1: asiaEx('T12', { ...sp, bcr: 'Absent' }, { date: iso(-4), when: 'Admission' }) };
      cases.d18.asia = { a1: asiaEx('C5', { 'R.m.C6': '3', 'L.m.C6': '3', 'R.m.C7': '2', 'L.m.C7': '2', 'R.m.L3': '2', 'L.m.L3': '1', 'R.m.L4': '2', 'L.m.L4': '1', 'R.lt.S4-5': '1', 'L.lt.S4-5': '1', 'R.pp.S4-5': '1', vac: 'Yes', dap: 'Yes' }, { date: iso(-3), when: 'Admission' }) };
    } catch { /* classify.js missing: no ASIA */ }
    for (const [id, c] of Object.entries(cases)) Store.create('cases', id, { ...c, specs: specsOf(c) });
    Store.setMeta({ capsV1: true, doaFix1103: true, peopleV1: true });
    Store.create('updates', 'u1', { caseId: 'd1', name: 'MURUGAN', text: 'CBC: Hb 10.1, RBS 168', by: 'DR. DEMO (House Surgeon)', role: 'hs', at: ago(2) });
    Store.create('updates', 'u2', { caseId: 'd6', name: 'KAMALA', text: 'DRAIN REMOVAL — done', by: 'DR. DEMO (House Surgeon)', role: 'hs', at: ago(1) });
    Store.create('updates', 'u3', { caseId: 'd17', name: 'MUNIYANDI', text: 'RFT: urea 64, creat 2.1', by: 'DR. DEMO (House Surgeon)', role: 'hs', at: ago(5) });
    const real = await stagedLoad();
    for (const [id, kind, label, broken] of PICS) {
      const r = real[slotKey(id, kind, label)];
      if (r) await Store.addImage(id, kind, r.data, label);
      else if (broken !== null) await Store.addImage(id, kind, film(label, broken !== false), 'DEMO');
    }
  }

  // ---- Real pictures in the demo: on "Start demo mode" (still in the real app) the unit's own uploaded pictures are
  // matched to the demo patients by diagnosis + picture type and copied into a small database on this phone
  // (ward-demo-pics). The demo then uses them instead of the drawn films. Nothing is uploaded anywhere.
  // [case, kind, label, broken?] — broken: null = only if a real picture is found (no drawn film)
  const PICS = [
    ['d1', 'xray', 'X-RAY PELVIS WITH BOTH HIPS'], ['d2', 'xray', 'X-RAY RIGHT HIP'], ['d2', 'ct', 'CT RIGHT HIP'], ['d3', 'xray', 'X-RAY RIGHT FOREARM'],
    ['d4', 'xray', 'X-RAY DL SPINE'], ['d4', 'ct', 'CT DL SPINE'], ['d4', 'mri', 'MRI DL SPINE'], ['d5', 'xray', 'X-RAY LEFT ELBOW'], ['d7', 'mri', 'MRI LEFT KNEE', false],
    ['d11', 'xray', 'X-RAY RIGHT KNEE'], ['d11', 'ct', 'CT RIGHT KNEE'], ['d12', 'xray', 'X-RAY RIGHT ANKLE'], ['d13', 'xray', 'X-RAY LEFT HEEL'], ['d13', 'ct', 'CT LEFT CALCANEUM'],
    ['d14', 'xray', 'X-RAY PELVIS'], ['d14', 'ct', 'CT PELVIS'], ['d15', 'xray', 'X-RAY PELVIS'], ['d16', 'xray', 'X-RAY LEFT WRIST'], ['d16', 'mri', 'MRI LEFT WRIST', false],
    ['d17', 'wound', 'WOUND RIGHT FOOT', false], ['d17', 'xray', 'X-RAY RIGHT FOOT'], ['d19', 'mri', 'MRI LS SPINE', false], ['d20', 'xray', 'X-RAY RIGHT LEG (NAIL IN SITU)', false],
    ['d6', 'xray', 'PRE-OP X-RAY KNEE', false], ['d6', 'poxray', 'POST-OP X-RAY KNEE', false], ['d8', 'xray', 'X-RAY RIGHT FEMUR'], ['d8', 'poxray', 'POST-OP X-RAY FEMUR', false],
    ['d23', 'xray', 'X-RAY RIGHT SHOULDER'], ['d23', 'poxray', 'POST-OP X-RAY SHOULDER', false], ['d9', 'wound', 'WOUND LEFT LEG', false], ['d9', 'xray', 'X-RAY LEFT LEG'],
    ['d10', 'poxray', 'POST-OP X-RAY HIP', false], ['d18', 'xray', 'X-RAY CERVICAL SPINE'], ['d18', 'mri', 'MRI CERVICAL SPINE'], ['d21', 'xray', 'X-RAY LEFT WRIST'], ['d21', 'poxray', 'POST-OP X-RAY WRIST', false],
    // real pictures only
    ['d1', 'ct', 'CT HIP', null], ['d3', 'prxray', 'POST-REDUCTION X-RAY FOREARM', null], ['d5', 'prxray', 'POST-REDUCTION X-RAY ELBOW', null], ['d7', 'xray', 'X-RAY LEFT KNEE', null],
    ['d10', 'xray', 'PRE-OP X-RAY HIP', null], ['d12', 'ct', 'CT ANKLE', null], ['d15', 'ct', 'CT PELVIS', null], ['d19', 'xray', 'X-RAY LS SPINE', null], ['d22', 'wound', 'CLINICAL PICTURE FEET', null],
    ['d8', 'powound', 'POST-OP WOUND THIGH', null], ['d6', 'powound', 'POST-OP WOUND KNEE', null], ['d9', 'xray', 'X-RAY LEG WITH EXTERNAL FIXATOR', null], ['d17', 'mri', 'MRI FOOT', null],
    ['d11', 'mri', 'MRI KNEE', null], ['d16', 'ct', 'CT WRIST', null], ['d21', 'xray', 'X-RAY WRIST LATERAL', null], ['d23', 'ct', 'CT SHOULDER', null],
  ];
  // what a real case must say (diagnosis, plan, procedure) to lend its pictures to each demo patient
  const MATCH = {
    d1: [/NECK OF (THE )?FEMUR|\bNOF\b|FEMORAL NECK|SUBCAPITAL|TRANSCERVICAL/, /INTERTROCH|TROCHANTER/],
    d2: [/INTER ?TROCH|\bIT\b.*(FRACTURE|#)|PERTROCH|TROCHANTERIC/],
    d3: [/BOTH BONES?.*FOREARM|FOREARM.*BOTH BONES?|RADIUS.*ULNA|ULNA.*RADIUS|BBFA/],
    d4: [/BURST|WEDGE COMPRESSION|\b(D|T)1[0-2]\b|\bL[1-2]\b.*(FRACTURE|#)|DORSO ?LUMBAR|THORACO ?LUMBAR/, /SPINE|SPINAL|VERTEBRA/],
    d5: [/SUPRACONDYLAR.*HUMERUS|HUMERUS.*SUPRACONDYLAR|SCH\b/],
    d6: [/\bTKR\b|\bTKA\b|TOTAL KNEE|KNEE REPLACEMENT|OA (OF )?(BOTH |B\/L |RIGHT |LEFT |RT |LT )?KNEE|OSTEOARTHRITIS.*KNEE/],
    d7: [/\bACL\b|ANTERIOR CRUCIATE|MENISC/],
    d8: [/SHAFT.*FEMUR|FEMUR.*SHAFT|FEMORAL SHAFT|SUBTROCH/],
    d9: [/GUSTILO|OPEN.*(TIBIA|LEG)|COMPOUND.*(TIBIA|LEG)|IIIB/, /SHAFT.*TIBIA|TIBIA.*SHAFT|BOTH BONES?.*LEG/],
    d10: [/HEMI ?ARTHROPLASTY|BIPOLAR|AUSTIN MOORE|\bAMP\b|\bTHR\b|TOTAL HIP/, /NECK OF (THE )?FEMUR|\bNOF\b/],
    d11: [/PLATEAU|SCHATZKER|BICONDYLAR.*TIBIA/],
    d12: [/MALLEOL|ANKLE|PILON|WEBER/],
    d13: [/CALCAN/],
    d14: [/ACETAB/],
    d15: [/PELVI|PUBIC|PUBIS|SACRO ?ILIAC|\bSI JOINT|OPEN BOOK|SYMPHYSIS/],
    d16: [/GIANT CELL|\bGCT\b|TUMOU?R|OSTEOSARCOMA|ENCHONDROMA|CYST|NEOPLAS|METASTA/],
    d17: [/DIABETIC FOOT|ULCER|OSTEOMYELITIS|CELLULITIS|ABSCESS|GANGRENE|INFECT/],
    d18: [/CERVICAL|\bC[2-7]\b.*(FRACTURE|#|DISLOCATION|LISTHESIS)|QUADRI/],
    d19: [/PIVD|DISC (PROLAPSE|BULGE|HERNIA)|LUMBAR CANAL|\bLCS\b|LISTHESIS|SCIATICA/, /LUMBAR|LS SPINE/],
    d20: [/IMPLANT (EXIT|REMOVAL)|REMOVAL OF IMPLANT|\bROI\b|NAIL IN SITU/],
    d21: [/DISTAL (END )?(OF )?RADIUS|\bDER\b|COLLES|SMITH|BARTON|WRIST/],
    d22: [/CTEV|CLUB ?FOOT|TALIPES/],
    d23: [/PROXIMAL (END )?(OF )?HUMERUS|NECK OF HUMERUS|SURGICAL NECK|PHILOS|GREATER TUBEROSITY/, /HUMERUS|SHOULDER/],
  };
  const SAME = { xray: ['xray', 'prxray'], prxray: ['prxray'], ct: ['ct'], mri: ['mri'], wound: ['wound'], poxray: ['poxray'], powound: ['powound'] };
  const slotKey = (id, kind, label) => `${id}|${kind}|${label}`;
  let sdbP = null;
  function sdb() {
    sdbP ||= new Promise((res, rej) => {
      const r = indexedDB.open('ward-demo-pics', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('pics', { keyPath: 'k' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return sdbP;
  }
  async function sdo(method, arg) {
    const db = await sdb();
    return new Promise((res, rej) => {
      const tx = db.transaction('pics', method === 'getAll' ? 'readonly' : 'readwrite');
      const r = tx.objectStore('pics')[method](arg);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  async function stagedLoad() {
    try { return Object.fromEntries((await sdo('getAll')).map((r) => [r.k, r])); } catch { return {}; }
  }
  const caseText = (c) => [c.diagnosis, c.plan, c.procedure, c.procedureDone].filter(Boolean).join(' ').toUpperCase();
  // Which real pictures would go where: [{ k, src, kind }] — the best fitting unused picture per demo slot.
  function planReal(cases) {
    const all = Object.entries(cases || {}).filter(([, c]) => c && c.images && Object.keys(c.images).length);
    const used = new Set();
    const out = [];
    for (const [id, kind, label] of PICS) {
      const res = MATCH[id] || [];
      let pick = null;
      // first regex is the exact fracture / disease, later ones are looser fallbacks
      for (const re of res) {
        for (const [, c] of all) {
          if (!re.test(caseText(c))) continue;
          const imgs = Object.entries(c.images).filter(([iid, m]) => !used.has(iid) && SAME[kind].includes(m?.kind)).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
          if (imgs.length) { pick = imgs[0][0]; break; }
        }
        if (pick) break;
      }
      if (pick) { used.add(pick); out.push({ k: slotKey(id, kind, label), src: pick, kind }); }
    }
    return out;
  }
  // Copy them onto this phone (run while signed in, before switching to the demo). Old copies are replaced.
  async function collectReal(onProgress) {
    const plan = planReal(Store.cases);
    try { await sdo('clear'); } catch { return 0; }
    let done = 0, got = 0;
    const todo = plan.slice();
    const work = async () => {
      while (todo.length) {
        const p = todo.shift();
        const data = await Promise.race([Store.getImage(p.src).catch(() => null), new Promise((r) => setTimeout(() => r(null), 25000))]);
        if (data) { await sdo('put', { k: p.k, data, kind: p.kind }).catch(() => {}); got++; }
        onProgress?.(++done, plan.length);
      }
    };
    await Promise.all([work(), work(), work(), work()]);
    return got;
  }
  async function realCount() { return Object.keys(await stagedLoad()).length; }
  async function clearReal() { try { await sdo('clear'); } catch { /* ignore */ } }

  return { seed, collectReal, realCount, clearReal, planReal };
})();
