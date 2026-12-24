# Implants: sizes and shapes, and where they come from

Every dimension in `src/implants/catalogue.js` is marked `published`, `measured` or `estimated`, with a source, and with a note when it was estimated. Research date: December 2026. **This is a planning aid: check sizes against the maker's templates.**

- **Published**: a number printed by the maker (technique, catalogue, FDA device records) or in a paper.
- **Measured**: read off a dimensioned drawing or a picture in one of those documents, scaled by a known size. Expect an error of about 5 to 10%.
- **Estimated**: neither was found.

## How the shapes are made

No maker publishes its design files. Each component is built in the app as a solid body (`src/implants/designs/`) from the published and measured dimensions, the drawings and pictures in the surgical techniques, and patents where they show the part (Perform, Ascend Flex, PRIMA, PyroTITAN). No manufacturer drawing, picture or file is part of this repository.

- **To size**: diameters, lengths, screw hole positions, wedges, cut angles, sphere radius and centre, tray diameters, liner height, and which part lies above or below the cut. `test/designs-1` to `designs-3` build every size of every component and check plate outline, sphere, stem length and diameter, tray, head and liner radius against the catalogue, and that every part is a closed solid.
- **By eye**: the cross-section of most stems (front-to-back width is rarely published), rounding, flutes, suture holes and surface finish.

The same shapes are used in the 3D view, on the X-ray and slices, in the motion test, in the check whether the stem stays inside the bone, and in the 3D print files.

## What is modelled

| System | Glenoid side | Humeral side |
|---|---|---|
| MoveUp isa | Round Ø26 plate, 6.5 mm thick, whose side wall is the taper for the sphere; four holes in a cross turned to one o'clock; peg with central screw; augments across the whole plate. | Inlay: one-piece stem with a bowl inside the metaphysis, liner almost flush with the cut. Onlay: short curved stem ending flat at the cut, tray on top of the bone. |
| FX Humelock II, V135, Humelock Reversed | Ø24 plate with a dished face, four countersunk holes with lobed threads at 12, 3, 6 and 9 o'clock, coated back and hollow peg. | One-piece cup (polyethylene in a metal shell) standing entirely on the stem face. Humelock II: narrow stem with a central peg. V135 and Reversed: large epiphysis in the metaphysis, lateral fin with suture holes, two distal locking holes. |
| Smith+Nephew AETOS | Thick round drum with a raised lip, four countersunk holes in a cross and a hex in the middle; porous back and post, with post extensions. | Short stem with a collar ring at the cut and a porous metaphysis. The liner plugs into the collar and stands well above the cut. |
| Tornier Perform glenoid | Raised smooth taper with a recessed face, locking rings in the upper and lower holes, porous back, hollow boss with a central screw or post. The 29 mm plate is stepped; half and full wedges. | - |
| Tornier Perform stem | - | Collar face at the cut with a shallow bowl; the liner body stands above it. Medial calcar curve, porous metaphysis, polished tip; drawn after the sections in US 12,370,051 and the long-stem picture. Short, plus, long and extra long stems. Fracture stems (90, 130 and 170 mm, sizes 7S to 17) after the pictures in their technique guide: smooth cup, open window for a bone graft, porous neck, polished fluted shaft with cross holes. The printed 45% and 55% capture of the liners is taken as depth over the radius of the ball. |
| Tornier Ascend Flex | - | Short curved stem in three neck angles, with a flat polished face and a taper hole beside the shaft axis. Reverse, after the sections in EP 4 309 631: a metal cup 9, 15 or 21 mm high stands 1 mm above the stem; the liner plugs into it and widens above its rim; its 7.5, 12.5 or 17.5° slope makes the neck angle 145°. Eccentric trays turn freely. Hemi: pyrocarbon head on the same taper. |
| Aequalis Reversed II | Thick flat Ø29 or Ø25 disc, integral ribbed peg (15 or 25 mm) or central screw, four holes in a cross. | (used with Ascend Flex) |
| Delta Xtend | Flat round metaglene with a slightly convex coated back, ribbed hollow peg; upper and lower locking screws with expanding heads. | 155° bowl sunk flush into the metaphysis. Monobloc cemented with a fin, or modular: epiphysis on a coated, fluted stem. |
| Global Unite | (Delta Xtend metaglene) | Fracture epiphysis with a collar of twelve suture holes and side windows, on a stem with a trapezoidal top. |
| SMR | Metal back with two straight sides and one large porous peg; or the round Augmented 360 plate with a 7, 10, 15 or 19° full wedge or 2 or 4 mm of extra thickness, holes in line with the wedge or turned by 45°. Connectors of 0 to 5 mm. | Modular: finned, cemented or long conical stem, separate flared reverse body in the metaphysis, liner in the body. Reverse HP: polyethylene sphere of 40 or 44 mm on a metal liner. The Large metal back takes the 44 only. |
| Lima PRIMA | After the measurement chart and pictures in the technique guide B-1974-23-012-1: a drum with four lugs standing between the screw holes, porous dome, one-piece peg or modular peg of 12, 17, 25 or 30 mm; flat or with a 10, 15 or 20° wedge, cross or X screws. Connectors of 7 and 9 mm fit only the plates the maker allows. Metal or polyethylene spheres. | Short curved stem with an integral ring for a metal tray and polyethylene liner, or a metal insert for polyethylene spheres; drawn after the patent figures. |
| Comprehensive | Thin flat disc, porous rim and back, large central hole with boss and 6.5 mm screw, four equal threaded holes. Augmented plates: 10, 20 or 30° full wedge. | Onlay: Micro (55 mm, the default), Mini, standard, long and fracture stems. The Micro and Mini outlines were checked against radiographs. 40 mm mini tray (default) or 44 mm tray entirely above the bone; the offset trays move the joint up and lateral, with the peg towards the medial tab. |
| ZB Identity | (Comprehensive baseplates) | Convertible stem with its face a few millimetres below the cut. Inlay trays sink into the reamed metaphysis, onlay trays stand on the bone; 145° in total. |
| Equinoxe | Standard 25.4 × 33.8 mm plate with straight sides and six holes; pear-shaped small plate with four holes; central-screw plate. Each also with a superior 10°, posterior 8° or combined wedge whose direction is fixed. | Onlay: platform stem (also Preserve, long and fracture) with an inclined face at the cut, adapter tray and wedge liner on top. |
| Trabecular Metal Reverse | Dark porous pad with a porous peg and a raised titanium cylinder for the sphere; or the TM Reverse Plus plate with a taper post. Upper and lower screws. | One-piece stem with its own cup, rim flush with the cut, porous dark metaphysis; spacers of 9 and 12 mm. |
| RSP / AltiVate | Thin round plate with an integral 6.5 mm screw and a taper post in front, Ø26 or Ø30; modular plate with a 6.5 or 8.0 mm central screw, flat or with a 15° wedge. Four screws in a square: locking screws run parallel to the central screw, non-locking screws can be angled. The 32 neutral sphere has a sleeve over the plate. | One-piece AltiVate stem with a round shell, small-shell stems and the older cemented Monoblock; spacers of 8 and 12 mm. |
| Affinis Inverse | Round plate with a tab on top for the upper locking screw, two lag screws at the sides, two pegs. Polyethylene sphere. | One-piece stem and bowl flush with a 155° cut; metal or ceramic inlay with a small lip. |
| Univers Revers | Drum with four large holes and four small instrument holes, in a cross or turned by 45° (X). Full wedges of 10 and 20°, half wedges of 15, 25 and 35°, each also 2 mm thicker. Screw or post. | Universal or short Apex stem with a separate suture cup at 135° or 155° in the metaphysis; liner above the rim. |
| Medacta | Dished face with a raised lip; 22 and 24.5 mm plates have an upper and lower screw, the 27 mm plate has four; long ribbed peg or a threaded peg. | Stem cut at 135° with a separate shallow cup inclined to it, fixed by a screw; liner clipped into the cup. |
| PyroTITAN | - | One-piece pyrocarbon cap with a cross-shaped stem, on the shaped native head. |

## Where an augmented plate goes

Choosing another baseplate, or pressing *Best position*, searches version (-10 to 3°), tilt (-10 to 0°), front/back, depth and the direction of the augment, and takes the position with the best mix of bone contact, little reaming, neutral alignment and a post that stays in bone. Plates whose wedge has one fixed direction (Equinoxe) keep it. On 16 shoulders the median contact of half wedges was 94%, against 43% when the plate was only swapped in place; full wedges reached 95% and flat plates 90%.

## Sphere, clearance and stem in automatic plans

The README lists the preferences behind these choices. In numbers, on 8 shoulders and 19 systems (152 plans):

- Clearance below the glenoid is at least 3 mm in every plan (median 5.1). The baseplate is tried flush with the lower rim and 1.5, 3 and 4 mm higher, with centred and eccentric spheres; in 61 plans it sits more than 1.5 mm above the rim, in 34 the sphere is eccentric.
- Spheres are 36 or 38 mm in 136 plans. Of 76 plans for a glenoid over 40 mm high, 16 take a larger one.
- Lateralisation is at least 4 mm where the system has a sphere for it. FX (3.5 mm), the older Trabecular Metal plate (2.5 mm) and Affinis (0 mm) have none of the same size.
- Median stem length fell from 100 to 78 mm. Families: Comprehensive and Identity Micro, Equinoxe Preserve, Univers Apex, AltiVate 48 mm, SMR short from Ø14. A longer family is taken only if it fits clearly better.

## How low the humerus is cut

The automatic plan starts at the anatomic neck with the thinnest tray and liner. If the arm would become more than 24 mm longer, the cut goes lower in steps of 0.5 mm: up to 5 mm, and up to 8 mm as long as the middle of the lesser tuberosity stays below the cut. It goes back up if the stem would leave the bone. These limits are a choice, not a published rule. When this was introduced, plans that lengthened the arm by more than 25 mm fell from 188 to 94 of 320, and median abduction fell by 0 to 5°. With smaller spheres and less clearance than then, it is 13 of 152.

## Dimension counts

| Side | System | Published | Measured | Estimated |
|---|---|---|---|---|
| glenoid | isa Reverse glenoid | 56 | 6 | 4 |
| humerus | isa Inlay reverse | 84 | 0 | 39 |
| humerus | isa Onlay reverse | 39 | 0 | 51 |
| glenoid | FX reverse glenoid (Ø24) | 120 | 17 | 5 |
| humerus | Humelock II Reversible | 54 | 0 | 14 |
| humerus | V135 / Humelock Reversed | 140 | 0 | 26 |
| glenoid | AETOS reverse glenoid | 60 | 9 | 14 |
| humerus | AETOS | 49 | 21 | 26 |
| glenoid | Perform Reversed glenoid | 56 | 31 | 46 |
| humerus | Ascend Flex reversed | 226 | 199 | 27 |
| glenoid | Aequalis Reversed II glenoid | 44 | 5 | 19 |
| humerus | Perform Humeral (reversed) | 199 | 60 | 39 |
| glenoid | Delta Xtend metaglene | 93 | 9 | 65 |
| humerus | Delta Xtend | 57 | 8 | 13 |
| glenoid | SMR Reverse glenoid | 170 | 27 | 47 |
| humerus | SMR Reverse | 118 | 11 | 37 |
| glenoid | PRIMA TT glenoid | 186 | 40 | 42 |
| humerus | PRIMA reverse | 127 | 35 | 59 |
| glenoid | Comprehensive Versa-Dial glenoid | 93 | 19 | 29 |
| humerus | Comprehensive Reverse | 184 | 19 | 14 |
| humerus | Identity Reverse | 137 | 65 | 19 |
| glenoid | Equinoxe glenoid plate | 110 | 29 | 31 |
| humerus | Equinoxe reverse | 113 | 13 | 60 |
| humerus | Global Unite (reverse fracture) | 46 | 8 | 17 |
| glenoid | Trabecular Metal Reverse glenoid | 56 | 2 | 24 |
| humerus | Trabecular Metal Reverse | 41 | 14 | 19 |
| glenoid | RSP / AltiVate glenoid | 62 | 17 | 32 |
| humerus | RSP / AltiVate reverse | 152 | 17 | 43 |
| glenoid | Affinis Inverse glenoid | 8 | 3 | 12 |
| humerus | Affinis Inverse | 63 | 19 | 33 |
| glenoid | Univers Revers Modular Glenoid | 352 | 0 | 52 |
| humerus | Univers Revers | 127 | 12 | 35 |
| glenoid | Medacta reverse glenoid | 41 | 15 | 31 |
| humerus | Medacta Shoulder System (reverse) | 29 | 12 | 54 |
| hemi | Tornier pyrocarbon head on Ascend Flex | 175 | 132 | 0 |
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
- stems shaft diameter: Size 5 is listed by the FDA without dimensions; continues the row
- stems prox: Continues the row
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
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts liner depth: Measured Perform Reversed liners; Ø42 from the Flex section
- retroversion: Not found; common 20° default

**Aequalis Reversed II glenoid** (glenoid)
- baseplates diameter, centralScrew diameter: Screw diameter not found
- spheres centre of rotation: Grammont-style medialised design
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published
- spheres centre of rotation: Medialised design + the published 4 mm

**Perform Humeral (reversed)** (humerus)
- meta depth: Not published
- stems prox: Collar taken as that of stem size 3, which takes the same inserts
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: Higher rim of the retentive liner; same bowl as the standard one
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
- inserts height: Higher rim of the retentive liner; same bowl as the standard one

**SMR Reverse glenoid** (glenoid)
- baseplates width, baseplates height: Graded from Small and Standard; the Large size was not found
- baseplates length, baseplates lOptions: Between the 7° and 15° plates
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published
- spheres offset: Secondary source: 4 mm offset from the metal-back axis
- spheres centre of rotation: As the 36 mm sphere on the same connector

**SMR Reverse** (humerus)
- meta depth: Not published
- medialOffset: From the published centre of rotation, 12 mm medial to the stem axis
- trays offset: No offset published
- trays offset: None
- inserts height: From the published centre of the Ø36 sphere, 42 mm above and 12 mm medial to the stem junction
- inserts height: Higher rim of the retentive liner; same bowl as the standard one
- inserts liner depth: Retentive depth not measured
- inserts liner depth: Cup depth not published for this system; about 0.21 x sphere diameter (standard reverse liners)
- inserts height: As the Ø36 liner; short/medium/long heights not published
- inserts plus: Label only

**PRIMA TT glenoid** (glenoid)
- screws lockAngle: Polyaxial range not published; typical value
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published

**PRIMA reverse** (humerus)
- stems length, stems prox: Continues the published row
- trays height: Taken as 3 mm higher than the short tray
- inserts height: Higher rim of the retentive liner; same bowl as the standard one
- inserts liner depth: Taken as 2.4 mm deeper than the standard insert
- inserts height: Medium taken as 3 mm thicker than short
- inserts height: Height not published: as the short tray with its insert, 3 mm more per step
- inserts liner depth: As the polyethylene inserts

**Comprehensive Versa-Dial glenoid** (glenoid)
- spheres offset: Versa-Dial offset adjustable 0.5-4.5 mm (published), mid value
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published
- spheres offset: Dial offset 1.5-3.5 mm (published range), mid value

**Comprehensive Reverse** (humerus)
- meta depth: Not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: From the published 5 mm between cut and cup with the thinnest tray and bearing; 8 mm measured on the 44-36 bearing
- inserts height: Higher rim of the retentive liner; same bowl as the standard one
- inserts liner depth: Between the measured 36 and 41 mm bearings

**Identity Reverse** (humerus)
- meta depth: Not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- sunk: The reamer for the inlay tray stops on the face of the stem, so the stem lies that much below the cut
- trays height: Low inlay taken as one 6 mm step below the inlay tray
- inserts liner depth: From the measured 36 and 41 mm bearings
- inserts height: Higher rim of the retentive liner; same bowl as the standard one

**Equinoxe glenoid plate** (glenoid)
- baseplates length, baseplates lOptions: Extended cage: 10 mm longer, as on the standard plate
- spheres centre of rotation: As the 40 mm sphere
- spheres depth past the equator: As the standard spheres

**Equinoxe reverse** (humerus)
- meta depth: Not published
- stems length: Even size: between the published neighbours
- stems length: Published as under 90 mm; length per size not found
- stems seatX: As the primary stem
- trays offset: Tray offset not published
- inserts height: The bottom of the cup lies level with the rim of the tray in the published section
- inserts liner depth: Interpolated from the published 38/42/46 depths

**Global Unite (reverse fracture)** (humerus)
- cutDeg: Built on the Delta Xtend design
- faceDeg v: As Delta Xtend
- meta diameter, meta depth: Not published
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: Rim height above the cut assumed equal to the size label
- inserts height: Higher rim of the retentive liner; same bowl as the standard one
- spacers: Delta Xtend spacer assumed compatible
- retroversion: As Delta Xtend (0-10°)

**Trabecular Metal Reverse glenoid** (glenoid)
- baseplates diameter: 7.5 mm drill used
- baseplates diameter: As the older base plate
- baseplates diameter: Read from a list in the Japanese brochure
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
- inserts height: Higher rim of the retentive liner; same bowl as the standard one

**RSP / AltiVate glenoid** (glenoid)
- baseplates backR: Slightly convex back; radius not published
- baseplates diameter: Modular plate taken as large as the one-piece plate
- spheres centre of rotation: Offset labels are published; the absolute centre position is recalled from RSP biomechanics literature and was not verified

**RSP / AltiVate reverse** (humerus)
- cutDeg: RSP is generally described as a 135° humeral component; not confirmed in the sources read
- faceDeg v: See cutDeg
- meta diameter: Shell diameter judged from the pictures
- meta depth: Not published
- stems prox: The small shell; its diameter was not found
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- trays height: Additional shell offset relative to neutral
- trays offset: Concentric
- inserts height: The insert shows as a band above the shell in the pictures
- inserts height: Higher rim of the retentive liner; same bowl as the standard one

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
- stems shaft diameter, stems depth front to back, stems width: As the standard stem of this size
- medialOffset: Not published; typical neck-plane offset of a reverse stem
- inserts height: Rounded lip of the liner above the cup in the pictures
- inserts liner depth: Cup depth not published for this system; about 0.21 x sphere diameter (standard reverse liners)
- inserts height: Higher rim of the retentive liner; same bowl as the standard one
- retroversion: Not found; common 20° default

**Medacta reverse glenoid** (glenoid)
- spheres centre of rotation: Centre of rotation not published; inferred from design type (medialised vs lateralised)
- spheres offset: Eccentric by design; 2 mm measured on the 39 mm drawing
- spheres depth past the equator: Sphere assumed hemispherical (or as typical for this design); not published
- spheres centre of rotation: Standard centre + the published 5 mm
- spheres offset: As the standard sphere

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

## Not found

Left out because no usable dimensions were found:

- Retentive liners for Ascend Flex.
- SMR: 42 mm spheres and 140° bodies. PRIMA Plus stems.
- isa: short metaphyseal components 29, 33 and 37. Affinis: revision baseplate with one central peg.
- Equinoxe: augmented humeral trays. Univers: Universal Glenoid. RSP: sphere 40 NX. Delta Xtend: high-mobility cups.

In the app, with a value that is uncertain:

- isa: tray and liner outer diameters, Onlay stem lengths, stem cross-sections. No 510(k) or patent was found.
- FX: cup heights and diameters as numbers, stem cross-sections.
- AETOS: stem lengths of sizes 0 to 3, liner diameters. The published 7 mm lateralisation is used, although the pictures suggest about 5 mm.
- Ascend Flex: heights of tray and liner are measured on patent sections, not published as numbers. The bottom of the bowl lies about 9 mm above the cut with the thinnest parts, so this system lengthens the arm more than the others here (median 30 mm in the automatic plans). In patients the mean was 22 ± 17 mm on radiographs ([Werner 2017](https://doi.org/10.1016/j.jse.2017.05.021)); onlay stems measured on CT gave 28 mm, range 2 to 52 ([Werner 2015](https://doi.org/10.1007/s00264-015-2780-0)).
- SMR: the Large metal back (graded from Small and Standard), diameters of body and liner.
- PRIMA: heights of the metal inserts and of the medium tray; hole positions on the Ø28 plate, scaled from the Ø25.
- Perform fracture: collar diameter of sizes 9 to 17 (taken as 38 mm, which takes the same inserts) and depth from front to back.
- Identity: Micro and standard stem lengths, about ± 3 mm.
- Equinoxe: Preserve stem lengths. Sources give 2.3, 3.6 and 4.1 mm for the centre of rotation.
- RSP: outline and wedge type of the modular plate; centre-of-rotation offsets in a source by the maker. The enovis.com site refuses automated access. One brochure gives 150° for the old monobloc stem; 135° is used.
- Affinis: length of the standard stem, plate thickness and peg sizes. The mathysmedical.com site refuses automated access; a technique hosted by a hospital was used.
- Univers: tip diameter of the revision stem, taken from the standard stem.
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
| FDA GUDID device records (catalogue number, description, sizes) | AETOS reverse glenoid, AETOS, Ascend Flex reversed, Aequalis Reversed II glenoid, Perform Humeral (reversed), Delta Xtend metaglene, Delta Xtend, SMR Reverse glenoid, SMR Reverse, PRIMA TT glenoid, PRIMA reverse, Identity Reverse, Equinoxe glenoid plate, Equinoxe reverse, Global Unite (reverse fracture), Trabecular Metal Reverse glenoid, RSP / AltiVate glenoid, RSP / AltiVate reverse, Medacta Shoulder System (reverse), Tornier pyrocarbon head on Ascend Flex | https://accessgudid.nlm.nih.gov/ |
| Smith+Nephew AETOS Shoulder System product page | AETOS | https://www.smith-nephew.com/en/health-care-professionals/products/orthopaedics/aetos-shoulder-system |
| Stryker Tornier Perform Reversed Glenoid operative technique AP-012146 | Perform Reversed glenoid | https://www.stryker.com/content/dam/stryker/trauma-and-extremeties/products/tornier-perform-reversed-glenoid-reversed-augmented-glenoid/resources/Tornier%20Perform%20Reversed%20Glenoid%20operative%20technique.pdf |
| Tornier Flex Shoulder System operative technique AP-011040 | Ascend Flex reversed, Tornier pyrocarbon head on Ascend Flex | https://www.stryker.com/content/dam/stryker/trauma-and-extremeties/products/tornier-flex/resources/Tornier%20Flex%20Shoulder%20System%20Operative%20Technique.pdf |
| EP 4 309 631 A2, Ascend Flex stem, tray and insert (sections, figures 6 and 39) | Ascend Flex reversed, Tornier pyrocarbon head on Ascend Flex | https://patents.google.com/patent/EP4309631A2/en |
| Liner jump height of rTSA systems measured in mediCAD, Bone Jt Open 2024 (Tables II/III) | Ascend Flex reversed, Delta Xtend, SMR Reverse, Comprehensive Reverse, Identity Reverse, Equinoxe reverse, Global Unite (reverse fracture), Trabecular Metal Reverse, RSP / AltiVate reverse, Affinis Inverse, Univers Revers, Medacta Shoulder System (reverse) | https://doi.org/10.1302/2633-1462.510.BJO-2024-0100.R1 |
| Tornier Aequalis Reversed (II) surgical technique | Aequalis Reversed II glenoid | https://faculty.washington.edu/alexbert/Shoulder/Surgery/TornierAequalisReversedTechnique.pdf |
| Stryker Tornier Perform Humeral System stem operative technique AP-012819D | Perform Humeral (reversed) | https://www.stryker.com/content/dam/stryker/trauma-and-extremeties/products/tornier-perform/documents/AP-012819D%20PERFORM%20Stem_Op%20Tech.pdf |
| US patent 12,370,051, humeral stem (figures 6A and 6B show the size 2 stem) | Perform Humeral (reversed) | https://patents.google.com/patent/US12370051B2/en |
| Tornier Perform Humeral System, Fracture: operative technique (sizes, liners, pictures of the stems) | Perform Humeral (reversed) | https://www.stryker.com/ |
| DELTA XTEND surgical technique (DePuy Synthes, 60 pp): sections, stem length table | Delta Xtend metaglene, Delta Xtend | https://www.ortomedic.no/wp-content/uploads/2019/01/Delta-Xtend-Surgical-Technique.pdf |
| DePuy Delta Xtend reverse shoulder surgical technique | Delta Xtend metaglene, Delta Xtend, Global Unite (reverse fracture) | https://faculty.washington.edu/alexbert/Shoulder/Surgery/DPY_DeltaXtend_SurgTech_0612-53-505.pdf |
| Lima SMR TT Metal Back surgical technique (dimensioned drawings p30-31) | SMR Reverse glenoid | https://enovis-surgical.com/repo/storage/3377/file/B-1375-23-021-1_042100_SRT_SMR-TT-METAL-BACK_EN_US-only_V2.pdf |
| SMR TT Augmented 360 metal back surgical technique (wedge, thickness and peg table) | SMR Reverse glenoid | https://enovis-surgical.com/repo/storage/3606/file/B-1375-23-01B-1_092100_SRT_SMR-TT-AUGMENTED-360-METAL-BACK_EN_US-only.pdf |
| Lima SMR primary surgical technique (incl. lateralised connector table p72) | SMR Reverse glenoid, SMR Reverse | https://limacorporate.com/repo/storage/4157/file/B-1304-23-03J-1_122300_SRT_SMR-SYSTEM_EN_AU-only_Mach3.pdf |
| PRIMA TT Glenoid surgical technique B-1974-23-012-1 (measurement chart, screw positions, product codes) | PRIMA TT glenoid | https://enovis-surgical.com/ |
| US patent 12,245,946, Prima humeral stem, tray and insert (figures 3 and 19) | PRIMA reverse | https://patents.google.com/patent/US12245946B2/en |
| PRIMA stem surgical technique | PRIMA reverse | https://online.flippingbook.com/view/235460481 |
| Zimmer Biomet Japan Comprehensive reverse brochure C3081-2 (stem lengths) | Comprehensive Versa-Dial glenoid, Comprehensive Reverse | https://www.zimmerbiomet.com/content/dam/zimmer-biomet-japan/Health%20Care%20Professionals/surgical-techniques/shoulder/C3081-2.pdf |
| Zimmer Biomet Comprehensive Reverse Shoulder surgical technique | Comprehensive Versa-Dial glenoid, Comprehensive Reverse | https://faculty.washington.edu/alexbert/Shoulder/Surgery/BiometCompReverse.pdf |
| Zimmer Biomet Comprehensive Reverse Shoulder System brochure 2165.1 | Comprehensive Versa-Dial glenoid, Comprehensive Reverse | https://www.ZimmerBiomet.com/content/dam/zb-corporate/en/products/specialties/shoulder/comprehensive-reverse-shoulder-system-mini-humeral-tray/2165.1-GLBL-en%20Comprehensive%20Reverse%20Shoulder%20System%20Brochure-digital.pdf |
| Comprehensive augmented baseplate, technical guide ZJ-727-1 and technique ZJ-728-1 | Comprehensive Versa-Dial glenoid | https://www.zimmerbiomet.com/content/dam/zimmer-biomet-japan/Health%20Care%20Professionals/surgical-techniques/shoulder/ZJ-727-1.pdf |
| Zimmer Biomet Identity Shoulder System, reverse technique ST-0750-01 | Comprehensive Versa-Dial glenoid, Identity Reverse, Trabecular Metal Reverse glenoid | https://www.zimmerbiomet.com/en/products-and-solutions/specialties/shoulder/identity-shoulder-system.html |
| Comprehensive Total Shoulder technique 2019 (stem lengths) | Comprehensive Reverse | https://www.zimmerbiomet.com/en/products-and-solutions/specialties/shoulder.html |
| Comprehensive mini humeral tray, technique addendum ZJ-745-1 | Comprehensive Reverse | https://www.zimmerbiomet.com/content/dam/zimmer-biomet-japan/Health%20Care%20Professionals/surgical-techniques/shoulder/ZJ-745-1.pdf |
| Identity Shoulder System brochure 4912.2 | Identity Reverse | https://www.zimmerbiomet.com/content/dam/zb-corporate/en/products/specialties/shoulder/identity-shoulder-system/4912.2-US-en-identity-brochure.pdf |
| Exactech Equinoxe reverse operative technique 718-04-30 Rev C (System Specifications, p5) | Equinoxe glenoid plate, Equinoxe reverse | https://faculty.washington.edu/alexbert/Shoulder/Surgery/ExactechEquinoxeReverseTech.pdf |
| Equinoxe augmented reverse glenoid technique 718-04-37 (dimensioned drawings) | Equinoxe glenoid plate | https://promed.com.co/wp-content/uploads/2020/06/Tecnica-Quirurgica-Equinoxe-Augmented-Reverse-Glenoide.pdf |
| Equinoxe central screw baseplate technique OPTECH-000168 | Equinoxe glenoid plate | https://advita.com/wp-content/uploads/2026/10/OPTECH-000168-RevC_Adivta_Ortho_Equinoxe-Central-Screw-Baseplate-Op-Tech-Addendum_AUGMENTED-Baseplate_Web.pdf |
| Equinoxe small reverse baseplate system | Equinoxe glenoid plate | https://advita.com/innovations/state-of-the-art-in-reverse-shoulder-arthroplasty-a-new-small-baseplate-system-brings-rtsa-to-a-new-level/ |
| Equinoxe Preserve stem technique OPTECH-000154 | Equinoxe reverse | https://advita.com/product/equinoxe-shoulder-preserve-stem-operative-technique/ |
| Equinoxe shoulder systems detail book 718-00-92 | Equinoxe reverse | https://content.exac.com/wp-content/uploads/sites/3/2018/09/718-00-92_RevB_Equinoxe_Detail_Book_Web.pdf |
| DePuy Synthes Global Unite Reverse Fracture design rationale | Global Unite (reverse fracture) | https://www.winglet-community.com/sites/winglet.live/files/education_downloads/Global_Unite_Fracture.pdf |
| Zimmer Trabecular Metal Reverse Shoulder System surgical technique | Trabecular Metal Reverse glenoid, Trabecular Metal Reverse | https://faculty.washington.edu/alexbert/Shoulder/Surgery/ZimmerTrabecular_Metal_Reverse_Shoulder_System_Surgical_Technique.pdf |
| Trabecular Metal Reverse Plus (TMR+) brochure | Trabecular Metal Reverse glenoid | https://www.zimmerbiomet.com/en/products-and-solutions/specialties/shoulder.html |
| DJO/Encore Reverse Shoulder Prosthesis surgical technique | RSP / AltiVate glenoid, RSP / AltiVate reverse | https://faculty.washington.edu/alexbert/Shoulder/Surgery/Encore-DJO%20RSP.pdf |
| Effect of RSA glenoid baseplate central fixation on micromotion and bone stress, JSES Int 2020 (Table II) | RSP / AltiVate glenoid | https://doi.org/10.1016/j.jseint.2020.07.004 |
| Radiographs and glenosphere offsets of the AltiVate Reverse, JSEA 2026 | RSP / AltiVate glenoid, RSP / AltiVate reverse | https://doi.org/10.1016/j.jsea.2026.100129 |
| US patent 6,790,234, RSP glenosphere and baseplate (figure 4) | RSP / AltiVate glenoid | https://patents.google.com/patent/US6790234B1/en |
| Mathys Affinis Inverse surgical technique 336.020.019 (2011), third-party copy | Affinis Inverse glenoid, Affinis Inverse | https://www.cambridgeorthopaedics.com/easytrauma/classification/surgtech/mathys/manuals/OP-Technik_Affinis_Inverse_E.pdf |
| Inverted-bearing reverse prosthesis (Affinis Inverse) 2-year results, Arch Orthop Trauma Surg 2015 | Affinis Inverse glenoid, Affinis Inverse | https://doi.org/10.1007/s00402-014-2135-0 |
| Arthrex Univers Revers Modular Glenoid System surgical technique (key dimensions p20) | Univers Revers Modular Glenoid | https://www.arthrex.com/resources/LT1-00112-EN/univers-revers-modular-glenoid-system |
| Univers Revers augmented Modular Glenoid System technique (dimension sheets for full and half wedges) | Univers Revers Modular Glenoid | https://www.arthrex.com/shoulder/univers-revers-shoulder-system |
| Arthrex Univers Revers surgical technique / system pages | Univers Revers Modular Glenoid, Univers Revers | https://www.arthrex.com/resources/surgical-technique-guide/aZ9Agh2YlE-8KwF2qtdqVA/univers-revers-shoulder-system |
| Medacta Shoulder System reverse surgical technique | Medacta reverse glenoid, Medacta Shoulder System (reverse) | https://media.medacta.com/media/998112us-rev07.pdf |
| Medacta threaded glenoid baseplate and lateralised glenosphere technique | Medacta reverse glenoid | https://www.medacta.com/EN/shoulder |
| Integra PyroTITAN field safety notice (Danish Medicines Agency) | PyroTITAN resurfacing | https://laegemiddelstyrelsen.dk/ |
