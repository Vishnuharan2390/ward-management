// Printable forms (A4 PDF, jsPDF): the ODI questionnaire with the patient's details (blank boxes, or ticked when
// answers are given) and the ASIA (ISNCSCI) chart (filled from an exam, or blank). Used by js/classify.js.
const FormsPdf = (() => {
  const HOSP = 'GOVERNMENT RAJAJI HOSPITAL, MADURAI';
  const DEPT = 'DEPARTMENT OF ORTHOPAEDICS AND TRAUMATOLOGY';
  const up = (s) => String(s || '').toUpperCase();
  const ageSexOf = (c) => [c.age, c.sex].filter(Boolean).join('/');
  const fileName = (what, c) => `${what} ${up(c.name || 'BLANK').replace(/[\\/:*?"<>|]+/g, ' ').trim()}.pdf`;
  function give(doc, name) {
    const file = new File([doc.output('blob')], name, { type: 'application/pdf' });
    if (typeof window.wmOfferFile === 'function') return window.wmOfferFile(file);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = name;
    a.click();
  }
  function header(doc, title, W, M) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(HOSP, W / 2, M + 3, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.text(`${DEPT}${Store.meta?.unitId ? ` — UNIT ${Store.meta.unitId}` : ''}`, W / 2, M + 7, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.text(title, W / 2, M + 14.5, { align: 'center' });
  }
  // a labelled box with the value written in it
  function field(doc, x, y, w, label, value) {
    doc.setDrawColor(90);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, w, 8, 1.2, 1.2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text(label, x + 2, y + 5.3);
    const lw = doc.getTextWidth(label) + 3.5;
    doc.setFont('helvetica', 'normal');
    // shrink long values (a long diagnosis) to fit the one line
    let fs = 9.5;
    const t = String(value || '');
    doc.setFontSize(fs);
    while (fs > 6 && doc.getTextWidth(t) > w - lw - 2) doc.setFontSize((fs -= 0.25));
    doc.text(doc.splitTextToSize(t, w - lw - 2)[0] || '', x + lw, y + 5.4);
  }
  const box = (doc, x, y, s, ticked) => {
    doc.setDrawColor(40);
    doc.setLineWidth(0.3);
    doc.rect(x, y, s, s);
    if (ticked) {
      doc.setLineWidth(0.6);
      doc.line(x + 0.6, y + s * 0.55, x + s * 0.4, y + s - 0.6);
      doc.line(x + s * 0.4, y + s - 0.6, x + s - 0.4, y + 0.5);
    }
  };

  // ---- ODI ----------------------------------------------------------------------------------------------
  // answers: { sectionIndex: 0–5 } (optional); date: ISO (optional)
  function odi(c, answers = null, date = '') {
    const def = Classify.DEF.odi;
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const W = 210, H = 297, M = 10;
    header(doc, 'OSWESTRY DISABILITY INDEX', W, M);
    let y = M + 19;
    const half = (W - 2 * M - 4) / 2;
    field(doc, M, y, half, 'Name:', [up(c.name), ageSexOf(c)].filter(Boolean).join('  '));
    field(doc, M + half + 4, y, half, 'Date:', date ? fmtDate(date) : '');
    y += 10;
    field(doc, M, y, half, 'IP No:', c.ipNo || '');
    field(doc, M + half + 4, y, half, 'Diagnosis:', up(c.diagnosis));
    y += 11;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    const ins = doc.splitTextToSize('Instructions: Please select the statement that best describes how your lower back feels whenever you do the ten different activities arranged below. Please carefully think about how your lower back feels and don\'t exaggerate your pain and discomfort. Once you\'ve answered this questionnaire, submit this to your doctor / attending physician so they can calculate your score.', W - 2 * M);
    doc.text(ins, M, y + 2.5);
    y += ins.length * 3.3 + 3;
    // sections in two columns; shrink the type until all five rows fit
    const top = y;
    const foot = 22;
    let fs = 8.4;
    const layout = (dry) => {
      let yy = top;
      const lh = fs * 0.42;
      for (let r = 0; r < 5; r++) {
        const hs = [0, 1].map((col) => {
          const [, st] = def.items[r * 2 + col];
          return 7 + st.reduce((a, t) => a + doc.setFontSize(fs).splitTextToSize(t, half - 11).length * lh + 1.1, 0) + 1.5;
        });
        const h = Math.max(...hs);
        if (!dry) {
          [0, 1].forEach((col) => {
            const i = r * 2 + col;
            const [label, st] = def.items[i];
            const x = M + col * (half + 4);
            doc.setDrawColor(60);
            doc.setLineWidth(0.35);
            doc.roundedRect(x, yy, half, h, 1.5, 1.5);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(fs + 1);
            doc.text(`Section ${i + 1} – ${label}`, x + half / 2, yy + 5, { align: 'center' });
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(fs);
            let ty = yy + 8.2;
            st.forEach((t, n) => {
              const lines = doc.splitTextToSize(t, half - 11);
              const ticked = answers && answers[i] === n;
              box(doc, x + 2.5, ty - 2.6, 3.2, ticked);
              if (ticked) doc.setFont('helvetica', 'bold');
              doc.text(lines, x + 7.5, ty);
              doc.setFont('helvetica', 'normal');
              ty += lines.length * lh + 1.1;
            });
          });
        }
        yy += h + 2.5;
      }
      return yy;
    };
    while (layout(true) > H - M - foot && fs > 6.5) fs -= 0.2;
    y = layout(false);
    // score line
    const done = answers ? Object.values(answers).filter((v) => v != null) : [];
    const raw = done.reduce((a, b) => a + b, 0);
    const pc = done.length ? Math.round((raw / (5 * done.length)) * 100) : null;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const sy = Math.min(y + 4, H - M - 12);
    doc.text(`Score: ${pc != null ? raw : '_____'} / ${pc != null ? 5 * done.length : '_____'}  =  ${pc != null ? pc + '%' : '_____ %'}${pc != null ? `   (${def.say(pc).replace(/^\d+% — /, '')})` : ''}`, M, sy);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    const how = doc.splitTextToSize('Each section 0 (first statement) – 5 (last). Score = total ÷ (5 × sections answered) × 100. 0–20% minimal, 21–40% moderate, 41–60% severe, 61–80% crippled, 81–100% bed-bound.', W - 2 * M);
    doc.text(how, M, sy + 4.5);
    doc.text('Fairbank JC, Pynsent PB. The Oswestry Disability Index. Spine 2000;25(22):2940–52.', M, sy + 4.5 + how.length * 3);
    give(doc, fileName('ODI', c));
  }

  // ---- ASIA (ISNCSCI) chart --------------------------------------------------------------------------------
  // ex: an exam { date, when, R:{m,lt,pp}, L:{…}, vac, dap, note } or null for a blank chart
  function asia(c, ex = null) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const W = 210, M = 9;
    const L = Classify.LEVELS, K = Classify.KEY;
    header(doc, 'ASIA CHART — ISNCSCI', W, M);
    let y = M + 19;
    const q = (W - 2 * M - 6) / 3;
    field(doc, M, y, q * 1.3, 'Name:', [up(c.name), ageSexOf(c)].filter(Boolean).join('  '));
    field(doc, M + q * 1.3 + 3, y, q * 0.7, 'IP No:', c.ipNo || '');
    field(doc, M + q * 2 + 6, y, q, 'Date / exam:', ex ? `${fmtDate(ex.date)}  ${up(ex.when || '')}` : '');
    y += 10;
    field(doc, M, y, W - 2 * M, 'Diagnosis:', up(c.diagnosis));
    y += 11;
    // ---- the grid (left part of the page)
    const v = (side, kind, l) => (ex ? String(ex[side]?.[kind]?.[l] ?? '') : '');
    const cw = 10.5, lvW = 34, gx = M;
    const cols = [['R', 'm', 'MOTOR'], ['R', 'lt', 'LT'], ['R', 'pp', 'PP'], null, ['L', 'lt', 'LT'], ['L', 'pp', 'PP'], ['L', 'm', 'MOTOR']];
    const xs = [];
    let xx = gx;
    cols.forEach((col) => { xs.push(xx); xx += col ? cw : lvW; });
    const gw = xx - gx;
    const rh = 5.75;
    doc.setLineWidth(0.25);
    doc.setDrawColor(60);
    doc.setFillColor(19, 41, 75);
    doc.rect(gx, y, gw, 5.5, 'F');
    doc.setTextColor(255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('RIGHT', gx + cw * 1.5, y + 3.9, { align: 'center' });
    doc.text('LEFT', xs[4] + cw * 1.5, y + 3.9, { align: 'center' });
    doc.text('LEVEL / KEY MUSCLE', xs[3] + lvW / 2, y + 3.9, { align: 'center' });
    doc.setTextColor(0);
    y += 5.5;
    doc.setFontSize(6.5);
    cols.forEach((col, i) => { if (col) doc.text(col[2], xs[i] + cw / 2, y + 3.4, { align: 'center' }); });
    doc.rect(gx, y, gw, 4.8);
    y += 4.8;
    const gridTop = y;
    L.forEach((l, r) => {
      const ry = y + r * rh;
      if (K[l]) { doc.setFillColor(232, 238, 248); doc.rect(gx, ry, gw, rh, 'F'); }
      cols.forEach((col, i) => {
        const x = xs[i];
        const w = col ? cw : lvW;
        if (col && col[1] === 'm' && !K[l]) { doc.setFillColor(205, 205, 205); doc.rect(x, ry, w, rh, 'F'); }
        doc.rect(x, ry, w, rh);
        if (!col) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8.5);
          doc.text(l, x + 1.5, ry + 4);
          if (K[l]) { doc.setFont('helvetica', 'normal'); doc.setFontSize(6.2); doc.text(K[l], x + 10, ry + 3.9); }
        } else if (!(col[1] === 'm' && !K[l])) {
          const t = v(col[0], col[1], l);
          if (t) {
            const low = !/NT/i.test(t) && (col[1] === 'm' ? +t < 5 : +t < 2);
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9);
            if (low) doc.setTextColor(192, 0, 0);
            doc.text(t, x + w / 2, ry + 4.1, { align: 'center' });
            doc.setTextColor(0);
          }
        }
      });
    });
    y = gridTop + L.length * rh;
    // totals row
    const r = ex ? Classify.asiaCalc(ex) : null;
    doc.setFillColor(245, 245, 245);
    doc.rect(gx, y, gw, 11, 'F');
    doc.rect(gx, y, gw, 11);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.text('TOTALS', xs[3] + lvW / 2, y + 4, { align: 'center' });
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.3);
    doc.text('UE (max 25) · LE (max 25) · LT / PP (max 56)', xs[3] + lvW / 2, y + 8, { align: 'center' });
    const tot = (i, a, b) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.text(a, xs[i] + cw / 2, y + 4.3, { align: 'center' });
      if (b != null) doc.text(b, xs[i] + cw / 2, y + 8.6, { align: 'center' });
    };
    if (r) {
      tot(0, `UE ${r.R.ue}`, `LE ${r.R.le}`); tot(1, String(r.R.lt)); tot(2, String(r.R.pp));
      tot(4, String(r.L.lt)); tot(5, String(r.L.pp)); tot(6, `UE ${r.L.ue}`, `LE ${r.L.le}`);
    }
    const gridEnd = y + 11;
    // ---- right panel
    const px = gx + gw + 5, pw = W - M - px;
    let py = gridTop - 10.3;
    const panel = (title, lines, h, fill) => {
      doc.setDrawColor(60);
      doc.setLineWidth(0.3);
      if (fill) { doc.setFillColor(...fill); doc.rect(px, py, pw, h, 'F'); }
      doc.rect(px, py, pw, h);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.text(title, px + 2, py + 4.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6.6);
      let ly = py + 8;
      lines.forEach((t) => { const s = doc.splitTextToSize(t, pw - 4); doc.text(s, px + 2, ly); ly += s.length * 2.8 + 0.3; });
      py += h + 2.5;
    };
    panel('MOTOR (key muscles)', ['0 total paralysis', '1 palpable / visible contraction', '2 active movement, gravity eliminated', '3 active movement against gravity', '4 against some resistance', '5 normal (full resistance)', 'NT not testable'], 29);
    panel('SENSORY (LT = light touch, PP = pin prick)', ['0 absent', '1 altered (impaired / hypersensitive)', '2 normal', 'NT not testable'], 19);
    const yn = (k) => (ex && ex[k] ? up(ex[k]) : 'YES / NO');
    panel('ANORECTAL', [`VAC (voluntary anal contraction): ${yn('vac')}`, `DAP (deep anal pressure): ${yn('dap')}`, `Bulbocavernosus reflex: ${ex?.bcr ? up(ex.bcr) : 'PRESENT / ABSENT'}`], 16);
    const res = r ? [
      `Sensory level  R ${r.R.sl}   L ${r.L.sl}`,
      `Motor level  R ${r.R.ml}   L ${r.L.ml}`,
      `Neurological level of injury (NLI): ${r.nli === 'INT' ? 'INTACT' : r.nli}`,
      `${r.complete ? 'COMPLETE' : 'INCOMPLETE'}`,
      `UEMS ${r.uems} / 50   ·   LEMS ${r.lems} / 50`,
      `LT ${r.R.lt + r.L.lt} / 112   ·   PP ${r.R.pp + r.L.pp} / 112`,
      ...(r.complete ? [`ZPP sensory R ${r.R.zs}  L ${r.L.zs}`, `ZPP motor R ${r.R.zm}  L ${r.L.zm}`] : []),
    ] : ['Sensory level  R ____  L ____', 'Motor level  R ____  L ____', 'NLI: ________', 'Complete / Incomplete', 'UEMS ____ / 50   LEMS ____ / 50', 'LT ____ / 112   PP ____ / 112', 'ZPP (in complete injuries): ________'];
    panel('CLASSIFICATION', res, 8 + res.length * 3.1 + 2, [250, 250, 245]);
    // AIS grade
    doc.setFillColor(...(r ? (/[DE]/.test(r.ais) ? [0, 100, 0] : r.ais === 'C' ? [224, 138, 0] : [192, 0, 0]) : [255, 255, 255]));
    doc.rect(px, py, pw, 14, r ? 'F' : 'S');
    doc.setTextColor(r ? 255 : 0);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text('ASIA IMPAIRMENT SCALE (AIS)', px + pw / 2, py + 4.5, { align: 'center' });
    doc.setFontSize(r ? 16 : 11);
    doc.text(r ? r.ais : 'A   B   C   D   E', px + pw / 2, py + 11.5, { align: 'center' });
    doc.setTextColor(0);
    py += 16.5;
    panel('AIS GRADES', [
      'A Complete: no sensory or motor function in S4-5.',
      'B Sensory incomplete: sensory but no motor function below the NLI, incl. S4-5; no motor > 3 levels below the motor level.',
      'C Motor incomplete: motor function below the NLI; fewer than half the key muscles below the NLI have grade 3 or more.',
      'D Motor incomplete: at least half the key muscles below the NLI have grade 3 or more.',
      'E Normal sensation and motor in all segments (with prior deficit).',
    ], 36);
    // notes + signature under the grid
    let ny = Math.max(gridEnd, py) + 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('Notes:', M, ny);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    if (ex?.note) doc.text(doc.splitTextToSize(ex.note, W - 2 * M - 14), M + 12, ny);
    else { doc.setDrawColor(150); doc.line(M + 12, ny + 0.5, W - M, ny + 0.5); doc.line(M, ny + 6.5, W - M, ny + 6.5); }
    ny += 13;
    doc.setFontSize(8);
    doc.text(`Examined by: ${ex?.by ? up(ex.by) : '____________________'}`, M, ny);
    doc.text('Signature: ____________________', W - M, ny, { align: 'right' });
    doc.setFontSize(6.5);
    doc.setTextColor(110);
    doc.text('International Standards for Neurological Classification of Spinal Cord Injury (ISNCSCI). Levels / AIS worked out by Callus from the boxes — check before use.', W / 2, 291, { align: 'center' });
    doc.setTextColor(0);
    give(doc, fileName(ex ? 'ASIA CHART' : 'ASIA CHART BLANK', c));
  }

  return { odi, asia };
})();
