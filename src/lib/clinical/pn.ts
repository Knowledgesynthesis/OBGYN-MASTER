import type { SelfTest } from './types';

/* Pure math for the prenatal domain. Every constant is checked in obgyn-work/verified-pn.md. */

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** 254 days -> "36+2" */
export function gaLabel(days: number) {
  const d = Number.isFinite(days) ? Math.max(0, Math.round(clamp(days, 0, 320))) : 0;
  return `${Math.floor(d / 7)}+${d % 7}`;
}

/* ───────────── 1. Laboratory values in pregnancy ─────────────
   Trimester ranges: Kovacevic 2017 (cohort study, Williams appendix as comparator) and
   Soma-Pillay 2016 for blood gases. */

export type LabDir = 'up' | 'down' | 'flat';
export interface Lab {
  id: string; name: string; unit: string; si?: string;
  np: [number, number];
  t1: [number, number]; t2: [number, number]; t3: [number, number];
  dir: LabDir;
  why: string;
  /** the classic error with this test */
  trap?: string;
}

export const LABS: Lab[] = [
  { id: 'hb', name: 'Hemoglobin', unit: 'g/dL', si: '95-150 g/L at term', np: [11.9, 15.7], t1: [11.6, 13.9], t2: [9.7, 14.8], t3: [9.5, 15.0], dir: 'down', why: 'Plasma volume rises about 50% by 34 weeks while red cell mass rises less, so the concentration falls. This is dilution, not loss.', trap: 'Hemoglobin 10.8 g/dL in the second trimester is still anemia by the usual cut-offs of 11, 10.5 and 11 g/dL by trimester: check ferritin rather than calling it physiological.' },
  { id: 'wbc', name: 'White cell count', unit: 'x10^9/L', np: [3.4, 9.7], t1: [5.7, 13.6], t2: [5.6, 14.8], t3: [5.9, 16.9], dir: 'up', why: 'Neutrophils rise through pregnancy and rise further in labor. A left shift alone does not mean infection.', trap: 'A count of 15 x10^9/L at 36 weeks sits inside the range; do not start antibiotics for the number alone.' },
  { id: 'plt', name: 'Platelets', unit: 'x10^9/L', np: [158, 424], t1: [174, 391], t2: [155, 409], t3: [146, 429], dir: 'down', why: 'Dilution plus faster turnover. In 5 to 10% of women the count reaches 100 to 150 x10^9/L at term, which is gestational thrombocytopenia.', trap: 'Below 100 x10^9/L is not gestational thrombocytopenia: work it up for preeclampsia, immune thrombocytopenia or a thrombotic microangiopathy.' },
  { id: 'cr', name: 'Creatinine', unit: 'mg/dL', si: '44-64 umol/L mid-pregnancy', np: [0.7, 1.2], t1: [0.59, 0.77], t2: [0.5, 0.72], t3: [0.62, 0.83], dir: 'down', why: 'Glomerular filtration rises 40 to 65% and renal plasma flow 50 to 85%, so creatinine falls to a mean near 0.5 mg/dL.', trap: 'Creatinine 1.0 mg/dL reads normal on a non-pregnant report and is nearly double the pregnant baseline: treat it as kidney injury until proven otherwise, and 1.1 mg/dL meets the severe-feature threshold for preeclampsia.' },
  { id: 'urea', name: 'Urea nitrogen', unit: 'mg/dL', np: [7.8, 23], t1: [7.8, 11.8], t2: [7.0, 11.5], t3: [6.7, 10.6], dir: 'down', why: 'The same filtration effect as creatinine.' },
  { id: 'alp', name: 'Alkaline phosphatase', unit: 'U/L', np: [33, 96], t1: [17, 88], t2: [25, 126], t3: [38, 229], dir: 'up', why: 'The placenta makes its own heat-stable isoenzyme, so the total roughly doubles or triples by term.', trap: 'A high alkaline phosphatase alone is not cholestasis. Use bile acids and transaminases.' },
  { id: 'alt', name: 'ALT', unit: 'U/L', np: [7, 41], t1: [3, 30], t2: [2, 33], t3: [2, 25], dir: 'flat', why: 'Transaminases do not rise in normal pregnancy; if anything the upper limit is lower.', trap: 'Any transaminase above the limit in pregnancy is pathological: preeclampsia, cholestasis, viral hepatitis or acute fatty liver.' },
  { id: 'alb', name: 'Albumin', unit: 'g/dL', np: [4.1, 5.3], t1: [3.1, 5.1], t2: [2.6, 4.5], t3: [2.3, 4.2], dir: 'down', why: 'Dilution. The lower oncotic pressure explains physiological edema and how readily pulmonary edema follows aggressive fluids.' },
  { id: 'fib', name: 'Fibrinogen', unit: 'mg/dL', si: '3.0-7.0 g/L at term', np: [233, 496], t1: [244, 510], t2: [291, 538], t3: [301, 696], dir: 'up', why: 'Fibrinogen rises up to 50% and factors VII, VIII, IX, X and XII rise with it: pregnancy is a prothrombotic state.', trap: 'Fibrinogen 250 mg/dL in a bleeding patient at term is relative hypofibrinogenemia and predicts severe hemorrhage; replace below 200 mg/dL.' },
  { id: 'dd', name: 'D-dimer', unit: 'ug/mL', np: [0.22, 0.74], t1: [0.05, 0.95], t2: [0.32, 1.29], t3: [0.13, 1.7], dir: 'up', why: 'Rises with gestation, so the usual exclusion threshold loses its meaning.', trap: 'A raised D-dimer cannot rule a clot in, and the standard cut-off cannot rule it out: image instead.' },
  { id: 'ps', name: 'Protein S activity', unit: '%', np: [65, 140], t1: [57, 95], t2: [42, 68], t3: [16, 42], dir: 'down', why: 'Free protein S falls steeply, part of the acquired prothrombotic state.', trap: 'Never test for protein S deficiency during pregnancy or on estrogen: the low result is physiological.' },
  { id: 'tsh', name: 'TSH', unit: 'mU/L', np: [0.3, 4.2], t1: [0.0, 5.5], t2: [0.5, 3.5], t3: [0.5, 3.5], dir: 'down', why: 'hCG weakly stimulates the TSH receptor, so TSH dips in the first trimester while thyroxine-binding globulin rises. Published pregnancy ranges differ, so use the assay-specific or local trimester range rather than a single number; treatment thresholds are taught with maternal disease.' },
  { id: 'pco2', name: 'Arterial pCO2', unit: 'mm Hg', np: [35, 40], t1: [28, 32], t2: [28, 32], t3: [28, 32], dir: 'down', why: 'Progesterone drives a 40 to 50% rise in minute ventilation through tidal volume, giving a compensated respiratory alkalosis (pH 7.40 to 7.47, bicarbonate 18 to 22 mEq/L).', trap: 'A pCO2 of 40 mm Hg in a breathless pregnant patient is impending respiratory failure, not a normal gas.' },
  { id: 'hco3', name: 'Bicarbonate', unit: 'mEq/L', np: [20, 28], t1: [18, 22], t2: [18, 22], t3: [18, 22], dir: 'down', why: 'Renal compensation for the chronic respiratory alkalosis. It also shrinks the buffer reserve, so ketoacidosis arrives faster and at lower glucose.' },
  { id: 'cru', name: 'Creatinine clearance', unit: 'mL/min', np: [91, 130], t1: [69, 140], t2: [55, 136], t3: [50, 166], dir: 'up', why: 'Measured clearance rises with filtration. Estimating equations such as MDRD and CKD-EPI are not validated in pregnancy.' },
  { id: 'prot', name: '24-hour urine protein', unit: 'mg/day', np: [0, 150], t1: [19, 140], t2: [47, 186], t3: [46, 185], dir: 'up', why: 'Filtration of protein rises, but the total stays under 300 mg/day in health.', trap: '300 mg/day or more, or a protein to creatinine ratio of 0.3 or more, is proteinuria, and with new hypertension it is preeclampsia.' },
];
export const LAB: Record<string, Lab> = Object.fromEntries(LABS.map((l) => [l.id, l]));

export const trimesterOf = (week: number) => (week < 14 ? 1 : week < 28 ? 2 : 3) as 1 | 2 | 3;
export const labRange = (lab: Lab, week: number): [number, number] => {
  const t = trimesterOf(week);
  return t === 1 ? lab.t1 : t === 2 ? lab.t2 : lab.t3;
};

export interface LabRead { inPreg: boolean; inNonPreg: boolean; verdict: 'normal' | 'normal-for-pregnancy' | 'missed' | 'abnormal'; pregRange: [number, number]; shift: number }
/** Reads one value against both ranges and names the classic error. */
export function readLab(lab: Lab, week: number, value: number): LabRead {
  const pr = labRange(lab, clamp(week, 4, 42));
  const v = Number.isFinite(value) ? value : 0;
  const inPreg = v >= pr[0] && v <= pr[1];
  const inNonPreg = v >= lab.np[0] && v <= lab.np[1];
  const mid = (pr[0] + pr[1]) / 2;
  const npMid = (lab.np[0] + lab.np[1]) / 2;
  const verdict = inPreg && inNonPreg ? 'normal' : inPreg ? 'normal-for-pregnancy' : inNonPreg ? 'missed' : 'abnormal';
  return { inPreg, inNonPreg, verdict, pregRange: pr, shift: r1(npMid === 0 ? 0 : ((mid - npMid) / npMid) * 100) };
}

/* ───────────── 2. Curves of maternal physiology by week ─────────────
   Percent change from the non-pregnant value, anchored on Soma-Pillay 2016. */

const ramp = (raw: number, start: number, end: number, peak: number) => {
  const w = clamp(raw, 0, 45);
  if (w <= start) return 0;
  if (w >= end) return peak;
  const f = (w - start) / (end - start);
  return (peak * (1 - Math.cos(Math.PI * Math.min(1, f)))) / 2;
};

export interface Curve { id: string; name: string; hue: number; peak: string; why: string; at: (w: number) => number }
export const CURVES: Curve[] = [
  { id: 'plasma', name: 'Plasma volume', hue: 205, peak: '+50% by 34 weeks', why: 'Renin, aldosterone and nitric oxide hold on to sodium and water. The extra 1,100 to 1,600 mL is the buffer that lets a woman lose 500 mL at birth without a change in pulse.', at: (w) => r1(ramp(w, 6, 34, 50)) },
  { id: 'co', name: 'Cardiac output', hue: 350, peak: '+20% by 8 weeks, about +40% at 20 to 28 weeks', why: 'Stroke volume first, then heart rate (up 10 to 20 beats/min). Labor adds 15% in the first stage and 50% in the second; the hour after birth is the peak of the whole pregnancy at 60 to 80%.', at: (w) => r1(clamp(w, 0, 45) < 8 ? ramp(w, 4, 8, 20) : 20 + ramp(w, 8, 24, 20)) },
  { id: 'svr', name: 'Systemic vascular resistance', hue: 265, peak: '-25 to -30% by mid-pregnancy', why: 'Progesterone, prostacyclin and nitric oxide relax vessels, and the placenta is a low-resistance circuit. This is why blood pressure falls in the first half, and why 120/80 mm Hg at 20 weeks is relatively high.', at: (w) => r1(-ramp(w, 5, 22, 28)) },
  { id: 'gfr', name: 'Glomerular filtration rate', hue: 160, peak: '+40 to +65%', why: 'Renal plasma flow rises 50 to 85% and filtration follows. Creatinine, urea and uric acid all fall, and about 90% of women with normal blood glucose spill 1 to 10 g of glucose a day in the urine.', at: (w) => r1(ramp(w, 4, 16, 50)) },
  { id: 'hb', name: 'Hemoglobin concentration', hue: 15, peak: 'about -15% at the nadir near 30 weeks', why: 'Red cell mass rises but plasma rises more, so the concentration reaches its nadir in the early third trimester and recovers slightly at term. Iron requirement doubles to triples.', at: (w) => r1(-ramp(w, 6, 30, 15) + (clamp(w, 0, 45) > 34 ? (clamp(w, 0, 45) - 34) * 0.3 : 0)) },
  { id: 'mv', name: 'Minute ventilation', hue: 190, peak: '+40 to +50%', why: 'Progesterone raises tidal volume, not rate. Oxygen consumption rises 20% and functional residual capacity falls, so a pregnant patient desaturates within seconds of apnea.', at: (w) => r1(ramp(w, 6, 30, 45)) },
];
export const curvePoints = (c: Curve): [number, number][] => Array.from({ length: 37 }, (_, i) => [i + 4, c.at(i + 4)] as [number, number]);

/* ───────────── 3. Placental transfer ───────────── */

export interface TransferIn { mw: number; lipophilic: number; ionized: number; bound: number; pgp: boolean }
export interface TransferOut { score: number; band: 'free' | 'partial' | 'minimal'; reasons: string[] }
/**
 * A teaching model, not a pharmacokinetic prediction: it weights the four properties that decide
 * passive diffusion across the syncytiotrophoblast, then subtracts for active efflux.
 */
export function transfer(i: TransferIn): TransferOut {
  const mw = clamp(i.mw, 50, 150000);
  const reasons: string[] = [];
  let s = 0;
  if (mw < 500) { s += 40; reasons.push(`${Math.round(mw)} Da is under 500, so size is no barrier`); }
  else if (mw < 1000) { s += 18; reasons.push(`${Math.round(mw)} Da (500 to 1,000) crosses slowly`); }
  else { s += 2; reasons.push(`${Math.round(mw)} Da is too large to diffuse (heparin 15,000, insulin 5,800)`); }
  const lip = clamp(i.lipophilic, 0, 100);
  s += (lip / 100) * 25;
  reasons.push(lip >= 60 ? 'lipid soluble, so it dissolves through the membrane' : lip <= 30 ? 'water soluble, which slows diffusion' : 'moderate lipid solubility');
  const ion = clamp(i.ionized, 0, 100);
  s += ((100 - ion) / 100) * 20;
  if (ion >= 70) reasons.push('mostly ionized at pH 7.4, and only the un-ionized fraction diffuses');
  const bound = clamp(i.bound, 0, 100);
  s += ((100 - bound) / 100) * 15;
  if (bound >= 90) reasons.push('highly protein bound, so little free drug reaches the villus');
  if (i.pgp) { s -= 22; reasons.push('a P-glycoprotein or BCRP substrate: the trophoblast pumps it back to the mother'); }
  const score = Math.round(clamp(s, 0, 100));
  return { score, band: score >= 60 ? 'free' : score >= 30 ? 'partial' : 'minimal', reasons };
}

export const TRANSFER_DRUGS: { l: string; v: TransferIn; note: string }[] = [
  { l: 'Betamethasone', v: { mw: 392, lipophilic: 80, ionized: 0, bound: 64, pgp: false }, note: 'Small, lipid soluble and a poor substrate for placental 11-beta-hydroxysteroid dehydrogenase 2, so it reaches the fetal lung. That is why betamethasone and dexamethasone, not prednisolone, are the steroids for fetal maturity.' },
  { l: 'Prednisolone', v: { mw: 360, lipophilic: 60, ionized: 0, bound: 80, pgp: false }, note: 'Crosses easily but is inactivated by placental 11-beta-hydroxysteroid dehydrogenase 2, so roughly a tenth reaches the fetus. This is the steroid for maternal disease.' },
  { l: 'Heparin and low molecular weight heparin', v: { mw: 15000, lipophilic: 10, ionized: 95, bound: 60, pgp: false }, note: 'Far too large to cross. This is the whole reason heparins are the anticoagulants of pregnancy and warfarin is not.' },
  { l: 'Warfarin', v: { mw: 308, lipophilic: 70, ionized: 80, bound: 99, pgp: false }, note: 'Small enough to cross despite 99% protein binding. The critical window for embryopathy is about 6 to 9 weeks, and later exposure causes fetal bleeding.' },
  { l: 'Insulin', v: { mw: 5808, lipophilic: 5, ionized: 60, bound: 5, pgp: false }, note: 'A 5,808 Da peptide does not cross, so maternal insulin treats the mother and the fetus responds only to the glucose that reaches it.' },
  { l: 'Digoxin', v: { mw: 781, lipophilic: 40, ionized: 0, bound: 25, pgp: true }, note: 'Crosses well enough to treat fetal supraventricular tachycardia through the mother, although P-glycoprotein limits it.' },
  { l: 'Maternal IgG', v: { mw: 150000, lipophilic: 0, ionized: 50, bound: 0, pgp: false }, note: 'Size says no, yet IgG crosses in large amounts because the FcRn receptor carries it actively from about 13 weeks: fetal levels are about 10% of maternal at 17 to 22 weeks, 50% at 28 to 32, and exceed maternal levels by 20 to 30% at term. That transport is the point of vaccinating in pregnancy, and the mechanism behind hemolytic disease of the fetus and newborn.' },
];

/* ───────────── 4. Dating ───────────── */

export const DAY = 86400000;
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);

/** Naegele: first day of the last period plus 280 days, corrected for cycle length. */
export const eddFromLmp = (lmp: Date, cycle = 28) => addDays(lmp, 280 + (clamp(cycle, 21, 45) - 28));
/** Robinson and Fleming 1975: gestational age in days = 8.052 x sqrt(CRL in mm) + 23.73. */
export const crlToDays = (crlMm: number) => 8.052 * Math.sqrt(clamp(crlMm, 2, 95)) + 23.73;
/** INTERGROWTH-21st, valid for CRL 15 to 95 mm. */
export const crlToDaysIg = (crlMm: number) => {
  const c = clamp(crlMm, 15, 95);
  return 40.9041 + 3.21585 * Math.sqrt(c) + 0.348956 * c;
};
/** Conception plus 266 days, so a day-5 blastocyst transfer dates to transfer plus 261 days. */
export const eddFromIvf = (transferDate: Date, embryoDay: number) => addDays(transferDate, 266 - clamp(embryoDay, 0, 6));
export const gaDaysOn = (edd: Date, on: Date) => 280 - daysBetween(on, edd);

/** ACOG Committee Opinion 700: how far a scan must differ from the menstrual date before the scan wins. */
export function redateLimit(gaDays: number): { days: number; window: string } {
  if (gaDays <= 62) return { days: 5, window: 'up to 8+6, by crown-rump length' };
  if (gaDays <= 111) return { days: 7, window: '9+0 to 15+6' };
  if (gaDays <= 153) return { days: 10, window: '16+0 to 21+6' };
  if (gaDays <= 195) return { days: 14, window: '22+0 to 27+6' };
  return { days: 21, window: '28+0 and later' };
}

export interface DateIn { lmp: Date | null; cycle: number; scan: Date | null; crl: number | null; biometryWeeks: number | null; ivf: Date | null; embryoDay: number; today: Date }
export interface DateOut {
  eddLmp: Date | null; eddScan: Date | null; eddIvf: Date | null; best: Date | null;
  source: 'IVF' | 'ultrasound' | 'last menstrual period' | 'none';
  diff: number | null; limit: { days: number; window: string } | null; gaAtScan: number | null; gaToday: number | null;
  redated: boolean; why: string; suboptimal: boolean;
}
/** The whole dating rule: every method, the discrepancy, the limit for that gestation, the winner. */
export function dateEngine(i: DateIn): DateOut {
  const eddLmp = i.lmp ? eddFromLmp(i.lmp, i.cycle) : null;
  let eddScan: Date | null = null;
  let gaAtScan: number | null = null;
  if (i.scan && i.crl && i.crl >= 2) { gaAtScan = crlToDays(i.crl); eddScan = addDays(i.scan, 280 - gaAtScan); }
  else if (i.scan && i.biometryWeeks) { gaAtScan = clamp(i.biometryWeeks, 14, 40) * 7; eddScan = addDays(i.scan, 280 - gaAtScan); }
  const eddIvf = i.ivf ? eddFromIvf(i.ivf, i.embryoDay) : null;

  let best: Date | null = null;
  let source: DateOut['source'] = 'none';
  let why = 'Enter a last period, a scan or an embryo transfer date.';
  let diff: number | null = null;
  let limit: DateOut['limit'] = null;
  let redated = false;

  if (eddIvf) {
    best = eddIvf; source = 'IVF';
    why = 'Assisted reproduction dates the pregnancy exactly, because the day of conception is known. No scan overrides it.';
    if (eddScan) diff = Math.abs(daysBetween(eddScan, eddIvf));
  } else if (eddScan && eddLmp && gaAtScan !== null) {
    limit = redateLimit(gaAtScan);
    diff = Math.abs(daysBetween(eddScan, eddLmp));
    redated = diff > limit.days;
    best = redated ? eddScan : eddLmp;
    source = redated ? 'ultrasound' : 'last menstrual period';
    why = redated
      ? `The scan and the menstrual date differ by ${diff} days, more than the ${limit.days} days allowed at ${gaLabel(gaAtScan)} (${limit.window}), so the pregnancy is redated to the scan.`
      : `The scan and the menstrual date differ by ${diff} days, within the ${limit.days} days allowed at ${gaLabel(gaAtScan)} (${limit.window}), so the menstrual date stands. Keep it for the rest of the pregnancy.`;
  } else if (eddScan && gaAtScan !== null) {
    best = eddScan; source = 'ultrasound';
    why = 'With no reliable last period, the earliest scan sets the date. A first-trimester crown-rump length is accurate to about 5 to 7 days.';
  } else if (eddLmp) {
    best = eddLmp; source = 'last menstrual period';
    why = 'Naegele: first day of the last period plus 280 days, corrected for cycle length. Confirm it with a first-trimester scan.';
  }
  const gaToday = best ? gaDaysOn(best, i.today) : null;
  const suboptimal = !eddIvf && (!eddScan || (gaAtScan ?? 999) > 153);
  return { eddLmp, eddScan, eddIvf, best, source, diff, limit, gaAtScan, gaToday, redated, why, suboptimal };
}

export interface Milestone { day: number; label: string; detail: string }
/** The dated events of a pregnancy, counted from the agreed due date. */
export const SCHEDULE: Milestone[] = [
  { day: 70, label: 'cfDNA screening', detail: 'From 10+0, when fetal fraction is high enough for a reliable result.' },
  { day: 77, label: 'Nuchal translucency and combined screen', detail: '11+0 to 13+6, crown-rump length 45 to 84 mm.' },
  { day: 105, label: 'Quad screen or serum AFP', detail: '15+0 to 22+6 if serum screening is used, or to screen for open neural tube defects after cfDNA.' },
  { day: 126, label: 'Anatomy scan', detail: '18 to 22 weeks (ISUOG 2022: 18 to 24).' },
  { day: 168, label: 'Glucose screen, blood count, anti-D', detail: '24 to 28 weeks; 300 mcg of anti-D immune globulin at 28 weeks if Rh D negative and unsensitized.' },
  { day: 189, label: 'Tdap', detail: 'One dose every pregnancy, early in 27 to 36 weeks.' },
  { day: 224, label: 'RSV vaccine (Abrysvo)', detail: '32+0 to 36+6 in season, unless the newborn will get the monoclonal antibody instead.' },
  { day: 252, label: 'Group B streptococcus culture', detail: '36+0 to 37+6, vaginal and rectal.' },
  { day: 259, label: 'Confirm presentation', detail: '36 weeks: examine or scan, and offer external cephalic version if breech.' },
  { day: 273, label: 'Full term begins', detail: '39+0. No elective birth before this without an indication.' },
  { day: 287, label: 'Late term', detail: '41+0: antenatal testing and a plan for birth.' },
  { day: 294, label: 'Post term', detail: '42+0.' },
];

/* ───────────── 5. The embryo and fetus by week (menstrual weeks) ───────────── */

export interface Stage { week: number; crl: number | null; length: number | null; grams: number | null; events: string; risk: string }
export const STAGES: Stage[] = [
  { week: 4, crl: 0.2, length: null, grams: null, events: 'Implantation completes and the bilaminar disc forms. hCG is detectable in blood.', risk: 'All or none: an insult either kills the embryo or leaves no structural trace, because the cells are still unspecialised.' },
  { week: 5, crl: 0.4, length: null, grams: null, events: 'The neural tube and the primitive heart tube form; the gestational sac becomes visible on transvaginal scan.', risk: 'The neural tube closes by day 28 after conception, which is 6 menstrual weeks: folic acid has to be on board before this, not after the test is positive.' },
  { week: 6, crl: 0.5, length: null, grams: null, events: 'Cardiac activity about 110 beats/min; limb buds and optic vesicles appear.', risk: 'Peak sensitivity for the heart and the central nervous system.' },
  { week: 7, crl: 1.0, length: null, grams: null, events: 'Hand and foot plates; trachea and bronchi formed; rate about 120 beats/min.', risk: 'Limb reduction defects, the thalidomide lesion, date to this window.' },
  { week: 8, crl: 1.6, length: null, grams: null, events: 'Fingers and toes separate; the midgut herniates into the cord, which is normal until 12 weeks.', risk: 'Organogenesis continues; the embryo is called a fetus from the end of week 10.' },
  { week: 10, crl: 3.1, length: null, grams: 35, events: 'Now a fetus. The palate is closing; chorionic villus sampling becomes possible; cfDNA can be drawn.', risk: 'The palate closes by about 12 weeks, so this is the window for oral clefts from topiramate and valproate.' },
  { week: 12, crl: 5.4, length: null, grams: 58, events: 'Kidneys make urine and the bladder is visible; random movements.', risk: 'Major organogenesis is over. Later insults cause growth restriction and functional damage rather than malformation.' },
  { week: 14, crl: null, length: 14.7, grams: 93, events: 'Sex may be seen; amniocentesis becomes possible from 15 weeks.', risk: 'ACE inhibitors and NSAIDs act from here on, on the fetal kidney and the ductus.' },
  { week: 16, crl: null, length: 18.6, grams: 146, events: 'IgG transport across the placenta has begun (from about 13 weeks) and climbs exponentially; hearing structures form.', risk: 'Fetal IgG is only about 10% of the maternal level at 17 to 22 weeks, which is why vaccines given in the third trimester matter for the newborn.' },
  { week: 20, crl: null, length: 25.7, grams: 331, events: 'Lanugo and vernix; the fetus makes its own IgG and IgM; the anatomy scan is done around now.', risk: 'From 20 weeks NSAIDs can cut amniotic fluid and narrow the ductus (FDA 2020).' },
  { week: 22, crl: null, length: 29.0, grams: 478, events: 'Meconium forms in the intestine; survival with active treatment becomes possible.', risk: 'Survival to discharge was 30% among actively treated infants at 22 weeks in the US network, 2013 to 2018.' },
  { week: 24, crl: null, length: 32.2, grams: 670, events: 'Saccular lung stage; eyelids open.', risk: 'Survival to discharge 70% of all infants at 24 weeks. Steroids and magnesium change outcomes here.' },
  { week: 28, crl: null, length: 37.9, grams: 1210, events: 'Eyelashes; surfactant production established; iron and calcium stores build.', risk: 'Survival 94%. Retinopathy and chronic lung disease now matter more than mortality.' },
  { week: 32, crl: null, length: 43.0, grams: 1953, events: 'Fat and muscle stores lay down; the testes descend.', risk: 'Fetal IgG reaches about half the maternal level by 28 to 32 weeks and rises fastest after 36, which is why the RSV vaccine is given at 32 to 36 weeks.' },
  { week: 36, crl: null, length: 47.3, grams: 2813, events: 'The lungs approach maturity; the fetus gains 200 to 250 g a week.', risk: 'Late preterm birth still carries several times the neonatal morbidity of birth at 39 weeks.' },
  { week: 39, crl: null, length: 50.1, grams: 3435, events: 'Full term.', risk: 'The best balance of neonatal outcomes; elective birth before 39+0 needs an indication.' },
];
export const stageAt = (week: number): Stage => {
  const w = clamp(week, 4, 40);
  let best = STAGES[0];
  for (const s of STAGES) if (s.week <= w) best = s;
  return best;
};

/* ───────────── 6. Visit planner ───────────── */

export interface VisitFlags { rhNeg: boolean; priorPreeclampsia: boolean; bmi: number; age: number; chronicHtn: boolean; diabetesRisk: boolean }
export interface Due { week: [number, number]; what: string; why: string; state: 'overdue' | 'now' | 'later' }
/** What is due, overdue and next at this gestation, with the reason for each item. */
export function visitPlan(gaDays: number, f: VisitFlags): Due[] {
  const w = clamp(gaDays, 0, 300) / 7;
  const items: { week: [number, number]; what: string; why: string; on?: boolean }[] = [
    { week: [0, 10], what: 'First visit: history and examination, blood group and antibody screen, blood count, HIV, syphilis, hepatitis B surface antigen, hepatitis C, rubella and varicella immunity, urine culture, chlamydia and gonorrhea by age and risk', why: 'ACOG Clinical Consensus 8 (2025) puts the first needs assessment before 10 weeks. Asymptomatic bacteriuria is screened at the first visit or at 12 to 16 weeks, whichever comes first (USPSTF B).' },
    { week: [0, 13], what: 'Dating scan', why: 'A first-trimester crown-rump length is accurate to 5 to 7 days and fixes the due date that every later decision depends on.' },
    { week: [0, 28], what: 'Depression and intimate partner violence screening', why: 'USPSTF grade B for both; the IPV statement was updated 24 June 2025 and covers pregnancy and the year after. Repeat in the third trimester and postpartum.' },
    { week: [10, 14], what: 'Aneuploidy screening: cfDNA from 10+0, or the combined test at 11+0 to 13+6', why: 'SMFM Consult 74 (November 2025) makes cfDNA routinely available to every obstetric patient, whatever the age.' },
    { week: [12, 40], what: 'Aspirin 81 mg daily', why: 'After 12 weeks for one high-risk factor or two moderate ones (USPSTF grade A). Flagged here by the risk factors entered.', on: f.priorPreeclampsia || f.chronicHtn || f.bmi > 30 || f.age >= 35 },
    { week: [15, 23], what: 'Serum AFP or quad screen', why: 'cfDNA says nothing about open neural tube defects, so AFP or a detailed anatomy scan is still needed.' },
    { week: [18, 22], what: 'Anatomy scan', why: 'ISUOG 2022: 18 to 24 weeks. It also sites the placenta and measures the cervix.' },
    { week: [24, 28], what: 'Glucose screen and repeat blood count', why: 'USPSTF grade B at 24 weeks or later: two-step 50 g then 100 g, or one-step 75 g.' },
    { week: [0, 15], what: 'Early test for pregestational diabetes', why: 'ACOG (2024) screens before 24 weeks for pregestational diabetes in patients with risk factors, not for gestational diabetes itself.', on: f.diabetesRisk || f.bmi >= 30 },
    { week: [28, 29], what: 'Anti-D immune globulin 300 mcg', why: 'For Rh D-negative, unsensitized patients at 28 weeks, and again within 72 hours of birth if the newborn is Rh D positive. Dosing and the Kleihauer-Betke rule are taught in full at transfusion-master.vercel.app.', on: f.rhNeg },
    { week: [27, 36], what: 'Tdap', why: 'Every pregnancy, early in the window, so antibody crosses before birth and protects the newborn from pertussis.' },
    { week: [28, 36], what: 'Third-trimester syphilis serology', why: 'ACOG (April 2024) screens everyone again in the third trimester and at birth; CDC repeats at 28 weeks and at delivery for those at increased risk, so check local policy.' },
    { week: [32, 37], what: 'RSV vaccine (Abrysvo) at 32+0 to 36+6, in season', why: 'One dose, and if it is given 14 or more days before birth the infant monoclonal antibody is not needed.' },
    { week: [36, 38], what: 'Group B streptococcus culture', why: 'Vaginal and rectal swab at 36+0 to 37+6; the result holds for 5 weeks.' },
    { week: [36, 38], what: 'Confirm presentation', why: 'Leopold manoeuvres or a scan, and offer external cephalic version if breech.' },
    { week: [39, 41], what: 'Delivery planning', why: 'Full term starts at 39+0. Discuss induction, which in low-risk nulliparas at 39 weeks lowered the cesarean rate in the ARRIVE trial.' },
  ];
  return items.filter((x) => x.on !== false).map((x) => {
    const [a, b] = x.week;
    const state: Due['state'] = w > b ? 'overdue' : w >= a ? 'now' : 'later';
    return { week: x.week, what: x.what, why: x.why, state };
  });
}

/* ───────────── 7. Gestational weight gain (Institute of Medicine 2009) ───────────── */

export interface GainBand { band: string; totalLo: number; totalHi: number; rate: number; bmiHi: number; twinLo: number | null; twinHi: number | null }
export const GAIN: GainBand[] = [
  { band: 'Underweight (BMI under 18.5)', bmiHi: 18.5, totalLo: 28, totalHi: 40, rate: 1.0, twinLo: null, twinHi: null },
  { band: 'Normal weight (18.5 to 24.9)', bmiHi: 25, totalLo: 25, totalHi: 35, rate: 1.0, twinLo: 37, twinHi: 54 },
  { band: 'Overweight (25.0 to 29.9)', bmiHi: 30, totalLo: 15, totalHi: 25, rate: 0.6, twinLo: 31, twinHi: 50 },
  { band: 'Obesity (30.0 or more)', bmiHi: 1000, totalLo: 11, totalHi: 20, rate: 0.5, twinLo: 25, twinHi: 42 },
];
export const bmiOf = (kg: number, cm: number) => {
  const h = clamp(cm, 120, 220) / 100;
  return r1(clamp(kg, 25, 250) / (h * h));
};
export const gainBand = (bmi: number) => GAIN.find((g) => bmi < g.bmiHi) ?? GAIN[GAIN.length - 1];

export interface GainOut { band: GainBand; lo: number; hi: number; verdict: 'below' | 'in' | 'above'; gap: number }
/**
 * Target band at a given week: the 1.1 to 4.4 lb first-trimester allowance, then a straight line
 * to the total range at 40 weeks. Twins use the provisional twin totals.
 */
export function gainTarget(bmi: number, week: number, pounds: number, twins = false): GainOut {
  const band = gainBand(clamp(bmi, 12, 70));
  const w = clamp(week, 0, 42);
  const totalLo = twins ? band.twinLo ?? band.totalLo : band.totalLo;
  const totalHi = twins ? band.twinHi ?? band.totalHi : band.totalHi;
  const f = w <= 13 ? w / 13 : 1;
  const extra = w <= 13 ? 0 : (w - 13) / 27;
  const lo = r1(1.1 * f + (totalLo - 1.1) * extra);
  const hi = r1(4.4 * f + (totalHi - 4.4) * extra);
  const p = Number.isFinite(pounds) ? pounds : 0;
  const verdict = p < lo ? 'below' : p > hi ? 'above' : 'in';
  return { band, lo, hi, verdict, gap: r1(p < lo ? lo - p : p > hi ? p - hi : 0) };
}

/* ───────────── 8. Vaccines in pregnancy ───────────── */

export interface VaxIn { week: number; month: number; tdapThisPregnancy: boolean; fluThisSeason: boolean; rsvGiven: boolean; infantAbPlanned: boolean }
export interface VaxOut { id: string; name: string; verdict: 'give' | 'wait' | 'not now' | 'never'; when: string; newborn: string }
/** month is 1 to 12. RSV season in most of the continental US is September to January (CDC); ACOG extends it to 1 March. */
export function vaccinePlan(i: VaxIn): VaxOut[] {
  const w = clamp(i.week, 4, 42);
  const m = Math.round(clamp(i.month, 1, 12));
  const season = m >= 9 || m <= 3;
  const out: VaxOut[] = [];
  out.push({
    id: 'tdap', name: 'Tdap',
    verdict: i.tdapThisPregnancy ? 'not now' : w < 27 ? 'wait' : 'give',
    when: i.tdapThisPregnancy ? 'Already given this pregnancy; one dose per pregnancy is the rule.'
      : w < 27 ? `Due at 27 weeks, ${Math.ceil(27 - w)} weeks away. Early in 27 to 36 weeks is best.`
        : w > 36.99 ? 'Past the preferred window, so give it now rather than not at all; if birth happens first, give it before discharge.'
          : 'Give now, inside 27 to 36 weeks.',
    newborn: 'Maternal antibody crosses and covers the newborn until the 2-month dose. It is repeated in every pregnancy whatever the prior history, because antibody wanes.',
  });
  out.push({
    id: 'flu', name: 'Influenza, inactivated or recombinant',
    verdict: i.fluThisSeason ? 'not now' : season ? 'give' : 'wait',
    when: i.fluThisSeason ? 'Already given this season.' : season ? 'Give now, in any trimester; ideally by the end of October.' : 'Out of season: give when the season vaccine arrives, usually September.',
    newborn: 'Protects the infant under 6 months, who cannot be vaccinated. Live attenuated vaccine is not used in pregnancy, though it may be given after birth.',
  });
  const rsvWindow = w >= 32 && w <= 36.99;
  out.push({
    id: 'rsv', name: 'RSV vaccine (Abrysvo, RSVpreF)',
    verdict: i.rsvGiven || !season || i.infantAbPlanned ? 'not now' : rsvWindow ? 'give' : 'wait',
    when: i.rsvGiven ? 'Already given; one dose, and at present it is not repeated in a later pregnancy.'
      : !season ? 'Outside the season. CDC: September to January in most of the continental US; ACOG extends the window to 1 March (addendum of 2 September 2026).'
        : i.infantAbPlanned ? 'The newborn will get nirsevimab or clesrovimab instead; both are not needed.'
          : rsvWindow ? 'Give now: 32+0 to 36+6.'
            : w < 32 ? `Due at 32+0, ${Math.ceil(32 - w)} weeks away.` : 'Past 36+6, so give the newborn the monoclonal antibody instead.',
    newborn: 'Either the maternal vaccine or the infant antibody, not both. Vaccination 14 or more days before birth makes the infant dose unnecessary except in rare cases.',
  });
  out.push({
    id: 'covid', name: 'COVID-19', verdict: 'give',
    when: 'ACOG recommends it in pregnancy, in any trimester, reaffirmed March 2026. After the federal directive of 27 May 2025, CDC lists no recommendation for pregnancy, so the two bodies now differ and the conversation belongs in the visit.',
    newborn: 'Lowers severe maternal disease, and antibody crosses to the newborn.',
  });
  out.push({ id: 'live', name: 'MMR and varicella', verdict: 'never', when: 'Live vaccines are contraindicated in pregnancy. Check immunity at the first visit and vaccinate before discharge after birth if the patient is not immune.', newborn: 'Rubella in the first trimester causes congenital rubella syndrome: deafness, cataract and patent ductus arteriosus.' });
  out.push({ id: 'hpv', name: 'HPV', verdict: 'wait', when: 'Deferred until after pregnancy. An inadvertent dose needs no intervention beyond finishing the series later.', newborn: 'None.' });
  return out;
}

/* ───────────── 9. Screening and diagnosis ───────────── */

export const ppvOf = (prior: number, sens: number, spec: number) => {
  const p = clamp(prior, 1e-7, 0.999);
  const tp = sens * p;
  const fp = (1 - spec) * (1 - p);
  return tp + fp === 0 ? 0 : tp / (tp + fp);
};
export const npvOf = (prior: number, sens: number, spec: number) => {
  const p = clamp(prior, 1e-7, 0.999);
  const tn = spec * (1 - p);
  const fn = (1 - sens) * p;
  return tn + fn === 0 ? 1 : tn / (tn + fn);
};

export interface CfTest { id: string; name: string; sens: number; spec: number; ppvQuoted: string; note: string }
export const CF_TESTS: CfTest[] = [
  { id: 't21', name: 'Trisomy 21', sens: 0.988, spec: 0.9996, ppvQuoted: '91.8% (88.4 to 94.2) across general-risk singletons', note: 'Detection 98.8%, false positives 0.04% in the ACMG 2022 meta-analysis.' },
  { id: 't18', name: 'Trisomy 18', sens: 0.9883, spec: 0.9993, ppvQuoted: '65.8% (45.3 to 81.7)', note: 'Rarer, with a slightly higher false-positive rate, so the same word "positive" means much less.' },
  { id: 't13', name: 'Trisomy 13', sens: 0.9285, spec: 0.9996, ppvQuoted: '37.2% (26.1 to 50.0)', note: 'Detection only 92.9% and the condition is rare, so most positive results are false.' },
  { id: 'x', name: 'Monosomy X (45,X)', sens: 0.996, spec: 0.998, ppvQuoted: '29.5% (22.7 to 37.4)', note: 'Confined placental mosaicism and age-related loss of a maternal X drive the false positives. SMFM 2025 makes sex chromosome screening opt-in only.' },
  { id: 'q22', name: '22q11.2 deletion', sens: 0.833, spec: 0.9995, ppvQuoted: '52.6% in one prospective cohort of 18,289', note: 'SMFM 2025 recommends against routine microdeletion screening in the general population and offers diagnostic testing to anyone who wants copy number information.' },
];
export const CF_TEST: Record<string, CfTest> = Object.fromEntries(CF_TESTS.map((t) => [t.id, t]));

/** Birth prevalence by maternal age, from the logistic curves in Cuckle and Morris 2020 (per pregnancy). */
export function birthRisk(age: number, which: 't21' | 't18' | 't13') {
  const a = clamp(age, 15, 50);
  const pts: Record<string, [number, number][]> = {
    t21: [[15, 0.66], [20, 0.677], [25, 0.746], [30, 1.06], [35, 2.83], [40, 11.6], [45, 27.8], [50, 38.5]],
    t18: [[15, 0.112], [20, 0.112], [25, 0.116], [30, 0.139], [35, 0.283], [40, 1.36], [45, 4.68], [50, 5.5]],
    t13: [[15, 0.0733], [20, 0.0733], [25, 0.0764], [30, 0.0932], [35, 0.195], [40, 0.698], [45, 1.46], [50, 1.7]],
  };
  const p = pts[which];
  for (let i = 0; i < p.length - 1; i++) {
    if (a >= p[i][0] && a <= p[i + 1][0]) {
      const f = (a - p[i][0]) / (p[i + 1][0] - p[i][0]);
      return (p[i][1] * Math.pow(p[i + 1][1] / p[i][1], f)) / 1000;
    }
  }
  return p[p.length - 1][1] / 1000;
}
/** More affected fetuses are alive earlier: 1.57 times the birth prevalence at 9 to 10 weeks, 1.35 at 11 to 14, 1.29 at 15 to 16. */
export const gaFactor = (week: number) => (week <= 10 ? 1.57 : week <= 14 ? 1.35 : week <= 16 ? 1.29 : week <= 20 ? 1.2 : 1);
export const priorRisk = (age: number, week: number, which: 't21' | 't18' | 't13') => clamp(birthRisk(age, which) * gaFactor(clamp(week, 9, 40)), 1e-6, 0.5);

export interface IconArray { affectedPos: number; unaffectedPos: number; affectedNeg: number; total: number }
/** Counts for a 10,000-pregnancy picture. */
export function iconArray(prior: number, sens: number, spec: number, total = 10000): IconArray {
  const aff = clamp(prior, 0, 1) * total;
  return {
    affectedPos: Math.round(aff * sens),
    unaffectedPos: Math.round((total - aff) * (1 - spec)),
    affectedNeg: Math.round(aff * (1 - sens)),
    total,
  };
}

export interface FfOut { tone: 'ok' | 'warn' | 'stop'; text: string }
export function fetalFraction(ff: number, pounds: number): FfOut {
  const f = clamp(ff, 0, 30);
  if (f < 2.5) return { tone: 'stop', text: 'Below the usual laboratory minimum of about 2.5 to 4%, so the result is non-reportable, not negative. Offer a repeat draw (84% report on the second sample), an ultrasound and counseling, and diagnostic testing if the patient wants an answer.' };
  if (f < 4) return { tone: 'warn', text: 'Borderline. Fetal fraction falls as maternal weight rises: patients with a failed test averaged 215 lb against 166 lb overall. It is also lower early in gestation, in trisomy 13 and 18, and on low molecular weight heparin.' };
  if (pounds > 250 && f < 6) return { tone: 'warn', text: 'Reportable, but low for the gestation, and a repeat may fail again at this weight. Discuss diagnostic testing if certainty matters.' };
  return { tone: 'ok', text: `Reportable. The mean in euploid pregnancies is about 8.8% and higher in twins (10.2%), so ${r1(f)}% needs no repeat.` };
}

export interface CarrierIn { freqA: number; freqB: number; detectA: number; detectB: number; aCarrier: boolean | null; bCarrier: boolean | null; xLinked: boolean }
export interface CarrierOut { resA: number; resB: number; affected: number; text: string }
/** Residual risk = carrier frequency x (1 - detection rate); the affected-child risk follows from the pair. */
export function carrierRisk(i: CarrierIn): CarrierOut {
  const fa = clamp(i.freqA, 1e-6, 1), fb = clamp(i.freqB, 1e-6, 1);
  const da = clamp(i.detectA, 0, 0.9999), db = clamp(i.detectB, 0, 0.9999);
  const resA = i.aCarrier === true ? 1 : i.aCarrier === false ? fa * (1 - da) : fa;
  const resB = i.bCarrier === true ? 1 : i.bCarrier === false ? fb * (1 - db) : fb;
  if (i.xLinked) {
    return {
      resA, resB, affected: resA * 0.25,
      text: i.aCarrier === true
        ? 'A carrier mother passes the variant to half her children: half of sons are affected and half of daughters are carriers, so one pregnancy in four is an affected boy. The father is irrelevant for an X-linked recessive condition.'
        : 'For an X-linked condition only the mother\'s status counts; her residual risk after a negative test is the carrier frequency times one minus the detection rate.',
    };
  }
  const text = i.aCarrier === true && i.bCarrier === true
    ? 'Both partners carry: one pregnancy in four is affected, one in two a carrier, one in four neither. Offer genetic counseling and prenatal diagnosis by chorionic villus sampling or amniocentesis, with preimplantation genetic testing or donor gametes as alternatives for a future pregnancy.'
    : i.aCarrier === true && i.bCarrier === false
      ? 'One carrier and one partner who screened negative. A negative screen lowers the risk but never removes it: the residual risk is the carrier frequency times one minus the detection rate.'
      : 'Before any result, the risk of an affected child is the product of the two carrier frequencies and one quarter.';
  return { resA, resB, affected: resA * resB * 0.25, text };
}

export const CARRIER_CONDS: { id: string; name: string; freq: number; detect: number; group: string; pheno: string; xLinked: boolean }[] = [
  { id: 'cf', name: 'Cystic fibrosis (CFTR)', freq: 1 / 28, detect: 0.9, group: 'White, non-Hispanic', pheno: 'Lung disease, pancreatic insufficiency and male infertility. Carrier frequency is 1 in 105 in African American and 1 in 261 in Asian populations, and a panel of common variants detects less in those groups.', xLinked: false },
  { id: 'sma', name: 'Spinal muscular atrophy (SMN1)', freq: 1 / 60, detect: 0.95, group: 'US panethnic', pheno: 'Anterior horn cell loss; the severe infantile form was uniformly fatal before gene-directed treatment. Dosage testing misses silent carriers who have two copies on one chromosome.', xLinked: false },
  { id: 'hbb', name: 'Sickle cell disease (HBB)', freq: 1 / 13, detect: 0.99, group: 'African American', pheno: 'Vaso-occlusive crises, stroke and acute chest syndrome. About 1 in 20 in Hispanic and 1 in 66 in the general US population. Screen with a complete blood count and hemoglobin electrophoresis, not a variant panel alone.', xLinked: false },
  { id: 'hexa', name: 'Tay-Sachs disease (HEXA)', freq: 1 / 30, detect: 0.98, group: 'Ashkenazi Jewish', pheno: 'Progressive neurodegeneration from about 6 months and death in early childhood. About 1 in 300 in the general population; enzyme testing is added where ancestry is mixed.', xLinked: false },
  { id: 'fmr1', name: 'Fragile X (FMR1 premutation)', freq: 1 / 250, detect: 0.99, group: 'US panethnic', pheno: 'The commonest inherited intellectual disability, X-linked. Premutation carriers also risk primary ovarian insufficiency and, later in life, tremor-ataxia syndrome.', xLinked: true },
];

export interface ScreenOpt { id: string; name: string; window: string; detect: string; open: boolean; note: string }
export function screenOptions(gaDays: number, wantsCertainty: boolean): ScreenOpt[] {
  const w = clamp(gaDays, 28, 300) / 7;
  const o: ScreenOpt[] = [
    { id: 'cfdna', name: 'Cell-free DNA', window: '10+0 onward', detect: 'Trisomy 21: detection 98.8%, false positives 0.04%', open: w >= 10, note: 'A screen, never a diagnosis. It says nothing about open neural tube defects or structural anomalies.' },
    { id: 'combined', name: 'First-trimester combined test (NT, PAPP-A, free beta-hCG)', window: '11+0 to 13+6, crown-rump length 45 to 84 mm', detect: '82 to 87% for trisomy 21 at about 5% screen positive', open: w >= 11 && w < 14, note: 'Still useful where cfDNA is unavailable, and the nuchal translucency itself points to heart defects and syndromes that no cfDNA test covers.' },
    { id: 'quad', name: 'Quad screen (AFP, hCG, estriol, inhibin A)', window: '15+0 to 22+6', detect: '81% for trisomy 21', open: w >= 15 && w < 23, note: 'The only serum screen that also detects open neural tube defects.' },
    { id: 'afp', name: 'Maternal serum AFP alone', window: '15+0 to 22+6', detect: 'Most open spina bifida and nearly all anencephaly', open: w >= 15 && w < 23, note: 'Worth adding after a negative cfDNA result unless the anatomy scan is relied on for neural tube defects.' },
    { id: 'nt', name: 'Nuchal translucency, then the anatomy scan', window: '11+0 to 13+6, then 18 to 22 weeks', detect: 'NT of 3.5 mm or more: 21 to 65% chromosomal, by thickness', open: w >= 11, note: 'The structural survey finds what no blood test can.' },
    { id: 'cvs', name: 'Chorionic villus sampling', window: '10 to 13 weeks', detect: 'Diagnostic: karyotype and microarray', open: w >= 10 && w < 14, note: 'Procedure-related loss 0.20% (95% CI -0.13 to 0.52) in the 2019 meta-analysis, and no significant excess against similar-risk controls. Confined placental mosaicism occurs in 1 to 2% and may need a follow-up amniocentesis.' },
    { id: 'amnio', name: 'Amniocentesis', window: '15+0 onward', detect: 'Diagnostic: karyotype, microarray, exome, infection studies', open: w >= 15, note: 'Procedure-related loss 0.30% (0.11 to 0.49) overall and 0.12% against similar-risk controls. Microarray adds a pathogenic copy number variant in about 1 in 70 structurally normal fetuses beyond karyotype.' },
  ];
  return wantsCertainty ? o.filter((x) => x.open) : o;
}

export interface NtOut { band: string; pct: number; tone: 'ok' | 'warn' | 'stop'; next: string; valid: boolean }
export function ntRead(nt: number, crl: number): NtOut {
  const n = clamp(nt, 0.5, 12);
  const valid = crl >= 45 && crl <= 84;
  if (n >= 6.5) return { band: '6.5 mm or more', pct: 64.5, tone: 'stop', next: 'Diagnostic testing with microarray, fetal echocardiography, and exome sequencing where it is available; repeat detailed anatomy at 16 and 20 weeks.', valid };
  if (n >= 5.5) return { band: '5.5 to 6.4 mm', pct: 50.5, tone: 'stop', next: 'Diagnostic testing with microarray and fetal echocardiography; consider exome sequencing if the microarray is normal.', valid };
  if (n >= 4.5) return { band: '4.5 to 5.4 mm', pct: 33.3, tone: 'stop', next: 'Diagnostic testing with microarray rather than cfDNA, because atypical findings are common at this thickness, plus fetal echocardiography.', valid };
  if (n >= 3.5) return { band: '3.5 to 4.4 mm', pct: 21.1, tone: 'stop', next: 'Offer diagnostic testing with microarray, fetal echocardiography and a detailed anatomy scan; consider Noonan syndrome testing, and look for infection and fetal anemia.', valid };
  if (n >= 3.0) return { band: '3.0 to 3.4 mm', pct: 13.5, tone: 'warn', next: 'Chromosomal aberrations were 13.5% (8.2 to 21.5) in pooled cohorts of fetuses that had invasive testing, which is an upper bound. Offer microarray, or at least cfDNA with a detailed scan and fetal echocardiography.', valid };
  return { band: 'under 3.0 mm', pct: 0, tone: 'ok', next: 'Within range. The risk stays whatever the serum or cfDNA result makes it, and a normal measurement does not replace the anatomy scan.', valid };
}

/* ───────────── 10. Drugs and exposures ───────────── */

export type Phase = 'all-or-none' | 'organogenesis' | 'fetal' | 'late';
export interface Teratogen {
  id: string; name: string; risk: string; defects: string; window: [number, number];
  action: string; alt: string; src: string[];
}
export const TERATOGENS: Teratogen[] = [
  { id: 'valproate', name: 'Valproate', risk: 'Neural tube defects 1 to 2% against a background of 0.06 to 0.07%; major malformations 9 to 11% at about 1,000 mg/day, and 6.3%, 11.3% and 25.2% by EURAP dose band (up to 650, 650 to 1,450, above 1,450 mg/day). Mean IQ at 6 years 97, against 105 to 108 for other antiseizure drugs.', defects: 'Spina bifida, cardiac, craniofacial and limb defects; autism spectrum disorder and attention deficit disorder', window: [4, 10], action: 'Change before conception, not after a positive test: the neural tube closes by 6 weeks. It is contraindicated for migraine in pregnancy and in anyone who could become pregnant without effective contraception. Never stop it abruptly in epilepsy.', alt: 'Lamotrigine (2.9%) or levetiracetam (2.8%), switched before conception with levels followed through pregnancy.', src: ['pn-vpa', 'pn-eurap'] },
  { id: 'isotretinoin', name: 'Isotretinoin', risk: 'The label calls the risk extremely high; about a quarter of exposed pregnancies in published series had a major anomaly, and IQ below 85 has been reported.', defects: 'Microtia or anotia, cleft palate, conotruncal heart defects, thymic and parathyroid aplasia, hydrocephalus, microcephaly; miscarriage and preterm birth', window: [4, 10], action: 'Stop at once. The drug clears within about a month, so a pregnancy can be planned one month after the last dose. iPLEDGE requires two contraceptive methods from one month before to one month after, with a negative test within 7 days of each prescription; the program changes took effect 15 November 2026.', alt: 'Benzoyl peroxide, azelaic acid, and oral antibiotics other than tetracyclines.', src: ['pn-isotret', 'pn-ipledge'] },
  { id: 'warfarin', name: 'Warfarin', risk: 'Embryopathy above 8% at more than 5 mg/day and under 3% at 5 mg/day or less; fetal and intracranial bleeding at any dose later in pregnancy.', defects: 'Nasal hypoplasia, stippled epiphyses, limb hypoplasia; later, intracranial hemorrhage and schizencephaly', window: [6, 9], action: 'For most indications switch to low molecular weight heparin before 6 weeks. A mechanical valve is the exception: the choice weighs valve thrombosis against embryopathy and belongs to a cardio-obstetric team.', alt: 'Low molecular weight heparin, which at about 15,000 Da does not cross the placenta at all.', src: ['pn-warf', 'pn-terato'] },
  { id: 'acei', name: 'ACE inhibitors and ARBs', risk: 'Second and third trimester exposure causes fetal renal failure; the first-trimester signal (5.9% against 3.3% in hypertensive controls) is largely confounded by the hypertension itself.', defects: 'Oligohydramnios, renal tubular dysgenesis and anuria, skull hypoplasia, limb contractures, pulmonary hypoplasia, neonatal hypotension and death', window: [14, 40], action: 'Stop when pregnancy is confirmed, which is early enough, because the damage is a second and third trimester effect. Do not frighten a patient who took one for a few weeks.', alt: 'Labetalol, nifedipine or methyldopa.', src: ['pn-terato'] },
  { id: 'methotrexate', name: 'Methotrexate', risk: 'At 30 mg/week or less after conception: miscarriage 42% against 22% in unexposed autoimmune disease, and major defects in 2.9% of live births (adjusted odds ratio 3.1, 95% CI 1 to 10).', defects: 'Skull and facial anomalies, limb defects, central nervous system anomalies, growth restriction', window: [4, 12], action: 'Contraindicated in pregnancy for non-cancer indications. Stop it and use effective contraception for 6 months after the last dose, or 3 months for a male patient. Continue folic acid.', alt: 'Hydroxychloroquine, azathioprine, sulfasalazine or certolizumab.', src: ['pn-mtx'] },
  { id: 'myco', name: 'Mycophenolate', risk: 'First-trimester loss about 45%, and structural malformations in about 20% of exposed live births.', defects: 'External ear and auditory canal atresia, cleft lip and palate, cardiac, renal and diaphragmatic defects', window: [4, 10], action: 'Switch before conception. The REMS requires two pregnancy tests 8 to 10 days apart and contraception until 6 weeks after the last dose; mycophenolate lowers hormonal contraceptive levels, so add a barrier method.', alt: 'Azathioprine or tacrolimus for transplant and lupus nephritis.', src: ['pn-myco'] },
  { id: 'topiramate', name: 'Topiramate', risk: 'Major malformations 3.9% in EURAP; oral clefts and small-for-gestational-age infants are the signature.', defects: 'Cleft lip and palate, hypospadias, fetal growth restriction', window: [5, 12], action: 'Avoid for migraine prevention and for weight loss in anyone who could become pregnant without effective contraception. For epilepsy, weigh it against seizure control rather than stopping blindly.', alt: 'Lamotrigine or levetiracetam for epilepsy; propranolol or amitriptyline for migraine.', src: ['pn-eurap'] },
  { id: 'lithium', name: 'Lithium', risk: 'Cardiac malformations 2.41 per 100 against 1.15 per 100 unexposed, adjusted risk ratio 1.65 (1.02 to 2.68). Dose drives it: 3.22 (1.47 to 7.02) above 900 mg/day and no signal at 600 mg/day or less.', defects: 'Right ventricular outflow tract lesions including Ebstein anomaly; near term, neonatal hypotonia, thyroid and renal effects', window: [4, 10], action: 'Do not stop it reflexively, because relapse of bipolar disorder in pregnancy is dangerous. Use the lowest effective dose, split the dose, check levels every 4 weeks and weekly near term, and arrange a fetal echocardiogram.', alt: 'Keep lithium where it is the drug that works; otherwise lamotrigine or an antipsychotic.', src: ['pn-lithium'] },
  { id: 'nsaid', name: 'NSAIDs after 20 weeks', risk: 'Oligohydramnios reported as early as 48 hours of treatment and reversible within 72 hours to 6 days in most cases; premature ductal constriction from about 30 weeks.', defects: 'Fetal renal impairment with low amniotic fluid; constriction or closure of the ductus arteriosus and persistent pulmonary hypertension of the newborn', window: [20, 40], action: 'Avoid from 20 weeks (FDA 2020). Between 20 and 30 weeks use the lowest dose for the shortest time and scan the fluid if treatment runs beyond 48 hours; avoid entirely from 30 weeks. Aspirin 81 mg is exempt.', alt: 'Acetaminophen. Indomethacin is still used deliberately and briefly for tocolysis before 32 weeks.', src: ['pn-nsaid'] },
  { id: 'ssri', name: 'SSRIs', risk: 'Poor neonatal adaptation (jitteriness, poor feeding) in a minority, resolving within about 2 weeks; the absolute risk of persistent pulmonary hypertension is under 1 to 2 per 1,000.', defects: 'No consistent malformation signal at the population level', window: [28, 40], action: 'Treat the illness. Untreated perinatal depression carries preterm birth, low birth weight and suicide risk, and mental health conditions were the leading cause of pregnancy-related death in 2020. Stopping abruptly markedly raises relapse.', alt: 'Keep the drug that worked, at the dose that worked, with psychotherapy.', src: ['pn-ssri'] },
  { id: 'alcohol', name: 'Alcohol', risk: 'Fetal alcohol spectrum disorders affect 1 to 5% of US school-aged children; fetal alcohol syndrome was found in 6 to 9 per 1,000 when children were examined in person.', defects: 'Short palpebral fissures, smooth philtrum, thin vermilion border, growth restriction, microcephaly, and lifelong cognitive and behavioral impairment', window: [4, 40], action: 'No amount and no trimester is known to be safe, because the brain is vulnerable the whole way through. Ask without judgement, treat dependence, and refer to treatment rather than only advising abstinence.', alt: 'None.', src: ['pn-fasd'] },
  { id: 'opioid', name: 'Opioids', risk: 'Neonatal opioid withdrawal in a substantial minority of exposed newborns. The risk of stopping treatment in opioid use disorder is relapse, overdose and fetal death.', defects: 'Neonatal withdrawal (tremor, feeding difficulty, irritability) appearing 1 to 5 days after birth', window: [28, 40], action: 'Treat opioid use disorder with buprenorphine or methadone, never with withdrawal management alone. Plan newborn observation, rooming-in and breastfeeding, which reduce the need for pharmacological treatment of the newborn.', alt: 'Buprenorphine or methadone, chosen with the patient.', src: ['pn-oud'] },
  { id: 'acetaminophen', name: 'Acetaminophen', risk: 'In sibling comparisons there was no association with autism (odds ratio 0.98, 0.93 to 1.03), attention deficit disorder (0.95, 0.86 to 1.05) or intellectual disability (0.93, 0.69 to 1.24).', defects: 'None established', window: [4, 40], action: 'It remains the analgesic and antipyretic of pregnancy. FDA began a label change on 22 September 2025 over a possible neurodevelopmental association without establishing causation; ACOG the same day called the claim unsupported and pointed to the harm of untreated fever and pain, headache being an early sign of preeclampsia.', alt: 'Use the lowest effective dose for the shortest time, as with any drug.', src: ['pn-apap', 'pn-acogapap'] },
];
export const TERATOGEN: Record<string, Teratogen> = Object.fromEntries(TERATOGENS.map((t) => [t.id, t]));

export interface ClockOut { phase: Phase; phaseText: string; overlap: boolean; advice: string }
/** Where an exposure between two gestational weeks falls against that drug's critical window. */
export function exposureClock(t: Teratogen, from: number, to: number): ClockOut {
  const a = clamp(Math.min(from, to), 0, 42);
  const b = clamp(Math.max(from, to), 0, 42);
  const overlap = b >= t.window[0] && a <= t.window[1];
  const phase: Phase = b < 4 ? 'all-or-none' : a < 11 ? 'organogenesis' : a < 20 ? 'fetal' : 'late';
  const phaseText = phase === 'all-or-none'
    ? 'Before 4 weeks the embryo is in the all-or-none period: an insult either kills it or leaves no structural trace.'
    : phase === 'organogenesis'
      ? 'Weeks 4 to 10 are organogenesis, when structural malformation is possible. Each organ has its own days: the neural tube closes by 6 weeks, the heart forms from 4 to 8, the limbs 5 to 8 and the palate 7 to 12.'
      : phase === 'fetal'
        ? 'After 10 weeks the organs are formed, so exposure causes growth restriction and functional damage, chiefly to the brain, rather than malformation.'
        : 'Late exposure acts on function: the ductus arteriosus, the fetal kidney, the newborn brain, and withdrawal after birth.';
  const advice = overlap
    ? `${t.name} was present during its critical window (${t.window[0]} to ${t.window[1]} weeks). ${t.action} Offer a detailed anatomy scan at 18 to 22 weeks, with fetal echocardiography where the expected defects are cardiac. Quote the absolute risk beside the 2 to 4% background, never the relative risk alone.`
    : `${t.name} was not taken during its critical window (${t.window[0]} to ${t.window[1]} weeks), so for this exposure the malformation risk is the background 2 to 4%. Say that plainly, then move to what still needs doing: ${t.action}`;
  return { phase, phaseText, overlap, advice };
}

export interface ImagingStudy { id: string; name: string; dose: number; band: string; note: string }
export const IMAGING: ImagingStudy[] = [
  { id: 'cxr', name: 'Chest radiograph, two views', dose: 0.01, band: '0.001 to 1 mGy', note: 'The uterus is out of the beam. Never withhold a chest film for suspected pneumonia or pulmonary embolism.' },
  { id: 'ctpa', name: 'CT pulmonary angiogram', dose: 0.3, band: '0.001 to 1 mGy', note: 'Fetal dose under 1 mGy. The trade-off is maternal breast dose: 10 to 70 mGy, against under 1.5 mGy for a ventilation-perfusion scan.' },
  { id: 'vq', name: 'Ventilation-perfusion scan', dose: 0.25, band: '0.001 to 1 mGy', note: 'A similar fetal dose with a far lower breast dose. Interrupt breastfeeding for 12 hours after the perfusion tracer.' },
  { id: 'cthead', name: 'CT head or neck', dose: 0.005, band: '0.001 to 1 mGy', note: 'Essentially no fetal exposure.' },
  { id: 'lspine', name: 'Lumbar spine radiograph', dose: 1.5, band: '1.1 to 10 mGy', note: 'The beam crosses the uterus, and the dose is still two orders of magnitude below any threshold.' },
  { id: 'ctabdo', name: 'CT abdomen', dose: 8, band: '1.1 to 10 mGy', note: 'Reasonable for trauma or appendicitis when ultrasound and MRI cannot answer the question.' },
  { id: 'ctap', name: 'CT abdomen and pelvis', dose: 25, band: '11 to 50 mGy', note: 'The highest routine study, and still under the 50 mGy level below which risk is considered negligible.' },
  { id: 'petct', name: 'PET/CT, whole body', dose: 25, band: '11 to 50 mGy', note: 'Reserve it for staging that will change treatment during the pregnancy.' },
  { id: 'mri', name: 'MRI without contrast', dose: 0, band: 'no ionizing radiation', note: 'Usable in any trimester. Gadolinium is avoided: one first-trimester cohort found an adjusted relative risk of 3.70 (1.55 to 8.85) for stillbirth or neonatal death, probably confounded by the indication for the scan.' },
  { id: 'us', name: 'Ultrasound', dose: 0, band: 'no ionizing radiation', note: 'Use the lowest output and the shortest time that answers the question; no harm is established at diagnostic outputs.' },
];
export interface DoseOut { total: number; pctOf50: number; tone: 'ok' | 'warn' | 'stop'; threshold: string; cancer: string }
/** Fetal dose against the thresholds for deterministic effects and the stochastic cancer estimate. */
export function doseRead(studies: string[], week: number): DoseOut {
  const total = r2(studies.reduce((s, id) => s + (IMAGING.find((x) => x.id === id)?.dose ?? 0), 0));
  const w = clamp(week, 1, 42);
  const threshold = w <= 4 ? 'Before 4 weeks: miscarriage or nothing at all, with a threshold above 50 to 100 mGy.'
    : w <= 10 ? 'Weeks 4 to 10: malformation and growth restriction, threshold about 200 mGy.'
      : w <= 17 ? 'Weeks 10 to 17: microcephaly and intellectual impairment, threshold above 200 mGy.'
        : 'After 18 weeks: intellectual impairment, threshold above 250 mGy.';
  const cancer = total <= 0 ? 'No ionizing radiation, so no added cancer risk.'
    : total < 5 ? 'At this dose the added childhood cancer risk is below 1 in 10,000, against a baseline near 1 in 500.'
      : total < 15 ? 'Around 10 mGy the added childhood cancer risk is about 1 in 1,700 to 1 in 4,500, depending on the model used.'
        : 'Around 50 mGy the added childhood cancer risk is about 1 in 334 to 1 in 909, still far below the benefit of a diagnosis that changes treatment.';
  return { total, pctOf50: Math.round((total / 50) * 100), tone: total < 50 ? 'ok' : total < 100 ? 'warn' : 'stop', threshold, cancer };
}

export interface SwapOut { verdict: 'keep' | 'change' | 'stop'; text: string }
export function drugSwap(id: string): SwapOut {
  const t = TERATOGEN[id];
  if (!t) return { verdict: 'keep', text: 'No entry for that drug.' };
  if (['ssri', 'acetaminophen', 'lithium', 'opioid'].includes(id)) return { verdict: 'keep', text: t.action };
  if (['nsaid', 'isotretinoin', 'methotrexate', 'alcohol'].includes(id)) return { verdict: 'stop', text: t.action };
  return { verdict: 'change', text: `${t.action} Alternative: ${t.alt}` };
}

/* ───────────── self-tests ───────────── */

const d = (s: string) => new Date(`${s}T00:00:00Z`);

export const TESTS: SelfTest[] = [
  ['EDD from a 1 January last period, 28-day cycle', daysBetween(d('2026-01-01'), eddFromLmp(d('2026-01-01'), 28)), 280, 0],
  ['a 35-day cycle moves the EDD 7 days later', daysBetween(eddFromLmp(d('2026-01-01'), 28), eddFromLmp(d('2026-01-01'), 35)), 7, 0],
  ['IVF EDD: day-5 blastocyst transfer plus 261 days', daysBetween(d('2026-03-01'), eddFromIvf(d('2026-03-01'), 5)), 261, 0],
  ['Robinson and Fleming: CRL 30 mm to days', crlToDays(30), 67.83, 0.02],
  ['INTERGROWTH: CRL 30 mm to days', crlToDaysIg(30), 68.99, 0.02],
  ['redating limit at 10 weeks is 7 days', redateLimit(70).days, 7, 0],
  ['redating limit at 8+6 is 5 days', redateLimit(62).days, 5, 0],
  ['cfDNA PPV at a prior of 1 in 350, detection 98.8%, specificity 99.96%', ppvOf(1 / 350, 0.988, 0.9996) * 100, 87.62, 0.1],
  ['cfDNA NPV at the same prior', npvOf(1 / 350, 0.988, 0.9996) * 100, 99.996, 0.01],
  ['false positives per 10,000 at 99.96% specificity', iconArray(1 / 350, 0.988, 0.9996).unaffectedPos, 4, 0],
  ['residual carrier risk: 1 in 28 at 90% detection', carrierRisk({ freqA: 1 / 28, freqB: 1 / 28, detectA: 0.9, detectB: 0.9, aCarrier: null, bCarrier: false, xLinked: false }).resB * 1000, 3.571, 0.01],
  ['affected-child risk when one parent carries and the other screens negative', carrierRisk({ freqA: 1 / 28, freqB: 1 / 28, detectA: 0.9, detectB: 0.9, aCarrier: true, bCarrier: false, xLinked: false }).affected * 10000, 8.93, 0.05],
  ['weight-gain band at 40 weeks, BMI 22: lower limit', gainTarget(22, 40, 20).lo, 25, 0.1],
  ['weight-gain band at 40 weeks, BMI 32: upper limit', gainTarget(32, 40, 20).hi, 20, 0.1],
  ['BMI from 70 kg at 165 cm', bmiOf(70, 165), 25.7, 0.05],
  ['trisomy 21 birth prevalence at 35 years, per 1,000', birthRisk(35, 't21') * 1000, 2.83, 0.01],
  ['trisomy 21 prior at 35 years and 12 weeks, as 1 in N', 1 / priorRisk(35, 12, 't21'), 261.7, 1],
  ['NT 3.8 mm carries a 21.1% chance of a chromosomal condition', ntRead(3.8, 60).pct, 21.1, 0],
  ['creatinine 1.0 mg/dL at 30 weeks is outside the pregnancy range', readLab(LAB.cr, 30, 1.0).inPreg ? 1 : 0, 0, 0],
  ['pCO2 40 mm Hg at 30 weeks is outside the pregnancy range', readLab(LAB.pco2, 30, 40).inPreg ? 1 : 0, 0, 0],
  ['CT abdomen and pelvis: fetal dose in mGy', doseRead(['ctap'], 20).total, 25, 0],
  ['heparin barely crosses the placenta', transfer({ mw: 15000, lipophilic: 10, ionized: 95, bound: 60, pgp: false }).score, 14, 6],
  ['valproate taken at 5 to 7 weeks hits its window', exposureClock(TERATOGEN.valproate, 5, 7).overlap ? 1 : 0, 1, 0],
  ['an ACE inhibitor stopped at 5 weeks misses its window', exposureClock(TERATOGEN.acei, 3, 5).overlap ? 1 : 0, 0, 0],
  ['cardiac output has risen 20% by 8 weeks', CURVES[1].at(8), 20, 0.5],
];
