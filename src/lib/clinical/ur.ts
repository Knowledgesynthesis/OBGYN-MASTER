import type { SelfTest } from './types';

/* Pelvic floor, gynecologic surgery and well-woman care. Sources: obgyn-work/verified-ur.md. */
export const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo);

/* ───────────── POP-Q */
export interface PopQ { Aa: number; Ba: number; C: number; D: number; Ap: number; Bp: number; gh: number; pb: number; tvl: number; cervix: boolean }
export type Compartment = 'anterior' | 'apical' | 'posterior';
const half = (v: number) => Math.round(v * 2) / 2;
/** Forces every value into its allowed range; Ba and Bp can never sit above Aa and Ap. */
export function tidyPopq(p: PopQ): PopQ {
  const tvl = half(clamp(p.tvl, 6, 12));
  const Aa = half(clamp(p.Aa, -3, 3));
  const Ap = half(clamp(p.Ap, -3, 3));
  const C = half(clamp(p.C, -tvl, tvl));
  return {
    ...p, tvl, Aa, Ap, C,
    Ba: half(clamp(Math.max(p.Ba, Aa), -3, tvl)), Bp: half(clamp(Math.max(p.Bp, Ap), -3, tvl)),
    D: half(clamp(Math.min(p.D, C), -tvl, tvl)), gh: half(clamp(p.gh, 1, 9)), pb: half(clamp(p.pb, 1, 6)),
  };
}
export function popqRead(p: PopQ) {
  const lead = Math.max(p.Aa, p.Ba, p.Ap, p.Bp, p.C, p.cervix ? p.D : -p.tvl);
  const tops: { k: Compartment; v: number }[] = [
    { k: 'anterior', v: Math.max(p.Aa, p.Ba) }, { k: 'apical', v: p.C }, { k: 'posterior', v: Math.max(p.Ap, p.Bp) },
  ];
  const compartments = tops.filter((t) => t.v === lead).map((t) => t.k);
  const walls = [p.Aa, p.Ba, p.Ap, p.Bp].every((v) => v === -3);
  const apexHigh = p.C <= -(p.tvl - 2) || (p.cervix && p.D <= -(p.tvl - 2));
  let stage: 0 | 1 | 2 | 3 | 4;
  let why: string;
  if (walls && apexHigh) { stage = 0; why = `Aa, Ba, Ap and Bp are all -3 and the apex is within 2 cm of the full length (${p.tvl} cm).`; }
  else if (lead < -1) { stage = 1; why = `The leading edge is ${Math.abs(lead)} cm inside the hymen, which is more than 1 cm above it.`; }
  else if (lead <= 1) { stage = 2; why = `The leading edge is at ${sign(lead)} cm, within 1 cm of the hymen on either side.`; }
  else if (lead < p.tvl - 2) { stage = 3; why = `The leading edge is ${lead} cm outside the hymen: beyond +1 but short of tvl minus 2 (${p.tvl - 2} cm).`; }
  else { stage = 4; why = `The leading edge is ${lead} cm outside, at least tvl minus 2 (${p.tvl - 2} cm): complete eversion.`; }
  return { lead, compartments, stage, why };
}
export const sign = (v: number) => (v > 0 ? `+${v}` : String(v));

/* ───────────── Bladder simulator (illustrative model) */
export interface BladderIn { rest: number; transfer: number; cough: number; overact: number; contract: number; resist: number }
export interface BladderPt { v: number; abd: number; det: number; ure: number; closure: number }
const bump = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));
const COUGHS = [120, 230, 340];
const WAVES = [180, 290, 385];
export const CAPACITY = 450;
export function simBladder(i: BladderIn) {
  const pts: BladderPt[] = [];
  const leaks: { v: number; cause: 'cough' | 'detrusor' }[] = [];
  for (let v = 0; v <= CAPACITY; v += 2) {
    const c = i.cough * COUGHS.reduce((s, k) => s + bump(v, k, 4), 0);
    const w = i.overact * WAVES.reduce((s, k) => s + bump(v, k, 14), 0);
    const det = v * 0.012 + w;
    const abd = 8 + c;
    const ure = 8 + i.rest + i.transfer * c - 0.5 * w;
    const closure = ure - abd - det;
    pts.push({ v, abd, det, ure, closure });
    if (closure <= 0) {
      const cause = c > w ? 'cough' : 'detrusor';
      const last = leaks[leaks.length - 1];
      if (!last || last.cause !== cause || v - last.v > 30) leaks.push({ v, cause });
    }
  }
  const emptied = clamp((i.contract - i.resist) / 20, 0, 1);
  const residual = Math.round(CAPACITY * (1 - emptied));
  return { pts, leaks, residual, emptied };
}
export type BladderDx = 'dry' | 'stress' | 'urge' | 'mixed' | 'urgency' | 'obstructed' | 'underactive';
export function bladderDx(i: BladderIn): BladderDx {
  const s = simBladder(i);
  if (s.residual >= 150) return i.contract > 20 ? 'obstructed' : 'underactive';
  const co = s.leaks.some((l) => l.cause === 'cough');
  const de = s.leaks.some((l) => l.cause === 'detrusor');
  if (co && de) return 'mixed';
  if (co) return 'stress';
  if (de) return 'urge';
  return i.overact >= 15 ? 'urgency' : 'dry';
}

/* ───────────── Bladder diary */
export interface Void { day: number; t: number; vol: number; urge: 0 | 1 | 2 | 3; leak: '' | 'cough' | 'urge'; night: boolean; first: boolean }
export type Profile = 'usual' | 'urge' | 'stress' | 'mixed' | 'polyuria' | 'nocturnal';
interface Spec { day: number; vol: number; night: number; nightVol: number; firstVol: number; urge: number; urgeLeaks: number; coughLeaks: number }
const SPEC: Record<Profile, Spec> = {
  usual: { day: 6, vol: 270, night: 0, nightVol: 0, firstVol: 380, urge: 1, urgeLeaks: 0, coughLeaks: 0 },
  urge: { day: 10, vol: 120, night: 2, nightVol: 120, firstVol: 170, urge: 3, urgeLeaks: 2, coughLeaks: 0 },
  stress: { day: 6, vol: 260, night: 0, nightVol: 0, firstVol: 370, urge: 1, urgeLeaks: 0, coughLeaks: 2 },
  mixed: { day: 9, vol: 140, night: 1, nightVol: 140, firstVol: 200, urge: 3, urgeLeaks: 1, coughLeaks: 2 },
  polyuria: { day: 9, vol: 360, night: 1, nightVol: 340, firstVol: 420, urge: 1, urgeLeaks: 0, coughLeaks: 0 },
  nocturnal: { day: 5, vol: 200, night: 3, nightVol: 270, firstVol: 300, urge: 1, urgeLeaks: 0, coughLeaks: 0 },
};
function rng(seed: number) {
  let a = (seed >>> 0) + 1;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Three days, wake 07:00, bed 23:00. The first morning void counts as night urine. */
export function makeDiary(profile: Profile, seed: number): Void[] {
  const s = SPEC[profile];
  const r = rng(seed * 97 + profile.length * 13);
  const out: Void[] = [];
  const v10 = (m: number) => Math.max(40, Math.round((m * (0.85 + 0.3 * r())) / 10) * 10);
  for (let d = 1; d <= 3; d++) {
    out.push({ day: d, t: 7, vol: v10(s.firstVol), urge: 2, leak: '', night: true, first: true });
    const step = 15 / s.day;
    for (let k = 0; k < s.day; k++) {
      const t = 7 + step * (k + 0.65 + 0.3 * r());
      const leak = k >= 1 && k <= s.coughLeaks ? 'cough' : k > s.coughLeaks && k <= s.coughLeaks + s.urgeLeaks ? 'urge' : '';
      out.push({ day: d, t, vol: v10(s.vol), urge: leak === 'cough' ? 0 : (s.urge as 0 | 1 | 2 | 3), leak, night: false, first: false });
    }
    for (let k = 0; k < s.night; k++) out.push({ day: d, t: 23 + (8 / (s.night + 1)) * (k + 0.8 + 0.3 * r()), vol: v10(s.nightVol), urge: s.urge as 0 | 1 | 2 | 3, leak: '', night: true, first: false });
  }
  return out;
}
export function readDiary(d: Void[], kg: number) {
  const days = Math.max(1, new Set(d.map((e) => e.day)).size);
  const total = d.reduce((s, e) => s + e.vol, 0);
  const night = d.filter((e) => e.night).reduce((s, e) => s + e.vol, 0);
  const daily = total / days;
  const npi = total > 0 ? night / total : 0;
  const voids = d.length / days;
  const nocturia = d.filter((e) => e.night && !e.first).length / days;
  const mvv = d.reduce((m, e) => Math.max(m, e.vol), 0);
  const urgeLeaks = d.filter((e) => e.leak === 'urge').length;
  const coughLeaks = d.filter((e) => e.leak === 'cough').length;
  const strong = d.filter((e) => e.urge === 3).length;
  const limit = Math.min(3000, 40 * clamp(kg, 30, 200));
  const dx: Profile = daily >= limit ? 'polyuria'
    : urgeLeaks && coughLeaks ? 'mixed' : urgeLeaks || strong >= days ? 'urge' : coughLeaks ? 'stress'
      : npi >= 0.33 && nocturia >= 1 ? 'nocturnal' : 'usual';
  return { days, daily, npi, voids, nocturia, mvv, urgeLeaks, coughLeaks, limit, dx };
}

/* ───────────── Incontinence ladder */
export interface LadderIn { type: 'stress' | 'urge' | 'mixed' | 'retention' | 'fistula'; training: boolean; older: boolean; bpHigh: boolean; retain: boolean; drugFailed: boolean; meno: boolean }
export interface LadderStep { name: string; status: 'now' | 'next' | 'avoid'; why: string }
export function ladder(i: LadderIn): LadderStep[] {
  if (i.type === 'fistula') return [
    { name: 'Dye test and imaging of both ureters', status: 'now', why: 'Constant leak after surgery or birth is a hole until shown otherwise. Blue dye in the bladder that stains a vaginal swab points to the bladder; a clear wet swab points to the ureter.' },
    { name: 'Catheter drainage', status: 'now', why: 'A small early fistula may close on 2 to 8 weeks of drainage.' },
    { name: 'Surgical repair', status: 'next', why: 'For large, late or persistent holes.' },
    { name: 'Pelvic floor training, drugs or a sling', status: 'avoid', why: 'None of them closes a hole.' },
  ];
  if (i.type === 'retention') return [
    { name: 'Drain and measure', status: 'now', why: 'Measure the residual, then catheterize if it is large or painful.' },
    { name: 'Find the cause', status: 'now', why: 'Look for prolapse past the hymen, a tight sling, constipation, opioids, anticholinergics, diabetes or spinal disease.' },
    { name: 'Antimuscarinics and bladder toxin', status: 'avoid', why: 'Both weaken the detrusor. The toxin is contraindicated with a residual over 200 mL unless she already self-catheterizes.' },
    { name: 'Sling', status: 'avoid', why: 'It adds outlet resistance to a bladder that does not empty.' },
  ];
  const out: LadderStep[] = [];
  const stress = i.type !== 'urge';
  const urge = i.type !== 'stress';
  out.push(i.training
    ? { name: 'Pelvic floor training: continue', status: 'now', why: 'Gains fade when the exercises stop.' }
    : { name: 'Supervised pelvic floor training', status: 'now', why: '3 sets of 8 to 10 squeezes, 6 to 8 seconds each, 3 to 4 times a week for 15 to 20 weeks. Cure 29 to 59%; treat 3 women for one extra cure.' });
  out.push({ name: 'Weight, fluids, caffeine, constipation', status: 'now', why: 'Aim for 50 to 70 oz of fluid a day; treat what the diary shows.' });
  if (urge) {
    out.push({ name: 'Bladder training', status: 'now', why: 'Timed voids, then stretch the interval while squeezing through the urge.' });
    if (i.meno) out.push({ name: 'Vaginal estrogen', status: 'now', why: 'Eases urgency and dryness after menopause and lowers recurrent UTI.' });
    out.push({ name: 'Beta-3 agonist: vibegron 75 mg or mirabegron 25 to 50 mg daily', status: i.training ? 'now' : 'next', why: i.bpHigh ? 'Choose vibegron: mirabegron is not recommended at 180/110 mm Hg or above.' : 'No anticholinergic load. Mirabegron can raise blood pressure; both can cause retention.' });
    out.push({ name: 'Antimuscarinic (solifenacin 5 to 10 mg, tolterodine 2 to 4 mg daily)', status: i.older || i.retain ? 'avoid' : 'next', why: i.retain ? 'A raised residual can become retention.' : i.older ? 'Over 3 years of daily use was linked to dementia (odds ratio 1.65, observational). Use a beta-3 agonist.' : 'Dry mouth and constipation; name the possible dementia link before starting.' });
    out.push({ name: 'Bladder toxin 100 units, tibial or sacral stimulation', status: i.retain ? 'avoid' : i.drugFailed ? 'now' : 'next', why: i.retain ? 'The toxin needs a residual of 200 mL or less. Stimulation remains possible.' : 'The 2024 guideline lets her choose these without failing drugs first. Toxin: catheter for retention 6.5%, UTI 18%.' });
  }
  if (stress) {
    out.push({ name: 'Continence pessary or insert', status: 'next', why: 'Works while it is in. Useful for sport or before more children.' });
    out.push({ name: 'Midurethral sling', status: i.retain ? 'avoid' : i.training ? 'now' : 'next', why: i.retain ? 'Explain the raised residual first.' : 'Objective cure at one year 80.8% retropubic, 77.7% transobturator. Alternatives: bulking injection, own-fascia sling, colposuspension.' });
    out.push({ name: 'Drugs for stress leakage', status: 'avoid', why: 'No drug is FDA approved for it.' });
  }
  return out;
}

/* ───────────── Hysteroscopy fluid */
export type Medium = 'saline' | 'glycine';
export function fluidCall(medium: Medium, inML: number, outML: number, frail: boolean, na0: number) {
  const deficit = Math.max(0, Math.round(inML - outML));
  const stop = medium === 'glycine' ? (frail ? 750 : 1000) : (frail ? 1500 : 2500);
  const warn = medium === 'glycine' ? (frail ? 500 : 750) : (frail ? 1000 : 1500);
  const na = medium === 'glycine' ? Math.round((na0 - deficit / 100) * 10) / 10 : na0;
  const state: 'go' | 'warn' | 'stop' = deficit >= stop ? 'stop' : deficit >= warn ? 'warn' : 'go';
  return { deficit, stop, warn, na, state };
}

/* ───────────── Caprini and antibiotic */
export interface CapIn { age: number; bmi: number; op: Op; cancer: boolean; vte: boolean; family: boolean; clotting: boolean; estrogen: boolean; bed: boolean }
export type Op = 'hyst' | 'myomectomy' | 'pop' | 'lap' | 'hysteroscopy' | 'evacuation' | 'cancer';
export const OPS: { k: Op; l: string; points: 1 | 2; abx: 'cefazolin' | 'doxy' | 'none'; note: string }[] = [
  { k: 'hyst', l: 'Hysterectomy, any route', points: 2, abx: 'cefazolin', note: 'Vaginal and skin flora. Some centers add metronidazole 500 mg. Treat bacterial vaginosis before surgery.' },
  { k: 'myomectomy', l: 'Abdominal myomectomy', points: 2, abx: 'cefazolin', note: 'Clean operation with entry to the uterus.' },
  { k: 'pop', l: 'Prolapse repair or sling', points: 2, abx: 'cefazolin', note: 'Vaginal incision, sometimes with mesh.' },
  { k: 'lap', l: 'Laparoscopy, uterus and vagina not entered', points: 2, abx: 'none', note: 'Not routinely needed when neither uterus nor vagina is opened.' },
  { k: 'hysteroscopy', l: 'Hysteroscopy or ablation', points: 1, abx: 'none', note: 'Infection is rare; routine prophylaxis is not advised.' },
  { k: 'evacuation', l: 'Suction evacuation of the uterus', points: 1, abx: 'doxy', note: 'Prevents postprocedure infection.' },
  { k: 'cancer', l: 'Open cancer surgery', points: 2, abx: 'cefazolin', note: 'Add anaerobic cover if bowel may be opened.' },
];
export function caprini(i: CapIn) {
  const op = OPS.find((o) => o.k === i.op) ?? OPS[0];
  const items: { l: string; p: number }[] = [];
  if (i.age >= 75) items.push({ l: 'Age 75 or more', p: 3 });
  else if (i.age >= 61) items.push({ l: 'Age 61 to 74', p: 2 });
  else if (i.age >= 41) items.push({ l: 'Age 41 to 60', p: 1 });
  items.push({ l: op.points === 2 ? 'Operation over 45 minutes' : 'Minor operation', p: op.points });
  if (i.bmi > 25) items.push({ l: 'BMI over 25', p: 1 });
  if (i.cancer || i.op === 'cancer') items.push({ l: 'Cancer', p: 2 });
  if (i.vte) items.push({ l: 'Previous clot', p: 3 });
  if (i.family) items.push({ l: 'Family history of clots', p: 3 });
  if (i.clotting) items.push({ l: 'Inherited or acquired thrombophilia', p: 3 });
  if (i.estrogen) items.push({ l: 'Estrogen contraception or hormone therapy', p: 1 });
  if (i.bed) items.push({ l: 'In bed more than 72 hours', p: 2 });
  const total = items.reduce((s, x) => s + x.p, 0);
  const tier = total === 0 ? 0 : total <= 2 ? 1 : total <= 4 ? 2 : 3;
  const RISK = ['under 0.5%', 'about 1.5%', 'about 3%', 'about 6%'];
  const NAME = ['Very low', 'Low', 'Moderate', 'High'];
  const PLAN = ['Walk early. No device or drug.', 'Compression devices from the operating room until walking.', 'Heparin (low molecular weight or low dose) or compression devices.', 'Heparin and compression devices together.'];
  const extended = (i.cancer || i.op === 'cancer') && tier === 3 && op.points === 2;
  return { items, total, tier, risk: RISK[tier], name: NAME[tier], plan: PLAN[tier], extended };
}
export const cefazolinG = (kg: number) => (kg >= 120 ? 3 : 2);
/** Doses of cefazolin in the operating room: one before incision, one more for each full 4 hours, one for blood loss of 1.5 L. */
export const cefazolinDoses = (hours: number, ebl: number) => 1 + Math.floor(clamp(hours, 0, 12) / 4) + (ebl >= 1500 ? 1 : 0);

/* ───────────── Postoperative day */
export type Sign = 'fever' | 'flank' | 'distension' | 'wound' | 'watery' | 'calf' | 'bleed' | 'oliguria' | 'leg' | 'pain';
export const SIGNS: { k: Sign; l: string }[] = [
  { k: 'fever', l: 'Fever' }, { k: 'pain', l: 'Severe or rising pain' }, { k: 'distension', l: 'Distended, vomiting' }, { k: 'flank', l: 'Flank pain' }, { k: 'oliguria', l: 'Low urine output' },
  { k: 'watery', l: 'Watery vaginal leak' }, { k: 'wound', l: 'Red or draining wound' }, { k: 'calf', l: 'Calf swelling or breathless' }, { k: 'bleed', l: 'Pale, fast pulse or bleeding' }, { k: 'leg', l: 'Weak or numb leg' },
];
export interface Comp { k: string; name: string; from: number; to: number; w: Partial<Record<Sign, number>>; test: string; act: string }
export const COMPS: Comp[] = [
  { k: 'bleed', name: 'Bleeding from a pedicle or the cuff', from: 0, to: 2, w: { bleed: 5, distension: 2, oliguria: 2, pain: 2 }, test: 'Pulse, blood pressure, hemoglobin, bedside ultrasound for free fluid', act: 'Resuscitate and go back to the operating room if unstable. The first hemoglobin can look normal.' },
  { k: 'benign', name: 'Fever of the operation itself', from: 0, to: 2, w: { fever: 3 }, test: 'Bedside review only if she looks well', act: 'Cytokines from tissue injury; infection in under 10%. No reflex cultures or chest film.' },
  { k: 'nerve', name: 'Nerve injury from retractor or stirrup', from: 0, to: 4, w: { leg: 6 }, test: 'Map the numb patch and test knee, hip and ankle power', act: 'Weak knee extension: femoral. Foot drop: common peroneal. Weak adduction: obturator. Physiotherapy; image if a hematoma is possible.' },
  { k: 'bowel', name: 'Bowel injury with peritonitis', from: 1, to: 7, w: { fever: 2, distension: 3, pain: 4, bleed: 1 }, test: 'CT with contrast; call the surgeon early', act: 'Heat injury can declare itself days later. Pain after laparoscopy should shrink every day.' },
  { k: 'ureter', name: 'Ureter tied, kinked or burned', from: 1, to: 14, w: { flank: 5, oliguria: 2, fever: 1, watery: 2, distension: 1 }, test: 'Creatinine, renal ultrasound, then CT urogram', act: 'Stent or nephrostomy, then reimplantation. In one series 70% surfaced after discharge.' },
  { k: 'uti', name: 'Urinary tract infection', from: 3, to: 10, w: { fever: 3, flank: 2 }, test: 'Urinalysis and culture', act: 'The usual cause of fever around day 4 after a catheter. Treat by culture.' },
  { k: 'ssi', name: 'Wound infection', from: 4, to: 21, w: { fever: 2, wound: 5, pain: 1 }, test: 'Open and probe the wound; culture pus', act: 'Drain first, antibiotics if cellulitis spreads. Severe pain with gray skin is necrotizing until explored.' },
  { k: 'cuff', name: 'Pelvic abscess or cuff cellulitis', from: 4, to: 21, w: { fever: 3, pain: 2, distension: 1 }, test: 'Pelvic exam, then CT or ultrasound', act: 'Broad antibiotics; drain a collection.' },
  { k: 'vte', name: 'Deep vein thrombosis or pulmonary embolism', from: 1, to: 30, w: { calf: 6, bleed: 1 }, test: 'Compression ultrasound of the leg; CT angiogram if breathless', act: 'Anticoagulate once bleeding risk is weighed.' },
  { k: 'fistula', name: 'Vesicovaginal or ureterovaginal fistula', from: 5, to: 30, w: { watery: 6 }, test: 'Blue dye in the bladder with a vaginal swab, then CT urogram', act: 'Catheter drainage; repair if it does not close.' },
  { k: 'dehisce', name: 'Vaginal cuff opening', from: 5, to: 30, w: { watery: 3, bleed: 2, pain: 3 }, test: 'Speculum exam now', act: 'Bowel in the vagina: cover with wet gauze, knees up, nothing by mouth, operating room.' },
  { k: 'ileus', name: 'Ileus or small-bowel obstruction', from: 1, to: 14, w: { distension: 4, pain: 1 }, test: 'Electrolytes; CT if it lasts past day 3 or 4 or pain rises', act: 'Rest the bowel, correct potassium, cut opioids.' },
];
export function rankPostop(day: number, signs: Sign[]) {
  return COMPS.map((c) => {
    const fit = signs.reduce((s, k) => s + (c.w[k] ?? 0), 0);
    const gap = day < c.from ? c.from - day : day > c.to ? day - c.to : 0;
    return { c, score: fit > 0 ? Math.max(0.1, fit - Math.min(4, gap * 0.9)) : 0, inWindow: gap === 0 };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score);
}

/* ───────────── Well-woman planner */
export interface WellIn { age: number; cervix: boolean; hysteroHigh: boolean; lastCx: number; cxTest: 'pap' | 'hpv'; adequate: boolean; lastMam: number; lastColon: number; active: boolean; packs: number; bmi: number; boneRisk: boolean; hpvDone: boolean; pregPossible: boolean }
export interface WellItem { name: string; due: 'due' | 'later' | 'no'; why: string; src: string }
export const NEVER = 99;
export function planVisit(i: WellIn): WellItem[] {
  const o: WellItem[] = [];
  const add = (name: string, due: WellItem['due'], why: string, src: string) => o.push({ name, due, why, src });
  const gone = !i.cervix && !i.hysteroHigh;
  if (gone) add('Cervical screening', 'no', 'No cervix and no earlier high-grade lesion: stop.', 'ur-uspcx18');
  else if (i.age < 21) add('Cervical screening', 'no', 'Starts at 21, whatever the age at first sex.', 'ur-hrsacx26');
  else if (i.age > 65 && i.adequate && !i.hysteroHigh) add('Cervical screening', 'no', 'Over 65 with adequate normal tests before: stop.', 'ur-hrsacx26');
  else {
    const every = i.age >= 30 && i.cxTest === 'hpv' ? 5 : 3;
    const left = every - i.lastCx;
    const test = i.age < 30 ? 'Cytology every 3 years.' : 'HPV test every 5 years preferred, and she may take the sample herself; cytology every 3 years is an alternative.';
    if (i.hysteroHigh) add('Cervical screening', 'due', 'After a high-grade lesion the surveillance schedule applies, not the screening one: see topic cervix-screen.', 'ur-uspcx18');
    else add('Cervical screening', left <= 0 ? 'due' : 'later', left <= 0 ? test : `${test} Next in ${left} year${left === 1 ? '' : 's'}.`, 'ur-hrsacx26');
  }
  if (i.age >= 40 && i.age <= 74) add('Mammogram', i.lastMam >= 2 ? 'due' : 'later', i.lastMam >= 2 ? 'Every 2 years from 40 to 74.' : 'Every 2 years: next year.', 'ur-uspbr24');
  else add('Mammogram', 'no', i.age < 40 ? 'Average risk starts at 40. Ask about family history now.' : 'Evidence is insufficient from 75: decide with her.', 'ur-uspbr24');
  if (i.age >= 45 && i.age <= 75) add('Colorectal screening', i.lastColon >= 10 ? 'due' : 'later', i.lastColon >= 10 ? 'From 45: stool test every year or colonoscopy every 10 years.' : `Colonoscopy ${i.lastColon} year${i.lastColon === 1 ? '' : 's'} ago: next at 10 years.`, 'ur-uspcrc21');
  else add('Colorectal screening', 'no', i.age < 45 ? 'Average risk starts at 45.' : 'From 76 to 85 it is an individual choice.', 'ur-uspcrc21');
  if (i.active && i.age <= 24) add('Chlamydia and gonorrhea test', 'due', 'Sexually active and 24 or younger. A vaginal self-swab is enough.', 'ur-uspct21');
  else add('Chlamydia and gonorrhea test', 'no', i.active ? 'From 25 only with a risk: new or several partners, partner with an infection.' : 'Not sexually active.', 'ur-uspct21');
  if (i.age >= 65) add('Bone density (DXA)', 'due', 'All women from 65. No fixed repeat interval.', 'ur-uspost25');
  else if (i.boneRisk && i.age >= 45) add('Bone density (DXA)', 'due', 'If postmenopausal with a risk factor: run a risk tool first, scan if it is raised.', 'ur-uspost25');
  else add('Bone density (DXA)', 'no', 'Starts at 65, or after menopause with a risk factor.', 'ur-uspost25');
  if (i.packs >= 20 && i.age >= 50 && i.age <= 80) add('Lung CT, low dose', 'due', 'Yearly at 50 to 80 with 20 pack-years, smoking now or stopped within 15 years.', 'ur-usplung21');
  if (i.bmi >= 25 && i.age >= 35 && i.age <= 70) add('Diabetes test', 'due', 'BMI 25 or more, age 35 to 70; every 3 years if normal.', 'ur-uspdm21');
  if (i.age >= 15 && i.age <= 65) add('HIV test', 'due', 'Once at least, if never done.', 'ur-wpsi26');
  if (i.age >= 18 && i.age <= 79) add('Hepatitis C test', 'due', 'Once, if never done.', 'ur-wpsi26');
  add('Blood pressure, mood, anxiety, tobacco, alcohol', 'due', i.age >= 65 ? 'Every visit. For anxiety the evidence is insufficient from 65.' : 'Every visit.', 'ur-wpsi26');
  if (i.age <= 49) add('Partner violence questions', 'due', 'Reproductive age: ask in private, refer on a yes.', 'ur-uspipv25');
  if (i.age >= 18) add('Leakage of urine: two questions', 'due', 'Yearly: does it happen, does it bother you?', 'ur-hrsa26');
  if (i.age <= 26) add('HPV vaccine', i.hpvDone ? 'no' : 'due', i.hpvDone ? 'Series complete.' : 'Catch up to 26: 2 doses if started before 15, otherwise 3.', 'ur-vacc');
  else if (i.age <= 45) add('HPV vaccine', 'no', '27 to 45: shared decision, not routine.', 'ur-vacc');
  if (i.age >= 50) add('Zoster and pneumococcal vaccines', 'due', 'From 50 if not yet given: zoster 2 doses, one pneumococcal conjugate dose.', 'ur-vacc');
  if (i.age >= 75) add('RSV vaccine', 'due', 'One dose, once, from 75 (50 to 74 with a risk condition).', 'ur-vacc');
  if (i.pregPossible && i.age <= 50) add('Pregnancy plans', 'due', 'Wants pregnancy: folic acid 400 mcg and a medicine review. Does not: contraception that fits (topic contra-methods).', 'ur-wpsi26');
  add('Routine pelvic exam without symptoms', 'no', 'Insufficient evidence as a screen. Needed for symptoms, a cervical sample by a clinician or an IUD.', 'ur-usppelvic17');
  return o;
}

/* ───────────── Care after sexual assault */
export interface AssaultIn { hours: number; kg: number; age: number; pregnant: boolean; canConceive: boolean; hepB: boolean; hpv: boolean; hivRisk: boolean; strangled: boolean; drugged: boolean }
export interface CareItem { name: string; dose: string; why: string; on: 'give' | 'skip' | 'ask' }
export function assaultPlan(i: AssaultIn) {
  const items: CareItem[] = [];
  items.push({ name: 'Ceftriaxone', dose: `${i.kg >= 150 ? '1 g' : '500 mg'} IM once`, why: i.kg >= 150 ? 'Gonorrhea. The dose doubles at 150 kg.' : 'Gonorrhea. 1 g only from 150 kg.', on: 'give' });
  items.push(i.pregnant
    ? { name: 'Azithromycin in place of doxycycline', dose: '1 g by mouth once', why: 'Chlamydia in pregnancy.', on: 'give' }
    : { name: 'Doxycycline', dose: '100 mg twice a day for 7 days', why: 'Chlamydia.', on: 'give' });
  items.push({ name: 'Metronidazole', dose: '500 mg twice a day for 7 days', why: 'Trichomonas and bacterial vaginosis.', on: 'give' });
  const pepOpen = i.hours <= 72;
  items.push(!i.hivRisk ? { name: 'HIV prophylaxis', dose: 'Not indicated', why: 'No exposure that carries a substantial risk.', on: 'skip' }
    : pepOpen ? { name: 'HIV prophylaxis', dose: 'Bictegravir, emtricitabine and tenofovir alafenamide daily for 28 days', why: 'Start now, before results. Best within 24 hours, closed after 72.', on: 'give' }
      : { name: 'HIV prophylaxis', dose: 'Too late', why: 'The 72-hour window has closed. Test at baseline and follow up.', on: 'skip' });
  const ecOpen = i.hours <= 120;
  items.push(i.pregnant ? { name: 'Emergency contraception', dose: 'Not needed', why: 'The pregnancy test is already positive.', on: 'skip' }
    : !i.canConceive ? { name: 'Emergency contraception', dose: 'Not needed', why: 'Pregnancy is not possible.', on: 'skip' }
      : ecOpen ? { name: 'Emergency contraception', dose: 'Copper IUD, or ulipristal 30 mg once, or levonorgestrel 1.5 mg once', why: 'Within 5 days. Levonorgestrel may work less well with obesity.', on: 'give' }
        : { name: 'Emergency contraception', dose: 'Past 5 days', why: 'Pregnancy test now and again in 3 weeks.', on: 'skip' });
  items.push(i.hepB ? { name: 'Hepatitis B vaccine', dose: 'Not needed', why: 'Series complete.', on: 'skip' }
    : { name: 'Hepatitis B vaccine', dose: 'First dose now', why: 'No immune globulin when the source status is unknown.', on: 'give' });
  items.push(i.hpv ? { name: 'HPV vaccine', dose: 'Not needed', why: 'Series complete.', on: 'skip' }
    : i.age <= 26 ? { name: 'HPV vaccine', dose: i.age < 15 ? 'First of 2 doses' : 'First of 3 doses', why: 'Recommended after assault at 9 to 26 years.', on: 'give' }
      : { name: 'HPV vaccine', dose: 'Shared decision', why: 'Over 26 it is not routine.', on: 'ask' });
  items.push(i.hours <= 120 ? { name: 'Evidence kit', dose: 'Offer now, with consent for each step', why: 'Worth collecting up to 5 days. Her choice, with or without a police report.', on: 'ask' }
    : { name: 'Evidence kit', dose: 'Past 5 days', why: 'Yield is low. Still document injuries and call the local program.', on: 'skip' });
  if (i.drugged) items.push({ name: 'Toxicology samples', dose: i.hours < 24 ? 'Blood and urine now' : 'Urine; blood is past 24 hours', why: 'Every hour counts. Ask consent: other drugs will show too.', on: i.hours <= 120 ? 'ask' : 'skip' });
  if (i.strangled) items.push({ name: 'Strangulation check', dose: 'Airway, voice, neck, vision, neurology; CT angiogram if any sign', why: 'Life-threatening injury can leave no mark on the skin.', on: 'give' });
  const follow: { when: string; what: string }[] = [{ when: '1 to 2 weeks', what: 'Wellbeing, side effects, wounds; repeat STI tests if no treatment was given' }];
  if (!i.hepB) follow.push({ when: '1 to 2 months', what: 'Hepatitis B dose 2 (dose 3 at 4 to 6 months)' });
  if (!i.hpv && i.age <= 26) follow.push({ when: i.age < 15 ? '6 to 12 months' : '1 to 2 and 6 months', what: 'Remaining HPV doses' });
  if (!i.pregnant && i.canConceive) follow.push({ when: '3 weeks', what: 'Pregnancy test if no period' });
  follow.push({ when: '4 to 6 weeks', what: `Syphilis test${i.hivRisk ? '; HIV antigen-antibody and RNA test' : ''}` });
  follow.push({ when: '3 months', what: `Syphilis test${i.hivRisk ? '; final HIV tests (12 weeks)' : ''}` });
  return { items, follow, minor: i.age < 18 };
}

/* ───────────── Painful intercourse */
export type Site = 'vestibule' | 'muscle' | 'vagina' | 'uterosacral' | 'adnexa' | 'bladder';
export type PainFlag = 'meno' | 'cyclic' | 'white' | 'discharge' | 'birth' | 'fear';
export interface PainCause { k: string; name: string; sites: Site[]; flags: Partial<Record<PainFlag, number>>; clue: string; test: string; treat: string }
export const PAIN_CAUSES: PainCause[] = [
  { k: 'vvd', name: 'Provoked vestibulodynia', sites: ['vestibule'], flags: {}, clue: 'Sharp pain on a cotton swab, skin normal.', test: 'Swab the vestibule by clock face.', treat: 'Vulvar care, pelvic floor therapy, topical lidocaine, oral agents; vestibulectomy if all fail.' },
  { k: 'gsm', name: 'Low estrogen (genitourinary syndrome)', sites: ['vestibule', 'vagina'], flags: { meno: 5, birth: 2 }, clue: 'Pale, thin, dry tissue; pH over 5. Also while breastfeeding.', test: 'Look and check pH.', treat: 'Lubricant and moisturizer; vaginal estrogen or prasterone; oral ospemifene after menopause unless at risk of clots.' },
  { k: 'ls', name: 'Lichen sclerosus', sites: ['vestibule'], flags: { white: 7 }, clue: 'White, crinkled skin, itch, lost folds.', test: 'Biopsy if unsure, thick or ulcerated.', treat: 'Potent topical steroid and long-term review: see topic vaginitis.' },
  { k: 'pf', name: 'Tight, tender pelvic floor', sites: ['muscle'], flags: { birth: 1, fear: 2 }, clue: 'One finger on the levator reproduces the pain; ache lasts for hours after.', test: 'One-finger exam of levator and obturator.', treat: 'Pelvic floor physical therapy first; trigger point injection as an adjunct.' },
  { k: 'vag', name: 'Penetration disorder with spasm (vaginismus)', sites: ['muscle', 'vestibule'], flags: { fear: 6 }, clue: 'Tampons, fingers and exams are impossible too; fear comes before pain.', test: 'History. Never force an exam.', treat: 'Education, cognitive behavioral therapy, stepwise dilators she controls, pelvic floor therapy.' },
  { k: 'inf', name: 'Vaginitis', sites: ['vagina', 'vestibule'], flags: { discharge: 6 }, clue: 'New discharge, itch or odor.', test: 'pH, microscopy or NAAT.', treat: 'Treat the organism: see topic vaginitis.' },
  { k: 'endo', name: 'Endometriosis', sites: ['uterosacral'], flags: { cyclic: 5 }, clue: 'Deep pain, worse before periods; nodules behind the cervix.', test: 'Rectovaginal exam, transvaginal ultrasound.', treat: 'Hormonal suppression or excision: see topic endometriosis.' },
  { k: 'adn', name: 'Ovarian mass or adhesions', sites: ['adnexa'], flags: { cyclic: 1, discharge: 1 }, clue: 'One-sided deep pain; earlier infection or surgery.', test: 'Transvaginal ultrasound.', treat: 'By finding: see topic adnexal-mass.' },
  { k: 'bps', name: 'Bladder pain syndrome', sites: ['bladder'], flags: {}, clue: 'Pain with filling, relief with voiding, tender front wall.', test: 'Urinalysis and culture, then a diary.', treat: 'Diet triggers, pelvic floor therapy, bladder-directed drugs.' },
  { k: 'scar', name: 'Scar after a tear or episiotomy', sites: ['vestibule', 'muscle'], flags: { birth: 5 }, clue: 'A tender point on the repair line.', test: 'Look and touch the scar.', treat: 'Scar massage and pelvic floor therapy; revision if it stays.' },
];
export function rankPain(site: Site, flags: PainFlag[]) {
  return PAIN_CAUSES.filter((c) => c.sites.includes(site)).map((c) => ({ c, score: (c.sites[0] === site ? 3 : 2) + flags.reduce((s, f) => s + (c.flags[f] ?? 0), 0) })).sort((a, b) => b.score - a.score);
}

const P0: PopQ = { Aa: -3, Ba: -3, C: -8, D: -9, Ap: -3, Bp: -3, gh: 3, pb: 3, tvl: 10, cervix: true };
const diaryA: Void[] = [
  { day: 1, t: 7, vol: 300, urge: 1, leak: '', night: true, first: true }, { day: 1, t: 12, vol: 400, urge: 1, leak: '', night: false, first: false },
  { day: 1, t: 18, vol: 300, urge: 1, leak: '', night: false, first: false }, { day: 1, t: 26, vol: 200, urge: 1, leak: '', night: true, first: false },
];
const cap0: CapIn = { age: 48, bmi: 31, op: 'hyst', cancer: false, vte: false, family: false, clotting: false, estrogen: false, bed: false };
export const TESTS: SelfTest[] = [
  ['pain at the vestibule after menopause ranks low estrogen first', rankPain('vestibule', ['meno'])[0].c.k === 'gsm' ? 1 : 0, 1, 0],
  ['day 8 flank pain ranks the ureter first', rankPostop(8, ['flank', 'fever', 'oliguria'])[0].c.k === 'ureter' ? 1 : 0, 1, 0],
  ['day 1 fever alone ranks benign first', rankPostop(1, ['fever'])[0].c.k === 'benign' ? 1 : 0, 1, 0],
  ['POP-Q normal support is stage 0', popqRead(P0).stage, 0, 0],
  ['POP-Q Ba -2 is stage 1', popqRead({ ...P0, Ba: -2 }).stage, 1, 0],
  ['POP-Q Ba +1 is stage 2', popqRead({ ...P0, Aa: 0, Ba: 1 }).stage, 2, 0],
  ['POP-Q Ba +4, tvl 10 is stage 3', popqRead({ ...P0, Aa: 3, Ba: 4 }).stage, 3, 0],
  ['POP-Q C +8, tvl 10 is stage 4', popqRead({ ...P0, Aa: 3, Ba: 8, C: 8 }).stage, 4, 0],
  ['glycine 3,400 in, 2,600 out: deficit', fluidCall('glycine', 3400, 2600, false, 140).deficit, 800, 0],
  ['glycine 800 mL deficit: sodium 140 to 132', fluidCall('glycine', 3400, 2600, false, 140).na, 132, 0],
  ['saline 1,600 mL in a frail patient stops', fluidCall('saline', 4600, 3000, true, 140).state === 'stop' ? 1 : 0, 1, 0],
  ['Caprini 48 y, BMI 31, hysterectomy: 1+2+1', caprini(cap0).total, 4, 0],
  ['Caprini 66 y, BMI 31, open cancer surgery: 2+2+1+2', caprini({ ...cap0, age: 66, op: 'cancer' }).total, 7, 0],
  ['cefazolin at 119 kg', cefazolinG(119), 2, 0],
  ['cefazolin at 120 kg', cefazolinG(120), 3, 0],
  ['cefazolin doses: 5 h, 1,600 mL lost', cefazolinDoses(5, 1600), 3, 0],
  ['diary total 1,200 mL', readDiary(diaryA, 70).daily, 1200, 0],
  ['diary nocturnal index 500/1,200', readDiary(diaryA, 70).npi, 0.4167, 0.001],
  ...(['usual', 'urge', 'stress', 'mixed', 'polyuria', 'nocturnal'] as Profile[]).map((p): SelfTest => [`diary ${p} reads back`, [1, 2, 3, 4, 5, 6, 7, 8].filter((s) => readDiary(makeDiary(p, s), 70).dx === p).length, 8, 0]),
  ['bladder: weak sphincter leaks on cough', bladderDx({ rest: 28, transfer: 0.55, cough: 80, overact: 0, contract: 40, resist: 15 }) === 'stress' ? 1 : 0, 1, 0],
  ['bladder: strong sphincter stays dry', bladderDx({ rest: 65, transfer: 0.95, cough: 80, overact: 0, contract: 40, resist: 15 }) === 'dry' ? 1 : 0, 1, 0],
  ['HIV prophylaxis closed at 73 h', assaultPlan({ hours: 73, kg: 60, age: 20, pregnant: false, canConceive: true, hepB: true, hpv: true, hivRisk: true, strangled: false, drugged: false }).items.filter((x) => x.name === 'HIV prophylaxis' && x.on === 'give').length, 0, 0],
];
