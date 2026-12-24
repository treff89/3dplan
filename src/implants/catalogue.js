// Implant catalogue for reverse shoulder arthroplasty and pyrocarbon hemiarthroplasty planning.
//
// Units mm and degrees. Every dimension is dim(value, prov, src, note):
//   'published' - stated in a manufacturer document, FDA GUDID / 510(k) or a peer-reviewed paper (src names it)
//   'measured'  - measured on images / drawings or in planning software by a paper (src names it)
//   'estimated' - inferred; `note` says how. Verify against the manufacturer's templates before relying on it.
// See research/implant-dimensions.md. This is a personal planning aid, not a manufacturer template.
//
// Conventions: `cor` = lateral distance from the bone face of a standard (non-lateralised) baseplate to the sphere
// centre (0 = Grammont). `plus` = the nominal size increment printed on a tray / insert / sphere (mm).

export const SOURCES = {
  isaCat: { t: 'MoveUp isa catalogue I.446es (MBA distributor)', url: 'https://www.mba.eu/wp-content/uploads/2022/03/MOVE-UP-I.446es-Catalogo-ISA-V3-WEB.pdf' },
  isaTQ: { t: 'MoveUp isa Inlay reverse surgical technique I.428es', url: 'https://www.mba.eu/wp-content/uploads/2022/03/MOVE-UP-I.428es-Inlay-Reverse-TQ-W.pdf' },
  isaFlush: { t: 'Flush polyethylene (isa), JSEA 2026', url: 'https://doi.org/10.1016/j.jsea.2026.100056' },
  baseplates: { t: 'Effect of RSA glenoid baseplate central fixation on micromotion and bone stress, JSES Int 2020 (Table II)', url: 'https://doi.org/10.1016/j.jseint.2020.07.004' },
  jump: { t: 'Liner jump height of rTSA systems measured in mediCAD, Bone Jt Open 2024 (Tables II/III)', url: 'https://doi.org/10.1302/2633-1462.510.BJO-2024-0100.R1' },
  gudid: { t: 'FDA GUDID device records (catalogue number, description, sizes)', url: 'https://accessgudid.nlm.nih.gov/' },
  fxGlen: { t: 'FX Solutions Humelock Reversed surgical technique / reverse range', url: 'https://www.fxsolutions.fr/' },
  fx510k: { t: 'FX Solutions 510(k) K193394 (cups 32/36/40, 135/145 adapter)', url: 'https://www.accessdata.fda.gov/cdrh_docs/pdf19/K193394.pdf' },
  aetosPage: { t: 'Smith+Nephew AETOS Shoulder System product page', url: 'https://www.smith-nephew.com/en/health-care-professionals/products/orthopaedics/aetos-shoulder-system' },
  aetos510k: { t: 'AETOS 510(k) K230572', url: 'https://www.accessdata.fda.gov/cdrh_docs/pdf23/K230572.pdf' },
  aetosPSI: { t: 'Smith+Nephew ATLASPLAN 3D planning and PSI surgical technique', url: 'https://www.smith-nephew.com/en/health-care-professionals/products/orthopaedics/aetos-shoulder-system' },
  performRev: { t: 'Stryker Tornier Perform Reversed Glenoid operative technique AP-012146', url: 'https://www.stryker.com/content/dam/stryker/trauma-and-extremeties/products/tornier-perform-reversed-glenoid-reversed-augmented-glenoid/resources/Tornier%20Perform%20Reversed%20Glenoid%20operative%20technique.pdf' },
  performStem: { t: 'Stryker Tornier Perform Humeral System stem operative technique AP-012819D', url: 'https://www.stryker.com/content/dam/stryker/trauma-and-extremeties/products/tornier-perform/documents/AP-012819D%20PERFORM%20Stem_Op%20Tech.pdf' },
  eqAug: { t: 'Equinoxe augmented reverse glenoid technique 718-04-37 (dimensioned drawings)', url: 'https://promed.com.co/wp-content/uploads/2020/06/Tecnica-Quirurgica-Equinoxe-Augmented-Reverse-Glenoide.pdf' },
  eqDet: { t: 'Equinoxe shoulder systems detail book 718-00-92', url: 'https://content.exac.com/wp-content/uploads/sites/3/2018/09/718-00-92_RevB_Equinoxe_Detail_Book_Web.pdf' },
  eqCsb: { t: 'Equinoxe central screw baseplate technique OPTECH-000168', url: 'https://advita.com/wp-content/uploads/2026/10/OPTECH-000168-RevC_Adivta_Ortho_Equinoxe-Central-Screw-Baseplate-Op-Tech-Addendum_AUGMENTED-Baseplate_Web.pdf' },
  eqSmall: { t: 'Equinoxe small reverse baseplate system', url: 'https://advita.com/innovations/state-of-the-art-in-reverse-shoulder-arthroplasty-a-new-small-baseplate-system-brings-rtsa-to-a-new-level/' },
  eqPre: { t: 'Equinoxe Preserve stem technique OPTECH-000154', url: 'https://advita.com/product/equinoxe-shoulder-preserve-stem-operative-technique/' },
  compAug: { t: 'Comprehensive augmented baseplate, technical guide ZJ-727-1 and technique ZJ-728-1', url: 'https://www.zimmerbiomet.com/content/dam/zimmer-biomet-japan/Health%20Care%20Professionals/surgical-techniques/shoulder/ZJ-727-1.pdf' },
  compMini: { t: 'Comprehensive mini humeral tray, technique addendum ZJ-745-1', url: 'https://www.zimmerbiomet.com/content/dam/zimmer-biomet-japan/Health%20Care%20Professionals/surgical-techniques/shoulder/ZJ-745-1.pdf' },
  compTot: { t: 'Comprehensive Total Shoulder technique 2019 (stem lengths)', url: 'https://www.zimmerbiomet.com/en/products-and-solutions/specialties/shoulder.html' },
  identST: { t: 'Zimmer Biomet Identity Shoulder System, reverse technique ST-0750-01', url: 'https://www.zimmerbiomet.com/en/products-and-solutions/specialties/shoulder/identity-shoulder-system.html' },
  identBr: { t: 'Identity Shoulder System brochure 4912.2', url: 'https://www.zimmerbiomet.com/content/dam/zb-corporate/en/products/specialties/shoulder/identity-shoulder-system/4912.2-US-en-identity-brochure.pdf' },
  identWP: { t: 'Designing the Identity stem, white paper 5797.1 (outlines of the Comprehensive and Identity stems)', url: 'https://www.zimmerbiomet.com/en/products-and-solutions/specialties/shoulder/identity-shoulder-system.html' },
  reversAug: { t: 'Univers Revers augmented Modular Glenoid System technique (dimension sheets for full and half wedges)', url: 'https://www.arthrex.com/shoulder/univers-revers-shoulder-system' },
  rspPat: { t: 'US patent 6,790,234, RSP glenosphere and baseplate (figure 4)', url: 'https://patents.google.com/patent/US6790234B1/en' },
  rspCuff: { t: 'Radiographs and glenosphere offsets of the AltiVate Reverse, JSEA 2026', url: 'https://doi.org/10.1016/j.jsea.2026.100129' },
  smr360: { t: 'SMR TT Augmented 360 metal back surgical technique (wedge, thickness and peg table)', url: 'https://enovis-surgical.com/repo/storage/3606/file/B-1375-23-01B-1_092100_SRT_SMR-TT-AUGMENTED-360-METAL-BACK_EN_US-only.pdf' },
  primaTT: { t: 'PRIMA TT Glenoid surgical technique B-1974-23-012-1 (measurement chart, screw positions, product codes)', url: 'https://enovis-surgical.com/' },
  performFx: { t: 'Tornier Perform Humeral System, Fracture: operative technique (sizes, liners, pictures of the stems)', url: 'https://www.stryker.com/' },
  primaST: { t: 'PRIMA stem surgical technique', url: 'https://online.flippingbook.com/view/235460481' },
  primaPat: { t: 'US patent 12,245,946, Prima humeral stem, tray and insert (figures 3 and 19)', url: 'https://patents.google.com/patent/US12245946B2/en' },
  medSpec: { t: 'Medacta Shoulder System specification guide 99.81MSS.11SG (dimension tables)', url: 'https://media.medacta.com/media/mss-specification-guide-9981mss11sg-rev00.pdf' },
  medWedge: { t: '510(k) K231911, GRS full wedge baseplate', url: 'https://www.accessdata.fda.gov/cdrh_docs/pdf23/K231911.pdf' },
  isaPat: { t: 'US patent 11,141,281, range of short humeral components (figures 9 to 16)', url: 'https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/11141281' },
  isaInPat: { t: 'US patent application 2020/0289280, humeral stem (figures 3 and 6)', url: 'https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/20200289280' },
  fxMini: { t: 'FX V135 technique, 70 mm platform stem, May 2024', url: 'https://fxshouldersolutions.com/IMG/pdf/fxs-brochure-fx_v135_full_wedge_upreve_may_2024.pdf' },
  fxAug: { t: 'FX V135 Humelock and augments, August 2024', url: 'https://fxshouldersolutions.com/IMG/pdf/fxs-brochure-v135_humelock_augment_uprev_aug_2024-2.pdf' },
  xtendGS: { t: 'DELTA XTEND surgical technique, 73 pp (145 degree epiphysis, high mobility cups, modular stems)', url: 'https://www.gsortho.org/wp-content/uploads/2021/05/20210514003557_0-DELTA-XTEND-Surgical-Technique.pdf' },
  primaFly: { t: 'PRIMA Short Stem flyer B-1357-83-012-1 (Plus stem)', url: 'https://enovis-surgical.com/repo/storage/5867/file/B-1357-83-012-1_092500_FLY_PRIMA-SHORT-STEM_EN_One-Page.pdf' },
  primaST25: { t: 'PRIMA Short Stem surgical technique, October 2025 (metal inserts, measurement chart)', url: 'https://enovis-surgical.com/repo/storage/4934/file/B-1357-23-010-1_102500_SRT_PRIMA-SHORT-STEM_EN.pdf' },
  rspCorr: { t: 'RSP glenosphere offsets, Clin Orthop Relat Res 2019', url: 'https://doi.org/10.1097/CORR.0000000000000761' },
  rspKey: { t: 'RSP chapter: offsets of all sizes', url: 'https://musculoskeletalkey.com/djo-surgical-reverse-shoulder-prosthesis-rsp/' },
  tmrST: { t: 'TMR+ baseplate and glenosphere surgical technique 1423.2', url: 'https://www.zimmerbiomet.com/content/dam/zb-corporate/en/education-resources/surgical-techniques/specialties/shoulder/trabecular-metal-reverse-plus-shoulder-system/1423.2-GLBL-en%20TM%20Reverse%20Plus%20Shoulder%20System%20Surgical%20Technique-Digital1.pdf' },
  eqPreK: { t: '510(k) K162726, Equinoxe Preserve stem', url: 'https://www.accessdata.fda.gov/cdrh_docs/pdf16/K162726.pdf' },
  medEcc: { t: '510(k) K210207, Medacta eccentric reverse metaphysis', url: 'https://www.accessdata.fda.gov/cdrh_docs/pdf21/K210207.pdf' },
  bauer24: { t: 'Bauer et al., computer model of Ascend Flex and Perform on 22 shoulders, JSES Int 2024', url: 'https://doi.org/10.1016/j.jseint.2023.11.015' },
  pycReview: { t: 'Stemmed pyrocarbon hemiarthroplasty, systematic review and meta-analysis, J Shoulder Elb Arthroplast 2026', url: 'https://doi.org/10.1016/j.jsea.2026.100108' },
  primaPage: { t: 'PRIMA Short Stem product page, side view of the stem with its metal insert', url: 'https://enovis-surgical.com/en/products/304/prima-short-stem.html' },
  eqHat: { t: 'Equinoxe humeral augmented tray addendum OPTECH-000165', url: 'https://advita.com/wp-content/uploads/2026/10/OPTECH-000165_RevB_Advita_Ortho_Equinoxe_Humeral_Augmented_Tray_Operative_Technique_Addendum_US_Web.pdf' },
  urST: { t: 'Univers Revers humeral preparation technique LT1-000175 (compatibility and key dimensions)', url: 'https://cdn.arthrex.io/image/upload/0f9994b6-d1c9-4019-a2d7-7bc9503c5bb1.pdf' },
  medThread: { t: 'Medacta threaded glenoid baseplate and lateralised glenosphere technique', url: 'https://www.medacta.com/EN/shoulder' },
  tmrPlus: { t: 'Trabecular Metal Reverse Plus (TMR+) brochure', url: 'https://www.zimmerbiomet.com/en/products-and-solutions/specialties/shoulder.html' },
  flexPat: { t: 'EP 4 309 631 A2, Ascend Flex stem, tray and insert (sections, figures 6 and 39)', url: 'https://patents.google.com/patent/EP4309631A2/en' },
  performPat: { t: 'US patent 12,370,051, humeral stem (figures 6A and 6B show the size 2 stem)', url: 'https://patents.google.com/patent/US12370051B2/en' },
  aeqRev: { t: 'Tornier Aequalis Reversed (II) surgical technique', url: 'https://faculty.washington.edu/alexbert/Shoulder/Surgery/TornierAequalisReversedTechnique.pdf' },
  xtend: { t: 'DePuy Delta Xtend reverse shoulder surgical technique', url: 'https://faculty.washington.edu/alexbert/Shoulder/Surgery/DPY_DeltaXtend_SurgTech_0612-53-505.pdf' },
  unite: { t: 'DePuy Synthes Global Unite Reverse Fracture design rationale', url: 'https://www.winglet-community.com/sites/winglet.live/files/education_downloads/Global_Unite_Fracture.pdf' },
  smr: { t: 'Lima SMR primary surgical technique (incl. lateralised connector table p72)', url: 'https://limacorporate.com/repo/storage/4157/file/B-1304-23-03J-1_122300_SRT_SMR-SYSTEM_EN_AU-only_Mach3.pdf' },
  compST: { t: 'Zimmer Biomet Comprehensive Reverse Shoulder surgical technique', url: 'https://faculty.washington.edu/alexbert/Shoulder/Surgery/BiometCompReverse.pdf' },
  compBr: { t: 'Zimmer Biomet Comprehensive Reverse Shoulder System brochure 2165.1', url: 'https://www.ZimmerBiomet.com/content/dam/zb-corporate/en/products/specialties/shoulder/comprehensive-reverse-shoulder-system-mini-humeral-tray/2165.1-GLBL-en%20Comprehensive%20Reverse%20Shoulder%20System%20Brochure-digital.pdf' },
  compJP: { t: 'Zimmer Biomet Japan Comprehensive reverse brochure C3081-2 (stem lengths)', url: 'https://www.zimmerbiomet.com/content/dam/zimmer-biomet-japan/Health%20Care%20Professionals/surgical-techniques/shoulder/C3081-2.pdf' },
  exac: { t: 'Exactech Equinoxe reverse operative technique 718-04-30 Rev C (System Specifications, p5)', url: 'https://faculty.washington.edu/alexbert/Shoulder/Surgery/ExactechEquinoxeReverseTech.pdf' },
  tmr: { t: 'Zimmer Trabecular Metal Reverse Shoulder System surgical technique', url: 'https://faculty.washington.edu/alexbert/Shoulder/Surgery/ZimmerTrabecular_Metal_Reverse_Shoulder_System_Surgical_Technique.pdf' },
  rsp: { t: 'DJO/Encore Reverse Shoulder Prosthesis surgical technique', url: 'https://faculty.washington.edu/alexbert/Shoulder/Surgery/Encore-DJO%20RSP.pdf' },
  affinis: { t: 'Inverted-bearing reverse prosthesis (Affinis Inverse) 2-year results, Arch Orthop Trauma Surg 2015', url: 'https://doi.org/10.1007/s00402-014-2135-0' },
  revers: { t: 'Arthrex Univers Revers surgical technique / system pages', url: 'https://www.arthrex.com/resources/surgical-technique-guide/aZ9Agh2YlE-8KwF2qtdqVA/univers-revers-shoulder-system' },
  medacta: { t: 'Medacta Shoulder System reverse surgical technique', url: 'https://media.medacta.com/media/998112us-rev07.pdf' },
  xtendST: { t: 'DELTA XTEND surgical technique (DePuy Synthes, 60 pp): sections, stem length table', url: 'https://www.ortomedic.no/wp-content/uploads/2019/01/Delta-Xtend-Surgical-Technique.pdf' },
  smrTT: { t: 'Lima SMR TT Metal Back surgical technique (dimensioned drawings p30-31)', url: 'https://enovis-surgical.com/repo/storage/3377/file/B-1375-23-021-1_042100_SRT_SMR-TT-METAL-BACK_EN_US-only_V2.pdf' },
  affinisST: { t: 'Mathys Affinis Inverse surgical technique 336.020.019 (2011), third-party copy', url: 'https://www.cambridgeorthopaedics.com/easytrauma/classification/surgtech/mathys/manuals/OP-Technik_Affinis_Inverse_E.pdf' },
  aetosST: { t: 'Smith+Nephew AETOS Shoulder System surgical technique (84 pp) and design rationale 38729', url: 'https://smith-nephew.stylelabs.cloud/api/public/content/71c81f810d3c48388b80cce0eb6f574e?download=true' },
  reversMGS: { t: 'Arthrex Univers Revers Modular Glenoid System surgical technique (key dimensions p20)', url: 'https://www.arthrex.com/resources/LT1-00112-EN/univers-revers-modular-glenoid-system' },
  flexST: { t: 'Tornier Flex Shoulder System operative technique AP-011040', url: 'https://www.stryker.com/content/dam/stryker/trauma-and-extremeties/products/tornier-flex/resources/Tornier%20Flex%20Shoulder%20System%20Operative%20Technique.pdf' },
  hum2: { t: 'FX Humelock II cementless surgical techniques, hemi and reversible', url: 'https://www.fxshouldersolutions.com/IMG/pdf/fxs-brochure-humelock_ii-global-3.4.22.pdf' },
  pyroST: { t: 'PyroTITAN surgical technique LC-04-917-001 and US 8,690,958', url: 'https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/8690958' },
  pyroFSN: { t: 'Integra PyroTITAN field safety notice (Danish Medicines Agency)', url: 'https://laegemiddelstyrelsen.dk/' },
};

export const dim = (v, prov, src, note) => ({ v, prov, src, note });
const P = (v, src, note) => dim(v, 'published', src, note);
const M = (v, src, note) => dim(v, 'measured', src, note);
const E = (v, note, src = null) => dim(v, 'estimated', src, note);

const N = {
  t: 'Plate thickness not published; typical metal-backed baseplate',
  cover: 'Sphere assumed hemispherical (or as typical for this design); not published',
  cor: 'Centre of rotation not published; inferred from design type (medialised vs lateralised)',
  holeR: 'Screw-circle radius inferred from the plate size (screw heads about 3 mm inside the rim)',
  lock: 'Polyaxial range not published; typical value',
  jump: 'Cup depth not published for this system; about 0.21 x sphere diameter (standard reverse liners)',
  medial: 'Not published; typical neck-plane offset of a reverse stem',
};
const round = (x) => Math.round(x * 10) / 10;

// ── builders ───────────────────────────────────────────────────────────────────────────────────────────────────
const post = (type, d, lOptions) => ({ type, d, l: lOptions[0], lOptions });
function plate(id, label, { d, w, h, t, back = 'flat', backR = null, lat = E(0, 'Standard plate: no extra metal lateralisation by definition'), wedge = null, post: p }) {
  const b = { id, label, t, back, backR, lat, wedge, post: p };
  if (d) b.d = d; else { b.w = w; b.h = h; }
  return b;
}
const wedge = (type, deg) => ({ type, deg });
const sphere = (id, label, d, cor, ecc, cover, plus) => ({ id, label, d, cor, ecc, cover, ...(plus ? { plus } : {}) });
const noEcc = (src) => (src ? P(0, src, 'Listed as concentric') : E(0, 'Concentric sphere assumed'));
const cover0 = () => E(0, N.cover);
const screws = (n, d, lengths, lockAngle, holeR) => ({ n, d, lengths, lockAngle, holeR });
// Kinds of screw a hole takes, the usual one first. lock: half angle of the cone it may be aimed in, 0 = one direction, `away` degrees outwards from the plate's axis.
const kind = (id, label, d, lock, o = {}) => ({ id, label, d, lock, ...o });
const stem = (id, label, len, distal, variant, cemented = false, extra = {}) => ({ id, label, len, distal, variant, cemented, ...extra });
const tray = (id, label, h, ecc, extra = {}) => ({ id, label, h, ecc, ...extra });
const noTray = (label = 'No tray (inlay)') => [tray('none', label, E(0, 'Inlay design: the insert sits in the stem'), E(0, 'No tray'))];
const insert = (id, label, d, h, jump, constrained = false, extra = {}) => ({ id, label, d, h, jump, constrained, ...extra });
const face = (id, label, v) => ({ id, label, v });
const estJump = (d) => E(round(0.21 * d), N.jump);
const tip = (t, src) => ({ t, src });

// inserts for every diameter x increment. h = base rim height + increment (base is an estimate).
function inserts({ ds, plus, src, base = 0, baseNote, jump = (d) => estJump(d), constrained = false, meta, prefix = '' }) {
  const out = [];
  for (const d of ds) for (const p of plus) {
    const h = E(base + p, baseNote || `Rim height = assumed base ${base} mm + nominal +${p}`);
    out.push(insert(`${prefix}${d}-${p}${constrained ? 'c' : ''}${meta ? '-' + meta : ''}`,
      `Ø${d} +${p}${constrained ? ' retentive' : ''}${meta ? ` (size ${meta})` : ''}`,
      P(d, src), h, jump(d), constrained, { plus: P(p, src), ...(meta ? { meta } : {}) }));
  }
  return out;
}

// ═══ GLENOIDS ═════════════════════════════════════════════════════════════════════════════════════════════════
// Plates: t = thickness of the plate in front of the bone face at its centre. holes: from the front, x superior and y anterior of the plate centre
// (S, A, I, P by position; a hole may carry its own screw d, lengths and cone `lock`). seat: height of the screw heads when not just under the face.
const MF = 'Scaled from the manufacturer\'s figure';
/** Four holes at 90 degrees on radius r, turned by `turn` degrees from superior towards anterior. */
/** Four holes in an X: between the axes of the plate. */
const crossX = (r) => [['SA', 45], ['IA', 135], ['IP', 225], ['SP', 315]].map(([id, a]) => ({ id, x: round2(r * Math.cos((a * Math.PI) / 180)), y: round2(r * Math.sin((a * Math.PI) / 180)) }));
const cross4 = (r, turn = 0, o = {}) => ['S', 'A', 'I', 'P'].map((id, i) => { const a = ((90 * i + turn) * Math.PI) / 180; return { id, x: round2(r * Math.cos(a)), y: round2(r * Math.sin(a)), ...(o[id] || {}) }; });
const round2 = (v) => Math.round(v * 100) / 100;
/** Degrees a sphere of diameter d runs past its equator when its back lies `mm` beyond it (negative: less than a hemisphere). */
const past = (d, mm) => round((Math.asin(mm / (d / 2)) * 180) / Math.PI);

// isa (MoveUp)
const isaPlate = (id, label, o = {}) => plate(id, label, { d: P(26, 'isaCat'), t: M(6.5, 'isaCat', `${MF} (p11, against the 36 mm sphere)`), ...o, post: o.post || post('peg+screw', P(10, 'isaCat'), [P(12, 'isaCat')]) });
const gIsa = {
  key: 'isa', name: 'isa Reverse glenoid', maker: 'MoveUp',
  baseplates: [
    isaPlate('std', 'Ø26 flat, peg', { post: post('peg', P(8, 'isaCat'), [P(15, 'isaCat'), P(25, 'isaCat')]) }),
    isaPlate('screw', 'Ø26 flat, peg + central screw', { post: post('peg+screw', P(10, 'isaCat'), [P(12, 'isaCat'), P(17, 'isaCat')]) }),
    isaPlate('aug5', 'Ø26, +5 mm augment', { lat: P(5, 'isaCat') }),
    isaPlate('half8', 'Ø26, 8° augment', { wedge: wedge('full', P(8, 'isaCat', 'Full width, as pictured on p10')) }),
    isaPlate('half16', 'Ø26, 16° augment', { wedge: wedge('full', P(16, 'isaCat', 'Full width, as pictured on p10')) }),
  ],
  screws: { ...screws(4, P(4.5, 'isaCat'), [18, 20, 25, 30, 35, 40, 45], P(12, 'isaTQ', '12° in every direction'), M(8.8, 'isaTQ', `${MF}; holes at 1, 4, 7 and 10 o'clock`)), holes: cross4(8.8, 30) },
  centralScrew: { d: P(7, 'isaCat'), lengths: [20, 25, 30, 35, 40, 45] },
  spheres: [[34, 3.0], [36, 3.1], [39, 3.4], [42, 3.6]].flatMap(([d, x]) => {
    const c = P(round(x + 1), 'isaCat', `Sphere runs ${x} mm past its equator and stands 1 mm off the bone (p11)`), cv = P(past(d, x), 'isaCat', `${x} mm past the equator`);
    const out = [sphere(`${d}`, `Ø${d}`, P(d, 'isaCat'), c, noEcc('isaCat'), cv)];
    if (d > 34) out.push(sphere(`${d}e`, `Ø${d} eccentric +2`, P(d, 'isaCat'), c, P(2, 'isaCat'), cv));
    return out;
  }),
  defaults: { baseplate: 'std', sphere: '36' },
  note: 'Peripheral porous pegs Ø3.5 x 10 mm can replace screws.',
};

// FX Solutions 24 mm
const fxPlate = (id, label, o = {}) => plate(id, label, { d: P(24, 'fxGlen'), t: M(6.6, 'fxGlen', `${MF}; the face is dished to about 3 mm`), ...o, post: o.post || post('peg', P(7.5, 'fxGlen', 'Tapers 7.5 to 6.5 mm'), [P(17, 'fxGlen'), P(23, 'fxGlen', '17 mm post + 6 mm extension'), P(27, 'fxGlen', '17 mm post + 10 mm extension')]) });
const gFx = {
  key: 'fx-rsa', name: 'FX reverse glenoid (Ø24)', maker: 'FX Solutions',
  baseplates: [
    fxPlate('std', 'Ø24 standard'),
    fxPlate('lat3', 'Ø24 +3', { lat: P(3, 'fxGlen') }),
    fxPlate('lat6', 'Ø24 +6', { lat: P(6, 'fxGlen') }),
    fxPlate('cs', 'Ø24 central screw', { post: post('peg+screw', P(7.5, 'fxGlen'), [P(17, 'fxGlen')]) }),
    ...[7.5, 15].flatMap((a) => ['half', 'full'].flatMap((type) => [0, 3, 6].map((l) =>
      fxPlate(`${type}${a}-${l}`, `${a}° ${type} wedge +${l}`, { wedge: wedge(type, P(a, 'fxGlen')), lat: P(l, 'fxGlen'), post: post('peg+screw', P(7.5, 'fxGlen', 'Wedge plates are fixed with a central screw'), [P(17, 'fxGlen')]) })))),
  ],
  screws: { ...screws(4, P(4.5, 'fxGlen'), [15, 20, 25, 30, 35, 40], P(12, 'fxGlen'), M(7.7, 'fxGlen', `${MF}; holes at 12, 3, 6 and 9 o'clock`)), holes: cross4(7.7) },
  centralScrew: { d: P(4.5, 'fxGlen'), lengths: [8, 10, 12, 14, 16, 18, 20], from: 17, note: 'Goes through the post: the length is counted from its tip' },
  spheres: [[32, 1], [36, 3], [40, 1]].flatMap(([d, ecc]) => [
    sphere(`${d}`, `Ø${d} centred`, P(d, 'fxGlen'), P(3.5, 'fxGlen', 'Glenospheres give 3.5 mm lateralisation'), noEcc(), P(10, 'fxGlen', 'Extends 10° beyond the equator')),
    sphere(`${d}e`, `Ø${d} eccentric ${ecc}`, P(d, 'fxGlen'), P(3.5, 'fxGlen', 'Glenospheres give 3.5 mm lateralisation'), P(ecc, 'fxGlen'), P(10, 'fxGlen')),
  ]),
  defaults: { baseplate: 'std', sphere: '36' },
  note: 'The superior screw hole is pre-oriented 10°.',
};

// AETOS
const aetosPlate = (id, label, o = {}) => plate(id, label, {
  d: M(23.5, 'aetosST', 'Scaled from the published 8.75 x 15 mm post in two views; the nominal size may be 24'), t: M(10, 'aetosST', 'Height of the drum, same scale'), ...o,
  post: { ...post('peg+screw', P(8.75, 'aetosST'), [P(15, 'aetosST'), P(20, 'gudid', '15 mm post + 5 mm extension'), P(25, 'aetosST', '15 mm post + 10 mm extension'), P(30, 'aetosST', '15 mm post + 15 mm extension')]), ...(o.at ? { at: o.at } : {}) },
});
const gAetos = {
  key: 'aetos', name: 'AETOS reverse glenoid', maker: 'Smith+Nephew',
  baseplates: [
    aetosPlate('centred', 'Centred'),
    { ...aetosPlate('ecc', 'Eccentric (post 4 mm off centre)', { at: [4, 0] }), family: 'ecc' },
    aetosPlate('full10', '10° full wedge', { wedge: wedge('full', P(10, 'aetosST')) }),
    aetosPlate('full15', '15° full wedge', { wedge: wedge('full', P(15, 'aetosST')) }),
  ],
  screws: { ...screws(4, P(4.5, 'gudid'), [15, 20, 25, 30, 35, 40, 45, 50], E(15, N.lock), M(7.1, 'aetosST', MF)), holes: cross4(7.1) },
  centralScrew: { d: P(4.5, 'gudid'), lengths: [25, 30, 35, 40, 45, 50, 55], optional: true, note: 'Length beyond the bone face, including the 15 mm post' },
  spheres: [
    sphere('34p1', 'Ø34 +1', P(34, 'gudid'), P(8, 'aetosST', '7 mm + 1 mm'), noEcc('gudid'), cover0(), P(1, 'gudid')),
    ...[38, 42].flatMap((d) => [0, 3].flatMap((p) => [false, true].map((e) =>
      sphere(`${d}p${p}${e ? 'e' : ''}`, `Ø${d} +${p}${e ? ' eccentric' : ''}`, P(d, 'gudid'), P(7 + p, 'aetosST', 'Published: 7 mm with a concentric +0 sphere. The renders look like less, about 5 mm.'), e ? P(4, 'aetosST') : noEcc('gudid'), cover0(), P(p, 'gudid'))))),
  ].map((s) => ({ ...s, fits: s.d.v === 38 && s.ecc.v ? ['std'] : ['std', 'ecc'] })), // the maker's chart does not allow the eccentric Ø38 sphere on the eccentric plate
  defaults: { baseplate: 'centred', sphere: '38p0' },
  note: 'With the 15° wedge the published lateralisation is 8 mm.',
};

// Tornier Perform Reversed
const perfPlate = (d, id, label, o = {}) => plate(id, label, {
  d: P(d, 'performRev'), t: M(7.5, 'performRev', `${MF}: 6 mm smooth taper on 1.5 mm porous back`), holes: cross4(d === 25 ? 8.5 : 9, 0, { S: { lock: 18 }, I: { lock: 18 }, A: { lock: 3 }, P: { lock: 3 } }), ...o,
  post: post('peg+screw', P(11, 'performRev', 'Porous boss'), [M(10, 'performRev', 'Boss alone, for the central screw'), E(17, '10 mm boss (measured) + 7 mm press-fit post', 'performRev'), E(25, '10 mm boss (measured) + 15 mm press-fit post', 'performRev')]),
});
const gPerform = {
  key: 'perform-rev', name: 'Perform Reversed glenoid', maker: 'Tornier / Stryker',
  baseplates: [25, 29].flatMap((d) => [
    perfPlate(d, `${d}`, `Ø${d} standard`),
    perfPlate(d, `${d}l3`, `Ø${d} +3`, { lat: P(3, 'performRev') }),
    perfPlate(d, `${d}l6`, `Ø${d} +6`, { lat: P(6, 'performRev') }),
    perfPlate(d, `${d}half`, `Ø${d} 35° half wedge`, { wedge: wedge('half', P(35, 'performRev')) }),
    perfPlate(d, `${d}full`, `Ø${d} 15° full wedge`, { wedge: wedge('full', P(15, 'performRev')) }),
  ]),
  screws: screws(4, P(5, 'performRev'), [14, 18, 22, 26, 30, 34, 38, 42, 46, 50, 54], P(18, 'performRev', 'Superior and inferior 0 to 25°, sideways 12° or less; one cone of 18° used here. Anterior and posterior are fixed compression screws'), M(8.5, 'performRev', MF)),
  centralScrew: { ds: [6.5, 9.5], d: P(6.5, 'performRev'), dAlt: P(9.5, 'performRev'), lengths: [25, 30, 35, 40, 45, 50], optional: true },
  spheres: [
    ...[36, 39, 42].map((d) => sphere(`${d}`, `Ø${d} centred`, P(d, 'performRev'), E(2, N.cor), noEcc('performRev'), cover0())),
    ...[33, 36, 39, 42].map((d) => sphere(`${d}l`, `Ø${d} +3 lateralised`, P(d, 'performRev'), E(5, 'Assumed standard sphere COR 2 mm + the published 3 mm'), noEcc('performRev'), cover0(), P(3, 'performRev'))),
    ...[[36, 2], [39, 3], [42, 4]].map(([d, e]) => sphere(`${d}e`, `Ø${d} eccentric +${e}`, P(d, 'performRev'), E(2, N.cor), P(e, 'performRev'), cover0())),
  ],
  defaults: { baseplate: '25', sphere: '36' },
  note: 'Ø33 sphere: 25 mm baseplate only, lateralised only. Not cleared together: Ø36 eccentric on 29 +3 or +6, any +3 sphere on a +6 plate.',
};

// Tornier Aequalis Reversed II
const aeqHoles = (r) => cross4(r, 0, { A: { lock: 15 }, P: { lock: 15 } });
const gAeq = {
  key: 'aeq-rev2', name: 'Aequalis Reversed II glenoid', maker: 'Tornier / Stryker',
  baseplates: [[29, 'aeqRev', 9.5], [25, 'gudid', 8.4]].flatMap(([d, src, r]) => [
    { ...plate(`${d}`, `Ø${d} press-fit`, { d: P(d, src), t: M(6.5, 'aeqRev', MF), post: post('peg', P(8, 'aeqRev'), [P(15, 'aeqRev'), P(25, 'gudid', 'Long post')]) }), holes: aeqHoles(r) },
    { ...plate(`${d}s`, `Ø${d} central screw`, { d: P(d, 'gudid'), t: M(6.5, 'aeqRev', 'As the press-fit plate'), post: post('screw', E(6.5, 'Screw diameter not found'), [20, 25, 30, 35, 40, 45, 50].map((l) => P(l, 'gudid'))) }), holes: aeqHoles(r), special: true },
  ]),
  screws: { ...screws(4, P(4.5, 'aeqRev'), [18, 22, 26, 30, 34, 38, 42, 46], P(30, 'aeqRev', 'Superior/inferior screws 0 to +30°, ±15° AP'), M(9.5, 'aeqRev', MF)) },
  centralScrew: { d: E(6.5, 'Screw diameter not found'), lengths: [20, 25, 30, 35, 40, 45, 50] },
  spheres: [36, 42].flatMap((d) => [sphere(`${d}`, `Ø${d}`, P(d, 'aeqRev'), E(0, 'Grammont-style medialised design'), noEcc('aeqRev'), cover0()), sphere(`${d}l`, `Ø${d} lateralised +4`, P(d, 'gudid'), E(4, 'Medialised design + the published 4 mm'), noEcc('gudid'), cover0(), P(4, 'gudid')), sphere(`${d}e`, `Ø${d} eccentric 2`, P(d, 'gudid'), E(0, 'Grammont-style medialised design'), P(2, 'gudid'), cover0())]),
  defaults: { baseplate: '29', sphere: '36' },
  note: 'Screw lengths estimated.',
};

// DePuy Delta Xtend: the back is gently convex, so the plate is 9 mm thick at the peg and 6.9 mm at the rim
const xPlate = (id, label, o = {}) => plate(id, label, {
  d: P(27, 'xtendST'), t: M(9, 'xtendST', `${MF} (section): 9 mm at the peg, 6.9 mm at the rim`), ...(o.wedge || o.lat ? {} : { back: 'convex', backR: M(44, 'xtendST', 'From the 2.1 mm difference between centre and rim') }), ...o,
  post: o.post || post('peg', E(8.1, '7.5 mm drill + press fit', 'xtendST'), [P(13.5, 'xtendST'), E(23.5, 'Label +10 mm, read as added to the 13.5 mm peg', 'gudid'), E(28.5, 'Label +15 mm, read as added to the 13.5 mm peg', 'gudid')]),
});
const gXtend = {
  key: 'delta-xtend', name: 'Delta Xtend metaglene', maker: 'DePuy Synthes',
  baseplates: [
    xPlate('std', 'Metaglene (peg)'),
    xPlate('cs', 'Central screw metaglene', { post: post('screw', P(6, 'gudid'), [15, 20, 25, 30, 35, 40, 45, 50].map((l) => P(l, 'gudid'))) }),
    xPlate('lat2', 'Central screw metaglene +2', { lat: P(2, 'gudid'), post: post('screw', P(6, 'gudid'), [15, 20, 25, 30, 35, 40, 45, 50].map((l) => P(l, 'gudid'))) }),
    xPlate('lat4', 'Central screw metaglene +4', { lat: P(4, 'gudid'), post: post('screw', P(6, 'gudid'), [15, 20, 25, 30, 35, 40, 45, 50].map((l) => P(l, 'gudid'))) }),
    xPlate('half', 'Half-wedge metaglene', { wedge: wedge('half', E(15, 'GUDID lists a half wedge without the angle')) }),
    xPlate('full', 'Full-wedge metaglene', { wedge: wedge('full', E(10, 'GUDID lists a full wedge without the angle')) }),
  ],
  screws: { ...screws(4, P(4.5, 'xtendST'), [18, 24, 30, 36, 42, 48], P(10, 'xtendST', '±10° polyaxial locking screws, best about 17° apart from the peg'), M(8.7, 'xtendST', MF)), holes: cross4(8.7, 0, { S: { lock: 27 }, I: { lock: 27 }, A: { x: 0, y: 8 }, P: { x: 0, y: -8 } }) },
  centralScrew: { d: P(6, 'gudid'), lengths: [15, 20, 25, 30, 35, 40, 45, 50] },
  spheres: [38, 42].flatMap((d) => { const cv = () => E(-7, 'Slightly less than a hemisphere, as pictured'); return [
    sphere(`${d}`, `Ø${d} standard`, P(d, 'xtend'), E(0, 'Grammont-style: centre on the bone face'), noEcc('gudid'), cv()),
    sphere(`${d}e`, `Ø${d} eccentric`, P(d, 'xtend'), E(0, 'Grammont-style'), E(2, 'Delta Xtend eccentric offset value not found'), cv()),
    ...[2, 4, 6, 8].flatMap((p) => [
      sphere(`${d}p${p}`, `Ø${d} +${p}`, P(d, 'gudid'), E(p, 'Centre moved by the published lateralisation label'), noEcc('gudid'), cover0(), P(p, 'gudid')),
      sphere(`${d}p${p}e`, `Ø${d} +${p} eccentric`, P(d, 'gudid'), E(p, 'Centre moved by the published lateralisation label'), E(2, 'Eccentric offset value not found'), cover0(), P(p, 'gudid')),
    ]),
  ]; }),
  defaults: { baseplate: 'std', sphere: '38' },
  note: 'Metaglene screws: locking 24-48 mm, non-locking 18-42 mm; the superior and inferior screws must be locking.',
};

// Lima SMR: a truncated oval with two screws, not a disc
const smrLat = { 'S-R': [5.1, 7.1, 9.1], STD: [5.4, 7.4, 9.4] };
const smrPeg = (sr) => post('peg', P(sr ? 12 : 13.7, 'smrTT'), (sr ? [12.4, 19.2, 26.2, 31.2] : [16.5, 22, 29, 34]).map((l) => P(l, 'smrTT')));
const smrHoles = (r) => [{ id: 'S', x: r, y: 0 }, { id: 'I', x: -r, y: 0 }];
const gSmr = {
  key: 'smr', name: 'SMR Reverse glenoid', maker: 'LimaCorporate',
  baseplates: [['sr', 'Small-R', 22, 28, true], ['s', 'Small', 22, 28, false], ['std', 'Standard', 25, 32, false]].map(([id, label, w, h, sr]) => ({ ...plate(id, `Metal-back ${label}`, { w: P(w, 'smrTT'), h: P(h, 'smrTT'), t: M(4, 'smrTT', `${MF}; the back is domed behind the centre`), post: smrPeg(sr) }), shape: 'truncated', sup: h, holes: smrHoles(h > 30 ? 9.6 : 9) }))
    .concat([{ ...plate('l', 'Metal-back Large', { w: E(28, 'Graded from Small and Standard; the Large size was not found'), h: E(36, 'Graded from Small and Standard; the Large size was not found'), t: M(4, 'smrTT', MF), post: smrPeg(false) }), shape: 'truncated', sup: 36, holes: smrHoles(10.6) }]).map((x) => (x.id === 'sr' || x.id === 'l' ? { ...x, family: x.id } : x))
    .concat([[7, 7.95, [17.1, 24.1, 29.1]], [10, 9.1, [16.1, 23.1, 28.1]], [15, 11, [14.1, 21.1, 26.1]], [19, 12.6, [12.5, 19.5, 24.5]]].flatMap(([deg, A, pegs]) => [false, true].map((x) => ({ ...plate(`w${deg}${x ? 'x' : ''}`, `Augmented 360 Ø27, ${deg}°${x ? ' X' : ''}`, {
      d: P(27, 'gudid'), t: P(2.7, 'smr360', 'Thin edge'), back: 'convex', backR: M(27.1, 'smr360', `The domed back reaches ${A} mm`), wedge: { ...wedge('full', P(deg, 'smr360')), at: x ? 45 : 0 }, post: post('peg', P(12, 'smr360'), pegs.map((l) => (deg === 10 ? E(l, 'Between the 7° and 15° plates') : P(l, 'smr360')))),
    }), backSag: 3.6, family: 'sr360', raise: M(-1.3, 'smr360', 'Its face lies lower than on the 4 mm standard plate'), special: x, holes: cross4(8), dome: true }))))
    .concat([[2, 3.9, [17.6, 24.6, 29.6]], [4, 5.9, [15.6, 22.6, 27.6]]].map(([l, t, pegs]) => ({ ...plate(`p${l}`, `Augmented 360 Ø27, flat +${l}`, {
      d: P(27, 'gudid'), t: M(t, 'smr360', `${t + 3.6} mm with its domed back (published)`), back: 'convex', backR: M(27.1, 'smr360', MF), post: post('peg', P(12, 'smr360'), pegs.map((v) => P(v, 'smr360'))),
    }), backSag: 3.6, family: 'sr360', raise: M(round(t - 4), 'smr360', 'Height of its face against the 4 mm standard plate'), special: true, holes: cross4(8), dome: true }))),
  screws: screws(2, P(6.5, 'smr'), [20, 25, 30, 35, 40], P(15, 'smr', '±15° range'), M(9, 'smrTT', `${MF}; at 12 and 6 o'clock`)),
  centralScrew: null,
  spheres: [
    ...[['', 'S-R', 'Small-R connector'], ['s', 'STD', 'Small/Std connector']].flatMap(([suf, key, lbl]) =>
      [0, 1, 2, 3, 4, 5].map((p) => ({ ...sphere(`36${suf}${p ? '-l' + p : ''}`, `Ø36 ${lbl}${p ? ` +${p}` : ''}`, P(36, 'gudid'),
        P(round(smrLat[key][0] + p), 'smr', 'Centre of rotation from the glenoid surface, connector table'), noEcc('smr'), cover0(), p ? P(p, 'smr') : null), fits: suf ? 'std' : p ? 'sr' : ['sr', 'sr360'] }))),
    ...[40].flatMap((d) => [['', 5.4, ['std']], ['r', 5.1, ['sr', 'sr360']]].map(([suf, c, f]) => ({ ...sphere(`${d}${suf}`, `Ø${d} metal${suf ? ', Small-R connector' : ''}`, P(d, 'gudid'), E(c, 'As the 36 mm sphere on the same connector'), noEcc('gudid'), cover0()), fits: f }))),
    { ...sphere('36e', 'Ø36 eccentric', P(36, 'gudid'), P(5.4, 'smr', 'Small/Std connector'), E(4, 'Secondary source: 4 mm offset from the metal-back axis'), cover0()), fits: ['std', 'sr'] },
    // Reverse HP: the Large metal back takes the 44 only; 4 mm connectors not with the 44; the Augmented 360 plates take the neutral connector only
    ...[[0, 5.9], [2, 7.9], [4, 9.9]].map(([p, c]) => ({ poly: true, fits: p ? ['std', 'sr'] : ['std', 'sr', 'sr360'], ...sphere(`40hp${p ? '-l' + p : ''}`, `Ø40 Reverse HP${p ? ` +${p}` : ''}`, P(40, 'gudid'), P(c, 'smr', 'Small/Std connector'), noEcc('smr'), cover0(), p ? P(p, 'smr') : null) })),
    ...[[0, 5.4], [2, 7.4]].map(([p, c]) => ({ poly: true, fits: p ? ['std', 'sr', 'l'] : ['std', 'sr', 'l', 'sr360'], ...sphere(`44hp${p ? '-l' + p : ''}`, `Ø44 Reverse HP${p ? ` +${p}` : ''}`, P(44, 'gudid'), P(c, 'smr', 'Small/Std connector'), noEcc('smr'), cover0(), p ? P(p, 'smr') : null) })),
  ],
  defaults: { baseplate: 'std', sphere: '36s' },
  note: 'Automatic plans start with the metal 36; a larger ball is the polyethylene Reverse HP 40 or 44 with its metal liner. The Large metal back takes the 44 only. The round Augmented 360 plates take the Small-R peg and the neutral Small-R connector only; put the thick side where the bone is worn most.',
};

// Zimmer Biomet Comprehensive: flat porous plate, central boss around the 6.5 mm screw
const gComp = {
  key: 'comprehensive', name: 'Comprehensive Versa-Dial glenoid', maker: 'Zimmer Biomet',
  baseplates: [[25, 'Mini', 8.6, 10.3, 9.7], [28, 'Standard', 9.8, 11.3, 12.5]].map(([d, l, r, bd, bl]) => ({ ...plate(`${d}`, `${l} Ø${d}`, {
    d: P(d, 'compBr'), t: M(4.5, 'compJP', MF),
    post: post('screw', P(6.5, 'compST', '6.5 mm central compression screw'), [20, 25, 30, 35, 40, 45, 50].map((x) => P(x, 'compST'))),
  }), boss: { d: M(bd, 'compJP', MF), l: M(bl, 'compJP', MF) }, holes: cross4(r) })).concat([['aug-sm', 'small', 10, 3, -4.5], ['aug-md', 'medium', 20, 5, -1.2], ['aug-lg', 'large', 30, 7, 0.4]].map(([id, l, deg, mm, from]) => ({ ...plate(id, `Ø25 ${l}, ${mm} mm ${deg}°`, {
    d: P(25, 'compAug'), t: M(4.5, 'compJP', 'As the mini baseplate'), wedge: { ...wedge('half', P(deg, 'compAug')), from: M(from, 'compAug', `The ramp starts here to reach the published ${mm} mm at the rim`) },
    post: post('screw', P(6.5, 'compST', '6.5 mm central compression screw'), [20, 25, 30, 35, 40, 45, 50].map((x) => P(x, 'compST'))),
  }), boss: { d: M(10.3, 'compJP', MF), l: M(9.7, 'compJP', MF) }, holes: cross4(8.6) }))),
  screws: { ...screws(4, P(4.75, 'compST'), [15, 20, 25, 30, 35, 40, 45], P(12, 'compST', 'Non-locking cone 12°; locking screws are fixed at 5° away from the centre'), M(9.8, 'compJP', MF)), kinds: [kind('lock', 'Locking 4.75 mm', P(4.75, 'compST'), P(0, 'compST'), { away: P(5, 'compST', 'Fixed 5° away from the central screw') }), kind('free', 'Non-locking 4.75 mm', P(4.75, 'compST'), P(12, 'compST'))] },
  centralScrew: { d: P(6.5, 'compST'), lengths: [20, 25, 30, 35, 40, 45, 50] },
  spheres: [32, 36, 40, 41].flatMap((d) => [0, 3, 6].map((p) =>
    sphere(`${d}${p ? '-' + p : ''}`, `Ø${d}${p ? ` +${p}` : ' standard'}`, P(d, d === 40 ? 'compBr' : d === 32 ? 'identST' : 'compST'),
      P(4.5 + p, 'identST', '4.5, 7.5 or 10.5 mm from the reamed bone'),
      d === 36 && !p ? E(2.5, 'Dial offset 1.5-3.5 mm (published range), mid value') : E(2.5, 'Versa-Dial offset adjustable 0.5-4.5 mm (published), mid value'),
      cover0(), p ? P(p, 'compBr') : null))),
  defaults: { baseplate: '25', sphere: '36' },
  note: '10° inferior tilt is built into the glenoid sizer. Versa-Dial eccentricity can point in any direction. Ø36 and Ø40 go with the 40 mm tray, Ø36 and Ø41 with the 44 mm tray, Ø32 with the small Identity tray.',
};

// Exactech Equinoxe: oval plate, six holes, cage above the centre, curved back
const eqHoles = [{ id: 'S', x: 11.8, y: 0 }, { id: 'SA', x: 6.8, y: 7.2 }, { id: 'SP', x: 6.8, y: -7.2 }, { id: 'IA', x: -1.9, y: 7.2 }, { id: 'IP', x: -1.9, y: -7.2 }, { id: 'I', x: -6.3, y: 0, seat: 8.3 }];
const eqBase = { back: 'curved', backR: M(47, 'exac', MF), sup: 33.8, backSag: 2.6 };
const eqPlate = (id, label, o = {}) => ({ ...plate(id, label, {
  w: P(25.4, 'exac', 'Drawing on the specification page'), h: P(33.8, 'exac'), t: M(5.5, 'exac', 'From the dimensioned side view: about 8 mm at the cage, 6 mm above and 3.4 mm below'), ...o,
  post: { ...post('peg', P(8.1, 'exac', 'Cage, tapering to 7.5 mm'), [P(o.cage || 16.6, 'eqAug')]), at: [4.1, 0] },
}), ...eqBase, shape: 'stadium', backAt: [4.1, 0] });
// Small Reverse: pear-shaped, wide below, four holes. Central Screw Baseplate: the same outline with a 6.5 mm screw through a short cage.
const eqPear = [[14.8, 1.9], [14.2, 3.4], [13.3, 5.4], [11.8, 7.3], [10.3, 8.5], [8.8, 9.4], [5.9, 10.4], [2.9, 11.1], [0, 11.7], [-2.9, 11.95], [-5.9, 11.6], [-8.9, 10.4], [-10.3, 9.4], [-11.8, 7.9], [-13.3, 5.8], [-14.2, 3.4], [-14.8, 0.7]];
const eqSmall = (id, label, csb, o = {}) => ({ ...plate(id, label, {
  w: P(23.9, 'eqSmall'), h: P(29.5, 'eqSmall'), t: M(5.2, 'eqCsb', 'Central screw plate: 15.9 mm overall less the 8.3 mm cage is 7.6 mm at the middle'), ...o,
  post: { ...(csb ? post('peg+screw', P(9.7, 'eqCsb', 'Short windowed cage'), [P(8.3, 'eqCsb')]) : post('peg', P(8.1, 'exac', 'Cage, as on the standard plate'), [o.cage ? E(23.1, 'Extended cage: 10 mm longer, as on the standard plate') : P(13.1, 'eqSmall')])), at: [1.5, 0] },
}), ...eqBase, sup: 29.5, backSag: 2.4, backAt: [1.5, 0], outline: eqPear, family: 'small', from: 8.3,
  holes: csb ? [{ id: 'S', x: 9.5, y: 0 }, { id: 'A', x: -5.1, y: 6.4 }, { id: 'P', x: -5.1, y: -6.4 }, { id: 'I', x: -9.5, y: 0 }] : [{ id: 'S', x: 9.2, y: 0 }, { id: 'A', x: -2.9, y: 6 }, { id: 'P', x: -2.9, y: -6 }, { id: 'I', x: -9.4, y: 0 }] });
const eqAug = (src) => ({ sup: { ...wedge('full', P(10, src)), dir: 0 }, post: { ...wedge('full', P(8, src, 'Made for left and right; the side of the scan is used')), dir: -90 }, both: { ...wedge('full', P(12.7, src, '10° superior and 8° posterior together'), src), dir: -39 } });
const gEq = {
  key: 'equinoxe', name: 'Equinoxe glenoid plate', maker: 'Exactech / Advita',
  baseplates: [
    eqPlate('std', 'Standard 25 × 34'), eqPlate('ext', 'Standard, extended cage', { cage: 26.6, special: true }),
    eqPlate('sup10', 'Standard, 10° superior', { wedge: eqAug('eqAug').sup }), eqPlate('post8', 'Standard, 8° posterior', { wedge: eqAug('eqAug').post }), eqPlate('combo', 'Standard, 10° sup. + 8° post.', { wedge: eqAug('eqAug').both, cage: 21.5 }),
    eqSmall('sm', 'Small 24 × 29.5', false), eqSmall('smx', 'Small, extended cage', false, { cage: true, special: true }),
    eqSmall('sm-sup10', 'Small, 10° superior', false, { wedge: eqAug('eqCsb').sup }), eqSmall('sm-post8', 'Small, 8° posterior', false, { wedge: eqAug('eqCsb').post }), eqSmall('sm-combo', 'Small, 10° sup. + 8° post.', false, { wedge: eqAug('eqCsb').both }),
    eqSmall('csb', 'Central screw, small', true, { special: true }), eqSmall('csb-sup10', 'Central screw, 10° superior', true, { wedge: eqAug('eqCsb').sup, special: true }), eqSmall('csb-post8', 'Central screw, 8° posterior', true, { wedge: eqAug('eqCsb').post, special: true }), eqSmall('csb-combo', 'Central screw, 10° sup. + 8° post.', true, { wedge: eqAug('eqCsb').both, special: true }),
  ],
  screws: { ...screws(6, P(4.5, 'exac'), [18, 22, 26, 30, 34, 38, 42, 46], P(15, 'exac', '30° of total variability'), M(7.7, 'exac', MF)), holes: eqHoles },
  centralScrew: { d: P(6.5, 'eqCsb'), lengths: [30, 35, 40, 45, 50, 55, 60] },
  spheres: [ // published from the base of the cage: 4.1 mm, 8.2 mm lateralised; the base lies 2.6 mm (small 2.4 mm) deeper than the rim of the plate
    ...[38, 42, 46].map((d) => ({ ...sphere(`${d}`, `Ø${d}`, P(d, 'gudid'), P(1.5, 'eqAug', '4.1 mm lateral to the base of the cage'), noEcc(), P(past(d, 3.2), 'exac', `Thickness ${d / 2 + 4.1} mm`)), drop: P(0.3, 'eqAug', '4.4 mm below the cage') })),
    ...[[38, -0.4, 3.7], [42, -1.8, 2.3]].map(([d, o, t]) => ({ ...sphere(`${d}l`, `Ø${d} lateralised +4`, P(d, 'gudid'), P(5.6, 'eqAug', '8.2 mm lateral to the base of the cage'), noEcc(), P(past(d, 4.6), 'eqAug'), P(4, 'eqAug')), drop: P(o, 'eqAug', `${t} mm below the cage`) })),
    ...[36, 40].flatMap((d) => [0, 4].map((l) => ({ ...sphere(`${d}${l ? 'l' : ''}`, `Ø${d}${l ? ' lateralised +4' : ''} (small plate)`, P(d, 'gudid'), d === 40 ? P(l - 0.4, 'eqSmall', '40 mm sphere 22 mm thick') : E(l - 0.4, 'As the 40 mm sphere'), noEcc(), E(past(d, 1.5 + l * 0.6), 'As the standard spheres'), l ? P(4, 'eqSmall') : null), fits: 'small' }))),
  ].map((x) => (x.fits ? x : { ...x, fits: 'std' })),
  defaults: { baseplate: 'std', sphere: '38' },
  note: 'Standard plate: six holes, four screws are usually enough; spheres 38, 42 and 46. Small plate: four holes; spheres 36 and 40.',
};

// Zimmer Trabecular Metal Reverse
const gTm = {
  key: 'tm-reverse', name: 'Trabecular Metal Reverse glenoid', maker: 'Zimmer Biomet',
  baseplates: [{ ...plate('28', 'Ø28 TM base', { d: P(28, 'tmr'), t: M(12.5, 'tmr', `${MF}: 2.5 mm porous pad, 2 mm flange and an 8 mm taper boss inside the sphere`), post: post('peg', E(7.5, '7.5 mm drill used', 'tmr'), [P(15, 'tmr')]) }), seat: 4.6, rim: 4.5, holes: [{ id: 'S', x: 6, y: 0 }, { id: 'I', x: -6, y: 0 }] },
    { ...plate('plus', 'TMR+ Ø26 base', { d: P(26, 'tmrST'), t: M(4.5, 'tmrPlus', 'Pad and flange as on the older base plate'), post: post('peg', E(7.5, 'As the older base plate'), [15, 20, 25, 30].map((l) => P(l, 'gudid'))) }), family: 'plus', holes: [{ id: 'S', x: 8.4, y: 0, lock: 8 }, { id: 'I', x: -8.4, y: 0, lock: 8 }] }],
  screws: screws(2, P(4.5, 'tmr'), [18, 24, 30, 36, 42, 48], P(15, 'tmr', '30° arc'), E(6, 'Inside the taper boss, as pictured')),
  centralScrew: null,
  spheres: [...[36, 40].map((d) => ({ ...sphere(`${d}`, `Ø${d}`, P(d, 'tmr'), E(2.5, N.cor), noEcc(), cover0()), fits: 'std' })),
    ...[36, 40].flatMap((d) => [0, 3, 5].flatMap((l) => [0, d === 36 ? 2 : 2.5].map((e) => ({ ...sphere(`p${d}${l ? '-' + l : ''}${e ? 'e' : ''}`, `TMR+ Ø${d} +${l}${e ? ` eccentric ${e}` : ''}`, P(d, 'tmrPlus'), P(4.8 + l, 'identST', 'From the reamed bone'), e ? P(e, 'tmrPlus') : noEcc('tmrPlus'), cover0(), l ? P(l, 'tmrPlus') : null), fits: 'plus' }))))],
  defaults: { baseplate: '28', sphere: '36' },
  note: 'Screws 18-48 mm (published range, 6 mm step assumed).',
};

// DJO RSP / AltiVate
const gRsp = {
  key: 'rsp', name: 'RSP / AltiVate glenoid', maker: 'DJO / Enovis',
  baseplates: [
    ...[['26', 'Ø26 one piece with its 6.5 mm screw', 26, false, 0, 6.5], ['30', 'Ø30 one piece (P2 coating)', 30, false, 0, 6.5], ['m65', 'Modular, 6.5 mm central screw', 26, true, 0, 6.5], ['m65w', 'Modular 15° wedge, 6.5 mm central screw', 26, true, 15, 6.5], ['m80', 'Modular revision, 8.0 mm central screw', 26, true, 0, 8], ['m80w', 'Modular revision 15° wedge, 8.0 mm central screw', 26, true, 15, 8]].map(([id, l, d, mod, w, cd]) => ({ ...plate(id, l, {
      d: mod ? E(26, 'Modular plate taken as large as the one-piece plate') : P(d, d === 30 ? 'gudid' : 'baseplates'), t: M(3.5, 'rsp', MF), back: 'convex', backR: E(60, 'Slightly convex back; radius not published'),
      post: post('screw', P(cd, 'gudid'), [P(30, 'baseplates'), P(40, 'gudid', 'AltiVate modular central screw')]), ...(w ? { wedge: wedge('full', P(w, 'gudid', 'Published as a 15° wedge; drawn as a full wedge')) } : {}),
    }), centralD: P(cd, 'gudid'), special: d === 30 || mod, holes: crossX(d === 30 ? 11 : 9) })),
  ],
  screws: { ...screws(4, P(5, 'baseplates'), [14, 18, 22, 26, 30, 34, 38], P(12, 'rsp', 'Non-locking 3.5 mm screws up to 12°; the 5 mm locking screws are straight'), M(9, 'rsp', `${MF}; in a square, at half past one, four, seven and ten`)), holes: crossX(9), kinds: [kind('lock', 'Locking 5.0 mm', P(5, 'baseplates'), P(0, 'rsp'), { away: P(0, 'rsp', 'Straight: parallel to the central screw') }), kind('free', 'Non-locking 3.5 mm', P(3.5, 'rsp'), P(12, 'rsp', 'Up to 12°'))] },
  centralScrew: { d: P(6.5, 'gudid'), lengths: [30, 40] },
  spheres: [
    ['32', 32, 'N', 10, 0], ['32-4', 32, '-4', 6, -4], ['32-6', 32, '-6', 4, -6],
    ['36', 36, 'N', 6, 0], ['36-4', 36, '-4', 2, -4], ['36+4', 36, '+4', 10, 4],
    ['40', 40, 'N', 4, 0], ['40-4', 40, '-4', 0, -4], ['40+4', 40, '+4', 8, 4], ['44', 44, '+8', 8, 8],
  ].map(([id, d, lbl, c, p]) => sphere(id, `Ø${d} ${lbl}`, P(d, 'gudid'), p <= 0 && p > -5 ? P(c, d === 40 && p ? 'rspKey' : 'rspCorr', 'Offset of the centre from the glenoid') : E(c, d === 44 ? 'Sold as +8 only; read from the label, the centre itself is not published' : 'Follows from the label and the published neutral size'), noEcc(), M(past(d, Math.max(0.1, c)), 'rspPat', 'The ball goes on past its middle down to the plate'), p ? P(p, 'gudid') : null)),
  defaults: { baseplate: '26', sphere: '32' },
  note: 'Lateralised centre-of-rotation design. 32 -6 and ±4 variants are AltiVate/RSP catalogue items.',
};

// Mathys Affinis Inverse: disc with a superior tab, two pegs, one locking and two lag screws
const affLag = { d: P(4.5, 'affinisST'), lengths: [18, 22, 26, 30, 34, 38], lock: 5 };
const gAff = {
  key: 'affinis', name: 'Affinis Inverse glenoid', maker: 'Mathys',
  baseplates: [{ ...plate('std', 'Two-peg metaglene', {
    d: P(28, 'affinisST', 'Reamer size; with the superior tab about 31 mm high'), t: E(7, 'Judged from the pictures', 'affinisST'),
    post: { ...post('peg', E(6, 'Judged from the pictures', 'affinisST'), [M(12, 'affinisST', MF)]), at: [[6.5, 0], [-6.5, 0]] },
  }), holes: [{ id: 'S', x: 13, y: 0 }, { id: 'A', x: 0, y: 8.4, ...affLag }, { id: 'P', x: 0, y: -8.4, ...affLag }] }],
  screws: screws(3, P(4, 'affinisST', 'Superior locking screw; the two lag screws are 4.5 mm'), [24, 30, 36, 42, 48], P(15, 'affinisST', 'Locking screw; lag screws ±5°'), M(8.4, 'affinisST', MF)),
  centralScrew: null,
  spheres: [36, 39, 42].map((d) => sphere(`${d}`, `Ø${d} PE`, P(d, 'affinis'), E(0, 'Grammont-style'), noEcc(), cover0())),
  defaults: { baseplate: 'std', sphere: '39' },
  note: 'Inverted bearing: polyethylene glenosphere, metal or ceramic humeral inlay. No inferior screw.',
};

// Arthrex Univers Revers, Modular Glenoid System
const urPost = (l) => post('peg', P(9, 'reversMGS', '9.9 to 9.5 mm at its base; as a porous post or a hybrid screw'), l.map((x) => P(x, 'reversMGS')));
const gUr = {
  key: 'univers', name: 'Univers Revers Modular Glenoid', maker: 'Arthrex',
  baseplates: [
    ...[false, true].flatMap((x) => [24, 28].flatMap((d) => [0, 2, 4].map((l) => ({ ...plate(`${d}${l ? '-' + l : ''}${x ? 'x' : ''}`, `Ø${d}${l ? ` +${l}` : ''}${x ? ', X screws' : ''}`, {
      d: P(d, 'reversMGS'), t: P(8, 'reversMGS', 'Height of the drum; 10 and 12 mm for +2 and +4'), lat: l ? P(l, 'reversMGS') : undefined, post: urPost([15, 20, 25, 30, 35]),
    }), holes: x ? crossX(d === 24 ? 8.4 : 9.8) : cross4(d === 24 ? 8.4 : 9.8), family: `g${d}`, special: x })))),
    ...[['full', 10, 0], ['full', 20, 0], ['half', 15, 0], ['half', 25, 0], ['half', 35, 0]].flatMap(([type, deg, from]) => [0, 2].flatMap((l) => [false, true].map((x) => ({ ...plate(`${type[0]}${deg}${l ? '-2' : ''}${x ? 'x' : ''}`, `Ø24 ${deg}°${l ? ' +2' : ''}${x ? ', X screws' : ''}`, {
      d: P(24, 'reversAug'), t: P(8, 'reversAug'), lat: l ? P(2, 'reversAug') : undefined, wedge: { ...wedge(type, P(deg, 'reversAug', `+${{ 10: 4.2, 20: 8.7, 15: 3.2, 25: 5.6, 35: 8.4 }[deg]} mm at the thick edge`)), at: x ? 45 : 0, from }, post: urPost([20, 25, 30, 35, 40]),
    }), holes: cross4(8.8), family: 'g24', special: x })))),
  ],
  screws: screws(4, P(5.5, 'reversMGS', 'Locking 5.5 mm; non-locking 4.5 mm'), [16, 20, 24, 28, 32, 36, 40, 44, 48], P(10, 'reversMGS', 'Locking 10° (6 to 9° on lateralised plates); non-locking 12 to 20°'), P(8.4, 'reversMGS', '16.8 mm between holes on the 24, 19.6 mm on the 28')),
  centralScrew: null,
  spheres: [33, 36, 39, 42, 45].flatMap((d) => { const cv = () => E(past(d, -1.7), 'Cap 1.7 mm lower than a hemisphere, measured on the Universal Glenoid sphere drawing'); return [
    sphere(`${d}`, `Ø${d} +0`, P(d, 'revers'), E(2, N.cor), noEcc(), cv()),
    sphere(`${d}l4`, `Ø${d} +4`, P(d, 'revers'), E(6, 'Assumed base 2 mm + published 4'), noEcc(), cover0(), P(4, 'revers')),
    ...(d > 33 ? [sphere(`${d}e`, `Ø${d} 2.5 inferior`, P(d, 'revers'), E(2, N.cor), P(2.5, 'revers'), cv())] : []),
  ].map((x) => (d === 33 && !/l4/.test(x.id) || /^36e/.test(x.id) ? { ...x, fits: 'g24' } : x)); }),
  defaults: { baseplate: '24', sphere: '36' },
  note: 'Augmented plates come with the screws in a cross or in an X against the wedge. Ø33 spheres fit the Ø24 plate only, except the +4 one; the inferior Ø36 sphere fits the Ø24 plate only. The pear-shaped Universal Glenoid is a different part and is not listed.',
};

// Medacta: two screws on the 22 and 24.5, four on the 27
const gMed = {
  key: 'medacta', name: 'Medacta reverse glenoid', maker: 'Medacta',
  baseplates: [[22, 7], [24.5, 8], [27, 9]].map(([d, r]) => ({ ...plate(`${d}`, `Ø${d}`, { d: P(d, 'medSpec'), t: P({ 22: 5.6, 24.5: 6.1, 27: 6.6 }[d], 'medSpec'), back: 'convex', backR: P(33, 'medSpec'), post: post('peg', P(8, 'medSpec'), [15, 25, 35].map((x) => P(x, 'medacta'))) }), holes: d === 27 ? cross4(r) : [{ id: 'S', x: r, y: 0 }, { id: 'I', x: -r, y: 0 }], family: `f${d}` })).concat([[24.5, 25], [24.5, 30], [27, 30], [27, 35]].map(([d, l]) => ({ ...plate(`t${d}-${l}`, `Threaded peg Ø${d} × ${l}`, { d: P(d, 'medSpec'), t: P(d === 27 ? 6.6 : 6.1, 'medSpec'), back: 'convex', backR: P(33, 'medSpec'), post: post('peg', P(10.4, 'medSpec', 'Coarse thread, core 7.4 mm'), [P(l, 'medThread')]) }), holes: cross4(d === 27 ? 9 : 8.2), family: `f${d}`, special: true, threaded: true }))).concat([24.5, 27].flatMap((d) => [10, 15, 20].map((w) => ({ ...plate(`w${d}-${w}`, `${w}° full wedge Ø${d}`, { d: P(d, 'medWedge'), t: E(d === 27 ? 6.6 : 6.1, 'Thin side as thick as the flat plate'), wedge: wedge('full', P(w, 'medWedge')), post: post('peg+screw', P(8, 'medSpec', 'As the pegged plate'), [P(20, 'medWedge'), P(30, 'medWedge')]) }), holes: cross4(d === 27 ? 9 : 8.2), family: `f${d}` })))),
  screws: screws(4, P(4.5, 'medThread'), [14, 18, 22, 26, 30, 34, 38, 42, 46, 50], P(15, 'medacta'), M(9, 'medacta', `${MF}, 27 mm plate`)),
  centralScrew: { d: E(4.5, 'Not published; drawn as thick as the other screws'), lengths: [35, 40, 45, 50, 55, 60], optional: true, note: 'Through the full wedge plate only. Lengths after the taps on the FDA device list' },
  spheres: [32, 36, 39, 42].map((d) => sphere(`${d}`, `Ø${d}`, P(d, 'medSpec'), P(4, 'medSpec', 'Centre of rotation to bone'), P(2, 'medSpec', 'Built into every sphere'), cover0())).concat([32, 36, 39, 42].map((d) => sphere(`${d}l`, `Ø${d} lateralised +5`, P(d, 'medThread'), P(9, 'medThread', '5 mm more than the standard sphere'), P(2, 'medSpec', 'Built into every sphere'), cover0(), P(5, 'medThread')))).map((x) => ({ ...x, fits: { 32: ['f22', 'f24.5'], 36: ['f22', 'f24.5', 'f27'] }[x.d.v] || ['f24.5', 'f27'] })),
  defaults: { baseplate: '24.5', sphere: '36' },
  note: 'Published combinations: 22 with 32 and 36; 24.5 with all; 27 with 36, 39 and 42.',
};

// Lima PRIMA: short porous stem with a cup on four struts, metal tray in the cup, insert on the tray. Baseplate: a round drum with a sloping edge and four lugs that stand up between the
// screw holes; the sphere's connector goes into its open middle. A: height of the wall at the thin side (published); the floor lies 1.1 mm above it, the lugs 4.4 mm above the floor (drawing).
const primaPlate = (d, deg, x, mod) => { const A = d === 25 ? 3.1 : { 0: 3.4, 10: 3.0, 15: 2.8, 20: 2.5 }[deg], full = { 0: 5, 10: 7.7, 15: 9, 20: 10.2 }[deg], src = mod && (d === 25 && deg < 15 || d === 28 && x) || !mod && deg > 10 ? 'gudid' : 'primaTT'; return { ...plate(`${d}${mod ? 'm' : 's'}${deg || ''}${x ? 'x' : ''}`, `Ø${d}${deg ? ` ${deg}°${x ? ' X screws' : ''}` : ''}, ${mod ? 'modular peg' : 'one piece'}`, {
  d: P(d, src), t: M(round(A + 1.1), 'primaTT', `Published wall of ${A} mm and the sloping edge above it on the drawing`), back: 'convex', backR: M(d * d / 20 + 1.25, 'primaTT', 'Dome of about 2.5 mm on the drawing'), ...(deg ? { wedge: { ...wedge('full', P(deg, src)), at: x ? 45 : 0 } } : {}),
  post: mod ? { ...post('peg+screw', P(11, 'primaTT', 'Trabecular Titanium peg'), [12, 17, 25, 30].map((l) => P(l, 'primaTT'))), screwMax: 17 } : post('peg+screw', P(8.9, 'primaTT'), [P(9.9, 'primaTT')]),
}), backSag: 2.5, lug: 4.4, ...(deg ? { raise: M(round(full - 5 - (d / 2) * Math.tan((deg * Math.PI) / 180)), 'primaTT', `Brings the centre of rotation to the published ${full} mm from the glenoid face`) } : {}), holes: cross4(d === 25 ? 7.4 : 8.3), family: deg >= 15 ? 'w15' : deg ? 'w10' : 'w0', special: x, dome: true }; };
const primaFits = (c) => ({ 5: ['w0', 'w10', 'w15'], 7: ['w0', 'w10'], 9: ['w0'] }[c]);
const gPrima = {
  key: 'prima', name: 'PRIMA TT glenoid', maker: 'Lima / Enovis',
  baseplates: [primaPlate(25, 0, false, true), primaPlate(28, 0, false, true), primaPlate(25, 0, false, false), primaPlate(25, 10, false, false), ...[[25, 10], [25, 15], [25, 20], [28, 10], [28, 15], [28, 20]].map(([d, w]) => primaPlate(d, w, false, true)), ...[[25, 15], [25, 20], [28, 15], [28, 20]].map(([d, w]) => primaPlate(d, w, true, true))],
  screws: screws(4, P(5, 'primaTT', 'Locked by separate caps'), [18, 20, 22, 24, 26, 30, 34, 38, 42, 46, 50], E(15, N.lock), M(7.4, 'primaTT', 'Four in a cross, 7.4 mm from the middle of the Ø25 plate')),
  centralScrew: { d: P(6.5, 'primaTT'), ds: [6.5, 5], lengths: [20, 25, 30, 35, 40, 45, 50], optional: true, note: 'The central screw goes through the 12 and 17 mm pegs only; 20 mm screws with the 12 mm peg only.' },
  spheres: [...[36, 40, 42].flatMap((d) => [5, 7, 9].flatMap((c) => [0, 4].map((e) => ({ ...sphere(`${d}-${c}${e ? 'e' : ''}`, `Ø${d}, ${c} mm connector${e ? ', 4 eccentric' : ''}`, P(d, 'gudid'), P(c, 'primaTT', 'Centre of rotation from the glenoid face on a flat plate'), e ? P(4, 'gudid') : noEcc('gudid'), cover0()), fits: primaFits(c) })))),
    ...[[40, 0], [44, 0], [44, 4]].flatMap(([d, e]) => [5, 7, 9].map((c) => ({ ...sphere(`v${d}-${c}${e ? 'e' : ''}`, `Ø${d} polyethylene, ${c} mm${e ? ', 4 eccentric' : ''}`, P(d, 'primaTT'), P(c, 'primaTT', 'Centre of rotation from the glenoid face on a flat plate'), e ? P(4, 'primaTT') : noEcc('primaTT'), cover0()), fits: primaFits(c), poly: true })))],
  defaults: { baseplate: '25m', sphere: '36-5' },
  note: 'Superior and inferior screws: at least 20 mm on a flat plate, 26 mm on a wedge; without a central screw also one of 18 mm or more in front or behind. Connectors: 9 mm on flat plates only, 7 mm up to a 10° wedge. Automatic plans start with the metal 36; a larger ball is the polyethylene 40 or 44 with a metal insert.',
};
export const GLENOIDS = [gIsa, gFx, gAetos, gPerform, gAeq, gXtend, gSmr, gPrima, gComp, gEq, gTm, gRsp, gAff, gUr, gMed];
for (const g of GLENOIDS) {
  g.spheres.sort((a, b) => a.d.v - b.d.v);
  for (const b of g.baseplates) if (b.lat === undefined) b.lat = E(0, 'Standard plate');
}

// ═══ HUMERI ═══════════════════════════════════════════════════════════════════════════════════════════════════
const meta = (d, depth) => ({ d, depth });
const retro = (v, src, note) => (src ? P(v, src, note) : E(v, note || 'Not found; common 20° default'));
const medial = (v, note) => E(v, note || N.medial);

const isaMeta = meta(P(36.8, 'isaCat', 'Sizes 1-6; 39.8 for sizes 7-9'), E(18, 'Metaphyseal depth not published'));
const isaTips = [
  tip('Resect the head at 132.5°; adding the reverse insert gives a 145° neck-shaft angle.', 'isaTQ'),
  tip('Set humeral version with the retroversion rod aligned to the forearm held at 90° elbow flexion.', 'isaTQ'),
  tip('The inlay polyethylene sits flush with the resection plane.', 'isaFlush'),
  tip('Metaphysis is Ø36.8 for sizes 1-6 and Ø39.8 for sizes 7-9.', 'isaCat'),
];
const isaIns = (inlay) => [['34/36', [34, 36]], ['39/42', [39, 42]]].flatMap(([mg, ds]) => ds.flatMap((d) => [2, 5, 8].map((t) =>
  insert(`${d}-${t}`, `Ø${d} insert ${t} mm`, P(d, 'isaCat'),
    inlay ? E(t + 2, 'The 2 mm insert is flush with the cut on the lateral side (published); its 12.5° wedge raises the middle of the rim about 4 mm', 'isaFlush')
      : E(t + 3.8, 'Tray and insert together shift the humerus 6.5 mm further lateral than the inlay (published), which gives this rim height', 'isaCat'),
    estJump(d), false, { plus: P(t, 'isaCat'), meta: mg }))));

const hIsaInlay = {
  key: 'isa-inlay', name: 'isa Inlay reverse', maker: 'MoveUp', type: 'inlay',
  cutDeg: P(132.5, 'isaCat'), faceDeg: [face('145', '145° (with reverse insert)', P(145, 'isaCat'))], meta: isaMeta,
  stems: [
    ...[8, 9, 10, 11, 12, 13, 14, 15, 16].map((d, i) => stem(`${i + 1}`, `Size ${i + 1} cementless Ø${d}`, P(100, 'isaCat'), P(d, 'isaCat'), 'standard', false, { prox: P(i < 6 ? 36.8 : 39.8, 'isaCat') })),
    ...[8, 10, 12, 14, 16].map((d) => stem(`c${d}`, `Cemented Ø${d}`, P(100, 'isaCat'), P(d, 'isaCat'), 'cemented', true)),
    ...[8, 10, 12, 14].map((d) => stem(`f${d}`, `Fracture Ø${d}`, P(120, 'isaCat'), P(d, 'isaCat'), 'fracture')),
    ...[165, 210].flatMap((l) => [8, 10, 12, 14, 16].map((d) => stem(`r${d}-${l}`, `Revision Ø${d} x${l}`, P(l, 'isaCat', 'Lengths 165 and 210 mm in catalogue list'), E(d, 'Revision diameters Ø8-16; step assumed', 'isaCat'), 'long'))),
  ],
  seatX: M(10.6, 'isaInPat', 'Middle of the cup to the shaft axis on the drawing'), medialOffset: medial(6.5),
  trays: noTray(),
  inserts: isaIns(true),
  spacers: [P(7, 'isaCat', 'Humeral augment'), P(13, 'isaCat', 'Humeral augment')],
  retroversion: retro(20, null, 'Technique uses a retroversion rod; value not extracted'),
  defaults: { stem: '5', tray: 'none', insert: '36-2', face: '145' },
  glenoids: ['isa'], note: 'Global lateralisation 26.3 mm (Grammont 13.1) per MoveUp catalogue.', technique: isaTips,
};
const hIsaOnlay = {
  key: 'isa-onlay', name: 'isa Onlay reverse', maker: 'MoveUp', type: 'onlay',
  cutDeg: P(132.5, 'isaCat'), faceDeg: [face('145', '145° (with reverse insert)', P(145, 'isaCat'))], meta: isaMeta,
  stems: [66, 70, 74, 78, 82, 86, 90, 94, 98].map((l, i) => stem(`${i + 1}`, `Size ${i + 1}`, i % 4 ? E(l, 'Between the published sizes', 'isaPat') : P(l, 'isaPat', 'From the tip to the level of the head centre; the cut meets the shaft axis about 15 mm higher'), i === 4 ? P(16, 'isaPat', 'Section near the tip') : M([10.6, 12, 13.3, 14.7, 16, 17.6, 19.2, 20.8, 22.4][i], 'isaPat', 'Scaled on the drawings of sizes 1, 5 and 9'), 'short', false, { lenRef: { above: round(14.2 + 0.18 * i) } })),
  seatX: M(10.3, 'isaPat', 'Middle of the cut face to the shaft axis, the same in sizes 1 and 9'), medialOffset: medial(6.2),
  trays: [7, 13].flatMap((h) => [0, 1.5, 3.5].map((e) => tray(`${h}-${e}`, `${h} mm tray ${e ? `ecc ${e}` : 'centred'}`, P(h, 'isaCat'), P(e, 'isaCat'), { d: E(39, 'As wide as the liner in the pictures') }))),
  inserts: isaIns(false),
  spacers: [],
  retroversion: retro(20, null, 'Technique uses a retroversion rod; value not extracted'),
  defaults: { stem: '5', tray: '7-0', insert: '36-2', face: '145' },
  glenoids: ['isa'], note: 'Onlay humeral lateralisation 18 mm, global 32.8 mm (catalogue).',
  technique: [
    tip('Curved short onlay stem is meant to preserve metaphyseal bone.', 'isaCat'),
    tip('Trays of 7 or 13 mm are centred or eccentric by 1.5 / 3.5 mm.', 'isaCat'),
    tip('Onlay lateralises the humerus 18 mm (Inlay 11.5 mm); choose by the lateralisation wanted.', 'isaCat'),
  ],
};

// FX cups act as the insert
const fxCups = (depth) => [32, 36, 40].flatMap((d) => [3, 6, 9].map((p) => insert(`${d}-${p}`, `Ø${d} cup +${p}`, P(d, 'fxGlen'), E(p + depth, `The one-piece cup stands on the stem face: label + the published ${depth} mm depth of the dish; 10 to 15 mm measured on figures`, 'fxGlen'), P(depth, 'fxGlen', 'Dish depth of the standard cup'), false, { plus: P(p, 'fxGlen') })));
const fxTips = [
  tip('Use the retroversion rod aligned with the forearm to obtain about 20° of humeral retroversion.', 'fxGlen'),
  tip('The humeral epiphysis/cup sets the face angle: 135° or 145°.', 'fx510k'),
  tip('A 24 mm round baseplate takes a 17 mm post; +6 / +10 mm extensions add anchorage.', 'fxGlen'),
  tip('Glenospheres lateralise 3.5 mm and have a 10° inferior tilt built in.', 'fxGlen'),
];
const fxFace = [face('135', '135° cup', P(135, 'fx510k')), face('145', '145° cup', P(145, 'fx510k'))];
const fxMobile = (depth) => [36, 40].flatMap((d) => [3, 6, 9].map((p) => insert(`${d}-${p}m`, `Ø${d} mobility cup +${p}`, P(d, 'gudid'), E(p + depth - 1.5, 'As the standard cup with a rim 1.5 mm lower', 'gudid'), E(depth - 1.5, 'Shallower than the standard cup; its depth is not published'), false, { plus: P(p, 'gudid'), special: true })));
const hHum2 = {
  key: 'humelock2', name: 'Humelock II Reversible', maker: 'FX Solutions', type: 'onlay',
  cutDeg: P(135, 'hum2', 'Onlay design at 135°'), faceDeg: fxFace,
  meta: meta(E(37, 'Outer diameter of the cup, judged from the pictures', 'hum2'), E(12, 'Not found')),
  stems: [
    ...[8, 10, 12, 14].map((d) => stem(`${d}`, `Cementless Ø${d}`, P(120, 'fxGlen'), P(d, 'fxGlen'), 'standard')),
    ...[6, 8, 10, 12].map((d) => stem(`c${d}`, `Cemented Ø${d}`, P(120, 'fxGlen', 'Platform stem length 120 mm'), P(d, 'fxGlen'), 'cemented', true)),
    ...[8, 10, 12].map((d) => stem(`l${d}`, `Long Ø${d}`, P(200, 'hum2'), P(d, 'hum2'), 'long', true)),
  ],
  medialOffset: medial(6),
  trays: noTray('Cup sits directly on the stem'),
  inserts: fxCups(7), spacers: [P(9, 'fxGlen')],
  retroversion: retro(20, 'fxGlen'),
  defaults: { stem: '10', tray: 'none', insert: '36-3', face: '145' },
  glenoids: ['fx-rsa'], note: 'Interlocking screws; platform stem (anatomic, reverse).', technique: fxTips,
};
const fxStable = [32, 36, 40].flatMap((d) => [3, 6, 9].map((p) => insert(`${d}-${p}c`, `Ø${d} stability cup +${p}`, P(d, 'fxMini'), E(p + 9, 'As the standard cup with a deeper dish'), P(9, 'fxMini', 'Depth of the sphere in the stability cup'), true, { plus: P(p, 'fxMini') })));
const hV135 = {
  key: 'fx-v135', name: 'V135 / Humelock Reversed', maker: 'FX Solutions', type: 'semi-inlay',
  cutDeg: P(135, 'fxGlen', 'V135; the Humelock Reversed stems are cut at 145°'), faceDeg: fxFace,
  meta: meta(E(36, 'Epiphysis code 32/36/40 read as diameter'), E(14, 'Not found')),
  stems: [['n', 'V135 Mini', 135, 57.5, ['32-10', '32-12', '32-14', '32-16', '36-12', '36-14', '36-16', '36-18', '40-14', '40-16', '40-18', '40-20'], 'short', false], ['', 'V135 Humelock', 135, 120, ['32-08', '32-10', '32-12', '36-10', '36-12', '36-14', '40-12', '40-14', '40-16'], 'standard', false], ['l', 'V135 long', 135, 180, ['32-08', '32-09', '36-10', '36-12', '40-14'], 'long', false], ['h', 'Humelock Reversed 145°', 145, 120, ['32-08', '32-10', '32-12', '36-10', '36-12', '36-14', '40-12', '40-14', '40-16'], 'standard', false], ['hc', 'Humelock Reversed 145° cemented', 145, 120, ['32-06', '36-08', '40-10'], 'cemented', true]].flatMap(([id, name, ang, len, codes, v, cem]) => codes.map((c) => {
    const [px, d] = c.split('-').map(Number); // epiphysis / diaphysis
    return stem(`${id}${c}`, `${name} ${px}/${String(d).padStart(2, '0')}`, ang === 145 ? E(len, 'As the V135: same hole spacing in the figures', 'fxGlen') : id === 'n' ? P(len, 'fxMini', 'Functional length; 70 mm over all') : P(len, 'fxGlen'), P(d, 'fxGlen'), v, cem, { prox: P(px, 'fxGlen', 'Epiphysis'), angle: P(ang, 'fxGlen') });
  })),
  medialOffset: medial(6),
  trays: noTray('Cup sits directly on the stem'),
  inserts: [...fxCups(8), ...fxStable, ...fxMobile(8)], spacers: [P(9, 'fxMini', 'Together with a 145° cup the asymmetric spacer')],
  retroversion: retro(20, 'fxGlen'),
  defaults: { stem: 'n36-14', tray: 'none', insert: '36-3', face: '135' },
  glenoids: ['fx-rsa'], note: 'V135 = 135°, as the 70 mm Mini or the 120 mm Humelock stem; Humelock Reversed = 145°. The stemless V135 Easytech is not offered: its sizes are not published, and in the US it is cleared for a reverse only with its short stem added (510(k) K254154, December 2025).',
  technique: [...fxTips, tip('Short scapular neck: an eccentric glenosphere lowers the risk of notching. Long neck: centred, if tension and stability allow.', 'fxMini'), tip('The maker advises the stability cup from a BMI of 40, and the Ø40 sphere where possible in thin patients (BMI up to 21).', 'fxMini')],
};

const aetosInserts = [['S', 'small', [34, 38, 42]], ['L', 'large', [38, 42]]].flatMap(([m, lbl, ds]) => ds.flatMap((d) => [0, 3, 6, 9].flatMap((p) => [false, true].map((c) =>
  insert(`${d}-${p}-${m}${c ? 'c' : ''}`, `Ø${d} +${p} ${lbl}${c ? ' retentive' : ''}`, P(d, 'gudid'), M(10 + p, 'aetosST', `${MF}: the +0 liner stands about 10 mm above the collar`), c ? E(round(0.21 * d + 2.5), 'Taken as 2.5 mm deeper than the standard liner') : estJump(d), c, { plus: P(p, 'gudid'), meta: lbl, ...(p === 9 ? { noSpacer: 'The maker does not allow the +9 liner on the 9 mm spacer.' } : {}) })))));
const hAetos = {
  key: 'aetos', name: 'AETOS', maker: 'Smith+Nephew', type: 'inlay',
  cutDeg: P(135, 'aetosPage', '135° anatomic neck angle'),
  faceDeg: [face('135', '135°', P(135, 'aetosST', 'The liner face is parallel to the cut'))],
  meta: meta(P(35, 'aetosST', 'Collar 32 to 41 mm by size'), M(20, 'aetosST', MF)),
  stems: [
    ...[[0, 32, 7.4], [1, 32, 7.8], [2, 35, 8.4], [3, 38, 9], [4, 41, 9.8], [5, 44, 10.6]].map(([n, c, d]) => stem(`${n}`, `Meta stem size ${n} (${n < 3 ? 'small' : 'large'})`, n === 4 ? P(66, 'aetosST') : E(66, 'Published for size 4; the other sizes look equally long', 'aetosST'), n === 5 ? E(d, 'Size 5 is listed by the FDA without dimensions; continues the row') : M(d, 'aetosST', `${MF}: flat blade, mean of its width and depth near the tip`), 'short', false, { prox: n === 5 ? E(c, 'Continues the row') : P(c, 'aetosST', 'Collar'), meta: n < 3 ? 'small' : 'large' })),
    ...[[1, 32, 26], [2, 35, 27], [3, 38, 28], [4, 41, 30.6]].map(([n, c, l]) => stem(`sl${n}`, `Stemless size ${n}`, n < 4 ? P(l, 'aetosST') : E(l, 'Listed by the FDA without dimensions; continues the row'), n < 4 ? P(c, 'aetosST') : E(c, 'Continues the row'), 'stemless', false, { prox: n < 4 ? P(c, 'aetosST') : E(c, 'Continues the row'), meta: n < 3 ? 'small' : 'large' })),
  ],
  medialOffset: medial(5),
  trays: noTray(),
  inserts: aetosInserts, spacers: [P(9, 'gudid')],
  retroversion: retro(20),
  defaults: { stem: '2', tray: 'none', insert: '38-0-S', face: '135' },
  glenoids: ['aetos'], note: 'Liner size class follows the stem: 0-2 small, 3-4 large; the Ø34 liner is small only. A 9 mm spacer gives +9 to +15.',
  technique: [
    tip('Keep osteophytes and glenoid anatomy unchanged until a patient-specific guide is seated.', 'aetosPSI'),
    tip('The guide pin pilot hole for AETOS is 2.5 mm; verify guide seating on the coracoid base.', 'aetosPSI'),
    tip('Release the glenoid circumferentially and keep retractors clear of the coracoid for guide seating.', 'aetosPSI'),
  ],
};

const flexStems = (() => {
  const out = [];
  [['A', 127.5], ['B', 132.5], ['C', 137.5]].forEach(([a, ang]) => {
    [66, 70, 74, 78, 82, 86, 90, 94, 98].forEach((l, i) => out.push(stem(`${i + 1}${a}`, `Standard ${i + 1}${a} (${ang}°)`, P(l, 'gudid'), M(round(l * 0.163), 'flexPat', 'Shaft width is 16% of the length on the render, the patent section and radiographs'), 'short', false, { angle: P(ang, 'gudid'), seatX: M(round(l * 0.119), 'flexPat', 'Axis of the shaft to the taper; the section shows an eccentric tray') })));
    [88, 93, 98, 104, 109, 115, 120, 125, 130].forEach((l, i) => out.push(stem(`s${i + 1}${a}`, `Long ${i + 1}${a} (${ang}°)`, P(l, 'gudid'), M(round(l * 0.105), 'flexST', 'Shaft width is 10.5% of the length on the render'), 'standard', false, { angle: P(ang, 'gudid'), seatX: M(round((66 + 4 * i) * 0.119), 'flexPat', 'As the short stem of the same size') })));
  });
  [['A', 127.5], ['B', 132.5], ['C', 137.5]].forEach(([a, ang]) => [[2, 66], [4, 74], [6, 82], [8, 90]].forEach(([n, l]) => out.push(stem(`c${n}${a}`, `Cemented ${n}${a} (${ang}°)`, P(l, 'flexST'), M(round(l * 0.163), 'flexPat', 'As the uncemented stems'), 'cemented', true, { angle: P(ang, 'flexST'), seatX: M(round(l * 0.124), 'flexPat', 'As the uncemented stems') }))));
  return out;
})();
const flexIns = [33, 36, 39, 42].flatMap((d) => [6, 9].flatMap((p) => [7.5, 12.5, 17.5].map((a) =>
  insert(`${d}-${p}-${a}`, `Ø${d} +${p} ${a}°`, P(d, 'gudid'), M(round(p - 6 + { 33: 6.7, 36: 7.2, 39: 8, 42: 8.6 }[d]), 'flexPat', 'Middle of the rim above the tray, from the sections; the bottom of the bowl lies just below the rim of the tray'), E(round(d === 33 ? 7.3 : d === 36 ? 8 : d === 39 ? 8.5 : 9.2), 'Measured Perform Reversed liners; Ø42 from the Flex section', 'jump'), false, { plus: P(p, 'gudid'), angle: P(a, 'gudid'), off: M({ 33: 4.6, 36: 3.7, 39: 2.7, 42: 1.7 }[d], 'flexPat', 'The bowl is off-centre towards the thin side') }))));
for (const d of [33, 36, 39, 42]) for (const p of [6, 9]) for (const a of [7.5, 12.5, 17.5]) { const u = flexIns.find((i) => i.id === `${d}-${p}-${a}`); flexIns.push({ ...insert(`${d}-${p}-${a}c`, `Ø${d} +${p} ${a}° retentive (special order)`, P(d, 'flexST'), u.h, E({ 33: 9.6, 36: 9.8, 39: 10.5, 42: 11 }[d], 'Measured on the retentive Perform liners', 'jump'), true, { plus: P(p, 'flexST'), angle: P(a, 'flexST'), off: u.off }) }); }
const flexTrays = [0, 1.5, 3.5].flatMap((e) => [0, 6, 12].map((p) => tray(`${e}-${p}`, `${e ? `Ecc ${e}` : 'Centred'} +${p}`, M(p + 10, 'flexPat', 'Cup 9, 15 or 21 mm high, standing 1 mm clear of the stem'), P(e, 'gudid'), { plus: P(p, 'gudid'), d: M(39, 'flexST', MF) })));
const flexTips = [
  tip('Stem angle A/B/C (127.5/132.5/137.5°) combines with 17.5/12.5/7.5° inserts to give 145°.', 'gudid'),
  tip('Choose eccentric trays (1.5 / 3.5 mm) to centre the tray on the resection surface.', 'gudid'),
  tip('For the reversed tray the cut is often lowered until the top of the tray is level with the greater tuberosity, and the 3.5 mm eccentric tray turned towards the inner side.', 'bauer24'),
  tip('With Perform glenoid, plan the baseplate at the inferior glenoid; a 10° inferior tilt pin handle is available.', 'performRev'),
];
const hFlex = {
  key: 'ascend-flex', name: 'Ascend Flex reversed', maker: 'Tornier / Stryker', type: 'onlay',
  matched: 145, cutDeg: P(132.5, 'gudid', 'B stem; A = 127.5, C = 137.5'), lenRef: { above: -1.9 },
  faceDeg: [7.5, 12.5, 17.5].map((a) => face(`${132.5 + a}`, `${132.5 + a}° (B stem + ${a}° insert)`, P(132.5 + a, 'gudid'))),
  meta: meta(M(39, 'flexST', 'Outer diameter of the tray'), E(12, 'Not published')),
  stems: flexStems, medialOffset: medial(6),
  trays: flexTrays, inserts: flexIns, spacers: [],
  retroversion: retro(20),
  defaults: { stem: '5B', tray: '1.5-0', insert: '36-6-12.5', face: '145' },
  glenoids: ['perform-rev', 'aeq-rev2'], note: 'Stem used for anatomic, reversed and pyrocarbon hemiarthroplasty.', technique: flexTips,
};

const perfIns = [['1/2', [33, 36, 39]], ['3/4', [36, 39, 42]]].flatMap(([mg, ds]) => ds.flatMap((d) => [0, 3, 6].map((p) =>
  insert(`${d}-${p}-${mg}`, `Ø${d} +${p} (size ${mg})`, P(d, 'gudid'), M(p + 9, 'performStem', `${MF}: the insert stands about 9, 12 and 15 mm above the collar`), P(round(0.45 * d / 2), 'performFx', '45% capture printed, taken as depth over the radius of the ball (8.0 mm measured on the Ø36)'), false, { plus: P(p, 'gudid'), meta: mg })).concat([0, 3, 6].map((p) =>
  insert(`${d}-${p}-${mg}c`, `Ø${d} +${p} retentive (size ${mg})`, P(d, 'performFx'), M(p + 9, 'performStem', 'As the standard insert'), P(round(0.55 * d / 2), 'performFx', '55% capture printed, taken as depth over the radius of the ball'), true, { plus: P(p, 'performFx'), meta: mg })))));
const perfCollar = (d) => ({ meta: d <= 34 ? '1/2' : '3/4', prox: P(d, 'performStem', 'Collar'), seatX: M(Math.round(d * 2.84) / 10, 'performPat', 'Axis of the shaft to the middle of the collar, traced on figure 6A') });
const perfStems = [
  ...['1', '1+', '2', '2+', '3', '3+', '4', '4+'].map((s, i) => stem(s, `Short ${s}`, P([56, 59, 62, 65, 68, 71, 74, 77][i], 'performStem'), P(5 + i, 'performStem', 'Distal tip'), 'short', false, perfCollar([32, 32, 34, 34, 38, 38, 42, 42][i]))),
  ...['1+', '2+', '3+', '4+'].map((s, i) => stem(`${s}L`, `Long ${s}`, P([89, 98, 107, 116][i], 'performStem'), P([6, 8, 10, 12][i], 'performStem'), 'standard', false, perfCollar([32, 34, 38, 42][i]))),
  ...['2', '3'].map((s, i) => stem(`${s}XL`, `X-long ${s}`, P(150, 'performStem'), P([7, 9][i], 'performStem'), 'long', false, perfCollar([34, 38][i]))),
  // fracture stems: printed lengths run from the top of the collar to the tip (the pictures of the 8S stems then show the right shaft and collar)
  ...[['7S', 90], ...['7S', '8S', '9S', '9', '10', '11', '12', '13', '14', '15', '16', '17'].map((n) => [n, 130]), ...['8S', '9S', '9', '10', '11', '12', '13', '14', '15'].map((n) => [n, 170])].map(([n, l]) => {
    const D = n === '7S' ? 32 : /S/.test(n) ? 34 : 38, sx = round(D * 0.172); return stem(`f${n}-${l}`, `Fracture ${n} × ${l}`, P(l, 'performFx'), P(parseInt(n, 10), 'performFx'), 'fracture', false, { meta: D <= 34 ? '1/2' : '3/4', prox: D < 38 ? M(D, 'performFx', 'Collar, on the pictures') : E(38, 'Collar taken as that of stem size 3, which takes the same inserts', 'performStem'), seatX: M(sx, 'performFx', 'Axis of the shaft to the middle of the collar, on the picture of the 90 mm stem'), lenRef: { above: -(D * 0.35355 - sx) } });
  }),
];
const hPerform = {
  key: 'perform', name: 'Perform Humeral (reversed)', maker: 'Tornier / Stryker', type: 'inlay',
  cutDeg: P(135, 'performStem', '135° cut guide'),
  faceDeg: [face('135', '135° symmetric insert', P(135, 'performStem')), face('145', '145° 10° insert', P(145, 'performStem'))],
  meta: meta(P(38, 'performStem', 'Collar diameters 32/34/38/42'), E(12, 'Not published')),
  stems: perfStems, lenRef: { to: 'bore' }, medialOffset: medial(6), trays: noTray(), inserts: perfIns,
  spacers: [P(9, 'performStem')], retroversion: retro(20, null, 'Cut guide offers 10/20/30° and native; 20° default'),
  defaults: { stem: '3', tray: 'none', insert: '36-0-3/4', face: '145' },
  glenoids: ['perform-rev', 'aeq-rev2'], note: '',
  technique: [
    tip('Use the 135° cut guide; the extramedullary guide offers 10, 20 and 30° of retroversion or native version.', 'performStem'),
    tip('Symmetric inserts give 135° and 10° inserts give 145°.', 'performStem'),
    tip('A +9 mm spacer (size 1/2 or 3/4) adds thickness to the reverse construct.', 'performStem'),
    tip('Fracture stems: cement, or press-fit with three 4.26 mm cortical screws (20 to 36 mm). Size 7S has no screws. They need their own spacers.', 'performFx'),
  ],
};

const xIns = [38, 42].flatMap((d) => [
  ...[3, 6, 9].map((p) => insert(`${d}-${p}`, `Ø${d} +${p}`, P(d, 'xtend'), E(p, 'Rim height above the cut assumed equal to the size label'), M(d === 38 ? 8.3 : 9.4, 'jump'), false, { plus: P(p, 'xtend') })),
  ...[3, 6, 9].map((p) => insert(`${d}-${p}m`, `Ø${d} +${p} high mobility`, P(d, 'xtendGS'), E(p - 1.5, 'As the standard cup with a rim 1.5 mm lower'), E(d === 38 ? 6.8 : 7.9, 'Shallower than the standard cup; its depth is not published'), false, { plus: P(p, 'xtendGS'), special: true })),
  insert(`${d}-6c`, `Ø${d} +6 retentive`, P(d, 'xtend'), E(6, 'As the +6 cup'), M(d === 38 ? 12.0 : 13.2, 'jump'), true, { plus: P(6, 'xtend') }),
]);
const hXtend = {
  key: 'delta-xtend', name: 'Delta Xtend', maker: 'DePuy Synthes', type: 'inlay',
  cutDeg: P(155, 'xtend'), faceDeg: [face('155', '155°', P(155, 'xtend')), { ...face('145', '145° modular epiphysis', P(145, 'gudid')), cut: P(145, 'xtendGS', 'Its own cutting guide'), stems: ['modular', 'standard'] }],
  meta: meta(E(38, 'Epiphysis diameter not published; matches size 1 cup'), E(14, 'Not published')),
  stems: [
    ...[[1, 8, 132], [1, 10, 137], [2, 10, 137], [1, 12, 144], [2, 12, 145], [1, 14, 153], [2, 14, 154]].map(([z, d, l]) => stem(`m${z}-${d}`, `Monobloc cemented sz${z} Ø${d}`, P(l, 'xtendST', 'Total length'), P(d, 'gudid'), 'cemented', true)),
    ...[[1, 8, 197], [1, 10, 207], [2, 10, 207], [1, 12, 209], [2, 12, 210], [1, 14, 223], [2, 14, 224]].map(([z, d, l]) => stem(z === 1 ? `l-${d}` : `l2-${d}`, `Monobloc long sz${z} Ø${d}`, P(l, 'xtendST', 'Total length'), P(d, 'xtendST'), 'long', true)),
    ...[[10, 138], [12, 145], [14, 153], [16, 162]].map(([d, l]) => stem(`${d}`, `Modular HA cementless Ø${d}`, P(l, 'xtendST', 'Total length with the epiphysis'), P(d, 'gudid'), 'modular')),
    ...[[6, 83], [8, 107], [10, 113], [12, 121], [14, 130], [16, 138]].map(([d, l]) => stem(`p${d}`, `Modular porous cementless Ø${d}`, P(l, 'xtendGS', 'Under the epiphysis'), P(d, 'xtendGS'), 'standard', false, { lenRef: { above: 17 } })),
    ...[[6, 143], [8, 177], [10, 183], [12, 191]].map(([d, l]) => stem(`pl${d}`, `Modular porous long Ø${d}`, P(l, 'xtendGS', 'Under the epiphysis'), P(d, 'xtendGS'), 'long', false, { lenRef: { above: 17 } })),
  ],
  lenRef: { above: -5 }, medialOffset: medial(5), // lengths are published over the lateral edge of the epiphysis
  trays: [...noTray('Centred epiphysis').map((t) => ({ ...t, cup: true })), tray('ecc', 'Eccentric epiphysis, offset to the back', E(0, 'Same height as the centred one'), E(4, 'The size of the offset is not published'), { dir: 90, cup: true, stems: ['modular', 'standard'] })],
  inserts: xIns, spacers: [P(9, 'xtend')],
  retroversion: retro(10, 'xtend', 'Technique gives 0 to 10°'),
  defaults: { stem: 'p10', tray: 'none', insert: '38-3', face: '155' },
  glenoids: ['delta-xtend'], note: 'Centred and eccentric (left/right) epiphyses in sizes 1 and 2. The technique has the eccentric one face backwards, for better cover of the cut; its offset is not published and drawn as 4 mm.',
  technique: [
    tip('The resection is at 155°, so it differs from the anatomical neck-shaft angle.', 'xtend'),
    tip('Set 0 to 10° of retroversion; more can limit internal rotation.', 'xtend'),
    tip('The sphere should overlap the lower rim by 3 to 5 mm.', 'xtendGS'),
    tip('Low tension: a thicker cup, a standard instead of a high mobility cup, the 42 mm or a lateralised sphere; only then the +9 spacer or a retentive cup.', 'xtendGS'),
    tip('Aim for a long inferior metaglene screw, usually 36 mm or more.', 'xtend'),
    tip('Locking screws allow ±10° around the optimal direction.', 'xtend'),
  ],
};

const uniteStems = [
  ...[[6, 82], [8, 107], [10, 113], [12, 120], [14, 129], [16, 137]].map(([d, l]) => stem(`${d}`, `Standard ${d}`, P(l, 'gudid'), P(d, 'gudid', 'Stem size taken as distal diameter'), 'standard')),
  ...[[8, 44], [10, 44], [12, 49], [14, 57], [16, 61]].map(([d, l]) => stem(`s${d}`, `Short ${d}`, P(l, 'gudid'), P(d, 'gudid'), 'short')),
  ...[[6, 142], [8, 177], [10, 183], [12, 190]].map(([d, l]) => stem(`r${d}`, `Revision ${d}`, P(l, 'gudid'), P(d, 'gudid'), 'long')),
];
const hUnite = {
  key: 'global-unite', name: 'Global Unite (reverse fracture)', maker: 'DePuy Synthes', type: 'inlay', forFracture: true,
  cutDeg: E(155, 'Built on the Delta Xtend design', 'unite'), faceDeg: [face('155', '155°', E(155, 'As Delta Xtend'))],
  meta: meta(E(38, 'Not published'), E(14, 'Not published')),
  stems: uniteStems, lenRef: { above: 17, note: 'The epiphysis adds about 17 mm above the stem (measured on figures)' }, medialOffset: medial(5), trays: noTray('Reverse fracture epiphysis'),
  inserts: hXtend.inserts, spacers: [E(9, 'Delta Xtend spacer assumed compatible')],
  retroversion: retro(10, null, 'As Delta Xtend (0-10°)'),
  defaults: { stem: '10', tray: 'none', insert: '38-3', face: '155' },
  glenoids: ['delta-xtend'], note: 'Fracture platform stem.',
  technique: [
    tip('The fracture epiphysis adds an offset option and version adjustability for humeral placement.', 'unite'),
    tip('The suture collar has 12 holes to help reattach the tuberosities.', 'unite'),
    tip('The reverse epiphysis follows the Delta Xtend design and uses its glenoid.', 'unite'),
  ],
};

const smrIns = [
  ...[36, 40].flatMap((d) => [0, 3, 6].flatMap((p) => [false, true].map((c) =>
    insert(`${d}-${p}${c ? 'c' : ''}`, `Ø${d} +${p}${c ? ' retentive' : ''}`, P(d, 'gudid'), E(p + 5.3, 'From the published centre of the Ø36 sphere, 42 mm above and 12 mm medial to the stem junction', 'smr'),
      d === 36 ? (c ? E(12, 'Retentive depth not measured') : M(10.4, 'jump')) : estJump(d), c, { plus: P(p, 'gudid') })))),
  ...[['40s', 40, 'short'], ['40m', 40, 'medium'], ['40l', 40, 'long'], ['44s', 44, 'short'], ['44m', 44, 'medium'], ['44l', 44, 'long']].map(([id, d, l], i) =>
    ({ metal: true, ...insert(`hp${id}`, `HP metal liner Ø${d} ${l}`, P(d, 'gudid'), E([0, 3, 6][i % 3] + 5.3, 'As the Ø36 liner; short/medium/long heights not published'), M(d === 40 ? 8.9 : 8.8, 'jump'), false, { plus: E([0, 3, 6][i % 3], 'Label only') }) })),
];
const primaIns = [36, 40, 42].flatMap((d) => [[0, 'short'], [3, 'medium']].flatMap(([p, l]) => [0, 7].flatMap((a) => [false, true].map((c) => { const j = round(0.24 * d); return insert(`${d}-${p}-${a}${c ? 'c' : ''}`, `Ø${d} ${l} ${a}°${c ? ' retentive' : ''}`, P(d, 'gudid'), p ? E(round(j - 0.4 + p), 'Medium taken as 3 mm thicker than short') : M(round(j - 0.4), 'primaPat', 'The bottom of the bowl lies level with the flange of the tray'), c ? E(round(j + 2.4), 'Taken as 2.4 mm deeper than the standard insert') : M(j, 'primaPat', 'Depth 0.24 of the diameter in the section'), c, { angle: P(a, 'gudid'), plus: P(p, 'gudid') }); }))));
// metal inserts for the polyethylene spheres: straight into the cup of the stem. Height measured on the maker's side view, scaled by the published length and cup of the stem;
// the picture does not say which length it shows, taken as the short one
const primaMetal = [40, 44].flatMap((d) => [[0, 'short'], [3, 'medium'], [6, 'long']].flatMap(([p, l]) => [0, 7].map((a) => ({ metal: true, ...insert(`m${d}-${p}-${a}`, `Ø${d} metal, ${l} ${a}°`, P(d, 'primaST'), E(round(8.1 + p), 'Rim 8 mm above the cut on the maker\'s side view, taken as the short insert; 3 mm more per step', 'primaPage'), E(round(0.24 * d), 'As the polyethylene inserts', 'primaPat'), false, { plus: P(p, 'primaST'), angle: P(a, 'primaST') }) }))));
const hPrima = {
  key: 'prima', name: 'PRIMA reverse', maker: 'Lima / Enovis', type: 'inlay', medialOffset: M(10.7, 'primaPat', 'Stem 3; see seatX of each stem'),
  cutDeg: P(135, 'primaPat'), faceDeg: [face('142', '142°', P(142, 'gudid', '7° insert')), face('135', '135°', P(135, 'primaPat'))],
  meta: meta(P(32, 'primaST', 'Diameter of the cup, stem 3'), M(9, 'primaPat', 'Height of the cup')), lenRef: { to: 'bore' },
  stems: [[1, 66, 28], [2, 66.7, 30], [3, 67.4, 32], [4, 68.1, 34], [5, 68.9, 36], [6, 69.6, 38], [7, 70.3, 40]].flatMap(([n, l, c]) => [0, 20].map((plus) => stem(`${plus ? 'p' : ''}${n}`, `${plus ? 'Plus' : 'Short'} stem ${n} (cup Ø${c})`, n < 6 ? P(round(l + plus), plus ? 'primaFly' : 'primaST', plus ? '20 mm longer than the short stem' : undefined) : E(round(l + plus), 'Continues the published row; sizes 6 and 7 are listed by the FDA only'), M(round(0.265 * c), 'primaPat', 'Shaft above its groove, traced on figure 19'), plus ? 'standard' : 'short', false, { prox: n < 6 ? P(c, 'primaST') : E(c, 'Continues the published row'), seatX: M(round(0.335 * c), 'primaPat', 'Middle of the cup to the axis of the shaft') }))),
  trays: [{ ...tray('s', 'Reverse tray short', M(2.5, 'primaPat', 'Flange on the rim of the cup, which stands 0.5 mm proud'), P(0, 'primaPat')), metal: false }, { ...tray('m', 'Reverse tray medium', E(5.5, 'Taken as 3 mm higher than the short tray'), P(0, 'primaPat')), metal: false }, { ...tray('n', 'None: metal insert in the stem', P(0, 'primaST'), P(0, 'primaST')), metal: true }, { ...tray('n3', 'None: metal insert with 3 mm offset', P(0, 'primaST25'), P(3, 'primaST25', 'Medium and long 0° inserts; the slit lets the offset point any way')), metal: true, only: (i) => val(i.plus) > 0 && !val(i.angle) }],
  inserts: [...primaIns, ...primaMetal], spacers: [], retroversion: retro(20, 'primaST', 'Guide offers 0, 20 and 30°'),
  defaults: { stem: '3', tray: 's', insert: '36-0-7', face: '142' }, glenoids: ['prima', 'smr'],
  note: 'The October 2025 technique allows the reverse stem with a metal insert and a Ø40 or 44 polyethylene sphere only; the tray with polyethylene inserts is listed by the FDA. Which is sold depends on the country.',
  technique: [tip('Cut at 135°; the rim of the cup should stand 0.5 mm proud of the cut.', 'primaST'), tip('Retroversion guides for 0, 20 and 30°.', 'primaST'), tip('Inserts are level or raise the neck angle by 7°.', 'gudid')],
};

const hSmr = {
  key: 'smr', name: 'SMR Reverse', maker: 'LimaCorporate', type: 'inlay',
  cutDeg: P(150, 'smr', '150° CCD reverse body; 140° also available'),
  faceDeg: [face('150', '150° reverse body', P(150, 'smr')), { ...face('140', '140° reverse body (Ø36 only)', P(140, 'smr')), cut: E(140, 'Cut parallel to the body, as with the 150° one'), takes: [36] }],
  meta: meta(M(38.6, 'smr', `${MF}: rim of the reverse body`), E(14, 'Not published')), above: M(34, 'smr', 'From the published 42 mm between stem junction and centre of rotation and the outline of the body'), lenRef: { above: 34 },
  stems: [
    ...[11, 12, 13].map((d) => stem(`${d}`, `Finned cementless Ø${d} x60`, P(60, 'smr', 'Upon request'), P(d, 'smr'), 'standard')),
    ...[14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24].map((d) => stem(`${d}`, `Finned cementless Ø${d}`, P(80, 'smr'), P(d, 'smr'), 'standard')),
    ...[14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26].map((d) => stem(`s${d}`, `Short finned Ø${d}`, P(45, 'smr'), P(d, 'smr'), 'short')),
    ...[12, 14, 16, 18, 20].map((d) => stem(`c${d}`, `Cemented Ø${d}`, P(80, 'smr'), P(d, 'smr'), 'cemented', true)),
    ...[150, 180].flatMap((l) => [13, 14, 15, 16].map((d) => stem(`r${d}-${l}`, `Revision Ø${d} x${l}`, P(l, 'smr'), P(d, 'smr'), 'long'))),
  ],
  medialOffset: E(5.5, 'From the published centre of rotation, 12 mm medial to the stem axis', 'smr'),
  trays: [tray('body', 'Reverse humeral body', P(0, 'smr', 'The body is seated down to the cut'), E(0, 'No offset published')), tray('ext9', 'Body + 9 mm extension', P(9, 'smr', 'Extension between body and liner'), E(0, 'None'), { plus: P(9, 'gudid') })],
  inserts: smrIns, spacers: [P(9, 'smr')],
  retroversion: retro(20, 'smr', 'Technique offers 20° or 30°'),
  defaults: { stem: '14', tray: 'body', insert: '36-0', face: '150' },
  glenoids: ['smr'], note: 'Reverse HP: 40/44 glenospheres with metal liners. 140° body: Ø36 only.',
  technique: [
    tip('Choose 20° or 30° retroversion with the alignment rod and matching adaptor hole.', 'smr'),
    tip('The reverse humeral head cut (150° or 140°) needs its matching instruments.', 'smr'),
    tip('The Large metal back cannot be combined with 36 or 40 mm glenospheres.', 'smr'),
    tip('Lateralised connectors are not for use with glenoid bone grafting.', 'smr'),
  ],
};

const compTrays = [...[0, 5, 10].map((h, i) => tray(`s${h}`, `Standard tray 44 mm${h ? ` +${h}` : ''}`, M([7, 11.5, 16.5][i], 'compJP', `${MF}, without the 1.3 mm tabs`), P(0, 'compBr', 'Centred only'), { plus: P(h, 'compBr'), d: P(44, 'compBr'), takes: [36, 41] })),
  ...[0, 5, 10].flatMap((h, i) => [0, 3, 6].map((o) => tray(`${h}-${o}`, `Mini tray 40 mm +${h}${o ? ` offset ${o}` : ''}`, M([7, 11.5, 16.5][i], 'compJP', MF), P(o, 'compMini', 'The tray moves up and lateral on the stem'), { plus: P(h, 'compBr'), d: P(40, 'compBr'), takes: [36, 40], ...(o ? { dir: 180 } : {}) })))];
const compIns = [36, 40, 41].flatMap((d) => [[0, false], [3, false], [3, true]].map(([p, c]) =>
  insert(`${d}-${p}${c ? 'c' : ''}`, `Ø${d} ${p ? `+${p}` : 'std'}${c ? ' retentive' : ''}`, P(d, d === 40 ? 'compBr' : 'compST'), E(round(p - 2 + (d === 36 ? 9.5 : d === 41 ? 9.6 : 9.6)), 'From the published 5 mm between cut and cup with the thinnest tray and bearing; 8 mm measured on the 44-36 bearing', 'compBr'),
    d === 36 ? M(c ? 12.6 : 9.5, 'jump') : d === 41 ? M(c ? 11.7 : 9.6, 'jump') : E(c ? 12.1 : 9.6, 'Between the measured 36 and 41 mm bearings'), c, { plus: P(p, 'compBr') })));
const hComp = {
  key: 'comprehensive', name: 'Comprehensive Reverse', maker: 'Zimmer Biomet', type: 'onlay',
  cutDeg: P(135, 'compBr', '45°/135° anatomic neck-shaft angle'), faceDeg: [face('147', '147°', P(147, 'compBr', 'Tray + bearing add 12°'))],
  meta: meta(P(44, 'compBr', 'Standard humeral tray; the mini tray is 40 mm'), E(10, 'Not published')), lenRef: { to: 'neck' },
  stems: [
    ...[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((d) => stem(`mi${d}`, `Mini ${d}`, P(83, 'compJP'), P(d, 'compJP'), 'short')),
    ...[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((d) => stem(`${d}`, `Standard ${d}`, P(122, 'compJP'), P(d, 'compJP'), 'standard')),
    ...[4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map((d) => stem(`u${d}`, `Micro ${d}`, P(55, 'compTot'), P(d, 'compST'), 'micro')),
    ...[4, 6, 8, 10, 12, 14].map((d) => stem(`r${d}`, `Revision ${d}`, P(194, 'compJP'), P(d, 'compJP'), 'long')),
    ...[4, 6, 8, 10, 12, 14].map((d) => stem(`f${d}`, `Fracture ${d}`, P(122, 'compJP'), P(d, 'compJP'), 'fracture')),
  ],
  medialOffset: medial(6), seatX: M(10, 'compJP', 'Middle of the face to the axis of the shaft, on the dimensioned drawing'),
  trays: compTrays, inserts: compIns, spacers: [],
  retroversion: retro(25, 'compST', 'Most common 20 to 30°'),
  defaults: { stem: 'u10', tray: '0-0', insert: '36-0', face: '147' },
  glenoids: ['comprehensive'], note: 'Onlay: the tray stands on the face of the stem. Stem lengths run from the tip to the neck axis.',
  technique: [
    tip('Version is usually set at 20 to 30° with the version control rod against the flexed forearm.', 'compST'),
    tip('A 10° inferior tilt is built into the glenoid sizer.', 'compST'),
    tip('Dial the Versa-Dial glenosphere offset in any direction, up to 4.5 mm (36 standard: 1.5-3.5 mm).', 'compST'),
    tip('The most used peripheral screws are 30-35 mm superior/inferior and 15 mm anterior/posterior.', 'compST'),
  ],
};

// Zimmer Biomet Identity: 135 degree stem with a large porous metaphysis; trays that sit in the bone (inlay) or on the cut; same glenoid as the Comprehensive
const idTrays = [[36, 'Small'], [40, 'Large']].flatMap(([d, l]) => [['n', 'neutral', 0, null, [1, 2, 3, 4]], ['l', 'lateralised', 2.8, 0, [0, 1, 2, 3]], ['m', 'medialised', -2.8, 180, [2, 3, 4]]].flatMap(([o, ol, ecc, dir, hs]) => hs.map((i) =>
  tray(`${d}-${o}${i}`, `${l} ${d} ${ol}, ${['low inlay', 'inlay', 'short', 'tall', 'max'][i]}`, i === 0 ? E(round(ecc - 4), 'Low inlay taken as one 6 mm step below the inlay tray') : M(round(2 + 6 * (i - 1) + ecc), 'identBr', 'With the neutral inlay tray the bottom of the cup lies 0.5 mm below the cut (published); steps of 6 mm'), P(Math.abs(ecc), 'identST', 'Published as 4 mm horizontally without a change in arm length: 2.8 mm along the cut and 2.8 mm across it. "Lateralised" moves the humerus lateral'), { d: P(d, 'identST'), takes: d === 36 ? [32, 36] : [36, 40], ...(dir != null ? { dir } : {}), ...(i < 2 ? { inlay: round(8.5 - (2 + 6 * (i - 1) + ecc)) } : {}) }))));
const idIns = [32, 36, 40].flatMap((d) => { const j = d === 36 ? 9.5 : d === 40 ? 9.6 : 8.4, jump = (c) => (d === 36 ? M(c ? 12.6 : j, 'jump', 'As the Comprehensive bearing') : E(round(j + (c ? 2.6 : 0)), 'From the measured 36 and 41 mm bearings')); return [[0, false], [3, false], [0, true], [3, true]].map(([p, c]) => insert(`${d}-${p}${c ? 'c' : ''}`, `Ø${d} +${p}${c ? ' retentive' : ''}`, P(d, 'identST'), M(round(j - 2.5 + p), 'identBr', 'Bottom of the cup 0.5 mm below the cut with the inlay tray'), jump(c), c, { plus: P(p, 'identST') })); });
const hIdent = {
  key: 'identity', name: 'Identity Reverse', maker: 'Zimmer Biomet', type: 'either',
  cutDeg: P(135, 'identST'), faceDeg: [face('147', '147° (12° bearing)', P(147, 'identST')), face('135', '135° (uniform bearing)', P(135, 'identST'))],
  meta: meta(P(40, 'identST', 'Large tray; the small one is 36 mm'), E(12, 'Not published')), seatX: M(14.1, 'identBr', 'Gives the published humeral offset of 26 mm with the neutral inlay tray'), medialOffset: medial(6), lenRef: { above: 9.2 }, sunk: E(6.5, 'The reamer for the inlay tray stops on the face of the stem, so the stem lies that much below the cut'),
  stems: [
    ...Array.from({ length: 17 }, (_, i) => 4 + i).map((d) => stem(`u${d}`, `Micro ${d}`, M(67, 'identBr', 'Photograph beside the 136 mm revision stem; within about 3 mm'), P(d, 'gudid'), 'micro')),
    ...Array.from({ length: 17 }, (_, i) => 4 + i).map((d) => stem(`${d}`, `Standard ${d}`, M(92, 'identBr', 'Photograph beside the 136 mm revision stem; within about 3 mm'), P(d, 'gudid'), 'standard')),
    ...Array.from({ length: 15 }, (_, i) => 4 + i).map((d) => stem(`r${d}`, `Revision / fracture ${d}`, P(136, 'identST'), P(d, 'gudid'), 'long')),
  ],
  trays: idTrays, inserts: idIns, spacers: [], retroversion: retro(25, 'identST', 'Chosen by the surgeon; as the Comprehensive'),
  defaults: { stem: 'u10', tray: '36-n1', insert: '36-0', face: '147' }, glenoids: ['comprehensive'],
  note: 'Usual start: neutral inlay tray. "Lateralised" and "medialised" say where the humerus goes.',
  technique: [
    tip('Cut at 135°. Avoid cuts below 135° with the uniform bearing.', 'identST'),
    tip('Tray and bearing add length in 3 mm steps; the tray offset moves the humerus 4 mm medial or lateral without changing the arm length.', 'identST'),
    tip('Inlay trays need the metaphysis to be reamed; short, tall and max trays stand on the cut.', 'identST'),
    tip('Ø32 spheres need the small tray, Ø40 the large one; Ø36 fits both.', 'identST'),
  ],
};

const eqMedial = { 7: 7.5, 9: 7.5, 11: 8.5, 13: 9.5, 15: 9.5, 17: 9.5 };
const eqIns = [36, 38, 40, 42, 46].flatMap((d) => [0, 2.5].flatMap((p) => [false, true].map((c) => {
  let jump;
  if (d === 38 || d === 42) jump = P(c ? (d === 38 ? 12.0 : 12.6) : (d === 38 ? 8.5 : 8.8), 'exac', 'Liner depth table');
  else if (d === 46) jump = M(c ? 12.8 : 8.7, 'jump');
  else jump = E(round((c ? 11.6 : 8.2) + (d - 38) * (c ? 0.15 : 0.07)), 'Interpolated from the published 38/42/46 depths');
  return insert(`${d}-${p}${c ? 'c' : ''}`, `Ø${d} +${p}${c ? ' constrained' : ''}`, P(d, 'gudid'), E(round(p + jump.v), 'The bottom of the cup lies level with the rim of the tray in the published section', 'exac'), jump, c, { plus: P(p, 'exac') });
})));
const hEq = {
  key: 'equinoxe', name: 'Equinoxe reverse', maker: 'Exactech', type: 'onlay',
  cutDeg: P(132.5, 'exac'), faceDeg: [face('145', '145°', P(145, 'exac', 'Liner adds 12.5°'))],
  meta: meta(M(35, 'exac', 'Outer diameter of the tray'), E(8, 'Not published')), lenRef: { to: 'bore' },
  stems: [
    ...[7, 8, 9, 10, 11, 12, 13, 14, 15, 17].map((d) => { const odd = d % 2, l = 100 + (d - 7) * 2.5, x = d < 10 ? 7.5 : d < 12 ? 8.5 : 9.5; return stem(`${d}`, `Primary ${d}`, odd ? P(l, 'exac', 'Distal tip to centre of proximal bore') : E(l, 'Even size: between the published neighbours'), P(d, 'exac'), 'standard', false, { seatX: P(x, 'exac', 'Inherent medial offset') }); }),
    ...[6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((d) => stem(`pv${d}`, `Preserve ${d}`, P(70, 'eqPreK', 'All ten sizes'), P(d, 'eqPre'), 'preserve', false, { seatX: E(8.5, 'As the primary stem') })),
    ...[[8, 175], [10, 200], [12, 200], [8, 215]].map(([d, l]) => stem(`l${d}-${l}`, `${l > 200 ? 'Extra long' : 'Long'} ${d} × ${l}`, P(l, 'eqDet'), P(d, 'eqDet'), 'long', false, { seatX: P(7.8, 'eqDet') })),
    ...[[6.5, 120], [8.5, 140], [10.5, 140], [12.5, 140], [6.5, 200]].map(([d, l]) => stem(`f${d}-${l}`, `Fracture ${d} × ${l} cemented`, P(l, 'eqDet'), P(d, 'eqDet'), 'fracture', true, { seatX: E(8, 'As the primary stem') })),
  ],
  medialOffset: P(8.5, 'exac', 'Inherent medial offset 7.5 (7-9), 8.5 (11), 9.5 (13-17)'),
  trays: [0, 5, 10, 15].map((p) => tray(`${p}`, `Tray +${p}`, M(round(p + 7.4), 'exac', `${MF}: 7.4 mm for +0`), E(0, 'Tray offset not published'), { plus: P(p, 'exac'), d: M(35, 'exac', `${MF}, for the 38 mm liner`) })).concat([0, 5].flatMap((p) => [[26, 'standard'], [31, 'lateral'], [36, 'extra lateral']].map(([x, l]) => tray(`a${p}-${x}`, `Augmented tray +${p}, ${l}`, M(round(p + 7.4), 'exac', 'As the plain tray'), E(0, 'As the plain tray'), { plus: P(p, 'eqHat'), d: M(35, 'exac', 'As the plain tray'), aug: { out: P(x, 'eqHat', 'Centre of the head to the lateral edge'), top: P(15, 'eqHat'), back: P(21, 'eqHat') }, special: true })))),
  inserts: eqIns, spacers: [],
  retroversion: retro(20, 'exac'),
  defaults: { stem: '11', tray: '0', insert: '38-0', face: '145' },
  glenoids: ['equinoxe'], note: 'Augmented trays replace a missing greater tuberosity; they need an intact calcar.',
  technique: [
    tip('Cut at 132.5°; the liner adds 12.5° for a 145° neck-shaft angle.', 'exac'),
    tip('Aim for about 20° retroversion; more can limit internal rotation.', 'exac'),
    tip('Align the glenoid plate drill guide with the inferior glenoid rim after removing inferior osteophytes.', 'exac'),
  ],
};

const tmIns = [36, 40].flatMap((d) => [0, 3, 6].flatMap((p) => [false, true].map((c) =>
  insert(`${d}-${p}${c ? 'c' : ''}`, `Ø${d} +${p}${c ? ' retentive' : ''}`, P(d, 'tmr'), E(p + 3, 'Liner flange seen above the cup in the pictures', 'tmr'),
    M(c ? (d === 36 ? 9.7 : 9.1) : (d === 36 ? 8.1 : 7.7), 'jump'), c, { plus: P(p, 'tmr') }))));
const hTm = {
  key: 'tm-reverse', name: 'Trabecular Metal Reverse', maker: 'Zimmer Biomet', type: 'inlay',
  cutDeg: E(150, 'Standard liner trial = "60°", i.e. read as 150° neck-shaft', 'tmr'),
  faceDeg: [face('150', '150° standard liner', E(150, '"60°" liner read as 90+60', 'tmr')), face('155', '155° retentive liner', E(155, '"65°" liner read as 90+65', 'tmr'))],
  meta: meta(M(39, 'tmr', MF), E(12, 'Not published')), seatX: M(9, 'tmr', 'The outer edge of the cup is in line with the lateral side of the stem in the pictures'),
  stems: [
    ...[8, 10, 12, 14].map((d) => stem(`${d}`, `Ø${d} x130`, P(130, 'tmr'), P(d, 'tmr'), 'standard')),
    ...[8, 10, 12].map((d) => stem(`l${d}`, `Ø${d} x170`, P(170, 'tmr'), P(d, 'tmr'), 'long')),
  ],
  medialOffset: medial(5), trays: noTray('The cup is part of the stem'), inserts: tmIns, spacers: [P(9, 'tmr'), P(12, 'tmr')],
  retroversion: retro(10, 'tmr', 'Typically 0 to 20° for reverse'),
  defaults: { stem: '10', tray: 'none', insert: '36-0', face: '150' },
  glenoids: ['tm-reverse'], note: '',
  technique: [
    tip('Reverse stems are typically inserted with 0 to 20° of retroversion.', 'tmr'),
    tip('Trial the 60° standard liner first; use the 65° retentive liner if more stability is needed.', 'tmr'),
    tip('+9 and +12 mm spacers are available to tension the joint.', 'tmr'),
  ],
};

const rspShells = [0, 4, 8].map((p) => tray(`${p}`, p ? `RSP modular shell +${p}` : 'Socket neutral', E(p, 'Additional shell offset relative to neutral', 'rsp'), E(0, 'Concentric'), { plus: P(p, 'rsp') }));
const rspIns = [32, 36, 40, 44].flatMap((d) => [[0, false], [4, false], [0, true], [4, true]].map(([p, c]) =>
  insert(`${d}-${p}${c ? 'c' : ''}`, `Ø${d} ${p ? `+${p}` : 'neutral'}${c ? ' semi-constrained' : ''}`, P(d, 'gudid'), E(p + 2, 'The insert shows as a band above the shell in the pictures', 'rsp'),
    M(c ? { 32: 9.9, 36: 11.1, 40: 12.4, 44: 13.7 }[d] : { 32: 8.7, 36: 9.9, 40: 10.9, 44: 12.0 }[d], 'jump'), c, { plus: P(p, 'gudid') })));
const hRsp = {
  key: 'rsp-altivate', name: 'RSP / AltiVate reverse', maker: 'DJO / Enovis', type: 'inlay',
  cutDeg: E(135, 'RSP is generally described as a 135° humeral component; not confirmed in the sources read'),
  faceDeg: [face('135', '135°', E(135, 'See cutDeg'))],
  meta: meta(E(38, 'Shell diameter judged from the pictures', 'rsp'), E(9, 'Not published')),
  stems: [
    ...[[48, 'short'], [108, 'standard'], [175, 'long'], [220, 'long']].flatMap(([l, v]) => [6, 8, 10, 12, 14, 16, 18].map((d) => stem(`${d}-${l}`, `AltiVate Ø${d} × ${l}`, P(l, 'gudid'), P(d, 'gudid'), v))),
    ...[[48, 'short'], [108, 'small'], [175, 'long'], [220, 'long']].flatMap(([l, v]) => [6, 8, 10, 12].map((d) => stem(`s${d}-${l}`, `AltiVate small shell Ø${d} × ${l}`, P(l, 'gudid'), P(d, 'gudid'), v === 'short' ? 'small-short' : v, false, { prox: E(34, 'The small shell; its diameter was not found') }))),
    ...[[108, 'mono'], [175, 'long'], [220, 'long']].flatMap(([l, v]) => (l === 108 ? [6, 7, 8, 10, 12] : [6, 8, 10, 12]).map((d) => stem(`m${d}-${l}`, `RSP Monoblock Ø${d} × ${l}`, P(l, 'gudid'), P(d, 'gudid'), v))),
  ],
  lenRef: { above: 9.3 }, seatX: M(10, 'rspCuff', 'Middle of the socket to the axis of the shaft, on a true AP radiograph'),
  medialOffset: medial(5), trays: rspShells, inserts: rspIns, spacers: [P(8, 'gudid'), P(12, 'gudid')],
  retroversion: retro(30, 'rsp'),
  defaults: { stem: '10-108', tray: '0', insert: '32-0', face: '135' },
  glenoids: ['rsp'], note: 'The AltiVate stem and its socket are one piece; the +4 and +8 shells belong to the older modular RSP stem.',
  technique: [
    tip('Resect in about 30° of humeral retroversion using the forearm alignment rod.', 'rsp'),
    tip('Remove excess medial/inferior glenoid bone so hooded glenospheres seat flush.', 'rsp'),
    tip('The baseplate is fixed with a 6.5 mm central screw and peripheral screws; it must be fully seated.', 'rsp'),
  ],
};

const affIns = [36, 39, 42].flatMap((d) => [0, 3, 6].flatMap((p) => ['CoCr', 'ceramys'].map((m) =>
  insert(`${d}-${p}-${m}`, `Ø${d} +${p} ${m}`, P(d, 'affinis'), E(p + 1.2, 'The lip of the inlay stands a little above the bowl', 'affinisST'),
    M(m === 'CoCr' ? { 36: 7.9, 39: 9.0, 42: 10.4 }[d] : { 36: 7.5, 39: 8.6, 42: 9.9 }[d], 'jump'), false, { plus: P(p, 'affinis') }))));
const hAff = {
  key: 'affinis-inverse', name: 'Affinis Inverse', maker: 'Mathys', type: 'inlay',
  cutDeg: P(155, 'affinisST'),
  faceDeg: [face('155', '155°', P(155, 'affinisST'))],
  meta: meta(M(37, 'affinisST', `${MF}: bowl of the stem`), E(12, 'Not published')),
  stems: [
    ...[6, 7.5, 9, 10.5, 12, 13.5, 15].map((d) => stem(`${d}`, `Cementless ${d}`, E(130, 'Judged from the pictures; length not published', 'affinisST'), P(d, 'affinisST'), 'standard')),
    ...[6, 9, 12, 15].map((d) => stem(`c${d}`, `Cemented ${d}`, E(130, 'Judged from the pictures; length not published', 'affinisST'), P(d, 'affinisST'), 'cemented', true)),
    ...[[6, 180], [9, 200], [12, 200], [7.5, 210], [9, 230], [12, 230]].map(([d, l]) => stem(`r${d}-${l}`, `Revision ${d} x ${l}`, P(l, 'affinisST'), P(d, 'affinisST'), 'long')),
  ],
  medialOffset: medial(5), trays: noTray('The bowl is part of the stem'), inserts: affIns, spacers: [P(9, 'affinisST')],
  retroversion: retro(10, 'affinisST', '0 to 10°'),
  defaults: { stem: '9', tray: 'none', insert: '39-0-CoCr', face: '155' },
  glenoids: ['affinis'], note: 'Two 9 mm spacers can be stacked.',
  technique: [
    tip('The metaglene has two short parallel pegs, a superior locking screw and two lag screws.', 'affinis'),
    tip('An eccentric metaglene allows a more inferior glenosphere to limit notching.', 'affinis'),
    tip('Glenosphere overhang below the scapular neck is used to protect against notching.', 'affinis'),
  ],
};

const urIns = [33, 36, 39, 42].flatMap((d) => [3, 6].flatMap((p) => [false, true].map((c) =>
  insert(`${d}-${p}${c ? 'c' : ''}`, `Ø${d} +${p}${c ? ' constrained' : ''}`, P(d, 'revers'), E(p + 1, 'Rounded lip of the liner above the cup in the pictures', 'revers'),
    d === 33 ? estJump(d) : M(c ? { 36: 12.3, 39: 13.0, 42: 13.9 }[d] : { 36: 9.7, 39: 10.6, 42: 11.4 }[d], 'jump'), c, { plus: P(p, 'revers') }))));
const hUr = {
  key: 'univers-revers', name: 'Univers Revers', maker: 'Arthrex', type: 'inlay',
  cutDeg: P(135, 'revers', '135° or 155° in one universal stem'),
  faceDeg: [face('135', '135°', P(135, 'revers')), face('155', '155°', P(155, 'revers'))],
  meta: meta(E(38, 'SutureCup; its outer diameter is not published'), E(12, 'Not published')), above: P(14.5, 'revers', 'The cup adds 18 mm above the stem top at 135°, up to its lateral edge'), lenRef: { above: 14.5 },
  stems: [
    stem('m5', 'Monoblock 5 (Ø36 cup only)', P(95, 'urST'), P(5.5, 'urST', 'Tip'), 'mono', false, { ap: P(12.6, 'urST'), ml: P(22, 'urST') }),
    ...[[5, 99, 5.5, 11.5, 23.3], [6, 111, 6, 12.6, 25.4], [7, 115, 7.8, 12.6, 25.4], [8, 119, 8.7, 12.6, 26.4], [9, 123, 9.5, 12.6, 27.4], [10, 127, 10.4, 14.5, 28.4], [11, 131, 11.2, 14.5, 29.3], [12, 135, 12, 14.5, 30.3], [13, 139, 13, 17.5, 31.4], [14, 143, 13.8, 17.5, 32.4], [15, 147, 14.6, 17.5, 33.3]].map(([n, l, d, ap, ml]) => stem(`${n}`, `Stem ${n}`, P(l, 'revers'), P(d, 'revers', 'Tip'), 'standard', false, { ap: P(ap, 'revers'), ml: P(ml, 'revers') })),
    ...[[6, 60, 8.9, 12.6, 25.4], [7, 60, 9.8, 12.6, 25.4], [8, 60, 10.8, 12.6, 26.4], [9, 60, 11.8, 12.6, 27.4], [10, 60, 12.8, 14.5, 28.4], [11, 60, 13.8, 14.5, 29.3], [12, 60, 14.7, 14.5, 30.3], [13, 65, 15.7, 17.5, 31.4], [14, 65, 16.7, 17.5, 32.4], [15, 65, 17.7, 17.5, 33.3]].map(([n, l, d, ap, ml]) => stem(`a${n}`, `Apex ${n}`, P(l, 'revers'), P(d, 'revers', 'Tip'), 'short', false, { ap: P(ap, 'revers', 'As the standard stem of this size'), ml: P(ml, 'revers', 'As the standard stem of this size') })),
    ...[[6, 6, 12.6, 25.4], [9, 9.5, 12.6, 27.4], [12, 12, 14.5, 30.3]].map(([n, d, ap, ml]) => stem(`r${n}`, `Revision ${n}`, P(180, 'revers'), E(d, 'As the standard stem of this size'), 'long', false, { ap: E(ap, 'As the standard stem of this size'), ml: E(ml, 'As the standard stem of this size') })),
  ],
  medialOffset: medial(5),
  trays: [...noTray('SutureCup, neutral').map((t) => ({ ...t, cup: true })), ...[[-90, 'front'], [90, 'back']].map(([dir, l]) => tray(`off${dir < 0 ? 'f' : 'b'}`, `SutureCup, 2 mm towards the ${l}`, E(0, 'Inlay design: the insert sits in the stem'), P(2, 'urST', 'Sold as 2 mm left and 2 mm right'), { dir, cup: true }))],
  spacerPlus: 3, inserts: urIns, spacers: [P(6, 'revers'), P(9, 'revers'), P(12, 'revers'), P(15, 'revers')],
  retroversion: retro(20),
  defaults: { stem: '9', tray: 'none', insert: '36-3', face: '135' },
  glenoids: ['univers'], note: 'The SutureCup is a separate part. The 36 cup takes 33, 36 and 39 liners, the 39 cup 39 and 42, the 42 cup 42 and 45. The 33 cup and the 4 mm monoblock are not drawn.',
  technique: [
    tip('One stem body accepts both 135° and 155° cups.', 'revers'),
    tip('The 5 mm monoblock stem takes a 36 mm cup only; 33 mm cups have their own limits.', 'revers'),
    tip('6 mm offset liners have compatibility restrictions; check the guide before using them.', 'revers'),
  ],
};

const medIns = [32, 36, 39, 42].flatMap((d) => [0, 3, 6].map((p) => insert(`${d}-${p}`, `Ø${d} +${p}`, P(d, 'medacta'), E(p + 3, 'Collar of the liner above the cup in the pictures', 'medacta'), M({ 32: 6.4, 36: 7.1, 39: 7.8, 42: 8.4 }[d], 'jump'), false, { plus: P(p, 'medacta') })));
const hMed = {
  key: 'medacta-mss', name: 'Medacta Shoulder System (reverse)', maker: 'Medacta', type: 'inlay',
  cutDeg: P(135, 'medacta'),
  faceDeg: [face('155', '155°', P(155, 'medacta')), face('145', '145°', P(145, 'medacta'))],
  meta: meta(P(37.5, 'medSpec'), P(13, 'medSpec', 'Height of the reverse metaphysis')), lenRef: { above: 11 },
  stems: [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].flatMap((n, i) => [stem(`k${n}`, `Short ${n}`, P([54.1, 55.4, 56.6, 57.9, 59.1, 60.3, 61.6, 62.8, 64.1, 65.3, 66.5][i], 'medSpec', 'Along the axis, without the metaphysis'), P([7.8, 8.9, 9.9, 10.9, 12, 13, 14, 15.1, 16.1, 17.1, 18.2][i], 'medSpec', 'Tip'), 'short'), stem(`${n}`, `Standard ${n}`, P([87, 88.9, 90.7, 92.5, 94.4, 96.2, 98.1, 99.9, 101.8, 103.6, 105.5][i], 'medSpec', 'Along the axis, without the metaphysis'), P([6.5, 7.5, 8.6, 9.6, 10.6, 11.6, 12.6, 13.6, 14.6, 15.6, 16.6][i], 'medSpec', 'Tip'), 'standard')]).concat([160, 200].flatMap((l) => [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map((n) => stem(`l${n}-${l}`, `Long ${n}, ${l} mm`, P(l, 'gudid'), E(n + 0.6, 'As the standard stem of this size'), 'long')))).concat([6, 8, 10, 12, 14, 16].map((n) => stem(`c${n}`, `Cemented ${n}`, E(87 + 1.85 * (n - 6), 'As the standard stem of this size'), E(n + 0.6, 'As the standard stem of this size'), 'cemented', true))),
  medialOffset: medial(5),
  trays: [0, 9].map((p) => tray(`${p}`, `Reverse metaphysis +${p}`, E(p, '+0 taken as flush with the cut'), E(0, 'None'), { plus: P(p, 'gudid'), ...(p ? {} : { cup: true }) })).concat([tray('e', 'Eccentric metaphysis +0, 3 mm to the back', E(0, '+0 taken as flush with the cut'), P(3, 'medEcc', 'Direction not published; the summary likens it to the Delta Xtend, whose offset points to the back'), { plus: P(0, 'gudid'), dir: 90, cup: true })]),
  inserts: medIns, spacers: [],
  retroversion: retro(20, null, 'Retroversion handle offers 0, 20° and neighbouring values'),
  defaults: { stem: 'k10', tray: '0', insert: '36-0', face: '155' },
  glenoids: ['medacta'], note: 'Reverse metaphysis +0/+9 with 0° or ±20° rotation options. The 3 mm offset of the eccentric one is taken to point to the back: its FDA summary likens it to the Delta Xtend.',
  technique: [
    tip('The reverse metaphysis is oriented for a 155° inclination; rotating the liner gives 145°.', 'medacta'),
    tip('Use the retroversion rod to check the trial humeral component before final seating.', 'medacta'),
    tip('Metaphyses with ±20° rotation correct retroversion when needed.', 'medacta'),
  ],
};

export const HUMERI = [hIsaInlay, hIsaOnlay, hHum2, hV135, hAetos, hFlex, hPerform, hXtend, hUnite, hSmr, hPrima, hComp, hIdent, hEq, hTm, hRsp, hAff, hUr, hMed];

// ═══ PYROCARBON HEMIARTHROPLASTY ══════════════════════════════════════════════════════════════════════════════
const pyrHead = (d, h, src, ecc = []) => ({ id: `${d}x${h}`, label: `${d} x ${h}`, d: P(d, src), h: P(h, src), ecc });
const flexHeads = [[39, 14], [41, 15], [43, 16], [46, 17], [48, 18], [50, 16], [50, 19], [52, 19], [52, 23], [54, 23]].map(([d, h]) =>
  pyrHead(d, h, 'gudid', [P(1.5, 'gudid', 'Low offset'), P(d <= 43 ? 3.5 : 4.0, 'gudid', 'High offset')]));
export const HEMIS = [
  {
    key: 'flex-pyc', name: 'Tornier pyrocarbon head on Ascend Flex', maker: 'Tornier / Stryker', type: 'stemmed', material: 'pyrocarbon',
    heads: flexHeads, stems: flexStems, proud: P(2, 'pycReview', 'Metal tray of 1.5 mm under the pyrocarbon and a gap of 0.5 mm to the stem'),
    angles: [['A', 127.5], ['B', 132.5], ['C', 137.5]].map(([a, v]) => face(a, `Stem ${a}`, P(v, 'gudid'))),
    defaults: { head: '46x17', stem: '5B', angle: 'B' },
    note: 'Pyrocarbon head: check availability and indications in your country. It stands about 2 mm prouder than a metal head of the same size; that is part of this plan.',
    technique: [
      tip('The head stands about 2 mm prouder than a metal head or trial of the same size; several authors therefore advise a smaller head.', 'pycReview'),
      tip('Stems come in three neck angles: A 127.5°, B 132.5° and C 137.5°.', 'gudid'),
      tip('Each head size comes with low (1.5 mm) and high (3.5 or 4 mm) offset.', 'gudid'),
      tip('Heads run from 39x14 to 54x23 mm.', 'gudid'),
    ],
  },
  {
    key: 'pyrotitan', name: 'PyroTITAN resurfacing', maker: 'Integra', type: 'resurfacing', material: 'pyrocarbon',
    heads: [[38, 14], [41, 15], [41, 18], [44, 16], [44, 19], [47, 17], [47, 20], [50, 18], [50, 21], [53, 19], [53, 22], [56, 21]].map(([d, h]) => pyrHead(d, h, 'pyroFSN')),
    stems: null, angles: [],
    defaults: { head: '47x17' },
    note: 'All lots were recalled in July 2013 after implant fractures and later released again with a new proof test. Check the regulatory status in your country.',
    technique: [
      tip('Check the current field safety notice and regulatory status of the device before planning its use.', 'pyroFSN'),
      tip('Size by diameter and height to restore the native head; several heights per diameter exist.', 'pyroFSN'),
      tip('Resurfacing has no stem: the head seats over the prepared native head.', 'pyroFSN'),
    ],
  },
];

// ═══ PRESETS ══════════════════════════════════════════════════════════════════════════════════════════════════
// A retentive liner has a higher rim round the same bowl: the ball stays where it is with the standard liner of that thickness.
for (const hs of HUMERI) for (const i of hs.inserts) if (i.constrained) {
  const n = (x) => (x && typeof x === 'object' ? x.v : x), u = hs.inserts.find((x) => !x.constrained && n(x.d) === n(i.d) && n(x.plus) === n(i.plus) && n(x.angle) === n(i.angle) && x.meta === i.meta); if (!u) continue; const h = round(n(u.h) + n(i.jump) - n(u.jump)); if (Math.abs(h - n(i.h)) > 0.2) i.h = E(h, 'Higher rim of the retentive liner; same bowl as the standard one');
}

const preset = (id, label, glenoid, humerus, priority, tag = 'reverse', registry) => ({ id, label, glenoid, humerus, tag, priority, ...(registry ? { registry } : {}) });
export const PRESETS = [
  preset('isa-inlay', 'MoveUp isa Inlay', 'isa', 'isa-inlay', 1),
  preset('isa-onlay', 'MoveUp isa Onlay', 'isa', 'isa-onlay', 2),
  preset('humelock2', 'FX Humelock II Reversible', 'fx-rsa', 'humelock2', 3),
  preset('fx-v135', 'FX V135', 'fx-rsa', 'fx-v135', 4),
  preset('aetos', 'S+N AETOS', 'aetos', 'aetos', 5),
  preset('flex-perform', 'Ascend Flex + Perform Reversed', 'perform-rev', 'ascend-flex', 6),
  preset('flex-aeq', 'Ascend Flex + Aequalis Reversed II', 'aeq-rev2', 'ascend-flex', 7),
  preset('perform', 'Perform Humeral + Perform Reversed', 'perform-rev', 'perform', 8),
  preset('delta-xtend', 'Delta Xtend', 'delta-xtend', 'delta-xtend', 9),
  preset('smr', 'Lima SMR', 'smr', 'smr', 10),
  preset('prima', 'Lima PRIMA', 'prima', 'prima', 10.5),
  preset('comprehensive', 'ZB Comprehensive', 'comprehensive', 'comprehensive', 11),
  preset('identity', 'ZB Identity', 'comprehensive', 'identity', 12.5),
  preset('equinoxe', 'Exactech Equinoxe', 'equinoxe', 'equinoxe', 12),
  preset('global-unite', 'Global Unite (fracture)', 'delta-xtend', 'global-unite', 13),
  preset('tm-reverse', 'Trabecular Metal Reverse', 'tm-reverse', 'tm-reverse', 14),
  preset('rsp-altivate', 'DJO RSP / AltiVate', 'rsp', 'rsp-altivate', 15),
  preset('affinis', 'Mathys Affinis Inverse', 'affinis', 'affinis-inverse', 16),
  preset('univers', 'Arthrex Univers Revers', 'univers', 'univers-revers', 17),
  preset('medacta', 'Medacta MSS', 'medacta', 'medacta-mss', 18),
  { id: 'flex-pyc', label: 'Ascend Flex pyrocarbon hemi', glenoid: null, humerus: 'flex-pyc', tag: 'hemi', priority: 19 },
  { id: 'pyrotitan', label: 'PyroTITAN resurfacing', glenoid: null, humerus: 'pyrotitan', tag: 'hemi', priority: 20 },
];

// ═══ helpers ══════════════════════════════════════════════════════════════════════════════════════════════════
export const glenoid = (key) => GLENOIDS.find((g) => g.key === key) || null;
export const humerus = (key) => HUMERI.find((h) => h.key === key) || null;
export const hemi = (key) => HEMIS.find((h) => h.key === key) || null;
export const val = (x) => (x && typeof x === 'object' && 'v' in x ? x.v : x);
/** Screw holes of a plate, seen from the front: [{ id, x (superior), y (anterior), label? }]. A plate lists its own; else four (or two) on a circle. */
export function holesOf(sys, plate) {
  const own = (plate && plate.holes) || sys.screws.holes; if (own) return own; const r = val(sys.screws.holeR), l = [{ id: 'S', x: r, y: 0 }, { id: 'I', x: -r, y: 0 }]; return sys.screws.n === 2 ? l : [...l, { id: 'A', x: 0, y: r }, { id: 'P', x: 0, y: -r }];
}
/** Does a liner of this diameter go into the tray? trayFor: the tray itself, or the nearest one that takes it. */
/** Polyethylene spheres go with metal (or ceramic) liners and metal spheres with polyethylene ones, in systems that have both. */
export const pairs = (sph, ins) => Boolean(sph && sph.poly) === Boolean(ins.metal);
/** Lengths of the central screw that fit the plate with a post of length l; none if the post is too long to have a hole. */
export function centralLengths(sys, plate, l) { const cs = sys.centralScrew; if (!cs || !/screw/.test(plate.post.type) || (plate.post.screwMax && l > plate.post.screwMax)) return []; return plate.post.screwMax ? cs.lengths.filter((x) => x >= l + 8) : cs.lengths; }
export const trayTakes = (tray, D, poly = false) => !tray || ((!tray.takes || tray.takes.includes(D)) && (tray.metal == null || tray.metal === Boolean(poly)));
export function trayFor(hs, id, D, poly = false) { const l = hs.trays, t = l.find((x) => x.id === id) || l[0]; if (trayTakes(t, D, poly)) return t.id; const far = (x) => Math.abs(val(x.h) - val(t.h)) + 2 * Math.abs((val(x.ecc) || 0) - (val(t.ecc) || 0)) + (x.dir !== t.dir ? 1 : 0); const o = l.filter((x) => trayTakes(x, D, poly)).sort((a, b) => far(a) - far(b))[0]; return (o || t).id; }
/** Does a neck angle (body, epiphysis or cup) go with this sphere size and stem? */
export const faceFits = (f, D, stem = null) => (!f.takes || f.takes.includes(D)) && (!f.stems || !stem || f.stems.includes(stem.variant));
/** Does a glenosphere go on a baseplate? Some systems have families of plates (small, standard ...) with their own spheres. */
export const fits = (plate, sph) => !sph.fits || (Array.isArray(sph.fits) ? sph.fits : [sph.fits]).includes((plate && plate.family) || 'std');
/** Screw that goes into a hole: the system's kinds (locking, non-locking ...) or the only one it has. lock: half angle of the cone it may be aimed in, 0 = one fixed direction. */
export function screwKind(sys, hole = {}, id = null) {
  const sc = sys.screws, all = hole.kinds || sc.kinds, k = all ? all.find((x) => x.id === id) || all[0] : {};
  return { id: k.id || null, d: val(k.d || hole.d || sc.d), lock: k.lock != null ? val(k.lock) : hole.lock ?? val(sc.lockAngle), away: k.away != null ? val(k.away) : 0, lengths: k.lengths || hole.lengths || sc.lengths };
}
/** A round augmented plate is turned as a whole: its holes go round with the augment. They keep the name of the place they are nearest to. */
export function turnedHoles(sys, plate, augDir) {
  const H = holesOf(sys, plate), w = plate.wedge; if (!w || w.dir != null || !plate.d || H.length !== 4) return H;
  const t = ((((augDir - (w.at || 0) + 45) % 90) + 90) % 90) - 45; if (!t) return H; const c = Math.cos((t * Math.PI) / 180), s = Math.sin((t * Math.PI) / 180); return H.map((h) => ({ ...h, x: h.x * c - h.y * s, y: h.x * s + h.y * c }));
}
/** Place of a hole on the plate as it lies, in words. */
export const holeName = ({ x, y }) => HOLE_NAMES[['S', 'SA', 'A', 'IA', 'I', 'IP', 'P', 'SP'][(Math.round(Math.atan2(y, x) / (Math.PI / 4)) + 8) % 8]];
export const HOLE_IDS = ['S', 'SA', 'SP', 'A', 'P', 'IA', 'IP', 'I'];
export const HOLE_NAMES = { S: 'Superior', I: 'Inferior', A: 'Anterior', P: 'Posterior', SA: 'Superior anterior', SP: 'Superior posterior', IA: 'Inferior anterior', IP: 'Inferior posterior' };
