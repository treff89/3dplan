// Standing positions of the scapula by posture type, for the motion test (see research/positioning-evidence.md).
export const POSTURE_PRESETS = {
  neutral: { label: 'Average standing scapula', ir: 36, tilt: 15, up: -14 },
  A: { label: 'Type A - upright', ir: 32, tilt: 23, up: -14 },
  B: { label: 'Type B - intermediate', ir: 42, tilt: 24, up: -14 },
  C: { label: 'Type C - kyphotic', ir: 53, tilt: 33, up: -14 },
  plane: { label: 'Scapular plane only (no posture)', ir: 0, tilt: 0, up: -14 },
};
/** How far the arm can be moved by hand: elevation from the vertical (negative: across the body), its plane (-90 behind, 0 to the side, 90 in front) and rotation (external +). */
export const ARM = { el: [-60, 150], plane: [-90, 130], er: [-110, 110] };
