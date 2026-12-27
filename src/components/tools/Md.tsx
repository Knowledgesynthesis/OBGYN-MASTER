/* eslint-disable react-refresh/only-export-components */
import { useState, type ReactElement, type ReactNode } from 'react';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot, type Scale } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ASM, BACKGROUND_MCM, CARPREG, CO_WK, HR_WK, MWHO, OGTT, PHASES, PUQE_Q, PV_WK, SLOTS, SVR_WK, SWANSEA_LABELS, UNITS_PER_KG,
  adjustInsulin, anemiaCut, cardiacDefectRate, carpreg, clamp, fetalInsulin, fullDose, gradient, icpBand, icpPlan, icpStillbirth,
  insulinPlan, interp, ironDeficit, liverRank, lmwhPlan, neuraxialHold, newbornCut, newbornGlucose, plateletCause, puqe, readOgtt, readTsh,
  step10, swansea, tshRange,
  type CarpregKey, type Criteria, type Dose, type Ft4, type Hist, type LiverDx, type LiverIn, type Mwho, type Slot, type Thromb, type Valve,
} from '@/lib/clinical/md';

/* ═════════ shared pieces ═════════ */
function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>
      ))}
    </div>
  );
}
function Chips<T extends string>({ items, on, toggle, label }: { items: { k: T; label: string }[]; on: readonly T[]; toggle: (k: T) => void; label: string }) {
  return (
    <div role="group" aria-label={label}>
      <div className="mb-1 text-sm font-medium">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((i) => (
          <button key={i.k} type="button" aria-pressed={on.includes(i.k)} onClick={() => toggle(i.k)}
            className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', on.includes(i.k) ? 'border-primary bg-primary/15' : 'hover:bg-muted')}>
            {on.includes(i.k) ? '\u2713 ' : ''}{i.label}
          </button>
        ))}
      </div>
    </div>
  );
}
function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span>
    </div>
  );
}
const flip = <T,>(a: readonly T[], k: T) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]);
/** Smooth curve through points (Catmull-Rom), sampled for the plot. */
function smooth(p: [number, number][]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < 12; j++) {
      const t = j / 12;
      const y = 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t * t + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t * t * t);
      out.push([b[0] + (c[0] - b[0]) * t, y]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
}
const wk = (g: number) => `${Math.floor(g)}+${Math.round((g - Math.floor(g)) * 7)}`;

/* ═════════ 1. ogtt-lab ═════════ */
const CRIT_HUE: Record<Criteria, number> = { one: 205, cc: 25, nddg: 280 };
function OgttLab() {
  const [v, setV] = useState([93, 188, 149, 121]);
  const [show, setShow] = useState<Criteria>('cc');
  const set = (i: number, n: number) => setV(v.map((x, k) => (k === i ? n : x)));
  const keys: Criteria[] = ['one', 'cc', 'nddg'];
  const reads = keys.map((k) => ({ k, r: readOgtt(k, v) }));
  const cur = readOgtt(show, v);
  const [one, cc, nd] = reads.map((x) => x.r);
  const line = smooth(v.map((y, x) => [x, y] as [number, number]));
  let title = 'All three agree: no GDM';
  let tone: 'ok' | 'warn' | 'stop' | 'info' = 'ok';
  let body = 'No value reaches a cutoff in any set. Continue usual care.';
  if (one.overt) { tone = 'stop'; title = 'Overt diabetes range'; body = 'Fasting 126 mg/dL or more is diabetes that pregnancy found, not GDM. Confirm with A1C, check eyes and kidneys, and start insulin.'; }
  else if (one.gdm && cc.gdm && nd.gdm) { tone = 'stop'; title = 'All three agree: GDM'; body = 'Start diet, four checks a day and a review within 1 to 2 weeks.'; }
  else if (cc.gdm) { tone = 'warn'; title = one.gdm ? 'GDM by one-step and Carpenter-Coustan, not by NDDG' : 'GDM by Carpenter-Coustan only'; body = 'NDDG cutoffs sit 5 to 10 mg/dL higher. They come from the same old data, converted from whole blood to plasma with a different factor. US services mostly use Carpenter-Coustan; use the set your laboratory names, never a mix.'; }
  else if (cc.n === 1) { tone = 'warn'; title = `${one.gdm ? 'Discordant: one-step says GDM, two-step says no' : 'One abnormal value: not GDM by two-step'}`; body = 'The two-step test needs two values. This is not "impaired glucose tolerance". Risk is continuous, so she sits above a normal test: give diet advice and check a week of glucose, repeat the test in about 4 weeks, or treat, as your service has decided.'; }
  else if (one.gdm) { tone = 'warn'; title = 'GDM by one-step only'; body = 'The 75 g cutoffs are lower and one value is enough. They were set where the HAPO odds of a large baby reached 1.75 times the average, not at a natural break. In the trials, using the lower cutoffs doubled diagnoses and did not lower the overall rate of large babies.'; }
  return (
    <Frame id="ogtt-lab" title="Glucose tolerance lab" sub="One set of numbers, three rule books. Move a value and watch who changes their mind." src={['md-aafp23', 'md-ada26', 'md-hillier', 'md-gems']}>
      <Presets items={[{ l: 'One abnormal value', v: [93, 188, 149, 121] }, { l: 'Clear GDM', v: [108, 214, 182, 151] }, { l: 'Fasting only', v: [97, 158, 131, 104] }, { l: 'Normal', v: [82, 138, 117, 96] }, { l: 'CC yes, NDDG no', v: [98, 186, 150, 118] }]} onPick={setV} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <Plot x={[0, 3]} y={[60, 260]} xTicks={[0, 1, 2, 3]} yTicks={[80, 120, 160, 200, 240]} xLabel="Hours after the glucose drink" yLabel="mg/dL" title={`Glucose curve ${v.join(', ')} mg/dL against ${OGTT[show].name} cutoffs`}>
            {(sx: Scale, sy: Scale) => (
              <g>
                <path d={`${pathOf(line, sx, sy)} L${sx(3)},${sy(60)} L${sx(0)},${sy(60)} Z`} fill={`hsl(${CRIT_HUE[show]} 70% 50% / .12)`} />
                <path d={pathOf(line, sx, sy)} fill="none" stroke="currentColor" strokeWidth={2.2} />
                {keys.map((k) => OGTT[k].cut.map((c, i) => (
                  <line key={`${k}${i}`} x1={sx(i) - (i ? 13 : 0)} x2={sx(i) + (i < 3 ? 13 : 0)} y1={sy(c)} y2={sy(c)} stroke={`hsl(${CRIT_HUE[k]} 75% 50%)`} strokeWidth={k === show ? 3.5 : 1.3} strokeOpacity={k === show ? 1 : 0.45} />
                )))}
                {v.map((y, i) => (
                  <g key={`p${i}`}>
                    <circle cx={sx(i)} cy={sy(y)} r={5} fill={cur.hits[i] ? 'hsl(350 75% 50%)' : 'hsl(150 60% 40%)'} stroke="hsl(var(--background))" strokeWidth={1.5} />
                    <text x={sx(i) + (i === 3 ? -8 : 8)} y={sy(y) - 8} fontSize={10} fontWeight={700} textAnchor={i === 3 ? 'end' : 'start'} fill="currentColor">{y}{cur.hits[i] ? ' high' : ''}</text>
                  </g>
                ))}
              </g>
            )}
          </Plot>
          <Segmented label="Cutoffs drawn in bold" value={show} onChange={setShow} options={keys.map((k) => ({ v: k, l: OGTT[k].name }))} />
        </div>
        <div className="space-y-2">
          <Slider label="Fasting" value={v[0]} min={70} max={140} unit=" mg/dL" onChange={(n) => set(0, n)} />
          <Slider label="1 hour" value={v[1]} min={90} max={250} unit=" mg/dL" onChange={(n) => set(1, n)} />
          <Slider label="2 hours" value={v[2]} min={80} max={240} unit=" mg/dL" onChange={(n) => set(2, n)} />
          <Slider label="3 hours (100 g test only)" value={v[3]} min={60} max={220} unit=" mg/dL" onChange={(n) => set(3, n)} />
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {reads.map(({ k, r }) => (
          <div key={k} className="rounded-xl border p-2.5 text-sm" style={{ borderColor: `hsl(${CRIT_HUE[k]} 60% 50% / .6)` }}>
            <div className="flex items-baseline justify-between"><b>{OGTT[k].name}</b><span className="text-xs text-muted-foreground">{OGTT[k].load}</span></div>
            <div className="mt-1 text-xs tabular-nums">{OGTT[k].cut.map((c, i) => <span key={i} className={cn('mr-2', r.hits[i] && 'font-bold')}>{i} h: {'\u2265'}{c}{r.hits[i] ? ' \u2717' : ' \u2713'}</span>)}</div>
            <div className="mt-1 font-semibold">{r.n} abnormal, needs {OGTT[k].need}: {r.gdm ? 'GDM' : 'not GDM'}</div>
          </div>
        ))}
      </div>
      <div className="mt-3"><Verdict tone={tone} title={title}>{body}</Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">In practice a woman drinks either 75 g or 100 g, and the larger load runs higher at 2 h. The side-by-side reading shows the rules, not a way to run both tests at once.</p>
    </Frame>
  );
}

/* ═════════ 2. insulin-lab ═════════ */
function InsulinLab() {
  const [kg, setKg] = useState(86);
  const [tri, setTri] = useState<'1' | '2' | '3'>('3');
  const [on, setOn] = useState(true);
  const [log, setLog] = useState<Record<Slot, number>>({ fasting: 88, breakfast: 168, lunch: 132, dinner: 128 });
  const t = Number(tri) as 1 | 2 | 3;
  const p = insulinPlan(kg, t);
  const a = adjustInsulin(log);
  const units: Record<Slot, number> = { fasting: p.pmNph, breakfast: p.amRapid, lunch: p.amNph, dinner: p.pmRapid };
  const st = step10(units[a.slot.k]);
  const highs = SLOTS.filter((s) => log[s.k] >= s.target);
  const doses = [
    { l: 'Morning rapid', u: p.amRapid, t0: 7, d: 4, hue: 350 }, { l: 'Morning NPH', u: p.amNph, t0: 7, d: 12, hue: 35 },
    { l: 'Dinner rapid', u: p.pmRapid, t0: 18, d: 4, hue: 205 }, { l: 'Bedtime NPH', u: p.pmNph, t0: 22, d: 12, hue: 265 },
  ];
  const act = (u: number, t0: number, d: number, h: number) => { const x = (h - t0) / d; return x <= 0 || x >= 1 ? 0 : (u / d) * 6.75 * x * (1 - x) * (1 - x) * 1.8; };
  const hrs = Array.from({ length: 97 }, (_, i) => 6 + i / 4);
  const peak = Math.max(...doses.map((d) => Math.max(...hrs.map((h) => act(d.u, d.t0, d.d, h)))), 1);
  const slotHue: Record<Slot, number> = { fasting: 265, breakfast: 350, lunch: 35, dinner: 205 };
  let tone: 'ok' | 'warn' | 'stop' | 'info' = 'ok', title = 'In target: change nothing', body = 'Four values in range. Review the log weekly; need rises about 5% a week in the third trimester.';
  if (!on) {
    if (a.kind === 'down') { tone = 'info'; title = 'A low value without insulin'; body = 'Ask about skipped meals. She does not need medication for this.'; }
    else if (highs.length === 0) { title = 'Diet is working'; body = 'Diet-controlled GDM: no extra fetal testing for glucose alone, delivery 39+0 to 40+6.'; }
    else if (highs.length === 1 && highs[0].k === 'fasting') { tone = 'warn'; title = 'Fasting only: basal insulin at bedtime'; body = `She does not need the full split. Start with bedtime basal insulin, for example about 0.2 units/kg (${Math.round(kg * 0.2)} units), and move it by 10% every 2 to 3 days.`; }
    else if (highs.length === 1) { tone = 'warn'; title = `${highs[0].label} only: treat that meal`; body = 'First look at that meal\u2019s carbohydrate. If it stays high, give a small rapid dose just before it.'; }
    else { tone = 'warn'; title = 'High across the day: start the full split below'; body = `${UNITS_PER_KG[t - 1]} units/kg x ${kg} kg = ${p.total} units a day.`; }
  } else if (a.kind === 'down') { tone = 'stop'; title = `Low value: reduce ${a.slot.dose}`; body = `${log[a.slot.k]} mg/dL at "${a.slot.label.toLowerCase()}". Take ${st} units or more off ${a.slot.dose} before you raise anything else, and check for a skipped snack.`; }
  else if (a.kind === 'up') { tone = 'warn'; title = `Raise ${a.slot.dose} by about ${st} units`; body = `${a.slot.label} is ${log[a.slot.k]} mg/dL (target below ${a.slot.target}). ${a.slot.k === 'fasting' ? 'Fix the fasting value first: it lifts the whole day.' : 'This dose is the one that peaks at that time.'} Change one dose, wait 2 to 3 days, look again.`; }
  return (
    <Frame id="insulin-lab" title="Insulin lab" sub="Work out the starting dose, then let the log tell you which injection to change." src={['md-insulin', 'md-aafp23', 'md-ada26']}>
      <Presets items={[
        { l: 'Breakfast spike', v: { on: true, log: { fasting: 88, breakfast: 168, lunch: 132, dinner: 128 } } },
        { l: 'Fasting only, on diet', v: { on: false, log: { fasting: 106, breakfast: 131, lunch: 122, dinner: 129 } } },
        { l: 'High all day, on diet', v: { on: false, log: { fasting: 112, breakfast: 172, lunch: 158, dinner: 164 } } },
        { l: 'Afternoon low', v: { on: true, log: { fasting: 90, breakfast: 134, lunch: 62, dinner: 131 } } },
      ]} onPick={(x) => { setOn(x.on); setLog(x.log); }} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Current weight" value={kg} min={45} max={160} unit=" kg" onChange={setKg} />
          <Segmented label="Trimester" value={tri} onChange={setTri} options={[{ v: '1', l: 'First, 0.7 U/kg' }, { v: '2', l: 'Second, 0.8' }, { v: '3', l: 'Third, 1.0' }]} />
          <Toggle label="Already on insulin" on={on} onChange={setOn} hint="Off: the log decides whether and what to start" />
          {SLOTS.map((s) => (
            <Slider key={s.k} label={s.label} value={log[s.k]} min={45} max={260} unit=" mg/dL" accent={`hsl(${slotHue[s.k]} 70% 50%)`} onChange={(n) => setLog({ ...log, [s.k]: n })}
              hint={log[s.k] >= s.target ? `High (target below ${s.target})` : log[s.k] < s.low ? 'Low' : 'In target'} />
          ))}
        </div>
        <div className="min-w-0 space-y-3">
          <Plot x={[6, 30]} y={[0, 1.15]} h={210} xLabel="Hour of the day" yLabel="Insulin action" title="Action of the four insulin doses across the day" pad={{ l: 26, r: 10, t: 12, b: 36 }}>
            {(sx: Scale, sy: Scale) => (
              <g>
                {doses.map((d) => (
                  <path key={d.l} d={`${pathOf(hrs.map((h) => [h, act(d.u, d.t0, d.d, h) / peak] as [number, number]), sx, sy)} L${sx(30)},${sy(0)} Z`} fill={`hsl(${d.hue} 70% 50% / .25)`} stroke={`hsl(${d.hue} 70% 50%)`} strokeWidth={1.6} />
                ))}
                {([['fasting', 29.6, 'fast'], ['breakfast', 8.5, 'bkf'], ['lunch', 13.5, 'lunch'], ['dinner', 19.5, 'dinner']] as [Slot, number, string][]).map(([k, h, l]) => {
                  const s = SLOTS.find((q) => q.k === k)!;
                  const bad = log[k] >= s.target || log[k] < s.low;
                  return (
                    <g key={k}>
                      <line x1={sx(h)} x2={sx(h)} y1={sy(0)} y2={sy(1.02)} stroke={bad ? 'hsl(350 75% 50%)' : 'currentColor'} strokeOpacity={bad ? 0.9 : 0.25} strokeDasharray="3 3" />
                      <text x={sx(h)} y={sy(1.06)} fontSize={9} textAnchor={k === 'fasting' ? 'end' : 'middle'} fill={bad ? 'hsl(350 75% 50%)' : 'currentColor'} fontWeight={bad ? 700 : 400}>{l} {log[k]}</text>
                    </g>
                  );
                })}
                {[7, 12, 18, 22, 30].map((h) => <text key={h} x={sx(h)} y={sy(0) + 12} fontSize={9} textAnchor="middle" fill="currentColor" opacity={0.7}>{h === 30 ? '6' : h}</text>)}
              </g>
            )}
          </Plot>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {doses.map((d) => <div key={d.l} className="rounded-lg border-l-4 bg-muted/50 px-2 py-1" style={{ borderColor: `hsl(${d.hue} 70% 50%)` }}><span className="text-xs text-muted-foreground">{d.l}</span><div className="font-bold tabular-nums">{d.u} units</div></div>)}
          </div>
          <p className="text-xs text-muted-foreground">{UNITS_PER_KG[t - 1]} x {kg} kg = <b>{p.total} units/day</b>. Morning two thirds = {p.am} (one third rapid, two thirds NPH). Evening one third = {p.pm} (half with dinner, half at bedtime).</p>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={tone} title={title}>{body}</Verdict></div>
    </Frame>
  );
}

/* ═════════ 3. idm-newborn ═════════ */
function IdmNewborn() {
  const [pre, setPre] = useState(true);
  const [a1c, setA1c] = useState(8.2);
  const [late, setLate] = useState(142);
  const [h, setH] = useState(2);
  const [fed, setFed] = useState(true);
  const ins = fetalInsulin(late);
  const rate = cardiacDefectRate(pre ? a1c : null);
  const xs = Array.from({ length: 97 }, (_, i) => i / 2 / 2);
  const g = Math.round(newbornGlucose(h, ins, fed));
  const low = g < newbornCut(h);
  const size = 1 + (ins - 1) * 0.12;
  const effects: [string, boolean, string][] = [
    ['Macrosomia', ins >= 1.5, 'Insulin is the growth hormone of the fetus: fat on the shoulders and trunk, hence shoulder dystocia.'],
    ['Late surfactant', ins >= 1.8, 'High insulin blunts the effect of cortisol on surfactant: respiratory distress even near term.'],
    ['Thick septum', ins >= 1.8, 'Seen in about 30%. Avoid inotropes and dehydration; it regresses in 6 to 12 months.'],
    ['High hematocrit', ins >= 1.6, 'Raised metabolism uses oxygen, erythropoietin climbs, hematocrit passes 65%: jaundice follows.'],
    ['Low calcium, low magnesium', ins >= 1.8 && h >= 12, 'About half and a third of infants, usually day 1 to 3.'],
  ];
  return (
    <Frame id="idm-newborn" title="From maternal glucose to the newborn" sub="Set control early and late, then move through the first two days of life." src={['md-ludv', 'md-idm', 'md-idmglu', 'md-nglu']}>
      <Presets items={[{ l: 'Type 1, poor control', v: [1, 9.6, 165] }, { l: 'Type 1, good control', v: [1, 6.3, 108] }, { l: 'GDM, untreated', v: [0, 5.6, 150] }, { l: 'GDM, in target', v: [0, 5.4, 100] }]} onPick={(x) => { setPre(x[0] === 1); setA1c(x[1]); setLate(x[2]); setH(2); }} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Toggle label="Diabetes before pregnancy" on={pre} onChange={setPre} hint="Off: GDM, glucose normal while organs form" />
          {pre && <Slider label="A1C around conception" value={a1c} min={5} max={12} step={0.1} unit="%" onChange={setA1c} />}
          <Slider label="Mean glucose in the third trimester" value={late} min={80} max={200} unit=" mg/dL" onChange={setLate} />
          <svg viewBox="0 0 360 170" className="h-auto w-full" role="img" aria-label="Glucose crosses the placenta, insulin does not">
            <title>{`Maternal glucose ${late} mg/dL, fetal insulin about ${ins} times normal`}</title>
            <rect x={4} y={14} width={104} height={142} rx={12} fill="hsl(330 70% 50% / .12)" stroke="currentColor" strokeOpacity={0.25} />
            <text x={56} y={30} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">Mother</text>
            <rect x={116} y={14} width={30} height={142} rx={6} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.35} />
            <text x={131} y={86} fontSize={9} textAnchor="middle" fill="currentColor" transform="rotate(-90 131 86)">Placenta</text>
            <rect x={154} y={14} width={202} height={142} rx={12} fill="hsl(205 70% 50% / .12)" stroke="currentColor" strokeOpacity={0.25} />
            <text x={255} y={30} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">Fetus</text>
            {Array.from({ length: Math.round(clamp((late - 60) / 12, 2, 11)) }, (_, i) => <circle key={`m${i}`} cx={20 + (i % 4) * 18} cy={52 + Math.floor(i / 4) * 16} r={5} fill="hsl(35 90% 50%)" />)}
            <text x={56} y={112} fontSize={9} textAnchor="middle" fill="currentColor">glucose crosses</text>
            <path d="M92 60 H172" stroke="hsl(35 90% 45%)" strokeWidth={3} markerEnd="url(#mdArrow)" />
            <path d="M60 134 H112" stroke="hsl(265 60% 55%)" strokeWidth={3} /><path d="M112 126 V142" stroke="hsl(350 75% 50%)" strokeWidth={3} />
            <text x={56} y={150} fontSize={9} textAnchor="middle" fill="currentColor">insulin is blocked</text>
            <defs><marker id="mdArrow" viewBox="0 0 8 8" refX={6} refY={4} markerWidth={5} markerHeight={5} orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="hsl(35 90% 45%)" /></marker></defs>
            <g transform={`translate(222 96) scale(${size})`}>
              <circle cx={0} cy={-22} r={15} fill="hsl(25 60% 60% / .35)" stroke="currentColor" strokeWidth={1.2} />
              <ellipse cx={3} cy={14} rx={19} ry={24} fill="hsl(25 60% 60% / .35)" stroke="currentColor" strokeWidth={1.2} />
              <ellipse cx={4} cy={14} rx={10} ry={4} fill="hsl(265 60% 55%)" />
              <path d={`M0 -1 v10`} stroke="hsl(350 75% 50%)" strokeWidth={1 + (ins - 1) * 2} />
            </g>
            <text x={268} y={70} fontSize={10} fill="currentColor">insulin</text>
            <rect x={272} y={76} width={72} height={10} rx={3} fill="hsl(var(--muted))" />
            <rect x={272} y={76} width={clamp((ins / 3.4) * 72, 0, 72)} height={10} rx={3} fill="hsl(265 60% 55%)" />
            <text x={268} y={100} fontSize={10} fill="currentColor">{`${ins.toFixed(1)} x normal`}</text>
          </svg>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Major heart defect" value={`${rate}%`} />
            <Stat label="Without diabetes" value="1.5%" />
          </div>
          <p className="text-xs text-muted-foreground">{pre ? 'Heart defect rates by A1C are the Swedish cohort bands. Organs form by week 10, so late control cannot undo this number.' : 'GDM begins after organs form, so the malformation risk stays at background unless early glucose was already high.'}</p>
        </div>
        <div className="min-w-0 space-y-2">
          <Plot x={[0, 24]} y={[0, 110]} xTicks={[0, 4, 8, 12, 16, 20, 24]} yTicks={[25, 45, 70, 100]} xLabel="Hours after birth" yLabel="Infant mg/dL" title={`Newborn glucose over 24 hours, ${g} mg/dL at ${h} hours`}>
            {(sx: Scale, sy: Scale) => (
              <g>
                <path d={`M${sx(0)},${sy(35)} H${sx(4)} V${sy(45)} H${sx(24)} V${sy(0)} H${sx(0)} Z`} fill="hsl(350 75% 50% / .12)" />
                <path d={`M${sx(0)},${sy(35)} H${sx(4)} V${sy(45)} H${sx(24)}`} fill="none" stroke="hsl(350 75% 50%)" strokeDasharray="4 3" />
                <path d={pathOf(xs.map((x) => [x, newbornGlucose(x, 1, true)]), sx, sy)} fill="none" stroke="hsl(150 60% 40%)" strokeWidth={1.4} strokeDasharray="2 3" />
                <path d={pathOf(xs.map((x) => [x, newbornGlucose(x, ins, fed)]), sx, sy)} fill="none" stroke="currentColor" strokeWidth={2.4} />
                <circle cx={sx(h)} cy={sy(g)} r={5.5} fill={low ? 'hsl(350 75% 50%)' : 'hsl(205 70% 50%)'} />
                <text x={sx(h) + (h > 18 ? -9 : 9)} y={sy(g) - 7} fontSize={11} fontWeight={700} textAnchor={h > 18 ? 'end' : 'start'} fill="currentColor">{g}</text>
              </g>
            )}
          </Plot>
          <Slider label="Age of the infant" value={h} min={0} max={24} step={0.5} unit=" h" onChange={setH} />
          <Toggle label="Fed within the first hour" on={fed} onChange={setFed} />
          <Verdict tone={low ? (g < 25 ? 'stop' : 'warn') : 'ok'} title={low ? `${g} mg/dL is below the ${newbornCut(h)} mg/dL action level` : `${g} mg/dL: above the action level`}>
            {low ? (g < 25 ? 'Dextrose gel, feed and recheck in 1 hour; IV dextrose at once if there are any signs or it stays this low.' : 'Buccal dextrose gel, feed, recheck in 1 hour. Up to 3 gels; persistent low values need IV dextrose.') : 'Keep feeding every 2 to 3 hours and check before feeds. Most affected infants show no signs, so numbers replace observation.'}
          </Verdict>
        </div>
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {effects.map(([n, onIt, why]) => (
          <li key={n} className={cn('rounded-xl border p-2 text-sm', onIt ? 'border-amber-500/60 bg-amber-500/10' : 'opacity-60')}><b>{n}: {onIt ? 'expect it' : 'not at this setting'}.</b> {why}</li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">The infant glucose curve and the insulin index are teaching models. Defect rates, frequencies and action levels are sourced. Dashed green: infant without excess insulin.</p>
    </Frame>
  );
}

/* ═════════ 4. icp-planner ═════════ */
/** 1,000 dots in one path per color, so the picture stays light. */
function ThousandDots({ bad, label }: { bad: number; label: string }) {
  const at = (i: number) => `M${6 + (i % 50) * 7} ${6 + Math.floor(i / 50) * 7}h.01`;
  const n = Math.round(clamp(bad, 0, 1000));
  const idx = Array.from({ length: 1000 }, (_, i) => i);
  return (
    <svg viewBox="0 0 355 146" className="h-auto w-full" role="img" aria-label={label}>
      <title>{label}</title>
      <path d={idx.slice(n).map(at).join('')} stroke="currentColor" strokeOpacity={0.22} strokeWidth={4.4} strokeLinecap="round" />
      <path d={idx.slice(0, n).map(at).join('')} stroke="hsl(350 80% 50%)" strokeWidth={5.4} strokeLinecap="round" />
    </svg>
  );
}
function IcpPlanner() {
  const [tba, setTba] = useState(46);
  const [ga, setGa] = useState(34.5);
  const [itch, setItch] = useState(true);
  const p = icpPlan(tba, ga);
  const names = { normal: 'Not raised', low: 'Raised by the US cutoff only', mild: 'Mild (UK name)', moderate: 'Moderate', severe: 'Severe' };
  const X = (w: number) => 60 + (clamp(w, 34, 41) - 34) * 42;
  const bar = (win: [number, number] | null, y: number, l: string, hue: number) => (
    <g>
      <text x={4} y={y + 12} fontSize={11} fontWeight={700} fill="currentColor">{l}</text>
      <rect x={60} y={y} width={294} height={17} rx={4} fill="hsl(var(--muted))" />
      {win ? <rect x={X(win[0])} y={y} width={Math.max(8, X(win[1]) - X(win[0]))} height={17} rx={4} fill={`hsl(${hue} 70% 50% / .8)`} /> : <text x={70} y={y + 12} fontSize={10} fill="currentColor">not ICP by this rule</text>}
    </g>
  );
  let tone: 'ok' | 'warn' | 'stop' | 'info' = 'ok', title = '', body = '';
  if (p.band === 'normal') {
    tone = itch ? 'info' : 'ok'; title = itch ? 'Itch with normal bile acids' : 'No cholestasis'; body = itch ? 'Do not deliver for this. Treat the itch, look again at the skin, and repeat bile acids in 1 to 2 weeks: itch can come first.' : 'No action.';
  } else if (!itch) { tone = 'info'; title = 'Raised bile acids without itch'; body = 'Repeat the sample and look for another liver disease or a recent meal before you call it cholestasis of pregnancy.'; }
  else if (p.band === 'severe') { tone = 'stop'; title = ga >= 36 ? 'Deliver now' : `Offer delivery at 36+0${ga < 35 ? '' : ', the UK from 35 weeks'}`; body = 'Peak bile acids of 100 \u00b5mol/L or more: 34 stillbirths per 1,000 against 1 to 3 below that. A later fall under treatment does not cancel the peak. Vaginal birth is fine. Plan steroids and the neonatal team.'; }
  else { tone = 'warn'; title = p.due ? 'Inside the SMFM window: choose the date together' : 'Treat the itch, wait for the window'; body = `Stillbirth at this level is ${tba >= 40 ? '2.8' : '1.3'} per 1,000, close to background. ${tba >= 40 ? 'Most US teams aim for 36 to 38 weeks when values approach 100, 37 to 39 when they are lower.' : 'Most US teams aim for 37 to 39 weeks.'} Repeat bile acids if itch worsens or if the result would move the date.`; }
  return (
    <Frame id="icp-planner" title="Cholestasis planner" sub="The peak bile acid level sets the risk. Move it across 40 and 100 and watch the dots." src={['md-ovadia', 'md-smfm53', 'md-rcog43']}>
      <Presets items={[{ l: 'Moderate, 34 weeks', v: [46, 34.5] }, { l: 'Severe, 35 weeks', v: [128, 35] }, { l: 'Mild, 37 weeks', v: [24, 37] }, { l: 'US yes, UK no', v: [14, 36] }]} onPick={(x) => { setTba(x[0]); setGa(x[1]); setItch(true); }} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Peak total bile acids" value={tba} min={2} max={200} unit=" µmol/L" onChange={setTba} hint={names[icpBand(tba)]} />
          <Slider label={`Gestation now: ${wk(ga)}`} value={ga} min={28} max={40} step={0.5} unit=" wk" onChange={setGa} />
          <Toggle label="Itch without a primary rash" on={itch} onChange={setItch} />
          <svg viewBox="0 0 360 96" className="h-auto w-full" role="img" aria-label="Delivery windows, SMFM and RCOG">
            <title>{`Delivery windows at ${tba} micromoles per liter`}</title>
            {bar(p.us, 8, 'SMFM', 205)}
            {bar(p.uk, 34, 'RCOG', 280)}
            {[34, 35, 36, 37, 38, 39, 40, 41].map((w) => <text key={w} x={X(w)} y={70} fontSize={10} textAnchor="middle" fill="currentColor">{w}</text>)}
            <path d={`M${X(ga)} 4 V58`} stroke="hsl(350 80% 50%)" strokeWidth={2} /><text x={X(ga)} y={88} fontSize={10} textAnchor="middle" fill="hsl(350 80% 50%)" fontWeight={700}>{ga < 34 ? 'now, before 34' : 'now'}</text>
          </svg>
        </div>
        <div className="min-w-0 space-y-2">
          <ThousandDots bad={icpStillbirth(tba)} label={`${icpStillbirth(tba)} stillbirths per 1,000 singleton pregnancies in this band`} />
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            {([['Below 40', 1.3, tba < 40], ['40 to 99', 2.8, tba >= 40 && tba < 100], ['100 or more', 34.4, tba >= 100]] as [string, number, boolean][]).map(([l, n, on]) => (
              <div key={l} className={cn('rounded-lg border p-1.5', on && 'border-primary bg-primary/10 font-bold')}>{l}<div className="text-base tabular-nums">{n}</div>per 1,000</div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Ovadia 2019: 3 of 2,310, 4 of 1,412 and 18 of 524 pregnancies. The step from 1.3 to 2.8 is not statistically significant; the step at 100 is (hazard ratio 30.5).</p>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={tone} title={title}>{body}</Verdict></div>
    </Frame>
  );
}

/* ═════════ 5. liver-sorter ═════════ */
const LIVER: Record<LiverDx, { n: string; hue: number; act: string }> = {
  icp: { n: 'Cholestasis of pregnancy', hue: 45, act: 'Ursodeoxycholic acid for itch; bile acid level sets the delivery date.' },
  hellp: { n: 'HELLP syndrome', hue: 350, act: 'Magnesium, blood pressure control, smear and LDH, deliver. See Severe preeclampsia, eclampsia and HELLP.' },
  aflp: { n: 'Acute fatty liver', hue: 25, act: 'Dextrose, plasma and cryoprecipitate, ICU, deliver. Test the newborn for LCHAD deficiency.' },
  viral: { n: 'Viral hepatitis', hue: 280, act: 'Hepatitis A, B, C, E and herpes simplex tests; start acyclovir if herpes is possible. Delivery does not treat it.' },
  hyperemesis: { n: 'Hyperemesis', hue: 150, act: 'Thiamine, saline with potassium, antiemetics. Liver tests settle with the vomiting.' },
};
const LBASE: LiverIn = { ga: 36, ast: 300, plt: 120, bili: 6, tba: 12, glucose: 55, creat: 2, wbc: 16, itch: false, vomit: true, bp: false, thirst: true, confusion: false, pain: true, hemolysis: false, clot: true, exposure: false };
function LiverSorter() {
  const [x, setX] = useState<LiverIn>(LBASE);
  const up = (p: Partial<LiverIn>) => setX({ ...x, ...p });
  const r = liverRank(x);
  const sw = swansea(x);
  const top = r[0];
  const max = Math.max(8, top.score);
  const flags: { k: keyof LiverIn & string; label: string }[] = [
    { k: 'itch', label: 'Itch' }, { k: 'vomit', label: 'Vomiting' }, { k: 'pain', label: 'Abdominal pain' }, { k: 'thirst', label: 'Thirst, polyuria' }, { k: 'confusion', label: 'Encephalopathy' },
    { k: 'bp', label: 'BP 140/90 or more' }, { k: 'hemolysis', label: 'Schistocytes, high LDH' }, { k: 'clot', label: 'Long PT or aPTT' }, { k: 'exposure', label: 'Hepatitis exposure' },
  ];
  const onK = flags.filter((f) => x[f.k as 'itch']).map((f) => f.k);
  const none: LiverIn = { ...LBASE, ast: 25, plt: 230, bili: 0.4, tba: 5, glucose: 88, creat: 0.6, wbc: 9, vomit: false, thirst: false, pain: false, clot: false };
  return (
    <Frame id="liver-sorter" title="Which liver disease is this?" sub="Set the story and the laboratory values. The ranking shows its reasons." src={['md-aflp', 'md-swansea', 'md-smfm53']}>
      <Presets items={[
        { l: 'Fatty liver', v: LBASE },
        { l: 'HELLP', v: { ...none, ga: 33, ast: 420, plt: 62, bili: 1.8, pain: true, bp: true, hemolysis: true } },
        { l: 'Cholestasis', v: { ...none, ga: 34, ast: 140, tba: 58, itch: true } },
        { l: 'Hepatitis', v: { ...none, ga: 26, ast: 1800, bili: 7, tba: 60, vomit: true, exposure: true } },
        { l: 'Hyperemesis', v: { ...none, ga: 10, ast: 110, vomit: true } },
      ]} onPick={setX} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <Slider label="Gestation" value={x.ga} min={6} max={41} unit=" wk" onChange={(v) => up({ ga: v })} />
          <Slider label="AST" value={x.ast} min={15} max={3000} step={5} unit=" U/L" onChange={(v) => up({ ast: v })} />
          <Slider label="Platelets" value={x.plt} min={10} max={400} step={2} unit=" x10⁹/L" onChange={(v) => up({ plt: v })} />
          <Slider label="Glucose" value={x.glucose} min={25} max={140} unit=" mg/dL" onChange={(v) => up({ glucose: v })} />
          <Slider label="Bilirubin" value={x.bili} min={0.2} max={15} step={0.1} unit=" mg/dL" onChange={(v) => up({ bili: v })} />
          <Slider label="Creatinine" value={x.creat} min={0.3} max={5} step={0.1} unit=" mg/dL" onChange={(v) => up({ creat: v })} />
          <Slider label="Total bile acids" value={x.tba} min={2} max={200} unit=" µmol/L" onChange={(v) => up({ tba: v })} />
          <Slider label="White cells" value={x.wbc} min={3} max={35} unit=" x10⁹/L" onChange={(v) => up({ wbc: v })} />
          <Chips label="Findings" items={flags} on={onK} toggle={(k) => up({ [k]: !x[k as 'itch'] } as Partial<LiverIn>)} />
        </div>
        <div className="min-w-0 space-y-3">
          <ul className="space-y-2">
            {r.map((d) => (
              <li key={d.k}>
                <div className="flex justify-between text-sm"><b>{LIVER[d.k].n}</b><span className="tabular-nums text-muted-foreground">{d.score} points</span></div>
                <div className="mt-0.5 h-2.5 rounded-full bg-muted"><div className="h-2.5 rounded-full transition-all" style={{ width: `${Math.min(100, (d.score / max) * 100)}%`, background: `hsl(${LIVER[d.k].hue} 70% 50%)` }} /></div>
                <div className="text-xs text-muted-foreground">{d.why.length ? d.why.join(', ') : 'nothing points here'}</div>
              </li>
            ))}
          </ul>
          <div className="rounded-xl border p-3 text-sm">
            <b>Swansea: {sw.n} of the 10 items asked here</b> <span className="text-muted-foreground">(14 in full; 6 needed)</span>
            <div className="mt-1 flex flex-wrap gap-1">{SWANSEA_LABELS.map((l, i) => <span key={l} className={cn('rounded-full border px-2 py-0.5 text-xs', sw.hits[i] ? 'border-amber-500 bg-amber-500/15 font-semibold' : 'opacity-50')}>{sw.hits[i] ? '\u2713 ' : ''}{l}</span>)}</div>
            <p className="mt-1 text-xs text-muted-foreground">Not asked: urate above 5.7 mg/dL, ammonia above 47 µmol/L, ascites or bright liver, biopsy.</p>
          </div>
        </div>
      </div>
      <div className="mt-3">
        {top.score < 3 ? <Verdict tone="info" title="No pattern yet">Send transaminases, bile acids, glucose, INR, fibrinogen, creatinine and a blood count with smear. Ultrasound for stones when there is pain or a high bilirubin.</Verdict>
          : <Verdict tone={top.k === 'aflp' || top.k === 'hellp' ? 'stop' : 'warn'} title={`${LIVER[top.k].n} leads${r[1].score >= top.score - 2 && r[1].score >= 3 ? `, with ${LIVER[r[1].k].n.toLowerCase()} close behind` : ''}`}>{LIVER[top.k].act}{r[1].score >= top.score - 2 && ((top.k === 'aflp' && r[1].k === 'hellp') || (top.k === 'hellp' && r[1].k === 'aflp')) ? ' The two overlap; both need delivery after stabilization, so do not wait to separate them.' : ''}</Verdict>}
      </div>
    </Frame>
  );
}

/* ═════════ 6. puqe ═════════ */
function PuqeTool() {
  const [a, setA] = useState([4, 4, 3]);
  const [bad, setBad] = useState<string[]>([]);
  const s = puqe(a);
  const danger = bad.includes('neuro');
  const admit = danger || bad.includes('k') || bad.includes('oral') || s.band === 'severe';
  const step = s.band === 'mild' ? 1 : s.band === 'moderate' ? 2 : 3;
  const ladder = [
    ['Food, ginger, small frequent meals; doxylamine 10 mg + pyridoxine 10 mg', 'or an antihistamine or phenothiazine'],
    ['Add metoclopramide 10 mg every 8 h, or ondansetron 4 mg every 8 h with a laxative', 'before week 10 mention the 3 extra clefts per 10,000 with ondansetron'],
    ['Combine classes, IV route, saline with potassium', 'thiamine 100 mg IV before any dextrose'],
    ['Hydrocortisone 100 mg IV twice daily, then prednisolone taper', 'last resort; feeding tube if weight keeps falling'],
  ];
  return (
    <Frame id="puqe" title="PUQE score to drug ladder" sub="Three questions about the last 24 hours, plus the findings that overrule the score." src={['md-puqe', 'md-rcog69', 'md-hg', 'md-cleft']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          {PUQE_Q.map((q, i) => (
            <Segmented key={q.q} label={q.q} value={String(a[i])} onChange={(v) => setA(a.map((n, k) => (k === i ? Number(v) : n)))} options={q.a.map((l, k) => ({ v: String(k + 1), l }))} />
          ))}
          <Chips label="Overrule the score" items={[{ k: 'oral', label: 'Keeps nothing down' }, { k: 'k', label: 'Potassium below 3.0' }, { k: 'weeks', label: 'Poor intake over 2 weeks' }, { k: 'neuro', label: 'Confusion, eye signs or ataxia' }, { k: 'late', label: 'Began after 16 weeks' }]} on={bad} toggle={(k) => setBad(flip(bad, k))} />
        </div>
        <div className="space-y-3">
          <svg viewBox="0 0 360 58" className="h-auto w-full" role="img" aria-label="PUQE scale">
            <title>{`PUQE score ${s.total}, ${s.band}`}</title>
            {Array.from({ length: 13 }, (_, i) => i + 3).map((n) => (
              <g key={n}><rect x={4 + (n - 3) * 27} y={18} width={25} height={18} rx={4} fill={`hsl(${n <= 6 ? 150 : n <= 12 ? 40 : 350} 70% 50% / ${n === s.total ? 0.95 : 0.25})`} /><text x={16.5 + (n - 3) * 27} y={31} fontSize={11} fontWeight={n === s.total ? 700 : 400} textAnchor="middle" fill="currentColor">{n}</text></g>
            ))}
            <text x={58} y={52} fontSize={10} textAnchor="middle" fill="currentColor">mild</text><text x={193} y={52} fontSize={10} textAnchor="middle" fill="currentColor">moderate</text><text x={315} y={52} fontSize={10} textAnchor="middle" fill="currentColor">severe</text>
          </svg>
          <ol className="space-y-1.5">
            {ladder.map(([l, sub], i) => (
              <li key={l} className={cn('rounded-xl border p-2 text-sm', i + 1 <= step ? 'border-primary bg-primary/10' : 'opacity-60')} style={{ marginLeft: i * 10 }}><b>{i + 1}. {l}.</b> <span className="text-muted-foreground">{sub}.</span></li>
            ))}
          </ol>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        {danger ? <Verdict tone="stop" title="Treat as Wernicke encephalopathy now">High-dose IV thiamine (commonly 500 mg three times a day) before any glucose, correct magnesium, neurology review. Do not wait for all three signs: 40% of cases lack one.</Verdict>
          : <Verdict tone={admit ? 'stop' : s.band === 'moderate' ? 'warn' : 'ok'} title={`${s.total} points, ${s.band}${admit ? ': fluids today, usually in hospital' : s.band === 'moderate' ? ': treat, day-unit fluids if needed' : ': treat at home'}`}>
            {admit ? '0.9% saline with potassium chloride, daily electrolytes and magnesium, thiamine before dextrose, clot prophylaxis.' : s.band === 'moderate' ? 'Step 2 if step 1 has failed. Score again in 2 to 3 days with a weight.' : 'Start step 1 early: it works better before vomiting is established.'}{bad.includes('weeks') && !admit ? ' Two weeks of poor intake: give thiamine now.' : ''}</Verdict>}
        {bad.includes('late') && <Verdict tone="warn" title="Onset after 16 weeks is not hyperemesis until proven">Look for urinary infection, gallstones, pancreatitis, appendicitis, ketoacidosis, and after 20 weeks preeclampsia and fatty liver.</Verdict>}
        <p className="text-xs text-muted-foreground">Urine ketones are not on this list on purpose: they do not measure dehydration.</p>
      </div>
    </Frame>
  );
}

/* ═════════ 7. rash-finder ═════════ */
type Rash = 'pep' | 'pg' | 'aep' | 'ih' | 'icp';
const RASH: Record<Rash, { n: string; hue: number; test: string; fetus: string; tx: string; again: string }> = {
  pep: { n: 'Polymorphic eruption (PUPPP)', hue: 25, test: 'None needed. Immunofluorescence is negative if done.', fetus: 'No risk.', tx: 'Topical steroid, antihistamine. Clears within weeks of birth.', again: 'Rare.' },
  pg: { n: 'Pemphigoid gestationis', hue: 350, test: 'Skin biopsy beside a lesion: linear C3 at the basement membrane.', fetus: 'Preterm birth and small size; about 10% of newborns blister for a few weeks.', tx: 'Potent topical steroid, prednisolone 0.5 mg/kg/day if widespread. Growth scans.', again: 'Usual, often earlier and worse; can flare with estrogen pills.' },
  aep: { n: 'Atopic eruption', hue: 200, test: 'Clinical. IgE is raised in some.', fetus: 'No risk now; the child may have eczema.', tx: 'Emollient, topical steroid, narrowband UVB.', again: 'Common.' },
  ih: { n: 'Impetigo herpetiformis (pustular psoriasis)', hue: 280, test: 'Biopsy, pus culture (sterile), calcium, albumin, white count.', fetus: 'Placental failure, growth restriction, stillbirth.', tx: 'Admit. Correct calcium, systemic steroid or cyclosporine, fetal monitoring.', again: 'Can recur, often earlier.' },
  icp: { n: 'Cholestasis: itch, no primary rash', hue: 45, test: 'Total bile acids and transaminases.', fetus: 'Stillbirth rises at bile acids of 100 µmol/L or more.', tx: 'Ursodeoxycholic acid; date of birth by bile acids.', again: 'Up to 90%.' },
};
function RashFinder() {
  const [on, setOn] = useState<'early' | 'late' | 'post'>('late');
  const [les, setLes] = useState<'scratch' | 'urti' | 'blister' | 'pustule' | 'eczema'>('urti');
  const [umb, setUmb] = useState<'spared' | 'first' | 'na'>('spared');
  const [stri, setStri] = useState(true);
  const score: Record<Rash, number> = {
    pep: (les === 'urti' ? 3 : 0) + (stri ? 2 : 0) + (umb === 'spared' ? 2 : 0) + (on !== 'early' ? 1 : 0) - (les === 'blister' ? 2 : 0) - (umb === 'first' ? 3 : 0),
    pg: (les === 'blister' ? 5 : les === 'urti' ? 2 : 0) + (umb === 'first' ? 3 : 0) - (umb === 'spared' ? 1 : 0),
    aep: (les === 'eczema' ? 6 : 0) + (on === 'early' ? 1 : 0),
    ih: les === 'pustule' ? 8 : 0,
    icp: les === 'scratch' ? 8 : 0,
  };
  const rank = (Object.keys(score) as Rash[]).sort((a, b) => score[b] - score[a]);
  const d = RASH[rank[0]];
  const k = rank[0];
  const spots = Array.from({ length: 46 }, (_, i) => { const a = i * 2.399; const rr = 12 + Math.sqrt(i / 46) * 92; return [180 + Math.cos(a) * rr * 1.15, 112 + Math.sin(a) * rr * 0.86, rr] as const; });
  const show = (y: number, rr: number) => k === 'icp' ? false : k === 'pg' ? rr < 74 : k === 'pep' ? rr > 34 && y > 92 : k === 'aep' ? rr > 74 : rr > 82 && y > 120;
  return (
    <Frame id="rash-finder" title="Rash finder" sub="Onset, lesion, umbilicus, striae: four answers name the dermatosis." src={['md-derm', 'md-ih']}>
      <Presets items={[{ l: 'Twins, 37 wk, striae', v: ['late', 'urti', 'spared', 1] }, { l: 'Umbilical blisters', v: ['late', 'blister', 'first', 0] }, { l: 'Itch only', v: ['late', 'scratch', 'na', 0] }, { l: 'Pustules and fever', v: ['late', 'pustule', 'na', 0] }, { l: 'Flexures, 15 wk', v: ['early', 'eczema', 'na', 0] }]}
        onPick={(v) => { setOn(v[0] as 'early'); setLes(v[1] as 'urti'); setUmb(v[2] as 'na'); setStri(v[3] === 1); }} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Segmented label="Onset" value={on} onChange={setOn} options={[{ v: 'early', l: 'Before 24 weeks' }, { v: 'late', l: 'Later' }, { v: 'post', l: 'Just after birth' }]} />
          <Segmented label="Main lesion" value={les} onChange={setLes} options={[{ v: 'scratch', l: 'Scratch marks only' }, { v: 'urti', l: 'Urticarial papules' }, { v: 'blister', l: 'Tense blisters' }, { v: 'pustule', l: 'Pustules' }, { v: 'eczema', l: 'Eczema' }]} />
          <Segmented label="Umbilicus" value={umb} onChange={setUmb} options={[{ v: 'spared', l: 'Spared' }, { v: 'first', l: 'Involved first' }, { v: 'na', l: 'Not relevant' }]} />
          <Toggle label="Starts inside the striae" on={stri} onChange={setStri} />
        </div>
        <div className="min-w-0">
          <svg viewBox="0 0 360 224" className="h-auto w-full" role="img" aria-label="Schematic map of the abdominal skin">
            <title>{`Typical distribution: ${d.n}`}</title>
            <ellipse cx={180} cy={112} rx={134} ry={98} fill="hsl(28 45% 65% / .22)" stroke="currentColor" strokeOpacity={0.4} />
            {[[92, 140, 118, 186], [112, 132, 134, 190], [250, 132, 228, 190], [270, 140, 244, 186], [132, 150, 148, 198], [230, 150, 214, 198]].map((s) => <path key={s.join('-')} d={`M${s[0]} ${s[1]} Q${(s[0] + s[2]) / 2 - 4} ${(s[1] + s[3]) / 2} ${s[2]} ${s[3]}`} stroke={k === 'pep' ? `hsl(${d.hue} 75% 50%)` : 'currentColor'} strokeOpacity={k === 'pep' ? 0.9 : 0.25} strokeWidth={3} fill="none" strokeLinecap="round" />)}
            {spots.map(([x, y, rr], i) => show(y, rr) ? (k === 'pg' ? <circle key={i} cx={x} cy={y} r={5 + (i % 3)} fill={`hsl(${d.hue} 70% 60% / .35)`} stroke={`hsl(${d.hue} 70% 45%)`} strokeWidth={1.4} /> : k === 'ih' ? <circle key={i} cx={x} cy={y} r={3} fill="hsl(50 90% 60%)" stroke={`hsl(${d.hue} 60% 45%)`} strokeWidth={1.6} /> : <circle key={i} cx={x} cy={y} r={3.6} fill={`hsl(${d.hue} 75% 50% / .75)`} />) : null)}
            {k === 'icp' && [0, 1, 2, 3, 4, 5].map((i) => <path key={`s${i}`} d={`M${100 + i * 28} ${80 + (i % 3) * 22} l16 24`} stroke="hsl(350 60% 50%)" strokeWidth={1.6} />)}
            <circle cx={180} cy={112} r={9} fill="hsl(var(--background))" stroke="currentColor" strokeWidth={2} />
            <text x={180} y={134} fontSize={10} textAnchor="middle" fill="currentColor">umbilicus{k === 'pep' ? ' (spared)' : k === 'pg' ? ' (involved)' : ''}</text>
            <text x={180} y={219} fontSize={10} textAnchor="middle" fill="currentColor">striae{k === 'pep' ? ' (first site)' : ''}</text>
          </svg>
          <div className="mt-1 text-xs text-muted-foreground">Schematic map of where each disease starts, not a photograph.</div>
        </div>
      </div>
      <div className="mt-3 rounded-xl border p-3" aria-live="polite" style={{ borderColor: `hsl(${d.hue} 65% 50%)` }}>
        <div className="text-base font-semibold">{d.n}{score[k] < 4 ? ' (weak match)' : ''}</div>
        <Row k="Test">{d.test}</Row><Row k="Fetus, newborn">{d.fetus}</Row><Row k="Treatment">{d.tx}</Row><Row k="Next pregnancy">{d.again}</Row>
        {score[rank[1]] >= 4 && <p className="mt-1 text-sm">Also possible: {RASH[rank[1]].n}. {rank[1] === 'pg' || k === 'pg' ? 'Immunofluorescence separates them.' : 'Send bile acids if in doubt.'}</p>}
      </div>
    </Frame>
  );
}

/* ═════════ 8. heart-risk ═════════ */
type Lesion = 'shunt' | 'mvp' | 'hcm' | 'coarc' | 'ef40' | 'mech' | 'asq' | 'fontan' | 'marf42' | 'ms' | 'assx' | 'pah' | 'ef25' | 'marf48' | 'ppcm';
const LESIONS: { k: Lesion; label: string; cls: Mwho; pts: CarpregKey[]; spot: string; why: string; birth: string; avoid: string }[] = [
  { k: 'shunt', label: 'Repaired septal defect', cls: 'I', pts: [], spot: 'septum', why: 'No residual load.', birth: 'Usual care.', avoid: 'Nothing specific; filter air from IV lines if a shunt remains.' },
  { k: 'mvp', label: 'Mitral prolapse, mild leak', cls: 'I', pts: ['noint'], spot: 'mv', why: 'Lower resistance reduces the leak.', birth: 'Usual care.', avoid: 'Nothing specific.' },
  { k: 'hcm', label: 'Hypertrophic cardiomyopathy, no complication', cls: 'II', pts: ['noint'], spot: 'lv', why: 'Bigger volume opens the outflow tract. Bleeding and vasodilation close it.', birth: 'Vaginal, slow epidural, replace blood early, phenylephrine for pressure.', avoid: 'Hypovolemia, ephedrine, stopping the beta blocker.' },
  { k: 'coarc', label: 'Mild re-coarctation', cls: 'II-III', pts: ['left'], spot: 'aorta', why: 'Arm pressure is higher than leg and placental pressure: do not overtreat.', birth: 'Vaginal with epidural, blood pressure control.', avoid: 'Hypotension below the narrowing.' },
  { k: 'ef40', label: 'Cardiomyopathy, EF 40%', cls: 'II-III', pts: ['ef', 'noint'], spot: 'lv', why: 'Little reserve for 40% more output.', birth: 'Vaginal, assisted second stage, monitoring 24 to 48 h.', avoid: 'ACE inhibitors and SGLT2 inhibitors until birth; fluid boluses.' },
  { k: 'mech', label: 'Mechanical mitral valve', cls: 'III', pts: ['mech'], spot: 'mv', why: 'Thrombosis risk rises with pregnancy and with every change of anticoagulant.', birth: 'Planned: off warfarin 2 weeks or more, heparin infusion stopped 4 to 6 h before.', avoid: 'Labor on warfarin (fetal bleeding), LMWH without anti-Xa levels.' },
  { k: 'asq', label: 'Severe aortic stenosis, no symptoms', cls: 'III', pts: ['left', 'noint'], spot: 'av', why: 'Output through a fixed valve: the gradient climbs with flow.', birth: 'Vaginal with slow epidural when stable.', avoid: 'Hypotension, heavy diuresis, spinal bolus.' },
  { k: 'fontan', label: 'Fontan circulation, well', cls: 'III', pts: ['noint'], spot: 'ra', why: 'Lungs fill passively from the veins: needs preload and low lung resistance.', birth: 'Vaginal, short second stage, thromboprophylaxis.', avoid: 'Dehydration, long pushing, high airway pressure.' },
  { k: 'marf42', label: 'Marfan syndrome, aorta 42 mm', cls: 'III', pts: ['aorta', 'noint'], spot: 'aorta', why: 'Wall weakens under estrogen and higher output; dissection peaks in the third trimester and after birth.', birth: 'Vaginal with epidural and assisted second stage; beta blocker throughout.', avoid: 'Pressure spikes. Half of the children inherit the gene.' },
  { k: 'ms', label: 'Severe mitral stenosis (1.1 cm²)', cls: 'IV', pts: ['left', 'noint'], spot: 'mv', why: 'Fast heart rate leaves no time to empty the left atrium.', birth: 'Beta blocker, early slow epidural, assisted second stage. Balloon valvotomy if symptoms persist.', avoid: 'Tachycardia, beta agonist tocolytics, fluid boluses.' },
  { k: 'assx', label: 'Severe aortic stenosis with syncope', cls: 'IV', pts: ['left', 'noint', 'prior'], spot: 'av', why: 'Output cannot rise; coronary flow fails when pressure falls.', birth: 'Expert center; often cesarean under controlled general anesthesia.', avoid: 'Any fall in resistance.' },
  { k: 'pah', label: 'Pulmonary arterial hypertension', cls: 'IV', pts: ['ph', 'noint'], spot: 'pa', why: 'The right ventricle cannot push 40% more flow; death clusters in the week after birth.', birth: 'Expert center, planned birth, intensive care for days.', avoid: 'Carboprost, hypoxia, acidosis, rapid oxytocin.' },
  { k: 'ef25', label: 'Cardiomyopathy, EF 25%', cls: 'IV', pts: ['ef', 'noint'], spot: 'lv', why: 'Failure is likely before 28 weeks.', birth: 'Timing by heart team; cesarean if unstable.', avoid: 'Delay: decide on continuing in the first trimester.' },
  { k: 'marf48', label: 'Marfan syndrome, aorta 48 mm', cls: 'IV', pts: ['aorta', 'noint'], spot: 'aorta', why: 'Above 45 mm dissection risk is prohibitive; repair before pregnancy.', birth: 'Cesarean at an aortic center.', avoid: 'Pregnancy before repair.' },
  { k: 'ppcm', label: 'Earlier PPCM, EF still 42%', cls: 'IV', pts: ['ef', 'prior'], spot: 'lv', why: 'Heart failure returned in 36% of such pregnancies.', birth: 'Heart team from conception, echo each month late, bromocriptine is discussed after birth.', avoid: 'ACE inhibitors in pregnancy; lack of contraception afterwards.' },
];
function HeartDrawing({ spot, hue }: { spot: string; hue: number }) {
  const on = (s: string) => (spot === s ? `hsl(${hue} 80% 50% / .75)` : undefined);
  return (
    <svg viewBox="0 0 260 220" className="mx-auto h-auto w-full max-w-xs" role="img" aria-label="Four-chamber heart schematic">
      <title>{`Heart schematic, problem at: ${spot}`}</title>
      <path d="M149 146 V70 C149 14 222 14 222 64" stroke={on('aorta') ?? 'hsl(350 60% 50% / .5)'} strokeWidth={spot === 'aorta' ? 22 : 14} fill="none" />
      <path d="M109 146 V74 C109 38 76 30 44 34" stroke={on('pa') ?? 'hsl(215 60% 50% / .5)'} strokeWidth={spot === 'pa' ? 20 : 14} fill="none" />
      <rect x={38} y={76} width={61} height={52} rx={14} fill={on('ra') ?? 'hsl(215 60% 50% / .2)'} stroke="currentColor" strokeOpacity={0.5} />
      <rect x={160} y={76} width={60} height={52} rx={14} fill="hsl(350 60% 50% / .2)" stroke="currentColor" strokeOpacity={0.5} />
      <path d="M40 140 H118 V188 Q100 206 78 196 Q42 176 40 140 Z" fill="hsl(215 60% 50% / .2)" stroke="currentColor" strokeOpacity={0.5} />
      <path d="M140 140 H218 Q220 188 176 208 Q142 214 140 190 Z" fill={on('lv') ?? 'hsl(350 60% 50% / .2)'} stroke="currentColor" strokeWidth={spot === 'lv' ? 5 : 2.5} strokeOpacity={0.6} />
      <rect x={120} y={76} width={18} height={126} rx={6} fill={on('septum') ?? 'hsl(var(--muted))'} stroke="currentColor" strokeOpacity={0.3} />
      <path d="M44 134 H66 M72 134 H94" stroke="currentColor" strokeWidth={3} />
      <path d={spot === 'mv' ? 'M164 134 H187 M191 134 H214' : 'M166 134 H184 M194 134 H212'} stroke={on('mv') ?? 'currentColor'} strokeWidth={spot === 'mv' ? 8 : 3} />
      <path d={spot === 'av' ? 'M141 134 H148 M150 134 H157' : 'M142 134 H147 M151 134 H156'} stroke={on('av') ?? 'currentColor'} strokeWidth={spot === 'av' ? 10 : 3} />
      <g fontSize={11} fontWeight={700} fill="currentColor" textAnchor="middle"><text x={68} y={106}>RA</text><text x={190} y={106}>LA</text><text x={78} y={166}>RV</text><text x={180} y={168}>LV</text><text x={244} y={44}>Ao</text><text x={26} y={38}>PA</text></g>
    </svg>
  );
}
function HeartRisk() {
  const [les, setLes] = useState<Lesion>('mech');
  const [extra, setExtra] = useState<CarpregKey[]>([]);
  const L = LESIONS.find((l) => l.k === les)!;
  const all = Array.from(new Set([...L.pts, ...extra]));
  const c = carpreg(all);
  const m = MWHO[L.cls];
  const order: Mwho[] = ['I', 'II', 'II-III', 'III', 'IV'];
  const hue = { I: 150, II: 95, 'II-III': 45, III: 20, IV: 350 }[L.cls];
  const pick = (k: Lesion) => { setLes(k); setExtra([]); };
  return (
    <Frame id="heart-risk" title="Heart disease risk desk" sub="Pick the lesion, add the findings: class, points, place of care and a birth plan." src={['md-mwho2', 'md-mwho', 'md-carpreg', 'md-valve', 'md-esc25']}>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Lesion">
        {LESIONS.map((l) => (
          <button key={l.k} type="button" role="radio" aria-checked={les === l.k} onClick={() => pick(l.k)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', les === l.k ? 'border-primary bg-primary/15' : 'hover:bg-muted')}>{l.label}</button>
        ))}
      </div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><HeartDrawing spot={L.spot} hue={hue} /><p className="text-center text-sm">{L.why}</p></div>
        <div className="min-w-0 space-y-3">
          <div>
            <div className="mb-1 text-sm font-medium">mWHO class</div>
            <div className="grid grid-cols-5 gap-1 text-center text-xs">
              {order.map((o, i) => <div key={o} className="rounded-lg border p-1" style={{ background: `hsl(${[150, 95, 45, 20, 350][i]} 70% 50% / ${o === L.cls ? 0.55 : 0.12})`, fontWeight: o === L.cls ? 700 : 400 }}>{o}<div className="text-[10px]">{MWHO[o].rate}</div></div>)}
            </div>
            <p className="mt-1 text-sm">{m.text} Maternal cardiac events {m.rate}.</p>
          </div>
          <Chips label="CARPREG II predictors (the lesion fills in its own)" items={CARPREG.map((p) => ({ k: p.k, label: `${p.label} +${p.pts}` }))} on={all} toggle={(k) => { if (!L.pts.includes(k)) setExtra(flip(extra, k)); }} />
          <svg viewBox="0 0 360 66" className="h-auto w-full" role="img" aria-label="CARPREG II event rate">
            <title>{`CARPREG II ${c.total} points, ${c.rate} percent predicted events`}</title>
            {[5, 10, 15, 22, 41].map((r, i) => { const on = r === c.rate; const h = r * 0.95; return <g key={r}><rect x={10 + i * 70} y={48 - h} width={58} height={h} rx={3} fill={`hsl(350 70% 50% / ${on ? 0.9 : 0.25})`} /><text x={39 + i * 70} y={61} fontSize={10} textAnchor="middle" fill="currentColor" fontWeight={on ? 700 : 400}>{['0 to 1', '2', '3', '4', 'over 4'][i]}: {r}%</text></g>; })}
          </svg>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3"><Stat label="mWHO class" value={L.cls} /><Stat label="CARPREG II" value={`${c.total} points`} /><Stat label="Predicted events" value={`${c.rate}%`} /></div>
      <div className="mt-3 rounded-xl border p-3" aria-live="polite">
        <Row k="Place of care">{m.care}</Row><Row k="Birth">{L.birth}</Row><Row k="Avoid">{L.avoid}</Row>
        <Row k="The baby">{L.cls === 'I' ? 'Fetal echo at 18 to 22 weeks when the lesion is congenital.' : 'Growth scans in the third trimester; fetal echo when the lesion is congenital; check the newborn\u2019s glucose and pulse after a beta blocker.'}</Row>
      </div>
      {Math.abs(m.mid - c.rate) > 14 && <p className="mt-2 text-sm"><b>The two scores disagree.</b> mWHO knows the lesion, CARPREG II knows the patient. {c.rate > m.mid ? 'Here her history adds risk that the lesion alone hides: plan by the higher one.' : 'Here the lesion is worse than its points: plan by the class.'}</p>}
    </Frame>
  );
}

/* ═════════ 9. hemodynamic-curve ═════════ */
function HemodynamicCurve() {
  const [w, setW] = useState(24);
  const [ph, setPh] = useState<string>('preg');
  const [valve, setValve] = useState<Valve>('none');
  const [area, setArea] = useState(1.2);
  const [bb, setBb] = useState(false);
  const co0 = 5, hr0 = 72;
  const phase = PHASES.find((p) => p.k === ph);
  const week = phase ? 40 : w;
  const coPct = interp(CO_WK, week);
  const co = co0 * (1 + coPct / 100) * (phase ? phase.co : 1);
  const hr = Math.max(50, Math.round(hr0 + interp(HR_WK, week) + (phase ? phase.hr : 0) - (bb ? 16 : 0)));
  const g = gradient(valve, area, co, hr);
  const la = valve === 'ms' ? Math.min(60, 8 + g) : 0;
  const edema = la >= 25;
  const gW = Array.from({ length: 41 }, (_, i) => [i, gradient(valve, area, co0 * (1 + interp(CO_WK, i) / 100), hr0 + interp(HR_WK, i) - (bb ? 16 : 0))] as [number, number]);
  const gP = PHASES.map((p) => ({ ...p, g: gradient(valve, area, co0 * 1.35 * p.co, hr0 + 18 + p.hr - (bb ? 16 : 0)) }));
  const gMax = Math.max(20, Math.ceil(Math.max(...gW.map((x) => x[1]), ...gP.map((x) => x.g)) / 20) * 20);
  const series: [string, readonly (readonly [number, number])[], number, string][] = [['Cardiac output', CO_WK, 350, ''], ['Plasma volume', PV_WK, 205, '6 3'], ['Heart rate (beats)', HR_WK, 150, '2 3'], ['Vascular resistance', SVR_WK, 40, '9 3 2 3']];
  return (
    <Frame id="hemodynamic-curve" title="What pregnancy asks of the heart" sub="Walk the weeks, then labor. Add a narrow valve and see where it fails." src={['md-hemo', 'md-valve']}>
      <Presets items={[{ l: 'Healthy heart', v: ['none', 24, 'preg', 0] }, { l: 'Mitral stenosis, 28 wk', v: ['ms', 28, 'preg', 0] }, { l: 'Same, on a beta blocker', v: ['ms', 28, 'preg', 1] }, { l: 'Mitral stenosis after birth', v: ['ms', 40, 'birth', 0] }, { l: 'Aortic stenosis, pushing', v: ['as', 40, 's2', 0] }]} onPick={(v) => { setValve(v[0] as Valve); setW(Number(v[1])); setPh(String(v[2])); setBb(v[3] === 1); }} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <Plot x={[0, 40]} y={[-35, 60]} xTicks={[0, 8, 16, 24, 32, 40]} yTicks={[-30, 0, 20, 40]} xLabel="Weeks of pregnancy" yLabel="Change, % (or beats)" title={`Hemodynamic change by week, week ${week} marked`}>
            {(sx: Scale, sy: Scale) => (
              <g>
                {series.map(([n, p, hue, dash]) => <path key={n} d={pathOf(Array.from({ length: 41 }, (_, i) => [i, interp(p, i)] as [number, number]), sx, sy)} fill="none" stroke={`hsl(${hue} 70% 48%)`} strokeWidth={2.4} strokeDasharray={dash || undefined} />)}
                <line x1={sx(week)} x2={sx(week)} y1={sy(-35)} y2={sy(60)} stroke="currentColor" strokeOpacity={0.6} />
                {series.map(([n, p, hue]) => <circle key={n} cx={sx(week)} cy={sy(interp(p, week))} r={4} fill={`hsl(${hue} 70% 48%)`} />)}
              </g>
            )}
          </Plot>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">{series.map(([n, p, hue, dash]) => <span key={n} className="inline-flex items-center gap-1"><svg width={20} height={6} aria-hidden="true"><path d="M0 3 H20" stroke={`hsl(${hue} 70% 48%)`} strokeWidth={3} strokeDasharray={dash || undefined} /></svg>{n} {interp(p, week) > 0 ? '+' : ''}{Math.round(interp(p, week))}</span>)}</div>
          <div className="mt-2"><Slider label="Week" value={w} min={0} max={40} onChange={(v) => { setW(v); setPh('preg'); }} /></div>
          <Segmented label="Or jump to the birth" value={ph} onChange={setPh} options={[{ v: 'preg', l: 'By week' }, ...PHASES.map((p) => ({ v: p.k as string, l: p.label }))]} />
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Valve" value={valve} onChange={setValve} options={[{ v: 'none', l: 'Normal' }, { v: 'ms', l: 'Mitral stenosis' }, { v: 'as', l: 'Aortic stenosis' }]} />
          <Slider label="Valve area" value={area} min={0.6} max={2.5} step={0.1} unit=" cm²" onChange={setArea} hint={valve === 'none' ? 'Choose a stenotic valve to use this' : area < 1 ? 'Severe' : area <= 1.5 ? (valve === 'ms' ? 'Severe by current criteria' : 'Moderate') : 'Mild to moderate'} />
          <Toggle label="Beta blocker" on={bb} onChange={setBb} hint="About 16 beats slower: longer diastole" />
          <div className="grid grid-cols-3 gap-2"><Stat label="Output" value={`${co.toFixed(1)} L`} /><Stat label="Pulse" value={hr} /><Stat label="Gradient" value={valve === 'none' ? 'none' : `${g} mm Hg`} tone={g >= 20 ? 'hsl(350 75% 50%)' : undefined} /></div>
          {valve !== 'none' && (
            <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label="Gradient through pregnancy and birth">
              <title>{`Mean gradient through pregnancy and birth, now ${g} mm Hg`}</title>
              <path d={gW.map(([x, y], i) => `${i ? 'L' : 'M'}${10 + x * 4.6} ${120 - (y / gMax) * 105}`).join(' ')} fill="none" stroke="hsl(350 75% 50%)" strokeWidth={2.4} />
              {!phase && <circle cx={10 + w * 4.6} cy={120 - (g / gMax) * 105} r={5} fill="hsl(350 75% 50%)" />}
              {gP.map((p, i) => <g key={p.k}><rect x={204 + i * 26} y={120 - (p.g / gMax) * 105} width={20} height={Math.max(1, (p.g / gMax) * 105)} rx={2} fill={`hsl(350 75% 50% / ${p.k === ph ? 0.95 : 0.4})`} /><text x={214 + i * 26} y={115 - (p.g / gMax) * 105} fontSize={9} textAnchor="middle" fill="currentColor">{p.g}</text><text x={214 + i * 26} y={132} fontSize={8} textAnchor="middle" fill="currentColor">{['term', '1st', '2nd', 'birth', '1 h', '2 wk'][i]}</text></g>)}
              <path d="M10 120 H358" stroke="currentColor" strokeOpacity={0.5} /><text x={100} y={132} fontSize={9} textAnchor="middle" fill="currentColor">weeks 0 to 40</text><text x={180} y={147} fontSize={9} textAnchor="middle" fill="currentColor">mean gradient, mm Hg</text>
            </svg>
          )}
        </div>
      </div>
      <div className="mt-3">
        {valve === 'none' ? <Verdict tone="ok" title={phase ? `${phase.label}: ${co.toFixed(1)} L/min` : `Week ${w}: output ${Math.round(coPct)}% above baseline`}>{phase?.k === 'birth' ? 'The uterus empties 300 to 500 mL into the veins and the vena cava opens. A healthy heart takes it.' : 'Resistance falls first and output rises to fill the space. A normal exam now includes a soft systolic murmur and a third heart sound, never a diastolic murmur.'}</Verdict>
          : valve === 'ms' ? <Verdict tone={edema ? 'stop' : g >= 12 ? 'warn' : 'ok'} title={edema ? `Left atrial pressure about ${la} mm Hg: pulmonary edema` : `Left atrial pressure about ${la} mm Hg`}>{edema ? 'Above about 25 mm Hg fluid leaks into the lungs. Slow the rate, sit her up, furosemide; do not give a bolus.' : 'Blood crosses only in diastole.'} {bb ? 'With the beta blocker each filling phase is longer, so the same output needs a lower gradient.' : 'Switch the beta blocker on and watch the gradient fall at the same output.'}</Verdict>
            : <Verdict tone={g >= 40 ? 'stop' : 'warn'} title={`Mean gradient ${g} mm Hg${g >= 40 ? ': severe range' : ''}`}>A gradient that rises in mid pregnancy shows a ventricle that can still pump. One that fails to rise is worse news. Keep preload and resistance up; a sudden spinal block takes both away.</Verdict>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Anchor points are published; points between them are joined by straight lines. Gradient by the Gorlin relation for a resting output of 5 L/min.</p>
    </Frame>
  );
}

/* ═════════ 10. lmwh-planner ═════════ */
const DOSE_TXT: Record<Dose, string> = { none: 'No heparin', surveil: 'No heparin; watch and teach the signs', proph: 'Prophylactic', inter: 'Intermediate', full: 'Therapeutic' };
function LmwhPlanner() {
  const [h, setH] = useState<Hist>('unprovoked');
  const [t, setT] = useState<Thromb>('none');
  const [fam, setFam] = useState(false);
  const [extra, setExtra] = useState(false);
  const [kg, setKg] = useState(78);
  const [ago, setAgo] = useState(10);
  const p = lmwhPlan(h, t, fam, extra);
  const inj = (d: Dose) => d === 'proph' ? 'enoxaparin 40 mg once a day' : d === 'inter' ? 'enoxaparin 40 mg every 12 h' : d === 'full' ? `enoxaparin ${fullDose(kg)} mg every 12 h (1 mg/kg)` : '';
  const hold = neuraxialHold(p.ante);
  const hue = (d: Dose) => ({ none: 150, surveil: 95, proph: 45, inter: 25, full: 350 })[d];
  const ukDose = kg < 50 ? '20 mg' : kg < 91 ? '40 mg' : kg < 131 ? '60 mg' : '80 mg';
  return (
    <Frame id="lmwh-planner" title="Heparin planner" sub="History and thrombophilia give the dose; the last dose gives the epidural time." src={['md-bcmvte', 'md-highlow', 'md-rcog37']}>
      <Presets items={[{ l: 'Clot on the pill', v: ['unprovoked', 'none', 0, 0] }, { l: 'Factor V Leiden, mother had PE', v: ['none', 'low', 1, 0] }, { l: 'Antithrombin deficiency', v: ['none', 'high', 0, 0] }, { l: 'DVT this pregnancy', v: ['current', 'none', 0, 0] }, { l: 'After knee surgery', v: ['provoked', 'none', 0, 0] }]} onPick={(v) => { setH(v[0] as Hist); setT(v[1] as Thromb); setFam(v[2] === 1); setExtra(v[3] === 1); }} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Segmented label="Earlier clot" value={h} onChange={setH} options={[{ v: 'none', l: 'None' }, { v: 'provoked', l: 'One, after surgery or injury' }, { v: 'unprovoked', l: 'One, unprovoked or hormonal' }, { v: 'two', l: 'Two or more' }, { v: 'current', l: 'In this pregnancy' }, { v: 'long', l: 'Lifelong treatment' }]} />
          <Segmented label="Thrombophilia" value={t} onChange={setT} options={[{ v: 'none', l: 'None' }, { v: 'low', l: 'Low risk' }, { v: 'high', l: 'High risk' }]} />
          <p className="text-xs text-muted-foreground">Low: one factor V Leiden or prothrombin gene, protein C or S deficiency. High: antithrombin deficiency, homozygous or combined variants, antiphospholipid syndrome.</p>
          <Toggle label="First-degree relative with a clot" on={fam} onChange={setFam} />
          <Toggle label="Added risk at birth" on={extra} onChange={setExtra} hint="Cesarean, hemorrhage, preeclampsia, BMI above 40, bed rest of a week" />
          <Slider label="Weight" value={kg} min={42} max={160} unit=" kg" onChange={setKg} hint={`UK preventive dose at this weight: ${ukDose} a day`} />
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 170" className="h-auto w-full" role="img" aria-label="Clot risk over time with heparin cover">
            <title>{`Antepartum ${DOSE_TXT[p.ante]}, postpartum ${DOSE_TXT[p.post]}`}</title>
            <path d="M10 118 C80 112 150 102 206 88 L212 28 C222 24 232 34 246 62 C270 92 300 108 350 114 V122 H10 Z" fill="hsl(350 70% 50% / .22)" stroke="hsl(350 70% 50%)" strokeWidth={1.8} />
            <path d="M208 14 V146" stroke="currentColor" strokeDasharray="3 3" /><text x={208} y={11} fontSize={10} textAnchor="middle" fill="currentColor" fontWeight={700}>birth</text>
            <rect x={10} y={128} width={196} height={18} rx={4} fill={`hsl(${hue(p.ante)} 70% 50% / .7)`} /><rect x={210} y={128} width={86} height={18} rx={4} fill={`hsl(${hue(p.post)} 70% 50% / .7)`} />
            <text x={108} y={141} fontSize={10} textAnchor="middle" fill="currentColor" fontWeight={700}>{p.ante === 'surveil' || p.ante === 'none' ? 'no heparin' : DOSE_TXT[p.ante]}</text><text x={253} y={141} fontSize={10} textAnchor="middle" fill="currentColor" fontWeight={700}>{p.post === 'surveil' ? 'watch' : p.post === 'none' ? 'none' : DOSE_TXT[p.post]}</text>
            <text x={10} y={162} fontSize={9} fill="currentColor">first trimester</text><text x={296} y={162} fontSize={9} textAnchor="middle" fill="currentColor">6 weeks after</text><text x={60} y={92} fontSize={10} fill="currentColor">daily clot risk (shape only)</text>
          </svg>
          <div className="rounded-xl border p-3" aria-live="polite">
            <Row k="Before birth"><b>{DOSE_TXT[p.ante]}</b>{inj(p.ante) && `: ${inj(p.ante)}`}</Row>
            <Row k="After birth"><b>{DOSE_TXT[p.post]}</b>{inj(p.post) && `: ${inj(p.post)}, 6 weeks`}</Row>
            <Row k="Why">{p.why}</Row>
          </div>
          {hold > 0 ? (
            <div className="space-y-2">
              <Slider label="Hours since the last dose" value={ago} min={0} max={36} unit=" h" onChange={setAgo} />
              <Verdict tone={ago >= hold ? 'ok' : 'stop'} title={ago >= hold ? `Epidural or spinal is allowed (${hold} h rule)` : `Not yet: ${hold - ago} h more`}>{p.ante === 'proph' ? 'Restart 12 h or more after the block and 4 h or more after the catheter is out.' : 'Restart a dose this size about 24 h after the block and 4 h or more after the catheter is out. Plan induction so this time is known.'}</Verdict>
            </div>
          ) : <Verdict tone="ok" title="No heparin on board: neuraxial block at any time">{p.post === 'proph' || p.post === 'inter' ? 'First dose after birth: 12 h or more after the block, 4 h or more after the catheter is out.' : 'Walk early, keep her hydrated, and look at the risk factors again after birth.'}</Verdict>}
        </div>
      </div>
      {t === 'high' && h === 'none' && <p className="mt-2 text-sm">Antiphospholipid syndrome also needs low-dose aspirin. With antithrombin deficiency many services go above the prophylactic dose.</p>}
    </Frame>
  );
}

/* ═════════ 11. tsh-trimester ═════════ */
function TshTrimester() {
  const [w, setW] = useState(10);
  const [x, setX] = useState(0);
  const [ft4, setFt4] = useState<Ft4>('high');
  const [lt4, setLt4] = useState(false);
  const [trab, setTrab] = useState(false);
  const [tpo, setTpo] = useState(false);
  const steps = [0.01, 0.02, 0.05, 0.1, 0.2, 0.4, 0.7, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 8, 10, 12, 15, 20, 30, 50];
  const tsh = steps[x];
  const r = readTsh(w, tsh, ft4, lt4, trab, tpo);
  const hcg = (g: number) => 0.85 * Math.exp(-(((g - 10) / (g < 10 ? 3 : 5.5)) ** 2)) + 0.15 * clamp((g - 4) / 6, 0, 1);
  const med = (g: number) => 1.6 - 0.9 * hcg(g) + (g > 20 ? 0.1 : 0);
  const Y = (v: number) => (Math.log10(clamp(v, 0.01, 50)) + 2) / (Math.log10(50) + 2);
  const wks = Array.from({ length: 37 }, (_, i) => i + 4);
  const dose = [100, 125, 135, 147, 147][w < 6 ? 0 : w < 9 ? 1 : w < 13 ? 2 : 3];
  return (
    <Frame id="tsh-trimester" title="Reading TSH in pregnancy" sub="hCG pulls TSH down when it peaks. Place the result on the curve, then read the action." src={['md-ata26', 'md-ata26s', 'md-gravesrev', 'md-lt4']}>
      <Presets items={[{ l: 'Hyperemesis, 10 wk', v: [10, 0, 'high', 0, 0, 0] }, { l: 'Graves, 9 wk', v: [9, 0, 'high', 0, 1, 0] }, { l: 'Hashimoto on treatment', v: [7, 15, 'normal', 1, 0, 1] }, { l: 'TSH 5 at 8 wk', v: [8, 15, 'normal', 0, 0, 1] }, { l: 'TSH 5 at 24 wk', v: [24, 15, 'normal', 0, 0, 0] }, { l: 'Overt', v: [12, 22, 'low', 0, 0, 1] }]} onPick={(v) => { setW(Number(v[0])); setX(Number(v[1])); setFt4(v[2] as Ft4); setLt4(v[3] === 1); setTrab(v[4] === 1); setTpo(v[5] === 1); }} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <Plot x={[4, 40]} y={[-0.05, 1.02]} xTicks={[4, 10, 16, 22, 28, 34, 40]} xLabel="Weeks" yLabel="TSH, mU/L (log scale)" title={`TSH ${tsh} mU/L at ${w} weeks`}>
            {(sx: Scale, sy: Scale) => (
              <g>
                <path d={`${pathOf(wks.map((g) => [g, Y(tshRange(g)[1])] as [number, number]), sx, sy)} ${wks.slice().reverse().map((g) => `L${sx(g)},${sy(Y(tshRange(g)[0]))}`).join(' ')} Z`} fill="hsl(150 60% 45% / .2)" />
                <path d={pathOf(wks.map((g) => [g, Y(med(g))] as [number, number]), sx, sy)} fill="none" stroke="hsl(150 60% 38%)" strokeWidth={2} />
                <path d={pathOf(wks.map((g) => [g, hcg(g)] as [number, number]), sx, sy)} fill="none" stroke="hsl(330 70% 55%)" strokeWidth={1.8} strokeDasharray="5 3" />
                <text x={sx(16)} y={sy(0.95)} fontSize={10} fill="hsl(330 70% 50%)">hCG (shape)</text>
                {[0.01, 0.1, 1, 4, 10, 50].map((v) => <text key={v} x={sx(4) - 5} y={sy(Y(v)) + 3} fontSize={9} textAnchor="end" fill="currentColor">{v}</text>)}
                {lt4 && <rect x={sx(4)} y={sy(Y(2.5))} width={sx(40) - sx(4)} height={sy(Y(0.5)) - sy(Y(2.5))} fill="none" stroke="hsl(205 70% 50%)" strokeDasharray="4 2" />}
                <circle cx={sx(w)} cy={sy(Y(tsh))} r={6.5} fill={r.tone === 'ok' ? 'hsl(150 60% 40%)' : r.tone === 'stop' ? 'hsl(350 75% 50%)' : 'hsl(35 90% 50%)'} stroke="hsl(var(--background))" strokeWidth={2} />
              </g>
            )}
          </Plot>
          <p className="text-xs text-muted-foreground">Green band: 0.1 to 4.0 mU/L in the first two trimesters, the nonpregnant range later. Blue box: target on levothyroxine, 0.5 to 2.5.</p>
        </div>
        <div className="space-y-2">
          <Slider label="Week" value={w} min={4} max={40} onChange={setW} />
          <Slider label={`TSH: ${tsh} mU/L`} value={x} min={0} max={steps.length - 1} onChange={setX} hint="The slider moves in unequal steps" />
          <Segmented label="Free T4" value={ft4} onChange={setFt4} options={[{ v: 'low', l: 'Low' }, { v: 'normal', l: 'Normal' }, { v: 'high', l: 'High' }]} />
          <Toggle label="Takes levothyroxine" on={lt4} onChange={setLt4} />
          <Toggle label="TRAb positive" on={trab} onChange={setTrab} />
          <Toggle label="TPO antibodies positive" on={tpo} onChange={setTpo} />
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={r.tone} title={r.title}>{r.body}</Verdict>
        {trab && <Verdict tone="warn" title="The baby">TRAb crosses the placenta even when the mother is cured. Repeat at 18 to 22 and 30 to 34 weeks; test the newborn on days 3 to 5 and again at 10 to 14.</Verdict>}
        {lt4 && <p className="text-sm">A woman who took 100 mcg before pregnancy needs on average about <b>{dose} mcg</b> at week {w} (mean rise 47% by week 16, starting near week 5).</p>}
      </div>
    </Frame>
  );
}

/* ═════════ 12. asm-risk ═════════ */
function PersonGrid({ pct, hue, label }: { pct: number; hue: number; label: string }) {
  const n = Math.round(clamp(pct, 0, 100) * 2);
  return (
    <svg viewBox="0 0 204 104" className="h-auto w-full" role="img" aria-label={label}>
      <title>{label}</title>
      {Array.from({ length: 200 }, (_, i) => <rect key={i} x={3 + (i % 20) * 10} y={3 + Math.floor(i / 20) * 10} width={7.4} height={7.4} rx={2} fill={i < n ? `hsl(${hue} 75% 50%)` : 'currentColor'} fillOpacity={i < n ? 1 : 0.15} />)}
    </svg>
  );
}
function AsmRisk() {
  const [k, setK] = useState('vpa');
  const [b, setB] = useState(1);
  const a = ASM.find((x) => x.k === k) ?? ASM[0];
  const i = Math.min(b, a.bands.length - 1);
  const band = a.bands[i];
  const ratio = band.rate / BACKGROUND_MCM;
  return (
    <Frame id="asm-risk" title="Antiseizure drugs in numbers" sub="Drug and dose at conception, shown as 200 pregnancies next to 200 without exposure." src={['md-eurap', 'md-aan24', 'md-moneadlev']}>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Drug">
        {ASM.map((d) => <button key={d.k} type="button" role="radio" aria-checked={k === d.k} onClick={() => { setK(d.k); setB(0); }} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', k === d.k ? 'border-primary bg-primary/15' : 'hover:bg-muted')}>{d.name}</button>)}
      </div>
      {a.bands.length > 1 && <div className="mt-3"><Segmented label="Dose at conception" value={String(i)} onChange={(v) => setB(Number(v))} options={a.bands.map((x, n) => ({ v: String(n), l: x.l }))} /></div>}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div><div className="mb-1 text-sm font-semibold">{a.name}: {band.rate}%</div><PersonGrid pct={band.rate} hue={350} label={`${band.rate} percent major malformations with ${a.name}`} /><div className="text-xs text-muted-foreground">{a.bands.length === 1 ? band.l : ''} {/^\d/.test(band.ci) ? `95% CI ${band.ci}` : ''}</div></div>
        <div><div className="mb-1 text-sm font-semibold">No drug: about {BACKGROUND_MCM}%</div><PersonGrid pct={BACKGROUND_MCM} hue={205} label="About 2.6 percent without exposure" /><div className="text-xs text-muted-foreground">Range 2.4 to 2.9%</div></div>
      </div>
      <Plot x={[0, 27]} y={[0, ASM.length]} h={210} xTicks={[0, 5, 10, 15, 20, 25]} xLabel="Major malformations, % (dot = one dose band)" title="All drugs and dose bands" pad={{ l: 92, r: 12, t: 8, b: 34 }}>
        {(sx: Scale, sy: Scale) => (
          <g>
            <rect x={sx(2.4)} y={sy(ASM.length)} width={sx(2.9) - sx(2.4)} height={sy(0) - sy(ASM.length)} fill="hsl(205 70% 50% / .35)" />
            {ASM.map((d, n) => {
              const y = sy(ASM.length - n - 0.5);
              return (
                <g key={d.k} opacity={d.k === k ? 1 : 0.5}>
                  <text x={sx(0) - 6} y={y + 3} fontSize={10} textAnchor="end" fontWeight={d.k === k ? 700 : 400} fill="currentColor">{d.name}</text>
                  <line x1={sx(d.bands[0].rate)} x2={sx(d.bands[d.bands.length - 1].rate)} y1={y} y2={y} stroke="hsl(350 70% 50%)" strokeWidth={2} />
                  {d.bands.map((x, m) => <circle key={x.l} cx={sx(x.rate)} cy={y} r={d.k === k && m === i ? 6 : 4} fill="hsl(350 70% 50%)" />)}
                </g>
              );
            })}
          </g>
        )}
      </Plot>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Pooled estimate 2024" value={`${a.meta}%`} /><Stat label="Child IQ at 6 years" value={a.iq ?? 'no figure'} /><Stat label="Autism per 1,000" value={a.asd ?? 'no figure'} /><Stat label="Level falls by" value={a.fall ? `${a.fall}%` : 'no figure'} />
      </div>
      <div className="mt-3"><Verdict tone={k === 'vpa' ? 'stop' : ratio > 1.6 ? 'warn' : 'ok'} title={`${ratio.toFixed(1)} times the background rate`}>{a.note} {a.fall ? `Same tablet, ${a.fall}% less in the blood at the lowest point: take a level before pregnancy and monthly after.` : ''} {k === 'vpa' ? 'If a woman is already pregnant on it, call neurology the same day; do not stop it abruptly.' : 'Never stop it suddenly at the positive test.'} Folic acid at least 0.4 mg a day and a detailed scan at 18 to 22 weeks.</Verdict></div>
    </Frame>
  );
}

/* ═════════ 13. platelet-path ═════════ */
function PlateletPath() {
  const [tab, setTab] = useState<'plt' | 'iron'>('plt');
  const [c, setC] = useState(104);
  const [w, setW] = useState(33);
  const [before, setBefore] = useState(false);
  const [htn, setHtn] = useState(false);
  const [bleed, setBleed] = useState(false);
  const [near, setNear] = useState(true);
  const [kg, setKg] = useState(62);
  const [hb, setHb] = useState(8.4);
  const [target, setTarget] = useState(11);
  const [stores, setStores] = useState<'500' | '1000'>('500');
  const p = plateletCause({ count: c, weeks: w, before, htn, bleed, near });
  const N = { normal: 'Normal count', gest: 'Gestational thrombocytopenia', itp: 'Immune thrombocytopenia (ITP) likely', pre: 'Preeclampsia or HELLP until excluded', unsure: 'Gestational or immune' }[p.k];
  const treat = p.k === 'itp' && (c < 30 || bleed || (near && c < 70));
  const need = ironDeficit(kg, hb, target, Number(stores));
  const cut = anemiaCut(w);
  const iv = w >= 14 && ((w < 28 && hb < 9) || (w >= 28 && hb < 10));
  const X = (v: number) => 12 + (clamp(v, 0, 260) / 260) * 336;
  return (
    <Frame id="platelet-path" title="Low platelets, low hemoglobin" sub="Name the cause from count, timing and history; plan the block, the birth and the baby." src={['md-plt207', 'md-bcmanemia', 'md-ganzoni', 'md-ironrev']}>
      <Segmented value={tab} onChange={setTab} label="Problem" options={[{ v: 'plt', l: 'Platelets' }, { v: 'iron', l: 'Hemoglobin and iron' }]} />
      {tab === 'plt' ? (
        <div className="mt-3 space-y-3">
          <Presets items={[{ l: '104 at 33 weeks', v: [104, 33, 0, 0, 1] }, { l: '42 at 9 weeks', v: [42, 9, 1, 0, 0] }, { l: '88 with BP 158/102', v: [88, 34, 0, 1, 1] }, { l: '58, birth near', v: [58, 38, 1, 0, 1] }]} onPick={(v) => { setC(v[0]); setW(v[1]); setBefore(v[2] === 1); setHtn(v[3] === 1); setNear(v[4] === 1); setBleed(false); }} />
          <svg viewBox="0 0 360 84" className="h-auto w-full" role="img" aria-label="Platelet thresholds">
            <title>{`Platelets ${c}`}</title>
            {([[0, 30, 350], [30, 50, 15], [50, 70, 35], [70, 150, 60], [150, 260, 150]] as const).map(([a, b, hue]) => <rect key={a} x={X(a)} y={24} width={X(b) - X(a)} height={16} fill={`hsl(${hue} 70% 50% / .5)`} />)}
            {([[30, 'treat ITP'], [50, 'surgery'], [70, 'epidural'], [150, 'normal']] as const).map(([v, l], n) => <g key={v}><path d={`M${X(v)} 22 V44`} stroke="currentColor" strokeWidth={1.4} /><text x={n === 3 ? X(v) : X(v) - 6} y={[55, 67, 79, 55][n]} fontSize={9.5} textAnchor={n === 3 ? 'middle' : 'start'} fill="currentColor">{v} {l}</text></g>)}
            <path d={`M${X(c)} 22 l-6 -10 h12 Z`} fill="hsl(350 80% 50%)" /><text x={clamp(X(c), 14, 340)} y={9} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{c}</text>
          </svg>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-2">
              <Slider label="Platelets" value={c} min={4} max={260} unit=" x10⁹/L" onChange={setC} />
              <Slider label="Week" value={w} min={5} max={41} onChange={setW} />
              <Toggle label="Low before pregnancy" on={before} onChange={setBefore} />
              <Toggle label="BP 140/90 or more" on={htn} onChange={setHtn} />
              <Toggle label="Bleeding" on={bleed} onChange={setBleed} />
              <Toggle label="Birth within about 2 weeks" on={near} onChange={setNear} />
            </div>
            <div className="space-y-2">
              <Verdict tone={p.k === 'normal' || p.k === 'gest' ? 'ok' : p.k === 'pre' || treat ? 'stop' : 'warn'} title={N}>{p.why} {p.k === 'gest' ? 'Repeat every 4 weeks and after birth.' : p.k === 'pre' ? 'Send AST, creatinine, LDH and a smear now; see Severe preeclampsia, eclampsia and HELLP.' : p.k === 'itp' ? 'Exclude HIV, hepatitis C, lupus, drugs and a clumped sample.' : ''}</Verdict>
              <div className="rounded-xl border p-3" aria-live="polite">
                <Row k="Treatment">{p.k === 'itp' ? (treat ? 'Prednisone 10 to 20 mg a day, or IV immune globulin 1 g/kg when speed matters. Platelets only for bleeding or surgery.' : 'None now: no bleeding, count above 30.') : p.k === 'pre' ? 'Treat the disease: magnesium, blood pressure, delivery.' : 'None.'}</Row>
                <Row k="Neuraxial">{c >= 70 ? 'Acceptable if stable, clotting normal, no anticoagulant.' : 'Below 70: usually not. Raise the count first, or plan IV analgesia.'}{p.k === 'pre' ? ' Repeat within hours: it can fall fast.' : ''}</Row>
                <Row k="Birth">{p.k === 'pre' ? 'Date set by the hypertension.' : 'Vaginal unless obstetric reasons.'}{c < 50 ? ' Get above 50 for cesarean.' : ''}</Row>
                <Row k="Newborn">{p.k === 'itp' || p.k === 'unsure' ? 'No scalp electrode or vacuum. Cord count, then daily to the lowest point on days 2 to 5. About a quarter are low, brain bleeding is under 1%.' : p.k === 'pre' ? 'Small or preterm babies can have low platelets for a few days.' : 'No extra tests. If the baby is low without a reason, think of alloimmune disease.'}</Row>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Presets items={[{ l: '8.4 at 33 weeks', v: [62, 8.4, 33] }, { l: '10.7 at 22 weeks', v: [70, 10.7, 22] }, { l: '9.6 at 10 weeks', v: [55, 9.6, 10] }]} onPick={(v) => { setKg(v[0]); setHb(v[1]); setW(v[2]); }} />
            <Slider label="Week" value={w} min={5} max={41} onChange={setW} />
            <Slider label="Hemoglobin" value={hb} min={5} max={14} step={0.1} unit=" g/dL" onChange={setHb} hint={`Anemia at this week: below ${cut}`} />
            <Slider label="Prepregnancy weight" value={kg} min={40} max={130} unit=" kg" onChange={setKg} />
            <Slider label="Target hemoglobin" value={target} min={11} max={15} step={0.5} unit=" g/dL" onChange={setTarget} />
            <Segmented label="Iron for stores" value={stores} onChange={setStores} options={[{ v: '500', l: '500 mg' }, { v: '1000', l: '1,000 mg' }]} />
          </div>
          <div className="space-y-3">
            <svg viewBox="0 0 360 120" className="h-auto w-full" role="img" aria-label="Iron needed">
              <title>{`Iron deficit ${need} mg`}</title>
              <text x={6} y={14} fontSize={11} fill="currentColor">Needed: {need} mg</text>
              <rect x={6} y={20} width={clamp((need / 3200) * 346, 4, 346)} height={18} rx={4} fill="hsl(5 70% 50%)" />
              <text x={6} y={58} fontSize={11} fill="currentColor">One 1,000 mg infusion</text><rect x={6} y={64} width={108} height={14} rx={4} fill="hsl(25 80% 50%)" />
              <text x={6} y={96} fontSize={11} fill="currentColor">4 weeks of daily tablets, absorbed (about 10 mg a day)</text><rect x={6} y={102} width={30} height={14} rx={4} fill="hsl(205 70% 50%)" />
            </svg>
            <p className="text-sm">{kg} kg x ({target} - {hb}) x 2.4 + {stores} = <b>{need} mg</b> of iron.</p>
            <Verdict tone={hb >= cut ? 'ok' : iv ? 'stop' : 'warn'} title={hb >= cut ? 'Not anemic at this week' : iv ? 'Anemia: IV iron is a good first choice' : 'Anemia: start oral iron'}>
              {hb >= cut ? 'Check ferritin anyway: below 30 ng/mL treat the deficiency before the hemoglobin falls.' : iv ? 'Below 9 before 28 weeks or below 10 after it, time is short for tablets. Confirm ferritin below 30, give the deficit in one or two infusions, recheck in 3 to 4 weeks.' : `Ferrous sulfate 325 mg once a day or every other day, then recheck in 3 to 4 weeks.${w < 14 ? ' IV iron is not used in the first trimester.' : ' No rise, intolerance or malabsorption: change to IV.'}`}
              {hb < 6 ? ' Below 6 g/dL transfusion is advised.' : ''}
            </Verdict>
            <p className="text-xs text-muted-foreground">Low MCV with normal ferritin: electrophoresis finds beta thalassemia; alpha needs DNA. Test the partner before the fetus is at risk.</p>
          </div>
        </div>
      )}
    </Frame>
  );
}

export const TOOLS_MD: Record<string, () => ReactElement> = {
  'ogtt-lab': () => <OgttLab />,
  'insulin-lab': () => <InsulinLab />,
  'idm-newborn': () => <IdmNewborn />,
  'icp-planner': () => <IcpPlanner />,
  'liver-sorter': () => <LiverSorter />,
  'puqe': () => <PuqeTool />,
  'rash-finder': () => <RashFinder />,
  'heart-risk': () => <HeartRisk />,
  'hemodynamic-curve': () => <HemodynamicCurve />,
  'lmwh-planner': () => <LmwhPlanner />,
  'tsh-trimester': () => <TshTrimester />,
  'asm-risk': () => <AsmRisk />,
  'platelet-path': () => <PlateletPath />,
};
