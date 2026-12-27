import type { SelfTest } from './types';

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Small seeded generator so a tracing is the same every time for the same inputs. */
export function rng(seed: number) {
  let s = Math.abs(Math.floor(seed)) % 2147483647 || 7;
  return () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
}

/* ───────────── fetal position ───────────── */

export type PosCode = 'OA' | 'LOA' | 'LOT' | 'LOP' | 'OP' | 'ROP' | 'ROT' | 'ROA';
/** Clockwise from 12 o'clock as the examiner sees the pelvis from below, patient on her back: her left is on the examiner's right. */
export const POS: { c: PosCode; deg: number; name: string }[] = [
  { c: 'OA', deg: 0, name: 'occiput anterior' }, { c: 'LOA', deg: 45, name: 'left occiput anterior' }, { c: 'LOT', deg: 90, name: 'left occiput transverse' }, { c: 'LOP', deg: 135, name: 'left occiput posterior' },
  { c: 'OP', deg: 180, name: 'occiput posterior' }, { c: 'ROP', deg: 225, name: 'right occiput posterior' }, { c: 'ROT', deg: 270, name: 'right occiput transverse' }, { c: 'ROA', deg: 315, name: 'right occiput anterior' },
];
export function posOf(deg: number) {
  const d = ((Math.round(deg) % 360) + 360) % 360;
  return POS[Math.round(d / 45) % 8];
}
/** Degrees of rotation to reach occiput anterior by the short way. */
export function toOA(deg: number) { const d = ((deg % 360) + 360) % 360; return Math.min(d, 360 - d); }

/* ───────────── cardinal movements ───────────── */

export interface Movement { id: string; name: string; station: number; deg: number; flex: number; ext: number; born: number; does: string; why: string; feel: string }
export const MOVES: Movement[] = [
  { id: 'start', name: 'Floating', station: -4, deg: 90, flex: 0.35, ext: 0, born: 0, does: 'The head lies above the inlet, usually looking sideways.', why: 'The inlet is widest from side to side (about 13.5 cm), so the long axis of the head fits it transversely.', feel: 'Head high and mobile. The suture runs across the pelvis.' },
  { id: 'engage', name: 'Engagement', station: 0, deg: 90, flex: 0.5, ext: 0, born: 0, does: 'The biparietal diameter (about 9.4 cm) passes the inlet.', why: 'With a normal skull, the leading bone is then at or near the ischial spines, station 0. Marked molding or caput can mislead.', feel: 'Leading bone level with the spines, suture still transverse.' },
  { id: 'descent', name: 'Descent', station: 1, deg: 80, flex: 0.65, ext: 0, born: 0, does: 'The head moves down. This goes on through every other step.', why: 'Contractions, and later pushing, drive it. Station measures it in centimeters from the spines.', feel: 'Leading bone 1 cm below the spines.' },
  { id: 'flexion', name: 'Flexion', station: 1, deg: 70, flex: 1, ext: 0, born: 0, does: 'The chin goes to the chest.', why: 'The presenting diameter falls from about 11.5 cm (occipitofrontal) to 9.5 cm (suboccipitobregmatic).', feel: 'The small posterior fontanelle comes to the middle. The anterior one is out of reach.' },
  { id: 'rotate', name: 'Internal rotation', station: 2, deg: 0, flex: 1, ext: 0, born: 0, does: 'The occiput turns toward the symphysis.', why: 'Between the spines the pelvis is narrowest from side to side (about 10 cm), so the long axis of the head has to turn front to back.', feel: 'Suture vertical, Y-shaped fontanelle under the symphysis: occiput anterior.' },
  { id: 'extension', name: 'Extension', station: 5, deg: 0, flex: 0.5, ext: 1, born: 0.55, does: 'The occiput pivots under the symphysis; forehead, face and chin sweep over the perineum.', why: 'The canal bends forward here, so the way out is upward and to the front.', feel: 'Crowning. The head no longer slips back between contractions.' },
  { id: 'external', name: 'Restitution and external rotation', station: 8, deg: 90, flex: 0.5, ext: 1, born: 0.85, does: 'The head turns back to face the thigh.', why: 'It untwists on the neck, then follows the shoulders as they turn front to back in the outlet.', feel: 'Feel for a loop of cord. The anterior shoulder sits behind the symphysis.' },
  { id: 'expulsion', name: 'Expulsion', station: 10, deg: 90, flex: 0.5, ext: 1, born: 1, does: 'Anterior shoulder, posterior shoulder, then the body.', why: 'If the anterior shoulder does not follow gentle axial traction, that is shoulder dystocia: stop pulling and call it.', feel: 'Baby born: dry, assess, skin to skin, clamp the cord at 60 seconds or later.' },
];

/* ───────────── contractions ───────────── */

export interface Contraction { t: number; peak: number; dur: number }
/** Contractions in a 10-minute window. Peaks vary by a few mm Hg, in a fixed pattern for the same settings. */
export function contractions(n: number, peak: number, dur: number, seed = 11): Contraction[] {
  const k = Math.round(clamp(n, 0, 9)); const R = rng(seed + k * 17);
  return Array.from({ length: k }, (_, i) => ({ t: ((i + 0.5) * 10) / k + (R() - 0.5) * Math.min(0.5, 2 / k), peak: Math.round(peak + (R() - 0.5) * 10), dur }));
}
/** Montevideo units: each peak minus resting tone, added over 10 minutes. */
export function montevideo(peaks: number[], rest: number) { return peaks.reduce((a, p) => a + Math.max(0, p - rest), 0); }
export function pressureAt(t: number, cs: Contraction[], rest: number) {
  let v = rest;
  for (const c of cs) { const s = c.dur / 60 / 2.9; const z = (t - c.t) / s; if (Math.abs(z) < 4) v = Math.max(v, rest + (c.peak - rest) * Math.exp(-0.5 * z * z)); }
  return v;
}
export function readUterus(n: number, mvu: number, rest: number): { tone: 'ok' | 'warn' | 'stop'; title: string; body: string } {
  if (n > 5) return { tone: 'stop', title: `Tachysystole: ${n} in 10 minutes`, body: 'More than 5 in 10 minutes, averaged over 30 minutes. Stop or lower oxytocin, take out a dinoprostone insert, lay the patient on her side and look at the fetal heart. If it persists with an abnormal tracing, give a tocolytic (terbutaline 0.25 mg is the usual dose).' };
  if (rest >= 25) return { tone: 'warn', title: 'High resting tone', body: 'Zero the catheter and check its position first. If the reading is real, think of too much oxytocin or abruption. Subtracting a high baseline also shrinks the Montevideo units.' };
  if (mvu > 200) return { tone: 'ok', title: `Adequate: ${mvu} Montevideo units`, body: 'More than 200. The 4-hour clock for arrest applies from 6 cm with ruptured membranes. The 200 line comes from one small observational study.' };
  return { tone: 'warn', title: `Not adequate: ${mvu} Montevideo units`, body: 'At or below 200. Start or raise oxytocin. Arrest of dilation needs 6 hours of oxytocin at this strength, not 4.' };
}

/* ───────────── labor curves ───────────── */

export type Parity = '0' | '1' | '2';
/** Zhang 2010: hours to gain each centimeter, [median, 95th centile], keyed by the lower centimeter. */
export const ZHANG: Record<Parity, Record<number, [number, number]>> = {
  0: { 3: [1.8, 8.1], 4: [1.3, 6.4], 5: [0.8, 3.2], 6: [0.6, 2.2], 7: [0.5, 1.6], 8: [0.5, 1.4], 9: [0.5, 1.8] },
  1: { 4: [1.4, 7.3], 5: [0.8, 3.4], 6: [0.5, 1.9], 7: [0.4, 1.3], 8: [0.3, 1.0], 9: [0.3, 0.9] },
  2: { 4: [1.4, 7.0], 5: [0.8, 3.4], 6: [0.5, 1.8], 7: [0.4, 1.2], 8: [0.3, 0.9], 9: [0.3, 0.8] },
};
/** Nulliparous, cumulative hours after admission, 95th centile (Zhang 2010 Table 3). */
export const ZHANG_CUM95: Record<3 | 4 | 5, [number, number][]> = {
  3: [[4, 6.5], [5, 11.0], [6, 12.5], [7, 13.8], [8, 14.9], [9, 15.7], [10, 17.4]],
  4: [[5, 6.5], [6, 9.7], [7, 11.6], [8, 13.0], [9, 14.3], [10, 16.4]],
  5: [[6, 4.5], [7, 7.7], [8, 9.6], [9, 10.8], [10, 12.7]],
};
/** Median hours from one dilation to another, adding per-centimeter medians (parts of a centimeter pro rata). */
export function medianHours(p: Parity, from: number, to: number) {
  let h = 0;
  const lo = p === '0' ? 3 : 4;
  for (let cm = Math.max(lo, Math.floor(from)); cm < Math.min(10, to); cm++) {
    const a = Math.max(from, cm); const b = Math.min(to, cm + 1);
    if (b > a) h += (b - a) * ZHANG[p][cm][0];
  }
  return Math.round(h * 100) / 100;
}
export function medianCurve(p: Parity, from: number): [number, number][] {
  const lo = clamp(from, p === '0' ? 3 : 4, 10); const out: [number, number][] = [[0, lo]];
  for (let d = Math.floor(lo) + 1; d <= 10; d++) out.push([medianHours(p, lo, d), d]);
  return out;
}
/** 95th centile staircase for a nulliparous patient admitted at 3, 4 or 5 cm; empty when Zhang gives no table. */
export function stair95(p: Parity, from: number): [number, number][] {
  const a = Math.floor(from);
  if (p !== '0' || a < 3 || a > 5) return [];
  const out: [number, number][] = [[0, a]]; let prev = a;
  for (const [cm, h] of ZHANG_CUM95[a as 3 | 4 | 5]) { out.push([h, prev], [h, cm]); prev = cm; }
  return out;
}
/** WHO Labour Care Guide: hours without progress that trigger review. */
export const WHO_LAG: Record<number, number> = { 5: 6, 6: 5, 7: 3, 8: 2.5, 9: 2 };

export interface Exam { t: number; d: number }
export interface LaborIn { parity: Parity; ruptured: boolean; oxytocin: boolean; mvu: number; exams: Exam[] }
export type LaborCall = 'early' | 'latent' | 'long-latent' | 'normal' | 'slow' | 'stalled' | 'arrest' | 'complete';
export interface LaborOut { call: LaborCall; tone: 'ok' | 'warn' | 'stop' | 'info'; title: string; why: string[]; missing: string[]; next: string; still: number; limit95: number | null; who: number | null }
/** Hours for which the latest dilation has not changed. */
export function hoursStill(exams: Exam[]) {
  if (!exams.length) return 0;
  const last = exams[exams.length - 1]; let from = last.t;
  for (let i = exams.length - 2; i >= 0; i--) { if (exams[i].d >= last.d) from = exams[i].t; else break; }
  return Math.max(0, r1(last.t - from));
}
export function readLabor(x: LaborIn): LaborOut {
  const e = x.exams; const last = e.length ? e[e.length - 1] : { t: 0, d: 0 };
  const still = hoursStill(e); const cm = Math.floor(last.d);
  const limit95 = ZHANG[x.parity][cm]?.[1] ?? null; const who = WHO_LAG[cm] ?? null;
  const base = { still, limit95, who };
  const first = e[0] ?? last;
  if (last.d >= 10) return { ...base, call: 'complete', tone: 'ok', title: 'Fully dilated: second stage', why: ['The first stage is over. The clock that counts now is time spent pushing.'], missing: [], next: 'Push from full dilation. Note position and station now, and at each review.' };
  if (last.d < 6) {
    const h = r1(last.t - first.t);
    if (h > 16) return { ...base, call: 'long-latent', tone: 'warn', title: `Prolonged latent phase: ${h} h below 6 cm`, why: ['More than 16 hours is the ACOG 2024 definition. The older one was over 20 hours in a first labor and over 14 hours after that.', 'It is not arrest. Below 6 cm there is no arrest of dilation.'], missing: ['Reach 6 cm before any arrest diagnosis.', ...(x.ruptured ? [] : ['Rupture the membranes when it is safe.']), ...(x.oxytocin ? [] : ['Start oxytocin, or rest and pain relief if mother and baby are well.'])], next: 'Oxytocin, amniotomy, or rest with analgesia. No cesarean for slow progress alone.' };
    return { ...base, call: e.length < 2 ? 'early' : 'latent', tone: 'info', title: 'Latent phase', why: [`${last.d} cm is below 6 cm, where 95% limits run to many hours${limit95 ? ` (up to ${limit95} h for this centimeter)` : ''}.`], missing: ['Reach 6 cm before the arrest clock can start.'], next: 'Support, food and drink as allowed, movement, pain relief. Admission can wait if mother and baby are well.' };
  }
  if (e.length < 2) return { ...base, call: 'early', tone: 'info', title: 'Active phase, one exam only', why: ['One exam gives a position, not a speed.'], missing: ['A second exam, usually 2 to 4 hours later.'], next: 'Re-examine in 2 to 4 hours, or sooner if something changes.' };
  const need = x.mvu > 200 ? 4 : 6;
  const missing: string[] = [];
  if (!x.ruptured) missing.push('Ruptured membranes.');
  if (x.mvu <= 200 && !x.oxytocin) missing.push('Oxytocin: contractions are not adequate and nothing has been done about them.');
  if (still < need) missing.push(`${r1(need - still)} more hours without change (rule: ${need} h ${x.mvu > 200 ? 'with adequate contractions' : 'of oxytocin when contractions stay inadequate'}).`);
  if (still > 0 && missing.length === 0) return { ...base, call: 'arrest', tone: 'stop', title: `Arrest of dilation at ${last.d} cm`, why: [`No change for ${still} h, 6 cm or more, membranes ruptured, ${x.mvu > 200 ? 'more than 200 Montevideo units' : 'inadequate contractions despite oxytocin'}.`, 'The definition is a conditional recommendation on low-quality evidence: many patients still deliver vaginally if oxytocin goes on, so talk it through.'], missing: [], next: 'Cesarean is indicated for mother and baby once arrest is diagnosed. If both are well and the patient wishes, a short further trial can be discussed.' };
  if (still >= 2) return { ...base, call: 'stalled', tone: 'warn', title: `No change for ${still} h: not arrest yet`, why: [limit95 && still > limit95 ? `Longer than the 95th centile for this centimeter (${limit95} h).` : 'Still inside the arrest limits.', who && still >= who ? `The WHO Labour Care Guide asks for review at ${who} h.` : 'Slow is a reason to act, not a reason to operate.'], missing, next: 'Find the cause: contractions, position, size, pelvis. Rupture membranes, start or raise oxytocin, consider a pressure catheter.' };
  let ref = e[0];
  for (let i = e.length - 2; i >= 0; i--) { ref = e[i]; if (last.t - e[i].t >= 2) break; }
  const dt = last.t - ref.t; const rate = dt > 0 ? (last.d - Math.max(ref.d, 0)) / dt : 0;
  if (dt >= 2 && ref.d >= 6 && rate < 0.5) return { ...base, call: 'slow', tone: 'warn', title: `Protracted active phase: ${r1(rate * 2)} cm in 2 h`, why: ['Less than 1 cm in 2 hours from 6 cm on.', 'Slow but steady change is not arrest. About half of these patients still deliver vaginally with augmentation.'], missing: ['No cesarean rule is met while the cervix still changes.'], next: 'Amniotomy and oxytocin. Recheck position.' };
  return { ...base, call: 'normal', tone: 'ok', title: 'Normal progress', why: [limit95 ? `At ${cm} cm, 95% gain the next centimeter within ${limit95} h.` : 'Progress is inside the usual range.'], missing: ['Nothing to fix.'], next: 'Carry on. Next exam in 2 to 4 hours or when something changes.' };
}

/* ───────────── second stage ───────────── */

export interface SecondIn { nullip: boolean; push: number; station: number; deg: number; descending: boolean; fhrBad: boolean }
export interface SecondOut { limit: number; over: boolean; pct: number; tone: 'ok' | 'warn' | 'stop'; title: string; steps: string[] }
export function readSecond(x: SecondIn): SecondOut {
  const limit = x.nullip ? 3 : 2; const over = x.push > limit; const pct = Math.min(100, Math.round((x.push / (limit + 1)) * 100));
  const mal = toOA(x.deg) >= 90; const reach = x.station >= 2;
  const o = { limit, over, pct };
  if (x.fhrBad) return reach
    ? { ...o, tone: 'stop', title: 'Deliver now, from below if the prerequisites are met', steps: ['Resuscitate: side position, stop oxytocin, push with every second or third contraction.', 'Head at +2 or lower: vacuum or forceps by a skilled operator, neonatal team in the room.', 'If any prerequisite is missing or the first pulls bring no descent, cesarean at once.'] }
    : { ...o, tone: 'stop', title: 'Deliver now: cesarean', steps: ['Resuscitate while the room is prepared.', `The head is at ${x.station > 0 ? '+' : ''}${x.station}: above +2, no instrument.`] };
  if (over) return reach
    ? { ...o, tone: 'warn', title: 'Prolonged second stage: assess for operative vaginal birth first', steps: [`More than ${limit} hours of pushing.`, ...(mal ? ['Occiput is not anterior: try manual rotation, then decide on the instrument.'] : []), 'Head at +2 or lower: vacuum or forceps if the operator is skilled and the patient agrees.', 'Otherwise cesarean. If she is close and both are well, more pushing time can be agreed.'] }
    : { ...o, tone: 'stop', title: 'Prolonged second stage, head above +2: cesarean', steps: [`More than ${limit} hours of pushing with the head at ${x.station > 0 ? '+' : ''}${x.station}.`, ...(mal ? ['Try manual rotation only if descent looks possible and mother and baby are well.'] : []), 'Expect a deep head: plan the disimpaction and an experienced surgeon.'] };
  if (!x.descending && x.push >= 1) return { ...o, tone: 'warn', title: 'No descent: act before the time limit', steps: ['Lack of descent or rotation while pushing can show arrest early.', mal ? 'Occiput is not anterior: empty the bladder and try manual rotation.' : 'Check contractions, coaching, bladder and maternal position.', 'Add oxytocin if contractions have spaced out.', `Review again at ${limit} hours at the latest.`] };
  return { ...o, tone: 'ok', title: 'Continue pushing', steps: [`${r1(limit - x.push)} h left before the second stage counts as prolonged.`, mal ? 'Occiput is not anterior yet. Many rotate with pushing; manual rotation is an option.' : 'Occiput anterior: the smallest diameter leads.', 'Warm compress to the perineum lowers the risk of a sphincter tear.'] };
}

/* ───────────── Bishop ───────────── */

export interface BishopIn { dil: number; eff: number; sta: number; con: 0 | 1 | 2; pos: 0 | 1 | 2 }
export function bishop({ dil, eff, sta, con, pos }: BishopIn) {
  const d = dil < 1 ? 0 : dil < 3 ? 1 : dil < 5 ? 2 : 3;
  const e = eff < 40 ? 0 : eff < 60 ? 1 : eff < 80 ? 2 : 3;
  const s = sta <= -3 ? 0 : sta === -2 ? 1 : sta <= 0 ? 2 : 3;
  const simple = d + e + s; const total = simple + con + pos;
  return { d, e, s, con, pos, simple, total, band: total <= 5 ? 'unfavorable' as const : total > 8 ? 'favorable' as const : 'middle' as const };
}

export interface PlanIn { bishop: number; nullip: boolean; scar: 'none' | 'transverse' | 'classical'; ruptured: boolean; contractions: number; outpatient: boolean }
export interface PlanStep { at: string; what: string; why: string }
export interface Plan { tone: 'ok' | 'warn' | 'stop'; title: string; steps: PlanStep[]; no: string[] }
export function inductionPlan(x: PlanIn): Plan {
  const no: string[] = [];
  if (x.scar === 'classical') return { tone: 'stop', title: 'No induction: planned cesarean', steps: [{ at: 'Now', what: 'Set the cesarean date', why: 'A classical or T-shaped scar ruptures in 4 to 9% of labors.' }], no: ['Any induction agent', 'Trial of labor'] };
  if (x.scar === 'transverse') no.push('Misoprostol and dinoprostone: rupture risk after a cesarean');
  no.push('Buccal or sublingual misoprostol: more tachysystole');
  if (x.contractions > 3) no.push('Any prostaglandin while there are more than 3 contractions in 10 minutes');
  const steps: PlanStep[] = [];
  const noPg = x.scar === 'transverse' || x.contractions > 3;
  if (x.bishop <= 5) {
    if (x.ruptured) {
      steps.push(noPg ? { at: '0 h', what: 'Oxytocin, low dose', why: x.scar === 'transverse' ? 'Membranes are open and a scar rules out prostaglandins.' : 'She is already contracting.' }
        : { at: '0 h', what: 'Oral misoprostol 25 mcg every 2 h, or oxytocin', why: 'Fewer hands inside after rupture. A balloon is used with caution once membranes are open.' });
    } else if (noPg) {
      steps.push({ at: '0 h', what: 'Single balloon, 30 mL or more', why: x.scar === 'transverse' ? 'Mechanical ripening is the choice with a low transverse scar.' : 'A balloon does not add contractions the way a prostaglandin does.' });
      steps.push({ at: '0 to 12 h', what: 'Add low-dose oxytocin if it is safe to do so', why: 'Balloon plus oxytocin: median 14.5 h to birth against 17.7 h with the balloon alone.' });
    } else if (x.outpatient) {
      steps.push({ at: '0 h', what: 'Balloon placed, tracing checked, then home', why: 'Safe in low-risk patients with a clear plan for when to return.' });
      steps.push({ at: 'By 12 h', what: 'Back for removal and oxytocin or amniotomy', why: 'Return sooner for bleeding, rupture of membranes, fever, strong contractions or less movement.' });
    } else {
      steps.push({ at: '0 h', what: 'Balloon plus misoprostol 25 mcg (vaginal every 3 to 6 h, or oral every 2 h)', why: 'The fastest pair in the four-arm trial: median 13.1 h to birth.' });
    }
    if (!x.ruptured && !(x.outpatient && !noPg)) steps.push({ at: 'By 12 h', what: 'Balloon out, score the cervix again', why: 'Remove it if it has not fallen out by 12 hours.' });
  } else {
    steps.push({ at: '0 h', what: 'No ripening needed: oxytocin', why: x.bishop > 8 ? 'A score over 8 predicts vaginal birth as well as spontaneous labor does.' : 'Score 6 to 8 sits between: oxytocin, with amniotomy when the head is applied.' });
  }
  if (!x.ruptured) steps.push({ at: 'When the head is applied', what: 'Amniotomy', why: 'It starts the clock for a failed induction. A high head risks cord prolapse.' });
  steps.push({ at: 'From then on', what: 'Oxytocin 2 mU/min, up by 1 to 2 every 15 to 40 min (or 6 by 6)', why: 'Aim at more than 200 Montevideo units with 5 or fewer contractions in 10 minutes.' });
  steps.push({ at: '12 to 18 h after rupture, on oxytocin', what: 'Still below 6 cm: failed induction', why: 'Before that, wait. 96% of 10,000 first-time mothers were in active labor by 15 hours.' });
  return { tone: no.length > 1 ? 'warn' : 'ok', title: x.bishop <= 5 ? 'Ripen first' : 'Cervix ready', steps, no };
}

/* ───────────── VBAC ───────────── */

export interface VbacIn { age: number; kg: number; cm: number; arrest: boolean; prior: 'none' | 'before' | 'vbac'; htn: boolean }
/** Grobman 2021, without race or ethnicity. Percent chance of vaginal birth. */
export function vbacChance(x: VbacIn) {
  const w = -5.952 - 0.023 * x.age - 0.024 * x.kg + 0.056 * x.cm - (x.arrest ? 0.597 : 0) + (x.prior === 'before' ? 0.868 : x.prior === 'vbac' ? 1.869 : 0) - (x.htn ? 0.966 : 0);
  return r1((Math.exp(w) / (1 + Math.exp(w))) * 100);
}
export type Scar = 'transverse' | 'vertical' | 'classical';
export interface RuptureIn { scar: Scar; onset: 'spont' | 'balloon' | 'oxytocin' | 'pge2' ; short: boolean; two: boolean }
export interface RuptureOut { lo: number; hi: number; point: number; from: string; flags: string[]; tone: 'ok' | 'warn' | 'stop' }
export function ruptureRisk(x: RuptureIn): RuptureOut {
  const flags: string[] = [];
  if (x.two) flags.push('Two or more prior cesareans: 0.9% against 0.7% in the MFMU cohort (not a significant difference), with more hysterectomy (0.6 against 0.2%).');
  if (x.short) flags.push('Under 18 months between births: 4.8% ruptured in one cohort (odds ratio 3.0).');
  if (x.scar === 'classical') return { lo: 4, hi: 9, point: 6.5, from: 'Classical or T scar, published range', flags, tone: 'stop' };
  if (x.scar === 'vertical') return { lo: 1, hi: 7, point: 4, from: 'Low vertical scar, published range (middle shown)', flags, tone: 'warn' };
  const m = { spont: [0.5, 0.7, 0.7, 'All trials of labor with a low transverse scar'], balloon: [0.8, 0.8, 0.8, 'Mechanical ripening'], oxytocin: [0.9, 1.5, 1.1, 'Oxytocin induction (95% interval)'], pge2: [1.1, 3.5, 2, 'Prostaglandin E2 induction (95% interval)'] } as const;
  const [lo, hi, point, from] = m[x.onset];
  return { lo, hi, point, from, flags, tone: x.onset === 'pge2' ? 'stop' : x.short || x.onset === 'oxytocin' ? 'warn' : 'ok' };
}
export const oneIn = (pct: number) => (pct > 0 ? Math.round(100 / pct) : 0);

/* ───────────── breech and version ───────────── */

/** Per 100 attempts: heads down after version, and emergency cesareans within 24 hours. */
export function versionPer(n: number, nullip: boolean) { const p = nullip ? 0.4 : 0.6; return { success: Math.round(n * p), breech: n - Math.round(n * p), emergency: r1(n * 0.005) }; }

/* ───────────── operative vaginal birth ───────────── */

export interface OvdIn { station: number; dil: number; ruptured: boolean; known: boolean; bladder: boolean; weeks: number; bleeding: boolean; consent: boolean; backup: boolean; anesthesia: boolean }
export function ovdCheck(x: OvdIn): { tone: 'ok' | 'warn' | 'stop'; title: string; fails: string[]; vacuum: boolean } {
  const hard: string[] = []; const fix: string[] = [];
  if (x.station < 2) hard.push(`Head at ${x.station > 0 ? '+' : ''}${x.station}: needs +2 or lower.`);
  if (x.dil < 10) hard.push(`Cervix ${x.dil} cm: must be fully dilated.`);
  if (x.bleeding) hard.push('Suspected fetal bleeding disorder: both instruments are contraindicated.');
  if (!x.ruptured) fix.push('Rupture the membranes.');
  if (!x.known) fix.push('Find the position: feel for the sutures or use ultrasound.');
  if (!x.bladder) fix.push('Empty the bladder.');
  if (!x.anesthesia) fix.push('Give adequate pain relief.');
  if (!x.consent) fix.push('Explain, and get consent.');
  if (!x.backup) fix.push('Have the operating room and the neonatal team ready.');
  const vacuum = x.weeks >= 34;
  if (hard.length) return { tone: 'stop', title: x.bleeding || x.dil >= 10 ? 'No instrument: cesarean if birth is needed now' : 'Not yet: no instrument', fails: [...hard, ...fix], vacuum };
  if (fix.length) return { tone: 'warn', title: 'Not yet: fix these first', fails: fix, vacuum };
  return { tone: 'ok', title: vacuum ? 'Prerequisites met: vacuum or forceps' : 'Prerequisites met: forceps only (under 34 weeks)', fails: [], vacuum };
}
export function stopRule(pulls: number, pops: number, min: number): { stop: boolean; title: string } {
  if (pops >= 3) return { stop: true, title: 'Stop: third cup detachment' };
  if (min >= 15) return { stop: true, title: 'Stop: 15 minutes' };
  if (pulls >= 4) return { stop: true, title: 'Stop and reassess: 4 pulls and birth is not imminent' };
  return { stop: false, title: pulls === 0 ? 'Ready for the first pull' : 'Go on only if each pull brings descent' };
}

/* ───────────── shoulder dystocia drill ───────────── */

export type Act = 'call' | 'mcroberts' | 'suprapubic' | 'posterior' | 'rubin' | 'woods' | 'gaskin' | 'episiotomy' | 'pull' | 'fundal' | 'zavanelli';
export interface ActInfo { id: Act; name: string; sec: number; free: number; good: boolean; does: string }
export const ACTS: ActInfo[] = [
  { id: 'call', name: 'Say it, call for help, start the clock', sec: 5, free: 0, good: true, does: 'Everyone knows. A named person calls out the time every 30 seconds.' },
  { id: 'mcroberts', name: 'McRoberts', sec: 30, free: 40, good: true, does: 'Thighs flexed hard onto the abdomen: the lumbar curve flattens and the symphysis slides up over the shoulder.' },
  { id: 'suprapubic', name: 'Suprapubic pressure', sec: 30, free: 25, good: true, does: 'Pressure from behind the anterior shoulder narrows it and pushes it off the midline.' },
  { id: 'posterior', name: 'Deliver the posterior arm', sec: 45, free: 45, good: true, does: 'The arm sweeps across the chest: the shoulder width is replaced by a smaller diameter.' },
  { id: 'rubin', name: 'Rubin II', sec: 30, free: 25, good: true, does: 'Two fingers behind the anterior shoulder turn it about 30 degrees toward the face.' },
  { id: 'woods', name: 'Woods screw', sec: 30, free: 25, good: true, does: 'Pressure on the front of the posterior shoulder turns the trunk up to 180 degrees.' },
  { id: 'gaskin', name: 'Hands and knees (Gaskin)', sec: 40, free: 35, good: true, does: 'Gravity and movement of the pelvis free the posterior shoulder. Needs a patient who can move.' },
  { id: 'episiotomy', name: 'Episiotomy', sec: 20, free: 0, good: true, does: 'Makes room for a hand. It does not free bone from bone.' },
  { id: 'pull', name: 'Pull harder on the head', sec: 20, free: 0, good: false, does: 'Traction stretches the brachial plexus and leaves the shoulder where it is.' },
  { id: 'fundal', name: 'Fundal pressure', sec: 20, free: 0, good: false, does: 'Drives the shoulder harder onto the symphysis and can rupture the uterus.' },
  { id: 'zavanelli', name: 'Zavanelli and cesarean', sec: 120, free: 100, good: true, does: 'The head goes back in and the baby is born by cesarean. Last resort.' },
];
export const ACT = Object.fromEntries(ACTS.map((a) => [a.id, a])) as Record<Act, ActInfo>;
export interface Drill { sec: number; free: number; need: number; log: { id: Act; at: number }[]; done: boolean }
export const drillStart = (need: number): Drill => ({ sec: 0, free: 0, need, log: [], done: false });
export function drillStep(s: Drill, id: Act): Drill {
  if (s.done) return s;
  const a = ACT[id]; const n = s.log.filter((l) => l.id === id).length;
  let gain = n === 0 ? a.free : a.free * 0.3;
  if (id === 'suprapubic' && !s.log.some((l) => l.id === 'mcroberts')) gain *= 0.5;
  const free = Math.min(s.need, s.free + gain);
  return { ...s, free, sec: s.sec + a.sec, log: [...s.log, { id, at: s.sec }], done: free >= s.need || id === 'zavanelli' };
}
export const HBDI = (sec: number) => (sec < 300 ? { ph: 0.5, hie: 0.5, long: false } : { ph: 5.9, hie: 23.5, long: true });
export function drillDebrief(s: Drill): { ok: boolean; text: string }[] {
  const has = (a: Act) => s.log.some((l) => l.id === a); const at = (a: Act) => s.log.findIndex((l) => l.id === a);
  const out: { ok: boolean; text: string }[] = [];
  out.push(at('call') === 0 ? { ok: true, text: 'Named the emergency first.' } : { ok: false, text: has('call') ? 'Help was called late. Say it aloud before the first maneuver.' : 'Nobody was told. Say "shoulder dystocia" and call for help.' });
  const firstReal = s.log.find((l) => ACT[l.id].free > 0);
  out.push(firstReal?.id === 'mcroberts' ? { ok: true, text: 'McRoberts came first: fast, simple, and enough alone in up to 42%.' } : { ok: false, text: 'Start with McRoberts. It needs no hand inside.' });
  if (has('pull')) out.push({ ok: false, text: 'Extra traction injures the brachial plexus. Only gentle, axial traction to test each maneuver.' });
  if (has('fundal')) out.push({ ok: false, text: 'Never fundal pressure.' });
  if (has('posterior') && at('posterior') <= 4) out.push({ ok: true, text: 'Went early to the posterior arm. McRoberts, suprapubic pressure and posterior arm together freed 95% within 4 minutes.' });
  if (at('zavanelli') >= 0 && !(has('posterior') && (has('rubin') || has('woods')))) out.push({ ok: false, text: 'Zavanelli before the posterior arm and rotation were tried.' });
  out.push(s.sec < 300 ? { ok: true, text: 'Body born in under 5 minutes, where severe acidosis and brain injury were each 0.5% in a series of 200.' } : { ok: false, text: 'Five minutes or more: brain injury in 23.5% in a series of 200. Cord gases, cooling assessment and neonatal team now.' });
  return out;
}

/* ───────────── tears ───────────── */

export interface TearIn { skin: boolean; muscle: boolean; eas: 0 | 1 | 2; ias: boolean; mucosa: boolean }
export type Grade = 'none' | '1' | '2' | '3a' | '3b' | '3c' | '4' | 'buttonhole';
export function tearGrade(t: TearIn): Grade {
  if (t.mucosa && (t.eas > 0 || t.ias)) return '4';
  if (t.mucosa) return 'buttonhole';
  if (t.ias) return '3c';
  if (t.eas === 2) return '3b';
  if (t.eas === 1) return '3a';
  if (t.muscle) return '2';
  return t.skin ? '1' : 'none';
}

export const TESTS: SelfTest[] = [
  ['MVU: 5 peaks 55 50 45 65 50 over 10', montevideo([55, 50, 45, 65, 50], 10), 215, 0],
  ['MVU ignores a peak below tone', montevideo([60, 5], 10), 50, 0],
  ['Bishop 3 cm, 70%, -1, soft, anterior', bishop({ dil: 3, eff: 70, sta: -1, con: 2, pos: 2 }).total, 10, 0],
  ['Bishop closed, 20%, -3, firm, posterior', bishop({ dil: 0, eff: 20, sta: -3, con: 0, pos: 0 }).total, 0, 0],
  ['Zhang median 4 to 10 cm, first labor', medianHours('0', 4, 10), 4.2, 0.001],
  ['Zhang 95th at 6 cm, first labor', ZHANG[0][6][1], 2.2, 0],
  ['Zhang median 6 to 10 cm, second labor', medianHours('1', 6, 10), 1.5, 0.001],
  ['VBAC 30 y, 70 kg, 165 cm, no other factor', vbacChance({ age: 30, kg: 70, cm: 165, arrest: false, prior: 'none', htn: false }), 71.5, 0.05],
  ['VBAC same with prior VBAC', vbacChance({ age: 30, kg: 70, cm: 165, arrest: false, prior: 'vbac', htn: false }), 94.2, 0.05],
  ['Rupture 0.7% is 1 in', oneIn(0.7), 143, 0],
  ['Landon 124 of 17898, percent', (124 / 17898) * 100, 0.69, 0.005],
  ['Version, 200 first pregnancies', versionPer(200, true).success, 80, 0],
  ['Version emergencies per 200', versionPer(200, false).emergency, 1, 0],
  ['Hours still at 7 cm', hoursStill([{ t: 0, d: 5 }, { t: 3, d: 7 }, { t: 5, d: 7 }, { t: 7.5, d: 7 }]), 4.5, 0],
  ['Arrest is not called at 5 cm', readLabor({ parity: '0', ruptured: true, oxytocin: true, mvu: 240, exams: [{ t: 0, d: 5 }, { t: 8, d: 5 }] }).call === 'arrest' ? 1 : 0, 0, 0],
  ['Arrest at 7 cm, 4 h, 240 MVU', readLabor({ parity: '0', ruptured: true, oxytocin: true, mvu: 240, exams: [{ t: 0, d: 7 }, { t: 4, d: 7 }] }).call === 'arrest' ? 1 : 0, 1, 0],
  ['Rotation from ROP to OA', toOA(225), 135, 0],
  ['Dystocia freed by McRoberts then pressure', drillStep(drillStep(drillStart(65), 'mcroberts'), 'suprapubic').done ? 1 : 0, 1, 0],
  ['Tear: internal sphincter, lining whole, is 3c', tearGrade({ skin: true, muscle: true, eas: 2, ias: true, mucosa: false }) === '3c' ? 1 : 0, 1, 0],
];
