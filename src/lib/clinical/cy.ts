import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
export const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d;

/* ───────────── the cycle model ───────────── */
export type Mode = 'natural' | 'letrozole' | 'coc' | 'progestin' | 'agonist' | 'antagonist' | 'hcg';
export interface CyclePoint { d: number; fsh: number; lh: number; e2: number; p4: number; inhB: number; inhA: number; hcg: number; follicle: number; endo: number }
type Anchor = [number, number];
/** Smooth interpolation through anchors, no overshoot. */
export function ease(a: Anchor[], x: number) {
  if (x <= a[0][0]) return a[0][1];
  for (let i = 1; i < a.length; i++) {
    if (x <= a[i][0]) {
      const [x0, y0] = a[i - 1]; const [x1, y1] = a[i];
      const t = x1 === x0 ? 1 : (x - x0) / (x1 - x0);
      return y0 + (y1 - y0) * (0.5 - 0.5 * Math.cos(Math.PI * t));
    }
  }
  return a[a.length - 1][1];
}
export const LUTEAL = 14;
export const ovulationDay = (len: number, luteal = LUTEAL) => len - luteal;

/** Natural cycle at cycle day d. E2 pg/mL, LH IU/L, P4 ng/mL follow the published sub-phase medians; FSH, inhibins and endometrium are relative (0-100). */
function natural(d: number, len: number): CyclePoint {
  const ov = ovulationDay(len);
  // phase: 0-1 follicular, 1-2 luteal
  const x = d <= ov ? d / ov : 1 + (d - ov) / LUTEAL;
  return {
    d, hcg: 0,
    e2: ease([[0, 34], [0.25, 36], [0.5, 50], [0.78, 126], [0.93, 223], [1.02, 130], [1.15, 106], [1.5, 138], [1.8, 108], [2, 36]], x),
    lh: ease([[0, 6.4], [0.5, 7.4], [0.85, 8.5], [0.95, 24], [1.06, 9.7], [1.5, 5.4], [2, 5.2]], x),
    p4: ease([[0, 0.1], [0.9, 0.1], [1, 0.5], [1.2, 7.1], [1.5, 12.3], [1.8, 5.7], [2, 0.3]], x),
    fsh: ease([[0, 55], [0.15, 66], [0.5, 50], [0.82, 32], [0.95, 100], [1.08, 38], [1.5, 20], [1.8, 24], [2, 54]], x),
    inhB: ease([[0, 25], [0.35, 75], [0.7, 48], [0.95, 60], [1.02, 100], [1.2, 22], [1.6, 12], [2, 20]], x),
    inhA: ease([[0, 5], [0.6, 8], [0.95, 45], [1.05, 38], [1.5, 100], [1.8, 50], [2, 6]], x),
    follicle: x <= 1 ? ease([[0, 4], [0.45, 9], [0.75, 14], [1, 21]], x) : 0,
    endo: ease([[0, 60], [0.14, 30], [0.3, 12], [0.95, 78], [1.4, 100], [1.8, 96], [2, 66]], x),
  };
}
export function cyclePoint(d: number, len: number, mode: Mode): CyclePoint {
  const n = natural(d, len); const ov = ovulationDay(len);
  switch (mode) {
    case 'natural': return n;
    case 'letrozole': {
      const cut = ease([[0, 1], [3, 1], [5, 0.35], [7, 0.35], [10, 0.7], [ov, 0.75], [len, 0.95]], d);
      const push = ease([[0, 0], [3, 0], [6, 32], [9, 14], [Math.max(12, ov - 1), 0], [len, 0]], d);
      return { ...n, e2: Math.max(12, n.e2 * cut), fsh: clamp(n.fsh + push, 0, 100) };
    }
    case 'coc': return { ...n, fsh: ease([[0, 45], [7, 14], [len, 14]], d), lh: ease([[0, 5], [6, 1.6], [len, 1.6]], d), e2: ease([[0, 30], [6, 12], [len, 12]], d), p4: 0.2, inhB: 14, inhA: 4, follicle: ease([[0, 4], [6, 6], [len, 5]], d), endo: ease([[0, 55], [6, 22], [len, 22]], d) };
    case 'progestin': return { ...n, fsh: ease([[0, 50], [8, 34], [len, 34]], d), lh: ease([[0, 6], [8, 4], [len, 4]], d), e2: ease([[0, 34], [9, 58], [18, 44], [len, 40]], d), p4: 0.2, inhB: 34, inhA: 7, follicle: ease([[0, 4], [9, 11], [18, 8], [len, 7]], d), endo: ease([[0, 55], [7, 24], [len, 18]], d) };
    case 'agonist': return { ...n, fsh: ease([[0, 55], [3, 98], [8, 60], [14, 12], [len, 8]], d), lh: ease([[0, 6.4], [3, 26], [8, 10], [14, 1.4], [len, 1]], d), e2: ease([[0, 34], [5, 120], [10, 60], [16, 14], [len, 10]], d), p4: 0.2, inhB: ease([[0, 25], [5, 60], [14, 8], [len, 5]], d), inhA: 4, follicle: ease([[0, 4], [6, 9], [15, 4], [len, 4]], d), endo: ease([[0, 55], [6, 30], [10, 38], [18, 14], [len, 10]], d) };
    case 'antagonist': return { ...n, fsh: ease([[0, 55], [3, 18], [len, 12]], d), lh: ease([[0, 6.4], [2, 1.8], [len, 1.2]], d), e2: ease([[0, 34], [4, 14], [len, 10]], d), p4: 0.2, inhB: 8, inhA: 4, follicle: 4, endo: ease([[0, 55], [6, 18], [len, 10]], d) };
    case 'hcg': {
      const t = ov + 8;
      if (d <= t) return n;
      const at = natural(t, len); const r = (d - t) / Math.max(1, len - t);
      return { ...at, d, hcg: 100 * r * r, p4: at.p4 * (1 + 0.3 * r), e2: at.e2 * (1 + 0.5 * r), fsh: 14, lh: 3.5, inhA: 100, inhB: 10, follicle: 0, endo: 100 };
    }
  }
}
export const cycleCurve = (len: number, mode: Mode, step = 0.25) => {
  const out: CyclePoint[] = [];
  for (let d = 0; d <= len + 1e-9; d += step) out.push(cyclePoint(d, len, mode));
  return out;
};
export function phaseOf(d: number, len: number, mode: Mode): string {
  const ov = ovulationDay(len);
  if (mode === 'coc') return 'Suppressed: no selected follicle, no surge';
  if (mode === 'progestin') return 'Progestin effect: thin lining, no surge at this dose';
  if (mode === 'agonist') return d < 8 ? 'Flare: gonadotropins rise first' : 'Downregulated: ovary quiet';
  if (mode === 'antagonist') return 'Suppressed from the first days, no flare';
  if (mode === 'hcg' && d > ov + 8) return 'Corpus luteum rescued by hCG: no menses';
  if (d <= 5) return 'Menses and follicle recruitment';
  if (d < ov - 6) return 'Follicular phase: selection of one follicle';
  if (d < ov - 1.7) return 'Late follicular phase: the dominant follicle makes estradiol';
  if (d <= ov) return 'LH surge: ovulation follows within about a day and a half';
  if (d < ov + 5) return 'Early luteal phase: corpus luteum forms';
  if (d < ov + 10) return 'Mid-luteal phase: progesterone peaks, implantation window';
  return 'Late luteal phase: corpus luteum fades, FSH starts to rise';
}

/* ───────────── fertile window ───────────── */
/** Observed chance of conception, by hCG, from intercourse only on day k relative to ovulation (Wilcox 1995 and 1998, Table I of PMC4447791). */
export const WILCOX: Record<number, number> = { [-5]: 0.08, [-4]: 0.17, [-3]: 0.08, [-2]: 0.36, [-1]: 0.34, 0: 0.36 };
export function fertileWindow(min: number, max: number, luteal = LUTEAL) {
  const lo = Math.min(min, max); const hi = Math.max(min, max);
  return { ovFirst: lo - luteal, ovLast: hi - luteal, first: Math.max(1, lo - luteal - 5), last: hi - luteal };
}
/** Chance on one cycle day, averaged over every cycle length from min to max as equally likely. */
export function dayChance(day: number, min: number, max: number, luteal = LUTEAL) {
  const lo = Math.min(min, max); const hi = Math.max(min, max);
  let s = 0; let n = 0;
  for (let L = lo; L <= hi; L++) { s += WILCOX[day - (L - luteal)] ?? 0; n++; }
  return n ? s / n : 0;
}

/* ───────────── cycle-reader ───────────── */
export interface Labs { e2: number; lh: number; p4: number; fsh: 'low' | 'typical' | 'high'; hcg: boolean; day: number; len: number }
export interface Read { tone: 'ok' | 'warn' | 'stop' | 'info'; title: string; why: string; next: string }
export function readLabs(l: Labs): Read {
  if (l.hcg) return { tone: 'warn', title: 'Pregnant until located', why: 'A positive hCG comes before every other reading. High estradiol and progesterone then come from the rescued corpus luteum.', next: 'Locate the pregnancy: see pul and ectopic.' };
  if (l.p4 > 3) return { tone: 'ok', title: 'Luteal phase: ovulation happened recently', why: `Progesterone ${l.p4} ng/mL is above 3 ng/mL, enough to show recent ovulation. A single value does not grade the luteal phase, because levels swing up to sevenfold within hours.`, next: 'No further ovulation test is needed for this cycle.' };
  if (l.fsh === 'high' && l.e2 < 50) return { tone: 'stop', title: 'Ovarian pattern: FSH high, estradiol low', why: 'The pituitary is driving hard and the follicles are not answering. FIGO ovulatory disorder type III when it happens before the usual age of menopause.', next: 'Repeat the pair. See amenorrhea and menopause for thresholds and work-up.' };
  if (l.fsh === 'low' && l.lh < 3 && l.e2 < 30) return { tone: 'warn', title: 'Central pattern: gonadotropins and estradiol all low', why: 'The ovary is quiet because the signal is missing. FIGO type I (hypothalamic) or II (pituitary); a GnRH analog or combined pill gives the same picture.', next: 'Ask about weight, exercise, stress and drugs; check prolactin and TSH. See amenorrhea.' };
  if (l.lh >= 15 && l.e2 >= 100) return { tone: 'info', title: 'Midcycle surge', why: `LH ${l.lh} IU/L with estradiol ${l.e2} pg/mL: estradiol above 200 pg/mL for about 50 hours flips feedback to positive. Ovulation follows 34 to 36 hours after the surge begins.`, next: 'The two days before ovulation carry the best chance of conception.' };
  if (l.lh >= 15) return { tone: 'warn', title: 'LH high without the estradiol of a surge', why: 'A tonic LH rise is common in polycystic ovary syndrome and gives false-positive ovulation kits.', next: 'Look for irregular cycles and androgen excess. See pcos.' };
  if (l.day >= l.len - 8) return { tone: 'warn', title: 'No sign of ovulation where the luteal phase should be', why: `On day ${l.day} of a ${l.len}-day cycle progesterone should be above 3 ng/mL. It is ${l.p4}.`, next: 'The sample may be early, or this cycle had no ovulation. Repeat about one week before the expected period.' };
  if (l.e2 >= 90) return { tone: 'info', title: 'Late follicular phase', why: `Estradiol ${l.e2} pg/mL with low progesterone: a dominant follicle is working and the surge has not started.`, next: 'Expect the LH surge within days.' };
  return { tone: 'ok', title: 'Early or mid follicular phase', why: 'Low estradiol and progesterone with ordinary gonadotropins: normal for the first half of the cycle.', next: 'To test for ovulation, draw progesterone about one week before the expected period.' };
}

/* ───────────── abnormal bleeding ───────────── */
export type PbacItem = 'padLight' | 'padMod' | 'padFull' | 'tamLight' | 'tamMod' | 'tamFull' | 'clotSmall' | 'clotLarge';
export const PBAC: Record<PbacItem, number> = { padLight: 1, padMod: 5, padFull: 20, tamLight: 1, tamMod: 5, tamFull: 10, clotSmall: 1, clotLarge: 5 };
export const pbacScore = (c: Partial<Record<PbacItem, number>>) => (Object.keys(PBAC) as PbacItem[]).reduce((s, k) => s + PBAC[k] * Math.max(0, c[k] ?? 0), 0);
export const lossPct = (before: number, after: number) => (before > 0 ? (100 * (before - after)) / before : 0);
export const nnt = (a: number, b: number) => (a === b ? 0 : 1 / Math.abs(a - b));

export interface PalmIn {
  age: number; freq: 'none' | 'frequent' | 'normal' | 'infrequent'; irregular: boolean; heavy: boolean; long: boolean; between: boolean;
  polyp: boolean; adeno: boolean; fibroid: 'none' | 'sub' | 'other'; biopsy: 'none' | 'benign' | 'atypia';
  screen: boolean; drug: 'none' | 'anticoag' | 'hormone' | 'device'; unopposed: boolean; failed: boolean;
}
export function needsBiopsy(p: Pick<PalmIn, 'age' | 'unopposed' | 'failed'>) {
  const r: string[] = [];
  if (p.age >= 45) r.push('age 45 or older');
  if (p.unopposed) r.push('unopposed estrogen (long anovulation, obesity)');
  if (p.failed) r.push('bleeding that persists or failed medical therapy');
  return r;
}
export function palm(p: PalmIn) {
  const ovul = p.freq !== 'normal' || p.irregular;
  const code = {
    P: p.polyp ? '1' : '0', A: p.adeno ? '1' : '0', L: p.fibroid === 'none' ? '0' : p.fibroid === 'sub' ? '1(SM)' : '1(O)',
    M: p.biopsy === 'atypia' ? '1' : '0', C: p.screen ? '1' : '0', O: ovul ? '1' : '0',
    E: '0', I: p.drug === 'none' ? '0' : '1', N: '0',
  };
  const any = p.polyp || p.adeno || p.fibroid !== 'none' || p.biopsy === 'atypia' || p.screen || ovul || p.drug !== 'none';
  if (!any && (p.heavy || p.long || p.between)) code.E = '1';
  const full = `P${code.P} A${code.A} L${code.L} M${code.M} - C${code.C} O${code.O} E${code.E} I${code.I} N${code.N}`;
  const short = [code.P !== '0' && '-P', code.A !== '0' && '-A', code.L !== '0' && (p.fibroid === 'sub' ? '-L(SM)' : '-L(O)'), code.M !== '0' && '-M', code.C !== '0' && '-C', code.O !== '0' && '-O', code.E !== '0' && '-E', code.I !== '0' && '-I'].filter(Boolean).join(', ');
  const terms: string[] = [];
  if (p.freq === 'none') terms.push('amenorrhea'); if (p.freq === 'frequent') terms.push('frequent bleeding (under 24 days)'); if (p.freq === 'infrequent') terms.push('infrequent bleeding (over 38 days)');
  if (p.irregular) terms.push('irregular'); if (p.long) terms.push('prolonged (over 8 days)'); if (p.heavy) terms.push('heavy'); if (p.between) terms.push('intermenstrual bleeding');
  const tests = ['Pregnancy test and complete blood count, always', 'Ferritin when bleeding is heavy'];
  if (p.screen) tests.push('Von Willebrand panel plus platelets, PT, PTT and fibrinogen: a normal PT and PTT does not exclude von Willebrand disease');
  if (ovul) tests.push('TSH and prolactin, then androgens if there is acne or hair growth');
  if (p.heavy || p.between || p.adeno || p.fibroid !== 'none' || p.polyp) tests.push('Transvaginal ultrasound');
  if (p.polyp || p.fibroid === 'sub' || p.between) tests.push('Saline infusion scan or hysteroscopy to see the cavity');
  const bx = needsBiopsy(p);
  if (bx.length && p.biopsy === 'none') tests.push(`Endometrial biopsy: ${bx.join('; ')}`);
  let treat: string;
  if (p.biopsy === 'atypia') treat = 'Gynecologic oncology pathway: see uterine-cancer. No ablation, no simple cycle control.';
  else if (p.polyp) treat = 'Hysteroscopic polypectomy; it treats the bleeding and gives the histology.';
  else if (p.fibroid === 'sub') treat = 'Hysteroscopic myomectomy when the fibroid can be reached from the cavity; hormonal treatment or tranexamic acid meanwhile.';
  else if (p.drug === 'anticoag') treat = 'Keep the anticoagulant going, treat the lining: 52 mg levonorgestrel IUD first, replace iron, and consider a change from rivaroxaban to apixaban.';
  else if (p.drug === 'device') treat = 'Check the position of the device. NSAID during the bleeding days or a change to a levonorgestrel IUD.';
  else if (p.drug === 'hormone') treat = 'Ask about missed pills, interacting drugs and infection before you change the method. See contra-start.';
  else if (p.screen) treat = 'Levonorgestrel IUD or combined pill, tranexamic acid during menses. Avoid NSAIDs. Plan with hematology.';
  else if (p.adeno) treat = '52 mg levonorgestrel IUD first; dienogest or norethindrone acetate next; hysterectomy when childbearing is complete.';
  else if (ovul) treat = 'Regular progestin exposure protects the lining: levonorgestrel IUD, combined hormones, or a cyclic progestin. Treat the cause of the anovulation.';
  else if (p.fibroid === 'other') treat = 'Levonorgestrel IUD if the cavity is normal, tranexamic acid, or a GnRH antagonist with add-back. See fibroids.';
  else treat = '52 mg levonorgestrel IUD first; tranexamic acid, combined pill or NSAID when the IUD is not wanted.';
  return { full, short: short ? `AUB${short.replace(/, -/g, '; -')}` : 'No abnormal bleeding entered', terms, tests, bx, treat, code };
}

export interface HmbOpt { id: string; name: string; dose: string; lo: number; hi: number; ml?: [number, number, number]; note: string }
export const HMB: HmbOpt[] = [
  { id: 'iud', name: 'Levonorgestrel IUD 52 mg', dose: '20 mcg a day', lo: 71, hi: 95, ml: [-105.71, -201.1, -10.33], note: 'Best first choice in the network meta-analysis and in ECLIPSE. Irregular spotting in the first months.' },
  { id: 'prog', name: 'Continuous oral progestin', dose: 'norethindrone 2.5 to 5 mg daily', lo: 87, hi: 87, ml: [-76.93, -153.82, -0.05], note: 'Needs long-cycle or continuous use. A short luteal course does little for ovulatory bleeding.' },
  { id: 'coc', name: 'Combined pill', dose: '35 mcg ethinyl estradiol, daily', lo: 35, hi: 69, note: 'Also gives cycle control and contraception.' },
  { id: 'txa', name: 'Tranexamic acid', dose: '1,300 mg three times daily, up to 5 days of menses', lo: 26, hi: 54, ml: [-80.32, -127.67, -32.98], note: 'Not a hormone and not a contraceptive. Lower the dose when creatinine is above 1.4 mg/dL.' },
  { id: 'nsaid', name: 'NSAID', dose: 'naproxen 500 mg twice daily during bleeding', lo: 10, hi: 52, ml: [-40.67, -84.61, 3.27], note: 'Helps pain too. The confidence interval of the pooled effect crosses zero.' },
];
export interface HmbCtx { vte: boolean; estrogenNo: boolean; bleeder: boolean; wantsPregnancy: boolean; onCoc: boolean; cavity: boolean; kidney: boolean }
export function hmbCheck(id: string, c: HmbCtx): { use: 'yes' | 'care' | 'no'; why: string } {
  if (id === 'iud') { if (c.wantsPregnancy) return { use: 'no', why: 'contraceptive: not while trying to conceive' }; if (c.cavity) return { use: 'care', why: 'a distorted cavity raises expulsion and makes placement hard' }; return { use: 'yes', why: 'no reason against it' }; }
  if (id === 'prog') { if (c.wantsPregnancy) return { use: 'no', why: 'suppresses ovulation' }; if (c.vte) return { use: 'care', why: 'the norethindrone acetate label lists past clots as a contraindication' }; return { use: 'yes', why: 'no reason against it' }; }
  if (id === 'coc') { if (c.vte || c.estrogenNo) return { use: 'no', why: 'estrogen: clot, stroke or migraine-with-aura risk' }; if (c.wantsPregnancy) return { use: 'no', why: 'contraceptive' }; return { use: 'yes', why: 'no reason against it' }; }
  if (id === 'txa') { if (c.vte) return { use: 'no', why: 'label: contraindicated with current or past thromboembolism' }; if (c.onCoc) return { use: 'no', why: 'label: contraindicated with combined hormonal contraception' }; if (c.kidney) return { use: 'care', why: 'reduce the dose by creatinine' }; return { use: 'yes', why: 'suits women trying to conceive: taken only during menses' }; }
  if (c.bleeder) return { use: 'no', why: 'impairs platelets in a bleeding disorder' };
  if (c.kidney) return { use: 'no', why: 'kidney disease' };
  return { use: 'yes', why: c.wantsPregnancy ? 'taken only during menses' : 'no reason against it' };
}
export function txaRenal(cr: number) {
  if (cr <= 1.4) return '1,300 mg three times daily';
  if (cr <= 2.8) return '1,300 mg twice daily';
  if (cr <= 5.7) return '1,300 mg once daily';
  return '650 mg once daily';
}

export interface AcuteIn { pregnant: boolean; unstable: boolean; estrogenNo: boolean; clot: boolean; lesion: boolean; kg: number }
export function acutePlan(a: AcuteIn) {
  const steps: { t: string; b: string }[] = [];
  if (a.pregnant) return { title: 'Stop: this is pregnancy bleeding', tone: 'stop' as const, steps: [{ t: 'Different pathway', b: 'Resuscitate, scan, and think ectopic or incomplete miscarriage. See ectopic and preg-loss.' }] };
  if (a.unstable) steps.push({ t: 'Resuscitate', b: 'Two large-bore lines, crossmatch, transfuse on signs and not on the first hemoglobin.' }, { t: 'Tamponade', b: 'Foley balloon with 30 mL in the cavity, left 2 to 48 hours: it stopped bleeding in 17 of 20 women in one series.' });
  if (a.lesion) steps.push({ t: 'Treat the lesion', b: 'Hysteroscopy with removal. A prolapsing fibroid or retained tissue will not answer to hormones.' });
  const ivE = !a.estrogenNo && !a.clot;
  if (a.unstable && ivE) steps.push({ t: 'Conjugated estrogen 25 mg IV', b: 'Every 4 to 6 hours for up to 24 hours: bleeding stopped in 72% against 38% with placebo (34 women). Then a progestin or combined pill, because estrogen alone leaves an unstable lining.' });
  if (!a.unstable && ivE) steps.push({ t: 'Combined pill, 35 mcg ethinyl estradiol', b: 'One tablet three times daily for 7 days, then one daily for 3 weeks. Bleeding stopped in 88%, median 3 days.' });
  if (!a.unstable || !ivE) steps.push({ t: 'Medroxyprogesterone 20 mg', b: `Three times daily for 7 days, then 20 mg daily for 3 weeks. Bleeding stopped in 76%, median 3 days.${ivE ? '' : ' First choice here, because estrogen is out.'}` });
  if (!a.clot) steps.push({ t: 'Tranexamic acid', b: `10 mg/kg IV every 8 hours, at most 600 mg a dose: ${Math.min(600, Math.round(a.kg * 10))} mg for ${a.kg} kg. Or 1.3 g by mouth three times daily, up to 5 days. The label bars it together with combined hormones.` });
  steps.push({ t: 'Afterwards', b: 'Ferritin and iron, bleeding-disorder screen, biopsy if she meets the criteria, and a long-term plan before she leaves.' });
  if (a.unstable) steps.push({ t: 'If it fails', b: 'Hysteroscopy with curettage, then uterine artery embolization; hysterectomy last.' });
  return { title: a.unstable ? 'Unstable: tamponade and IV treatment now' : 'Stable: oral treatment is usually enough', tone: a.unstable ? 'stop' as const : 'info' as const, steps };
}

/* ───────────── fibroids ───────────── */
/** Share of a sphere of radius r lying beyond a plane at distance h past its near edge. */
export const capShare = (h: number, r: number) => { const x = clamp(h, 0, 2 * r); return r > 0 ? (x * x * (3 * r - x)) / (4 * r ** 3) : 0; };
export function fibroidGeometry(cm: number, pos: number) {
  const r = cm / 2; const wall = 2.5 + 0.55 * cm; // the wall stretches round the tumor
  const c = -r + (clamp(pos, 0, 100) / 100) * (wall + 2 * r);
  const inside = capShare(r - c, r); const outside = capShare(c + r - wall, r);
  return { r, wall, c, inside, outside };
}
export function figoType(cm: number, pos: number): string {
  const g = fibroidGeometry(cm, pos); const touch = 0.12;
  const inner = g.inside >= 0.94 ? '0' : g.inside > 0.5 ? '1' : g.inside > 0.01 ? '2' : g.c - g.r <= touch ? '3' : '';
  const outer = g.outside >= 0.94 ? '7' : g.outside > 0.5 ? '6' : g.outside > 0.01 ? '5' : '';
  if (inner && outer) return `${inner}-${outer}`;
  return inner || outer || '4';
}
export const FIGO_TEXT: Record<string, string> = {
  '0': 'Submucosal, on a stalk inside the cavity', '1': 'Submucosal, less than half in the wall', '2': 'Submucosal, half or more in the wall',
  '3': 'All in the wall but touching the endometrium', '4': 'Intramural, touching neither surface', '5': 'Subserosal, half or more in the wall', '6': 'Subserosal, less than half in the wall', '7': 'Subserosal, on a stalk outside', '8': 'Elsewhere, such as the cervix',
};
export function fibroidRoutes(type: string, cm: number) {
  const cav = /^[012]/.test(type); const deep = type.includes('-') || type === '2';
  const R: { n: string; ok: 'yes' | 'care' | 'no'; why: string }[] = [];
  R.push(cav ? { n: 'Hysteroscopic myomectomy', ok: deep ? 'care' : 'yes', why: type.includes('-') ? 'it reaches the serosa: the hysteroscope cannot finish it safely' : type === '2' ? 'reachable, but the deep part may need a second session' : 'most of it sits in the cavity' } : { n: 'Hysteroscopic myomectomy', ok: 'no', why: 'not in the cavity' });
  R.push(type === '0' ? { n: 'Laparoscopic or open myomectomy', ok: 'no', why: 'reach it from the cavity instead' } : { n: 'Laparoscopic or open myomectomy', ok: type === '1' ? 'care' : 'yes', why: cm > 10 ? 'open route more likely at this size' : 'reachable from the serosal side' });
  R.push(type === '0' || type === '7' ? { n: 'Transcervical radiofrequency', ok: 'no', why: type === '0' ? 'type 0 sloughs' : 'made for types 1 to 6' } : { n: 'Transcervical radiofrequency', ok: cm > 7 ? 'care' : 'yes', why: cm > 7 ? 'studied mostly under 7 to 10 cm' : 'made for types 1 to 6' });
  R.push(/^[017]$/.test(type) ? { n: 'Laparoscopic radiofrequency', ok: 'no', why: 'listed for types 2 to 6' } : { n: 'Laparoscopic radiofrequency', ok: cm > 7 ? 'care' : 'yes', why: cm > 7 ? 'first studied under 7 cm, later up to 10 cm' : 'listed for types 2 to 6' });
  R.push({ n: 'Uterine artery embolization', ok: type === '7' || type === '0' ? 'care' : 'yes', why: type === '7' || type === '0' ? 'a stalked fibroid can detach' : 'treats every fibroid at once; not a first choice before pregnancy' });
  R.push({ n: 'Hysterectomy', ok: 'yes', why: 'ends the problem and childbearing' });
  return R;
}
export function fibroidSymptoms(type: string, cm: number) {
  const s: string[] = [];
  if (/^[0123]/.test(type)) s.push('heavy bleeding'); if (/^[012]/.test(type)) s.push('intermenstrual bleeding', 'lower chance of implantation and more miscarriage');
  if (type === '4' && cm >= 4) s.push('heavy bleeding from a larger surface', 'pelvic pressure');
  if (/[567]$/.test(type)) s.push(cm >= 5 ? 'pressure: frequency, constipation, bulk' : 'often no symptoms');
  if (type === '7') s.push('sudden pain if the stalk twists');
  if (!s.length) s.push('often no symptoms');
  return s;
}

export interface FibIn { problem: 'bleed' | 'bulk' | 'fertility' | 'none'; cavity: boolean; big: boolean; future: boolean; clot: boolean; bone: boolean; over50: boolean }
export function fibroidOptions(f: FibIn) {
  const o: { n: string; ok: 'yes' | 'care' | 'no'; d: string }[] = [];
  const add = (n: string, ok: 'yes' | 'care' | 'no', d: string) => o.push({ n, ok, d });
  if (f.problem === 'none') { add('Observation', 'yes', 'About 25% of fibroids ever need treatment. Growth after menopause is not observation: image and think sarcoma.'); return o; }
  if (f.problem === 'fertility') {
    add('Hysteroscopic myomectomy', f.cavity ? 'yes' : 'no', f.cavity ? 'Submucosal fibroids lower pregnancy rates and removal appears to help.' : 'No cavity involvement: subserosal fibroids do not affect fertility, and benefit from removing intramural ones is unproven.');
    add('Hormonal or antagonist treatment', 'no', 'Suppresses ovulation or is contraceptive in effect.');
    add('Embolization', 'no', 'Lower live birth than myomectomy in the one small trial, very low certainty.'); return o;
  }
  const bleed = f.problem === 'bleed';
  add('Levonorgestrel IUD', bleed ? (f.cavity ? 'care' : 'yes') : 'no', bleed ? (f.cavity ? 'Expulsion rises when the cavity is distorted.' : 'First medical choice with a normal cavity.') : 'Does not shrink fibroids.');
  add('Tranexamic acid', !bleed || f.clot ? 'no' : 'yes', bleed ? (f.clot ? 'Contraindicated after a clot.' : '1,300 mg three times daily, up to 5 days of menses.') : 'Treats bleeding only.');
  add('Relugolix combination', f.clot || f.bone ? 'no' : bleed ? 'yes' : 'care', f.clot ? 'Boxed warning: thromboembolism.' : f.bone ? 'Contraindicated with osteoporosis.' : bleed ? 'Response 71 to 73% against 15 to 19% with placebo; limit 24 months.' : 'Fibroid volume did not shrink in the LIBERTY trials.');
  add('Leuprolide depot', 'care', 'Up to 3 months with iron, to correct anemia and shrink before surgery.');
  add('Myomectomy', 'yes', f.future ? 'The operation of choice when pregnancy is planned.' : 'Quality of life 8.0 points better than embolization at 2 years (FEMME).');
  add('Embolization', f.future ? 'care' : 'yes', `Further procedure within 4 years: 24% against 13% after myomectomy.${f.future ? ' Pregnancy evidence is thin.' : ''}`);
  add('Radiofrequency ablation', f.future ? 'no' : f.big ? 'care' : 'yes', f.future ? 'Not approved for women who want future fertility.' : 'Repeat procedure 8 to 11% at 3 years.');
  add('Hysterectomy', f.future ? 'no' : 'yes', f.future ? 'Ends childbearing.' : 'Definitive. If morcellation is needed: contained only, and never over 50, after menopause or with suspected cancer.');
  return o;
}

/* ───────────── endometriosis and pain ───────────── */
export interface PainIn { tried: 'none' | 'first' | 'second'; wantsPregnancy: boolean; estrogenNo: boolean; bone: boolean; teen: boolean; endometrioma: boolean }
export function painPlan(p: PainIn) {
  const s: { t: string; b: string; bone: string; hot: string }[] = [];
  if (p.wantsPregnancy) {
    s.push({ t: 'NSAID during menses', b: 'Hormones do not improve fertility and delay it: ESHRE advises against suppression for that purpose.', bone: 'none', hot: 'none' });
    s.push({ t: 'Laparoscopy for stage I to II', b: 'Treating visible lesions raised pregnancy to 20 weeks from 17.7% to 30.7% over 36 weeks (341 women).', bone: 'none', hot: 'none' });
    s.push({ t: 'IVF when age, tubes or semen point there', b: 'No routine surgery and no routine GnRH agonist first. See infertility.', bone: 'none', hot: 'none' });
    return s;
  }
  if (p.tried === 'none') {
    s.push({ t: 'NSAID, scheduled', b: 'Ibuprofen 800 mg, then 400 to 800 mg every 8 hours; start 1 to 2 days before menses.', bone: 'none', hot: 'none' });
    if (!p.estrogenNo) s.push({ t: 'Combined pill, continuous', b: 'Fewer bleeds, less pain. First-line in ESHRE 2022.', bone: 'none in adults', hot: 'none' });
    s.push({ t: 'Progestin', b: 'Norethindrone acetate 5 mg, stepped up by 2.5 mg every 2 weeks to 15 mg; levonorgestrel IUD; implant; dienogest 2 mg where sold.', bone: 'small', hot: 'few' });
    return s;
  }
  if (p.tried === 'first') {
    s.push({ t: 'Change class first', b: 'Pill to progestin, or oral progestin to levonorgestrel IUD.', bone: 'small', hot: 'few' });
    s.push(p.estrogenNo || p.bone || p.teen
      ? { t: 'GnRH antagonist: not here', b: p.bone ? 'Osteoporosis is a contraindication.' : p.teen ? 'The label covers adult premenopausal women.' : 'The combination carries estradiol and a boxed clot warning.', bone: '-', hot: '-' }
      : { t: 'Relugolix 40 mg with estradiol 1 mg and norethindrone acetate 0.5 mg', b: 'Period pain responders 75% against 27 to 30%; up to 24 months.', bone: '-0.7% spine at 6 months', hot: '13% vs 7%' });
    if (!p.bone && !p.teen) s.push({ t: 'Elagolix', b: '150 mg daily up to 24 months, or 200 mg twice daily up to 6 months for pain with sex.', bone: '-0.3 to -0.7% (150 mg), -2.5% (200 mg)', hot: '24% and 46%' });
    s.push({ t: 'Excision or ablation at laparoscopy', b: 'Discuss now if imaging shows deep disease or an endometrioma, or if she wants a tissue diagnosis.', bone: 'none', hot: 'none' });
    return s;
  }
  if (!p.bone) s.push({ t: 'Leuprolide 3.75 mg monthly with norethindrone acetate 5 mg', b: '6 months, one repeat with add-back, 12 months in all.', bone: '-0.3% at 6 months with add-back, -3.2% without', hot: '87% vs 98% without' });
  s.push({ t: 'Surgery by a team that treats deep disease', b: 'Remove an endometrioma by cystectomy, not drainage; protect ovarian tissue.', bone: 'none', hot: 'none' });
  s.push({ t: 'Look beyond the lesions', b: 'Pelvic floor, bladder, bowel, nerve and sensitization: open pain-sources.', bone: 'none', hot: 'none' });
  s.push({ t: 'After surgery: hormone for at least 18 to 24 months', b: 'Levonorgestrel IUD or combined pill to hold back period pain.', bone: 'small', hot: 'few' });
  return s;
}
/** Schematic prostaglandin level (0-100) at hour t after bleeding starts, for a dose started at hour `start` (null = no drug). */
export function pgLevel(t: number, start: number | null) {
  const free = 100 * Math.exp(-(((t - 10) / (t < 10 ? 14 : 26)) ** 2));
  if (start === null || t < start) return free;
  const block = 1 - Math.exp(-(t - start) / 3); // enzyme block builds in over hours
  const already = start > -12 ? 100 * Math.exp(-(((start - 10) / (start < 10 ? 14 : 26)) ** 2)) * Math.exp(-(t - start) / 9) : 0;
  return clamp(free * (1 - 0.72 * block) + 0.35 * already * block, 0, 100);
}
export const pgArea = (start: number | null) => { let s = 0; for (let t = -24; t <= 72; t++) s += pgLevel(t, start); return s; };
export interface DysIn { onset: 'menarche' | 'early' | 'late'; worse: boolean; between: boolean; sex: boolean; bleed: boolean; family: boolean; failed: boolean }
export function dysClass(d: DysIn) {
  const flags: string[] = [];
  if (d.onset === 'menarche') flags.push('pain from the very first period'); if (d.onset === 'late') flags.push('onset years after menarche');
  if (d.worse) flags.push('getting worse'); if (d.between) flags.push('pain outside the bleed'); if (d.sex) flags.push('pain with sex');
  if (d.bleed) flags.push('abnormal bleeding'); if (d.family) flags.push('family history of endometriosis or of urinary or uterine anomaly'); if (d.failed) flags.push('no relief after 3 months of NSAID and hormones');
  return { flags, secondary: flags.length > 0 };
}

const NONE: PalmIn = { age: 30, freq: 'normal', irregular: false, heavy: true, long: false, between: false, polyp: false, adeno: false, fibroid: 'none', biopsy: 'none', screen: false, drug: 'none', unopposed: false, failed: false };
export const TESTS: SelfTest[] = [
  ['PBAC 3 light pads, 6 moderate, 4 full, 2 large clots', pbacScore({ padLight: 3, padMod: 6, padFull: 4, clotLarge: 2 }), 123, 0],
  ['fertile window first day, cycles 26 to 32', fertileWindow(26, 32).first, 7, 0],
  ['fertile window last day, cycles 26 to 32', fertileWindow(26, 32).last, 18, 0],
  ['day chance on ovulation day of a fixed 28-day cycle', dayChance(14, 28, 28), 0.36, 1e-9],
  ['day chance day 13 averaged over 27 and 28', dayChance(13, 27, 28), 0.35, 1e-9],
  ['NNT to keep one more on treatment, ECLIPSE 64 vs 38%', nnt(0.64, 0.38), 3.846, 0.01],
  ['percent loss reduction 172 to 106 mL', lossPct(172, 106), 38.37, 0.01],
  ['NNT laparoscopy stage I-II', nnt(0.307, 0.177), 7.69, 0.01],
  ['half a sphere beyond its middle', capShare(2, 2), 0.5, 1e-9],
  ['FIGO type at the innermost position', Number(figoType(3, 0)), 0, 0],
  ['FIGO type at the outermost position', Number(figoType(3, 100)), 7, 0],
  ['FIGO type mid-wall', Number(figoType(3, 50)), 4, 0],
  ['natural mid-luteal progesterone', cyclePoint(21, 28, 'natural').p4, 12.3, 0.01],
  ['biopsy reasons at 45 with unopposed estrogen', needsBiopsy({ age: 45, unopposed: true, failed: false }).length, 2, 0],
  ['no cause found with heavy bleeding codes E', Number(palm(NONE).code.E), 1, 0],
];
