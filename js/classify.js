// Classification & scores for academic work (Classify), and the ASIA (ISNCSCI) chart for spine cases.
// Each case gets the classifications / scores that fit its diagnosis (researchFolders + a few regexes);
// done ones are stored in c.classif.<key> = { v, say, score?, items?, note?, at, by }.
// ASIA exams: c.asia.<id> = { date, when, R: { m, lt, pp }, L: {…}, vac, dap, res, at, by } — page #/asia/<case>[/<exam>].
// After a case is saved (CaseForm sets sessionStorage wm.clsAsk) the case sheet asks for the ones not done;
// the rounds card shows a "For academics" line with the pending ones.
const Classify = (() => {
  const P = (n, opts, more = {}) => ({ n, type: 'pick', opts, ...more });
  const AO_SHAFT = [['A1', 'Simple spiral'], ['A2', 'Simple oblique (≥ 30°)'], ['A3', 'Simple transverse (< 30°)'], ['B2', 'Wedge, intact'], ['B3', 'Wedge, fragmented'], ['C2', 'Segmental, intact'], ['C3', 'Segmental, fragmented (multifragmentary)']];
  const AO_END = (a, b, c) => [['A1', a[0]], ['A2', a[1]], ['A3', a[2]], ['B1', b[0]], ['B2', b[1]], ['B3', b[2]], ['C1', c[0]], ['C2', c[1]], ['C3', c[2]]];

  // ---- the classifications / scores --------------------------------------------------------------------
  const DEF = {
    // upper limb
    allman: P('Allman (clavicle)', [['I', 'Middle third'], ['II', 'Lateral third'], ['III', 'Medial third']]),
    neerClav: P('Neer (lateral clavicle)', [['I', 'Lateral to the CC ligaments, minimally displaced'], ['IIA', 'Medial to the conoid, CC ligaments intact'], ['IIB', 'Between conoid and trapezoid / conoid torn'], ['III', 'Into the AC joint'], ['IV', 'Child: periosteal sleeve'], ['V', 'Comminuted, ligaments on an inferior fragment']]),
    neer: P('Neer (proximal humerus)', [['1-part', 'Minimally displaced (< 1 cm, < 45°)'], ['2-part SN', 'Surgical neck'], ['2-part GT', 'Greater tuberosity'], ['2-part AN', 'Anatomical neck'], ['3-part', 'Surgical neck + one tuberosity'], ['4-part', 'Head + both tuberosities + shaft'], ['Fracture-dislocation', 'With glenohumeral dislocation'], ['Head-split', 'Head-splitting / impression']]),
    ao12: P('AO/OTA 12 (humerus shaft)', AO_SHAFT),
    ao13: P('AO/OTA 13 (distal humerus)', AO_END(['Extra-articular avulsion', 'Extra-articular simple', 'Extra-articular wedge / multifragmentary'], ['Partial articular, lateral sagittal', 'Partial articular, medial sagittal', 'Partial articular, frontal / coronal'], ['Complete articular, simple, simple metaphysis', 'Complete articular, simple, multifragmentary metaphysis', 'Complete articular, multifragmentary'])),
    gartland: P('Gartland (supracondylar, child)', [['I', 'Undisplaced'], ['IIA', 'Hinged, posterior cortex intact, no rotation'], ['IIB', 'Hinged with rotation / translation'], ['III', 'Completely displaced'], ['IV', 'Multidirectionally unstable (hinge lost)']]),
    jakob: P('Jakob (lateral condyle, child)', [['I', '< 2 mm, articular hinge intact'], ['II', '2–4 mm, complete'], ['III', '> 4 mm, displaced and rotated']]),
    mayo: P('Mayo (olecranon)', [['IA', 'Undisplaced, simple'], ['IB', 'Undisplaced, comminuted'], ['IIA', 'Displaced, stable, simple'], ['IIB', 'Displaced, stable, comminuted'], ['IIIA', 'Unstable, simple'], ['IIIB', 'Unstable, comminuted']]),
    mason: P('Mason–Johnston (radial head)', [['I', 'Undisplaced'], ['II', 'Displaced (> 2 mm), partial head'], ['III', 'Comminuted, whole head'], ['IV', 'With elbow dislocation']]),
    bado: P('Bado (Monteggia)', [['I', 'Anterior radial head dislocation, ulna apex anterior'], ['II', 'Posterior dislocation, apex posterior'], ['III', 'Lateral dislocation, ulnar metaphysis'], ['IV', 'Anterior dislocation + both bones fracture']]),
    ao22: P('AO/OTA 2R/2U (forearm shaft)', AO_SHAFT),
    frykman: P('Frykman (distal radius)', [['I', 'Extra-articular'], ['II', 'Extra-articular + ulnar styloid'], ['III', 'Into the radiocarpal joint'], ['IV', 'Radiocarpal + ulnar styloid'], ['V', 'Into the DRUJ'], ['VI', 'DRUJ + ulnar styloid'], ['VII', 'Radiocarpal + DRUJ'], ['VIII', 'Radiocarpal + DRUJ + ulnar styloid']]),
    ao23: P('AO/OTA 2R3 (distal radius)', [['A2', 'Extra-articular, simple'], ['A3', 'Extra-articular, wedge / multifragmentary'], ['B1', 'Partial articular, radial styloid'], ['B2', 'Partial articular, dorsal rim (Barton)'], ['B3', 'Partial articular, volar rim (reverse Barton)'], ['C1', 'Complete articular, simple'], ['C2', 'Simple articular, multifragmentary metaphysis'], ['C3', 'Multifragmentary articular']]),
    herbert: P('Herbert (scaphoid)', [['A1', 'Tubercle'], ['A2', 'Incomplete waist'], ['B1', 'Distal oblique'], ['B2', 'Complete waist'], ['B3', 'Proximal pole'], ['B4', 'Trans-scaphoid perilunate dislocation'], ['B5', 'Comminuted'], ['C', 'Delayed union'], ['D1', 'Fibrous non-union'], ['D2', 'Sclerotic non-union']]),
    // pelvis & hip
    youngBurgess: P('Young–Burgess (pelvis)', [['APC I', 'Symphysis < 2.5 cm'], ['APC II', 'Symphysis > 2.5 cm, anterior SI open'], ['APC III', 'Complete SI disruption'], ['LC I', 'Sacral buckle'], ['LC II', '+ iliac wing (crescent)'], ['LC III', '+ contralateral open book (windswept)'], ['VS', 'Vertical shear'], ['CM', 'Combined mechanism']]),
    tile: P('Tile (pelvis)', [['A1', 'Avulsion'], ['A2', 'Stable iliac wing / minimally displaced ring'], ['A3', 'Transverse sacrum / coccyx'], ['B1', 'Open book'], ['B2', 'Lateral compression, ipsilateral'], ['B3', 'Lateral compression, contralateral (bucket handle)'], ['C1', 'Unilateral, rotationally + vertically unstable'], ['C2', 'Bilateral: one B, one C'], ['C3', 'Bilateral C']]),
    letournel: P('Judet–Letournel (acetabulum)', [['PW', 'Posterior wall'], ['PC', 'Posterior column'], ['AW', 'Anterior wall'], ['AC', 'Anterior column'], ['T', 'Transverse'], ['PC+PW', 'Posterior column + posterior wall'], ['T+PW', 'Transverse + posterior wall'], ['T-type', 'T-shaped'], ['A+PHT', 'Anterior column / wall + posterior hemitransverse'], ['BC', 'Both column']]),
    garden: P('Garden (neck of femur)', [['I', 'Incomplete / valgus impacted'], ['II', 'Complete, undisplaced'], ['III', 'Complete, partially displaced'], ['IV', 'Complete, fully displaced']]),
    pauwels: P('Pauwels (neck of femur)', [['I', '< 30° to the horizontal'], ['II', '30–50°'], ['III', '> 50° (vertical, shear)']]),
    evans: P('Evans–Jensen (Jensen modification)', [['I', '2-part, undisplaced'], ['II', '2-part, displaced'], ['III', '3-part, greater trochanter fragment'], ['IV', '3-part, lesser trochanter fragment'], ['V', '4-part (both trochanters)'], ['R', 'Reverse oblique']]),
    ao31a: P('AO/OTA 31A (trochanteric)', [['A1', 'Simple pertrochanteric (lateral wall intact)'], ['A2', 'Multifragmentary, lateral wall incompetent (≤ 20.5 mm)'], ['A3', 'Intertrochanteric (reverse oblique / transverse)']]),
    seinsheimer: P('Seinsheimer (subtrochanteric)', [['I', 'Undisplaced (< 2 mm)'], ['IIA', '2-part transverse'], ['IIB', '2-part spiral, LT with proximal fragment'], ['IIC', '2-part spiral, LT with distal fragment'], ['IIIA', '3-part spiral, LT separate'], ['IIIB', '3-part spiral, lateral butterfly'], ['IV', 'Comminuted (≥ 4 fragments)'], ['V', 'Subtrochanteric–intertrochanteric']]),
    russellTaylor: P('Russell–Taylor (subtrochanteric)', [['IA', 'Piriformis fossa intact, LT attached'], ['IB', 'Piriformis fossa intact, LT detached'], ['IIA', 'Piriformis fossa involved, LT attached'], ['IIB', 'Piriformis fossa involved, LT detached']]),
    thompsonEpstein: P('Thompson–Epstein (posterior hip dislocation)', [['I', 'With or without a minor fracture'], ['II', 'Large single posterior rim fragment'], ['III', 'Comminuted rim'], ['IV', 'Acetabular floor fracture'], ['V', 'Femoral head fracture']]),
    pipkin: P('Pipkin (femoral head)', [['I', 'Below the fovea'], ['II', 'Above the fovea'], ['III', 'I / II + neck fracture'], ['IV', 'I / II + acetabular fracture']]),
    // lower limb
    winquist: P('Winquist–Hansen (femur shaft)', [['0', 'No comminution'], ['I', 'Small butterfly (< 25%)'], ['II', 'Butterfly 25–50%, ≥ 50% cortical contact'], ['III', 'Butterfly > 50%, < 50% contact'], ['IV', 'Segmental comminution, no contact']]),
    ao32: P('AO/OTA 32 (femur shaft)', AO_SHAFT),
    ao33: P('AO/OTA 33 (distal femur)', AO_END(['Extra-articular simple', 'Extra-articular wedge', 'Extra-articular multifragmentary'], ['Partial articular, lateral condyle (sagittal)', 'Partial articular, medial condyle (sagittal)', 'Partial articular, coronal (Hoffa)'], ['Complete articular, simple, simple metaphysis', 'Simple articular, multifragmentary metaphysis', 'Multifragmentary articular'])),
    patella: P('Patella — pattern', [['Transverse', ''], ['Lower pole', ''], ['Comminuted (stellate)', ''], ['Vertical', ''], ['Marginal / osteochondral', ''], ['Sleeve', 'Child']]),
    schatzker: P('Schatzker (tibial plateau)', [['I', 'Lateral split'], ['II', 'Lateral split-depression'], ['III', 'Pure lateral depression'], ['IV', 'Medial plateau'], ['V', 'Bicondylar'], ['VI', 'Bicondylar + metaphyseal–diaphyseal dissociation']]),
    schenck: P('Schenck (knee dislocation)', [['KD I', 'Single cruciate'], ['KD II', 'Both cruciates, collaterals intact'], ['KD IIIM', 'ACL + PCL + MCL'], ['KD IIIL', 'ACL + PCL + LCL / PLC'], ['KD IV', 'All four ligaments'], ['KD V', 'With periarticular fracture']]),
    ao42: P('AO/OTA 42 (tibia shaft)', AO_SHAFT),
    ruedi: P('Rüedi–Allgöwer (pilon)', [['I', 'Undisplaced articular split'], ['II', 'Displaced articular, little comminution'], ['III', 'Comminuted, impacted articular surface']]),
    weber: P('Danis–Weber (ankle)', [['A', 'Fibula below the syndesmosis'], ['B', 'At the syndesmosis'], ['C', 'Above the syndesmosis']]),
    laugeHansen: P('Lauge-Hansen (ankle)', [['SA I', 'Supination–adduction: transverse avulsion of the lateral malleolus / LCL tear'], ['SA II', '+ vertical medial malleolus'],
      ['SER I', 'Supination–external rotation: AITFL tear'], ['SER II', '+ short oblique (spiral) fibula at the syndesmosis'], ['SER III', '+ PITFL tear / posterior malleolus'], ['SER IV', '+ medial malleolus / deltoid'],
      ['PA I', 'Pronation–abduction: medial malleolus / deltoid'], ['PA II', '+ syndesmotic ligaments / posterior malleolus'], ['PA III', '+ comminuted (bending) fibula at the joint'],
      ['PER I', 'Pronation–external rotation: medial malleolus / deltoid'], ['PER II', '+ AITFL'], ['PER III', '+ high fibula (above the syndesmosis)'], ['PER IV', '+ PITFL / posterior malleolus']]),
    sanders: P('Sanders (calcaneum, CT)', [['I', 'Undisplaced (< 2 mm)'], ['IIA', '2-part, lateral line'], ['IIB', '2-part, central line'], ['IIC', '2-part, medial line'], ['III', '3-part (depressed central fragment)'], ['IV', '4-part, highly comminuted']]),
    essex: P('Essex-Lopresti (calcaneum)', [['Tongue type', ''], ['Joint depression', '']]),
    bohler: { n: "Böhler's angle", type: 'measure', unit: '°', say: (x) => (x < 20 ? 'reduced (normal 20–40°)' : x > 40 ? 'above normal' : 'normal (20–40°)') },
    hawkins: P('Hawkins (talar neck)', [['I', 'Undisplaced'], ['II', 'Subtalar subluxation / dislocation'], ['III', 'Subtalar + ankle dislocation'], ['IV', '+ talonavicular dislocation']]),
    myerson: P('Myerson (Lisfranc)', [['A', 'Total incongruity (homolateral)'], ['B1', 'Partial, medial'], ['B2', 'Partial, lateral'], ['C1', 'Divergent, partial'], ['C2', 'Divergent, total']]),
    lawrence: P('Lawrence–Botte (5th metatarsal)', [['Zone 1', 'Tuberosity avulsion'], ['Zone 2', 'Metaphyseal–diaphyseal junction (Jones)'], ['Zone 3', 'Proximal diaphysis (stress)']]),
    // open fractures, children, others
    gustilo: P('Gustilo–Anderson (open fracture)', [['I', 'Wound < 1 cm, clean'], ['II', 'Wound 1–10 cm, moderate soft-tissue damage'], ['IIIA', 'Extensive injury, adequate soft-tissue cover'], ['IIIB', 'Periosteal stripping, needs a flap'], ['IIIC', 'Arterial injury needing repair']]),
    mess: { n: 'MESS (mangled extremity)', type: 'score', items: [
      { k: 'energy', l: 'Skeletal / soft-tissue injury', opts: [[1, 'Low energy'], [2, 'Medium energy'], [3, 'High energy'], [4, 'Very high energy (+ gross contamination)']] },
      { k: 'isch', l: 'Limb ischaemia', opts: [[0, 'None'], [1, 'Pulse reduced, perfusion normal'], [2, 'Pulseless, paraesthesia, slow capillary refill'], [3, 'Cool, paralysed, numb']] },
      { k: 'six', l: 'Ischaemia > 6 hours', check: 'double' },
      { k: 'shock', l: 'Shock', opts: [[0, 'SBP > 90 always'], [1, 'Transient hypotension'], [2, 'Persistent hypotension']] },
      { k: 'age', l: 'Age', opts: [[0, '< 30'], [1, '30–50'], [2, '> 50']] },
    ], total: (s, v) => s + (v.six ? v.isch || 0 : 0), say: (t) => (t >= 7 ? '≥ 7: amputation likely' : '< 7: salvage') },
    salter: P('Salter–Harris (physeal)', [['I', 'Through the physis'], ['II', 'Physis + metaphysis'], ['III', 'Physis + epiphysis'], ['IV', 'Metaphysis + physis + epiphysis'], ['V', 'Crush of the physis']]),
    weberCech: P('Weber–Čech (non-union)', [['Hypertrophic', 'Elephant foot / horse hoof'], ['Oligotrophic', ''], ['Atrophic', 'Torsion wedge / comminuted / defect / atrophic'], ['Infected', '']]),
    cierny: { n: 'Cierny–Mader (osteomyelitis)', type: 'parts', parts: [
      { k: 'a', l: 'Anatomic type', opts: [['1', 'Medullary'], ['2', 'Superficial'], ['3', 'Localised'], ['4', 'Diffuse']] },
      { k: 'h', l: 'Host', opts: [['A', 'Normal'], ['BL', 'Local compromise'], ['BS', 'Systemic compromise'], ['BLS', 'Local + systemic'], ['C', 'Treatment worse than the disease']] },
    ] },
    kl: P('Kellgren–Lawrence (OA)', [['0', 'None'], ['1', 'Doubtful narrowing, possible osteophyte'], ['2', 'Definite osteophytes, possible narrowing'], ['3', 'Multiple osteophytes, definite narrowing, some sclerosis'], ['4', 'Large osteophytes, marked narrowing, severe sclerosis, deformity']]),
    ficat: P('Ficat–Arlet (AVN)', [['0', 'Pre-clinical'], ['I', 'Normal X-ray, MRI changes'], ['II', 'Sclerosis / cysts, head round'], ['III', 'Crescent sign / subchondral collapse'], ['IV', 'Collapse + secondary arthritis']]),
    tonnis: P('Tönnis (DDH)', [['1', 'Ossific nucleus medial to Perkin\'s line'], ['2', 'Lateral to Perkin\'s, below the acetabular margin'], ['3', 'At the acetabular margin'], ['4', 'Above the acetabular margin']]),
    herring: P('Herring lateral pillar (Perthes)', [['A', 'Pillar height normal'], ['B', '> 50% maintained'], ['B/C', '~50%, narrow / poorly ossified'], ['C', '< 50% maintained']]),
    loder: P('Loder (SCFE)', [['Stable', 'Can bear weight'], ['Unstable', 'Cannot bear weight even with crutches']]),
    pirani: { n: 'Pirani score (CTEV)', type: 'score', half: true, items: [
      ['pc', 'Posterior crease'], ['eh', 'Empty heel'], ['re', 'Rigid equinus'], ['clb', 'Curved lateral border'], ['mc', 'Medial crease'], ['lht', 'Lateral head of talus'],
    ].map(([k, l]) => ({ k, l, opts: [[0, 'Normal'], [0.5, 'Mild'], [1, 'Severe']] })), say: (t) => `${t} / 6` },
    // tumour
    ennekingB: P('Enneking (benign)', [['1', 'Latent'], ['2', 'Active'], ['3', 'Aggressive']]),
    ennekingM: P('Enneking (malignant)', [['IA', 'Low grade, intracompartmental'], ['IB', 'Low grade, extracompartmental'], ['IIA', 'High grade, intracompartmental'], ['IIB', 'High grade, extracompartmental'], ['III', 'Metastasis']]),
    campanacci: P('Campanacci (GCT)', [['I', 'Well margined, cortex intact'], ['II', 'Thin expanded cortex, no breach'], ['III', 'Cortical breach, soft-tissue extension']]),
    mirels: { n: "Mirels' score (impending fracture)", type: 'score', items: [
      { k: 'site', l: 'Site', opts: [[1, 'Upper limb'], [2, 'Lower limb'], [3, 'Peritrochanteric']] },
      { k: 'pain', l: 'Pain', opts: [[1, 'Mild'], [2, 'Moderate'], [3, 'Functional']] },
      { k: 'les', l: 'Lesion', opts: [[1, 'Blastic'], [2, 'Mixed'], [3, 'Lytic']] },
      { k: 'size', l: 'Size (of the diameter)', opts: [[1, '< 1/3'], [2, '1/3 – 2/3'], [3, '> 2/3']] },
    ], say: (t) => (t >= 9 ? '≥ 9: prophylactic fixation' : t === 8 ? '8: borderline' : '≤ 7: radiotherapy / observe') },
    // spine
    denis: P('Denis (thoracolumbar)', [['Compression', 'Anterior column'], ['Burst', 'Anterior + middle column'], ['Flexion-distraction', 'Seat-belt / Chance'], ['Fracture-dislocation', 'All three columns']]),
    aoTL: { n: 'AO Spine (thoracolumbar)', type: 'parts', parts: [
      { k: 'm', l: 'Morphology', opts: [['A0', 'Minor / process fracture'], ['A1', 'Wedge compression'], ['A2', 'Split / pincer'], ['A3', 'Incomplete burst'], ['A4', 'Complete burst'], ['B1', 'Transosseous tension band (Chance)'], ['B2', 'Posterior tension band disruption'], ['B3', 'Hyperextension'], ['C', 'Translation / displacement']] },
      { k: 'n', l: 'Neurology', opts: [['N0', 'Intact'], ['N1', 'Transient deficit'], ['N2', 'Radiculopathy'], ['N3', 'Incomplete cord / cauda'], ['N4', 'Complete cord'], ['NX', 'Cannot be examined']] },
      { k: 'x', l: 'Modifier', opts: [['', 'None'], ['M1', 'Indeterminate tension band'], ['M2', 'Patient-specific comorbidity']] },
    ] },
    aoSub: { n: 'AO Spine (subaxial cervical)', type: 'parts', parts: [
      { k: 'm', l: 'Morphology', opts: [['A0', 'Minor / process fracture'], ['A1', 'Wedge compression'], ['A2', 'Split / pincer'], ['A3', 'Incomplete burst'], ['A4', 'Complete burst'], ['B1', 'Transosseous tension band'], ['B2', 'Posterior tension band disruption'], ['B3', 'Anterior tension band (hyperextension)'], ['C', 'Translation']] },
      { k: 'f', l: 'Facet', opts: [['', 'No facet injury'], ['F1', 'Undisplaced facet fracture'], ['F2', 'Facet fracture, potentially unstable'], ['F3', 'Floating lateral mass'], ['F4', 'Subluxation / perched / dislocated']] },
      { k: 'n', l: 'Neurology', opts: [['N0', 'Intact'], ['N1', 'Transient deficit'], ['N2', 'Radiculopathy'], ['N3', 'Incomplete cord'], ['N4', 'Complete cord'], ['NX', 'Cannot be examined'], ['+', 'Continuous cord compression with deficit']] },
    ] },
    tlics: { n: 'TLICS (thoracolumbar)', type: 'score', items: [
      { k: 'm', l: 'Morphology', opts: [[1, 'Compression'], [2, 'Burst'], [3, 'Translation / rotation'], [4, 'Distraction']] },
      { k: 'plc', l: 'Posterior ligamentous complex', opts: [[0, 'Intact'], [2, 'Suspected / indeterminate'], [3, 'Injured']] },
      { k: 'neuro', l: 'Neurology', opts: [[0, 'Intact'], [2, 'Nerve root'], [2.01, 'Cord / conus, complete'], [3, 'Cord / conus, incomplete'], [3.01, 'Cauda equina']] },
    ], say: (t) => (t <= 3 ? '≤ 3: non-operative' : t === 4 ? '4: either' : '≥ 5: operative') },
    slic: { n: 'SLIC (subaxial cervical)', type: 'score', items: [
      { k: 'm', l: 'Morphology', opts: [[0, 'No abnormality'], [1, 'Compression'], [2, 'Burst'], [3, 'Distraction'], [4, 'Rotation / translation']] },
      { k: 'dlc', l: 'Disco-ligamentous complex', opts: [[0, 'Intact'], [1, 'Indeterminate'], [2, 'Disrupted']] },
      { k: 'neuro', l: 'Neurology', opts: [[0, 'Intact'], [1, 'Root injury'], [2, 'Complete cord'], [3, 'Incomplete cord']] },
      { k: 'ccc', l: 'Continuous cord compression with a deficit', check: 1 },
    ], say: (t) => (t <= 3 ? '≤ 3: non-operative' : t === 4 ? '4: either' : '≥ 5: operative') },
    sins: { n: 'SINS (spinal instability, neoplastic)', type: 'score', items: [
      { k: 'loc', l: 'Location', opts: [[3, 'Junctional (O–C2, C7–T2, T11–L1, L5–S1)'], [2, 'Mobile (C3–C6, L2–L4)'], [1, 'Semi-rigid (T3–T10)'], [0, 'Rigid (S2–S5)']] },
      { k: 'pain', l: 'Pain', opts: [[3, 'Mechanical'], [1, 'Occasional, not mechanical'], [0, 'Pain-free']] },
      { k: 'bone', l: 'Bone lesion', opts: [[2, 'Lytic'], [1, 'Mixed'], [0, 'Blastic']] },
      { k: 'align', l: 'Radiographic alignment', opts: [[4, 'Subluxation / translation'], [2, 'De novo deformity (kyphosis / scoliosis)'], [0, 'Normal']] },
      { k: 'coll', l: 'Vertebral body collapse', opts: [[3, '> 50%'], [2, '< 50%'], [1, 'None, > 50% of the body involved'], [0, 'None of these']] },
      { k: 'post', l: 'Posterolateral involvement', opts: [[3, 'Bilateral'], [1, 'Unilateral'], [0, 'None']] },
    ], say: (t) => (t <= 6 ? '0–6: stable' : t <= 12 ? '7–12: indeterminate — surgical opinion' : '13–18: unstable') },
    tokuhashi: { n: 'Revised Tokuhashi (spinal metastasis)', type: 'score', items: [
      { k: 'kps', l: 'General condition (KPS)', opts: [[0, 'Poor (10–40%)'], [1, 'Moderate (50–70%)'], [2, 'Good (80–100%)']] },
      { k: 'ext', l: 'Extraspinal bone metastases', opts: [[0, '≥ 3'], [1, '1–2'], [2, 'None']] },
      { k: 'vb', l: 'Vertebral body metastases', opts: [[0, '≥ 3'], [1, '2'], [2, '1']] },
      { k: 'visc', l: 'Visceral metastases', opts: [[0, 'Unremovable'], [1, 'Removable'], [2, 'None']] },
      { k: 'prim', l: 'Primary site', opts: [[0, 'Lung, osteosarcoma, stomach, bladder, oesophagus, pancreas'], [1, 'Liver, gallbladder, unknown'], [2, 'Others'], [3, 'Kidney, uterus'], [4, 'Rectum'], [5, 'Thyroid, breast, prostate, carcinoid']] },
      { k: 'palsy', l: 'Palsy', opts: [[0, 'Complete (Frankel A, B)'], [1, 'Incomplete (Frankel C, D)'], [2, 'None (Frankel E)']] },
    ], say: (t) => (t <= 8 ? '0–8: expected survival < 6 months' : t <= 11 ? '9–11: ≥ 6 months' : '12–15: ≥ 1 year') },
    meyerding: P('Meyerding (listhesis)', [['I', '< 25%'], ['II', '25–50%'], ['III', '50–75%'], ['IV', '75–100%'], ['V', 'Spondyloptosis']]),
    pfirrmann: P('Pfirrmann (disc, MRI)', [['I', 'Homogeneous, bright, normal height'], ['II', 'Inhomogeneous ± bands, normal height'], ['III', 'Grey, nucleus–annulus unclear, height normal / slightly less'], ['IV', 'Grey–black, no distinction, height moderately less'], ['V', 'Black, collapsed']]),
    nurick: P('Nurick (myelopathy)', [['0', 'Root signs only'], ['1', 'Cord signs, walks normally'], ['2', 'Slight difficulty walking, can work'], ['3', 'Difficulty walking, cannot work full time'], ['4', 'Walks only with an aid'], ['5', 'Chair-bound / bedridden']]),
    mjoa: { n: 'mJOA (cervical myelopathy)', type: 'score', items: [
      { k: 'ue', l: 'Upper limb motor', opts: [[0, 'Cannot move the hands'], [1, 'Moves hands, cannot eat with a spoon'], [2, 'Eats with a spoon, cannot button a shirt'], [3, 'Buttons with great difficulty'], [4, 'Buttons with slight difficulty'], [5, 'Normal']] },
      { k: 'le', l: 'Lower limb motor', opts: [[0, 'No movement or sensation'], [1, 'Sensation only, cannot move legs'], [2, 'Moves legs, cannot walk'], [3, 'Walks on the flat with an aid'], [4, 'Stairs with a handrail'], [5, 'Marked imbalance, walks unaided'], [6, 'Mild imbalance, walks unaided'], [7, 'Normal']] },
      { k: 'sens', l: 'Upper limb sensation', opts: [[0, 'Complete loss'], [1, 'Severe loss / pain'], [2, 'Mild loss'], [3, 'Normal']] },
      { k: 'bl', l: 'Bladder', opts: [[0, 'Cannot void voluntarily'], [1, 'Marked difficulty'], [2, 'Mild–moderate difficulty'], [3, 'Normal']] },
    ], say: (t) => `${t} / 18 — ${t >= 15 ? 'mild' : t >= 12 ? 'moderate' : 'severe'}` },
    odi: { n: 'Oswestry Disability Index (ODI)', type: 'index', items: [
      ['Pain intensity', ['I have no pain at the moment', 'The pain is very mild at the moment', 'The pain is moderate at the moment', 'The pain is fairly severe at the moment', 'The pain is very severe at the moment', 'The pain is the worst imaginable at the moment']],
      ['Personal care (washing, dressing etc)', ['I can look after myself normally without causing extra pain', 'I can look after myself normally but it causes extra pain', 'It is painful to look after myself and I am slow and careful', 'I need some help but manage most of my personal care', 'I need help every day in most aspects of self-care', 'I do not get dressed, I wash with difficulty and stay in bed']],
      ['Lifting', ['I can lift heavy weights without extra pain', 'I can lift heavy weights but it gives extra pain', 'Pain prevents me from lifting heavy weights off the floor, but I can manage if they are conveniently placed eg. on a table', 'Pain prevents me from lifting heavy weights, but I can manage light to medium weights if they are conveniently positioned', 'I can lift very light weights', 'I cannot lift or carry anything at all']],
      ['Walking', ['Pain does not prevent me walking any distance', 'Pain prevents me from walking more than 2 kilometres', 'Pain prevents me from walking more than 1 kilometre', 'Pain prevents me from walking more than 500 metres', 'I can only walk using a stick or crutches', 'I am in bed most of the time']],
      ['Sitting', ['I can sit in any chair as long as I like', 'I can only sit in my favourite chair as long as I like', 'Pain prevents me sitting more than one hour', 'Pain prevents me from sitting more than 30 minutes', 'Pain prevents me from sitting more than 10 minutes', 'Pain prevents me from sitting at all']],
      ['Standing', ['I can stand as long as I want without extra pain', 'I can stand as long as I want but it gives me extra pain', 'Pain prevents me from standing for more than 1 hour', 'Pain prevents me from standing for more than 30 minutes', 'Pain prevents me from standing for more than 10 minutes', 'Pain prevents me from standing at all']],
      ['Sleeping', ['My sleep is never disturbed by pain', 'My sleep is occasionally disturbed by pain', 'Because of pain I have less than 6 hours sleep', 'Because of pain I have less than 4 hours sleep', 'Because of pain I have less than 2 hours sleep', 'Pain prevents me from sleeping at all']],
      ['Sex life (if applicable)', ['My sex life is normal and causes no extra pain', 'My sex life is normal but causes some extra pain', 'My sex life is nearly normal but is very painful', 'My sex life is severely restricted by pain', 'My sex life is nearly absent because of pain', 'Pain prevents any sex life at all']],
      ['Social life', ['My social life is normal and gives me no extra pain', 'My social life is normal but increases the degree of pain', 'Pain has no significant effect on my social life apart from limiting my more energetic interests eg. sport', 'Pain has restricted my social life and I do not go out as often', 'Pain has restricted my social life to my home', 'I have no social life because of pain']],
      ['Travelling', ['I can travel anywhere without pain', 'I can travel anywhere but it gives me extra pain', 'Pain is bad but I manage journeys over two hours', 'Pain restricts me to journeys of less than one hour', 'Pain restricts me to short necessary journeys under 30 minutes', 'Pain prevents me from travelling except to receive treatment']],
    ],
      say: (pc) => `${pc}% — ${pc <= 20 ? 'minimal' : pc <= 40 ? 'moderate' : pc <= 60 ? 'severe' : pc <= 80 ? 'crippled' : 'bed-bound'} disability` },
    ndi: { n: 'Neck Disability Index (NDI)', type: 'index', items: ['Pain intensity', 'Personal care', 'Lifting', 'Reading', 'Headaches', 'Concentration', 'Work', 'Driving', 'Sleeping', 'Recreation'],
      say: (pc, raw) => `${raw} / 50 (${pc}%) — ${raw <= 4 ? 'no' : raw <= 14 ? 'mild' : raw <= 24 ? 'moderate' : raw <= 34 ? 'severe' : 'complete'} disability` },
    // ---- more textbook classifications (Campbell, Rockwood, Apley, Maheshwari) ----
    robinson: P('Robinson / Edinburgh (clavicle)', [['1A', 'Medial, undisplaced'], ['1B', 'Medial, displaced'], ['2A1', 'Diaphysis, undisplaced'], ['2A2', 'Diaphysis, angulated'], ['2B1', 'Diaphysis, displaced, simple / wedge'], ['2B2', 'Diaphysis, displaced, comminuted / segmental'], ['3A', 'Lateral, undisplaced'], ['3B', 'Lateral, displaced']]),
    rockwood: P('Rockwood (AC joint)', [['I', 'AC sprain'], ['II', 'AC torn, CC intact'], ['III', 'AC + CC torn, 100% displacement'], ['IV', 'Clavicle posterior into trapezius'], ['V', '100–300% superior displacement'], ['VI', 'Inferior (subcoracoid)']]),
    shoulderDisl: P('Shoulder dislocation — type', [['Anterior subcoracoid', ''], ['Anterior subglenoid', ''], ['Anterior subclavicular', ''], ['Intrathoracic', ''], ['Posterior', ''], ['Inferior', 'Luxatio erecta']]),
    instab: P('Shoulder instability (Thomas & Matsen)', [['TUBS', 'Traumatic, Unidirectional, Bankart, Surgery'], ['AMBRI', 'Atraumatic, Multidirectional, Bilateral, Rehabilitation, Inferior capsular shift']]),
    ideberg: P('Ideberg (glenoid)', [['IA', 'Anterior rim'], ['IB', 'Posterior rim'], ['II', 'Transverse, exits inferiorly'], ['III', 'Exits superiorly'], ['IV', 'Exits through the scapular body'], ['V', 'Combination of II–IV'], ['VI', 'Severe comminution']]),
    cofield: P('Cofield (rotator cuff tear size)', [['Small', '< 1 cm'], ['Medium', '1–3 cm'], ['Large', '3–5 cm'], ['Massive', '> 5 cm']]),
    milch: P('Milch (lateral condyle, child)', [['I', 'Lateral to the trochlear groove (through the capitellum) — stable'], ['II', 'Into the trochlear groove — unstable']]),
    watsonJones: P('Watson-Jones (medial epicondyle)', [['I', 'Minimal displacement'], ['II', 'Displaced to the joint level'], ['III', 'Incarcerated in the joint'], ['IV', 'With elbow dislocation']]),
    riseborough: P('Riseborough–Radin (intercondylar humerus)', [['I', 'Undisplaced'], ['II', 'Displaced, no rotation'], ['III', 'Displaced with rotation'], ['IV', 'Comminuted articular surface']]),
    bryanMorrey: P('Bryan–Morrey (capitellum)', [['I', 'Hahn–Steinthal: large capitellar fragment'], ['II', 'Kocher–Lorenz: thin osteochondral shell'], ['III', 'Comminuted'], ['IV', 'McKee: coronal shear into the trochlea']]),
    regan: P('Regan–Morrey (coronoid)', [['I', 'Tip avulsion'], ['II', '≤ 50% of the coronoid'], ['III', '> 50% of the coronoid']]),
    colton: P('Colton (olecranon)', [['I', 'Undisplaced, stable'], ['IIA', 'Avulsion'], ['IIB', 'Oblique / transverse'], ['IIC', 'Comminuted'], ['IID', 'Fracture-dislocation']]),
    obrien: P("O'Brien (radial neck, child)", [['I', '< 30° angulation'], ['II', '30–60°'], ['III', '> 60°']]),
    fernandez: P('Fernandez (distal radius, mechanism)', [['I', 'Bending — Colles / Smith'], ['II', 'Shearing — Barton / radial styloid'], ['III', 'Compression — die-punch'], ['IV', 'Avulsion — radiocarpal fracture-dislocation'], ['V', 'Combined, high velocity']]),
    melone: P('Melone (intra-articular distal radius)', [['I', 'Undisplaced, stable'], ['IIA', 'Displaced die-punch, reducible'], ['IIB', 'Displaced die-punch, irreducible'], ['III', 'With a volar spike'], ['IV', 'Split, rotated medial complex'], ['V', 'Explosion']]),
    thomas: P('Thomas (Smith fracture)', [['I', 'Extra-articular transverse'], ['II', 'Extra-articular oblique (dorsal to volar)'], ['III', 'Intra-articular oblique (volar Barton)']]),
    russe: P('Russe (scaphoid)', [['Horizontal oblique', 'Stable'], ['Transverse', 'Stable'], ['Vertical oblique', 'Unstable']]),
    mayfield: P('Mayfield (perilunate instability)', [['I', 'Scapholunate disruption'], ['II', '+ lunocapitate'], ['III', '+ lunotriquetral (perilunate dislocation)'], ['IV', 'Lunate dislocation']]),
    lichtman: P('Lichtman (Kienböck)', [['I', 'Normal X-ray, MRI changes'], ['II', 'Lunate sclerosis'], ['IIIA', 'Lunate collapse, carpal height kept'], ['IIIB', 'Collapse + carpal collapse / scaphoid rotation'], ['IV', 'Pancarpal arthritis']]),
    verdan: P('Verdan (flexor tendon zone)', [['I', 'Distal to the FDS insertion'], ['II', 'No-man\'s land: A1 pulley to the FDS insertion'], ['III', 'Palm: carpal tunnel to the A1 pulley'], ['IV', 'Carpal tunnel'], ['V', 'Forearm, proximal to the carpal tunnel']]),
    seddon: P('Seddon (nerve injury)', [['Neurapraxia', 'Conduction block, axon intact'], ['Axonotmesis', 'Axon divided, sheath intact'], ['Neurotmesis', 'Nerve divided']]),
    sunderland: P('Sunderland (nerve injury)', [['I', 'Neurapraxia'], ['II', 'Axon divided, endoneurium intact'], ['III', '+ endoneurium'], ['IV', '+ perineurium (only epineurium intact)'], ['V', 'Complete transection']]),
    denisSacrum: P('Denis (sacrum)', [['Zone I', 'Lateral to the foramina (ala)'], ['Zone II', 'Through the foramina'], ['Zone III', 'Medial to the foramina (canal)']]),
    epsteinAnt: P('Epstein (anterior hip dislocation)', [['I', 'Superior (pubic)'], ['II', 'Inferior (obturator)']]),
    nofSite: P('Neck of femur — anatomical', [['Subcapital', 'Intracapsular'], ['Transcervical', 'Intracapsular'], ['Basicervical', 'Extracapsular border']]),
    delbet: P('Delbet (hip fracture, child)', [['I', 'Transepiphyseal'], ['II', 'Transcervical'], ['III', 'Cervicotrochanteric (basicervical)'], ['IV', 'Intertrochanteric']]),
    singh: P('Singh index (osteoporosis)', [['6', 'All trabecular groups normal'], ['5', "Ward's triangle prominent"], ['4', 'Secondary tensile trabeculae lost'], ['3', 'Break in the principal tensile group — osteoporosis'], ['2', 'Only the principal compressive group left'], ['1', 'Principal compressive group reduced']]),
    evansClassic: P('Evans (intertrochanteric)', [['I stable', 'Line from the LT upward-outward; posteromedial cortex intact / restorable'], ['I unstable', 'Posteromedial comminution, cortex not restorable'], ['II', 'Reverse obliquity']]),
    boydGriffin: P('Boyd–Griffin (trochanteric)', [['I', 'Linear, along the intertrochanteric line'], ['II', 'Comminuted, main line along the intertrochanteric line'], ['III', 'Subtrochanteric component (line across the proximal shaft at / below the LT)'], ['IV', 'Trochanteric + proximal shaft, in two planes (spiral)']]),
    fielding: P('Fielding (subtrochanteric)', [['I', 'At the lesser trochanter'], ['II', '< 2.5 cm below the LT'], ['III', '2.5–5 cm below the LT']]),
    neerFemur: P('Neer (supracondylar femur)', [['I', 'Minimal displacement'], ['IIA', 'Medial displacement of the condyles'], ['IIB', 'Lateral displacement of the condyles'], ['III', 'Supracondylar + shaft comminution']]),
    letenneur: P('Letenneur (Hoffa)', [['I', 'Vertical, parallel to the posterior femoral cortex'], ['IIa', 'Horizontal, base of the condyle'], ['IIb', 'Horizontal, middle'], ['IIc', 'Horizontal, small posterior fragment'], ['III', 'Oblique']]),
    hohl: P('Hohl (tibial plateau)', [['Undisplaced', ''], ['Local compression', ''], ['Split compression', ''], ['Total condylar depression', ''], ['Split', ''], ['Comminuted', '']]),
    hohlMoore: P('Hohl & Moore (plateau fracture-dislocation)', [['I', 'Coronal split of the medial condyle'], ['II', 'Entire condyle'], ['III', 'Rim avulsion'], ['IV', 'Rim compression'], ['V', 'Four-part']]),
    meyers: P('Meyers–McKeever (tibial spine)', [['I', 'Minimal displacement'], ['II', 'Anterior elevation, posterior hinge'], ['IIIA', 'Completely displaced'], ['IIIB', 'Displaced and rotated'], ['IV', 'Comminuted (Zaricznyj)']]),
    ogden: P('Ogden (tibial tuberosity, child)', [['I', 'Distal tip of the tuberosity'], ['II', 'At the tuberosity–physis junction'], ['III', 'Into the knee joint'], ['IV', 'Through the whole proximal tibial physis'], ['V', 'Periosteal sleeve']]),
    tscherne: P('Tscherne (closed soft-tissue injury)', [['C0', 'Minimal, indirect injury'], ['C1', 'Superficial abrasion / contusion'], ['C2', 'Deep contaminated abrasion, muscle contusion, impending compartment syndrome'], ['C3', 'Extensive crush, muscle destruction, compartment syndrome / vascular injury']]),
    gissane: { n: 'Crucial angle of Gissane', type: 'measure', unit: '°', say: (x) => (x < 120 || x > 145 ? 'abnormal (normal 120–145°)' : 'normal (120–145°)') },
    quenu: P('Quénu–Küss (Lisfranc)', [['Homolateral', 'All metatarsals displaced one way'], ['Isolated', 'One or two metatarsals'], ['Divergent', 'Medial and lateral apart']]),
    meniscus: P('Meniscal tear — pattern', [['Longitudinal', ''], ['Bucket-handle', ''], ['Radial', ''], ['Horizontal', ''], ['Flap / oblique', ''], ['Complex', ''], ['Root', '']]),
    // spine
    frankel: P('Frankel grade', [['A', 'Complete'], ['B', 'Sensory only'], ['C', 'Motor useless'], ['D', 'Motor useful'], ['E', 'Normal']]),
    odontoid: P("Anderson–D'Alonzo (odontoid)", [['I', 'Tip (alar ligament avulsion)'], ['II', 'Base / waist of the dens'], ['III', 'Into the C2 body']]),
    hangman: P("Levine–Edwards (hangman's)", [['I', '< 3 mm translation, no angulation'], ['II', '> 3 mm translation + angulation'], ['IIA', 'Angulation without translation'], ['III', 'With bilateral C2–3 facet dislocation']]),
    atlas: P('Landells (atlas)', [['I', 'Isolated anterior or posterior arch'], ['II', 'Burst (Jefferson)'], ['III', 'Lateral mass']]),
    tuli: P("Tuli (Pott's paraplegia)", [['I', 'Negligible: patient unaware, examiner finds signs'], ['II', 'Mild: aware, walks with support'], ['III', 'Moderate: non-ambulatory, paralysis in extension, sensory loss < 50%'], ['IV', 'Severe: flexor spasms / paralysis in flexion / sensory loss > 50% / sphincters']]),
    discMorph: P('Disc herniation — morphology', [['Bulge', 'Diffuse, > 25% circumference'], ['Protrusion', 'Base wider than the dome'], ['Extrusion', 'Dome wider than the base'], ['Sequestration', 'Free fragment']]),
    wiltse: P('Wiltse (spondylolisthesis)', [['I', 'Dysplastic'], ['IIA', 'Isthmic — lytic pars'], ['IIB', 'Isthmic — elongated pars'], ['IIC', 'Isthmic — acute pars fracture'], ['III', 'Degenerative'], ['IV', 'Traumatic'], ['V', 'Pathological'], ['VI', 'Iatrogenic']]),
    cobb: { n: 'Cobb angle', type: 'measure', unit: '°', say: (x) => (x < 10 ? '< 10°: not scoliosis' : x < 25 ? 'mild' : x <= 40 ? 'moderate (brace)' : 'severe (surgery)') },
    // children
    southwick: { n: 'Southwick angle (SCFE)', type: 'measure', unit: '°', say: (x) => (x < 30 ? 'mild (< 30°)' : x <= 50 ? 'moderate (30–50°)' : 'severe (> 50°)') },
    catterall: P('Catterall (Perthes)', [['I', 'Anterior head only, no sequestrum'], ['II', 'Anterior head, sequestrum, columns preserved'], ['III', 'Most of the head'], ['IV', 'Whole head']]),
    waldenstrom: P('Waldenström stage (Perthes)', [['Initial', 'Sclerosis, small head'], ['Fragmentation', ''], ['Reossification', ''], ['Healed', 'Remodelling']]),
    graf: P('Graf (hip USG, infant)', [['I', 'Mature, α ≥ 60°'], ['IIa', 'Physiologically immature (< 3 months), α 50–59°'], ['IIb', 'Delayed ossification (> 3 months), α 50–59°'], ['IIc', 'Critical, α 43–49°'], ['D', 'Decentring'], ['III', 'Dislocated, cartilage roof pushed up'], ['IV', 'Dislocated, roof pushed down']]),
    sillence: P('Sillence (osteogenesis imperfecta)', [['I', 'Mild, blue sclerae'], ['II', 'Perinatal lethal'], ['III', 'Progressively deforming'], ['IV', 'Moderate, normal sclerae']]),
    langenskiold: P('Langenskiöld (Blount)', [['I', 'Metaphyseal beaking'], ['II', 'Saucer-shaped depression'], ['III', 'Step in the medial metaphysis'], ['IV', 'Epiphysis fills the step'], ['V', 'Double epiphyseal plate'], ['VI', 'Bony bar']]),
    // infection, arthritis, arthroplasty
    wagner: P('Wagner (diabetic foot)', [['0', 'At risk, no ulcer'], ['1', 'Superficial ulcer'], ['2', 'Deep ulcer to tendon / capsule / bone'], ['3', 'Deep with abscess / osteomyelitis'], ['4', 'Localised (forefoot / heel) gangrene'], ['5', 'Whole-foot gangrene']]),
    waldvogel: P('Waldvogel (osteomyelitis)', [['Haematogenous — acute', ''], ['Haematogenous — chronic', ''], ['Contiguous focus', ''], ['Vascular insufficiency', '']]),
    ahlback: P('Ahlbäck (knee OA)', [['I', 'Joint space narrowing (< 3 mm)'], ['II', 'Joint space obliterated'], ['III', 'Bone attrition < 5 mm'], ['IV', 'Bone attrition 5–10 mm'], ['V', 'Attrition > 10 mm / subluxation']]),
    paprosky: P('Paprosky (acetabular defect)', [['I', 'Minimal deformity, rim intact'], ['IIA', 'Superomedial migration'], ['IIB', 'Superolateral migration, < 1/3 rim missing'], ['IIC', 'Medial wall defect'], ['IIIA', '"Up and out" > 3 cm'], ['IIIB', '"Up and in", Köhler\'s line broken']]),
    aori: P('AORI (knee bone defect)', [['1', 'Intact metaphysis'], ['2A', 'One condyle / plateau deficient'], ['2B', 'Both deficient'], ['3', 'Deficient metaphysis']]),
    vancouver: P('Vancouver (periprosthetic femur)', [['AG', 'Greater trochanter'], ['AL', 'Lesser trochanter'], ['B1', 'Around the stem, stem well fixed'], ['B2', 'Stem loose, good bone stock'], ['B3', 'Stem loose, poor bone stock'], ['C', 'Well below the stem']]),
    // ---- outcome scores (at follow-up; not nagged for) ----
    hhs: { n: 'Harris Hip Score', type: 'score', later: true, items: [
      { k: 'pain', l: 'Pain', opts: [[44, 'None / ignores it'], [40, 'Slight, occasional'], [30, 'Mild, no effect on ordinary activity'], [20, 'Moderate, some limitation'], [10, 'Marked, serious limitation'], [0, 'Totally disabled']] },
      { k: 'limp', l: 'Limp', opts: [[11, 'None'], [8, 'Slight'], [5, 'Moderate'], [0, 'Severe']] },
      { k: 'sup', l: 'Support', opts: [[11, 'None'], [7, 'Cane for long walks'], [5, 'Cane most of the time'], [3, 'One crutch'], [2, 'Two canes'], [0, 'Two crutches / cannot walk']] },
      { k: 'dist', l: 'Distance walked', opts: [[11, 'Unlimited'], [8, 'Six blocks'], [5, 'Two–three blocks'], [2, 'Indoors only'], [0, 'Bed and chair']] },
      { k: 'stairs', l: 'Stairs', opts: [[4, 'Normally, without a rail'], [2, 'With a rail'], [1, 'In any manner'], [0, 'Unable']] },
      { k: 'shoes', l: 'Shoes and socks', opts: [[4, 'With ease'], [2, 'With difficulty'], [0, 'Unable']] },
      { k: 'sit', l: 'Sitting', opts: [[5, 'Any chair, 1 hour'], [3, 'High chair, 30 min'], [0, 'Cannot sit 30 min']] },
      { k: 'trans', l: 'Public transport', opts: [[1, 'Able'], [0, 'Unable']] },
      { k: 'def', l: 'Deformity', opts: [[4, 'None: FFD < 30°, adduction < 10°, IR in extension < 10°, LLD < 3.2 cm'], [0, 'Any of these']] },
      { k: 'rom', l: 'Range of motion points (0 – 5)', num: true, max: 5 },
    ], say: (t) => (t >= 90 ? 'excellent' : t >= 80 ? 'good' : t >= 70 ? 'fair' : 'poor') },
    kss: { n: 'Knee Society Score — knee', type: 'score', later: true, items: [
      { k: 'pain', l: 'Pain', opts: [[50, 'None'], [45, 'Mild / occasional'], [40, 'Mild, stairs only'], [30, 'Mild, walking and stairs'], [20, 'Moderate, occasional'], [10, 'Moderate, continual'], [0, 'Severe']] },
      { k: 'rom', l: 'Range of motion (1 point per 5° of arc, max 25)', num: true, max: 25 },
      { k: 'ap', l: 'AP stability', opts: [[10, '< 5 mm'], [5, '5–10 mm'], [0, '> 10 mm']] },
      { k: 'ml', l: 'Mediolateral stability', opts: [[15, '< 5°'], [10, '6–9°'], [5, '10–14°'], [0, '≥ 15°']] },
      { k: 'ffd', l: 'Flexion contracture', opts: [[0, 'None (< 5°)'], [-2, '5–10°'], [-5, '10–15°'], [-10, '16–20°'], [-15, '> 20°']] },
      { k: 'lag', l: 'Extension lag', opts: [[0, 'None'], [-5, '< 10°'], [-10, '10–20°'], [-15, '> 20°']] },
      { k: 'align', l: 'Alignment deduction (0 for 5–10° valgus; −3 per degree outside, max −20)', num: true, max: 0, min: -20 },
    ], say: (t) => (t >= 80 ? 'excellent' : t >= 70 ? 'good' : t >= 60 ? 'fair' : 'poor') },
    kssf: { n: 'Knee Society Score — function', type: 'score', later: true, items: [
      { k: 'walk', l: 'Walking', opts: [[50, 'Unlimited'], [40, '> 10 blocks'], [30, '5–10 blocks'], [20, '< 5 blocks'], [10, 'Housebound'], [0, 'Unable']] },
      { k: 'stairs', l: 'Stairs', opts: [[50, 'Normal up and down'], [40, 'Normal up, down with a rail'], [30, 'Up and down with a rail'], [15, 'Up with a rail, unable down'], [0, 'Unable']] },
      { k: 'aid', l: 'Walking aid', opts: [[0, 'None'], [-5, 'Cane'], [-10, 'Two canes'], [-20, 'Crutches / walker']] },
    ], say: (t) => (t >= 80 ? 'excellent' : t >= 70 ? 'good' : t >= 60 ? 'fair' : 'poor') },
    meps: { n: 'Mayo Elbow Performance Score', type: 'score', later: true, items: [
      { k: 'pain', l: 'Pain', opts: [[45, 'None'], [30, 'Mild'], [15, 'Moderate'], [0, 'Severe']] },
      { k: 'arc', l: 'Arc of motion', opts: [[20, '> 100°'], [15, '50–100°'], [5, '< 50°']] },
      { k: 'stab', l: 'Stability', opts: [[10, 'Stable'], [5, 'Moderate instability'], [0, 'Gross instability']] },
      { k: 'comb', l: 'Can comb hair', check: 5 }, { k: 'eat', l: 'Can feed self', check: 5 }, { k: 'hyg', l: 'Can do personal hygiene', check: 5 },
      { k: 'shirt', l: 'Can put on a shirt', check: 5 }, { k: 'shoe', l: 'Can put on shoes', check: 5 },
    ], say: (t) => (t >= 90 ? 'excellent' : t >= 75 ? 'good' : t >= 60 ? 'fair' : 'poor') },
    lysholm: { n: 'Lysholm knee score', type: 'score', later: true, items: [
      { k: 'limp', l: 'Limp', opts: [[5, 'None'], [3, 'Slight or periodic'], [0, 'Severe and constant']] },
      { k: 'sup', l: 'Support', opts: [[5, 'None'], [2, 'Stick or crutch'], [0, 'Cannot bear weight']] },
      { k: 'lock', l: 'Locking', opts: [[15, 'No locking or catching'], [10, 'Catching, no locking'], [6, 'Locks occasionally'], [2, 'Locks frequently'], [0, 'Locked on examination']] },
      { k: 'inst', l: 'Instability', opts: [[25, 'Never gives way'], [20, 'Rarely, in sport / severe exertion'], [15, 'Often in sport'], [10, 'Occasionally in daily activity'], [5, 'Often in daily activity'], [0, 'Every step']] },
      { k: 'pain', l: 'Pain', opts: [[25, 'None'], [20, 'Slight, on severe exertion'], [15, 'Marked, on severe exertion'], [10, 'Marked, after walking > 2 km'], [5, 'Marked, after walking < 2 km'], [0, 'Constant']] },
      { k: 'swell', l: 'Swelling', opts: [[10, 'None'], [6, 'On severe exertion'], [2, 'On ordinary exertion'], [0, 'Constant']] },
      { k: 'stairs', l: 'Stairs', opts: [[10, 'No problem'], [6, 'Slightly impaired'], [2, 'One step at a time'], [0, 'Impossible']] },
      { k: 'squat', l: 'Squatting', opts: [[5, 'No problem'], [4, 'Slightly impaired'], [2, 'Not beyond 90°'], [0, 'Impossible']] },
    ], say: (t) => (t >= 95 ? 'excellent' : t >= 84 ? 'good' : t >= 65 ? 'fair' : 'poor') },
    tegner: P('Tegner activity level', [['10', 'Competitive sport — national / international (football, rugby)'], ['9', 'Competitive sport — lower divisions'], ['8', 'Competitive squash, badminton, athletics (jumping)'], ['7', 'Competitive tennis, running; recreational football'], ['6', 'Recreational tennis, badminton, jogging ≥ 5 times a week'], ['5', 'Heavy labour; jogging on uneven ground ≥ 2 times a week'], ['4', 'Moderately heavy labour; jogging on even ground'], ['3', 'Light labour; swimming, walking in the forest'], ['2', 'Light labour; walking on uneven ground'], ['1', 'Sedentary work; walking on even ground'], ['0', 'Sick leave / disability because of the knee']], { later: true }),
    constant: { n: 'Constant–Murley (shoulder)', type: 'score', later: true, items: [
      { k: 'pain', l: 'Pain (max 15)', num: true, max: 15 }, { k: 'adl', l: 'Activities of daily living (max 20)', num: true, max: 20 },
      { k: 'rom', l: 'Range of motion (max 40)', num: true, max: 40 }, { k: 'power', l: 'Power (max 25)', num: true, max: 25 },
    ], say: (t) => (t >= 86 ? 'excellent' : t >= 71 ? 'good' : t >= 56 ? 'fair' : 'poor') },
    aofas: { n: 'AOFAS ankle–hindfoot', type: 'score', later: true, items: [
      { k: 'pain', l: 'Pain (max 40)', num: true, max: 40 }, { k: 'func', l: 'Function (max 50)', num: true, max: 50 }, { k: 'align', l: 'Alignment (max 10)', num: true, max: 10 },
    ], say: (t) => (t >= 90 ? 'excellent' : t >= 80 ? 'good' : t >= 70 ? 'fair' : 'poor') },
    gartlandWerley: { n: 'Gartland & Werley (distal radius)', type: 'score', later: true, items: [
      { k: 'def', l: 'Residual deformity (0 – 3)', num: true, max: 3 }, { k: 'subj', l: 'Subjective (0 – 6)', num: true, max: 6 },
      { k: 'obj', l: 'Objective (0 – 5)', num: true, max: 5 }, { k: 'comp', l: 'Complications (0 – 5)', num: true, max: 5 },
    ], say: (t) => `demerit ${t <= 2 ? 'excellent' : t <= 8 ? 'good' : t <= 20 ? 'fair' : 'poor'}` },
    flynn: P("Flynn's criteria (supracondylar outcome)", [['Excellent', '0–5° loss of carrying angle / motion'], ['Good', '6–10°'], ['Fair', '11–15°'], ['Poor', '> 15°']], { later: true }),
    asia: { n: 'ASIA chart (ISNCSCI)', type: 'asia' },
  };

  // ---- which ones fit a case -----------------------------------------------------------------------------
  const SPINE_RE = /SPINE|SPINAL|VERTEB|ODONTOID|\bDENS\b|HANGMAN|ATLAS|JEFFERSON|\b[CDTL]\d{1,2}\b|PIVD|DISC (PROLAPSE|HERNIA|BULGE)|LISTHESIS|POTT|MYELOPATHY|CAUDA|CORD COMPRESSION|PARAPLEG|QUADRIPLEG|TETRAPLEG|SPONDYL/;
  const CERV_RE = /CERVICAL|\bC[1-7]\b|ODONTOID|\bDENS\b|HANGMAN|ATLAS|JEFFERSON/;
  const UPPER_C = /ODONTOID|\bDENS\b|HANGMAN|ATLAS|JEFFERSON/;
  const isSpine = (c) => SPINE_RE.test(String(c.diagnosis || '').toUpperCase());
  const spineInjury = (c) => { const D = String(c.diagnosis || '').toUpperCase(); return isSpine(c) && /FRACTURE|BURST|WEDGE|COMPRESSION FRACTURE|DISLOCATION|CHANCE|INJURY|TRAUMA|SCI\b/.test(D) && !/PIVD|DISC|STENOSIS|LISTHESIS|POTT|SPONDYLO|METASTA|TUBERC/.test(D); };
  function applicable(c) {
    const D = String(c.diagnosis || '').toUpperCase();
    const all = `${D} ${String(c.plan || '').toUpperCase()} ${String(c.procedureDone || '').toUpperCase()}`;
    const F = new Set(typeof researchFolders === 'function' ? researchFolders(c) : []);
    const age = parseFloat(c.age);
    const child = age > 0 && age < 16;
    const out = [];
    const add = (...k) => k.forEach((x) => { if (!out.includes(x)) out.push(x); });
    if (F.has('clavicle') && !/ACROMIO|\bACJ\b|AC JOINT/.test(D)) add('allman', 'robinson', ...(/LATERAL|DISTAL/.test(D) ? ['neerClav'] : []));
    if (/ACROMIO ?CLAVICULAR|\bACJ\b|AC JOINT/.test(D)) add('rockwood');
    if (/SHOULDER DISLOCATION|DISLOCATION (OF )?(THE )?SHOULDER/.test(D)) add('shoulderDisl');
    if (/RECURRENT|BANKART|INSTABILITY/.test(D) && /SHOULDER|BANKART/.test(D)) add('instab');
    if (/GLENOID/.test(D)) add('ideberg');
    if (/ROTATOR CUFF|SUPRASPINATUS/.test(D)) add('cofield', 'constant');
    if (/MEDIAL EPICONDYLE/.test(D)) add('watsonJones');
    if (/CAPITELLUM/.test(D)) add('bryanMorrey');
    if (/CORONOID|TERRIBLE TRIAD/.test(D)) add('regan');
    if (/RADIAL NECK/.test(D) && child) add('obrien');
    if (/PERILUNATE|LUNATE DISLOCATION/.test(D)) add('mayfield');
    if (/KIENB|LUNATE (AVN|OSTEONECROSIS)/.test(D)) add('lichtman');
    if (/FLEXOR TENDON|\bFDP\b|\bFDS\b|\bFPL\b/.test(D)) add('verdan');
    if (/NERVE (INJURY|PALSY)|(RADIAL|ULNAR|MEDIAN|PERONEAL|SCIATIC) NERVE|WRIST DROP|FOOT DROP|BRACHIAL PLEXUS/.test(D)) add('seddon', 'sunderland');
    if (F.has('proxhum')) add('neer', 'constant');
    if (F.has('humshaft')) add('ao12');
    if (F.has('disthum')) {
      if (/LATERAL CONDYLE/.test(D) && child) add('jakob');
      else if (child || /CHILD|PAEDIATRIC|PEDIATRIC/.test(D)) add('gartland');
      else add('ao13', ...(/INTERCONDYLAR|BICOLUMN|T ?-?TYPE|Y ?-?TYPE/.test(D) ? ['riseborough'] : []), 'meps');
      if (/LATERAL CONDYLE/.test(D) && child) add('milch');
      if (child && /SUPRACONDYLAR/.test(D)) add('flynn');
    }
    if (/OLECRANON/.test(D)) add('mayo', 'colton', 'meps');
    if (/RADIAL HEAD|RADIAL NECK/.test(D) && !child) add('mason', 'meps');
    if (/MONTEGGIA/.test(D)) add('bado');
    if (F.has('forearm') && !child) add('ao22');
    if (F.has('distrad')) add('frykman', 'fernandez', 'ao23', ...(/INTRA ?-?ARTICULAR|DIE ?PUNCH/.test(D) ? ['melone'] : []), ...(/SMITH/.test(D) ? ['thomas'] : []), 'gartlandWerley');
    if (/SCAPHOID/.test(D)) add('herbert', 'russe');
    if (F.has('pelvis') && !/^\s*(FRACTURE )?(OF )?(THE )?SACRUM\b/.test(D)) add('youngBurgess', 'tile');
    if (/SACRUM|SACRAL/.test(D)) add('denisSacrum');
    if (F.has('acetab')) add('letournel', 'hhs');
    if (F.has('nof')) add(...(child ? ['delbet'] : ['garden', 'pauwels', 'nofSite', 'singh']), 'hhs');
    if (F.has('it')) add('evansClassic', 'boydGriffin', 'evans', 'ao31a', 'singh', 'hhs');
    if (F.has('subtroch')) add('seinsheimer', 'russellTaylor', 'fielding', 'hhs');
    if (F.has('hipdisl') || /DISLOCATION.{0,25}\bHIP\b|\bHIP\b.{0,10}DISLOCATION/.test(D)) add(/ANTERIOR/.test(D) ? 'epsteinAnt' : 'thompsonEpstein');
    if (/FEMORAL HEAD|HEAD (OF )?(THE )?FEMUR|PIPKIN/.test(D)) add('pipkin');
    if (F.has('femshaft')) add('winquist', 'ao32');
    if (F.has('distfem')) add('ao33', 'neerFemur');
    if (/HOFFA/.test(D)) add('letenneur');
    if (F.has('patella') && !/DISLOCATION|CHONDROMALACIA/.test(D)) add('patella');
    if (F.has('plateau')) add('schatzker', 'hohl', ...(/DISLOCATION/.test(D) ? ['hohlMoore'] : []));
    if (/TIBIAL SPINE|TIBIAL EMINENCE|INTERCONDYLAR EMINENCE|ACL AVULSION/.test(D)) add('meyers');
    if (/TIBIAL TUBEROSITY/.test(D) && age < 18) add('ogden');
    if (/KNEE DISLOCATION|DISLOCATION (OF )?(THE )?KNEE|MULTI ?LIGAMENT/.test(D)) add('schenck');
    if (F.has('tibshaft')) add('ao42');
    if ((F.has('tibshaft') || F.has('pilon') || F.has('plateau') || F.has('femshaft')) && !F.has('open')) add('tscherne');
    if (F.has('pilon')) add('ruedi');
    if (F.has('ankle') && /MALLEOL|ANKLE FRACTURE|FRACTURE (OF )?(THE )?ANKLE/.test(D)) add('weber', 'laugeHansen', 'aofas');
    if (F.has('pilon')) add('aofas');
    if (/CALCAN/.test(D)) add('sanders', 'essex', 'bohler', 'gissane', 'aofas');
    if (/TALUS|TALAR/.test(D)) add('hawkins', 'aofas');
    if (/LISFRANC|TARSO ?METATARSAL/.test(D)) add('myerson', 'quenu');
    if (/(5TH|FIFTH) METATARSAL|JONES/.test(D)) add('lawrence');
    if (F.has('open')) add('gustilo');
    if (F.has('open') && /GRADE\s*(III|3)\s*[BC]\b|\bIII\s*[BC]\b|MANGLED|VASCULAR INJURY/.test(D)) add('mess');
    if (/MANGLED|CRUSH/.test(D)) add('mess');
    if (age < 18 && /EPIPHYS|PHYSEAL|PHYSIS|GROWTH PLATE|SALTER/.test(D)) add('salter');
    if (F.has('nonunion') && /NON ?-?UNION/.test(D)) add('weberCech');
    if (F.has('osteomyel')) add('cierny', 'waldvogel');
    if (/DIABETIC FOOT|GANGRENE|DIABETIC ULCER/.test(D)) add('wagner');
    if (/OSTEOARTHRITIS|\bOA\b|\bOA KNEE|\bOA HIP/.test(D)) add('kl', ...(/KNEE/.test(D) ? ['ahlback'] : []));
    const P2 = `${String(c.plan || '')} ${String(c.procedureDone || '')}`.toUpperCase();
    if (F.has('tkr') || F.has('ukr') || /\bTKR\b|\bTKA\b|TOTAL KNEE|\bUKR\b/.test(P2)) add('kss', 'kssf');
    if (F.has('thr') || F.has('hemi') || /\bTHR\b|\bTHA\b|TOTAL HIP|BIPOLAR|HEMIARTHROPLASTY/.test(P2)) add('hhs');
    if (F.has('revision') || /REVISION/.test(P2)) add(...(/KNEE|TKR/.test(all) ? ['aori'] : ['paprosky']));
    if (/PERIPROSTHETIC/.test(D)) add('vancouver');
    if (F.has('acl') || /\bACL\b|\bPCL\b|CRUCIATE/.test(D)) add('lysholm', 'tegner');
    if (F.has('menisc')) add('meniscus', 'lysholm', 'tegner');
    if (/\bAVN\b|AVASCULAR NECROSIS|OSTEONECROSIS/.test(D)) add('ficat');
    if (/\bDDH\b|DEVELOPMENTAL DYSPLASIA/.test(D)) add('tonnis');
    if (/PERTHES/.test(D)) add('herring', 'catterall', 'waldenstrom');
    if (/\bSCFE\b|SLIPPED CAPITAL/.test(D)) add('loder', 'southwick');
    if (/\bDDH\b|DEVELOPMENTAL DYSPLASIA/.test(D) && age < 1) add('graf');
    if (/OSTEOGENESIS IMPERFECTA|\bOI\b/.test(D)) add('sillence');
    if (/BLOUNT/.test(D)) add('langenskiold');
    if (F.has('ctev')) add('pirani');
    // tumour
    const spine = isSpine(c);
    if (F.has('benign')) add('ennekingB');
    if (/\bGCT\b|GIANT CELL/.test(D)) add('campanacci');
    if (F.has('malignant') && !/METASTA|MYELOMA/.test(D)) add('ennekingM');
    if (/METASTA|MYELOMA|SECONDAR(Y|IES)/.test(D)) add(...(spine ? ['sins', 'tokuhashi'] : ['mirels']));
    // spine: ASIA chart for every spine case + a disability index; injury classifications / scores
    if (spine) {
      const cerv = CERV_RE.test(D);
      const injury = spineInjury(c);
      add('asia');
      if (injury || /PARAPLEG|QUADRIPLEG|TETRAPLEG|POTT|CORD/.test(D)) add('frankel');
      if (/ODONTOID|\bDENS\b/.test(D)) add('odontoid');
      if (/HANGMAN|C2 (PARS|PEDICLE)|TRAUMATIC SPONDYLOLISTHESIS (OF )?C2/.test(D)) add('hangman');
      if (/ATLAS|JEFFERSON|\bC1\b/.test(D)) add('atlas');
      if (/POTT|TUBERCUL|\bTB\b|KOCH/.test(D)) add('tuli');
      if (/SCOLIOSIS|KYPHOSIS/.test(D)) add('cobb');
      if (injury && cerv && (!UPPER_C.test(D) || /\bC[3-7]\b/.test(D))) add('aoSub', 'slic');
      if (injury && !cerv) add('aoTL', 'tlics', 'denis');
      if (/LISTHESIS/.test(D)) add('meyerding', 'wiltse');
      if (/PIVD|DISC (PROLAPSE|HERNIA|BULGE)|DEGENERATIVE DISC/.test(D)) add('pfirrmann', 'discMorph');
      if (/MYELOPATHY/.test(D)) add('mjoa', 'nurick');
      add(cerv ? 'ndi' : 'odi');
    }
    return out;
  }

  // ---- ASIA (ISNCSCI) ------------------------------------------------------------------------------------
  const LEVELS = ['C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12', 'L1', 'L2', 'L3', 'L4', 'L5', 'S1', 'S2', 'S3', 'S4-5'];
  const KEY = { C5: 'Elbow flexors', C6: 'Wrist extensors', C7: 'Elbow extensors', C8: 'Finger flexors', T1: 'Finger abductors', L2: 'Hip flexors', L3: 'Knee extensors', L4: 'Ankle dorsiflexors', L5: 'Long toe extensors', S1: 'Ankle plantar flexors' };
  const UE = ['C5', 'C6', 'C7', 'C8', 'T1'];
  const LE = ['L2', 'L3', 'L4', 'L5', 'S1'];
  // ISNCSCI key sensory points (where to test LT / PP for each dermatome) and the key muscle tests
  const DERM = {
    C2: 'At least 1 cm lateral to the occipital protuberance (or 3 cm behind the ear)', C3: 'Supraclavicular fossa (behind the clavicle), midclavicular line',
    C4: 'Over the acromioclavicular joint', C5: 'Lateral (radial) side of the antecubital fossa, just above the elbow crease',
    C6: 'Thumb — dorsal surface, proximal phalanx', C7: 'Middle finger — dorsal surface, proximal phalanx', C8: 'Little finger — dorsal surface, proximal phalanx',
    T1: 'Medial (ulnar) side of the antecubital fossa, just above the medial epicondyle', T2: 'Apex of the axilla',
    T3: 'Midclavicular line, 3rd intercostal space', T4: 'Midclavicular line, 4th intercostal space — nipple line', T5: 'Midclavicular line, 5th intercostal space (midway T4–T6)',
    T6: 'Midclavicular line, level of the xiphisternum', T7: 'Midclavicular line, midway between T6 and T8', T8: 'Midclavicular line, midway between T6 and T10',
    T9: 'Midclavicular line, midway between T8 and T10', T10: 'Midclavicular line, at the umbilicus', T11: 'Midclavicular line, midway between T10 and T12',
    T12: 'Midclavicular line, midpoint of the inguinal ligament', L1: 'Half the distance between T12 and L2 (upper anterior thigh)',
    L2: 'Anteromedial thigh, midway between the midpoint of the inguinal ligament and the medial femoral condyle', L3: 'Medial femoral condyle, just above the knee',
    L4: 'Medial malleolus', L5: 'Dorsum of the foot at the 3rd metatarsophalangeal joint', S1: 'Lateral heel (calcaneus)', S2: 'Popliteal fossa, in the midline',
    S3: 'Ischial tuberosity or infragluteal fold', 'S4-5': 'Perianal, less than 1 cm lateral to the mucocutaneous junction (one level)',
  };
  const MYO = { C5: 'Biceps / brachialis — flex the elbow', C6: 'ECRL / ECRB — extend the wrist', C7: 'Triceps — extend the elbow', C8: 'FDP to the middle finger — flex the DIP',
    T1: 'Abductor digiti minimi — abduct the little finger', L2: 'Iliopsoas — flex the hip', L3: 'Quadriceps — extend the knee', L4: 'Tibialis anterior — dorsiflex the ankle',
    L5: 'EHL — extend the great toe', S1: 'Gastrocnemius / soleus — plantar flex the ankle' };
  function dermOpen(focus) {
    const m = $('#modal');
    m.innerHTML = `<div class="sheet card derm-sheet">
      <div class="row-between"><h3>📍 Dermatomes &amp; key muscles</h3><button type="button" class="icon" data-close>✕</button></div>
      <p class="muted small">ISNCSCI key sensory points — test light touch and pin prick here, both sides. Landmarks: <b>T4 nipple · T10 umbilicus · T12 inguinal ligament</b>.</p>
      <div class="derm-jump">${LEVELS.map((l) => `<button type="button" class="chip${l === focus ? ' on' : ''}" data-derm-go="${l}">${l}</button>`).join('')}</div>
      <div class="derm-list">${LEVELS.map((l) => `<div class="derm-row${l === focus ? ' on' : ''}" id="derm-${l}">
        <b>${l}</b><div><div>${esc(DERM[l])}</div>${MYO[l] ? `<div class="derm-myo">Key muscle: ${esc(MYO[l])}</div>` : ''}</div></div>`).join('')}</div>
      <div class="form-actions"><button type="button" class="btn" data-close>Close</button></div>
    </div>`;
    m.hidden = false;
    m.classList.add('sheet-wrap');
    const go = (l) => {
      $$('.derm-row, [data-derm-go]', m).forEach((x) => x.classList.toggle('on', x.id === `derm-${l}` || x.dataset.dermGo === l));
      const row = $(`#derm-${CSS.escape(l)}`, m);
      const list = $('.derm-list', m);
      if (row && list) list.scrollTop = row.offsetTop - list.offsetTop - list.clientHeight / 2 + row.clientHeight / 2;
    };
    m.onclick = (e) => {
      const g = e.target.closest('[data-derm-go]');
      if (g) return go(g.dataset.dermGo);
      if (e.target === m || e.target.closest('[data-close]')) { m.hidden = true; m.classList.remove('sheet-wrap'); m.innerHTML = ''; }
    };
    if (focus) setTimeout(() => go(focus), 50);
  }

  const WHEN = ['Admission', 'Day 3 (spinal shock over)', 'Pre-op', 'Post-op (immediate)', 'Post-op', 'Discharge', 'Follow-up'];
  const num = (v) => (v === '' || v == null || /NT/i.test(v) ? null : +v);
  const sensOK = (s, l) => (num(s.lt[l]) ?? 2) === 2 && (num(s.pp[l]) ?? 2) === 2; // NT counted as normal
  function asiaCalc(ex) {
    const sides = { R: ex.R || { m: {}, lt: {}, pp: {} }, L: ex.L || { m: {}, lt: {}, pp: {} } };
    const idx = (l) => (l === 'INT' ? LEVELS.length : l === 'C1' ? -1 : LEVELS.indexOf(l));
    const sum = (o, list, def) => list.reduce((a, l) => a + (num(o[l]) ?? def), 0);
    const res = { nt: false };
    for (const [k, s] of Object.entries(sides)) {
      res.nt = res.nt || [...Object.values(s.m || {}), ...Object.values(s.lt || {}), ...Object.values(s.pp || {})].some((v) => /NT/i.test(v));
      let sl = 'INT';
      for (let i = 0; i < LEVELS.length; i++) if (!sensOK(s, LEVELS[i])) { sl = i ? LEVELS[i - 1] : 'C1'; break; }
      let ml = 'INT';
      for (let i = 0; i < LEVELS.length; i++) {
        const l = LEVELS[i];
        if (KEY[l]) {
          const g = num(s.m[l]) ?? 5;
          if (g === 5) continue;
          ml = g >= 3 ? l : (i ? LEVELS[i - 1] : 'C1');
          break;
        }
        if (!sensOK(s, l)) { ml = i ? LEVELS[i - 1] : 'C1'; break; }
      }
      res[k] = { sl, ml, ue: sum(s.m, UE, 5), le: sum(s.m, LE, 5), lt: sum(s.lt, LEVELS, 2), pp: sum(s.pp, LEVELS, 2) };
    }
    const lv = [res.R.sl, res.L.sl, res.R.ml, res.L.ml];
    const nli = lv.reduce((a, b) => (idx(b) < idx(a) ? b : a));
    res.nli = nli;
    res.uems = res.R.ue + res.L.ue;
    res.lems = res.R.le + res.L.le;
    const s45 = ['R', 'L'].some((k) => (num(sides[k].lt['S4-5']) ?? 2) > 0 || (num(sides[k].pp['S4-5']) ?? 2) > 0);
    const dap = ex.dap === 'Yes';
    const vac = ex.vac === 'Yes';
    const allNormal = nli === 'INT' && res.uems === 50 && res.lems === 50 && vac && dap;
    const complete = !s45 && !dap && !vac;
    let ais;
    if (allNormal) ais = 'E';
    else if (complete) ais = 'A';
    else {
      // motor incomplete: VAC, or sacral sensory sparing with motor function > 3 levels below the motor level on that side
      const below3 = ['R', 'L'].some((k) => {
        const m = idx(res[k].ml);
        return Object.keys(KEY).some((l) => idx(l) > m + 3 && (num(sides[k].m[l]) ?? 0) > 0);
      });
      if (!vac && !below3) ais = 'B';
      else {
        const n = idx(nli);
        const keysBelow = Object.keys(KEY).filter((l) => idx(l) > n);
        const strong = keysBelow.reduce((a, l) => a + ['R', 'L'].filter((k) => (num(sides[k].m[l]) ?? 0) >= 3).length, 0);
        ais = keysBelow.length && strong >= keysBelow.length ? 'D' : 'C';
      }
    }
    res.ais = ais;
    res.complete = ais === 'A';
    if (ais === 'A') {
      // zone of partial preservation: the most caudal segment with some function, per side
      for (const k of ['R', 'L']) {
        const s = sides[k];
        let sz = 'NA';
        let mz = 'NA';
        LEVELS.forEach((l) => { if ((num(s.lt[l]) ?? 0) > 0 || (num(s.pp[l]) ?? 0) > 0) sz = l; });
        Object.keys(KEY).forEach((l) => { if ((num(s.m[l]) ?? 0) > 0) mz = l; });
        res[k].zs = idx(sz) > idx(res[k].sl) ? sz : 'NA';
        res[k].zm = idx(mz) > idx(res[k].ml) ? mz : 'NA';
      }
    }
    return res;
  }
  const asiaSay = (r) => `AIS ${r.ais} · NLI ${r.nli === 'INT' ? 'intact' : r.nli} · UEMS ${r.uems}/50 · LEMS ${r.lems}/50`;
  const asiaList = (c) => Object.entries(c.asia || {}).map(([id, e]) => ({ id, ...e })).sort((a, b) => String(a.date).localeCompare(String(b.date)) || (a.at || 0) - (b.at || 0));
  const operatedOnDate = (c) => c.surgeryDate || (c.procedureDone ? c.otDate : '') || '';

  // ---- ASIA exams due: on admission; day 3 (spinal shock over — spine injuries); immediately after surgery
  const plusDays = (iso, n) => { const d = new Date(iso + 'T00:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  function asiaDue(c) {
    if (/discharged/.test(c.status || '')) return [];
    const ex = asiaList(c);
    const today = todayISO();
    const out = [];
    if (!ex.length) out.push({ when: 'Admission', say: 'ASIA chart — admission' });
    if (spineInjury(c) && c.doa) {
      const d3 = plusDays(c.doa, 3);
      if (today >= d3 && !ex.some((e) => e.date >= d3 || /^Day 3/.test(e.when || ''))) out.push({ when: 'Day 3 (spinal shock over)', say: 'ASIA chart — day 3 (spinal shock)' });
    }
    const op = operatedOnDate(c);
    if (op && op <= today && !ex.some((e) => e.date >= op)) out.push({ when: 'Post-op (immediate)', say: 'ASIA chart — immediate post-op' });
    return out;
  }

  // ---- what is still to do ------------------------------------------------------------------------------
  function pending(c) {
    return applicable(c).filter((k) => {
      if (k === 'asia') return asiaDue(c).length > 0;
      return !c.classif?.[k] && !DEF[k].later;
    });
  }
  const pendLabel = (c, k) => (k === 'asia' ? (asiaDue(c).map((d) => d.say).join(' + ') || DEF.asia.n) : DEF[k].n);

  function summary(c) {
    const parts = Object.entries(c.classif || {}).filter(([k]) => DEF[k]).map(([k, v]) => `${DEF[k].n}: ${v.say || v.v}`);
    const ex = asiaList(c);
    if (ex.length) parts.push(`ASIA ${ex.map((e) => `${e.when || ''} ${fmtDate(e.date)} ${e.res?.ais ? 'AIS ' + e.res.ais : ''} ${e.res?.nli ? 'NLI ' + e.res.nli : ''}`.trim()).join('; ')}`);
    return parts.join(' | ');
  }

  // ---- HTML: case sheet card, rounds line, the pick / score sheet --------------------------------------------
  function cardHTML(c) {
    const keys = applicable(c);
    const extra = Object.keys(c.classif || {}).filter((k) => DEF[k] && !keys.includes(k));
    const ex = asiaList(c);
    if (!keys.length && !extra.length && !ex.length) return '';
    const pend = pending(c);
    const row = (k) => {
      if (k === 'asia') return '';
      const d = c.classif?.[k];
      return `<div class="cls-row${d ? ' done' : ''}"><span class="cls-n">${esc(DEF[k].n)}</span>
        ${d ? `<b class="cls-v">${esc(d.say || d.v)}</b>${d.note ? ` <span class="muted small">${esc(d.note)}</span>` : ''}` : '<span class="muted small">not yet</span>'}
        <button type="button" class="btn small${d ? '' : ' primary'}" data-cls-open="${k}" data-cls-case="${c.id}">${d ? 'Change' : DEF[k].type === 'pick' || DEF[k].type === 'parts' ? 'Classify' : 'Score'}</button></div>`;
    };
    const asia = keys.includes('asia') || ex.length ? `<div class="cls-asia"><div class="cls-row${pend.includes('asia') ? '' : ' done'}"><span class="cls-n">ASIA chart (ISNCSCI)</span>
        ${pend.includes('asia') ? `<span class="muted small warn-text">due: ${esc(asiaDue(c).map((d) => d.when.replace(/ \(.*/, '').toLowerCase()).join(', '))}</span>` : ''}
        <a class="btn small${pend.includes('asia') ? ' primary' : ''}" href="#/asia/${c.id}">+ ${ex.length ? 'New exam' : 'Fill ASIA chart'}</a>
        <button type="button" class="btn small" data-asia-print="${c.id}" data-ex="${esc(ex.length ? ex[ex.length - 1].id : '')}">🖨</button></div>
        ${ex.map((e) => `<a class="cls-ex" href="#/asia/${c.id}/${e.id}"><b>${esc(e.when || 'Exam')}</b> ${esc(fmtDate(e.date))} — ${esc(e.res ? asiaSay(e.res) : '')}</a>`).join('')}</div>` : '';
    return `<section class="card cls-card" id="cls-card">
      <div class="row-between"><h3>Classification &amp; scores ${pend.length ? `<span class="pill warn">${pend.length} to do</span>` : '<span class="pill ok">done</span>'}</h3></div>
      <p class="muted small">For academic work — suggested from the diagnosis. Kept with the case and in the Research spreadsheet.</p>
      ${keys.filter((k) => k !== 'asia' && !DEF[k].later).map(row).join('')}${extra.filter((k) => !DEF[k].later).map(row).join('')}${asia}
      ${[...keys, ...extra].some((k) => DEF[k].later) ? `<div class="cls-later"><div class="cls-sub">Outcome scores — at follow-up / discharge</div>
        ${[...keys, ...extra].filter((k) => DEF[k].later).map(row).join('')}</div>` : ''}
      ${addHTML(c)}
    </section>`;
  }
  // every classification / score, by region — for adding one the diagnosis didn't suggest
  const GROUPS = [
    ['Shoulder & arm', ['allman', 'robinson', 'neerClav', 'rockwood', 'shoulderDisl', 'instab', 'ideberg', 'cofield', 'neer', 'ao12']],
    ['Elbow', ['ao13', 'riseborough', 'bryanMorrey', 'gartland', 'milch', 'jakob', 'watsonJones', 'mayo', 'colton', 'mason', 'obrien', 'regan', 'bado']],
    ['Forearm, wrist & hand', ['ao22', 'frykman', 'fernandez', 'melone', 'thomas', 'ao23', 'herbert', 'russe', 'mayfield', 'lichtman', 'verdan']],
    ['Pelvis & acetabulum', ['youngBurgess', 'tile', 'denisSacrum', 'letournel']],
    ['Hip', ['garden', 'pauwels', 'nofSite', 'delbet', 'singh', 'evansClassic', 'boydGriffin', 'evans', 'ao31a', 'seinsheimer', 'russellTaylor', 'fielding', 'thompsonEpstein', 'epsteinAnt', 'pipkin']],
    ['Femur & knee', ['winquist', 'ao32', 'ao33', 'neerFemur', 'letenneur', 'patella', 'schatzker', 'hohl', 'hohlMoore', 'meyers', 'ogden', 'schenck', 'meniscus']],
    ['Leg, ankle & foot', ['ao42', 'tscherne', 'ruedi', 'weber', 'laugeHansen', 'sanders', 'essex', 'bohler', 'gissane', 'hawkins', 'myerson', 'quenu', 'lawrence']],
    ['Spine', ['frankel', 'odontoid', 'hangman', 'atlas', 'aoSub', 'slic', 'denis', 'aoTL', 'tlics', 'tuli', 'meyerding', 'wiltse', 'pfirrmann', 'discMorph', 'nurick', 'mjoa', 'cobb', 'sins', 'tokuhashi', 'odi', 'ndi']],
    ['Open fractures, nerves, children', ['gustilo', 'mess', 'seddon', 'sunderland', 'salter', 'tonnis', 'graf', 'herring', 'catterall', 'waldenstrom', 'loder', 'southwick', 'pirani', 'sillence', 'langenskiold']],
    ['Infection, arthritis, tumour, arthroplasty', ['cierny', 'waldvogel', 'wagner', 'weberCech', 'kl', 'ahlback', 'ficat', 'ennekingB', 'ennekingM', 'campanacci', 'mirels', 'paprosky', 'aori', 'vancouver']],
    ['Outcome scores', ['hhs', 'kss', 'kssf', 'meps', 'lysholm', 'tegner', 'constant', 'aofas', 'gartlandWerley', 'flynn']],
  ];
  function addHTML(c) {
    return `<label class="cls-add">Add another classification / score<select data-cls-add="${c.id}"><option value="">Choose…</option>
      ${GROUPS.map(([g, ks]) => `<optgroup label="${esc(g)}">${ks.filter((k) => DEF[k]).map((k) => `<option value="${k}">${esc(DEF[k].n)}${c.classif?.[k] ? ' ✓' : ''}</option>`).join('')}</optgroup>`).join('')}
    </select></label>`;
  }
  document.addEventListener('change', (e) => {
    const s2 = e.target.closest('[data-cls-add]');
    if (!s2 || !s2.value) return;
    const k = s2.value;
    s2.value = '';
    open(s2.dataset.clsAdd, k);
  });

  function nudgeHTML(c) {
    const p = pending(c);
    if (!p.length) return '';
    return `<div class="rd-cls">📚 <span class="muted small">For academics:</span> ${p.map((k) => (k === 'asia'
      ? `<a class="chip cls-chip" href="#/asia/${c.id}">${esc(pendLabel(c, k))}</a>`
      : `<button type="button" class="chip cls-chip" data-cls-open="${k}" data-cls-case="${c.id}">${esc(DEF[k].n)}</button>`)).join('')}</div>`;
  }

  function sheetBody(k, d = {}) {
    const def = DEF[k];
    const items = d.items || {};
    if (def.type === 'pick') {
      return `<div class="cls-opts">${def.opts.map(([v, t]) => `<label class="cls-opt"><input type="radio" name="v" value="${esc(v)}"${d.v === v ? ' checked' : ''}><b>${esc(v)}</b> <span>${esc(t)}</span></label>`).join('')}</div>`;
    }
    if (def.type === 'measure') return `<label>${esc(def.n)} (${esc(def.unit)})<input name="v" inputmode="decimal" value="${esc(d.v || '')}" data-no-clear></label>`;
    if (def.type === 'parts' || def.type === 'score') {
      return def.items || def.parts ? (def.parts || def.items).map((it) => (it.num
        ? `<label class="cls-num">${esc(it.l)}<input data-num="${it.k}" inputmode="numeric" value="${esc(items[it.k] ?? '')}" data-no-clear></label>`
        : it.check != null
        ? `<label class="cls-check"><input type="checkbox" data-it="${it.k}"${items[it.k] ? ' checked' : ''}> ${esc(it.l)} <span class="muted small">${it.check === 'double' ? '(doubles the ischaemia points)' : `(+${it.check})`}</span></label>`
        : `<fieldset class="cls-it"><legend>${esc(it.l)}</legend>${it.opts.map(([v, t]) => `<label class="cls-opt"><input type="radio" name="it-${it.k}" value="${esc(v)}"${String(items[it.k]) === String(v) ? ' checked' : ''}><b>${esc(def.type === 'score' ? Math.floor(v * 2) / 2 : v || '—')}</b> <span>${esc(t)}</span></label>`).join('')}</fieldset>`)).join('') : '';
    }
    if (def.type === 'index') {
      if (Array.isArray(def.items[0])) {
        return `<p class="muted small">Tick the one statement in each section that fits the patient best. Leave out a section that doesn't apply (e.g. sex life) — the % is worked out of the sections answered.</p>
          ${def.items.map(([l, st], i) => `<fieldset class="cls-it"><legend>Section ${i + 1} – ${esc(l)}</legend>${st.map((t, n) => `<label class="cls-opt"><input type="radio" name="it-${i}" value="${n}"${String(items[i]) === String(n) ? ' checked' : ''}><b>${n}</b> <span>${esc(t)}</span></label>`).join('')}</fieldset>`).join('')}
          <p class="muted small">Fairbank JC, Pynsent PB. The Oswestry Disability Index. Spine 2000;25(22):2940–52.</p>`;
      }
      return `<p class="muted small">Each section 0 – 5 (0 = no problem … 5 = worst), as the patient answers the questionnaire. Leave out sections not answered.</p>
        ${def.items.map((l, i) => `<div class="cls-idx"><span>${i + 1}. ${esc(l)}</span><span class="cls-seg">${[0, 1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="it-${i}" value="${n}"${String(items[i]) === String(n) ? ' checked' : ''}><span>${n}</span></label>`).join('')}</span></div>`).join('')}`;
    }
    return '';
  }
  function read(k, f) {
    const def = DEF[k];
    if (def.type === 'pick') {
      const v = f.querySelector('input[name="v"]:checked')?.value;
      if (!v) return null;
      return { v, say: v };
    }
    if (def.type === 'measure') {
      const x = parseFloat(f.elements.v.value);
      if (Number.isNaN(x)) return null;
      return { v: String(x), say: `${x}${def.unit} — ${def.say(x)}` };
    }
    if (def.type === 'parts') {
      const items = {};
      def.parts.forEach((it) => { const v = f.querySelector(`input[name="it-${it.k}"]:checked`)?.value; if (v != null) items[it.k] = v; });
      if (!Object.keys(items).length) return null;
      const v = def.parts.map((it) => items[it.k] || '').filter(Boolean).join(' ').replace(' +', '+');
      return { v, say: v, items };
    }
    if (def.type === 'score') {
      const items = {};
      let miss = 0;
      def.items.forEach((it) => {
        if (it.check != null) { items[it.k] = !!f.querySelector(`[data-it="${it.k}"]`)?.checked; return; }
        if (it.num) {
          const x = parseFloat(f.querySelector(`[data-num="${it.k}"]`)?.value);
          if (Number.isNaN(x)) miss++; else items[it.k] = Math.max(it.min ?? 0, Math.min(it.max, x));
          return;
        }
        const v = f.querySelector(`input[name="it-${it.k}"]:checked`)?.value;
        if (v == null) miss++; else items[it.k] = +v;
      });
      let s = def.items.reduce((a, it) => a + (it.check != null ? (items[it.k] && typeof it.check === 'number' ? it.check : 0) : it.num ? items[it.k] || 0 : Math.floor((items[it.k] || 0) * 2) / 2), 0);
      if (miss === def.items.filter((it) => it.check == null).length) return null;
      if (def.total) s = def.total(s, items);
      s = Math.max(0, s);
      return { v: String(s), score: s, items, miss, say: `${s} — ${def.say(s)}${miss ? ` (${miss} not filled)` : ''}` };
    }
    if (def.type === 'index') {
      const items = {};
      def.items.forEach((_, i) => { const v = f.querySelector(`input[name="it-${i}"]:checked`)?.value; if (v != null) items[i] = +v; });
      const n = Object.keys(items).length;
      if (!n) return null;
      const raw = Object.values(items).reduce((a, b) => a + b, 0);
      const pc = Math.round((raw / (5 * n)) * 100);
      return { v: String(pc), score: pc, raw, items, say: def.say(pc, raw) + (n < 10 ? ` (${n}/10 sections)` : '') };
    }
    return null;
  }

  function close() {
    const m = $('#modal');
    m.hidden = true;
    m.classList.remove('sheet-wrap');
    m.innerHTML = '';
  }
  function open(caseId, k) {
    const c = Store.cases[caseId];
    if (!c || !DEF[k]) return;
    if (k === 'asia') { location.hash = `#/asia/${caseId}`; return; }
    const def = DEF[k];
    const d = c.classif?.[k] || {};
    const m = $('#modal');
    m.innerHTML = `<form class="sheet card form cls-sheet" id="cls-modal" autocomplete="off">
      <div class="row-between"><h3>${esc(def.n)}</h3><button type="button" class="icon" data-close>✕</button></div>
      <div class="muted small">${esc(c.name)} · ${esc(c.diagnosis || '')}</div>
      ${sheetBody(k, d)}
      <div class="cls-total" aria-live="polite"></div>
      <label>Note (optional)<input name="note" value="${esc(d.note || '')}" placeholder="e.g. on CT, as per the chief"></label>
      <div class="form-actions"><button class="btn primary">Save</button>${k === 'odi' ? '<button type="button" class="btn" data-odi-print>🖨 Printable form</button>' : ''}${c.classif?.[k] ? '<button type="button" class="btn" data-cls-del>Remove</button>' : ''}<button type="button" class="btn" data-close>Cancel</button></div>
      ${k === 'odi' ? '<p class="muted small">Printable form: A4 with the patient\'s name — blank boxes for the patient to tick, or ticked with the answers chosen above.</p>' : ''}
    </form>`;
    m.hidden = false;
    m.classList.add('sheet-wrap');
    const f = $('#cls-modal', m);
    const tot = () => {
      if (!/score|index|parts|measure/.test(def.type)) return;
      const r = read(k, f);
      $('.cls-total', f).textContent = r ? (def.type === 'parts' ? r.say : `Total: ${r.say}`) : '';
    };
    f.addEventListener('change', tot);
    f.addEventListener('input', tot);
    tot();
    m.onclick = (e) => {
      if (e.target === m || e.target.closest('[data-close]')) close();
      if (e.target.closest('[data-cls-del]')) { Store.patch('cases', caseId, { [`classif.${k}`]: DELETE }); close(); }
      if (e.target.closest('[data-odi-print]')) {
        const r = read(k, f);
        FormsPdf.odi({ id: caseId, ...Store.cases[caseId] }, r?.items || null, r ? (d.at && d.v === r.v ? new Date(d.at).toISOString().slice(0, 10) : todayISO()) : '');
      }
    };
    f.onsubmit = (e) => {
      e.preventDefault();
      const r = read(k, f);
      if (!r) return toast('Pick one first');
      const note = f.elements.note.value.trim();
      const doc = { ...r, at: Date.now(), by: Store.who() };
      delete doc.miss;
      if (note) doc.note = note;
      Store.patch('cases', caseId, { [`classif.${k}`]: doc });
      close();
      toast(`✓ ${def.n}: ${r.say}`);
      const next = pending({ ...c, id: caseId, classif: { ...(c.classif || {}), [k]: doc } });
      if (next.length && sessionStorage.getItem('wm.clsChain') === caseId) setTimeout(() => ask(caseId), 250);
    };
  }

  // After the case is saved: ask for what fits (one sheet with all of them; each opens its own picker)
  function ask(caseId) {
    const c = Store.cases[caseId];
    if (!c) return;
    const p = pending({ id: caseId, ...c });
    if (!p.length) { try { sessionStorage.removeItem('wm.clsChain'); } catch { /* ignore */ } return; }
    try { sessionStorage.setItem('wm.clsChain', caseId); } catch { /* ignore */ }
    const m = $('#modal');
    m.innerHTML = `<div class="sheet card cls-sheet">
      <div class="row-between"><h3>📚 Classify this case</h3><button type="button" class="icon" data-close>✕</button></div>
      <p class="muted small">${esc(c.name)} · ${esc(c.diagnosis || '')}<br>Suggested from the diagnosis, for academic work:</p>
      <div class="cls-ask">${p.map((k) => (k === 'asia'
        ? `<a class="btn primary" href="#/asia/${caseId}" data-close>🧍 ${esc(pendLabel(c, k))}</a>`
        : `<button type="button" class="btn" data-cls-go="${k}">${esc(DEF[k].n)}</button>`)).join('')}</div>
      <div class="form-actions"><button type="button" class="btn" data-close>Later</button></div>
    </div>`;
    m.hidden = false;
    m.classList.add('sheet-wrap');
    m.onclick = (e) => {
      const go = e.target.closest('[data-cls-go]');
      if (go) { open(caseId, go.dataset.clsGo); return; }
      if (e.target === m || e.target.closest('[data-close]')) { try { sessionStorage.removeItem('wm.clsChain'); } catch { /* ignore */ } close(); }
    };
  }

  // 🖨 on the card: the latest ASIA exam as a PDF (blank chart when there is none)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-asia-print]');
    if (!b) return;
    const c = Store.cases[b.dataset.asiaPrint];
    if (c) FormsPdf.asia({ id: b.dataset.asiaPrint, ...c }, b.dataset.ex ? c.asia?.[b.dataset.ex] || null : null);
  });

  // the chips / buttons work on any page (rounds card, case sheet)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cls-open][data-cls-case]');
    if (!b) return;
    e.preventDefault();
    try { sessionStorage.removeItem('wm.clsChain'); } catch { /* ignore */ }
    open(b.dataset.clsCase, b.dataset.clsOpen);
  });

  // ---- the ASIA chart page (#/asia/<case>[/<exam>]) ---------------------------------------------------------
  function asiaView(caseId, exId) {
    const st = { ex: null };
    const load = () => {
      const c = Store.cases[caseId];
      if (!c) return null;
      if (st.ex) return c;
      const old = exId && c.asia?.[exId];
      if (old) st.ex = JSON.parse(JSON.stringify(old));
      else {
        const prev = asiaList(c).pop();
        st.ex = prev ? { R: JSON.parse(JSON.stringify(prev.R || {})), L: JSON.parse(JSON.stringify(prev.L || {})), vac: prev.vac, dap: prev.dap, bcr: prev.bcr } : { R: { m: {}, lt: {}, pp: {} }, L: { m: {}, lt: {}, pp: {} }, vac: '', dap: '', bcr: '' };
        st.ex.date = todayISO();
        // the exam that is due (the latest of them, when several are overdue)
        const due = asiaDue({ id: caseId, ...c });
        st.ex.when = due.length ? due[due.length - 1].when : 'Follow-up';
        st.copied = !!prev;
      }
      ['R', 'L'].forEach((k) => { st.ex[k] = st.ex[k] || {}; ['m', 'lt', 'pp'].forEach((x) => { st.ex[k][x] = st.ex[k][x] || {}; }); });
      return c;
    };
    const cell = (side, kind, l) => {
      const v = st.ex[side][kind][l] ?? '';
      const bad = v !== '' && (kind === 'm' ? +v < 5 : +v < 2) && !/NT/i.test(v);
      return `<td><input class="asia-in${bad ? ' bad' : ''}" data-a="${side}.${kind}.${l}" value="${esc(v)}" inputmode="numeric" maxlength="2" data-no-clear aria-label="${side === 'R' ? 'Right' : 'Left'} ${kind === 'm' ? 'motor' : kind === 'lt' ? 'light touch' : 'pin prick'} ${l}"></td>`;
    };
    const resultHTML = () => {
      const r = asiaCalc(st.ex);
      return `<div class="asia-res">
        <div class="asia-ais ais-${r.ais}">AIS <b>${r.ais}</b></div>
        <dl class="kv">
          <dt>Neurological level</dt><dd>${r.nli === 'INT' ? 'Intact' : r.nli}</dd>
          <dt>Sensory level R / L</dt><dd>${r.R.sl} / ${r.L.sl}</dd>
          <dt>Motor level R / L</dt><dd>${r.R.ml} / ${r.L.ml}</dd>
          <dt>Complete?</dt><dd>${r.complete ? 'Complete' : 'Incomplete'}</dd>
          <dt>UEMS (R + L)</dt><dd>${r.R.ue} + ${r.L.ue} = ${r.uems} / 50</dd>
          <dt>LEMS (R + L)</dt><dd>${r.R.le} + ${r.L.le} = ${r.lems} / 50</dd>
          <dt>Light touch (R + L)</dt><dd>${r.R.lt} + ${r.L.lt} = ${r.R.lt + r.L.lt} / 112</dd>
          <dt>Pin prick (R + L)</dt><dd>${r.R.pp} + ${r.L.pp} = ${r.R.pp + r.L.pp} / 112</dd>
          ${r.complete ? `<dt>ZPP sensory R / L</dt><dd>${r.R.zs} / ${r.L.zs}</dd><dt>ZPP motor R / L</dt><dd>${r.R.zm} / ${r.L.zm}</dd>` : ''}
        </dl>
        ${r.nt ? '<p class="small warn-text">Some boxes are NT (not testable) — they are counted as normal; check the levels.</p>' : ''}
        ${!st.ex.vac || !st.ex.dap ? '<p class="small warn-text">Fill VAC and DAP — the AIS grade depends on them.</p>' : ''}
        ${st.ex.bcr === 'Absent' ? '<p class="small warn-text">Bulbocavernosus reflex absent — may still be in spinal shock; the AIS grade can change. Repeat once it returns.</p>' : ''}
      </div>`;
    };
    return {
      render() {
        const c = load();
        if (!c) return '<div class="empty">Case not found.</div>';
        const yn = (name, vals = ['Yes', 'No']) => vals.map((v) => `<button type="button" class="seg${st.ex[name] === v ? ' on' : ''}" data-yn="${name}" data-val="${v}">${v}</button>`).join('');
        return `<div class="asia-page">
          <div class="card">
            <div class="row-between"><div><h2>ASIA chart <span class="muted small">ISNCSCI</span></h2>
              <div class="muted">${esc(c.name)} ${esc(c.age || '')}${c.sex ? '/' + esc(c.sex) : ''} · ${esc(c.diagnosis || '')}</div></div>
              <a class="btn small" href="#/case/${caseId}">e-Case sheet</a></div>
            <div class="asia-meta">
              <label>Date<input type="date" id="as-date" value="${esc(st.ex.date || todayISO())}"></label>
              <label>Exam<select id="as-when">${WHEN.map((w) => `<option${st.ex.when === w ? ' selected' : ''}>${w}</option>`).join('')}</select></label>
            </div>
            ${st.copied ? '<p class="muted small">Started from the last exam — change what is different.</p>' : ''}
            <div class="asia-quick">
              <label>Normal down to<select id="as-lvl">${LEVELS.map((l) => `<option${l === 'T10' ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
              <select id="as-side"><option value="RL">both sides</option><option value="R">right</option><option value="L">left</option></select>
              <button type="button" class="btn small" id="as-fill">Fill: normal above, absent below</button>
              <button type="button" class="btn small" id="as-norm">All normal</button>
              <button type="button" class="btn small" id="as-derm">📍 Dermatomes</button>
            </div>
            <p class="muted small">Motor 0 – 5 · sensation 0 absent, 1 altered, 2 normal · NT not testable. Motor only at the key levels. Tap a level (C5, T10…) to see where to test it.</p>
          </div>
          <div class="card asia-grid-wrap">
            <table class="asia-grid">
              <thead><tr><th colspan="3">RIGHT</th><th></th><th colspan="3">LEFT</th></tr>
                <tr><th title="Motor">Mot</th><th title="Light touch">LT</th><th title="Pin prick">PP</th><th>Level</th><th>LT</th><th>PP</th><th>Mot</th></tr></thead>
              <tbody>${LEVELS.map((l) => `<tr${KEY[l] ? ' class="key"' : ''}>
                ${KEY[l] ? cell('R', 'm', l) : '<td></td>'}${cell('R', 'lt', l)}${cell('R', 'pp', l)}
                <th class="lv" data-derm="${l}" title="Where to test ${l}">${l}${KEY[l] ? `<small>${esc(KEY[l])}</small>` : ''}</th>
                ${cell('L', 'lt', l)}${cell('L', 'pp', l)}${KEY[l] ? cell('L', 'm', l) : '<td></td>'}</tr>`).join('')}</tbody>
            </table>
          </div>
          <div class="card">
            <div class="asia-yn"><span>VAC — voluntary anal contraction</span><span class="rd-seg">${yn('vac')}</span></div>
            <div class="asia-yn"><span>DAP — deep anal pressure</span><span class="rd-seg">${yn('dap')}</span></div>
            <div class="asia-yn"><span>Bulbocavernosus reflex <span class="muted small">(back = spinal shock over)</span></span><span class="rd-seg">${yn('bcr', ['Present', 'Absent'])}</span></div>

            <label>Notes<textarea id="as-note" rows="2" placeholder="e.g. non-key muscles, reflexes, priapism">${esc(st.ex.note || '')}</textarea></label>
          </div>
          <div class="card" id="as-res">${resultHTML()}</div>
          <div class="form-actions asia-acts"><button type="button" class="btn primary" id="as-save">Save ASIA chart</button>
            <button type="button" class="btn" id="as-print">🖨 Print / PDF</button>
            <button type="button" class="btn" id="as-blank">🖨 Blank chart</button>
            ${exId && c.asia?.[exId] ? '<button type="button" class="btn" id="as-del">Delete this exam</button>' : ''}
            <a class="btn" href="#/case/${caseId}">Cancel</a></div>
        </div>`;
      },
      mount(el) {
        if (!st.ex) return;
        const upd = () => { $('#as-res', el).innerHTML = resultHTML(); };
        el.addEventListener('input', (e) => {
          const i = e.target.closest('[data-a]');
          if (!i) return;
          let v = i.value.trim().toUpperCase();
          const [side, kind, l] = i.dataset.a.split('.');
          if (v && !/^N/.test(v)) v = String(Math.min(kind === 'm' ? 5 : 2, Math.max(0, parseInt(v, 10) || 0)));
          if (/^N/.test(v)) v = 'NT';
          if (i.value !== v && !(v === 'NT' && i.value.toUpperCase() === 'N')) i.value = v;
          st.ex[side][kind][l] = v;
          i.classList.toggle('bad', v !== '' && v !== 'NT' && (kind === 'm' ? +v < 5 : +v < 2));
          upd();
          // a digit fills one box: move on down the column
          if (v && v !== 'NT') {
            const all = $$(`[data-a^="${side}.${kind}."]`, el);
            const nx = all[all.indexOf(i) + 1];
            if (nx) nx.focus();
          }
        });
        el.addEventListener('focusin', (e) => { const i = e.target.closest('[data-a]'); if (i) i.select(); });
        $('#as-derm', el).onclick = () => dermOpen();
        el.addEventListener('click', (e) => {
          const lv = e.target.closest('[data-derm]');
          if (lv) { dermOpen(lv.dataset.derm); return; }
          const b = e.target.closest('[data-yn]');
          if (!b) return;
          st.ex[b.dataset.yn] = b.dataset.val;
          $$(`[data-yn="${b.dataset.yn}"]`, el).forEach((x) => x.classList.toggle('on', x === b));
          upd();
        });
        $('#as-date', el).onchange = (e) => { st.ex.date = e.target.value; };
        $('#as-when', el).onchange = (e) => { st.ex.when = e.target.value; };
        $('#as-note', el).oninput = (e) => { st.ex.note = e.target.value; };
        const paint = () => $$('[data-a]', el).forEach((i) => {
          const [side, kind, l] = i.dataset.a.split('.');
          const v = st.ex[side][kind][l] ?? '';
          i.value = v;
          i.classList.toggle('bad', v !== '' && v !== 'NT' && (kind === 'm' ? +v < 5 : +v < 2));
        });
        const fill = (upto, sides) => {
          const n = upto == null ? LEVELS.length : LEVELS.indexOf(upto);
          for (const k of sides) LEVELS.forEach((l, i) => {
            const ok = i <= n;
            st.ex[k].lt[l] = ok ? '2' : '0';
            st.ex[k].pp[l] = ok ? '2' : '0';
            if (KEY[l]) st.ex[k].m[l] = ok ? '5' : '0';
          });
          paint();
          upd();
        };
        $('#as-fill', el).onclick = () => fill($('#as-lvl', el).value, $('#as-side', el).value.split(''));
        $('#as-norm', el).onclick = () => { fill(null, ['R', 'L']); st.ex.vac = 'Yes'; st.ex.dap = 'Yes'; st.ex.bcr = 'Present'; $$('[data-yn]', el).forEach((x) => x.classList.toggle('on', /^(Yes|Present)$/.test(x.dataset.val))); upd(); };
        $('#as-save', el).onclick = () => {
          const filled = ['R', 'L'].some((k) => Object.values(st.ex[k].lt).some((v) => v !== '') || Object.values(st.ex[k].m).some((v) => v !== ''));
          if (!filled) return toast('Fill the chart first');
          const res = asiaCalc(st.ex);
          const id = exId && Store.cases[caseId].asia?.[exId] ? exId : uid();
          const doc = { date: st.ex.date || todayISO(), when: st.ex.when || 'Admission', R: st.ex.R, L: st.ex.L, vac: st.ex.vac || '', dap: st.ex.dap || '', bcr: st.ex.bcr || '', note: st.ex.note || '',
            res: { ais: res.ais, nli: res.nli, uems: res.uems, lems: res.lems, lt: res.R.lt + res.L.lt, pp: res.R.pp + res.L.pp, sl: `${res.R.sl}/${res.L.sl}`, ml: `${res.R.ml}/${res.L.ml}` },
            at: Date.now(), by: Store.who() };
          Store.patch('cases', caseId, { [`asia.${id}`]: doc });
          toast(`✓ ASIA chart saved — ${asiaSay(res)}`, 4000);
          location.hash = `#/case/${caseId}`;
        };
        $('#as-print', el).onclick = () => FormsPdf.asia({ id: caseId, ...Store.cases[caseId] }, { ...st.ex, by: st.ex.by || Store.who() });
        $('#as-blank', el).onclick = () => FormsPdf.asia({ id: caseId, ...Store.cases[caseId] }, null);
        const del = $('#as-del', el);
        if (del) del.onclick = () => {
          if (!confirm('Delete this ASIA exam?')) return;
          Store.patch('cases', caseId, { [`asia.${exId}`]: DELETE });
          location.hash = `#/case/${caseId}`;
        };
      },
    };
  }

  return { DEF, GROUPS, DERM, MYO, dermOpen, asiaDue, spineInjury, applicable, pending, summary, cardHTML, nudgeHTML, open, ask, asiaView, asiaCalc, isSpine, LEVELS, KEY };
})();
