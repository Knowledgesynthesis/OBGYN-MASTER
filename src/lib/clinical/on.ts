import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, Number.isFinite(v) ? v : a));
export type Tone = 'ok' | 'warn' | 'stop' | 'info';
export interface Call { tone: Tone; title: string; body: string }
export function rng(seed: number) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ───────────── cervical screening engine ───────────── */
export type Hpv = 'none' | 'neg' | 'any' | 'h16' | 'h18' | 'other' | 'low';
export type Cyto = 'none' | 'nilm' | 'ascus' | 'lsil' | 'asch' | 'agc' | 'hsil' | 'unsat';
export type Hist = 'unknown' | 'neg' | 'pos' | 'treated';
export interface CcsIn { age: number; hpv: Hpv; cyto: Cyto; hist: Hist; self: boolean; preg: boolean; hiv: boolean; hyst: boolean }
export interface CcsOut extends Call { risk: number | null; note: string; why: string[]; src: string[] }
export const HPV_NAMES: Record<Hpv, string> = { none: 'Not done', neg: 'Negative', any: 'Positive, type not given', h16: 'HPV 16', h18: 'HPV 18', other: 'Types 45, 33/58, 31, 52, 35/39/68, 51', low: 'Types 56/59/66' };
export const CYTO_NAMES: Record<Cyto, string> = { none: 'Not done', nilm: 'NILM (normal)', ascus: 'ASC-US', lsil: 'LSIL', asch: 'ASC-H', agc: 'AGC', hsil: 'HSIL', unsat: 'Unsatisfactory' };
/** Immediate CIN 3+ risk in percent. Typed rows: ASCCP 2024 genotyping summary. Untyped row: 2019 risk paper. */
export const CIN3: Partial<Record<Hpv, Partial<Record<Cyto, number>>>> = {
  h16: { nilm: 7.8, ascus: 12.1, lsil: 7.2, hsil: 57.7 },
  h18: { nilm: 4.3, ascus: 6.8, lsil: 3.9, hsil: 41.8 },
  other: { nilm: 1.9, ascus: 3.1, lsil: 1.7, hsil: 23.7 },
  low: { nilm: 0.5, ascus: 0.8, lsil: 0.4, hsil: 7.1 },
  any: { nilm: 2.1, ascus: 4.4, lsil: 4.3, asch: 26, hsil: 49 },
  neg: { hsil: 25 },
};
export function cin3Risk(h: Hpv, c: Cyto, hist: Hist): number | null {
  if (h === 'any' && hist === 'neg' && (c === 'ascus' || c === 'lsil')) return c === 'ascus' ? 2.0 : 2.1;
  if (h === 'any' && hist === 'treated' && c === 'nilm') return 5.6;
  return CIN3[h]?.[c] ?? null;
}
/** The published action band for an immediate risk at age 25 or more, not pregnant. */
export function riskBand(r: number): 'surveil' | 'colpo' | 'either' | 'treat' {
  return r >= 60 ? 'treat' : r >= 25 ? 'either' : r >= 4 ? 'colpo' : 'surveil';
}
export function ccs(i: CcsIn): CcsOut {
  const S = (tone: Tone, title: string, body: string, why: string[], src: string[], risk: number | null = null, note = ''): CcsOut => ({ tone, title, body, why, src, risk, note });
  const pos = i.hpv === 'any' || i.hpv === 'h16' || i.hpv === 'h18' || i.hpv === 'other' || i.hpv === 'low';
  const risk = cin3Risk(i.hpv, i.cyto, i.hist);
  const typed = i.hpv === 'h16' || i.hpv === 'h18' || i.hpv === 'other' || i.hpv === 'low';
  const note = risk === null ? 'This pair is not in the open risk summaries; the action follows the guideline rule.' : typed ? 'Kaiser Permanente data in the ASCCP genotyping summary, 2024.' : 'ASCCP 2019 risk estimates.';
  const nothing = i.hpv === 'none' && i.cyto === 'none';
  if (i.hyst) {
    if (i.hist === 'treated') return S('info', 'Keep testing the vaginal cuff', 'High-grade disease was treated, so HPV-based testing continues every 3 years for at least 25 years, even without a cervix.', ['Hysterectomy ends screening only when no CIN 2 or worse was ever found.'], ['on-asccp19', 'on-uspstfcx']);
    return S('ok', 'Stop screening', 'The cervix is gone and there is no history of CIN 2 or worse. Check the operative report: a supracervical hysterectomy leaves the cervix behind.', ['Grade D from the USPSTF.'], ['on-uspstfcx']);
  }
  if (i.age < 21 && !i.hiv) return S('ok', 'Do not screen under 21', nothing ? 'Vaccinate instead. HPV is common, transient and rarely dangerous at this age.' : 'This test should not have been taken. Do not act on HPV alone; repeat cytology on the under-25 schedule if it was abnormal.', ['Grade D under 21, whatever the sexual history.'], ['on-uspstfcx', 'on-cdcvax']);
  if (i.self && (i.hiv || i.age < 25 || i.hist === 'treated')) return S('stop', 'Self-collection does not fit here', 'Take a clinician sample. Self-collected vaginal samples are for average-risk screening from 25 to 65, not for HIV, prior treatment, follow-up of an abnormal result, or symptoms.', ['A vaginal swab holds no cervical cells, so cytology and surveillance cannot be done on it.'], ['on-self25']);
  if (i.self && i.cyto !== 'none') return S('stop', 'A self-collected swab cannot carry cytology', 'Set cytology to "Not done", or switch self-collection off for the visit where the clinician took the sample.', ['The swab samples the vagina.'], ['on-self25']);
  if (i.self && pos && (i.hpv !== 'h16' && i.hpv !== 'h18')) return S('warn', 'Bring her in for a clinician sample', 'Cytology (or dual stain) on a cervical sample decides between colposcopy and a 1-year return.', ['HPV positive on a self-collected swab, type other than 16 or 18.'], ['on-acogcx26', 'on-geno24']);
  if (nothing) {
    if (i.hiv) return S('info', 'Start or continue the HIV schedule', 'Cytology from the time of diagnosis, yearly; after 3 normal years, every 3 years. Cotesting is an option from 30. Do not stop at 65.', ['HIV slows clearance and speeds progression.'], ['on-hivoi', 'on-hivny']);
    if (i.age > 65) return S('ok', i.hist === 'treated' ? 'Keep going past 65' : 'Check the last 10 years, then stop', i.hist === 'treated' ? 'After CIN 2 or worse, test every 3 years for at least 25 years.' : 'Stop after 2 negative cotests or HPV tests, or 3 negative cytologies, in 10 years with the last one recent. The American Cancer Society wants negative HPV tests at 60 and 65.', ['Missing history is not adequate screening: test her.'], ['on-acogcx26', 'on-acs25']);
    if (i.hist === 'treated') return S('info', 'Surveillance after treatment', 'HPV test at 6 months, then yearly for 3 years, then every 3 years for at least 25 years.', ['The risk of recurrence outlives routine screening.'], ['on-asccp19', 'on-ccjm']);
    if (i.age < 25) return S('info', 'Cytology every 3 years', 'USPSTF, HRSA and ACOG start cytology at 21. The American Cancer Society starts primary HPV testing at 25.', ['Under 25 most HPV clears, so HPV testing mostly finds infections that would go away.'], ['on-uspstfcx', 'on-hrsa', 'on-acs25']);
    if (i.age < 30) return S('info', 'Cytology every 3 years, or HPV every 5 years from 25', 'ACOG, HRSA and the USPSTF: cytology until 29. American Cancer Society: primary HPV every 5 years from 25.', ['The bodies disagree for ages 25 to 29 only.'], ['on-acogcx26', 'on-acs25']);
    return S('info', 'Primary HPV test every 5 years', 'Preferred from 30 to 65. A self-collected swab is acceptable at average risk; repeat it every 3 years. Alternatives: cotest every 5 years, cytology every 3 years.', ['HPV testing finds precancer earlier than cytology.'], ['on-hrsa', 'on-acogcx26', 'on-acs25']);
  }
  const preg = i.preg ? ' Pregnant: same threshold, biopsy is safe, no endocervical curettage, no treatment unless cancer is suspected. Look again 12 to 24 weeks later or at 4 weeks or more after birth.' : '';
  const PS = i.preg ? ['on-asccp19', 'on-pregcx'] : ['on-asccp19'];
  if (i.cyto === 'agc') return S('stop', 'Colposcopy with endocervical sampling', `${i.preg ? 'Colposcopy now, without endocervical curettage or endometrial biopsy.' : `Do both now${i.age >= 35 ? ', plus an endometrial biopsy because she is 35 or older' : ''}.`} HPV negative does not excuse this result.${preg}`, ['Atypical glandular cells can come from cervix, endometrium, tube or ovary.'], PS, risk, note);
  if (i.cyto === 'unsat') {
    if (i.hpv === 'h16' || i.hpv === 'h18') return S('stop', 'Colposcopy', `The type alone is enough.${preg}`, ['HPV 16 or 18 goes to colposcopy whatever the cytology.'], PS, risk, note);
    return S('warn', 'Repeat in 2 to 4 months', 'Treat inflammation or atrophy first if that spoiled the smear. A negative HPV result on an unsatisfactory sample does not count.', ['Too few cells for any conclusion.'], ['on-asccp19'], risk, note);
  }
  if (i.hiv && i.age < 30 && (i.cyto === 'lsil' || i.cyto === 'ascus')) return i.cyto === 'lsil'
    ? S('stop', 'Colposcopy', `With HIV, LSIL or worse goes to colposcopy at any age.${preg}`, ['HIV schedule: the relaxed rules for women under 25 do not apply.'], ['on-hivoi'], risk, note)
    : S('warn', 'Repeat cytology in 6 to 12 months', 'Colposcopy if the repeat is ASC-US or worse.', ['HIV schedule under 30.'], ['on-hivoi'], risk, note);
  if (i.age < 25) {
    if (i.cyto === 'asch' || i.cyto === 'hsil') return S('stop', 'Colposcopy, never treat without biopsy', `Under 25, high-grade cytology goes to colposcopy. Immediate excision is not an option at this age, and CIN 2 is usually watched.${preg}`, ['Regression is common and excision raises preterm birth later.'], PS, risk, note);
    if (i.cyto === 'ascus' && i.hpv === 'neg') return S('ok', 'Repeat cytology in 3 years', 'HPV negative takes the worry out of ASC-US.', ['Back to routine.'], ['on-asccp19'], risk, note);
    if (i.cyto === 'ascus' || i.cyto === 'lsil') return S('warn', 'Repeat cytology at 1 and 2 years', 'Colposcopy only if a repeat is high grade, or if low grade persists at 2 years. Two normal results return her to routine.', ['Low-grade cytology at this age is nearly always a passing infection.'], ['on-asccp19'], risk, note);
    if (i.hpv === 'h16' || i.hpv === 'h18') return S('warn', 'Repeat cytology in 1 year', 'Under 25 the plan follows cytology, not the HPV type. HPV testing should not have been sent.', ['Primary HPV screening starts at 25 at the earliest.'], ['on-asccp19'], risk, note);
    return S('ok', 'Cytology every 3 years', 'Routine until 25 or 30, depending on the guideline used.', ['Normal cytology.'], ['on-uspstfcx'], risk, note);
  }
  if (i.cyto === 'hsil') {
    if (i.preg) return S('stop', 'Colposcopy now', `Expedited treatment is off the table in pregnancy.${preg}`, [risk === null ? 'High-grade cytology.' : `Immediate CIN 3+ risk ${risk}%.`], PS, risk, note);
    if (i.hpv === 'h16') return S('stop', 'Excision without biopsy first is preferred', 'HPV 16 with HSIL is the one everyday pair at the 60% line. Colposcopy with biopsy is the fallback when she wants more children.', ['The 2019 estimate is 60%; the later data set gives 57.7%.'], ['on-asccp19', 'on-demarco'], risk, note);
    return S('stop', 'Excision now or colposcopy, both acceptable', 'Decide with her: age, wish for children, and whether she will come back.', [risk === null ? 'High-grade cytology.' : `Immediate CIN 3+ risk ${risk}%. Between 25 and 60% either road is acceptable; HSIL is managed this way even when a typed estimate falls just under it.`], ['on-asccp19'], risk, note);
  }
  if (i.cyto === 'asch') return S('stop', i.hpv === 'any' && !i.preg ? 'Colposcopy, or excision after counseling' : 'Colposcopy', `ASC-H goes to colposcopy whatever HPV shows, even below the 4% line.${preg}`, ['A negative HPV test does not cancel ASC-H.'], [...PS, 'on-ccjm'], risk, note);
  if (i.hist === 'treated' && (pos || i.cyto === 'ascus' || i.cyto === 'lsil')) return S('stop', 'Colposcopy', `Any abnormal result after treatment for high-grade disease goes to colposcopy.${preg}`, ['Even HPV positive with normal cytology carries 5.6% after treatment.'], PS, risk, note);
  if (i.hpv === 'h16' || i.hpv === 'h18') return S('stop', 'Colposcopy, even if cytology is normal', `${i.hpv === 'h18' ? 'HPV 18 hides in the canal and drives adenocarcinoma, so add endocervical sampling when she is not pregnant.' : 'HPV 16 is the most dangerous type.'}${i.cyto === 'none' ? ' Take cytology at the visit: HSIL would change the plan.' : ''}${preg}`, ['Genotype beats cytology for these two.'], [...PS, 'on-geno24'], risk, note);
  if (pos) {
    if (i.cyto === 'none') return S('warn', 'Triage with cytology or dual stain', 'ASC-US or worse, or a positive dual stain, goes to colposcopy. A negative triage test returns in 1 year.', ['HPV positive alone does not say who has precancer.'], ['on-geno24'], risk, note);
    if (i.hist === 'pos') return S('stop', 'Colposcopy: second positive in a row', `Persistence is what matters. Two consecutive HPV-positive results go to colposcopy even with normal cytology.${preg}`, ['Most infections clear within 2 years. This one has not.'], PS, risk, note);
    if (i.hpv === 'low') return S('warn', 'Repeat the HPV test in 1 year', 'NILM, ASC-US or LSIL with types 56/59/66: 1 year, and colposcopy if still positive.', ['The lowest-risk group on the panel, about 1% or less.'], ['on-geno24'], risk, note);
    if (i.cyto === 'nilm') return S('warn', 'Repeat the HPV test in 1 year', 'If positive again, colposcopy.', [`Immediate risk ${risk ?? 2.1}% is under the 4% line; the 5-year risk is too high for a longer wait.`], [...PS, 'on-risk20'], risk, note);
    if (i.hist === 'neg' && i.hpv === 'any') return S('warn', 'One year, not colposcopy', 'A documented negative HPV test within the last 5 years halves the risk, because this infection must be new.', [`Risk ${risk ?? 2}%, under the 4% line.`], ['on-risk20', 'on-asccp19'], risk, note);
    return S('stop', 'Colposcopy', `Biopsy at least 2 and up to 4 acetowhite areas.${preg}`, [i.hpv === 'other' ? 'For these types the panel pooled ASC-US or worse: 5.0%, over the 4% line.' : 'Over the 4% line.'], [...PS, i.hpv === 'other' ? 'on-geno24' : 'on-risk20'], risk, note);
  }
  if (i.hpv === 'neg') {
    if (i.cyto === 'lsil') return S('warn', 'Repeat in 1 year', 'HPV negative LSIL is low risk, but not low enough for a longer gap.', ['Guideline table; the exact figure sits in the restricted risk tables.'], ['on-asccp19'], risk, note);
    if (i.cyto === 'ascus') return S('ok', 'Return in 3 years', 'ASC-US with a negative HPV test is close to a normal result.', ['After a negative repeat cotest the 5-year risk is 0.14%.'], ['on-asccp19', 'on-risk20'], risk, note);
    if (i.hiv) return S('ok', 'Next cotest in 3 years', 'Both tests negative from age 30. Do not stop at 65.', ['HIV schedule.'], ['on-hivny'], risk, note);
    if (i.hist === 'treated') return S('ok', 'Next step of post-treatment surveillance', 'Yearly for 3 years, then every 3 years for at least 25 years.', ['One negative HPV test after treatment still leaves a 2.0% 5-year risk; three bring it to 0.44%.'], ['on-risk20', 'on-ccjm'], risk, note);
    if (i.hist === 'pos') return S('warn', 'Repeat in 1 year', 'One negative after a positive leaves about 0.9% at 5 years. A second negative brings it to 0.29%, a 3-year return.', ['The first negative may be latency.'], ['on-risk20'], risk, note);
    if (i.self) return S('ok', 'Repeat in 3 years', 'A self-collected negative is repeated at 3 years, not 5.', ['ACS 2025 and ACOG 2026.'], ['on-acs25', 'on-acogcx26'], risk, note);
    return S('ok', i.age > 65 ? 'Negative: stop if the last 10 years are complete' : 'Return in 5 years', '5-year CIN 3+ risk after a negative HPV test is 0.14%, under the 0.15% line.', ['The threshold for the 5-year return was set on this number.'], ['on-risk20', 'on-asccp19'], risk, note);
  }
  // cytology only
  if (i.cyto === 'lsil') return S('stop', 'Colposcopy', `LSIL without an HPV result is treated as HPV positive.${preg}`, ['Most LSIL carries HPV.'], PS, risk, note);
  if (i.cyto === 'ascus') return S('warn', 'Run the HPV test on this sample', 'Positive: colposcopy. Negative: 3 years. No reflex test available: repeat cytology in 1 year.', ['ASC-US alone cannot be placed.'], ['on-asccp19'], risk, note);
  if (i.hiv) return S('ok', 'Repeat in 1 year until 3 normals, then every 3 years', 'Continue past 65.', ['HIV schedule.'], ['on-hivoi', 'on-hivny'], risk, note);
  return S('ok', 'Return in 3 years', 'Normal cytology alone buys 3 years.', ['Cytology misses more than HPV testing, so the gap is shorter.'], ['on-uspstfcx'], risk, note);
}

/* ───────────── colposcopy scenes ───────────── */
export type ColpoGrade = 'normal' | 'g1' | 'g2' | 'inv';
export interface Scene { grade: ColpoGrade; clock: number; span: number; tz: 1 | 2 | 3; scj: number; decoy: number; seed: number; age: number; ref: string }
export const GRADES: Record<ColpoGrade, { name: string; signs: string; histo: string; next: string }> = {
  normal: { name: 'Normal transformation zone', signs: 'Pink squamous epithelium, faint translucent metaplasia at the junction, gland openings, iodine brown except the glandular ectropion.', histo: 'Metaplasia', next: 'Random biopsies are not needed when the referral risk was low. Return by the risk table.' },
  g1: { name: 'Grade 1 (minor)', signs: 'Thin, slowly appearing acetowhite with a map-like border, fine mosaic, fine punctation.', histo: 'Usually HPV effect or CIN 1', next: 'Biopsy 2 to 4 acetowhite areas. CIN 1 is watched, not treated.' },
  g2: { name: 'Grade 2 (major)', signs: 'Dense acetowhite that comes fast and stays, sharp border, coarse mosaic and punctation, cuffed gland openings, ridge or inner border sign.', histo: 'Usually CIN 2 or 3', next: 'Biopsy the densest part next to the junction, 2 to 4 samples. Plan excision if CIN 3.' },
  inv: { name: 'Suspicious for invasion', signs: 'Irregular surface, ulcer or mass, contact bleeding, atypical vessels: commas, corkscrews, sudden caliber change.', histo: 'Cancer until shown otherwise', next: 'Biopsy the edge of the lesion today, refer to gynecologic oncology. No ablation, no simple hysterectomy on a guess.' },
};
const SC: [ColpoGrade, number, number, 1 | 2 | 3, number, string][] = [
  ['g2', 1, 3, 1, 32, 'HPV 16 positive, HSIL'], ['g1', 7, 3, 1, 27, 'HPV positive, LSIL'], ['normal', 12, 0, 1, 24, 'HPV positive, ASC-US'], ['inv', 5, 4, 1, 46, 'Bleeding after sex'],
  ['g2', 9, 4, 2, 38, 'HPV 16 positive, NILM'], ['g1', 11, 2, 2, 34, 'HPV positive twice, NILM'], ['g2', 6, 2, 1, 29, 'HPV 31 positive, ASC-H'], ['normal', 3, 0, 3, 61, 'HPV 18 positive, NILM'],
];
export const SCENES_N = SC.length;
export function scene(k: number): Scene {
  const n = ((Math.round(clamp(k, 0, 1e6)) % SC.length) + SC.length) % SC.length;
  const [grade, clock, span, tz, age, ref] = SC[n];
  return { grade, clock, span, tz, scj: tz === 1 ? 46 : tz === 2 ? 30 : 12, decoy: ((clock + 5) % 12) + 1, seed: 11 + n * 17, age, ref };
}
export const clockDist = (a: number, b: number) => { const d = Math.abs(a - b) % 12; return Math.min(d, 12 - d); };
/** Right if the chosen hour lies inside the lesion. */
export const siteHit = (s: Scene, hour: number) => s.grade !== 'normal' && clockDist(s.clock, hour) <= s.span / 2;

/* ───────────── HPV story ───────────── */
export type Path = 'clear' | 'treated' | 'untreated' | 'vaccine';
export interface StoryPt { phase: string; layers: number; virus: number; breach: boolean; text: string; hpv: string; cyto: string }
export function story(p: Path, y: number): StoryPt {
  const t = clamp(y, 0, 30);
  if (p === 'vaccine') return { phase: 'Protected', layers: 0, virus: 0, breach: false, text: 'Antibody on the mucosa binds the virus at the basement membrane before it enters a basal cell. Covered types never start.', hpv: 'Negative', cyto: 'NILM' };
  if (t < 0.5) return { phase: 'Infection', layers: 0, virus: 0.5 + t, breach: false, text: 'Virus reaches a basal cell through a tiny break at the transformation zone. Copies stay low in the basal layer and rise as the cells climb.', hpv: 'Positive', cyto: 'NILM' };
  if (p === 'clear') return t < 2
    ? { phase: 'Productive infection', layers: 1, virus: clamp(1 - (t - 0.5) / 1.5, 0, 1), breach: false, text: 'Koilocytes in the upper layers and an LSIL smear are possible. This is virus making virus, not precancer.', hpv: 'Positive', cyto: t < 1.4 ? 'LSIL or ASC-US' : 'NILM' }
    : { phase: 'Cleared', layers: 0, virus: 0, breach: false, text: 'Cell-mediated immunity has cleared or silenced it. Most infections reach this point within 1 to 2 years.', hpv: 'Negative', cyto: 'NILM' };
  if (t < 3) return { phase: 'Persistent infection', layers: 2, virus: 1, breach: false, text: 'E6 breaks down p53 and E7 disables Rb. Cells in the lower layers keep dividing.', hpv: 'Positive', cyto: 'NILM, ASC-US or LSIL' };
  if (t < 5) return { phase: 'CIN 2', layers: 5, virus: 0.8, breach: false, text: 'Atypical cells fill up to two thirds of the thickness. Some still regress, mostly under 25 or 30.', hpv: 'Positive', cyto: 'ASC-H or HSIL' };
  if (p === 'treated') return t < 6
    ? { phase: 'CIN 3', layers: 8, virus: 0.7, breach: false, text: 'Full thickness. Found by screening, removed by excision this year.', hpv: 'Positive', cyto: 'HSIL' }
    : { phase: 'Treated', layers: 0, virus: 0, breach: false, text: 'Normal epithelium has grown back. Cancer risk at 30 years after adequate treatment was 0.7%. Testing goes on for at least 25 years.', hpv: 'Negative', cyto: 'NILM' };
  if (t < 14) return { phase: 'CIN 3', layers: 8, virus: 0.6, breach: false, text: 'Full thickness, basement membrane intact. No symptoms. This silent stretch is what screening is for.', hpv: 'Positive', cyto: 'HSIL' };
  return { phase: 'Invasion', layers: 8, virus: 0.5, breach: true, text: 'Tumor cells have crossed the basement membrane. Of women left with CIN 3, 31.3% (95% CI 22.7 to 42.3) had cancer at 30 years.', hpv: 'Positive', cyto: 'Cancer or HSIL' };
}

/* ───────────── FIGO 2018 cervix ───────────── */
export interface CxIn { depth: number; size: number; vagina: 'no' | 'upper' | 'lower'; para: 'no' | 'yes' | 'wall'; kidney: boolean; nodes: 'no' | 'pelvic' | 'pa'; organ: boolean; distant: boolean; lvsi: boolean; fert: boolean }
export function cxStage(i: CxIn): string {
  if (i.distant) return 'IVB';
  if (i.organ) return 'IVA';
  if (i.nodes === 'pa') return 'IIIC2';
  if (i.nodes === 'pelvic') return 'IIIC1';
  if (i.para === 'wall' || i.kidney) return 'IIIB';
  if (i.vagina === 'lower') return 'IIIA';
  if (i.para === 'yes') return 'IIB';
  if (i.vagina === 'upper') return i.size <= 40 ? 'IIA1' : 'IIA2';
  if (i.depth <= 3) return 'IA1';
  if (i.depth <= 5) return 'IA2';
  return i.size <= 20 ? 'IB1' : i.size <= 40 ? 'IB2' : 'IB3';
}
export function cxPlan(st: string, i: CxIn): { rx: string; fert: string; why: string; surv: string } {
  const loc = 'Localized: 91% alive at 5 years.'; const reg = 'Regional: 62% at 5 years.';
  const lateFert = 'The uterus cannot be kept. Ask about ovarian transposition and egg or embryo storage before radiation.';
  switch (st) {
    case 'IA1': return { rx: i.lvsi ? 'Cone or hysterectomy, and consider pelvic node assessment because vessels are involved.' : 'Cone with clear margins is complete treatment. Simple hysterectomy if childbearing is done.', fert: 'Cone and close follow-up.', why: 'Invasion of 3 mm or less without vessel involvement hardly ever reaches the nodes.', surv: loc };
    case 'IA2': return { rx: 'Hysterectomy with pelvic nodes. Low risk (no vessel invasion, negative sentinel node): simple hysterectomy may be enough.', fert: 'Cone or trachelectomy with node assessment.', why: 'The nodes start to matter past 3 mm.', surv: loc };
    case 'IB1': return { rx: 'Low risk (2 cm or less, limited stromal invasion): simple hysterectomy with nodes. Otherwise radical hysterectomy, by an open incision.', fert: 'Radical trachelectomy with nodes.', why: 'SHAPE: pelvic recurrence at 3 years 2.52% after simple and 2.17% after radical surgery. LACC: keyhole radical surgery cost survival.', surv: loc };
    case 'IB2': case 'IIA1': return { rx: 'Open radical hysterectomy with nodes, or chemoradiation. Outcomes are similar; avoid doing both.', fert: 'Selected centers only.', why: 'Choose the one treatment that is likely to be enough.', surv: st === 'IB2' ? loc : reg };
    case 'IVB': return { rx: 'Systemic: platinum and paclitaxel, with bevacizumab and pembrolizumab where they fit. Radiation for bleeding or pain, palliative care from the start.', fert: lateFert, why: 'Disease is outside any field a surgeon or a beam can cover.', surv: 'Distant: 20% at 5 years.' };
    default: return { rx: 'Weekly cisplatin with pelvic radiation, then brachytherapy. Add pembrolizumab for high-risk disease (KEYNOTE-A18), or give 6 weeks of carboplatin and paclitaxel first (INTERLACE).', fert: lateFert, why: 'Surgery first would leave most of these patients needing radiation as well.', surv: st === 'IB3' ? loc : reg };
  }
}

/* ───────────── bleeding after menopause ───────────── */
export const ppv = (prev: number, sens: number, spec: number) => { const a = prev * sens, b = (1 - prev) * (1 - spec); return a + b > 0 ? a / (a + b) : 0; };
export const missed = (prev: number, sens: number, spec: number) => { const a = prev * (1 - sens), b = (1 - prev) * spec; return a + b > 0 ? a / (a + b) : 0; };
export type Bx = 'none' | 'benign' | 'insuff' | 'polyp' | 'hyper' | 'ein' | 'cancer';
export interface PmbIn { prior: number; bleed: boolean; recur: boolean; mm: number; seen: boolean; bx: Bx; tam: boolean; ht: boolean; obese: boolean; dm: boolean; nulli: boolean; lynch: boolean; black: boolean; keep: boolean }
export const pmbFactors = (i: PmbIn) => [i.tam && 'tamoxifen', i.ht && 'hormone therapy', i.obese && 'BMI above 30', i.dm && 'diabetes', i.nulli && 'no births', i.lynch && 'Lynch syndrome', i.black && 'Black race (scan misses more cancers)'].filter(Boolean) as string[];
export interface PmbOut extends Call { p: number; pNote: string; src: string[] }
export function pmb(i: PmbIn): PmbOut {
  const f = pmbFactors(i);
  const sens = i.black ? 0.904 : 0.96;
  const spec = 0.61;
  const prior = clamp(i.prior, 0, 100) / 100;
  const thick = i.mm > 5;
  const pScan = !i.bleed ? (i.mm > 11 ? 0.067 : 0.00002) : !i.seen ? prior : thick ? ppv(prior, sens, spec) : missed(prior, sens, spec);
  const pNote = !i.bleed ? 'No bleeding: 6.7% above 11 mm, 0.002% at 11 mm or less (decision model).' : !i.seen ? 'A lining that is not fully seen gives no usable measurement, so the starting risk stands.' : `Bayes from a ${(prior * 100).toFixed(0)}% start, sensitivity ${(sens * 100).toFixed(0)}% and specificity ${(spec * 100).toFixed(0)}% at 5 mm${i.black ? ' (sensitivity from the 2024 cohort of Black women)' : ''}.`;
  const O = (tone: Tone, title: string, body: string, p: number, n: string, src: string[]): PmbOut => ({ tone, title, body, p, pNote: n, src });
  switch (i.bx) {
    case 'cancer': return O('stop', 'Gynecologic oncology now', 'Hysterectomy, removal of tubes and ovaries, sentinel nodes. Ask for MMR, p53 and POLE on the biopsy: the class changes the plan.', 1, 'Tissue diagnosis.', ['on-seom25', 'on-figo23']);
    case 'ein': return O('stop', i.keep ? 'Rule out cancer, then an LNG IUD' : 'Total hysterectomy, not supracervical, no ablation', i.keep ? 'Hysteroscopy with directed sampling first. LNG IUD or oral progestin, biopsy every 3 months until 2 are clear, hysterectomy if not clear by 12 months.' : 'Hysteroscopy with sampling beforehand finds hidden cancer best. Tell the surgeon who can stage her.', 0.426, 'Cancer already present in 42.6% of uteri removed for this diagnosis.', ['on-acogein', 'on-trimble', 'on-rcog67', 'on-femme']);
    case 'hyper': return O('warn', 'LNG IUD, biopsy every 6 months', 'Treat for at least 6 months. Two clear biopsies in a row before discharge. Look for the estrogen: weight, anovulation, tamoxifen, an ovarian tumor, unopposed estrogen.', 0.046, 'Progression without atypia: 1.2% at 4 years, 4.6% at 19 years.', ['on-rcog67', 'on-lacey']);
    case 'polyp': return O('warn', 'Hysteroscopic removal', 'Remove the whole polyp under vision and send it all. A blind biopsy samples a corner of it.', pScan, pNote, ['on-ccpmb']);
    case 'insuff': return O(i.bleed && (thick || !i.seen || i.recur || f.length > 0) ? 'stop' : 'warn', i.bleed && (thick || !i.seen || i.recur || f.length > 0) ? 'Not an answer: hysteroscopy with sampling' : 'Accept only if the scan is thin and complete', 'Insufficient tissue with a thin, fully seen lining usually means atrophy. With a thick or hidden lining, repeat bleeding or risk factors it means she has not been tested.', pScan, pNote, ['on-ccpmb', 'on-doll24']);
    case 'benign': return O(i.recur ? 'warn' : 'ok', i.recur ? 'She bled again: hysteroscopy' : 'Treat atrophy, tell her to return if it recurs', i.recur ? 'Office biopsy samples a small part of the cavity. A focal lesion hides behind a normal report.' : 'Vaginal estrogen for symptoms. Bleeding that comes back reopens the work-up.', pScan * 0.1, 'Illustration only: a normal biopsy is taken to cut the scan estimate tenfold.', ['on-ccpmb']);
    default: break;
  }
  if (!i.bleed) return i.mm > 11 ? O('warn', 'Consider a biopsy', 'No bleeding, but above 11 mm. Tamoxifen alone thickens the stroma, so in users without bleeding the number misleads.', pScan, pNote, ['on-sb04'])
    : O('ok', 'No biopsy', 'An incidental lining of 11 mm or less without bleeding needs nothing. Any later bleeding does.', pScan, pNote, ['on-sb04']);
  if (!i.recur && i.seen && i.mm <= 4 && f.length === 0) return O('ok', 'Biopsy may be left out, if she can come back quickly', 'One episode, a fully seen lining of 4 mm or less, no strong risk factor. This is the only group ACOG 2026 lets skip tissue.', pScan, pNote, ['on-ccpmb', 'on-cogpmb', 'on-sb98']);
  return O('stop', 'Ultrasound and endometrial biopsy, both', `Tissue is needed because: ${[i.recur && 'bleeding has recurred', !i.seen && 'the lining is not fully seen', i.mm > 4 && 'the lining is over 4 mm', ...f].filter(Boolean).join(', ')}.`, pScan, pNote, ['on-ccpmb', 'on-cogpmb', 'on-doll24']);
}

/* ───────────── endometrial molecular class and stage ───────────── */
export type EcClass = 'POLEmut' | 'MMRd' | 'p53abn' | 'NSMP';
export function ecClass(pole: boolean, mmr: boolean, p53: boolean): EcClass { return pole ? 'POLEmut' : mmr ? 'MMRd' : p53 ? 'p53abn' : 'NSMP'; }
export const RFS5: Record<EcClass, number> = { POLEmut: 98, MMRd: 72, NSMP: 74, p53abn: 48 };
/** Constant-hazard curve drawn through the published 5-year point. */
export const rfsAt = (c: EcClass, y: number) => 100 * Math.exp((Math.log(RFS5[c] / 100) / 5) * clamp(y, 0, 5));
export interface EcIn { myo: number; aggr: boolean; lvsi: boolean; cx: boolean; adnexa: boolean; onlyOvary: boolean; serosa: boolean; vagina: boolean; pelvicP: boolean; nodes: 'no' | 'pelvic' | 'pa'; organ: boolean; abdP: boolean; distant: boolean; cls: EcClass | 'unknown' }
export function ecStage(i: EcIn): { figo: string; old: string; why: string } {
  const old = i.distant || i.abdP ? 'IVB' : i.organ ? 'IVA' : i.nodes === 'pa' ? 'IIIC2' : i.nodes === 'pelvic' ? 'IIIC1' : i.vagina ? 'IIIB' : i.serosa || i.adnexa || i.pelvicP ? 'IIIA' : i.cx ? 'II' : i.myo >= 50 ? 'IB' : 'IA';
  const R = (figo: string, why: string) => ({ figo, old, why });
  if (i.distant) return R('IVC', 'Distant spread, or nodes above the renal vessels.');
  if (i.abdP) return R('IVB', 'Peritoneal disease beyond the pelvis.');
  if (i.organ) return R('IVA', 'Bladder or bowel mucosa invaded.');
  if (i.nodes === 'pa') return R('IIIC2', 'Para-aortic nodes positive.');
  if (i.nodes === 'pelvic') return R('IIIC1', 'Pelvic nodes positive, para-aortic clear.');
  if (i.pelvicP) return R('IIIB2', 'Pelvic peritoneum involved.');
  if (i.vagina) return R('IIIB1', 'Vagina or parametrium involved.');
  if (i.serosa) return R('IIIA2', 'Through the uterine serosa.');
  if (i.adnexa) {
    if (i.onlyOvary && !i.aggr && i.myo < 50 && !i.lvsi && !i.cx) return R('IA3', 'Low-grade tumor in uterus and one intact ovary, under half the wall, no substantial vessel invasion: these behave like two early cancers.');
    return R('IIIA1', 'Tube or ovary involved, and the four conditions for IA3 are not all met.');
  }
  if (i.cls === 'POLEmut') return R('IAmPOLEmut', 'A POLE mutation moves any early tumor down to IA, whatever the grade, cervix or vessels show.');
  if (i.cls === 'p53abn' && i.myo > 0) return R('IICmp53abn', 'Abnormal p53 with any muscle invasion moves an early tumor up to IIC.');
  const m = i.cls === 'MMRd' ? 'mMMRd' : i.cls === 'NSMP' ? 'mNSMP' : i.cls === 'p53abn' ? 'mp53abn' : '';
  if (i.aggr) return i.myo > 0 ? R(`IIC${m}`, 'Aggressive histology with any muscle invasion.') : i.cx ? R(`IIC${m}`, 'Aggressive histology beyond the endometrium.') : R(`IC${m}`, 'Aggressive histology limited to the endometrium or a polyp.');
  if (i.lvsi) return R(`IIB${m}`, 'Substantial vessel invasion: 5 or more vessels.');
  if (i.cx) return R(`IIA${m}`, 'Cervical stroma invaded.');
  if (i.myo >= 50) return R(`IB${m}`, 'Half the wall or more.');
  return i.myo > 0 ? R(`IA2${m}`, 'Less than half the wall.') : R(`IA1${m}`, 'Limited to the endometrium or a polyp.');
}

/* ───────────── adnexal mass ───────────── */
export type Loc = 'uni' | 'bi' | 'multi' | 'solid';
export type Known = 'none' | 'dermoid' | 'endometrioma' | 'hemorrhagic';
export interface MassIn { loc: Loc; mm: number; irregular: boolean; solid: number; pap: number; flow: number; shadow: boolean; ascites: boolean; echoes: boolean; known: Known; post: boolean }
export interface IotaOut { m: string[]; b: string[]; verdict: 'benign' | 'malignant' | 'inconclusive' }
export function iota(x: MassIn): IotaOut {
  const hasSolid = x.loc === 'solid' || x.solid > 0 || x.pap > 0; const m: string[] = []; const b: string[] = [];
  if (x.loc === 'solid' && x.irregular) m.push('M1');
  if (x.ascites) m.push('M2');
  if (x.pap >= 4) m.push('M3');
  if (x.loc === 'multi' && hasSolid && x.irregular && x.mm >= 100) m.push('M4');
  if (x.flow >= 4) m.push('M5');
  if (x.loc === 'uni' && !hasSolid) b.push('B1');
  if (x.loc !== 'solid' && hasSolid && x.solid < 7) b.push('B2');
  if (x.shadow) b.push('B3');
  if (x.loc === 'multi' && !hasSolid && !x.irregular && x.mm < 100) b.push('B4');
  if (x.flow <= 1) b.push('B5');
  return { m, b, verdict: m.length && !b.length ? 'malignant' : b.length && !m.length ? 'benign' : 'inconclusive' };
}
export interface Orads { cat: 1 | 2 | 3 | 4 | 5; why: string }
export function orads(x: MassIn): Orads {
  const base = ((): Orads => {
    const S = x.loc !== 'solid' && (x.solid > 0 || x.pap > 0);
    if (x.known !== 'none') return x.mm < 100 ? { cat: 2, why: `Typical ${x.known === 'hemorrhagic' ? 'hemorrhagic cyst' : x.known} under 10 cm` } : { cat: 3, why: 'Typical benign lesion of 10 cm or more' };
    if (x.loc === 'solid') {
      if (x.irregular) return { cat: 5, why: 'Solid with an irregular outline' };
      if (x.flow >= 4) return { cat: 5, why: 'Smooth solid with very strong flow' };
      if (x.flow <= 1) return { cat: 3, why: 'Smooth solid without flow' };
      return x.shadow ? { cat: 3, why: 'Smooth solid, shadowing, flow 2 to 3: fibroma pattern' } : { cat: 4, why: 'Smooth solid, no shadow, flow 2 to 3' };
    }
    if (S) {
      if (x.loc === 'uni') return x.pap >= 4 ? { cat: 5, why: 'Unilocular with 4 or more papillary projections' } : { cat: 4, why: 'Unilocular with a solid part or under 4 papillary projections' };
      return x.flow >= 3 ? { cat: 5, why: 'Two or more locules, solid part, flow 3 to 4' } : { cat: 4, why: 'Two or more locules, solid part, flow 1 to 2' };
    }
    if (x.loc === 'uni') {
      if (x.irregular) return { cat: 3, why: 'Unilocular with an irregular inner wall' };
      if (!x.post && !x.echoes && x.mm <= 30) return { cat: 1, why: 'Follicle: simple cyst of 3 cm or less before menopause' };
      return x.mm < 100 ? { cat: 2, why: `Smooth ${x.echoes ? 'unilocular' : 'simple'} cyst under 10 cm` } : { cat: 3, why: 'Smooth cyst of 10 cm or more' };
    }
    if (x.irregular) return { cat: 4, why: 'Two or more locules with irregular walls' };
    if (x.loc === 'bi') return x.mm < 100 ? { cat: 2, why: 'Smooth bilocular cyst under 10 cm' } : { cat: 3, why: 'Smooth bilocular cyst of 10 cm or more' };
    if (x.flow >= 4) return { cat: 4, why: 'Smooth multilocular with very strong flow' };
    return x.mm < 100 ? { cat: 3, why: 'Smooth multilocular under 10 cm' } : { cat: 4, why: 'Smooth multilocular of 10 cm or more' };
  })();
  return x.ascites && base.cat >= 3 ? { cat: 5, why: `Ascites with a mass that is already category ${base.cat}` } : base;
}
export const ORADS_RISK: Record<number, string> = { 1: 'normal ovary', 2: 'under 1%', 3: '1 to under 10%', 4: '10 to under 50%', 5: '50% or more' };
export function oradsAction(c: number, x: MassIn): string {
  if (c === 1) return 'Nothing. Call it a follicle, not a cyst, in the report.';
  if (c === 2) {
    if (x.known !== 'none') return 'Manage the known lesion: ultrasound follow-up or surgery for symptoms, growth or her plans.';
    if (x.loc === 'uni' && !x.echoes) return x.mm <= 30 ? 'No follow-up.' : x.mm <= 50 && !x.post ? 'No follow-up before menopause.' : 'Ultrasound in 12 months.';
    return x.mm <= 30 ? (x.post ? 'Ultrasound in 12 months.' : 'No follow-up.') : 'Ultrasound in 6 months.';
  }
  if (c === 3) return 'Gynecology. If it is not removed, ultrasound within 6 months. Solid: expert scan or MRI.';
  if (c === 4) return 'Expert scan or MRI, and gynecology with gynecologic oncology input.';
  return 'Gynecologic oncology. Do not puncture, drain or operate locally.';
}
export const uPoints = (n: number) => (n <= 0 ? 0 : n === 1 ? 1 : 3);
export const rmi = (n: number, post: boolean, ca: number) => uPoints(n) * (post ? 3 : 1) * clamp(ca, 0, 100000);
/** ROMA on the 0 to 10 scale of the FDA summary (HE4 EIA with ARCHITECT CA 125 II). */
export function roma(he4: number, ca: number, post: boolean) {
  const h = Math.log(clamp(he4, 1, 100000)), c = Math.log(clamp(ca, 1, 100000));
  const pi = post ? -8.09 + 1.04 * h + 0.732 * c : -12.0 + 2.38 * h + 0.0626 * c;
  return (Math.exp(pi) / (1 + Math.exp(pi))) * 10;
}
export const romaHigh = (r: number, post: boolean) => r >= (post ? 2.77 : 1.31);

export interface MarkIn { age: number; ca125: boolean; afp: boolean; hcg: boolean; ldh: boolean; inhibin: boolean; testo: boolean; cea: boolean; estro: boolean; dermoid: boolean }
export const TUMORS: { id: string; name: string; cell: string; ages: [number, number]; w: Partial<Record<keyof MarkIn, number>>; key: string; rx: string }[] = [
  { id: 'hgsc', name: 'High-grade serous carcinoma', cell: 'Tube (fimbria)', ages: [45, 85], w: { ca125: 4 }, key: 'CA-125. Up to 80% start in the fimbria.', rx: 'Debulk to no visible disease, carboplatin and paclitaxel, BRCA and HRD testing, PARP inhibitor.' },
  { id: 'muc', name: 'Mucinous tumor', cell: 'Epithelium', ages: [25, 80], w: { cea: 4, ca125: 1 }, key: 'CEA or CA 19-9. Look for a primary in stomach, colon, appendix or pancreas.', rx: 'Remove, examine the appendix and bowel, endoscopy when CEA leads.' },
  { id: 'dys', name: 'Dysgerminoma', cell: 'Germ cell', ages: [8, 32], w: { ldh: 4, hcg: 1 }, key: 'LDH, sometimes a little hCG. AFP stays normal.', rx: 'Remove one ovary, keep the uterus and the other. Very sensitive to platinum. Check the karyotype before menarche.' },
  { id: 'yst', name: 'Yolk sac tumor', cell: 'Germ cell', ages: [4, 32], w: { afp: 5 }, key: 'AFP. Grows in weeks.', rx: 'Fertility-sparing surgery at every stage, then bleomycin, etoposide and cisplatin.' },
  { id: 'chor', name: 'Choriocarcinoma or embryonal', cell: 'Germ cell', ages: [4, 40], w: { hcg: 5, afp: 1 }, key: 'hCG. Rule out pregnancy and molar disease first.', rx: 'Combination chemotherapy; highly curable.' },
  { id: 'imm', name: 'Immature teratoma', cell: 'Germ cell', ages: [4, 30], w: { afp: 2, dermoid: 3 }, key: 'AFP may be a little raised. Graded by immature neural tissue.', rx: 'Fertility-sparing surgery, chemotherapy by stage and grade.' },
  { id: 'derm', name: 'Mature teratoma (dermoid)', cell: 'Germ cell', ages: [8, 55], w: { dermoid: 5 }, key: 'Fat, hair and shadow on the scan. Markers normal; CA 19-9 may rise.', rx: 'Cystectomy when large, painful or growing. Torsion is the usual emergency.' },
  { id: 'gran', name: 'Granulosa cell tumor', cell: 'Sex cord', ages: [2, 80], w: { inhibin: 5, estro: 3 }, key: 'Inhibin B and AMH. Makes estrogen: early puberty in a child, bleeding after menopause.', rx: 'Surgery. Sample the endometrium. Recurs late, so follow the marker for years.' },
  { id: 'sl', name: 'Sertoli-Leydig tumor', cell: 'Sex cord', ages: [10, 45], w: { testo: 5, afp: 1, inhibin: 1 }, key: 'Testosterone, sometimes AFP. Fast virilization.', rx: 'Remove one ovary in the young. Ask about DICER1.' },
];
export function rankTumors(i: MarkIn) {
  const raw = TUMORS.map((t) => {
    let s = 0; (Object.keys(t.w) as (keyof MarkIn)[]).forEach((k) => { if (i[k] === true) s += t.w[k] ?? 0; });
    const inAge = i.age >= t.ages[0] && i.age <= t.ages[1];
    const gap = inAge ? 0 : Math.min(Math.abs(i.age - t.ages[0]), Math.abs(i.age - t.ages[1]));
    const prior = t.id === 'derm' ? 1.4 : t.id === 'hgsc' ? 1.2 : 0.8;
    return { t, s: Math.max(0.02, (prior + s) * Math.exp(-gap / 6)) };
  });
  const sum = raw.reduce((a, r) => a + r.s, 0);
  return raw.map((r) => ({ t: r.t, p: r.s / sum })).sort((a, b) => b.p - a.p);
}

export type Gene = 'BRCA1' | 'BRCA2' | 'RAD51C/D' | 'BRIP1' | 'PALB2' | 'MLH1' | 'MSH2' | 'MSH6' | 'PMS2';
export const GENES: Record<Gene, { ov: [number, number]; ovText: string; breast: string; endo: number | null; from: number; to: number; ages: string; note: string; src: string[] }> = {
  BRCA1: { ov: [36, 53], ovText: '44% by 80 (36 to 53)', breast: '72% by 80', endo: null, from: 35, to: 40, ages: '35 to 40, once childbearing is done', note: 'Breast MRI and mammogram yearly. Most cancers are triple negative.', src: ['on-kuchen', 'on-hbocsurg'] },
  BRCA2: { ov: [11, 25], ovText: '17% by 80 (11 to 25)', breast: '69% by 80', endo: null, from: 40, to: 45, ages: '40 to 45', note: 'Cancers come later than with BRCA1, so surgery can wait about 5 years more.', src: ['on-kuchen', 'on-hbocsurg'] },
  'RAD51C/D': { ov: [5, 13], ovText: '5 to 13% lifetime', breast: 'moderately raised', endo: null, from: 45, to: 50, ages: '45 to 50', note: 'Moderate risk: close to natural menopause, so less is lost.', src: ['on-hbocsurg'] },
  BRIP1: { ov: [5, 7], ovText: 'about 6% lifetime', breast: 'not clearly raised', endo: null, from: 45, to: 50, ages: '45 to 50', note: 'An ovarian cancer gene without a clear breast signal.', src: ['on-hbocsurg'] },
  PALB2: { ov: [3, 5], ovText: '3 to 5% lifetime', breast: 'high: MRI and a mastectomy talk', endo: null, from: 45, to: 55, ages: 'no fixed age; consider after 45 with family history', note: 'Mainly a breast gene.', src: ['on-hbocsurg'] },
  MLH1: { ov: [7.4, 19.7], ovText: '11.0% by 75', breast: 'not a breast gene', endo: 37.0, from: 40, to: 45, ages: 'hysterectomy with ovaries is commonly offered from about 40', note: 'Colonoscopy matters most.', src: ['on-plsd'] },
  MSH2: { ov: [11.8, 31.2], ovText: '17.4% by 75', breast: 'not a breast gene', endo: 48.9, from: 40, to: 45, ages: 'hysterectomy with ovaries is commonly offered from about 40', note: 'The highest endometrial risk of the four.', src: ['on-plsd'] },
  MSH6: { ov: [3.7, 38.6], ovText: '10.8% by 75', breast: 'not a breast gene', endo: 41.1, from: 40, to: 50, ages: 'hysterectomy with ovaries is commonly offered from about 40', note: 'Endometrial cancer is often the first cancer in the family.', src: ['on-plsd'] },
  PMS2: { ov: [0.5, 43.3], ovText: '3.0% by 75 (few cases)', breast: 'not a breast gene', endo: 12.8, from: 45, to: 55, ages: 'individual', note: 'No clear rise in cancer in this cohort.', src: ['on-plsd'] },
};

/* ───────────── breast ───────────── */
export type Shape = 'oval' | 'round' | 'irregular';
export type Margin = 'circ' | 'indistinct' | 'angular' | 'spiculated';
export type Echo = 'anechoic' | 'debris' | 'hypo' | 'mixed';
export type Post = 'none' | 'enhance' | 'shadow';
export interface LumpIn { shape: Shape; margin: Margin; echo: Echo; post: Post; tall: boolean; flow: boolean; calc: boolean; node: boolean }
export interface LumpOut { cat: '2' | '3' | '4A' | '4B' | '4C' | '5'; lo: number; hi: number; bad: string[]; name: string; next: string }
export function lump(x: LumpIn): LumpOut {
  const bad = [x.shape === 'irregular' && 'irregular shape', x.margin === 'indistinct' && 'indistinct margin', x.margin === 'angular' && 'angular margin', x.margin === 'spiculated' && 'spiculated margin', x.tall && 'taller than wide', x.post === 'shadow' && 'shadow behind', x.calc && 'calcifications inside', x.node && 'abnormal axillary node', x.echo === 'mixed' && 'solid and cystic parts'].filter(Boolean) as string[];
  if (x.echo === 'anechoic' && !bad.length && x.margin === 'circ' && !x.flow) return { cat: '2', lo: 0, hi: 0, bad, name: 'Simple cyst', next: 'Benign. Aspirate only if it hurts. Clear fluid and a lump that vanishes end the matter.' };
  if (!bad.length) return { cat: '3', lo: 0, hi: 2, bad, name: x.echo === 'debris' || x.echo === 'anechoic' ? 'Complicated cyst' : 'Probable fibroadenoma', next: 'Imaging at 6 months and out to 2 years, or a core biopsy if it grows, worries her or she cannot return.' };
  if (x.margin === 'spiculated' && x.shape === 'irregular' && bad.length >= 3) return { cat: '5', lo: 95, hi: 100, bad, name: 'Classic cancer pattern', next: 'Core biopsy with a clip this week, both-breast mammogram, axillary ultrasound. A benign core is discordant: excise.' };
  const w = bad.length + (x.margin === 'spiculated' ? 2 : x.margin === 'angular' ? 1 : 0) + (x.shape === 'irregular' ? 1 : 0) + (x.node ? 1 : 0);
  if (w >= 5) return { cat: '4C', lo: 50, hi: 95, bad, name: 'High suspicion', next: 'Core biopsy now. Benign pathology would not match: repeat or excise.' };
  if (w >= 3) return { cat: '4B', lo: 10, hi: 50, bad, name: 'Moderate suspicion', next: 'Core biopsy. Check that pathology and picture agree.' };
  return { cat: '4A', lo: 2, hi: 10, bad, name: 'Low suspicion', next: 'Core biopsy. A benign result such as fibroadenoma is expected and accepted.' };
}
export const firstTest = (age: number, preg: boolean) => (preg ? { t: 'Ultrasound first', why: 'Pregnant or lactating: ultrasound, then mammography if it is suspicious or does not explain the lump. With shielding the fetal dose is trivial. Every lump that stays gets a core biopsy.' } : age < 30 ? { t: 'Ultrasound first', why: 'Under 30: dense tissue hides masses on mammography and cancer is rare.' } : age < 40 ? { t: 'Ultrasound or diagnostic mammography first', why: 'From 30 to 39 either may lead; most units do both the same day.' } : { t: 'Diagnostic mammography, then ultrasound', why: 'From 40 mammography comes first, with ultrasound the same day. A normal mammogram misses 10 to 15% of palpable cancers.' });

export interface Scr { mam: number; mort: number; dead: number; ly: number; fp: number; bx: number; over: number }
/** CISNET medians per 1000 women, digital breast tomosynthesis, versus no screening. Key: interval-start-stop. */
export const SCR: Record<string, Scr> = {
  '2-40-74': { mam: 16116, mort: 30.0, dead: 8.2, ly: 165.2, fp: 1376, bx: 201, over: 14 }, '2-45-74': { mam: 13299, mort: 27.5, dead: 7.5, ly: 141.3, fp: 1080, bx: 164, over: 13 }, '2-50-74': { mam: 11208, mort: 25.4, dead: 6.7, ly: 120.8, fp: 873, bx: 136, over: 12 },
  '1-40-74': { mam: 31273, mort: 37.0, dead: 10.3, ly: 216.6, fp: 2096, bx: 288, over: 21 }, '1-45-74': { mam: 26349, mort: 34.1, dead: 9.7, ly: 193.3, fp: 1647, bx: 234, over: 20 }, '1-50-74': { mam: 21500, mort: 30.6, dead: 8.6, ly: 155.6, fp: 1277, bx: 186, over: 18 },
  '2-40-79': { mam: 17397, mort: 33.3, dead: 8.9, ly: 173.9, fp: 1440, bx: 210, over: 17 }, '2-45-79': { mam: 15218, mort: 32.1, dead: 8.6, ly: 153.4, fp: 1176, bx: 176, over: 16 }, '2-50-79': { mam: 12488, mort: 28.0, dead: 7.6, ly: 129.3, fp: 937, bx: 144, over: 14 },
  '1-40-79': { mam: 34441, mort: 41.7, dead: 11.5, ly: 229.7, fp: 2224, bx: 304, over: 25 }, '1-45-79': { mam: 29517, mort: 39.1, dead: 10.9, ly: 207.1, fp: 1774, bx: 250, over: 24 }, '1-50-79': { mam: 24687, mort: 34.5, dead: 9.8, ly: 173.2, fp: 1405, bx: 202, over: 22 },
};
export const scr = (iv: number, start: number, stop: number): Scr => SCR[`${iv}-${start}-${stop}`] ?? SCR['2-40-74'];

export interface DisIn { spont: boolean; uni: boolean; single: boolean; color: 'milky' | 'green' | 'clear' | 'bloody'; mass: boolean; preg: boolean; age: number }
export function discharge(i: DisIn): Call & { path: 'physio' | 'galact' | 'patho'; why: string[] } {
  const why = [i.spont && 'comes on its own', i.uni && 'one breast', i.single && 'one duct', i.color === 'bloody' && 'bloody', i.color === 'clear' && 'clear or serous', i.mass && 'a lump'].filter(Boolean) as string[];
  const test = i.age < 30 ? 'ultrasound' : i.age < 40 ? 'ultrasound with or without mammography' : 'diagnostic mammography and ultrasound';
  if (i.mass) return { path: 'patho', tone: 'stop', title: 'Work up the lump first', body: `Order ${test} and a core biopsy of the mass. The discharge follows the lump's diagnosis.`, why };
  if (i.color === 'milky') return { path: 'galact', tone: 'info', title: i.preg ? 'Normal in pregnancy and lactation' : 'Galactorrhea: hormones, not breast imaging', body: i.preg ? 'Milk or colostrum needs no test.' : 'Pregnancy test first, then prolactin and TSH, and read the drug list (antipsychotics, metoclopramide, opioids).', why };
  if (i.preg && i.color === 'bloody' && !i.single) return { path: 'patho', tone: 'warn', title: 'Often the rusty-pipe change of late pregnancy', body: 'New ducts and vessels can ooze from both breasts late in pregnancy and in the first days of nursing. Examine, and scan if it lasts or comes from one duct.', why };
  if (i.color === 'bloody' || i.color === 'clear' || (i.spont && i.uni && i.single)) return { path: 'patho', tone: 'stop', title: 'Pathologic discharge: image, then usually a surgeon', body: `Order ${test}. BI-RADS 4 or 5: biopsy. Normal imaging: duct excision, or an exam at 6 months with imaging for 1 to 2 years. Do not send cytology.`, why };
  return { path: 'physio', tone: 'ok', title: 'Physiologic: reassure', body: 'Green, gray or yellow fluid from several ducts, seen only when squeezed. Stop squeezing. No imaging beyond routine screening.', why };
}

const base: CcsIn = { age: 35, hpv: 'none', cyto: 'none', hist: 'unknown', self: false, preg: false, hiv: false, hyst: false };
const mass0: MassIn = { loc: 'uni', mm: 40, irregular: false, solid: 0, pap: 0, flow: 1, shadow: false, ascites: false, echoes: false, known: 'none', post: false };
const cx0: CxIn = { depth: 8, size: 18, vagina: 'no', para: 'no', kidney: false, nodes: 'no', organ: false, distant: false, lvsi: false, fert: false };
const ec0: EcIn = { myo: 30, aggr: false, lvsi: false, cx: false, adnexa: false, onlyOvary: false, serosa: false, vagina: false, pelvicP: false, nodes: 'no', organ: false, abdP: false, distant: false, cls: 'unknown' };
const is = (a: unknown, b: unknown) => (a === b ? 1 : 0);
export const TESTS: SelfTest[] = [
  ['RMI: 2 features, after menopause, CA-125 50', rmi(2, true, 50), 450, 0.01],
  ['RMI: 1 feature, before menopause, CA-125 80', rmi(1, false, 80), 80, 0.01],
  ['RMI: no feature gives zero', rmi(0, true, 900), 0, 0.01],
  ['ROMA before menopause, HE4 60, CA-125 30', roma(60, 30, false), 1.148, 0.005],
  ['ROMA after menopause, HE4 120, CA-125 100', roma(120, 100, true), 5.646, 0.005],
  ['IOTA: smooth unilocular cyst is benign', is(iota(mass0).verdict, 'benign'), 1, 0],
  ['IOTA: irregular solid, flow 4, ascites is malignant with 3 M rules', iota({ ...mass0, loc: 'solid', irregular: true, flow: 4, ascites: true }).m.length, 3, 0],
  ['O-RADS: smooth multilocular 12 cm is 4', orads({ ...mass0, loc: 'multi', mm: 120, flow: 2 }).cat, 4, 0],
  ['O-RADS: simple 6 cm cyst is 2', orads({ ...mass0, mm: 60 }).cat, 2, 0],
  ['Chance of cancer above 5 mm: 9% prior, 96/61', ppv(0.09, 0.96, 0.61), 0.1958, 0.001],
  ['Chance left at 5 mm or less: 10% prior, 96/61', missed(0.1, 0.96, 0.61), 0.0072, 0.0002],
  ['FIGO 2018: 18 mm, 8 mm deep is IB1', is(cxStage(cx0), 'IB1'), 1, 0],
  ['FIGO 2018: pelvic node overrides size', is(cxStage({ ...cx0, nodes: 'pelvic' }), 'IIIC1'), 1, 0],
  ['FIGO 2023: p53abn with invasion is IICmp53abn', is(ecStage({ ...ec0, cls: 'p53abn' }).figo, 'IICmp53abn'), 1, 0],
  ['FIGO 2023: low grade, 30% invasion is IA2', is(ecStage(ec0).figo, 'IA2'), 1, 0],
  ['HPV 16 with NILM goes to colposcopy', ccs({ ...base, hpv: 'h16', cyto: 'nilm' }).title.startsWith('Colposcopy') ? 1 : 0, 1, 0],
  ['HPV+ ASC-US after a negative test: 2.0%', cin3Risk('any', 'ascus', 'neg') ?? 0, 2.0, 0.001],
  ['p53abn curve passes 48% at 5 years', rfsAt('p53abn', 5), 48, 0.01],
];
