# Best configuration of each implant system: the experiments

December 2026, version 2.0. Code: `src/shoulder/optimise.js` (search), `balance.js` (score). How the muscle and bone model works, and how it compares with published measurements, is in [`muscle-model.md`](muscle-model.md).

**What these results are.** Computer simulations on CT scans of eight people without shoulder surgery. They say which configuration balances motion, muscle tension, bone load, stability and clearance best *in this model*. No patient outcome stands behind them. Published Pareto searches of this kind ended at the edges of their parameters because they looked at motion alone; adding tension and bone load is what gives a best value in the middle here.

## The score

Five parts, each from 0 to 1, for the same patient's shoulder:

| Part | Weight | What counts |
|---|---|---|
| Motion | 0.38 | Elevation with the scapula taking its share, external rotation, rotation behind the back, extension, adduction and seven daily tasks. Gains count less the closer they are to a target (140, 60, 95, 55 and 35°), and nothing beyond it |
| Muscle tension | 0.19 | Resting fibre length of front and middle deltoid between 1.08 and 1.24 of the best length; effort to hold the arm; subscapularis, infraspinatus and teres minor neither slack nor tight |
| Acromion and spine | 0.19 | Peak bending strain over a day against the own shoulder (0.8 to 1.7 times); less for each mm of lengthening beyond 25 |
| Clearance | 0.13 | Up to 3.5 mm below the glenoid; 4 mm lateral |
| Stability | 0.11 | Joint force against the edge of the cup; compression at rest |

Taken off: poor seating, reaming over 3 mm, a stem that leaves the bone, a low cut, and a tray far off the middle of the cut.

**Do the weights decide the result?** Hardly. Each weight was doubled and halved over all recorded trials: 84 to 100% of the choices stayed the same or within half a point. The most sensitive was the cut height when bone load counts double (84%).

## Experiment 1: one change at a time

Eight shoulders, Perform stem and glenoid, sphere 36 mm and 6 mm lateral, about 6 mm clearance, neck 135°, retroversion 20°. Medians.

| Change | Elevation | External rotation | Behind the back | Extension | Adduction | Resting tension | Deltoid effort | Load on acromion | Lengthening |
|---|---|---|---|---|---|---|---|---|---|
| Glenoid 4 mm less lateral (2 instead of 6) | −3° | −8° | 0 | −14° | 0 | −18% | 0 | −5% | 0 |
| Glenoid 4 mm more lateral (10) | +3° | +5° | −4° | +6° | −5° | +20% | +1% | +6% | 0 |
| Glenoid 7 mm more lateral (13) | +6° | +12° | −4° | +17° | −4° | +37% | +3% | +11% | 0 |
| Whole joint 3 mm higher | −7° | −15° | −12° | −28° | −16° | −21% | +7% | −1% | −3.0 mm |
| Whole joint 3 mm lower | +4° | +10° | +8° | +10° | +5° | +26% | −6% | +2% | +3.0 mm |
| Sphere 4 mm eccentric | +6° | +14° | +10° | +15° | +6° | +33% | −8% | +3% | +4.0 mm |
| Sphere 42 instead of 36 mm | 0 | +6° | +8° | +9° | +5° | +15% | −1% | +1% | +0.8 mm |
| Baseplate 10° inferior tilt | +2° | +4° | +6° | +2° | +3° | +11% | −3% | +1% | +1.6 mm |
| Baseplate 10° superior tilt | −4° | −7° | −4° | −14° | −6° | −9% | +2% | −1% | −1.6 mm |
| Baseplate 10° more retroverted | −1° | +2° | −8° | +1° | −6° | −4% | +1% | +1% | 0 |
| Neck 145 instead of 135° | +6° | 0 | −2° | −26° | −14° | +15% | −1% | +6% | +2.7 mm |
| Neck 155 instead of 135° | +12° | −1° | −17° | −43° | −24° | +24% | 0 | +12% | +4.9 mm |
| Liner 6 mm thicker | 0 | 0 | 0 | 0 | 0 | +49% | 0 | +8% | +3.1 mm |
| Cut 3 mm lower | −5° | 0 | 0 | 0 | 0 | −33% | +3% | −8% | −4.1 mm |
| Cut 6 mm lower | −10° | 0 | 0 | 0 | 0 | −57% | +6% | −17% | −8.2 mm |
| Stem 10° more retroverted (30) | −4° | +10° | −10° | 0 | +2° | +9% | +4% | +1% | +0.9 mm |
| Stem 20° less retroverted (0) | −2° | −20° | +10° | −4° | −14° | −22% | +1% | +2% | −2.5 mm |

What follows from it:

- **Lateralisation** pays up to about 6 mm. Below 4 mm extension and external rotation drop; beyond 8 mm the load on the acromion goes on rising (about 1.3% per mm) for little motion.
- **Lower is better than larger.** One mm lower gives about 3.5° of external rotation and takes 2% off the effort of the deltoid. Six mm more diameter gives 5°.
- **Neck angle** is the largest trade: 155° gives elevation and takes extension, adduction, rotation behind the back and bone load. A pooled clinical analysis points the same way, with fewer dislocations and less notching at lower angles (10.1016/j.xrrt.2021.02.002).
- **Thicker liners** give no motion, only tension and load. Use them for stability, not by default.
- **A lower cut** is the cleanest way to take tension and load off when the arm gets long. It costs about 1.6° of elevation per mm.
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
| isa Inlay | 42 → 48 | 38 → 48 | 49 → 52 | 127 → 124 | 1.22 → 1.22 | 1.20 → 1.22 | 6.1 → 6.3 | 24 → 23 | 83 → 85 | 86 |
| isa Onlay | 38 → 42 | 38 → 40 | 48 → 50 | 122 → 111 | 1.29 → 1.25 | 1.27 → 1.13 | 6.1 → 6.1 | 24 → 20 | 82 → 88 | 89 |
| FX Humelock II | 50 → 50 | 46 → 58 | 51 → 60 | 121 → 116 | 1.27 → 1.25 | 1.17 → 1.14 | 6.3 → 6.3 | 24 → 21 | 86 → 86 | 86 |
| FX V135 | 45 → 52 | 64 → 80 | 60 → 60 | 118 → 112 | 1.25 → 1.25 | 1.16 → 1.15 | 6.1 → 7.2 | 23 → 22 | 85 → 87 | 87 |
| AETOS | 48 → 49 | 74 → 74 | 60 → 60 | 123 → 120 | 1.28 → 1.25 | 1.30 → 1.19 | 6.8 → 6.8 | 24 → 21 | 82 → 85 | 87 |
| Ascend Flex, Perform glenoid | 46 → 47 | 48 → 46 | 43 → 48 | 130 → 122 | 1.32 → 1.29 | 1.47 → 1.31 | 6.4 → 6.4 | 32 → 27 | 74 → 84 | 86 |
| Ascend Flex, Aequalis glenoid | 28 → 36 | 28 → 36 | 40 → 36 | 113 → 115 | 1.27 → 1.27 | 1.36 → 1.20 | 5.0 → 5.3 | 29 → 26 | 73 → 83 | 87 |
| Perform | 44 → 50 | 40 → 66 | 46 → 52 | 124 → 118 | 1.26 → 1.24 | 1.22 → 1.16 | 6.8 → 6.8 | 24 → 21 | 85 → 86 | 88 |
| Delta Xtend | 22 → 42 | 18 → 34 | 34 → 40 | 136 → 134 | 1.20 → 1.22 | 1.31 → 1.26 | 4.8 → 6.5 | 24 → 24 | 75 → 81 | 85 |
| SMR | 20 → 31 | 17 → 32 | 23 → 33 | 124 → 124 | 1.23 → 1.23 | 1.31 → 1.20 | 4.9 → 6.1 | 24 → 23 | 74 → 82 | 85 |
| PRIMA | 40 → 43 | 42 → 49 | 41 → 51 | 124 → 121 | 1.28 → 1.26 | 1.28 → 1.25 | 5.0 → 6.6 | 23 → 22 | 84 → 85 | 87 |
| Comprehensive | 39 → 45 | 34 → 38 | 48 → 44 | 122 → 121 | 1.28 → 1.27 | 1.21 → 1.21 | 8.2 → 8.1 | 25 → 25 | 84 → 85 | 86 |
| Identity | 41 → 50 | 34 → 44 | 46 → 54 | 120 → 116 | 1.22 → 1.23 | 1.09 → 1.03 | 8.2 → 9.0 | 23 → 21 | 86 → 91 | 91 |
| Equinoxe | 22 → 22 | 23 → 23 | 26 → 26 | 114 → 114 | 1.30 → 1.27 | 1.34 → 1.26 | 3.3 → 3.3 | 24 → 24 | 76 → 76 | 81 |
| Global Unite | 22 → 36 | 18 → 26 | 34 → 38 | 137 → 136 | 1.20 → 1.22 | 1.31 → 1.34 | 4.8 → 6.3 | 24 → 25 | 76 → 77 | 82 |
| Trabecular Metal | 12 → 35 | 14 → 30 | 34 → 48 | 124 → 128 | 1.19 → 1.22 | 1.20 → 1.22 | 4.3 → 5.0 | 23 → 24 | 81 → 82 | 84 |
| RSP / AltiVate | 14 → 35 | 20 → 54 | 23 → 54 | 116 → 123 | 1.16 → 1.18 | 1.17 → 1.14 | 3.5 → 6.2 | 19 → 20 | 76 → 84 | 87 |
| Affinis Inverse | 4 → 4 | 5 → 5 | 4 → 11 | 131 → 132 | 1.18 → 1.17 | 1.22 → 1.22 | 4.4 → 4.6 | 23 → 23 | 64 → 65 | 74 |
| Univers Revers | 43 → 43 | 64 → 62 | 58 → 58 | 130 → 130 | 1.24 → 1.24 | 1.21 → 1.18 | 6.8 → 6.8 | 24 → 24 | 83 → 84 | 86 |
| Medacta | 40 → 60 | 26 → 42 | 38 → 54 | 132 → 130 | 1.21 → 1.23 | 1.23 → 1.24 | 7.0 → 7.4 | 24 → 23 | 81 → 85 | 86 |
| **All** | 38 → 44 | 34 → 42 | 43 → 48 | 124 → 121 | 1.25 → 1.24 | 1.24 → 1.19 | 5.7 → 6.4 | 24 → 23 | 82 → 85 | 86 |

Plans lengthening the arm by more than 25 mm: 32 before, 25 after. Warnings: 96 to 93.

## Limits

- Eight people, none with severe arthritis or bone loss. Glenoids with wear need the individual search, not the median.
- Contact of bone and implant only. Capsule, scars and conjoint tendon stop the arm earlier, and rotation is overestimated.
- One choice at a time, twice over: two changes that only help together can be missed.
- Uncertain implant dimensions (see `implant-dimensions.md`) carry over, above all for isa, Identity and the retentive liners.
- The shoulders of the experiment had their supraspinatus set to torn. With an intact cuff, tension matters more and lateralisation is limited by the subscapularis.
