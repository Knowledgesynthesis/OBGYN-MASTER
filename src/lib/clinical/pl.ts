import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const r1 = (v: number) => Math.round(v * 10) / 10;

/* ───────────── mother and fetus: volumes ───────────── */

/** Late-pregnancy blood volume per kg by body mass index band (healthy 95, overweight 85, obese 75, severe obesity 70). */
export function mlPerKgByBmi(bmi: number) {
  if (bmi < 25) return 95;
  if (bmi < 30) return 85;
  if (bmi < 40) return 75;
  return 70;
}
export const maternalVolume = (kg: number, bmi: number) => Math.round(clamp(kg, 35, 220) * mlPerKgByBmi(bmi));

export const shockIndex = (hr: number, sbp: number) => (sbp > 0 ? hr / sbp : 0);
export function shockBand(si: number): { tone: 'ok' | 'warn' | 'stop'; label: string } {
  if (si < 0.9) return { tone: 'ok', label: 'below 0.9' };
  if (si <= 1) return { tone: 'warn', label: '0.9 to 1.0' };
  if (si < 1.7) return { tone: 'stop', label: 'above 1.0' };
  return { tone: 'stop', label: '1.7 or more' };
}

/** Hadlock 1991: ln(weight in g) = 0.578 + 0.332 GA - 0.00354 GA^2 */
export const hadlock = (weeks: number) => Math.exp(0.578 + 0.332 * weeks - 0.00354 * weeks * weeks);
/** Fetus plus placenta, mL (Mandelbrot): 1.046 + 0.14 x weight in g */
export const fetoplacental = (grams: number) => 1.046 + 0.14 * grams;

export interface FetalLoss { weight: number; volume: number; harm: number; lethal: number; perKg: number; pct: number; band: 'small' | 'harm' | 'lethal' }
/** 20 mL/kg marks adverse outcome; at 80 mL/kg two thirds died in utero. */
export function fetalLoss(weeks: number, lossMl: number): FetalLoss {
  const weight = hadlock(clamp(weeks, 20, 42));
  const volume = fetoplacental(weight);
  const kg = weight / 1000;
  const perKg = lossMl / kg;
  return {
    weight: Math.round(weight), volume: Math.round(volume), harm: Math.round(20 * kg), lethal: Math.round(80 * kg),
    perKg: r1(perKg), pct: Math.min(100, Math.round((lossMl / volume) * 100)), band: perKg >= 80 ? 'lethal' : perKg >= 20 ? 'harm' : 'small',
  };
}

/* ───────────── placenta position ───────────── */

export type PlacentaClass = 'previa' | 'low' | 'clear';
/** Edge distance in mm from the internal os; negative or zero means it reaches or covers the os. */
export function placentaClass(edgeMm: number): PlacentaClass { return edgeMm <= 0 ? 'previa' : edgeMm < 20 ? 'low' : 'clear'; }

/** Cumulative risk of an emergent bleed with previa, by completed week (RCOG 27a). */
export const PREVIA_BLEED: [number, number][] = [[35, 4.7], [36, 15], [37, 30], [38, 59]];
/** Vaginal birth among trials of labor by edge distance (Jansen 2019). */
export function vaginalSuccess(edgeMm: number) { return edgeMm <= 0 ? 0 : edgeMm <= 10 ? 43 : edgeMm <= 20 ? 85 : 82; }

export interface MapIn { weeks: number; edge: number; vessels: boolean; cesareans: number; anterior: boolean }
export interface MapPlan { cls: PlacentaClass; title: string; chance: string; rescan: string; delivery: string; tone: 'ok' | 'warn' | 'stop'; extra: string[] }
export function mapPlan({ weeks, edge, vessels, cesareans, anterior }: MapIn): MapPlan {
  const cls = placentaClass(edge);
  const extra: string[] = [];
  const name = cls === 'previa' ? 'Placenta previa' : cls === 'low' ? 'Low-lying placenta' : 'Placenta clear of the os';
  let chance = '';
  if (cls === 'clear') chance = 'Already 20 mm or more from the os. It does not come back down.';
  else if (weeks < 24) chance = cls === 'previa' ? 'Found before 24 weeks, up to 88% are gone by delivery.' : 'About 9 in 10 low-lying placentas clear before term.';
  else if (weeks < 32) chance = 'Many still clear. The lower segment is only now forming, so a scan at 32 weeks decides.';
  else if (weeks < 36) chance = 'Fewer clear from here (in twins about half of those still present at 32 weeks do). Plan for persistence.';
  else chance = 'Treat this position as final and plan the birth on it.';
  let rescan = 'No further scan for position.';
  if (cls !== 'clear') rescan = weeks < 32 ? 'Transvaginal scan at 32 weeks, then 36 weeks if still low.' : weeks < 36 ? 'Transvaginal scan at 36 weeks (34 to 36 in some US units).' : 'Measure the edge once more within days of the birth if labor is planned.';
  let delivery = cls === 'previa' ? 'Cesarean at 36+0 to 37+6, before labor, if there is no bleeding.' : cls === 'low'
    ? edge > 10 ? 'Labor is reasonable: in trials of labor 85% gave birth vaginally at 11 to 20 mm.' : 'Individual choice: 43% gave birth vaginally at 1 to 10 mm, the rest needed cesarean.'
    : 'Plan the birth as for any other placenta.';
  let tone: MapPlan['tone'] = cls === 'previa' ? 'stop' : cls === 'low' ? 'warn' : 'ok';
  let title = name;
  if (vessels) {
    title = `Vasa previa${cls === 'clear' ? '' : ` with ${name.toLowerCase()}`}`;
    delivery = 'Cesarean before labor or rupture of membranes: 34+0 to 37+0 (SMFM), 35 to 37 weeks in the 2024 expert consensus.';
    rescan = weeks < 32 ? 'Repeat transvaginal color Doppler at 32 weeks: 15 to 40% of second-trimester cases resolve.' : 'Repeat color Doppler before the steroid course and before the date is fixed.';
    extra.push('Steroids at 28 to 32 weeks and admission at 30 to 34 weeks are both individual decisions.');
    tone = 'stop';
  }
  if (cesareans > 0 && cls !== 'clear') {
    extra.push(`${cesareans} prior cesarean${cesareans > 1 ? 's' : ''} with ${cls === 'previa' ? 'a previa' : 'a low placenta'}${anterior ? ' on the anterior wall over the scar' : ''}: look for placenta accreta spectrum now. Suspected accreta moves delivery to 34+0 to 35+6 at an accreta center.`);
    if (cls === 'previa') tone = 'stop';
  }
  return { cls, title, chance, rescan, delivery, tone, extra };
}

/* ───────────── accreta risk ───────────── */

export const PAS_PREVIA = [3, 11, 40, 61, 67, 67];
export const PAS_NO_PREVIA = [0.03, 0.2, 0.1, 0.8, 0.8, 4.7];
/** Risk by the number of the cesarean now being done (1st to 6th or more). */
export function pasRisk(prior: number, previa: boolean) {
  const i = clamp(Math.round(prior), 0, 5);
  return (previa ? PAS_PREVIA : PAS_NO_PREVIA)[i];
}
export interface Marker { id: string; name: string; sens: number; spec: number; text: string }
export const MARKERS: Marker[] = [
  { id: 'lacunae', name: 'Placental lacunae', sens: 0.785, spec: 0.809, text: 'irregular dark spaces with turbulent, fast flow; look like moth holes' },
  { id: 'clear', name: 'Clear zone lost', sens: 0.78, spec: 0.884, text: 'the thin dark line behind the placenta has gone' },
  { id: 'thin', name: 'Myometrium thinned', sens: 0.763, spec: 0.89, text: 'little or no muscle left over the placenta' },
  { id: 'bridge', name: 'Bridging vessels', sens: 0.659, spec: 0.928, text: 'vessels run straight from the placenta across the muscle' },
  { id: 'bladder', name: 'Bladder wall interrupted', sens: 0.455, spec: 0.975, text: 'the bright line between uterus and bladder is broken' },
];
export const lrPos = (m: Marker) => m.sens / (1 - m.spec);
export const lrNeg = (m: Marker) => (1 - m.sens) / m.spec;
/** Post-test probability in percent for ONE marker. */
export function postTest(priorPct: number, lr: number) {
  const p = clamp(priorPct, 0.001, 99.9) / 100;
  const o = (p / (1 - p)) * lr;
  return (o / (1 + o)) * 100;
}

/* ───────────── late bleeding: ranked causes ───────────── */

export type Late = 'abruption' | 'previa' | 'vasa' | 'rupture' | 'show';
export interface LateIn {
  pain: 'none' | 'crampy' | 'constant'; tone: 'soft' | 'normal' | 'rigid'; fhr: 'normal' | 'late' | 'sinusoidal' | 'brady' | 'absent';
  scan: 'none' | 'clear' | 'over' | 'clot'; sbp: number; hr: number; fib: number; scar: boolean; rom: boolean; blood: number;
}
export const LATE_NAMES: Record<Late, string> = {
  abruption: 'Placental abruption', previa: 'Placenta previa', vasa: 'Ruptured vasa previa', rupture: 'Uterine rupture', show: 'Labor show or a cervical source',
};
/** Teaching weights, not a validated score. */
export function rankLate(f: LateIn) {
  const s: Record<Late, number> = { abruption: 1, previa: 1, vasa: 0.3, rupture: 0.2, show: 1 };
  const why: Record<Late, string[]> = { abruption: [], previa: [], vasa: [], rupture: [], show: [] };
  const add = (k: Late, n: number, t: string) => { s[k] += n; if (n > 0) why[k].push(t); };
  if (f.pain === 'constant') { add('abruption', 3, 'constant pain'); add('rupture', 1.5, 'constant pain'); add('previa', -0.8, ''); add('show', -0.6, ''); }
  if (f.pain === 'none') { add('previa', 1.5, 'painless bleeding'); add('vasa', 0.4, 'painless bleeding'); }
  if (f.pain === 'crampy') { add('show', 1.5, 'crampy pain'); add('abruption', 0.7, 'crampy pain can be mild abruption'); }
  if (f.tone === 'rigid') { add('abruption', 4, 'rigid, tender uterus'); add('previa', -0.8, ''); add('show', -0.8, ''); }
  if (f.tone === 'soft') { add('previa', 0.8, 'soft uterus'); add('rupture', 0.5, 'loss of tone'); }
  if (f.scan === 'over') { add('previa', 6, 'placenta over the os on scan'); add('vasa', 0.5, 'low placenta is a risk factor for vasa previa'); }
  if (f.scan === 'clear') { s.previa = 0.02; add('abruption', 0.4, 'previa excluded by scan'); }
  if (f.scan === 'clot') { add('abruption', 6, 'clot behind the placenta (specificity 96%)'); s.previa = Math.min(s.previa, 0.1); }
  if (f.fhr === 'sinusoidal') { add('vasa', 5, 'sinusoidal tracing: fetal anemia'); add('abruption', 0.8, 'fetal anemia from fetomaternal bleeding'); }
  if (f.fhr === 'late') { add('abruption', 1.5, 'late decelerations'); add('vasa', 0.5, 'late decelerations'); }
  if (f.fhr === 'brady') { add('rupture', 1.5, 'sudden bradycardia'); add('vasa', 1.5, 'sudden bradycardia'); add('abruption', 1.5, 'sudden bradycardia'); }
  if (f.fhr === 'absent') { add('abruption', 3, 'fetal death with a bleed'); add('rupture', 1, 'fetal death'); add('vasa', 0.8, 'fetal death'); add('show', -1, ''); }
  if (f.rom) add('vasa', 3.5, 'bleeding began as the membranes broke');
  if (f.scar && f.pain === 'constant' && (f.fhr === 'brady' || f.fhr === 'absent') && f.tone !== 'rigid' && f.scan !== 'clot') add('rupture', 5, 'pain over a scar with a sudden fetal collapse and a uterus that is not rigid');
  if (f.scar) { add('rupture', 2, 'scarred uterus'); add('previa', 0.4, 'prior cesarean'); }
  if (f.fib < 200) { add('abruption', 4, `fibrinogen ${f.fib} mg/dL: clotting factors consumed`); }
  else if (f.fib < 300) add('abruption', 1.2, `fibrinogen ${f.fib} mg/dL is low for late pregnancy`);
  if (shockIndex(f.hr, f.sbp) > 1) {
    add('show', -0.9, ''); add('rupture', 0.8, 'shock');
    if (f.blood < 300) { add('abruption', 2, 'shock out of proportion to the visible blood: concealed bleed'); add('rupture', 1.2, 'shock out of proportion to the visible blood'); }
    else add('previa', 0.5, 'heavy visible bleeding with shock');
  }
  const keys = Object.keys(s) as Late[];
  const tot = keys.reduce((a, k) => a + Math.max(0.02, s[k]), 0);
  return keys.map((k) => ({ k, share: Math.round((Math.max(0.02, s[k]) / tot) * 100), why: why[k].filter(Boolean) })).sort((a, b) => b.share - a.share);
}

/* ───────────── trauma ───────────── */

export interface TraumaIn { weeks: number; ctx: number; major: boolean; bleed: boolean; tender: boolean; fhrBad: boolean; kbPos: boolean; rhNeg: boolean; arrest: boolean }
export function traumaPlan(t: TraumaIn) {
  const why: string[] = [];
  if (t.weeks < 20) return { hours: 0, why: ['Before 20 weeks the uterus sits largely in the pelvis and monitoring changes nothing: confirm the fetal heartbeat.'] };
  if (t.ctx >= 6) why.push(`${t.ctx} contractions in the first 4 hours (6 or more)`);
  if (t.major) why.push('major mechanism or serious maternal injury');
  if (t.bleed) why.push('vaginal bleeding');
  if (t.tender) why.push('uterine tenderness');
  if (t.fhrBad) why.push('nonreassuring fetal heart rate');
  if (t.kbPos) why.push('positive Kleihauer-Betke test');
  return { hours: why.length ? 24 : 4, why };
}

/* ───────────── measured blood loss ───────────── */

/** 1 g = 1 mL: wet weight minus dry weight. */
export const weighed = (wetG: number, dryG: number) => Math.max(0, wetG - dryG);
export interface EblScene { name: string; drapeTotal: number; beforePlacenta: number; items: { name: string; n: number; dry: number; wet: number }[]; clots: number; note: string }
export const EBL_SCENES: EblScene[] = [
  { name: 'Quiet vaginal birth', drapeTotal: 650, beforePlacenta: 350, items: [{ name: 'Underpad', n: 1, dry: 80, wet: 150 }, { name: 'Gauze sponge', n: 4, dry: 5, wet: 15 }], clots: 0, note: 'Half of the bag is amniotic fluid. Read the drape when the placenta comes and subtract.' },
  { name: 'Soaked bed', drapeTotal: 500, beforePlacenta: 150, items: [{ name: 'Underpad', n: 3, dry: 80, wet: 330 }, { name: 'Perineal pad', n: 2, dry: 25, wet: 100 }], clots: 120, note: 'More blood lay in the pads than in the drape. Pads are where visual estimates fail.' },
  { name: 'Cesarean', drapeTotal: 1200, beforePlacenta: 600, items: [{ name: 'Lap sponge', n: 7, dry: 20, wet: 90 }, { name: 'Underpad', n: 1, dry: 80, wet: 130 }], clots: 60, note: 'Suction the amniotic fluid first and note the canister before the placenta comes out.' },
  { name: 'Slow trickle, 2 hours', drapeTotal: 90, beforePlacenta: 0, items: [{ name: 'Perineal pad', n: 6, dry: 25, wet: 120 }, { name: 'Underpad', n: 2, dry: 80, wet: 230 }], clots: 250, note: 'No single moment looked like a hemorrhage. The running total did.' },
];
export function eblTotal(s: EblScene) {
  const drape = Math.max(0, s.drapeTotal - s.beforePlacenta);
  const pads = s.items.reduce((a, i) => a + i.n * weighed(i.wet, i.dry), 0);
  return { drape, pads, clots: s.clots, total: drape + pads + s.clots };
}
export type Call = 'none' | 'watch' | 'who300' | 'who500' | 'us1000';
/** WHO/FIGO/ICM 2025: 300 mL with an abnormal sign, or 500 mL. US: 1,000 mL or signs of hypovolemia. */
export function pphCall(ml: number, hr: number, sbp: number, dbp: number) {
  const signs: string[] = [];
  if (hr > 100) signs.push(`pulse ${hr} (over 100)`);
  if (sbp < 100) signs.push(`systolic ${sbp} (under 100)`);
  if (dbp < 60) signs.push(`diastolic ${dbp} (under 60)`);
  if (shockIndex(hr, sbp) > 1) signs.push(`shock index ${shockIndex(hr, sbp).toFixed(2)} (over 1)`);
  return { signs, who: ml >= 500 || (ml >= 300 && signs.length > 0), us: ml >= 1000 };
}

/** Tranexamic acid: within 3 h of birth; second gram if bleeding goes on after 30 min or restarts within 24 h. */
export function txa(minSinceBirth: number, minSinceFirst: number | null, bleeding: boolean): { give: boolean; text: string } {
  if (!bleeding) return { give: false, text: 'Not for prevention: WHO 2025 recommends against it at vaginal and at cesarean birth.' };
  if (minSinceFirst === null) return minSinceBirth <= 180
    ? { give: true, text: '1 g IV over 10 minutes now.' }
    : { give: false, text: 'More than 3 hours since birth: do not start it.' };
  if (minSinceFirst < 30) return { give: false, text: `First gram ${minSinceFirst} min ago: a second is due only if bleeding goes on at 30 min.` };
  return minSinceFirst <= 1440 ? { give: true, text: 'Second gram, 1 g IV over 10 minutes.' } : { give: false, text: 'More than 24 hours since the first gram.' };
}

/* ───────────── amniotic fluid embolism ───────────── */

export function dicScore(plt: number, ptRisePct: number, fib: number) {
  const p = plt < 50 ? 2 : plt < 100 ? 1 : 0;
  const t = ptRisePct > 50 ? 2 : ptRisePct >= 25 ? 1 : 0;
  const f = fib < 200 ? 1 : 0;
  return { p, t, f, total: p + t + f, overt: p + t + f >= 3 };
}

/* ───────────── postpartum hemorrhage simulator ───────────── */

export type Cause = 'tone' | 'tissue' | 'trauma' | 'thrombin';
export type Act = 'call' | 'massage' | 'oxytocin' | 'txa' | 'fluids' | 'exam' | 'fix' | 'methergine' | 'carboprost' | 'misoprostol' | 'device' | 'blood' | 'cryo' | 'calcium' | 'theatre';
export interface Scene { id: string; name: string; intro: string; cause: Cause; kg: number; startLoss: number; rate: number; fib0: number; asthma?: boolean; htn?: boolean; reveal: string }
export const SCENES: Scene[] = [
  { id: 'a', name: 'Bed 1: twins, long induction', intro: '34 years, 70 kg, asthma with a daily inhaler. Twins born vaginally, placentas out and complete.', cause: 'tone', kg: 70, startLoss: 350, rate: 85, fib0: 450, asthma: true, reveal: 'Uterine atony after an overdistended uterus. Asthma rules out carboprost.' },
  { id: 'b', name: 'Bed 2: preeclampsia, vacuum birth', intro: '29 years, 78 kg, BP 158/102 in labor. Vacuum birth of 4.2 kg. Placenta complete.', cause: 'trauma', kg: 78, startLoss: 400, rate: 70, fib0: 430, htn: true, reveal: 'A high vaginal and cervical tear. The uterus was firm all along, so uterotonics could not stop it.' },
  { id: 'c', name: 'Bed 3: placenta came out ragged', intro: '37 years, 64 kg, previous curettage. Placenta delivered after 40 minutes; one lobe looks torn.', cause: 'tissue', kg: 64, startLoss: 380, rate: 80, fib0: 440, reveal: 'A retained lobe holds the uterus open. It cannot clamp down until the lobe is out.' },
  { id: 'd', name: 'Bed 4: abruption, stillbirth', intro: '31 years, 72 kg. Vaginal birth of a stillborn baby after an abruption. Oozing at the IV site.', cause: 'thrombin', kg: 72, startLoss: 500, rate: 75, fib0: 170, reveal: 'Consumption coagulopathy: fibrinogen was already under 200 mg/dL before the birth.' },
];
export const ACTS: { id: Act; name: string; dose: string }[] = [
  { id: 'call', name: 'Call for help', dose: 'team, second nurse, anesthesia, blood bank; two IV lines, labs' },
  { id: 'massage', name: 'Massage and empty bladder', dose: 'until firm; bimanual if not' },
  { id: 'oxytocin', name: 'Oxytocin', dose: '10 IU IV over 1-2 min, then 10-20 IU over 4 h' },
  { id: 'txa', name: 'Tranexamic acid', dose: '1 g IV over 10 min' },
  { id: 'fluids', name: 'IV crystalloid', dose: '500 mL warmed isotonic' },
  { id: 'exam', name: 'Examine tract and placenta', dose: 'tone, tears, missing lobe, clotting' },
  { id: 'fix', name: 'Treat the cause you found', dose: 'repair, evacuate or replace factors' },
  { id: 'methergine', name: 'Methylergonovine', dose: '0.2 mg IM' },
  { id: 'carboprost', name: 'Carboprost', dose: '250 mcg IM' },
  { id: 'misoprostol', name: 'Misoprostol', dose: '800 mcg sublingual' },
  { id: 'device', name: 'Vacuum device or balloon', dose: 'inside the uterus' },
  { id: 'blood', name: 'Red cells and plasma', dose: '2 units of each, near 1:1' },
  { id: 'cryo', name: 'Fibrinogen', dose: 'cryoprecipitate 10 units or concentrate' },
  { id: 'calcium', name: 'Calcium', dose: 'chloride 1 g or gluconate 3 g IV' },
  { id: 'theatre', name: 'Operating room', dose: 'compression suture, ligation, hysterectomy' },
];
export interface SimState { min: number; loss: number; rate: number; given: number; crystal: number; fib: number; hr: number; sbp: number; dbp: number; si: number; tone: number; units: number; found: boolean; fixed: boolean; done: 'run' | 'stopped' | 'lost'; log: { min: number; act: Act; text: string; tone: 'ok' | 'warn' | 'stop' }[] }

export const bloodVolumeOf = (s: Scene) => s.kg * 95;
function vitals(loss: number, repl: number, bv: number) {
  const f = clamp((loss - repl) / bv, 0, 0.7);
  const hr = Math.round(clamp(86 + 170 * Math.max(0, f - 0.05), 60, 170));
  const sbp = Math.round(clamp(118 - 210 * Math.max(0, f - 0.14), 40, 180));
  const dbp = Math.round(clamp(74 - 150 * Math.max(0, f - 0.1), 20, 110));
  return { hr, sbp, dbp, si: Math.round((hr / sbp) * 100) / 100 };
}
export function simStart(s: Scene): SimState {
  const bump = s.htn ? 32 : 0;
  const v = vitals(s.startLoss, 0, bloodVolumeOf(s));
  return { min: 0, loss: s.startLoss, rate: s.rate, given: 0, crystal: 0, fib: s.fib0, ...v, sbp: v.sbp + bump, dbp: v.dbp + bump / 2, si: Math.round((v.hr / (v.sbp + bump)) * 100) / 100, tone: s.cause === 'trauma' ? 0.9 : s.cause === 'thrombin' ? 0.7 : 0.25, units: 0, found: false, fixed: false, done: 'run', log: [] };
}
const count = (st: SimState, a: Act) => st.log.filter((l) => l.act === a).length;
/** One action, or one minute of waiting (act null). Deterministic teaching model. */
export function simStep(s: Scene, st0: SimState, act: Act | null): SimState {
  if (st0.done !== 'run') return st0;
  const st: SimState = { ...st0, log: [...st0.log] };
  const say = (text: string, tone: 'ok' | 'warn' | 'stop' = 'ok') => { if (act) st.log.push({ min: st0.min, act, text, tone }); };
  let cost = 1;
  const toneDrug = (k: number) => { if (s.cause === 'tone' || (s.cause === 'tissue' && st.fixed)) { st.tone = clamp(st.tone + k, 0, 1); st.rate *= 1 - 0.75 * k; } else if (s.cause === 'thrombin') { st.tone = clamp(st.tone + k * 0.4, 0, 1); st.rate *= 1 - 0.2 * k; } };
  const n = act ? count(st0, act) : 0;
  switch (act) {
    case 'call': say(n ? 'The team is already here.' : 'Help is on the way, lines in, bloods sent: count, clotting, fibrinogen, crossmatch.', n ? 'warn' : 'ok'); break;
    case 'massage': toneDrug(n ? 0.06 : 0.22); say(s.cause === 'trauma' ? 'The uterus was already firm. Bright blood keeps coming.' : s.cause === 'tissue' && !st.fixed ? 'It firms, then goes soft again: something is holding it open.' : 'The fundus firms under your hand.', s.cause === 'trauma' ? 'warn' : 'ok'); break;
    case 'oxytocin': if (n) { say('The infusion is running. More of the same receptor will not add much.', 'warn'); } else { toneDrug(0.32); say(s.cause === 'trauma' ? 'Given. The uterus was firm before and is firm now.' : 'Slow injection, infusion running. A fast push would drop the pressure.', 'ok'); } break;
    case 'txa': {
      const first = st0.log.find((l) => l.act === 'txa');
      if (!first) { st.rate *= 0.82; say('1 g over 10 minutes. It treats every cause of bleeding, so it does not wait for the exam.'); }
      else if (st0.min - first.min >= 30) { st.rate *= 0.9; say('Second gram: bleeding goes on 30 minutes after the first.'); }
      else say(`Too early. The second gram waits until 30 minutes after the first (${st0.min - first.min} so far).`, 'warn');
      break;
    }
    case 'fluids': st.crystal += 500; st.given += 170; st.fib *= 0.955; say(st.crystal > 2000 ? 'Over 2 L of crystalloid: you are now diluting the clotting factors.' : '500 mL in. About a third stays in the vessels.', st.crystal > 2000 ? 'stop' : 'ok'); break;
    case 'exam': cost = 2; st.found = true; say(s.cause === 'tone' ? 'No tears, placenta complete, blood clots normally: the cause is tone.' : s.cause === 'trauma' ? 'Found it: a cervical tear running into the vaginal vault.' : s.cause === 'tissue' ? 'Found it: a lobe is missing from the placenta.' : 'No tears, placenta complete, and the blood in the tube is not clotting.'); break;
    case 'fix':
      if (!st0.found) { say('You have not found a cause yet. Examine first.', 'stop'); break; }
      cost = 3;
      if (s.cause === 'trauma' && !st.fixed) { st.rate *= 0.12; st.fixed = true; say('Tear repaired from above its apex. The bleeding falls away.'); }
      else if (s.cause === 'tissue' && !st.fixed) { st.rate *= 0.3; st.tone = 0.6; st.fixed = true; say('Lobe removed by hand under analgesia. The uterus can close now.'); }
      else if (s.cause === 'thrombin' && st.fib < 200) { say('The treatment is fibrinogen: order it with the button of that name.', 'warn'); }
      else say('For tone the treatment is the next uterotonic or a device.', 'warn');
      break;
    case 'methergine': if (s.htn) say('Stopped: contraindicated in hypertension. It can cause a hypertensive crisis and stroke.', 'stop'); else if (n) say('One dose given. The next is due in 2 to 4 hours, so move to another class.', 'warn'); else { toneDrug(0.3); say('0.2 mg IM, works in 2 to 5 minutes.'); } break;
    case 'carboprost': if (s.asthma) say('Stopped: this patient has asthma. Carboprost constricts the bronchi.', 'stop'); else if (n >= 8) say('Maximum reached: 8 doses, 2 mg.', 'stop'); else { const last = [...st0.log].reverse().find((l) => l.act === 'carboprost'); if (last && st0.min - last.min < 15) say('The next dose is due 15 minutes after the last.', 'warn'); else { toneDrug(0.28); say('250 mcg deep IM. Repeat every 15 to 90 minutes, 8 doses at most.'); } } break;
    case 'misoprostol': if (count(st0, 'oxytocin')) say('With oxytocin already running, WHO finds no added benefit from misoprostol.', 'warn'); else { toneDrug(0.16); say('800 mcg under the tongue. Useful where there is no IV oxytocin.'); } break;
    case 'device': cost = 3; if (s.cause === 'trauma' && !st.fixed) say('It sits in a firm uterus while the tear bleeds past it. Exclude trauma first.', 'stop'); else if (s.cause === 'tissue' && !st.fixed) say('Tissue still inside: remove it before any device.', 'stop'); else { const fibOk = st.fib >= 200; st.rate *= s.cause === 'thrombin' && !fibOk ? 0.75 : 0.18; st.tone = clamp(st.tone + 0.35, 0, 1); say('Vacuum at 80 mm Hg: the walls come together. Median time to control in the PEARLE study was 3 minutes.'); } break;
    case 'blood': cost = 2; st.units += 2; st.given += 1000; st.fib = (st.fib * 5 + 210) / 6; say(count(st0, 'call') ? 'Two red cells and two plasma, warmed.' : 'Nobody told the blood bank. Two units came late.', count(st0, 'call') ? 'ok' : 'warn'); if (!count(st0, 'call')) cost = 5; break;
    case 'cryo': cost = 2; { const was = st.fib; st.fib = Math.min(520, st.fib + 75); if (s.cause === 'thrombin') st.rate *= st.fib >= 200 ? 0.3 : 0.7; else if (was < 200) st.rate *= 0.7; say(`Fibrinogen ${Math.round(was)} to ${Math.round(st.fib)} mg/dL. Target in a bleed: above 200.`); } break;
    case 'calcium': say(st.units >= 2 ? 'Citrate in the units binds calcium. Keep ionized calcium at 1.1 to 1.3 mmol/L.' : 'No blood given yet, so there is no citrate load to cover.', st.units >= 2 ? 'ok' : 'warn'); break;
    case 'theatre': cost = 6; st.rate *= s.cause === 'thrombin' && st.fib < 200 ? 0.6 : 0.08; if (s.cause !== 'thrombin') st.fixed = true; say(s.cause === 'thrombin' && st.fib < 200 ? 'Every cut surface oozes. Correct fibrinogen first.' : st0.loss < 1500 && !count(st0, 'device') && s.cause === 'tone' ? 'It works, but a device might have spared the operation.' : 'Bleeding controlled in the operating room.', s.cause === 'thrombin' && st.fib < 200 ? 'stop' : 'ok'); break;
    default: break;
  }
  if (!act || (s.cause === 'tone' && !st0.log.length)) st.rate *= 1.01;
  if (st.fib < 200 && s.cause !== 'thrombin') st.rate *= 1.03;
  const bv = bloodVolumeOf(s);
  const lost = st.rate * cost;
  st.min += cost; st.loss += lost;
  st.fib = clamp(st.fib * (1 - (0.75 * lost) / bv), 40, 600);
  const v = vitals(st.loss, st.given, bv);
  const bump = s.htn ? 32 * clamp(1 - st.loss / 2200, 0, 1) : 0;
  st.hr = v.hr; st.sbp = Math.round(v.sbp + bump); st.dbp = Math.round(v.dbp + bump / 2); st.si = Math.round((st.hr / st.sbp) * 100) / 100;
  if (st.rate <= 9) st.done = 'stopped';
  else if (st.loss >= 4500 || st.min >= 60) st.done = 'lost';
  return st;
}
export const BUNDLE: { act: Act; name: string }[] = [
  { act: 'massage', name: 'Massage' }, { act: 'oxytocin', name: 'Oxytocic' }, { act: 'txa', name: 'Tranexamic acid' }, { act: 'fluids', name: 'IV fluids' }, { act: 'exam', name: 'Examination' }, { act: 'call', name: 'Escalation' },
];
/** Which bundle parts were started, and whether all six were within 15 minutes. */
export function debrief(st: SimState) {
  const rows = BUNDLE.map((b) => { const hit = st.log.find((l) => l.act === b.act); return { ...b, at: hit ? hit.min : null }; });
  return { rows, all: rows.every((r) => r.at !== null && r.at <= 15), errors: st.log.filter((l) => l.tone === 'stop').length };
}

/* ───────────── uterotonic choice ───────────── */

export interface DrugIn { asthma: boolean; htn: boolean; organ: boolean; iv: boolean; cold: boolean; us: boolean; oxyGiven: boolean; bleeding: boolean }
export interface DrugRow { name: string; dose: string; status: 'now' | 'next' | 'never' | 'no'; why: string }
export function pickDrugs(d: DrugIn): DrugRow[] {
  const out: DrugRow[] = [];
  if (!d.bleeding) {
    out.push(d.cold
      ? { name: 'Oxytocin', dose: d.iv ? '10 IU IV, diluted, over 1 to 2 min' : '10 IU IM', status: 'now', why: 'First choice for prevention at every birth.' }
      : { name: 'Oxytocin', dose: '10 IU', status: 'no', why: 'Loses potency without a cold chain.' });
    out.push(d.us ? { name: 'Carbetocin', dose: '100 mcg IM or IV', status: 'no', why: 'Not available in the United States.' }
      : { name: 'Carbetocin', dose: '100 mcg IM or IV', status: d.cold ? 'next' : 'now', why: d.cold ? 'Equal to oxytocin for loss of 500 mL or more.' : 'The heat-stable form is the choice without refrigeration.' });
    out.push({ name: 'Misoprostol', dose: '400 or 600 mcg by mouth', status: d.cold || !d.us ? 'next' : 'now', why: 'When no injectable drug can be given.' });
    out.push({ name: 'Methylergonovine', dose: '0.2 mg IM', status: d.htn ? 'never' : 'no', why: d.htn ? 'Contraindicated in hypertension.' : 'WHO recommends against it for prevention.' });
    out.push({ name: 'Carboprost', dose: '250 mcg IM', status: d.organ ? 'never' : 'no', why: 'A treatment drug, not for prevention.' });
    out.push({ name: 'Tranexamic acid', dose: '1 g IV', status: 'no', why: 'Not for prevention, at vaginal or cesarean birth.' });
    return out;
  }
  const oxOk = d.cold && d.iv;
  out.push({ name: 'Oxytocin', dose: '10 IU IV over 1 to 2 min, then 10 to 20 IU over 4 h', status: oxOk ? (d.oxyGiven ? 'no' : 'now') : 'no', why: !oxOk ? 'Needs an IV line and a cold chain. Get the line in.' : d.oxyGiven ? 'Already running: keep the infusion going and add another class.' : 'First drug, also after a prophylactic dose.' });
  out.push({ name: 'Tranexamic acid', dose: '1 g IV over 10 min', status: d.iv ? 'now' : 'no', why: d.iv ? 'With the first uterotonic, within 3 hours of birth.' : 'IV only: get the line in.' });
  const mOk = !d.htn;
  const second = d.oxyGiven || !oxOk ? 'now' : 'next';
  out.push({ name: 'Methylergonovine', dose: '0.2 mg IM, every 2 to 4 h', status: mOk ? second : 'never', why: mOk ? 'Works in 2 to 5 min. Repeat only if it worked.' : 'Contraindicated: hypertensive crisis and stroke.' });
  const cNever = d.asthma || d.organ;
  out.push({ name: 'Carboprost', dose: '250 mcg deep IM, every 15 to 90 min, 8 doses at most', status: cNever ? 'never' : mOk ? 'next' : second, why: d.organ ? 'Contraindicated in active heart, lung, kidney or liver disease.' : d.asthma ? 'Bronchospasm. The label says caution; US protocols treat asthma as a contraindication.' : 'Second class of drug; expect diarrhea and fever.' });
  out.push({ name: 'Misoprostol', dose: '800 mcg sublingual', status: oxOk ? (!mOk && cNever ? 'next' : 'no') : 'now', why: oxOk ? 'No added benefit beside oxytocin. Do not let it delay a device.' : 'The drug for a setting without IV oxytocin. Fever and shivering are common.' });
  return out;
}

export const TESTS: SelfTest[] = [
  ['shock index 120 over 80', shockIndex(120, 80), 1.5, 0.001],
  ['weighed loss: 330 g wet, 80 g dry pad', weighed(330, 80), 250, 0],
  ['maternal volume 70 kg, BMI 24', maternalVolume(70, 24), 6650, 0],
  ['maternal volume 100 kg, BMI 36', maternalVolume(100, 36), 7500, 0],
  ['Hadlock 28 weeks', hadlock(28), 1210, 5],
  ['Hadlock 40 weeks', hadlock(40), 3619, 12],
  ['fetoplacental volume of a 3,000 g fetus', fetoplacental(3000), 421.046, 0.01],
  ['harm threshold at 28 weeks, 20 mL/kg', fetalLoss(28, 10).harm, 24, 0],
  ['TXA window open at 170 min', txa(170, null, true).give ? 1 : 0, 1, 0],
  ['TXA window shut at 181 min', txa(181, null, true).give ? 1 : 0, 0, 0],
  ['TXA second gram at 30 min', txa(60, 30, true).give ? 1 : 0, 1, 0],
  ['soaked bed total: 350 + 900 + 120', eblTotal(EBL_SCENES[1]).total, 1370, 0],
  ['quiet birth total: 300 + 110', eblTotal(EBL_SCENES[0]).total, 410, 0],
  ['DIC score 45k, PT +60%, fibrinogen 120', dicScore(45, 60, 120).total, 5, 0],
  ['bladder wall LR+ 0.455/0.025', lrPos(MARKERS[4]), 18.2, 0.01],
  ['post-test from 40% with LR 18.2', postTest(40, 18.2), 92.4, 0.1],
  ['accreta risk, previa and 2 prior cesareans', pasRisk(2, true), 40, 0],
  ['scar, pain, bradycardia, soft uterus ranks rupture first', rankLate({ pain: 'constant', tone: 'soft', fhr: 'brady', scan: 'clear', sbp: 88, hr: 128, fib: 420, scar: true, rom: false, blood: 100 })[0].k === 'rupture' ? 1 : 0, 1, 0],
  ['hard uterus with little blood ranks abruption first', rankLate({ pain: 'constant', tone: 'rigid', fhr: 'late', scan: 'clear', sbp: 96, hr: 122, fib: 210, scar: false, rom: false, blood: 40 })[0].k === 'abruption' ? 1 : 0, 1, 0],
  ['trauma with 6 contractions: 24 h', traumaPlan({ weeks: 30, ctx: 6, major: false, bleed: false, tender: false, fhrBad: false, kbPos: false, rhNeg: false, arrest: false }).hours, 24, 0],
];
