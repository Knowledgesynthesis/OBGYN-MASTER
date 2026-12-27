import type { SelfTest } from './types';

/* Pure logic for the infection-in-pregnancy tools. Numbers: obgyn-work/verified-infp.md */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
export const r1 = (v: number) => Math.round(v * 10) / 10;
type Tone = 'ok' | 'warn' | 'stop' | 'info';

/* ───────────── congenital infection: transmission and severity ───────────── */
export type Inf = 'cmv' | 'toxo' | 'rubella' | 'parvo';
export type Pt = [number, number];
/** Piecewise linear through published points, flat beyond the ends. */
export function interp(pts: Pt[], x: number) {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) { const [a, b] = pts[i - 1]; const [c, d] = pts[i]; return b + ((d - b) * (x - a)) / (c - a); }
  }
  return pts[pts.length - 1][1];
}
export const CMV_TX: Pt[] = [[-8, 5.5], [2, 21], [8, 36.8], [20, 40.3], [34, 66.2]];
export const CMV_SEV: Pt[] = [[2, 28.8], [8, 19.3], [20, 0.9], [34, 0.4]];
export const RUB_TX: Pt[] = [[2, 80], [12, 80], [13.5, 54], [26, 25]];
export const RUB_SEV: Pt[] = [[2, 100], [10.9, 100], [14, 35], [16, 35], [17, 0], [26, 0]];
/** Logistic curve through the two published toxoplasma points: 6% at 13 weeks, 72% at 36 weeks. */
export function toxoTx(w: number) {
  const L = (p: number) => Math.log(p / (1 - p));
  const k = (L(0.72) - L(0.06)) / (36 - 13);
  return 100 / (1 + Math.exp(-(L(0.06) + k * (w - 13))));
}
export type CurveInf = 'cmv' | 'toxo' | 'rubella';
export const RANGE: Record<CurveInf, [number, number]> = { cmv: [-8, 38], toxo: [4, 38], rubella: [2, 26] };
export function transmission(inf: CurveInf, w: number) {
  if (inf === 'cmv') return interp(CMV_TX, w);
  if (inf === 'toxo') return toxoTx(w);
  return interp(RUB_TX, w);
}
/** Percent of infected fetuses seriously harmed; null where no percentage was published. */
export function severity(inf: CurveInf, w: number): number | null {
  if (inf === 'cmv') return w < 0 ? null : interp(CMV_SEV, w);
  if (inf === 'rubella') return interp(RUB_SEV, w);
  return null;
}
export const outOf1000 = (tx: number, sev: number) => Math.round((tx * sev) / 10);

export type Stage = 'pre' | 'peri' | 't1' | 't2' | 't3';
export const stageOf = (w: number): Stage => (w < 0 ? 'pre' : w < 5 ? 'peri' : w < 14 ? 't1' : w < 28 ? 't2' : 't3');
export const STAGE_NAME: Record<Stage, string> = { pre: 'before conception', peri: 'around conception', t1: 'first trimester', t2: 'second trimester', t3: 'third trimester' };
export const CMV_STAGE: Record<Stage, { tx: number; sev: number | null }> = { pre: { tx: 5.5, sev: null }, peri: { tx: 21, sev: 28.8 }, t1: { tx: 36.8, sev: 19.3 }, t2: { tx: 40.3, sev: 0.9 }, t3: { tx: 66.2, sev: 0.4 } };

/** Earliest reliable CMV amniocentesis: 17+0 weeks and 8 weeks after infection. */
export const cmvAmnio = (infectedAt: number) => Math.max(17, infectedAt + 8);

export interface SeroIn { inf: Inf; igg: boolean; igm: boolean; avidity: 'low' | 'mid' | 'high' | 'none'; weeks: number; earlier: 'none' | 'neg' | 'pos'; earlierWeek: number }
export type SeroClass = 'susceptible' | 'past' | 'early' | 'recent' | 'old' | 'unclear' | 'dated';
export interface SeroOut { cls: SeroClass; tone: Tone; title: string; why: string; window: [number, number] | null; tx: string; harm: string; next: string; plan: string[] }

const NAMES: Record<Inf, string> = { cmv: 'CMV', toxo: 'toxoplasma', rubella: 'rubella', parvo: 'parvovirus B19' };
export function readSero(i: SeroIn): SeroOut {
  const n = NAMES[i.inf];
  const w = i.weeks;
  const ew = clamp(i.earlierWeek, 0, w);
  const base = { window: null as [number, number] | null, tx: 'Not applicable', harm: 'Not applicable' };
  const avid = i.inf === 'parvo' ? 'none' : i.avidity;
  if (!i.igg && !i.igm) {
    const prevent: Record<Inf, string> = {
      cmv: 'Wash hands after diapers and wiping noses; do not share cups or spoons with toddlers. In Europe, repeat serology every 4 weeks to 14 to 16 weeks.',
      toxo: 'Cook meat through, wash produce, gloves for soil, someone else changes the litter daily.',
      rubella: 'No MMR now. Give it after birth.',
      parvo: 'If she was exposed, repeat in 2 to 4 weeks to catch seroconversion.',
    };
    return { ...base, cls: 'susceptible', tone: 'info', title: `Susceptible to ${n}`, why: 'No IgG and no IgM: she has never met it, or the exposure is too recent for antibodies.', next: i.inf === 'parvo' ? `Repeat serology at ${w + 2} to ${w + 4} weeks after an exposure` : `Repeat serology at about ${w + 3} weeks if she was exposed or has symptoms`, plan: [prevent[i.inf]] };
  }
  if (!i.igg && i.igm) {
    return { ...base, cls: 'early', tone: 'warn', title: 'Very early infection or a false positive', why: 'IgM comes first and IgG follows within days to 2 weeks. IgM alone is wrong often enough that a second sample must settle it.', next: `Repeat IgG and IgM at ${w + 2} to ${w + 3} weeks`, plan: ['If IgG appears, that is seroconversion: a proven infection dated to within weeks.', 'If IgG stays negative, the IgM was false. Treat her as susceptible.'] };
  }
  if (i.earlier === 'pos') {
    return { ...base, cls: 'past', tone: 'ok', title: `Past ${n} infection`, why: `IgG was already present at ${ew} weeks or earlier in the stored sample, so the infection came before that.`, tx: i.inf === 'cmv' ? 'Non-primary: under 3.5%' : 'Very low', harm: 'Low', next: ew > 12 ? 'Look for a still older sample, because that one was not from early pregnancy' : 'No fetal test on serology alone', plan: [i.inf === 'cmv' ? 'Reactivation or a new strain can still infect the fetus. Follow any ultrasound finding.' : 'Immune for practical purposes. Persisting IgM is common.'] };
  }
  let win: [number, number] | null = null;
  let cls: SeroClass; let title: string; let why: string; let tone: Tone;
  if (i.earlier === 'neg') {
    win = [ew, w]; cls = 'dated'; tone = 'stop'; title = `Proven new ${n} infection`;
    why = `IgG was negative at ${ew} weeks and is positive now. That is seroconversion, the strongest evidence there is. Infection happened between ${ew} and ${w} weeks.`;
  } else if (!i.igm) {
    if (avid === 'low') { win = [w - 13, w]; cls = 'recent'; tone = 'warn'; title = `Possible recent ${n} infection`; why = 'IgM has gone but avidity is low. Avidity can stay low for months; confirm with a second assay or an older sample.'; }
    else return { ...base, cls: 'past', tone: 'ok', title: `Past ${n} infection`, why: 'IgG without IgM is an old infection in most cases.', tx: i.inf === 'cmv' ? 'Non-primary: under 3.5%' : 'Very low', harm: 'Low', next: w > 16 ? 'An older sample, if she had symptoms or a scan finding: an infection early in this pregnancy may have lost its IgM' : 'None on serology alone', plan: ['Record it. No amniocentesis for this pattern alone.'] };
  } else if (avid === 'high') {
    if (w <= 13) return { ...base, cls: 'old', tone: 'ok', title: 'Infected before this pregnancy', why: `High avidity makes infection in the last 3 months very unlikely, and she is ${w} weeks. The IgM is left over.`, tx: i.inf === 'cmv' ? 'About 5% or less' : 'Very low', harm: 'Very low', next: 'None on serology alone', plan: ['This is the commonest fate of a positive IgM found at screening. Only about 1 in 6 is a true recent CMV infection.'] };
    win = [0, Math.max(0, w - 13)]; cls = 'unclear'; tone = 'warn'; title = 'Infection more than 3 months ago, but maybe in early pregnancy';
    why = `At ${w} weeks, high avidity only excludes infection after about ${w - 13} weeks. First-trimester infection stays possible. The first-trimester blood sample answers this.`;
  } else if (avid === 'low') {
    win = [w - 13, w]; cls = 'recent'; tone = 'stop'; title = `Recent ${n} infection likely`; why = 'IgG and IgM together with low avidity point to infection within about 3 months.';
  } else {
    win = i.inf === 'parvo' ? [w - 12, w] : [w - 20, w]; cls = i.inf === 'parvo' ? 'recent' : 'unclear'; tone = 'warn';
    title = i.inf === 'parvo' ? 'Recent parvovirus infection likely' : 'Cannot be dated yet';
    why = i.inf === 'parvo' ? 'IgM lasts about 4 months, so both positive means infection within that time.' : 'IgM can persist for 6 months or more. Without a clear avidity result the date is open.';
  }
  const mid = (Math.max(win[0], -8) + win[1]) / 2;
  const st = stageOf(mid);
  let tx = ''; let harm = ''; let next = ''; const plan: string[] = [];
  if (cls === 'unclear') plan.push('Ask for avidity in a reference laboratory and for any older stored sample before counseling.');
  if (i.inf === 'cmv') {
    const c = CMV_STAGE[st]; tx = `${c.tx}% (${STAGE_NAME[st]})`; harm = c.sev === null ? 'Rare' : `${c.sev}% of infected fetuses`;
    const a = Math.ceil(cmvAmnio(win[1]));
    next = a <= 38 ? `Amniotic fluid CMV PCR from ${a}+0 weeks (${a <= w ? 'now' : `in ${a - w} weeks`}), if it was infection as late as today` : 'Too late for a reliable amniocentesis before term: plan newborn testing';
    if (st === 't1' || st === 'peri') plan.push('Valacyclovir 2 g four times a day until the fluid result is supported in Europe and by the RCOG; SMFM 2016 limits it to research.');
    plan.push('Newborn saliva or urine PCR within 21 days of birth.');
  } else if (i.inf === 'toxo') {
    const at = clamp(mid, 4, 38); tx = `about ${Math.round(toxoTx(at))}% at ${Math.round(at)} weeks`; harm = at < 20 ? 'High if infected' : at < 30 ? 'Moderate' : 'Mostly silent at birth, eye disease later';
    const a = Math.max(18, w); next = a > w ? `Amniotic fluid PCR from 18+0 weeks (in ${18 - w} weeks)` : 'Amniotic fluid PCR can be offered now';
    plan.push(w < 18 ? 'Start spiramycin 1 g three times a day now.' : 'Pyrimethamine, sulfadiazine and folinic acid (no sulfonamide after 32 weeks).', 'Examine the newborn: serology, brain imaging, eyes.');
  } else if (i.inf === 'rubella') {
    const at = clamp(mid, 2, 38); tx = at <= 12 ? 'over 80%' : at <= 14.9 ? 'about 54%' : at <= 26 ? `falling to 25% by 26 weeks (about ${Math.round(interp(RUB_TX, at))}%)` : 'rises again toward term'; harm = at < 11 ? 'Every infected infant in the cohort had defects' : at <= 16 ? '35%, deafness' : 'None seen after 16 weeks';
    next = 'Repeat paired serology in a reference laboratory now; refer to fetal medicine'; plan.push('Report it. Isolate from other pregnant patients.', 'Newborn: IgM and RT-PCR from throat and urine; contact precautions.');
  } else {
    tx = '17 to 33%'; harm = 'Anemia, hydrops or loss in 5 to 10%';
    next = `Middle cerebral artery Doppler every 1 to 2 weeks, from ${Math.max(18, w)} to ${Math.max(w + 2, Math.min(38, w + 12))} weeks`;
    plan.push('Above 1.5 multiples of the median: refer for fetal blood sampling and transfusion.', 'Before 18 weeks, scan for hydrops: transfusion is hard this early.');
  }
  return { cls, tone, title, why, window: win, tx, harm, next, plan };
}

/* ───────────── findings that point to an infection ───────────── */
export type Sign = 'periv' | 'diffuse' | 'micro' | 'ventric' | 'bowel' | 'liver' | 'hydrops' | 'placenta' | 'limb' | 'heart' | 'eye' | 'cataract' | 'growth' | 'rash' | 'hearing' | 'bone' | 'platelets' | 'snuffles' | 'mca';
export type SignInf = 'cmv' | 'toxo' | 'rubella' | 'varicella' | 'parvo' | 'zika' | 'syphilis';
export const SIGN_INF: Record<SignInf, { name: string; hue: number; test: string; w: Partial<Record<Sign, number>> }> = {
  cmv: { name: 'CMV', hue: 20, test: 'Amniotic fluid PCR; newborn urine or saliva PCR within 21 days', w: { periv: 3, micro: 2, ventric: 1.5, bowel: 2, liver: 1.5, hydrops: 0.5, placenta: 1, growth: 1.5, rash: 1.5, hearing: 3, platelets: 2 } },
  toxo: { name: 'Toxoplasmosis', hue: 45, test: 'Maternal IgG, IgM and avidity; amniotic fluid PCR; newborn serology and eye exam', w: { diffuse: 3, ventric: 3, eye: 3, micro: 1, liver: 1, hydrops: 0.5, growth: 0.5, platelets: 0.5, rash: 0.5 } },
  rubella: { name: 'Rubella', hue: 330, test: 'Newborn rubella IgM and RT-PCR from throat and urine', w: { cataract: 3, heart: 3, hearing: 2.5, growth: 1, micro: 1, rash: 2, bone: 1, liver: 1, platelets: 1, eye: 1 } },
  varicella: { name: 'Varicella', hue: 200, test: 'Maternal history of the rash; varicella PCR of amniotic fluid', w: { limb: 3, eye: 1.5, cataract: 1, micro: 1, growth: 1, rash: 1.5 } },
  parvo: { name: 'Parvovirus B19', hue: 350, test: 'Maternal parvovirus IgG and IgM; Doppler; fetal blood count at sampling', w: { hydrops: 3, mca: 3, placenta: 1, platelets: 0.5 } },
  zika: { name: 'Zika', hue: 265, test: 'Travel history of both partners; NAAT; newborn brain imaging and eye exam', w: { micro: 3, diffuse: 1.5, ventric: 1.5, limb: 1, eye: 2, growth: 0.5, hearing: 0.5 } },
  syphilis: { name: 'Syphilis', hue: 5, test: 'Maternal RPR and treponemal test today; infant serum RPR beside the mother', w: { liver: 2.5, placenta: 2.5, hydrops: 1.5, mca: 1, bone: 3, snuffles: 3, rash: 2, platelets: 1.5, growth: 0.5 } },
};
/** Teaching score: matched weight, less a penalty for picked findings the infection does not cause. */
export function rankSigns(picked: Sign[]) {
  const out = (Object.keys(SIGN_INF) as SignInf[]).map((k) => {
    const w = SIGN_INF[k].w; let s = 0; let miss = 0;
    for (const p of picked) { if (w[p]) s += w[p] as number; else miss += 1; }
    return { k, score: Math.max(0, s - miss * 0.75), hits: picked.filter((p) => w[p]) };
  }).sort((a, b) => b.score - a.score);
  const top = Math.max(0.001, out[0].score);
  return out.map((o) => ({ ...o, rel: Math.round((100 * o.score) / top) }));
}

/* ───────────── congenital syphilis ───────────── */
export const TITERS = ['nonreactive', '1:1', '1:2', '1:4', '1:8', '1:16', '1:32', '1:64', '1:128', '1:256'];
/** Difference in dilutions between two titer steps. Two or more is fourfold. */
export const dilutions = (infant: number, mother: number) => infant - mother;
export type MatTx = 'none' | 'nonpen' | 'preg' | 'before';
export interface SyphIn { exam: boolean; organism: boolean; mother: number; infant: number; tx: MatTx; days: number; relapse: boolean; workup: 'normal' | 'abnormal' | 'incomplete'; follow: boolean; kg: number }
export interface SyphOut { sc: 1 | 2 | 3 | 4; tone: Tone; title: string; why: string[]; workup: string; drug: string; course: 'ten' | 'single' | 'none'; follow: string }
export function syphScenario(i: SyphIn): SyphOut {
  const d = dilutions(i.infant, i.mother);
  const fold = i.infant > 0 && d >= 2;
  const nr = i.infant === 0;
  const why: string[] = [];
  const ten = 'Penicillin G for 10 days';
  if (i.exam || i.organism || fold) {
    if (i.exam) why.push('The exam fits congenital syphilis.');
    if (fold) why.push(`The infant titer is ${d} dilutions (${2 ** d} times) above the mother's. Fourfold is 2 dilutions.`);
    if (i.organism) why.push('The organism was found by PCR, darkfield or stain.');
    return { sc: 1, tone: 'stop', title: 'Scenario 1: proven or highly probable', why, workup: 'CSF cell count, protein and VDRL; blood count with platelets; long-bone films; others by finding (liver tests, eyes, hearing, brain imaging)', drug: ten, course: 'ten', follow: 'RPR every 2 to 3 months until nonreactive. Persisting at 6 to 12 months: repeat CSF, talk to an expert, consider retreatment.' };
  }
  const serofast = i.mother <= 3 && !i.relapse;
  if (i.tx === 'before' && serofast) {
    why.push('Treated fully before this pregnancy, and her titer is low and stable (RPR 1:4 or less).');
    return { sc: 4, tone: 'ok', title: 'Scenario 4: unlikely', why, workup: 'None', drug: i.follow || nr ? 'No treatment' : 'Benzathine penicillin G once can be given, because follow-up is uncertain', course: i.follow || nr ? 'none' : 'single', follow: nr ? 'Infant test is nonreactive: repeat at 3 months, since antibody can still be on its way.' : 'RPR every 2 to 3 months until nonreactive, expected by 6 months.' };
  }
  if (i.tx === 'preg' && i.days >= 30 && !i.relapse) {
    why.push(`Correct penicillin course in pregnancy, begun ${i.days} days before birth (30 or more counts), with no sign of reinfection.`);
    return { sc: 3, tone: 'info', title: 'Scenario 3: less likely', why, workup: 'None', drug: 'Benzathine penicillin G, one dose', course: 'single', follow: 'RPR every 2 to 3 months until nonreactive. If follow-up is certain and the mother\'s titer fell fourfold, some centers follow without the dose.' };
  }
  if (i.tx === 'none') why.push('The mother was not treated, or nobody can document it.');
  else if (i.tx === 'nonpen') why.push('She received a drug other than penicillin G. That does not count.');
  else if (i.relapse) why.push('A rising titer or new exposure suggests reinfection or relapse.');
  else if (i.tx === 'before') why.push('She was treated before pregnancy, but her titer is above 1:4, so she cannot be called serofast.');
  else why.push(`Treatment began ${i.days} days before birth. Under 30 days counts as inadequate.`);
  why.push('Exam normal and infant titer below fourfold of the mother.');
  const single = i.workup === 'normal' && i.follow;
  return { sc: 2, tone: 'warn', title: 'Scenario 2: possible', why, workup: 'CSF cell count, protein and VDRL; blood count with platelets; long-bone films. Not needed if you give the full 10 days anyway.', drug: single ? 'Benzathine penicillin G, one dose (every test normal, follow-up certain). Choose 10 days if the mother had untreated early syphilis at birth.' : ten, course: single ? 'single' : 'ten', follow: 'RPR every 2 to 3 months until nonreactive. Still reactive at 6 months: likely infected.' };
}
/** Aqueous penicillin G over 10 days from birth: every 12 h for 7 days, then every 8 h for 3. */
export const syphDoses = (kg: number) => { const per = 50000 * kg; return { per, n: 7 * 2 + 3 * 3, total: per * (7 * 2 + 3 * 3) }; };
export const benzathineInfant = (kg: number) => 50000 * kg;

/* ───────────── HIV ───────────── */
export interface HivIn { vl: number | null; weeks: number; since20: boolean; state: 'planned' | 'labor' | 'ruptured'; kg: number }
export type HivBand = 'low' | 'mid' | 'high';
export const hivBand = (vl: number | null): HivBand => (vl === null || vl > 1000 ? 'high' : vl >= 50 ? 'mid' : 'low');
export function hivPlan(i: HivIn) {
  const b = hivBand(i.vl);
  const cs = b === 'high' ? (i.state === 'planned' ? 'Cesarean at 38 weeks, before labor and rupture' : 'Individual decision with an expert now: cesarean helps less once labor or rupture has started') : 'Vaginal birth by ordinary obstetric rules. No early induction for HIV.';
  const zdv = b === 'high' ? 'IV zidovudine: yes' : b === 'mid' ? 'IV zidovudine: optional' : 'IV zidovudine: not needed';
  const arom = b === 'low' ? 'Rupture membranes as obstetrics requires.' : 'Avoid artificial rupture and scalp electrodes if possible.';
  const risk: 'low' | 'between' | 'high' = b !== 'low' ? 'high' : i.since20 ? 'low' : 'between';
  const per = i.weeks >= 35 ? 4 : 2;
  const third = i.weeks >= 37 && i.kg >= 2 ? 'dolutegravir' : i.weeks >= 32 || i.kg < 2 ? 'nevirapine' : 'a third drug chosen with an expert';
  const infant = risk === 'high' ? `Zidovudine, lamivudine and ${third}, 2 to 6 weeks; zidovudine for 6 weeks` : risk === 'low' ? 'Zidovudine alone for 2 weeks' : 'No consensus: three drugs until the birth test is negative, or zidovudine alone for 2 to 6 weeks';
  const feed = risk === 'high' ? 'Formula or banked milk now. Breastfeeding stops at 200 copies/mL or more.' : risk === 'low' ? 'Shared choice: formula, banked milk or breastfeeding, all supported if suppression lasts at least 3 months before birth.' : 'Breastfeeding only if she has been below 50 copies/mL for at least 3 months before birth.';
  return { b, cs, zdv, arom, risk, per, dose: r1(per * i.kg), infant, feed, loadMg: 2, infusion: 1 };
}

/* ───────────── hepatitis B newborn ───────────── */
export interface HbvIn { mother: 'pos' | 'neg' | 'unk'; g: number; hours: number }
/** Hours left in the 12-hour window, never below zero. */
export const hbvLeft = (hours: number) => Math.max(0, 12 - hours);
export function hbvPlan(i: HbvIn) {
  const small = i.g < 2000;
  const late = i.hours > 12;
  const over7 = i.hours > 168;
  const vac = i.mother === 'neg' ? (small ? 'At 1 month of age or at discharge, whichever is first' : 'Within 24 hours of birth (AAP)') : late ? 'Give it now. The 12-hour mark has passed; later still helps.' : 'Now: within 12 hours of birth';
  const ig = i.mother === 'pos' ? (over7 ? 'Past 7 days: unlikely to help. Vaccine alone and call the perinatal program.' : late ? 'Give it now. Allowed up to day 7, but the benefit falls daily.' : 'Now: within 12 hours, in the other thigh')
    : i.mother === 'unk' ? (small ? (over7 ? 'Past 7 days: unlikely to help' : 'Give it with the vaccine by 12 hours if her result is not back') : 'Hold. Test the mother now. Positive: give it at once, no later than day 7.') : 'Not needed';
  const doses = small && i.mother !== 'neg' ? '4 doses. The birth dose does not count under 2,000 g.' : 'Birth, then 2 more single-antigen doses (or 3 with combination vaccines)';
  const pvst = i.mother === 'neg' ? 'No' : i.mother === 'pos' ? 'HBsAg and anti-HBs at 9 to 12 months' : 'At 9 to 12 months if she is positive or is never tested';
  const tone: Tone = i.mother === 'neg' ? 'ok' : late ? 'stop' : 'warn';
  return { vac, ig, doses, pvst, tone, left: hbvLeft(i.hours), small };
}
export const pvstRead = (hbsag: boolean, anti: number) => (hbsag ? 'Infected: refer to pediatric hepatology' : anti >= 10 ? 'Protected: anti-HBs is 10 mIU/mL or more' : 'Not infected, not protected: revaccinate and retest');
export const tenofovirNeeded = (dna: number) => dna > 200000;

/* ───────────── herpes ───────────── */
export interface HsvIn { hist: 'none' | 'recurrent' | 'first12' | 'first3'; lesion: 'none' | 'genital' | 'prodrome' | 'away' }
export function hsvPlan(i: HsvIn) {
  const active = i.lesion === 'genital' || i.lesion === 'prodrome';
  const firstNow = i.hist === 'first3' || (i.hist === 'none' && active);
  const cs = active || i.hist === 'first3';
  const risk = firstNow ? '30 to 50%' : i.hist === 'none' && !active ? 'Not raised by history' : 'Under 1%';
  const mode = active ? 'Cesarean birth' : i.hist === 'first3' ? 'Offer cesarean, even without lesions' : 'Vaginal birth';
  const why = active ? (i.lesion === 'prodrome' ? 'Burning or tingling means virus is about to shed. It counts as active disease.' : 'Virus in the birth canal. Cesarean lowers the risk but does not remove it.')
    : i.hist === 'first3' ? 'A first infection this late leaves no time for protective antibody to reach the fetus, and shedding goes on without lesions.'
      : i.lesion === 'away' ? 'Lesions on the thigh, buttock or back are outside the birth canal. Cover them with a dressing.' : 'No lesions and no prodrome after a careful look at the vulva, vagina and cervix.';
  const newborn = firstNow ? 'High risk: PCR of surface swabs and blood, consider CSF, and consider starting acyclovir 20 mg/kg IV every 8 hours before results.' : active ? 'Low risk but exposed: surface swabs for PCR may be taken; watch closely; treat at any sign.' : 'No tests if well. Tell the parents which signs matter for 6 weeks: blisters, fever, sleepiness, seizures.';
  const supp = i.hist === 'none' ? 'None' : 'From 36 weeks: acyclovir 400 mg three times a day or valacyclovir 500 mg twice a day';
  return { active, cs, risk, mode, why, newborn, supp, tone: (firstNow ? 'stop' : active ? 'warn' : 'ok') as Tone };
}

/* ───────────── group B strep ───────────── */
export type GbsDrug = 'pen' | 'amp' | 'cef' | 'clinda' | 'vanc';
export interface GbsIn { cult: 'pos' | 'neg' | 'none'; age: number; urine: boolean; prior: boolean; priorCol: boolean; weeks: number; rom: number; temp: number; planned: boolean; allergy: 'none' | 'low' | 'high'; clinda: 'S' | 'R' | 'U'; iai: boolean; kg: number }
export const cToF = (c: number) => (c * 9) / 5 + 32;
export const cultureValid = (ageWeeks: number) => ageWeeks <= 5;
export const vancDose = (kg: number) => Math.min(2000, Math.round((20 * kg) / 50) * 50);
export function gbsDecision(i: GbsIn): { give: 'yes' | 'no' | 'offer' | 'broad'; why: string; status: string } {
  const valid = i.cult !== 'none' && cultureValid(i.age);
  const status = i.urine ? 'GBS in urine this pregnancy' : i.prior ? 'Previous infant with GBS disease' : i.cult === 'pos' ? 'Culture positive' : valid ? 'Culture negative and in date' : i.cult === 'neg' ? 'Culture negative but over 5 weeks old: unknown' : 'Unknown';
  if (i.iai) return { give: 'broad', status, why: 'Suspected intraamniotic infection needs treatment, not prophylaxis. Ampicillin with gentamicin covers GBS too.' };
  if (i.planned && i.rom === 0) return { give: 'no', status, why: 'Cesarean before labor with intact membranes: the newborn never passes through a colonized canal. The usual surgical dose is still given.' };
  if (i.urine) return { give: 'yes', status, why: 'Any count of GBS in urine this pregnancy marks heavy colonization.' };
  if (i.prior) return { give: 'yes', status, why: 'A previous infant with GBS disease is an indication by itself, whatever this culture shows.' };
  if (i.cult === 'pos') return { give: 'yes', status, why: 'She is a carrier this pregnancy.' };
  if (valid) return { give: 'no', status, why: 'A negative culture within 5 weeks stands, even with long rupture or preterm labor.' };
  const rf: string[] = [];
  if (i.weeks < 37) rf.push('under 37 weeks');
  if (i.rom >= 18) rf.push(`membranes ruptured ${i.rom} hours (18 or more)`);
  if (i.temp >= 38) rf.push('temperature 38.0 C (100.4 F) or more');
  if (rf.length) return { give: 'yes', status, why: `Status unknown plus ${rf.join(' and ')}.` };
  if (i.priorCol) return { give: 'offer', status, why: 'Unknown now, at term, no risk factor, but a carrier in an earlier pregnancy. Offer it and decide together.' };
  return { give: 'no', status, why: 'Unknown status at term with no risk factor. Watch the clock: 18 hours of rupture or a fever changes this.' };
}
export function gbsDrug(i: Pick<GbsIn, 'allergy' | 'clinda' | 'kg'>): { d: GbsDrug; name: string; first: string; then: string; q: number; why: string } {
  if (i.allergy === 'none') return { d: 'pen', name: 'Penicillin G', first: '5 million units IV', then: '3 million units every 4 hours', q: 4, why: 'Narrowest and best proven. Ampicillin 2 g, then 1 g every 4 hours, is equal.' };
  if (i.allergy === 'low') return { d: 'cef', name: 'Cefazolin', first: '2 g IV', then: '1 g every 8 hours', q: 8, why: 'Low risk of anaphylaxis. Cefazolin reaches the fetus well and counts as adequate.' };
  if (i.clinda === 'S') return { d: 'clinda', name: 'Clindamycin', first: '900 mg IV', then: '900 mg every 8 hours', q: 8, why: 'High-risk allergy and a susceptible isolate. It does not count as adequate for the newborn.' };
  const v = vancDose(i.kg);
  return { d: 'vanc', name: 'Vancomycin', first: `${v} mg IV over 1 to 2 hours`, then: `${v} mg every 8 hours`, q: 8, why: `High-risk allergy and clindamycin ${i.clinda === 'R' ? 'resistance' : 'susceptibility not known'}. 20 mg/kg, at most 2 g. It does not count as adequate for the newborn.` };
}
export const adequate = (d: GbsDrug, hours: number) => (d === 'pen' || d === 'amp' || d === 'cef') && hours >= 4;
/** Newborn colonization by hours from first dose to birth (published bands). */
export const colonized = (h: number) => (h < 1 ? 46 : h < 2 ? 29 : h <= 4 ? 2.9 : 1.2);
export const dosesBy = (hours: number, q: number) => (hours <= 0 ? 1 : 1 + Math.floor((hours - 0.001) / q));
export function gbsNewborn(i: { weeks: number; ill: boolean; temp: number; indicated: boolean; ok: boolean; lowRiskPreterm: boolean }): { tone: Tone; title: string; body: string } {
  if (i.ill) return { tone: 'stop', title: 'Blood culture and antibiotics now', body: 'Any illness at birth or in the first 48 hours: ampicillin with an aminoglycoside, whatever was given in labor. Consider a lumbar puncture.' };
  if (i.weeks < 35) {
    if (!i.lowRiskPreterm) return { tone: 'stop', title: 'Blood culture and empiric antibiotics', body: 'Under 35 weeks after preterm labor, rupture or suspected infection: treat even after full prophylaxis.' };
    if ((i.indicated && !i.ok) || i.temp >= 38) return { tone: 'stop', title: 'Blood culture and empiric antibiotics', body: 'Born for maternal or growth reasons, but with an indication that was not covered or a maternal fever.' };
    return { tone: 'info', title: 'Watch without antibiotics', body: 'Born for maternal or growth reasons, no labor or rupture before it: the lowest-risk preterm group.' };
  }
  if (i.temp >= 38) return { tone: 'warn', title: 'Maternal fever: use your hospital method', body: 'Categorical: culture and treat. Calculator: enter the temperature. Clinical observation: serial exams for 36 to 48 hours.' };
  if (i.indicated && !i.ok) return { tone: 'warn', title: 'Observe 36 to 48 hours, or use the calculator', body: 'Prophylaxis was indicated and not adequate. A well infant needs repeated exams, not a routine blood count.' };
  return { tone: 'ok', title: 'Routine newborn care', body: i.indicated ? 'Adequate prophylaxis and a well infant. Teach parents the signs of late-onset disease, which labor antibiotics do not prevent.' : 'No indication was present. Routine observation.' };
}

/* ───────────── fever in labor ───────────── */
export interface IaiIn { temp: number; persists: boolean; wbc: number; fhr: number; purulent: boolean; fluid: 'none' | 'normal' | 'positive'; route: 'vaginal' | 'cesarean' | 'undelivered'; allergy: 'none' | 'low' | 'high' }
export type IaiClass = 'none' | 'recheck' | 'isolated' | 'suspected' | 'confirmed' | 'possible';
export function iaiClass(i: IaiIn): { c: IaiClass; signs: string[]; why: string } {
  const signs: string[] = [];
  if (i.wbc > 15) signs.push('white count above 15,000/mm3');
  if (i.fhr > 160) signs.push('fetal heart rate above 160');
  if (i.purulent) signs.push('purulent cervical fluid');
  if (i.fluid === 'positive') return { c: 'confirmed', signs, why: 'Amniotic fluid shows infection: organisms on Gram stain or culture, glucose below 15 mg/dL or white cells above 30/mm3.' };
  if (i.temp >= 39) return { c: 'suspected', signs, why: 'One reading of 39.0 C (102.2 F) or more is enough.' };
  if (i.temp >= 38) {
    if (signs.length) return { c: 'suspected', signs, why: `38.0 to 38.9 C plus ${signs.join(', ')}.` };
    return i.persists ? { c: 'isolated', signs, why: '38.0 to 38.9 C, still there 30 minutes later, with no other sign.' } : { c: 'recheck', signs, why: 'One reading of 38.0 to 38.9 C and no other sign. Repeat it in 30 minutes.' };
  }
  if (signs.length >= 2) return { c: 'possible', signs, why: `No fever, but ${signs.join(' and ')}. The 2024 update allows the diagnosis without fever when other signs fit.` };
  return { c: 'none', signs, why: signs.length ? `One sign alone (${signs[0]}). Labor and steroids raise the white count, and a fast fetal heart has many causes.` : 'No fever and no other sign.' };
}
export function iaiDrugs(allergy: IaiIn['allergy'], route: IaiIn['route']) {
  const base = allergy === 'none' ? 'Ampicillin 2 g IV every 6 hours plus gentamicin 5 mg/kg IV every 24 hours' : allergy === 'low' ? 'Cefazolin 2 g IV plus gentamicin 5 mg/kg IV every 24 hours' : 'Gentamicin 5 mg/kg IV every 24 hours plus clindamycin 900 mg every 8 hours or vancomycin 1 g every 12 hours';
  const after = route === 'vaginal' ? 'After vaginal birth: stop. No further doses.' : route === 'cesarean' ? 'After cesarean: one more dose of the regimen, plus clindamycin 900 mg or metronidazole 500 mg IV once.' : 'Keep going until birth. Move labor along; infection alone is not a reason for cesarean.';
  return { base, after };
}

export const TESTS: SelfTest[] = [
  ['infp CMV amniocentesis: infection at 12 wk gives 20', cmvAmnio(12), 20, 0],
  ['infp CMV amniocentesis: infection at 6 wk gives the 17 wk floor', cmvAmnio(6), 17, 0],
  ['infp toxoplasma curve at 13 wk', toxoTx(13), 6, 0.01],
  ['infp toxoplasma curve at 36 wk', toxoTx(36), 72, 0.01],
  ['infp CMV first trimester: harmed per 1000', outOf1000(36.8, 19.3), 71, 0],
  ['infp titer 1:32 over 1:8 is 2 dilutions', dilutions(TITERS.indexOf('1:32'), TITERS.indexOf('1:8')), 2, 0],
  ['infp syphilis scenario: treated 12 days before birth', syphScenario({ exam: false, organism: false, mother: 4, infant: 3, tx: 'preg', days: 12, relapse: false, workup: 'incomplete', follow: true, kg: 3 }).sc, 2, 0],
  ['infp benzathine for 3.2 kg', benzathineInfant(3.2), 160000, 0],
  ['infp penicillin G doses in 10 days', syphDoses(3).n, 23, 0],
  ['infp hepatitis B hours left at 5 h', hbvLeft(5), 7, 0],
  ['infp zidovudine 3 kg at 38 wk', hivPlan({ vl: 20, weeks: 38, since20: true, state: 'planned', kg: 3 }).dose, 12, 0],
  ['infp vancomycin 80 kg', vancDose(80), 1600, 0],
  ['infp vancomycin cap at 120 kg', vancDose(120), 2000, 0],
  ['infp adequate: cefazolin 4 h', adequate('cef', 4) ? 1 : 0, 1, 0],
  ['infp adequate: vancomycin 6 h', adequate('vanc', 6) ? 1 : 0, 0, 0],
  ['infp penicillin doses by 9 h', dosesBy(9, 4), 3, 0],
  ['infp 38.0 C in F', cToF(38), 100.4, 0.001],
];
