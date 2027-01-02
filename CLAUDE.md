# Ward Management — notes for Claude

## Publishing (standing instruction from the owner)
- The live site is https://callus-madurai.pages.dev/ (Cloudflare Pages, deploys this branch automatically on
  every push) and also https://vishnuharan2390.github.io/ward-management/ (GitHub Pages),
  built from the branch `claude/preop-case-management-eafzbl`. Work on any other
  branch is NOT live until it is on that branch.
- The owner has said: **publish without asking.** When a change is finished and
  tested, push it to the session's branch and also fast-forward
  `claude/preop-case-management-eafzbl` to it (`git push origin HEAD:claude/preop-case-management-eafzbl`),
  then check the "pages build and deployment" run. Never force-push it; if it
  can't fast-forward, rebase onto it first.

## Releasing
- Every release: `python3 tools/release.py <next number> "<d Mon>"` — bumps the
  title-bar label, every `?v=` and the service-worker cache name in `sw.js`.
- New JS files: add a `<script>` to index.html and the path to `SHELL` in sw.js.
- Phones pick up a release through the ⟳ Reload button / "New version is ready" bar
  (js/update.js), which compares the live index.html version with the running one.

## Testing
- `config.js` has Firebase on (Google sign-in). For headless tests, serve the repo
  (`python3 -m http.server`) and route `config.js` to `firebase: null` (local mode).
- Test phone behaviour with Playwright's `devices['iPhone 13']`.

## Google sign-in on iPhones (v271)
- authDomain ortho-ward-c2e69.firebaseapp.com is third-party to callus-madurai.pages.dev → Safari / Home Screen apps block the popup /
  redirect. Fix = Firebase "option 3": functions/__/auth/[[path]].js (Cloudflare Pages Function) proxies /__/auth/* to firebaseapp.com;
  config.js authProxyHosts lists hosts that use their own address as authDomain (Store initFirebase selfAuth). OFF ([]) until the owner
  adds https://callus-madurai.pages.dev/__/auth/handler to the Google OAuth web client's Authorized redirect URIs (Google Cloud console →
  APIs & Services → Credentials) — then set authProxyHosts: ['callus-madurai.pages.dev']. selfAuth + standalone → signInWithRedirect
  (+ getRedirectResult errors toast); else popup. Both service workers skip /__/ paths. GitHub Pages can't proxy (stays firebaseapp.com).
- Planner: any Google account works (own to-dos, private); not on a team → no ward items, no wall. "Use without signing in" =
  this phone only (planner.nosign; planner.v1.me, taken over + merged with the cloud copy once at first sign-in: data.fromAnon).

## Units (6 in the department)
- Each unit's data lives at `units/ortho-unit-N` (N = position in `UNITS`, js/data.js; Unit I = ortho-unit-1,
  the original data). Everyone is on exactly one unit's team; the app finds it at sign-in (js/store.js chooseUnit).
- Second unit (owner, 26 Dec 2026): a unit's admin can give someone already on another unit's team access to THEIR unit — Settings →
  add the Gmail → "other-unit" → confirm → Store.addSecond (members doc second:true + people.extra/extraBy/extraAt). Two units at most
  (rules refuse a third). ✕ in the second unit removes only people.extra; removing from the home unit makes the second unit home.
  Store.myUnits (chooseUnit/findUnits, cached in localStorage wm.unit.<email>.all) → Settings "Unit" select + Home "switch to Unit X".
  setRole / setAdmin only touch people/ in the home unit. Rules tested on the emulator (24 checks, scratchpad rt/t.mjs).
- Owners (`ownerEmails` in config.js + `owners()` in firestore.rules) open every unit (Settings → Unit) and make
  unit admins. A unit admin manages only that unit's team. `people/{email}` = department directory, one unit each.
- `Store.meta.unitId` is forced to the signed-in unit, so every print/PDF names the right unit.
- firestore.rules changes must be published by the owner (Firebase console → Firestore → Rules). Test them
  against the emulator (firebase-tools + @firebase/rules-unit-testing) before telling the owner to publish.

## Views by role (team list role → viewOfRole in js/data.js)
- House Surgeon → `Todo` (all open items, same rows/handlers as rounds' "From earlier rounds") + e-case sheets (#/cases).
- Assistant Professor / Professor → `Folders` + read-only `ConsultCase` (#/c/<id>); every other route resolves to Folders.
- Everyone else (and owners) → the whole app + "HS updates" (#/updates), fed by the unit's `updates` collection
  (logUpdate in js/app.js; kept 7 days). Owners / unit admins can preview a view: Settings → Views (sessionStorage).
- This is a view, not a security boundary: firestore.rules still let any unit member read/write the unit.

## Faculty (UNITS in js/data.js)
- 30 Nov 2026 the faculty moved: old Unit V's chief + APs → IV, old VI → V, old IV's APs → VI with chief K.P. SARAVANAKUMAR (UNITS updated). rosterSwap() in js/app.js moves
  Settings-edited names (meta.roster) the same way once per unit (flag meta.rosterSwap1). Specialties stay with the unit numbers.

## Unit specialties (SPECIALTIES in js/data.js)
- I arthroplasty, II arthroscopy, III tumour, IV spine, V paediatrics (VI is called "Foot & ankle" — UNIT_NAMES, a label only). Each case gets `specs` (specsOf) written
  by its own unit's app (tagSpecs in js/app.js). firestore.rules let a specialty unit read (not write) cases whose
  `specs` contain its specialty, and their images, from every unit (Store.specCases / getImage(id, unit)).
- Tab #/spec ("Arthroplasty cases" etc.): cases in the wards now + weekly (Mon–Sun) report PowerPoint (DeckEngine, noCover).
- Unit VI also has the **Scheme report** tab (#/scheme): every OT list generated (sendScheme in js/app.js) writes
  schemeReports/<unit>_<OT date> (scheme + reason per case); Unit VI reads a Mon–Sun week, PDF via jsPDF autotable.

## Guest demo (temporary — owner will ask to remove it)
- Gate → "Look around as a guest" sets `localStorage wm.guest=1`: forced local mode, own storage prefix `wm.guest.` and
  IndexedDB `ward-images-guest`, seeded with sample patients by js/demo.js. Never touches Firebase.
- Removal steps are at the top of js/demo.js.
- Demo mode (same machinery, for showing the app): Settings → "🎬 Demo mode" → "▶ Start demo mode" (data-demo-start) wipes wm.guest.* and the
  ward-images-guest database, sets wm.guest=1 and reloads; Demo.seed makes 23 full cases (d1–d23: every ward / transfer / discharged, every
  specialty; labs, comorbidities + charts, opinions, tasks, orders, work done, op notes, classifications, ASIA exams via Classify.asiaCalc,
  demo films). "Leave demo" (data-guest-exit) returns to the real data.
- Real pictures in the demo (Settings checkbox #demo-real, localStorage wm.demoReal, on by default): "Start demo mode" from the real app runs
  Demo.collectReal — Demo.planReal matches the unit's cases (diagnosis/plan/procedure regexes, MATCH per demo case, tighter first) and picture
  kind (SAME) to the PICS slots, copies the data into IndexedDB ward-demo-pics (kept across "afresh"; cleared when unticked); Demo.seed uses
  them (caption = slot label) instead of the drawn films; slots marked null are filled only by a real picture. OT draft / xrSent / postopSel keys use the wm.guest. prefix in demo.

## Page title / link preview
- index.html <title>, og:title / og:description / og:image and manifest name say "Callus · Orthopaedics, GRH Madurai" — NOT a unit
  (owner, 26 Dec 2026: the WhatsApp link preview said "Ortho Unit I" to everyone). The title bar's unit (.brand-sub) is the signed-in unit.

## Logo
- The emblem is the Andry tree (assets/andry-tree.svg, the original thin drawing; title bar + hospital panel via CSS mask, .brand-ico 22×27,
  .hosp-logo 56×70). assets/icons/callus-tree.svg = that tree in white on navy (#13294b) with a red (#d32f2f) rim, tree at scale 3.6
  (2 Dec 2026: back to navy/red/thin after a short-lived "stark" black version, but bigger). PNG app icons are rendered from it (Playwright:
  192/512 as the SVG; maskable = navy, red ring, tree in the safe zone; apple 180 = navy square with a red rim).

## Settings fold-away sections
- Implant database (#implants), Level of surgery database (#levels), Unit staff (#staff) and each unit inside it (#staff-I…) are
  <details class="fold">, closed by default; open ones are remembered in foldOpen (js/app.js) across redraws (set on the tap, capture phase).

## Looks (Settings → Look; css/app.css html[data-ui=…], per device in localStorage wm.ui)
- Light: modern, ocean, forest, royal, paper, tangerine, glass, material, contrast · Gradient/pastel (html.grad): crimson, aurora, sunset,
  blossom, mint, sorbet · Dark: graphite (default), midnight, nord, lavender, amoled · Retro: win98, xp, mac, dos.
- A new flat look must be added to the flat (and grad) lists in BOTH index.html's inline script and the Look click handler in js/app.js.

## Wards
- Ward fields are a dropdown of WARDS only (js/data.js) via wardOpts in js/app.js — nothing else can be entered. normWard(w) maps typed
  forms ("90-A", "90A ORTHO 1", "ward 90a", "101 ICU", "pay ward") to the listed ward, else blank; tagSpecs rewrites stored wards with it;
  import / OT quick-add / WhatsApp import save through it.

## CBC units
- WBC and PLT are ×10³/µL (LAB_GROUPS: thou: true, ranges 4 – 11 and 150 – 450): typed 11.7 / 167. parseNum with p.thou reads older
  entries too (11700 → 11.7; PLT < 10 = lakhs, 2.4 → 240; "2.4 L" → 240; "45k" → 45). Lab-photo reading stores them in ×10³.
- Coagulation profile (LAB_GROUPS coag, optional): PT (11 – 16 sec), INR (0.8 – 1.2), APTT (25 – 40 sec). A "COAGULATION PROFILE" /
  PT / INR / APTT line on rounds asks for these three (INV_PARAMS); deranged → "Repeat COAGULATION PROFILE"; lab-photo reading knows them.
- Custom investigation rows (.custom-row): the normal range gets the widest column, a whole row on phones.

## Rounds alerts
- Bed sore check (bedsoreHTML / bedsoreLine in js/app.js, bedsoreRisk in js/data.js): ONLY pelvic / acetabular fractures (PELVIS_RE) and spine
  fractures / injuries / paraplegia (isSpinePelvis + injury words) — not NOF / trochanteric, not PIVD / canal stenosis (owner, 20 Dec 2026).
- Rounds card: "Deranged" panel (derangedList in js/data.js, derangedHTML in js/app.js) + "Repeat X" chips; ⚠ in the patient jump list.
- Positive HBsAg / HCV / HIV → diagnosis gets "(HBsAg+/HCV+/PLHA)" (diagnosisWithViral, kept in sync inside tagSpecs).

## Rounds: orders, work done, opinion lines
- Rounds card: "Chief / Assistant orders" fold-away box (details.rd-orders, textarea data-nb="orders" → c.orders; open when it has text).
- "From earlier rounds" (reviewHTML) always shows, with a "Work done" box (oralHTML, data-rv-oral → c.doneLog entries, oral:true).
  Every reviewSave also writes c.doneLog.<id> = {text, at, by}. The ward notebook's To do's cell lists today's doneLog in dark green
  (doneTodayHTML, .nb-workdone); the ward status PDF (SharePdf.wardPdf) and printout (Print.wardBoard) add a green "WORK DONE: …" row
  under the patient (workDoneToday in js/data.js).
- Opinion / To-do box: opinions keep the line as typed (o.line; opLine falls back to "DEPT OPINION" for old ones) — no "OPINION" added.
- Case form (Edit details): Aadhaar number (c.aadhar) and Procedure done (c.procedureDone), both in BASIC.

## Routine ESR / qCRP and FBS / PPBS (rounds "due today" panel)
- monitorDue(c, unitId) in js/data.js; dueHTML / dueSave in js/app.js (blue panel above "Deranged" on the rounds card).
- ESR / qCRP every 3 days (owner, 2 Jan 2027; replaced the weekly unit day): compound / wound cases (isWoundCase = CHART_TEMPLATES.inflam.match
  on comorbid/diagnosis/plan/procedure, or an ESR chart) AND any case that already has an ESR or qCRP value — due when the last one is ≥ 3 days
  old; none yet (wound cases only) → day 2 from DOA or any day once admitted ≥ 2 days. ESR_DOW is no longer used by monitorDue.
- Due TOMORROW (dueTomorrow in js/data.js = due by monitorDue(c, unit, todayISO(1)) and not already due today): 🗓 line at the top of the
  rounds due panel, and a pop-up (Notify.esrTomorrowPopup in js/notify.js, #modal) for house surgeons / PGs (forMe) when the app opens —
  list of patients + last date; once a day per phone (localStorage wm.notify.esrTom, set only when something was shown). No permission needed. Diabetics (isDiabetic, dm match on comorbid/diagnosis): FBS / PPBS when none in the last 2 days.
- Save writes a row (today) into the case's chart of that type, made if missing; tagSpecs also makes charts.auto_inflam / auto_dm for
  active wound / diabetic / CKD cases. CKD (isCKD, rft match on comorbid/diagnosis): RFT (urea, creat, Na, K) into the RFT chart when
  none in 2 days. Blood transfusion to-do marked done (lastTransfusion: c.tasks done + TRANSFUSION_RE, doneAt) → "Repeat CBC" from the
  next day until an Hb dated after it (up to 7 days); saved into today's investigation set labs.rv_YYYYMMDD. Sunday admissions rotate (SUNDAY_ADM: 29 Nov 2026 = Unit V, then VI, I, II…; sundayAdmUnit) — not used for ESR.

## WhatsApp chat → admission day PPT
- Deck page "📎 Add exported WhatsApp chat" (#deck-wa) → Import.readChat (js/app.js) → WaImport.readExport (js/wa-import.js).
  Posts give name/age/sex, IP, ward, mode, diagnosis, phone, address (saved to the case, NOT shown on the PPT page or slides), plan, treatment (Rx: / RX_LINE), written by = sender;
  "Professor:"/"DAOS:" lines that day fill the title slide; consolidation is counted if still empty.
- parseCaseText also reads: name and "70/F" on separate lines (merged), "RAJA 45 YRS" (no sex), a bare name after "CASE 2" or as the
  first line above a diagnosis line (DX_WORDS). PLAIN_NAME keeps fracture / side / xray / sir words out of names.

## Reminders (js/notify.js, Notify; Settings → Reminders, per phone in localStorage wm.notify)
- For house surgeons and PG-1/2/3 (Notify.forMe: Store.myRole /HOUSE|PG/; local mode too). Browser notifications while the app is open or
  in the background — no server (true push would need Blaze + a function). iPhone: only from the Home Screen icon.
- Morning (8 AM–2 PM, once a day): due today (monitorDue: ESR/qCRP, FBS/PPBS, RFT, repeat CBC) + pending from earlier rounds.
  Evening (6–11 PM, once): open investigations / opinions / to-dos + not-yet-entered dues (none → no ping). tick() every minute.
- Blood reservation (pref blood): 11:00, 12:00, 13:30 (each within the next hour, once a day) when there are OT cases for tomorrow —
  the OT list draft's selected cases (localStorage wm.v1.otDraft, date = tomorrow) or cases posted with otDate = tomorrow. Opens #/ot/list.
- Pre-op radiographs (pref xray): 14:30, 16:00, 18:00 the same OT-list day (same otCasesTomorrow), stops once sent — the last
  "WhatsApp pre-op radiographs" step or the Pre-op imaging PDF sets localStorage wm.v1.xrSent = today.
- Live (Notify.onChange from onStoreChange; first sync = baseline): new case createdBy someone else; c.orders changed with updatedBy
  someone else. Shown via the service worker (reg.showNotification); sw.js notificationclick opens data.hash.

## Implant suggestions (suggestImplantsFor in js/data.js)
- Past OT lists (OT_HISTORY) first, then the implant database. IMPLANT_NOW rewrites old wording to the unit's current one
  (5-11 HOLED ASIAN DCP → 5-10 HOLED ASIAN DCP). Tibia nail sizes: 8,9,10 only.

## Picture crop screen (js/crop.js, cropAll)
- Buttons: ⟲ · Full · Don't add · "Use as is" (the picture untouched) · "Use all N as is" (this and the rest, when several are picked) ·
  "✓ Use cropped".

## 📋 Paste pictures (js/paste.js, PasteImg)
- Every group of picture inputs (input[type=file][accept*=image], grouped by .img-adders / .ot-only-acts / the label's parent; not #lh-file,
  [data-ocr], [data-no-paste]) gets a "📋 Paste" button (MutationObserver). Tap → navigator.clipboard.read() → several kinds → a fixed
  .paste-menu on document.body ("add as: X-ray / CT / …") → the files go into that kind's own input (DataTransfer + bubbling change), so
  each page's handler (crop screen, saving) runs as usual. The page may redraw meanwhile: rows / inputs are found again by their data-* keys.
  Computer: Ctrl/⌘+V with an image on a page with picture buttons (last tapped row, the focused one, or the only one).

## Clear (×) in text boxes
- js/clear.js marks every text input / textarea (>= 90px wide, not readonly; opt out with data-no-clear) with .has-clr;
  the × is a CSS background in the right padding, shown when .filled; a tap there empties the box and fires input + change.
  Then a "Cleared · Undo" toast (#undo-toast, 6 s) puts the text back — found again by keyOf if the page was redrawn.

## Dictation
- js/voice.js (browser speech recognition, en-IN). Switched on only in the discharge summary: Voice.attach(#dc-form, { inputs: true })
  in Discharge().mount. 🎤 bottom-right of big boxes; inside one-line / short boxes left of the clear × (.mic-in).

## Detailed discharge advice (discharge summary → Discharge advice)
- DC_ADVICE_SETS in js/data.js: upper, lower, spine, pelvis, arthroplasty, arthroscopy, paeds, tumour — [english, tamil] lines
  (ADV_DVT / ADV_WOUND shared). Buttons "+ X advice" (data-adv-set); dcAdviceKinds(c, d) marks the fitting ones ✦ (suggest).
  The sets are in advTamil's known list, so "↻ from the English advice" finds their Tamil. Tamil written by Callus — dept to review.

## Course in hospital (courseTemplate in js/data.js, "↻ auto-write")
- Operated: "ANAESTHESIA ASSESSMENT WAS DONE AND INFORMED CONSENT WAS OBTAINED. AFTER OBTAINING FITNESS, PATIENT UNDERWENT … UNDER GA/RA".
  Ankle block / LA / digital or ring block (c.opBuild.anaes, op notes or procedure): only "INFORMED CONSENT WAS OBTAINED.", and
  "UNDER ANKLE BLOCK" / "UNDER LOCAL ANAESTHESIA". Conservative cases unchanged.

## Operative notes Word file (discharge page → Discharge files → "4 · Operative notes (Word)")
- opNotesDocx in js/app.js fills assets/templates/operative-notes.docx (the unit's DISCHARGE SUMMARY ANNEXURE) with JSZip: the unit
  ("UNIT…I…." → Store.meta.unitId), the name
  (the "RAJA" run), DIAGNOSIS IN DETAIL, PROCEDURE IN DETAIL (from the discharge form) and OPERATIVE NOTES (c.opNotes, one paragraph per line)
  change; the template's sample paragraphs are found by their text. File OPERATIVE_NOTES_<NAME>.docx.

## History of injury / illness
- In Edit details (CaseForm, textarea name="history", in BASIC) — not on the e-case sheet page. The discharge summary H/O injury /
  illness box starts from it unless the discharge draft already has its own text.

## OT notes builder (js/opnote.js, js/opnote-more.js; case page → Operative details)
- Implant list: "From the OT list" (opnOtImplants(c.implants) via OPN_OT_WORDS) → usual for the fracture → others → Custom implant.
  opnDefaults preselects the OT list's implant. "+ Custom implant" button too.
- No screw rows until asked. opnScrewSections(imp) gives each kind its menus: nail = proximal then distal locking; plate/MIPO =
  proximal / distal to the fracture + lag screws; PFN = 8mm lag + 6.4mm anti-rotation (PFNA helical blade) then distal bolts;
  DHS = 12.5mm lag + shaft. Every screw / wire / pin type carries its diameter (OPN_SCREWS).
  Other kinds: free rows. Spine template procedures: rows with type, level(s), side, number, size.
- External fixator (not Ilizarov): Schanz pins proximal / distal fragment (OPN_EXFIX_PINS, 4.5MM default) + Frame (OPN_EXFIX_FRAME: AO CLAMPS,
  AO RODS, CONNECTING CLAMPS, T-CLAMPS; at "FRAME"); note says the pins per fragment, then "assembled with …".
- Wording: opnScrewSay → "2 X 4.9MM LOCKING BOLTS OF SIZE 34MM EACH WERE USED FOR PROXIMAL LOCKING…" (singular when 1).
- The note has NO diagnosis / procedure / implants header (those are the boxes above); "Write OT notes" also fills Implants used.
- Surgeons and assistant surgeons: one box each + "+ Surgeon" / "+ Assistant surgeon" (staffHTML), saved comma-joined in surgeon / assistants.

## Callus Planner — a separate app (planner/; owner, 28 Dec 2026: "I don't want it within the app")
- Own Home Screen app: planner/index.html, manifest (name "Callus Planner"), sw.js (scope planner/, cache planner-vN), icons in planner/
  (navy + red rim, checklist + clock). Loads ../config.js, ../js/util.js, ../js/data.js, ../js/store.js + planner/planner.js (Planner).
  release.py bumps planner/index.html ?v= and planner/sw.js too. Callus links to it (nav "Planner ↗", Home "✅ Planner ↗"); the old
  in-app My to-dos (#/tasks, js/mytasks.js) is gone — its localStorage list (wm.v1.tasks.<email>) is imported once by Planner.loadLocal.
- Same Google sign-in → Store reads the unit live; ward items (wardItems): allTodos (investigations, opinions, ward works, PAC),
  monitorDue (deadline 2 PM), tomorrow's OT → blood reservation by 1:30 PM + pre-op radiographs by 6 PM, PAC by 5 PM. Waiting > 2 days = High.
  They vanish once done in Callus; ticking one in the Planner only hides it for today (data.ward[id].doneOn). ↗ opens #/case/<id> in Callus.
- Own to-dos: data.tasks (same fields as before: pri, daily, alarm, deadline, timer, snooze). Private + synced across phones in
  personal/<email> (firestore.rules match /personal/{email}: only that verified user; emulator-tested 6/6) via Store.personalWatch /
  personalSave; also localStorage planner.v1.<email>. Not on a team → "Use without the ward".
- Tabs (bottom bar, planner.tab): Plan (voice 🎤 parse, Do next, overdue, filters All / Ward / Mine) · Calendar (month grid, dots: to-do,
  OT day, overdue; day list; "+ To-do on this day") · Clock (analog + digital, next alarm, do next, 4 world clocks) · Alarms (time, label,
  repeat days, on/off switch, snooze, 📅 .ics with RRULE) · Timer (presets, h:m:s, several at once, pause / +1 min, ring) + stopwatch with laps.
- Rings (ring()) only while open / in the background with notifications; 📅 calendar export for alarms that must ring when closed.

## "ℹ How to use this page" (js/page-help.js, PageHelp)
- render() in js/app.js appends PageHelp.html(helpKey(v)) under every page: <details class="page-help" data-keep>, closed by default,
  bullets per page key (home, cases, ward, postward, transfer, case, consult, form, asia, ot, deck, postop, discharge, import, todo,
  updates, folders, census, records, research, spec, scheme, settings). Update the text when a page's buttons change. Not printed.

## Back button + pull to refresh
- js/nav-gestures.js: ‹ #back-btn in the title bar (history.back through in-app pages, sessionStorage wm.navStack; hidden on the
  start page with nothing behind it). Pull down from the top of a page (> 80px) reloads it; not in rounds mode, modals or text boxes.

## Opening on the last ward
- Opening the app (no hash / #/home) sets Home.fromStart; Home then jumps to localStorage wm.lastWard.<unitKey> (#/ward or #/postward,
  saved whenever either is shown). Owners are not jumped (they pick a unit first). First open, or nothing saved: "Which ward?".

## Consent forms: pelvis + Tamil keyboard
- Pelvis / acetabulum cases (consentPelvic in js/consent.js) on the lower-limb form: "கால் எலும்பு" → "இடுப்பு எலும்பு".
- OT list → Consent forms → "Check before printing": "⌨ தமிழ் keyboard" (js/ta-keys.js, TaKeys.attach) types into the name / implant /
  fracture boxes at the cursor; the phone keyboard is held down (inputmode none) while it is open.
- Procedure-specific risk paragraph (CONSENT_EXTRA / consentExtras in js/consent.js), before the closing paragraph, not for implant exit:
  pelvis/acetabulum = abdominopelvic organs, vessels, sciatic nerve; arthroplasty (plan) = limb shortening/lengthening, dislocation,
  loosening, periprosthetic fracture; cervical/dorsolumbar = dural tear CSF leak + cord / root injury (replaces the template one-liner).
  The page shrinks text down to 7pt to stay on one A4 sheet.
- Forms (CONSENT_TPLS): upper, lower, cervical, dorsolumbar, pelvis (lower with இடுப்பு எலும்பு), arthroplasty, arthroscopy, paeds, tumour, exit
  (tenotomy / PMSTR / quadricepsplasty; parent wording). consentKind auto-picks arthroplasty (plan, no fracture), arthroscopy
  (CONSENT_SCOPE_RE), paeds (CONSENT_PAEDS_RE, no fracture), pelvis; the three elective forms take no CONSENT_MORE extras.
  c.minor === true forces parent wording (used for the blank paediatric form). exit = "Implant exit (any limb)" (கை / கால்),
  consentTpl "exit" forces exit wording; tumour (CONSENT_TUMOUR_RE, checked before arthroplasty, not spine) — no extras; normal exits still use their own limb form via CONSENT_EXIT_RE on the plan.
- Amputation forms (CONSENT_AMP in js/consent.js): amputation (lower) / amputationUpper, auto when the plan matches CONSENT_AMP_RE
  (amputation, disarticulation, stump, refashion); revision (plan REVISION/STUMP or diagnosis already says amputation) → CONSENT_AMP_REV_OPEN.
  Risks: anaesthesia, blood, higher level / re-amputation, stump problems + neuroma, phantom pain + prosthesis, DVT (lower), SSI. No extras.
- Also CONSENT_MORE (first 2 by CONSENT_MORE_ORDER): tumour recurrence/HPE, open # debridement/flap/amputation, child growth plate,
  hip DVT/PE/pneumonia/bedsore (+AVN for NOF fixation), nail fat embolism/malrotation, ex-fix pin tract, K-wire / CRPP / PPX pin tract,
  wire loosening + removal at 3–6 weeks, tension band wiring / cerclage (tbw: buried wires prominent / loosen / break, removal
  surgery later; replaces the K-wire pin-tract one unless percutaneous), clavicle brachial plexus/
  pneumothorax, upper limb nerves (wrist drop), peroneal nerve (foot drop), compartment syndrome, peri-articular stiffness/arthritis,
  arthroscopy graft failure. Breathlessness is மூச்சுத்திணறல் (never நெஞ்சுத்திணறல்).
- Scheme report PowerPoint (SchemeTab.pptx, pptxgen LAYOUT_WIDE): title → one slide per unit (7 figure tiles + case table, 9 cases, then
  "(contd.)" slides of 13) → last slide CONSOLIDATION — ALL UNITS (same columns as the Word/PDF table, NO SCHEME as a count).

## Report PowerPoints: one design (js/report-deck.js, ReportDeck)
- Navy cover with the tree icon (title, week, professor, unit) → content slides on master "RPT" (navy header band with kicker/title/
  unit chip, footer with department + slide number) → "THANK YOU SIR". Used by every unit's specialty report (specReport in js/app.js,
  title from SPECIALTIES[].report, e.g. Unit II "SPORTS INJURY CLINIC REPORT") and the scheme report.
- Specialty report = the week's cases admitted OR operated (specWeek); per case: History & examination (c.history, mode, comorbid, DOA) ·
  Imaging (custom params named MRI/CT/USG/X-ray… with their latest report) · Diagnosis & plan (+ treatment if not operated), and a
  strip with procedure / implants / DOS if operated; then MRI, CT, pre-op, post-op pictures two per slide.

## Day badges
- dayTag(c) in js/app.js beside every patient name (notebook, detailed, rounds, case list, case sheet): pre-op "D10" = daysSince(DOA),
  post-op "POD 3" = daysSince(surgeryDate || otDate). Blue pill for D, yellow for POD.

## Census (#/census, Census in js/app.js; nav tab "Census")
- Weekly (Mon–Sun) / monthly / yearly, ‹ › to move. Own unit; owners also "All units" (Store.unitsCases reads every unit, column per unit).
- Admissions (DOA), operations (operatedOn), discharges by disposition (discharge.dod), transfers out (c[dept].out), under care at the end,
  average pre-op stay and length of stay; breakdowns by mode of injury, subspecialty, scheme. PDF (jsPDF), PowerPoint (ReportDeck), CSV list.
- Analytics below the census (js/census-more.js, CensusMore.sections → page, PDF, PowerPoint): delay to surgery (+ factors with/
  without), OT efficiency (otDate vs surgery date), surgeon/PG logbook (+ CSV per case), implant usage, antibiogram (pus C/S), outcomes,
  scheme performance, epidemiology, bed use, comorbidity & labs, documentation audit.

## Records (option A) — #/records, "Documents" card on the case sheet
- Ward status and pending works are NOT kept (REC_SKIP; older ones hidden from Records and the case's Documents card).
- keepRecord(type, {key, title, cases, args, live}) in js/app.js at every generator: discharge, dcimages, dcppt, otlist (recOt: print /
  WhatsApp / bot / email), consents, otxray, admdeck, postopdeck, ward, pending; reports with live:true (scheme, census, logbook, spec).
- Store.addRecord → units/<unit>/records/<type>_<date>_<key> (same doc made again that day replaces it); args = JSON of the frozen
  inputs (case objects as they were, settings); >850 KB → tooBig, not kept. Store.records(from,to,units) / caseRecords(caseId).
- REBUILD[type](args) replays the same generator (rebuilding=true stops a second record). Pictures come from the frozen image ids.
  Existing rules (units/{unit}/{coll}) already cover records — no rules change.
- Photos: compressImage default 1280 px, JPEG 75% (was 1600 / 80%).

## Photos in Firebase Storage (prepared, OFF until an owner switches it on)
- Settings → Photo storage (owners): bucket (default <projectId>.firebasestorage.app) → Test (upload + read back + delete) → Switch on
  for all units (meta.photoStore = {on, bucket} in every unit) → Move existing photos (per unit, resumable: Store.movePhotos).
- On: Store.addImage uploads to units/<unit>/images/<case>/<id>.jpg and the images doc keeps {url, path} (no data); falls back to the
  database if the upload fails. fetchRemote reads data or fetches url. deleteImage removes the file too.
- storage.rules (owner publishes: Storage → Rules; cross-service firestore.exists on the team list) + tools/storage-cors.json (one-time
  CORS on the bucket so the app can read photos back). Tested: rulestest/storage.test.mjs (13) on the emulator.

## Pre-op imaging (OT list → "Pre-op imaging PDF")
- otXrays in js/app.js: KINDS per page = 1 for X-ray, CT and MRI (one image per page, phone PDF and printout alike).
- "WhatsApp pre-op radiographs" (#ot-xr-wa, otXrShare / otXrLabel in js/app.js): 1st tap collects the pictures; then one share per tap
  (Safari needs a tap per share): step 1 = text "GOOD MORNING SIR / PRE-OP RADIOGRAPHS OF TOMORROW POSTED CASES SIR / THANK YOU SIR";
  then per case its pictures (X-ray → CT → MRI, each with a navy strip "NAME 40/M · XRAY 1") + caption "NAME, AGE/SEX\nDIAGNOSIS\nXRAY, CT"
  (WhatsApp puts it on the first picture). Button shows "📤 2/4 · Send case 1: NAME (3 pictures)".

## OT list PDF on WhatsApp
- "⬇ Export OT list PDF" (#ot-save → SharePdf.otSave) saves the file directly (download), no share sheet.
- File "OT LIST UNIT I 28-11-2026.pdf" (otFileName, js/data.js). SharePdf.ot / the bot button / Records rebuild share it with
  otShareText(draft): "GOOD MORNING SIR / OT LIST FOR TOMORROW 28/11/2026 SIR / THANK YOU SIR" (also copied to the clipboard).

## Ward status PDF / printout
- No plan (diagnosis + "DONE: procedure" once done; post-op also POD). To-dos in two columns: INVESTIGATION (invTodoText) and
  OPINIONS (opTodoText = opinions pending + to-do tasks). Phone PDF (SharePdf wardPdf, 138 mm) and computer printout (Print.wardBoard).

## Research library (#/research, nav "Research"; Research in js/app.js)
- RESEARCH_TREE + researchFolders(c) in js/data.js: groups (upper limb, pelvis & hip, lower limb, spine, arthroplasty, arthroscopy,
  tumour, infection, paediatric, others) → folders by regex on the diagnosis (arthroplasty / implant removal on the procedure, on:"P";
  not: excludes). A case can be in several folders; none → "unsorted".
- Owners see all units (Store.unitsCases), others their unit. Filters: operated only (default), from/to (DOS or DOA), unit, search.
- Folder → cases → "Discharge PPT" (built from the case now: dischargeDraft + dischargeDeckState + dischargeDeck, pictures read from
  the case's own unit via st.imgUnit); "Download all discharge PowerPoints (.zip)" (JSZip, STORE); spreadsheet CSV for research.

## Classification & scores + ASIA chart (js/classify.js, Classify)
- Classify.applicable(c): from researchFolders + regexes on the diagnosis — e.g. Schatzker, Garden/Pauwels, Evans/AO 31A, Gustilo
  (+ MESS for IIIB/IIIC/mangled), Neer, Gartland (child), Frykman/AO 2R3, Weber/Lauge-Hansen, Sanders/Böhler, Young-Burgess/Tile,
  Letournel, KL, Ficat, Enneking, Mirels, Pirani, Cierny-Mader… Spine: ASIA chart always + ODI (NDI if cervical); injury → AO Spine TL +
  TLICS + Denis (cervical: AO subaxial + SLIC); listhesis Meyerding; PIVD Pfirrmann; myelopathy mJOA + Nurick; metastasis SINS + Tokuhashi.
- Types: pick, parts (AO Spine, Cierny), score (TLICS, SLIC, SINS, MESS…), index (ODI / NDI section scores 0–5 → %; section names
  only for NDI; ODI has the full statements of each section from the owner's form — index items as [label, [6 statements]]), measure (Böhler). Saved c.classif.<key> = {v, say, score?, items?, note?, at, by}.
- Case sheet card "Classification & scores" (after comorbidities); rounds card line "📚 For academics" (nudgeHTML, pending only).
  After New case / Edit details with a changed diagnosis: sessionStorage wm.clsAsk → CaseDetail mount → Classify.ask (sheet of pending
  ones; saving one re-opens the sheet while wm.clsChain = that case). Research CSV has a CLASSIFICATION / SCORES column (summary).
- v259: textbook set (~140, GROUPS by region) — e.g. Evans + Boyd–Griffin + Evans–Jensen, NOF anatomical + Delbet + Singh, Hohl,
  Hohl & Moore, Fernandez, Melone, Thomas, Colton, Milch, Riseborough–Radin, Rockwood AC, Robinson, Frankel, Anderson–D'Alonzo,
  Levine–Edwards, Tuli, Wiltse, Graf, Catterall, Wagner, Vancouver, Paprosky, Seddon / Sunderland… "Add another classification / score"
  select on the card (any of them, any case). Score items can be numbers (num, max/min). Outcome scores (later: true — HHS, KSS knee /
  function, MEPS, Lysholm, Tegner, Constant, AOFAS, Gartland & Werley, Flynn) are listed under "Outcome scores" and never nagged for.
- ASIA (ISNCSCI) page #/asia/<case>[/<exam>] (not live): 28 levels × R/L motor (key levels) / LT / PP, VAC, DAP, "normal above, absent
  below" fill; asiaCalc → sensory / motor levels, NLI, UEMS / LEMS, LT / PP totals, AIS A–E, ZPP (A). NT counted as normal (warned).
  c.asia.<id> = {date, when, R, L, vac, dap, bcr, note, res, at, by}; a new exam starts from the last one.
- ASIA schedule (asiaDue): admission (no exam yet); day 3 = spinal shock over (spine injuries only — spineInjury; due from DOA + 3
  until an exam dated ≥ DOA + 3 or marked "Day 3"); immediate post-op (operated, no exam on/after the surgery date). Not for discharged.
  The new exam's "Exam" defaults to the due one. Bulbocavernosus reflex (bcr Present/Absent) — absent = warning, maybe still in shock.
- "📍 Dermatomes" (dermOpen): ISNCSCI key sensory points (DERM) + key muscle tests (MYO); tapping a level label in the grid opens it there.
- Printable forms (js/forms-pdf.js, FormsPdf, jsPDF A4; handed over via window.wmOfferFile = offerFile from app.js): FormsPdf.odi(c, answers?, date?)
  — the ODI sheet with name/age/sex, IP, diagnosis, blank boxes or ticked answers + score (ODI sheet → "🖨 Printable form");
  FormsPdf.asia(c, exam|null) — ISNCSCI grid (grey = no key muscle), red for abnormal, totals, key, VAC/DAP, classification, AIS box
  (ASIA page → "🖨 Print / PDF" / "🖨 Blank chart"; case card 🖨 = latest exam). jsPDF helvetica has no ≥/≤ — write words.

## Callus Study — a separate app, unrelated to Callus (owner, 29 Dec 2026)
- study/ only shares the hosting (callus-madurai.pages.dev/study/); no Callus code, Store, Firebase or config. Own manifest, sw.js (scope
  study/, cache callus-study-vN, own VERSION — bump study/sw.js VERSION + ?v= in study/index.html by hand; release.py does not touch it),
  teal/amber icons. Callus's root sw.js skips /study/. ES modules in study/js: db (IndexedDB callus-study), import, engine, ai, voice, pyq, app.
- Books: PDF of any size via pdf.js PDFDataRangeTransport on File.slice (1 MB chunks, page text saved every 15 pages, resumable, file Blob kept
  for page pictures); EPUB / .docx via JSZip; text. Topics = PDF outline → big-font headings → every 10 pages. Scanned pages → OCR
  (vendor/tesseract, eng) or Claude.
- Free question maker (engine.js buildSet): definitions / "most common…" / "called" / lists → flashcards; key terms (tf-idf vs the book) →
  cloze, MCQs, true/false, match; cue-word high-yield points; roundsQuestions = viva sequence (define, classify, causes, features, Ix, Rx,
  complications). SM-2 review. Search = topic titles + BM25 over pages → "search topic" (kv vt:<id>).
- Claude (ai.js): user's own key in IndexedDB, browser SDK (vendor/anthropic.mjs, @anthropic-ai/sdk 1.25 bundled), claude-opus-5-6,
  betas server-side-fallback + fallbacks 'default', json_schema outputs, scopes book / beyond (Claude's knowledge) / web (web_search_20260318);
  makeSet, answer (papers), grade, readImage (pages / papers), lecture, predict, tutor (streamed, cached topic text).
- Papers (pyq.js): parseQuestions (numbers, a) b) subs of short-note parents, "(10 x 8)" marks, MCQ options), linkPapers → 🔥 asked N×.
- Voice (voice.js): speechSynthesis in sentence chunks, en-IN recognition, spoken commands (repeat / next / slower / stop / questions).
- Tests: scratchpad st.js (offline flow), st3.js (mocked api.anthropic.com), st4.js (photo OCR).
