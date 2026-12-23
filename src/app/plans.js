// Several plans for one scan. The posture, the resting arm and the native version describe the patient, so every plan
// shares them and the plans stay comparable; everything else belongs to one plan.
import { PRESETS } from '../implants/catalogue.js';

export const MAX_PLANS = 8;
/** Text that is the same for equal plans, whatever the order of their settings. */
export const stable = (v) => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((q) => [q, x[q]])) : x));

/** The plan with the patient's settings taken from another plan. */
export function withPatient(plan, src) {
  const out = structuredClone(plan), d = src.nativeRetro - plan.nativeRetro; out.nativeRetro = src.nativeRetro;
  if (src.nativeManual) out.nativeManual = true; else delete out.nativeManual;
  if (src.rom) out.rom = structuredClone(src.rom);
  if (out.kind === 'hemi' && d) out.hum.retro += d; // an anatomic head keeps its place on the bone
  return out;
}
/** Same implant in the same place, whatever the patient's settings. */
export const sameImplant = (a, b) => stable(withPatient(a, b)) === stable(b);
/** Undo steps after a change of the patient's settings: steps that no longer change anything are dropped. */
export function shareSteps(steps, now, src) {
  const out = []; for (const p of steps.map((q) => withPatient(q, src))) if (!out.length || stable(out[out.length - 1]) !== stable(p)) out.push(p);
  while (out.length && stable(out[out.length - 1]) === stable(now)) out.pop(); return out;
}
/** Names for the plans; systems that occur more than once are numbered. */
export function planNames(plans) {
  const seen = {}, label = (p) => (PRESETS.find((x) => x.id === p.preset) || { label: p.preset }).label, count = {}; for (const p of plans) count[p.preset] = (count[p.preset] || 0) + 1;
  return plans.map((p) => { seen[p.preset] = (seen[p.preset] || 0) + 1; return count[p.preset] > 1 ? `${label(p)} (${seen[p.preset]})` : label(p); });
}
