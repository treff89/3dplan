# 3dplan

CT-based planning for **reverse shoulder arthroplasty** and **pyrocarbon hemiarthroplasty**, entirely in the browser.
For personal use. It is a planning aid, not a medical device: the surgeon checks and decides everything.

Open the page, drop in a shoulder CT (a DICOM folder or a zip), and a first plan is ready in less than a minute.

![Planned reverse shoulder](docs/plan.jpg)

| Stem and liner on the CT | Muscle paths and leverage |
| --- | --- |
| ![Slices](docs/slices.jpg) | ![Muscles](docs/muscles.jpg) |

Example scan: TotalSegmentator dataset, CC BY 4.0, with made-up age and size.

## What it does

| Step | Details |
| --- | --- |
| **Scan** | Reads DICOM (including JPEG 2000 and JPEG-LS), picks the bone series, fills in age, sex, height and weight from the header. If both shoulders are in the scan, you choose the side. |
| **Bones** | A small neural network finds the scapula, humerus and clavicle; the edges are then refined on the full-resolution scan. |
| **Unusual scans** | A dislocated or high head, loose fragments in front of the glenoid, metal, a broken shaft, a scan that ends too early or shows something other than a shoulder: each gets a red warning at the top of the plan. |
| **Anatomy** | Glenoid version and inclination (also before wear), RSA angle, wear pattern, subluxation, critical shoulder angle, neck-shaft angle, head size, canal, scapular posture. |
| **Native humeral version** | Measured when the elbow is in the scan. Otherwise estimated from the shape of the proximal humerus, with its uncertainty. You can type your own value. |
| **Bone quality** | Density of the glenoid, head, metaphysis and tuberosities, cortical thickness and cysts, with warnings for poor bone. |
| **Implant** | Automatic choice and position of baseplate, augment, post, screws, glenosphere, stem, tray and liner. Everything can be adjusted with buttons or by dragging handles on the implant, with undo. Selecting a component shows it face-on, with whatever is in front of it hidden, and opens its sizes and settings in the panel. Choosing another baseplate, flat or augmented, puts it in its own best position; *Best position* does the same at any time. |
| **Baseplate contact** | With the baseplate selected, a picture of its back shows where it sits on bone, how much is reamed there, gaps with their depth, and overhang, with the percentage on bone. It follows every adjustment and is part of the PDF. |
| **Stem position** | The automatic plan lays the stem in the canal and its upper part in the middle of the metaphysis, which lies behind and medial to the shaft axis; size, place and a tilt of up to 3° are chosen together, from the real shape of the stem. Version, cut height, medial/lateral, front/back and tilt can be changed. |
| **Out of the bone** | Where the humeral component comes 1 mm or more through the bone below the cut, that part turns red on the model, a mark says how far, and a warning names the side. |
| **Best-fit sphere** | The sphere that fits the native head is shown on the first page and as a circle on the X-ray; a button at the top turns it off. A pyrocarbon head is chosen to restore the joint surface without overhanging the bone, with the 2 mm that its metal tray adds. |
| **Several implants** | *Plan another implant* adds a plan for the same scan and keeps the others, up to eight. The *Compare* tab puts motion and measurements side by side, all with the same posture, resting arm and native version. |
| **Alignment** | Live measurements against evidence-based targets: version, tilt, overhang, seating, lateralisation, lengthening, LSA, DSA, stem filling and more, each with its source. |
| **Motion** | Abduction, adduction, flexion, extension and rotations until bone or implant touches, with the contact points in 3D. The movements play when the page opens. Three sliders move the arm by hand; their tracks show where bone or implant would touch, and which. Elevation is also tested with the arm turned from 60° internal to 60° external rotation, with the bone that stops it: acromion, glenoid or coracoid. |
| **Resting position** | The arm rests at an adjustable abduction angle (HARA) on a scapula in the patient's posture type. One click normalises both, so that plans and patients can be compared. |
| **Balance** | One card weighs motion (the scapula taking its share, with seven daily tasks), muscle tension, load on the acromion and scapular spine, stability and clearance against the patient's own shoulder. After every change it says in words what that change did. |
| **Advice** | *Suggest changes* tries about 15 nearby changes one at a time and lists what each gives and takes, with a button to use it, and what happens if theatre ends up a little off the plan. *Fine-tune for this patient* searches further. Warnings and tips name their source. |
| **Muscles** | Fat and size of the cuff and deltoid in the scan; lines that wrap round the bone and stay in their fossa; length, leverage and capacity of each muscle before and with the plan. The deltoid is divided into 32 strands: their tension is shown along the origin and in 3D, and the load they put on the bone from the base of the scapular spine to the tip of the acromion. |
| **X-ray and slices** | Radiographs computed from the CT with the implants on them, and CT slices along the implants. |
| **Files** | PDF summary, all plans for the scan as JSON (settings only: no images, no name), and 3MF or STL of the final position for 3D printing, as two models: scapula with baseplate and sphere, humerus with stem, tray and liner. |

## Implants

Reverse: MoveUp isa Inlay and Onlay, FX Humelock II, FX V135, Smith+Nephew AETOS, Tornier Ascend Flex (Perform or Aequalis glenoid), Tornier Perform stem (also for fractures),
Delta Xtend, Global Unite, SMR, PRIMA, Comprehensive, ZB Identity, Equinoxe, Trabecular Metal Reverse, RSP with AltiVate, Affinis Inverse, Univers Revers, Medacta Shoulder System.
Pyrocarbon: Ascend Flex with pyrocarbon head, PyroTITAN.

### How the automatic plan chooses

These are the preferences of the surgeon this was made for, not published rules. Everything can be changed by hand.

- **Baseplate** where the bone is best: contact, little reaming, density, and a post that stays in bone. It sits between flush with the lower rim and 4 mm above it.
- **Clearance** of at least 3 mm below the glenoid against notching, from the position of the baseplate, an eccentric sphere, or both.
- **Sphere**: small (36 mm, or the nearest size of the system), with at least 4 mm of lateralisation and no more than needed. In a skeletally large patient (glenoid over 40 mm high, or 183 cm tall) larger spheres are tested too. One is taken if it frees at least 20° more motion in all (elevation, external rotation, extension and adduction) without a longer arm or less contact. For SMR and PRIMA the larger ones are the polyethylene 40 and 44 with a metal liner.
- **Stem**: the shortest uncemented one that fits, never stemless. Global Unite, a fracture system, keeps its standard length.
- **Then a search for this shoulder.** About 15 variations of tray offset, neck angle, sphere offset, plate height, cut and stem rotation are tried, and the ones that improve the balance are taken. The size of the sphere stays small outside a large skeleton; if a larger one would help much more, the page says so and leaves the choice to you. No step may cost motion that can be felt unless the gain is large. The page lists what was changed and why.

What the search is built on, 160 full searches over 20 systems, is in [`research/optimal-configurations.md`](research/optimal-configurations.md); how the muscle and bone model works, and how it compares with published measurements, in [`research/muscle-model.md`](research/muscle-model.md).

Sizes come from surgical techniques, catalogues, patents, device registries and papers. Every dimension in
[`src/implants/catalogue.js`](src/implants/catalogue.js) is marked **published**, **measured** or **estimated**. Estimated ones show an
`est.` tag in the app and are listed in the PDF. The reasoning and sources are in [`research/implant-dimensions.md`](research/implant-dimensions.md).

Every component is modelled to its own design: baseplate outline, face, screw hole layout, post and wedge; stem, separate body or cup, tray and liner, and which of them lie inside the bone or on top of the cut.
Sizes and positions follow the published and measured numbers. Makers do not publish design files, so the cross-section of most stems, rounding and surface details were modelled by eye from surgical techniques, drawings and patents.
Always check with the maker's templates.

![Baseplates, some of the augmented and modular plates, and humeral components of all systems](docs/implants.jpg)

Known gaps: liner heights and medial offsets are mostly unpublished; Identity and some AETOS stem lengths, the depth of retentive and high mobility liners in several systems, the RSP modular plate, the PRIMA metal inserts and the Large SMR baseplate are inferred. Some components are left out because no dimensions were found, such as the SMR lateralising liners; the full list is in [`research/implant-dimensions.md`](research/implant-dimensions.md).

## Privacy

Scans never leave your device. The page has no server and its security policy (`connect-src 'none'`) makes the browser block every outgoing request.

## How well does it work?

| Check | Result |
| --- | --- |
| Bone outlines, 16 shoulders of 8 people not used for training | overlap (Dice) about 0.96 humerus, 0.88 scapula, 0.91 clavicle |
| 127 more shoulders from general CT scans, among them a fracture dislocation, a fractured shaft, two joint replacements, a plated humerus and high-riding heads; five implants each | no crash; in the 51 whole joints no stem or cup came further than 3.1 mm out of the bone, and in 243 of 255 plans less than 1 mm ([details](research/other-scans.md)) |
| Native humeral version without the elbow, 234 bones, cross-validated | mean error 6° with 140 mm of humerus (7° with less), against 11° when one value is assumed for everyone |
| Same, 33 bones from CT scans of other people | mean error 8°, median 6° |
| Version measured at the elbow, 20 bones | mean error 1° |
| Simulated elevation, compared with [a published simulation](https://doi.org/10.1016/j.jse.2026.12.025) of 20 other shoulders | same effect of lateralisation, sphere size, sphere position and arm rotation; acromion contact at 78° here, 79° there; contact on glenoid and coracoid later here |

### Validation

Measurements from the app's own outlines on the same 16 shoulders, compared with those from the public reference outlines, and between the left and right side of each person:

| Measurement | Median difference from reference (largest) | Median left-right difference, app | Same, reference outlines |
| --- | --- | --- | --- |
| Glenoid version | 4.0° (6.9°) | 2.3° | 6.7° |
| Glenoid inclination | 1.4° (9.0°) | 1.8° | 2.0° |
| Glenoid height | 0.6 mm (2.3 mm) | 1.0 mm | 0.6 mm |
| Glenoid width | 1.8 mm (6.8 mm) | 0.5 mm | 2.3 mm |
| Head diameter | 1.8 mm (3.2 mm) | 1.3 mm | 1.2 mm |
| Neck-shaft angle | 3.4° (5.4°) | 3.2° | 3.6° |
| Native humeral version (estimated) | 6.5° (25°) | 12.5° | 9.0° |
| Planned lateralisation angle (LSA) | 10.4° (51°) | 3.1° | 29.9° |
| Planned distalisation angle (DSA) | 8.6° (24°) | 4.6° | 14.3° |

The reference outlines were made for general use at 1.5 mm. In the shoulders looked at in detail they cut off part of the glenoid rim or the acromion, which explains much of the version and width difference. LSA and DSA depend on the acromion tip, and many of the left-side reference outlines miss its front part. One right shoulder also differed by 45° in LSA, so check the acromion point on the *X-ray* view.
One of the 16 shoulders, with a very narrow joint space, first gave a wrong result and was then used to improve how the bones are separated.
Eight of the 16 shoulders include the elbow. The app found it in all eight, and in none of the others:

| Native humeral version, 8 shoulders of 5 people | Mean difference (largest) |
| --- | --- |
| Measured at the elbow, against the elbow in the reference outline | 2.6° (4.2°) |
| Estimated without the elbow, against the elbow in the reference outline | 8.7° (17°), too high in 7 of 8 |

Both use the app's own direction of the head and the same way of finding the epicondyles, so errors in those do not show here. The search for the elbow was adjusted on these scans.

**The estimated native humeral version is the least certain number**: treat it as ± 10° and check rotation against the forearm in theatre. If you can, include the elbow in the scan.

These are general CT scans, not of shoulders waiting for surgery, and no surgeon has read the same scans for comparison. No open collection of arthritic, cuff-deficient or fractured shoulders was found. Severe arthritis, fractures and metal are the likeliest causes of
a wrong result, so check the bone outlines under *Slices* before using a plan.

## Limits

- Motion stops at contact of bone or implant. Muscles, capsule and scars are not simulated, so real motion is smaller.
- Arm lengthening is given for an arm that hangs beside the body. Programs that keep the arm as it lay in the scanner show less, by 5 to 10 mm: compare [the test against a published simulation](research/other-scans.md#lengthening-of-the-arm-compared-with-a-published-simulation).
- A CT is taken lying down. Standing posture is suggested from the scapula, not measured.
- Muscle and bone load results are estimates from a generic model fitted to the patient: useful to compare plans, not to predict strength or a fracture. The trapezius, capsule and scars are not in it. Published studies disagree on whether glenoid lateralisation loads the acromion; this model says it does, by 1.0 to 1.4% per mm, a little less than the studies that found an effect.
- CT density is not calibrated and differs between scanners.
- The automatic stem size follows the canal measured on the CT. Between the left and right side of the same person the canal itself measured about 1 mm different (up to 4 mm), and stem diameters differed by 2 mm or more in about one in five of 168 test pairs (21 systems, 8 people). Check the filling on the slices, or template it.
- If the arm would become too long, the automatic plan cuts the humerus lower: up to 5 mm below the anatomic neck, or 8 mm if the lesser tuberosity allows it. That costs some abduction, and the limits are a choice, not a published rule. In 160 test plans 27 still lengthened the arm by more than 25 mm, 11 of them with Ascend Flex (median 28 mm, against a mean of 22 mm in [one series of patients](https://doi.org/10.1016/j.jse.2017.05.021)).
- The best configurations come from simulations on eight people without shoulder surgery. No patient outcome stands behind them, and planning software in general predicts the motion of a patient poorly.
- Stem depth from front to back is rarely published. The warning that a stem or cup is wider than the bone depends on it, so look at the slices as well.

## Development

```bash
npm ci
npm test
npm run build     # static site in dist/
npm run dev       # build and serve locally
```

`src/dicom` reading scans · `src/shoulder` segmentation, anatomy, planning, motion, muscles, print export · `src/implants` catalogue and shapes ·
`src/evidence` targets, tips, references, registry results · `src/worker` background thread · `src/app` interface.

Pushing to `main` runs the tests and publishes `dist/` to the `gh-pages` branch.

## Credits

- Structure and method adapted from the author's own CMC, RSA and 3dbones projects.
- Segmentation training and test data: [TotalSegmentator CT dataset v2](https://zenodo.org/records/10047292), CC BY 4.0.
- Humerus and scapula shape models: [bone models from the Henninger Lab](https://zenodo.org/records/18705106), University of Utah, CC BY 4.0.
- Humeral version without the elbow: [Oswald et al. 2026](https://doi.org/10.1016/j.jseint.2026.101775), [Bruyer-Montéléone et al. 2026](https://doi.org/10.1002/jor.70209).
- Solid modelling: [Manifold](https://github.com/elalish/manifold), Apache-2.0.
- Muscle paths: the published Wu and Delft shoulder models. Evidence for each target and tip is listed in [`research/positioning-evidence.md`](research/positioning-evidence.md).
- Registry results: AOANJRR, NJR, LROI, NZJR and NAR annual reports.

Licensed under AGPL-3.0.
