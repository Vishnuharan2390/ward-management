// "ℹ How to use this page" — a fold-away box at the bottom of every page (added by render() in js/app.js).
// PageHelp.html(key) → the <details>; keys are chosen in app.js (helpKey). Keep each page's text short: what to tap, in order.
const PageHelp = (() => {
  const H = {
    home: ['Pick the ward you want to work on.', 'Next time the app opens straight on the ward you used last.'],
    cases: [
      '<b>+ New case</b> admits a patient. <b>From PowerPoint</b> / <b>From WhatsApp</b> bring in many at once from the admission day PPT or an exported group chat.',
      'The chips at the top filter by ward / transfer; tap a name to open its e-case sheet.',
      '↑ ↓ change the order (the OT list and wards follow it); <b>Back to DOA order</b> undoes that.',
      'D4 = 4th day since admission, POD 3 = 3rd day after surgery.',
    ],
    ward: [
      '<b>Notebook</b>: type straight into the boxes — Investigation (what to send / repeat) and Opinion / To-do, one per line. A line naming a department becomes an opinion; any other line a pending work. Delete a line when it is done.',
      '<b>Detailed</b> shows the latest value of every investigation; red bold = outside the normal range.',
      '<b>▶ Rounds mode</b>: one patient per card, swipe or use the jump list. Each card has the due-today panel (ESR / qCRP, sugars, RFT, repeat CBC), Deranged values with “Repeat X” chips, chief’s orders, things from earlier rounds with a Work done box, the bed sore check (spine / pelvis) and 📚 classification nudges.',
      '<b>Rearrange</b> / <b>Arrange by bed list</b> set the bed order. <b>Print / PDF</b>, <b>WhatsApp: ward status</b> and <b>pending works</b> make the PDFs for the group.',
      'Tap a name or diagnosis to open the case. (POSTED) and a shaded row = posted for OT.',
    ],
    postward: [
      'Same as the pre-op ward, for operated patients — POD badge beside each name.',
      '<b>▶ Rounds mode</b> for post-op rounds; due-today checks, deranged values, orders and work done as on the pre-op ward.',
      'From a case sheet, <b>Discharge / transfer</b> sends the patient home or to another department.',
    ],
    transfer: [
      'Patients moved out to this department (or retained). They leave the wards and the OT list while here.',
      'Tap a name to open the e-case sheet; its <b>Back to …</b> button returns the patient to the ward.',
    ],
    case: [
      '<b>Edit details</b>: name, IP, ward, diagnosis, history, plan, comorbidities, Aadhaar, procedure done.',
      '<b>Investigations</b>: enter or repeat a set (or read a lab report photo). <b>Monitoring charts</b>: ESR / CRP, sugars, RFT, custom charts.',
      '<b>Opinions</b> and <b>Pending works</b>: tick when done. <b>Radiographs & wound pictures</b>: add X-ray, CT, MRI, wound and post-op pictures (crop or use as is).',
      '<b>Operative details</b>: date, surgeons, implants; the OT notes builder writes the operative notes from the lists.',
      '<b>Classification & scores</b>: Schatzker, Garden, TLICS, ODI… and the ASIA chart for spine cases (📍 Dermatomes on that page).',
      '<b>Transfer to post-op ward</b> after surgery; <b>Discharge / transfer</b> to send home or to another department. <b>WhatsApp</b> shares the case with its photos.',
      '<b>Documents</b> lists everything made for this patient (OT list, consent, discharge…) — tap to make it again.',
    ],
    consult: ['Read-only case sheet: details, investigations, opinions, pictures and operative notes. Swipe pictures to see them all.'],
    form: [
      'Fill what you know — only the name is needed to save. Ward is a list; DOA defaults to today.',
      'Diagnosis and plan drive everything else: consent form, implant suggestions, classifications, ESR / sugar reminders.',
      'Add admission pictures here or later from the e-case sheet. After saving, the app may ask for classifications / scores — skip any you don’t need.',
    ],
    asia: [
      'Enter motor power (0–5) for the key muscles and light touch / pin prick (0, 1, 2) for each level, right and left. Boxes move on by themselves.',
      '<b>Normal down to</b> fills everything above a level as normal and below as absent — then correct the few that differ.',
      'Answer VAC, DAP and the bulbocavernosus reflex; the levels, NLI, motor scores and AIS grade work themselves out.',
      'Tap a level name or <b>📍 Dermatomes</b> to see where to test. <b>Save</b>, then <b>🖨 Print / PDF</b> (or <b>Blank chart</b>).',
      'Due: on admission, day 3 (spinal shock over) and right after surgery.',
    ],
    ot: [
      '<b>Step 1 — pick cases</b>: tick tomorrow’s cases (Standby for maybe). <b>+ Add case to OT list only</b> for someone not on the wards. Hidden cases are at the bottom.',
      '<b>Step 2 — Order & confirm</b>: set the order, check procedure, implants and level (↻ fills them from the database), scheme.',
      '<b>Generate OT list PDF</b> / <b>⬇ Export</b> / <b>WhatsApp OT list PDF</b> — the greeting text is copied for you.',
      '<b>Pre-op imaging PDF</b> and <b>WhatsApp pre-op radiographs</b> (one tap per share). <b>Consent forms (Tamil)</b> → Check before printing (⌨ தமிழ் keyboard) → Make consent forms.',
      '<b>Send to scheme report</b> records the schemes for Unit VI’s weekly report.',
    ],
    deck: [
      'Cases admitted on the chosen day come in automatically; <b>+ Add case</b>, <b>From PowerPoint</b> or <b>📎 Add exported WhatsApp chat</b> for more.',
      'Fill the title slide (professor, DAOS) and <b>Consolidation</b> (<b>Count from cases</b> does it for you). ↑ ↓ to reorder, ✕ to leave a case out.',
      '<b>Show preview</b> to check the slides, then <b>Download PowerPoint</b>.',
    ],
    postop: ['Tick the operated cases to include, check <b>Show preview</b>, then <b>Download PowerPoint</b> — pre-op and post-op X-rays go in from each case’s pictures.'],
    discharge: [
      'Most boxes fill from the case: diagnosis, procedure, course in hospital (↻ auto-write), investigations. Correct anything that is wrong. 🎤 to dictate.',
      'Discharge advice: <b>+ … advice</b> sets (✦ = suggested for this case), Tamil from the English with ↻. Drugs, comorbidity medications and review dates below.',
      '<b>Save draft</b> any time. <b>Save & generate PDF</b> makes the summary; <b>Discharge files</b> has the PPT, pictures and operative notes (Word).',
      '<b>Dispose case</b> to discharge / refer / DAMA — the patient leaves the wards and goes to Records and Research.',
    ],
    import: ['Choose the PowerPoint or WhatsApp export. Check each case found, correct what was misread, then add them.'],
    todo: ['Everything still open on the unit: investigations, opinions, pending works and due-today checks. Tick or type what was done — it shows on the next rounds and in HS updates.'],
    updates: ['Each result, opinion or finished work the house surgeons save appears here live, by day (kept 7 days). Tap a name to open the case; tick “everyone’s” to see all entries.'],
    folders: ['Pick a folder (ward / transfer), then a patient to read the case sheet.'],
    census: [
      'Week / month / year with ‹ › to move. Admissions, operations, discharges, transfers, stays — and breakdowns by mode, specialty, scheme.',
      'Below: delay to surgery, OT efficiency, logbook, implants, antibiogram, outcomes, audit. <b>PDF</b>, <b>PowerPoint</b> or <b>CSV</b> at the top.',
    ],
    records: ['Every document made (OT lists, consents, discharge summaries, decks, reports) by date. Tap one to make it again exactly as it was.'],
    research: [
      'Cases sorted into folders by diagnosis (upper limb, hip, spine, tumour…). Filters: operated only, dates, search.',
      'Open a folder for its cases, each case’s <b>Discharge PPT</b>, all PPTs as a .zip, or the spreadsheet (CSV) with classifications and scores.',
    ],
    spec: ['Your specialty’s cases from every unit — in the wards now, and the weekly (Mon–Sun) report PowerPoint.'],
    scheme: ['Every unit’s OT-list schemes for the week (Mon–Sun) with the reason when there is none. ‹ › to change the week, ⟳ Refresh, then download Word, PDF or PowerPoint.'],
    tasks: [
      'Your own checklist, on this phone. <b>🎤 Speak a to-do</b> and say it in one go — “urgent, call cardiology for Murugan by 4 pm”, “every day at 8 am check drains”, “in 20 minutes recheck BP”, “tomorrow at 9 consent for Lakshmi”. Check what it filled, then <b>+ Add to-do</b>.',
      'Urgent / important = High; “low priority” = Low. “At …” sets an alarm, “by / before …” a deadline (warns 30 min before and at the time), “in … minutes” a timer.',
      '<b>Do next</b> is the one that matters most now: overdue first, then priority and how soon it is due. Tick the box when done; “every day” items come back tomorrow.',
      'Alarms ring with sound while Callus is open, and as a notification in the background (iPhone: open Callus from the Home Screen icon and tap <b>Allow alarms</b>). For one that must ring even when the app is closed, tap <b>📅</b> to put it in the phone calendar.',
    ],
    settings: [
      'Your name and role, the unit’s team (admins), reminders on this phone and the Look (colours).',
      'Fold-away databases: implants, levels of surgery and the unit staff names used on documents.',
      '🎬 Demo mode shows made-up patients for a demonstration; your real data comes back when you leave.',
    ],
  };
  function html(key) {
    const lines = H[key];
    if (!lines) return '';
    return `<details class="page-help" data-keep="page-help"><summary>ℹ How to use this page</summary><ul>${lines.map((l) => `<li>${l}</li>`).join('')}</ul></details>`;
  }
  return { html, keys: Object.keys(H) };
})();
