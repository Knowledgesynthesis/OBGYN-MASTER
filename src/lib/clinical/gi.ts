import type { SelfTest } from './types';

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
/** Small seeded generator: the same seed always draws the same field. */
export function rng(seed: number) {
  let a = (seed >>> 0) || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/* ───────────── wet mount ───────────── */
export type Dx = 'normal' | 'bv' | 'vvc' | 'trich' | 'atrophy' | 'div';
export type Prep = 'saline' | 'koh';
export type Kind = 'cell' | 'clue' | 'parabasal' | 'wbc' | 'rod' | 'dots' | 'hypha' | 'bud' | 'trich' | 'ghost';
export interface Item { id: number; kind: Kind; x: number; y: number; rot: number; s: number }
export interface DxInfo { name: string; ph: number; whiff: boolean; look: string; cells: string; rx: string; preg: string; partner: string; src: string[] }
export const DXS: Record<Dx, DxInfo> = {
  normal: { name: 'Normal flora', ph: 4.0, whiff: false, look: 'White, clumpy, no odor', cells: 'Flat squamous cells with sharp borders, long lactobacilli, few white cells', rx: 'No treatment. Explain normal discharge and stop douching.', preg: 'No treatment.', partner: 'None.', src: ['gi-phsp', 'gi-vag18'] },
  bv: { name: 'Bacterial vaginosis', ph: 5.2, whiff: true, look: 'Thin, gray, even coat, fishy', cells: 'Clue cells with ragged, dotted borders, short rods everywhere, few lactobacilli, few white cells', rx: 'Metronidazole 500 mg twice daily for 7 days, or 0.75% gel 5 g daily for 5 days, or clindamycin 2% cream 5 g nightly for 7 days.', preg: 'Treat symptoms: the same oral or vaginal regimens. Avoid tinidazole and secnidazole.', partner: 'Recurrent disease and a male partner: treat him at the same time (oral metronidazole plus penile clindamycin cream, 7 days).', src: ['gi-cdcbv', 'gi-stepup'] },
  vvc: { name: 'Vulvovaginal candidiasis', ph: 4.1, whiff: false, look: 'Thick, white, curdy, itchy', cells: 'Budding yeast and branching pseudohyphae; KOH dissolves the other cells and leaves them behind', rx: 'Fluconazole 150 mg once, or a topical azole for 1 to 7 days. Severe: two doses 72 hours apart.', preg: 'Topical azole for 7 days. No oral fluconazole.', partner: 'None, unless he has balanitis.', src: ['gi-cdcvvc'] },
  trich: { name: 'Trichomoniasis', ph: 5.8, whiff: true, look: 'Yellow-green, frothy, sore', cells: 'Pear-shaped flagellates that twitch, many white cells. KOH kills them, so they are seen only in saline', rx: 'Metronidazole 500 mg twice daily for 7 days. Retest in about 3 months.', preg: 'The same 7-day course at any stage. Avoid tinidazole.', partner: 'Treat: metronidazole 2 g once for men.', src: ['gi-cdctrich', 'gi-kissinger18'] },
  atrophy: { name: 'Atrophic vaginitis', ph: 6.0, whiff: false, look: 'Scant, thin, walls pale and dry', cells: 'Small round parabasal cells with large nuclei, no lactobacilli, some white cells', rx: 'Lubricants and moisturizers, then low-dose vaginal estrogen.', preg: 'Not a disease of pregnancy. It can appear while breastfeeding.', partner: 'None.', src: ['gi-vag18', 'gi-div'] },
  div: { name: 'Desquamative inflammatory vaginitis', ph: 6.8, whiff: false, look: 'Heavy, purulent, yellow, painful sex', cells: 'Sheets of white cells and many parabasal cells, no trichomonads, no lactobacilli', rx: 'Clindamycin 2% cream 5 g daily, or hydrocortisone 10% cream 3 to 5 g at bedtime, for 4 to 6 weeks.', preg: 'Rare in pregnancy; ask a vulvovaginal clinic.', partner: 'None.', src: ['gi-div'] },
};
const MIX: Record<Dx, Partial<Record<Kind, number>>> = {
  normal: { cell: 7, rod: 46, wbc: 3 },
  bv: { clue: 6, cell: 1, dots: 80, wbc: 2, rod: 2 },
  vvc: { cell: 5, hypha: 5, bud: 16, rod: 22, wbc: 6 },
  trich: { cell: 4, trich: 8, wbc: 26, dots: 18 },
  atrophy: { parabasal: 14, wbc: 8, dots: 6 },
  div: { parabasal: 12, wbc: 44, cell: 1 },
};
/** A 300 x 300 field. KOH turns epithelium to ghosts and removes everything but yeast. */
export function field(dx: Dx, prep: Prep, seed: number): Item[] {
  const r = rng(seed * 7919 + dx.length * 131 + dx.charCodeAt(0));
  const out: Item[] = []; let id = 0;
  const big: [number, number, number][] = [];
  const place = (R: number): [number, number] => {
    let best: [number, number] = [150, 150]; let bd = -1e9;
    for (let k = 0; k < 24; k++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * (138 - R * 0.6); const p: [number, number] = [150 + d * Math.cos(a), 150 + d * Math.sin(a)];
      const m = big.reduce((q, b) => Math.min(q, Math.hypot(b[0] - p[0], b[1] - p[1]) - b[2] - R), 200);
      if (m > bd) { bd = m; best = p; }
      if (m > 0) break;
    }
    return best;
  };
  (['cell', 'clue', 'parabasal', 'hypha', 'trich', 'bud', 'wbc', 'dots', 'rod'] as Kind[]).forEach((k) => {
    for (let i = 0; i < (MIX[dx][k] ?? 0); i++) {
      const R = k === 'cell' || k === 'clue' ? 25 : k === 'parabasal' ? 13 : k === 'hypha' ? 24 : k === 'trich' ? 10 : 0;
      const [x, y] = place(R || 3);
      if (R) big.push([x, y, R]);
      const kind: Kind = prep === 'koh' && (k === 'cell' || k === 'clue' || k === 'parabasal') ? 'ghost' : k;
      const it: Item = { id: id++, kind, x, y, rot: r() * 360, s: 0.85 + r() * 0.35 };
      if (prep === 'saline' || kind === 'ghost' || k === 'hypha' || k === 'bud') out.push(it);
    }
  });
  return out;
}

/* ───────────── Amsel and Nugent ───────────── */
export const amsel = (discharge: boolean, clue: boolean, ph: number, whiff: boolean) => [discharge, clue, ph > 4.5, whiff].filter(Boolean).length;
/** Morphotypes per oil-immersion field, 0 to 4+. */
export function gradeOf(n: number) { return n <= 0 ? 0 : n < 1 ? 1 : n < 5 ? 2 : n <= 30 ? 3 : 4; }
export function nugent(lacto: number, gard: number, mob: number) {
  const l = 4 - gradeOf(lacto), g = gradeOf(gard), m = [0, 1, 1, 2, 2][gradeOf(mob)];
  const total = l + g + m;
  return { l, g, m, total, call: total >= 7 ? 'bv' as const : total >= 4 ? 'mid' as const : 'normal' as const };
}

/* ───────────── genital ulcer ranking (teaching weights) ───────────── */
export type UlcerId = 'hsv' | 'syph' | 'chancroid' | 'lgv' | 'dono' | 'aphtha';
export interface UlcerIn { pain: boolean; many: boolean; base: 'clean' | 'dirty' | 'beefy' | 'shallow'; firm: boolean; nodes: 'none' | 'firm' | 'tender' | 'bubo'; days: number }
export interface UlcerInfo { name: string; bug: string; test: string; rx: string; partner: string; inc: [number, number]; src: string[] }
export const ULCERS: Record<UlcerId, UlcerInfo> = {
  hsv: { name: 'Genital herpes', bug: 'HSV-1 or HSV-2', test: 'PCR from the base of a fresh lesion, typed', rx: 'First episode: valacyclovir 1 g twice daily or acyclovir 400 mg three times daily for 7 to 10 days', partner: 'Tell partners. Daily suppression lowers transmission.', inc: [2, 12], src: ['gi-cdchsv', 'gi-ulcer20'] },
  syph: { name: 'Primary syphilis', bug: 'Treponema pallidum', test: 'RPR plus treponemal test, darkfield or PCR if available; repeat serology in 2 to 4 weeks if negative', rx: 'Benzathine penicillin G 2.4 million units IM once', partner: 'Treat partners of the past 90 days even if seronegative.', inc: [10, 90], src: ['gi-cdcps', 'gi-syphlab24'] },
  chancroid: { name: 'Chancroid', bug: 'Haemophilus ducreyi', test: 'Clinical, after excluding HSV and syphilis; culture finds under 80%', rx: 'Azithromycin 1 g by mouth once, or ceftriaxone 250 mg IM once', partner: 'Treat contacts from the 10 days before onset.', inc: [3, 7], src: ['gi-cdcchancroid', 'gi-chmsd'] },
  lgv: { name: 'Lymphogranuloma venereum', bug: 'Chlamydia trachomatis L1 to L3', test: 'Chlamydia NAAT from ulcer, node or rectum; serovar typing where offered', rx: 'Doxycycline 100 mg twice daily for 21 days', partner: 'Contacts of the past 60 days: test, and doxycycline for 7 days.', inc: [3, 30], src: ['gi-cdclgv', 'gi-ulcer12'] },
  dono: { name: 'Donovanosis', bug: 'Klebsiella granulomatis', test: 'Donovan bodies on a crush smear or biopsy', rx: 'Azithromycin 1 g weekly (or 500 mg daily) for at least 3 weeks and until healed', partner: 'Examine contacts of the past 60 days.', inc: [56, 84], src: ['gi-cdcdono', 'gi-ulcer12'] },
  aphtha: { name: 'Aphthous or Behçet ulcer', bug: 'Not an infection', test: 'By exclusion: HSV PCR and syphilis serology negative; ask about mouth ulcers, eyes, recent viral illness', rx: 'Pain control and a potent topical steroid', partner: 'None.', inc: [0, 0], src: ['gi-ulcer20'] },
};
export function rankUlcer(u: UlcerIn) {
  const W: Record<UlcerId, [number, string][]> = {
    hsv: [[6, 'commonest cause'], [u.pain ? 3 : -3, u.pain ? 'painful' : 'painless is unusual'], [u.many ? 3 : -1, u.many ? 'several lesions' : 'single lesion'], [u.base === 'shallow' ? 3 : -2, u.base === 'shallow' ? 'shallow base' : 'base does not fit'], [u.firm ? -3 : 0, u.firm ? 'firm edge argues against' : ''], [u.nodes === 'tender' ? 1 : u.nodes === 'bubo' ? -3 : 0, u.nodes === 'tender' ? 'tender nodes in a first episode' : u.nodes === 'bubo' ? 'no buboes' : '']],
    syph: [[4, 'common, dangerous to miss'], [u.pain ? -2 : 4, u.pain ? 'usually painless' : 'painless'], [u.many ? -1 : 2, u.many ? 'usually single' : 'single'], [u.base === 'clean' ? 3 : u.base === 'dirty' ? -2 : 0, u.base === 'clean' ? 'clean base' : u.base === 'dirty' ? 'base too dirty' : ''], [u.firm ? 4 : -2, u.firm ? 'firm, indurated edge' : 'soft edge'], [u.nodes === 'firm' ? 2 : u.nodes === 'bubo' ? -3 : 0, u.nodes === 'firm' ? 'rubbery nodes' : u.nodes === 'bubo' ? 'nodes do not suppurate' : '']],
    chancroid: [[-1, 'rare in the US'], [u.pain ? 3 : -5, u.pain ? 'painful' : 'chancroid hurts'], [u.many ? 1 : 1, 'one or a few'], [u.base === 'dirty' ? 5 : -3, u.base === 'dirty' ? 'ragged, purulent base' : 'base is not purulent'], [u.firm ? -3 : 1, u.firm ? 'edge is soft in chancroid' : 'soft edge'], [u.nodes === 'bubo' ? 3 : u.nodes === 'tender' ? 2 : 0, u.nodes === 'bubo' ? 'suppurating nodes' : u.nodes === 'tender' ? 'tender nodes' : '']],
    lgv: [[-1, 'rare'], [u.pain ? -1 : 1, u.pain ? '' : 'painless papule'], [u.many ? -1 : 1, u.many ? '' : 'single, brief'], [u.base === 'shallow' ? 1 : u.base === 'beefy' ? -2 : 0, u.base === 'shallow' ? 'shallow' : ''], [u.firm ? -2 : 0, ''], [u.nodes === 'bubo' ? 7 : u.nodes === 'tender' ? 2 : -3, u.nodes === 'bubo' ? 'one-sided bubo' : u.nodes === 'tender' ? 'tender nodes' : 'nodes are the main sign']],
    dono: [[-3, 'very rare in the US'], [u.pain ? -4 : 2, u.pain ? 'donovanosis is painless' : 'painless'], [0, ''], [u.base === 'beefy' ? 9 : -4, u.base === 'beefy' ? 'beefy red, bleeds easily' : 'not beefy'], [0, ''], [u.nodes === 'none' ? 2 : -2, u.nodes === 'none' ? 'no true nodes' : 'nodes argue against']],
    aphtha: [[1, 'a diagnosis of exclusion'], [u.pain ? 2 : -4, u.pain ? 'painful' : 'aphthae hurt'], [u.many ? 1 : 0, ''], [u.base === 'clean' ? 1 : u.base === 'shallow' ? 1 : -1, ''], [u.firm ? -2 : 0, ''], [u.nodes === 'none' ? 1 : -1, '']],
  };
  const rows = (Object.keys(W) as UlcerId[]).map((id) => {
    const inc = ULCERS[id].inc;
    const fit = inc[1] === 0 ? 0 : u.days >= inc[0] && u.days <= inc[1] ? 2 : u.days < inc[0] * 0.5 || u.days > inc[1] * 1.5 ? -4 : -1;
    const why: [number, string][] = [...W[id], [fit, fit > 0 ? `timing fits ${inc[0]} to ${inc[1]} days` : fit < 0 ? `timing outside ${inc[0]} to ${inc[1]} days` : '']];
    return { id, raw: why.reduce((a, b) => a + b[0], 0), why: why.filter((w) => w[1] && w[0] !== 0) };
  });
  const tot = rows.reduce((a, b) => a + Math.exp(b.raw / 2.6), 0);
  return rows.map((x) => ({ ...x, p: Math.exp(x.raw / 2.6) / tot })).sort((a, b) => b.p - a.p);
}

/* ───────────── syphilis serology ───────────── */
export const TITERS = [0, 1, 2, 4, 8, 16, 32, 64, 128, 256];
/** Doubling dilutions between two titers; negative means a fall. */
export const dilutions = (from: number, to: number) => (from <= 0 || to <= 0 ? 0 : Math.round(Math.log2(to / from)));
export const titerName = (t: number) => (t <= 0 ? 'nonreactive' : `1:${t}`);
export type Clin = 'none' | 'chancre' | 'secondary' | 'neuro';
export interface SyphIn { algo: 'trad' | 'rev'; trep: boolean; rpr: number; tppa: boolean; clin: Clin; treated: boolean; recent: boolean; preg: boolean; pcn: boolean }
export interface SyphOut { path: string[]; stage: string; tone: 'ok' | 'warn' | 'stop' | 'info'; why: string; rx: string; follow: string; needTppa: boolean; treat: boolean }
export function readSyphilis(i: SyphIn): SyphOut {
  const path: string[] = [];
  const need = i.algo === 'rev' && i.trep && i.rpr === 0;
  const r = i.rpr > 0;
  let trepPos: boolean;
  if (i.algo === 'trad') {
    path.push(`RPR ${titerName(i.rpr)}`);
    if (r) path.push(`Treponemal test ${i.trep ? 'reactive' : 'nonreactive'}`); else path.push('Stop here: no treponemal test is run');
    trepPos = r && i.trep;
  } else {
    path.push(`Treponemal immunoassay ${i.trep ? 'reactive' : 'nonreactive'}`);
    if (i.trep) path.push(`RPR ${titerName(i.rpr)}`); else path.push('Stop here: no RPR is run');
    if (need) path.push(`TP-PA ${i.tppa ? 'reactive' : 'nonreactive'}`);
    trepPos = i.trep && (r || i.tppa);
  }
  const one = 'Benzathine penicillin G 2.4 million units IM once', three = 'Benzathine penicillin G 2.4 million units IM weekly for 3 weeks';
  const iv = 'Aqueous penicillin G 18 to 24 million units a day IV for 10 to 14 days, after a CSF and eye or hearing assessment';
  const allergy = (late: boolean) => (!i.pcn ? '' : i.preg ? ' Penicillin allergy in pregnancy: desensitize, then give it. No other drug protects the fetus.' : late ? ' Allergy: doxycycline 100 mg twice daily for 28 days.' : ' Allergy: doxycycline 100 mg twice daily for 14 days.');
  const base = { path, needTppa: need };
  if (i.clin === 'neuro' && trepPos) return { ...base, treat: true, stage: 'Possible neurologic, eye or ear syphilis', tone: 'stop', why: 'Reactive serology with neurologic, visual or hearing signs. It can happen at any stage.', rx: iv + (i.pcn ? ' Allergy: desensitize, or ceftriaxone with specialist advice.' : ''), follow: 'Titers and clinical review; specialist follow-up.' };
  if (i.clin === 'chancre') return { ...base, treat: true, stage: trepPos ? 'Primary syphilis' : 'Primary syphilis still possible', tone: trepPos ? 'stop' : 'warn', why: trepPos ? 'Typical ulcer with matching serology.' : 'Antibodies can lag the chancre by up to 2 weeks, and RPR misses a third or more of primary disease. A typical ulcer is treated without waiting.', rx: one + '.' + allergy(false), follow: trepPos ? 'RPR at 6 and 12 months: expect a fourfold fall by 12 months.' : 'Repeat both tests in 2 to 4 weeks. Swab the ulcer for HSV PCR.' };
  if (i.clin === 'secondary') {
    if (trepPos && r) return { ...base, treat: true, stage: 'Secondary syphilis', tone: 'stop', why: 'Rash or mucosal signs with both tests reactive.', rx: one + '.' + allergy(false), follow: 'RPR at 6 and 12 months: expect a fourfold fall by 12 months. Warn about fever within 24 hours.' };
    return { ...base, treat: trepPos, stage: r ? 'Rash with a false-positive RPR' : 'Check for prozone', tone: 'warn', why: r ? 'The treponemal test does not confirm it. Look for another cause of the rash.' : 'RPR is reactive in nearly all secondary syphilis. A nonreactive undiluted result can be a prozone.', rx: trepPos ? one + ', once dilution confirms or if follow-up is doubtful.' + allergy(false) : 'None yet.', follow: r ? 'Repeat in 2 to 4 weeks if suspicion stays.' : 'Ask the laboratory to dilute the serum and rerun the RPR.' };
  }
  if (!trepPos) {
    if (i.algo === 'trad' && r) return { ...base, treat: false, stage: 'Biologic false-positive RPR', tone: 'info', why: 'RPR reactive, treponemal test not. Pregnancy, autoimmune disease, injection drug use and other infections do this.', rx: 'None.', follow: 'Repeat in 2 to 4 weeks if exposure was recent. Consider antiphospholipid testing if it lasts.' };
    if (need) return { ...base, treat: false, stage: 'Probable false-positive screen', tone: 'info', why: 'Immunoassay alone reactive. A second treponemal test did not agree.', rx: 'None.', follow: i.recent ? 'Exposure was recent: repeat in 2 to 4 weeks.' : 'No further testing if risk is low.' };
    return { ...base, treat: false, stage: 'No evidence of syphilis', tone: 'ok', why: i.algo === 'trad' ? 'RPR nonreactive. It can miss very early and late latent disease.' : 'Treponemal screen nonreactive. It can miss the first weeks.', rx: i.recent ? 'Known exposure within 90 days: treat now with one dose anyway.' : 'None.', follow: i.recent ? 'Repeat serology in 6 to 12 weeks.' : 'Routine screening.' };
  }
  if (i.treated) return { ...base, treat: false, stage: r ? 'Treated before: compare with the old titer' : 'Past treated syphilis', tone: r ? 'warn' : 'ok', why: r ? 'Treponemal tests stay positive for life. Only the RPR tells: a sustained fourfold rise is reinfection or failure, a low steady titer is serofast.' : 'Treponemal antibody for life, RPR now negative.', rx: r ? 'None if the titer is stable. Retreat for a sustained fourfold rise.' : 'None.', follow: 'Get the earlier results. From now on order an RPR, not a treponemal screen.' };
  if (i.recent) return { ...base, treat: true, stage: 'Early latent syphilis', tone: 'stop', why: 'No signs, and infection within the past year is shown by a known exposure, a seroconversion or earlier symptoms.', rx: one + '.' + allergy(false), follow: 'RPR at 6, 12 and 24 months. Treat partners of the past 90 days.' };
  return { ...base, treat: true, stage: 'Late latent or unknown duration', tone: 'stop', why: 'No signs and no proof that infection began within a year. The RPR is often low or negative here.', rx: three + ' (7.2 million units in all, 7 to 9 days apart).' + (i.preg ? ' In pregnancy a gap over 9 days restarts the course.' : '') + allergy(true), follow: 'RPR at 6, 12 and 24 months: expect a fourfold fall if it began at 1:32 or higher.' };
}
/** Teaching curve of the RPR after treatment, in dilutions below the start, by month. */
export function titerCurve(start: number, kind: 'good' | 'serofast' | 'reinfect'): [number, number][] {
  const s = start > 0 ? Math.log2(start) : 0;
  const out: [number, number][] = [];
  for (let m = 0; m <= 24; m += 1) {
    let y = kind === 'good' ? s - 4 * (1 - Math.exp(-m / 6)) : kind === 'serofast' ? s - 1.2 * (1 - Math.exp(-m / 5)) : m < 9 ? s - 4 * (1 - Math.exp(-m / 6)) : s - 4 * (1 - Math.exp(-9 / 6)) + 4 * (1 - Math.exp(-(m - 9) / 1.6));
    y = clamp(Math.round(y), 0, 9);
    out.push([m, y]);
  }
  return out;
}

/* ───────────── treatment picker ───────────── */
export type Org = 'gc' | 'ct' | 'mgen' | 'tv' | 'hsv' | 'warts';
export const ceftriaxoneMg = (kg: number) => (kg >= 150 ? 1000 : 500);
export interface RxIn { org: Org; kg: number; preg: boolean; allergy: boolean; throat: boolean; ctOut: boolean }
export interface RxOut { drug: string[]; toc: string; retest: string; partner: string; notes: string[]; src: string[] }
export function stiRx(i: RxIn): RxOut {
  if (i.org === 'gc') {
    const dose = ceftriaxoneMg(i.kg);
    const drug = i.allergy
      ? i.preg ? ['No gentamicin in pregnancy: allergy testing or desensitization, then ceftriaxone, with infectious disease advice'] : ['Gentamicin 240 mg IM once', 'Azithromycin 2 g by mouth once']
      : [`Ceftriaxone ${dose === 1000 ? '1 g' : '500 mg'} IM once`];
    if (!i.ctOut && !(i.allergy && !i.preg)) drug.push(i.preg ? 'Azithromycin 1 g by mouth once, for possible chlamydia' : 'Doxycycline 100 mg twice daily for 7 days, for possible chlamydia');
    return { drug, toc: i.throat ? 'Throat: NAAT or culture at 7 to 14 days' : 'Not needed for cervix or rectum', retest: '3 months', partner: 'Past 60 days. EPT: cefixime 800 mg once, plus doxycycline if chlamydia is possible', notes: [`${i.kg} kg is ${dose === 1000 ? 'at or above' : 'below'} the 150 kg cut.`, ...(i.allergy && i.throat ? ['Nothing but ceftriaxone is reliable in the throat: ask an infectious disease specialist.'] : []), 'Zoliflodacin and gepotidacin (approved December 2025) are for patients who cannot have ceftriaxone; neither is proven for the throat.'], src: ['gi-cdcgc', 'gi-fdagc'] };
  }
  if (i.org === 'ct') return { drug: i.preg ? ['Azithromycin 1 g by mouth once', i.allergy ? 'Beta-lactam allergy: do not use the amoxicillin alternative' : 'Alternative: amoxicillin 500 mg three times daily for 7 days'] : ['Doxycycline 100 mg twice daily for 7 days', 'Alternative: azithromycin 1 g once'], toc: i.preg ? 'NAAT about 4 weeks after treatment' : 'Not needed; never before 4 weeks', retest: i.preg ? '3 months, and in the third trimester if at risk' : '3 months', partner: 'Past 60 days. EPT: doxycycline 100 mg twice daily for 7 days', notes: ['Weight and beta-lactam allergy do not change the main regimen.', ...(i.preg ? ['Untreated, the baby can get conjunctivitis or pneumonia: topic sti-pregnancy.'] : [])], src: ['gi-cdcct'] };
  if (i.org === 'mgen') return { drug: i.preg ? ['Doxycycline and moxifloxacin are generally avoided in pregnancy: get infectious disease advice before treating'] : ['Doxycycline 100 mg twice daily for 7 days, then', 'moxifloxacin 400 mg daily for 7 days', 'If proven macrolide sensitive: azithromycin 1 g, then 500 mg daily for 3 days, in place of moxifloxacin'], toc: 'Not needed after moxifloxacin; at 21 days if azithromycin was used', retest: 'No fixed date', partner: 'Test and treat partners of patients with symptoms', notes: ['With PID: moxifloxacin for 14 days.', 'Do not screen people without symptoms.'], src: ['gi-cdcmgen'] };
  if (i.org === 'tv') return { drug: ['Metronidazole 500 mg twice daily for 7 days', i.preg ? 'Tinidazole is avoided in pregnancy' : 'Alternative: tinidazole 2 g once'], toc: 'None; a NAAT within 3 weeks can mislead', retest: 'About 3 months', partner: 'Treat: metronidazole 2 g once for men', notes: ['Avoiding alcohol is unnecessary.', 'A true nitroimidazole allergy is managed by desensitization.'], src: ['gi-cdctrich', 'gi-kissinger18'] };
  if (i.org === 'hsv') return { drug: ['First episode: valacyclovir 1 g twice daily for 7 to 10 days', i.preg ? 'From 36 weeks: valacyclovir 500 mg twice daily or acyclovir 400 mg three times daily until birth' : 'Suppression: valacyclovir 500 mg or 1 g daily'], toc: 'None', retest: 'None; test for HIV and syphilis now', partner: 'Tell partners; condoms and daily suppression lower transmission', notes: i.preg ? ['Lesions or prodrome when labor starts: cesarean. A first episode near term carries the highest risk to the baby.'] : ['Recurrences: valacyclovir 500 mg twice daily for 3 days at the first tingle.'], src: ['gi-cdchsv'] };
  return { drug: i.preg ? ['Cryotherapy, trichloroacetic acid 80 to 90%, or removal', 'No podofilox, sinecatechins or podophyllin; avoid imiquimod'] : ['Imiquimod 5% three nights a week, up to 16 weeks', 'or podofilox 0.5% twice daily 3 days on, 4 off, up to 4 cycles', 'or cryotherapy or trichloroacetic acid in clinic'], toc: 'None', retest: 'Look again within 3 months: recurrence is common then', partner: 'No treatment without warts', notes: ['Offer HPV vaccine if she has not finished it.', ...(i.preg ? ['Warts are no reason for cesarean unless they block the outlet.'] : [])], src: ['gi-cdcwarts'] };
}

/* ───────────── pelvic pain engine (teaching weights) ───────────── */
export type PainId = 'ectopic' | 'torsion' | 'pid' | 'toa' | 'rupture' | 'appy' | 'stone' | 'uti' | 'other';
export interface PainIn { age: number; hcg: boolean; onset: 'sudden' | 'gradual' | 'waves'; side: 'left' | 'right' | 'both'; vomit: boolean; fever: boolean; cmt: boolean; discharge: boolean; rlq: boolean; hematuria: boolean; shock: boolean; mid: boolean; sex: boolean; scan: 'none' | 'normal' | 'bigovary' | 'complex' | 'fluid' | 'iup' }
export const PAIN_NAMES: Record<PainId, string> = { ectopic: 'Ectopic pregnancy', torsion: 'Adnexal torsion', pid: 'PID', toa: 'Tubo-ovarian abscess', rupture: 'Ruptured cyst', appy: 'Appendicitis', stone: 'Ureteral stone', uti: 'Urinary infection', other: 'Bowel or muscle pain' };
export function rankPain(i: PainIn) {
  const A: Record<PainId, [number, string][]> = {
    ectopic: [[i.hcg ? 6 : -30, i.hcg ? 'positive hCG' : 'hCG negative'], [i.hcg && i.scan === 'iup' ? -9 : 0, 'pregnancy seen in the uterus'], [i.hcg && i.scan === 'fluid' ? 4 : 0, 'free fluid with an empty uterus'], [i.hcg && i.scan === 'complex' ? 3 : 0, 'adnexal mass with a positive test'], [i.shock ? 3 : 0, 'shock'], [i.side !== 'both' ? 1 : 0, 'one-sided']],
    torsion: [[0.5, ''], [i.onset === 'sudden' ? 3 : i.onset === 'waves' ? 2 : -2, i.onset === 'gradual' ? 'gradual onset is unusual' : i.onset === 'waves' ? 'comes and goes' : 'sudden onset'], [i.vomit ? 3 : -0.5, i.vomit ? 'vomiting' : ''], [i.side !== 'both' ? 1.5 : -2, i.side !== 'both' ? 'one-sided' : 'both sides'], [i.fever ? -1.5 : 0, 'fever argues against'], [i.scan === 'bigovary' ? 6 : i.scan === 'normal' ? -2 : 0, i.scan === 'bigovary' ? 'swollen ovary, follicles at the rim' : 'normal scan lowers it, does not exclude it'], [i.discharge ? -1.5 : 0, 'discharge']],
    pid: [[0, ''], [i.sex ? 0 : -9, 'never had sex'], [i.cmt ? 4 : -2.5, i.cmt ? 'cervical, uterine or adnexal tenderness' : 'no tenderness on examination'], [i.discharge ? 2.5 : 0, 'mucopurulent discharge'], [i.fever ? 1.5 : 0, 'fever'], [i.onset === 'gradual' ? 2 : -1.5, i.onset === 'gradual' ? 'gradual onset' : 'sudden onset is unusual'], [i.side === 'both' ? 1.5 : -0.5, i.side === 'both' ? 'both sides' : ''], [i.hcg ? -3 : 0, 'rare in pregnancy'], [i.age <= 25 ? 0.5 : i.age > 50 ? -3 : 0, i.age <= 25 ? 'age 25 or under' : 'after menopause'], [i.scan === 'complex' ? -3 : 0, 'mass points to abscess']],
    toa: [[-3, ''], [i.sex ? 0 : -6, 'never had sex'], [i.scan === 'complex' ? 10 : i.scan === 'normal' ? -6 : 0, i.scan === 'complex' ? 'thick-walled complex mass' : 'no mass on scan'], [i.fever ? 2 : 0, 'fever'], [i.cmt ? 2 : -1, i.cmt ? 'pelvic tenderness' : ''], [i.discharge ? 1 : 0, 'discharge'], [i.onset === 'gradual' ? 1 : -1, i.onset === 'gradual' ? 'gradual onset' : ''], [i.hcg ? -4 : 0, 'rare in pregnancy']],
    rupture: [[0.5, ''], [i.onset === 'sudden' ? 2.5 : -2, i.onset === 'sudden' ? 'sudden onset' : 'not sudden'], [i.mid ? 2 : 0, 'second half of the cycle'], [i.scan === 'fluid' ? 5 : i.scan === 'normal' ? -1 : 0, i.scan === 'fluid' ? 'free fluid' : ''], [i.vomit ? -1 : 0, 'vomiting is less usual'], [i.fever ? -2 : 0, 'fever'], [i.shock ? 1.5 : 0, 'shock'], [i.age < 10 || i.age > 52 ? -4 : 0, 'no ovulation at this age'], [i.hcg ? -2 : 0, 'ectopic comes first']],
    appy: [[0.5, ''], [i.rlq ? 4 : -2.5, i.rlq ? 'right lower quadrant guarding' : 'no focal guarding'], [i.side === 'left' ? -3 : i.side === 'right' ? 1.5 : 0, i.side === 'left' ? 'left side' : 'right side'], [i.fever ? 1.5 : 0, 'fever'], [i.vomit ? 1 : 0, 'vomiting'], [i.onset === 'gradual' ? 2 : -1, i.onset === 'gradual' ? 'builds over hours' : ''], [i.cmt && i.discharge ? -1.5 : 0, 'pelvic signs'], [i.scan === 'bigovary' || i.scan === 'complex' ? -1.5 : 0, 'scan points elsewhere']],
    stone: [[-0.5, ''], [i.hematuria ? 4.5 : -2.5, i.hematuria ? 'blood in urine' : 'no blood in urine'], [i.onset === 'waves' ? 2.5 : 0, 'pain in waves'], [i.vomit ? 1 : 0, 'vomiting'], [i.side === 'both' ? -2 : 0.5, i.side === 'both' ? 'both sides' : ''], [i.cmt ? -2 : 0, 'pelvic tenderness'], [i.rlq ? -1.5 : 0, 'guarding']],
    uti: [[-0.5, ''], [i.hematuria ? 1.5 : 0, 'blood in urine'], [i.fever ? 0.5 : 0, ''], [i.onset === 'sudden' ? -2 : 0.5, i.onset === 'sudden' ? 'too sudden' : ''], [i.cmt ? -2 : 0, 'pelvic tenderness'], [i.vomit ? -0.5 : 0, '']],
    other: [[1, 'common when nothing else fits'], [i.cmt || i.rlq || i.shock || i.fever ? -2.5 : 0, 'abnormal findings need a cause'], [i.scan === 'normal' ? 2 : 0, 'normal scan']],
  };
  const rows = (Object.keys(A) as PainId[]).map((id) => ({ id, raw: A[id].reduce((s, x) => s + x[0], 0), why: A[id].filter((x) => x[1] && x[0] !== 0) }));
  const tot = rows.reduce((a, b) => a + Math.exp(b.raw / 2.4), 0);
  return rows.map((x) => ({ ...x, p: Math.exp(x.raw / 2.4) / tot })).sort((a, b) => b.p - a.p);
}
export interface PainPlan { tone: 'ok' | 'warn' | 'stop' | 'info'; title: string; body: string }
export function painPlan(i: PainIn): PainPlan {
  const r = rankPain(i); const top = r[0].id; const tor = r.find((x) => x.id === 'torsion')!.p;
  if (i.shock) return { tone: 'stop', title: 'Operating room, now', body: `Shock with pelvic pain is bleeding or sepsis. Two large lines, blood, bedside scan for free fluid${i.hcg ? '. With a positive hCG this is a ruptured ectopic until seen otherwise' : ''}. Do not send her to a scanner.` };
  if (i.hcg && i.scan === 'none') return { tone: 'stop', title: 'Transvaginal ultrasound now', body: 'Positive hCG and pain: find the pregnancy. An empty uterus is ectopic until proven otherwise (topic ectopic).' };
  if (i.scan === 'none') return { tone: tor > 0.25 ? 'stop' : 'warn', title: top !== 'stone' && tor > 0.25 ? 'Urgent pelvic ultrasound, and call gynecology in parallel' : top === 'pid' && i.cmt ? 'Treat for PID today; scan if an abscess is possible' : top === 'appy' ? 'Ultrasound first, then CT if unclear' : top === 'stone' ? 'Renal ultrasound or low-dose CT, and look at the ovary too' : 'Pelvic ultrasound next', body: top !== 'stone' && tor > 0.25 ? 'The story fits torsion. A scan supports the decision; it should not delay the operation.' : top === 'pid' && i.cmt ? 'She meets the criteria. Ceftriaxone 500 mg IM once, doxycycline and metronidazole for 14 days, review at 72 hours.' : top === 'stone' ? 'Pain in waves with vomiting is shared by stone and torsion. Blood in the urine tips it toward the stone.' : 'Transvaginal for a gynecologic cause; transabdominal if she has never had sex.' };
  if (top === 'ectopic') return { tone: 'stop', title: 'Treat as ectopic pregnancy', body: 'Go to topic ectopic for methotrexate or surgery. Unstable patients go straight to the operating room.' };
  if (top === 'torsion' || tor > 0.35) return { tone: 'stop', title: 'Diagnostic laparoscopy, tonight', body: 'Untwist and keep the ovary. Arterial flow on Doppler does not change this plan, and neither does a normal-looking scan with a convincing story.' };
  if (top === 'toa') return { tone: 'stop', title: 'Admit: IV antibiotics, plan drainage', body: 'Large abscesses (5.5 to 6 cm or more) often fail antibiotics alone. After menopause look for cancer.' };
  if (top === 'pid') return { tone: 'warn', title: 'Treat for PID today', body: 'Ceftriaxone 500 mg IM once, doxycycline and metronidazole for 14 days. Review at 72 hours. Use the regimen tool for admission criteria.' };
  if (top === 'rupture') return { tone: 'warn', title: 'Observe, repeat the hemoglobin in 4 to 6 hours', body: 'Most settle: 79% of women with a bleeding corpus luteum needed no surgery. Laparoscopy for a falling count, worse pain or a large collection.' };
  if (top === 'appy') return { tone: 'stop', title: 'Surgical consult', body: i.hcg ? 'Pregnant: ultrasound, then MRI.' : 'Ultrasound, then CT if it stays unclear (sensitivity 86 to 100%). Appendicitis next to a pelvic organ can cause cervical motion tenderness.' };
  if (top === 'stone') return { tone: 'info', title: 'Low-dose CT or renal ultrasound', body: 'Pain control. Fever with an obstructed kidney is an emergency. In pregnancy use ultrasound.' };
  if (top === 'uti') return { tone: 'info', title: 'Urinalysis and culture', body: 'Treat cystitis; look again if pain is one-sided or she vomits.' };
  return { tone: 'ok', title: 'No dangerous pattern now', body: 'Recheck in hours, not days. Pain that comes and goes with vomiting is torsion that untwisted itself: tell her to return at once if it is back.' };
}

/* ───────────── torsion model (teaching curve) ───────────── */
export const lymph = (deg: number) => 1 / (1 + Math.exp((deg - 150) / 35));
export const vein = (deg: number) => 1 / (1 + Math.exp((deg - 240) / 45));
export const artery = (deg: number) => 1 / (1 + Math.exp((deg - 560) / 70));
export function torsionState(deg: number, hours: number) {
  const d = clamp(deg, 0, 1080), h = clamp(hours, 0, 72);
  const L = lymph(d), V = vein(d), A = artery(d);
    const swell = 1 + (1 - V) * (1 - Math.exp(-h / 8)) * (2.5 + 4 * A);
  const ischemia = clamp((1 - A) * 0.75 + (1 - V) * 0.25, 0, 1);
  /* share of ovary lost: slow in the first day, then climbing; never drawn as certain */
  const loss = clamp(ischemia * 0.8 / (1 + Math.exp(-(h - 40) / 9)), 0, 0.8);
  const stage = d < 90 ? 'Untwisted' : V > 0.55 ? 'Loose twist: lymph slows, pain may come and go' : A > 0.5 ? 'Veins shut, artery open: the ovary swells' : 'Artery failing: ischemia';
  return { L, V, A, swell, loss, stage, turns: d / 360, volume: Math.round(7 * swell), whirl: d >= 180 };
}

/* ───────────── PID ───────────── */
export interface PidIn { pain: boolean; other: boolean; cmt: boolean; uterine: boolean; adnexal: boolean; support: number; surg: boolean; toa: boolean; preg: boolean; severe: boolean; oral: boolean; failed: boolean; allergy: boolean; iud: boolean; kg: number; gc: boolean }
export function pidPlan(i: PidIn) {
  const signs = [i.cmt, i.uterine, i.adnexal].filter(Boolean).length;
  const meets = i.pain && !i.other && signs > 0;
  const admit = [i.surg && 'surgical emergency not excluded', i.toa && 'tubo-ovarian abscess', i.preg && 'pregnancy', i.severe && 'severe illness, vomiting or fever above 38.5 °C', i.oral && 'cannot take or follow oral drugs', i.failed && 'no response to oral treatment'].filter(Boolean) as string[];
  const inpt = admit.length > 0;
  const dose = i.gc && i.kg >= 150 ? '1 g' : '500 mg';
  const drugs = inpt
    ? i.allergy ? ['Clindamycin 900 mg IV every 8 hours', 'Gentamicin 2 mg/kg load, then 1.5 mg/kg every 8 hours (or 3 to 5 mg/kg once daily)', ...(i.preg ? ['Pregnant: infectious disease and obstetric advice; no doxycycline'] : [])]
      : i.preg ? ['Ceftriaxone 1 g IV every 24 hours', 'Doxycycline is usually avoided in pregnancy', 'Metronidazole 500 mg every 12 hours', 'Infectious disease and obstetric advice on chlamydia cover']
        : ['Ceftriaxone 1 g IV every 24 hours', 'Doxycycline 100 mg by mouth or IV every 12 hours', 'Metronidazole 500 mg by mouth or IV every 12 hours', 'Oral doxycycline plus metronidazole after 24 to 48 hours of improvement, 14 days in all']
    : i.allergy ? ['Gonorrhea test first; use this only if the risk is low', 'Levofloxacin 500 mg daily or moxifloxacin 400 mg daily for 14 days', 'Metronidazole 500 mg twice daily for 14 days (with levofloxacin)']
      : [`Ceftriaxone ${dose} IM once`, 'Doxycycline 100 mg twice daily for 14 days', 'Metronidazole 500 mg twice daily for 14 days'];
  return { signs, meets, admit, inpt, drugs };
}

export const TESTS: SelfTest[] = [
  ['Nugent: 20 lactobacilli, 0, 0 = 1', nugent(20, 0, 0).total, 1, 0],
  ['Nugent: none, over 30 Gardnerella, 3 curved = 4+4+1', nugent(0, 40, 3).total, 9, 0],
  ['Nugent: 3 lactobacilli, 3 Gardnerella, 0 = 2+2', nugent(3, 3, 0).total, 4, 0],
  ['Amsel: discharge, no clue cells, pH 5.0, whiff = 3', amsel(true, false, 5.0, true), 3, 0],
  ['Amsel: pH exactly 4.5 does not count', amsel(true, true, 4.5, false), 2, 0],
  ['RPR 1:64 to 1:16 is 2 dilutions down', dilutions(64, 16), -2, 0],
  ['RPR 1:4 to 1:32 is 3 dilutions up', dilutions(4, 32), 3, 0],
  ['Ceftriaxone at 149 kg', ceftriaxoneMg(149), 500, 0],
  ['Ceftriaxone at 150 kg', ceftriaxoneMg(150), 1000, 0],
  ['Pain probabilities sum to 1', rankPain({ age: 20, hcg: false, onset: 'sudden', side: 'right', vomit: true, fever: false, cmt: false, discharge: false, rlq: false, hematuria: false, shock: false, mid: false, sex: true, scan: 'bigovary' }).reduce((a, b) => a + b.p, 0), 1, 1e-9],
  ['At 360 degrees the vein has failed before the artery', artery(360) - vein(360), 0.88, 0.03],
];
