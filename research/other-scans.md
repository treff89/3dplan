# What the program does with other people's scans

Every automatic plan of version 2.3 was tried on more shoulders than before, on purpose including scans that are injured, worn, incomplete or full of metal.

## Where the scans come from

No open collection of CT scans of arthritic, cuff-deficient or fractured shoulders was found (searched: Zenodo, Hugging Face, the NIH Imaging Data Commons, and papers that offer their data). So such shoulders had to be found in general collections:

- [TotalSegmentator CT dataset v2](https://zenodo.org/records/10047292) (CC BY 4.0), 1,228 people. The bone masks of 286 people with a shoulder in view (561 shoulders) were screened by program for a high head, a joint gap, an uneven head and bones in several pieces. The CT scans of 93 of them (127 shoulders) then went through the whole program, with five implants each.
- [NIH Imaging Data Commons](https://portal.imaging.datacommons.cancer.gov/), collection EAY131 (CC BY 4.0): two CT scans of the shoulder as made for patients, loaded into the page as DICOM.

No surgeon or radiologist has looked at these scans for this project. What is called arthropathy or a fracture below is what the shapes show.

## Results

- 127 shoulders, 635 plans, 0 crashes.
- In 9 of the first 107 shoulders version 2.2 took the hip for the shoulder, because these scans show the whole trunk. Now: 0.
- 67 shoulders get a red warning at the top of the plan (list below), 9 a note that the shaft is short, 51 neither.
- Overlap of the bone outlines with those of the collection, 13 shoulders of people that were not used to make the program: scapula 0.88 (lowest 0.79), humerus 0.95 (lowest 0.91).

The 51 shoulders with a whole joint and at least 75 mm of shaft:

| Implant | Stem fills, of the bone | Out of the bone by 1 mm or more | Largest | Presses into the cortex by more than 1.2 mm | Lengthening, median |
| --- | --- | --- | --- | --- | --- |
| isa Inlay | 63% (54 to 68) | 6 of 51 | 3.1 mm | 1 | 24 mm |
| SMR | 64% (56 to 70) | 5 of 51 | 2.3 mm | 0 | 24 mm |
| Ascend Flex, Perform glenoid | 66% (58 to 70) | 0 of 51 | 0.0 mm | 1 | 31 mm |
| Delta Xtend | 50% (42 to 58) | 1 of 51 | 1.3 mm | 0 | 24 mm |
| Ascend Flex, pyrocarbon head | 66% (56 to 71) | 0 of 51 | 0.0 mm | 1 | - |

Pyrocarbon head: centre 1.4 mm from the native one (largest 2.6), overhang more than 1.5 mm in 4 of 51, joint surface -0.4 mm against the native one.

Shoulders in which a stem or cup still leaves the bone: s0334L (SMR, 1.9 mm anterior), s0334L (isa Inlay, 1 mm anterior), s0482L (SMR, 1.7 mm anterior), s0482L (isa Inlay, 1.7 mm anterior), s0970L (SMR, 2.3 mm anterior), s0970L (isa Inlay, 1.4 mm anterior), s0970R (SMR, 2.2 mm lateral), s0986R (Delta Xtend, 1.3 mm posterior), s0986R (SMR, 2.2 mm anterior), s1207L (isa Inlay, 3.1 mm anterior), s1249R (isa Inlay, 1 mm anterior), s1314R (isa Inlay, 1.4 mm posterior). The plan marks them in red.

## Unusual shoulders, and what the program says

In 50 shoulders the only red warning is that the shaft of the humerus is missing or cut off along its side: these people lay with an arm raised out of the picture. The others, and shoulders that stood out for another reason:

| Shoulder | What the shapes show | Red warnings |
| --- | --- | --- |
| s0241L | shoulder replacement with a long stem in place, head 11 mm too high | There is metal in or beside the humerus and the scapula (31 ml). The humeral shaft is missing from this scan, or cut off along its side. |
| s0322L | small dense spots | There is metal in or beside the scapula (0.3 ml). The humeral shaft is missing from this scan, or cut off along its side. |
| s0334L | veins full of contrast medium against the bone, taken for bone in places | none |
| s0624L |  | The scapula differs strongly from a normal one. The humeral shaft is missing from this scan, or cut off along its side. |
| s0650L | incomplete scan | The scan starts below the top of the humeral head. |
| s0650R | incomplete scan | The scan starts below the top of the humeral head. |
| s0849L | head against the acromion, worn and retroverted glenoid | The humeral shaft is missing from this scan, or cut off along its side. |
| s0898R | half of the scapula and the top of the head missing | The humerus differs strongly from a normal one. Only about 50% of the scapula is in this scan. The scan starts below the top of the humeral head. |
| s0904L | head against the acromion | The scapula differs strongly from a normal one. The humeral shaft is missing from this scan, or cut off along its side. |
| s0934L | head against the acromion | none |
| s0986L | spiral fracture of the humeral shaft | The humeral shaft is not straight. |
| s1143R | incomplete scan | The scan starts below the top of the humeral head. The humeral shaft is missing from this scan, or cut off along its side. |
| s1152R | reverse shoulder replacement in place | There is metal in or beside the humerus and the scapula (32.9 ml). |
| s1171L | dislocated downwards, pieces of the rim of the glenoid and the tuberosity lie loose | The head is out of the socket in this scan. Loose pieces of bone (2.4 ml) lie in front of the glenoid. |
| s1223R | small dense spots | There is metal in or beside the scapula (0.3 ml). The humeral shaft is missing from this scan, or cut off along its side. |
| s1233L | plate with screws on the upper humerus, scan cut off through the head | The scan starts below the top of the humeral head. There is metal in or beside the humerus (3.8 ml). |
| s1298L | incomplete scan | The scan starts below the top of the humeral head. |
| s1319L | incomplete scan | The scan starts below the top of the humeral head. The humeral shaft is missing from this scan, or cut off along its side. |
| s1334R | small dense spots | There is metal in or beside the scapula (0.3 ml). The humeral shaft is missing from this scan, or cut off along its side. |
| s1350R | no metal: a vein full of contrast medium against the shaft | There is metal in or beside the humerus (1.5 ml). The humeral shaft is not straight. |

## What was changed because of these scans

- The hip is no longer mistaken for the shoulder: a collar bone nearby and a normal size count, not size alone.
- Loose pieces of bone in front of the glenoid are left out. In a fractured and dislocated shoulder the baseplate had been planned on the fragments, with 14% of it on bone; now it lies on the glenoid with about 90%.
- Metal (or contrast medium as dense as metal), a dislocated or high head, a shaft that is not straight, and scans that end too early are recognised and reported at the top of the plan.
- An impossible native version (for example −63°) is replaced by the population mean, and the page says so.
- The edge of the scan no longer counts as the edge of the bone.
- A cup is centred on the round part of the cut beside the calcar. Centred on the whole cut, which reaches into the greater tuberosity after a low cut, it had been moved outwards by up to 5 mm.
- The shaft of the stem is kept near the middle of the canal, and its size is judged where it finally lies.
- A cup that would come through the bone gets a cut up to 3 mm lower, where the bone is wider.
- The depth of reaming no longer depends on a single point.

## Lengthening of the arm, compared with a published simulation

[Bauer et al. 2024](https://doi.org/10.1016/j.jseint.2023.11.015) planned Ascend Flex and Perform on 22 shoulders. The same rules (baseplate, ball, height of the cut, tray) were applied here to nine shoulders:

| | Published | Here, arm hanging (14°) | Here, arm at 30° | Here, arm at 40° |
| --- | --- | --- | --- | --- |
| Ascend Flex 145°, cut lowered | 23.0 mm | 32.3 mm | 25.6 mm | 20.8 mm |
| Perform 135°, eccentric ball | 16.3 mm | 25.6 mm | 19.0 mm | 14.5 mm |
| Perform 135°, centred ball | 14.1 mm | 23.2 mm | 16.5 mm | 12.0 mm |

The published program keeps the arm as it lay in the scanner; the position is not given. The difference between the two implants is the same (6.7 mm there, 6.6 mm here at 30°). The glenoids here are also about 4 mm taller. Lengthening in this program is therefore higher than in planning programs that use the position in the scanner; the panel *Measurements* shows both.

## What these tests do not show

Whether a surgeon would plan the same. The scans have 1.5 mm voxels, most of the people had no shoulder complaint that is recorded, and only a handful of shoulders are truly worn or broken. Severe glenoid erosion (types B3, C and E) is nearly absent.
