// Evidence library for reverse shoulder arthroplasty and pyrocarbon hemiarthroplasty planning.
// Every number below is backed by a verbatim quote in refs.json (abstract or full text). Summary and
// disagreements: research/positioning-evidence.md. Target bands are planning aids, not validated limits.
//
// Sign conventions: glenoid version anteversion positive / retroversion negative (degrees);
// glenoid inclination and baseplate tilt superior positive, 0 = perpendicular to the supraspinatus
// fossa floor (RSA angle 0); humeral retroversion positive; lengths in mm; subluxation and seating in %;
// muscle fat (deltoidFat, ssFat, isFat, tmFat, scFat) as fat fraction in %.
import REFS from './refs.json' with { type: 'json' };

export const ref = (doi) => ({ doi, ...REFS[doi] });

const T = (id, label, unit, kind, good, warn, why, refs, strength, consensus) =>
  ({ id, label, unit, kind, good, warn, why, refs, strength, ...(consensus ? { consensus } : {}) });

const ROM_NOTE = 'No validated threshold for simulated impingement-free motion exists; these bands are derived from daily-activity studies (whole-arm motion, not glenohumeral simulation) and software overestimates external rotation and underestimates elevation.';

export const TARGETS = [
  T('glenVersion', 'Planned baseplate version', 'deg', 'reverse', [-10, 5], [-15, 10],
    'Retroversion of 15 degrees or more was linked to osteolysis in anatomic glenoids, although one reverse series found more than 10 degrees improved rotation.',
    ['10.2106/JBJS.L.00336', '10.21037/aoj-23-20', '10.1016/j.jseint.2024.08.185'], 'weak',
    'No outcome-derived reverse target; studies conflict.'),
  T('glenInclination', 'Planned baseplate tilt (superior positive)', 'deg', 'reverse', [-10, 0], [-15, 5],
    'Superior tilt is associated with instability, loosening and notching, so aim for neutral to slightly inferior.',
    ['10.1016/j.jse.2018.11.074', '10.1097/CORR.0000000000000340', '10.1016/j.jse.2020.10.007', '10.1016/j.jse.2025.11.028', '10.1007/s12178-019-09585-z'], 'moderate'),
  T('overhang', 'Inferior glenosphere overhang', 'mm', 'reverse', [3.5, 10], [2, 12],
    'At least 3.5 mm of overhang was associated with less notching; very large overhang adds lengthening.',
    ['10.4055/cios20245', '10.1007/s12178-019-09585-z', '10.1016/j.jse.2022.03.014', '10.1016/j.jse.2023.11.018'], 'moderate',
    'The lower limit is published; the upper limit is pragmatic.'),
  T('seating', 'Baseplate seating on bone', '%', 'reverse', [75, 100], [50, 100],
    'Below about half contact, augmentation or grafting is generally advised.',
    ['10.1016/j.xrrt.2025.02.010'], 'weak', 'Mostly biomechanical studies and expert practice.'),
  T('lateralisation', 'Glenoid-side lateralisation added', 'mm', 'reverse', [4, 10], [0, 12],
    'Lateralising the glenosphere reduces notching and improves simulated motion.',
    ['10.1016/j.jse.2020.09.041', '10.1302/2633-1462.510.BJO-2024-0097.R1', '10.1016/j.jse.2017.03.032', '10.1016/j.jse.2023.11.018', '10.1007/s00264-019-04365-3'], 'weak',
    'No validated clinical target for glenoid or global lateralisation in mm.'),
  T('distalisation', 'Arm lengthening (distalisation)', 'mm', 'reverse', [0, 20], [-5, 25],
    'Shortening is linked to poor elevation, and excessive lengthening to nerve symptoms and fracture.',
    ['10.1007/s00264-013-2175-z', '10.1016/j.jse.2011.04.020', '10.1016/j.otsr.2022.103502', '10.1016/j.jse.2023.11.018', '10.1016/j.jse.2011.08.049'], 'weak',
    'A 25 mm threshold did not predict outcome in 284 shoulders.'),
  T('lsa', 'Lateralisation shoulder angle', 'deg', 'reverse', [75, 95], [70, 100],
    'One small study linked 75 to 95 degrees with better external rotation; larger series found no association.',
    ['10.1016/j.jse.2018.02.036', '10.1016/j.jse.2023.05.031', '10.1016/j.jseint.2025.04.004', '10.1016/j.jse.2026.03.012'], 'weak',
    'Changes with resting arm abduction.'),
  T('dsa', 'Distalisation shoulder angle', 'deg', 'reverse', [40, 65], [35, 70],
    'One small study linked 40 to 65 degrees with better elevation; larger series found no association.',
    ['10.1016/j.jse.2018.02.036', '10.1016/j.jse.2023.05.031', '10.1016/j.jseint.2025.04.004', '10.1016/j.jse.2026.03.012'], 'weak',
    'Changes with resting arm abduction.'),
  T('humRetroversion', 'Humeral component retroversion', 'deg', 'reverse', [20, 30], [0, 40],
    'Around 20 to 30 degrees may favour external rotation, although one randomised trial found no difference between 0 and 30.',
    ['10.2106/JBJS.23.00893', '10.1016/j.jse.2025.03.017', '10.3390/jcm10245745'], 'weak'),
  T('canalFill', 'Stem filling ratio', 'ratio', 'both', [0, 0.7], [0, 0.8],
    'Higher stem-to-bone filling is associated with stress shielding.',
    ['10.1007/s00402-023-05129-w', '10.1530/EOR-2025-0139'], 'moderate'),
  T('screwLen', 'Inferior screw or central element length', 'mm', 'reverse', [24, 36], [18, 45],
    'Longer screws and a longer central element reduced baseplate micromotion in bench tests.',
    ['10.1016/j.jse.2018.09.012', '10.1016/j.jse.2022.01.120', '10.1016/j.jse.2012.08.013'], 'weak',
    'Biomechanical and cadaver data only; anterior and posterior screws are usually much shorter.'),
  T('headSizeDiff', 'Head diameter minus native best-fit circle', 'mm', 'hemi', [-2, 2], [-3, 3],
    'Oversized pyrocarbon heads were associated with more glenoid erosion and revision.',
    ['10.1016/j.jse.2025.06.021', '10.1016/j.jsea.2026.100067', '10.1016/j.jsea.2026.100108'], 'weak',
    'Oversizing is evidenced; the millimetre limits are borrowed from centre-of-rotation thresholds.'),
  T('corDev', 'Centre of rotation deviation from native', 'mm', 'hemi', [0, 2], [0, 3],
    'More than 3 mm from the anatomic centre was associated with worse function and more complications.',
    ['10.1016/j.jse.2021.06.002', '10.1016/j.jse.2014.02.013', '10.1016/j.jsea.2026.100067'], 'moderate'),
  T('headHeightAboveGT', 'Head apex above greater tuberosity', 'mm', 'hemi', [5, 11], [3, 13],
    'The native head sits about 8 mm above the tuberosity, and a head 5 mm too high lost abduction in cadavers.',
    ['10.2106/00004623-199274040-00004', '10.2106/00004623-200403000-00017'], 'weak'),
  T('romER0', 'External rotation at side (simulated)', 'deg', 'both', [30, 180], [10, 180],
    'Daily tasks used about 22 degrees of external rotation at the side, and software tends to overestimate it.',
    ['10.1016/j.gaitpost.2019.02.024', '10.1016/j.jse.2023.11.031'], 'weak', ROM_NOTE),
  T('romIR0', 'Internal rotation at side (simulated)', 'deg', 'both', [60, 180], [30, 180],
    'Daily tasks used about 64 to 102 degrees of internal rotation.',
    ['10.1016/j.gaitpost.2019.02.024', '10.1016/j.jse.2011.07.032'], 'weak', ROM_NOTE),
  T('romAdd', 'Adduction (simulated, negative = impinges short of neutral)', 'deg', 'both', [0, 90], [-5, 90],
    'The arm should reach the side without impingement; scapular posture strongly changes this.',
    ['10.1097/CORR.0000000000002003', '10.1016/j.gaitpost.2019.02.024'], 'weak', ROM_NOTE),
  T('romAbd', 'Abduction (simulated)', 'deg', 'both', [90, 180], [60, 180],
    'Daily tasks need up to about 130 degrees of whole-arm abduction, part of which comes from the scapula.',
    ['10.1080/09593985.2017.1422206', '10.1016/j.jse.2011.07.032', '10.1016/j.jse.2023.11.031'], 'weak', ROM_NOTE),
  T('romFlex', 'Flexion (simulated)', 'deg', 'both', [120, 180], [90, 180],
    'Daily tasks need about 120 to 130 degrees of whole-arm flexion.',
    ['10.1016/j.jse.2011.07.032', '10.1080/09593985.2017.1422206', '10.1016/j.jse.2023.11.031'], 'weak', ROM_NOTE),
  T('romExt', 'Extension (simulated)', 'deg', 'both', [40, 180], [20, 180],
    'Daily tasks use about 38 to 46 degrees of extension.',
    ['10.1016/j.jse.2011.07.032', '10.1016/j.gaitpost.2019.02.024'], 'weak', ROM_NOTE),
];

// pooled:true means the source gave one value for both sexes; it is repeated in male and female.
const N = (id, label, unit, male, female, refs, note, pooled) =>
  ({ id, label, unit, male, female, refs, ...(note ? { note } : {}), ...(pooled ? { pooled: true } : {}) });

export const NATIVE = [
  N('glenoidHeight', 'Glenoid height', 'mm', [39.5, 3.5], [34.8, 2.2], ['10.1186/s12891-016-1373-4'], '18 elderly Swiss donors.'),
  N('glenoidWidth', 'Glenoid width', 'mm', [30.3, 3.3], [26.2, 1.6], ['10.1186/s12891-016-1373-4'], '18 elderly Swiss donors.'),
  N('headDiameter', 'Humeral head diameter', 'mm', [49.08, 3.12], [42.21, 3.7], ['10.7759/cureus.78181'], '70 Indonesian patients, CT.'),
  N('headHeight', 'Humeral head height (thickness)', 'mm', [15.3, 1.37], [13.8, 1.61], ['10.7759/cureus.78181'], '70 Indonesian patients, CT.'),
  N('articularDiameter', 'Articular surface diameter', 'mm', [43.83, 2.26], [38.16, 2.7], ['10.7759/cureus.78181'], '70 Indonesian patients, CT.'),
  N('neckShaft', 'Head-neck (neck-shaft) angle', 'deg', [132.63, 6.67], [131.13, 4.82], ['10.7759/cureus.78181'], '70 Indonesian patients, CT.'),
  N('glenVersion', 'Glenoid version (anteversion positive)', 'deg', [-1, 3], [-1, 3], ['10.1016/j.jse.2014.02.020'], '410 normal shoulders; men were more retroverted than women.', true),
  N('glenInclination', 'Whole-glenoid inclination (superior positive)', 'deg', [6.68, 5.49], [6.68, 5.49], ['10.1007/s43465-020-00321-1'], 'Whole glenoid, not the RSA angle; 100 Indian CT scans.', true),
  N('humRetroversion', 'Humeral head retroversion', 'deg', [26, 11], [26, 11], ['10.1016/j.jse.2014.02.020'], '410 normal shoulders; men were more retroverted than women.', true),
  N('headHeightAboveGT', 'Head apex above greater tuberosity', 'mm', [8, 3.2], [8, 3.2], ['10.2106/00004623-199274040-00004'], '140 shoulders.', true),
];

export const POSTURE = {
  types: {
    A: { scapIR: { max: 36, mean: 32, sd: 6 }, upwardRotation: { mean: -3, sd: 6 }, tilt: { mean: 23, sd: 11 }, simulatedMedian: { adduction: 15, abduction: 72, extension: 19, externalRotation: 28 } },
    B: { scapIR: { min: 36, max: 46, mean: 42, sd: 3 }, upwardRotation: { mean: -12, sd: 7 }, tilt: { mean: 24, sd: 8 } },
    C: { scapIR: { min: 47, mean: 53, sd: 5 }, upwardRotation: { mean: -15, sd: 13 }, tilt: { mean: 33, sd: 7 }, simulatedMedian: { adduction: 5, abduction: 63, extension: 4, externalRotation: 7 } },
  },
  // tilt is anterior scapular tilt; upward rotation negative as reported by the source.
  hara: { mean: 12, sd: 8.3, range: [0, 43] },
  shara: { mean: 116, sd: 9.8, range: [90, 144] },
  rsaHara: { mean: 26, sd: 9.8, range: [0, 54], definition: 'SHARA minus 90 degrees' },
  bmi: { haraR: 0.48, rsaHaraR: 0.37, note: 'Association only (141 shoulders); no regression equation reported.' },
  lsaDsaByHara: { hara: [10, 20, 30], dsa: [48, 44, 39], lsa: [84, 86, 89] },
  refs: ['10.1097/CORR.0000000000002003', '10.1016/j.jse.2020.01.089', '10.1302/0301-620X.106B11.BJJ-2024-0110.R1', '10.1186/s13018-023-03762-0', '10.1016/j.jseint.2025.05.001', '10.1016/j.jse.2026.03.012', '10.1016/j.jse.2025.12.014', '10.1007/s00264-025-06650-w', '10.1016/j.jse.2026.06.011'],
};

export const RHYTHM = {
  definition: 'Glenohumeral elevation divided by scapulothoracic upward rotation',
  native: { pooled: 3.2, healthyByElevation: { at30: 7, atEnd: 4 } },
  reverse: { pooled: 1.9, meanAllRanges: 1.6, range: [0.8, 2.7], byArc: { '0-30': 4.3, '30-60': 2.0, '60-90': 1.8 }, seriesByElevation: { start: 2.4, end: 2.8 } },
  note: 'Arc values have very wide ranges (0.8 to 34 below 30 degrees).',
  refs: ['10.1016/j.jse.2025.08.010', '10.1016/j.jse.2024.12.018', '10.1016/j.xrrt.2021.10.009'],
};

export const BONE = [
  { id: 'stemlessMeta', region: 'Humeral metaphyseal cancellous bone', hu: 20, meaning: 'Below this, intraoperative conversion to a stem was more likely (anatomic arthroplasty, n=79).', refs: ['10.1016/j.xrrt.2023.01.009'] },
  { id: 'stemlessProx', region: 'Proximal humerus', hu: 14.4, meaning: 'Cut-off for needing a short stem instead of stemless (anatomic arthroplasty, n=61).', refs: ['10.1016/j.jse.2022.05.008'] },
  { id: 'osteoProx', region: 'Proximal humerus', hu: 47.44, meaning: 'Below suggests local osteoporosis (rotator cuff patients with DXA, n=104).', refs: ['10.1111/os.14364'] },
  { id: 'osteoHead', region: 'Humeral head', hu: 97.62, meaning: 'Below suggests local osteoporosis.', refs: ['10.1111/os.14364'] },
  { id: 'osteoGT', region: 'Greater tuberosity', hu: 10.9, meaning: 'Below suggests local osteoporosis.', refs: ['10.1111/os.14364'] },
  { id: 'osteoLT', region: 'Lesser tuberosity', hu: 5.38, meaning: 'Below suggests local osteoporosis.', refs: ['10.1111/os.14364'] },
  { id: 'scapCoracoid', region: 'Scapula, superolateral coracoid (trabecular)', hu: 270, meaning: 'Mean; least dense column (n=12). Not a threshold.', refs: ['10.1016/j.jseint.2021.09.004'] },
  { id: 'scapLateralBorder', region: 'Scapula, inferior lateral border (trabecular)', hu: 356, meaning: 'Mean; denser screw target (n=12). Not a threshold.', refs: ['10.1016/j.jseint.2021.09.004'] },
];

export const MUSCLE = {
  fatFractionByGoutallier: { 0: 0.9, 1: 2.9, 2: 11.4, 3: 20.7, 4: 29.3, note: 'Mean 3D fat fraction by CT Goutallier grade (102 scans); means, not cut-offs.', refs: ['10.1016/j.jse.2021.07.029'] },
  teresMinor: { note: 'Goutallier 3-4: external rotation -7 deg vs +9 deg (n=42); absent or atrophic teres minor about -10 deg (n=501). Little effect with a lateralised glenoid in another series.', refs: ['10.2106/JBJS.F.01075', '10.1007/s00402-023-04935-6', '10.1016/j.jseint.2020.09.019'] },
  deltoid: { note: 'Larger deltoid volume (BMI-adjusted) and less fat are associated with better outcomes in small series; no validated cut-off.', meanFatInSeries: 7.91, refs: ['10.1371/journal.pone.0174361', '10.5435/JAAOSGlobal-D-26-00145', '10.1007/s11999-014-4047-2'] },
  momentArms: { anteriorDeltoidGainMm: 10.4, middleDeltoidGainMm: 15.5, note: 'Cadaver abduction moment arm gain after reverse (n=8).', refs: ['10.2106/JBJS.I.00001', '10.2106/JBJS.J.01861', '10.1016/j.jse.2015.09.015'] },
};

const n = Number.isFinite;
const rev = (c) => c.procedure === 'reverse';
const hemi = (c) => c.procedure === 'hemi';
const tip = (id, level, when, test, text, refs) => ({ id, when, level, test: (c) => Boolean(test(c)), text, refs });

export const TIPS = [
  tip('nativeRetro', 'tip', 'Native retroversion of 15 degrees or more', (c) => n(c.glenVersion) && c.glenVersion <= -15,
    'Marked retroversion: consider an augment or eccentric reaming rather than leaving the component retroverted.', ['10.1016/j.jse.2016.03.010', '10.2106/JBJS.L.00336']),
  tip('nativeSupTilt', 'tip', 'Native inclination of 10 degrees or more superior', (c) => rev(c) && n(c.glenInclination) && c.glenInclination >= 10,
    'Superiorly inclined glenoid: plan inclination correction, as the whole-glenoid angle understates tilt where the baseplate sits.', ['10.1016/j.jse.2018.11.074']),
  tip('planSupTilt', 'warn', 'Planned superior tilt above 0 degrees', (c) => rev(c) && n(c.planTilt) && c.planTilt > 0,
    'Superior baseplate tilt is associated with instability, loosening and notching.', ['10.1097/CORR.0000000000000340', '10.1016/j.jse.2020.10.007']),
  tip('planRetro', 'tip', 'Planned baseplate retroversion beyond 10 degrees', (c) => rev(c) && n(c.planVersion) && c.planVersion < -10,
    'Evidence conflicts: more than 10 degrees of retroversion has been called a stability risk, yet one series found better rotation.', ['10.21037/aoj-23-20', '10.1016/j.jseint.2024.08.185']),
  tip('seatLow', 'warn', 'Seating below 50 per cent', (c) => rev(c) && n(c.seating) && c.seating < 50,
    'Under half of the baseplate is on bone: augmentation or grafting is generally advised.', ['10.1016/j.xrrt.2025.02.010']),
  tip('bigCorrection', 'tip', 'Correction or augment of 20 degrees or more', (c) => rev(c) && ((n(c.augmentDeg) && c.augmentDeg >= 20) || (n(c.correctionDeg) && c.correctionDeg >= 20)),
    'Corrections of 20 degrees gave more variable initial fixation on the bench; check glenoid bone density.', ['10.3390/bioengineering12010042']),
  tip('screws', 'info', 'Glenoid bone density measured', (c) => rev(c) && n(c.huGlenoid),
    'Aim long screws at the denser lateral border and scapular spine; the coracoid column is less dense.', ['10.1016/j.jseint.2021.09.004', '10.1016/j.jse.2018.09.012']),
  tip('overhangLow', 'warn', 'Inferior overhang below 3.5 mm', (c) => rev(c) && n(c.overhang) && c.overhang < 3.5,
    'Less than 3.5 mm of inferior overhang is associated with more scapular notching.', ['10.4055/cios20245']),
  tip('overhangHigh', 'info', 'Inferior overhang above 10 mm', (c) => rev(c) && n(c.overhang) && c.overhang > 10,
    'Large overhang reduces notching but each mm was associated with slightly higher acromial or spine fracture odds.', ['10.1016/j.jse.2023.11.018', '10.1016/j.jse.2022.03.014']),
  tip('sphereStature', 'info', 'Glenosphere of 42 mm or more in a woman or a patient under 160 cm', (c) => rev(c) && n(c.sphereD) && c.sphereD >= 42 && (c.sex === 'F' || (n(c.heightCm) && c.heightCm < 160)),
    'Check soft-tissue fit; surgeons usually size by sex and height, but no height-based size has been shown to improve outcome.', ['10.1016/j.jse.2019.07.003']),
  tip('dislocationRisk', 'tip', 'Man aged 67 or under with BMI 31 or more', (c) => rev(c) && c.sex === 'M' && n(c.age) && c.age <= 67 && n(c.bmi) && c.bmi >= 31,
    'Several dislocation risk factors are present: pay particular attention to soft-tissue tension and stability.', ['10.1016/j.jse.2023.12.017']),
  tip('latHigh', 'tip', 'Lateralisation above 10 mm', (c) => rev(c) && n(c.lateralisation) && c.lateralisation > 10,
    'Beyond 8 to 10 mm there is little clinical or simulation evidence; check reducibility and fixation.', ['10.1302/2633-1462.510.BJO-2024-0097.R1', '10.1016/j.jse.2023.11.018']),
  tip('lengthHigh', 'warn', 'Lengthening above 25 mm', (c) => rev(c) && n(c.distalisation) && c.distalisation > 25,
    'Marked lengthening: more lengthening is associated with acromial fracture, without a clear gain in motion.', ['10.1016/j.jse.2023.11.018', '10.1016/j.otsr.2022.103502', '10.1007/s00264-013-2175-z']),
  tip('lowCut', 'info', 'Cut more than 3 mm below the anatomic neck', (c) => rev(c) && n(c.cut) && c.cut < -3,
    'A lower cut limits lengthening, and with it the forces on the deltoid and cuff, but costs some abduction. Check that the subscapularis and the remaining cuff keep their attachment.', ['10.1016/j.jse.2024.07.055']),
  tip('lengthShort', 'warn', 'Arm shortened', (c) => rev(c) && n(c.distalisation) && c.distalisation < 0,
    'A shortened arm is associated with weaker elevation.', ['10.1016/j.jse.2011.04.020', '10.1007/s00264-013-2175-z']),
  tip('lsaDsa', 'info', 'LSA or DSA outside the published bands', (c) => rev(c) && ((n(c.lsa) && (c.lsa < 75 || c.lsa > 95)) || (n(c.dsa) && (c.dsa < 40 || c.dsa > 65))),
    'LSA/DSA bands come from 46 shoulders and larger series disagree; do not chase the angle alone.', ['10.1016/j.jse.2018.02.036', '10.1016/j.jse.2023.05.031', '10.1016/j.jseint.2025.04.004']),
  tip('versionGuess', 'info', 'Native humeral version estimated without the elbow', (c) => c.versionMethod === 'estimated' && n(c.versionSd),
    'The elbow is not in the scan, so native version was estimated from the shape of the bone. Check stem rotation against the forearm in theatre.', ['10.1016/j.jseint.2026.101775', '10.1002/jor.70209']),
  tip('versionOdd', 'tip', 'Native humeral retroversion under 10 or over 50 degrees', (c) => n(c.nativeRetro) && (c.nativeRetro < 10 || c.nativeRetro > 50),
    'Native humeral version is unusual or was misjudged: check it, as it sets the rotation of an anatomic head.', ['10.1016/j.jse.2014.02.020', '10.1016/j.jseint.2026.101775']),
  tip('retroLow', 'info', 'Humeral retroversion under 10 degrees', (c) => rev(c) && n(c.retroversion) && c.retroversion < 10,
    'Low retroversion may cost external rotation at the side; a randomised trial found no difference between 0 and 30 degrees.', ['10.1016/j.jse.2025.03.017', '10.2106/JBJS.23.00893']),
  tip('typeC', 'warn', 'Posture type C or scapular internal rotation of 47 degrees or more', (c) => rev(c) && (c.postureType === 'C' || (n(c.scapIR) && c.scapIR >= 47)),
    'Kyphotic posture: simulated motion is much reduced; consider more retroversion, a lower neck-shaft angle and a larger or eccentric glenosphere.', ['10.1097/CORR.0000000000002003']),
  tip('typeB', 'info', 'Posture type B', (c) => rev(c) && (c.postureType === 'B' || (n(c.scapIR) && c.scapIR > 36 && c.scapIR < 47)),
    'Intermediate posture: simulate with scapular orientation adjusted, or rotation will be overestimated.', ['10.1302/0301-620X.106B11.BJJ-2024-0110.R1', '10.1016/j.jse.2020.01.089']),
  tip('haraHigh', 'info', 'Resting arm abduction of 20 degrees or more', (c) => n(c.hara) && c.hara >= 20,
    'An abducted resting arm raises LSA, lowers DSA and changes simulated motion without any change to the implant.', ['10.1016/j.jse.2026.03.012', '10.1016/j.jse.2025.12.014']),
  tip('bmiHigh', 'info', 'BMI of 30 or more', (c) => rev(c) && n(c.bmi) && c.bmi >= 30,
    'Higher BMI is associated with a more abducted resting arm; simulate from the patient\u2019s own arm position.', ['10.1016/j.jseint.2025.05.001']),
  tip('bmiLow', 'info', 'BMI under 25', (c) => rev(c) && n(c.bmi) && c.bmi < 25,
    'Slim patients notch more often; take care with overhang and adduction.', ['10.1016/j.jseint.2025.05.001']),
  tip('fillHigh', 'warn', 'Filling ratio above 0.7', (c) => n(c.canalFill) && c.canalFill > 0.7,
    'A tight stem is associated with stress shielding; consider a smaller size.', ['10.1007/s00402-023-05129-w', '10.1530/EOR-2025-0139']),
  tip('stemless', 'warn', 'Stemless planned with metaphyseal density under 20 HU', (c) => (c.stemType === 'stemless' || c.type === 'stemless') && n(c.huMeta) && c.huMeta < 20,
    'Low metaphyseal density: have a stemmed implant available.', ['10.1016/j.xrrt.2023.01.009', '10.1016/j.jse.2022.05.008']),
  tip('headOsteo', 'tip', 'Humeral head density under 97.6 HU', (c) => n(c.huHead) && c.huHead < 97.62,
    'Density suggests local osteoporosis; plan humeral fixation accordingly.', ['10.1111/os.14364']),
  tip('gtOsteo', 'info', 'Greater tuberosity density under 10.9 HU', (c) => n(c.huGT) && c.huGT < 10.9,
    'Very low tuberosity density: protect the tuberosity during preparation.', ['10.1111/os.14364']),
  tip('acromionThin', 'tip', 'Acromion thinner than 7 mm', (c) => rev(c) && n(c.acromionThickness) && c.acromionThickness < 7,
    'A thin acromion has been associated with stress fracture, though not as an independent factor in a larger series.', ['10.1177/1758573220906764', '10.1016/j.jsea.2026.100016']),
  tip('femaleFracture', 'info', 'Woman having a reverse', (c) => rev(c) && c.sex === 'F',
    'Female sex is associated with acromial and scapular spine stress fracture; avoid excess lengthening.', ['10.2106/JBJS.23.01203']),
  tip('onlayInlay', 'info', 'Onlay humeral design', (c) => rev(c) && c.type === 'onlay',
    'Onlay designs notch less but may carry more scapular spine fractures; pooled studies disagree on the latter.', ['10.1016/j.jse.2022.05.002', '10.1186/s10195-026-00968-w']),
  tip('tmFat', 'tip', 'Teres minor fat of 20 per cent or more', (c) => rev(c) && n(c.tmFat) && c.tmFat >= 20,
    'Fatty teres minor (about Goutallier 3) is associated with less external rotation; lateralisation may help.', ['10.2106/JBJS.F.01075', '10.1016/j.jse.2021.07.029', '10.1016/j.jseint.2020.09.019']),
  tip('cuffHemi', 'warn', 'Hemiarthroplasty with cuff muscle fat of 20 per cent or more', (c) => hemi(c) && [c.ssFat, c.isFat, c.scFat].some((v) => n(v) && v >= 20),
    'Advanced cuff fat: check the cuff carefully, as pyrocarbon revisions have followed cuff failure.', ['10.1016/j.jsea.2026.100067', '10.1016/j.jse.2021.07.029']),
  tip('scRepair', 'info', 'Reverse with subscapularis fat under 10 per cent', (c) => rev(c) && n(c.scFat) && c.scFat < 10,
    'A good subscapularis is reasonable to repair on a lateralised reverse.', ['10.3390/jcm10143014']),
  tip('deltoidFat', 'tip', 'Deltoid fat of 10 per cent or more', (c) => rev(c) && n(c.deltoidFat) && c.deltoidFat >= 10,
    'Deltoid fatty infiltration is associated with lower scores; no validated cut-off.', ['10.1007/s11999-014-4047-2']),
  tip('deltoidVol', 'info', 'Deltoid volume measured', (c) => rev(c) && n(c.deltoidVolIndex),
    'Deltoid volume relative to BMI is associated with function after reverse; there is no accepted cut-off.', ['10.1371/journal.pone.0174361']),
  tip('walchB2Hemi', 'warn', 'Walch B2 or B3 with hemiarthroplasty', (c) => hemi(c) && (c.walch === 'B2' || c.walch === 'B3'),
    'Biconcave glenoids did badly with pyrocarbon interposition; pyrocarbon heads with corrective reaming did well in one series.', ['10.1016/j.jse.2024.05.026', '10.1016/j.jse.2026.05.028']),
  tip('sublux', 'tip', 'Posterior subluxation of 70 per cent or more', (c) => hemi(c) && n(c.subluxation) && c.subluxation >= 70,
    'Marked posterior subluxation: plan to correct version and recentre the head, or consider a reverse.', ['10.1016/j.jse.2016.03.010', '10.1016/j.jse.2026.05.028']),
  tip('headOversize', 'warn', 'Head more than 2 mm larger than native', (c) => hemi(c) && n(c.headDiff) && c.headDiff > 2,
    'Oversizing the pyrocarbon head is associated with glenoid erosion and revision; choose the smaller size.', ['10.1016/j.jse.2025.06.021', '10.1016/j.jsea.2026.100108']),
  tip('corOff', 'warn', 'Centre of rotation more than 3 mm from native', (c) => hemi(c) && n(c.corDev) && c.corDev > 3,
    'Non-anatomic centre of rotation: adjust the cut, head size or offset.', ['10.1016/j.jse.2021.06.002', '10.1016/j.jse.2014.02.013']),
  tip('youngReverse', 'info', 'Reverse under 65 years', (c) => rev(c) && n(c.age) && c.age < 65,
    'Results under 65 are more modest than in older patients; discuss expectations and alternatives.', ['10.1016/j.jses.2019.06.003']),
  tip('erLow', 'tip', 'Simulated external rotation under 20 degrees', (c) => n(c.romER0) && c.romER0 < 20,
    'Little simulated external rotation: try glenoid lateralisation or a lower neck-shaft angle.', ['10.1016/j.jse.2017.03.032', '10.1016/j.jse.2023.11.031']),
  tip('addDeficit', 'warn', 'Simulated adduction below 0 degrees', (c) => rev(c) && n(c.romAdd) && c.romAdd < 0,
    'Impingement short of neutral: add overhang or lateralisation.', ['10.4055/cios20245', '10.1016/j.jse.2017.03.032']),
  tip('abdLow', 'info', 'Simulated abduction under 60 degrees', (c) => rev(c) && n(c.romAbd) && c.romAbd < 60,
    'Software tends to underestimate elevation, but compare glenosphere options.', ['10.1016/j.jse.2023.11.031']),
  tip('irLow', 'tip', 'Simulated internal rotation under 60 degrees', (c) => rev(c) && n(c.romIR0) && c.romIR0 < 60,
    'To gain internal rotation consider overhang, a lower neck-shaft angle, more anteversion or a larger glenosphere.', ['10.1097/CORR.0000000000001526', '10.1016/j.jse.2025.01.018']),
];
