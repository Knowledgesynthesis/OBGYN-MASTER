import type { SelfTest } from './types';

/* Preterm birth, ruptured membranes, steroids and timing. Every number: obgyn-work/verified-pt.md. */
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
/** gestational age in days from weeks + days */
export const wk = (w: number, d = 0) => w * 7 + d;
/** 245 -> "35+0" */
export const ga = (days: number) => { const n = Math.max(0, Math.round(days)); return `${Math.floor(n / 7)}+${n % 7}`; };
export type Tone = 'ok' | 'warn' | 'stop' | 'info';

/* ───── cervix ───── */
/** Iams 1996: 4.3% overall; relative risks against women above the 75th percentile (40 mm). */
export const BASE_RISK = 4.3 / (0.75 * 1.98 + 0.25);
export const RISK_PTS: [number, number][] = ([[13, 13.99], [22, 9.49], [26, 6.19], [30, 3.79], [35, 2.35], [40, 1.98], [45, 1]] as [number, number][]).map(([mm, rr]) => [mm, rr * BASE_RISK]);
/** Risk (%) of spontaneous birth before 35 weeks in women at or below this length, read between the published points. */
export function cervixRisk(mm: number) {
  const m = clamp(mm, 0, 60);
  if (m <= RISK_PTS[0][0]) return RISK_PTS[0][1];
  for (let i = 1; i < RISK_PTS.length; i++) {
    const [x1, y1] = RISK_PTS[i];
    if (m <= x1) { const [x0, y0] = RISK_PTS[i - 1]; return y0 + ((y1 - y0) * (m - x0)) / (x1 - x0); }
  }
  return BASE_RISK;
}
export type Shape = 'T' | 'Y' | 'V' | 'U';
export const shapeOf = (mm: number): Shape => (mm > 30 ? 'T' : mm > 20 ? 'Y' : mm > 10 ? 'V' : 'U');

export type Hist = 'none' | 'late' | 'early' | 'loss';
export interface CervixIn { mm: number; weeks: number; hist: Hist; twins: boolean; open: boolean }
export interface Plan { tone: Tone; title: string; steps: string[]; why: string; src: string[] }
export function cervixPlan(c: CervixIn): Plan {
  const late = c.weeks >= 24;
  if (c.open) {
    if (late) return { tone: 'stop', title: 'Open cervix after viability: admit', steps: ['Rule out labor, infection, bleeding and ruptured membranes.', 'Steroids, magnesium and transfer follow the chance of birth, not the scan.', 'US practice stops cerclage at 23+6. NICE lets a senior team consider it to 27+6.'], why: 'From 24+0 the baby can be offered intensive care, so the balance moves from a stitch toward preparing for birth.', src: ['pt-nice25', 'pt-bcmcervix'] };
    return { tone: 'stop', title: c.twins ? 'Open cervix, twins: senior decision today' : 'Offer an exam-indicated cerclage', steps: ['Speculum, then digital exam. Look for membranes at or past the external os.', 'No stitch with contractions, bleeding, infection, ruptured membranes or fetal death.', 'Place it within about 24 hours of the diagnosis, after a period of observation.'], why: c.twins ? 'In twins the evidence for a stitch in an open cervix is one small trial, so this is a shared decision.' : 'A stitch in an open cervix gained a mean of 34 days (95% CI 18 to 50) and saved one newborn for every 4 treated, on low-quality evidence.', src: ['pt-afp22', 'pt-bcmcervix', 'pt-stage26'] };
  }
  if (c.twins) return { tone: c.mm <= 25 ? 'warn' : 'info', title: c.mm <= 25 ? 'Short cervix in twins: no routine treatment' : 'Twins, cervix not short', steps: ['No routine progesterone, pessary or cerclage.', 'Tell her the signs of labor and where to go; plan birth near a NICU.', 'Examine for dilation if the length is under about 11 to 15 mm.'], why: 'Vaginal progesterone did not lower birth before 34 weeks in twins (RR 1.01, 0.84 to 1.20).', src: ['pt-smfm70', 'pt-epppic'] };
  if (late) return { tone: c.mm <= 25 ? 'warn' : 'ok', title: c.mm <= 25 ? 'Short after 24+0: watch, no steroids yet' : 'Length is fine: stop measuring', steps: c.mm <= 25 ? ['The progesterone recommendation covers a short cervix found before 24+0.', 'Do not give steroids for the length alone.', 'Give clear return advice and act on symptoms.'] : ['No further routine scans of the cervix.'], why: 'Of 126 women without symptoms and with 25 mm or less at 23 to 28 weeks, one (0.8%) gave birth within 2 weeks.', src: ['pt-gulersen20', 'pt-smfm70'] };
  if (c.hist === 'loss') return c.mm <= 25
    ? { tone: 'stop', title: 'Cerclage', steps: ['Examine first: an open cervix changes the plan to an exam-indicated stitch.', 'Place it within about 72 hours, before 24+0.', 'If an earlier vaginal stitch failed, discuss an abdominal one before the next pregnancy.'], why: 'A painless second-trimester loss is the history of cervical insufficiency, and the cervix is now short.', src: ['pt-bcmcervix', 'pt-mavric'] }
    : { tone: 'warn', title: 'Painless loss before: stitch by history, or scan', steps: ['History-indicated cerclage is best placed at 13 to 14 weeks.', 'The alternative is serial scans to 23+6 and a stitch only if the length falls below 25 mm.'], why: 'Scan-and-stitch gave the same rate of birth before 37 weeks as a stitch for all (31 against 32%), and only 42% needed one.', src: ['pt-bcmcervix', 'pt-berghella11'] };
  if (c.hist === 'early') return c.mm < 25
    ? { tone: 'stop', title: 'Offer cerclage; progesterone is the alternative', steps: ['Cerclage before 24+0 if there is no labor, infection or bleeding.', 'If she declines, vaginal progesterone 200 mg nightly.', 'UK: progesterone or cerclage, her choice.'], why: `Prior spontaneous birth before 34 weeks and a length under 25 mm: cerclage lowers birth before 35 weeks (RR 0.70, 0.55 to 0.89).${c.mm < 15 ? ' In the largest US trial the gain was clearest below 15 mm.' : ''}`, src: ['pt-review25', 'pt-owen09', 'pt-bcmcervix', 'pt-nice25'] }
    : { tone: 'info', title: 'Keep scanning until 23+6', steps: ['Serial transvaginal lengths from 16+0 to 23+6.', 'Act if the length falls below 25 mm.', 'Progesterone without a short cervix is a shared decision; the evidence is thin.'], why: 'With a prior spontaneous preterm birth, a length above 25 mm predicts no preterm birth in 92%.', src: ['pt-afp22', 'pt-bcmcervix'] };
  if (c.hist === 'late') return c.mm < 25
    ? { tone: 'warn', title: 'Vaginal progesterone', steps: ['200 mg capsule or 90 mg gel nightly to 34 to 36 weeks.', 'Weekly length to 23+6; think about cerclage below 10 mm.'], why: 'The cerclage trials enrolled women whose earlier birth was before 34 weeks. For 34+0 to 36+6, progesterone comes first.', src: ['pt-bcmcervix', 'pt-review25'] }
    : { tone: 'info', title: 'Keep scanning until 23+6', steps: ['Serial transvaginal lengths from 16+0 to 23+6.', 'Act if the length falls below 25 mm.'], why: 'Any prior spontaneous birth before 37 weeks earns serial scans.', src: ['pt-afp22', 'pt-bcmcervix'] };
  if (c.mm < 10) return { tone: 'stop', title: 'Progesterone, exam, and discuss a stitch', steps: ['Examine: at this length some cervices are already open.', 'Vaginal progesterone now.', 'Cerclage can be considered below 10 mm as a shared decision.'], why: 'Below 10 mm progesterone works less well, and a subgroup analysis suggests a stitch helps. The one small trial (n = 90) did not prove it.', src: ['pt-smfm70', 'pt-review25'] };
  if (c.mm <= 20) return { tone: 'warn', title: 'Vaginal progesterone', steps: ['200 mg capsule or 90 mg gel nightly, to 34 to 36 weeks.', c.mm <= 15 ? 'Examine the cervix: under 11 to 15 mm it may already be open.' : 'No digital exam needed unless she has symptoms.', 'No cerclage, no pessary, no bed rest, no 17-OHPC.'], why: 'At 20 mm or less before 24+0 this is the strongest recommendation in the field (GRADE 1A).', src: ['pt-smfm70', 'pt-tops'] };
  if (c.mm <= 25) return { tone: 'info', title: 'Short: decide on progesterone together', steps: ['Offer vaginal progesterone as a shared decision (GRADE 1B).', 'No cerclage, no pessary.'], why: 'Between 21 and 25 mm the risk is lower and so is the absolute gain.', src: ['pt-smfm70'] };
  return { tone: 'ok', title: 'Normal length: routine care', steps: ['No repeat scan when there is no prior preterm birth.', 'If a transabdominal view shows 36 mm or less, confirm it by the vaginal route.'], why: 'Serial scans are for women with a prior spontaneous preterm birth.', src: ['pt-afp22'] };
}

/* ───── preterm labor ───── */
export interface PtlIn { day: number; ctx: number; dil: number; eff: number; cl: number | null; marker: 'none' | 'neg' | 'pos'; rom: boolean; infected: boolean; bleed: boolean; resus: boolean }
export interface PtlOut { state: 'labor' | 'threat' | 'unlikely' | 'rom'; tone: Tone; title: string; why: string; bundle: { name: string; on: 'yes' | 'maybe' | 'no'; text: string }[] }
export function ptl(i: PtlIn): PtlOut {
  const changed = i.dil > 3 || (i.dil >= 2 && i.eff >= 75) || i.eff >= 80;
  const regular = i.ctx >= 4;
  let state: PtlOut['state'];
  let why: string;
  if (i.rom) { state = 'rom'; why = 'Ruptured membranes lead the plan: go to the PPROM pathway, with or without contractions.'; }
  else if (regular && changed) { state = 'labor'; why = `${i.ctx} contractions an hour with ${i.dil} cm and ${i.eff}% effacement: regular contractions plus a changed cervix is preterm labor.${i.ctx >= 6 && i.dil > 3 && i.eff >= 80 ? ' All three stronger signs are here (6 an hour, over 3 cm, 80%).' : ''}`; }
  else if (i.cl !== null && i.cl > 15 && i.marker !== 'pos') { state = 'unlikely'; why = `Cervix ${i.cl} mm. In women with painful contractions and less than 3 cm, only 1 of 173 with 15 mm or more gave birth within 7 days.`; }
  else if (i.marker === 'neg' && i.cl === null) { state = 'unlikely'; why = 'A negative PAMG-1 or phIGFBP-1 test has a negative predictive value near 95% for birth within 7 days.'; }
  else if (i.cl !== null && i.cl <= 15) { state = 'threat'; why = `Cervix ${i.cl} mm. Under 15 mm, 16 of 43 (37%) gave birth within 7 days. Treat as preterm labor.`; }
  else if (i.marker === 'pos') { state = 'threat'; why = 'A positive test does not prove labor, but the chance of birth is high enough to treat and to look at the cervical length.'; }
  else if (!regular && !changed) { state = 'unlikely'; why = 'No regular contractions and no change in the cervix. Observe and re-examine; get a length if the pains go on.'; }
  else { state = 'threat'; why = 'Contractions or a changed cervix, but not both. Measure the cervical length, or re-examine after a few hours.'; }
  const act = state === 'labor' || state === 'threat' || state === 'rom';
  const peri = i.day < wk(24);
  const w34 = i.day >= wk(34);
  const strong = i.dil > 3 || i.eff >= 75 || i.rom;
  const b: PtlOut['bundle'] = [];
  b.push({ name: 'Steroids', on: !act ? 'no' : w34 ? (strong && !i.infected ? 'yes' : 'maybe') : peri ? (i.resus ? 'yes' : 'no') : 'yes',
    text: !act ? 'Not for contractions alone.' : w34 ? (i.infected ? 'Late preterm course was not studied with chorioamnionitis: do not delay birth for it.' : strong ? 'One late preterm course if she is a singleton, had none before and has no pregestational diabetes.' : 'Only when birth within 7 days is likely (over 3 cm or 75% effaced, or ruptured membranes).') : peri ? (i.resus ? 'Give: the parents want intensive care for the baby.' : 'Only if resuscitation is planned.') : 'Betamethasone 12 mg IM now and in 24 hours.' });
  b.push({ name: 'Magnesium for the brain', on: act && i.day < wk(32) && (!peri || i.resus) ? 'yes' : 'no', text: i.day < wk(32) ? (act ? (peri && !i.resus ? 'Only if resuscitation is planned.' : 'When birth looks imminent: 4 to 6 g IV, then 1 to 2 g/hour.') : 'Not unless birth looks imminent.') : 'Not in US practice from 32+0. NICE allows it to 33+6.' });
  b.push({ name: 'Tocolysis, 48 hours', on: !act || w34 || i.infected || i.bleed ? 'no' : i.rom ? 'maybe' : peri ? (i.resus ? 'maybe' : 'no') : 'yes', text: i.infected ? 'Contraindicated: suspected infection.' : i.bleed ? 'Contraindicated: heavy bleeding.' : w34 ? 'Not from 34+0, and never to fit in a late preterm steroid course.' : !act ? 'Nothing to stop.' : i.rom ? 'Only to allow steroids or transfer, without infection.' : 'To buy time for steroids and transfer, then stop.' });
  b.push({ name: 'GBS prophylaxis', on: act && (!peri || i.resus) ? 'yes' : 'no', text: act ? 'Swab now and treat if labor goes on. See topic gbs-iai.' : 'Not needed without labor.' });
  b.push({ name: 'Other antibiotics', on: i.infected ? 'yes' : i.rom && !w34 ? 'yes' : 'no', text: i.infected ? 'Treat the infection and deliver.' : i.rom && !w34 ? 'Latency course for ruptured membranes.' : 'No benefit with intact membranes.' });
  b.push({ name: 'Place of birth', on: act && i.day < wk(34) ? 'yes' : 'no', text: act && i.day < wk(34) ? 'Transfer before birth to a unit with the right NICU level.' : act ? 'A unit that can care for a late preterm baby.' : 'Home with return advice.' });
  const T = { labor: ['stop', 'Preterm labor'], threat: ['warn', 'Threatened: treat until proven otherwise'], unlikely: ['ok', 'Labor unlikely'], rom: ['stop', 'Preterm ruptured membranes'] } as const;
  return { state, tone: T[state][0], title: i.infected ? `${T[state][1]}, with infection: deliver, do not delay` : T[state][1], why, bundle: b };
}

/* ───── tocolytics ───── */
export interface TocIn { day: number; mg: boolean; lowBp: boolean; heart: boolean; renal: boolean; bleedDis: boolean; asa: boolean; dm: boolean; infected: boolean; bleed: boolean }
export interface Drug { name: string; dose: string; status: 'first' | 'ok' | 'care' | 'no'; why: string; baby: string }
export function tocolytics(i: TocIn): { stop: string | null; drugs: Drug[] } {
  const stop = i.infected ? 'Suspected infection: do not hold back labor.' : i.bleed ? 'Bleeding with an unstable mother: do not hold back labor.' : i.day >= wk(34) ? 'From 34+0 the gain in time no longer pays for the drug.' : null;
  const early = i.day < wk(32);
  const nNo = i.lowBp || i.heart;
  const nif: Drug = { name: 'Nifedipine', dose: '30 mg by mouth, then 10 to 20 mg every 4 to 6 hours; at most 180 mg a day', status: nNo ? 'no' : i.mg ? 'care' : 'first', why: i.lowBp ? 'Contraindicated in hypotension.' : i.heart ? 'Contraindicated in preload-dependent heart lesions such as aortic insufficiency.' : i.mg ? 'With magnesium the effects on heart and muscle add up: watch pressure and reflexes closely.' : 'Oral, well tolerated. Expect flushing, headache, dizziness.', baby: 'No fetal harm known.' };
  const iNo = !early || i.renal || i.bleedDis || i.asa;
  const ind: Drug = { name: 'Indomethacin', dose: '50 to 100 mg by mouth or rectum, then 25 to 50 mg every 4 to 6 hours; 48 hours at most', status: iNo ? 'no' : 'first', why: !early ? 'Contraindicated from 32+0: it can close the ductus arteriosus.' : i.renal ? 'Contraindicated in kidney or liver disease.' : i.bleedDis ? 'Contraindicated in a platelet or bleeding disorder or an active ulcer.' : i.asa ? 'Contraindicated in aspirin-sensitive asthma.' : i.mg ? 'The natural partner of magnesium below 32+0.' : 'Works before 32+0.', baby: 'Ductal constriction and low fluid if used beyond 48 hours.' };
  const tNo = i.heart || i.dm;
  const ter: Drug = { name: 'Terbutaline', dose: '0.25 mg under the skin every 20 to 30 minutes, up to 4 doses', status: tNo ? 'no' : 'care', why: i.heart ? 'Contraindicated in tachycardia-sensitive heart disease.' : i.dm ? 'Contraindicated in poorly controlled diabetes.' : 'Short use in hospital only. Never continuous, never at home: serious heart problems and deaths.', baby: 'Fetal tachycardia.' };
  const ato: Drug = { name: 'Atosiban', dose: 'IV, not sold in the US', status: 'ok', why: 'As good as nifedipine (15 against 14% poor outcome), but no better than placebo for the baby at 30+0 to 33+6.', baby: 'No effect on the newborn seen.' };
  const mag: Drug = { name: 'Magnesium', dose: '4 to 6 g IV, then 1 to 2 g/hour', status: early ? 'ok' : 'no', why: early ? 'Give it to protect the brain, not to stop labor.' : 'No role as a tocolytic of choice, and past the US limit for neuroprotection.', baby: 'Fewer children with cerebral palsy; short-lived low tone at birth.' };
  let drugs = [nif, ind, ter, ato, mag];
  if (nif.status === 'care' && ind.status === 'first') drugs = [ind, nif, ter, ato, mag];
  else if (nif.status === 'no') drugs = [ind, ter, ato, mag, nif];
  else if (nif.status === 'first' && ind.status === 'first') ind.status = 'ok';
  if (stop) drugs = drugs.map((d) => (d.name === 'Magnesium' && early ? d : { ...d, status: 'no' as const, why: d.status === 'no' ? d.why : stop }));
  return { stop, drugs };
}

/* ───── ruptured membranes bench ───── */
export type Fluid = 'amniotic' | 'discharge' | 'urine' | 'bv' | 'semen' | 'mucus';
/** pH: vagina and amniotic fluid are published ranges; the others are model values. */
export const FLUIDS: Record<Fluid, { label: string; ph: number; rom: boolean; color: string; story: string }> = {
  amniotic: { label: 'Amniotic fluid', ph: 7.2, rom: true, color: 'hsl(50 45% 80%)', story: 'Gush at home, still dripping.' },
  discharge: { label: 'Normal discharge', ph: 4.5, rom: false, color: 'hsl(48 30% 90%)', story: 'Damp underwear for a week.' },
  urine: { label: 'Urine', ph: 5.8, rom: false, color: 'hsl(52 85% 65%)', story: 'Wet after a cough or a kick.' },
  bv: { label: 'Bacterial vaginosis', ph: 6.4, rom: false, color: 'hsl(80 12% 72%)', story: 'Thin gray discharge with an odor.' },
  semen: { label: 'Semen', ph: 7.6, rom: false, color: 'hsl(45 20% 86%)', story: 'Intercourse last night.' },
  mucus: { label: 'Cervical mucus on the swab', ph: 5.0, rom: false, color: 'hsl(60 20% 84%)', story: 'Swab touched the external os.' },
};
export interface RomIn { fluid: Fluid; blood: boolean; hours: number }
export interface RomOut { rom: boolean; pool: boolean; ph: number; blue: boolean; fern: 'fern' | 'none' | 'hidden'; pamg: boolean; pitfalls: string[] }
export function romBench(i: RomIn): RomOut {
  const f = FLUIDS[i.fluid];
  const h = clamp(i.hours, 0, 48);
  const dry = f.rom && h >= 24;
  const base = dry ? 5.6 : f.ph;
  const ph = i.blood ? Math.max(base, 0.35 * base + 0.65 * 7.4) : base;
  const blue = ph > 6.0;
  const pool = f.rom ? !dry : i.fluid === 'urine';
  const fern = i.blood ? 'hidden' : f.rom ? (dry ? 'none' : 'fern') : i.fluid === 'mucus' ? 'fern' : 'none';
  const p: string[] = [];
  if (!f.rom && blue) p.push(i.blood ? 'False blue: blood is alkaline.' : `False blue: ${i.fluid === 'bv' ? 'bacterial vaginosis raises vaginal pH' : 'semen is alkaline'}.`);
  if (!f.rom && fern === 'fern') p.push('False fern: cervical mucus also branches as it dries. Swab the posterior fornix or side wall, never the os.');
  if (f.rom && !blue) p.push('False negative paper: the leak has dried up since the rupture.');
  if (f.rom && fern !== 'fern') p.push(i.blood ? 'The fern is hidden by blood.' : 'False negative fern: too little fluid left.');
  if (i.fluid === 'urine') p.push('A little fluid in the speculum can be urine. Watch the os while she coughs.');
  return { rom: f.rom, pool, ph: Math.round(ph * 10) / 10, blue, fern, pamg: f.rom, pitfalls: p };
}

/* ───── PPROM plan ───── */
export interface PpromIn { day: number; infected: boolean; labor: boolean; hsv: 'none' | 'recurrent' | 'primary'; cerclage: boolean; allergy: boolean; resus: boolean; prior: boolean }
export interface PpromStep { when: string; what: string; why: string }
export interface PpromOut { tone: Tone; title: string; band: string; steps: PpromStep[]; target: number | null; daysLeft: number }
export function pprom(i: PpromIn): PpromOut {
  const d = clamp(i.day, wk(16), wk(41));
  const g = ga(d);
  const care = i.resus && d >= wk(22); // intensive care can only be planned from 22+0
  const steps: PpromStep[] = [];
  if (i.infected) {
    return { tone: 'stop', title: 'Infection: deliver now, at any week', band: g, target: d, daysLeft: 0, steps: [
      { when: 'Now', what: 'IV broad-spectrum antibiotics, cultures, lactate; start induction or evacuation.', why: 'In previable cases that ended in maternal death, the median time from infection to death was 18 hours.' },
      { when: 'Now', what: d >= wk(34) ? 'No steroids: do not delay birth.' : d >= wk(24) || care ? `First steroid dose${d < wk(32) ? ' and magnesium' : ''}, without waiting for either to work.` : 'No steroid or magnesium when intensive care for the baby is not planned.', why: 'Birth is the treatment. Cesarean only for obstetric reasons.' },
    ] };
  }
  if (d >= wk(37)) return { tone: 'info', title: 'Term: induce rather than wait', band: g, target: d, daysLeft: 0, steps: [
    { when: 'Today', what: 'Oxytocin induction; GBS prophylaxis if positive or unknown with risk factors.', why: 'About 95% give birth within roughly a day of rupture at term. No steroids, no latency antibiotics.' },
  ] };
  if (d >= wk(34)) return { tone: 'warn', title: 'Late preterm: deliver, or wait together to 36+6 at most', band: g, target: d, daysLeft: 0, steps: [
    { when: 'Today', what: 'Offer birth or expectant care after counseling. No waiting past 37+0.', why: 'PPROMT: newborn sepsis 2 against 3%. Immediate birth brought more respiratory distress (8 against 5%); waiting brought more bleeding and fever in the mother.' },
    { when: 'Today', what: i.prior ? 'No second steroid course: she has had one.' : 'One betamethasone course if birth is expected in 12 hours to 7 days, singleton, no pregestational diabetes.', why: 'Fewer breathing problems (11.6 against 14.4%), more low glucose (24 against 15%).' },
    { when: 'Labor', what: `GBS prophylaxis${i.hsv === 'primary' ? '; cesarean for primary herpes' : i.hsv === 'recurrent' ? '; cesarean if lesions or prodrome at labor' : ''}. No latency course.`, why: 'Latency antibiotics are for expectant care below 34+0.' },
  ] };
  const live = d >= wk(24);
  if (!live && !care) {
    steps.push({ when: 'Today', what: 'Offer both paths: abortion care, or expectant care. Say what each does to the mother and what survival looks like.', why: 'With expectant care 60.2% had serious maternal morbidity, against 33.0% with abortion care. 38.8% of babies went home.' });
    steps.push({ when: 'If waiting', what: d >= wk(20) ? 'Latency antibiotics can be considered from 20+0.' : 'Antibiotics have no proven benefit before 20+0.', why: 'GRADE 2C at 20+0 to 23+6; recommended from 24+0.' });
    steps.push({ when: 'First days', what: 'Watch in hospital, then home with daily temperature and at least weekly visits.', why: 'Readmit for fever, bleeding, pain, or when the parents want intensive care.' });
    steps.push({ when: `At ${ga(wk(d < wk(22) ? 22 : 24))}`, what: 'Review the goal: steroids, magnesium and monitoring start only when intensive care is planned.', why: 'GRADE 1B: not before that point.' });
    return { tone: 'warn', title: 'Previable or periviable: her choice, with full facts', band: g, steps, target: null, daysLeft: 0 };
  }
  steps.push({ when: 'Hour 0', what: 'Admit. Speculum only, no fingers. GBS and STI swabs, fetal monitoring, ultrasound for presentation and fluid.', why: 'A digital exam shortened latency by an average of 9 days.' });
  steps.push({ when: 'Hour 0', what: i.prior ? 'Steroids already given. A rescue course is an option if 7 or more days have passed.' : 'Betamethasone 12 mg IM, again at 24 hours.', why: 'Fewer deaths, less respiratory distress and brain bleeding.' });
  steps.push({ when: 'Days 0 to 2', what: i.allergy ? 'Azithromycin 1 g once; replace ampicillin after checking the kind of penicillin reaction and the GBS sensitivity.' : 'Ampicillin 2 g IV every 6 hours for 48 hours, plus azithromycin 1 g by mouth once (in place of erythromycin).', why: 'The trial regimen cut infant illness from 52.9 to 44.1%. Never amoxicillin-clavulanate: more necrotizing enterocolitis.' });
  steps.push({ when: 'Days 2 to 7', what: i.allergy ? 'Finish at 7 days in all.' : 'Amoxicillin 250 mg by mouth every 8 hours for 5 days, then stop.', why: 'Seven days in all. Longer prophylaxis is not recommended.' });
  if (d < wk(32)) steps.push({ when: i.labor ? 'Now' : 'When birth is near', what: 'Magnesium 4 to 6 g IV, then 1 to 2 g/hour.', why: 'Below 32+0, for the baby\'s brain. Stop if labor settles.' });
  if (i.labor) steps.push({ when: 'Now', what: 'Labor: GBS prophylaxis, neonatal team. Do not use drugs to stop it beyond steroid cover or transfer.', why: 'Labor after rupture is often the first sign of infection.' });
  if (i.hsv === 'recurrent') steps.push({ when: 'Daily', what: 'Oral acyclovir 400 mg three times a day; expectant care stays right below 34+0.', why: 'In recurrent herpes prematurity is the bigger danger to the baby.' });
  if (i.hsv === 'primary') steps.push({ when: 'Now', what: 'IV acyclovir 5 mg/kg every 8 hours while waiting; team decision; cesarean at birth.', why: 'A first infection near birth gives the baby no maternal antibody.' });
  if (i.cerclage) steps.push({ when: 'This week', what: 'Remove the stitch, or keep it by agreement; remove it at once with labor, bleeding or infection.', why: 'Both are accepted. A small trial (n = 56) found no clear gain from keeping it.' });
  steps.push({ when: 'Every day', what: 'Temperature, pulse, tender uterus, fetal heart rate. Stay in hospital.', why: 'Two trials of home care (116 women) were too small to show it is safe.' });
  steps.push({ when: ga(wk(34)), what: 'Offer birth. Waiting further, to 36+6 at most, is a shared choice.', why: 'ACOG window 34+0 to 36+6.' });
  return { tone: i.labor ? 'stop' : 'info', title: i.labor ? 'Labor after preterm rupture: prepare for birth' : 'Wait safely and use the time', band: g, steps, target: wk(34), daysLeft: wk(34) - d };
}

/* ───── latency ───── */
/** Peaceman 2015, table 2: week, median days, quartiles, % undelivered at 7 and 14 days. */
export const LATENCY = [
  { w: 24, n: 171, med: 9, q1: 4, q3: 21, s7: 64, s14: 34 }, { w: 25, n: 166, med: 9, q1: 4, q3: 21, s7: 61, s14: 36 },
  { w: 26, n: 138, med: 9.5, q1: 4, q3: 26, s7: 64, s14: 41 }, { w: 27, n: 169, med: 8, q1: 4, q3: 19, s7: 60, s14: 35 },
  { w: 28, n: 172, med: 9.5, q1: 5, q3: 17, s7: 62, s14: 34 }, { w: 29, n: 185, med: 7, q1: 4, q3: 15, s7: 53, s14: 30 },
  { w: 30, n: 181, med: 5, q1: 2, q3: 11, s7: 44, s14: 21 }, { w: 31, n: 195, med: 5, q1: 2, q3: 12, s7: 42, s14: 22 },
];
/** % still pregnant on a given day: exponential between the published points. */
export function undelivered(week: number, day: number) {
  const r = LATENCY[clamp(Math.round(week), 24, 31) - 24];
  const d = clamp(day, 0, 60);
  if (d <= 7) return 100 * Math.pow(r.s7 / 100, d / 7);
  return r.s7 * Math.pow(r.s14 / r.s7, (d - 7) / 7);
}

/* ───── timing engine ───── */
export interface Cond { id: string; label: string; group: string; lo: number; hi: number; atDx?: boolean; note: string; twin?: boolean; dm?: boolean }
export const CONDS: Cond[] = [
  { id: 'previa', label: 'Placenta previa', group: 'Placenta and uterus', lo: wk(36), hi: wk(37, 6), note: 'Cesarean, uncomplicated.' },
  { id: 'accreta', label: 'Suspected accreta', group: 'Placenta and uterus', lo: wk(34), hi: wk(35, 6), note: 'Cesarean hysterectomy at an accreta center.' },
  { id: 'vasa', label: 'Vasa previa', group: 'Placenta and uterus', lo: wk(34), hi: wk(37), note: 'Cesarean before labor or rupture.' },
  { id: 'classical', label: 'Prior classical cesarean', group: 'Placenta and uterus', lo: wk(36), hi: wk(37), note: 'Cesarean; no labor.' },
  { id: 'rupture', label: 'Prior uterine rupture', group: 'Placenta and uterus', lo: wk(36), hi: wk(37), note: 'Cesarean; no labor.' },
  { id: 'myomectomy', label: 'Prior myomectomy needing cesarean', group: 'Placenta and uterus', lo: wk(37), hi: wk(38, 6), note: 'Earlier (36+0 to 37+0) after extensive surgery.' },
  { id: 'chtn', label: 'Chronic hypertension, no drugs', group: 'Mother', lo: wk(38), hi: wk(39, 6), note: 'Controlled.' },
  { id: 'chtnrx', label: 'Chronic hypertension on drugs', group: 'Mother', lo: wk(37), hi: wk(39, 6), note: 'Controlled.' },
  { id: 'chtnbad', label: 'Chronic hypertension, hard to control', group: 'Mother', lo: wk(36), hi: wk(37, 6), note: 'Frequent dose changes.' },
  { id: 'ghtn', label: 'Gestational hypertension or preeclampsia, not severe', group: 'Mother', lo: wk(37), hi: wk(37), atDx: true, note: 'At 37+0, or when found later.' },
  { id: 'severe', label: 'Severe preeclampsia, stable', group: 'Mother', lo: wk(34), hi: wk(34), atDx: true, note: 'At 34+0, or when found later. Unstable or HELLP: after stabilizing the mother, at any week.' },
  { id: 'dm', label: 'Diabetes before pregnancy, controlled', group: 'Mother', lo: wk(39), hi: wk(39, 6), note: 'No vascular disease.', dm: true },
  { id: 'dmbad', label: 'Diabetes before pregnancy, complicated', group: 'Mother', lo: wk(36), hi: wk(38, 6), note: 'Vascular disease, poor control or prior stillbirth.', dm: true },
  { id: 'gdm1', label: 'Gestational diabetes, diet', group: 'Mother', lo: wk(39), hi: wk(40, 6), note: 'Well controlled.' },
  { id: 'gdm2', label: 'Gestational diabetes on drugs', group: 'Mother', lo: wk(39), hi: wk(39, 6), note: 'Well controlled.' },
  { id: 'icplow', label: 'Cholestasis, bile acids under 100', group: 'Mother', lo: wk(36), hi: wk(39), note: 'Toward 36+0 as the level rises.' },
  { id: 'icphigh', label: 'Cholestasis, bile acids 100 or more', group: 'Mother', lo: wk(36), hi: wk(36), atDx: true, note: 'At 36+0, or when found later.' },
  { id: 'hiv', label: 'HIV, viral load over 1,000', group: 'Mother', lo: wk(38), hi: wk(38), note: 'Cesarean at 38+0.' },
  { id: 'fgr10', label: 'Growth 3rd to 10th percentile, normal Doppler', group: 'Baby', lo: wk(38), hi: wk(39), note: 'No other problem.' },
  { id: 'fgr3', label: 'Growth under 3rd percentile', group: 'Baby', lo: wk(37), hi: wk(37), atDx: true, note: 'At 37+0, or when found later.' },
  { id: 'aedf', label: 'Growth restriction, absent flow', group: 'Baby', lo: wk(33), hi: wk(34), atDx: true, note: 'Umbilical artery: absent end-diastolic flow.' },
  { id: 'redf', label: 'Growth restriction, reversed flow', group: 'Baby', lo: wk(30), hi: wk(32), atDx: true, note: 'Umbilical artery: reversed end-diastolic flow.' },
  { id: 'oligo', label: 'Low fluid (pocket under 2 cm)', group: 'Baby', lo: wk(36), hi: wk(37, 6), atDx: true, note: 'Isolated, membranes intact.' },
  { id: 'poly', label: 'High fluid, mild and unexplained', group: 'Baby', lo: wk(39), hi: wk(40, 6), note: 'No reason to go early.' },
  { id: 'dcda', label: 'Twins, two placentas', group: 'Baby', lo: wk(38), hi: wk(38, 6), note: 'Uncomplicated.', twin: true },
  { id: 'mcda', label: 'Twins, one placenta', group: 'Baby', lo: wk(34), hi: wk(37, 6), note: 'Uncomplicated.', twin: true },
  { id: 'mcma', label: 'Twins, one sac', group: 'Baby', lo: wk(32), hi: wk(34), note: 'Cesarean.', twin: true },
  { id: 'allo', label: 'Red cell antibodies, no transfusion needed', group: 'Baby', lo: wk(37), hi: wk(38, 6), note: 'At risk of anemia.' },
  { id: 'pprom', label: 'Preterm ruptured membranes', group: 'Baby', lo: wk(34), hi: wk(36, 6), atDx: true, note: 'Shared choice inside the window; never past 37+0.' },
  { id: 'still', label: 'Prior stillbirth, now well', group: 'Baby', lo: wk(39), hi: wk(40, 6), note: 'Full term; 37+0 to 38+6 only as an informed choice.' },
];
export interface TimingOut { gov: Cond | null; lo: number; hi: number; allFit: boolean; now: boolean; steroid: string; mag: string }
/** The condition with the earliest last safe day governs. If windows overlap, the overlap satisfies all of them. */
export function timing(ids: string[], today: number, priorCourse: boolean): TimingOut {
  const cs = CONDS.filter((c) => ids.includes(c.id));
  if (!cs.length) return { gov: null, lo: wk(39), hi: wk(40, 6), allFit: true, now: false, steroid: 'None: no elective birth before 39+0.', mag: 'None.' };
  const gov = [...cs].sort((a, b) => a.hi - b.hi || a.lo - b.lo)[0];
  const loAll = Math.max(...cs.map((c) => c.lo));
  const allFit = loAll <= gov.hi;
  const lo = allFit ? loAll : gov.lo;
  const hi = gov.hi;
  const now = today >= lo;
  const at = Math.max(today, lo);
  const twin = cs.some((c) => c.twin); const dm = cs.some((c) => c.dm);
  const steroid = at < wk(34) ? 'Full course, timed 2 to 7 days before birth.' : at < wk(37)
    ? (priorCourse ? 'None: a second course is not given from 34+0.' : dm ? 'None: diabetes before pregnancy makes newborn low glucose worse.' : twin ? 'Not routine: twins were not in the trial.' : 'Offer one late preterm course before a planned birth; watch the newborn glucose.')
    : 'None at 37+0 or later in US practice.';
  const mag = at < wk(32) ? 'Yes, when birth is planned or imminent.' : 'No: the US limit is 32+0.';
  return { gov, lo, hi, allFit, now, steroid, mag };
}

/* ───── steroid clock ───── */
export interface ClockIn { startDay: number; hours: number; drug: 'beta' | 'dexa'; rescued: boolean }
export interface ClockOut { nowDay: number; phase: number; tone: Tone; title: string; text: string; dosesDue: number; dosesTotal: number; next: string; rescue: boolean; rescueText: string }
export const PHASES = [{ t: 0, l: 'under 24 h' }, { t: 24, l: '24 to 48 h' }, { t: 48, l: '2 to 7 days' }, { t: 168, l: 'after 7 days' }];
export function steroidClock(i: ClockIn): ClockOut {
  const h = clamp(i.hours, 0, 504);
  const nowDay = clamp(i.startDay, wk(22), wk(36, 6)) + Math.floor(h / 24);
  const step = i.drug === 'beta' ? 24 : 12; const total = i.drug === 'beta' ? 2 : 4;
  const given = Math.min(total, Math.floor(h / step) + 1);
  const next = given >= total ? 'Course complete.' : `Dose ${given + 1} at ${given * step} hours.`;
  const phase = h < 24 ? 0 : h < 48 ? 1 : h <= 168 ? 2 : 3;
  const T: [Tone, string, string][] = [
    ['warn', 'Partial benefit already', 'Death and illness fall even when birth comes less than 24 hours after the first dose. Never hold the first dose because the second looks unlikely, and never squeeze the doses closer.'],
    ['info', 'Benefit building', 'The course is finished or nearly so. If she is being held with tocolytics, stop at 48 hours.'],
    ['ok', 'Best window', 'Birth 2 to 7 days after the first dose gives the baby the most.'],
    ['warn', 'Benefit fading', 'If she is still pregnant and birth is again near, think about one rescue course.'],
  ];
  const rescue = h >= 168 && nowDay < wk(34) && !i.rescued;
  const rescueText = i.rescued ? 'One rescue course is the limit.' : nowDay >= wk(34) ? 'Not from 34+0: neither rescue nor a late preterm course after an earlier one.' : h < 168 ? `Too early: wait until 7 days (${ga(clamp(i.startDay, wk(22), wk(36, 6)) + 7)}).` : 'Allowed if birth before 34+0 is likely within the next 7 to 14 days.';
  return { nowDay, phase, tone: T[phase][0], title: T[phase][1], text: T[phase][2], dosesDue: given, dosesTotal: total, next, rescue, rescueText };
}

/* ───── survival, Bell 2022 ───── */
export const BELL = [
  { w: 22, surv: 10.9, active: 30.0 as number | null, ivh: 38.2, nec: 11.9, rop: 31.4, bpd: 20.3 },
  { w: 23, surv: 49.4, active: 55.8 as number | null, ivh: 36.4, nec: 15.2, rop: 38.1, bpd: 18.1 },
  { w: 24, surv: 69.9, active: null, ivh: 24.6, nec: 11.6, rop: 31.8, bpd: 16.8 },
  { w: 25, surv: 79.2, active: null, ivh: 17.3, nec: 11.5, rop: 19.1, bpd: 9.7 },
  { w: 26, surv: 87.6, active: null, ivh: 11.5, nec: 8.1, rop: 10.2, bpd: 7.5 },
  { w: 27, surv: 90.3, active: null, ivh: 7.5, nec: 7.2, rop: 4.4, bpd: 5.6 },
  { w: 28, surv: 94.0, active: 94.7 as number | null, ivh: 5.3, nec: 5.4, rop: 2.0, bpd: 2.4 },
];
export const bell = (w: number) => BELL[clamp(Math.round(w), 22, 28) - 22];

/** number needed to treat from two percentages */
export function nnt(control: number, treated: number) { const d = control - treated; return Math.abs(d) < 1e-9 ? null : Math.ceil(100 / Math.abs(d) - 1e-9); }

/* ───── late preterm newborn ───── */
export function glucoseAct(hour: number, mg: number): { tone: Tone; title: string; text: string } {
  const h = clamp(hour, 0, 72); const g = clamp(mg, 10, 120);
  if (h <= 4) {
    if (g < 25) return { tone: 'stop', title: 'Under 25 mg/dL in the first 4 hours', text: 'Dextrose gel, feed, recheck in 1 hour. IV glucose at once if there are signs or it stays low.' };
    if (g < 35) return { tone: 'warn', title: '25 to 34 mg/dL in the first 4 hours', text: 'Gel and feed, then retest. Some need IV fluid.' };
    return { tone: 'ok', title: 'Acceptable for the first 4 hours', text: 'Feed again soon and check before the feed.' };
  }
  if (g < 45) return { tone: h > 24 ? 'stop' : 'warn', title: 'Under 45 mg/dL after 4 hours', text: h > 24 ? 'Low glucose beyond the first day needs a cause and a neonatal review.' : 'Gel, feed, recheck in 1 hour; up to 3 gels, then IV glucose. Confirm with a laboratory sample.' };
  return { tone: 'ok', title: 'Acceptable', text: h > 24 ? 'Feeding and jaundice are now the main watch.' : 'Go on with checks before feeds.' };
}

const P0: PpromIn = { day: wk(28), infected: false, labor: false, hsv: 'none', cerclage: false, allergy: false, resus: true, prior: false };
const C0: CervixIn = { mm: 18, weeks: 20, hist: 'none', twins: false, open: false };
export const TESTS: SelfTest[] = [
  ['base risk above 40 mm: 4.3 / 1.735', BASE_RISK, 2.478, 0.001],
  ['risk at 22 mm: 9.49 x 2.478', cervixRisk(22), 23.52, 0.02],
  ['risk at 13 mm: 13.99 x 2.478', cervixRisk(13), 34.67, 0.02],
  ['18 mm at 20 weeks, no history: progesterone', cervixPlan(C0).title === 'Vaginal progesterone' ? 1 : 0, 1, 0],
  ['18 mm after a birth at 29 weeks: cerclage first', cervixPlan({ ...C0, hist: 'early' }).title.startsWith('Offer cerclage') ? 1 : 0, 1, 0],
  ['BEAM cerebral palsy 3.5 to 1.9%: NNT', nnt(3.5, 1.9) ?? 0, 63, 0],
  ['late preterm steroid 14.4 to 11.6%: NNT', nnt(14.4, 11.6) ?? 0, 36, 0],
  ['late preterm hypoglycemia 15 to 24%: NNH', nnt(15, 24) ?? 0, 12, 0],
  ['steroid clock at 72 hours: best window', steroidClock({ startDay: wk(28), hours: 72, drug: 'beta', rescued: false }).phase, 2, 0],
  ['rescue allowed at 29+1 after 8 days', steroidClock({ startDay: wk(28), hours: 192, drug: 'beta', rescued: false }).rescue ? 1 : 0, 1, 0],
  ['no rescue at 34+0', steroidClock({ startDay: wk(32, 6), hours: 192, drug: 'beta', rescued: false }).rescue ? 1 : 0, 0, 0],
  ['PPROM 30 weeks: 44% undelivered at 7 days', undelivered(30, 7), 44, 0.01],
  ['PPROM 24 weeks: 34% undelivered at 14 days', undelivered(24, 14), 34, 0.01],
  ['PPROM 24 weeks: near 50% at the median of 9 to 10 days', undelivered(24, 9.7), 50, 0.6],
  ['Bell survival at 25 weeks', bell(25).surv, 79.2, 0],
  ['Bell survival at 22 weeks, active care', bell(22).active ?? 0, 30, 0],
  ['PPROM at 28+0: 42 days to 34+0', pprom(P0).daysLeft, 42, 0],
  ['PPROM at 18+0 never reaches the steroid path', pprom({ ...P0, day: wk(18) }).steps.some((x) => x.what.startsWith('Betamethasone')) ? 1 : 0, 0, 0],
  ['previa and hypertension on drugs: from 37+0', timing(['previa', 'chtnrx'], wk(30), false).lo, 259, 0],
  ['previa and hypertension on drugs: until 37+6', timing(['previa', 'chtnrx'], wk(30), false).hi, 265, 0],
  ['reversed flow with diet GDM: windows do not meet', timing(['redf', 'gdm1'], wk(28), false).allFit ? 1 : 0, 0, 0],
  ['blood turns the paper blue without rupture', romBench({ fluid: 'discharge', blood: true, hours: 1 }).blue ? 1 : 0, 1, 0],
];
