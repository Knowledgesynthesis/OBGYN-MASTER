/** Hypertension in pregnancy: diagnosis engine, magnesium model, HELLP differential and
 *  the arithmetic behind the tools. Pure functions, no React. Values are checked in
 *  obgyn-work/verified-ht.md. */
import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/* ───────── small formulas ───────── */

/** Mean arterial pressure: diastolic + pulse pressure / 3. */
export function map(sbp: number, dbp: number) {
  if (!(sbp > 0) || !(dbp > 0) || sbp <= dbp) return r1(Math.max(dbp, 0));
  return r1(dbp + (sbp - dbp) / 3);
}

/** Urine protein/creatinine ratio in mg/mg (US) and mg/mmol (UK) from a spot sample. */
export function proteinRatio(proteinMgDl: number, creatMgDl: number) {
  if (!(creatMgDl > 0)) return { mgMg: 0, mgMmol: 0 };
  const mgMg = proteinMgDl / creatMgDl;
  return { mgMg: r2(mgMg), mgMmol: Math.round(mgMg * 113.1) };
}

/** Magnesium sulfate heptahydrate: 1 g = 98.6 mg elemental Mg = 4.06 mmol = 8.12 mEq. */
export function magnesiumUnits(grams: number) {
  const g = clamp(grams, 0, 40);
  return { mmol: r1(g * 4.06), mEq: r1(g * 8.12), elementalMg: Math.round(g * 98.6) };
}

/** Number needed to treat from two event rates given as proportions. */
export function nnt(control: number, treated: number) {
  const d = control - treated;
  if (!(d > 0)) return Infinity;
  return Math.ceil(1 / d);
}

/** Mississippi class from the platelet nadir and the enzymes. 0 = criteria not met. */
export function mississippiClass(platelets: number, astAlt: number, ldh: number): 0 | 1 | 2 | 3 {
  if (!(ldh >= 600)) return 0;
  if (platelets <= 50 && astAlt >= 70) return 1;
  if (platelets > 50 && platelets <= 100 && astAlt >= 70) return 2;
  if (platelets > 100 && platelets <= 150 && astAlt >= 40) return 3;
  return 0;
}

/** Tennessee criteria for complete HELLP: all three. */
export function tennesseeHellp(platelets: number, ast: number, ldh: number) {
  const items = [
    { label: 'Platelets 100 x10\u2079/L or less', ok: platelets <= 100, value: `${platelets} x10\u2079/L` },
    { label: 'AST 70 IU/L or more', ok: ast >= 70, value: `${ast} IU/L` },
    { label: 'LDH 600 IU/L or more', ok: ldh >= 600, value: `${ldh} IU/L` },
  ];
  return { complete: items.every((i) => i.ok), items, met: items.filter((i) => i.ok).length };
}

/* ───────── the diagnosis engine ───────── */

export type ProteinTest = 'none' | 'dip1' | 'dip2' | 'ratio' | 'collection';
export interface HtnInput {
  weeks: number;              // completed weeks of gestation, 4 to 44 (postpartum = 44)
  postpartum: boolean;
  sbp: number; dbp: number;   // the higher pair
  readings: 1 | 2;            // one reading, or two at the interval below
  hoursApart: number;         // hours between the two readings
  knownBefore20: boolean;     // hypertension documented before 20 weeks or pre-pregnancy
  onDrugBefore20: boolean;    // already on an antihypertensive before 20 weeks
  protein: ProteinTest;
  pcr: number;                // mg/mg, used when protein = 'ratio'
  collection: number;         // mg per 24 h, used when protein = 'collection'
  platelets: number;          // x10^9/L
  creatinine: number;         // mg/dL
  astUln: number;             // multiples of the upper limit of normal
  ldh: number;                // IU/L
  headache: boolean;          // new, unresponsive to acetaminophen, not otherwise explained
  visual: boolean;
  ruq: boolean;
  pulmonaryEdema: boolean;
  seizure: boolean;
  homeNormal: boolean;        // normal pressures at home or on ambulatory monitoring
}

export const DEFAULT_INPUT: HtnInput = {
  weeks: 34, postpartum: false, sbp: 162, dbp: 104, readings: 2, hoursApart: 5,
  knownBefore20: false, onDrugBefore20: false, protein: 'ratio', pcr: 0.6, collection: 400,
  platelets: 118, creatinine: 0.8, astUln: 1.2, ldh: 320,
  headache: true, visual: false, ruq: false, pulmonaryEdema: false, seizure: false, homeNormal: false,
};

export interface Criterion { label: string; detail: string }
export interface Verdict {
  dx: string;
  tone: 'ok' | 'info' | 'warn' | 'stop';
  hypertension: 'none' | 'range' | 'severe';
  fired: Criterion[];
  severe: Criterion[];
  proteinuria: boolean;
  proteinText: string;
  isshp: string;
  delivery: string;
  next: string[];
  magnesium: boolean;
}

function proteinVerdict(i: HtnInput) {
  switch (i.protein) {
    case 'collection': return { pos: i.collection >= 300, text: `${Math.round(i.collection)} mg per 24 h (300 mg or more counts)` };
    case 'ratio': return { pos: i.pcr >= 0.3, text: `protein/creatinine ${r2(i.pcr)} mg/mg (0.3 or more counts)` };
    case 'dip2': return { pos: true, text: 'dipstick 2+, which counts only when no quantitative test is available' };
    case 'dip1': return { pos: false, text: 'dipstick 1+ does not count: quantify it' };
    default: return { pos: false, text: 'no protein measured' };
  }
}

/** ACOG Practice Bulletin 222 logic, with the ISSHP reading beside it. */
export function diagnose(input: HtnInput): Verdict {
  const i = { ...input, weeks: clamp(input.weeks, 4, 44), sbp: clamp(input.sbp, 70, 240), dbp: clamp(input.dbp, 40, 160) };
  const severeRange = i.sbp >= 160 || i.dbp >= 110;
  const range = i.sbp >= 140 || i.dbp >= 90;
  const confirmed = severeRange ? true : i.readings === 2 && i.hoursApart >= 4;
  const hypertension: Verdict['hypertension'] = !range ? 'none' : severeRange ? 'severe' : confirmed ? 'range' : 'none';
  const prot = proteinVerdict(i);

  const severe: Criterion[] = [];
  if (severeRange) severe.push({ label: 'Severe-range pressure', detail: `${i.sbp}/${i.dbp} mm Hg: 160 or more systolic, or 110 or more diastolic` });
  if (i.platelets < 100) severe.push({ label: 'Thrombocytopenia', detail: `platelets ${Math.round(i.platelets)} x10\u2079/L, under 100` });
  if (i.creatinine > 1.1) severe.push({ label: 'Renal insufficiency', detail: `creatinine ${r2(i.creatinine)} mg/dL, over 1.1 (or doubled from baseline)` });
  if (i.astUln > 2) severe.push({ label: 'Impaired liver function', detail: `transaminases ${r1(i.astUln)} times the upper limit of normal, over twice` });
  if (i.pulmonaryEdema) severe.push({ label: 'Pulmonary edema', detail: 'hypoxia with crackles or a wet chest film' });
  if (i.headache) severe.push({ label: 'New headache', detail: 'unresponsive to acetaminophen and not explained by another diagnosis' });
  if (i.visual) severe.push({ label: 'Visual symptoms', detail: 'scotomata, blurring or cortical blindness' });
  if (i.ruq) severe.push({ label: 'Right upper quadrant or epigastric pain', detail: 'persistent and not relieved by analgesics' });

  const fired: Criterion[] = [];
  if (hypertension !== 'none') {
    fired.push({ label: 'Hypertension', detail: severeRange ? `${i.sbp}/${i.dbp} mm Hg, severe range, so it is confirmed after 15 minutes rather than 4 hours` : `${i.sbp}/${i.dbp} mm Hg on two readings ${i.hoursApart} h apart` });
  }
  if (prot.pos) fired.push({ label: 'Proteinuria', detail: prot.text });

  const hellp = tennesseeHellp(i.platelets, Math.round(i.astUln * 35), i.ldh).complete || (i.platelets < 100 && i.astUln > 2 && i.ldh >= 600);
  const late = i.postpartum || i.weeks >= 44;
  const after20 = i.weeks >= 20 || late;

  let dx = 'No hypertensive disorder';
  let tone: Verdict['tone'] = 'ok';
  let delivery = 'No hypertensive indication for delivery.';
  const next: string[] = [];
  let magnesium = false;

  if (hypertension === 'none') {
    if (range && !confirmed && !severeRange) {
      dx = 'Hypertension not yet confirmed';
      tone = 'info';
      next.push('Repeat the pressure at least 4 hours later with the correct cuff: the bladder should wrap at least 80% of the arm, sitting, after 10 minutes of rest.');
      next.push('One reading of 140/90 or more is not a diagnosis unless it is in the severe range.');
    } else {
      next.push(`${i.sbp}/${i.dbp} mm Hg is below 140/90, so no hypertensive disorder is diagnosed whatever the symptoms or labs show.`);
      if (severe.length) next.push('Symptoms or labs are abnormal without hypertension: work up the other causes (migraine, gastritis, gallstones, immune thrombocytopenia, thrombotic microangiopathy, acute fatty liver), do not label it preeclampsia.');
      if (i.seizure) next.push('A seizure without hypertension or proteinuria is not eclampsia by default: image the head and check sodium, glucose and drugs, although eclampsia can occur with normal pressures.');
    }
    return { dx, tone, hypertension, fired, severe, proteinuria: prot.pos, proteinText: prot.text, isshp: 'Same answer: no hypertension, no hypertensive disorder of pregnancy.', delivery, next, magnesium };
  }

  const chronicBase = i.knownBefore20 || i.onDrugBefore20;
  const organ = severe.filter((s) => s.label !== 'Severe-range pressure').length > 0;

  if (i.seizure) {
    dx = 'Eclampsia';
    tone = 'stop';
    magnesium = true;
    delivery = 'Deliver after the mother is stable, at any gestational age. Eclampsia itself is not an indication for cesarean.';
    next.push('Left lateral, protect the airway, give oxygen, do not force anything into the mouth. Most seizures stop on their own within a minute or two.');
    next.push('Magnesium sulfate 4 to 6 g IV over 20 to 30 minutes, then 1 to 2 g/h for 24 hours after the last seizure; 2 to 4 g again for a recurrent seizure.');
    next.push('Treat severe-range pressure within 30 to 60 minutes; expect transient fetal bradycardia during and after the seizure, which usually recovers once the mother does.');
    next.push('Image the head only if the seizure is focal, refractory to magnesium, or starts more than 48 to 72 hours after delivery.');
  } else if (chronicBase && (organ || prot.pos)) {
    dx = organ ? 'Chronic hypertension with superimposed preeclampsia, with severe features' : 'Chronic hypertension with superimposed preeclampsia';
    tone = organ ? 'stop' : 'warn';
  } else if (chronicBase) {
    dx = severeRange ? 'Chronic hypertension, severe range' : 'Chronic hypertension';
    tone = severeRange ? 'warn' : 'info';
  } else if (!after20) {
    dx = 'Hypertension before 20 weeks: chronic hypertension until proved otherwise';
    tone = 'info';
    next.push('Hypertension this early is chronic, not gestational, even on a first reading in pregnancy. Preeclampsia before 20 weeks points to molar pregnancy or antiphospholipid syndrome.');
  } else if (prot.pos || organ) {
    dx = organ ? 'Preeclampsia with severe features' : 'Preeclampsia without severe features';
    tone = organ ? 'stop' : 'warn';
  } else {
    dx = severeRange ? 'Gestational hypertension, severe range (treat as preeclampsia with severe features)' : 'Gestational hypertension';
    tone = severeRange ? 'stop' : 'warn';
  }

  if (hellp && !i.seizure) dx += ' and HELLP syndrome';

  const severeDisease = tone === 'stop' || dx.includes('severe') || dx.includes('HELLP');

  if (!i.seizure) {
    if (dx.startsWith('Chronic hypertension') && !dx.includes('superimposed')) {
      delivery = 'Chronic hypertension alone: 38+0 to 39+6 without medication, 37+0 to 39+6 on medication.';
    } else if (severeDisease) {
      delivery = i.weeks >= 34
        ? `At ${i.weeks} weeks deliver after stabilisation: 34+0 is the threshold.`
        : `At ${i.weeks} weeks expectant management is possible only with stable mother and fetus, in hospital, with steroids; deliver for any item on the stop list.`;
      magnesium = true;
    } else if (late) {
      delivery = 'Already delivered: the question is pressure control and follow-up, not timing.';
    } else {
      delivery = i.weeks >= 37
        ? `At ${i.weeks} weeks deliver now: expectant management past 37+0 adds maternal risk without newborn benefit (HYPITAT).`
        : `Deliver at 37+0; until then surveillance, as immediate delivery at 34 to 37 weeks raises newborn respiratory morbidity (HYPITAT-II, PHOENIX).`;
    }
  }

  if (severeRange) next.unshift('Severe range persisting 15 minutes: give labetalol, hydralazine or oral immediate-release nifedipine within 30 to 60 minutes.');
  if (magnesium && !i.seizure) next.push('Magnesium sulfate for seizure prophylaxis: 4 to 6 g IV over 20 to 30 minutes, then 1 to 2 g/h, through delivery and for 24 hours after.');
  if (!severeDisease && !late && !dx.startsWith('Chronic')) {
    next.push('Surveillance without severe features: pressure and symptoms at least weekly with one clinic visit, platelets, creatinine and transaminases weekly, growth scan every 3 to 4 weeks, fluid at least weekly, antenatal testing once or twice a week.');
  }
  if (dx.startsWith('Chronic hypertension') && !dx.includes('superimposed')) {
    next.push('Treat to below 140/90 with labetalol or extended-release nifedipine (CHAP), avoid ACE inhibitors and angiotensin receptor blockers, and start aspirin 81 mg daily.');
  }
  if (i.homeNormal && !organ && !prot.pos) next.push('Normal pressures outside the office suggest white-coat hypertension: confirm with ambulatory or home readings before labelling and treating it, as about a quarter never become truly hypertensive.');
  if (hellp) next.push('HELLP: platelets fall about 40% a day while it is worsening and reach their nadir about 23 hours after delivery. Steroids raise the platelet count without changing maternal or perinatal outcome.');
  if (late) next.push('Postpartum: pressure peaks on days 3 to 6, so check at 72 hours and again at 7 to 10 days, treat at 150/100 or more, and use a drug compatible with breastfeeding.');

  const isshpParts: string[] = [];
  if (i.platelets < 150) isshpParts.push(`platelets ${Math.round(i.platelets)} (ISSHP counts under 150, ACOG under 100)`);
  if (i.creatinine >= 1.0 && i.creatinine <= 1.1) isshpParts.push(`creatinine ${r2(i.creatinine)} mg/dL (ISSHP counts 90 umol/L, about 1.0 mg/dL; ACOG over 1.1)`);
  if (i.astUln > 1 && i.astUln <= 2) isshpParts.push('transaminases above normal but not twice normal (ISSHP counts over 40 IU/L, ACOG twice the upper limit)');
  const isshp = dx === 'Gestational hypertension' && isshpParts.length
    ? `ISSHP would already call this preeclampsia: ${isshpParts.join('; ')}. ISSHP also counts uteroplacental dysfunction, which includes growth restriction, abnormal umbilical artery Doppler and an angiogenic imbalance.`
    : isshpParts.length
      ? `Same diagnosis, lower thresholds: ${isshpParts.join('; ')}.`
      : 'ISSHP reaches the same diagnosis here. It does not split preeclampsia into severe and non-severe, because the disease can deteriorate abruptly.';

  return { dx, tone, hypertension, fired, severe, proteinuria: prot.pos, proteinText: prot.text, isshp, delivery, next, magnesium };
}

/* ───────── severe-range pressure drill ───────── */

export type DrugKey = 'labetalol' | 'hydralazine' | 'nifedipine' | 'none';
export interface DrugInfo {
  key: DrugKey; name: string; route: string; first: string; repeat: string; max: string;
  onsetMin: number; dropSbp: number; avoid: string;
}
export const DRUGS: DrugInfo[] = [
  { key: 'labetalol', name: 'Labetalol', route: 'IV', first: '10 to 20 mg IV', repeat: '20, then 40, then 80 mg every 10 to 30 minutes', max: '300 mg cumulative, or 1 to 2 mg/min by infusion', onsetMin: 10, dropSbp: 22, avoid: 'asthma, preexisting myocardial disease, decompensated heart failure, heart block or bradycardia' },
  { key: 'hydralazine', name: 'Hydralazine', route: 'IV or IM', first: '5 mg IV or IM', repeat: '5 to 10 mg every 20 to 40 minutes', max: '20 mg cumulative, or 0.5 to 10 mg/h by infusion', onsetMin: 20, dropSbp: 26, avoid: 'maternal tachycardia and a bigger fall in pressure; NICE allows up to 500 mL of crystalloid with the first dose' },
  { key: 'nifedipine', name: 'Nifedipine, immediate release', route: 'oral', first: '10 mg by mouth', repeat: '20 mg at 20 minutes, then 20 mg at 20 minutes, then 10 to 20 mg every 2 to 6 hours', max: '180 mg a day', onsetMin: 20, dropSbp: 24, avoid: 'nothing specific with magnesium: combined use did not raise serious magnesium effects, but watch for tachycardia and flushing' },
];

export interface Dose { minute: number; drug: DrugKey }
/** Deterministic pressure trace: a seeded wobble on a decaying response to each dose given. */
export function bpTrace(seed: number, startSbp: number, startDbp: number, doses: Dose[], minutes = 90) {
  const rnd = mulberry(seed);
  const wob: number[] = [];
  for (let m = 0; m <= minutes; m++) wob.push((rnd() - 0.5) * 7);
  const pts: { t: number; sbp: number; dbp: number }[] = [];
  for (let t = 0; t <= minutes; t++) {
    let fall = 0;
    for (const d of doses) {
      const info = DRUGS.find((x) => x.key === d.drug);
      if (!info || t < d.minute) continue;
      const since = t - d.minute;
      const rise = 1 - Math.exp(-since / Math.max(4, info.onsetMin / 2));
      const decay = Math.exp(-Math.max(0, since - info.onsetMin * 3) / 90);
      fall += info.dropSbp * rise * decay;
    }
    const sbp = clamp(startSbp - fall + wob[t], 85, 240);
    const dbp = clamp(startDbp - fall * 0.62 + wob[t] * 0.6, 45, 150);
    pts.push({ t, sbp: Math.round(sbp), dbp: Math.round(dbp) });
  }
  return pts;
}

/** Scores a drill attempt: was the first dose inside 60 minutes of a 15-minute confirmed severe reading? */
export function drillScore(doses: Dose[], contraindication: DrugKey | null) {
  const first = doses[0];
  const wrongDrug = contraindication && doses.some((d) => d.drug === contraindication);
  const lateDose = !first || first.minute > 60;
  return {
    inWindow: !!first && first.minute <= 60,
    first: first ? first.minute : null,
    wrongDrug: !!wrongDrug,
    comment: wrongDrug
      ? 'Right timing, wrong drug: that agent is contraindicated in this patient.'
      : lateDose
        ? 'Too slow. A severe-range pressure that persists 15 minutes is treated within 30 to 60 minutes.'
        : 'Treated inside the window.',
  };
}

/* ───────── magnesium model ───────── */

export interface MagPlan { weight: number; creatinine: number; loadG: number; maintG: number; imRoute: boolean; urineLow: boolean }
export interface MagPoint { t: number; level: number }

/** Clearance in L/h, scaled from creatinine. Schematic, anchored on the label's levels. */
export function magClearance(creatinine: number) {
  return clamp(4.5 * (0.8 / clamp(creatinine, 0.3, 6)), 0.8, 6.5);
}
export function magVolume(weight: number) {
  return clamp(weight, 35, 200) * 0.25;
}
/** Steady-state serum magnesium (mg/dL) for a maintenance rate in g/h, baseline 1.9 mg/dL. */
export function magSteadyState(maintG: number, weight: number, creatinine: number) {
  const cl = magClearance(creatinine);
  const rate = clamp(maintG, 0, 4) * 98.6; // mg of elemental magnesium an hour
  void weight;
  return r1(1.9 + rate / cl / 10);
}
/** Level against time for a load then an infusion. One compartment, deterministic. */
export function magCurve(plan: MagPlan, hours = 26): MagPoint[] {
  const v = magVolume(plan.weight);
  const cl = magClearance(plan.creatinine);
  const k = cl / v;
  const css = magSteadyState(plan.maintG, plan.weight, plan.creatinine) - 1.9;
  const bolus = (clamp(plan.loadG, 0, 20) * 98.6) / v / 10; // mg/dL added by the load
  const out: MagPoint[] = [];
  for (let i = 0; i <= hours * 4; i++) {
    const t = i / 4;
    const loadPart = plan.imRoute
      ? bolus * 0.8 * (1 - Math.exp(-t / 0.6)) * Math.exp(-k * Math.max(0, t - 1))
      : bolus * Math.min(1, t / 0.4) * Math.exp(-k * Math.max(0, t - 0.4));
    const infusionPart = css * (1 - Math.exp(-k * t));
    out.push({ t, level: r1(1.9 + loadPart + infusionPart) });
  }
  return out;
}
export interface MagBand { from: number; to: number; label: string; hue: number }
export const MAG_BANDS: MagBand[] = [
  { from: 1.5, to: 4.8, label: 'Below the quoted anticonvulsant range', hue: 210 },
  { from: 4.8, to: 9.6, label: 'Quoted therapeutic range 4.8 to 9.6 mg/dL', hue: 150 },
  { from: 9.6, to: 12, label: 'Reflexes lost from about 9 mg/dL: stop and recheck', hue: 40 },
  { from: 12, to: 30, label: 'Respiratory depression from 12 mg/dL', hue: 10 },
];
export function magAdvice(plan: MagPlan) {
  const css = magSteadyState(plan.maintG, plan.weight, plan.creatinine);
  const renal = plan.creatinine >= 1.0 || plan.urineLow;
  const notes: string[] = [];
  if (renal) notes.push(`Creatinine ${r2(plan.creatinine)} mg/dL${plan.urineLow ? ' with urine under 30 mL/h for more than 4 hours' : ''}: give the load, then 1 g/h only, and check a level every 4 hours.`);
  if (plan.creatinine > 2.5) notes.push('Severe renal insufficiency: the label caps the total at 20 g in 48 hours.');
  if (css >= 9.6) notes.push('Projected level above 9.6 mg/dL (8 mEq/L): the bulletin says stop the infusion and recheck every 2 hours.');
  else if (css >= 8.5) notes.push('Projected level close to the toxic range: reduce the rate and check a level.');
  if (plan.imRoute) notes.push('Intramuscular: 10 g to start, 5 g in each buttock, then 5 g every 4 hours. Onset about an hour, lasting 3 to 4 hours; painful but it needs no pump.');
  notes.push('Monitor the patellar reflex, respiratory rate and urine output hourly. Reflexes go first, which is why they are checked rather than levels in most units.');
  notes.push('Antidote: calcium gluconate IV, 10 to 20 mL of a 5% solution per the label (most US units stock 10 mL of 10%, 1 g), with ventilation if breathing is depressed.');
  return { css, renal, notes };
}

/* ───────── HELLP look-alikes ───────── */

export interface TmaLabs {
  platelets: number; ldh: number; astUln: number; creatinine: number;
  glucose: number; ammonia: number; adamts13: number; inr: number;
  hypertension: boolean; postpartumDays: number;
}
export const DEFAULT_TMA: TmaLabs = {
  platelets: 62, ldh: 900, astUln: 4, creatinine: 0.9, glucose: 92, ammonia: 30,
  adamts13: 60, inr: 1.0, hypertension: true, postpartumDays: 0,
};
export interface RankItem { name: string; score: number; why: string[]; action: string }

/** Ranks the pregnancy thrombotic microangiopathies by the features entered. */
export function rankTma(l: TmaLabs): RankItem[] {
  const out: RankItem[] = [];
  const hellpWhy: string[] = [];
  let hellp = 0;
  if (l.platelets <= 100) { hellp += 2; hellpWhy.push('platelets 100 or less, a Tennessee criterion'); }
  if (l.astUln > 2) { hellp += 2; hellpWhy.push('transaminases over twice normal'); }
  if (l.ldh >= 600) { hellp += 2; hellpWhy.push('LDH 600 IU/L or more'); }
  if (l.hypertension) { hellp += 2; hellpWhy.push('hypertension present'); }
  if (l.creatinine <= 1.1) { hellp += 1; hellpWhy.push('creatinine still near normal, as in most HELLP'); }
  if (l.platelets < 30) { hellp -= 2; hellpWhy.push('platelets under 30 are lower than most HELLP'); }
  if (l.adamts13 < 10) hellp -= 3;
  out.push({ name: 'HELLP syndrome', score: hellp, why: hellpWhy, action: 'Deliver at 34 weeks or more after stabilisation, magnesium, pressure control; expect the platelet nadir about 23 hours after birth.' });

  const ttpWhy: string[] = [];
  let ttp = 0;
  if (l.adamts13 < 10) { ttp += 6; ttpWhy.push('ADAMTS13 activity under 10%, which is the diagnosis'); }
  else if (l.adamts13 < 40) { ttp += 2; ttpWhy.push('ADAMTS13 activity low but not under 10%'); }
  else { ttp -= 3; ttpWhy.push('ADAMTS13 activity 40% or more effectively excludes acquired TTP'); }
  if (l.platelets < 30) { ttp += 3; ttpWhy.push('platelets under 30: 96% of acquired TTP is below 30, 45% below 10'); }
  if (l.ldh >= 1000) { ttp += 1; ttpWhy.push('LDH very high from haemolysis'); }
  if (l.astUln > 4) { ttp -= 1; ttpWhy.push('marked transaminase rise fits liver disease better'); }
  if (l.creatinine > 2) { ttp -= 1; ttpWhy.push('severe kidney injury argues against TTP'); }
  out.push({ name: 'Acquired TTP', score: ttp, why: ttpWhy, action: 'Plasma exchange and corticosteroids at once, before the ADAMTS13 result; rituximab once it is confirmed. Delivery does not treat it.' });

  const hus: string[] = [];
  let chus = 0;
  if (l.creatinine > 2) { chus += 4; hus.push('progressive severe kidney injury, the hallmark'); }
  else if (l.creatinine > 1.4) { chus += 2; hus.push('kidney injury out of proportion to the liver'); }
  if (l.postpartumDays >= 2) { chus += 3; hus.push(`day ${l.postpartumDays} after birth: suspect complement-mediated disease when kidney injury persists beyond 48 to 72 hours`); }
  if (l.adamts13 >= 40) chus += 1;
  if (l.astUln > 3) { chus -= 1; hus.push('a liver that is this abnormal fits HELLP better'); }
  out.push({ name: 'Complement-mediated TMA (atypical HUS)', score: chus, why: hus, action: 'Nephrology and haematology now; eculizumab is used once TTP is excluded and the kidney injury does not recover after delivery.' });

  const aflpWhy: string[] = [];
  let aflp = 0;
  if (l.glucose < 72) { aflp += 4; aflpWhy.push(`glucose ${Math.round(l.glucose)} mg/dL, under 72: a Swansea criterion and almost never HELLP`); }
  if (l.ammonia > 47) { aflp += 3; aflpWhy.push('ammonia over 47 umol/L'); }
  if (l.inr > 1.4) { aflp += 3; aflpWhy.push('coagulopathy without massive bleeding, from liver failure'); }
  if (l.creatinine > 1.7) { aflp += 2; aflpWhy.push('creatinine over 1.7 mg/dL'); }
  if (!l.hypertension) { aflp += 1; aflpWhy.push('hypertension and proteinuria are often absent'); }
  out.push({ name: 'Acute fatty liver of pregnancy', score: aflp, why: aflpWhy, action: 'Deliver, support glucose and clotting, and count the Swansea criteria: 6 or more of 14 with no other explanation.' });

  const itp: string[] = [];
  let low = 0;
  if (l.platelets < 100 && l.ldh < 600 && l.astUln <= 1.5 && !l.hypertension) { low += 4; itp.push('isolated thrombocytopenia with normal liver, LDH and pressure'); }
  if (l.platelets >= 70 && l.platelets < 150 && l.ldh < 600) { low += 1; itp.push('mild thrombocytopenia alone is usually gestational'); }
  out.push({ name: 'Gestational thrombocytopenia or immune thrombocytopenia', score: low, why: itp, action: 'No hypertension, no haemolysis and a normal liver: no magnesium, no delivery for this alone; haematology if platelets are under 50 or bleeding.' });

  return out.sort((a, b) => b.score - a.score);
}

/* ───────── prevention, CHAP, postpartum, spiral artery ───────── */

export interface RiskFactor { id: string; label: string; tier: 'high' | 'moderate' }
export const ASPIRIN_RISK: RiskFactor[] = [
  { id: 'prior', label: 'Preeclampsia in a previous pregnancy', tier: 'high' },
  { id: 'multi', label: 'Twins or higher order', tier: 'high' },
  { id: 'chtn', label: 'Chronic hypertension', tier: 'high' },
  { id: 'dm', label: 'Type 1 or type 2 diabetes before pregnancy', tier: 'high' },
  { id: 'renal', label: 'Kidney disease', tier: 'high' },
  { id: 'auto', label: 'Lupus or antiphospholipid syndrome', tier: 'high' },
  { id: 'nullip', label: 'First pregnancy', tier: 'moderate' },
  { id: 'bmi', label: 'Body mass index over 30', tier: 'moderate' },
  { id: 'family', label: 'Mother or sister had preeclampsia', tier: 'moderate' },
  { id: 'age', label: 'Age 35 or older', tier: 'moderate' },
  { id: 'social', label: 'Black race or lower income, as markers of social risk', tier: 'moderate' },
  { id: 'history', label: 'Previous low birth weight, small for gestational age or other adverse outcome, or an interval over 10 years', tier: 'moderate' },
  { id: 'ivf', label: 'In vitro conception', tier: 'moderate' },
];
export function aspirinVerdict(selected: string[], weeks: number) {
  const high = selected.filter((id) => ASPIRIN_RISK.find((r) => r.id === id)?.tier === 'high');
  const mod = selected.filter((id) => ASPIRIN_RISK.find((r) => r.id === id)?.tier === 'moderate');
  const give = high.length >= 1 || mod.length >= 2;
  const w = clamp(weeks, 4, 42);
  const timing = w < 12
    ? `Start at 12 weeks: ${12 - w} week${12 - w === 1 ? '' : 's'} from now.`
    : w <= 16 ? 'Start today: inside the best window, before 16 weeks.'
      : w <= 28 ? 'Start today. Later than ideal but still recommended up to 28 weeks.'
        : 'Past 28 weeks there is no evidence of benefit from starting now.';
  return {
    give, high: high.length, mod: mod.length,
    rule: give
      ? high.length >= 1 ? `${high.length} high-risk factor${high.length === 1 ? '' : 's'}: aspirin is recommended.` : `${mod.length} moderate-risk factors: aspirin is recommended, on weaker evidence.`
      : mod.length === 1 ? 'One moderate factor alone: it may be considered, not recommended.' : 'No factor on either list: aspirin is not indicated.',
    dose: '81 mg a day in the US (NICE says 75 to 150 mg), continued until delivery.',
    timing,
  };
}

export interface ChapCell { outcome: string; control: number; treated: number; rr: string }
export const CHAP: ChapCell[] = [
  { outcome: 'Primary composite (severe preeclampsia, indicated birth under 35 weeks, abruption, fetal or neonatal death)', control: 37.0, treated: 30.2, rr: 'adjusted risk ratio 0.82 (0.74 to 0.92)' },
  { outcome: 'Any preeclampsia', control: 31.1, treated: 24.4, rr: 'risk ratio 0.79 (0.69 to 0.89)' },
  { outcome: 'Preterm birth', control: 31.4, treated: 27.5, rr: 'risk ratio 0.87 (0.77 to 0.99)' },
  { outcome: 'Birth weight under the 10th percentile (the safety outcome)', control: 10.4, treated: 11.2, rr: 'adjusted risk ratio 1.04 (0.82 to 1.31)' },
  { outcome: 'Serious maternal complications', control: 2.8, treated: 2.1, rr: 'risk ratio 0.75 (0.45 to 1.26)' },
  { outcome: 'Severe neonatal complications', control: 2.6, treated: 2.0, rr: 'risk ratio 0.77 (0.45 to 1.30)' },
];
export function chapNnt(cell: ChapCell) {
  return nnt(cell.control / 100, cell.treated / 100);
}

export interface PpReading { day: number; sbp: number; dbp: number }
/** Postpartum pressure curve: rises to a peak on days 3 to 6, then falls; treatment flattens it. */
export function ppCurve(peak: number, treatedFromDay: number | null, days = 14) {
  const out: PpReading[] = [];
  for (let d = 0; d <= days; d++) {
    const shape = Math.exp(-Math.pow(d - 4.5, 2) / 12);
    let sbp = 126 + (peak - 126) * shape + Math.max(0, 4 - d) * 2;
    if (treatedFromDay !== null && d >= treatedFromDay) sbp -= Math.min(18, (d - treatedFromDay + 1) * 7);
    sbp = clamp(sbp, 95, 200);
    out.push({ day: d, sbp: Math.round(sbp), dbp: Math.round(clamp(sbp * 0.63 + 2, 55, 130)) });
  }
  return out;
}
export function ppAction(sbp: number, dbp: number, day: number) {
  if (sbp >= 160 || dbp >= 110) return { tone: 'stop' as const, text: 'Severe range after birth. Confirm in 15 minutes, treat within 30 to 60 minutes, and give magnesium if there are symptoms or a seizure.' };
  if (sbp >= 150 || dbp >= 100) return { tone: 'warn' as const, text: 'Start or step up an oral drug: 150/100 is the usual postpartum threshold. Labetalol, extended-release nifedipine and enalapril are all compatible with breastfeeding.' };
  if (day >= 3 && day <= 6) return { tone: 'info' as const, text: 'Days 3 to 6 are the peak, driven by the fluid shift and by nonsteroidal drugs in some patients. Keep measuring even when the number looks fine.' };
  return { tone: 'ok' as const, text: 'Below the treatment threshold. Keep the 72-hour and 7 to 10 day checks; home monitoring raises the share of patients with a recorded pressure from about half to over 90%.' };
}

export interface Spiral { depth: number; flow: number; velocity: number; mouth: number; sflt: number; plgf: number; ratio: number; sbp: number; growth: number; label: string }
/** Remodelling depth 0 (none) to 1 (full, into the inner third of the myometrium). */
export function spiral(depth: number): Spiral {
  const d = clamp(depth, 0, 1);
  const mouth = r2(0.45 + d * 2.05);               // mm at the vessel mouth
  const velocity = r1(200 - d * 190);              // cm/s entering the intervillous space
  const flow = r2(0.27 + d * 0.1);                 // mL/s per artery in the published model
  const plgf = Math.round(60 + d * 540);           // pg/mL, schematic
  const sflt = Math.round(1800 - d * 1500);
  const ratio = Math.round(sflt / Math.max(1, plgf));
  const sbp = Math.round(170 - d * 55);
  const growth = Math.round(5 + d * 45);
  const label = d < 0.25 ? 'Shallow invasion: the jet damages the villi and the placenta becomes ischemic'
    : d < 0.6 ? 'Partial remodelling: enough flow for now, often failing in the third trimester'
      : 'Full remodelling to the inner third of the myometrium: a low pressure, high volume circuit';
  return { depth: d, flow, velocity, mouth, sflt, plgf, ratio, sbp, growth, label };
}
export function ratioVerdict(ratio: number) {
  if (ratio >= 40) return { tone: 'stop' as const, text: 'Ratio 40 or more in a hospitalised patient at 23 to 35 weeks: 65% developed severe features within 2 weeks in PRAECIS, and adverse maternal outcomes were 16.1% against 2.8%.' };
  if (ratio > 38) return { tone: 'warn' as const, text: 'Between the two published cut-offs: 38 was derived in outpatients (PROGNOSIS), 40 in hospitalised patients (PRAECIS).' };
  return { tone: 'ok' as const, text: 'Ratio 38 or less: preeclampsia within a week is very unlikely, negative predictive value 99.3% in PROGNOSIS and 96% at 2 weeks in PRAECIS. It rules out, it does not rule in.' };
}

/* ───────── seeded randomness ───────── */
export function mulberry(seed: number) {
  let a = Math.floor(seed) >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ───────── hand-worked checks ───────── */
export const TESTS: SelfTest[] = [
  ['MAP of 162/104 = 104 + 58/3', map(162, 104), 123.3, 0.1],
  ['MAP of 120/80', map(120, 80), 93.3, 0.1],
  ['Urine protein 60 mg/dL over creatinine 80 mg/dL = 0.75 mg/mg', proteinRatio(60, 80).mgMg, 0.75, 0.001],
  ['0.3 mg/mg is about 34 mg/mmol, just over the NICE threshold of 30', proteinRatio(30, 100).mgMmol, 34, 0.5],
  ['Magnesium 4 g loading = 16.2 mmol', magnesiumUnits(4).mmol, 16.2, 0.1],
  ['Magnesium 6 g = 48.7 mEq', magnesiumUnits(6).mEq, 48.7, 0.2],
  ['NNT from CHAP primary outcome, 37.0% against 30.2%', nnt(0.37, 0.302), 15, 0],
  ['NNT from MAGPIE eclampsia, 1.9% against 0.8%', nnt(0.019, 0.008), 91, 0],
  ['Mississippi class for platelets 44, AST 120, LDH 800', mississippiClass(44, 120, 800), 1, 0],
  ['Mississippi class for platelets 120, AST 50, LDH 700', mississippiClass(120, 50, 700), 3, 0],
  ['Platelets 120 with LDH 400 meets no class', mississippiClass(120, 50, 400), 0, 0],
  ['Steady state at 2 g/h, 70 kg, creatinine 0.8 mg/dL', magSteadyState(2, 70, 0.8), 6.3, 0.2],
  ['Steady state at 1 g/h halves the rise above baseline', magSteadyState(1, 70, 0.8), 4.1, 0.2],
  ['Spiral artery mouth at full remodelling, about 2.5 mm', spiral(1).mouth, 2.5, 0.01],
  ['Unremodelled inflow velocity, about 2 m/s', spiral(0).velocity, 200, 1],
];
