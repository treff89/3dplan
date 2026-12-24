# Muscle, bone load and daily tasks: how the model works and how far to trust it

Code: `src/shoulder/load.js` (muscles, forces, bone), `tasks.js` (daily tasks), `balance.js` (the five ratings), `optimise.js` and `advice.js` (search and suggestions). Everything runs on the patient's own segmented CT. It compares plans with the patient's own shoulder and with each other. It does not predict strength, motion after surgery or a fracture.

## What is modelled

**Deltoid.** 32 strands: 10 along the scapular spine, 14 around the outer border of the acromion, 8 along the clavicle. Origins lie on the patient's bone. Strength per part follows the cross-sections measured in cadavers (front 4.5, middle 15.1, back 5.0 cm²; Vila-Dieguez 2027, 10.1016/j.aanat.2026.153367) at 40 N/cm². Fibre lengths come from the same source (121, 102 and 114 mm), scaled to the size of the scapula. Division into parts after Sakoma 2011 (10.1111/j.1469-7580.2010.01325.x). Insertion and the distribution within a part follow the Delft shoulder model.

**Cuff.** 24 strands of the Delft model with the same cadaver cross-sections. The state of the cuff can be chosen (supraspinatus torn is the default); fat seen on CT lowers strength.

**Paths.** Each strand is an elastic string around the bone, the implant and the tuberosity, solved on distance fields. It starts on its own side of the scapula: supraspinatus in its fossa and under the acromion, infraspinatus, teres minor and posterior deltoid behind the blade, subscapularis in front of it; the cuff goes by way of a gate beside the glenoid. A step or a stretch that would cross the blade is not taken, so a line cannot jump through bone a few millimetres thick. Over the blade and the coracoid the deltoid keeps 7 mm away, because other muscles lie there. The string is tightened from 4 pieces to 8 to 16; lengths are then within 0.3 mm and lever arms mostly within 1 to 2 mm of a string tightened for 1500 rounds. When the arm moves, each string slides on from where it lay before. Solved anew for every position, one cuff line in ten of the own shoulder jumped to another way round the head, and the forces with it.

**What the cuff does after a reverse.** The remaining cuff steers and compresses; for lifting it counts with 60% of its strength. With its full strength it took over part of the extra work of a lateral glenoid in the model, unlike in the published experiments. The value was chosen to match them.

**Length and force.** Active force has its best length where the fibres of the own shoulder are with the arm raised 45°. Passive tension rises exponentially beyond the best length and equals full strength at 60% stretch.

**Holding the arm.** At rest and at 30, 60 and 90° of elevation the muscles have to balance the weight of the arm (5% of body weight). Passive tension acts first; the rest is shared for the least sum of squared effort. The scapula takes its share of the elevation (joint to scapula 1.9 to 1; a meta-analysis found 1.6, range 0.8 to 2.7, after reverse replacement, 10.1016/j.jse.2025.08.010).

**Acromion and scapular spine.** The bone from the base of the spine to the tip of the acromion is cut into sections every 2.5 mm. Each section has its real outline and a stiffness from its CT density. The pull of every strand bends, twists and stretches it. The number shown is the highest strain over a day of light use (35% hanging, 30% at 30°, 22% at 60°, 13% at 90°), divided by that of the own shoulder with the same cuff. Zones follow Levy: III spine and base, II middle of the acromion, I front.

**Stability.** The angle between the joint force and the axis of the cup, against the edge of its bowl; and the compression at rest.

**Daily tasks.** The hand is placed on seven targets (mouth, back of the head, opposite shoulder, shelf overhead, back pocket, small of the back, upper lumbar spine). The elbow may swing around the line from shoulder to hand. If every elbow position touches, the scapula has to move further than usual; a task counts as reached if 10° are enough (after Terrier 2013, 10.1016/j.jse.2012.09.014). The arm elevations this gives match those measured in people: hair 119 ± 10°, opposite armpit 46 ± 12° (Rundquist 2009, 10.1097/PHM.0b013e3181ae0733).

## Checks against published numbers

Eight shoulders of eight people from CT, Perform construct, version 2.4: median and range. In one of them (s0482) the acromion is not completely in the scan; it gives most of the extreme values.

| Quantity | Model | Published |
|---|---|---|
| Deltoid force, per mm of glenoid lateralisation (5 and 10 mm) | +1.2% and +1.6% (−0.5 to +4.6) | +1.5% (61 to 70% of body weight over 10 mm; 10.1007/s11999-015-4526-0) |
| Joint force, per mm of glenoid lateralisation | +2.3% and +2.9% (+0.9 to +6.8) | +3.2% (53 to 70% over 10 mm; same) |
| Strain or stress in acromion and spine, per mm of glenoid lateralisation | +1.0% and +1.4% (−0.2 to +2.7) | +1.6 to +2.1% (10.1177/1758573220910093), +1.7% (10.1016/j.jse.2016.04.011) |
| The same, per mm that the joint centre is lowered | −1.3% (−3.5 to −0.4) | −0.5% (10.1016/j.jse.2016.04.011), −1% (10.1177/1758573220910093) |
| Resting strain, per mm of lengthening | 70 microstrain (34 to 165) | 79 above 25 mm (10.1016/j.jse.2020.04.004) |
| Fibre length of front and middle deltoid at rest | 1.24 (1.15 to 1.28) | 1.24 to 1.29 (10.1016/j.jse.2023.05.035) |
| Gain in leverage, middle deltoid | +12 mm (+1 to +18) | +15.5 mm (10.2106/JBJS.I.00001) |
| Gain in leverage, front deltoid | +14 mm (+7 to +16) | +10.4 mm (same) |

The load on the acromion against the own shoulder (1.3 to 2 times for a usual reverse) has no published counterpart, and it depends on how much the remaining cuff is assumed to lift. Use it to compare plans for one patient.

The beam was also compared with a finite element model (1.3 mm voxels, 5,000 to 9,000 elements) of four scapulae under the same pulls: correlation along the bone 0.83 to 0.99, ratio 0.86 to 1.00.

## What it leaves out

- The trapezius, which holds the acromion against the deltoid, the coracoacromial ligament and the serratus. Absolute strain is therefore too high; only the ratio to the own shoulder is shown.
- Capsule, scars, conjoint tendon, latissimus and pectoralis.
- Fatigue and healing of bone.
- Repair of the subscapularis: a chosen muscle is either there or not.
- The published studies disagree among themselves. One finite element study and two cadaver studies found no rise in acromial load with glenoid lateralisation, and a clinical series found none up to 8 mm (10.1016/j.jse.2023.11.018).
