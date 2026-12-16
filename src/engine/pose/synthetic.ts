import type { PoseFrame, PoseLandmark, Side } from '@/types';
import { idx, other, LM } from './landmarks';

/**
 * Synthetic kinematic pose generator.
 * Produces 33-landmark frames from a simple 2D articulated figure with known
 * ground truth. Used for (1) the clearly labelled demo mode and (2) automated
 * engine tests. It is NOT evidence of clinical validity and never represents
 * the output of the pose model on a real person.
 */
export interface SynthRep { amp: number; outMs: number; holdMs: number; returnMs: number; restMs: number; comp?: number }
export interface SynthOptions {
  script: string;
  side: Side;
  reps?: SynthRep[];
  fps?: number;
  width?: number;
  height?: number;
  /** Gaussian landmark noise, as a fraction of image height. */
  noise?: number;
  seed?: number;
  leadMs?: number;
  /** Intervals where foot landmarks become invisible. */
  dropouts?: [number, number][];
  /** hold scripts: total duration and sway amplitude (% of leg length). */
  holdMs?: number;
  swayAmp?: number;
  /** Rotates the whole figure (camera roll), degrees. */
  roll?: number;
}
export interface SynthResult { frames: PoseFrame[]; truth: { reps: number; amplitudes: number[]; unit: string; durationMs: number } }

const rad = (d: number) => (d * Math.PI) / 180;
type V = { x: number; y: number };
const rot = (p: V, c: V, deg: number): V => {
  const a = rad(deg), dx = p.x - c.x, dy = p.y - c.y;
  return { x: c.x + dx * Math.cos(a) - dy * Math.sin(a), y: c.y + dx * Math.sin(a) + dy * Math.cos(a) };
};
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ease = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, u)));

export const DEFAULT_SYNTH_REPS: SynthRep[] = [
  { amp: 1, outMs: 1100, holdMs: 400, returnMs: 1300, restMs: 700 },
  { amp: 0.95, outMs: 1200, holdMs: 300, returnMs: 1200, restMs: 800 },
  { amp: 1.05, outMs: 1000, holdMs: 500, returnMs: 1400, restMs: 700 },
  { amp: 0.4, outMs: 900, holdMs: 200, returnMs: 900, restMs: 800 }, // incomplete on purpose
  { amp: 1, outMs: 1100, holdMs: 400, returnMs: 1200, restMs: 700, comp: 1 }, // with compensation
  { amp: 0.9, outMs: 500, holdMs: 100, returnMs: 500, restMs: 900 }, // fast on purpose
  { amp: 1, outMs: 1200, holdMs: 400, returnMs: 1300, restMs: 700 },
  { amp: 0.97, outMs: 1100, holdMs: 350, returnMs: 1250, restMs: 900 },
];

/** Nominal full amplitude per script, in the unit of the exercise's primary signal. */
export const SCRIPT_AMPLITUDE: Record<string, { amp: number; unit: string }> = {
  open_df: { amp: 16, unit: 'deg' }, open_pf: { amp: 30, unit: 'deg' }, open_pump: { amp: 28, unit: 'deg' },
  ktw: { amp: 28, unit: 'deg' }, heel_raise: { amp: 28, unit: 'pct_shank' }, toe_raise: { amp: 18, unit: 'pct_shank' },
  step_up: { amp: 20, unit: 'pct_trunk' }, step_down: { amp: 45, unit: 'deg' }, lat_step: { amp: 20, unit: 'pct_trunk' },
  weight_shift: { amp: 12, unit: 'pct_leg' }, frontal_in: { amp: 18, unit: 'deg' }, frontal_ev: { amp: 12, unit: 'deg' },
  balance: { amp: 0, unit: 'pct_leg' },
};

interface Figure { sh: V; hip: V; knee: V; ankle: V; heel: V; toe: V; oHip: V; oKnee: V; oAnkle: V; oHeel: V; oToe: V; oSh: V }

const S = 0.2, TH = 0.2, TR = 0.25; // shank, thigh, trunk as fractions of image height

/** Standing sagittal figure facing +x, built from the ground up. */
function standing(o: { heelPitch?: number; toePitch?: number; shankFwd?: number; knee?: number; trunk?: number; groundY?: number; x?: number }): Omit<Figure, 'oHip' | 'oKnee' | 'oAnkle' | 'oHeel' | 'oToe' | 'oSh'> {
  const gy = o.groundY ?? 0.9, x0 = o.x ?? 0.45;
  let heel = { x: x0 - 0.03, y: gy }, toe = { x: x0 + 0.09, y: gy }, ankle = { x: x0, y: gy - 0.035 };
  if (o.heelPitch) { heel = rot(heel, toe, o.heelPitch); ankle = rot(ankle, toe, o.heelPitch); }
  if (o.toePitch) toe = rot(toe, heel, -o.toePitch);
  const s = rad(o.shankFwd ?? 0), k = rad((o.shankFwd ?? 0) - (o.knee ?? 0)), t = rad(o.trunk ?? 0);
  const knee = { x: ankle.x + S * Math.sin(s), y: ankle.y - S * Math.cos(s) };
  const hip = { x: knee.x + TH * Math.sin(k), y: knee.y - TH * Math.cos(k) };
  const sh = { x: hip.x + TR * Math.sin(t), y: hip.y - TR * Math.cos(t) };
  return { sh, hip, knee, ankle, heel, toe };
}

function figureAt(script: string, a: number, comp: number, sway: number): { fig: Figure; frontal: boolean } {
  const mirror = (f: Omit<Figure, 'oHip' | 'oKnee' | 'oAnkle' | 'oHeel' | 'oToe' | 'oSh'>, still?: typeof f): Figure => {
    const b = still ?? f; const d = { x: 0.015, y: -0.004 };
    const m = (p: V) => ({ x: p.x + d.x, y: p.y + d.y });
    return { ...f, oHip: m(f.hip), oSh: m(f.sh), oKnee: m(b.knee), oAnkle: m(b.ankle), oHeel: m(b.heel), oToe: m(b.toe) };
  };
  switch (script) {
    case 'open_df': case 'open_pf': case 'open_pump': {
      // Long-sitting: leg horizontal toward +x, sole facing +x, toes up.
      const ankle = { x: 0.68, y: 0.62 };
      const knee = { x: ankle.x - S, y: ankle.y - rad(comp) * S };
      const hip = { x: knee.x - TH, y: ankle.y };
      const sh = { x: hip.x - 0.04, y: hip.y - TR };
      const dir = script === 'open_df' ? -1 : 1; // rotation sign: − toward the shin
      const heel = rot({ x: ankle.x + 0.035, y: ankle.y + 0.03 }, ankle, dir * a);
      const toe = rot({ x: ankle.x + 0.035, y: ankle.y - 0.09 }, ankle, dir * a);
      return { fig: mirror({ sh, hip, knee, ankle, heel, toe }), frontal: false };
    }
    case 'ktw': return { fig: mirror(standing({ shankFwd: a, knee: a * 1.2, heelPitch: comp * 0.6, trunk: 4 }), standing({ x: 0.3 })), frontal: false };
    case 'heel_raise': {
      const pitch = (Math.asin(Math.min(0.99, a / 100 / (0.12 / S))) * 180) / Math.PI;
      return { fig: mirror(standing({ heelPitch: pitch, knee: comp * 1.6, shankFwd: comp * 0.8, trunk: 2 })), frontal: false };
    }
    case 'toe_raise': {
      const pitch = (Math.asin(Math.min(0.99, a / 100 / (0.12 / S))) * 180) / Math.PI;
      return { fig: mirror(standing({ toePitch: pitch, trunk: 2 + comp * 1.4 })), frontal: false };
    }
    case 'step_up': {
      // Foot fixed on a step; the knee extends from flexed (start) to straight (a = rise in % leg).
      const kMax = 62; const rise0 = (S + TH) - (S * Math.cos(rad(kMax * 0.45)) + TH * Math.cos(rad(kMax * 0.55)));
      const target = Math.max(0, rise0 - (a / 100) * TR);
      let k = kMax; // solve knee flexion giving the remaining drop (monotonic → bisection)
      let lo = 0, hi = kMax;
      for (let i = 0; i < 30; i++) { k = (lo + hi) / 2; const d = (S + TH) - (S * Math.cos(rad(k * 0.45)) + TH * Math.cos(rad(k * 0.55))); if (d > target) hi = k; else lo = k; }
      return { fig: mirror(standing({ groundY: 0.82, shankFwd: k * 0.45, knee: k, trunk: 6 + k * 0.15 + comp * 2 }), standing({ groundY: 0.9, x: 0.38 })), frontal: false };
    }
    case 'step_down': return { fig: mirror(standing({ groundY: 0.8, shankFwd: a * 0.45, knee: a, trunk: 4 + a * 0.2 + comp * 2 })), frontal: false };
    default: return { fig: frontalFigure(script, a, comp, sway), frontal: true };
  }
}

/** Frontal figure facing the camera (subject's right appears on image left). */
function frontalFigure(script: string, a: number, comp: number, sway: number): Figure {
  const cx = 0.5, gy = 0.9, half = 0.055, L = S + TH;
  const lean = comp * 1.2;
  let lift = 0, shift = 0, kneeIn = 0;
  if (script === 'lat_step') { lift = (a / 100) * TR - 0.06; kneeIn = comp * 0.004; }
  if (script === 'weight_shift') shift = -(a / 100) * L; // toward the subject's right (image left)
  shift += (sway / 100) * L;
  const leg = (sx: number, footRot: number) => {
    const ankle = { x: cx + sx * half, y: gy - 0.035 };
    const heel = { x: ankle.x, y: ankle.y + 0.02 };
    const toe = rot({ x: ankle.x + sx * 0.008, y: ankle.y + 0.05 }, heel, footRot);
    const hip = { x: cx + sx * half + shift, y: gy - 0.035 - L - lift };
    const knee = { x: (hip.x + ankle.x) / 2 - sx * kneeIn * (sx < 0 ? 1 : 0), y: (hip.y + ankle.y) / 2 };
    return { ankle, heel, toe, hip, knee };
  };
  const fr = script === 'frontal_in' ? a : script === 'frontal_ev' ? -a : 0;
  const r = leg(-1, fr), l = leg(1, 0);
  const top = (h: V, sx: number) => rot({ x: h.x + sx * 0.03, y: h.y - TR }, { x: cx + shift, y: h.y }, lean);
  return { hip: r.hip, knee: r.knee, ankle: r.ankle, heel: r.heel, toe: r.toe, sh: top(r.hip, -1), oHip: l.hip, oKnee: l.knee, oAnkle: l.ankle, oHeel: l.heel, oToe: l.toe, oSh: top(l.hip, 1) };
}

export function generateSynthetic(opts: SynthOptions): SynthResult {
  const fps = opts.fps ?? 30, W = opts.width ?? 720, H = opts.height ?? 1280, lead = opts.leadMs ?? 2600;
  const rng = mulberry32(opts.seed ?? 7);
  const gauss = () => Math.sqrt(-2 * Math.log(rng() + 1e-12)) * Math.cos(2 * Math.PI * rng());
  const nominal = SCRIPT_AMPLITUDE[opts.script] ?? { amp: 10, unit: 'deg' };
  const isHold = opts.script === 'balance';
  const reps = isHold ? [] : (opts.reps ?? DEFAULT_SYNTH_REPS);
  const timeline: { t0: number; r: SynthRep }[] = [];
  let t = lead;
  for (const r of reps) { timeline.push({ t0: t, r }); t += r.outMs + r.holdMs + r.returnMs + r.restMs; }
  const total = isHold ? lead + (opts.holdMs ?? 15000) : t + 600;
  const frames: PoseFrame[] = [];
  const n = Math.round((total / 1000) * fps);
  for (let i = 0; i <= n; i++) {
    const tm = (i * 1000) / fps;
    let a = 0, comp = 0;
    for (const { t0, r } of timeline) {
      const dt = tm - t0;
      if (dt < 0 || dt > r.outMs + r.holdMs + r.returnMs) continue;
      const u = dt < r.outMs ? ease(dt / r.outMs) : dt < r.outMs + r.holdMs ? 1 : 1 - ease((dt - r.outMs - r.holdMs) / r.returnMs);
      a = u * r.amp * nominal.amp; comp = u * (r.comp ?? 0) * 10;
      if (opts.script === 'open_pump' && dt > r.outMs + r.holdMs + r.returnMs * 0.55) a -= 8 * Math.sin(Math.PI * ((dt - r.outMs - r.holdMs - r.returnMs * 0.55) / (r.returnMs * 0.45)));
    }
    let sway = 0;
    if (isHold && tm > lead) {
      const s = (tm - lead) / 1000, A = opts.swayAmp ?? 1.5;
      sway = A * (0.6 * Math.sin(2 * Math.PI * 0.35 * s) + 0.4 * Math.sin(2 * Math.PI * 0.9 * s + 1));
    }
    const { fig, frontal } = figureAt(opts.script, a, comp, sway);
    const dropped = (opts.dropouts ?? []).some(([d0, d1]) => tm >= d0 && tm <= d1);
    frames.push({ t: tm, width: W, height: H, landmarks: toLandmarks(fig, frontal, opts.side, W, H, opts.noise ?? 0.0015, gauss, dropped, opts.roll ?? 0) });
  }
  return { frames, truth: { reps: reps.length, amplitudes: reps.map((r) => r.amp * nominal.amp), unit: nominal.unit, durationMs: total } };
}

function toLandmarks(f: Figure, frontal: boolean, side: Side, W: number, H: number, noise: number, gauss: () => number, dropped: boolean, roll: number): PoseLandmark[] {
  const lms: PoseLandmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 0 }));
  // Figure units are fractions of image HEIGHT (isotropic); convert x to width fraction.
  const put = (i: number, p: V, vis: number) => {
    const q = roll ? rot(p, { x: 0.5, y: 0.6 }, roll) : p;
    const xpx = (q.x - 0.5) * H + W / 2 + gauss() * noise * H, ypx = q.y * H + gauss() * noise * H;
    lms[i] = { x: xpx / W, y: ypx / H, z: 0, visibility: vis };
  };
  // In frontal figures the generated primary leg is the subject's right; mirror for left.
  const mx = (p: V): V => (frontal && side === 'left' ? { x: 1 - p.x, y: p.y } : p);
  const o = other(side);
  const farVis = frontal ? 0.95 : 0.6;
  const footVis = dropped ? 0.15 : 0.95;
  put(idx(side, 'shoulder'), mx(f.sh), 0.97); put(idx(side, 'hip'), mx(f.hip), 0.97); put(idx(side, 'knee'), mx(f.knee), 0.96);
  put(idx(side, 'ankle'), mx(f.ankle), footVis); put(idx(side, 'heel'), mx(f.heel), footVis); put(idx(side, 'toe'), mx(f.toe), footVis);
  put(idx(o, 'shoulder'), mx(f.oSh), farVis); put(idx(o, 'hip'), mx(f.oHip), farVis); put(idx(o, 'knee'), mx(f.oKnee), farVis);
  put(idx(o, 'ankle'), mx(f.oAnkle), dropped ? 0.15 : farVis); put(idx(o, 'heel'), mx(f.oHeel), dropped ? 0.15 : farVis); put(idx(o, 'toe'), mx(f.oToe), dropped ? 0.15 : farVis);
  const shMid = mx({ x: (f.sh.x + f.oSh.x) / 2, y: (f.sh.y + f.oSh.y) / 2 });
  const head = { x: shMid.x + (frontal ? 0 : 0.01), y: shMid.y - 0.075 };
  for (const i of [LM.nose, 1, 2, 3, 4, 5, 6, 9, 10]) put(i, { x: head.x + (frontal ? 0 : 0.02), y: head.y }, 0.9);
  put(LM.leftEar, { x: head.x - (frontal ? -0.03 : 0.02), y: head.y }, 0.8); put(LM.rightEar, { x: head.x - (frontal ? 0.03 : 0.02), y: head.y }, 0.8);
  const arm = (s: Side) => {
    const shp = lms[idx(s, 'shoulder')];
    const base = { x: ((shp.x * W - W / 2) / H) + 0.5, y: shp.y };
    const sx = frontal ? (s === 'left' ? 1 : -1) * 0.02 : 0;
    const e = { x: base.x + sx, y: base.y + 0.13 }, w = { x: base.x + sx * 1.5, y: base.y + 0.25 };
    const [ei, wi] = s === 'left' ? [13, 15] : [14, 16];
    const v = lms[idx(s, 'shoulder')].visibility * 0.9;
    lms[ei] = { x: ((e.x - 0.5) * H + W / 2) / W, y: e.y, z: 0, visibility: v };
    lms[wi] = { x: ((w.x - 0.5) * H + W / 2) / W, y: w.y, z: 0, visibility: v };
    for (const k of s === 'left' ? [17, 19, 21] : [18, 20, 22]) lms[k] = { ...lms[wi] };
  };
  arm('left'); arm('right');
  return lms;
}
