import type { SelfTest } from './types';

/* ══════════ shared ══════════ */
export function clamp(v: number, lo: number, hi: number) {
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
}
const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;
/** straight-line reading between table points */
export function interp(pts: readonly (readonly [number, number])[], x: number) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      return y0 + ((x - x0) / (x1 - x0 || 1)) * (y1 - y0);
    }
  }
  return pts[pts.length - 1][1];
}

/* ══════════ 1. glucose tolerance ══════════ */
export type Criteria = 'one' | 'cc' | 'nddg';
export const OGTT: Record<Criteria, { name: string; load: string; need: number; cut: number[] }> = {
  one: { name: 'One-step', load: '75 g', need: 1, cut: [92, 180, 153] },
  cc: { name: 'Carpenter-Coustan', load: '100 g', need: 2, cut: [95, 180, 155, 140] },
  nddg: { name: 'NDDG', load: '100 g', need: 2, cut: [105, 190, 165, 145] },
};
export function readOgtt(k: Criteria, v: number[]) {
  const c = OGTT[k];
  const hits = c.cut.map((t, i) => (v[i] ?? 0) >= t);
  const n = hits.filter(Boolean).length;
  return { hits, n, gdm: n >= c.need, overt: (v[0] ?? 0) >= 126 };
}

/* ══════════ 2. insulin ══════════ */
export const UNITS_PER_KG = [0.7, 0.8, 1.0] as const;
export function insulinPlan(kg: number, tri: 1 | 2 | 3) {
  const w = clamp(kg, 40, 200);
  const total = Math.round(w * UNITS_PER_KG[tri - 1]);
  const am = Math.round((total * 2) / 3);
  const pm = total - am;
  const amRapid = Math.round(am / 3);
  const pmRapid = Math.round(pm / 2);
  return { total, am, pm, amRapid, amNph: am - amRapid, pmRapid, pmNph: pm - pmRapid };
}
export type Slot = 'fasting' | 'breakfast' | 'lunch' | 'dinner';
export const SLOTS: { k: Slot; label: string; target: number; low: number; dose: string }[] = [
  { k: 'fasting', label: 'Fasting', target: 95, low: 70, dose: 'bedtime NPH' },
  { k: 'breakfast', label: '1 h after breakfast', target: 140, low: 90, dose: 'morning rapid insulin' },
  { k: 'lunch', label: '1 h after lunch', target: 140, low: 90, dose: 'morning NPH' },
  { k: 'dinner', label: '1 h after dinner', target: 140, low: 90, dose: 'dinner rapid insulin' },
];
/** One dose is moved at a time: a low value first, then fasting, then the largest excess. */
export function adjustInsulin(log: Record<Slot, number>) {
  const low = SLOTS.find((s) => log[s.k] < s.low);
  if (low) return { kind: 'down' as const, slot: low };
  if (log.fasting >= 95) return { kind: 'up' as const, slot: SLOTS[0] };
  const over = SLOTS.slice(1).map((s) => ({ s, d: log[s.k] - s.target })).filter((o) => o.d >= 0).sort((a, b) => b.d - a.d);
  if (over.length) return { kind: 'up' as const, slot: over[0].s };
  return { kind: 'hold' as const, slot: SLOTS[0] };
}
/** about 10 percent, at least 2 units */
export const step10 = (units: number) => Math.max(2, Math.round(units * 0.1));

/* ══════════ 3. infant of a diabetic mother ══════════ */
/** Major cardiac defects per 100 births by periconception A1C (Ludvigsson 2018). */
export function cardiacDefectRate(a1c: number | null) {
  if (a1c === null) return 1.5;
  if (a1c < 6.5) return 3.3;
  if (a1c < 7.8) return 4.9;
  if (a1c < 9.1) return 4.4;
  return 10.1;
}
/** Schematic fetal insulin index, 1 = normal, rising with late mean glucose. */
export const fetalInsulin = (meanGlucose: number) => round(clamp(1 + (clamp(meanGlucose, 80, 200) - 95) / 45, 1, 3.4), 2);
/** Schematic newborn glucose, mg/dL. The dip deepens with fetal insulin; feeding lifts it. */
export function newbornGlucose(hours: number, insulin: number, fed: boolean) {
  const h = clamp(hours, 0, 48);
  const base = 70 - 14 * Math.exp(-(((h - 1.5) / 1.5) ** 2));
  const dip = (insulin - 1) * 16 * Math.exp(-(((h - 2) / 3.2) ** 2)) + (insulin - 1) * 6 * Math.exp(-(((h - 8) / 8) ** 2));
  const feed = fed ? (insulin - 1) * 5 * Math.exp(-(((h - 3) / 5) ** 2)) : 0;
  return round(clamp(base - dip + feed, 12, 110), 1);
}
/** Action level used on the Stanford newborn pathway. */
export const newbornCut = (hours: number) => (hours < 4 ? 35 : 45);

/* ══════════ 4. cholestasis ══════════ */
export type IcpBand = 'normal' | 'low' | 'mild' | 'moderate' | 'severe';
export function icpBand(tba: number): IcpBand {
  if (tba >= 100) return 'severe';
  if (tba >= 40) return 'moderate';
  if (tba >= 19) return 'mild';
  if (tba > 10) return 'low';
  return 'normal';
}
/** Stillbirths per 1,000 singleton pregnancies in the Ovadia bands. */
export const icpStillbirth = (tba: number) => (tba >= 100 ? 34.4 : tba >= 40 ? 2.8 : 1.3);
export function icpPlan(tba: number, ga: number) {
  const b = icpBand(tba);
  const us: [number, number] | null = b === 'normal' ? null : b === 'severe' ? [36, 36.15] : [36, 39];
  const uk: [number, number] | null = b === 'normal' || b === 'low' ? null : b === 'severe' ? [35, 36] : b === 'moderate' ? [38, 39] : [39.5, 40];
  return { band: b, us, uk, due: us !== null && ga >= us[0] };
}

/* ══════════ 5. liver ══════════ */
export interface LiverIn {
  ga: number; ast: number; plt: number; bili: number; tba: number; glucose: number; creat: number; wbc: number;
  itch: boolean; vomit: boolean; bp: boolean; thirst: boolean; confusion: boolean; pain: boolean; hemolysis: boolean; clot: boolean; exposure: boolean;
}
export const SWANSEA_LABELS = ['Vomiting', 'Abdominal pain', 'Thirst or polyuria', 'Encephalopathy', 'Bilirubin above 0.8 mg/dL', 'Glucose below 72 mg/dL', 'WBC above 11', 'AST or ALT above 42', 'Creatinine above 1.7 mg/dL', 'PT above 14 s or aPTT above 34 s'];
/** The ten Swansea items reachable at the bedside; urate, ammonia, ultrasound and biopsy make fourteen. */
export function swansea(x: LiverIn) {
  const hits = [x.vomit, x.pain, x.thirst, x.confusion, x.bili > 0.8, x.glucose < 72, x.wbc > 11, x.ast > 42, x.creat > 1.7, x.clot];
  return { hits, n: hits.filter(Boolean).length };
}
export type LiverDx = 'icp' | 'hellp' | 'aflp' | 'viral' | 'hyperemesis';
export function liverRank(x: LiverIn) {
  const add = (pairs: [boolean, number, string][]) => {
    const on = pairs.filter((p) => p[0]);
    return { score: Math.max(0, on.reduce((s, p) => s + p[1], 0)), why: on.filter((p) => p[1] > 0).map((p) => p[2]) };
  };
  const late = x.ga >= 24;
  const sw = swansea(x).n;
  const r: { k: LiverDx; score: number; why: string[] }[] = [
    { k: 'icp', ...add([[x.itch, 3, 'itch'], [x.tba > 10, 4, 'bile acids above 10'], [late, 1, 'second half of pregnancy'], [x.clot, -2, ''], [x.glucose < 72, -2, ''], [x.plt < 100, -2, '']]) },
    { k: 'hellp', ...add([[x.plt < 100, 3, 'platelets below 100'], [x.hemolysis, 4, 'hemolysis'], [x.ast >= 70 && x.plt < 150, 1, 'transaminases raised with falling platelets'], [x.bp && late, 3, 'hypertension'], [x.pain, 1, 'upper abdominal pain'], [!late, -4, ''], [x.glucose < 72, -2, '']]) },
    { k: 'aflp', ...add([[x.glucose < 72, 3, 'low glucose'], [x.clot, 2, 'failed clotting'], [x.creat > 1.2, 2, 'early kidney injury'], [x.vomit && late, 1, 'new vomiting late in pregnancy'], [x.thirst, 1, 'thirst'], [x.confusion, 2, 'encephalopathy'], [sw >= 6, 3, 'six or more Swansea items'], [!late, -5, '']]) },
    { k: 'viral', ...add([[x.ast >= 500, 4, 'transaminases above 500'], [x.exposure, 3, 'exposure or travel'], [x.bili > 2, 1, 'jaundice'], [x.ast < 200, -2, '']]) },
    { k: 'hyperemesis', ...add([[x.vomit && x.ga < 20, 5, 'vomiting before 20 weeks'], [x.ast > 42 && x.ast < 300 && x.vomit && x.ga < 20, 1, 'mild transaminase rise'], [x.ga >= 20, -5, '']]) },
  ];
  return r.sort((a, b) => b.score - a.score);
}

/* ══════════ 6. PUQE ══════════ */
export const PUQE_Q = [
  { q: 'Hours of nausea in the last 24 h', a: ['None', '1 or less', '2 to 3', '4 to 6', 'More than 6'] },
  { q: 'Vomiting episodes in the last 24 h', a: ['None', '1 to 2', '3 to 4', '5 to 6', '7 or more'] },
  { q: 'Dry heaves in the last 24 h', a: ['None', '1 to 2', '3 to 4', '5 to 6', '7 or more'] },
];
export function puqe(a: number[]) {
  const total = a.reduce((s, v) => s + clamp(v, 1, 5), 0);
  return { total, band: total <= 6 ? ('mild' as const) : total <= 12 ? ('moderate' as const) : ('severe' as const) };
}

/* ══════════ 7. heart ══════════ */
export const CARPREG = [
  { k: 'prior', label: 'Prior cardiac event or arrhythmia', pts: 3 },
  { k: 'nyha', label: 'NYHA III or IV, or cyanosis', pts: 3 },
  { k: 'mech', label: 'Mechanical valve', pts: 3 },
  { k: 'ef', label: 'Ventricular dysfunction (EF below 55%)', pts: 2 },
  { k: 'left', label: 'High-risk left valve or outflow obstruction', pts: 2 },
  { k: 'ph', label: 'Pulmonary hypertension', pts: 2 },
  { k: 'cad', label: 'Coronary artery disease', pts: 2 },
  { k: 'aorta', label: 'High-risk aortopathy', pts: 2 },
  { k: 'noint', label: 'No prior cardiac intervention', pts: 1 },
  { k: 'late', label: 'First visit after 20 weeks', pts: 1 },
] as const;
export type CarpregKey = (typeof CARPREG)[number]['k'];
export function carpreg(on: readonly string[]) {
  const total = CARPREG.reduce((s, c) => s + (on.includes(c.k) ? c.pts : 0), 0);
  const rate = total <= 1 ? 5 : total === 2 ? 10 : total === 3 ? 15 : total === 4 ? 22 : 41;
  return { total, rate };
}
export type Mwho = 'I' | 'II' | 'II-III' | 'III' | 'IV';
export const MWHO: Record<Mwho, { rate: string; mid: number; text: string; care: string }> = {
  I: { rate: '2.5 to 5%', mid: 4, text: 'No detectable rise in maternal mortality.', care: 'Local hospital, one or two cardiology visits.' },
  II: { rate: '5.7 to 10.5%', mid: 8, text: 'Small rise in mortality or moderate rise in morbidity.', care: 'Local hospital with cardiology each trimester.' },
  'II-III': { rate: '10 to 19%', mid: 15, text: 'Intermediate rise in mortality.', care: 'Pregnancy heart team from here upward; referral hospital, about every 2 months.' },
  III: { rate: '19 to 27%', mid: 23, text: 'Clearly raised mortality or severe morbidity.', care: 'Expert center for pregnancy and heart disease, monthly or more often.' },
  IV: { rate: '40 to 100%', mid: 70, text: 'Extremely high mortality. Pregnancy is advised against.', care: 'Expert center. Discuss termination; if she continues, care as class III and more often.' },
};

/* hemodynamics: percent change from the nonpregnant value */
export const CO_WK = [[0, 0], [5, 10], [8, 20], [12, 28], [16, 35], [20, 40], [28, 40], [34, 38], [40, 35]] as const;
export const PV_WK = [[0, 0], [6, 5], [12, 15], [20, 30], [28, 43], [34, 50], [40, 50]] as const;
export const SVR_WK = [[0, 0], [6, -16], [12, -23], [20, -28], [28, -27], [34, -22], [40, -17]] as const;
export const HR_WK = [[0, 0], [8, 6], [16, 10], [24, 13], [32, 17], [40, 18]] as const;
/** Labor phases as a multiple of the term cardiac output, and beats added. */
export const PHASES = [
  { k: 'term', label: 'Term, before labor', co: 1, hr: 0 },
  { k: 's1', label: 'First stage', co: 1.15, hr: 8 },
  { k: 's2', label: 'Second stage', co: 1.5, hr: 22 },
  { k: 'birth', label: 'Minutes after birth', co: 1.7, hr: 5 },
  { k: 'h1', label: '1 hour after', co: 1, hr: -2 },
  { k: 'w2', label: '2 weeks after', co: 0.78, hr: -14 },
] as const;
export type Valve = 'none' | 'ms' | 'as';
/** Mean gradient by the Gorlin relation. Mitral flow happens in diastole, aortic flow in systole. */
export function gradient(valve: Valve, area: number, coL: number, hr: number) {
  if (valve === 'none') return 0;
  const a = clamp(area, 0.6, 4);
  const rate = clamp(hr, 45, 160);
  const sys = 0.32 - (rate - 70) * 0.0008;
  const perBeat = valve === 'ms' ? 60 / rate - sys : sys;
  const flow = (coL * 1000) / (rate * Math.max(0.08, perBeat));
  return round(clamp((flow / ((valve === 'ms' ? 37.7 : 44.3) * a)) ** 2, 0, 150));
}

/* ══════════ 8. LMWH ══════════ */
export type Hist = 'none' | 'provoked' | 'unprovoked' | 'two' | 'current' | 'long';
export type Thromb = 'none' | 'low' | 'high';
export type Dose = 'none' | 'surveil' | 'proph' | 'inter' | 'full';
/** Baylor guideline table restating ACOG Practice Bulletin 196. */
export function lmwhPlan(h: Hist, t: Thromb, famHx: boolean, extra: boolean): { ante: Dose; post: Dose; why: string } {
  if (h === 'long') return { ante: 'full', post: 'full', why: 'Lifelong anticoagulation continues as therapeutic heparin.' };
  if (h === 'current') return { ante: 'full', post: 'full', why: 'A clot in this pregnancy is treated through birth and at least 6 weeks after, 3 months in total at minimum.' };
  if (h === 'two') return { ante: 'inter', post: extra ? 'full' : 'inter', why: 'Two or more earlier clots, not on lifelong treatment.' };
  if (t === 'high') return { ante: 'proph', post: extra ? 'inter' : 'proph', why: h === 'none' ? 'A high-risk thrombophilia earns prophylaxis without any earlier clot.' : 'High-risk thrombophilia plus an earlier clot: prophylactic is the floor, some services go higher.' };
  if (h === 'unprovoked') return { ante: 'proph', post: extra ? 'inter' : 'proph', why: 'An unprovoked clot, or one on estrogen or in pregnancy, predicts recurrence in pregnancy.' };
  if (h === 'provoked') return { ante: 'none', post: extra || t === 'low' ? 'proph' : 'surveil', why: 'The trigger is gone and was not hormonal, so the antepartum risk is low.' };
  if (t === 'low') return { ante: 'none', post: famHx || extra ? 'proph' : 'surveil', why: 'A low-risk thrombophilia alone does not justify antepartum injections.' };
  return { ante: 'none', post: extra ? 'proph' : 'none', why: 'No clot and no thrombophilia: only the delivery risk factors count.' };
}
export const fullDose = (kg: number) => Math.round(clamp(kg, 40, 180) / 10) * 10;
/** Hours to wait after the last dose before a needle in the back. */
export const neuraxialHold = (d: Dose) => (d === 'proph' ? 12 : d === 'inter' || d === 'full' ? 24 : 0);

/* ══════════ 9. antiseizure medication ══════════ */
export interface Asm { k: string; name: string; bands: { l: string; rate: number; ci: string }[]; meta: number; iq: number | null; asd: number | null; fall: number | null; note: string }
export const ASM: Asm[] = [
  { k: 'ltg', name: 'Lamotrigine', bands: [{ l: '325 mg/day or less', rate: 2.5, ci: '1.8 to 3.3' }, { l: 'above 325 mg/day', rate: 4.3, ci: '2.9 to 6.2' }], meta: 3.1, iq: 105.8, asd: 14.5, fall: 56.1, note: 'Low malformation rate, but the level falls furthest: estrogen speeds its clearance.' },
  { k: 'lev', name: 'Levetiracetam', bands: [{ l: 'any dose, 250 to 4,000 mg/day', rate: 2.8, ci: 'interval not in the abstract' }], meta: 3.5, iq: null, asd: 11.3, fall: 36.8, note: 'No dose effect found in the registry.' },
  { k: 'oxc', name: 'Oxcarbazepine', bands: [{ l: 'any dose', rate: 3.0, ci: 'interval not in the abstract' }], meta: 3.1, iq: null, asd: null, fall: 32.6, note: 'Similar to lamotrigine in the pooled estimate.' },
  { k: 'cbz', name: 'Carbamazepine', bands: [{ l: '700 mg/day or less', rate: 4.5, ci: '3.5 to 5.8' }, { l: 'above 700 mg/day', rate: 7.2, ci: '5.4 to 9.4' }], meta: 4.4, iq: 100.4, asd: 17.1, fall: 17.3, note: 'Total level falls while the unbound level stays: follow the free level before raising the dose.' },
  { k: 'tpm', name: 'Topiramate', bands: [{ l: 'any dose', rate: 3.9, ci: 'interval not in the abstract' }], meta: 4.5, iq: null, asd: null, fall: null, note: 'Oral clefts and small babies. Avoid if another drug works.' },
  { k: 'pht', name: 'Phenytoin', bands: [{ l: 'any dose', rate: 6.4, ci: 'interval not in the abstract' }], meta: 5.1, iq: null, asd: null, fall: null, note: 'Highly protein bound: follow the free level.' },
  { k: 'pb', name: 'Phenobarbital', bands: [{ l: '80 mg/day or less', rate: 2.7, ci: '0.3 to 9.5' }, { l: '81 to 130 mg/day', rate: 6.2, ci: '3.0 to 11.1' }, { l: 'above 130 mg/day', rate: 11.7, ci: '4.8 to 22.6' }], meta: 6.0, iq: null, asd: null, fall: null, note: 'Highest rate of heart defects (4.4%).' },
  { k: 'vpa', name: 'Valproate', bands: [{ l: '650 mg/day or less', rate: 6.3, ci: '4.5 to 8.6' }, { l: '651 to 1,450 mg/day', rate: 11.3, ci: '9.0 to 13.9' }, { l: 'above 1,450 mg/day', rate: 25.2, ci: '17.6 to 34.2' }], meta: 9.7, iq: 93.9, asd: 41.9, fall: null, note: 'Avoid. Neural tube defects, lower IQ and more autism. No dose is safe.' },
];
export const BACKGROUND_MCM = 2.6;

/* ══════════ 10. thyroid ══════════ */
export type Ft4 = 'low' | 'normal' | 'high';
export type TshOut = { tone: 'ok' | 'warn' | 'stop' | 'info'; title: string; body: string };
export function tshRange(weeks: number): [number, number] {
  return weeks < 28 ? [0.1, 4.0] : [0.4, 4.5];
}
export function readTsh(weeks: number, tsh: number, ft4: Ft4, onLt4: boolean, trab: boolean, tpo: boolean): TshOut {
  const [lo, hi] = tshRange(weeks);
  if (onLt4) {
    if (tsh > 2.5) return { tone: 'warn', title: 'Raise levothyroxine', body: 'On treatment the target is 0.5 to 2.5 mU/L. Expect a total rise of 25 to 50% over the prepregnancy dose. Recheck in about 4 weeks until 20 weeks, then again near 30 weeks.' };
    if (tsh < 0.5) return { tone: 'info', title: 'Low TSH on levothyroxine', body: weeks < 16 ? 'hCG also lowers TSH now. Look at free T4 before you cut the dose, and reduce only if it is high.' : 'Reduce the dose slightly and recheck in 4 weeks.' };
    return { tone: 'ok', title: 'In target on levothyroxine', body: 'Keep the dose. Recheck in about 4 weeks until mid pregnancy; need rises until about week 16. After birth return to the prepregnancy dose and test at 6 weeks.' };
  }
  if (tsh < lo) {
    if (trab) return { tone: 'stop', title: 'Graves disease', body: weeks < 16 ? 'Treat overt disease with propylthiouracil now: the window for methimazole defects is weeks 6 to 10. If she is on a small dose and in remission, stopping under close checks is an option.' : 'After the first trimester methimazole 5 to 20 mg once a day is the usual choice (1 mg equals about 20 mg of propylthiouracil). Aim for free T4 at or just above the upper limit. TRAb above 3 times the upper limit or above 5 IU/L: watch the fetus.' };
    if (ft4 === 'high') return { tone: 'warn', title: weeks < 20 ? 'Probably hCG: gestational transient thyrotoxicosis' : 'Overt hyperthyroidism: test TRAb', body: weeks < 20 ? 'No goiter, no eye disease, often with hyperemesis or twins. Give fluids and antiemetics, no antithyroid drug, and test TRAb. Repeat in 3 to 4 weeks.' : 'hCG has fallen, so look for Graves disease or a toxic nodule.' };
    return { tone: 'info', title: 'Low TSH, normal free T4', body: weeks < 20 ? 'Expected near the end of the first trimester, more with twins. No treatment.' : 'Repeat in 4 weeks. No treatment while free T4 is normal.' };
  }
  if (tsh > hi) {
    if (ft4 === 'low' || tsh >= 10) return { tone: 'stop', title: 'Overt hypothyroidism: treat today', body: `Start levothyroxine at a full dose and recheck in 4 weeks. Target 0.5 to 2.5 mU/L.${tpo ? ' TPO antibodies explain it and predict postpartum thyroiditis.' : ''}` };
    if (weeks >= 14) return { tone: 'info', title: 'Mild TSH rise after the first trimester', body: 'Repeat to confirm. Starting levothyroxine for subclinical disease found this late has not improved pregnancy or child outcomes, so the 2026 guideline does not treat it.' };
    if (tsh >= 6) return { tone: 'warn', title: 'Subclinical, TSH 6 or more, first trimester', body: `Offer low-dose levothyroxine (25 to 75 mcg/day) without waiting for a repeat${tpo ? ', the more so with TPO antibodies' : ''}.` };
    return { tone: 'info', title: 'Subclinical, TSH under 6: repeat first', body: `Repeat TSH and free T4 within about 3 weeks; many return to normal. Consider a small dose only if it persists in the first trimester.${tpo ? ' TPO antibodies alone no longer decide it.' : ''}` };
  }
  if (ft4 === 'low') return { tone: 'info', title: 'Isolated low free T4', body: 'Normal TSH with low free T4 is isolated hypothyroxinemia. In the second half of pregnancy the assay itself often reads low.' };
  return { tone: 'ok', title: 'Normal for this gestation', body: tpo ? 'TPO antibodies with normal TSH: no levothyroxine (it did not raise live births). Recheck TSH in pregnancy and watch for postpartum thyroiditis.' : 'No action.' };
}

/* ══════════ 11. platelets and iron ══════════ */
export interface PltIn { count: number; weeks: number; before: boolean; htn: boolean; bleed: boolean; near: boolean }
export function plateletCause(x: PltIn): { k: 'normal' | 'gest' | 'itp' | 'pre' | 'unsure'; why: string } {
  if (x.count >= 150) return { k: 'normal', why: 'The count is not low.' };
  if (x.htn && x.weeks >= 20) return { k: 'pre', why: 'Hypertension after 20 weeks: preeclampsia or HELLP until liver enzymes, creatinine and smear say otherwise.' };
  if (x.before || x.weeks < 14 || x.count < 70) return { k: 'itp', why: x.before ? 'Low before pregnancy.' : x.count < 70 ? 'Below 70 is outside the usual gestational range.' : 'Low in the first trimester.' };
  if (x.weeks >= 14 && x.count >= 75) return { k: 'gest', why: 'Mild, late, no earlier low count, no bleeding history.' };
  return { k: 'unsure', why: 'Between 70 and 75: could be either. Repeat and look at old counts.' };
}
/** mg of iron: weight (kg) x gap (g/dL) x 2.4 + stores */
export function ironDeficit(kg: number, hb: number, target: number, stores: number) {
  const gap = Math.max(0, clamp(target, 10, 16) - clamp(hb, 3, 16));
  return Math.round(clamp(kg, 35, 180) * gap * 2.4 + clamp(stores, 0, 1500));
}
export const anemiaCut = (weeks: number) => (weeks >= 14 && weeks < 28 ? 10.5 : 11);

/* ══════════ hand-worked checks ══════════ */
const L0: LiverIn = { ga: 36, ast: 300, plt: 120, bili: 6, tba: 12, glucose: 55, creat: 2, wbc: 16, itch: false, vomit: true, bp: false, thirst: true, confusion: false, pain: true, hemolysis: false, clot: true, exposure: false };
export const TESTS: SelfTest[] = [
  ['OGTT 95/182/150 on 75 g: values abnormal', readOgtt('one', [95, 182, 150]).n, 2, 0],
  ['OGTT 93/188/149/121 Carpenter-Coustan: values abnormal', readOgtt('cc', [93, 188, 149, 121]).n, 1, 0],
  ['OGTT 98/186/150/130 NDDG is not GDM', readOgtt('nddg', [98, 186, 150, 130]).gdm ? 1 : 0, 0, 0],
  ['Insulin total, 80 kg, second trimester', insulinPlan(80, 2).total, 64, 0],
  ['Insulin morning NPH, 90 kg, third trimester (90, 60 am, 20 rapid)', insulinPlan(90, 3).amNph, 40, 0],
  ['CARPREG II: prior event, mechanical valve, EF', carpreg(['prior', 'mech', 'ef']).total, 8, 0],
  ['CARPREG II rate at 3 points', carpreg(['mech']).rate, 15, 0],
  ['PUQE 5 + 4 + 4', puqe([5, 4, 4]).total, 13, 0],
  ['Stillbirth per 1,000 at bile acids 100', icpStillbirth(100), 34.4, 0.01],
  ['Stillbirth per 1,000 at bile acids 99', icpStillbirth(99), 2.8, 0.01],
  ['Iron deficit 60 kg, Hb 8 to 13, stores 500', ironDeficit(60, 8, 13, 500), 1220, 0],
  ['Swansea items in the fatty liver example', swansea(L0).n, 9, 0],
  ['Fatty liver ranks first in that example', liverRank(L0)[0].k === 'aflp' ? 1 : 0, 1, 0],
  ['Mitral gradient, area 1.5 cm2, 5 L/min, 70 bpm', gradient('ms', 1.5, 5, 70), 6, 1],
];
