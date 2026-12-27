/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type MouseEvent as RMouse, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RefreshCw, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict, type Tone } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  EFFECTS, Z, afi, applyEffect, baseClass, baseDeficit, bpp, bppAction, byAfi, byDvp, cat2, clamp, cordGas, discordance, doppler, dvWave, dvp, fgrPlan, fmf, hadlock4, nichd, nstRead,
  quintero, quizStrip, round, squeezeAt, strip, taps, twinByDay, twinPlan, varClass, wave, weightAt, weightCentile,
  type Decel, type Effect, type Efw, type Fluid, type Squeeze, type Strip, type StripIn, type TwinPlanIn, type TwinType,
} from '@/lib/clinical/fe';

const BLUE = 'hsl(212 72% 52%)', RED = 'hsl(352 70% 50%)', GREEN = 'hsl(152 60% 38%)', AMBER = 'hsl(35 88% 48%)', PURPLE = 'hsl(272 52% 56%)', PLAC = 'hsl(340 45% 48%)', WALL = 'hsl(12 45% 62%)', SKIN = 'hsl(26 52% 70%)', FLUID = 'hsl(200 70% 60%)';
const toneColor: Record<Tone, string> = { ok: GREEN, warn: AMBER, stop: RED, info: BLUE };

function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
function Row({ k, children }: { k: string; children: ReactNode }) {
  return <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0"><span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span></div>;
}
const still = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** Calls `step` with elapsed seconds on every frame while running; stops on unmount and when the tab is hidden. */
function useTicker(running: boolean, step: (dt: number) => void) {
  const fn = useRef(step);
  useEffect(() => { fn.current = step; });
  useEffect(() => {
    if (!running) return;
    let id = 0, last = 0;
    const loop = (now: number) => { if (last && !document.hidden) fn.current(Math.min(0.1, (now - last) / 1000)); last = now; id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [running]);
}
function PlayButton({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  return <Button variant="outline" onClick={() => set(!on)} aria-label={on ? 'Pause the animation' : 'Play the animation'}>{on ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {on ? 'Pause' : 'Play'}</Button>;
}
/** Weeks 24 to 41 with a delivery window and a marker for today. */
function WeekBar({ ga, rows, from = 24, to = 41 }: { ga: number; rows: { l: string; w: [number, number]; c: string }[]; from?: number; to?: number }) {
  const x = (w: number) => 14 + ((clamp(w, from, to) - from) / (to - from)) * 332; const h = 34 + rows.length * 24;
  return (
    <svg viewBox={`0 0 360 ${h}`} className="h-auto w-full" role="img" aria-label={`Delivery windows on a line of weeks ${from} to ${to}; now ${ga} weeks`}>
      {rows.map((r, i) => (
        <g key={r.l}>
          <rect x={14} y={8 + i * 24} width={332} height={17} rx={5} fill="currentColor" fillOpacity={0.06} />
          <rect x={x(r.w[0])} y={8 + i * 24} width={Math.max(7, x(r.w[1]) - x(r.w[0]))} height={17} rx={5} fill={r.c} />
          <text x={x(r.w[0]) > 190 ? x(r.w[0]) - 5 : Math.max(x(r.w[1]), x(r.w[0]) + 7) + 5} y={20 + i * 24} fontSize={10} textAnchor={x(r.w[0]) > 190 ? 'end' : 'start'} fill="currentColor">{r.l}</text>
        </g>
      ))}
      <line x1={x(ga)} x2={x(ga)} y1={2} y2={h - 18} stroke="currentColor" strokeWidth={2} strokeDasharray="3 2" />
      <text x={clamp(x(ga), 28, 332)} y={h - 5} fontSize={10} textAnchor="middle" fontWeight={700} fill="currentColor">now {ga}</text>
      {[from, to].map((w) => (Math.abs(x(w) - x(ga)) > 40 ? <text key={w} x={x(w)} y={h - 5} fontSize={10} textAnchor={w === from ? 'start' : 'end'} fill="currentColor" className="text-muted-foreground">{w}</text> : null))}
    </svg>
  );
}

/* ───────────── 1. doppler-lab ───────────── */

function Trace({ label, beat, y0, scale, color, off, h }: { label: string; beat: number[]; y0: number; scale: number; color: string; off: number; h: number }) {
  const n = beat.length; const beats = 4; const W = 316; const pts: string[] = [];
  for (let i = 0; i <= 240; i++) { const phase = (i / 240) * beats + off; const q = (phase % 1) * n, i0 = Math.floor(q) % n; const v = beat[i0] + (beat[(i0 + 1) % n] - beat[i0]) * (q - Math.floor(q)); pts.push(`${(36 + (i / 240) * W).toFixed(1)},${(y0 - v * scale).toFixed(1)}`); }
  const id = `fe-dop-${label.replace(/\W/g, '')}`;
  return (
    <svg viewBox={`0 0 360 ${h}`} className="h-auto w-full rounded-lg" role="img" aria-label={`${label} waveform`}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity={0.95} /><stop offset="1" stopColor={color} stopOpacity={0.45} /></linearGradient></defs>
      <rect width={360} height={h} rx={8} fill="hsl(222 30% 9%)" />
      {[20, 40, 60].filter((v) => y0 - v * scale > 4).map((v) => <g key={v}><line x1={36} x2={352} y1={y0 - v * scale} y2={y0 - v * scale} stroke="white" strokeOpacity={0.12} /><text x={31} y={y0 - v * scale + 3} fontSize={9} textAnchor="end" fill="white" fillOpacity={0.6}>{v}</text></g>)}
      <path d={`M36,${y0} L${pts.join(' L')} L352,${y0} Z`} fill={`url(#${id})`} />
      <line x1={36} x2={352} y1={y0} y2={y0} stroke="white" strokeOpacity={0.7} />
      <text x={42} y={13} fontSize={11} fontWeight={700} fill="white">{label}</text>
      <text x={352} y={13} fontSize={9} textAnchor="end" fill="white" fillOpacity={0.6}>cm/s</text>
    </svg>
  );
}
function PlacentaTree({ loss }: { loss: number }) {
  const r = clamp(loss, 0, 100) / 100;
  const twigs = useMemo(() => Array.from({ length: 24 }, (_, i) => ({ x: 26 + i * 13.2, up: 26 + ((i * 37) % 17), k: ((i * 7) % 24) / 24 })), []);
  return (
    <svg viewBox="0 0 360 92" className="h-auto w-full" role="img" aria-label={`Placental vessels: about ${Math.round((1 - r * 0.75) * 100)} percent drawn open`}>
      <rect x={10} y={8} width={340} height={56} rx={24} fill={PLAC} fillOpacity={0.18} stroke={PLAC} strokeOpacity={0.5} />
      {twigs.map((t, i) => { const open = t.k > r * 0.75; const c = open ? RED : 'currentColor'; return <g key={i} opacity={open ? 1 : 0.28}><path d={`M180 88 Q${t.x} 72 ${t.x} ${64 - t.up * 0.4} M${t.x} ${64 - t.up * 0.5} l-4 ${-t.up * 0.35} M${t.x} ${64 - t.up * 0.5} l4 ${-t.up * 0.35}`} fill="none" stroke={c} strokeWidth={open ? 1.8 : 1} strokeDasharray={open ? undefined : '2 3'} /></g>; })}
      <circle cx={180} cy={88} r={4} fill={RED} /><text x={190} y={90} fontSize={10} fill="currentColor">umbilical arteries into the villi</text>
    </svg>
  );
}
const DOP_PRESETS = [
  { l: 'Healthy, 32 weeks', v: { ga: 32, r: 4, pat: 'early' as const, efw: 'ge10' as Efw } }, { l: 'Raised, 33 weeks', v: { ga: 33, r: 28, pat: 'early' as const, efw: 'lt3' as Efw } },
  { l: 'Absent, 31 weeks', v: { ga: 31, r: 68, pat: 'early' as const, efw: 'lt3' as Efw } }, { l: 'Reversed, 29 weeks', v: { ga: 29, r: 96, pat: 'early' as const, efw: 'lt3' as Efw } }, { l: 'Late-onset, 37 weeks', v: { ga: 37, r: 85, pat: 'late' as const, efw: '3to10' as Efw } },
];
const EFW_OPTS: { v: Efw; l: string }[] = [{ v: 'ge10', l: '10th or above' }, { v: '3to10', l: '3rd to 9th' }, { v: 'lt3', l: 'Below 3rd' }];
function DopplerLab() {
  const [s, setS] = useState(DOP_PRESETS[2].v); const [run, setRun] = useState(() => !still()); const [off, setOff] = useState(0);
  useTicker(run, (dt) => setOff((o) => (o + dt * 0.9) % 1000));
  const d = doppler(s.ga, s.r, s.pat); const ref = fmf(s.ga); const plan = fgrPlan(s.ga, s.efw, d.ua);
  const ua = useMemo(() => wave(d.uaPSV, d.uaEDV, 'ua'), [d.uaPSV, d.uaEDV]); const mca = useMemo(() => wave(d.mcaPSV, d.mcaEDV, 'mca'), [d.mcaPSV, d.mcaEDV]); const dv = useMemo(() => dvWave(d.dvA), [d.dvA]);
  const uaTone: Tone = d.ua === 'normal' ? 'ok' : d.ua === 'raised' ? 'warn' : 'stop';
  const flow = { normal: 'forward, normal resistance', raised: 'forward but reduced', absent: 'absent', reversed: 'reversed' }[d.ua];
  return (
    <Frame id="doppler-lab" title="Doppler lab: close the placenta, watch the vessels" sub="One slider raises placental resistance. Three waveforms, their indices and the delivery week answer together." src={['fe-fmf19', 'fe-smfm52', 'fe-figo21', 'fe-rocha22']}>
      <Presets items={DOP_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div className="min-w-0 space-y-2">
          <PlacentaTree loss={s.pat === 'late' ? s.r * 0.35 : s.r} />
          <Trace label="Umbilical artery" beat={ua} y0={84} scale={1.25} color="hsl(8 85% 62%)" off={off} h={104} />
          <Trace label="Middle cerebral artery" beat={mca} y0={84} scale={1.25} color="hsl(38 90% 60%)" off={off} h={94} />
          <Trace label="Ductus venosus" beat={dv} y0={78} scale={1.05} color="hsl(205 85% 62%)" off={off} h={98} />
          <PlayButton on={run} set={setRun} />
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Placental resistance" value={s.r} min={0} max={100} onChange={(r) => setS({ ...s, r })} accent={RED} hint="0 = healthy villi, 100 = most villi closed" />
          <Slider label="Gestation" value={s.ga} min={24} max={40} unit=" weeks" onChange={(ga) => setS({ ...s, ga })} />
          <Segmented label="Pattern of disease" value={s.pat} options={[{ v: 'early', l: 'Early-onset' }, { v: 'late', l: 'Late-onset' }]} onChange={(pat) => setS({ ...s, pat })} />
          <Segmented label="Weight centile" value={s.efw} options={EFW_OPTS} onChange={(efw) => setS({ ...s, efw })} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label={`Umbilical PI (95th: ${ref.ua[2].toFixed(2)})`} value={d.uaPI.toFixed(2)} tone={toneColor[uaTone]} />
            <Stat label="Umbilical S/D" value={d.sd === null ? 'no value' : d.sd > 20 ? 'over 20' : d.sd.toFixed(1)} tone={toneColor[uaTone]} />
            <Stat label={`Cerebral PI (5th: ${ref.mca[0].toFixed(2)})`} value={d.mcaPI.toFixed(2)} tone={d.mcaLow ? AMBER : GREEN} />
            <Stat label={`CPR (5th: ${ref.cpr[0].toFixed(2)})`} value={d.cpr.toFixed(2)} tone={d.cprLow ? AMBER : GREEN} />
          </div>
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="rounded-xl border p-3">
          <Row k="Umbilical">End-diastolic flow <b>{flow}</b>. {d.sd === null ? 'S/D cannot be calculated: report the flow and use PI.' : `S/D = 45 over ${d.uaEDV.toFixed(0)} cm/s.`}</Row>
          <Row k="Brain">{d.mcaLow ? <><b>Brain sparing:</b> diastolic flow in the brain rises as its arteries open.</> : 'High resistance, as it should be.'}{d.cprLow && !d.mcaLow ? ' The ratio is already low.' : ''}</Row>
          <Row k="Ductus">a-wave <b>{d.dv}</b>. {d.dv === 'positive' ? 'The heart is coping.' : 'The right atrium cannot empty: the heart is failing. FIGO delivers from 26 to 30 weeks; SMFM does not use this vessel to time birth.'}</Row>
          <Row k="Stillbirth risk">{d.dv !== 'positive' ? 'about 20% with an abnormal ductus' : d.ua === 'reversed' ? 'about 19% with reversed flow' : d.ua === 'absent' ? 'about 6.8% with absent flow' : 'low while diastolic flow is forward'}</Row>
        </div>
        <Verdict tone={!plan.fgr ? (d.ua === 'normal' ? 'ok' : 'warn') : plan.due ? 'stop' : d.ua === 'normal' ? 'info' : 'warn'} title={plan.name}>
          <p>{plan.why}</p>
          <p className="mt-1"><b>Watch:</b> {plan.doppler}. {plan.ctg}.</p>
          {plan.window && <p className="mt-1"><b>Birth:</b> {plan.window[0] === plan.window[1] ? `${plan.window[0]} weeks` : `${plan.window[0]} to ${plan.window[1]} weeks`}. {plan.due ? 'That date has come: plan birth.' : `${plan.window[0] - s.ga} week${plan.window[0] - s.ga === 1 ? '' : 's'} to go if the tracing stays normal.`} {plan.mode}.</p>}
          {s.pat === 'late' && d.cprLow && <p className="mt-1">Late-onset disease: the umbilical artery looks normal and the brain gives it away. European definitions count this as FGR; SMFM still times birth by size and umbilical flow.</p>}
        </Verdict>
      </div>
      {plan.window && <div className="mt-2"><WeekBar ga={s.ga} rows={[{ l: 'SMFM birth window', w: plan.window, c: RED }]} /></div>}
    </Frame>
  );
}

/* ───────────── 2. growth-chart ───────────── */

interface Scan { ga: number; bpd: number; hc: number; ac: number; fl: number }
const GROW: { l: string; v: [Scan, Scan] }[] = [
  { l: 'Steady on the median', v: [{ ga: 28, bpd: 7.1, hc: 26.2, ac: 24, fl: 5.3 }, { ga: 34, bpd: 8.5, hc: 31.2, ac: 30.3, fl: 6.6 }] },
  { l: 'Falling across the chart', v: [{ ga: 28, bpd: 7.0, hc: 26, ac: 23.4, fl: 5.2 }, { ga: 34, bpd: 8.3, hc: 30.6, ac: 26.4, fl: 6.2 }] },
  { l: 'Small and parallel', v: [{ ga: 30, bpd: 7.2, hc: 26.8, ac: 24, fl: 5.4 }, { ga: 36, bpd: 8.4, hc: 31, ac: 29.6, fl: 6.6 }] },
  { l: 'Large, diabetes', v: [{ ga: 32, bpd: 8.3, hc: 30.4, ac: 30.5, fl: 6.3 }, { ga: 38, bpd: 9.5, hc: 34.6, ac: 38, fl: 7.5 }] },
];
function GrowthChart() {
  const [sc, setSc] = useState<[Scan, Scan]>(GROW[1].v); const [i, setI] = useState<'0' | '1'>('1');
  const k = Number(i) as 0 | 1; const cur = sc[k];
  const upd = (o: Partial<Scan>) => { const n: [Scan, Scan] = [{ ...sc[0] }, { ...sc[1] }]; n[k] = { ...n[k], ...o }; if (n[1].ga <= n[0].ga) { if (k === 0) n[1].ga = Math.min(41, n[0].ga + 1); else n[0].ga = Math.max(20, n[1].ga - 1); } setSc(n); };
  const w = sc.map((x) => hadlock4(x.bpd, x.hc, x.ac, x.fl)); const c = sc.map((x, j) => weightCentile(x.ga, w[j]));
  const weeks = Math.max(1, sc[1].ga - sc[0].ga); const vel = (w[1] - w[0]) / weeks; const exp = (weightAt(sc[1].ga, 0) - weightAt(sc[0].ga, 0)) / weeks;
  const ct = (v: number) => (v < 1 ? 'below the 1st' : v > 99 ? 'above the 99th' : `${Math.round(v)}${[11, 12, 13].includes(Math.round(v)) ? 'th' : ['th', 'st', 'nd', 'rd'][Math.round(v) % 10] ?? 'th'}`);
  const fall = c[0] - c[1];
  const v: { tone: Tone; t: string; b: string } = c[1] < 3 ? { tone: 'stop', t: 'Severe growth restriction', b: 'Below the 3rd centile. Umbilical Doppler now, weekly after that, birth at 37 weeks at the latest.' }
    : c[1] < 10 ? { tone: 'warn', t: 'Growth restriction by size', b: fall > 25 ? 'Below the 10th centile and falling across the chart: placental disease is likely. Umbilical Doppler decides the week.' : 'Below the 10th centile but following its own line. Umbilical Doppler separates the small healthy fetus from the sick one.' }
      : fall > 50 ? { tone: 'warn', t: 'In range, but crossing more than two quartiles', b: 'The Delphi definition counts this fall as one of two signs needed after 32 weeks. Add Doppler and rescan in 3 weeks.' }
        : c[1] > 90 ? { tone: 'info', t: 'Large for gestation', b: `Check glucose if not done. Cesarean for size may be considered at an estimated 5,000 g, or 4,500 g with diabetes. No induction for size before 39+0.` }
          : { tone: 'ok', t: 'Growing in range', b: 'No size criterion is met. Rescan only if the risk that prompted the scan continues.' };
  return (
    <Frame id="growth-chart" title="Growth chart: from four measurements to a slope" sub="Edit two scans. Hadlock turns them into grams, the curve turns grams into centiles." src={['fe-hadlock85', 'fe-hadlock91', 'fe-smfm52', 'fe-delphi16']}>
      <Presets items={GROW} onPick={(x) => setSc([{ ...x[0] }, { ...x[1] }])} />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <div className="min-w-0">
          <Plot w={360} h={270} x={[20, 41]} y={[0, 5000]} xLabel="weeks" yLabel="estimated weight, g" xTicks={[20, 24, 28, 32, 36, 40]} yTicks={[0, 1000, 2000, 3000, 4000, 5000]} title="Fetal weight curves with two scans plotted">
            {(sx, sy) => {
              const line = (z: number) => Array.from({ length: 43 }, (_, j) => [20 + j * 0.5, Math.min(5000, weightAt(20 + j * 0.5, z))] as [number, number]);
              return (
                <g>
                  <path d={`${pathOf(line(Z['10']), sx, sy)} ${pathOf([...line(Z['90'])].reverse(), sx, sy).replace('M', 'L')} Z`} fill={GREEN} fillOpacity={0.12} />
                  {Object.entries(Z).map(([n, z]) => <g key={n}><path d={pathOf(line(z), sx, sy)} fill="none" stroke={n === '50' ? GREEN : n === '10' || n === '90' ? AMBER : RED} strokeWidth={n === '50' ? 2 : 1.3} strokeDasharray={n === '50' ? undefined : '4 3'} /><text x={sx(37.6)} y={sy(weightAt(37.6, z)) - 3} fontSize={9} fill="currentColor">{n}</text></g>)}
                  <line x1={sx(sc[0].ga)} y1={sy(clamp(w[0], 0, 5000))} x2={sx(sc[1].ga)} y2={sy(clamp(w[1], 0, 5000))} stroke={BLUE} strokeWidth={2.5} />
                  {sc.map((x, j) => <circle key={j} cx={sx(x.ga)} cy={sy(clamp(w[j], 0, 5000))} r={j === k ? 6 : 4.5} fill={BLUE} stroke="white" strokeWidth={1.5} />)}
                </g>
              );
            }}
          </Plot>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <Stat label={`Scan 1, ${sc[0].ga} weeks`} value={`${Math.round(w[0]).toLocaleString('en-US')} g`} /><Stat label={`Scan 2, ${sc[1].ga} weeks`} value={`${Math.round(w[1]).toLocaleString('en-US')} g`} /><Stat label={`Gain a week (median ${Math.round(exp)})`} value={`${Math.round(vel)} g`} tone={vel < exp * 0.6 ? RED : undefined} />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Scan to edit" value={i} options={[{ v: '0', l: 'Scan 1' }, { v: '1', l: 'Scan 2' }]} onChange={setI} />
          <Slider label="Gestation" value={cur.ga} min={20} max={41} unit=" weeks" onChange={(ga) => upd({ ga })} />
          <Slider label="Abdominal circumference" value={cur.ac} min={12} max={42} step={0.1} unit=" cm" onChange={(ac) => upd({ ac })} accent={BLUE} hint="Liver and fat: the first to shrink when glucose runs short" />
          <Slider label="Head circumference" value={cur.hc} min={15} max={38} step={0.1} unit=" cm" onChange={(hc) => upd({ hc })} />
          <Slider label="Head width (biparietal)" value={cur.bpd} min={4} max={11} step={0.1} unit=" cm" onChange={(bpd) => upd({ bpd })} />
          <Slider label="Femur length" value={cur.fl} min={2.5} max={8.5} step={0.1} unit=" cm" onChange={(fl) => upd({ fl })} />
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Verdict tone={v.tone} title={`${v.t}: ${ct(c[1])} centile`}><p>{v.b}</p><p className="mt-1">Earlier scan: {ct(c[0])} centile.{weeks < 3 ? ' The scans are under 3 weeks apart, so measurement error may explain the change.' : ''}</p></Verdict>
        <div className="min-w-0 rounded-xl border p-3 text-sm"><div className="font-semibold">The arithmetic, scan {k + 1}</div><p className="mt-1 break-words text-muted-foreground">log10(g) = 1.3596 − 0.00386 × AC × FL + 0.0064 × HC + 0.00061 × BPD × AC + 0.0424 × AC + 0.174 × FL = {Math.log10(w[k]).toFixed(4)}, so {Math.round(w[k]).toLocaleString('en-US')} g.</p><p className="mt-1 text-muted-foreground">Centile: median {Math.round(weightAt(cur.ga, 0)).toLocaleString('en-US')} g at {cur.ga} weeks, 1 SD = 12.7% of it.</p></div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. fgr-planner ───────────── */

type Ua = 'normal' | 'raised' | 'absent' | 'reversed';
const PLAN_PRESETS = [
  { l: 'Small, good flow, 35 weeks', v: { ga: 35, efw: '3to10' as Efw, ua: 'normal' as Ua, strip: false, pe: false, course: false } }, { l: 'Absent flow, 32 weeks', v: { ga: 32, efw: 'lt3' as Efw, ua: 'absent' as Ua, strip: false, pe: false, course: false } },
  { l: 'Reversed flow, 28 weeks', v: { ga: 28, efw: 'lt3' as Efw, ua: 'reversed' as Ua, strip: false, pe: false, course: false } }, { l: 'Severe preeclampsia too, 34 weeks', v: { ga: 34, efw: 'lt3' as Efw, ua: 'raised' as Ua, strip: false, pe: true, course: false } },
];
function FgrPlanner() {
  const [s, setS] = useState(PLAN_PRESETS[1].v); const p = fgrPlan(s.ga, s.efw, s.ua); const override = s.strip || (s.pe && s.ga >= 34); const now = override || p.due;
  const near = now || (p.window !== null && p.window[0] - s.ga <= 1);
  const steps: [string, string][] = [
    ['Birth', override ? (s.strip ? 'Now. A persistently abnormal tracing overrides every date.' : 'Now. Severe preeclampsia at 34 weeks or more is itself a reason to deliver.') : p.window ? (p.due ? 'Now: the window for this finding is open.' : `At ${p.window[0] === p.window[1] ? p.window[0] : `${p.window[0]} to ${p.window[1]}`} weeks if nothing changes.`) : 'By the usual obstetric indications.'],
    ['Place', s.ua === 'reversed' || override ? 'Hospital, where a newborn of this size can be treated.' : s.ua === 'absent' ? 'Admission is common once tests run more than three times a week.' : 'Outpatient.'],
    ['Doppler', p.doppler + '.'], ['Tracing', p.ctg + '.'],
    ['Steroids', s.course ? (s.ga < 34 ? 'Course already given. A rescue course is covered in Steroids, magnesium and when to deliver.' : 'Course already given: no late preterm course.') : near && s.ga < 34 ? 'Give now: birth is expected before 34 weeks.' : near && s.ga < 37 ? 'Offer one late preterm course if birth is expected before 37+0 and there is no contraindication.' : 'Not yet: time them to a birth you expect within a week.'],
    ['Magnesium', near && s.ga < 32 ? 'Give when birth is imminent: under 32 weeks it protects the brain.' : 'Not needed for the fetal brain at this point.'],
    ['Route', p.mode + '.'], ['Work-up', s.ga < 32 && p.fgr ? 'Detailed anatomy scan, offer microarray, CMV PCR if fluid is sampled.' : p.fgr ? 'Anatomy review. Microarray if there is a malformation or polyhydramnios.' : 'None for size.'],
  ];
  return (
    <Frame id="fgr-planner" title="Growth restriction planner" sub="Four findings in, one dated plan out." src={['fe-smfm52', 'fe-figo21', 'fe-bcmfgr25']}>
      <Presets items={PLAN_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Gestation" value={s.ga} min={24} max={40} unit=" weeks" onChange={(ga) => setS({ ...s, ga })} />
          <Segmented label="Weight centile" value={s.efw} options={EFW_OPTS} onChange={(efw) => setS({ ...s, efw })} />
          <Segmented<Ua> label="Umbilical end-diastolic flow" value={s.ua} options={[{ v: 'normal', l: 'Normal' }, { v: 'raised', l: 'PI over 95th' }, { v: 'absent', l: 'Absent' }, { v: 'reversed', l: 'Reversed' }]} onChange={(ua) => setS({ ...s, ua })} />
          <Toggle label="Tracing persistently abnormal" on={s.strip} onChange={(strip2) => setS({ ...s, strip: strip2 })} />
          <Toggle label="Mother has severe preeclampsia" on={s.pe} onChange={(pe) => setS({ ...s, pe })} />
          <Toggle label="Steroid course already given" on={s.course} onChange={(course) => setS({ ...s, course })} />
        </div>
        <div className="min-w-0">
          <Verdict tone={now ? 'stop' : p.fgr ? 'warn' : 'info'} title={p.name}>{now ? 'Plan birth now.' : p.why}</Verdict>
          <div className="mt-2 rounded-xl border p-3">{steps.map(([k, t]) => <Row key={k} k={k}>{t}</Row>)}</div>
        </div>
      </div>
      <div className="mt-3"><WeekBar ga={s.ga} rows={[...(p.window ? [{ l: 'This finding', w: p.window, c: RED }] : []), { l: 'Reversed', w: [30, 32], c: 'hsl(352 45% 62%)' }, { l: 'Absent', w: [33, 34], c: 'hsl(20 60% 58%)' }, { l: 'PI high or below 3rd', w: [37, 37], c: AMBER }, { l: '3rd to 9th, normal flow', w: [38, 39], c: GREEN }]} /></div>
      <p className="mt-1 text-xs text-muted-foreground">FIGO is close: absent 32 to 34, reversed 30 to 32, abnormal ductus venosus 26 to 30 weeks.</p>
    </Frame>
  );
}

/* ───────────── heart rate paper (3 cm a minute, 30 bpm a cm) ───────────── */

interface PaperProps { s: Strip; u?: number; marks?: boolean; caliper?: [number, number] | null; onTap?: (sec: number) => void; label: string; from?: number; to?: number }
/** Standard US paper: one large square is 1 cm = 20 seconds across and 30 bpm up; toco 25 mmHg a cm. */
function Paper({ s, u = 24, marks, caliper, onTap, label, from = 0, to }: PaperProps) {
  const end = Math.min(to ?? s.fhr.length, s.fhr.length); const n = end - from;
  const L = 34; const sec = (3 * u) / 60; const W = n * sec; const top = 14, FH = 7 * u, gap = 12, TH = 4 * u; const H = top + FH + gap + TH + 16; const ty = top + FH + gap;
  const X = (t: number) => L + (t - from) * sec; const Y = (b: number) => top + FH - ((clamp(b, 30, 240) - 30) / 30) * u; const T = (v: number) => ty + TH - (clamp(v, 0, 100) / 25) * u;
  const paths = useMemo(() => {
    const f: string[] = [], c: string[] = [];
    for (let t = from; t < end; t++) { f.push(`${(L + (t - from) * sec).toFixed(1)},${(top + FH - ((clamp(s.fhr[t], 30, 240) - 30) / 30) * u).toFixed(1)}`); if (t % 3 === 0) c.push(`${(L + (t - from) * sec).toFixed(1)},${(ty + TH - (s.toco[t] / 25) * u).toFixed(1)}`); }
    return { f: `M${f.join(' L')}`, c: `M${c.join(' L')}` };
  }, [s, from, end, sec, u, FH, TH, ty]);
  const tap = (e: RMouse<SVGSVGElement>) => { if (!onTap) return; const r = e.currentTarget.getBoundingClientRect(); if (r.width < 1) return; const x = ((e.clientX - r.left) / r.width) * (L + W + 6); onTap(clamp(Math.round((x - L) / sec + from), from, end - 1)); };
  const cols = Math.floor(n / 20);
  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <svg viewBox={`0 0 ${L + W + 6} ${H}`} style={{ width: `max(100%, ${Math.round((L + W + 6) * 0.86)}px)` }} className={cn('block h-auto', onTap && 'cursor-crosshair')} role="img" aria-label={label} onClick={tap}>
        <title>{label}</title>
        <g stroke="hsl(352 60% 55%)">
          {Array.from({ length: cols + 1 }, (_, i) => <line key={`v${i}`} x1={L + i * u} x2={L + i * u} y1={top} y2={ty + TH} strokeOpacity={i % 3 === 0 ? 0.55 : 0.2} strokeWidth={i % 3 === 0 ? 1.1 : 0.8} />)}
          {Array.from({ length: 22 }, (_, i) => <line key={`h${i}`} x1={L} x2={L + W} y1={top + (i * u) / 3} y2={top + (i * u) / 3} strokeOpacity={i % 3 === 0 ? 0.4 : 0.13} strokeWidth={0.8} />)}
          {Array.from({ length: 5 }, (_, i) => <line key={`t${i}`} x1={L} x2={L + W} y1={ty + i * u} y2={ty + i * u} strokeOpacity={0.35} strokeWidth={0.8} />)}
        </g>
        <rect x={L} y={Y(160)} width={W} height={Y(110) - Y(160)} fill={GREEN} fillOpacity={0.09} />
        <g fontSize={10} fill="currentColor" className="text-muted-foreground">
          {[60, 90, 120, 150, 180, 210, 240].map((b) => <text key={b} x={L - 4} y={Y(b) + 3} textAnchor="end">{b}</text>)}
          {[0, 50, 100].map((v) => <text key={`c${v}`} x={L - 4} y={T(v) + 3} textAnchor="end">{v}</text>)}
          {Array.from({ length: Math.floor(n / 60) + 1 }, (_, i) => <text key={`m${i}`} x={L + i * 3 * u} y={H - 3} textAnchor={i === 0 ? 'start' : i * 60 >= n ? 'end' : 'middle'}>{Math.round(from / 60) + i} min</text>)}
        </g>
        {marks && s.events.filter((e) => e.kind !== 'ctx' && e.start < end && e.end > from).map((e, i) => { const c = e.kind === 'accel' ? GREEN : RED; const a = Math.max(X(e.start), L), b = Math.min(X(e.end), L + W); return <g key={i}><rect x={a} y={top} width={Math.max(1, b - a)} height={FH} fill={c} fillOpacity={0.12} /><text x={(a + b) / 2} y={top + 10} fontSize={10} fontWeight={700} textAnchor="middle" fill={c}>{e.kind === 'accel' ? 'accel' : 'decel'}</text></g>; })}
        {marks && s.events.filter((e) => e.kind === 'ctx' && e.peak >= from && e.peak < end).map((e, i) => <g key={`p${i}`}><line x1={X(e.peak)} x2={X(e.peak)} y1={top} y2={ty + TH} stroke={PURPLE} strokeWidth={1.3} strokeDasharray="4 3" /><text x={X(e.peak) + 3} y={ty + 10} fontSize={9} fill={PURPLE}>peak</text></g>)}
        <path d={paths.f} fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" />
        <path d={paths.c} fill="none" stroke="currentColor" strokeWidth={1.7} strokeOpacity={0.8} />
        {caliper && caliper.map((t, i) => { const v = s.fhr[clamp(Math.round(t), 0, s.fhr.length - 1)] ?? 0; return <g key={`k${i}`} stroke={BLUE}><line x1={X(t)} x2={X(t)} y1={top} y2={top + FH} strokeWidth={1.6} /><circle cx={X(t)} cy={Y(v)} r={4} fill={BLUE} /></g>; })}
      </svg>
    </div>
  );
}

/* ───────────── 4. nst-reader ───────────── */

const NST_CASES = [
  { l: 'Awake at 36 weeks', ga: 36, first: 3, second: 3, peak: 20, dur: 25, amp: 13, seed: 21, truth: 'An awake, oxygenated fetus.' },
  { l: 'Small accelerations, 29 weeks', ga: 29, first: 3, second: 2, peak: 11, dur: 13, amp: 9, seed: 34, truth: 'At 29 weeks 10 by 10 is enough. The same strip at 34 weeks would fail.' },
  { l: 'Asleep first, 38 weeks', ga: 38, first: 0, second: 4, peak: 21, dur: 28, amp: 6, seed: 45, truth: 'Deep sleep for the first 20 minutes. Patience or sound separates sleep from trouble.' },
  { l: 'Flat for 40 minutes, 35 weeks', ga: 35, first: 0, second: 0, peak: 0, dur: 0, amp: 4, seed: 56, truth: 'Nonreactive after 40 minutes. Ultrasound comes next: a biophysical profile.' },
  { l: 'Borderline, 33 weeks', ga: 33, first: 3, second: 0, peak: 12, dur: 14, amp: 8, seed: 67, truth: 'The rises reach 12 bpm. That passes before 32+0 and fails from 32+0.' },
];
function NstReader() {
  const [k, setK] = useState(0); const [mins, setMins] = useState<20 | 40>(20); const [ga, setGa] = useState(NST_CASES[0].ga); const [ans, setAns] = useState<string | null>(null); const [sound, setSound] = useState(false);
  const c = NST_CASES[k];
  const s = useMemo(() => {
    const one = (n: number, seed: number) => strip({ seed, minutes: 20, baseline: 140, amp: c.amp, accels: n, accPeak: c.peak, accDur: c.dur, decel: 'none', depth: 0, dur: 0, share: 0, ctx: 0, sinus: false });
    const a = one(c.first, c.seed), b = one(sound && c.second === 0 && c.first === 0 ? 0 : c.second, c.seed + 1);
    return { dt: 1, fhr: [...a.fhr, ...b.fhr], toco: [...a.toco, ...b.toco], events: [...a.events, ...b.events.map((e) => ({ ...e, start: e.start + 1200, peak: e.peak + 1200, end: e.end + 1200 }))] } as Strip;
  }, [c, sound]);
  const seen = s.events.filter((e) => e.kind === 'accel' && e.end <= mins * 60);
  const halves = [seen.filter((e) => e.end <= 1200).length, seen.filter((e) => e.end > 1200).length]; const best = Math.max(...halves);
  const read = nstRead(ga, mins, Array.from({ length: best }, () => ({ peak: c.peak, dur: c.dur })));
  const right = read.next; const names: Record<string, string> = { reactive: 'Reactive', extend: 'Not yet: record 20 more minutes', nonreactive: 'Nonreactive' };
  const go = (i: number) => { setK(i); setMins(20); setGa(NST_CASES[i].ga); setAns(null); setSound(false); };
  return (
    <Frame id="nst-reader" title="Nonstress test reader" sub="Read the strip, pick your answer, then change the gestation and see the rule flip." src={['fe-bcmtest', 'fe-aafp00', 'fe-osmosis']}>
      <Presets items={NST_CASES.map((x, i) => ({ l: x.l, v: i }))} onPick={go} />
      <Paper s={s} u={13} to={mins * 60} marks={ans !== null} label={`Nonstress test, ${mins} minutes, ${ga} weeks`} />
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Gestation" value={ga} min={24} max={41} unit=" weeks" onChange={(v) => { setGa(v); setAns(null); }} hint={ga < 32 ? 'Before 32+0: 10 bpm for 10 seconds' : 'From 32+0: 15 bpm for 15 seconds'} />
          <div className="grid gap-2 sm:grid-cols-3">{Object.entries(names).map(([v, l]) => <button key={v} type="button" onClick={() => setAns(v)} className={cn('rounded-xl border p-2 text-sm font-medium transition hover:border-primary', ans && v === right && 'border-emerald-500 bg-emerald-500/10', ans === v && v !== right && 'border-rose-500 bg-rose-500/10')}>{l}</button>)}</div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={mins === 40} onClick={() => { setMins(40); setAns(null); }}>Record to 40 minutes</Button>
            <Button variant="outline" disabled={mins === 40} onClick={() => { setSound(true); setMins(40); setAns(null); }}>Apply sound for 2 seconds</Button>
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          {ans ? (
            <Verdict tone={read.reactive ? 'ok' : right === 'extend' ? 'info' : 'warn'} title={`${ans === right ? 'Right' : 'Not quite'}: ${names[right].toLowerCase()}`}>
              <p>{seen.length === 0 ? 'There is no acceleration.' : `${seen.length} rise${seen.length === 1 ? '' : 's'} of about ${c.peak} bpm for ${c.dur} seconds. At ${ga} weeks ${read.count ? `${read.count === 1 ? 'one counts' : `${read.count} within 20 minutes count`}` : 'none count'}; two are needed.`}</p>
              <p className="mt-1">{c.truth}</p>
              <p className="mt-1">{read.reactive ? 'After a reactive test about 1.9 per 1,000 fetuses die within a week; add the fluid pocket and it is 0.8.' : right === 'extend' ? 'Sleep lasts about 20 minutes, up to 50. Record 40 minutes or use sound.' : 'Go to a full biophysical profile now.'}</p>
            </Verdict>
          ) : <div className="rounded-xl bg-muted/60 p-3 text-sm">Count the rises within any 20 minutes. Each large square is 20 seconds wide and 30 bpm tall.{sound ? (c.second ? ' The fetus answered the sound.' : ' The sound brought no response.') : ''}</div>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. bpp-lab ───────────── */

interface Scene { l: string; ga: number; pocket: number; nst: boolean; breath: [number, number][]; moves: number[]; tone: number[]; note: string }
const SCENES: Scene[] = [
  { l: 'Awake', ga: 34, pocket: 4.6, nst: true, breath: [[3, 14], [7, 42]], moves: [1, 3, 5, 8], tone: [2], note: 'All four signs seen in under 10 minutes.' },
  { l: 'Asleep, then wakes', ga: 37, pocket: 4.1, nst: false, breath: [[9, 12], [25, 38]], moves: [22, 23, 26, 28], tone: [23], note: 'Nothing for 20 minutes, then everything. Stopping at 15 minutes would have scored 2.' },
  { l: 'Low fluid', ga: 36, pocket: 1.6, nst: true, breath: [[4, 34]], moves: [2, 4, 6], tone: [3], note: 'Today the brain is well oxygenated. The fluid says the past days were not good, or the membranes have broken.' },
  { l: 'Losing reserve', ga: 33, pocket: 2.8, nst: false, breath: [[11, 9]], moves: [14, 21, 27], tone: [15], note: 'Heart rate reactivity and breathing went first; movement and tone hold.' },
  { l: 'Severe acidemia', ga: 35, pocket: 1.3, nst: false, breath: [], moves: [], tone: [], note: 'Nothing left. Tone is the last to go.' },
];
function BppLab() {
  const [k, setK] = useState(3); const [min, setMin] = useState(0); const [run, setRun] = useState(false); const [ga, setGa] = useState(SCENES[3].ga); const [nst, setNst] = useState(false); const [ph, setPh] = useState(0);
  const sc = SCENES[k];
  useTicker(run, (dt) => { setPh((p) => (p + dt) % 1000); setMin((m) => { const n = Math.min(30, m + dt * 2); return n; }); });
  const done = min >= 30; useEffect(() => { if (done) setRun(false); }, [done]);
  const breath = sc.breath.filter(([t]) => t <= min).reduce((a, [, d]) => Math.max(a, d), 0); const moves = sc.moves.filter((t) => t <= min).length; const tone = sc.tone.filter((t) => t <= min).length;
  const r = bpp({ breath, moves, tone, pocket: sc.pocket, nst: nst ? sc.nst : null }); const allSeen = r.items.slice(0, 4).every(Boolean); const ready = done || allSeen;
  const act = bppAction(r.total, r.outOf, r.lowFluid, ga);
  const breathing = sc.breath.some(([t, d]) => min >= t && min <= t + d / 60 + 0.9); const moving = [...sc.moves, ...sc.tone].some((t) => Math.abs(min - t) < 0.6);
  const chest = breathing ? 2.6 * Math.sin(ph * 7) : 0; const kick = moving ? 24 * Math.sin(ph * 5) : 0; const hand = sc.tone.some((t) => Math.abs(min - t) < 0.8);
  const go = (i: number) => { setK(i); setMin(0); setRun(false); setGa(SCENES[i].ga); setNst(false); };
  const ph2 = clamp(sc.pocket * 11, 8, 70); const item: [string, string, boolean | null][] = [
    ['Breathing', `${breath} s longest (needs 30)`, r.items[0]], ['Movements', `${moves} (needs 3)`, r.items[1]], ['Tone', tone ? 'hand opened and closed' : 'no extension with return', r.items[2]], ['Fluid', `${sc.pocket.toFixed(1)} cm pocket (needs over 2)`, r.items[3]], ['Nonstress test', nst ? (sc.nst ? 'reactive' : 'nonreactive') : 'not done', r.items[4]],
  ];
  return (
    <Frame id="bpp-lab" title="Biophysical profile lab" sub="Run a 30-minute scan in 15 seconds and score what you see." src={['fe-perinbpp', 'fe-glowmbpp', 'fe-bcmtest']}>
      <Presets items={SCENES.map((x, i) => ({ l: x.l, v: i }))} onPick={go} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 250" className="h-auto w-full rounded-xl" role="img" aria-label={`Schematic ultrasound at minute ${Math.round(min)}: ${breathing ? 'breathing' : 'no breathing'}, ${moving ? 'moving' : 'still'}`}>
            <rect width={360} height={250} fill="hsl(220 18% 7%)" />
            <path d="M180 -60 L350 210 Q180 268 10 210 Z" fill="hsl(220 6% 24%)" />
            <path d="M40 168 Q180 226 322 166 L330 202 Q180 252 30 202 Z" fill="hsl(220 5% 46%)" /><text x={150} y={232} fontSize={10} fill="hsl(0 0% 88%)">placenta</text>
            <ellipse cx={180} cy={118} rx={134} ry={66} fill="hsl(220 25% 6%)" />
            <g stroke="hsl(0 0% 82%)" fill="none" strokeWidth={2.4} strokeLinecap="round">
              <ellipse cx={96} cy={112} rx={31} ry={26} fill="hsl(220 5% 34%)" /><path d="M70 112 L122 112" strokeWidth={1.2} strokeOpacity={0.7} />
              <ellipse cx={178} cy={120} rx={52} ry={27 + chest} fill="hsl(220 5% 38%)" strokeWidth={1.6} />
              {Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${142 + i * 13} ${99 - chest * 0.8} q5 ${20 + chest} 1 ${40 + chest * 1.6}`} strokeOpacity={0.75} strokeWidth={2} />)}
              {Array.from({ length: 11 }, (_, i) => <circle key={`s${i}`} cx={132 + i * 10} cy={146 - Math.abs(i - 5) * 0.8} r={1.6} fill="white" stroke="none" />)}
              <ellipse cx={172} cy={118} rx={9} ry={7} fill="hsl(220 25% 10%)" strokeWidth={1} />
              <g transform={`rotate(${kick} 226 124)`}><path d="M226 124 L256 104 L278 124" strokeWidth={6} /><path d="M278 124 l9 -5" strokeWidth={4} /></g>
              <g transform={`rotate(${-kick * 0.6} 146 100)`}><path d="M146 98 L160 78 L142 66" strokeWidth={4.5} />{hand ? <path d="M142 66 l-9 -5 M142 66 l-6 -9 M142 66 l1 -10 M142 66 l-11 1" strokeWidth={2} /> : <circle cx={140} cy={64} r={5} fill="hsl(0 0% 78%)" strokeWidth={1} />}</g>
            </g>
            <ellipse cx={252} cy={78} rx={26} ry={ph2 * 0.42} fill="hsl(220 40% 3%)" stroke="hsl(195 80% 60%)" strokeOpacity={0.5} />
            <g stroke="hsl(55 95% 60%)" strokeWidth={1.4}><path d={`M252 ${78 - ph2 * 0.4} V${78 + ph2 * 0.4} M247 ${78 - ph2 * 0.4} h10 M247 ${78 + ph2 * 0.4} h10`} strokeDasharray="none" /></g>
            <text x={282} y={64} fontSize={11} fill="hsl(55 95% 65%)">{sc.pocket.toFixed(1)} cm</text>
            <text x={12} y={20} fontSize={12} fontWeight={700} fill="white">{`minute ${Math.floor(min)} of 30`}</text>
            <text x={348} y={20} fontSize={11} textAnchor="end" fill="hsl(0 0% 85%)">{breathing ? 'chest moving' : moving ? 'limb moving' : 'quiet'}</text>
          </svg>
          <div className="mt-2 flex flex-wrap items-center gap-2"><PlayButton on={run} set={(v) => { if (v && done) setMin(0); setRun(v); }} /><Button variant="outline" onClick={() => setMin((m) => Math.min(30, Math.floor(m) + 5))}>+5 minutes</Button><Button variant="ghost" onClick={() => { setMin(0); setRun(false); }}><RotateCcw className="h-4 w-4" /> Restart</Button></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3">{item.map(([n, t, ok]) => <div key={n} className="flex items-center justify-between gap-2 border-b py-1.5 text-sm last:border-0"><span><b>{n}</b> <span className="text-muted-foreground">{t}</span></span><span className="shrink-0 rounded-md px-2 py-0.5 text-xs font-bold text-white" style={{ background: ok === null ? 'hsl(215 12% 50%)' : ok ? GREEN : ready ? RED : 'hsl(215 12% 50%)' }}>{ok === null ? 'not done' : ok ? '2' : ready ? '0' : 'wait'}</span></div>)}</div>
          <Toggle label="Add the nonstress test" on={nst} onChange={setNst} hint="May be skipped when all four ultrasound signs are present" />
          <Slider label="Gestation" value={ga} min={26} max={41} unit=" weeks" onChange={setGa} />
        </div>
      </div>
      <div className="mt-3">{ready ? <Verdict tone={act.tone} title={`${r.total} of ${r.outOf}: ${act.title}`}><p>{act.text}</p><p className="mt-1">{sc.note}</p></Verdict> : <Verdict tone="info" title={`Keep scanning: ${r.total} of ${r.outOf} so far`}>A sign counts as absent only after 30 minutes. Stopping early turns sleep into a false alarm.</Verdict>}</div>
    </Frame>
  );
}

/* ───────────── 6. fluid-lab ───────────── */

const FL_PRESETS = [{ l: 'Methods disagree', v: [2.4, 1.0, 0.8, 0.6] }, { l: 'Normal', v: [4.2, 3.6, 3.1, 2.4] }, { l: 'Truly low', v: [1.6, 0.8, 0, 0.5] }, { l: 'Too much', v: [9.2, 7.4, 6.8, 6.1] }];
const FL_WORD: Record<Fluid, string> = { low: 'low', normal: 'normal', high: 'high' };
function FluidLab() {
  const [q, setQ] = useState<number[]>(FL_PRESETS[0].v); const a = afi(q), d = dvp(q); const ca = byAfi(a), cd = byDvp(d); const same = ca === cd;
  const pos = [[118, 88], [242, 88], [118, 192], [242, 192]]; const names = ['Upper right', 'Upper left', 'Lower right', 'Lower left']; const best = q.indexOf(Math.max(...q)); const tone: Tone = cd === 'normal' ? (same ? 'ok' : 'info') : cd === 'low' ? 'stop' : 'warn';
  return (
    <Frame id="fluid-lab" title="Fluid lab: four quadrants or one pocket" sub="Set the tallest cord-free pool in each quadrant and compare the two methods." src={['fe-safe16', 'fe-aafp00', 'fe-smfm46', 'fe-perinbpp']}>
      <Presets items={FL_PRESETS} onPick={(v) => setQ([...v])} />
      <div className="grid gap-4 lg:grid-cols-2">
        <svg viewBox="0 0 360 280" className="h-auto w-full" role="img" aria-label={`Uterus with four fluid pockets: ${q.map((v) => v.toFixed(1)).join(', ')} centimeters`}>
          <path d="M180 14 C290 14 330 96 316 172 C304 232 250 262 180 268 C110 262 56 232 44 172 C30 96 70 14 180 14 Z" fill={WALL} fillOpacity={0.3} stroke="currentColor" strokeOpacity={0.4} />
          <g fill={SKIN} fillOpacity={0.75} stroke="currentColor" strokeOpacity={0.3}><ellipse cx={180} cy={212} rx={36} ry={33} /><path d="M158 182 C142 128 156 84 184 82 C216 84 220 138 202 184 Z" /></g>
          <line x1={180} x2={180} y1={18} y2={264} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="5 4" /><line x1={46} x2={314} y1={140} y2={140} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="5 4" />
          {q.map((v, i) => { const h = clamp(v * 12, 0, 106); const [x, y] = pos[i]; const ox = i % 2 === 0 ? x - 22 : x + 22; return <g key={i}>{v > 0 && <ellipse cx={ox} cy={y} rx={clamp(12 + v * 2.6, 12, 34)} ry={Math.max(3, h / 2)} fill={FLUID} fillOpacity={0.55} stroke={i === best ? BLUE : 'currentColor'} strokeWidth={i === best ? 2.5 : 1} strokeOpacity={i === best ? 1 : 0.3} />}{v > 0 && <line x1={ox} x2={ox} y1={y - h / 2} y2={y + h / 2} stroke="currentColor" strokeWidth={1.4} strokeDasharray="3 2" />}<text x={ox} y={h > 44 ? y + 4 : y + Math.max(3, h / 2) + 13} dx={h > 44 ? 14 : 0} fontSize={11} fontWeight={i === best ? 700 : 400} textAnchor="middle" fill="currentColor">{v.toFixed(1)}</text></g>; })}
        </svg>
        <div className="space-y-2">{names.map((n, i) => <Slider key={n} label={`Her ${n.toLowerCase()}`} value={q[i]} min={0} max={11} step={0.1} unit=" cm" onChange={(v) => setQ(q.map((x, j) => (j === i ? v : x)))} accent={i === best ? BLUE : undefined} />)}
          <div className="grid grid-cols-2 gap-2"><Stat label={`AFI, the sum: ${FL_WORD[ca]}`} value={`${a.toFixed(1)} cm`} tone={ca === 'normal' ? GREEN : RED} /><Stat label={`Deepest pocket: ${FL_WORD[cd]}`} value={`${d.toFixed(1)} cm`} tone={cd === 'normal' ? GREEN : RED} /></div></div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Verdict tone={tone} title={!same ? `The methods disagree: go by the pocket (${FL_WORD[cd]})` : cd === 'normal' ? 'Normal by both' : cd === 'low' ? 'Oligohydramnios by both' : 'Polyhydramnios by both'}>
          {!same && ca === 'low' ? 'The index would lead to an induction that the pocket does not support.' : !same && ca === 'high' ? 'The sum is high while no single pool reaches 8 cm. Either criterion defines polyhydramnios in SMFM guidance, so check glucose and anatomy.' : !same ? 'One pool is outside the limits while the sum is not. SMFM accepts either measure for excess fluid.' : cd === 'low' ? 'Check for ruptured membranes, kidneys and bladder, growth and umbilical flow, and drugs. Isolated and persistent: birth at 36+0 to 37+6.' : cd === 'high' ? 'Check glucose, swallowing and bowel, movement, middle cerebral velocity and hydrops. Mild and unexplained: no extra tests and no induction before 39+0.' : 'Between 2 and 8 cm in one pocket, 5 and 24 cm in total.'}
        </Verdict>
        <div className="rounded-xl border p-3 text-sm"><div className="font-semibold">SAFE trial: same babies, different labels</div>
          {[['Called low fluid', 9.8, 2.2], ['Induced for low fluid', 12.7, 3.6], ['Newborn intensive care', 5.0, 4.2]].map(([l, x, y]) => <div key={String(l)} className="mt-2"><div className="text-xs text-muted-foreground">{l}</div>{[['AFI', x, AMBER], ['Pocket', y, BLUE]].map(([m, v, c]) => <div key={String(m)} className="flex items-center gap-2 text-xs"><span className="w-12">{m}</span><span className="h-2.5 rounded" style={{ width: `${Number(v) * 4.6}%`, background: String(c) }} /><span className="tabular-nums">{v}%</span></div>)}</div>)}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. stillbirth-workup ───────────── */

const CLUES = [
  { id: 'small', l: 'Small baby or infarcts' }, { id: 'pale', l: 'Pale or hydropic baby' }, { id: 'malf', l: 'Malformation' }, { id: 'fever', l: 'Fever or foul fluid' }, { id: 'bleed', l: 'Pain or bleeding' }, { id: 'itch', l: 'Itch without a rash' }, { id: 'large', l: 'Large baby or diabetes' }, { id: 'clot', l: 'Earlier clot or losses' },
] as const;
type Clue = (typeof CLUES)[number]['id'];
const WORK: { n: string; y: number | null; when: 'Before birth' | 'At birth' | 'Later'; all?: boolean; clue?: Clue[]; why: string }[] = [
  { n: 'Fetal cells in maternal blood', y: 6.4, when: 'Before birth', all: true, clue: ['pale', 'bleed'], why: 'Birth mixes the circulations, so draw it first.' },
  { n: 'Blood count, type and antibody screen', y: null, when: 'Before birth', all: true, clue: ['pale'], why: 'Finds alloimmunization, anemia and low platelets.' },
  { n: 'Fibrinogen and clotting', y: null, when: 'Before birth', clue: ['bleed', 'fever'], why: 'Abruption, sepsis or weeks of retention can consume clotting factors.' },
  { n: 'Amniocentesis for genetics', y: null, when: 'Before birth', clue: ['malf', 'small'], why: 'Living amniocytes grow better than tissue taken after birth.' },
  { n: 'Placenta, cord and membranes to pathology', y: 64.6, when: 'At birth', all: true, clue: ['small', 'bleed', 'fever'], why: 'The best single test.' },
  { n: 'Autopsy', y: 42.4, when: 'At birth', all: true, clue: ['malf'], why: 'If declined, offer external examination, photographs, X-ray or MRI.' },
  { n: 'Genetic testing, microarray preferred', y: 11.9, when: 'At birth', all: true, clue: ['malf'], why: 'Microarray needs no living cells: 8.3% abnormal against 5.8% with karyotype.' },
  { n: 'Lupus anticoagulant, anticardiolipin, anti-beta2 glycoprotein I', y: 11.1, when: 'Later', clue: ['small', 'clot'], why: 'Placental disease or earlier clots point here. Repeat a positive result after 12 weeks.' },
  { n: 'HbA1c or glucose', y: 1.6, when: 'Later', clue: ['large'], why: 'Useful with a large baby or risk factors.' },
  { n: 'Bile acids and liver tests', y: null, when: 'Before birth', clue: ['itch'], why: 'Cholestasis: see Cholestasis, liver and skin of pregnancy.' },
  { n: 'Parvovirus serology', y: 0.4, when: 'Later', clue: ['pale'], why: 'Anemia and hydrops without antibodies.' },
  { n: 'Syphilis serology', y: 0.2, when: 'Before birth', all: true, clue: ['pale'], why: 'Rarely the cause and always worth treating.' },
];
function StillbirthWorkup() {
  const [c, setC] = useState<Clue[]>(['small']); const flip = (x: Clue) => setC(c.includes(x) ? c.filter((y) => y !== x) : [...c, x]);
  return (
    <Frame id="stillbirth-workup" title="Stillbirth work-up builder" sub="Tap what you see. The list orders itself by when to collect and shows how often each test helped." src={['fe-page17', 'fe-occ10', 'fe-autopsy24', 'fe-msdstill']}>
      <div className="flex flex-wrap gap-1.5">{CLUES.map((x) => <button key={x.id} type="button" aria-pressed={c.includes(x.id)} onClick={() => flip(x.id)} className={cn('rounded-full border px-3 py-1.5 text-sm font-medium transition', c.includes(x.id) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{x.l}</button>)}</div>
      <div className="mt-3 grid gap-3 lg:grid-cols-3" aria-live="polite">
        {(['Before birth', 'At birth', 'Later'] as const).map((w) => (
          <div key={w} className="min-w-0 rounded-xl border p-3"><div className="font-semibold">{w}</div>
            {WORK.filter((t) => t.when === w && (t.all || t.clue?.some((k) => c.includes(k)))).map((t) => { const hit = t.clue?.filter((k) => c.includes(k)) ?? []; return (
              <div key={t.n} className={cn('mt-2 rounded-lg p-2 text-sm', hit.length ? 'bg-primary/10' : 'bg-muted/50')}>
                <div className="font-medium">{t.n}</div>
                {t.y !== null ? <div className="mt-1 flex items-center gap-2 text-xs"><span className="h-2 flex-1 overflow-hidden rounded bg-muted"><span className="block h-2 rounded" style={{ width: `${Math.max(2, t.y)}%`, background: BLUE }} /></span><span className="tabular-nums">helped in {t.y}%</span></div> : null}
                <div className="mt-1 text-xs text-muted-foreground">{t.all ? 'Everyone. ' : ''}{hit.length ? `Points here: ${hit.map((k) => CLUES.find((z) => z.id === k)?.l.toLowerCase()).join(', ')}. ` : ''}{t.why}</div>
              </div>); })}
            {WORK.filter((t) => t.when === w && (t.all || t.clue?.some((k) => c.includes(k)))).length === 0 && <p className="mt-2 text-sm text-muted-foreground">Nothing in this group for these findings.</p>}
          </div>))}
      </div>
      <Verdict tone="info" title="Leave out">Inherited thrombophilia panels are not routine. Routine herpes, rubella, toxoplasma and CMV serology rarely explains a death. Yields come from 512 stillbirths.</Verdict>
    </Frame>
  );
}

/* ───────────── 8. fhr-studio ───────────── */

const BASE: StripIn = { seed: 3, minutes: 10, baseline: 140, amp: 12, accels: 2, accPeak: 20, accDur: 25, decel: 'none', depth: 30, dur: 45, share: 100, ctx: 4, sinus: false };
const mk = (o: Partial<StripIn>): StripIn => ({ ...BASE, ...o });
const FHR_PRESETS: { l: string; v: { p: StripIn; ga: number; fx: Effect } }[] = [
  { l: 'Healthy', v: { p: mk({}), ga: 39, fx: 'none' } }, { l: 'Early', v: { p: mk({ decel: 'early', depth: 20, accels: 0 }), ga: 40, fx: 'none' } }, { l: 'Late with tachysystole', v: { p: mk({ decel: 'late', depth: 25, ctx: 7, accels: 0 }), ga: 39, fx: 'none' } },
  { l: 'Deep variables', v: { p: mk({ decel: 'variable', depth: 70, dur: 65, accels: 0 }), ga: 40, fx: 'none' } }, { l: 'Prolonged', v: { p: mk({ decel: 'prolonged', depth: 65, dur: 270, accels: 1 }), ga: 38, fx: 'none' } }, { l: 'Category III', v: { p: mk({ decel: 'late', depth: 20, amp: 0, accels: 0 }), ga: 37, fx: 'none' } },
  { l: 'Sinusoidal', v: { p: mk({ sinus: true, accels: 0, ctx: 1 }), ga: 33, fx: 'none' } }, { l: 'Fever', v: { p: mk({ baseline: 150, amp: 6, accels: 0 }), ga: 40, fx: 'fever' } },
];
const DECELS: { v: Decel; l: string }[] = [{ v: 'none', l: 'None' }, { v: 'early', l: 'Early' }, { v: 'late', l: 'Late' }, { v: 'variable', l: 'Variable' }, { v: 'prolonged', l: 'Prolonged' }];
const catTone = (c: 1 | 2 | 3): Tone => (c === 1 ? 'ok' : c === 2 ? 'warn' : 'stop'); const ROMAN = ['', 'I', 'II', 'III'];
/** What to do about this strip, cause first. */
function treat(p: StripIn, cat: 1 | 2 | 3): string[] {
  const o: string[] = [];
  if (p.sinus) return ['Ultrasound now: middle cerebral velocity for anemia, hydrops, a vessel over the cervix.', 'Maternal blood for fetal cells and an antibody screen.', 'If an opioid was just given, watch: a look-alike fades. If it does not fade, plan birth with blood ready for the baby.'];
  if (cat === 1 && p.ctx <= 5) return ['Carry on. No treatment is needed.', p.decel === 'early' ? 'Early decelerations are common late in the first stage and need no action.' : 'Re-read every 30 minutes in active labor and every 15 in the second stage.'];
  if (p.ctx > 5) o.push('Too many contractions: reduce or stop oxytocin. If they persist with this tracing, terbutaline 0.25 mg subcutaneously.');
  if (p.decel === 'variable') o.push('Turn her, check for a cord, then amnioinfusion: 500 mL over 30 minutes, 200 mL an hour after that.');
  if (p.decel === 'late') o.push('Improve placental flow: on her side, 500 to 1,000 mL Ringer over 20 minutes, treat low blood pressure.');
  if (p.decel === 'prolonged') o.push('Examine at once: cord, rapid descent, rupture. Check her blood pressure. Prepare for emergency birth while you treat.');
  if (p.baseline > 160) o.push('Take her temperature. Think infection, terbutaline, dehydration, arrhythmia if 200 or more.');
  if (p.baseline < 110) o.push('Confirm it is not the maternal pulse. New bradycardia is an emergency; a lifelong one suggests heart block.');
  if (varClass(p.amp) === 'minimal' || varClass(p.amp) === 'absent') o.push('Stimulate the scalp: an acceleration makes acidemia very unlikely.');
  if (varClass(p.amp) === 'marked') o.push('Marked variability: check for tachysystole and re-read. Its meaning is uncertain.');
  o.push(cat === 3 ? 'Prepare for birth now. If it does not clear with resuscitation, deliver.' : 'Look again 15 to 20 minutes after each step. No mask oxygen unless she is hypoxic.');
  return o;
}
function FhrStudio() {
  const [s, setS] = useState(FHR_PRESETS[2].v); const [marks, setMarks] = useState(false); const [cal, setCal] = useState<[number, number]>([150, 210]); const [which, setWhich] = useState(0);
  const p = useMemo(() => applyEffect(s.p, s.fx), [s]); const tr = useMemo(() => strip(p), [p]);
  const upd = (o: Partial<StripIn>) => setS({ ...s, p: { ...s.p, ...o } });
  const shown = tr.events.filter((e) => e.kind === 'accel').length; const read = nichd({ ...p, accels: shown }, s.ga); const tips = treat(p, read.cat);
  const [a, b] = cal[0] <= cal[1] ? cal : [cal[1], cal[0]]; const va = Math.round(tr.fhr[a] ?? 0), vb = Math.round(tr.fhr[b] ?? 0);
  const tap = (t: number) => { setCal(which === 0 ? [t, cal[1]] : [cal[0], t]); setWhich(1 - which); };
  const gradual = b - a >= 30;
  return (
    <Frame id="fhr-studio" title="Tracing studio" sub="Build any tracing on standard US paper (3 cm a minute, 30 bpm a centimeter). The NICHD description and category update as you move." src={['fe-nichd08', 'fe-aafp20', 'fe-perinfhr', 'fe-bcmresus24', 'fe-cpg10sum']}>
      <Presets items={FHR_PRESETS} onPick={setS} />
      <Paper s={tr} marks={marks} caliper={[a, b]} onTap={tap} label={`Ten-minute tracing, Category ${ROMAN[read.cat]}`} />
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <Button variant="outline" onClick={() => setMarks(!marks)}>{marks ? 'Hide the answers' : 'Mark the strip'}</Button>
        <Button variant="outline" onClick={() => upd({ seed: (s.p.seed % 997) + 1 })}><RefreshCw className="h-4 w-4" /> Same settings, new strip</Button>
        <span className="tabular-nums" aria-live="polite">Caliper: <b>{b - a} s</b> apart, {va} to {vb} bpm (<b>{vb - va > 0 ? '+' : ''}{vb - va}</b>){vb - va <= -15 ? `, ${gradual ? 'gradual' : 'abrupt'} if this is onset to low point` : ''}</span>
      </div>
      <div className="mt-1 grid gap-x-4 sm:grid-cols-2"><Slider label="Caliper, first line" value={cal[0]} min={0} max={599} unit=" s" onChange={(v) => setCal([v, cal[1]])} accent={BLUE} hint="Or tap the strip" /><Slider label="Caliper, second line" value={cal[1]} min={0} max={599} unit=" s" onChange={(v) => setCal([cal[0], v])} accent={BLUE} /></div>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Slider label="Contractions in 10 min" value={s.p.ctx} min={0} max={8} onChange={(ctx) => upd({ ctx })} accent={PURPLE} />
            <Slider label="Baseline" value={s.p.baseline} min={80} max={200} step={5} unit=" bpm" onChange={(baseline) => upd({ baseline })} />
            <Slider label="Variability" value={s.p.amp} min={0} max={40} unit=" bpm" onChange={(amp) => upd({ amp })} hint={varClass(s.p.amp)} />
            <Slider label="Accelerations" value={s.p.accels} min={0} max={5} onChange={(accels) => upd({ accels })} accent={GREEN} hint={`${s.p.accPeak} bpm for ${s.p.accDur} s`} />
          </div>
          <Segmented label="Size of accelerations" value={s.p.accPeak >= 15 ? 'big' : 'small'} options={[{ v: 'big', l: '20 bpm for 25 s' }, { v: 'small', l: '11 bpm for 12 s' }]} onChange={(v) => upd(v === 'big' ? { accPeak: 20, accDur: 25 } : { accPeak: 11, accDur: 12 })} />
          <Segmented<Decel> label="Decelerations" value={s.p.decel} options={DECELS} onChange={(decel) => upd({ decel, dur: decel === 'prolonged' ? 240 : clamp(s.p.dur, 20, 65) })} />
          {s.p.decel !== 'none' && <div className="grid gap-3 sm:grid-cols-2">
            <Slider label="Depth" value={s.p.depth} min={5} max={90} step={5} unit=" bpm" onChange={(depth) => upd({ depth })} accent={RED} />
            {s.p.decel === 'variable' && <Slider label="Length" value={clamp(s.p.dur, 20, 115)} min={20} max={115} step={5} unit=" s" onChange={(dur) => upd({ dur })} accent={RED} />}
            {s.p.decel === 'prolonged' && <Slider label="Length" value={clamp(s.p.dur, 120, 390)} min={120} max={390} step={15} unit=" s" onChange={(dur) => upd({ dur })} accent={RED} />}
            {s.p.decel !== 'prolonged' && <Slider label="Share of contractions" value={s.p.share} min={0} max={100} step={5} unit="%" onChange={(share) => upd({ share })} accent={RED} hint="50% or more in 20 minutes is recurrent" />}
          </div>}
          <Toggle label="Sinusoidal pattern" on={s.p.sinus} onChange={(sinus) => upd({ sinus })} />
          <Slider label="Gestation" value={s.ga} min={26} max={41} unit=" weeks" onChange={(ga) => setS({ ...s, ga })} hint={s.ga < 32 ? 'Accelerations: 10 by 10' : 'Accelerations: 15 by 15'} />
          <Segmented<Effect> label="Acting on the fetus" value={s.fx} options={[{ v: 'none', l: 'Nothing' }, { v: 'magnesium', l: 'Magnesium' }, { v: 'opioid', l: 'Opioid' }, { v: 'betamethasone', l: 'Steroid' }, { v: 'fever', l: 'Fever' }, { v: 'terbutaline', l: 'Terbutaline' }, { v: 'sleep', l: 'Sleep' }]} onChange={(fx) => setS({ ...s, fx })} />
          <p className="text-sm text-muted-foreground">{EFFECTS[s.fx]}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={catTone(read.cat)} title={`Category ${ROMAN[read.cat]}: ${read.cat === 1 ? 'normal' : read.cat === 2 ? 'indeterminate' : 'abnormal'}`}>{read.why.map((w) => <p key={w}>{w}</p>)}</Verdict>
          <div className="rounded-xl border p-3">{read.rows.map((r) => <Row key={r.k} k={r.k}><span className="mr-1 font-bold" style={{ color: r.ok ? GREEN : r.k === 'Accelerations' ? 'hsl(215 15% 50%)' : AMBER }}>{r.ok ? 'in range' : r.k === 'Accelerations' ? 'optional' : 'outside'}</span>{r.v}</Row>)}</div>
          <div className="rounded-xl border p-3 text-sm"><div className="font-semibold">What to do, cause first</div><ol className="mt-1 list-decimal space-y-1 pl-5">{tips.map((t) => <li key={t}>{t}</li>)}</ol></div>
          <div className="rounded-xl border p-3 text-xs text-muted-foreground">Category III needs one of: sinusoidal; or absent variability plus recurrent late, recurrent variable or bradycardia. Category I needs all of: baseline 110 to 160, moderate variability, no late, variable or prolonged deceleration. The strip stands for a 20-minute window.</div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. fhr-quiz ───────────── */

interface Ans { ctx: string; base: string; vari: string; acc: string; dec: string; cat: string }
const EMPTY: Ans = { ctx: '', base: '', vari: '', acc: '', dec: '', cat: '' };
const ASK: { k: keyof Ans; l: string; o: { v: string; l: string }[] }[] = [
  { k: 'ctx', l: 'Contractions', o: [{ v: 'ok', l: '5 or fewer in 10 min' }, { v: 'tachy', l: 'Tachysystole' }] }, { k: 'base', l: 'Baseline', o: [{ v: 'bradycardia', l: 'Below 110' }, { v: 'normal', l: '110 to 160' }, { v: 'tachycardia', l: 'Above 160' }] },
  { k: 'vari', l: 'Variability', o: [{ v: 'absent', l: 'Absent' }, { v: 'minimal', l: 'Minimal' }, { v: 'moderate', l: 'Moderate' }, { v: 'marked', l: 'Marked' }, { v: 'sinus', l: 'Sinusoidal' }] }, { k: 'acc', l: 'Accelerations', o: [{ v: 'yes', l: 'Present' }, { v: 'no', l: 'None' }] },
  { k: 'dec', l: 'Decelerations', o: DECELS }, { k: 'cat', l: 'Category', o: [{ v: '1', l: 'I' }, { v: '2', l: 'II' }, { v: '3', l: 'III' }] },
];
function FhrQuiz() {
  const [seed, setSeed] = useState(4); const [a, setA] = useState<Ans>(EMPTY); const [shown, setShown] = useState(false); const [score, setScore] = useState({ n: 0, full: 0, pts: 0 });
  const q = useMemo(() => quizStrip(seed), [seed]); const s = useMemo(() => strip(q.p), [q]); const acc = s.events.filter((e) => e.kind === 'accel').length;
  const read = nichd({ ...q.p, accels: acc }, q.ga);
  const truth: Ans = { ctx: q.p.ctx > 5 ? 'tachy' : 'ok', base: baseClass(q.p.baseline), vari: q.p.sinus ? 'sinus' : varClass(q.p.amp), acc: acc ? 'yes' : 'no', dec: q.p.decel, cat: String(read.cat) };
  const hits = ASK.filter((x) => a[x.k] === truth[x.k]).length; const ready = ASK.every((x) => a[x.k]);
  return (
    <Frame id="fhr-quiz" title="Endless strips" sub="Describe all five elements and name the category. Then the answer is drawn on the paper." src={['fe-nichd08', 'fe-aafp20']}>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span>{`Strip ${seed - 3}, ${q.ga} weeks, 10 minutes`}</span><span className="text-muted-foreground">{score.n ? `${score.pts} of ${score.n * 6} elements right, ${score.full} perfect` : 'No strips scored yet'}</span></div>
      <Paper s={s} marks={shown} label={`Practice tracing number ${seed - 3}`} />
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {ASK.map((x) => (
          <div key={x.k}><div className="mb-1 text-sm font-medium">{x.l}</div><div className="flex flex-wrap gap-1.5" role="group" aria-label={x.l}>{x.o.map((o) => <button key={o.v} type="button" aria-pressed={a[x.k] === o.v} disabled={shown} onClick={() => setA({ ...a, [x.k]: o.v })} className={cn('rounded-lg border px-2.5 py-1.5 text-sm transition', a[x.k] === o.v ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted', shown && truth[x.k] === o.v && 'border-emerald-500 bg-emerald-500/15', shown && a[x.k] === o.v && truth[x.k] !== o.v && 'border-rose-500 bg-rose-500/15')}>{o.l}</button>)}</div></div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={!ready || shown} onClick={() => { setShown(true); setScore({ n: score.n + 1, full: score.full + (hits === 6 ? 1 : 0), pts: score.pts + hits }); }}>Check</Button>
        <Button variant="outline" onClick={() => { setSeed(seed + 1); setA(EMPTY); setShown(false); }}>{shown ? 'Next strip' : 'Skip'}</Button>
      </div>
      {shown && <div className="mt-3"><Verdict tone={hits === 6 ? 'ok' : hits >= 4 ? 'info' : 'warn'} title={`${hits} of 6. Category ${ROMAN[read.cat]}`}>
        <p>{read.rows.map((r) => `${r.k}: ${r.v}`).join('. ')}.</p><p className="mt-1">{read.why.join(' ')}</p>
        {a.dec !== truth.dec && q.p.decel !== 'none' && <p className="mt-1"><b>Deceleration check:</b> {q.p.decel === 'variable' ? 'the fall takes about 10 seconds, so it is abrupt: variable.' : q.p.decel === 'prolonged' ? 'it lasts over 2 minutes.' : q.p.decel === 'early' ? 'gradual, with the low point on the purple contraction peak.' : 'gradual, with the low point after the purple contraction peak.'}</p>}
        <p className="mt-1"><b>First step:</b> {treat(q.p, read.cat)[0]}</p>
      </Verdict></div>}
    </Frame>
  );
}

/* ───────────── 10. decel-mechanism ───────────── */

const MECH: Record<Squeeze, { t: string; type: string; steps: string[]; fix: string }> = {
  cord: { t: 'Cord', type: 'Variable', steps: ['The contraction traps the cord. Both arteries close and arterial pressure jumps.', 'No oxygen returns through the vein. Chemoreceptors in the neck fire within seconds.', 'The vagus slows the heart at once: an abrupt fall.', 'The cord opens and the rate springs back.'], fix: 'Turn her, look for a prolapsed cord, amnioinfusion.' },
  placenta: { t: 'Placenta', type: 'Late', steps: ['The contraction squeezes the uterine arteries. Flow velocity falls by up to 73%.', 'A healthy placenta has a store of oxygenated blood between the villi. This one does not.', 'Oxygen drifts down and reaches its low after the contraction peak. The reflex follows with the same lag.', 'The rate recovers only as the store refills. If the pause is short, it does not refill.'], fix: 'Fewer contractions, side position, fluid, blood pressure.' },
  head: { t: 'Head', type: 'Early', steps: ['The pelvis presses the head at the height of the contraction.', 'The rate dips and recovers with the contraction, like its mirror image.', 'Oxygen barely changes and variability stays.', 'In experiments head pressure alone causes this inconsistently, so a mild reflex from reduced flow probably contributes.'], fix: 'No treatment. Check progress.' },
};
function DecelMechanism() {
  const [k, setK] = useState<Squeeze>('placenta'); const [f, setF] = useState(75); const [t, setT] = useState(0); const [run, setRun] = useState(() => !still());
  useTicker(run, (dt) => setT((x) => (x + dt * 16) % 150));
  const now = squeezeAt(k, f, t); const m = MECH[k]; const c = now.ctx; const pinch = k === 'cord' ? (now.map - 45) / 16 : 0; const stage = t < 40 ? 0 : t < 62 ? 1 : t < 95 ? 2 : 3;
  const rows: { l: string; y: [number, number]; g: (x: number) => number; c: string; u: string }[] = [
    { l: 'Contraction', y: [0, 1], g: (x) => squeezeAt(k, f, x).ctx, c: PURPLE, u: '' }, { l: 'Arterial pressure', y: [40, 64], g: (x) => squeezeAt(k, f, x).map, c: AMBER, u: 'mmHg' },
    { l: 'Oxygen', y: [8, 28], g: (x) => squeezeAt(k, f, x).po2, c: BLUE, u: 'mmHg' }, { l: 'Heart rate', y: [60, 160], g: (x) => squeezeAt(k, f, x).fhr, c: RED, u: 'bpm' },
  ];
  return (
    <Frame id="decel-mechanism" title="Squeeze it and see: how decelerations arise" sub="Choose what the contraction compresses and follow pressure, oxygen and rate. Values are schematic; the order of events is the point." src={['fe-lear16', 'fe-nichd08']}>
      <Segmented<Squeeze> value={k} label="Compress the" options={[{ v: 'head', l: 'Head' }, { v: 'cord', l: 'Cord' }, { v: 'placenta', l: 'Placenta' }]} onChange={(v) => { setK(v); setT(0); }} />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <svg viewBox="0 0 360 290" className="h-auto w-full" role="img" aria-label={`Uterus during a contraction compressing the ${k}: heart rate ${Math.round(now.fhr)}`}>
          <g transform={`translate(180 140) scale(${1 - 0.05 * c} ${1 - 0.03 * c}) translate(-180 -140)`}>
            <path d="M180 12 C300 12 340 108 312 188 C292 242 240 268 214 280 L146 280 C120 268 68 242 48 188 C20 108 60 12 180 12 Z" fill={WALL} fillOpacity={0.35 + 0.35 * c} stroke="currentColor" strokeOpacity={0.4} />
            <path d="M180 34 C276 34 312 112 288 180 C270 226 226 250 206 262 L154 262 C134 250 90 226 72 180 C48 112 84 34 180 34 Z" fill={FLUID} fillOpacity={0.18} />
            <path d="M96 78 C124 40 196 24 254 60 C246 88 214 76 184 74 C150 72 118 78 96 78 Z" fill={PLAC} fillOpacity={k === 'placenta' ? 0.85 - 0.5 * c * (f / 100) : 0.8} stroke="currentColor" strokeOpacity={0.35} />
            {[118, 146, 174, 202, 230].map((x) => <path key={x} d={`M${x} ${26 + Math.abs(x - 174) * 0.13} v22`} stroke={RED} strokeWidth={Math.max(0.6, 4.5 * (1 - 0.73 * c))} strokeOpacity={0.8} />)}
            <g fill={SKIN} stroke="currentColor" strokeOpacity={0.35}><path d="M148 206 C118 160 130 108 178 104 C226 108 236 162 212 206 Z" /><ellipse cx={180} cy={224} rx={33 * (k === 'head' ? 1 - 0.09 * c * (f / 100) : 1)} ry={33} /></g>
            <path d="M190 78 C236 92 262 116 250 144 C240 164 212 152 196 160" fill="none" stroke="hsl(215 40% 62%)" strokeWidth={9} strokeLinecap="round" /><path d="M190 78 C236 92 262 116 250 144 C240 164 212 152 196 160" fill="none" stroke={RED} strokeWidth={2.2} strokeDasharray="6 5" strokeOpacity={1 - 0.9 * pinch} />
            {k === 'cord' && <g fill={PURPLE}><path d={`M${280 - 12 * pinch} 128 l-14 -7 v14 z`} /><path d={`M${222 + 12 * pinch} 128 l14 -7 v14 z`} /></g>}
            {k === 'head' && <g fill={PURPLE} fillOpacity={0.35 + 0.65 * c}><path d={`M${134 + 6 * c} 226 l-14 -8 v16 z`} /><path d={`M${226 - 6 * c} 226 l14 -8 v16 z`} /></g>}
            <path d="M178 146 c-9 -11 -23 0 0 17 c23 -17 9 -28 0 -17 z" fill={RED} />
          </g>
          <text x={180} y={186} fontSize={15} fontWeight={700} textAnchor="middle" fill="currentColor">{Math.round(now.fhr)}</text><text x={14} y={20} fontSize={11} fill="currentColor">{c > 0.08 ? 'contracting' : 'resting'}</text>
        </svg>
        <div className="min-w-0">
          <svg viewBox="0 0 360 292" className="h-auto w-full" role="img" aria-label="Contraction, arterial pressure, oxygen and heart rate against time">
            {rows.map((r, i) => { const top = 8 + i * 70; const X = (x: number) => 8 + (x / 150) * 344; const Y = (v: number) => top + 54 - ((v - r.y[0]) / (r.y[1] - r.y[0])) * 42; const pts = Array.from({ length: 76 }, (_, j) => [j * 2, r.g(j * 2)] as [number, number]); const v = r.g(t); return (
              <g key={r.l}><rect x={8} y={top} width={344} height={60} rx={6} fill="currentColor" fillOpacity={0.05} /><path d={pathOf(pts, X, Y)} fill="none" stroke={r.c} strokeWidth={2} strokeOpacity={0.35} /><path d={pathOf(pts.filter(([x]) => x <= t), X, Y)} fill="none" stroke={r.c} strokeWidth={2.6} /><circle cx={X(t)} cy={Y(v)} r={4} fill={r.c} /><text x={14} y={top + 12} fontSize={11} fontWeight={600} fill="currentColor">{r.l}</text><text x={346} y={top + 12} fontSize={11} textAnchor="end" fill="currentColor">{r.u ? `${Math.round(v)} ${r.u}` : ''}</text></g>); })}
            <line x1={8 + (60 / 150) * 344} x2={8 + (60 / 150) * 344} y1={6} y2={280} stroke={PURPLE} strokeDasharray="4 3" /><text x={8 + (60 / 150) * 344 + 4} y={289} fontSize={10} fill={PURPLE}>contraction peak</text>
          </svg>
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="space-y-3"><div className="flex items-center gap-2"><PlayButton on={run} set={setRun} /><div className="flex-1"><Slider label="Time" value={Math.round(t)} min={0} max={149} unit=" s" onChange={(v) => { setRun(false); setT(v); }} /></div></div><Slider label={k === 'placenta' ? 'Loss of placental reserve' : 'Force of compression'} value={f} min={0} max={100} unit="%" onChange={setF} accent={PURPLE} /></div>
        <Verdict tone={f < 15 ? 'ok' : k === 'head' ? 'ok' : 'warn'} title={f < 15 ? 'Too little pressure to matter: the rate holds' : `${m.type} deceleration`}><ol className="space-y-1">{m.steps.map((x, i) => <li key={x} className={cn(i === stage ? 'font-semibold' : 'opacity-70')}>{i + 1}. {x}</li>)}</ol><p className="mt-2"><b>Treat:</b> {m.fix}</p></Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 11. cat2-path ───────────── */

const C2 = [
  { l: 'Late decels, 5 cm', v: { variability: 'moderate' as const, share: 70, minutes: 35, stage: 'early' as const, progress: true, acute: false } }, { l: 'Variables, 8 cm, moving fast', v: { variability: 'moderate' as const, share: 80, minutes: 40, stage: 'active' as const, progress: true, acute: false } },
  { l: 'Flat strip, 20 minutes', v: { variability: 'minimal' as const, share: 10, minutes: 20, stage: 'active' as const, progress: true, acute: false } }, { l: 'Pushing for 95 minutes', v: { variability: 'moderate' as const, share: 90, minutes: 95, stage: 'second' as const, progress: true, acute: false } },
];
function Cat2Path() {
  const [s, setS] = useState<Parameters<typeof cat2>[0]>(C2[0].v); const r = cat2(s); const col = { emergency: RED, deliver: RED, team: AMBER, resuscitate: AMBER, watch: BLUE, reassess: GREEN }[r.phase]; const tone: Tone = r.phase === 'emergency' || r.phase === 'deliver' ? 'stop' : r.phase === 'team' || r.phase === 'resuscitate' ? 'warn' : r.phase === 'watch' ? 'info' : 'ok';
  const segs = Array.from({ length: 24 }, (_, i) => { const ph = cat2({ ...s, minutes: i * 5 }).phase; return { ph, c: { emergency: RED, deliver: RED, team: AMBER, resuscitate: 'hsl(48 90% 52%)', watch: BLUE, reassess: GREEN }[ph] }; });
  const x = (m: number) => 10 + (clamp(m, 0, 120) / 120) * 340; const lab = { emergency: 'treat the event', deliver: 'deliver', team: 'team ready', resuscitate: 'resuscitate', watch: 'continue, re-read', reassess: 'observe' };
  const marks2 = segs.map((g, i) => ({ ...g, i })).filter((g, i) => i === 0 || g.ph !== segs[i - 1].ph);
  return (
    <Frame id="cat2-path" title="Category II clock" sub="Set the tracing, the labor and the minutes it has lasted. The bar shows what comes next if nothing changes. Made for pregnancies beyond 34 weeks." src={['fe-iowatree', 'fe-shields18', 'fe-clark13', 'fe-skupski02']}>
      <Presets items={C2} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Segmented label="Variability" value={s.variability} options={[{ v: 'moderate', l: 'Moderate or marked' }, { v: 'minimal', l: 'Minimal or absent' }]} onChange={(variability) => setS({ ...s, variability })} />
          <Slider label="Contractions with a significant deceleration" value={s.share} min={0} max={100} step={5} unit="%" onChange={(share) => setS({ ...s, share })} accent={RED} hint="Significant: any late one, or a variable over 60 s that goes below 60 bpm or falls more than 60" />
          <Segmented label="Labor" value={s.stage} options={[{ v: 'early', l: 'Below 6 cm' }, { v: 'active', l: '6 cm or more' }, { v: 'second', l: 'Second stage' }]} onChange={(stage) => setS({ ...s, stage })} />
          <Slider label="Minutes this pattern has lasted" value={s.minutes} min={0} max={115} step={5} unit=" min" onChange={(minutes) => setS({ ...s, minutes })} accent={col} />
          <Toggle label="Progress is normal" hint="Over 1 cm an hour from 6 cm, or steady descent when pushing" on={s.progress} onChange={(progress) => setS({ ...s, progress })} />
          <Toggle label="Acute event" hint="Prolapsed cord, suspected rupture or abruption, prolonged deceleration" on={s.acute} onChange={(acute) => setS({ ...s, acute })} />
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 86" className="h-auto w-full" role="img" aria-label={`Timeline: at ${s.minutes} minutes, ${lab[r.phase]}`}>
            {segs.map((g, i) => <rect key={i} x={x(i * 5)} y={24} width={14.3} height={20} fill={g.c} fillOpacity={0.85} />)}
            {marks2.map((g, j) => <text key={g.i} x={Math.min(x(g.i * 5), 262)} y={j % 2 ? 73 : 59} fontSize={11} fill="currentColor">{lab[g.ph]}</text>)}
            <path d={`M${x(s.minutes)} 22 l-6 -9 h12 z`} fill="currentColor" /><text x={clamp(x(s.minutes) + 10, 14, 300)} y={14} fontSize={11} fontWeight={700} fill="currentColor">{s.minutes} min</text>
            {[0, 30, 60, 90, 120].map((m) => <text key={m} x={x(m)} y={85} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{m}</text>)}
          </svg>
          <Verdict tone={tone} title={r.title}>{r.text}</Verdict>
          <div className="rounded-xl border p-3 text-sm"><Row k="Right now">{r.phase === 'reassess' || r.phase === 'watch' ? 'Re-read every 15 minutes with someone else.' : r.phase === 'resuscitate' ? 'Position, 500 to 1,000 mL Ringer, oxytocin down, pressure, vaginal exam.' : 'Call obstetrics, anesthesia and the newborn team.'}</Row><Row k="Scalp test">{s.variability === 'minimal' ? 'Do it now. An acceleration has a likelihood ratio of 0.06 for acidemia and buys time.' : 'Not needed while variability is moderate.'}</Row><Row k="Results">In six hospitals this approach cut 5-minute Apgar scores below 7 by 24.6% and primary cesarean from 19.8% to 18.3%.</Row></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 12. cord-gas ───────────── */

const CG = [{ l: 'Healthy', v: [7.26, 52, 7.34, 41] }, { l: 'Cord squeezed', v: [7.08, 82, 7.3, 44] }, { l: 'Long asphyxia', v: [6.92, 62, 6.98, 54] }, { l: 'Cord prolapse', v: [6.86, 92, 7.19, 50] }, { l: 'Both from the vein', v: [7.33, 42, 7.34, 41] }];
/** pH on the line of one base deficit at a given pCO2. */
const phAt = (co2: number, bd: number) => { let lo = 6.3, hi = 7.8; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (baseDeficit(m, co2) > bd) lo = m; else hi = m; } return (lo + hi) / 2; };
function CordGas() {
  const [v, setV] = useState<number[]>(CG[3].v); const [ap, ac, vp, vc] = v; const g = cordGas(ap, ac, vp, vc); const set = (i: number, x: number) => setV(v.map((y, j) => (j === i ? x : y)));
  const type = { none: 'No significant acidemia', respiratory: 'Respiratory acidosis', metabolic: 'Metabolic acidosis', mixed: 'Mixed acidosis' }[g.type]; const tone: Tone = g.type === 'none' ? 'ok' : g.type === 'respiratory' && ap >= 7 ? 'info' : 'stop';
  return (
    <Frame id="cord-gas" title="Cord gas interpreter" sub="Two samples in. Are they a pair, what kind of acidosis, and what does the newborn need?" src={['fe-armstrong07', 'fe-gasc', 'fe-vesoulis17', 'fe-ross21', 'fe-cool25']}>
      <Presets items={CG} onPick={(x) => setV([...x])} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Plot w={360} h={262} x={[20, 120]} y={[6.6, 7.5]} xLabel="pCO2, mmHg" yLabel="pH" xTicks={[20, 40, 60, 80, 100, 120]} yTicks={[6.6, 6.8, 7, 7.2, 7.4]} title="Artery and vein on a map of pH against carbon dioxide">
            {(sx, sy) => (
              <g>
                <rect x={sx(20)} y={sy(7)} width={sx(120) - sx(20)} height={sy(6.6) - sy(7)} fill={RED} fillOpacity={0.1} />
                {[0, 12, 16].map((bd) => { const pts = Array.from({ length: 51 }, (_, i) => [20 + i * 2, phAt(20 + i * 2, bd)] as [number, number]).filter(([, y]) => y >= 6.6 && y <= 7.5); return <g key={bd}><path d={pathOf(pts, sx, sy)} fill="none" stroke={bd === 12 ? RED : bd === 16 ? 'hsl(330 60% 45%)' : GREEN} strokeWidth={bd === 12 ? 2 : 1.3} strokeDasharray={bd === 12 ? undefined : '4 3'} />{pts.length > 0 && <text x={sx(pts[pts.length - 1][0]) - 2} y={sy(pts[pts.length - 1][1]) - 4} fontSize={10} textAnchor="end" fill="currentColor">{`BD ${bd}`}</text>}</g>; })}
                <line x1={sx(ac)} y1={sy(ap)} x2={sx(vc)} y2={sy(vp)} stroke="currentColor" strokeDasharray="3 3" strokeOpacity={0.6} />
                <circle cx={sx(vc)} cy={sy(vp)} r={7} fill={RED} stroke="white" /><text x={sx(vc)} y={sy(vp) + 3.5} fontSize={9} fontWeight={700} textAnchor="middle" fill="white">V</text><circle cx={sx(ac)} cy={sy(ap)} r={7} fill={BLUE} stroke="white" /><text x={sx(ac)} y={sy(ap) + 3.5} fontSize={9} fontWeight={700} textAnchor="middle" fill="white">A</text>
              </g>
            )}
          </Plot>
          <p className="text-xs text-muted-foreground">Below the red line the acid is metabolic (base deficit 12 or more). Moving right along a line is carbon dioxide alone. The artery is drawn blue because its blood is oxygen-poor.</p>
        </div>
        <div className="space-y-2">
          <Slider label="Artery pH" value={ap} min={6.65} max={7.45} step={0.01} onChange={(x) => set(0, round(x, 2))} accent={BLUE} /><Slider label="Artery pCO2" value={ac} min={25} max={118} unit=" mmHg" onChange={(x) => set(1, x)} accent={BLUE} />
          <Slider label="Vein pH" value={vp} min={6.65} max={7.48} step={0.01} onChange={(x) => set(2, round(x, 2))} accent={RED} /><Slider label="Vein pCO2" value={vc} min={22} max={110} unit=" mmHg" onChange={(x) => set(3, x)} accent={RED} />
          <div className="grid grid-cols-3 gap-2"><Stat label="Artery base deficit" value={round(g.bd, 1).toFixed(1)} tone={g.bd >= 12 ? RED : GREEN} /><Stat label="Vein base deficit" value={round(g.vbd, 1).toFixed(1)} /><Stat label="pH gap" value={round(g.gap, 2).toFixed(2)} tone={g.same || g.swapped ? RED : undefined} /></div>
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Verdict tone={g.swapped || g.same ? 'warn' : tone} title={g.swapped ? 'Labels look swapped' : g.same ? 'One vessel sampled twice, probably the vein' : type}>
          {g.swapped ? 'The vein should have the higher pH and the lower carbon dioxide. Check the labels before you interpret.' : g.same ? 'A true pair differs by at least 0.02 in pH and 4 mmHg in pCO2. The artery may be much worse than this: take a gas from the baby.' : g.type === 'none' ? 'Arterial pH is 7.20 or more. Mean values at birth are 7.24 to 7.27.' : g.type === 'respiratory' ? 'Carbon dioxide was trapped for minutes. It clears once the baby breathes, and harm is rare with a pH above 7.0.' : g.type === 'metabolic' ? 'Lactic acid from long oxygen lack. It takes hours to clear.' : 'Trapped carbon dioxide on top of lactic acid: a long or complete interruption.'}
          {!g.swapped && !g.same && g.type !== 'none' && <p className="mt-1">{g.gap > 0.15 ? `The pH gap of ${g.gap.toFixed(2)} is wide: think cord occlusion.` : 'The gap is narrow: think placental failure or abruption.'}</p>}
        </Verdict>
        <div className="rounded-xl border p-3 text-sm"><Row k="Encephalopathy">{g.hie} at this arterial pH</Row><Row k="Acute event">{g.event ? 'pH below 7.0 or base deficit 12 or more: compatible with an acute intrapartum event.' : 'Not in the range tied to intrapartum brain injury.'}</Row><Row k="Cooling gas">{g.coolGas ? 'Meets the gas criterion (pH 7.0 or less, or base deficit 16 or more). At 35 weeks or more, examine now and hourly: seizures or a moderate or severe exam starts cooling before 6 hours.' : 'Gas criterion not met. A 10-minute Apgar below 5 or 10 minutes of ventilation after an acute event can also qualify.'}</Row><Row k="Formula">Base deficit = −0.9149 × (0.23 × pCO2 in kPa × 10^(pH − 6.1) − 24.1 + 16.21 × (pH − 7.4)). 1 kPa = 7.5 mmHg.</Row></div>
      </div>
    </Frame>
  );
}

/* ───────────── 13. twin-splitter ───────────── */

const TW: Record<TwinType, { n: string; s: string; membrane: string; scan: string; birth: string; risks: string[] }> = {
  dc: { n: 'Dichorionic diamniotic (DCDA)', s: 'Two placentas, two sacs', membrane: 'Lambda sign: a wedge of placenta runs into a thick membrane.', scan: 'Anatomy at 20 weeks, growth every 4 weeks.', birth: '38 weeks (ISUOG: 37)', risks: ['Preterm birth', 'Preeclampsia', 'Growth restriction or discordance', 'Co-twin death after a single loss: 3%'] },
  mcda: { n: 'Monochorionic diamniotic (MCDA)', s: 'One placenta, two sacs', membrane: 'T sign: a thin membrane meets the placenta at a right angle.', scan: 'Every 2 weeks from 16 weeks: pockets, bladders, umbilical and middle cerebral flow.', birth: '34+0 to 37+6 (ISUOG: 36)', risks: ['Transfusion syndrome in 10 to 15%', 'Anemia-polycythemia in up to 5%', 'Selective growth restriction', 'Co-twin death after a single loss: 15%, impairment 26%', 'Everything on the dichorionic list'] },
  mcma: { n: 'Monochorionic monoamniotic (MCMA)', s: 'One placenta, one sac', membrane: 'No membrane. Cords entangle in almost every pair.', scan: 'As MCDA, plus close heart rate surveillance once viable.', birth: 'Cesarean at 32 to 34 weeks', risks: ['Cord entanglement', 'Overall loss 10 to 15% in recent series', 'Transfusion problems of a shared placenta', 'More malformations'] },
  conjoined: { n: 'Conjoined', s: 'One placenta, one sac, fused bodies', membrane: 'No membrane. The bodies keep a fixed position and the skin line is continuous.', scan: 'Fetal center: map the shared organs.', birth: 'Planned cesarean at a surgical center', risks: ['About 1% of monochorionic pairs', 'Around a quarter of continuing pregnancies survive to discharge', 'Shared heart or brain decides what surgery can do'] },
};
function Pair({ type }: { type: TwinType }) {
  const baby = (x: number, y: number, r: number, c = SKIN) => <g transform={`translate(${x} ${y}) rotate(${r})`} fill={c} stroke="currentColor" strokeOpacity={0.35}><ellipse cx={0} cy={20} rx={15} ry={23} /><circle cx={0} cy={-13} r={14} /></g>;
  const joined = type === 'conjoined';
  return (
    <svg viewBox="0 0 360 270" className="h-auto w-full" role="img" aria-label={`Uterus with ${TW[type].n} twins: ${TW[type].s}`}>
      <path d="M180 10 C300 10 346 88 324 164 C308 222 236 248 200 254 L160 254 C124 248 52 222 36 164 C14 88 60 10 180 10 Z" fill={WALL} fillOpacity={0.4} stroke="currentColor" strokeOpacity={0.4} />
      {type === 'dc' ? (
        <g>
          <path d="M178 40 C100 36 50 78 52 136 C56 196 116 232 176 234 Z" fill={FLUID} fillOpacity={0.22} stroke="hsl(265 50% 55%)" strokeWidth={4} /><path d="M184 40 C262 36 310 78 308 136 C304 196 246 232 186 234 Z" fill={FLUID} fillOpacity={0.22} stroke="hsl(265 50% 55%)" strokeWidth={4} />
          <path d="M66 96 C84 52 128 34 176 38 L181 92 L172 66 C132 56 102 68 82 106 Z" fill={PLAC} /><path d="M294 96 C276 52 232 34 184 38 L181 92 L190 66 C228 56 258 68 278 106 Z" fill="hsl(318 42% 52%)" />
          <path d="M112 62 C100 96 118 106 122 128" stroke="hsl(215 45% 60%)" strokeWidth={5} fill="none" /><path d="M248 62 C260 96 242 106 238 128" stroke="hsl(215 45% 60%)" strokeWidth={5} fill="none" />{baby(118, 160, 14)}{baby(242, 160, -14)}
        </g>
      ) : (
        <g>
          <path d="M180 38 C274 36 312 86 306 140 C300 198 232 234 180 234 C128 234 60 198 54 140 C48 86 86 36 180 38 Z" fill={FLUID} fillOpacity={0.22} stroke="hsl(265 50% 55%)" strokeWidth={4} />
          <path d="M82 92 C112 46 146 38 180 38 C214 38 248 46 278 92 C246 74 214 68 180 68 C146 68 114 74 82 92 Z" fill={PLAC} />
          {type === 'mcda' && <path d="M180 68 V234" stroke="currentColor" strokeWidth={1.6} />}
          {type !== 'conjoined' && <path d="M126 60 C148 52 160 64 180 56 C200 48 214 64 236 60" stroke={RED} strokeWidth={2} fill="none" strokeDasharray="5 3" />}
          {type === 'mcda' && <><path d="M128 66 C116 96 126 108 124 128" stroke="hsl(215 45% 60%)" strokeWidth={5} fill="none" /><path d="M232 66 C244 96 234 108 236 128" stroke="hsl(215 45% 60%)" strokeWidth={5} fill="none" />{baby(120, 160, 14)}{baby(240, 160, -14)}</>}
          {type === 'mcma' && <><path d="M158 66 C150 92 214 98 206 118 C198 134 148 118 132 140" stroke="hsl(215 45% 60%)" strokeWidth={5} fill="none" /><path d="M202 66 C214 90 146 98 154 118 C162 136 212 120 228 140" stroke="hsl(195 55% 45%)" strokeWidth={5} fill="none" />{baby(118, 168, 18)}{baby(242, 168, -18)}</>}
          {joined && <><path d="M180 66 C168 92 190 104 180 134" stroke="hsl(215 45% 60%)" strokeWidth={6} fill="none" />{baby(158, 158, 10)}{baby(202, 158, -10)}<ellipse cx={180} cy={174} rx={18} ry={16} fill={SKIN} /></>}
        </g>
      )}
      <text x={180} y={24} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{TW[type].s}</text>
    </svg>
  );
}
function Sign({ type }: { type: TwinType }) {
  return (
    <svg viewBox="0 0 360 150" className="h-auto w-full rounded-xl" role="img" aria-label={TW[type].membrane}>
      <rect width={360} height={150} fill="hsl(220 18% 6%)" /><path d="M0 0 H360 V38 Q180 60 0 38 Z" fill="hsl(220 5% 46%)" />
      {type === 'dc' && <path d="M148 46 Q174 52 180 104 Q186 52 212 46 Z" fill="hsl(220 5% 50%)" />}
      {(type === 'dc' || type === 'mcda') && <path d={type === 'dc' ? 'M180 92 V150' : 'M180 49 V150'} stroke="hsl(0 0% 88%)" strokeWidth={type === 'dc' ? 4 : 1.5} />}
      {type === 'mcma' && <g fill="none" strokeWidth={5}><path d="M110 60 C160 70 170 130 230 120" stroke="hsl(0 0% 62%)" /><path d="M120 126 C170 130 180 66 240 66" stroke="hsl(0 0% 78%)" /><path d="M110 60 C160 70 170 130 230 120" stroke={RED} strokeWidth={1.5} /><path d="M120 126 C170 130 180 66 240 66" stroke={BLUE} strokeWidth={1.5} /></g>}
      {type === 'conjoined' && <g fill="hsl(220 5% 40%)" stroke="hsl(0 0% 82%)" strokeWidth={2}><path d="M108 112 C108 84 140 84 158 90 C172 94 190 94 204 90 C222 84 254 84 254 112 C254 138 222 138 204 132 C190 128 172 128 158 132 C140 138 108 138 108 112 Z" /></g>}
      <text x={10} y={142} fontSize={11} fill="hsl(55 95% 65%)">{type === 'dc' ? 'lambda' : type === 'mcda' ? 'T sign' : type === 'mcma' ? 'two cords, one mass' : 'one skin line'}</text><text x={350} y={20} fontSize={10} textAnchor="end" fill="white">placenta</text>
    </svg>
  );
}
function EmbryoStrip({ day, two }: { day: number; two: boolean }) {
  const x = (d: number) => 24 + (d / 14) * 312; const zones: [number, number, string, string][] = [[0, 3.5, 'DCDA', BLUE], [3.5, 8.5, 'MCDA', GREEN], [8.5, 12.5, 'MCMA', AMBER], [12.5, 14, '', RED]];
  return (
    <svg viewBox="0 0 360 92" className="h-auto w-full" role="img" aria-label={two ? 'Two eggs, no division needed' : `Embryo dividing on day ${day}`}>
      {zones.map(([a, b, l, c]) => <g key={c} opacity={two ? 0.25 : 1}><rect x={x(a)} y={56} width={x(b) - x(a)} height={13} fill={c} fillOpacity={0.75} /><text x={(x(a) + x(b)) / 2} y={66} fontSize={9} fontWeight={700} textAnchor="middle" fill="white">{l}</text></g>)}
      {[0, 3, 5, 8, 12, 14].map((d) => <text key={d} x={x(d)} y={83} fontSize={9} textAnchor="middle" fill="currentColor">{d}</text>)}
      <g transform="translate(40 26)" stroke="currentColor" strokeOpacity={0.6}><circle r={14} fill={SKIN} fillOpacity={0.5} /><path d="M0 -14 V14 M-14 0 H14" /></g><text x={60} y={14} fontSize={9} fill="currentColor">cells</text>
      <g transform="translate(140 26)" stroke="currentColor" strokeOpacity={0.6}><circle r={17} fill="none" strokeWidth={3} /><circle cx={-7} cy={-7} r={6} fill={SKIN} /></g><text x={161} y={14} fontSize={9} fill="currentColor">blastocyst</text>
      <g transform="translate(262 26)" stroke="currentColor" strokeOpacity={0.6}><ellipse rx={23} ry={16} fill="none" strokeWidth={3} /><ellipse cy={-3} rx={13} ry={5} fill={FLUID} fillOpacity={0.4} /><ellipse cy={4} rx={13} ry={3} fill={SKIN} /></g><text x={290} y={14} fontSize={9} fill="currentColor">disc, amnion</text>
      {!two && <path d={`M${x(day)} 55 l-6 -9 h12 z`} fill="currentColor" />}
    </svg>
  );
}
function TwinSplitter() {
  const [day, setDay] = useState(6); const [two, setTwo] = useState(false); const type: TwinType = two ? 'dc' : twinByDay(day); const t = TW[type];
  return (
    <Frame id="twin-splitter" title="The day of division" sub="Slide the day one embryo splits. Sacs, placenta, cords and the ultrasound sign change with it." src={['fe-split18', 'fe-dirican21', 'fe-isuog25', 'fe-smfm72', 'fe-akron26']}>
      <Presets items={[{ l: 'Day 2', v: 2 }, { l: 'Day 6', v: 6 }, { l: 'Day 10', v: 10 }, { l: 'Day 13', v: 13 }]} onPick={(d) => { setTwo(false); setDay(d); }} />
      <EmbryoStrip day={day} two={two} />
      <div className="mt-2 grid gap-3 sm:grid-cols-2"><Slider label="Day of division" value={day} min={0} max={14} onChange={(d) => { setTwo(false); setDay(d); }} accent={PURPLE} /><Toggle label="Two eggs instead (dizygotic)" on={two} onChange={setTwo} hint="Each builds its own placenta and sac" /></div>
      <div className="mt-3 grid gap-4 lg:grid-cols-2"><Pair type={type} /><div className="min-w-0 space-y-2"><Sign type={type} /><p className="text-sm">{t.membrane}</p></div></div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Verdict tone={type === 'dc' ? 'ok' : type === 'mcda' ? 'warn' : 'stop'} title={t.n}><p><b>Scans:</b> {t.scan}</p><p className="mt-1"><b>Birth:</b> {t.birth}</p></Verdict>
        <div className="rounded-xl border p-3 text-sm"><div className="font-semibold">What can go wrong now</div><ul className="mt-1 list-disc space-y-0.5 pl-5">{t.risks.map((r) => <li key={r}>{r}</li>)}</ul></div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{two ? 'Two eggs look the same on ultrasound as an early split. Same-sex dichorionic twins may be identical: only DNA tells.' : 'This is the classic model. Splitting has never been observed in IVF embryos, and dichorionic pairs after one blastocyst transfer do not fit it.'}</p>
    </Frame>
  );
}

/* ───────────── 14. ttts-stager ───────────── */

const TT = { donor: 1.4, recipient: 9.5, bladder: false, doppler: false, hydrops: false, demise: false, ga: 20, dm: 1.1, rm: 1.0 };
const TT_PRESETS = [
  { l: 'Stage I', v: { ...TT, bladder: true } }, { l: 'Stage II', v: TT }, { l: 'Stage III', v: { ...TT, doppler: true, recipient: 11 } }, { l: 'Only a size gap', v: { ...TT, donor: 3.2, recipient: 5.6, bladder: true } }, { l: 'Anemia, equal fluid', v: { ...TT, donor: 4.2, recipient: 5, bladder: true, ga: 27, dm: 1.72, rm: 0.74 } },
];
function TttsStager() {
  const [s, setS] = useState(TT_PRESETS[1].v); const q = quintero(s); const tp = taps(s.dm, s.rm); const eu = s.ga > 20 ? s.recipient >= 10 : s.recipient >= 8; const laser = s.ga >= 16 && s.ga <= 26;
  const w = clamp((s.donor / Math.max(0.5, s.donor + s.recipient)) * 300, 58, 240); const mid = 30 + w;
  const plan: { tone: Tone; t: string; b: string } = q === 0 ? (tp.smfm ? { tone: 'warn', t: `Not TTTS: anemia-polycythemia sequence${tp.stage2 ? ', stage II' : ''}`, b: `${tp.isuog ? 'Both SMFM and ISUOG limits are met.' : 'SMFM limits are met, the stricter ISUOG limits are not: repeat within days.'} Fluid is not in the diagnosis. Call the fetal center before 32 weeks; options are watching, transfusion, laser or birth.` } : { tone: 'ok', t: 'TTTS criteria not met', b: 'It needs 2 cm or less in one sac and 8 cm or more in the other. Weigh both twins, check the flow, and scan again in 2 weeks, or in 1 week if the pockets are drifting apart.' })
    : q === 1 ? { tone: 'warn', t: 'Quintero stage I', b: 'Watch at least weekly. Consider laser at 16 to 26 weeks if the mother is distressed by the fluid or the findings worsen.' }
      : q === 5 ? { tone: 'stop', t: 'Quintero stage V', b: 'One twin has died. Do not rush birth. Check the survivor for anemia by middle cerebral velocity now and image the brain in the following weeks.' }
        : { tone: 'stop', t: `Quintero stage ${ROMAN[q] ?? 'IV'}`, b: laser ? 'Fetoscopic laser at a fetal center is the standard treatment. Both twins survive in 60 to 70%, at least one in 80 to 90%.' : s.ga < 16 ? 'Before 16 weeks laser is decided case by case at a fetal center.' : 'After 26 weeks choose between laser, fluid drainage and birth with a fetal center.' };
  const sac = (x0: number, x1: number, dvpv: number, donor: boolean) => { const cx = (x0 + x1) / 2; const sc = donor ? 0.82 : 1.06; const swell = s.hydrops && !donor; return (
    <g><g transform={`translate(${cx} 150) scale(${sc})`} opacity={s.demise && donor ? 0.35 : 1}>{swell && <ellipse cx={0} cy={6} rx={34} ry={52} fill={AMBER} fillOpacity={0.35} />}<ellipse cx={0} cy={18} rx={swell ? 27 : 21} ry={33} fill={donor ? 'hsl(26 30% 80%)' : 'hsl(8 60% 64%)'} stroke="currentColor" strokeOpacity={0.35} /><circle cx={0} cy={-29} r={19} fill={donor ? 'hsl(26 30% 80%)' : 'hsl(8 60% 64%)'} stroke="currentColor" strokeOpacity={0.35} />
      {donor ? (s.bladder ? <ellipse cx={0} cy={36} rx={5} ry={6} fill={BLUE} /> : <circle cx={0} cy={36} r={6} fill="none" stroke={RED} strokeDasharray="2 2" />) : <ellipse cx={0} cy={36} rx={9} ry={11} fill={BLUE} />}</g>
      <text x={clamp(cx, 62, 298)} y={246} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{`${donor ? 'donor' : 'recipient'} ${dvpv.toFixed(1)} cm`}</text></g>); };
  const Mo = s.dm;
  return (
    <Frame id="ttts-stager" title="Transfusion syndrome stager" sub="Fluid first, then bladder, Doppler, hydrops. The anemia check runs beside it." src={['fe-smfm72', 'fe-isuog25', 'fe-bcmmc25']}>
      <Presets items={TT_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <svg viewBox="0 0 360 262" className="h-auto w-full" role="img" aria-label={`Two sacs: donor pocket ${s.donor} cm, recipient pocket ${s.recipient} cm`}>
          <rect x={18} y={24} width={324} height={208} rx={70} fill={WALL} fillOpacity={0.35} stroke="currentColor" strokeOpacity={0.4} /><rect x={30} y={60} width={300} height={162} rx={52} fill={FLUID} fillOpacity={0.12 + clamp(s.recipient, 0, 14) * 0.025} />
          <path d={`M${30 + 40} 60 H${mid} V222 H${30 + 40} C46 222 30 200 30 170 V112 C30 80 46 60 70 60 Z`} fill="hsl(200 40% 60%)" fillOpacity={0.05 + clamp(s.donor, 0, 8) * 0.03} /><line x1={mid} x2={mid} y1={62} y2={222} stroke="currentColor" strokeWidth={1.8} />
          <path d="M70 30 H290 C312 34 320 48 322 60 H38 C40 48 48 34 70 30 Z" fill={PLAC} /><path d={`M96 46 C140 34 ${mid} 60 262 46`} fill="none" stroke={RED} strokeWidth={q ? 5 : 2} />{(q > 0 || tp.smfm) && <path d="M256 40 l12 6 -12 6 z" fill={RED} />}<text x={180} y={20} fontSize={10} textAnchor="middle" fill="currentColor">{q ? 'net flow from donor to recipient' : 'shared placenta'}</text>
          <path d={`M${30 + w / 2} 60 V100 M${(mid + 330) / 2} 60 V96`} stroke="hsl(215 45% 60%)" strokeWidth={4} />
          {sac(30, mid, s.donor, true)}{sac(mid, 330, s.recipient, false)}
        </svg>
        <div className="space-y-2.5">
          <Slider label="Gestation" value={s.ga} min={14} max={34} unit=" weeks" onChange={(ga) => setS({ ...s, ga })} />
          <Slider label="Deepest pocket, smaller sac" value={s.donor} min={0} max={8} step={0.1} unit=" cm" onChange={(donor) => setS({ ...s, donor })} accent={AMBER} /><Slider label="Deepest pocket, larger sac" value={s.recipient} min={2} max={15} step={0.1} unit=" cm" onChange={(recipient) => setS({ ...s, recipient })} accent={BLUE} />
          <Toggle label="Donor bladder seen" on={s.bladder} onChange={(bladder) => setS({ ...s, bladder })} /><Toggle label="Critical Doppler in either twin" hint="Absent or reversed umbilical diastole, reversed ductus a-wave" on={s.doppler} onChange={(dop) => setS({ ...s, doppler: dop })} />
          <Toggle label="Hydrops" on={s.hydrops} onChange={(hydrops) => setS({ ...s, hydrops })} /><Toggle label="One twin has died" on={s.demise} onChange={(demise) => setS({ ...s, demise })} />
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Verdict tone={plan.tone} title={plan.t}><p>{plan.b}</p>{q > 0 && !eu && <p className="mt-1">After 20 weeks European units ask for 10 cm in the larger sac, which this pair does not reach.</p>}{q > 0 && tp.smfm && <p className="mt-1">The middle cerebral velocities also meet the limits for anemia-polycythemia.</p>}</Verdict>
        <div className="rounded-xl border p-3">
          <div className="mb-2 text-sm font-semibold">Middle cerebral peak velocity (anemia check)</div>
          <Slider label="Suspected donor" value={Mo} min={0.5} max={2.2} step={0.01} unit=" MoM" onChange={(dm) => setS({ ...s, dm })} accent={RED} /><Slider label="Suspected recipient" value={s.rm} min={0.5} max={1.6} step={0.01} unit=" MoM" onChange={(rm) => setS({ ...s, rm })} />
          <Row k="Difference">{(s.dm - s.rm).toFixed(2)} MoM</Row><Row k="SMFM">{tp.smfm ? 'Met' : 'Not met'}: above 1.5 with below 1.0, or a gap above 0.5</Row><Row k="ISUOG">{tp.isuog ? 'Met' : 'Not met'}: 1.5 or more with 0.8 or less, or a gap of 1.0</Row>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-5 gap-1 text-center text-xs">{['fluid', 'bladder', 'Doppler', 'hydrops', 'death'].map((l, i) => <div key={l} className={cn('rounded-lg border p-1.5', q > i && 'border-rose-500 bg-rose-500/15 font-semibold')}><div>{['I', 'II', 'III', 'IV', 'V'][i]}</div><div className="truncate">{l}</div></div>)}</div>
    </Frame>
  );
}

/* ───────────── 15. twin-delivery ───────────── */

const TD: { l: string; v: TwinPlanIn }[] = [
  { l: 'DCDA, both head down', v: { type: 'dc', first: 'vertex', second: 'vertex', ga: 37, w1: 2700, w2: 2550, breechSkill: true } }, { l: 'Second twin breech', v: { type: 'dc', first: 'vertex', second: 'other', ga: 38, w1: 2650, w2: 2600, breechSkill: true } },
  { l: 'First twin breech', v: { type: 'mcda', first: 'other', second: 'vertex', ga: 36, w1: 2400, w2: 2300, breechSkill: true } }, { l: 'One sac', v: { type: 'mcma', first: 'vertex', second: 'vertex', ga: 32, w1: 1800, w2: 1750, breechSkill: true } },
];
function TwinDelivery() {
  const [s, setS] = useState<TwinPlanIn>(TD[1].v); const p = twinPlan(s); const due = s.ga >= Math.floor(p.us[0]); const late = s.ga > p.us[1];
  const fetus = (x: number, y: number, down: boolean, w: number, l: string) => { const k = 0.72 + clamp(w, 1000, 4000) / 6500; return <g transform={`translate(${x} ${y}) scale(${k}) rotate(${down ? 180 : 0})`}><ellipse cx={0} cy={26} rx={25} ry={40} fill={SKIN} stroke="currentColor" strokeOpacity={0.35} /><circle cx={0} cy={-28} r={25} fill={SKIN} stroke="currentColor" strokeOpacity={0.35} /><text transform={`rotate(${down ? 180 : 0} 0 26)`} x={0} y={31} fontSize={18} fontWeight={700} textAnchor="middle" fill="hsl(20 40% 20%)">{l}</text></g>; };
  return (
    <Frame id="twin-delivery" title="Twin birth planner" sub="Placenta, presentation, size and skill give the week and the route." src={['fe-tbs13', 'fe-crico21', 'fe-akron26', 'fe-isuog25', 'fe-cheong16']}>
      <Presets items={TD} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <svg viewBox="0 0 360 300" className="h-auto w-full" role="img" aria-label={`First twin ${s.first === 'vertex' ? 'head down' : 'not head down'}, second twin ${s.second === 'vertex' ? 'head down' : 'not head down'}`}>
          <path d="M180 10 C318 10 338 130 298 206 C274 246 224 258 208 262 L206 294 H154 L152 262 C136 258 86 246 62 206 C22 130 42 10 180 10 Z" fill={WALL} fillOpacity={0.32} stroke="currentColor" strokeOpacity={0.4} />
          {s.type !== 'mcma' && <path d="M190 16 C176 90 200 170 206 250" fill="none" stroke="currentColor" strokeWidth={s.type === 'dc' ? 4 : 1.6} strokeOpacity={0.6} />}
          {fetus(134, 168, s.first === 'vertex', s.w1, 'A')}{fetus(246, 122, s.second === 'vertex', s.w2, 'B')}<text x={180} y={290} fontSize={10} textAnchor="middle" fill="currentColor">cervix</text>
        </svg>
        <div className="space-y-3">
          <Segmented label="Placenta and sacs" value={s.type} options={[{ v: 'dc', l: 'DCDA' }, { v: 'mcda', l: 'MCDA' }, { v: 'mcma', l: 'MCMA' }]} onChange={(type) => setS({ ...s, type })} />
          <Segmented label="First twin (A)" value={s.first} options={[{ v: 'vertex', l: 'Head down' }, { v: 'other', l: 'Breech or transverse' }]} onChange={(first) => setS({ ...s, first })} /><Segmented label="Second twin (B)" value={s.second} options={[{ v: 'vertex', l: 'Head down' }, { v: 'other', l: 'Breech or transverse' }]} onChange={(second) => setS({ ...s, second })} />
          <div className="grid gap-3 sm:grid-cols-2"><Slider label="Weight A" value={s.w1} min={1000} max={4000} step={50} unit=" g" onChange={(w1) => setS({ ...s, w1 })} /><Slider label="Weight B" value={s.w2} min={1000} max={4000} step={50} unit=" g" onChange={(w2) => setS({ ...s, w2 })} /></div>
          <Slider label="Gestation" value={s.ga} min={28} max={40} unit=" weeks" onChange={(ga) => setS({ ...s, ga })} /><Toggle label="Operator trained in breech extraction and version" on={s.breechSkill} onChange={(breechSkill) => setS({ ...s, breechSkill })} />
        </div>
      </div>
      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <Verdict tone={p.mode === 'vaginal' ? 'ok' : 'warn'} title={p.title}><p>{p.why}</p><p className="mt-1"><b>When:</b> {late ? 'Past the usual window: plan birth now.' : due ? 'Inside the window for an uncomplicated pair.' : `Not yet, unless a complication or labor decides. The window opens at ${Math.floor(p.us[0])} weeks.`}</p></Verdict>
        <div className="rounded-xl border p-3 text-sm"><Row k="Discordance">{`${Math.round(discordance(s.w1, s.w2))}%. ${p.disc >= 25 ? 'Above 25%: look for selective growth restriction and check umbilical flow.' : p.disc >= 20 ? 'ISUOG acts at 20%, many US units at 25%.' : 'Below the limits of concern.'}`}</Row><Row k="In the room">Continuous tracing of both, ultrasound, anesthesia, a team for each baby, uterotonics drawn up.</Row><Row k="Between births">Scan for lie and rate at once. With a good tracing there is no deadline; shared placentas need a shorter interval.</Row><Row k="Counsel">In the trial 44% of planned vaginal births ended by cesarean.</Row></div>
      </div>
      <div className="mt-3"><WeekBar from={30} to={41} ga={clamp(s.ga, 30, 40)} rows={[{ l: 'US practice', w: p.us, c: BLUE }, { l: 'ISUOG 2025', w: p.intl, c: PURPLE }]} /></div>
    </Frame>
  );
}

export const TOOLS_FE: Record<string, () => ReactElement> = {
  'doppler-lab': () => <DopplerLab />,
  'growth-chart': () => <GrowthChart />,
  'fgr-planner': () => <FgrPlanner />,
  'nst-reader': () => <NstReader />,
  'bpp-lab': () => <BppLab />,
  'fluid-lab': () => <FluidLab />,
  'stillbirth-workup': () => <StillbirthWorkup />,
  'fhr-studio': () => <FhrStudio />,
  'fhr-quiz': () => <FhrQuiz />,
  'decel-mechanism': () => <DecelMechanism />,
  'cat2-path': () => <Cat2Path />,
  'cord-gas': () => <CordGas />,
  'twin-splitter': () => <TwinSplitter />,
  'ttts-stager': () => <TttsStager />,
  'twin-delivery': () => <TwinDelivery />,
};
