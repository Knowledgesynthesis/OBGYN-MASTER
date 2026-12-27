import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
export const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;

/* ───────────── PCOS ───────────── */
/** Total testosterone ng/dL to nmol/L */
export const tNmol = (ngdl: number) => ngdl * 0.0347;
/** Free androgen index = 100 x total testosterone (nmol/L) / SHBG (nmol/L) */
export const fai = (tNgdl: number, shbg: number) => (100 * tNmol(tNgdl)) / Math.max(1, shbg);
/** Example laboratory upper limits. Every laboratory has its own. */
export const LAB = { t: 48, fai: 5, tsh: 4.5, prl: 20, ohp: 200 };

export function cycleRule(yrs: number, len: number) {
  if (yrs < 1) return { irregular: false, rule: 'First year after the first period: irregular cycles are normal and do not count.' };
  if (yrs < 3) return { irregular: len < 21 || len > 45, rule: '1 to under 3 years after the first period: irregular means under 21 or over 45 days.' };
  return { irregular: len < 21 || len > 35, rule: '3 years after the first period onward: irregular means under 21 or over 35 days, or fewer than 8 cycles a year.' };
}
export interface PcosIn {
  yrs: number; len: number; mfg: number; cut: number; t: number; shbg: number;
  us: 'none' | 'normal' | 'pcom'; amh: 'none' | 'normal' | 'high'; tsh: number; prl: number; ohp: number; preg: boolean; rapid: boolean;
}
export type PcosOut = {
  teen: boolean; od: boolean; clin: boolean; bio: boolean; ha: boolean; morph: boolean; morphUsable: boolean; count: number; rule: string; faiV: number;
  exclude: { l: string; why: string }[]; verdict: 'stop' | 'pcos' | 'risk' | 'need' | 'no'; phenotype: string; next: string[];
};
export function pcos(i: PcosIn): PcosOut {
  const teen = i.yrs < 8;
  const { irregular: od, rule } = cycleRule(i.yrs, i.len);
  const faiV = fai(i.t, i.shbg);
  const clin = i.mfg >= i.cut;
  const bio = i.t > LAB.t || faiV > LAB.fai;
  const ha = clin || bio;
  const morphUsable = !teen;
  const morph = morphUsable && (i.us === 'pcom' || i.amh === 'high');
  const count = Number(od) + Number(ha) + Number(morph);
  const exclude: PcosOut['exclude'] = [];
  if (i.preg) exclude.push({ l: 'Pregnancy', why: 'the test is positive, and pregnancy explains the missing period' });
  if (i.rapid) exclude.push({ l: 'Androgen-secreting tumor', why: 'onset within months or a deepening voice needs adrenal and ovarian imaging now' });
  if (i.ohp > LAB.ohp) exclude.push({ l: 'Nonclassic congenital adrenal hyperplasia', why: i.ohp > 1000 ? '17-hydroxyprogesterone over 1000 ng/dL makes the diagnosis' : '17-hydroxyprogesterone over 200 ng/dL needs an ACTH stimulation test' });
  if (i.tsh > LAB.tsh) exclude.push({ l: 'Hypothyroidism', why: 'TSH is above range: treat it, then look at the cycle again' });
  if (i.prl > 40) exclude.push({ l: 'Hyperprolactinemia', why: 'prolactin is clearly high: check drugs, TSH and kidney function, then image the pituitary' });
  else if (i.prl > LAB.prl) exclude.push({ l: 'Prolactin 20 to 40 ng/mL', why: 'repeat it rested, and look for macroprolactin if it stays up' });
  const next: string[] = [];
  let verdict: PcosOut['verdict'];
  if (exclude.length) { verdict = 'stop'; exclude.forEach((e) => next.push(`${e.l}: ${e.why}.`)); }
  else if (teen) {
    if (od && ha) verdict = 'pcos';
    else if (od || ha) { verdict = 'risk'; next.push('Call it increased risk of PCOS, treat what bothers her, and reassess by 8 years after the first period.'); }
    else verdict = 'no';
    if (i.us !== 'none' || i.amh !== 'none') next.push('Ignore the ultrasound and the AMH: neither counts within 8 years of the first period.');
  } else if (count >= 2) verdict = 'pcos';
  else if (count === 1 && !morph && i.us === 'none' && i.amh === 'none') { verdict = 'need'; next.push('One of three so far. Get an ultrasound or an AMH, not both.'); }
  else verdict = 'no';
  if (verdict === 'pcos') {
    if (od && ha && i.us === 'none' && i.amh === 'none' && !teen) next.push('No ultrasound or AMH is needed: irregular cycles plus androgen excess is enough.');
    next.push('75 g oral glucose tolerance test, lipids, blood pressure and weight, whatever the BMI.');
    next.push('Screen for depression, anxiety and symptoms of sleep apnea.');
    if (i.len > 90) next.push('Gaps over 90 days: protect the lining with a pill or a cyclic progestin.');
  }
  if (verdict === 'no') next.push(count === 1 ? 'One criterion alone is not PCOS. Follow her and treat the finding she has.' : 'No criterion is met.');
  const phenotype = verdict !== 'pcos' ? '' : od && ha && morph ? 'A: all three' : od && ha ? 'B: androgen excess and irregular cycles' : ha && morph ? 'C: ovulatory PCOS' : 'D: no androgen excess';
  return { teen, od, clin, bio, ha, morph, morphUsable, count, rule, faiV, exclude, verdict, phenotype, next };
}

export interface LoopIn { ir: number; weight: boolean; metformin: boolean; pill: boolean; spiro: boolean; letrozole: boolean }
/** Teaching model of the insulin, LH and androgen loop. 100 = no PCOS. Relative size only. */
export function loop(i: LoopIn) {
  const insulin = 100 + clamp(i.ir, 0, 100) * (1 - (i.weight ? 0.35 : 0) - (i.metformin ? 0.25 : 0));
  let andro = 150; let lh = 130; let shbg = 70;
  for (let k = 0; k < 80; k++) {
    lh = i.pill ? 35 : 118 + 0.12 * (andro - 100);
    andro = clamp(100 + 0.55 * (insulin - 100) + 0.75 * (lh - 100) + 12, 30, 260);
    shbg = clamp(100 - 0.4 * (insulin - 100) - 0.12 * (andro - 100) + (i.pill ? 120 : 0), 20, 260);
  }
  const free = clamp((100 * andro) / shbg, 10, 500);
  const skin = clamp(free * (i.spiro ? 0.5 : 1), 5, 500);
  const fsh = i.pill ? 30 : i.letrozole ? 145 : 92;
  const drive = i.pill ? 0 : clamp(fsh - 0.9 * (andro - 100) - 20, 0, 100);
  return { insulin: round(insulin), lh: round(lh), andro: round(andro), shbg: round(shbg), free: round(free), skin: round(skin), fsh, ovulation: round(drive) };
}
export const AREAS = ['Upper lip', 'Chin', 'Chest', 'Upper abdomen', 'Lower abdomen', 'Upper arms', 'Thighs', 'Upper back', 'Lower back'];
export const mfgSum = (s: number[]) => s.reduce((a, b) => a + clamp(b, 0, 4), 0);

/* ───────────── Amenorrhea ───────────── */
export interface AmenIn { primary: boolean; breasts: boolean; uterus: boolean; hcg: boolean; tsh: number; prl: number; fsh: number; e2: number; androgen: boolean; scraped: boolean; bleed: 'none' | 'yes' | 'noP' | 'noEP' }
export type Level = 'pregnancy' | 'thyroid' | 'pituitary' | 'hypothalamus' | 'ovary' | 'outflow' | 'feedback' | 'unclear';
export function amen(i: AmenIn): { level: Level; title: string; why: string; next: string[] } {
  if (i.hcg) return { level: 'pregnancy', title: 'Pregnancy', why: 'The first test answers it. It comes before every other one, even when she says it is impossible.', next: ['Locate and date the pregnancy.', 'If bleeding or pain: think ectopic.'] };
  if (!i.uterus) return i.androgen
    ? { level: 'outflow', title: 'No uterus: complete androgen insensitivity', why: 'Testosterone in the male range with breasts and no uterus points to a 46,XY karyotype with receptors that do not answer.', next: ['Karyotype.', 'Plan with a specialist team: gonads, hormones and support.'] }
    : { level: 'outflow', title: 'No uterus: Müllerian agenesis', why: 'Ovaries work, so breasts and hormones are normal. The uterus and upper vagina did not form. It makes up about 15% of primary amenorrhea.', next: ['Testosterone and karyotype to tell it from androgen insensitivity.', 'Renal ultrasound: a missing kidney is common.'] };
  if (i.tsh > LAB.tsh) return { level: 'thyroid', title: 'Primary hypothyroidism', why: 'High TRH also drives prolactin, so a mildly raised prolactin here belongs to the thyroid.', next: ['Free T4, then levothyroxine.', 'Repeat prolactin once TSH is normal, before any MRI.'] };
  if (i.prl > 40) return { level: 'pituitary', title: 'Hyperprolactinemia', why: 'Prolactin switches off GnRH pulses, so FSH, LH and estradiol fall.', next: ['Drug list, kidney function, macroprolactin if she has no symptoms.', 'Pituitary MRI if it persists without a cause.', 'Cabergoline first when treatment is needed.'] };
  if (i.fsh > 25) return { level: 'ovary', title: i.primary && !i.breasts ? 'Ovarian failure before puberty' : 'Ovarian insufficiency', why: 'The pituitary shouts and the ovary does not answer: high FSH, low estradiol.', next: ['Under 40 with 4 months of disturbed cycles: this one FSH is enough.', 'Karyotype, FMR1 premutation, 21-hydroxylase antibodies, TSH.', 'Estradiol and a progestogen until the usual age of menopause.', 'Bone density at diagnosis.'] };
  if (i.bleed === 'noEP' || (i.scraped && i.e2 >= 30)) return { level: 'outflow', title: 'Outflow: scarred lining (Asherman)', why: i.bleed === 'noEP' ? 'Estrogen and progestin were given and nothing came out, so the lining or the outlet is the fault.' : 'Hormones are normal and the cavity has been instrumented.', next: ['Saline sonography, then hysteroscopy, which confirms and treats.', 'Primary amenorrhea with cyclic pain: look for a closed hymen or septum.'] };
  if (i.e2 < 30) return { level: 'hypothalamus', title: i.primary && !i.breasts ? 'Low signal from above: delayed puberty or missing GnRH' : 'Functional hypothalamic amenorrhea', why: 'Low estradiol with an FSH that should be high and is not: the brain has turned the signal down.', next: ['Ask about energy intake, exercise, weight change, illness and stress, without judgment.', 'Rule out an eating disorder, celiac disease and a pituitary mass (MRI with headache, visual change or other pituitary signs).', 'Bone density once periods have been gone for 6 months.', 'Treat the energy deficit first. A pill only hides it.'] };
  if (i.androgen) return { level: 'feedback', title: 'Anovulation with androgen excess: think PCOS', why: 'Estrogen is present, no egg is released, so no progesterone arrives and the lining is not shed in time.', next: ['17-hydroxyprogesterone to rule out adrenal hyperplasia.', 'Apply the 2023 criteria.', 'Protect the lining.'] };
  return { level: 'unclear', title: 'Estrogen present, no level broken yet', why: 'Estradiol, FSH, TSH and prolactin are in range.', next: ['A progestin withdrawal bleed would confirm an estrogenized lining.', 'Ask about hormonal contraception and look at the lining on ultrasound.', 'Repeat the tests in a few weeks if periods stay away.'] };
}

/** Two-site immunoassay with a hook: the reading rises, flattens and then falls. */
export const hookRead = (p: number, k = 6000) => p / (1 + (p / k) ** 2);
export function prolactin(truth: number, macroPct: number, dilute: boolean) {
  const total = truth;
  const read = dilute ? hookRead(total / 100) * 100 : hookRead(total);
  const mono = total * (1 - clamp(macroPct, 0, 95) / 100);
  const recovery = 100 - clamp(macroPct, 0, 95);
  return { read: round(read), mono: round(mono), recovery, xuln: round(read / LAB.prl, 1), hooked: !dilute && read < total * 0.6 };
}

export interface PoiIn { age: number; months: number; fsh: number; iatro: boolean; uterus: boolean; hcg: boolean }
export function poi(i: PoiIn) {
  const crit = [
    { l: 'Age under 40', ok: i.age < 40 }, { l: 'Periods absent or irregular for at least 4 months', ok: i.months >= 4 },
    { l: 'One FSH over 25 IU/L', ok: i.fsh > 25 }, { l: 'Not pregnant', ok: !i.hcg },
  ];
  const met = crit.every((c) => c.ok);
  const early = i.age >= 40 && i.age < 45 && i.fsh > 25 && i.months >= 4 && !i.hcg;
  return { crit, met, early };
}

/* ───────────── Infertility ───────────── */
export const AGES = [
  { id: 'a21', l: '21 to 24', c6: 56.8, c12: 70.8 }, { id: 'a25', l: '25 to 27', c6: 59.0, c12: 79.3 }, { id: 'a28', l: '28 to 30', c6: 62.0, c12: 77.9 },
  { id: 'a31', l: '31 to 33', c6: 60.7, c12: 76.6 }, { id: 'a34', l: '34 to 36', c6: 55.9, c12: 74.8 }, { id: 'a37', l: '37 to 39', c6: 46.3, c12: 67.4 }, { id: 'a40', l: '40 to 45', c6: 27.6, c12: 55.5 },
];
const survival = (a: number, b: number, n: number) => { let s = 1; for (let k = 0; k < n; k++) s *= (b + k) / (a + b + k); return s; };
/** Beta-geometric fit: couples differ, the most fertile conceive first, so the chance per cycle falls. Returns {a, b} or a constant chance. */
export function fitAge(c6: number, c12: number): { a: number; b: number; p: number | null } {
  const s6 = 1 - c6 / 100; const s12 = 1 - c12 / 100;
  if (s12 <= s6 * s6) return { a: 0, b: 0, p: 1 - s12 ** (1 / 12) };
  let best = { a: 1, b: 5, e: 1e9 };
  for (let m = 0.08; m <= 0.4; m += 0.002) for (let n = 1; n <= 40; n += 0.5) {
    const a = m * n; const b = (1 - m) * n;
    const e = (survival(a, b, 6) - s6) ** 2 + (survival(a, b, 12) - s12) ** 2;
    if (e < best.e) best = { a, b, e };
  }
  return { a: best.a, b: best.b, p: null };
}
const FITS = AGES.map((g) => fitAge(g.c6, g.c12));
/** chance in the next cycle after n cycles without success, in percent */
export const nextCycle = (g: number, n: number) => { const f = FITS[clamp(g, 0, FITS.length - 1)]; return 100 * (f.p ?? f.a / (f.a + f.b + n)); };
/** chance over the next m cycles after n without success, in percent */
export function nextMonths(g: number, n: number, m: number) {
  const f = FITS[clamp(g, 0, FITS.length - 1)];
  if (f.p !== null) return 100 * (1 - (1 - f.p) ** m);
  return 100 * (1 - survival(f.a, f.b + n, m));
}
export const cumConst = (pPct: number, n: number) => 100 * (1 - (1 - pPct / 100) ** n);

export interface Semen { vol: number; conc: number; prog: number; tot: number; morph: number; vital: number }
export const SEMEN_REF = { vol: 1.4, conc: 16, total: 39, tot: 42, prog: 30, vital: 54, morph: 4 };
export function semen(s: Semen) {
  const total = s.vol * s.conc;
  const prog = Math.min(s.prog, s.tot);
  const tpm = (total * prog) / 100;
  const low = {
    vol: s.vol < SEMEN_REF.vol, conc: s.conc < SEMEN_REF.conc, total: total < SEMEN_REF.total, tot: s.tot < SEMEN_REF.tot,
    prog: prog < SEMEN_REF.prog, vital: s.vital < SEMEN_REF.vital, morph: s.morph < SEMEN_REF.morph,
  };
  const azoo = s.conc === 0;
  const names: string[] = [];
  if (azoo) names.push('Azoospermia');
  else {
    if (low.conc || low.total) names.push('Oligozoospermia');
    if (low.prog || low.tot) names.push('Asthenozoospermia');
    if (low.morph) names.push('Teratozoospermia');
  }
  if (low.vol) names.push('Low volume');
  const next: string[] = [];
  if (names.length) next.push('Repeat the analysis. WHO 2025 suggests at least 11 weeks later, one round of sperm production. The AUA asks for two samples a month apart.');
  if (azoo || low.conc) next.push('Morning testosterone and FSH, and an examination by a male reproductive specialist. Ask about testosterone or anabolic steroid use.');
  if (azoo) next.push('Normal testes and FSH under about 7.6 IU/L suggest a blockage: test CFTR if the vas is absent. Small testes and a higher FSH suggest production failure: karyotype and Y microdeletion.');
  else if (s.conc <= 1) next.push('At 1 million/mL or less: Y microdeletion test, and a karyotype if FSH is high or the testes are small.');
  else if (s.conc < 5) next.push('Under 5 million/mL: karyotype if FSH is high or the testes are small.');
  if (low.vol) next.push(azoo ? 'Low volume without sperm: check for an incomplete collection, then ejaculatory duct obstruction.' : 'Low volume: ask about a spilled sample and short abstinence first.');
  if (!names.length) next.push('All in range. WHO suggests not repeating it. A normal result lowers the odds of a male factor but does not prove fertility.');
  return { total, tpm, low, names, next, azoo };
}

export const IVF_AGES = [
  { id: 'i34', l: 'Under 35', eup: 57.7, arrest: 33, lb: 51.5 }, { id: 'i35', l: '35 to 37', eup: 51.4, arrest: 38, lb: 38.9 }, { id: 'i38', l: '38 to 40', eup: 41.4, arrest: 40, lb: 25.4 },
  { id: 'i41', l: '41 to 42', eup: 27.2, arrest: 44, lb: 12.8 }, { id: 'i43', l: 'Over 42', eup: 16.4, arrest: 44, lb: 4.0 },
];
export function funnel(eggs: number, g: number, mii = 0.82, fert = 0.72) {
  const A = IVF_AGES[clamp(g, 0, IVF_AGES.length - 1)];
  const mature = eggs * mii; const two = mature * fert; const blast = two * (1 - A.arrest / 100); const eup = (blast * A.eup) / 100;
  return { eggs, mature: round(mature, 1), two: round(two, 1), blast: round(blast, 1), eup: round(eup, 1), atLeastOne: round(100 * (1 - Math.exp(-eup))) };
}
export interface StimIn { reserve: number; dose: number; pcos: boolean; prior: boolean; trigger: 'hcg' | 'agonist'; freeze: boolean }
/** Teaching model of one antagonist cycle. reserve = antral follicle count. */
export function stim(i: StimIn, day: number) {
  const n = clamp(i.reserve * (0.45 + 0.35 * clamp(i.dose, 0, 1)), 1, 45);
  const d = clamp(day, 0, 12);
  const size = clamp(4 + 1.55 * Math.max(0, d - 1), 4, 20);
  const e2 = clamp(35 + n * 210 * (1 / (1 + Math.exp(-(d - 8.3) / 1.25))), 20, 12000);
  const eggs = round(n * 0.85);
  const risk: string[] = [];
  if (i.pcos) risk.push('PCOS'); if (i.prior) risk.push('earlier hyperstimulation'); if (i.reserve > 24) risk.push('antral follicle count over 24');
  const peak = 35 + n * 210 * (1 / (1 + Math.exp(-(11 - 8.3) / 1.25)));
  if (n > 17) risk.push('more than 17 follicles over 10 mm'); if (peak > 3500) risk.push('estradiol over 3,500 pg/mL'); if (eggs > 15) risk.push('more than 15 eggs');
  const level = !risk.length ? 'low' : i.trigger === 'agonist' && i.freeze ? 'cut' : i.trigger === 'agonist' || i.freeze ? 'less' : 'high';
  return { n: round(n), size: round(size, 1), e2: round(e2), eggs: Math.max(1, eggs), risk, level: level as 'low' | 'cut' | 'less' | 'high', peak: round(peak) };
}

/* ───────────── Menopause ───────────── */
export type Reg = 'ep' | 'e';
export type Band = '50' | '60' | '70';
/** WHI events per 10,000 person-years [hormone, placebo], Manson 2013 as tabulated in PMC4834454 */
export const WHI: Record<Reg, Record<Band, Record<string, [number, number]>>> = {
  ep: {
    50: { chd: [23, 17], stroke: [15, 10], pe: [11, 5], breast: [33, 27], colon: [4, 5], fracture: [120, 145], diabetes: [74, 85], death: [21, 31] },
    60: { chd: [37, 37], stroke: [34, 23], pe: [19, 11], breast: [45, 38], colon: [13, 21], fracture: [160, 226], diabetes: [61, 99], death: [51, 47] },
    70: { chd: [82, 63], stroke: [63, 50], pe: [30, 12], breast: [56, 41], colon: [16, 28], fracture: [236, 300], diabetes: [95, 70], death: [106, 102] },
  },
  e: {
    50: { chd: [17, 28], stroke: [16, 17], pe: [10, 6], breast: [24, 29], colon: [7, 10], fracture: [133, 149], diabetes: [131, 158], death: [29, 40] },
    60: { chd: [61, 63], stroke: [51, 33], pe: [17, 10], breast: [28, 39], colon: [16, 19], fracture: [139, 218], diabetes: [144, 159], death: [78, 77] },
    70: { chd: [97, 90], stroke: [77, 59], pe: [14, 16], breast: [32, 27], colon: [33, 15], fracture: [208, 297], diabetes: [119, 114], death: [155, 129] },
  },
};
/** events per 1000 women over 5 years from a rate per 10,000 person-years */
export const per1000x5 = (rate: number) => rate * 0.5;
export interface HtIn { age: number; since: number; uterus: boolean; symptoms: boolean; breastCa: boolean; clot: boolean; heart: boolean; liver: boolean; bleed: boolean; route: 'oral' | 'patch' }
export function ht(i: HtIn) {
  const stops: string[] = [];
  if (i.breastCa) stops.push('breast or other estrogen-sensitive cancer'); if (i.heart) stops.push('heart attack, stroke or coronary disease');
  if (i.clot) stops.push('earlier venous thrombosis or embolism'); if (i.liver) stops.push('active liver disease'); if (i.bleed) stops.push('unexplained vaginal bleeding');
  const window = i.age < 60 && i.since < 10;
  const early = i.age < 45;
  const tone: 'ok' | 'warn' | 'stop' = stops.length ? 'stop' : early || (window && i.symptoms) ? 'ok' : 'warn';
  return { stops, window, early, tone, band: (i.age < 60 ? '50' : i.age < 70 ? '60' : '70') as Band, reg: (i.uterus ? 'ep' : 'e') as Reg };
}

export interface FlushIn { e2: number; nk3: boolean; ssri: boolean; room: number }
/** Teaching model: core temperature drifts, and a narrow zone turns small drifts into flushes. */
export function flush(i: FlushIn) {
  const raw = 1 - clamp(i.e2, 0, 100) / 100;
  const kndy = clamp(100 * raw, 0, 100);
  const signal = kndy * (i.nk3 ? 0.3 : 1) * (i.ssri ? 0.65 : 1);
  const zone = round(clamp(0.4 * (1 - signal / 100), 0, 0.4) + 0.02, 3);
  const sweat = 37.1 + zone * 0.75; const shiver = sweat - zone;
  const pts: { h: number; core: number; skin: number; on: boolean }[] = [];
  let off = 0; let heat = 0; let count = 0; let on = 0;
  for (let k = 0; k <= 288; k++) {
    const h = k / 12;
    const drift = 37.1 + 0.13 * Math.sin((2 * Math.PI * (h - 9)) / 24) + 0.09 * Math.sin(h * 2.9 + 1) + 0.05 * Math.sin(h * 7.3) + (clamp(i.room, 16, 30) - 22) * 0.012;
    const core = drift - off;
    if (on === 0 && core > sweat) { on = 4; count++; }
    if (on > 0) { off += 0.06; heat = Math.min(3, heat + 1.1); on--; } else { off = Math.max(0, off - 0.011); heat *= 0.72; }
    pts.push({ h, core: round(core, 3), skin: round(heat, 2), on: on > 0 });
  }
  return { kndy: round(kndy), signal: round(signal), zone, sweat, shiver, pts, count };
}

export interface StrawIn { diff: number; gap: number; since: number; fsh: number }
export function straw(i: StrawIn) {
  if (i.since >= 96) return { id: '+2', name: 'Late postmenopause', lasts: 'the rest of life', what: 'Flushes fade for most. Vaginal and urinary symptoms grow, because they do not settle without treatment.' };
  if (i.since >= 24) return { id: '+1c', name: 'Early postmenopause, stable', lasts: '3 to 6 years', what: 'FSH stays high and estradiol low. Good years to start hormones if symptoms trouble her.' };
  if (i.since >= 12) return { id: '+1b', name: 'Early postmenopause, second year', lasts: '1 year', what: 'Menopause is now certain: 12 months without a period. FSH is still climbing. Flushes are most likely here.' };
  if (i.gap >= 60 || i.since >= 2) return { id: '-1', name: 'Late menopausal transition', lasts: '1 to 3 years', what: 'A gap of 60 days or more. FSH often over 25 IU/L but it swings, so one normal value means nothing. She can still ovulate: contraception stays.' };
  if (i.diff >= 7) return { id: '-2', name: 'Early menopausal transition', lasts: 'varies', what: 'Neighboring cycles differ by 7 days or more, and it happens again within 10 cycles.' };
  if (i.fsh > 10) return { id: '-3a', name: 'Late reproductive', lasts: 'varies', what: 'Cycles a little shorter, early follicular FSH rising and unsteady. Fertility is already falling.' };
  return { id: '-3b', name: 'Late reproductive, earliest sign', lasts: 'varies', what: 'Cycles look normal. Only AMH and the follicle count have dropped.' };
}

export const TESTS: SelfTest[] = [
  ['free androgen index T 60 ng/dL, SHBG 25', fai(60, 25), 8.328, 0.001],
  ['semen total 2.0 mL x 10 M/mL', semen({ vol: 2, conc: 10, prog: 40, tot: 50, morph: 5, vital: 60 }).total, 20, 1e-9],
  ['progressively motile 3 mL x 20 M x 40%', semen({ vol: 3, conc: 20, prog: 40, tot: 50, morph: 5, vital: 60 }).tpm, 24, 1e-9],
  ['WHI E+P stroke 50-59 excess per 1000 over 5 y', per1000x5(WHI.ep[50].stroke[0] - WHI.ep[50].stroke[1]), 2.5, 1e-9],
  ['WHI E alone CHD 50-59 per 1000 over 5 y', per1000x5(WHI.e[50].chd[0] - WHI.e[50].chd[1]), -5.5, 1e-9],
  ['cumulative chance, 7.6% for 3 cycles', cumConst(7.6, 3), 21.11, 0.01],
  ['PRESTO fit returns 12-cycle value at 28 to 30', nextMonths(2, 0, 12), 77.9, 0.8],
  ['PRESTO fit returns 12-cycle value at 37 to 39', nextMonths(5, 0, 12), 67.4, 0.8],
  ['PRESTO 40 to 45, 12 cycles', nextMonths(6, 0, 12), 55.5, 1e-6],
  ['IVF 10 eggs under 35: blastocysts', funnel(10, 0).blast, 4, 0.05],
  ['mFG sum of 1,2,0,1,1,0,2,0,0', mfgSum([1, 2, 0, 1, 1, 0, 2, 0, 0]), 7, 0],
  ['cycle of 40 days at 2 years is regular', Number(cycleRule(2, 40).irregular), 0, 0],
  ['cycle of 40 days at 4 years is irregular', Number(cycleRule(4, 40).irregular), 1, 0],
  ['adult with cycles 60 d and mFG 9 meets two', pcos({ yrs: 12, len: 60, mfg: 9, cut: 6, t: 40, shbg: 60, us: 'none', amh: 'none', tsh: 2, prl: 10, ohp: 60, preg: false, rapid: false }).count, 2, 0],
];
