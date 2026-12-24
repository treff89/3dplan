# Best configuration of each implant system: the experiments

December 2026. The single changes (experiment 1) and the table of automatic plans were calculated with version 2.4, the full search (experiment 2) with version 2.0, before the muscle lines and the placement of the stems were improved. Code: `src/shoulder/optimise.js` (search), `balance.js` (score). How the muscle and bone model works, and how it compares with published measurements, is in [`muscle-model.md`](muscle-model.md).

**What these results are.** Computer simulations on CT scans of eight people without shoulder surgery. They say which configuration balances motion, muscle tension, bone load, stability and clearance best *in this model*. No patient outcome stands behind them. Published Pareto searches of this kind ended at the edges of their parameters because they looked at motion alone; adding tension and bone load is what gives a best value in the middle here.

## The score

Five parts, each from 0 to 1, for the same patient's shoulder:

| Part | Weight | What counts |
|---|---|---|
| Motion | 0.38 | Elevation with the scapula taking its share, external rotation, rotation behind the back, extension, adduction and seven daily tasks. Gains count less the closer they are to a target (140, 60, 95, 55 and 35°), and nothing beyond it |
| Muscle tension | 0.19 | Resting fibre length of front and middle deltoid between 1.08 and 1.24 of the best length; effort to hold the arm; subscapularis, infraspinatus and teres minor neither slack nor tight |
| Acromion and spine | 0.19 | Peak bending strain over a day against the own shoulder (1.05 to 2.1 times; a usual reverse gives 1.3 to 2 in this model); less for each mm of lengthening beyond 25 |
| Clearance | 0.13 | Up to 3.5 mm below the glenoid; 4 mm lateral |
| Stability | 0.11 | Joint force against the edge of the cup; compression at rest |

Taken off: poor seating, reaming over 3 mm, a stem that leaves the bone, a low cut, and a tray far off the middle of the cut.

**Do the weights decide the result?** Hardly. Each weight was doubled and halved over all recorded trials: 84 to 100% of the choices stayed the same or within half a point. The most sensitive was the cut height when bone load counts double (84%).

## Experiment 1: one change at a time

Eight shoulders, Perform stem and glenoid, sphere 36 mm and 6 mm lateral, about 6 mm clearance, neck 135°, retroversion 20°. Medians.

| Change | Elevation | External rotation | Behind the back | Extension | Adduction | Resting tension | Deltoid effort | Load on acromion | Lengthening |
|---|---|---|---|---|---|---|---|---|---|
| Glenoid 4 mm less lateral (2 instead of 6) | −3° | −9° | +2° | −14° | 0 | −16% | −3% | −5% | 0 |
| Glenoid 4 mm more lateral (10) | +3° | +4° | −5° | +6° | −3° | +20% | 0 | +3% | 0 |
| Glenoid 7 mm more lateral (13) | +7° | +11° | −2° | +12° | −2° | +37% | +3% | +8% | 0 |
| Whole joint 3 mm higher | −8° | −17° | −14° | −27° | −14° | −20% | +8% | +1% | −3.0 mm |
| Whole joint 3 mm lower | +8° | +12° | +9° | +12° | +4° | +24% | −11% | −3% | +3.0 mm |
| Sphere 4 mm eccentric | +9° | +13° | +10° | +16° | +4° | +30% | −13% | −3% | +4.0 mm |
| Sphere 42 instead of 36 mm | 0 | +4° | +6° | +6° | +4° | +8% | −3% | −1% | +0.7 mm |
| Baseplate 10° inferior tilt | +3° | +6° | +4° | +3° | +4° | +9% | −5% | −2% | +1.6 mm |
| Baseplate 10° superior tilt | −4° | −6° | −8° | −10° | −4° | −10% | +3% | 0 | −1.6 mm |
| Baseplate 10° more retroverted | −1° | +2° | −6° | 0 | −5° | −4% | +1% | +1% | 0 |
| Neck 145 instead of 135° | +7° | +3° | −6° | −22° | −13° | +16% | −4% | +1% | +2.6 mm |
| Neck 155 instead of 135° | +15° | −1° | −16° | −38° | −26° | +29% | −5% | +4% | +4.8 mm |
| Liner 6 mm thicker | 0 | 0 | 0 | 0 | 0 | +50% | +2% | +7% | +3.3 mm |
| Cut 3 mm lower | −4° | 0 | 0 | 0 | 0 | −34% | +1% | −7% | −4.1 mm |
| Cut 6 mm lower | −12° | 0 | 0 | 0 | 0 | −57% | +2% | −14% | −8.3 mm |
| Stem 10° more retroverted (30) | −2° | +10° | −10° | 0 | +2° | +3% | +1% | +1% | +0.9 mm |
| Stem 20° less retroverted (0) | 0 | −20° | +12° | −8° | −14° | −19% | −3% | +1% | −2.5 mm |

What follows from it:

- **Lateralisation** pays up to about 6 mm. Below 4 mm extension and external rotation drop; beyond 8 mm the load on the acromion goes on rising (about 1% per mm) for little motion.
- **Lower is better than larger.** One mm lower gives about 4° of external rotation and takes almost 4% off the effort of the deltoid. Six mm more diameter gives 4°.
- **Neck angle** is the largest trade: 155° gives elevation and takes extension, adduction and rotation behind the back, for slightly more load on the bone. A pooled clinical analysis points the same way, with fewer dislocations and less notching at lower angles (10.1016/j.xrrt.2021.02.002).
- **Thicker liners** give no motion, only tension and load. Use them for stability, not by default.
- **A lower cut** is the cleanest way to take tension and load off when the arm gets long. It costs about 1.5 to 2° of elevation per mm.
- **Tilt and version of the baseplate** matter little for motion within 5 to 10°, so they may follow the bone.
- **Humeral retroversion** trades external for internal rotation one for one; 20° was best or equal in most shoulders.

## Experiment 2: full search, 20 systems

160 searches (20 systems, eight shoulders), each over every sphere of the system, plate height, neck angle, liner and tray, tray offset, cut and retroversion, about 50 configurations per search and without the surgeon's preferences. Three searches on one short scan could not be scored. One point is a hundredth of the score. What came out:

1. **Offset trays belong on the inside.** On onlay stems (isa Onlay, Ascend Flex) the 3.5 mm tray turned towards the inside, which puts the humerus further out, gave 4 to 6 points in all eight shoulders. Compared with a tray centred on the cut it moves the humerus 2 to 3 mm outwards, shortens the arm by about 5 mm and takes 10 to 13% off the acromion; it costs 7 to 10° of elevation. With a cost for a tray far off the middle of the cut, added later, 1 point is left for isa Onlay and 5 for Ascend Flex. Trays that shift the other way (Comprehensive offset 3 and 6) were worse in every shoulder. Published models differ: one found the back and outside best for motion and the inside best for leverage (10.1016/j.clinbiomech.2019.02.002).
2. **The lower neck angle** won in most shoulders of every system that offers a choice: Humelock II, V135, Perform, Delta Xtend, SMR, PRIMA, Identity, Univers and Medacta. It made most difference with Univers (6 points) and least with Perform (half a point).
3. **Small spheres are enough in lateralised systems with a low neck angle** (isa Inlay, V135, AETOS, Perform, PRIMA): 42 instead of 36 mm changed the score by one point in a hundred or less.
4. **Systems with a steep neck or a medial centre of rotation need more than 3 mm of clearance.** With Delta Xtend, Global Unite and TMR+ a more lateral and eccentric sphere *of the same size* gave about three quarters of what the best larger sphere gave, with SMR and RSP about 40%.
5. **The thinnest liner and tray** were best in every system except Affinis and RSP, where one step made no difference.
6. **Lengthening** of the best plans was 22.5 mm (median), **clearance** 6.9 mm, front and middle deltoid at 1.24 of their best length. Retroversion stayed at 20° in 128 of 157.

### Where the simulation and the surgeon's preferences differ

The preferences are: small sphere, at least 4 mm but no significant lateralisation, 2 to 3 mm of clearance or more, the shortest stem. For lateralised systems with a neck of 135 to 145° the search agrees with the sphere and the lateralisation; it likes more clearance (5 to 7 mm) as long as the arm does not get too long. It disagrees in two places:

- For steep or medial systems it wants about 6 mm of clearance, and 6 to 8 mm of lateralisation or a larger sphere. The automatic plan therefore changes offset and height freely, keeps the small sphere outside a large skeleton, and says so on the page when a larger one would gain three points or more.
- It would take a 42 mm sphere in many average shoulders for one or two points. That is not worth a change of habit, and cadaver work with soft tissue speaks against it (10.1016/j.jse.2014.10.018).

## The automatic plan of version 2.0

About 15 configurations are tried per plan, in this order: tray offset, neck angle, sphere offset, height, cut, retroversion. A change is taken only if it gains 0.6 points, does not lengthen the arm beyond 25 mm, and does not cost more than 5° of external rotation or 8° of any other movement. A gain of 3 points or more may cost twice that, not more. The sphere stays small outside a large skeleton (glenoid over 40 mm high, or a height of 183 cm); in one, a larger sphere is taken only if it frees at least 20° of motion in all.

160 plans, eight people, five of them on the side that was not used in the experiments. Medians before the search → after it. Last column: the score of the free search, without preferences.

| System | External rotation (°) | Extension (°) | Adduction (°) | Elevation with scapula (°) | Deltoid fibre length | Load on acromion | Clearance (mm) | Lengthening (mm) | Score | Free search |
|---|---|---|---|---|---|---|---|---|---|---|
| isa Inlay | 46 → 50 | 38 → 42 | 50 → 54 | 121 → 123 | 1.22 → 1.24 | 1.45 → 1.45 | 6.1 → 6.7 | 23 → 24 | 84 → 85 | 86 |
| isa Onlay | 42 → 51 | 37 → 42 | 50 → 52 | 122 → 119 | 1.27 → 1.27 | 1.51 → 1.40 | 6.1 → 6.2 | 26 → 24 | 83 → 86 | 89 |
| FX Humelock II | 48 → 52 | 37 → 56 | 50 → 60 | 120 → 120 | 1.27 → 1.26 | 1.39 → 1.39 | 5.9 → 7.1 | 24 → 24 | 84 → 86 | 86 |
| FX V135 | 48 → 50 | 60 → 66 | 58 → 58 | 116 → 116 | 1.26 → 1.26 | 1.37 → 1.36 | 5.9 → 6.0 | 24 → 24 | 83 → 83 | 87 |
| AETOS | 51 → 54 | 72 → 71 | 60 → 60 | 120 → 122 | 1.27 → 1.27 | 1.65 → 1.54 | 6.8 → 6.9 | 23 → 24 | 81 → 83 | 87 |
| Ascend Flex, Perform glenoid | 47 → 48 | 46 → 44 | 46 → 48 | 130 → 126 | 1.33 → 1.29 | 1.73 → 1.65 | 6.8 → 6.8 | 31 → 30 | 73 → 78 | 86 |
| Ascend Flex, Aequalis glenoid | 34 → 40 | 30 → 37 | 42 → 52 | 121 → 116 | 1.30 → 1.27 | 1.64 → 1.50 | 5.0 → 5.2 | 29 → 26 | 73 → 78 | 87 |
| Perform | 51 → 51 | 42 → 42 | 42 → 44 | 126 → 122 | 1.27 → 1.27 | 1.48 → 1.48 | 6.4 → 6.4 | 24 → 24 | 83 → 84 | 88 |
| Delta Xtend | 27 → 50 | 16 → 36 | 37 → 50 | 133 → 134 | 1.21 → 1.22 | 1.51 → 1.48 | 4.8 → 6.7 | 23 → 23 | 77 → 86 | 85 |
| SMR | 22 → 27 | 20 → 21 | 29 → 30 | 122 → 123 | 1.23 → 1.22 | 1.51 → 1.53 | 4.9 → 4.9 | 24 → 23 | 75 → 77 | 85 |
| PRIMA | 42 → 45 | 39 → 45 | 43 → 48 | 119 → 119 | 1.27 → 1.26 | 1.48 → 1.45 | 5.0 → 5.7 | 24 → 24 | 82 → 84 | 87 |
| Comprehensive | 40 → 46 | 34 → 36 | 48 → 48 | 125 → 124 | 1.28 → 1.27 | 1.45 → 1.48 | 8.2 → 8.7 | 27 → 27 | 84 → 84 | 86 |
| Identity | 45 → 54 | 34 → 42 | 44 → 46 | 126 → 122 | 1.23 → 1.25 | 1.38 → 1.33 | 8.2 → 8.7 | 24 → 24 | 86 → 88 | 91 |
| Equinoxe | 22 → 20 | 22 → 20 | 26 → 26 | 116 → 114 | 1.29 → 1.28 | 1.68 → 1.66 | 3.3 → 3.3 | 24 → 24 | 75 → 75 | 81 |
| Global Unite | 26 → 46 | 16 → 26 | 36 → 41 | 140 → 142 | 1.21 → 1.22 | 1.55 → 1.55 | 4.8 → 6.5 | 23 → 24 | 75 → 82 | 82 |
| Trabecular Metal | 18 → 40 | 14 → 25 | 36 → 48 | 122 → 132 | 1.20 → 1.22 | 1.48 → 1.48 | 4.3 → 4.9 | 23 → 24 | 74 → 82 | 84 |
| RSP / AltiVate | 16 → 50 | 20 → 68 | 37 → 58 | 106 → 124 | 1.17 → 1.19 | 1.37 → 1.40 | 3.5 → 6.8 | 18 → 20 | 76 → 84 | 87 |
| Affinis Inverse | 9 → 16 | 6 → 11 | 22 → 36 | 128 → 126 | 1.18 → 1.18 | 1.42 → 1.43 | 4.4 → 4.8 | 23 → 24 | 66 → 70 | 74 |
| Univers Revers | 46 → 48 | 58 → 61 | 58 → 58 | 126 → 126 | 1.23 → 1.24 | 1.44 → 1.44 | 6.8 → 6.8 | 23 → 23 | 84 → 84 | 86 |
| Medacta | 43 → 62 | 24 → 46 | 38 → 52 | 136 → 134 | 1.22 → 1.24 | 1.47 → 1.43 | 7.0 → 7.0 | 24 → 24 | 85 → 87 | 86 |
| **All** | 40 → 48 | 33 → 42 | 44 → 50 | 123 → 123 | 1.24 → 1.25 | 1.50 → 1.48 | 5.5 → 6.5 | 24 → 24 | 81 → 83 | 86 |

Plans lengthening the arm by more than 25 mm: 44 before, 27 after. Warnings: 97 to 94.

## Limits

- Eight people, none with severe arthritis or bone loss. Glenoids with wear need the individual search, not the median.
- Contact of bone and implant only. Capsule, scars and conjoint tendon stop the arm earlier, and rotation is overestimated.
- One choice at a time, twice over: two changes that only help together can be missed.
- Uncertain implant dimensions (see `implant-dimensions.md`) carry over, above all for isa, Identity and the retentive liners.
- The shoulders of the experiment had their supraspinatus set to torn. With an intact cuff, tension matters more and lateralisation is limited by the subscapularis.
