import type { SelfTest } from './types';

/* Rules and model curves for puberty, uterine anomalies and adolescent gynecology. Rows in obgyn-work/verified-ag.md. */
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (t: number, a: number, b: number) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
export type Tone = 'ok' | 'warn' | 'stop' | 'info';

/* ── Puberty timeline ── */
export interface PubertyIn { age: number; thel: number | null; pub: number | null; spurt: number | null; men: number | null; rapid: boolean }
export interface PubertyOut { tone: Tone; title: string; why: string[]; next: string[]; flags: { thel: string; pub: string; spurt: string; men: string } }
export function pubertyCall(i: PubertyIn): PubertyOut {
  const { age, thel, pub, spurt, men } = i;
  const flags = {
    thel: thel === null ? (age >= 13 ? 'late' : 'not yet') : thel < 8 ? 'early' : thel >= 13 ? 'late' : 'on time',
    pub: pub === null ? 'not yet' : pub < 8 ? 'early' : 'on time',
    spurt: spurt === null ? 'not yet' : spurt < 9.5 ? 'early' : spurt > 13.5 ? 'late' : 'on time',
    men: men === null ? (age >= 15 || (thel !== null && age - thel >= 3) ? 'late' : 'not yet') : men < 11 ? 'early' : men >= 15 ? 'late' : 'on time',
  };
  if (men !== null && (thel === null || men < thel)) return {
    tone: 'stop', title: 'Wrong order: bleeding before breast development', flags,
    why: ['Menarche follows about 2 years of estrogen on the breast. Bleeding without breast tissue is a local or autonomous cause until shown otherwise.'],
    next: ['Look for foreign body, injury, urethral prolapse, lichen sclerosus and tumor; vaginoscopy if the source stays unexplained', 'Check skin for large irregular brown patches (McCune-Albright) and ask about estrogen creams', 'Pelvic ultrasound, estradiol, LH, TSH', 'Consider abuse in every child who bleeds'],
  };
  if (thel !== null && thel < 8) {
    if (i.rapid) return {
      tone: 'stop', title: 'Early and fast: evaluate now', flags,
      why: [`Breast onset at ${thel.toFixed(1)} years with fast tempo (stage 3 within 6 months, or growth over 6 cm a year) should not wait.`, ...(men !== null && men < 11 ? ['Menarche has already come.'] : [])],
      next: ['Basal LH first, by an ultrasensitive assay: 0.3 IU/L or more suggests central activation. Add estradiol, TSH and a bone age film', 'Stimulation test only if the basal LH is low and suspicion stays high', thel < 6 ? 'Central pattern before 6 years: brain MRI' : 'Central pattern from 6 to 8 years: no routine MRI unless there are neurologic findings', 'Low LH with high estradiol: pelvic ultrasound for a cyst or tumor'],
    };
    if (thel < 2.01) return {
      tone: 'ok', title: 'Pattern of premature thelarche', flags,
      why: ['Breast tissue before 2 years that does not progress is usually benign. In 450 such girls only 2% had central precocious puberty.'],
      next: ['No blood tests today if growth is steady', 'Re-examine and re-measure in 4 to 6 months; test if tissue or growth rate increases'],
    };
    return thel < 7 ? {
      tone: 'warn', title: 'Breast onset before 7, slow so far', flags,
      why: [`Onset at ${thel.toFixed(1)} years is early. Observation separates girls who stall from girls who progress.`],
      next: ['Feel for glandular tissue: fat alone is not thelarche', 'Observe 4 to 6 months with height and stage, then test if it continues', 'Test at once for stage 3, growth over 6 cm a year or any neurologic sign'],
    } : {
      tone: 'warn', title: 'Breast onset at 7 to 8, slow: watchful waiting', flags,
      why: ['The 2026 Endocrine Society guideline suggests examination every 4 to 6 months instead of immediate blood tests or films in this group.'],
      next: ['Height and breast stage every 4 to 6 months', 'Test if stage 3 comes within 6 months or growth passes 6 cm a year', 'Tell the family to expect menarche about 2 years or more after onset'],
    };
  }
  if (pub !== null && pub < 8) return {
    tone: 'warn', title: 'Early pubic hair without early breast tissue', flags,
    why: ['Adrenal androgens rise from about 6 to 7 years. Isolated hair or odor before 8 is usually premature adrenarche.'],
    next: ['Look for virilization: clitoral enlargement, rapid growth, acne, deep voice', 'If any is present: DHEA-S, testosterone, morning 17-hydroxyprogesterone, bone age', 'If none: follow growth every 4 to 6 months'],
  };
  if (thel === null && age >= 13) return {
    tone: 'stop', title: 'Delayed puberty: no breast development by 13', flags,
    why: ['Girls: constitutional delay causes 30 to 55%, ovarian failure 15 to 25%, functional hypothalamic delay 20 to 30%, permanent GnRH deficiency 10 to 20%.', ...(age >= 15 && men === null ? ['Menarche is also overdue at 15.'] : [])],
    next: ['LH, FSH, estradiol, TSH, bone age, plus screening for chronic disease and undernutrition', 'High FSH: karyotype (Turner syndrome)', 'Low or normal FSH: smell, head midline, prolactin; MRI if signs or still no puberty after 14'],
  };
  if (men === null && thel !== null && (age >= 15 || age - thel >= 3)) return {
    tone: 'stop', title: 'Primary amenorrhea: work up now', flags,
    why: [age >= 15 ? 'No menarche by 15 years.' : `${(age - thel).toFixed(1)} years since breast onset without menarche; the limit is 3 years.`, pub === null ? 'Breast tissue with no pubic hair points to androgen insensitivity.' : 'Breast tissue proves estrogen: next ask whether there is a uterus and an outlet.'],
    next: ['Pregnancy test', 'Pelvic ultrasound: uterus present? blood-filled vagina?', pub === null ? 'Testosterone and karyotype' : 'FSH, TSH, prolactin; add testosterone and karyotype if no uterus', 'Cyclic pain: look for an outlet obstruction the same day'],
  };
  if (men !== null && spurt !== null && spurt > men + 0.5) return {
    tone: 'warn', title: 'Unusual order: growth spurt after menarche', flags,
    why: ['Peak growth comes at breast stage 2 to 3, about 6 months before menarche. Growth slows after it.'],
    next: ['Check that the height data and dates are right', 'Bone age if growth is still fast after menarche'],
  };
  const order = thel !== null && pub !== null && pub < thel;
  return {
    tone: 'ok', title: men === null && thel === null ? 'Prepubertal, within normal limits' : 'On time', flags,
    why: [order ? 'Pubic hair came first. That order is a normal variant when both are after 8 years.' : 'Usual order: breast, pubic hair, growth peak, menarche.', ...(thel !== null && men === null ? [`Expect menarche near ${(thel + 2.4).toFixed(1)} years if she follows the average interval.`] : [])],
    next: [men === null ? 'Plot height yearly; teach what the first period looks like' : 'Ask about cycle length, days of flow and products at every visit', 'Action ages to remember: breast by 13, menarche by 15 or within 3 years of breast onset'],
  };
}
export const boneAgeDelta = (age: number, bone: number) => Math.round((bone - age) * 10) / 10;

/* ── GnRH stimulation test (model curves) ── */
export interface AxisIn { drive: number; autonomous: number; treated: boolean }
export interface GnrhPt { t: number; lh: number; fsh: number }
export function gnrhTest(a: AxisIn) {
  const free = (a.treated ? 0.03 : 1) * (1 - clamp(a.autonomous, 0, 100) / 100 * 0.95);
  const d = clamp(a.drive, 0, 100) / 100;
  const lh0 = 0.05 + 2.4 * d * d * free;
  const lhPk = 0.4 + (2.4 + 26 * d * d) * free;
  const fsh0 = 0.4 + (1.2 + 3 * d) * free;
  const fshPk = 1 + (11 + 2 * d) * free;
  const g = (t: number, tp: number) => (t <= 0 ? 0 : (t / tp) * Math.exp(1 - t / tp));
  const pts: GnrhPt[] = [];
  for (let t = 0; t <= 120; t += 5) pts.push({ t, lh: lh0 + (lhPk - lh0) * g(t, 35), fsh: fsh0 + (fshPk - fsh0) * g(t, 75) });
  const e2 = 5 + 55 * d * (a.treated ? 0.05 : 1) + 1.6 * clamp(a.autonomous, 0, 100);
  const at30 = pts[6];
  const peak = Math.max(...pts.map((p) => p.lh));
  return { pts, lh0, peak, ratio: at30.lh / Math.max(0.1, at30.fsh), e2 };
}
export function readGnrh(lh0: number, peak: number, ratio: number, e2: number, treated: boolean): { tone: Tone; title: string; why: string; next: string } {
  if (treated) return peak < 4
    ? { tone: 'ok', title: 'Suppressed on treatment', why: `Peak LH ${peak.toFixed(1)} is under 4 IU/L, the target used in the leuprolide trials.`, next: 'Follow growth rate, breast stage and a yearly bone age. The 2026 guideline drops routine LH checks unless treatment seems to fail.' }
    : { tone: 'warn', title: 'Not suppressed', why: `Peak LH ${peak.toFixed(1)} is 4 IU/L or more on treatment.`, next: 'Check timing and technique of the injection, then dose or product.' };
  if (peak >= 5) return { tone: 'stop', title: 'Central (GnRH-dependent) activation', why: `Peak LH ${peak.toFixed(1)} IU/L is at or above 5, with an LH to FSH ratio of ${ratio.toFixed(2)} at 30 minutes (0.76 or more supports central).`, next: 'Under 6 years or with neurologic signs: brain MRI. From 6 to 8 without signs: no routine MRI. Then decide on a GnRH agonist by age, tempo and height.' };
  if (e2 >= 30) return { tone: 'stop', title: 'Peripheral (GnRH-independent) estrogen', why: `Estradiol is ${e2.toFixed(0)} pg/mL but LH stays flat (peak ${peak.toFixed(1)}). The pituitary is switched off by estrogen made elsewhere.`, next: 'Pelvic ultrasound for a cyst or granulosa cell tumor, skin and bone check for McCune-Albright, ask about estrogen products, TSH. A GnRH agonist does not work here.' };
  if (lh0 >= 0.3) return { tone: 'warn', title: 'Borderline: early activation', why: `Basal LH ${lh0.toFixed(2)} passes 0.3 IU/L while the peak is ${peak.toFixed(1)}.`, next: 'Repeat exam and growth in 4 to 6 months, or retest. Assay cut-offs differ between laboratories.' };
  return { tone: 'ok', title: 'Prepubertal response', why: `Peak LH ${peak.toFixed(1)} IU/L, and FSH rises more than LH. That is the pattern of a prepubertal girl or premature thelarche.`, next: 'Follow growth and breast tissue. No GnRH agonist.' };
}

/* ── Growth model ── */
export type GrowthKind = 'normal' | 'early' | 'treated' | 'delay' | 'turner';
export const GROWTH: Record<GrowthKind, { name: string; spurt: number; amp: number; base: number }> = {
  normal: { name: 'Average timing', spurt: 11.5, amp: 3.3, base: 1 },
  early: { name: 'Central precocious, untreated', spurt: 7.2, amp: 4, base: 1 },
  treated: { name: 'Central precocious, treated', spurt: 11.4, amp: 2.4, base: 1 },
  delay: { name: 'Constitutional delay', spurt: 13.8, amp: 3.2, base: 0.925 },
  turner: { name: 'Turner, no hormones', spurt: 15, amp: 0, base: 0.77 },
};
export function growthCurve(kind: GrowthKind) {
  const g = GROWTH[kind];
  const pts: { t: number; v: number; h: number; ba: number }[] = [];
  let h = 50;
  const step = 0.1;
  const off = kind === 'turner' ? 18 : g.spurt + 1.9;
  for (let k = 0; k <= 180; k++) {
    const t = Math.round(k * step * 10) / 10;
    const child = (24 * Math.exp(-t / 0.95) + 7.6 - 0.2 * t) * g.base;
    let v = child + g.amp * Math.exp(-(((t - g.spurt) / 0.95) ** 2));
    if (kind === 'treated') v += 2.6 * Math.exp(-(((t - 7) / 0.55) ** 2));
    v *= 1 / (1 + Math.exp((t - off) / (kind === 'turner' ? 0.7 : 0.42)));
    v = Math.max(0, v);
    let ba = t;
    if (kind === 'early') ba = t + 4.3 * smooth(t, 4, 7.4);
    if (kind === 'treated') ba = t + 1.9 * smooth(t, 4.5, 7.2) - 1.3 * smooth(t, 7.5, 11);
    if (kind === 'delay') ba = t - 2.3 * smooth(t, 2.5, 9);
    if (kind === 'turner') ba = t - 1.8 * smooth(t, 9, 15);
    if (k > 0) h += v * step;
    pts.push({ t, v, h, ba: clamp(ba, 0, 18) });
  }
  return pts;
}

/* ── Duct builder ── */
export type Duct = 'full' | 'rudiment' | 'absent';
export type Outlet = 'open' | 'transverse' | 'hemi';
export interface DuctIn { left: Duct; right: Duct; fusion: number; septum: number; outlet: Outlet; functional: boolean }
export const cleftCm = (fusion: number) => Math.round(clamp(100 - fusion, 0, 100) / 100 * 50) / 10;
export const septumAngle = (cm: number) => (cm <= 0 ? 180 : Math.round((2 * Math.atan(1 / cm) * 180) / Math.PI));
export interface DuctOut { key: string; name: string; error: string; freq: string; symptoms: string; kidney: string; pregnancy: string; next: string; tone: Tone }
export function ductCall(i: DuctIn): DuctOut {
  const full = [i.left, i.right].filter((d) => d === 'full').length;
  if (full === 0) return { key: 'agenesis', name: 'Müllerian agenesis (MRKH)', error: 'Neither duct completed its path: no uterus, short or absent upper vagina. Ovaries come from the gonadal ridge and work.', freq: '1 in 4,500 to 5,000 females', symptoms: 'Primary amenorrhea with normal breasts and pubic hair. Cyclic pain only if a remnant holds endometrium.', kidney: 'Renal anomaly in up to about 40%: image the kidneys.', pregnancy: 'Own eggs, with a gestational carrier; uterus transplant in trials and centers.', next: 'Confirm with testosterone and karyotype against androgen insensitivity. Dilators first when she is ready: 90 to 96% success.', tone: 'stop' };
  if (full === 1) {
    const horn = i.left === 'rudiment' || i.right === 'rudiment';
    return { key: 'unicornuate', name: horn ? `Unicornuate uterus with a ${i.functional ? 'functional ' : ''}rudimentary horn` : 'Unicornuate uterus', error: 'One duct completed its path, the other stopped early.', freq: '0.1% of unselected women', symptoms: horn && i.functional ? 'Pain that builds month by month from blood trapped in the horn; regular periods continue.' : 'Often none.', kidney: 'Look at the kidney on the side of the missing horn.', pregnancy: `As a fusion defect: preterm birth RR 2.97, malpresentation RR 3.87.${horn ? ' A pregnancy in the horn can rupture it.' : ''}`, next: horn && i.functional ? 'Remove a horn that holds endometrium.' : 'No surgery to enlarge the cavity. Growth and cervix follow-up in pregnancy.', tone: horn && i.functional ? 'stop' : 'warn' };
  }
  const cleft = cleftCm(i.fusion);
  if (i.fusion <= 5) {
    const hemi = i.outlet === 'hemi';
    return { key: 'didelphys', name: hemi ? 'Uterus didelphys with obstructed hemivagina (OHVIRA)' : 'Uterus didelphys', error: 'The ducts did not fuse: two bodies and two cervices, usually with a wall along the vagina.', freq: '0.3% of unselected women', symptoms: hemi ? 'Regular periods from the open side hide the blocked side. Pain gets worse over months after menarche.' : 'Often none; a tampon may fail to stop the flow.', kidney: hemi ? 'Kidney missing or abnormal on the blocked side in up to 95%.' : 'Image the kidneys.', pregnancy: 'Fusion defects: preterm birth RR 2.97 (2.08 to 4.23), malpresentation RR 3.87 (2.42 to 6.18).', next: hemi ? 'MRI, then one planned resection of the vaginal wall on the blocked side.' : 'No joining operation. Resect the vaginal wall only for symptoms.', tone: hemi ? 'stop' : 'warn' };
  }
  if (i.outlet === 'transverse') return { key: 'transverse', name: 'Transverse vaginal septum', error: 'The canal between the ducts and the urogenital sinus did not open.', freq: 'Rare', symptoms: 'No menarche, cyclic pain, a mass above a normal-looking opening.', kidney: 'Image the kidneys.', pregnancy: `${cleft > 1 ? 'The uterus is also bicornuate. ' : i.septum > 1 ? 'The uterus is also septate. ' : 'Normal uterus. '}Outcome depends on the repair staying open.`, next: 'MRI for level and thickness, suppress menses, refer to a specialized center.', tone: 'stop' };
  if (cleft > 1) return { key: 'bicornuate', name: 'Bicornuate uterus', error: `Fusion stopped early: the outer fundus is cleft by ${cleft.toFixed(1)} cm (more than 1 cm).`, freq: '0.4% of unselected women', symptoms: 'Usually none.', kidney: 'Data are thin; image once.', pregnancy: 'Preterm birth RR 2.97 and malpresentation RR 3.87 for fusion defects as a group.', next: 'Never cut the midline from inside: there is no septum but two horns, and the scope would go through the fundus.', tone: 'warn' };
  if (i.septum > 1) return { key: 'septate', name: 'Septate uterus', error: `Fusion finished but the wall between the ducts stayed: ${i.septum.toFixed(1)} cm deep, tip angle ${septumAngle(i.septum)}°.`, freq: '2.3% of unselected women, 5.3% after miscarriage', symptoms: 'None until pregnancy.', kidney: 'Weak link.', pregnancy: 'First-trimester loss RR 2.89 (2.02 to 4.14), preterm birth RR 2.14, malpresentation RR 6.24.', next: 'Offer hysteroscopic incision after recurrent miscarriage. The one randomized trial (80 women) found no gain in live birth: 31% against 35%.', tone: 'warn' };
  return { key: 'normal', name: i.septum > 0.2 ? 'Normal uterus (arcuate variant)' : 'Normal uterus', error: 'Both ducts grew, fused and lost the wall between them.', freq: i.septum > 0.2 ? 'Arcuate 3.9%' : 'About 94.5% have no anomaly', symptoms: 'None.', kidney: 'No link.', pregnancy: 'Treat as normal.', next: 'A dent of less than 1 cm with an angle over 90° needs no surgery.', tone: 'ok' };
}

/* ── Sex development ── */
export interface SexIn { chrom: 'XX' | 'XY' | 'X0'; sry: boolean; amh: boolean; testo: boolean; receptor: boolean; cyp21: boolean }
export function develop(i: SexIn) {
  const hasSry = i.chrom === 'X0' ? false : i.sry;
  const gonad: 'testes' | 'ovaries' | 'streak gonads' = hasSry ? 'testes' : i.chrom === 'XX' ? 'ovaries' : 'streak gonads';
  const amhActs = gonad === 'testes' && i.amh;
  const tActs = gonad === 'testes' && i.testo && i.receptor;
  const cah = !i.cyp21;
  const adrenalActs = cah && i.receptor;
  const uterus = !amhActs;
  const wolff = tActs;
  const ext = tActs ? 'typical male' : adrenalActs ? (gonad === 'testes' ? 'undervirilized to typical male, by adrenal androgen' : 'virilized to a variable degree') : 'typical female';
  let name = 'Typical female development';
  if (i.chrom === 'X0') name = 'Turner syndrome (45,X)';
  else if (i.chrom === 'XY') {
    if (!hasSry) name = 'Complete gonadal dysgenesis (Swyer syndrome)';
    else if (!i.receptor) name = i.amh ? 'Complete androgen insensitivity (CAIS)' : 'Androgen insensitivity plus AMH failure (theoretical)';
    else if (!i.testo) name = i.amh ? 'Testosterone synthesis defect' : 'Testes without testosterone or AMH';
    else if (!i.amh) name = 'Persistent Müllerian duct syndrome';
    else name = 'Typical male development';
  } else if (hasSry) name = '46,XX testicular difference (SRY moved to an X)';
  if (cah) name = name.startsWith('Typical') ? (i.chrom === 'XX' ? 'Classic CAH in a 46,XX infant' : 'Classic CAH in a 46,XY infant') : `${name} plus classic CAH`;
  const labs = [
    { k: '17-hydroxyprogesterone', v: cah ? 'very high' : 'normal after 36 hours', hi: cah },
    { k: 'Sodium / potassium', v: cah ? 'low / high from about day 4 (75% waste salt)' : 'normal', hi: cah },
    { k: 'AMH', v: gonad === 'testes' ? (i.amh ? 'male range' : 'low, or high if its receptor fails') : 'low', hi: false },
    { k: 'Testosterone', v: gonad === 'testes' && i.testo ? (i.receptor ? 'male range' : 'male range or above, but the body cannot read it') : cah ? 'raised, from the adrenal' : 'low', hi: cah || (gonad === 'testes' && i.testo && !i.receptor) },
    { k: 'FSH at puberty', v: gonad === 'streak gonads' ? 'high' : 'normal', hi: gonad === 'streak gonads' },
  ];
  const puberty = gonad === 'streak gonads' ? 'No spontaneous puberty in most: start low-dose estradiol at 11 to 12 years.'
    : gonad === 'testes' && !i.receptor ? 'Breasts grow from testosterone turned into estrogen; little pubic hair; no periods.'
    : gonad === 'ovaries' ? (cah ? 'Periods come if treatment keeps adrenal androgen down.' : 'Breasts at about 10, menarche near 12 to 13.')
    : i.testo ? 'Male puberty.' : 'Hormone replacement needed.';
  const yRisk = i.chrom === 'XY' && gonad === 'streak gonads' ? 'Y material in a streak gonad: tumor risk is high enough to discuss early removal.'
    : i.chrom === 'XY' && !i.receptor ? 'Gonadal cancer 1.3% in a 456-patient review, none before 12 years: removal can wait until puberty is complete.'
    : i.chrom === 'X0' ? 'Test for hidden Y material if there is virilization.' : '';
  return { gonad, uterus, wolff, ext, name, labs, puberty, yRisk, emergency: cah };
}

/* ── Obstruction ── */
export type Block = 'hymen' | 'septum' | 'hemi';
export function obstruct(months: number, loss: number, block: Block) {
  const vol = Math.round(clamp(months, 0, 18) * clamp(loss, 0, 100) * (block === 'hemi' ? 0.5 : 1) * 0.9);
  const cap = block === 'hymen' ? 450 : block === 'septum' ? 260 : 220;
  const vagina = Math.min(vol, cap);
  const uterus = clamp(vol - cap, 0, 120);
  const tubes = Math.max(0, vol - cap - 120);
  const stage = vol === 0 ? 0 : vol < 120 ? 1 : vol < cap ? 2 : tubes > 0 ? 4 : 3;
  return { vol, cap, vagina, uterus, tubes, stage };
}

/* ── Adolescent bleeding ── */
export interface BleedIn { hb: number; pads: number; unstable: boolean; symptoms: boolean; noEstrogen: boolean; under40: boolean; long: boolean; anemia: boolean; family: boolean; procedure: boolean }
export const anemiaGrade = (hb: number) => (hb < 7 ? 'severe' : hb < 10 ? 'moderate' : hb < 12 ? 'mild' : 'none');
export function bleedPlan(i: BleedIn) {
  const grade = anemiaGrade(i.hb);
  const flow = i.pads >= 1 ? 'severe' : i.pads > 0 ? 'moderate' : 'none';
  const transfuse = (i.unstable && (i.pads > 0 || i.hb < 10)) || i.hb < 7 || (i.hb < 8 && i.symptoms);
  const admitWhy = [
    i.unstable && 'unstable vital signs', i.hb < 8 && `hemoglobin ${i.hb.toFixed(1)} g/dL (under 8)`,
    i.hb >= 8 && i.hb < 10 && i.pads > 0 && 'hemoglobin 8 to 10 with ongoing bleeding', i.pads >= 0.5 && 'a soaked pad every 1 to 2 hours or faster',
  ].filter(Boolean) as string[];
  const admit = admitWhy.length > 0;
  const screen = [i.long, i.anemia, i.family, i.procedure].filter(Boolean).length;
  const workup = screen > 0 || i.hb < 10 || flow === 'severe';
  type Reg = 'iv' | 'coc3' | 'coc2' | 'coc1' | 'mpa' | 'neta' | 'watch';
  let reg: Reg;
  if (i.noEstrogen) reg = i.hb < 10 || flow === 'severe' ? 'mpa' : i.hb < 12 || i.pads > 0 ? 'neta' : 'watch';
  else if (i.pads > 0 && (i.unstable || i.hb < 7)) reg = 'iv';
  else if (i.hb < 10 || flow === 'severe') reg = i.pads > 0 ? 'coc3' : 'coc1';
  else if (i.hb < 12) reg = i.pads > 0 ? 'coc2' : 'coc1';
  else reg = i.pads > 0 ? 'coc1' : 'watch';
  return { grade, flow, transfuse, admit, admitWhy, screen, workup, reg, txa: i.under40 ? 650 : 1300 };
}
/** doses per day over 14 days */
export function taper(reg: string): number[] {
  const seq = (a: [number, number][]) => { const o = a.flatMap(([n, d]) => Array.from({ length: d }, () => n)); while (o.length < 14) o.push(a[a.length - 1][0]); return o.slice(0, 14); };
  if (reg === 'coc3') return seq([[3, 3], [2, 2], [1, 9]]);
  if (reg === 'coc2') return seq([[2, 4], [1, 10]]);
  if (reg === 'mpa') return seq([[4, 2], [3, 3], [2, 2], [1, 7]]);
  if (reg === 'iv') return seq([[4, 1], [3, 3], [2, 2], [1, 8]]);
  if (reg === 'watch') return seq([[0, 14]]);
  return seq([[1, 14]]);
}
export const pbac = (p: { light: number; mid: number; full: number; small: number; large: number }) => p.light + 5 * p.mid + 20 * p.full + p.small + 5 * p.large;

/* ── Prepubertal symptoms ── */
export const FINDINGS = [
  { k: 'newborn', l: 'First 2 weeks of life' }, { k: 'blood', l: 'Blood' }, { k: 'foul', l: 'Foul or lasting discharge' }, { k: 'red', l: 'Redness, soreness' },
  { k: 'night', l: 'Itch at night' }, { k: 'white', l: 'White, thin, itchy skin' }, { k: 'ring', l: 'Swollen ring at the urethra' }, { k: 'seal', l: 'Labia joined in the midline' },
  { k: 'void', l: 'Trouble passing urine' }, { k: 'fall', l: 'Witnessed fall or straddle injury' }, { k: 'breast', l: 'Breast tissue or fast growth' }, { k: 'mass', l: 'Tissue or mass from the vagina' },
] as const;
export type Finding = (typeof FINDINGS)[number]['k'];
const CAUSES: { name: string; w: Partial<Record<Finding, number>>; step: string }[] = [
  { name: 'Newborn estrogen withdrawal', w: { newborn: 5, blood: 2, foul: 0 }, step: 'Reassure. No tests: bleeding starts within about 8 days of birth and lasts 3 to 4 days.' },
  { name: 'Nonspecific vulvovaginitis', w: { red: 4, foul: 1, night: 1, void: 1 }, step: 'Front-to-back wiping, cotton underwear, no soap or bubble bath, warm water soaks. Swab the outer opening only if discharge is heavy or foul.' },
  { name: 'Foreign body (often toilet paper)', w: { foul: 4, blood: 3 }, step: 'Saline washout if she tolerates it, otherwise vaginoscopy under anesthesia.' },
  { name: 'Pinworm', w: { night: 5, red: 1 }, step: 'Mebendazole 100 mg once, repeat in 2 weeks; treat the whole household.' },
  { name: 'Lichen sclerosus', w: { white: 6, blood: 1, night: 1, red: 1 }, step: 'High-potency steroid ointment (clobetasol) once or twice daily, then step down. Bruise-like spots can be mistaken for abuse.' },
  { name: 'Urethral prolapse', w: { ring: 6, blood: 2, void: 1 }, step: 'Sitz baths and topical estrogen; treat cough and constipation. Excise only for necrosis or severe bleeding.' },
  { name: 'Labial adhesion', w: { seal: 6, void: 2 }, step: 'No treatment if she voids easily: most open by 6 to 8 years. Short topical estrogen course if urine flow is blocked. Never pull apart.' },
  { name: 'Straddle injury', w: { fall: 6, blood: 2, void: 1 }, step: 'Ice, check that she can void, repeat exam for an expanding hematoma. Exam under anesthesia if bleeding is heavy or the source unseen. The story must fit the injury.' },
  { name: 'Precocious puberty or estrogen source', w: { breast: 5, blood: 2 }, step: 'LH, estradiol, TSH, bone age, pelvic ultrasound.' },
  { name: 'Vaginal tumor (rhabdomyosarcoma)', w: { mass: 6, blood: 2, foul: 1 }, step: 'Same-week MRI and vaginoscopy with biopsy at a pediatric cancer center.' },
];
export function prepubRank(sel: Finding[]) {
  const nb = sel.includes('newborn');
  const list = CAUSES.map((c) => ({ name: c.name, step: c.step, score: sel.reduce((s, f) => s + (c.w[f] ?? 0), 0) * (nb && c.name !== 'Newborn estrogen withdrawal' ? 0.4 : 1) }))
    .filter((c) => c.score > 0 && !(c.name === 'Newborn estrogen withdrawal' && !nb));
  return list.sort((a, b) => b.score - a.score).slice(0, 4);
}

/* ── Pediatric ovarian mass ── */
export interface MassIn { age: number; size: number; solid: boolean; fat: boolean; afp: boolean; hcg: boolean; ldh: boolean; inhibin: boolean; ca125: boolean; testo: boolean; pain: boolean }
export function massCall(i: MassIn) {
  const infant = i.age < 1;
  const marker = (i.afp && !infant) || i.hcg || i.ldh || i.inhibin || i.testo;
  const T: { name: string; s: number; why: string }[] = [
    { name: 'Simple or functional cyst', s: (i.solid || i.fat ? 0 : 6) + (i.size <= 8 && !i.solid && !i.fat ? 2 : 0) - (marker ? 5 : 0), why: 'No solid part, clear markers.' },
    { name: 'Mature teratoma', s: (i.fat ? 9 : i.solid ? 2 : 0) - (marker ? 3 : 0), why: 'Fat or calcium inside. The commonest benign neoplasm of this age.' },
    { name: 'Immature teratoma', s: (i.fat && i.solid ? 3 : 0) + (i.afp && !infant && (i.fat || i.solid) ? 5 : 0), why: 'Mostly solid, AFP may be raised.' },
    { name: 'Yolk sac tumor', s: i.afp && !infant ? (i.fat ? 5 : 9) : 0, why: 'AFP is its marker.' },
    { name: 'Dysgerminoma', s: (i.ldh ? 8 : 0) + (i.solid && i.ldh ? 2 : 0), why: 'LDH is its marker; solid mass.' },
    { name: 'Choriocarcinoma, or a pregnancy', s: i.hcg ? 9 : 0, why: 'hCG is its marker. Rule out pregnancy first at any age after puberty starts.' },
    { name: 'Juvenile granulosa cell tumor', s: (i.inhibin ? 9 : 0) + (i.inhibin && i.age < 10 ? 1 : 0), why: 'Inhibin raised; makes estrogen, so early breast tissue or bleeding.' },
    { name: 'Sertoli-Leydig cell tumor', s: (i.testo ? 8 : 0) + (i.testo && i.afp ? 2 : 0), why: 'Testosterone raised: hair, voice, clitoral growth. AFP may be raised too.' },
    { name: 'Epithelial cystadenoma', s: (i.size > 8 && !i.solid && !i.fat ? 5 : 0) + (i.ca125 ? 2 : 0), why: 'Large thin-walled cyst after menarche. CA-125 is nonspecific.' },
  ];
  const ranked = T.filter((t) => t.s > 0).sort((a, b) => b.s - a.s).slice(0, 4);
  const concern = [i.solid && !i.fat && 'solid part', i.solid && i.fat && 'solid part beside fat', i.size > 8 && 'over 8 cm', marker && 'raised marker'].filter(Boolean) as string[];
  const neonatalBig = infant && i.size > 4;
  return { ranked, concern, marker, infant, neonatalBig, high: concern.length > 0 && !(infant && !i.solid && !marker) };
}

/* ── Visit planner ── */
export function hpvPlan(startAge: number, immuno: boolean) {
  const doses = startAge >= 15 || immuno ? 3 : 2;
  return { doses, times: doses === 2 ? '0 and 6 to 12 months' : '0, 1 to 2 and 6 months' };
}

const typical: PubertyIn = { age: 13, thel: 10.2, pub: 11.6, spurt: 11.5, men: 12.6, rapid: false };
const B: BleedIn = { hb: 11, pads: 0.3, unstable: false, symptoms: false, noEstrogen: false, under40: false, long: false, anemia: false, family: false, procedure: false };
const nG = growthCurve('normal');
export const TESTS: SelfTest[] = [
  ['ag: average girl is on time', pubertyCall(typical).tone === 'ok' ? 1 : 0, 1, 0],
  ['ag: fast thelarche at 7.9 y is worked up', pubertyCall({ ...typical, age: 8, thel: 7.9, pub: null, spurt: null, men: null, rapid: true }).tone === 'stop' ? 1 : 0, 1, 0],
  ['ag: no breast at 13 is delayed', pubertyCall({ age: 13, thel: null, pub: 12, spurt: null, men: null, rapid: false }).flags.thel === 'late' ? 1 : 0, 1, 0],
  ['ag: menarche overdue 3 y after thelarche', pubertyCall({ age: 13.5, thel: 10.5, pub: 11, spurt: 12, men: null, rapid: false }).flags.men === 'late' ? 1 : 0, 1, 0],
  ['ag: bone age delta 9.8 at 7.3', boneAgeDelta(7.3, 9.8), 2.5, 0.001],
  ['ag: central test peak passes 5', gnrhTest({ drive: 80, autonomous: 0, treated: false }).peak >= 5 ? 1 : 0, 1, 0],
  ['ag: prepubertal peak under 5', gnrhTest({ drive: 5, autonomous: 0, treated: false }).peak < 5 ? 1 : 0, 1, 0],
  ['ag: model peak height velocity near 8.3 cm/y', Math.max(...nG.filter((p) => p.t > 8).map((p) => p.v)), 8.3, 0.8],
  ['ag: model adult height, average girl', nG[180].h, 163, 6],
  ['ag: untreated early puberty is shorter', growthCurve('early')[180].h < nG[180].h - 5 ? 1 : 0, 1, 0],
  ['ag: septum 1.0 cm gives 90 degrees', septumAngle(1), 90, 0.5],
  ['ag: retained blood 6 months x 60 mL', obstruct(6, 60, 'hymen').vol, 324, 0.5],
  ['ag: PBAC 4 light 6 half 5 full 2 small 1 large', pbac({ light: 4, mid: 6, full: 5, small: 2, large: 1 }), 141, 0],
  ['ag: Hb 6.8 transfuses', bleedPlan({ ...B, hb: 6.8 }).transfuse ? 1 : 0, 1, 0],
  ['ag: COC taper total in 14 days', taper('coc3').reduce((a, b) => a + b, 0), 22, 0],
  ['ag: AFP raised puts yolk sac first', massCall({ age: 14, size: 10, solid: true, fat: false, afp: true, hcg: false, ldh: false, inhibin: false, ca125: false, testo: false, pain: false }).ranked[0].name === 'Yolk sac tumor' ? 1 : 0, 1, 0],
  ['ag: HPV start at 15 needs 3 doses', hpvPlan(15, false).doses, 3, 0],
];
