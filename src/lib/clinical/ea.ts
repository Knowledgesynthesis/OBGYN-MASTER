import type { SelfTest } from './types';

/* ══════════════════ shared helpers ══════════════════ */

export function clamp(v: number, lo: number, hi: number) {
  if (!Number.isFinite(v)) return lo;
  return Math.min(hi, Math.max(lo, v));
}
export const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;
export const comma = (v: number) => Math.round(v).toLocaleString('en-US');
/** Days to "w+d". */
export function wd(days: number) {
  const n = Math.max(0, Math.round(days));
  return `${Math.floor(n / 7)}+${n % 7}`;
}
/** Log-linear interpolation of a multiple through [day, multiple] knots. */
function multAt(knots: [number, number][], day: number) {
  const d = clamp(day, 0, knots[knots.length - 1][0]);
  for (let i = 1; i < knots.length; i++) {
    const [d0, m0] = knots[i - 1];
    const [d1, m1] = knots[i];
    if (d <= d1) return Math.exp(Math.log(m0) + ((d - d0) / (d1 - d0)) * (Math.log(m1) - Math.log(m0)));
  }
  return knots[knots.length - 1][1];
}

/* ══════════════════ 1. hCG kinetics ══════════════════ */

/** First-centile rise of symptomatic pregnancies that proved ongoing (Barnhart 2016).
 *  Each band uses the published row at its upper end, so the 2-day values equal the 49, 40 and 33% rules. */
const RISE_ROWS: { max: number; pct48: number; knots: [number, number][] }[] = [
  { max: 1500, pct48: 49, knots: [[0, 1], [1, 1.23], [2, 1.49], [4, 2.1], [7, 3.12]] },
  { max: 3000, pct48: 40, knots: [[0, 1], [1, 1.19], [2, 1.4], [4, 1.85], [7, 2.5]] },
  { max: 1e9, pct48: 33, knots: [[0, 1], [1, 1.16], [2, 1.33], [4, 1.67], [7, 2.09]] },
];
export function riseBand(hcg: number) {
  return hcg < 1500 ? RISE_ROWS[0] : hcg <= 3000 ? RISE_ROWS[1] : RISE_ROWS[2];
}
export const riseFloor = (hcg: number, hours: number) => multAt(riseBand(hcg).knots, hours / 24);

/** Percent fall in resolving pregnancies of unknown location (Butts 2013): [start, mean 2/4/7 d, slowest 5% 2/4/7 d]. */
const FALL: [number, number, number, number, number, number, number][] = [
  [250, 48, 71, 86, 35, 52, 66],
  [500, 52, 75, 89, 38, 59, 74],
  [1000, 55, 78, 91, 42, 64, 79],
  [2000, 58, 81, 93, 46, 68, 83],
  [3000, 59, 82, 94, 48, 70, 85],
  [5000, 60, 83, 94, 50, 73, 87],
];
export function fallMultiple(hcg: number, hours: number, which: 'mean' | 'slow') {
  const h = clamp(hcg, 250, 5000);
  let i = 1;
  while (i < FALL.length - 1 && h > FALL[i][0]) i++;
  const f = (Math.log(h) - Math.log(FALL[i - 1][0])) / (Math.log(FALL[i][0]) - Math.log(FALL[i - 1][0]));
  const o = which === 'mean' ? 1 : 4;
  const at = (k: number) => 1 - (FALL[i - 1][o + k] + f * (FALL[i][o + k] - FALL[i - 1][o + k])) / 100;
  return multAt([[0, 1], [2, at(0)], [4, at(1)], [7, at(2)]], hours / 24);
}

export const pctChange = (a: number, b: number) => (a > 0 ? ((b - a) / a) * 100 : 0);
/** Hours to double (positive) or halve (negative); null when flat. */
export function doublingHours(a: number, b: number, hours: number): number | null {
  if (a <= 0 || b <= 0 || hours <= 0) return null;
  const r = Math.log(b / a);
  if (Math.abs(r) < 0.005) return null;
  return (hours * Math.LN2) / r;
}

export type HcgPath = 'rise' | 'slow' | 'plateau' | 'fall';
export interface HcgRead { path: HcgPath; ratio: number; pct: number; floorPct: number; slowFallPct: number; meanFallPct: number; dbl: number | null; daysTo3500: number | null }
export function readHcg(a: number, b: number, hours: number): HcgRead {
  const ratio = b / Math.max(1, a);
  const floor = riseFloor(a, hours);
  const slow = fallMultiple(a, hours, 'slow');
  const path: HcgPath = ratio >= floor ? 'rise' : ratio > 1.05 ? 'slow' : ratio > slow ? 'plateau' : 'fall';
  const dbl = doublingHours(a, b, hours);
  return {
    path, ratio, pct: pctChange(a, b), floorPct: (floor - 1) * 100, slowFallPct: (1 - slow) * 100,
    meanFallPct: (1 - fallMultiple(a, hours, 'mean')) * 100, dbl,
    daysTo3500: b >= 3500 ? 0 : dbl && dbl > 0 ? (Math.log2(3500 / b) * dbl) / 24 : null,
  };
}

/* ══════════════════ 2. early ultrasound ══════════════════ */

/** Robinson and Fleming 1975: days from crown-rump length in mm. */
export const gaFromCrl = (crl: number) => 8.052 * Math.sqrt(Math.max(0, crl) * 1.037) + 23.73;
/** Rule of thumb for a sac before an embryo can be measured. */
export const gaFromMsd = (msd: number) => msd + 30;

export type Cardiac = 'none' | 'slow' | 'present';
export type Prior = 'none' | 'empty' | 'yolk';
export interface UsIn { msd: number; yolk: 'none' | 'normal' | 'large'; crl: number; cardiac: Cardiac; prior: Prior; priorDays: number }
export type UsState = 'ongoing' | 'early' | 'concerning' | 'diagnostic';
export interface UsRead { state: UsState; reasons: string[]; location: 'definite' | 'probable'; ga: number; gaFrom: 'CRL' | 'MSD'; rescan: string }
export function readUs(i: UsIn): UsRead {
  const embryo = i.crl > 0;
  const beat = embryo && i.cardiac !== 'none';
  const dx: string[] = [];
  const sus: string[] = [];
  if (embryo && !beat && i.crl >= 7) dx.push(`Crown-rump length ${i.crl} mm (7 mm or more) with no cardiac activity`);
  if (!embryo && i.msd >= 25) dx.push(`Mean sac diameter ${i.msd} mm (25 mm or more) with no embryo`);
  if (!beat && i.prior === 'empty' && i.priorDays >= 14) dx.push(`No embryo with cardiac activity ${i.priorDays} days after a scan that showed a sac without a yolk sac (limit 14 days)`);
  if (!beat && i.prior === 'yolk' && i.priorDays >= 11) dx.push(`No embryo with cardiac activity ${i.priorDays} days after a scan that showed a sac with a yolk sac (limit 11 days)`);
  if (embryo && !beat && i.crl < 7) sus.push(`Crown-rump length ${i.crl} mm (under 7 mm) with no cardiac activity`);
  if (!embryo && i.msd >= 16 && i.msd < 25) sus.push(`Mean sac diameter ${i.msd} mm (16 to 24 mm) with no embryo`);
  if (!beat && i.prior === 'empty' && i.priorDays >= 7 && i.priorDays < 14) sus.push(`No embryo with cardiac activity ${i.priorDays} days after a sac without a yolk sac (7 to 13 days)`);
  if (!beat && i.prior === 'yolk' && i.priorDays >= 7 && i.priorDays < 11) sus.push(`No embryo with cardiac activity ${i.priorDays} days after a sac with a yolk sac (7 to 10 days)`);
  if (i.yolk === 'large') sus.push('Yolk sac larger than 7 mm');
  if (embryo && i.msd - i.crl < 5) sus.push(`Small sac for the embryo: sac minus embryo is ${round(i.msd - i.crl, 1)} mm (under 5 mm)`);
  if (embryo && i.cardiac === 'slow') sus.push('Cardiac activity at 85 beats per minute or slower');
  const state: UsState = dx.length ? 'diagnostic' : sus.length ? 'concerning' : beat ? 'ongoing' : 'early';
  const definite = embryo || i.yolk !== 'none';
  const rescan = state === 'diagnostic' ? 'No rescan is needed to make the diagnosis; repeat if any doubt or if the patient wants it'
    : state === 'ongoing' ? 'Routine care; rescan for new pain or bleeding'
      : i.yolk === 'none' && !embryo ? 'Rescan in 7 to 10 days; the time limit from this scan is 14 days' : 'Rescan in 7 to 10 days; the time limit from a sac with a yolk sac is 11 days';
  return { state, reasons: dx.length ? dx : sus, location: definite ? 'definite' : 'probable', ga: embryo ? gaFromCrl(i.crl) : gaFromMsd(i.msd), gaFrom: embryo ? 'CRL' : 'MSD', rescan };
}

/* ══════════════════ 3. methotrexate ══════════════════ */

/** Mosteller body surface area, m². */
export const bsa = (cm: number, kg: number) => Math.sqrt((Math.max(0, cm) * Math.max(0, kg)) / 3600);
export const mtxDose = (cm: number, kg: number) => 50 * bsa(cm, kg);
/** Percent fall from day 4 to day 7 (negative when it rose). */
export const fall47 = (d4: number, d7: number) => (d4 > 0 ? ((d4 - d7) / d4) * 100 : 0);
export function mtxSuccess(hcg: number) {
  if (hcg < 1000) return 98;
  if (hcg < 2000) return 94;
  if (hcg < 5000) return 96;
  if (hcg < 10000) return 85;
  return 81;
}
export interface MtxIn { stable: boolean; iupPossible: boolean; counts: boolean; liverKidney: boolean; lungUlcer: boolean; immune: boolean; breastfeeding: boolean; followUp: boolean; hcg: number; mass: number; cardiac: boolean; refusesBlood: boolean }
export function mtxCheck(i: MtxIn) {
  const absolute: string[] = [];
  const relative: string[] = [];
  if (!i.stable) absolute.push('Unstable or ruptured: operate now');
  if (i.iupPossible) absolute.push('An intrauterine pregnancy has not been excluded');
  if (i.counts) absolute.push('Moderate to severe anemia, leukopenia or thrombocytopenia');
  if (i.liverKidney) absolute.push('Clinically important liver or kidney disease');
  if (i.lungUlcer) absolute.push('Active lung disease or active peptic ulcer');
  if (i.immune) absolute.push('Immunodeficiency');
  if (i.breastfeeding) absolute.push('Breastfeeding');
  if (!i.followUp) absolute.push('Cannot return for the day 4 and day 7 tests');
  if (i.cardiac) relative.push('Embryonic cardiac activity');
  if (i.hcg > 5000) relative.push(`hCG ${comma(i.hcg)} mIU/mL (failure about 14% or more above 5,000, against about 4% at or below)`);
  if (i.mass > 4) relative.push(`Mass ${i.mass} cm (over 4 cm)`);
  if (i.refusesBlood) relative.push('Declines blood transfusion');
  return { absolute, relative, tier: absolute.length ? 'no' as const : relative.length ? 'relative' as const : 'yes' as const };
}
export function mtxNext(protocol: 'single' | 'two', d4: number, d7: number) {
  const f = fall47(d4, d7);
  if (f >= 15) return { ok: true, fall: f, text: 'Falling fast enough. Measure hCG weekly until it reaches the nonpregnant level.' };
  return { ok: false, fall: f, text: protocol === 'single' ? 'Short of 15%. Repeat 50 mg/m² and check hCG again. If it does not fall after two doses, consider surgery.' : 'Short of 15%. Give a third 50 mg/m² dose on day 7 and check day 11; still short, a fourth on day 11 and check day 14. After four doses, consider surgery.' };
}

/* ══════════════════ 4. loss ══════════════════ */

export interface LossIn { os: 'closed' | 'open'; scan: 'cardiac' | 'dead' | 'tissue' | 'empty' | 'uncertain'; bleeding: 'none' | 'some' | 'heavy'; fever: boolean; passed: boolean }
export interface LossRead { key: string; name: string; old: string; why: string; next: string; tone: 'ok' | 'warn' | 'stop' | 'info' }
export function classifyLoss(i: LossIn): LossRead {
  if (i.fever && i.scan !== 'cardiac') return { key: 'septic', name: 'Infected early pregnancy loss', old: 'septic abortion', why: 'Fever with a loss or tissue in the uterus means intrauterine infection until shown otherwise.', next: 'Cultures, broad-spectrum antibiotics and prompt uterine evacuation. Do not wait for expectant or medical treatment to work.', tone: 'stop' };
  if (i.scan === 'cardiac' && i.os === 'open') return { key: 'inevitable', name: 'Early pregnancy loss in progress', old: 'inevitable abortion', why: 'The internal os is open while the pregnancy is still inside. Bleeding and cramps will usually complete it.', next: 'Confirm the open os is internal, stabilize, and offer expectant, medical or aspiration care. A sac low in the uterus with cardiac activity can be a cervical or cesarean scar ectopic: look before evacuating.', tone: 'warn' };
  if (i.scan === 'cardiac') return i.bleeding === 'none'
    ? { key: 'ongoing', name: 'Intrauterine pregnancy with cardiac activity', old: 'normal pregnancy', why: 'Closed os, no bleeding, cardiac activity seen.', next: 'Routine prenatal care.', tone: 'ok' }
    : { key: 'threatened', name: 'Bleeding with an ongoing pregnancy', old: 'threatened abortion', why: 'Closed os and cardiac activity. In PRISM about 3 in 4 women who bled with an intrauterine pregnancy had a live birth.', next: 'No bed rest. Vaginal progesterone 400 mg twice daily is offered in the UK when she has also had a previous miscarriage. Give return precautions.', tone: 'info' };
  if (i.scan === 'uncertain') return { key: 'uncertain', name: 'Concerning for early pregnancy loss', old: 'suspicious scan', why: 'The scan falls short of the diagnostic limits (for example an embryo under 7 mm without cardiac activity).', next: 'Do not treat yet if the pregnancy is wanted. Rescan in 7 to 10 days.', tone: 'info' };
  if (i.scan === 'dead') return i.os === 'open'
    ? { key: 'inevitable', name: 'Early pregnancy loss in progress', old: 'inevitable abortion', why: 'Diagnosed loss with an open os: the sac is about to pass or is passing.', next: i.bleeding === 'heavy' ? 'Heavy bleeding: resuscitate and aspirate.' : 'Offer expectant, medical or aspiration care.', tone: 'warn' }
    : { key: 'missed', name: 'Early pregnancy loss, not yet passed', old: 'missed abortion; anembryonic loss was "blighted ovum"', why: 'Diagnostic scan criteria are met and the os is closed.', next: 'All three routes are open. For tablets, mifepristone before misoprostol works better than misoprostol alone.', tone: 'warn' };
  if (i.scan === 'tissue') return { key: 'incomplete', name: 'Incomplete early pregnancy loss', old: 'incomplete abortion', why: 'Tissue remains in the cavity after part of the pregnancy has passed.', next: i.bleeding === 'heavy' ? 'Heavy bleeding: resuscitate and aspirate now.' : 'Waiting completes more than 90% within about 4 weeks; one dose of misoprostol or aspiration are the alternatives.', tone: i.bleeding === 'heavy' ? 'stop' : 'warn' };
  return i.passed
    ? { key: 'complete', name: 'Completed early pregnancy loss', old: 'complete abortion', why: 'An intrauterine pregnancy was seen before, tissue passed, and the cavity is now empty.', next: 'No uterine treatment. Offer support and contraception or a plan for the next pregnancy.', tone: 'ok' }
    : { key: 'pul', name: 'Pregnancy of unknown location', old: 'often mislabeled complete abortion', why: 'The cavity is empty but no intrauterine pregnancy was ever documented. This can be an ectopic.', next: 'Serial hCG until the location is known or the level is nonpregnant.', tone: 'stop' };
}

export interface RplIn { losses: number; consecutive: boolean; tissue: 'none' | 'aneuploid' | 'euploid' | 'unbalanced'; aplFlag: boolean; glucoseRisk: boolean }
export interface RplTest { name: string; order: boolean; why: string }
/** ASRM 2026 work-up in our own words. */
export function rplPlan(i: RplIn): RplTest[] {
  const two = i.losses >= 2;
  const aneu = i.tissue === 'aneuploid';
  return [
    { name: 'Chromosome array on the tissue', order: two, why: 'Offered from the second loss. An abnormal result explains about half of losses under age 35 and about three quarters over 40.' },
    { name: 'Uterine cavity imaging', order: two && !aneu, why: 'Congenital anomalies are found in 13.3% against 5.5% of the general population; polyps, fibroids and adhesions show too.' },
    { name: 'Antiphospholipid antibodies', order: two && !aneu && (i.aplFlag || (i.losses >= 3 && i.consecutive)), why: aneu ? 'Not when every loss was aneuploid.' : 'For three or more consecutive losses, prior clot, a loss at 10 weeks or later, or severe placental disease. Repeat a positive at 12 weeks.' },
    { name: 'TSH', order: two && !aneu, why: 'Treat above 4 mIU/L or the laboratory limit. Do not test thyroid antibodies: levothyroxine did not help euthyroid carriers.' },
    { name: 'HbA1c', order: two && i.glucoseRisk, why: 'Only with a risk factor such as high BMI, age over 40, polycystic ovary syndrome or earlier gestational diabetes.' },
    { name: 'Both parents’ karyotypes', order: two && (i.tissue === 'unbalanced' || i.tissue === 'none'), why: 'When tissue shows an unbalanced translocation, or when no tissue could be tested.' },
    { name: 'Inherited thrombophilia panel', order: false, why: 'Heparin did not raise live births even when a thrombophilia was present (72 against 71%).' },
    { name: 'NK cells, microbiome, routine prolactin', order: false, why: 'No result changes a treatment that works.' },
  ];
}

/* ══════════════════ 5. trophoblastic disease ══════════════════ */

export type Antecedent = 'mole' | 'abortion' | 'term';
export interface GtnIn { age: number; antecedent: Antecedent; months: number; hcg: number; size: number; site: 'none' | 'lung' | 'spleen' | 'gi' | 'brain'; mets: number; drugs: 0 | 1 | 2 }
export function gtnParts(i: GtnIn): { label: string; pts: number }[] {
  const mets = i.site === 'none' ? 0 : Math.max(1, i.mets);
  return [
    { label: 'Age', pts: i.age >= 40 ? 1 : 0 },
    { label: 'Pregnancy before it', pts: { mole: 0, abortion: 1, term: 2 }[i.antecedent] },
    { label: 'Months since that pregnancy', pts: i.months < 4 ? 0 : i.months <= 6 ? 1 : i.months <= 12 ? 2 : 4 },
    { label: 'hCG before treatment', pts: i.hcg < 1e3 ? 0 : i.hcg < 1e4 ? 1 : i.hcg <= 1e5 ? 2 : 4 },
    { label: 'Largest tumor', pts: i.size < 3 ? 0 : i.size < 5 ? 1 : 2 },
    { label: 'Site of metastases', pts: { none: 0, lung: 0, spleen: 1, gi: 2, brain: 4 }[i.site] },
    { label: 'Number of metastases', pts: mets === 0 ? 0 : mets <= 4 ? 1 : mets <= 8 ? 2 : 4 },
    { label: 'Failed chemotherapy', pts: i.drugs === 0 ? 0 : i.drugs === 1 ? 2 : 4 },
  ];
}
export const gtnScore = (i: GtnIn) => gtnParts(i).reduce((s, p) => s + p.pts, 0);
export const gtnTier = (s: number): 'low' | 'high' | 'ultra' => (s <= 6 ? 'low' : s < 13 ? 'high' : 'ultra');

/** Fertilization builder: what the chosen egg and sperm produce. */
export type Egg = 'normal' | 'empty';
export type SpermPlan = 'one' | 'dup' | 'two';
export interface MoleOut { kind: 'normal' | 'complete' | 'partial' | 'none'; karyotype: string; p57: string; fetus: string; villi: string; share: string; neoplasia: string; why: string }
export function fertilize(egg: Egg, plan: SpermPlan, s1: 'X' | 'Y', s2: 'X' | 'Y'): MoleOut {
  const pat = plan === 'one' ? [s1] : plan === 'dup' ? [s1, s1] : [s1, s2];
  const sex = [...(egg === 'normal' ? ['X'] : []), ...pat].sort().join('');
  const none = (karyotype: string, why: string): MoleOut => ({ kind: 'none', karyotype, p57: 'not applicable', fetus: 'none', villi: 'no development', share: 'not seen clinically', neoplasia: 'none', why });
  if (egg === 'normal' && plan === 'one') return { kind: 'normal', karyotype: `46,${sex}`, p57: 'present', fetus: 'normal development possible', villi: 'normal', share: 'the usual conception', neoplasia: 'very rare', why: 'One maternal and one paternal set: the balance of imprinted genes that both fetus and placenta need.' };
  if (egg === 'normal') return { kind: 'partial', karyotype: `69,${sex}`, p57: 'present (maternal copy is there)', fetus: 'may be present, with anomalies and poor growth', villi: 'some swollen, some normal', share: plan === 'two' ? 'more than 95% of partial moles' : 'a rare route to a partial mole', neoplasia: 'about 4%', why: 'Three sets, two of them paternal. The extra paternal set overgrows part of the placenta; the maternal set still allows a fetus to begin.' };
  if (plan === 'one') return none('23, one set', 'An empty egg with a single set of chromosomes does not develop. The sperm must duplicate, or a second must enter.');
  if (sex === 'YY') return none('46,YY', 'Without an X chromosome the cells die, so this combination is never found.');
  return { kind: 'complete', karyotype: `46,${sex}`, p57: 'absent (no maternal copy)', fetus: 'none', villi: 'all swollen', share: plan === 'dup' ? '80 to 90% of complete moles' : '10 to 20% of complete moles', neoplasia: 'about 16%', why: 'Two sets, both paternal. It counts as diploid on a karyotype, so only p57 staining or genotyping shows that the mother’s genes are missing.' };
}

/** Deterministic weekly hCG after evacuation of a mole. */
export type MolePattern = 'normal' | 'plateau' | 'rise';
export function moleSeries(p: MolePattern, start = 120000): number[] {
  const jig = [1, 0.97, 1.03, 0.98, 1.02, 0.99, 1.01, 0.98, 1.02, 1, 0.99, 1.01];
  const out: number[] = [];
  let v = start;
  for (let w = 0; w <= 11; w++) {
    if (p === 'normal') { v = start * Math.exp(-1.05 * w); out.push(Math.max(1, v * jig[w])); continue; }
    if (p === 'plateau') { v = w <= 4 ? start * Math.exp(-0.95 * w) : start * Math.exp(-0.95 * 4); out.push(v * jig[w]); continue; }
    v = w <= 3 ? start * Math.exp(-1.0 * w) : start * Math.exp(-3) * 1.6 ** (w - 3);
    out.push(v * (w <= 3 ? jig[w] : 1));
  }
  return out;
}
/** First week at which a FIGO criterion is met: four values over 3 weeks within 10% of the first, or three consecutive weekly values each up more than 10%. */
export function gtnCriterion(vals: number[]): { week: number; type: 'plateau' | 'rise' } | null {
  for (let w = 2; w < vals.length; w++) {
    if (vals[w - 2] >= 5 && vals[w - 1] > vals[w - 2] * 1.1 && vals[w] > vals[w - 1] * 1.1) return { week: w, type: 'rise' };
    if (w >= 3 && vals[w - 3] >= 5 && [vals[w - 2], vals[w - 1], vals[w]].every((x) => Math.abs(x / vals[w - 3] - 1) <= 0.1)) return { week: w, type: 'plateau' };
  }
  return null;
}
export const firstNormalWeek = (vals: number[]) => vals.findIndex((v) => v < 5);

/* ══════════════════ self-tests ══════════════════ */

export const TESTS: SelfTest[] = [
  ['Mosteller BSA 165 cm 70 kg', bsa(165, 70), 1.791, 0.002],
  ['Methotrexate 50 mg/m² for 165 cm 70 kg', mtxDose(165, 70), 89.6, 0.1],
  ['Doubling time 500 to 900 in 48 h', doublingHours(500, 900, 48) ?? 0, 56.6, 0.1],
  ['Percent rise 500 to 900', pctChange(500, 900), 80, 0.01],
  ['Minimum 48 h rise from 1,200', (riseFloor(1200, 48) - 1) * 100, 49, 0.1],
  ['Minimum 48 h rise from 2,500', (riseFloor(2500, 48) - 1) * 100, 40, 0.1],
  ['Minimum 48 h rise from 6,000', (riseFloor(6000, 48) - 1) * 100, 33, 0.1],
  ['Slowest 48 h fall from 1,000', (1 - fallMultiple(1000, 48, 'slow')) * 100, 42, 0.1],
  ['Day 4 to 7 fall 2,400 to 1,900', fall47(2400, 1900), 20.83, 0.02],
  ['GTN score: 42 y, term, 8 mo, 45,000, 5 cm, lung x3', gtnScore({ age: 42, antecedent: 'term', months: 8, hcg: 45000, size: 5, site: 'lung', mets: 3, drugs: 0 }), 10, 0],
  ['GTN score: 28 y, mole, 3 mo, 8,000, no mass', gtnScore({ age: 28, antecedent: 'mole', months: 3, hcg: 8000, size: 1, site: 'none', mets: 0, drugs: 0 }), 1, 0],
  ['GA from CRL 10 mm (days)', gaFromCrl(10), 49.66, 0.03],
  ['GA from MSD 20 mm (days)', gaFromMsd(20), 50, 0],
  ['Rise pattern meets FIGO at week', gtnCriterion(moleSeries('rise'))?.week ?? -1, 5, 0],
  ['Plateau pattern meets FIGO at week', gtnCriterion(moleSeries('plateau'))?.week ?? -1, 7, 0],
];
