import type { SelfTest } from './types';

/* Pure math for the fetal domain. Sources and checks: obgyn-work/verified-fe.md. */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
export const round = (v: number, d = 0) => { const k = 10 ** d; return Math.round(v * k) / k; };
const smooth = (x: number, a: number, b: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Seeded generator, 0 to 1. */
export function rng(seed: number) {
  let s = (Math.floor(seed) * 2654435761) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const erf = (x: number) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y; };
export const phi = (z: number) => 0.5 * (1 + erf(z / Math.SQRT2));

/* ───────────── weight and growth ───────────── */

/** Hadlock 1985, four measurements in cm, weight in g. */
export function hadlock4(bpd: number, hc: number, ac: number, fl: number) {
  return 10 ** (1.3596 - 0.00386 * ac * fl + 0.0064 * hc + 0.00061 * bpd * ac + 0.0424 * ac + 0.174 * fl);
}
/** Hadlock 1991 mean weight (g) by week; 1 SD is 12.7% of the mean at every week. */
export const weightMean = (ga: number) => Math.exp(0.578 + 0.332 * ga - 0.00354 * ga * ga);
export const SD = 0.127;
export const Z: Record<string, number> = { '3': -1.8808, '10': -1.2816, '50': 0, '90': 1.2816, '97': 1.8808 };
export const weightAt = (ga: number, z: number) => weightMean(ga) * (1 + z * SD);
export const weightZ = (ga: number, g: number) => (g / weightMean(ga) - 1) / SD;
export const weightCentile = (ga: number, g: number) => clamp(phi(weightZ(ga, g)) * 100, 0.1, 99.9);

/* ───────────── Doppler ───────────── */

/** Fetal Medicine Foundation 2019: [week, UA 5, 50, 95, MCA 5, 50, 95, CPR 5, 50, 95] */
export const FMF: number[][] = [
  [24, 0.889, 1.134, 1.446, 1.36, 1.705, 2.137, 1.121, 1.526, 2.079], [25, 0.871, 1.113, 1.42, 1.405, 1.757, 2.197, 1.181, 1.605, 2.18],
  [26, 0.854, 1.092, 1.395, 1.445, 1.805, 2.255, 1.237, 1.68, 2.281], [27, 0.836, 1.07, 1.371, 1.478, 1.848, 2.309, 1.29, 1.751, 2.378],
  [28, 0.818, 1.049, 1.346, 1.504, 1.883, 2.357, 1.336, 1.817, 2.471], [29, 0.8, 1.028, 1.322, 1.521, 1.909, 2.395, 1.375, 1.875, 2.557],
  [30, 0.782, 1.007, 1.299, 1.527, 1.924, 2.424, 1.406, 1.924, 2.634], [31, 0.763, 0.986, 1.275, 1.521, 1.926, 2.44, 1.426, 1.962, 2.7],
  [32, 0.744, 0.965, 1.252, 1.503, 1.915, 2.441, 1.436, 1.988, 2.753], [33, 0.725, 0.944, 1.229, 1.472, 1.889, 2.426, 1.434, 2.0, 2.79],
  [34, 0.706, 0.923, 1.207, 1.427, 1.848, 2.393, 1.419, 1.997, 2.811], [35, 0.687, 0.902, 1.184, 1.369, 1.791, 2.342, 1.392, 1.979, 2.813],
  [36, 0.668, 0.881, 1.162, 1.3, 1.718, 2.272, 1.353, 1.944, 2.795], [37, 0.649, 0.86, 1.14, 1.219, 1.632, 2.184, 1.301, 1.894, 2.756],
  [38, 0.63, 0.839, 1.118, 1.129, 1.532, 2.078, 1.239, 1.827, 2.696], [39, 0.61, 0.818, 1.097, 1.032, 1.421, 1.956, 1.167, 1.747, 2.615],
  [40, 0.591, 0.797, 1.075, 0.931, 1.302, 1.821, 1.086, 1.653, 2.514],
];
export function fmf(week: number) {
  const r = FMF[clamp(Math.floor(week), 24, 40) - 24];
  return { ua: r.slice(1, 4), mca: r.slice(4, 7), cpr: r.slice(7, 10) };
}
export const sdRatio = (s: number, d: number) => (d > 0 ? s / d : null);
export const pulsatility = (s: number, d: number, mean: number) => (mean > 0 ? (s - d) / mean : 0);
export const resistance = (s: number, d: number) => (s > 0 ? (s - d) / s : 0);

/** Shape of one beat from 0 (end-diastole) to 1 (peak). `k` sets how fast flow falls after the peak. */
function beat(t: number, k: number) { const up = 0.14; return t < up ? Math.sin((t / up) * (Math.PI / 2)) ** 1.4 : Math.max(0, (Math.exp(-k * (t - up)) - Math.exp(-k * (1 - up))) / (1 - Math.exp(-k * (1 - up)))); }
const meanOf = (k: number) => { let s = 0; for (let i = 0; i < 400; i++) s += beat((i + 0.5) / 400, k); return s / 400; };
const K_UA = 1.1, K_MCA = 2.4;
const M_UA = meanOf(K_UA), M_MCA = meanOf(K_MCA);
/** End-diastolic velocity (peak = 1) that gives a wanted PI for this beat shape. Below 0 means reversed flow. */
const edvFor = (pi: number, m: number) => (1 - pi * m) / (1 + pi * (1 - m));
/** One beat sampled, peak scaled to psv. */
export function wave(psv: number, edv: number, vessel: 'ua' | 'mca', n = 60): number[] {
  const k = vessel === 'ua' ? K_UA : K_MCA;
  return Array.from({ length: n }, (_, i) => edv + (psv - edv) * beat(i / n, k));
}
export interface Doppler { uaPI: number; uaPSV: number; uaEDV: number; sd: number | null; ri: number; mcaPI: number; mcaPSV: number; mcaEDV: number; cpr: number; dvA: number; ua: 'normal' | 'raised' | 'absent' | 'reversed'; mcaLow: boolean; cprLow: boolean; dv: 'positive' | 'absent' | 'reversed' }
/** Placental resistance 0 to 100. Early pattern: umbilical flow fails first. Late pattern: umbilical stays near normal while the brain dilates. */
export function doppler(week: number, resist: number, pattern: 'early' | 'late'): Doppler {
  const ref = fmf(week); const r = clamp(resist, 0, 100);
  const stop = 1 / M_UA; // PI at which this beat shape has no end-diastolic flow
  const lo = ref.ua[1] * 0.92;
  const uaPI = pattern === 'late' ? ref.ua[1] * 0.95 + (r / 100) * (ref.ua[2] * 0.98 - ref.ua[1] * 0.95)
    : r < 60 ? lo + (r / 60) * (stop - lo) : r <= 78 ? stop : stop + ((r - 78) / 22) * 1.0;
  let e = edvFor(uaPI, M_UA);
  if (Math.abs(e) < 0.008) e = 0;
  const drop = pattern === 'early' ? 0.44 * smooth(r, 8, 70) : 0.42 * smooth(r, 15, 95);
  const mcaPI = ref.mca[1] * (1 - drop);
  const em = Math.max(0.02, edvFor(mcaPI, M_MCA));
  let dvA = pattern === 'early' ? 0.42 - 0.62 * smooth(r, 62, 100) : 0.42;
  if (Math.abs(dvA) < 0.03) dvA = 0;
  const cpr = mcaPI / uaPI;
  return {
    uaPI, uaPSV: 45, uaEDV: 45 * e, sd: sdRatio(1, e), ri: resistance(1, e), mcaPI, mcaPSV: 48, mcaEDV: 48 * em, cpr, dvA,
    ua: e < 0 ? 'reversed' : e === 0 ? 'absent' : uaPI > ref.ua[2] ? 'raised' : 'normal',
    mcaLow: mcaPI < ref.mca[0], cprLow: cpr < ref.cpr[0], dv: dvA < 0 ? 'reversed' : dvA === 0 ? 'absent' : 'positive',
  };
}
/** Ductus venosus beat: ventricular systole, early diastole, atrial contraction (a-wave height given as a share of the peak). */
export function dvWave(a: number, n = 60): number[] {
  const p: [number, number][] = [[0, 36], [0.18, 60], [0.36, 41], [0.5, 49], [0.84, a * 60], [1, 36]];
  return Array.from({ length: n }, (_, i) => { const t = i / n; const k = Math.max(1, p.findIndex(([x]) => x > t)); const [x0, y0] = p[k - 1], [x1, y1] = p[k]; return y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos((Math.PI * (t - x0)) / (x1 - x0))); });
}
export type Efw = 'lt3' | '3to10' | 'ge10';
export interface FgrPlan { fgr: boolean; name: string; doppler: string; ctg: string; window: [number, number] | null; due: boolean; why: string; mode: string }
/** SMFM Consult 52 surveillance and delivery weeks. */
export function fgrPlan(ga: number, efw: Efw, ua: Doppler['ua']): FgrPlan {
  if (efw === 'ge10') return { fgr: false, name: ua === 'normal' ? 'Growth in range' : 'Growth in range, abnormal umbilical flow', doppler: ua === 'normal' ? 'No serial Doppler for size alone' : 'Repeat the Doppler and look at the abdominal circumference and the growth rate', ctg: 'By other indications', window: null, due: false, why: 'The size definition (weight or abdominal circumference below the 10th centile) is not met.', mode: 'Usual obstetric indications' };
  const v = ua === 'reversed' ? { name: 'FGR with reversed end-diastolic flow', doppler: 'In hospital, with fetal Doppler and tracing daily or more', ctg: 'Tracing 1 to 2 times a day', window: [30, 32] as [number, number], why: 'Reversed flow sets the earliest date.', mode: 'Consider cesarean' }
    : ua === 'absent' ? { name: 'FGR with absent end-diastolic flow', doppler: 'Umbilical Doppler 2 to 3 times a week', ctg: 'Tracing more than weekly', window: [33, 34] as [number, number], why: 'Absent flow sets the date.', mode: 'Consider cesarean' }
      : ua === 'raised' ? { name: 'FGR with raised umbilical resistance', doppler: 'Umbilical Doppler every week', ctg: 'Tracing weekly after viability', window: [37, 37] as [number, number], why: 'Resistance above the 95th centile with forward flow: 37 weeks.', mode: 'Induction is reasonable' }
        : efw === 'lt3' ? { name: 'Severe FGR (below the 3rd centile), normal flow', doppler: 'Umbilical Doppler every week', ctg: 'Tracing weekly after viability', window: [37, 37] as [number, number], why: 'Weight below the 3rd centile: 37 weeks even when flow is normal.', mode: 'Induction is reasonable' }
          : { name: 'FGR, 3rd to 9th centile, normal flow', doppler: 'Umbilical Doppler every 1 to 2 weeks', ctg: 'Tracing weekly after viability', window: [38, 39] as [number, number], why: 'Mild size deficit with normal flow: 38 to 39 weeks.', mode: 'Induction is reasonable' };
  return { fgr: true, ...v, due: ga >= v.window[0] };
}

/* ───────────── fluid ───────────── */

export const afi = (q: number[]) => round(q.reduce((a, b) => a + Math.max(0, b), 0), 1);
export const dvp = (q: number[]) => (q.length ? Math.max(...q.map((x) => Math.max(0, x))) : 0);
export type Fluid = 'low' | 'normal' | 'high';
export const byAfi = (v: number): Fluid => (v <= 5 ? 'low' : v >= 24 ? 'high' : 'normal');
export const byDvp = (v: number): Fluid => (v <= 2 ? 'low' : v >= 8 ? 'high' : 'normal');

/* ───────────── biophysical profile ───────────── */

export interface BppIn { breath: number; moves: number; tone: number; pocket: number; nst: boolean | null }
export function bpp(x: BppIn) {
  const items = [x.breath >= 30, x.moves >= 3, x.tone >= 1, x.pocket > 2, x.nst];
  const total = items.reduce<number>((a, b) => a + (b ? 2 : 0), 0);
  return { items, total, outOf: x.nst === null ? 8 : 10, lowFluid: x.pocket <= 2 };
}
export function bppAction(total: number, outOf: number, lowFluid: boolean, ga: number): { tone: 'ok' | 'warn' | 'stop'; title: string; text: string } {
  if (lowFluid && total >= 6) return { tone: 'warn', title: 'Low fluid: act on it whatever the total', text: `Exclude ruptured membranes. Isolated persistent oligohydramnios is delivered at 36+0 to 37+6. ${ga >= 36 ? 'That window is open now.' : 'Until then, test twice a week and scan growth and umbilical flow.'}` };
  if (total >= 8) return { tone: 'ok', title: 'Normal', text: 'Repeat at the interval set by the maternal or fetal indication, usually weekly.' };
  if (outOf === 8) return { tone: 'warn', title: 'Ultrasound part incomplete: add the nonstress test', text: 'Score out of 10 before you act.' };
  if (total === 6) return { tone: 'warn', title: 'Equivocal', text: ga >= 37 ? 'At 37+0 or later: evaluate further and consider delivery.' : 'Before 37+0: repeat within 24 hours.' };
  if (total === 4) return { tone: 'stop', title: 'Abnormal', text: ga >= 32 ? 'Delivery is usually indicated.' : 'Before 32+0: individualize, with extended monitoring, steroids and a neonatal plan.' };
  return { tone: 'stop', title: 'Abnormal: deliver', text: 'A score of 0 or 2 calls for delivery.' };
}

/* ───────────── tracing generator ───────────── */

export type Decel = 'none' | 'early' | 'late' | 'variable' | 'prolonged';
export interface StripIn { seed: number; minutes: number; baseline: number; amp: number; accels: number; accPeak: number; accDur: number; decel: Decel; depth: number; dur: number; share: number; ctx: number; sinus: boolean }
export interface Ev { kind: 'accel' | 'decel' | 'ctx'; start: number; peak: number; end: number }
export interface Strip { dt: number; fhr: number[]; toco: number[]; events: Ev[] }
const bump = (x: number) => (Math.abs(x) >= 1 ? 0 : Math.cos((x * Math.PI) / 2) ** 2);
const plateau = (t: number, start: number, rise: number, end: number, fall: number) => (t <= start || t >= end ? 0 : Math.min(1, (t - start) / rise, (end - t) / fall));

/** One tracing at 1 sample per second. Same input, same strip. */
export function strip(p: StripIn): Strip {
  const n = Math.round(clamp(p.minutes, 1, 40) * 60); const r = rng(p.seed + 11);
  const per10 = clamp(Math.round(p.ctx), 0, 8); const nC = Math.round((per10 * p.minutes) / 10);
  const gap = nC ? n / nC : n; const events: Ev[] = [];
  const peaks = Array.from({ length: nC }, (_, i) => gap * (i + 0.42) + (r() - 0.5) * gap * 0.08);
  const half = Math.min(38, gap * 0.4);
  peaks.forEach((c) => events.push({ kind: 'ctx', start: c - half, peak: c, end: c + half }));
  const heights = peaks.map(() => 48 + r() * 18);
  const toco = Array.from({ length: n }, (_, t) => { let v = 10; peaks.forEach((c, i) => { v += heights[i] * bump((t - c) / half); }); return clamp(v, 0, 100); });

  // variability: irregular waves of 2 to 9 cycles a minute, scaled so the mean 1-minute range equals p.amp
  const comps = [2.3, 3.1, 4.3, 6.1, 8.7].map((f) => ({ f: f * (0.92 + r() * 0.16), a: 0.6 + r() * 0.6, ph: r() * 6.28 }));
  const raw = Array.from({ length: n }, (_, t) => comps.reduce((s, c) => s + c.a * Math.sin((2 * Math.PI * c.f * t) / 60 + c.ph + 0.7 * Math.sin(t / 47 + c.ph)), 0));
  let sum = 0, w = 0;
  for (let a = 0; a + 60 <= n; a += 60) { const seg = raw.slice(a, a + 60); sum += Math.max(...seg) - Math.min(...seg); w++; }
  const scale = w && sum > 0 ? clamp(p.amp, 0, 60) / (sum / w) : 0;
  const fhr = raw.map((v, t) => p.baseline + (p.sinus ? 10 * Math.sin((2 * Math.PI * 4 * t) / 60) : v * scale));

  const decs: Ev[] = [];
  if (p.decel === 'prolonged') {
    const s = n * 0.32; const e = Math.min(n * 0.97, s + clamp(p.dur, 120, 570));
    decs.push({ kind: 'decel', start: s, peak: s + 22, end: e });
  } else if (p.decel !== 'none' && nC) {
    const k = clamp(Math.ceil((clamp(p.share, 0, 100) / 100) * nC - 1e-6), 0, nC);
    const pick = Array.from({ length: k }, (_, i) => Math.floor(((i + 0.5) * nC) / k));
    pick.forEach((i) => {
      const c = peaks[i];
      if (p.decel === 'early') decs.push({ kind: 'decel', start: c - 38, peak: c, end: c + 38 });
      if (p.decel === 'late') decs.push({ kind: 'decel', start: c - 2, peak: c + 32, end: c + 64 });
      if (p.decel === 'variable') { const s = c - 14 - r() * 18; const d = clamp(p.dur, 20, 115); decs.push({ kind: 'decel', start: s, peak: s + 9, end: s + d }); }
    });
  }
  decs.forEach((d) => {
    for (let t = Math.max(0, Math.floor(d.start - 12)); t < Math.min(n, d.end + 14); t++) {
      let f = 0;
      if (p.decel === 'early' || p.decel === 'late') f = t < d.peak ? bump((d.peak - t) / (d.peak - d.start)) : bump((t - d.peak) / (d.end - d.peak));
      else if (p.decel === 'variable') { f = plateau(t, d.start, 9, d.end, 10); if (t < d.start) fhr[t] += 7 * bump((t - (d.start - 6)) / 6); if (t > d.end) fhr[t] += 7 * bump((t - (d.end + 6)) / 6); }
      else f = plateau(t, d.start, 22, d.end, 40);
      fhr[t] -= clamp(p.depth, 0, 110) * f;
    }
  });
  events.push(...decs);
  // accelerations go where no deceleration sits
  const want = Math.round(clamp(p.accels, 0, 12)); const slot = want ? n / want : n;
  for (let i = 0; i < want; i++) {
    const d = clamp(p.accDur, 8, 119); let s = slot * i + slot * (0.2 + r() * 0.4); let tries = 0;
    while (tries < 14 && decs.some((e) => s < e.end + 16 && s + d > e.start - 16)) { s = (s + 23) % Math.max(1, n - d); tries++; }
    if (tries >= 14 || s + d > n - 2) continue;
    const up = Math.min(9, d * 0.4);
    for (let t = Math.floor(s); t < s + d; t++) if (t >= 0 && t < n) fhr[t] += (p.accPeak + 1.5 + p.amp / 4) * Math.min(1, 1.3 * plateau(t, s, up, s + d, d * 0.35));
    events.push({ kind: 'accel', start: s, peak: s + up, end: s + d });
  }
  return { dt: 1, fhr: fhr.map((v) => clamp(v, 40, 230)), toco, events };
}
/** Mean peak-to-trough range over whole minutes that hold no event. */
export function measuredVariability(s: Strip) {
  let sum = 0, w = 0; const ev = s.events.filter((e) => e.kind !== 'ctx');
  for (let a = 0; a + 60 <= s.fhr.length; a += 60) { if (ev.some((e) => e.start - 14 < a + 60 && e.end + 14 > a)) continue; const g = s.fhr.slice(a, a + 60); sum += Math.max(...g) - Math.min(...g); w++; }
  return w ? sum / w : 0;
}
export type Var = 'absent' | 'minimal' | 'moderate' | 'marked';
export const varClass = (bpm: number): Var => (bpm < 1 ? 'absent' : bpm <= 5 ? 'minimal' : bpm <= 25 ? 'moderate' : 'marked');
export const baseClass = (b: number) => (b < 110 ? 'bradycardia' : b > 160 ? 'tachycardia' : 'normal');
export const accelMeets = (ga: number, peak: number, dur: number) => (ga < 32 ? peak >= 10 && dur >= 10 : peak >= 15 && dur >= 15);

export interface Read { cat: 1 | 2 | 3; rows: { k: string; v: string; ok: boolean }[]; why: string[]; recurrent: boolean }
/** NICHD 2008 description and category. `share` is the percentage of contractions with a deceleration in 20 minutes. */
export function nichd(p: { baseline: number; amp: number; accels: number; accPeak: number; accDur: number; decel: Decel; depth: number; dur: number; share: number; ctx: number; sinus: boolean }, ga: number): Read {
  const v = varClass(p.amp); const b = baseClass(p.baseline);
  const dec: Decel = p.decel !== 'none' && (p.depth <= 0 || (p.decel !== 'prolonged' && (p.share <= 0 || p.ctx <= 0))) ? 'none' : p.decel;
  const small = (dec === 'variable' || dec === 'prolonged') && p.depth < 15;
  const d: Decel = small ? 'none' : dec;
  const recurrent = d !== 'none' && d !== 'prolonged' && p.share >= 50;
  const acc = p.accels > 0 && accelMeets(ga, p.accPeak, p.accDur) && !p.sinus;
  const why: string[] = []; let cat: 1 | 2 | 3;
  if (p.sinus) { cat = 3; why.push('Sinusoidal pattern: 3 to 5 smooth cycles a minute for 20 minutes or more.'); }
  else if (v === 'absent' && (recurrent && (d === 'late' || d === 'variable'))) { cat = 3; why.push(`Absent variability with recurrent ${d} decelerations.`); }
  else if (v === 'absent' && b === 'bradycardia') { cat = 3; why.push('Absent variability with bradycardia.'); }
  else if (b === 'normal' && v === 'moderate' && (d === 'none' || d === 'early')) { cat = 1; why.push('Baseline 110 to 160, moderate variability, no late, variable or prolonged deceleration.'); }
  else {
    cat = 2;
    if (b !== 'normal') why.push(`${b === 'tachycardia' ? 'Tachycardia' : 'Bradycardia with variability present'}.`);
    if (v !== 'moderate') why.push(`${v[0].toUpperCase()}${v.slice(1)} variability${v === 'absent' ? ' without recurrent late or variable decelerations or bradycardia' : ''}.`);
    if (d === 'late' || d === 'variable') why.push(`${recurrent ? 'Recurrent' : 'Intermittent'} ${d} decelerations${v === 'absent' ? '' : ' with variability present'}.`);
    if (d === 'prolonged') why.push('Prolonged deceleration (2 to under 10 minutes).');
  }
  const rows = [
    { k: 'Contractions', v: p.ctx > 5 ? `${p.ctx} in 10 min: tachysystole` : `${p.ctx} in 10 min`, ok: p.ctx <= 5 },
    { k: 'Baseline', v: `${Math.round(p.baseline / 5) * 5} bpm, ${b}`, ok: b === 'normal' },
    { k: 'Variability', v: p.sinus ? 'cannot be graded in a sinusoidal pattern' : `${v}, about ${Math.round(p.amp)} bpm`, ok: v === 'moderate' && !p.sinus },
    { k: 'Accelerations', v: acc ? `present (${ga < 32 ? '10 bpm for 10 s' : '15 bpm for 15 s'} rule)` : p.accels > 0 && !p.sinus ? `too small for the ${ga < 32 ? '10 by 10' : '15 by 15'} rule` : 'none', ok: acc },
    { k: 'Decelerations', v: d === 'none' ? (small ? 'dip under 15 bpm: does not count' : 'none') : d === 'prolonged' ? `prolonged, ${round(clamp(p.dur, 120, 570) / 60, 1)} min, down ${p.depth} bpm` : `${recurrent ? 'recurrent' : 'intermittent'} ${d}, down ${p.depth} bpm`, ok: d === 'none' || d === 'early' },
  ];
  return { cat, rows, why, recurrent };
}
/** A random but readable strip for the quiz. */
export function quizStrip(seed: number): { ga: number; p: StripIn } {
  const r = rng(seed * 7 + 3); const pick = <T,>(a: T[]) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
  const kind = pick(['one', 'early', 'late', 'latebad', 'var', 'varbad', 'prol', 'sinus', 'tachy', 'minimal', 'brady', 'one', 'marked']);
  const base: StripIn = { seed, minutes: 10, baseline: pick([125, 130, 135, 140, 145, 150]), amp: pick([10, 12, 15]), accels: pick([0, 2, 3]), accPeak: 20, accDur: 25, decel: 'none', depth: pick([25, 30, 35]), dur: 45, share: 100, ctx: pick([3, 4]), sinus: false };
  const m: Record<string, Partial<StripIn>> = {
    one: { accels: pick([2, 3]) }, early: { decel: 'early', depth: 20, accels: 0 }, late: { decel: 'late', depth: 25, accels: 0 }, latebad: { decel: 'late', depth: 20, amp: 0, accels: 0 },
    var: { decel: 'variable', depth: pick([40, 50]), dur: pick([35, 50]) }, varbad: { decel: 'variable', depth: 60, dur: 70, amp: 0, accels: 0 }, prol: { decel: 'prolonged', depth: 55, dur: 200, accels: 1 },
    sinus: { sinus: true, accels: 0 }, tachy: { baseline: 175, amp: 3, accels: 0 }, minimal: { amp: 3, accels: 0 }, brady: { baseline: 95, amp: 12, accels: 0 }, marked: { amp: 36, accels: 0, ctx: 6 },
  };
  return { ga: pick([37, 38, 39, 40, 41]), p: { ...base, ...m[kind] } };
}

export type Effect = 'none' | 'magnesium' | 'opioid' | 'betamethasone' | 'fever' | 'terbutaline' | 'sleep';
export const EFFECTS: Record<Effect, string> = {
  none: 'Nothing else acting on the tracing.', magnesium: 'Magnesium sulfate lowers variability.', opioid: 'Opioids lower variability and hide accelerations; butorphanol can give a short sinusoidal look-alike.',
  betamethasone: 'Betamethasone lowers variability and activity for a while.', fever: 'Maternal fever or intraamniotic infection raises the baseline.', terbutaline: 'Terbutaline crosses the placenta and raises the baseline.', sleep: 'Deep sleep: low variability and no accelerations for about 20 minutes, up to 50.',
};
/** Applies a drug or state to the strip settings; the sizes are illustrative, the directions are sourced. */
export function applyEffect(p: StripIn, e: Effect): StripIn {
  if (e === 'magnesium') return { ...p, amp: Math.round(p.amp * 0.5) };
  if (e === 'opioid') return { ...p, amp: Math.round(p.amp * 0.35), accels: 0 };
  if (e === 'betamethasone') return { ...p, amp: Math.round(p.amp * 0.5), accels: Math.min(p.accels, 1) };
  if (e === 'fever') return { ...p, baseline: Math.min(210, p.baseline + 30) };
  if (e === 'terbutaline') return { ...p, baseline: Math.min(210, p.baseline + 25) };
  if (e === 'sleep') return { ...p, amp: Math.min(p.amp, 4), accels: 0 };
  return p;
}

/* ───────────── nonstress test ───────────── */

export function nstRead(ga: number, minutes: number, accels: { peak: number; dur: number }[]): { reactive: boolean; count: number; next: 'reactive' | 'extend' | 'nonreactive' } {
  const count = accels.filter((a) => accelMeets(ga, a.peak, a.dur)).length; const reactive = count >= 2;
  return { reactive, count, next: reactive ? 'reactive' : minutes < 40 ? 'extend' : 'nonreactive' };
}

/* ───────────── cord gas ───────────── */

/** Base deficit of extracellular fluid for cord blood (mmol/L); positive means acid load. pCO2 in mmHg, converted to kPa inside. */
export const baseDeficit = (pH: number, pco2: number) => -0.9149 * (0.23 * (pco2 / 7.50062) * 10 ** (pH - 6.1) - 24.1 + 16.21 * (pH - 7.4));
export function cordGas(aPH: number, aCO2: number, vPH: number, vCO2: number) {
  const bd = baseDeficit(aPH, aCO2), vbd = baseDeficit(vPH, vCO2);
  const swapped = vPH < aPH || vCO2 > aCO2;
  const same = !swapped && (vPH - aPH < 0.02 - 1e-9 || aCO2 - vCO2 < 3.75);
  const met = bd >= 12, resp = aCO2 > 65;
  const type = aPH >= 7.2 ? 'none' : met && resp ? 'mixed' : met ? 'metabolic' : 'respiratory';
  const hie = aPH < 6.7 ? '80%' : aPH < 6.8 ? '60%' : aPH < 6.9 ? '33%' : aPH < 7 ? '12% (41% in a second cohort)' : aPH <= 7.1 ? '10% in one cohort' : 'very low';
  return { bd, vbd, swapped, same, type: type as 'none' | 'mixed' | 'metabolic' | 'respiratory', hie, gap: vPH - aPH, coolGas: aPH <= 7 || bd >= 16, event: aPH < 7 || bd >= 12 };
}

/* ───────────── Category II clock ───────────── */

export interface Cat2In { variability: 'moderate' | 'minimal'; share: number; minutes: number; stage: 'early' | 'active' | 'second'; progress: boolean; acute: boolean }
export type Cat2Phase = 'emergency' | 'reassess' | 'resuscitate' | 'watch' | 'team' | 'deliver';
export function cat2(x: Cat2In): { phase: Cat2Phase; title: string; text: string; limit: number } {
  if (x.acute) return { phase: 'emergency', title: 'Leave the algorithm: treat the event', text: 'Cord prolapse, suspected rupture or abruption, or a prolonged deceleration that does not recover has its own clock.', limit: 0 };
  if (x.variability === 'moderate') {
    if (x.share <= 50) return { phase: 'reassess', title: 'Observe and re-read every 15 minutes', text: 'Moderate variability speaks against acidemia now, and significant decelerations sit under half of the contractions.', limit: 120 };
    if (x.minutes < 30) return { phase: 'resuscitate', title: 'Resuscitate: position, fluid, oxytocin down, amnioinfusion for variables', text: 'Significant decelerations follow more than half of the contractions. Give the measures 30 minutes to work.', limit: 30 };
    if (x.stage === 'early') return { phase: 'deliver', title: 'Below 6 cm and it persists: prepare for cesarean', text: 'Birth is hours away and the pattern has outlasted resuscitation.', limit: 30 };
    if (x.progress && !(x.stage === 'second' && x.minutes >= 90)) return { phase: 'watch', title: x.stage === 'second' ? 'Descent is normal: continue, assess for operative vaginal birth' : 'Progress is over 1 cm an hour: continue, re-read every 15 minutes', text: 'Moderate variability and good progress buy time. In the second stage the limit is 1.5 hours.', limit: x.stage === 'second' ? 90 : 120 };
    return { phase: 'deliver', title: x.stage === 'second' ? 'Operative vaginal birth if criteria are met, otherwise cesarean' : 'Slow progress: cesarean', text: 'The pattern persists and birth is not close.', limit: 30 };
  }
  if (x.minutes < 30) return { phase: 'resuscitate', title: 'Resuscitate now, stimulate the scalp, call the provider', text: 'Minimal or absent variability gives no reassurance about acid-base status. An acceleration to scalp stimulation does.', limit: 30 };
  if (x.minutes < 60) return { phase: 'team', title: 'Assemble the operative team and watch 30 minutes more', text: x.share > 30 ? 'Low variability with significant decelerations on over 30% of contractions.' : 'Low variability has persisted without many significant decelerations: look for sleep, drugs, prematurity and infection.', limit: 60 };
  return { phase: 'deliver', title: 'Operative birth', text: 'Low variability has persisted for an hour despite treatment.', limit: 60 };
}

/* ───────────── deceleration mechanism (schematic units) ───────────── */

export type Squeeze = 'cord' | 'placenta' | 'head';
/** t in seconds of a 150 s window, contraction peak at 60 s. Returns fetal arterial pressure (mmHg), oxygen (mmHg) and rate; schematic values. */
export function squeezeAt(kind: Squeeze, force: number, t: number) {
  const f = clamp(force, 0, 100) / 100; const c = bump((t - 60) / 38);
  if (kind === 'cord') { const g = plateau(t, 42, 8, 88, 8) * smooth(f, 0.15, 0.6); return { ctx: c, map: 45 + 16 * g, po2: 24 - 11 * f * plateau(t, 44, 34, 104, 26), fhr: 140 - 70 * f * g }; }
  if (kind === 'placenta') { const dip = bump((t - 88) / 46); return { ctx: c, map: 45 + 7 * f * dip, po2: 24 - 12 * f * bump((t - 78) / 48), fhr: 140 - 45 * f * bump((t - 94) / 40) }; }
  return { ctx: c, map: 45 + 3 * f * c, po2: 24 - 2.5 * f * c, fhr: 140 - 28 * f * c };
}

/* ───────────── twins ───────────── */

export type TwinType = 'dc' | 'mcda' | 'mcma' | 'conjoined';
export const twinByDay = (day: number): TwinType => (day <= 3 ? 'dc' : day <= 8 ? 'mcda' : day <= 12 ? 'mcma' : 'conjoined');
export const discordance = (a: number, b: number) => { const big = Math.max(a, b); return big > 0 ? ((big - Math.min(a, b)) / big) * 100 : 0; };
export interface TttsIn { donor: number; recipient: number; bladder: boolean; doppler: boolean; hydrops: boolean; demise: boolean }
/** 0 = criteria not met. */
export function quintero(x: TttsIn): 0 | 1 | 2 | 3 | 4 | 5 {
  if (!(x.donor <= 2 && x.recipient >= 8)) return 0;
  return x.demise ? 5 : x.hydrops ? 4 : x.doppler ? 3 : x.bladder ? 1 : 2;
}
export function taps(donor: number, recip: number) {
  const smfm = (donor > 1.5 && recip < 1) || donor - recip > 0.5; const isuog = (donor >= 1.5 && recip <= 0.8) || donor - recip >= 1;
  return { smfm, isuog, stage2: donor > 1.7 && recip < 0.8 };
}
export interface TwinPlanIn { type: 'dc' | 'mcda' | 'mcma'; first: 'vertex' | 'other'; second: 'vertex' | 'other'; ga: number; w1: number; w2: number; breechSkill: boolean }
export function twinPlan(x: TwinPlanIn) {
  const us: [number, number] = x.type === 'dc' ? [38, 38.86] : x.type === 'mcda' ? [34, 37.86] : [32, 34];
  const intl: [number, number] = x.type === 'dc' ? [37, 37.86] : x.type === 'mcda' ? [36, 36.86] : [32, 34];
  const disc = discordance(x.w1, x.w2); const smallB = x.w2 < x.w1 && disc >= 20;
  if (x.type === 'mcma') return { us, intl, disc, mode: 'cesarean' as const, title: 'Cesarean at 32 to 34 weeks', why: 'Both cords lie in one sac and are almost always entangled, so labor is avoided.' };
  if (x.first !== 'vertex') return { us, intl, disc, mode: 'cesarean' as const, title: 'Cesarean: the first twin is not head down', why: 'The Twin Birth Study enrolled only pregnancies with a cephalic first twin, so vaginal birth has no trial support here.' };
  if (x.second === 'vertex') return { us, intl, disc, mode: 'vaginal' as const, title: 'Plan vaginal birth', why: 'Both heads down. Planned cesarean did not lower serious newborn outcomes: 2.2% against 1.9%.' };
  if (x.breechSkill && !smallB && x.ga >= 32) return { us, intl, disc, mode: 'vaginal' as const, title: 'Plan vaginal birth, breech extraction of the second twin', why: 'The first twin is head down, the second is not much smaller, and someone trained in breech extraction and internal version is present.' };
  return { us, intl, disc, mode: 'cesarean' as const, title: 'Cesarean is the safer plan here', why: !x.breechSkill ? 'Vaginal birth of a non-vertex second twin needs an operator trained in breech extraction or version.' : smallB ? 'The second twin is much smaller than the first, so the head may not follow the body.' : 'Breech extraction is not advised in significantly preterm twins.' };
}

/* ───────────── self-tests ───────────── */

const t32 = doppler(32, 0, 'early');
const w32 = wave(t32.uaPSV, t32.uaEDV, 'ua', 400); const mean32 = w32.reduce((a, b) => a + b, 0) / w32.length;
const demo = strip({ seed: 5, minutes: 10, baseline: 140, amp: 12, accels: 0, accPeak: 0, accDur: 0, decel: 'none', depth: 0, dur: 0, share: 0, ctx: 3, sinus: false });
const cat = (o: Partial<StripIn>) => nichd({ baseline: 140, amp: 12, accels: 0, accPeak: 20, accDur: 20, decel: 'none', depth: 30, dur: 40, share: 100, ctx: 4, sinus: false, ...o }, 39).cat;
export const TESTS: SelfTest[] = [
  ['Hadlock 4: BPD 8.4, HC 32, AC 30, FL 6.8 cm = 2,431 g', hadlock4(8.4, 32, 30, 6.8), 2431.5, 3],
  ['Hadlock 1991 mean at 40 weeks = 3,619 g', weightMean(40), 3619, 15],
  ['10th centile round trip', weightCentile(34, weightAt(34, Z['10'])), 10, 0.05],
  ['Umbilical PI recomputed from its own waveform', pulsatility(t32.uaPSV, t32.uaEDV, mean32), t32.uaPI, 0.02],
  ['S/D of 48 over 16 = 3', sdRatio(48, 16) ?? 0, 3, 1e-9],
  ['CPR = middle cerebral PI over umbilical PI', t32.cpr, t32.mcaPI / t32.uaPI, 1e-9],
  ['Resistance 100 reverses flow (EDV below zero)', doppler(32, 100, 'early').uaEDV < 0 ? 1 : 0, 1, 0],
  ['AFI 2.4 + 1.0 + 0.8 + 0.6 = 4.8', afi([2.4, 1, 0.8, 0.6]), 4.8, 1e-9],
  ['Base deficit at pH 7.00, pCO2 60 mmHg = 14.6', baseDeficit(7, 60), 14.61, 0.1],
  ['BPP breathing absent, rest normal = 8', bpp({ breath: 0, moves: 3, tone: 1, pocket: 3, nst: true }).total, 8, 0],
  ['Generated variability matches the setting', measuredVariability(demo), 12, 0.5],
  ['Variability class at 5 is minimal', varClass(5) === 'minimal' ? 1 : 0, 1, 0], ['Variability class at 25 is moderate', varClass(25) === 'moderate' ? 1 : 0, 1, 0],
  ['Early decelerations stay Category I', cat({ decel: 'early' }), 1, 0], ['Recurrent late, variability present = II', cat({ decel: 'late' }), 2, 0], ['Recurrent late, variability absent = III', cat({ decel: 'late', amp: 0 }), 3, 0],
  ['Twin discordance 2,400 and 1,800 g = 25%', discordance(2400, 1800), 25, 1e-9],
  ['Quintero II: pockets met, donor bladder empty', quintero({ donor: 1.5, recipient: 9, bladder: false, doppler: false, hydrops: false, demise: false }), 2, 0],
];
