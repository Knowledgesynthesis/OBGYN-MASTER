/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Eye, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { rangeFill } from '@/lib/range';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  BELL, CONDS, FLUIDS, LATENCY, PHASES, RISK_PTS,
  bell, cervixPlan, cervixRisk, clamp, ga, glucoseAct, nnt, pprom, ptl, romBench, shapeOf, steroidClock, timing, tocolytics, undelivered, wk,
  type CervixIn, type Fluid, type Hist, type PpromIn, type PtlIn, type TocIn,
} from '@/lib/clinical/pt';

const VIOLET = 'hsl(275 65% 55%)';
const GREEN = 'hsl(150 60% 38%)';
const AMBER = 'hsl(38 90% 48%)';
const RED = 'hsl(350 72% 50%)';
const BLUE = 'hsl(215 70% 52%)';

function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>
      ))}
    </div>
  );
}
function Steps({ items }: { items: string[] }) {
  return <ul className="mt-1 list-disc space-y-0.5 pl-4">{items.map((s) => <li key={s}>{s}</li>)}</ul>;
}
function GaSlider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="block text-sm">
      <span className="flex items-baseline justify-between"><span className="font-medium">{label}</span><span className="text-base font-semibold tabular-nums">{ga(value)} weeks</span></span>
      <input type="range" style={rangeFill(value, min, max)} min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full" aria-label={label} aria-valuetext={`${ga(value)} weeks`} />
    </label>
  );
}
function Chip({ children, hue }: { children: ReactNode; hue: number }) {
  return <span className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: `hsl(${hue} 70% 50% / .16)`, border: `1px solid hsl(${hue} 60% 50% / .5)` }}>{children}</span>;
}

/* ───────────── 1. cervix-lab ───────────── */
const EX = 312; const PX = 4.6; const CYL = 150;
function CervixScan({ mm, open, mark }: { mm: number; open: boolean; mark: 'A' | 'B' | 'C' | null }) {
  const total = Math.max(mm, 42) + 1;
  const x0 = EX - total * PX; // anatomical internal os
  const len = open ? 0 : mm;
  const xf = EX - len * PX; // functional internal os
  const depth = xf - x0;
  const sh = open ? 'U' : shapeOf(mm);
  const half = open ? 34 : clamp(depth * (sh === 'U' ? 0.24 : 0.2), 0, 34);
  const funnel = sh === 'T'
    ? `M${x0} ${CYL - 4} L${xf} ${CYL} L${x0} ${CYL + 4} Z`
    : sh === 'U'
      ? `M${x0 - 6} ${CYL - half - 6} C${x0 + depth * 0.55} ${CYL - half - 2} ${xf} ${CYL - half * 0.8} ${xf} ${CYL} C${xf} ${CYL + half * 0.8} ${x0 + depth * 0.55} ${CYL + half + 2} ${x0 - 6} ${CYL + half + 6} Z`
      : `M${x0 - 4} ${CYL - half - 4} L${xf} ${CYL} L${x0 - 4} ${CYL + half + 4} Z`;
  const pt = mark === 'A' ? x0 : mark === 'B' ? xf : (xf + EX) / 2;
  const t = `Drawn transvaginal scan: closed cervix ${open ? 0 : mm} mm, ${sh}-shaped`;
  return (
    <svg viewBox="0 0 360 262" className="h-auto w-full rounded-xl" role="img" aria-label={t}>
      <title>{t}</title>
      <defs>
        <pattern id="pt-speckle" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="hsl(210 6% 44%)" /><circle cx="2" cy="2" r="1.1" fill="hsl(210 6% 62%)" /><circle cx="5" cy="5.5" r="0.9" fill="hsl(210 6% 32%)" /></pattern>
        <clipPath id="pt-fan"><path d="M150 0 L210 0 L356 210 Q180 288 4 210 Z" /></clipPath>
      </defs>
      <rect width="360" height="262" rx="12" fill="hsl(215 20% 7%)" />
      <g clipPath="url(#pt-fan)">
        <rect width="360" height="262" fill="hsl(215 10% 20%)" />
        <path d={`M0 ${CYL - 50} L${x0} ${CYL - 38} L${x0} ${CYL + 38} L0 ${CYL + 60} Z`} fill="hsl(215 25% 5%)" />
        <ellipse cx={Math.max(18, x0 - 62)} cy={CYL + 6} rx="42" ry="46" fill="hsl(215 8% 26%)" stroke="hsl(0 0% 88%)" strokeWidth="4" />
        <path d={`M${x0} ${CYL - 42} Q${(x0 + EX) / 2} ${CYL - 56} ${EX + 4} ${CYL - 34} Q${EX + 12} ${CYL - 14} ${EX} ${CYL} L${x0} ${CYL} Z`} fill="url(#pt-speckle)" stroke="hsl(0 0% 75%)" strokeOpacity="0.5" />
        <path d={`M${x0} ${CYL + 42} Q${(x0 + EX) / 2} ${CYL + 56} ${EX + 4} ${CYL + 34} Q${EX + 12} ${CYL + 14} ${EX} ${CYL} L${x0} ${CYL} Z`} fill="url(#pt-speckle)" stroke="hsl(0 0% 75%)" strokeOpacity="0.5" />
        <path d="M70 34 Q140 20 196 48 Q150 84 84 76 Q58 58 70 34 Z" fill="hsl(215 30% 4%)" stroke="hsl(0 0% 80%)" strokeOpacity="0.5" />
        <path d={funnel} fill="hsl(215 25% 5%)" stroke="hsl(0 0% 92%)" strokeOpacity="0.8" strokeWidth="1.5" />
        {!open && <line x1={xf} x2={EX} y1={CYL} y2={CYL} stroke="hsl(0 0% 94%)" strokeWidth="1.6" strokeDasharray="1 2" />}
      </g>
      {!open && !mark && (
        <g stroke="hsl(55 95% 60%)" strokeWidth="1.8">
          <path d={`M${xf - 5} ${CYL} h10 M${xf} ${CYL - 5} v10 M${EX - 5} ${CYL} h10 M${EX} ${CYL - 5} v10`} />
          <line x1={xf} x2={EX} y1={CYL + 16} y2={CYL + 16} /><path d={`M${xf} ${CYL + 11} v10 M${EX} ${CYL + 11} v10`} />
        </g>
      )}
      {!open && !mark && <text x={(xf + EX) / 2} y={CYL + 32} textAnchor="middle" fontSize="13" fontWeight="700" fill="hsl(55 95% 65%)">{mm} mm</text>}
      {mark && (
        <g stroke="hsl(190 95% 60%)" strokeWidth="2">
          <path d={`M${pt - 6} ${CYL} h12 M${pt} ${CYL - 6} v12 M${EX - 6} ${CYL} h12 M${EX} ${CYL - 6} v12`} /><line x1={pt} x2={EX} y1={CYL + 18} y2={CYL + 18} />
        </g>
      )}
      <g fontSize="10.5" fill="hsl(0 0% 88%)">
        <text x="132" y="54" textAnchor="middle">bladder</text>
        <text x={Math.max(18, x0 - 62)} y={CYL + 10} textAnchor="middle">head</text>
        <text x={EX + 2} y={CYL - 40} textAnchor="middle">external os</text>
        <text x="10" y="252">closed part: {open ? 'none' : `${mm} mm`}</text>
        <text x="350" y="252" textAnchor="end">shape {sh}</text>
      </g>
    </svg>
  );
}
const HISTS: { v: Hist; l: string }[] = [{ v: 'none', l: 'No prior preterm birth' }, { v: 'late', l: 'Prior at 34 to 36 wk' }, { v: 'early', l: 'Prior before 34 wk' }, { v: 'loss', l: 'Painless loss, 2nd trimester' }];
const CX_PRE: { l: string; v: CervixIn }[] = [
  { l: 'First baby, 17 mm', v: { mm: 17, weeks: 20, hist: 'none', twins: false, open: false } },
  { l: 'Birth at 28 weeks before, 21 mm', v: { mm: 21, weeks: 19, hist: 'early', twins: false, open: false } },
  { l: 'Twins, 22 mm', v: { mm: 22, weeks: 20, hist: 'none', twins: true, open: false } },
  { l: 'Open cervix at 21 weeks', v: { mm: 5, weeks: 21, hist: 'none', twins: false, open: true } },
  { l: '20 mm at 25 weeks', v: { mm: 20, weeks: 25, hist: 'none', twins: false, open: false } },
];
function CervixLab() {
  const [c, setC] = useState<CervixIn>(CX_PRE[0].v);
  const [mark, setMark] = useState<'A' | 'B' | 'C' | null>(null);
  const plan = cervixPlan(c);
  const risk = cervixRisk(c.mm);
  const curve = useMemo(() => Array.from({ length: 46 }, (_, k): [number, number] => [k + 5, cervixRisk(k + 5)]), []);
  const set = (p: Partial<CervixIn>) => { setC((s) => ({ ...s, ...p })); setMark(null); };
  return (
    <Frame id="cervix-lab" title="Cervix lab" sub="Shorten the cervix, change the history, and watch the picture, the risk and the plan move together." src={['pt-iams96', 'pt-smfm70', 'pt-isuogcl', 'pt-afp22']}>
      <Presets items={CX_PRE} onPick={(v) => { setC(v); setMark(null); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <CervixScan mm={c.mm} open={c.open} mark={mark} />
          <Slider label="Closed length" value={c.mm} min={3} max={45} unit=" mm" onChange={(v) => set({ mm: v })} accent={VIOLET} />
          <Slider label="Weeks" value={c.weeks} min={16} max={28} unit=" wk" onChange={(v) => set({ weeks: v })} accent={VIOLET} />
          {!c.open && c.mm <= 34 && (
            <div className="rounded-xl border p-2.5 text-sm">
              <div className="mb-1.5 font-medium">Where do you put the inner caliper?</div>
              <div className="flex flex-wrap gap-1.5">
                {([['A', 'Mouth of the funnel'], ['B', 'Tip of the funnel'], ['C', 'Middle of the canal']] as const).map(([k, l]) => (
                  <button key={k} type="button" aria-pressed={mark === k} onClick={() => setMark(mark === k ? null : k)} className={cn('rounded-lg border px-2 py-1 text-xs font-medium', mark === k && 'border-primary bg-primary/10')}>{l}</button>
                ))}
              </div>
              <div aria-live="polite" className="mt-1.5 text-muted-foreground">
                {mark === 'A' && 'Too long: this counts the open funnel as cervix and hides a short one.'}
                {mark === 'B' && `Right: only the closed part counts, ${c.mm} mm. Take three good images and record the shortest.`}
                {mark === 'C' && 'Too short: the closed canal starts at the tip of the funnel.'}
              </div>
            </div>
          )}
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="History" value={c.hist} options={HISTS} onChange={(v) => set({ hist: v })} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Twins" on={c.twins} onChange={(v) => set({ twins: v })} />
            <Toggle label="Open on exam" on={c.open} onChange={(v) => set({ open: v })} hint="painless" />
          </div>
          <Verdict tone={plan.tone} title={plan.title}><Steps items={plan.steps} /><p className="mt-1.5"><b>Why:</b> {plan.why}</p><Cite ids={plan.src} className="mt-2" /></Verdict>
          <div>
            <Plot w={360} h={190} x={[5, 50]} y={[0, 40]} xTicks={[10, 20, 25, 30, 40, 50]} yTicks={[0, 10, 20, 30, 40]} xLabel="cervical length at 24 weeks (mm)" yLabel="birth before 35 wk (%)" title={`Risk of spontaneous birth before 35 weeks at ${c.mm} mm or less: about ${risk.toFixed(0)} percent`}>
              {(sx, sy) => (
                <g>
                  <rect x={sx(5)} y={sy(40)} width={sx(25) - sx(5)} height={sy(0) - sy(40)} fill={VIOLET} opacity={0.08} />
                  <path d={pathOf(curve, sx, sy)} fill="none" stroke={VIOLET} strokeWidth={2.5} />
                  {RISK_PTS.slice(0, 6).map(([m, r]) => <circle key={m} cx={sx(m)} cy={sy(r)} r={3} fill={VIOLET} />)}
                  <line x1={sx(clamp(c.mm, 5, 50))} x2={sx(clamp(c.mm, 5, 50))} y1={sy(0)} y2={sy(risk)} stroke="currentColor" strokeDasharray="3 3" />
                  <circle cx={sx(clamp(c.mm, 5, 50))} cy={sy(risk)} r={6} fill={RED} stroke="white" strokeWidth={1.5} />
                  <text x={sx(48)} y={sy(35)} textAnchor="end" fontSize={12} fontWeight={700} fill="currentColor">{c.mm <= 13 ? '35% or more' : `about ${risk.toFixed(0)}%`}</text>
                </g>
              )}
            </Plot>
            <p className="text-xs text-muted-foreground">Women at or below each length, singletons without symptoms, no treatment (2,915 women). Dots: the published relative risks times our baseline of 2.5% above 40 mm. {c.hist === 'early' || c.hist === 'late' ? 'With a prior spontaneous preterm birth the risk is higher: 33% at under 25 mm.' : c.twins ? 'Twins start from a much higher baseline.' : ''}</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. ptl-triage ───────────── */
const PTL_PRE: { l: string; v: PtlIn }[] = [
  { l: 'Pains, long cervix, 31+0', v: { day: wk(31), ctx: 7, dil: 1, eff: 30, cl: 28, marker: 'none', rom: false, infected: false, bleed: false, resus: true } },
  { l: '4 cm at 29+3', v: { day: wk(29, 3), ctx: 10, dil: 4, eff: 90, cl: null, marker: 'none', rom: false, infected: false, bleed: false, resus: true } },
  { l: '11 mm at 33+0', v: { day: wk(33), ctx: 6, dil: 1, eff: 50, cl: 11, marker: 'none', rom: false, infected: false, bleed: false, resus: true } },
  { l: 'Fever at 30+0', v: { day: wk(30), ctx: 12, dil: 4, eff: 80, cl: null, marker: 'none', rom: false, infected: true, bleed: false, resus: true } },
  { l: '23+2, wants intensive care', v: { day: wk(23, 2), ctx: 8, dil: 4, eff: 80, cl: null, marker: 'none', rom: false, infected: false, bleed: false, resus: true } },
];
const onHue = { yes: 150, maybe: 38, no: 220 }; const onTxt = { yes: 'Yes', maybe: 'Maybe', no: 'No' };
function PtlTriage() {
  const [i, setI] = useState<PtlIn>(PTL_PRE[0].v);
  const set = (p: Partial<PtlIn>) => setI((s) => ({ ...s, ...p }));
  const r = ptl(i);
  const strip = useMemo(() => {
    const n = clamp(i.ctx, 0, 15); const pts: [number, number][] = [];
    for (let k = 0; k <= 240; k++) {
      const t = k / 4; let y = 10 + Math.sin(k * 0.9) * 0.8;
      for (let j = 0; j < n; j++) { const c = ((j + 0.5) * 60) / n + ((j * 37) % 5) * 0.2; y += (r.state === 'unlikely' ? 28 : 52) * Math.exp(-((t - c) ** 2) / 0.9); }
      pts.push([t, Math.min(100, y)]);
    }
    return pts;
  }, [i.ctx, r.state]);
  return (
    <Frame id="ptl-triage" title="Is this preterm labor?" sub="Contractions, exam and cervical length in. Diagnosis, reason and bundle out." src={['pt-afp17', 'pt-tsoi03', 'pt-nice25', 'pt-ffn24']}>
      <Presets items={PTL_PRE} onPick={setI} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Plot w={360} h={130} x={[0, 60]} y={[0, 100]} xTicks={[0, 10, 20, 30, 40, 50, 60]} yTicks={[0, 50, 100]} xLabel="one hour (minutes)" yLabel="tocometer" title={`${i.ctx} contractions in one hour`}>
            {(sx, sy) => <path d={pathOf(strip, sx, sy)} fill="none" stroke={VIOLET} strokeWidth={1.8} />}
          </Plot>
          <GaSlider label="Gestation" value={i.day} min={wk(22)} max={wk(36, 6)} onChange={(v) => set({ day: v })} />
          <Slider label="Contractions an hour" value={i.ctx} min={0} max={15} onChange={(v) => set({ ctx: v })} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Dilation" value={i.dil} min={0} max={8} unit=" cm" onChange={(v) => set({ dil: v })} />
            <Slider label="Effacement" value={i.eff} min={0} max={100} step={10} unit="%" onChange={(v) => set({ eff: v })} />
          </div>
          <Toggle label="Transvaginal length measured" on={i.cl !== null} onChange={(v) => set({ cl: v ? 22 : null })} />
          {i.cl !== null && <Slider label="Cervical length" value={i.cl} min={3} max={45} unit=" mm" onChange={(v) => set({ cl: v })} />}
          <Segmented label="PAMG-1 or phIGFBP-1 swab" value={i.marker} options={[{ v: 'none', l: 'Not done' }, { v: 'neg', l: 'Negative' }, { v: 'pos', l: 'Positive' }]} onChange={(v) => set({ marker: v })} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Ruptured membranes" on={i.rom} onChange={(v) => set({ rom: v })} />
            <Toggle label="Signs of infection" on={i.infected} onChange={(v) => set({ infected: v })} />
            <Toggle label="Heavy bleeding" on={i.bleed} onChange={(v) => set({ bleed: v })} />
            {i.day < wk(24) && <Toggle label="Intensive care planned" on={i.resus} onChange={(v) => set({ resus: v })} />}
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.tone} title={r.title}>{r.why}</Verdict>
          <div className="divide-y rounded-xl border">
            {r.bundle.map((b) => (
              <div key={b.name} className="grid grid-cols-[4rem_minmax(0,1fr)] gap-2 p-2.5 text-sm">
                <span><Chip hue={onHue[b.on]}>{onTxt[b.on]}</Chip></span>
                <span><b>{b.name}.</b> <span className="text-muted-foreground">{b.text}</span></span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Fetal fibronectin is not listed: sales ended worldwide on September 30, 2024. Here 4 or more contractions an hour count as regular; that line is ours, 6 or more is the published stronger sign.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. tocolytic-pick ───────────── */
const TOC0: TocIn = { day: wk(29), mg: true, lowBp: false, heart: false, renal: false, bleedDis: false, asa: false, dm: false, infected: false, bleed: false };
const TOC_PRE: { l: string; v: TocIn }[] = [
  { l: '29 weeks on magnesium', v: TOC0 }, { l: '33 weeks, healthy', v: { ...TOC0, day: wk(33), mg: false } },
  { l: 'Aortic insufficiency, 28 weeks', v: { ...TOC0, day: wk(28), heart: true, mg: false } }, { l: 'Chorioamnionitis', v: { ...TOC0, infected: true } },
];
const stHue = { first: 150, ok: 200, care: 38, no: 350 }; const stTxt = { first: 'First choice', ok: 'Possible', care: 'With care', no: 'No' };
function TocolyticPick() {
  const [i, setI] = useState<TocIn>(TOC0);
  const set = (p: Partial<TocIn>) => setI((s) => ({ ...s, ...p }));
  const r = tocolytics(i);
  const T: [keyof TocIn, string][] = [['mg', 'On magnesium'], ['lowBp', 'Low blood pressure'], ['heart', 'Heart disease'], ['renal', 'Kidney or liver disease'], ['bleedDis', 'Bleeding disorder or ulcer'], ['asa', 'Aspirin-sensitive asthma'], ['dm', 'Poorly controlled diabetes'], ['infected', 'Suspected infection'], ['bleed', 'Bleeding, unstable']];
  return (
    <Frame id="tocolytic-pick" title="Pick a tocolytic" sub="Forty-eight hours for steroids and transfer. Which drug does this mother allow?" src={['pt-afp17', 'pt-msdptl', 'pt-bcmmag', 'pt-apostel3', 'pt-apostel8']}>
      <Presets items={TOC_PRE} onPick={setI} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="min-w-0 space-y-3">
          <GaSlider label="Gestation" value={i.day} min={wk(22)} max={wk(36, 6)} onChange={(v) => set({ day: v })} />
          <div className="grid grid-cols-2 gap-2">{T.map(([k, l]) => <Toggle key={k} label={l} on={i[k] as boolean} onChange={(v) => set({ [k]: v })} />)}</div>
        </div>
        <div className="min-w-0 space-y-2">
          {r.stop ? <Verdict tone="stop" title="No tocolysis">{r.stop}</Verdict> : <Verdict tone="info" title="Stop at 48 hours">In placebo trials the delay itself did not make babies healthier. Use the time.</Verdict>}
          {r.drugs.map((d) => (
            <div key={d.name} className={cn('rounded-xl border p-2.5 text-sm', d.status === 'no' && 'opacity-70')}>
              <div className="flex flex-wrap items-center gap-2"><b>{d.name}</b><Chip hue={stHue[d.status]}>{stTxt[d.status]}</Chip></div>
              <div className="text-muted-foreground">{d.dose}</div>
              <div>{d.why}</div>
              <div className="text-xs text-muted-foreground">Baby: {d.baby}</div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. rom-bench ───────────── */
function SpeculumView({ pool, color, blood, stain }: { pool: boolean; color: string; blood: boolean; stain: boolean }) {
  const t = `Speculum view of the cervix: ${pool ? 'fluid pooled below the os' : 'no pool'}${blood ? ', blood present' : ''}`;
  return (
    <svg viewBox="0 0 150 150" className="h-auto w-full" role="img" aria-label={t}>
      <title>{t}</title>
      <circle cx="75" cy="75" r="68" fill="hsl(350 35% 52%)" stroke="currentColor" strokeOpacity="0.4" />
      <path d="M14 48 A68 68 0 0 1 136 48 Q75 24 14 48 Z" fill="hsl(210 8% 68%)" />
      <path d="M14 104 A68 68 0 0 0 136 104 Q75 128 14 104 Z" fill="hsl(210 8% 68%)" />
      <circle cx="75" cy="70" r="29" fill="hsl(350 48% 70%)" stroke="hsl(350 40% 42%)" />
      <ellipse cx="75" cy="70" rx="8" ry="3.4" fill="hsl(350 55% 28%)" />
      {(pool || stain) && <path d={pool ? 'M30 104 Q75 92 120 104 Q75 128 30 104 Z' : 'M62 100 Q75 97 88 100 Q75 106 62 100 Z'} fill={color} opacity="0.95" stroke="hsl(0 0% 40%)" strokeOpacity="0.35" />}
      {pool && <path d="M75 73 Q73 88 75 100" fill="none" stroke={color} strokeWidth="4" />}
      {blood && <path d="M76 73 Q82 86 90 104 M60 106 Q75 100 96 108" fill="none" stroke="hsl(355 80% 32%)" strokeWidth="4" strokeLinecap="round" />}
    </svg>
  );
}
function phColor(ph: number) { const f = clamp((ph - 4.5) / 3, 0, 1); return `hsl(${Math.round(52 + f * 170)} ${Math.round(80 - f * 15)}% ${Math.round(58 - f * 22)}%)`; }
function PhStrip({ ph, blue }: { ph: number; blue: boolean }) {
  const cells = [4.5, 5, 5.5, 6, 6.5, 7, 7.5];
  const x = 14 + ((clamp(ph, 4.5, 7.5) - 4.5) / 3) * 108 + 7;
  const t = `Nitrazine paper at pH ${ph}: ${blue ? 'blue, positive' : 'yellow to green, negative'}`;
  return (
    <svg viewBox="0 0 150 150" className="h-auto w-full" role="img" aria-label={t}>
      <title>{t}</title>
      <rect x="60" y="10" width="30" height="78" rx="4" fill="hsl(50 70% 82%)" stroke="currentColor" strokeOpacity="0.35" />
      <rect x="60" y="50" width="30" height="38" rx="3" fill={phColor(ph)} />
      {cells.map((c, k) => <g key={c}><rect x={14 + k * 18} y="108" width="16" height="14" fill={phColor(c)} />{k % 2 === 0 && <text x={22 + k * 18} y="135" fontSize="9" textAnchor="middle" fill="currentColor">{c}</text>}</g>)}
      <path d={`M${x} 106 l-5 -8 h10 Z`} fill="currentColor" />
      <text x="75" y="147" fontSize="10" textAnchor="middle" fill="currentColor">pH {ph}</text>
    </svg>
  );
}
function fernPath(x: number, y: number, ang: number, len: number, depth: number): string {
  if (depth === 0 || len < 3) return '';
  const x2 = x + Math.cos(ang) * len; const y2 = y + Math.sin(ang) * len;
  let d = `M${x.toFixed(1)} ${y.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} `;
  for (let k = 1; k <= 4; k++) { const f = k / 5; const px = x + (x2 - x) * f; const py = y + (y2 - y) * f; const l = len * 0.42 * (1.1 - f * 0.6); d += fernPath(px, py, ang + 0.95, l, depth - 1) + fernPath(px, py, ang - 0.95, l, depth - 1); }
  return d;
}
const FERN = [fernPath(20, 128, -0.95, 118, 3), fernPath(130, 132, -2.2, 84, 3), fernPath(24, 40, 0.35, 66, 3)].join(' ');
function FernSlide({ fern }: { fern: 'fern' | 'none' | 'hidden' }) {
  const cells = Array.from({ length: 46 }, (_, k) => [18 + ((k * 37) % 114), 18 + ((k * 53) % 114)] as const);
  const t = fern === 'fern' ? 'Dried slide: branching fern' : fern === 'hidden' ? 'Dried slide: red cells hide any fern' : 'Dried slide: no fern';
  return (
    <svg viewBox="0 0 150 150" className="h-auto w-full" role="img" aria-label={t}>
      <title>{t}</title>
      <defs><clipPath id="pt-slide"><circle cx="75" cy="75" r="67" /></clipPath></defs>
      <circle cx="75" cy="75" r="68" fill="hsl(45 30% 92%)" stroke="currentColor" strokeOpacity="0.4" />
      <g clipPath="url(#pt-slide)">
        {fern === 'fern' && <path d={FERN} fill="none" stroke="hsl(210 30% 30%)" strokeWidth="1.1" />}
        {fern === 'none' && cells.slice(0, 16).map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y} l7 3 l-2 6 l-7 -2 Z`} fill="hsl(210 15% 78%)" stroke="hsl(210 12% 55%)" strokeWidth="0.6" />)}
        {fern === 'hidden' && cells.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="hsl(355 65% 55% / .75)" stroke="hsl(355 60% 38%)" strokeWidth="0.7" />)}
      </g>
    </svg>
  );
}
const FLUID_KEYS = Object.keys(FLUIDS) as Fluid[];
const ROM_CASES: { fluid: Fluid; blood: boolean; hours: number }[] = [
  { fluid: 'semen', blood: false, hours: 10 }, { fluid: 'amniotic', blood: false, hours: 2 }, { fluid: 'mucus', blood: false, hours: 3 },
  { fluid: 'amniotic', blood: true, hours: 4 }, { fluid: 'bv', blood: false, hours: 6 }, { fluid: 'amniotic', blood: false, hours: 30 }, { fluid: 'urine', blood: false, hours: 1 }, { fluid: 'discharge', blood: true, hours: 5 },
];
function RomBench() {
  const [mode, setMode] = useState<'quiz' | 'free'>('quiz');
  const [k, setK] = useState(0);
  const [ans, setAns] = useState<boolean | null>(null);
  const [score, setScore] = useState([0, 0]);
  const [free, setFree] = useState<{ fluid: Fluid; blood: boolean; hours: number }>({ fluid: 'amniotic', blood: false, hours: 2 });
  const s = mode === 'quiz' ? ROM_CASES[k % ROM_CASES.length] : free;
  const r = romBench(s);
  const f = FLUIDS[s.fluid];
  const show = mode === 'free' || ans !== null;
  const pick = (v: boolean) => { if (ans !== null) return; setAns(v); setScore(([a, b]) => [a + (v === r.rom ? 1 : 0), b + 1]); };
  const story = `${f.story}${s.blood ? ' Some bleeding.' : ''} Seen ${s.hours} hours later.`;
  return (
    <Frame id="rom-bench" title="Is it amniotic fluid?" sub="Pool, paper, fern. Read all three, then decide which one is lying." src={['pt-afp06', 'pt-romtest', 'pt-nice25']}>
      <Segmented value={mode} options={[{ v: 'quiz', l: 'Eight patients' }, { v: 'free', l: 'Mix your own' }]} onChange={(v) => { setMode(v); setAns(null); }} />
      <div className="mt-3 rounded-xl border-2 border-dashed p-3 text-sm">
        {mode === 'quiz' ? <><b>Patient {(k % ROM_CASES.length) + 1} of {ROM_CASES.length}.</b> {story}</> : <><b>{f.label}.</b> {story}</>}
      </div>
      {mode === 'free' && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="flex flex-wrap gap-1.5 sm:col-span-2">
            {FLUID_KEYS.map((x) => <button key={x} type="button" aria-pressed={free.fluid === x} onClick={() => setFree((p) => ({ ...p, fluid: x }))} className={cn('rounded-lg border px-2.5 py-1 text-xs font-medium', free.fluid === x && 'border-primary bg-primary/10')}>{FLUIDS[x].label}</button>)}
          </div>
          <Toggle label="Blood in the vagina" on={free.blood} onChange={(v) => setFree((p) => ({ ...p, blood: v }))} />
          <Slider label="Hours since the gush" value={free.hours} min={0} max={48} unit=" h" onChange={(v) => setFree((p) => ({ ...p, hours: v }))} />
        </div>
      )}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="min-w-0"><SpeculumView pool={r.pool} color={f.color} blood={s.blood} stain={!f.rom} /><b>Speculum</b><div>{r.pool ? 'pool' : 'no pool'}</div></div>
        <div className="min-w-0"><PhStrip ph={r.ph} blue={r.blue} /><b>Nitrazine</b><div>{r.blue ? 'blue: positive' : 'not blue: negative'}</div></div>
        <div className="min-w-0"><FernSlide fern={r.fern} /><b>Fern</b><div>{r.fern === 'fern' ? 'branching: positive' : r.fern === 'hidden' ? 'unreadable: blood' : 'none: negative'}</div></div>
      </div>
      {mode === 'quiz' && ans === null && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => pick(true)}>Membranes ruptured</Button>
          <Button variant="outline" onClick={() => pick(false)}>Not ruptured</Button>
        </div>
      )}
      {show && (
        <div className="mt-3 space-y-2">
          <Verdict tone={mode === 'free' ? 'info' : ans === r.rom ? 'ok' : 'stop'} title={`${mode === 'quiz' ? (ans === r.rom ? 'Right. ' : 'No. ') : ''}${f.label}: ${r.rom ? 'membranes are ruptured' : 'membranes are intact'}`}>
            {r.pitfalls.length ? <Steps items={r.pitfalls} /> : r.rom ? 'Pool, blue paper and fern agree. No more tests are needed.' : 'No test is positive. Rupture is unlikely; ask her to return if it leaks again.'}
            <p className="mt-1.5"><b>What settles it:</b> {r.rom && r.pool && !s.blood ? 'the pool itself.' : `PAMG-1 swab (expected ${r.pamg ? 'positive' : 'negative'}), then ultrasound for fluid volume.`}</p>
          </Verdict>
          {mode === 'quiz' && <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">{score[0]} of {score[1]} right</span><Button onClick={() => { setK((k + 1) % ROM_CASES.length); setAns(null); if (k + 1 === ROM_CASES.length) setScore([0, 0]); }}>{k + 1 === ROM_CASES.length ? <><RotateCcw className="h-4 w-4" /> Again</> : 'Next patient'}</Button></div>}
        </div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">Paper turns blue above pH 6.0. Vagina 4.5 to 6.0, amniotic fluid 7.1 to 7.3. The other pH values are model values that show the direction of the error. Drying out is set at 24 hours here.</p>
    </Frame>
  );
}

/* ───────────── 5. pprom-planner ───────────── */
const PP0: PpromIn = { day: wk(28), infected: false, labor: false, hsv: 'none', cerclage: false, allergy: false, resus: true, prior: false };
const PP_PRE: { l: string; v: PpromIn }[] = [
  { l: '28+0, well', v: PP0 }, { l: '20+2, deciding', v: { ...PP0, day: wk(20, 2), resus: false } }, { l: '31+0, fever', v: { ...PP0, day: wk(31), infected: true } },
  { l: '35+0, steroids before', v: { ...PP0, day: wk(35), prior: true } }, { l: '26+0, herpes and a stitch', v: { ...PP0, day: wk(26), hsv: 'recurrent', cerclage: true } },
];
function PpromPlanner() {
  const [i, setI] = useState<PpromIn>(PP0);
  const set = (p: Partial<PpromIn>) => setI((s) => ({ ...s, ...p }));
  const r = pprom(i);
  const zones = [{ a: 16, b: 20, l: 'previable', h: 350 }, { a: 20, b: 24, l: 'periviable', h: 25 }, { a: 24, b: 34, l: 'wait: antibiotics, steroids', h: 215 }, { a: 34, b: 37, l: 'offer birth', h: 45 }, { a: 37, b: 41, l: 'induce', h: 150 }];
  const X = (w: number) => 8 + ((w - 16) / 25) * 344;
  return (
    <Frame id="pprom-planner" title="PPROM day planner" sub="Set the week and the findings. The plan is written out by day." src={['pt-smfm71', 'pt-mercer97', 'pt-acog831', 'pt-bcmacs', 'pt-hsv24']}>
      <Presets items={PP_PRE} onPick={setI} />
      <svg viewBox="0 0 360 74" className="mb-2 h-auto w-full" role="img" aria-label={`Gestation axis, today ${ga(i.day)}`}>
        <title>{`Gestation axis, today ${ga(i.day)}`}</title>
        {zones.map((z, n) => <g key={z.a}><rect x={X(z.a)} y={26} width={X(z.b) - X(z.a) - 1} height={16} fill={`hsl(${z.h} 70% 50%)`} opacity={i.day >= z.a * 7 && i.day < z.b * 7 ? 0.95 : 0.3} /><text x={(X(z.a) + X(z.b)) / 2} y={n % 2 ? 54 : 20} fontSize={9.5} textAnchor="middle" fill="currentColor">{z.l}</text></g>)}
        {[16, 20, 24, 28, 32, 34, 37].map((w) => <text key={w} x={X(w)} y={70} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{w}</text>)}
        <path d={`M${X(i.day / 7)} 22 v24 M${X(i.day / 7) - 5} 22 h10 l-5 6 Z`} fill="currentColor" stroke="currentColor" strokeWidth={2} />
      </svg>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="min-w-0 space-y-3">
          <GaSlider label="Rupture found at" value={i.day} min={wk(16)} max={wk(40)} onChange={(v) => set({ day: v })} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Infection" on={i.infected} onChange={(v) => set({ infected: v })} hint="fever, tender uterus, fast hearts" />
            <Toggle label="In labor" on={i.labor} onChange={(v) => set({ labor: v })} />
            <Toggle label="Cerclage in place" on={i.cerclage} onChange={(v) => set({ cerclage: v })} />
            <Toggle label="Penicillin allergy" on={i.allergy} onChange={(v) => set({ allergy: v })} />
            <Toggle label="Steroids given before" on={i.prior} onChange={(v) => set({ prior: v })} />
            <Toggle label="Intensive care planned" on={i.resus} onChange={(v) => set({ resus: v })} hint="matters at 22+0 to 23+6" />
          </div>
          <Segmented label="Genital herpes now" value={i.hsv} options={[{ v: 'none', l: 'No' }, { v: 'recurrent', l: 'Recurrent' }, { v: 'primary', l: 'First episode' }]} onChange={(v) => set({ hsv: v })} />
          {r.daysLeft > 0 && <div className="grid grid-cols-2 gap-2"><Stat label="Days to 34+0" value={r.daysLeft} /><Stat label="Still pregnant at 7 days" value={i.day >= wk(24) && i.day < wk(32) ? `${Math.round(undelivered(Math.floor(i.day / 7), 7))}%` : 'no data'} /></div>}
        </div>
        <div className="min-w-0 space-y-2">
          <Verdict tone={r.tone} title={`${r.band}: ${r.title}`} />
          <ol className="space-y-2">
            {r.steps.map((s, n) => (
              <li key={`${s.when}-${n}`} className="grid grid-cols-[5.2rem_minmax(0,1fr)] gap-2 rounded-xl border p-2.5 text-sm">
                <span className="font-semibold" style={{ color: BLUE }}>{s.when}</span>
                <span><span className="block">{s.what}</span><span className="block text-xs text-muted-foreground">{s.why}</span></span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. latency-curve ───────────── */
function LatencyCurve() {
  const [w, setW] = useState(28);
  const [d, setD] = useState(7);
  const [cmp, setCmp] = useState(true);
  const row = LATENCY[clamp(w, 24, 31) - 24];
  const pts = (k: number) => Array.from({ length: 61 }, (_, n): [number, number] => [n / 2, undelivered(k, n / 2)]);
  const left = undelivered(w, d);
  return (
    <Frame id="latency-curve" title="How long will she stay pregnant?" sub="1,377 women with ruptured membranes at 24 to 31 weeks, on antibiotics." src={['pt-peaceman15']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <Plot w={360} h={230} x={[0, 30]} y={[0, 100]} xTicks={[0, 7, 14, 21, 28]} yTicks={[0, 25, 50, 75, 100]} xLabel="days after rupture" yLabel="still pregnant (%)" title={`Rupture at ${w} weeks: ${left.toFixed(0)} percent still pregnant on day ${d}`}>
          {(sx, sy) => (
            <g>
              {cmp && [24, 31].filter((k) => k !== w).map((k) => <g key={k}><path d={pathOf(pts(k), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="4 3" /><text x={sx(k === 24 ? 22 : 9)} y={sy(undelivered(k, k === 24 ? 22 : 9)) + (k === 24 ? -5 : 14)} fontSize={10} textAnchor={k === 24 ? 'start' : 'end'} fill="currentColor">{k} wk</text></g>)}
              <path d={pathOf(pts(w), sx, sy)} fill="none" stroke={BLUE} strokeWidth={3} />
              <circle cx={sx(7)} cy={sy(row.s7)} r={4} fill={BLUE} /><circle cx={sx(14)} cy={sy(row.s14)} r={4} fill={BLUE} />
              <line x1={sx(d)} x2={sx(d)} y1={sy(0)} y2={sy(left)} stroke={RED} strokeDasharray="3 3" /><circle cx={sx(d)} cy={sy(left)} r={6} fill={RED} stroke="white" strokeWidth={1.5} />
              <text x={sx(29)} y={sy(92)} textAnchor="end" fontSize={13} fontWeight={700} fill="currentColor">{`day ${d}: ${left.toFixed(0)}%`}</text>
            </g>
          )}
        </Plot>
        <div className="min-w-0 space-y-3">
          <Slider label="Week of rupture" value={w} min={24} max={31} unit=" wk" onChange={setW} accent={BLUE} />
          <Slider label="Day after rupture" value={d} min={0} max={30} onChange={setD} accent={RED} />
          <Toggle label="Compare with 24 and 31 weeks" on={cmp} onChange={setCmp} />
          <div className="grid grid-cols-2 gap-2"><Stat label={`Median wait (n = ${row.n})`} value={`${row.med} days`} /><Stat label="Middle half" value={`${row.q1} to ${row.q3} d`} /></div>
          <Verdict tone="info" title={d === 0 ? 'Rupture today' : `Day ${d} means ${ga(w * 7 + d)} for a rupture at ${w}+0`}>
            {w * 7 + d >= wk(34) ? 'From 34+0 birth is offered, so few will wait this long.' : left >= 50 ? 'More than half are still pregnant: steroids have time to reach their best window.' : 'Most have given birth by now. Steroids, magnesium plan and the neonatal talk belong on day 0.'} Twins go sooner (hazard ratio 1.58).
          </Verdict>
          <p className="text-xs text-muted-foreground">Dots on days 7 and 14 are published. The line between and after them is an exponential fit, the shape the authors describe.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. timing-engine ───────────── */
const TIME_PRE: { l: string; ids: string[]; t: number }[] = [
  { l: 'Previa and hypertension on drugs', ids: ['previa', 'chtnrx'], t: wk(33) }, { l: 'Insulin GDM, tiny baby', ids: ['gdm2', 'fgr3'], t: wk(33) },
  { l: 'Reversed flow at 29 weeks', ids: ['redf'], t: wk(29) }, { l: 'One-placenta twins, cholestasis', ids: ['mcda', 'icplow'], t: wk(32) }, { l: 'Healthy', ids: [], t: wk(36) },
];
const GROUPS = ['Placenta and uterus', 'Mother', 'Baby'];
function TimingEngine() {
  const [ids, setIds] = useState<string[]>(TIME_PRE[0].ids);
  const [t, setT] = useState(TIME_PRE[0].t);
  const [prior, setPrior] = useState(false);
  const [grp, setGrp] = useState('Mother');
  const r = timing(ids, t, prior);
  const cs = CONDS.filter((c) => ids.includes(c.id));
  const toggle = (id: string) => setIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length >= 5 ? s : [...s, id]));
  const X = (d: number) => 10 + ((d - wk(28)) / (wk(41) - wk(28))) * 340;
  const H = 46 + Math.max(1, cs.length) * 34;
  const range = r.lo === r.hi ? ga(r.lo) : `${ga(r.lo)} to ${ga(r.hi)}`;
  const at = r.now ? (t > r.hi ? `now: the window closed at ${ga(r.hi)}` : `now (${ga(t)}) to ${ga(r.hi)}`) : range;
  return (
    <Frame id="timing-engine" title="Timing engine" sub="Tick what she has. See every window, which one governs, and what to give the baby first." src={['pt-acog831', 'pt-bcmacs', 'pt-smfm58', 'pt-bcmmag']}>
      <Presets items={TIME_PRE.map((p) => ({ l: p.l, v: p }))} onPick={(p) => { setIds(p.ids); setT(p.t); setPrior(false); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented value={grp} options={GROUPS.map((g) => ({ v: g, l: g }))} onChange={setGrp} label="Add conditions (up to 5)" />
          <div className="flex flex-wrap gap-1.5">
            {CONDS.filter((c) => c.group === grp).map((c) => <button key={c.id} type="button" aria-pressed={ids.includes(c.id)} onClick={() => toggle(c.id)} className={cn('rounded-lg border px-2 py-1 text-left text-xs font-medium transition hover:border-primary', ids.includes(c.id) && 'border-primary bg-primary/15')}>{ids.includes(c.id) ? '\u2713 ' : ''}{c.label}</button>)}
          </div>
          <GaSlider label="Today" value={t} min={wk(28)} max={wk(40, 6)} onChange={setT} />
          <Toggle label="Steroid course already given" on={prior} onChange={setPrior} />
          {ids.length > 0 && <Button variant="outline" onClick={() => setIds([])}><RotateCcw className="h-4 w-4" /> Clear conditions</Button>}
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox={`0 0 360 ${H}`} className="h-auto w-full" role="img" aria-label={`Delivery windows; recommended ${at}`}>
            <title>{`Delivery windows; recommended ${at}`}</title>
            <rect x={X(r.lo) - 3} y={18} width={Math.max(6, X(r.hi) - X(r.lo) + 6)} height={H - 40} fill={GREEN} opacity={0.18} rx={4} />
            {[28, 30, 32, 34, 36, 37, 38, 39, 40].map((w) => <g key={w}><line x1={X(wk(w))} x2={X(wk(w))} y1={18} y2={H - 20} stroke="currentColor" strokeOpacity={0.15} /><text x={X(wk(w))} y={H - 8} fontSize={10} textAnchor="middle" fill="currentColor">{w}</text></g>)}
            {cs.length === 0 && <g><rect x={X(wk(39))} y={34} width={X(wk(40, 6)) - X(wk(39))} height={12} rx={4} fill={GREEN} /><text x={X(wk(39)) - 6} y={44} textAnchor="end" fontSize={11} fill="currentColor">no condition: 39+0 or later</text></g>}
            {cs.map((c, n) => {
              const g = r.gov?.id === c.id; const y = 22 + n * 34;
              return (
                <g key={c.id}>
                  <text x={10} y={y + 10} fontSize={11} fontWeight={g ? 700 : 400} fill="currentColor">{`${c.label}${g ? ' (governs)' : ''}`}</text>
                  <rect x={X(c.lo) - (c.lo === c.hi ? 3 : 0)} y={y + 14} width={Math.max(6, X(c.hi) - X(c.lo))} height={11} rx={4} fill={g ? RED : VIOLET} opacity={g ? 1 : 0.65} />
                  {c.atDx && <path d={`M${X(c.hi) + 5} ${y + 19.5} H346`} stroke={g ? RED : VIOLET} strokeWidth={1.5} strokeDasharray="3 3" />}
                </g>
              );
            })}
            <path d={`M${X(t)} 6 V${H - 20}`} stroke="currentColor" strokeWidth={1.8} /><text x={clamp(X(t), 26, 330)} y={11} dx={5} fontSize={10} fontWeight={700} fill="currentColor">today</text>
          </svg>
          <Verdict tone={r.now ? 'stop' : 'info'} title={`Deliver: ${at}`}>
            {r.gov ? <>{r.gov.label} governs, because its window closes first. {r.gov.note} {cs.length > 1 ? (r.allFit ? 'This date also fits every other condition.' : 'The other windows open later: they do not hold it back.') : ''}</> : 'No indication: no elective birth before 39+0.'}
          </Verdict>
          <div className="space-y-1.5 text-sm">
            <div className="rounded-xl border p-2.5"><b>Steroids.</b> {r.steroid}</div>
            <div className="rounded-xl border p-2.5"><b>Magnesium for the baby's brain.</b> {r.mag}</div>
          </div>
          <p className="text-xs text-muted-foreground">Dashed line: birth at diagnosis if found later. Conditions that worsen (severe pressure, bleeding, a failing tracing) override every date here.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. steroid-clock ───────────── */
const CLK_PRE = [
  { l: 'Birth 3 hours after dose 1', v: { startDay: wk(27), hours: 3 } }, { l: 'Day 3', v: { startDay: wk(29), hours: 72 } }, { l: 'Day 10, labor again at 30+3', v: { startDay: wk(29), hours: 240 } }, { l: 'First course at 33+2, now day 8', v: { startDay: wk(33, 2), hours: 192 } },
];
function SteroidClock() {
  const [s, setS] = useState({ startDay: wk(29), hours: 72 });
  const [drug, setDrug] = useState<'beta' | 'dexa'>('beta');
  const [rescued, setRescued] = useState(false);
  const r = steroidClock({ ...s, drug, rescued });
  const X = (h: number) => 12 + (h / 336) * 336;
  const hues = [38, 200, 150, 38];
  const ends = [24, 48, 168, 336];
  const step = drug === 'beta' ? 24 : 12;
  return (
    <Frame id="steroid-clock" title="Steroid clock" sub="Hours from the first injection to birth, and when a second course is allowed." src={['pt-bcmacs', 'pt-garite09', 'pt-cochacs']}>
      <Presets items={CLK_PRE} onPick={(v) => { setS(v); setRescued(false); }} />
      <svg viewBox="0 0 360 112" className="h-auto w-full" role="img" aria-label={`Steroid timeline, hour ${s.hours}: ${r.title}`}>
        <title>{`Steroid timeline, hour ${s.hours}: ${r.title}`}</title>
        {PHASES.map((p, n) => <g key={p.t}><rect x={X(p.t)} y={34} width={X(ends[n]) - X(p.t) - 1} height={26} rx={3} fill={`hsl(${hues[n]} 65% 48%)`} opacity={r.phase === n ? 0.95 : 0.35} />{n > 1 && <text x={(X(p.t) + X(ends[n])) / 2} y={51} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{p.l}</text>}</g>)}
        {Array.from({ length: r.dosesTotal }, (_, n) => <g key={n}><path d={`M${X(n * step)} 30 l-4 -9 h8 Z`} fill={n < r.dosesDue ? VIOLET : 'none'} stroke={VIOLET} strokeWidth={1.2} /></g>)}
        <text x={12} y={14} fontSize={10} fill="currentColor">{`doses (${drug === 'beta' ? '12 mg x 2' : '6 mg x 4'})`}</text>
        {[0, 2, 4, 7, 10, 14].map((d) => <text key={d} x={X(d * 24)} y={78} fontSize={10} textAnchor="middle" fill="currentColor">{d}</text>)}
        <text x={180} y={93} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">days since the first dose</text>
        <line x1={X(Math.min(336, s.hours))} x2={X(Math.min(336, s.hours))} y1={28} y2={66} stroke={RED} strokeWidth={3} />
        <text x={clamp(X(Math.min(336, s.hours)), 40, 320)} y={108} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{`birth now at ${ga(r.nowDay)}`}</text>
      </svg>
      <div className="mt-2 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <GaSlider label="First dose at" value={s.startDay} min={wk(22)} max={wk(33, 6)} onChange={(v) => setS((p) => ({ ...p, startDay: v }))} />
          <Slider label="Hours since the first dose" value={s.hours} min={0} max={336} step={3} unit=" h" onChange={(v) => setS((p) => ({ ...p, hours: v }))} />
          <Segmented value={drug} options={[{ v: 'beta', l: 'Betamethasone' }, { v: 'dexa', l: 'Dexamethasone' }]} onChange={setDrug} />
          <Toggle label="Rescue course already used" on={rescued} onChange={setRescued} />
        </div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-2"><Stat label="Doses given" value={`${r.dosesDue} of ${r.dosesTotal}`} /><Stat label="Next" value={<span className="text-sm">{r.next}</span>} /></div>
          <Verdict tone={r.tone} title={r.title}>{r.text}</Verdict>
          <Verdict tone={r.rescue ? 'ok' : 'info'} title={r.rescue ? 'Rescue course: allowed' : 'Rescue course: no'}>{r.rescueText}</Verdict>
          <p className="text-xs text-muted-foreground">Effect of one course: newborn death RR 0.78, respiratory distress RR 0.71, brain bleeding RR 0.58.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. survival-by-week ───────────── */
const OUT = [{ k: 'ivh', l: 'Severe brain bleed', c: RED }, { k: 'rop', l: 'Severe retinopathy', c: AMBER }, { k: 'bpd', l: 'Severe lung disease', c: BLUE }, { k: 'nec', l: 'Necrotizing enterocolitis', c: VIOLET }] as const;
function SurvivalByWeek() {
  const [w, setW] = useState(24);
  const [m, setM] = useState({ ster: true, girl: true, single: true, big: false });
  const [guess, setGuess] = useState(false);
  const b = bell(w);
  const n = [m.ster, m.girl, m.single, m.big].filter(Boolean).length;
  const alive = Math.round(b.surv);
  return (
    <Frame id="survival-by-week" title="Survival by week, 22 to 28" sub="10,877 babies, 19 US academic centers, 2013 to 2018." src={['pt-bell22', 'pt-tyson08', 'pt-bcmperi']}>
      <Slider label="Born in week" value={w} min={22} max={28} unit=" wk" onChange={setW} accent={GREEN} />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 200" className="h-auto w-full" role="img" aria-label={`Of 100 babies born alive at ${w} weeks about ${alive} go home`}>
            <title>{`Of 100 babies born alive at ${w} weeks about ${alive} go home`}</title>
            {Array.from({ length: 100 }, (_, k) => { const x = 14 + (k % 20) * 17.4; const y = 18 + Math.floor(k / 20) * 34; const on = k < alive; return <g key={k} opacity={on ? 1 : 0.35}><circle cx={x} cy={y} r={4.6} fill={on ? GREEN : 'none'} stroke={on ? GREEN : 'currentColor'} /><path d={`M${x - 5} ${y + 16} Q${x} ${y + 4} ${x + 5} ${y + 16} Z`} fill={on ? GREEN : 'none'} stroke={on ? GREEN : 'currentColor'} /></g>; })}
            <text x={14} y={194} fontSize={12} fontWeight={700} fill="currentColor">{`${alive} of 100 live-born go home (filled)`}</text>
          </svg>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Stat label="Survival, all live births" value={`${b.surv.toFixed(1)}%`} tone={GREEN} />
            <Stat label="With active treatment" value={b.active === null ? <span className="text-sm">not given separately in what we read</span> : `${b.active.toFixed(1)}%`} />
          </div>
          <Plot w={360} h={180} x={[22, 28]} y={[0, 100]} xTicks={[22, 23, 24, 25, 26, 27, 28]} yTicks={[0, 25, 50, 75, 100]} xLabel="week of birth" yLabel="%" title="Survival and major illness by week of birth">
            {(sx, sy) => <g><path d={pathOf(BELL.map((x): [number, number] => [x.w, x.surv]), sx, sy)} fill="none" stroke={GREEN} strokeWidth={3} />{OUT.map((o) => <path key={o.k} d={pathOf(BELL.map((x): [number, number] => [x.w, x[o.k]]), sx, sy)} fill="none" stroke={o.c} strokeWidth={1.6} />)}<line x1={sx(w)} x2={sx(w)} y1={sy(0)} y2={sy(100)} stroke="currentColor" strokeDasharray="3 3" /><circle cx={sx(w)} cy={sy(b.surv)} r={5} fill={GREEN} /></g>}
          </Plot>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="space-y-1.5">
            {OUT.map((o) => <div key={o.k} className="grid grid-cols-[8.5rem_minmax(0,1fr)_3rem] items-center gap-2 text-sm"><span>{o.l}</span><span className="h-3 rounded-full bg-muted"><span className="block h-3 rounded-full" style={{ width: `${clamp(b[o.k] * 2, 0, 100)}%`, background: o.c }} /></span><span className="text-right font-semibold tabular-nums">{b[o.k].toFixed(1)}%</span></div>)}
            <p className="text-xs text-muted-foreground">Among babies who lived past 12 hours. Full bar = 50%. Lung disease: grade 3, on support at 36 weeks. Retinopathy: among those examined.</p>
          </div>
          <div>
            <div className="mb-1 text-sm font-medium">What else moves the odds?</div>
            <div className="grid grid-cols-2 gap-2">
              <Toggle label="Steroids given" on={m.ster} onChange={(v) => setM((p) => ({ ...p, ster: v }))} />
              <Toggle label="Girl" on={m.girl} onChange={(v) => setM((p) => ({ ...p, girl: v }))} />
              <Toggle label="Singleton" on={m.single} onChange={(v) => setM((p) => ({ ...p, single: v }))} />
              <Toggle label="100 g heavier than usual" on={m.big} onChange={(v) => setM((p) => ({ ...p, big: v }))} />
            </div>
          </div>
          <Verdict tone={n >= 3 ? 'ok' : n >= 2 ? 'info' : 'warn'} title={`${n} of 4 favorable facts`}>Each one shifted the odds at 22 to 25 weeks about as much as one more week in the womb. No single number comes out here: use the NICHD tool and your own unit's results for that.</Verdict>
          <Verdict tone="info" title={w < 24 ? 'Ask for the goal first' : 'Full care is the default'}>{w < 23 ? 'Resuscitation only in units that offer it and if the parents want it. Then steroids from 21+5, magnesium, GBS prophylaxis.' : w < 24 ? 'If the parents want intensive care: steroids, magnesium, GBS prophylaxis, short tocolysis, transfer. Cesarean for the baby alone is individual.' : 'Steroids, magnesium, GBS prophylaxis, monitoring and cesarean for the usual reasons.'}</Verdict>
          <Button variant="outline" onClick={() => setGuess(!guess)}><Eye className="h-4 w-4" /> {guess ? 'Hide' : 'Show'} the two-year picture</Button>
          {guess && <div className="text-sm" aria-live="polite">Survivors born at 22 to 26 weeks, at 2 years:<div className="mt-1 flex h-6 overflow-hidden rounded-lg text-[11px] font-semibold text-white"><span className="flex items-center justify-center" style={{ width: '49%', background: GREEN }}>48.7%</span><span className="flex items-center justify-center" style={{ width: '30%', background: 'hsl(30 80% 38%)' }}>29.3%</span><span className="flex items-center justify-center" style={{ width: '21%', background: RED }}>21.2%</span></div><div className="mt-1 text-xs text-muted-foreground">No or mild, moderate, severe impairment. Moderate to severe cerebral palsy: 8.4%.</div></div>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. late-preterm-newborn ───────────── */
const RESP = [{ l: 'Respiratory distress syndrome', a: 10.5, b: 0.3 }, { l: 'Wet lung (TTN)', a: 6.4, b: 0.4 }, { l: 'Respiratory failure', a: 1.6, b: 0.2 }, { l: 'Pneumonia', a: 1.5, b: 0.1 }];
const CARE = [{ l: 'Low glucose', a: 15, b: 1 }, { l: 'Unstable temperature', a: 15, b: 2 }, { l: 'IV line', a: 35, b: 5 }, { l: 'Breathing trouble', a: 14, b: 3 }, { l: 'Phototherapy', a: 39, b: 15 }];
const WATCH = [
  { to: 2, t: 'First 2 hours', x: ['Cord clamped at 60 seconds or later, skin to skin, first feed early.', 'Glucose reaches its low point at 1 to 2 hours.', 'Grunting or fast breathing: wet lung or RDS.', 'Vital signs every 30 minutes until stable for 2 hours.'] },
  { to: 24, t: 'Rest of the first day', x: ['Vital signs every 4 hours.', 'Wake to feed: 10 to 12 breastfeeds or 8 to 10 bottles in 24 hours.', 'Glucose before feeds; warm the baby first if cold.'] },
  { to: 48, t: 'Second day', x: ['Bilirubin at 24 hours, jaundiced or not.', 'Weigh daily: over 3% a day needs a feeding review.'] },
  { to: 72, t: 'Third day and home', x: ['7% weight loss by day 3: review feeding before discharge.', 'Bilirubin peaks on day 5 to 7. Home before 72 hours: recheck within 24 to 48 hours.'] },
];
function LatePretermNewborn() {
  const [h, setH] = useState(2);
  const [g, setG] = useState(30);
  const [set, setSet] = useState<'resp' | 'care'>('resp');
  const [st, setSt] = useState(true);
  const a = glucoseAct(h, g);
  const w = WATCH.find((x) => h <= x.to) ?? WATCH[3];
  const rows = set === 'resp' ? RESP : CARE;
  const max = set === 'resp' ? 12 : 40;
  return (
    <Frame id="late-preterm-newborn" title="The late preterm newborn, hour by hour" sub="Looks like a term baby, behaves like a preterm one. Move the clock." src={['pt-hibbard10', 'pt-lpikorea', 'pt-lpicare', 'pt-stanglu', 'pt-alps16']}>
      <Presets items={[{ l: '2 h, glucose 22', v: [2, 22] }, { l: '3 h, glucose 31', v: [3, 31] }, { l: '12 h, glucose 41', v: [12, 41] }, { l: 'Day 3, glucose 62', v: [70, 62] }]} onPick={([x, y]) => { setH(x); setG(y); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Hour of life" value={h} min={0} max={72} unit=" h" onChange={setH} />
          <Slider label="Glucose" value={g} min={10} max={90} unit=" mg/dL" hint={`${(g / 18).toFixed(1)} mmol/L`} onChange={setG} />
          <Plot w={360} h={170} x={[0, 72]} y={[0, 90]} xTicks={[0, 4, 24, 48, 72]} yTicks={[0, 25, 45, 70, 90]} xLabel="hour of life" yLabel="glucose (mg/dL)" title={`Glucose ${g} at hour ${h}: ${a.title}`}>
            {(sx, sy) => <g><rect x={sx(0)} y={sy(25)} width={sx(4) - sx(0)} height={sy(0) - sy(25)} fill={RED} opacity={0.3} /><rect x={sx(0)} y={sy(35)} width={sx(4) - sx(0)} height={sy(25) - sy(35)} fill={AMBER} opacity={0.35} /><rect x={sx(4)} y={sy(45)} width={sx(72) - sx(4)} height={sy(0) - sy(45)} fill={AMBER} opacity={0.22} /><text x={sx(38)} y={sy(18)} fontSize={11} textAnchor="middle" fill="currentColor">act below 45 after 4 hours</text><circle cx={sx(h)} cy={sy(g)} r={6} fill={VIOLET} stroke="white" strokeWidth={1.5} /></g>}
          </Plot>
          <Verdict tone={a.tone} title={a.title}>{a.text}</Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3 text-sm" aria-live="polite"><b>{w.t}</b><Steps items={w.x} /></div>
          <Segmented value={set} options={[{ v: 'resp', l: 'Lungs: 34 v 38 weeks' }, { v: 'care', l: 'Care needs: late preterm v term' }]} onChange={setSet} />
          <div className="space-y-2">
            {rows.map((r) => <div key={r.l} className="text-sm"><div className="flex justify-between"><span>{r.l}</span><span className="tabular-nums"><b>{r.a}%</b> v {r.b}%</span></div><div className="mt-0.5 h-2.5 rounded bg-muted"><div className="h-2.5 rounded" style={{ width: `${(r.a / max) * 100}%`, background: VIOLET }} /></div><div className="mt-0.5 h-1.5 rounded bg-muted"><div className="h-1.5 rounded" style={{ width: `${Math.max(1, (r.b / max) * 100)}%`, background: GREEN }} /></div></div>)}
            <p className="text-xs text-muted-foreground">{set === 'resp' ? 'US births 2002 to 2008: 3,700 at 34 weeks, 41,764 at 38 weeks. Thick bar: 34 weeks.' : 'One hospital in Korea, 100 against 100 babies. Thick bar: late preterm.'}</p>
          </div>
          <Toggle label="Mother had late preterm steroids" on={st} onChange={setSt} />
          {st && <Verdict tone="warn" title="Fewer breathing problems, more low glucose">Breathing support or death 11.6 against 14.4% (treat {nnt(14.4, 11.6)} to help one). Low glucose 24.0 against 15.0% (one extra for every {nnt(15, 24)} treated).</Verdict>}
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_PT: Record<string, () => ReactElement> = {
  'cervix-lab': () => <CervixLab />,
  'ptl-triage': () => <PtlTriage />,
  'tocolytic-pick': () => <TocolyticPick />,
  'rom-bench': () => <RomBench />,
  'pprom-planner': () => <PpromPlanner />,
  'latency-curve': () => <LatencyCurve />,
  'timing-engine': () => <TimingEngine />,
  'steroid-clock': () => <SteroidClock />,
  'survival-by-week': () => <SurvivalByWeek />,
  'late-preterm-newborn': () => <LatePretermNewborn />,
};
