// Which design draws which system of the catalogue. A key covers the glenoid side, the humeral side, or both.
import comprehensive from './comprehensive.js';
import { isaGlenoid, isaInlay, isaOnlay } from './isa.js';
import { fxGlenoid, fxV135, humelock2 } from './fx.js';
import smr from './smr.js';
import equinoxe from './exactech.js';
import tmr from './tmr.js';
import { aequalis, flexStem, perform, performGlenoid } from './stryker.js';
import { unite, xtend } from './depuy.js';
import { affinis, medacta, pyrotitan } from './europe.js';
import { aetos, djo, univers } from './us.js';
import identity from './identity.js';
import prima from './prima.js';

export const DESIGNS = {
  comprehensive, identity, prima, isa: isaGlenoid, 'isa-inlay': isaInlay, 'isa-onlay': isaOnlay, 'fx-rsa': fxGlenoid, humelock2, 'fx-v135': fxV135, smr, equinoxe, 'tm-reverse': tmr, 'perform-rev': performGlenoid, 'aeq-rev2': aequalis, perform, 'ascend-flex': flexStem, 'flex-pyc': flexStem,
  'delta-xtend': xtend, 'global-unite': unite, affinis, 'affinis-inverse': affinis, medacta, 'medacta-mss': medacta, pyrotitan, aetos, univers, 'univers-revers': univers, rsp: djo, 'rsp-altivate': djo,
};
