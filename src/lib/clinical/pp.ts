import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
type ToneName = 'ok' | 'warn' | 'stop' | 'info';

/* ───────────── small formulas ───────────── */

/** Relative infant dose. Milk level mcg/L, maternal dose mg/day, weights kg, intake mL/kg/day. */
export function relativeInfantDose(milk: number, doseMg: number, momKg: number, intake = 150) {
  const infant = (Math.max(0, milk) * Math.max(0, intake)) / 1000;
  const mother = (Math.max(0, doseMg) * 1000) / Math.max(1, momKg);
  return { infant, mother, pct: mother > 0 ? (infant / mother) * 100 : 0 };
}
export const weightLossPct = (birth: number, now: number) => (birth > 0 ? ((birth - now) / birth) * 100 : 0);
export const meanPressure = (sys: number, dia: number) => (sys + 2 * dia) / 3;
export const fluidTarget = (idealKg: number, perKg = 30) => Math.round(clamp(idealKg, 30, 120) * perKg);

export interface Band { id: 'low' | 'mild' | 'moderate' | 'severe'; label: string; tone: ToneName; plan: string }
/** Lifeline for Moms bands: under 10, 10 to 14, 15 to 19, over 19. */
export function epdsBand(score: number): Band {
  if (score < 10) return { id: 'low', label: 'Below the usual cut-off', tone: 'ok', plan: 'No positive screen. Ask how she is coping, and screen again at the next visit.' };
  if (score < 15) return { id: 'mild', label: 'Mild band (10 to 14)', tone: 'warn', plan: 'Interview today. Refer for therapy, consider a drug, and rescore in 4 weeks.' };
  if (score < 20) return { id: 'moderate', label: 'Moderate band (15 to 19)', tone: 'warn', plan: 'Interview today. Refer for therapy and strongly consider a drug. Screen for past mania first.' };
  return { id: 'severe', label: 'Severe band (20 to 30)', tone: 'stop', plan: 'Interview now. Therapy and a drug together, with psychiatric advice. Screen for past mania first.' };
}
export const EPDS_ACC: Record<'10' | '11' | '13', [number, number]> = { '10': [0.85, 0.84], '11': [0.81, 0.88], '13': [0.66, 0.95] };
/** Whole-person counts per 100 screened. */
export function screen100(prev: number, sens: number, spec: number) {
  const sick = Math.round(clamp(prev, 0, 100));
  const tp = Math.round(sick * sens);
  const tn = Math.round((100 - sick) * spec);
  const fp = 100 - sick - tn;
  const p = clamp(prev, 0, 100) / 100;
  const pos = p * sens + (1 - p) * (1 - spec);
  const neg = p * (1 - sens) + (1 - p) * spec;
  return { sick, tp, fn: sick - tp, tn, fp, ppv: pos > 0 ? (p * sens) / pos : 0, npv: neg > 0 ? ((1 - p) * spec) / neg : 0 };
}

/* ───────────── the weeks after birth ───────────── */

const lerp = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1]; const [c, d] = pts[i]; return b + ((d - b) * (x - a)) / (c - a); }
  return pts[pts.length - 1][1];
};
/** Fundus on a scale of 0 (pubic symphysis) to 1 (navel). Below 0 lies in the pelvis. */
export const fundusAt = (day: number) => lerp([[0, 0.92], [5.5, 0.5], [10, 0], [14, -0.12], [42, -0.3]], day);
export const uterusGrams = (day: number) => Math.round(lerp([[0, 1000], [7, 500], [14, 300], [42, 75]], day) / 5) * 5;
export function lochiaAt(day: number) {
  if (day <= 4) return { name: 'Rubra', color: 'hsl(355 70% 42%)', text: 'red, with small clots', flow: 1 };
  if (day <= 13) return { name: 'Serosa', color: 'hsl(14 55% 55%)', text: 'pink to pale brown', flow: 0.55 };
  if (day <= 42) return { name: 'Alba', color: 'hsl(45 65% 72%)', text: 'yellow-white, fading', flow: 0.25 };
  return { name: 'None', color: 'hsl(45 10% 70%)', text: 'stopped', flow: 0 };
}
/** Schematic hormone levels, percent of the level at birth (prolactin: percent of its peak). */
export const hormonesAt = (day: number, nursing: boolean) => ({
  progesterone: 100 * Math.exp(-day / 1.1),
  estrogen: Math.max(nursing ? 2 : 3 + (day > 28 ? Math.min(9, (day - 28) * 0.35) : 0), 100 * Math.exp(-day / 1.4)),
  prolactin: nursing ? 45 + 55 * Math.exp(-day / 60) : 4 + 96 * Math.exp(-day / 6),
});
export interface TimelineIn { nursing: boolean; cesarean: boolean; severeBp: boolean; gdm: boolean }
export interface Due { from: number; to: number; text: string; key: string }
export function dueItems(o: TimelineIn): Due[] {
  const out: Due[] = [
    { key: 'void', from: 0, to: 1, text: 'First void within 6 hours. Then every 3 to 4 hours.' },
    { key: 'pain', from: 0, to: 7, text: 'Scheduled acetaminophen plus an NSAID.' },
    { key: 'feed', from: 0, to: 14, text: o.nursing ? 'Feeds 8 to 12 times in 24 hours. Weigh the baby until back to birth weight.' : 'Supportive bra, ice and an NSAID while milk settles. No bromocriptine.' },
    { key: 'contact', from: 7, to: 21, text: 'First contact with every patient, by day 21.' },
    { key: 'mood', from: 14, to: 365, text: 'Mood screen, and again through the first year.' },
    { key: 'contra', from: 0, to: 42, text: 'Contraception plan. Progestin-only methods can start now; estrogen not before day 21.' },
    { key: 'visit', from: 28, to: 84, text: 'Full visit by 12 weeks: mood, feeding, healing, chronic disease, handover.' },
  ];
  if (o.severeBp) out.push({ key: 'bp', from: 0, to: 10, text: 'Blood pressure check within 72 hours, again by day 7 to 10.' });
  if (o.gdm) out.push({ key: 'ogtt', from: 28, to: 84, text: '75 g glucose tolerance test between week 4 and week 12.' });
  if (o.cesarean) out.push({ key: 'wound', from: 3, to: 10, text: 'Look at the wound. Infection shows mostly on days 4 to 7.' });
  return out;
}
export interface Risk { name: string; from: number; to: number; peak: [number, number]; hue: number; note: string }
export function risksFor(o: TimelineIn): Risk[] {
  const out: Risk[] = [
    { name: 'Late heavy bleeding', from: 1, to: 84, peak: [7, 14], hue: 350, note: 'A single gush on days 7 to 14 can be normal. Soaking pads is not.' },
    { name: 'Preeclampsia, stroke', from: 0, to: 42, peak: [3, 7], hue: 25, note: o.severeBp ? 'High: severe pressure in pregnancy.' : 'Can appear with no hypertension in pregnancy.' },
    { name: 'Endometritis', from: 0, to: 42, peak: [1, 7], hue: 120, note: o.cesarean ? '3% after scheduled, 5 to 10% after unscheduled cesarean.' : 'About 1% after vaginal birth.' },
    { name: 'Venous clot', from: 0, to: 42, peak: [0, 21], hue: 215, note: o.cesarean ? 'Higher after cesarean. Most of the risk is in 6 weeks.' : 'Most of the risk is in the first 6 weeks.' },
    { name: 'Cardiomyopathy', from: 0, to: 150, peak: [0, 30], hue: 330, note: 'Mostly the first month.' },
    { name: 'Blues', from: 2, to: 14, peak: [3, 5], hue: 190, note: 'Gone by 2 weeks, or it is not the blues.' },
    { name: 'Psychosis', from: 1, to: 28, peak: [3, 10], hue: 275, note: '1 to 2 per 1,000. An emergency.' },
    { name: 'Depression', from: 14, to: 365, peak: [60, 130], hue: 170, note: 'Average onset about 14 weeks.' },
    { name: 'Thyroiditis', from: 30, to: 240, peak: [90, 180], hue: 45, note: 'Overactive near month 3, underactive near month 6.' },
  ];
  if (o.cesarean) out.splice(3, 0, { name: 'Wound infection', from: 2, to: 30, peak: [4, 7], hue: 95, note: '3 to 15% of cesareans.' });
  if (o.nursing) out.push({ name: 'Mastitis', from: 5, to: 180, peak: [14, 42], hue: 10, note: 'Feed on, ice, NSAID. Antibiotic for the bacterial stage.' });
  return out;
}

/* ───────────── milk lab ───────────── */

export interface MilkIn {
  feeds: number; transfer: number; actH: number; bottles: number; cesarean: boolean;
  /** day on which the fixes start; the fixes chosen */
  fixDay: number; fixWake: boolean; fixLatch: boolean; fixPump: boolean;
}
export interface MilkOut {
  supply: [number, number][]; weight: [number, number][]; intake: [number, number][];
  nadir: number; nadirDay: number; day5: number; day14: number; loss72: number; backDay: number | null; gain: number;
}
export const BIRTH_G = 3400;
/** Synthesis limit if removal is full, mL/day. Tuned to 498 g on day 5 (Neville 1988) and 650 mL on day 8 (Boss 2018). */
export const potential = (h: number, actH: number) => 30 + 470 / (1 + Math.exp(-(h - actH - 15) / 12)) + 250 * (1 - Math.exp(-Math.max(0, h - actH - 24) / 120));
const bottleMl = (d: number) => (d < 1 ? 8 : d < 2 ? 15 : d < 3 ? 28 : d < 5 ? 45 : 65);

export function milkSim(i: MilkIn): MilkOut {
  const supply: [number, number][] = []; const weight: [number, number][] = []; const intakes: [number, number][] = [];
  const d0 = i.cesarean ? 6.3 : 4.9;
  let drive = 1; let body = 0; let nadir = 0; let nadirDay = 0; let day5 = 0; let loss72 = 0; let backDay: number | null = null;
  for (let h = 0; h <= 336; h++) {
    const d = h / 24;
    const fixed = d >= i.fixDay;
    const feedsNow = fixed && i.fixWake ? Math.max(10, i.feeds) : i.feeds;
    const transfer = (fixed && i.fixLatch ? Math.max(85, i.transfer) : i.transfer) / 100;
    const pump = fixed && i.fixPump;
    const atBreast = Math.max(0, feedsNow - i.bottles);
    const direct = Math.min(1, (atBreast * transfer) / 7.6);
    const removal = Math.min(1.1, (atBreast * transfer + (pump ? 6 * 0.8 : 0)) / 7.6);
    drive += (clamp(removal, 0.12, 1.02) - drive) / (h < i.actH ? 200 : 80);
    const made = potential(h, i.actH) * drive;
    const fromBreast = made * direct;
    const expressed = pump ? Math.max(0, made - fromBreast) * 0.85 : 0;
    const appetite = 210 * (BIRTH_G / 1000);
    const total = Math.min(appetite, fromBreast + expressed + i.bottles * bottleMl(d));
    const need = 92 * (BIRTH_G / 1000);
    body += ((total - need) * (total < need ? 0.12 : 0.095)) / 24;
    const water = (d0 / 100) * BIRTH_G * (1 - Math.exp(-h / 20));
    const pct = clamp(((body - water) / BIRTH_G) * 100, -25, 25);
    if (pct < nadir) { nadir = pct; nadirDay = d; }
    if (backDay === null && d > 2 && pct >= 0) backDay = d;
    if (h === 120) day5 = made;
    if (h === 72) loss72 = pct;
    if (h % 6 === 0) { supply.push([d, r1(made)]); weight.push([d, r2(pct)]); intakes.push([d, r1(total)]); }
  }
  const n = weight.length;
  const gain = ((weight[n - 1][1] - weight[n - 9][1]) / 100) * BIRTH_G / 2;
  return { supply, weight, intake: intakes, nadir: r1(-nadir), nadirDay: r1(nadirDay), day5: Math.round(day5), day14: Math.round(supply[supply.length - 1][1]), loss72: r1(-loss72), backDay: backDay === null ? null : r1(backDay), gain: Math.round(gain) };
}
export const LOSS_VAG: [number, number][] = [[1, -4.2], [2, -7.1], [3, -6.4]];
export const LOSS_CS: [number, number][] = [[1, -4.9], [2, -8.0], [3, -8.6], [4, -5.8]];

export interface Bottleneck { id: string; title: string; why: string; fix: string }
export function milkDx(i: MilkIn): Bottleneck[] {
  const out: Bottleneck[] = [];
  if (i.feeds < 8) out.push({ id: 'freq', title: 'Too few feeds', why: `${i.feeds} feeds a day. Prolactin peaks with each feed, and milk left in the breast slows synthesis.`, fix: 'Wake him: 8 to 12 feeds in 24 hours.' });
  if (i.transfer < 65) out.push({ id: 'latch', title: 'Poor transfer', why: `He moves about ${i.transfer}% of the milk he could. The breast may be full while the baby starves.`, fix: 'Watch a feed. Deepen the latch, check for tongue-tie and prematurity.' });
  if (i.actH > 72) out.push({ id: 'late', title: 'Late secretory activation', why: `Milk arrives at ${i.actH} hours, past the 72-hour mark. Think obesity, first birth, diabetes, large baby, retained placenta, severe hemorrhage.`, fix: 'Keep removing milk, weigh daily, small top-ups until it arrives.' });
  if (i.bottles > 0) out.push({ id: 'bottle', title: 'Bottles in place of feeds', why: `${i.bottles} feed${i.bottles === 1 ? '' : 's'} a day no longer empty the breast, so supply follows down.`, fix: 'Pump whenever a bottle is given, or bring the feed back to the breast.' });
  return out;
}
/** Prolactin over 24 hours, relative units: peak 45 minutes after latch, then a fall toward baseline. */
export function prolactinDay(feeds: number): { pts: [number, number][]; mean: number } {
  const n = Math.round(clamp(feeds, 1, 16)); const gap = 24 / n; const pts: [number, number][] = [];
  let carry = 30; let sum = 0; let k = 0;
  const val = (tau: number, start: number) => (tau < 0.75 ? start + (100 - start) * (tau / 0.75) : 22 + 78 * Math.exp(-(tau - 0.75) / 1.65));
  const last = val(gap, 30); carry = last;
  for (let t = 0; t <= 24.001; t += 0.125) { const tau = t % gap; const v = val(tau, carry); pts.push([r2(t), r1(v)]); sum += v; k++; }
  return { pts, mean: Math.round(sum / k) };
}

/* ───────────── drugs in milk ───────────── */

export interface MilkDrug { id: string; name: string; milk: number; dose: number; back: boolean; range: string; note: string; veto?: string }
/** Milk levels in mcg/L. `back` marks levels worked back from a published relative infant dose at a 70 kg weight. */
export const MILK_DRUGS: MilkDrug[] = [
  { id: 'sertraline', name: 'Sertraline', milk: 87, dose: 100, back: false, range: '0.2 to 2.4%', note: 'A first choice while breastfeeding.' },
  { id: 'paroxetine', name: 'Paroxetine', milk: 63, dose: 30, back: false, range: '0.1 to 4.3%', note: 'Low exposure and a short half-life. Hard to stop quickly.' },
  { id: 'citalopram', name: 'Citalopram', milk: 119, dose: 20, back: false, range: '0.7 to 7.9%', note: 'Continue if it works. Watch for sleepiness and poor feeding.' },
  { id: 'ibuprofen', name: 'Ibuprofen', milk: 1486, dose: 2400, back: true, range: '0.65%', note: 'First choice for pain and mastitis.' },
  { id: 'zuranolone', name: 'Zuranolone', milk: 17, dose: 50, back: true, range: 'mean 0.36%, highest under 1%', note: 'The dose in milk is tiny. The bigger risk is a sedated mother: another adult should handle the baby at night.' },
  { id: 'lamotrigine', name: 'Lamotrigine', milk: 3400, dose: 400, back: true, range: '9.2% (95% CI 7.4 to 10.9)', note: 'Near the line. Watch for rash, sleepiness and poor weight gain.' },
  { id: 'lithium', name: 'Lithium carbonate', milk: 10450, dose: 900, back: true, range: 'mean 12.2%', note: 'Over the line. Feed only with checks of infant lithium level, thyroid and kidney function, and stop during dehydration.' },
  { id: 'codeine', name: 'Codeine', milk: 100, dose: 120, back: false, range: 'not a guide here', note: 'The example level is illustrative.', veto: 'Avoid whatever the percentage. A fast metabolizer turns codeine into morphine and the infant can stop breathing. FDA advises against codeine and tramadol in breastfeeding.' },
];
export function readRid(pct: number, preterm: boolean, veto?: string): { tone: ToneName; title: string; text: string } {
  if (veto) return { tone: 'stop', title: 'Avoid this drug while breastfeeding', text: veto };
  if (pct < 10) return preterm
    ? { tone: 'warn', title: 'Under 10%, but this baby clears drugs slowly', text: 'A preterm or newborn liver and kidney can let a drug build up. Pick the option with the lowest dose in milk and a short half-life, and watch feeding and alertness.' }
    : { tone: 'ok', title: 'Under 10%: usually compatible', text: 'Continue the drug and the breastfeeding. Watch weight gain and alertness.' };
  return { tone: 'warn', title: '10% or more: weigh it up', text: 'Look for an alternative with a lower dose in milk. If the drug is essential, plan infant checks with the pediatric team. The 10% line is a convention, not a proven safety limit.' };
}

/* ───────────── mood ───────────── */

export type MoodKey = 'tearful' | 'low' | 'function' | 'worry' | 'unwanted' | 'checking' | 'delusion' | 'confused' | 'highEnergy' | 'flashback' | 'selfHarm';
export interface MoodResult { id: string; dx: string; tone: ToneName; when: string; why: string[]; plan: string[]; src: string[] }
export function moodRead(day: number, on: Partial<Record<MoodKey, boolean>>): MoodResult {
  const why: string[] = []; const harm = !!on.selfHarm;
  const harmPlan = 'Thoughts of self-harm: ask directly about plan and intent now, stay with her, and do not let her leave without a plan.';
  if (on.delusion || (on.confused && on.highEnergy)) {
    if (on.delusion) why.push('False beliefs or voices: insight is lost.');
    if (on.confused) why.push('Confusion: this swings by the hour in postpartum psychosis and also marks medical illness.');
    if (on.highEnergy) why.push('High energy with no need for sleep: a manic picture.');
    if (day <= 14) why.push(`Day ${day} lies in the peak window, days 1 to 14.`);
    return { id: 'psychosis', dx: 'Postpartum psychosis until proven otherwise', tone: 'stop', when: 'Emergency care now', why, src: ['pp-psych23', 'pp-mghpsych'], plan: ['Never alone with the baby. Another adult holds the baby.', 'Admit. Look for infection, low glucose, thyroid disease and eclampsia.', 'Benzodiazepine, antipsychotic and lithium in steps. ECT if they fail.', ...(harm ? [harmPlan] : [])] };
  }
  if (on.confused) return { id: 'delirium', dx: 'Confusion: medical illness first', tone: 'stop', when: 'Emergency care now', why: ['New confusion after birth is sepsis, eclampsia, stroke or psychosis until excluded.'], plan: ['Vital signs, glucose, oxygen, blood pressure.', 'Sepsis screen and neurologic examination, then psychiatric review.'], src: ['pp-cmqcc25', 'pp-psych23'] };
  if (on.highEnergy) return { id: 'bipolar', dx: 'Possible mania or hypomania', tone: 'stop', when: 'Same-day psychiatric advice', why: ['High energy with little need for sleep is not normal new-parent tiredness.', 'Bipolar disorder raises the risk of admission about 23 times in the first 30 days.'], plan: ['No antidepressant alone: it can worsen mania.', 'Protect sleep tonight, with someone else feeding the baby.', ...(harm ? [harmPlan] : [])], src: ['pp-howard20', 'pp-lifeline'] };
  if (harm) return { id: 'harm', dx: 'Thoughts of self-harm: safety first, label later', tone: 'stop', when: 'Assess today, before she leaves', why: ['This answer outranks every other feature and every total score.'], plan: [harmPlan, 'Any plan, intent or no safe adult at home: emergency psychiatric care.', 'Then treat the depression or anxiety underneath.', 'US help lines: 988, or 1-833-852-6262 for mothers.'], src: ['pp-lifeline', 'pp-hotline'] };
  if (on.unwanted) {
    why.push('The thoughts are unwanted and frightening to her: insight is kept.');
    if (on.checking) why.push('Checking or avoiding is the compulsion that eases the fear.');
    return { id: 'ocd', dx: 'Obsessive-compulsive disorder, likely', tone: 'warn', when: 'Within days', why, plan: ['Tell her plainly: these thoughts are a known symptom, and mothers with OCD are not at raised risk of harming the baby.', 'Exposure-based therapy, an SSRI, or both.', 'Check once more that she does not believe the thoughts. If she does, this is psychosis.', ...(on.low ? ['Low mood is common alongside. Score it.'] : [])], src: ['pp-ocd22'] };
  }
  if (on.low && (on.function || day > 14)) {
    why.push(on.function ? 'Loss of pleasure or low mood with loss of function.' : 'Low mood past day 14.');
    if (day <= 14) why.push('This early, function decides: the blues leave it intact.');
    return { id: 'depression', dx: 'Perinatal depression, likely', tone: 'warn', when: 'Interview today, treatment this week', why, plan: ['Score the EPDS or PHQ-9 and read the self-harm item by itself.', 'Ask about past mania.', 'Therapy, a drug, or both by severity. Check TSH when tiredness or palpitations stand out.', ...(on.worry ? ['Anxiety travels with depression. The same therapy and SSRIs treat both.'] : []), ...(on.flashback ? ['Screen for PTSD as well.'] : [])], src: ['pp-lifeline', 'pp-statppd'] };
  }
  if (on.flashback) return { id: 'ptsd', dx: day < 30 ? 'Acute stress after birth' : 'Birth-related PTSD, possible', tone: 'warn', when: day < 30 ? 'Contact within a week' : 'Within 1 to 2 weeks', why: ['Flashbacks, nightmares or avoidance tied to the birth.', day < 30 ? 'PTSD needs a month of symptoms.' : 'PTSD affects 4.7% of mothers after birth.'], plan: ['Let her tell the story and go through the notes with her.', 'Trauma-focused therapy if it lasts beyond a month.', 'Plan the next birth early.'], src: ['pp-ptsd22'] };
  if (on.worry || on.checking) return { id: 'anxiety', dx: 'Anxiety disorder, possible', tone: 'warn', when: 'Within 1 to 2 weeks', why: ['Worry that cannot be switched off.', on.checking ? 'Repeated checking: ask what thought drives it.' : 'Generalized anxiety affects 6 to 8% in the first 6 months.'], plan: ['Ask about unwanted thoughts. Few mothers offer them unasked.', 'Cognitive behavioral therapy, with an SSRI if it limits her life.', 'Racing heart as well? Check TSH.'], src: ['pp-howard20', 'pp-ocd22'] };
  if (on.tearful || on.low) {
    if (day <= 14) return { id: 'blues', dx: 'Postpartum blues', tone: 'ok', when: 'Recheck at 2 weeks', why: [`Mood swings on day ${day}, with function kept.`, 'About 4 in 10 mothers have them, worst on days 3 to 5.'], plan: ['Explain, arrange sleep and help at home.', 'If still low after day 14, or function slips, assess for depression.'], src: ['pp-statppd', 'pp-howard20'] };
    return { id: 'late', dx: 'Too late for the blues', tone: 'warn', when: 'Screen today', why: [`Tearful on day ${day}. The blues end by day 14.`], plan: ['Do the EPDS and an interview.'], src: ['pp-statppd'] };
  }
  if (on.function) return { id: 'function', dx: 'Not coping, cause unclear', tone: 'info', when: 'Assess today', why: ['Loss of function without low mood can be anemia, infection, thyroid disease, exhaustion or partner violence.'], plan: ['Examine her, check blood count and TSH, and ask about safety at home.'], src: ['pp-aafp19', 'pp-thyroid18'] };
  return { id: 'none', dx: 'Nothing selected', tone: 'info', when: 'Tap what you see', why: ['Choose the features the patient has.'], plan: ['Screen every mother, because most do not volunteer symptoms.'], src: ['pp-uspstf23'] };
}
export const MOOD_WINDOWS: { id: string; name: string; from: number; to: number; hue: number }[] = [
  { id: 'blues', name: 'Blues', from: 2, to: 14, hue: 190 },
  { id: 'psychosis', name: 'Psychosis', from: 1, to: 28, hue: 350 },
  { id: 'depression', name: 'Depression', from: 14, to: 365, hue: 170 },
  { id: 'anxiety', name: 'Anxiety', from: 1, to: 365, hue: 45 },
  { id: 'ocd', name: 'OCD', from: 1, to: 365, hue: 275 },
  { id: 'ptsd', name: 'PTSD', from: 30, to: 365, hue: 25 },
];

export interface TreatIn { sev: 'mild' | 'moderate' | 'severe'; past: 'none' | 'ssri' | 'failed'; mania: boolean; nursing: boolean; months: number; earlyOnset: boolean; helper: boolean }
export interface TreatOption { name: string; fit: 'first' | 'good' | 'later' | 'no'; when: string; how: string; milk: string; why: string }
export function treatPlan(i: TreatIn): { head: string; tone: ToneName; options: TreatOption[] } {
  if (i.mania) return { head: 'Stop: past mania changes everything', tone: 'stop', options: [
    { name: 'Psychiatric advice before any antidepressant', fit: 'first', when: 'Today', how: 'Confirm the history. Bipolar depression needs a mood stabilizer or a suitable antipsychotic.', milk: 'Choice of drug decides', why: 'An antidepressant alone can set off mania, mixed states or rapid cycling.' },
    { name: 'Therapy and protected sleep', fit: 'good', when: 'Start now', how: 'Someone else takes one night feed.', milk: 'No drug', why: 'Sleep loss triggers relapse. 66% relapse after birth without medication, 23% with it.' },
    { name: 'SSRI alone', fit: 'no', when: '-', how: 'Do not start.', milk: '-', why: 'Risk of mania.' },
  ] };
  const o: TreatOption[] = [];
  const zOk = i.earlyOnset && i.months <= 12 && i.sev !== 'mild';
  o.push({ name: 'Therapy (cognitive behavioral or interpersonal)', fit: i.sev === 'mild' ? 'first' : 'good', when: 'Weeks', how: 'Weekly sessions, in person or by video.', milk: 'No drug', why: i.sev === 'mild' ? 'First treatment for mild illness.' : 'Add to a drug at this severity. Too slow alone.' });
  o.push({
    name: i.past === 'ssri' ? 'The SSRI that worked before' : i.past === 'failed' ? 'Switch: another SSRI or an SNRI' : 'Sertraline or escitalopram',
    fit: i.sev === 'mild' ? 'later' : 'first', when: 'Score at 4 weeks',
    how: i.past === 'ssri' ? 'Return to the dose that worked, in steps.' : i.past === 'failed' ? 'Check first that the last trial reached a full dose for at least 4 weeks.' : 'Sertraline 25 mg, 50 after 4 days, 100 after 7 more, up to 200 mg.',
    milk: i.nursing ? 'Sertraline 0.2 to 2.4% of the maternal dose' : 'Not breastfeeding', why: 'First-line drug class. Continue 6 to 12 months after remission.',
  });
  o.push({
    name: 'Zuranolone 50 mg nightly for 14 days', fit: !zOk ? 'no' : i.sev === 'severe' ? (i.helper ? 'first' : 'later') : 'later', when: 'Measured benefit at day 15',
    how: 'With a fatty evening meal. No driving for 12 hours. Contraception to 1 week after.',
    milk: i.nursing ? 'Mean 0.36%, highest under 1%' : 'Not breastfeeding',
    why: !zOk ? (i.sev === 'mild' ? 'Studied in severe depression, not mild.' : i.months > 12 ? 'Eligibility ends 12 months after birth.' : 'Studied when depression began in the third trimester or within 4 weeks of birth.') : i.helper ? '4 points better than placebo at day 15 on a depression scale. No comparison with SSRIs, and no data past day 45.' : 'Sleepiness hit 36%. Needs another adult at night to handle the baby.',
  });
  if (i.sev === 'severe') o.push({ name: 'Electroconvulsive therapy', fit: 'later', when: 'Scored after each week', how: 'For psychosis, refusal of food or drink, or failure of drugs.', milk: 'Plan feeds with the anesthesia team', why: 'Works when drugs do not.' });
  const rank = { first: 0, good: 1, later: 2, no: 3 };
  o.sort((a, b) => rank[a.fit] - rank[b.fit]);
  return { head: i.sev === 'mild' ? 'Therapy first, keep a drug in reserve' : i.sev === 'moderate' ? 'A drug and therapy' : 'Drug and therapy now, with psychiatric input', tone: i.sev === 'severe' ? 'stop' : i.sev === 'moderate' ? 'warn' : 'ok', options: o };
}
/** Sertraline steps (Lifeline for Moms): day and dose. */
export const SERTRALINE_STEPS: [number, number][] = [[0, 25], [4, 25], [4, 50], [11, 50], [11, 100], [28, 100]];

/* ───────────── fever ───────────── */

export type Site = 'uterus' | 'wound' | 'breast' | 'flank' | 'chest' | 'leg';
export interface FeverIn { day: number; route: 'vaginal' | 'planned' | 'labored'; sites: Partial<Record<Site, boolean>>; shock: boolean; pain: boolean; abxH: number }
export interface FeverCause { id: string; name: string; w: number; why: string[]; tests: string; treat: string }
const inR = (d: number, a: number, b: number) => d >= a && d <= b;
export function rankFever(i: FeverIn): FeverCause[] {
  const s = i.sites; const cs = i.route !== 'vaginal';
  const mk = (id: string, name: string, base: number, tests: string, treat: string) => ({ id, name, w: base, why: [] as string[], tests, treat });
  const add = (c: FeverCause, w: number, t: string) => { c.w += w; c.why.push(t); };
  const endo = mk('endo', i.day > 7 ? 'Late endometritis or retained tissue' : 'Endometritis', 1, i.day > 7 ? 'Examination, blood count, pelvic ultrasound for retained tissue, chlamydia and gonorrhea tests.' : 'Clinical diagnosis. Blood count; blood cultures if very ill.', 'Clindamycin 900 mg IV every 8 h + gentamicin 5 mg/kg IV every 24 h. Add ampicillin 2 g every 6 h if no better at 48 h.');
  if (s.uterus) add(endo, 6, 'Tender uterus or foul lochia.');
  if (inR(i.day, 1, 7)) add(endo, 2, 'Days 1 to 7 are its usual window.');
  if (i.route === 'labored') add(endo, 2, 'Cesarean after labor: 5 to 10%.'); else if (i.route === 'planned') add(endo, 0.8, 'Scheduled cesarean: about 3%.');
  if (i.abxH >= 48) { endo.w *= 0.35; endo.why.push('Correct drugs for 48 hours should have worked.'); }
  const gas = mk('gas', 'Group A streptococcal sepsis', 0.3, 'Blood and vaginal cultures, lactate, organ tests. Do not wait for them.', 'Broad cover within the hour, then penicillin G + clindamycin. Early surgery. Tell the pediatric team.');
  if (i.shock) add(gas, 5, 'Shock or organ injury.');
  if (i.pain) add(gas, 4, 'Pain out of proportion to the findings.');
  if (i.day <= 4 && (i.shock || i.pain)) add(gas, 2, 'Onset in the first days.');
  const wound = mk('wound', cs ? 'Cesarean wound infection' : 'Perineal wound infection', 0.4, 'Probe and culture. Check that the fascia is intact.', 'Open and drain any pus. Antibiotic against staphylococci and streptococci when cellulitis spreads.');
  if (s.wound) add(wound, 6, 'Red, open or draining wound.');
  if (inR(i.day, 4, 7)) add(wound, 1.5, 'Days 4 to 7 are the peak.');
  if (cs) add(wound, 1, '3 to 15% of cesareans.');
  const nec = mk('nec', 'Necrotizing soft-tissue infection', 0.1, 'Surgical exploration. Imaging must not delay it.', 'Debridement now. Vancomycin + piperacillin-tazobactam, plus clindamycin.');
  if (s.wound && i.pain) add(nec, 6, 'Wound with pain beyond its edges.');
  if (s.wound && i.shock) add(nec, 5, 'Wound with shock.');
  const pyelo = mk('pyelo', 'Pyelonephritis', 0.5, 'Urinalysis and urine culture.', 'Ceftriaxone 1 to 2 g IV every 12 to 24 h until afebrile 48 h, then oral. 7 to 14 days in all.');
  if (s.flank) add(pyelo, 7, 'Flank tenderness.');
  if (i.day <= 7) add(pyelo, 0.7, 'Catheters and retention in the first week.');
  const mast = mk('mast', i.abxH >= 48 && s.breast ? 'Breast abscess' : 'Mastitis', 0.3, i.abxH >= 48 && s.breast ? 'Breast ultrasound, aspirate and culture.' : 'Clinical. Milk culture if no better at 48 h.', i.abxH >= 48 && s.breast ? 'Drain. Keep feeding from that breast.' : 'Keep feeding, ice, NSAID. Dicloxacillin or cephalexin 500 mg 4 times a day if bacterial.');
  if (s.breast) add(mast, inR(i.day, 0, 5) ? 3 : 7, inR(i.day, 0, 5) ? 'Breast redness, though early for mastitis.' : 'Red, tender wedge.');
  if (i.day >= 7) add(mast, 0.8, 'Usual from the second week on.');
  const fill = mk('fill', 'Milk coming in', 0.1, 'None if the examination is clean. Recheck in 12 to 24 h.', 'Feed often, ice, ibuprofen. The fever should pass within a day.');
  if (inR(i.day, 2, 4)) add(fill, 1.4, 'Brief fever near day 3 can come with breast filling.');
  if (s.breast && inR(i.day, 2, 5)) add(fill, 3, 'Both breasts full and tender.');
  if (i.shock || i.pain) fill.w *= 0.1;
  const chest = mk('chest', 'Pneumonia or pulmonary embolism', 0.3, 'Oxygen saturation, chest film, CT angiogram if no pneumonia.', 'Pneumonia: antibiotics by local guideline. Embolism: anticoagulate.');
  if (s.chest) add(chest, 6, 'Cough, crackles or breathlessness.');
  if (s.chest && s.leg) add(chest, 3, 'Swollen leg as well: embolism.');
  if (cs && i.day <= 3) add(chest, 0.6, 'Surgery and anesthesia.');
  const dvt = mk('dvt', 'Deep vein thrombosis', 0.2, 'Compression ultrasound, including the iliac veins.', 'Low-molecular-weight heparin at treatment dose.');
  if (s.leg) add(dvt, 6, 'Swollen or painful leg.');
  const spt = mk('spt', 'Septic pelvic thrombophlebitis', 0.1, 'Contrast CT or MRI. Often normal.', 'Continue antibiotics and add therapeutic heparin.');
  const abs = mk('abs', 'Pelvic abscess or infected hematoma', 0.1, 'Contrast CT or ultrasound.', 'Drain it. Keep antibiotics with anaerobic cover.');
  if (i.abxH >= 48) { add(spt, i.shock ? 1.5 : 4, `Fever after ${i.abxH} hours of correct drugs.`); add(abs, 4, `Fever after ${i.abxH} hours of correct drugs.`); if (cs) { add(abs, 1, 'More common after surgery.'); add(spt, 0.8, 'More common after cesarean.'); } }
  const out = [endo, gas, wound, nec, pyelo, mast, fill, chest, dvt, spt, abs];
  const tot = out.reduce((a, c) => a + c.w, 0) || 1;
  return out.map((c) => ({ ...c, w: Math.round((c.w / tot) * 100) })).sort((a, b) => b.w - a.w);
}

/* ───────────── sepsis hour ───────────── */

export interface Vit { t: number; temp: number; hr: number; rr: number; sys: number; dia: number; spo2: number; lac: number }
export type SepAct = 'help' | 'cultures' | 'labs' | 'abx' | 'fluid' | 'pressor' | 'source' | 'para' | 'ct' | 'wait';
export const SEP_ACTS: { id: SepAct; label: string; min: number; once: boolean }[] = [
  { id: 'help', label: 'Call for help', min: 1, once: true },
  { id: 'cultures', label: 'Blood and site cultures', min: 4, once: true },
  { id: 'labs', label: 'Lactate and organ tests', min: 3, once: true },
  { id: 'abx', label: 'Broad IV antibiotics', min: 5, once: true },
  { id: 'fluid', label: '500 mL balanced crystalloid', min: 8, once: false },
  { id: 'pressor', label: 'Start norepinephrine', min: 5, once: true },
  { id: 'source', label: 'Find the source: examine, scan', min: 8, once: true },
  { id: 'para', label: 'Acetaminophen and wait', min: 20, once: true },
  { id: 'ct', label: 'Send to CT before treatment', min: 30, once: true },
  { id: 'wait', label: 'Recheck in 10 minutes', min: 10, once: false },
];
export interface Scen { id: string; name: string; story: string; start: Vit; shock: number; fluidGain: number; source: string }
export const SCENS: Scen[] = [
  { id: 'gas', name: 'Shock at 26 hours', story: '26 hours after vaginal birth. Severe belly pain, vomiting, mottled skin.', start: { t: 0, temp: 36.1, hr: 134, rr: 29, sys: 80, dia: 42, spo2: 92, lac: 4.8 }, shock: 1, fluidGain: 2.2, source: 'Uterus: soft, pain out of proportion. Group A streptococcus suspected. Surgeon called.' },
  { id: 'endo', name: 'Fever on day 2', story: 'Day 2 after cesarean in labor. Rigors, foul lochia.', start: { t: 0, temp: 39.2, hr: 122, rr: 26, sys: 88, dia: 50, spo2: 95, lac: 3.1 }, shock: 0.45, fluidGain: 4, source: 'Tender uterus, retained tissue on ultrasound. Evacuation booked.' },
  { id: 'pyelo', name: 'Rigors on day 1', story: 'Day 1 after vaginal birth with a catheter. Shivering, right flank pain.', start: { t: 0, temp: 39.0, hr: 118, rr: 25, sys: 102, dia: 60, spo2: 97, lac: 1.6 }, shock: 0.2, fluidGain: 3, source: 'Flank tenderness, cloudy urine. Pyelonephritis.' },
];
/** Vitals drift worse without treatment and recover with antibiotics, fluid and vasopressor. Deterministic. */
export function sepsisRun(sc: Scen, acts: SepAct[]): { trace: Vit[]; now: Vit; times: Partial<Record<SepAct, number>>; fluid: number } {
  let v = { ...sc.start }; const trace: Vit[] = [v]; const times: Partial<Record<SepAct, number>> = {}; let fluid = 0; let abxAt: number | null = null; let pressor = false;
  const push = (n: number) => {
    for (let k = 0; k < n; k++) {
      const t = v.t + 1; const cover = abxAt !== null ? Math.min(1, (t - abxAt) / 40) : 0;
      const wob = Math.sin(t * 1.7) * 0.8 + Math.sin(t * 0.6) * 0.7;
      const drift = sc.shock * (1 - cover * 1.1);
      const sys = clamp(v.sys - drift * 0.32 + (pressor && v.sys < 106 ? 2.4 : 0), 52, 125);
      v = { t, temp: clamp(v.temp + (sc.start.temp > 37 ? 0.004 - cover * 0.012 : 0.006), 35, 40.5), hr: clamp(v.hr + drift * 0.3 - cover * 0.35 + wob * 0.25, 80, 165), rr: clamp(v.rr + drift * 0.07 - cover * 0.07, 14, 44), sys, dia: clamp(sys * 0.56, 26, 78), spo2: clamp(v.spo2 - drift * 0.05 + cover * 0.03, 82, 99), lac: clamp(v.lac + drift * 0.03 - (v.sys >= 95 ? 0.03 : 0), 0.9, 12) };
      trace.push(v);
    }
  };
  for (const a of acts) {
    const def = SEP_ACTS.find((x) => x.id === a); if (!def) continue;
    push(def.min);
    if (times[a] === undefined) times[a] = v.t;
    if (a === 'abx') abxAt = v.t;
    if (a === 'pressor') pressor = true;
    if (a === 'fluid') { fluid += 500; const gain = sc.fluidGain * (fluid <= 2000 ? 1 : 0.2); v = { ...v, sys: clamp(v.sys + gain, 52, 125), hr: clamp(v.hr - gain * 0.9, 80, 165), spo2: clamp(v.spo2 - (fluid > 2500 ? 2 : 0), 82, 99) }; v = { ...v, dia: clamp(v.sys * 0.56, 26, 78) }; trace[trace.length - 1] = v; }
  }
  return { trace, now: v, times, fluid };
}
export function sepsisScreen(v: Vit, labs: boolean): { signs: { label: string; hit: boolean }[]; organs: { label: string; hit: boolean; unknown?: boolean }[]; positive: boolean; sepsis: boolean } {
  const map = meanPressure(v.sys, v.dia);
  const signs = [
    { label: `Temperature ${v.temp.toFixed(1)} °C`, hit: v.temp < 36 || v.temp >= 38 },
    { label: `Pulse ${Math.round(v.hr)}`, hit: Math.round(v.hr) > 110 },
    { label: `Breathing ${Math.round(v.rr)}`, hit: Math.round(v.rr) > 24 },
  ];
  const organs = [
    { label: `Pressure ${Math.round(v.sys)}/${Math.round(v.dia)}, MAP ${Math.round(map)}`, hit: Math.round(v.sys) < 85 || Math.round(map) < 65 },
    { label: `Oxygen saturation ${Math.round(v.spo2)}%`, hit: Math.round(v.spo2) < 92 },
    { label: labs ? `Lactate ${v.lac.toFixed(1)} mmol/L` : 'Lactate not sent', hit: labs && v.lac > 2, unknown: !labs },
  ];
  return { signs, organs, positive: signs.filter((x) => x.hit).length >= 2, sepsis: organs.some((x) => x.hit) };
}
export function sepsisDebrief(sc: Scen, acts: SepAct[], idealKg: number): { ok: boolean; text: string }[] {
  const r = sepsisRun(sc, acts); const t = r.times; const goal = fluidTarget(idealKg); const map = Math.round(meanPressure(r.now.sys, r.now.dia));
  const hypo = r.trace.some((v) => Math.round(meanPressure(v.sys, v.dia)) < 65 || Math.round(v.sys) < 85);
  const out: { ok: boolean; text: string }[] = [];
  out.push(t.abx !== undefined && t.abx <= 60 ? { ok: true, text: `Antibiotics in at minute ${t.abx}, inside the hour.` } : { ok: false, text: t.abx === undefined ? 'No antibiotics given. They belong within 60 minutes.' : `Antibiotics at minute ${t.abx}, past the hour.` });
  out.push(t.cultures !== undefined && (t.abx === undefined || t.cultures < t.abx) ? { ok: true, text: 'Cultures before the first dose.' } : { ok: false, text: t.cultures === undefined ? 'No cultures taken.' : 'Cultures came after the first dose, so the yield falls.' });
  out.push(t.labs !== undefined ? { ok: true, text: 'Lactate and organ tests sent. Repeat a raised lactate every 2 hours.' } : { ok: false, text: 'No lactate: hidden organ injury would be missed.' });
  if (hypo) out.push(r.fluid >= Math.min(1000, goal) && r.fluid <= goal + 500 ? { ok: true, text: `${r.fluid} mL given. The 3-hour target is ${goal} mL.` } : { ok: false, text: r.fluid > goal + 500 ? `${r.fluid} mL is past the ${goal} mL target. The lungs pay for it.` : `Only ${r.fluid} mL for low pressure. Aim for 1 to 2 L early, ${goal} mL within 3 hours.` });
  else out.push(r.fluid <= 1000 ? { ok: true, text: 'Pressure held, so large boluses were not needed.' } : { ok: false, text: 'Pressure was never low. This much fluid was not needed.' });
  if (hypo && r.fluid >= 1000 && t.pressor === undefined && map < 65) out.push({ ok: false, text: `MAP is still ${map} after fluid. Norepinephrine was due.` });
  if (t.pressor !== undefined) out.push(r.fluid >= 500 || sc.shock > 0.8 ? { ok: true, text: 'Norepinephrine for low pressure: the right first vasopressor.' } : { ok: false, text: 'Vasopressor before any fluid in a patient who may only have needed volume.' });
  out.push(t.source !== undefined ? { ok: true, text: `Source: ${sc.source}` } : { ok: false, text: 'The source was not sought. Without control, drugs fail.' });
  if (t.para !== undefined) out.push({ ok: false, text: 'Acetaminophen and a wait cost 20 minutes and hid the fever.' });
  if (t.ct !== undefined && (t.abx === undefined || t.ct < t.abx)) out.push({ ok: false, text: 'CT before antibiotics cost 30 minutes.' });
  return out;
}

/* ───────────── headache ───────────── */

export interface HeadIn { posture: 'upright' | 'same' | 'lying'; day: number; sys: number; dia: number; neuraxial: 'none' | 'epidural' | 'puncture'; sudden: boolean; focal: boolean; fever: boolean; migraine: boolean }
export interface HeadCause { id: 'pre' | 'pdph' | 'cvt' | 'migraine' | 'tension' | 'sah' | 'mening'; name: string; w: number; why: string[]; next: string }
export function rankHeadache(i: HeadIn): HeadCause[] {
  const mk = (id: HeadCause['id'], name: string, w: number, next: string): HeadCause => ({ id, name, w, why: [], next });
  const add = (c: HeadCause, w: number, t: string) => { c.w += w; c.why.push(t); };
  const pre = mk('pre', 'Preeclampsia or eclampsia', 0.8, i.sys >= 160 || i.dia >= 110 ? 'Repeat in 15 minutes. If confirmed, treat within the hour and give magnesium. Blood count, liver tests, creatinine, urine protein.' : 'Repeat the pressure. Blood count, liver tests, creatinine, urine protein.');
  if (i.sys >= 160 || i.dia >= 110) add(pre, 11, 'Severe-range pressure.'); else if (i.sys >= 140 || i.dia >= 90) add(pre, 6, 'Pressure of 140/90 or more.');
  if (i.day <= 10) add(pre, 0.8, 'Most cases come in the first days after birth.');
  const pdph = mk('pdph', 'Postdural puncture headache', 0.1, 'Acetaminophen, NSAID, fluids, caffeine up to 300 mg/day if breastfeeding. Blood patch if she cannot care for the baby.');
  if (i.neuraxial !== 'none') {
    if (i.posture === 'upright') add(pdph, 5, 'Worse upright, better lying flat.');
    if (i.neuraxial === 'puncture') add(pdph, 2.5, 'The dura was punctured.'); else add(pdph, 0.8, 'A small puncture can go unnoticed.');
    if (i.day > 5) { pdph.w *= 0.45; pdph.why.push('Past day 5, which counts against a new one.'); }
    if (i.posture !== 'upright') { pdph.w *= 0.25; pdph.why.push('Not postural, which counts against it.'); }
  }
  const cvt = mk('cvt', 'Cerebral venous thrombosis', 0.7, 'CT or MR venography today. If confirmed, therapeutic heparin even with a bleed.');
  if (i.posture === 'lying') add(cvt, 4, 'Worse lying down: pressure in the head is high.');
  if (i.focal) add(cvt, 4.5, 'Focal sign, seizure or confusion.');
  if (i.neuraxial === 'puncture' && i.posture !== 'upright') add(cvt, 1.5, 'A spinal headache that lost its posture is a known disguise.');
  const mig = mk('migraine', 'Migraine', 0.6, 'Acetaminophen, NSAID, metoclopramide. Reconsider if it differs from her usual attacks.');
  if (i.migraine) add(mig, 4, 'Known migraine.');
  if (i.sys >= 140 || i.dia >= 90) mig.w *= 0.4;
  const ten = mk('tension', 'Tension headache', 1.6, 'Acetaminophen, NSAID, sleep. Review if it lasts or changes.');
  if (i.posture === 'same' && !i.focal && !i.sudden && !i.fever) add(ten, 2.4, 'No warning features. The commonest cause (39% in one series).');
  const sah = mk('sah', 'Bleed or vessel spasm', 0.2, 'CT and vessel imaging now.');
  if (i.sudden) add(sah, 9, 'Peak pain within a minute.');
  if (i.focal && i.sudden) add(sah, 2, 'Focal sign with sudden onset.');
  const men = mk('mening', 'Meningitis', 0.1, 'Blood cultures, antibiotics, then lumbar puncture.');
  if (i.fever) add(men, 5, 'Fever with headache.');
  if (i.fever && i.neuraxial !== 'none') add(men, 2, 'Recent needle near the spine.');
  if (i.fever && i.focal) add(men, 1.5, 'Confusion or focal sign.');
  const all = [pre, pdph, cvt, mig, ten, sah, men];
  const flagged = i.sudden || i.focal || i.fever || i.posture === 'lying' || i.sys >= 140 || i.dia >= 90;
  if (flagged) { ten.w *= 0.3; mig.w *= 0.5; }
  const tot = all.reduce((a, c) => a + c.w, 0) || 1;
  return all.map((c) => ({ ...c, w: Math.round((c.w / tot) * 100) })).sort((a, b) => b.w - a.w);
}
export function headFlags(i: HeadIn): string[] {
  const f: string[] = [];
  if (i.sys >= 160 || i.dia >= 110) f.push('Severe pressure'); else if (i.sys >= 140 || i.dia >= 90) f.push('Raised pressure');
  if (i.sudden) f.push('Sudden onset'); if (i.focal) f.push('Focal sign'); if (i.fever) f.push('Fever'); if (i.posture === 'lying') f.push('Worse lying down');
  if (i.neuraxial !== 'none' && i.posture === 'upright' && i.day > 5) f.push('Began after day 5');
  return f;
}

const BASE: MilkIn = { feeds: 10, transfer: 90, actH: 60, bottles: 0, cesarean: false, fixDay: 14, fixWake: false, fixLatch: false, fixPump: false };
const run = milkSim(BASE);
const FEV: FeverIn = { day: 2, route: 'labored', sites: { uterus: true }, shock: false, pain: false, abxH: 0 };
const HEAD: HeadIn = { posture: 'upright', day: 2, sys: 118, dia: 74, neuraxial: 'puncture', sudden: false, focal: false, fever: false, migraine: false };
export const TESTS: SelfTest[] = [
  ['pp: infant dose 200 mcg/L = 30 mcg/kg/day', relativeInfantDose(200, 100, 70).infant, 30, 0.001],
  ['pp: relative infant dose 200 mcg/L, 100 mg, 70 kg', relativeInfantDose(200, 100, 70).pct, 2.1, 0.001],
  ['pp: relative infant dose sertraline', relativeInfantDose(87, 100, 70).pct, 0.9135, 0.001],
  ['pp: lithium example near 12.2%', relativeInfantDose(10450, 900, 70).pct, 12.2, 0.1],
  ['pp: zuranolone example near 0.36%', relativeInfantDose(17, 50, 70).pct, 0.357, 0.01],
  ['pp: weight loss 3300 to 2940 g', weightLossPct(3300, 2940), 10.909, 0.001],
  ['pp: mean pressure 84/46', meanPressure(84, 46), 58.667, 0.001],
  ['pp: fluid 30 mL/kg at 60 kg', fluidTarget(60), 1800, 0],
  ['pp: EPDS 14 mild', epdsBand(14).id === 'mild' ? 1 : 0, 1, 0],
  ['pp: EPDS 15 moderate', epdsBand(15).id === 'moderate' ? 1 : 0, 1, 0],
  ['pp: EPDS 20 severe', epdsBand(20).id === 'severe' ? 1 : 0, 1, 0],
  ['pp: EPDS predictive value, cut-off 11, 10% prevalence', screen100(10, 0.81, 0.88).ppv, 0.4286, 0.001],
  ['pp: model milk on day 5 near 498', run.day5, 498, 70],
  ['pp: model milk on day 8 near 650', run.supply[32][1], 650, 60],
  ['pp: model weight loss at 48 h near 7.1', -run.weight[8][1], 7.1, 0.8],
  ['pp: model weight loss at 24 h near 4.2', -run.weight[4][1], 4.2, 0.6],
  ['pp: model weight loss at 72 h near 6.4', run.loss72, 6.4, 1],
  ['pp: fever ranking, endometritis first', rankFever(FEV)[0].id === 'endo' ? 1 : 0, 1, 0],
  ['pp: fever ranking, past 72 h of drugs, pocket or clot first', ['spt', 'abs'].includes(rankFever({ ...FEV, sites: {}, abxH: 72 })[0].id) ? 1 : 0, 1, 0],
  ['pp: headache ranking, postural', rankHeadache(HEAD)[0].id === 'pdph' ? 1 : 0, 1, 0],
  ['pp: headache ranking, severe pressure first', rankHeadache({ ...HEAD, sys: 168 })[0].id === 'pre' ? 1 : 0, 1, 0],
];
