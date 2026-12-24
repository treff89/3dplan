// State of the cuff for the muscle and load model, as strength left before fat is taken into account.
export const CUFFS = {
  supra: { label: 'Supraspinatus torn', s: { supraspinatus: 0, infraspinatus: 1, teres_minor: 1, subscapularis: 1 } },
  intact: { label: 'Intact', s: { supraspinatus: 1, infraspinatus: 1, teres_minor: 1, subscapularis: 1 } },
  posterior: { label: 'Supraspinatus and infraspinatus torn', s: { supraspinatus: 0, infraspinatus: 0, teres_minor: 1, subscapularis: 1 } },
  massive: { label: 'Only teres minor left', s: { supraspinatus: 0, infraspinatus: 0, teres_minor: 1, subscapularis: 0 } },
};
