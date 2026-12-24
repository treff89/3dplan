// What the shoulder tests share: the synthetic shoulder, its plans and a few checks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { phantom } from './phantom.js';
import { cadReady } from '../src/implants/cad.js';
import * as K from '../src/shoulder/case.js';
import { placeGlenoid, lowestCut } from '../src/shoulder/plan.js';
import { fits } from '../src/implants/catalogue.js';
import { romContext, romTable, elevationTable, contactSite, armLimits, armMatrix, clearance, poseSwing, swingAngles, ARM } from '../src/shoulder/rom.js';
const { autoPlan, refitPlate, evalGlenoid, placeHumerus, sysG } = K;
import { glenoid as glenoidSystem } from '../src/implants/catalogue.js';
import { edgeCheck, meshStats } from '../src/core/meshops.js';
import { shapeFrame, headFromShape } from '../src/shoulder/version.js';
import { sub, dot, unit, dist, perpTo, mvec, rotAxis, angle, RAD } from '../src/shoulder/vec.js';

await cadReady(); // the real implant shapes
const seg = phantom(), cx = K.buildCase(seg), { truth } = seg, an = cx.an;
const plans = new Map(), planFor = (id) => structuredClone(plans.get(id) ?? plans.set(id, K.autoPlan(cx, id)).get(id));
const near = (v, want, tol, what) => assert.ok(Math.abs(v - want) <= tol, `${what}: ${v.toFixed(2)}, expected ${want.toFixed(2)} +- ${tol}`);
const between = (v, lo, hi, what) => assert.ok(v >= lo && v <= hi, `${what}: ${v}, expected ${lo}..${hi}`);
const finite = (o, path) => {
  if (typeof o === 'number') assert.ok(Number.isFinite(o), `${path} is ${o}`);
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) finite(v, `${path}.${k}`);
};

const MOTIONS = ['abd', 'add', 'scap', 'flex', 'ext', 'er0', 'ir0', 'er60', 'ir60', 'irb'];
const rom = (plan, opts = {}) => K.runRom(cx, plan, K.evaluate(cx, plan), opts, { maps: false }).out.table;
export { test, assert, K, ARM, RAD, angle, armLimits, armMatrix, cadReady, clearance, contactSite, dist, dot, edgeCheck, elevationTable, fits, glenoidSystem, headFromShape, lowestCut, meshStats, mvec, perpTo, phantom, placeGlenoid, poseSwing, romContext, romTable, rotAxis, shapeFrame, sub, swingAngles, unit, seg, plans, near, between, finite, MOTIONS, rom, autoPlan, refitPlate, evalGlenoid, placeHumerus, sysG, cx, truth, an, planFor };
