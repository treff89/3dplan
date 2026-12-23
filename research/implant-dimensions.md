# Implants: sizes and shapes, and where they come from

Every dimension in `src/implants/catalogue.js` is marked `published`, `measured` or `estimated`, with a source, and with a note when it was estimated. Research date: December 2026. **This is a planning aid: check sizes against the maker's templates.**

- **Published**: a number printed by the maker (technique, catalogue, FDA device records) or in a paper.
- **Measured**: read off a dimensioned drawing or a picture in one of those documents, scaled by a known size. Expect an error of about 5 to 10%.
- **Estimated**: neither was found.

## How the shapes are made

No maker publishes its design files. Each component is built in the app as a solid body (`src/implants/designs/`) from the published and measured dimensions, the drawings and pictures in the surgical techniques, and patents where they show the part (Perform, PyroTITAN). No manufacturer drawing, picture or file is part of this repository.

- **To size**: diameters, lengths, screw hole positions, wedges, cut angles, sphere radius and centre, tray diameters, liner height, and which part lies above or below the cut. `test/designs.js` builds every size of every component and checks plate outline, sphere, stem length and diameter, tray, head and liner radius against the catalogue, and that every part is a closed solid.
- **By eye**: the cross-section of most stems (front-to-back width is rarely published), rounding, flutes, suture holes and surface finish.

The same shapes are used in the 3D view, on the X-ray and slices, in the motion test, in the check whether the stem stays inside the bone, and in the 3D print files.

## What is modelled

| System | Glenoid side | Humeral side |
|---|---|---|
| MoveUp isa | Round Ø26 plate, 6.5 mm thick, whose side wall is the taper for the sphere; four holes in a cross turned to one o'clock; peg with central screw; augments across the whole plate. | Inlay: one-piece stem with a bowl inside the metaphysis, liner almost flush with the cut. Onlay: short curved stem ending flat at the cut, tray on top of the bone. |
| FX Humelock II, V135, Humelock Reversed | Ø24 plate with a dished face, four countersunk holes with lobed threads at 12, 3, 6 and 9 o'clock, coated back and hollow peg. | One-piece cup (polyethylene in a metal shell) standing entirely on the stem face. Humelock II: narrow stem with a central peg. V135 and Reversed: large epiphysis in the metaphysis, lateral fin with suture holes, two distal locking holes. |
| Smith+Nephew AETOS | Thick round drum with a raised lip, four countersunk holes in a cross and a hex in the middle; porous back and post, with post extensions. | Short stem with a collar ring at the cut and a porous metaphysis. The liner plugs into the collar and stands well above the cut. |
| Tornier Perform glenoid | Raised smooth taper with a recessed face, locking rings in the upper and lower holes, porous back, hollow boss with a central screw or post. The 29 mm plate is stepped; half and full wedges. | - |
| Tornier Perform stem | - | Collar face at the cut with a shallow bowl; the liner body stands above it. Porous metaphysis, polished tip. |
| Tornier Ascend Flex | - | Short curved stem with a flat polished face and a taper hole. Reverse: tray and angled liner on top of the cut. Hemi: pyrocarbon head on the same taper. |
| Aequalis Reversed II | Thick flat Ø29 disc, integral ribbed peg, four holes in a cross. | (used with Ascend Flex) |
| Delta Xtend | Flat round metaglene with a slightly convex coated back, ribbed hollow peg; upper and lower locking screws with expanding heads. | 155° bowl sunk flush into the metaphysis. Monobloc cemented with a fin, or modular: epiphysis on a coated, fluted stem. |
| Global Unite | (Delta Xtend metaglene) | Fracture epiphysis with a collar of twelve suture holes and side windows, on a stem with a trapezoidal top. |
| SMR | Metal back with two straight sides, one large porous peg and an upper and lower screw; the connector fixes the sphere. | Modular: finned, cemented or long conical stem, separate flared reverse body in the metaphysis, liner in the body. |
| Comprehensive | Thin flat disc, porous rim and back, large central hole with boss and 6.5 mm screw, four equal threaded holes. | Onlay: tapered stem with a small oval face at the cut; 44 mm standard or 40 mm mini tray entirely above the bone (peg into the stem); 12° wedge bearing on the tray. |
| Equinoxe | 25.4 × 33.8 mm plate with straight sides, curved back, bone cage, six screw holes. | Onlay: platform stem with an inclined face at the cut, adapter tray and wedge liner on top. |
| Trabecular Metal Reverse | Dark porous pad with a porous peg and a raised titanium cylinder for the sphere; upper and lower screws. | One-piece stem with its own cup, rim flush with the cut, porous dark metaphysis; spacers of 9 and 12 mm. |
| RSP / AltiVate | Thin round plate with an integral 6.5 mm screw and a taper post in front; four screws in a square. Sphere with a straight skirt. | Stem with a tapered neck and lateral fin; separate metal shell (neutral, +4, +8) with a 4 mm liner. |
| Affinis Inverse | Round plate with a tab on top for the upper locking screw, two lag screws at the sides, two pegs. Polyethylene sphere. | One-piece stem and bowl flush with a 155° cut; metal or ceramic inlay with a small lip. |
| Univers Revers | Drum with four large holes and four small instrument holes; porous conical back with a screw or post. | Universal stem with a separate suture cup at 135° or 155° in the metaphysis; liner above the rim. |
| Medacta | Dished face with a raised lip; 22 and 24.5 mm plates have an upper and lower screw, the 27 mm plate has four; long ribbed peg. | Stem cut at 135° with a separate shallow cup inclined to it, fixed by a screw; liner clipped into the cup. |
| PyroTITAN | - | One-piece pyrocarbon cap with a cross-shaped stem, on the shaped native head. |

## Dimension counts

| Side | System | Published | Measured | Estimated |
|---|---|---|---|---|
| glenoid | isa Reverse glenoid | 56 | 6 | 4 |
| humerus | isa Inlay reverse | 84 | 0 | 39 |
| humerus | isa Onlay reverse | 39 | 0 | 51 |
| glenoid | FX reverse glenoid (Ø24) | 120 | 17 | 5 |
| humerus | Humelock II Reversible | 54 | 0 | 14 |
| humerus | V135 / Humelock Reversed | 120 | 0 | 26 |
| glenoid | AETOS reverse glenoid | 60 | 9 | 14 |
| humerus | AETOS | 49 | 21 | 23 |
| glenoid | Perform Reversed glenoid | 56 | 31 | 46 |
| humerus | Ascend Flex reversed | 202 | 43 | 81 |
| glenoid | Aequalis Reversed II glenoid | 10 | 2 | 5 |
| humerus | Perform Humeral (reversed) | 83 | 36 | 5 |
| glenoid | Delta Xtend metaglene | 77 | 9 | 71 |
| humerus | Delta Xtend | 57 | 8 | 13 |
| glenoid | SMR Reverse glenoid | 74 | 5 | 19 |
| humerus | SMR Reverse | 118 | 11 | 37 |
| glenoid | Comprehensive Versa-Dial glenoid | 39 | 7 | 32 |
| humerus | Comprehensive Reverse | 173 | 18 | 37 |
| glenoid | Equinoxe glenoid plate | 41 | 9 | 28 |
| humerus | Equinoxe reverse | 81 | 11 | 40 |
| humerus | Global Unite (reverse fracture) | 46 | 8 | 17 |
| glenoid | Trabecular Metal Reverse glenoid | 7 | 1 | 9 |
| humerus | Trabecular Metal Reverse | 41 | 13 | 19 |
| glenoid | RSP / AltiVate glenoid | 24 | 2 | 32 |
| humerus | RSP / AltiVate reverse | 92 | 16 | 27 |
| glenoid | Affinis Inverse glenoid | 8 | 3 | 12 |
| humerus | Affinis Inverse | 63 | 19 | 33 |
| glenoid | Univers Revers Modular Glenoid | 86 | 0 | 42 |
| humerus | Univers Revers | 124 | 12 | 26 |
| glenoid | Medacta reverse glenoid | 20 | 7 | 16 |
| humerus | Medacta Shoulder System (reverse) | 29 | 12 | 42 |
| hemi | Tornier pyrocarbon head on Ascend Flex | 151 | 0 | 54 |
| hemi | PyroTITAN resurfacing | 24 | 0 | 0 |

Counted per size, so one unknown value can appear many times. Some "estimated" entries are zero by definition, such as the extra lateralisation of a flat plate.

## Still estimated, and how each value was reached

**isa Inlay reverse** (humerus)
- meta depth: Metaphyseal depth not published
- stems shaft diameter: Revision diameters Ø8-16; step assumed
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: The 2 mm insert is flush with the cut on the lateral side (published); its 12.5° wedge raises the middle of the rim about 4 mm
- inserts liner depth: Cup depth not published for this system; about 0.21 x sphere diameter (standard reverse liners)
- retroversion: Technique uses a retroversion rod; value not extracted

**isa Onlay reverse** (humerus)
- meta depth: Metaphyseal depth not published
- stems length: Inferred from reference numbers 6601..9809
- stems shaft diameter: Distal diameter assumed as for the Inlay
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- trays diameter: As wide as the liner in the pictures
- inserts height: Tray and insert together shift the humerus 6.5 mm further lateral than the inlay (published), which gives this rim height
- inserts liner depth: Cup depth not published for this system; about 0.21 x sphere diameter (standard reverse liners)
- retroversion: Technique uses a retroversion rod; value not extracted

**Humelock II Reversible** (humerus)
- meta diameter: Outer diameter of the cup, judged from the pictures
- meta depth: Not found
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: The one-piece cup stands on the stem face: label + the published 7 mm depth of the dish; 10 to 15 mm measured on figures

**V135 / Humelock Reversed** (humerus)
- meta diameter: Epiphysis code 32/36/40 read as diameter
- meta depth: Not found
- stems length: As the V135: same hole spacing in the figures
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: The one-piece cup stands on the stem face: label + the published 8 mm depth of the dish; 10 to 15 mm measured on figures

**AETOS reverse glenoid** (glenoid)
- screws lockAngle: Polyaxial range not published; typical value
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published

**AETOS** (humerus)
- stems length: Published for size 4; the other sizes look equally long
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts liner depth: Cup depth not published for this system; about 0.21 x sphere diameter (standard reverse liners)
- retroversion: Not found; common 20° default

**Perform Reversed glenoid** (glenoid)
- baseplates lOptions: 10 mm boss (measured) + 7 mm press-fit post
- baseplates lOptions: 10 mm boss (measured) + 15 mm press-fit post
- spheres centre of rotation: Assumed standard sphere COR 2 mm + the published 3 mm
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published
- spheres centre of rotation: Centre of rotation not published; inferred from design type (medialised vs lateralised)

**Ascend Flex reversed** (humerus)
- meta depth: Not published
- stems shaft diameter: Distal diameter not published; graded
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts liner depth: Taken from the measured Perform Reversed liners
- retroversion: Not found; common 20° default

**Aequalis Reversed II glenoid** (glenoid)
- spheres centre of rotation: Grammont-style medialised design
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published

**Perform Humeral (reversed)** (humerus)
- meta depth: Not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- retroversion: Cut guide offers 10/20/30° and native; 20° default

**Delta Xtend metaglene** (glenoid)
- baseplates diameter: 7.5 mm drill + press fit
- baseplates lOptions: Label +10 mm, read as added to the 13.5 mm peg
- baseplates lOptions: Label +15 mm, read as added to the 13.5 mm peg
- baseplates angle: GUDID lists a half wedge without the angle
- baseplates angle: GUDID lists a full wedge without the angle
- spheres centre of rotation: Grammont-style: centre on the bone face
- spheres depth past the equator: Slightly less than a hemisphere, as pictured
- spheres centre of rotation: Grammont-style
- spheres offset: Delta Xtend eccentric offset value not found
- spheres centre of rotation: Centre moved by the published lateralisation label
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published
- spheres offset: Eccentric offset value not found

**Delta Xtend** (humerus)
- meta diameter: Epiphysis diameter not published; matches size 1 cup
- meta depth: Not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: Rim height above the cut assumed equal to the size label
- inserts height: As the +6 cup

**SMR Reverse glenoid** (glenoid)
- baseplates width, baseplates height: Graded from Small and Standard; the Large size was not found
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published
- spheres offset: Secondary source: 4 mm offset from the metal-back axis

**SMR Reverse** (humerus)
- meta depth: Not published
- medialOffset: From the published centre of rotation, 12 mm medial to the stem axis
- trays offset: No offset published
- trays offset: None
- inserts height: From the published centre of the Ø36 sphere, 42 mm above and 12 mm medial to the stem junction
- inserts liner depth: Retentive depth not measured
- inserts liner depth: Cup depth not published for this system; about 0.21 x sphere diameter (standard reverse liners)
- inserts height: As the Ø36 liner; short/medium/long heights not published
- inserts plus: Label only

**Comprehensive Versa-Dial glenoid** (glenoid)
- spheres centre of rotation: Standard centre assumed 3 mm lateral; +3/+6 increments are published
- spheres offset: Fixed offset, value not published
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published
- spheres offset: Dial offset 1.5-3.5 mm (published range), mid value
- spheres offset: Versa-Dial offset adjustable 0.5-4.5 mm (published), mid value

**Comprehensive Reverse** (humerus)
- meta depth: Not published
- stems length: Micro length not published in sources read
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: From the published 5 mm between cut and cup with the thinnest tray and bearing; 8 mm measured on the 44-36 bearing
- inserts liner depth: Cup depth not published for this system; about 0.21 x sphere diameter (standard reverse liners)

**Equinoxe glenoid plate** (glenoid)
- spheres centre of rotation: Taken from the published 38/42 value
- spheres depth past the equator: As the 38 and 42
- spheres centre of rotation: Standard 3.6 + assumed 4 mm; GUDID lists a lateralised sphere without the value

**Equinoxe reverse** (humerus)
- meta depth: Not published
- trays offset: Tray offset not published
- inserts height: The bottom of the cup lies level with the rim of the tray in the published section
- inserts liner depth: Interpolated from the published 38/42/46 depths

**Global Unite (reverse fracture)** (humerus)
- cutDeg: Built on the Delta Xtend design
- faceDeg v: As Delta Xtend
- meta diameter, meta depth: Not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: Rim height above the cut assumed equal to the size label
- inserts height: As the +6 cup
- spacers: Delta Xtend spacer assumed compatible
- retroversion: As Delta Xtend (0-10°)

**Trabecular Metal Reverse glenoid** (glenoid)
- baseplates diameter: 7.5 mm drill used
- screws holeR: Inside the taper boss, as pictured
- spheres centre of rotation: Centre of rotation not published; inferred from design type (medialised vs lateralised)
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published

**Trabecular Metal Reverse** (humerus)
- cutDeg: Standard liner trial = "60°", i.e. read as 150° neck-shaft
- faceDeg v: "60°" liner read as 90+60
- faceDeg v: "65°" liner read as 90+65
- meta depth: Not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: Liner flange seen above the cup in the pictures

**RSP / AltiVate glenoid** (glenoid)
- baseplates backR: Slightly convex back; radius not published
- spheres centre of rotation: Offset labels are published; the absolute centre position is recalled from RSP biomechanics literature and was not verified
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published

**RSP / AltiVate reverse** (humerus)
- cutDeg: RSP is generally described as a 135° humeral component; not confirmed in the sources read
- faceDeg v: See cutDeg
- meta diameter: Shell diameter judged from the pictures
- meta depth: Not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- trays height: Additional shell offset relative to neutral
- trays offset: Concentric
- inserts height: The insert shows as a band above the shell in the pictures

**Affinis Inverse glenoid** (glenoid)
- baseplates thickness, baseplates diameter: Judged from the pictures
- spheres centre of rotation: Grammont-style
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published

**Affinis Inverse** (humerus)
- meta depth: Not published
- stems length: Judged from the pictures; length not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: The lip of the inlay stands a little above the bowl

**Univers Revers Modular Glenoid** (glenoid)
- spheres centre of rotation: Centre of rotation not published; inferred from design type (medialised vs lateralised)
- spheres depth past the equator: Cap 1.7 mm lower than a hemisphere, measured on the Universal Glenoid sphere drawing
- spheres centre of rotation: Assumed base 2 mm + published 4
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published

**Univers Revers** (humerus)
- meta diameter: SutureCup; its outer diameter is not published
- meta depth: Not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: Rounded lip of the liner above the cup in the pictures
- inserts liner depth: Cup depth not published for this system; about 0.21 x sphere diameter (standard reverse liners)
- retroversion: Not found; common 20° default

**Medacta reverse glenoid** (glenoid)
- screws diameter: Peripheral screw diameter not found
- spheres centre of rotation: Centre of rotation not published; inferred from design type (medialised vs lateralised)
- spheres offset: Eccentric by design; 2 mm measured on the 39 mm drawing
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published

**Medacta Shoulder System (reverse)** (humerus)
- meta diameter: Judged from the pictures
- meta depth: Not published
- stems length: Stem lengths not found; short stem assumed
- stems shaft diameter: Size taken as distal diameter
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- trays height: +0 taken as flush with the cut
- trays offset: None
- inserts height: Collar of the liner above the cup in the pictures
- retroversion: Retroversion handle offers 0, 20° and neighbouring values

**Tornier pyrocarbon head on Ascend Flex** (hemi)
- stems shaft diameter: Distal diameter not published; graded

## Not found

- isa: tray and liner outer diameters, Onlay stem lengths, stem cross-sections. No 510(k) or patent was found.
- FX: cup heights and diameters as numbers, stem cross-sections.
- AETOS: stem lengths of sizes 0 to 3, liner diameters. The published 7 mm lateralisation is used, although the pictures suggest about 5 mm.
- SMR: the Large metal back (graded from Small and Standard), diameters of body and liner.
- Comprehensive: length of the Micro stem, wedge angles of the augmented plates in degrees.
- RSP: centre-of-rotation offsets in a source by the maker. The enovis.com site refuses automated access. One brochure gives 150° for the old monobloc stem; 135° is used.
- Affinis: length of the standard stem, plate thickness and peg sizes. The mathysmedical.com site refuses automated access; a technique hosted by a hospital was used.
- Medacta: stem lengths, metaphysis and liner diameters.
- PyroTITAN: stem length and skirt depth per size.

## Sources

| Source | Used for | Link |
|---|---|---|
| MoveUp isa catalogue I.446es (MBA distributor) | isa Reverse glenoid, isa Inlay reverse, isa Onlay reverse | https://www.mba.eu/wp-content/uploads/2022/03/MOVE-UP-I.446es-Catalogo-ISA-V3-WEB.pdf |
| MoveUp isa Inlay reverse surgical technique I.428es | isa Reverse glenoid | https://www.mba.eu/wp-content/uploads/2022/03/MOVE-UP-I.428es-Inlay-Reverse-TQ-W.pdf |
| Flush polyethylene (isa), JSEA 2026 | isa Inlay reverse | https://doi.org/10.1016/j.jsea.2026.100056 |
| FX Solutions Humelock Reversed surgical technique / reverse range | FX reverse glenoid (Ø24), Humelock II Reversible, V135 / Humelock Reversed | https://www.fxsolutions.fr/ |
| FX Humelock II cementless surgical techniques, hemi and reversible | Humelock II Reversible | https://www.fxshouldersolutions.com/IMG/pdf/fxs-brochure-humelock_ii-global-3.4.22.pdf |
| FX Solutions 510(k) K193394 (cups 32/36/40, 135/145 adapter) | Humelock II Reversible, V135 / Humelock Reversed | https://www.accessdata.fda.gov/cdrh_docs/pdf19/K193394.pdf |
| Smith+Nephew AETOS Shoulder System surgical technique (84 pp) and design rationale 38729 | AETOS reverse glenoid, AETOS | https://smith-nephew.stylelabs.cloud/api/public/content/71c81f810d3c48388b80cce0eb6f574e?download=true |
| FDA GUDID device records (catalogue number, description, sizes) | AETOS reverse glenoid, AETOS, Ascend Flex reversed, Perform Humeral (reversed), Delta Xtend metaglene, Delta Xtend, SMR Reverse glenoid, SMR Reverse, Equinoxe glenoid plate, Equinoxe reverse, Global Unite (reverse fracture), RSP / AltiVate glenoid, RSP / AltiVate reverse, Medacta Shoulder System (reverse), Tornier pyrocarbon head on Ascend Flex | https://accessgudid.nlm.nih.gov/ |
| Smith+Nephew AETOS Shoulder System product page | AETOS | https://www.smith-nephew.com/en/health-care-professionals/products/orthopaedics/aetos-shoulder-system |
| Stryker Tornier Perform Reversed Glenoid operative technique AP-012146 | Perform Reversed glenoid | https://www.stryker.com/content/dam/stryker/trauma-and-extremeties/products/tornier-perform-reversed-glenoid-reversed-augmented-glenoid/resources/Tornier%20Perform%20Reversed%20Glenoid%20operative%20technique.pdf |
| Tornier Flex Shoulder System operative technique AP-011040 | Ascend Flex reversed | https://www.stryker.com/content/dam/stryker/trauma-and-extremeties/products/tornier-flex/resources/Tornier%20Flex%20Shoulder%20System%20Operative%20Technique.pdf |
| Liner jump height of rTSA systems measured in mediCAD, Bone Jt Open 2024 (Tables II/III) | Ascend Flex reversed, Perform Humeral (reversed), Delta Xtend, SMR Reverse, Comprehensive Reverse, Equinoxe reverse, Global Unite (reverse fracture), Trabecular Metal Reverse, RSP / AltiVate reverse, Affinis Inverse, Univers Revers, Medacta Shoulder System (reverse) | https://doi.org/10.1302/2633-1462.510.BJO-2024-0100.R1 |
| Tornier Aequalis Reversed (II) surgical technique | Aequalis Reversed II glenoid | https://faculty.washington.edu/alexbert/Shoulder/Surgery/TornierAequalisReversedTechnique.pdf |
| Stryker Tornier Perform Humeral System stem operative technique AP-012819D | Perform Humeral (reversed) | https://www.stryker.com/content/dam/stryker/trauma-and-extremeties/products/tornier-perform/documents/AP-012819D%20PERFORM%20Stem_Op%20Tech.pdf |
| DELTA XTEND surgical technique (DePuy Synthes, 60 pp): sections, stem length table | Delta Xtend metaglene, Delta Xtend | https://www.ortomedic.no/wp-content/uploads/2019/01/Delta-Xtend-Surgical-Technique.pdf |
| DePuy Delta Xtend reverse shoulder surgical technique | Delta Xtend metaglene, Delta Xtend, Global Unite (reverse fracture) | https://faculty.washington.edu/alexbert/Shoulder/Surgery/DPY_DeltaXtend_SurgTech_0612-53-505.pdf |
| Lima SMR TT Metal Back surgical technique (dimensioned drawings p30-31) | SMR Reverse glenoid | https://enovis-surgical.com/repo/storage/3377/file/B-1375-23-021-1_042100_SRT_SMR-TT-METAL-BACK_EN_US-only_V2.pdf |
| Lima SMR primary surgical technique (incl. lateralised connector table p72) | SMR Reverse glenoid, SMR Reverse | https://limacorporate.com/repo/storage/4157/file/B-1304-23-03J-1_122300_SRT_SMR-SYSTEM_EN_AU-only_Mach3.pdf |
| Zimmer Biomet Japan Comprehensive reverse brochure C3081-2 (stem lengths) | Comprehensive Versa-Dial glenoid, Comprehensive Reverse | https://www.zimmerbiomet.com/content/dam/zimmer-biomet-japan/Health%20Care%20Professionals/surgical-techniques/shoulder/C3081-2.pdf |
| Zimmer Biomet Comprehensive Reverse Shoulder surgical technique | Comprehensive Versa-Dial glenoid, Comprehensive Reverse | https://faculty.washington.edu/alexbert/Shoulder/Surgery/BiometCompReverse.pdf |
| Zimmer Biomet Comprehensive Reverse Shoulder System brochure 2165.1 | Comprehensive Versa-Dial glenoid, Comprehensive Reverse | https://www.ZimmerBiomet.com/content/dam/zb-corporate/en/products/specialties/shoulder/comprehensive-reverse-shoulder-system-mini-humeral-tray/2165.1-GLBL-en%20Comprehensive%20Reverse%20Shoulder%20System%20Brochure-digital.pdf |
| Exactech Equinoxe reverse operative technique 718-04-30 Rev C (System Specifications, p5) | Equinoxe glenoid plate, Equinoxe reverse | https://faculty.washington.edu/alexbert/Shoulder/Surgery/ExactechEquinoxeReverseTech.pdf |
| DePuy Synthes Global Unite Reverse Fracture design rationale | Global Unite (reverse fracture) | https://www.winglet-community.com/sites/winglet.live/files/education_downloads/Global_Unite_Fracture.pdf |
| Zimmer Trabecular Metal Reverse Shoulder System surgical technique | Trabecular Metal Reverse glenoid, Trabecular Metal Reverse | https://faculty.washington.edu/alexbert/Shoulder/Surgery/ZimmerTrabecular_Metal_Reverse_Shoulder_System_Surgical_Technique.pdf |
| DJO/Encore Reverse Shoulder Prosthesis surgical technique | RSP / AltiVate glenoid, RSP / AltiVate reverse | https://faculty.washington.edu/alexbert/Shoulder/Surgery/Encore-DJO%20RSP.pdf |
| Effect of RSA glenoid baseplate central fixation on micromotion and bone stress, JSES Int 2020 (Table II) | RSP / AltiVate glenoid | https://doi.org/10.1016/j.jseint.2020.07.004 |
| Mathys Affinis Inverse surgical technique 336.020.019 (2011), third-party copy | Affinis Inverse glenoid, Affinis Inverse | https://www.cambridgeorthopaedics.com/easytrauma/classification/surgtech/mathys/manuals/OP-Technik_Affinis_Inverse_E.pdf |
| Inverted-bearing reverse prosthesis (Affinis Inverse) 2-year results, Arch Orthop Trauma Surg 2015 | Affinis Inverse glenoid, Affinis Inverse | https://doi.org/10.1007/s00402-014-2135-0 |
| Arthrex Univers Revers Modular Glenoid System surgical technique (key dimensions p20) | Univers Revers Modular Glenoid | https://www.arthrex.com/resources/LT1-00112-EN/univers-revers-modular-glenoid-system |
| Arthrex Univers Revers surgical technique / system pages | Univers Revers Modular Glenoid, Univers Revers | https://www.arthrex.com/resources/surgical-technique-guide/aZ9Agh2YlE-8KwF2qtdqVA/univers-revers-shoulder-system |
| Medacta Shoulder System reverse surgical technique | Medacta reverse glenoid, Medacta Shoulder System (reverse) | https://media.medacta.com/media/998112us-rev07.pdf |
| Integra PyroTITAN field safety notice (Danish Medicines Agency) | PyroTITAN resurfacing | https://laegemiddelstyrelsen.dk/ |
