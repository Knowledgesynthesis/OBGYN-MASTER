import type { SelfTest } from './types';

/* Contraception math and rules. Values are checked in obgyn-work/verified-cn.md. */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));

/* ───────────── US MEC 2024 lookups ───────────── */

export type Method = 'cu' | 'lng' | 'implant' | 'dmpa' | 'pop' | 'chc';
export const METHODS: { id: Method; name: string; typical: string; first: number }[] = [
  { id: 'implant', name: 'Implant', typical: '0.1%', first: 0.1 },
  { id: 'lng', name: 'Hormonal IUD', typical: '0.1 to 0.4%', first: 0.4 },
  { id: 'cu', name: 'Copper IUD', typical: '0.8%', first: 0.8 },
  { id: 'dmpa', name: 'DMPA injection', typical: '4%', first: 4 },
  { id: 'pop', name: 'Progestin-only pill', typical: '7%', first: 7 },
  { id: 'chc', name: 'Combined pill, patch, ring', typical: '7%', first: 7 },
];
export type Cat = 1 | 2 | 3 | 4;
type Six = [Cat, Cat, Cat, Cat, Cat, Cat];
export interface Cond { id: string; group: string; label: string; start: Six; cont?: Six; why: string }

/** Order of the six numbers: copper IUD, hormonal IUD, implant, DMPA, progestin-only pill, combined hormonal. */
export const CONDS: Cond[] = [
  { id: 'aura', group: 'Head', label: 'Migraine with aura', start: [1, 1, 1, 1, 1, 4], why: 'Aura and estrogen each raise ischemic stroke risk, so estrogen is out. Progestin-only methods are category 1.' },
  { id: 'noaura', group: 'Head', label: 'Migraine without aura', start: [1, 1, 1, 1, 1, 2], why: 'Estrogen is allowed when no aura and no other stroke risk is present. Stop it if aura appears.' },
  { id: 'htn1', group: 'Heart and vessels', label: 'BP 140-159/90-99, or treated and controlled', start: [1, 1, 1, 2, 1, 3], why: 'Estrogen raises blood pressure and arterial risk, even when treatment has brought the reading down.' },
  { id: 'htn2', group: 'Heart and vessels', label: 'BP 160/100 or higher', start: [1, 2, 2, 3, 2, 4], why: 'Severe hypertension with estrogen carries a high risk of stroke and infarction. DMPA is held back for its effect on lipids.' },
  { id: 'ihd', group: 'Heart and vessels', label: 'Ischemic heart disease', start: [1, 2, 2, 3, 2, 4], cont: [1, 3, 3, 3, 3, 4], why: 'Estrogen promotes arterial clotting. A hormonal IUD, implant or progestin pill can be started (2), but an event during use moves it to 3.' },
  { id: 'stroke', group: 'Heart and vessels', label: 'Past stroke', start: [1, 2, 2, 3, 2, 4], cont: [1, 2, 3, 3, 3, 4], why: 'Estrogen is out. A stroke while using the implant or a progestin pill moves continuation to 3.' },
  { id: 'ppcm', group: 'Heart and vessels', label: 'Peripartum cardiomyopathy, moderate or severe', start: [2, 2, 2, 3, 2, 4], why: 'Fluid retention, arrhythmia and clot risk rule out estrogen. DMPA cannot be withdrawn once injected.' },
  { id: 'vteHigh', group: 'Clots', label: 'Past DVT or PE, off anticoagulant, high recurrence risk', start: [1, 2, 2, 3, 2, 4], why: 'Estrogen-associated, pregnancy-associated or unprovoked clots, active cancer and thrombophilia count as higher recurrence risk.' },
  { id: 'vteLow', group: 'Clots', label: 'Past DVT or PE, off anticoagulant, low recurrence risk', start: [1, 2, 2, 2, 2, 3], why: 'A clot with a clear trigger that has passed carries less risk, but estrogen is still category 3.' },
  { id: 'vteAc', group: 'Clots', label: 'DVT or PE on a therapeutic anticoagulant', start: [2, 2, 2, 2, 2, 3], why: 'The anticoagulant covers much of the clot risk. A hormonal method also limits heavy bleeding on the drug.' },
  { id: 'thrombo', group: 'Clots', label: 'Known thrombophilia', start: [1, 2, 2, 3, 2, 4], why: 'Factor V Leiden and similar states multiply estrogen clot risk. DMPA moved from 2 to 3 in 2024.' },
  { id: 'fhx', group: 'Clots', label: 'Parent or sibling with DVT or PE', start: [1, 1, 1, 1, 1, 2], why: 'Family history alone does not bar any method. Routine thrombophilia testing is not needed.' },
  { id: 'apla', group: 'Autoimmune', label: 'Lupus, antiphospholipid antibodies present or unknown', start: [1, 2, 2, 3, 2, 4], why: 'Antibodies raise arterial and venous clot risk. Unknown antibody status is treated as positive.' },
  { id: 'sle', group: 'Autoimmune', label: 'Lupus, antibodies negative, no thrombocytopenia', start: [1, 2, 2, 2, 2, 2], why: 'With antibodies shown to be negative, every method is generally usable.' },
  { id: 'brcaNow', group: 'Breast and genital tract', label: 'Breast cancer now', start: [1, 4, 4, 4, 4, 4], why: 'Breast cancer can be hormone sensitive, so every hormonal method is category 4. Copper is category 1.' },
  { id: 'brcaPast', group: 'Breast and genital tract', label: 'Breast cancer, no disease for 5 years', start: [1, 3, 3, 3, 3, 3], why: 'All hormonal methods stay category 3 after 5 years free of disease.' },
  { id: 'cavity', group: 'Breast and genital tract', label: 'Distorted uterine cavity', start: [4, 4, 1, 1, 1, 1], why: 'An IUD cannot sit at the fundus of a distorted cavity. The chart lists no restriction for the other methods.' },
  { id: 'cervicitis', group: 'Breast and genital tract', label: 'Purulent cervicitis, chlamydia, gonorrhea or PID now', start: [4, 4, 1, 1, 1, 1], cont: [2, 2, 1, 1, 1, 1], why: 'Do not place an IUD through an infected cervix. If the IUD is already in, treat and leave it.' },
  { id: 'aub', group: 'Breast and genital tract', label: 'Unexplained vaginal bleeding, not yet evaluated', start: [4, 4, 3, 3, 2, 2], cont: [2, 2, 3, 3, 2, 2], why: 'Bleeding that may hide cancer or pregnancy needs a diagnosis before an IUD, implant or injection.' },
  { id: 'heavy', group: 'Breast and genital tract', label: 'Heavy or prolonged periods', start: [2, 1, 2, 2, 2, 1], cont: [2, 2, 2, 2, 2, 1], why: 'Copper can make heavy periods heavier. The 52 mg hormonal IUD and combined methods treat them.' },
  { id: 'dmVasc', group: 'Metabolic, liver, kidney', label: 'Diabetes with nephropathy, retinopathy, neuropathy or over 20 years', start: [1, 2, 2, 3, 2, 3], why: 'Vascular damage raises arterial risk with estrogen (3 or 4 by severity) and DMPA.' },
  { id: 'dm', group: 'Metabolic, liver, kidney', label: 'Diabetes without vascular disease', start: [1, 2, 2, 2, 2, 2], why: 'Hormones change glucose control little. All methods are usable.' },
  { id: 'cirr', group: 'Metabolic, liver, kidney', label: 'Decompensated cirrhosis', start: [1, 2, 2, 3, 2, 4], why: 'The failing liver cannot clear estrogen. Compensated cirrhosis is category 1 for all six.' },
  { id: 'adenoma', group: 'Metabolic, liver, kidney', label: 'Hepatocellular adenoma', start: [1, 2, 2, 3, 2, 4], why: 'Estrogen makes adenomas grow and bleed.' },
  { id: 'nephrotic', group: 'Metabolic, liver, kidney', label: 'Nephrotic syndrome or hemodialysis', start: [1, 2, 2, 3, 2, 4], why: 'New in 2024. Nephrotic loss of anticoagulant protein raises clot risk. A drospirenone pill is category 4 with known hyperkalemia.' },
  { id: 'sickle', group: 'Blood', label: 'Sickle cell disease', start: [2, 1, 1, 2, 1, 4], why: 'Changed in 2024: estrogen went from 2 to 4 for clot and stroke risk. DMPA is 2, or 3 with other risk factors for stroke or clot.' },
  { id: 'obese', group: 'Metabolic, liver, kidney', label: 'BMI 30 or higher', start: [1, 1, 1, 1, 1, 2], why: 'Usable, with a higher clot risk on estrogen. Both patch labels go further and contraindicate the patch at BMI 30 or above.' },
  { id: 'bypass', group: 'Metabolic, liver, kidney', label: 'Malabsorptive bariatric surgery (bypass)', start: [1, 1, 1, 1, 3, 3], why: 'Pills may not be absorbed. The 3 for combined methods applies to pills. The patch and ring are category 1.' },
  { id: 'surgery', group: 'Clots', label: 'Major surgery with prolonged immobilization', start: [1, 1, 1, 2, 1, 4], why: 'Immobility plus estrogen multiplies clot risk.' },
  { id: 'inducer', group: 'Drugs', label: 'Enzyme-inducing anticonvulsant or rifampin', start: [1, 1, 2, 1, 3, 3], why: 'Phenytoin, carbamazepine, oxcarbazepine, barbiturates, primidone, topiramate and rifampin speed hormone clearance. IUDs and DMPA are unaffected.' },
  { id: 'lamo', group: 'Drugs', label: 'Lamotrigine alone', start: [1, 1, 1, 1, 1, 3], why: 'Estrogen lowers lamotrigine levels, and seizures can return. The contraceptive itself still works.' },
];

export type Feeding = 'none' | 'breast' | 'formula';
export interface MecIn { age: number; cigs: 0 | 10 | 20; feeding: Feeding; days: number; vteRisk: boolean; conds: string[]; using: boolean; nullip: boolean }
export interface MecRow { id: Method; name: string; typical: string; cat: Cat; setBy: { label: string; cat: Cat; why: string }[] }

const six = (cu: Cat, lng: Cat, im: Cat, d: Cat, p: Cat, c: Cat): Six => [cu, lng, im, d, p, c];
/** Personal factors turned into the same six-number rows. */
export function personalRows(i: MecIn): { label: string; cats: Six; why: string }[] {
  const out: { label: string; cats: Six; why: string }[] = [];
  const iud: Cat = i.age < 20 ? 2 : 1;
  const dm: Cat = i.age < 18 || i.age > 45 ? 2 : 1;
  const ch: Cat = i.age >= 40 ? 2 : 1;
  if (iud > 1 || dm > 1 || ch > 1) out.push({ label: `Age ${i.age}`, cats: six(iud, iud, 1, dm, 1, ch), why: i.age < 20 ? 'Under 20, expulsion is a little more frequent. Under 18, DMPA is weighed against bone gain. Neither is a reason to refuse.' : 'Cardiovascular risk rises with age, and DMPA after 45 is weighed against bone loss near menopause.' });
  if (i.nullip) out.push({ label: 'Never given birth', cats: six(2, 2, 1, 1, 1, 1), why: 'Women who have never given birth can use every method. Category 2 for IUDs is no reason to hold back.' });
  if (i.cigs > 0) {
    const c: Cat = i.age < 35 ? 2 : i.cigs < 15 ? 3 : 4;
    out.push({ label: i.age < 35 ? 'Smoking under 35' : i.cigs < 15 ? 'Smoking under 15 a day at 35 or older' : 'Smoking 15 or more a day at 35 or older', cats: six(1, 1, 1, 1, 1, c), why: 'Smoking and estrogen together raise myocardial infarction risk, steeply from age 35.' });
  }
  if (i.feeding !== 'none') {
    const d = i.days; const u: Cat = d < 28 ? 2 : 1;
    let c: Six; let l: string;
    if (i.feeding === 'breast') {
      l = `Breastfeeding, day ${d} after birth`;
      if (d < 21) c = six(u, u, 2, 2, 2, 4);
      else if (d < 30) c = six(u, u, 2, 2, 2, 3);
      else if (d <= 42) c = six(1, 1, 1, i.vteRisk ? 2 : 1, 1, i.vteRisk ? 3 : 2);
      else c = six(1, 1, 1, 1, 1, 2);
    } else {
      l = `Formula feeding, day ${d} after birth`;
      if (d < 21) c = six(u, u, 1, 2, 1, 4);
      else if (d <= 42) c = six(u, u, 1, i.vteRisk ? 2 : 1, 1, i.vteRisk ? 3 : 2);
      else c = six(1, 1, 1, 1, 1, 1);
    }
    out.push({ label: l, cats: c, why: d < 21 ? 'Clot risk peaks in the first 3 weeks after birth, so estrogen is category 4 whatever the feeding.' : d <= 42 ? 'Clot risk is still raised to 6 weeks. Extra risk factors keep estrogen at 3.' : i.feeding === 'breast' ? 'After 6 weeks the clot risk has settled. Estrogen stays at 2 while breastfeeding because of a possible effect on milk.' : 'Past 6 weeks without breastfeeding there is no restriction left from the birth.' });
  }
  return out;
}
export function mec(i: MecIn): MecRow[] {
  const rows = personalRows(i).map((r) => ({ label: r.label, cats: r.cats, why: r.why }));
  for (const id of i.conds) { const c = CONDS.find((x) => x.id === id); if (c) rows.push({ label: c.label, cats: i.using && c.cont ? c.cont : c.start, why: c.why }); }
  const order: Method[] = ['cu', 'lng', 'implant', 'dmpa', 'pop', 'chc'];
  return METHODS.map((m) => {
    const k = order.indexOf(m.id);
    let cat: Cat = 1;
    rows.forEach((r) => { if (r.cats[k] > cat) cat = r.cats[k]; });
    return { id: m.id, name: m.name, typical: m.typical, cat, setBy: cat === 1 ? [] : rows.filter((r) => r.cats[k] === cat).map((r) => ({ label: r.label, cat: r.cats[k], why: r.why })) };
  }).sort((a, b) => a.cat - b.cat || METHODS.findIndex((m) => m.id === a.id) - METHODS.findIndex((m) => m.id === b.id));
}
export const CAT_TEXT: Record<Cat, string> = { 1: 'No restriction', 2: 'Benefits generally outweigh risks', 3: 'Risks usually outweigh benefits', 4: 'Unacceptable health risk' };

/* ───────────── failure over years ───────────── */

export interface FailMethod { id: string; name: string; typical: number; perfect: number; note: string }
export const FAIL: FailMethod[] = [
  { id: 'implant', name: 'Implant', typical: 0.1, perfect: 0.1, note: 'Nothing to remember, so typical and perfect use are the same.' },
  { id: 'vas', name: 'Vasectomy', typical: 0.15, perfect: 0.1, note: 'Not sterile until the semen test clears, so use condoms until then.' },
  { id: 'lng', name: 'Hormonal IUD', typical: 0.4, perfect: 0.2, note: 'CDC gives 0.1 to 0.4% across devices. The upper end is used here.' },
  { id: 'tubal', name: 'Tubal surgery', typical: 0.5, perfect: 0.5, note: 'National survey data from 2013 to 2015 found far more: 2.9% at 1 year and 8.4% at 10 years.' },
  { id: 'cu', name: 'Copper IUD', typical: 0.8, perfect: 0.6, note: 'An expulsion that nobody notices ends the protection.' },
  { id: 'dmpa', name: 'DMPA injection', typical: 4, perfect: 0.2, note: 'The gap is late or skipped injections.' },
  { id: 'pill', name: 'Pill, patch or ring', typical: 7, perfect: 0.3, note: 'The gap is missed pills and late refills. A 1-year supply narrows it.' },
  { id: 'condom', name: 'External condom', typical: 13, perfect: 2, note: 'The gap is acts without a condom. It is the method that also blocks infection.' },
  { id: 'withdrawal', name: 'Withdrawal', typical: 22, perfect: 4, note: 'Older estimate (2011). It needs no supply and is often used with another method.' },
  { id: 'fab', name: 'Fertility awareness', typical: 23, perfect: 5, note: 'CDC gives 2 to 23%. The upper end is used. Symptothermal methods had 0.4% with perfect use.' },
  { id: 'none', name: 'No method', typical: 85, perfect: 85, note: '85 of 100 sexually active women conceive in a year.' },
];
/** Cumulative chance after n years with a constant yearly risk. */
export const cumulative = (pct: number, years: number) => 1 - Math.pow(1 - clamp(pct, 0, 100) / 100, clamp(years, 0, 40));
export const perThousand = (pct: number, years: number) => Math.round(1000 * cumulative(pct, years) * 10) / 10;

/* ───────────── clots ───────────── */

export interface ClotGroup { id: string; name: string; lo: number; hi: number; note: string }
export const CLOTS: ClotGroup[] = [
  { id: 'base', name: 'No hormones, not pregnant', lo: 1, hi: 5, note: 'The European review uses about 2 per 10,000 as its baseline.' },
  { id: 'prog', name: 'Hormonal IUD or progestin-only pill', lo: 1, hi: 5, note: 'No rise found: relative risk 0.72 (0.49 to 1.06) for the hormonal IUD and 0.68 (0.30 to 1.51) for norethindrone pills.' },
  { id: 'lngpill', name: 'Combined pill with levonorgestrel or norethindrone', lo: 5, hi: 7, note: 'The combined pills with the lowest clot risk.' },
  { id: 'ring', name: 'Etonogestrel ring or norelgestromin patch', lo: 6, hi: 12, note: 'Skin and vagina still deliver estrogen to the liver. The route does not remove the risk.' },
  { id: 'drsp', name: 'Combined pill with drospirenone or desogestrel', lo: 9, hi: 12, note: 'About twice the risk of a levonorgestrel pill in the Danish cohort.' },
  { id: 'preg', name: 'Pregnancy', lo: 5, hi: 20, note: 'Add the weeks after birth, and a pregnancy carries more clot risk than any combined method.' },
  { id: 'pp', name: 'First 12 weeks after birth', lo: 40, hi: 65, note: 'Highest in the first 6 weeks. This is why estrogen waits after birth.' },
];
/** Women who must use the method for a year for one extra clot, against the low and high ends of a baseline of 2. */
export function oneExtra(rate: number, base = 2) { const d = rate - base; return d > 0 ? Math.round(10000 / d) : 0; }

/* ───────────── missed pills ───────────── */

export type Pack = 'coc24' | 'coc21' | 'neta' | 'drsp';
export const PACKS: Record<Pack, { name: string; active: number; window: string }> = {
  coc24: { name: 'Combined, 24 active + 4', active: 24, window: '48 hours' },
  coc21: { name: 'Combined, 21 active + 7', active: 21, window: '48 hours' },
  neta: { name: 'Norethindrone or norgestrel', active: 28, window: '3 hours' },
  drsp: { name: 'Drospirenone-only, 24 + 4', active: 24, window: '48 hours' },
};
export interface PillIn { pack: Pack; today: number; late: number; missed: number[]; sex: number[] }
export interface PillOut {
  tone: 'ok' | 'warn' | 'stop'; title: string; gap: number; run: number; steps: string[]; backup: number; skipFree: boolean;
  ec: 'no' | 'maybe' | 'consider'; ecWhy: string; why: string;
}
/** Consecutive missed active pills that end just before today (or at the end of the active pills). */
export function missedRun(pack: Pack, today: number, missed: number[]) {
  const last = Math.min(today - 1, PACKS[pack].active);
  let n = 0;
  for (let d = last; d >= 1 && missed.includes(d); d--) n++;
  return n;
}
export function pillRule({ pack, today, late, missed, sex }: PillIn): PillOut {
  const P = PACKS[pack];
  const run = missedRun(pack, today, missed);
  const inActive = today <= P.active;
  const daysPast = inActive ? 0 : today - 1 - P.active;
  const gap = run > 0 ? (run + daysPast) * 24 + late : inActive ? late : 0;
  const lastMissed = Math.min(today - 1, P.active);
  const firstMissed = lastMissed - run + 1;
  const recentSex = sex.some((d) => d >= today - 5 && d <= today);
  const steps: string[] = [];
  if (pack === 'neta') {
    if (gap <= 3) return { tone: 'ok', title: gap > 0 ? 'Late, but inside 3 hours' : 'On time', gap, run, steps: ['Take today\'s pill and carry on.'], backup: 0, skipFree: false, ec: 'no', ecWhy: 'Protection never lapsed.', why: 'These pills work mainly by thickening cervical mucus, and that effect fades within about a day. The limit is 3 hours.' };
    steps.push('Take one pill now.', 'Take the next at the usual time, even if that means two in one day.', 'Condoms or no sex until 2 days of pills have been taken on time.');
    return { tone: 'stop', title: 'Counts as missed: more than 3 hours late', gap, run, steps, backup: 2, skipFree: false, ec: recentSex ? 'consider' : 'no', ecWhy: recentSex ? 'Unprotected sex around the lapse: consider emergency contraception, not ulipristal.' : 'No sex marked in the past 5 days.', why: 'The mucus barrier returns about 2 days after pills restart, so the backup is short.' };
  }
  const combo = pack !== 'drsp';
  if (gap === 0) return { tone: 'ok', title: inActive ? 'On time' : 'Hormone-free pills: nothing to correct', gap, run, steps: [inActive ? 'Take today\'s pill.' : 'Skip any missed reminder pills and start the next pack on schedule.'], backup: 0, skipFree: false, ec: 'no', ecWhy: 'No active pill is missing.', why: inActive ? 'Seven active pills in a row hold the ovary quiet.' : 'Reminder pills hold no hormone. The danger is starting the next pack late.' };
  if (gap < 48) {
    steps.push('Take the late or missed pill now.', 'Take the next at the usual time, even if that means two in one day.', 'No backup needed.');
    return { tone: 'warn', title: gap < 24 ? 'Late: under 24 hours' : 'One pill missed: 24 to under 48 hours', gap, run, steps, backup: 0, skipFree: false, ec: recentSex && missed.length > run ? 'maybe' : 'no', ecWhy: recentSex && missed.length > run ? 'Usually not needed. It can be considered because other pills were missed earlier in this pack.' : 'One missed pill does not let the ovary escape.', why: 'It takes about a week without hormone for a follicle to grow to ovulation. One pill does not get there.' };
  }
  const lastWeek = combo && firstMissed <= P.active && lastMissed > P.active - 7;
  const firstWeek = firstMissed <= 7;
  steps.push('Take the most recent missed pill now and discard the other missed pills.', 'Carry on one a day at the usual time, even if that means two in one day.');
  if (lastWeek) steps.push(inActive ? 'Finish the active pills, skip the hormone-free pills and start a new pack the next day.' : 'Skip the remaining hormone-free pills and start a new pack now.');
  steps.push('Condoms or no sex until 7 active pills in a row have been taken.');
  return {
    tone: 'stop', title: 'Two or more pills missed: 48 hours or more', gap, run, steps, backup: 7, skipFree: lastWeek,
    ec: recentSex ? (firstWeek ? 'consider' : 'maybe') : 'no',
    ecWhy: recentSex ? (firstWeek ? 'Pills missed in the first week stretch the hormone-free gap, and there was sex in the past 5 days: consider emergency contraception, not ulipristal.' : 'Outside the first week the ovary has already had 7 or more pills. Emergency contraception may still be considered.') : 'No sex marked in the past 5 days.',
    why: lastWeek ? 'Missing the last active pills and then taking the free week would leave the ovary unopposed for more than 7 days. Skipping the free week closes that gap.' : 'After 48 hours the ovary can begin to escape. Seven active pills in a row switch it off again.',
  };
}
/** Patch and ring: one 48-hour rule. DMPA: weeks since the last injection. */
export function patchRing(hours: number, week3: boolean) {
  if (hours < 48) return { tone: 'ok' as const, title: 'Under 48 hours: no backup', body: 'Apply or place it now and keep the same change day.' };
  return { tone: 'stop' as const, title: '48 hours or more: 7 days of backup', body: `Apply or place it now, keep the same change day and use condoms for 7 days.${week3 ? ' This is week 3, so skip the hormone-free week and start a new one straight away.' : ' If it was week 1 and there was sex in the past 5 days, consider emergency contraception, not ulipristal.'}` };
}
export function dmpaLate(weeks: number) {
  if (weeks < 13) return { tone: 'info' as const, title: 'Not due yet', body: 'The interval is 13 weeks. An early repeat is allowed when it helps the visit.' };
  if (weeks <= 15) return { tone: 'ok' as const, title: 'Inside the grace period', body: 'Inject now. No backup and no pregnancy test needed up to 15 weeks.' };
  return { tone: 'stop' as const, title: 'More than 15 weeks', body: 'Inject if reasonably certain she is not pregnant, then 7 days of backup. Consider emergency contraception, not ulipristal, after recent sex.' };
}

/* ───────────── starting and switching ───────────── */

export type StartMethod = 'chc' | 'neta' | 'drsp' | 'dmpa' | 'implant' | 'lng' | 'cu';
export const STARTS: Record<StartMethod, { name: string; free: number; backup: number }> = {
  chc: { name: 'Combined pill, patch or ring', free: 5, backup: 7 },
  neta: { name: 'Norethindrone or norgestrel pill', free: 5, backup: 2 },
  drsp: { name: 'Drospirenone-only pill', free: 1, backup: 7 },
  dmpa: { name: 'DMPA injection', free: 7, backup: 7 },
  implant: { name: 'Implant', free: 5, backup: 7 },
  lng: { name: 'Hormonal IUD', free: 7, backup: 7 },
  cu: { name: 'Copper IUD', free: 99, backup: 0 },
};
/** Backup days when starting on a given day of the menstrual cycle (0 = no bleeding, amenorrhea). */
export function backupDays(m: StartMethod, day: number) { const s = STARTS[m]; return s.backup === 0 ? 0 : day >= 1 && day <= s.free ? 0 : s.backup; }

/* ───────────── emergency contraception ───────────── */

/** Conception (hCG detected) by day of sex relative to ovulation, percent. */
export const CONCEIVE: Record<number, number> = { [-5]: 8, [-4]: 17, [-3]: 8, [-2]: 36, [-1]: 34, 0: 36 };
export const conceive = (rel: number) => CONCEIVE[Math.round(rel)] ?? 0;
export type EcPhase = 'before' | 'surge' | 'peak' | 'after';
/** Where today sits against ovulation on the calculated day. */
export function ecPhase(todayRel: number): EcPhase { return todayRel > 0 ? 'after' : todayRel > -1 ? 'peak' : todayRel >= -2 ? 'surge' : 'before'; }
/** Share of cycles in which the pill held off follicle rupture for 5 days or more. */
export const DELAY: Record<EcPhase, { upa: number; lng: number }> = { before: { upa: 100, lng: 96 }, surge: { upa: 79, lng: 14 }, peak: { upa: 0, lng: 0 }, after: { upa: 0, lng: 0 } };

export interface EcIn { hours: number; cycleDay: number; cycleLen: number; bmi: number; inducer: boolean; progestin: boolean; steroid: boolean; iudOk: boolean }
export type EcId = 'cu' | 'lngiud' | 'upa' | 'lng';
export interface EcRow { id: EcId; name: string; ok: 'yes' | 'weak' | 'no'; notes: string[]; delay: number }
export interface EcOut { ov: number; sexRel: number; todayRel: number; risk: number; phase: EcPhase; rows: EcRow[]; best: EcId | 'none'; why: string }
export function ec(i: EcIn): EcOut {
  const ov = clamp(i.cycleLen, 21, 40) - 14;
  const todayRel = i.cycleDay - ov;
  const sexRel = todayRel - i.hours / 24;
  const phase = ecPhase(todayRel);
  const risk = conceive(sexRel);
  const inFive = i.hours <= 120;
  const cuOk = inFive || todayRel <= 5;
  const cu: EcRow = { id: 'cu', name: 'Copper IUD', delay: -1, ok: cuOk ? 'yes' : 'no', notes: [cuOk ? (inFive ? 'Within 5 days of sex: fewer than 1 in 1,000 conceive.' : 'Past 5 days from sex but still within 5 days of the calculated ovulation, so it can go in.') : 'More than 5 days since sex and since ovulation: implantation may have begun.', 'Weight, enzyme inducers and cycle day do not change it.'] };
  const li: EcRow = { id: 'lngiud', name: 'Hormonal IUD 52 mg', delay: -1, ok: inFive ? 'yes' : 'no', notes: [inFive ? '1 pregnancy in 317 against 0 in 321 with copper when placed within 5 days.' : 'The trial placed it only within 5 days of sex.', 'One trial, off label. The CDC list of emergency methods names only the copper IUD.'] };
  const D = DELAY[phase];
  const un: string[] = []; let uok: EcRow['ok'] = inFive ? 'yes' : 'no';
  un.push(inFive ? (phase === 'before' ? 'Before the LH surge it delayed rupture in every cycle studied.' : phase === 'surge' ? 'After the surge has begun it still delayed 79% of cycles.' : 'At the LH peak or after ovulation no pill works.') : 'More than 120 hours since sex: outside its window.');
  if (inFive && (phase === 'peak' || phase === 'after')) uok = 'weak';
  if (i.inducer) { uok = uok === 'no' ? 'no' : 'weak'; un.push('The label says not to use it with an enzyme inducer: rifampin cut exposure by 93%.'); }
  if (i.progestin) { uok = uok === 'no' ? 'no' : 'weak'; un.push('A progestin in the past 7 days may block it. Levonorgestrel is the better pill here.'); }
  if (i.steroid) { uok = 'no'; un.push('UK guidance: not with severe asthma on oral steroids, because it blocks glucocorticoid receptors.'); }
  if (i.bmi >= 30) un.push('BMI over 30: 3.1% conceived in the pooled trials against 4.5% expected.');
  const ln: string[] = []; let lok: EcRow['ok'] = inFive ? (i.hours <= 72 ? 'yes' : 'weak') : 'no';
  ln.push(!inFive ? 'More than 120 hours since sex: outside its window.' : i.hours <= 72 ? 'Labeled for the first 72 hours.' : 'Past 72 hours it is weaker than ulipristal, and UK guidance finds no effect after 96 hours.');
  if (inFive && phase !== 'before') { lok = 'weak'; ln.push(phase === 'surge' ? 'Once the surge has begun it delayed only 14% of cycles, like placebo at 10%.' : 'At the LH peak or after ovulation no pill works.'); }
  if (i.bmi > 26) { lok = lok === 'no' ? 'no' : 'weak'; ln.push('BMI above 26: may be weaker. UK guidance doubles the dose to 3 mg. A trial at BMI over 30 found no significant gain.'); }
  if (i.inducer) { lok = lok === 'no' ? 'no' : 'weak'; ln.push('Enzyme inducer: UK guidance allows 3 mg, effect unproven.'); }
  const rows: EcRow[] = [cu, li, { id: 'upa', name: 'Ulipristal 30 mg', ok: uok, notes: un, delay: D.upa }, { id: 'lng', name: 'Levonorgestrel 1.5 mg', ok: lok, notes: ln, delay: D.lng }];
  let best: EcOut['best'] = 'none'; let why = '';
  if (i.iudOk && cuOk) { best = 'cu'; why = 'The copper IUD is the most effective option at any point in the window and keeps working for years. The 52 mg hormonal IUD is a reasonable alternative within 5 days.'; }
  else if (inFive) {
    const upaBlocked = i.inducer || i.progestin || i.steroid;
    best = upaBlocked ? 'lng' : 'upa';
    why = upaBlocked ? 'Something on her list blocks ulipristal, so levonorgestrel is the pill to use. An IUD would do better.' : 'Ulipristal beats levonorgestrel in the days before ovulation and keeps its effect to 120 hours. Levonorgestrel is the choice when ulipristal cannot be had quickly.';
    if (phase === 'peak' || phase === 'after') why += ' On these dates ovulation has begun or passed, so expect little from a pill. Dates are often wrong, so it is still offered.';
  } else why = 'Outside every window. Test for pregnancy 3 weeks after the last unprotected sex and start a regular method.';
  return { ov, sexRel, todayRel, risk, phase, rows, best, why };
}

/* ───────────── devices ───────────── */

export interface Device { id: string; name: string; label: number; evidence: number; what: string; sound?: [number, number]; note: string }
export const DEVICES: Device[] = [
  { id: 'nexplanon', name: 'Nexplanon implant', label: 5, evidence: 5, what: 'etonogestrel 68 mg', note: 'Label extended from 3 to 5 years in January 2026, including implants already in place.' },
  { id: 'mirena', name: 'Mirena', label: 8, evidence: 8, what: 'levonorgestrel 52 mg', sound: [6, 10], note: 'For heavy menstrual bleeding the label stops at 5 years.' },
  { id: 'liletta', name: 'Liletta', label: 8, evidence: 8, what: 'levonorgestrel 52 mg', note: 'Same dose and same duration as Mirena.' },
  { id: 'kyleena', name: 'Kyleena', label: 5, evidence: 5, what: 'levonorgestrel 19.5 mg', note: 'Smaller frame and lower dose. More women keep their periods.' },
  { id: 'skyla', name: 'Skyla', label: 3, evidence: 3, what: 'levonorgestrel 13.5 mg', note: 'Lowest dose and shortest hormonal IUD.' },
  { id: 'paragard', name: 'Paragard', label: 10, evidence: 12, what: 'copper 380 mm2', sound: [6, 9], note: 'Society of Family Planning supports 12 years. If placed after age 30, keeping it to menopause can be considered.' },
  { id: 'miudella', name: 'Miudella', label: 3, evidence: 3, what: 'copper 175 mm2, nitinol frame', note: 'Approved February 2025. The clinic and pharmacy must be enrolled in its safety program.' },
];
export function lasts(d: Device, year: number, month: number, nowYear: number, nowMonth: number) {
  const used = Math.max(0, (nowYear * 12 + nowMonth - (year * 12 + month)) / 12);
  const state: 'label' | 'evidence' | 'over' = used < d.label ? 'label' : used < d.evidence ? 'evidence' : 'over';
  return { used: Math.round(used * 10) / 10, labelYear: year + d.label, evidenceYear: year + d.evidence, state };
}

/* ───────────── sterilization ───────────── */

export const regret = (age: number) => (age <= 30 ? 20.3 : 5.9);
/** Federal Medicaid consent rule. Days are counted from signing. due is the expected date in days from signing. */
export function consentOk(age: number, surgeryDay: number, dueDay: number, preterm: boolean): { ok: boolean; why: string } {
  if (age < 21) return { ok: false, why: 'She must be 21 or older on the day she signs. Federal Medicaid money cannot pay before that.' };
  if (surgeryDay > 180) return { ok: false, why: 'The form expires 180 days after signing. She needs a new one.' };
  if (surgeryDay >= 30) return { ok: true, why: 'Between 30 and 180 days from signing.' };
  if (preterm && surgeryDay >= 3 && dueDay >= 30) return { ok: true, why: 'Premature delivery exception: at least 72 hours since signing, and she signed at least 30 days before the due date.' };
  if (preterm && surgeryDay < 3) return { ok: false, why: 'The premature delivery exception still needs 72 hours from signing.' };
  if (preterm) return { ok: false, why: 'The exception needs a signature at least 30 days before the due date.' };
  return { ok: false, why: 'Fewer than 30 days since signing, and no premature delivery or emergency abdominal surgery to shorten the wait.' };
}

const catOf = (i: Partial<MecIn>, m: Method): number => mec({ age: 28, cigs: 0, feeding: 'none', days: 0, vteRisk: false, conds: [], using: false, nullip: false, ...i }).find((r) => r.id === m)!.cat;
const flag = (b: boolean) => (b ? 1 : 0);
export const TESTS: SelfTest[] = [
  ['cn: pill typical 7% over 5 years per 1000', perThousand(7, 5), 304.3, 0.1],
  ['cn: implant 0.1% over 10 years per 1000', perThousand(0.1, 10), 10, 0.1],
  ['cn: no method one year per 1000', perThousand(85, 1), 850, 0.01],
  ['cn: MEC aura and combined', catOf({ conds: ['aura'] }, 'chc'), 4, 0],
  ['cn: MEC aura and DMPA', catOf({ conds: ['aura'] }, 'dmpa'), 1, 0],
  ['cn: MEC smoker 36, 10 a day', catOf({ age: 36, cigs: 10 }, 'chc'), 3, 0],
  ['cn: MEC smoker 36, 20 a day', catOf({ age: 36, cigs: 20 }, 'chc'), 4, 0],
  ['cn: MEC breastfeeding day 25', catOf({ feeding: 'breast', days: 25 }, 'chc'), 3, 0],
  ['cn: MEC formula day 35 no risk factors', catOf({ feeding: 'formula', days: 35 }, 'chc'), 2, 0],
  ['cn: MEC breast cancer now, hormonal IUD', catOf({ conds: ['brcaNow'] }, 'lng'), 4, 0],
  ['cn: MEC ischemic heart disease, continuing implant', catOf({ conds: ['ihd'], using: true }, 'implant'), 3, 0],
  ['cn: one COC pill missed, backup', pillRule({ pack: 'coc24', today: 10, late: 0, missed: [9], sex: [8] }).backup, 0, 0],
  ['cn: two COC pills missed, backup', pillRule({ pack: 'coc24', today: 10, late: 0, missed: [8, 9], sex: [] }).backup, 7, 0],
  ['cn: two missed in last week skips free pills', flag(pillRule({ pack: 'coc21', today: 20, late: 0, missed: [18, 19], sex: [] }).skipFree), 1, 0],
  ['cn: first-week miss with sex, consider EC', flag(pillRule({ pack: 'coc24', today: 4, late: 0, missed: [2, 3], sex: [1] }).ec === 'consider'), 1, 0],
  ['cn: norethindrone 4 h late, backup', pillRule({ pack: 'neta', today: 12, late: 4, missed: [], sex: [] }).backup, 2, 0],
  ['cn: drospirenone 4 h late, backup', pillRule({ pack: 'drsp', today: 12, late: 4, missed: [], sex: [] }).backup, 0, 0],
  ['cn: start drospirenone on day 3', backupDays('drsp', 3), 7, 0],
  ['cn: start norethindrone on day 6', backupDays('neta', 6), 2, 0],
  ['cn: EC risk, sex one day before ovulation', ec({ hours: 24, cycleDay: 14, cycleLen: 28, bmi: 23, inducer: false, progestin: false, steroid: false, iudOk: false }).risk, 34, 0],
  ['cn: EC at LH surge, ulipristal delay', ec({ hours: 24, cycleDay: 12, cycleLen: 28, bmi: 23, inducer: false, progestin: false, steroid: false, iudOk: false }).rows[2].delay, 79, 0],
  ['cn: EC 6 days after sex, copper still fits ovulation', flag(ec({ hours: 144, cycleDay: 17, cycleLen: 28, bmi: 23, inducer: false, progestin: false, steroid: false, iudOk: true }).best === 'cu'), 1, 0],
  ['cn: consent 20 days, preterm, due in 60', flag(consentOk(29, 20, 60, true).ok), 1, 0],
  ['cn: consent 29 days, term', flag(consentOk(29, 29, 29, false).ok), 0, 0],
];
