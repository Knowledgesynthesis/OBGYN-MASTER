/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Minus, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Sorter } from './Kit';
import {
  FIGO_TEXT, HMB, PBAC, WILCOX, acutePlan, clamp, cycleCurve, cyclePoint, dayChance, dysClass, fertileWindow, fibroidGeometry, fibroidOptions, fibroidRoutes, fibroidSymptoms,
  figoType, hmbCheck, nnt, ovulationDay, painPlan, palm, pbacScore, pgArea, pgLevel, phaseOf, readLabs, round, txaRenal,
  type AcuteIn, type DysIn, type FibIn, type HmbCtx, type Labs, type Mode, type PainIn, type PalmIn, type PbacItem,
} from '@/lib/clinical/cy';

const RED = 'hsl(352 70% 50%)';
const PINK = 'hsl(335 65% 55%)';
const WALL = 'hsl(12 45% 62%)';
const LINING = 'hsl(345 60% 58%)';
const USE = { yes: { c: 'hsl(155 65% 38%)', t: 'Fits' }, care: { c: 'hsl(38 85% 45%)', t: 'With care' }, no: { c: 'hsl(350 65% 50%)', t: 'Not here' } } as const;

function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
function Tag({ use }: { use: keyof typeof USE }) {
  return <span className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: USE[use].c }}>{USE[use].t}</span>;
}
function Item({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-xl border p-2.5 text-sm">
      <div className="flex items-start justify-between gap-2"><span className="min-w-0 font-semibold">{title}</span>{right}</div>
      <div className="mt-0.5 text-muted-foreground">{children}</div>
    </div>
  );
}

/* ───────────── 1. cycle-studio ───────────── */
const HORM = [
  { k: 'fsh', l: 'FSH', h: 28, top: 100 }, { k: 'lh', l: 'LH', h: 265, top: 24 }, { k: 'e2', l: 'Estradiol', h: 335, top: 223 },
  { k: 'p4', l: 'Progesterone', h: 205, top: 12.3 }, { k: 'inhB', l: 'Inhibin B', h: 150, top: 100 }, { k: 'inhA', l: 'Inhibin A', h: 95, top: 100 },
] as const;
const MODES: { v: Mode; l: string; why: string }[] = [
  { v: 'natural', l: 'Natural', why: 'Watch the order: FSH picks a follicle, estradiol climbs, LH surges, the corpus luteum makes progesterone, everything falls and she bleeds.' },
  { v: 'letrozole', l: 'Letrozole', why: 'Aromatase is blocked on days 3 to 7. Estradiol drops, the pituitary answers with more FSH, and a follicle grows. The drug is gone by the time the lining needs estrogen.' },
  { v: 'coc', l: 'Combined pill', why: 'Steady estrogen and progestin hold FSH and LH down. No follicle is selected and there is no surge. The withdrawal bleed in the pill-free week is made by the pack, not by the ovary.' },
  { v: 'progestin', l: 'Progestin only', why: 'At ovulation-blocking doses the surge goes missing while some follicle activity stays, so estradiol is not very low. The lining becomes thin and fragile: that is where the spotting comes from.' },
  { v: 'agonist', l: 'GnRH agonist', why: 'Constant GnRH first stimulates, a flare of about a week, and then the receptors shut down. Bleeding can worsen before it stops.' },
  { v: 'antagonist', l: 'GnRH antagonist', why: 'The receptor is blocked at once: no flare, low estradiol within days. Add-back returns enough estrogen to protect bone.' },
  { v: 'hcg', l: 'Pregnancy (hCG)', why: 'hCG acts on the LH receptor and keeps the corpus luteum alive. Progesterone holds, the lining stays, the period does not come.' },
];
function CycleStudio() {
  const [len, setLen] = useState(28);
  const [mode, setMode] = useState<Mode>('natural');
  const [raw, setRaw] = useState(13);
  const [run, setRun] = useState(false);
  const [off, setOff] = useState<string[]>(['inhB', 'inhA']);
  const last = useRef(0);
  const day = clamp(raw, 1, len);
  useEffect(() => {
    if (!run) return;
    let id = 0; last.current = 0;
    const tick = (t: number) => {
      if (!document.hidden && last.current) { const dt = Math.min(0.1, (t - last.current) / 1000); setRaw((d) => (d + dt * 2.6 > len ? 1 : d + dt * 2.6)); }
      last.current = t; id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run, len]);
  const pts = useMemo(() => cycleCurve(len, mode), [len, mode]);
  const p = cyclePoint(day, len, mode);
  const ov = ovulationDay(len);
  const ovulates = mode === 'natural' || mode === 'letrozole' || mode === 'hcg';
  const X = (d: number) => 44 + (d / len) * 304;
  const menses = ovulates && day <= 5;
  const secretory = ovulates && day > ov;
  const lining = (d: number) => 128 - cyclePoint(d, len, mode).endo * 0.46;
  return (
    <Frame id="cycle-studio" title="Cycle studio" sub="Two loops, one follicle, one lining. Change the cycle, block a hormone or add one, and watch all three rows answer." src={['cy-endotext', 'cy-elecsys', 'cy-bull']}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {MODES.map((m) => <button key={m.v} type="button" aria-pressed={mode === m.v} onClick={() => setMode(m.v)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', mode === m.v ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>{m.l}</button>)}
      </div>
      <Plot h={210} x={[0, len]} y={[0, 135]} xTicks={Array.from({ length: Math.floor(len / 7) + 1 }, (_, i) => i * 7)} yTicks={[0, 50, 100]} yLabel="% of its natural peak" title="Hormones across the cycle, each as a percentage of its own natural peak">
        {(sx, sy) => (
          <g>
            {ovulates && <g className="text-muted-foreground"><line x1={sx(ov)} x2={sx(ov)} y1={14} y2={174} stroke="currentColor" strokeDasharray="3 3" /><text x={sx(ov) + 3} y={24} fontSize={9} fill="currentColor">ovulation, day {ov}</text></g>}
            {HORM.filter((h) => !off.includes(h.k)).map((h) => (
              <path key={h.k} d={pathOf(pts.map((q) => [q.d, Math.min(135, (100 * q[h.k]) / h.top)]), sx, sy)} fill="none" stroke={`hsl(${h.h} 70% 50%)`} strokeWidth={2.2} strokeDasharray={h.k.startsWith('inh') ? '5 3' : undefined} />
            ))}
            {mode === 'hcg' && <path d={pathOf(pts.map((q) => [q.d, q.hcg]), sx, sy)} fill="none" stroke="hsl(48 90% 45%)" strokeWidth={2.6} />}
            <line x1={sx(day)} x2={sx(day)} y1={14} y2={174} stroke="currentColor" strokeWidth={1.5} />
            {HORM.filter((h) => !off.includes(h.k)).map((h) => <circle key={h.k} cx={sx(day)} cy={sy(Math.min(135, (100 * p[h.k]) / h.top))} r={3.4} fill={`hsl(${h.h} 70% 50%)`} />)}
          </g>
        )}
      </Plot>
      <svg viewBox="0 0 360 140" className="h-auto w-full" role="img" aria-label={`Ovary and lining on day ${Math.round(day)}`}>
        <title>{`Ovary and lining on day ${Math.round(day)}`}</title>
        <g className="text-muted-foreground" fontSize={9} fill="currentColor"><text x={2} y={28}>Ovary</text><text x={2} y={110}>Lining</text></g>
        {Array.from({ length: Math.ceil(len / 2) }, (_, i) => 1 + i * 2).filter((d) => d <= len).map((d) => {
          const q = cyclePoint(d, len, mode); const near = Math.abs(d - day) <= 1;
          const luteal = ovulates && d > ov; const cl = luteal ? clamp(3 + q.p4 * 0.62, 3, 12) : 0;
          return luteal
            ? <path key={d} d={`M${X(d) - cl},28 q${cl / 2},${-cl * 1.5} ${cl},${-cl * 0.5} q${cl / 2},${-cl} ${cl},${cl * 0.5} q0,${cl} ${-cl},${cl} q${-cl},0 ${-cl},${-cl}`} fill="hsl(45 85% 55%)" fillOpacity={near ? 1 : 0.45} stroke="hsl(35 70% 40%)" strokeWidth={near ? 1.6 : 0.5} />
            : <g key={d} opacity={near ? 1 : 0.5}><circle cx={X(d)} cy={26} r={clamp(q.follicle * 0.55, 2, 12)} fill="hsl(195 70% 70% / .6)" stroke="hsl(195 60% 40%)" strokeWidth={near ? 1.8 : 0.8} /><circle cx={X(d) + clamp(q.follicle * 0.55, 2, 12) * 0.5} cy={26} r={1.3} fill="hsl(335 70% 45%)" /></g>;
        })}
        <rect x={44} y={128} width={304} height={8} fill={WALL} fillOpacity={0.7} />
        <path d={`M44,128 ${pts.map((q) => `L${X(q.d).toFixed(1)},${(128 - q.endo * 0.46).toFixed(1)}`).join(' ')} L348,128 Z`} fill={LINING} fillOpacity={0.35} stroke={LINING} strokeWidth={1.4} />
        {Array.from({ length: 24 }, (_, i) => ((i + 0.5) / 24) * len).map((d) => {
          const y = lining(d); const x = X(d); const wavy = ovulates && d > ov; const m = (y + 126) / 2;
          return <path key={d} d={wavy ? `M${x},126 q3,${(m - 126) / 2} 0,${m - 126} q-3,${(y - m) / 2} 0,${y - m + 2}` : `M${x},126 L${x},${y + 2}`} fill="none" stroke="hsl(340 55% 38%)" strokeWidth={1} strokeOpacity={0.7} />;
        })}
        {ovulates && [0.6, 1.8, 3, 4.2].map((d, i) => <path key={d} d={`M${X(d)},${lining(d) - 8} q4,6 0,8 q-4,-2 0,-8`} fill={RED} opacity={0.5 + 0.1 * i} />)}
        <line x1={X(day)} x2={X(day)} y1={6} y2={136} stroke="currentColor" strokeWidth={1.5} />
      </svg>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {HORM.map((h) => { const on = !off.includes(h.k); return <button key={h.k} type="button" aria-pressed={on} onClick={() => setOff(on ? [...off, h.k] : off.filter((x) => x !== h.k))} className={cn('flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs', !on && 'opacity-50')}><span className="h-2.5 w-2.5 rounded-full" style={{ background: `hsl(${h.h} 70% 50%)` }} />{h.l}{on ? '' : ' (off)'}</button>; })}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-[auto_1fr_1fr] sm:items-center">
        <Button onClick={() => setRun(!run)}>{run ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Play</>}</Button>
        <Slider label="Cycle day" value={Math.round(day)} min={1} max={len} onChange={(v) => { setRun(false); setRaw(v); }} />
        <Slider label="Cycle length" value={len} min={24} max={38} unit=" days" onChange={setLen} hint="Only the follicular half stretches" />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Estradiol, pg/mL" value={round(p.e2)} tone="hsl(335 65% 50%)" />
        <Stat label="LH, IU/L" value={round(p.lh, 1)} tone="hsl(265 60% 58%)" />
        <Stat label="Progesterone, ng/mL" value={round(p.p4, 1)} tone="hsl(205 75% 45%)" />
      </div>
      <div className="mt-3"><Verdict tone={ovulates ? 'info' : 'warn'} title={phaseOf(day, len, mode)}>
        {MODES.find((m) => m.v === mode)!.why}{' '}
        {menses && 'The lining sheds because progesterone fell a few days ago.'}{secretory && mode !== 'hcg' && 'Glands coil and secrete under progesterone: a stable lining, ready for an embryo.'}
      </Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">Natural estradiol, LH and progesterone follow published medians by phase. FSH, inhibins, lining and every drug mode are drawn from their described pattern, not from measured values.</p>
    </Frame>
  );
}

/* ───────────── 2. fertile-window ───────────── */
function FertileTool() {
  const [min, setMin] = useState(26); const [max, setMax] = useState(32); const [lut, setLut] = useState(14); const [pick, setPick] = useState(14);
  const lo = Math.min(min, max); const hi = Math.max(min, max);
  const w = fertileWindow(lo, hi, lut); const day = clamp(pick, 1, hi);
  const chances = Array.from({ length: hi }, (_, i) => dayChance(i + 1, lo, hi, lut));
  const c = chances[day - 1] ?? 0;
  const known = lo === hi;
  return (
    <Frame id="fertile-window" title="Fertile window" sub="Enter her shortest and longest cycle. Every cell shows the chance of conception from intercourse on that day alone." src={['cy-wilcox95', 'cy-ecreview', 'cy-wilcox00', 'cy-asrmnat', 'cy-bull']}>
      <Presets items={[{ l: 'Regular 28', v: [28, 28, 14] }, { l: '26 to 32', v: [26, 32, 14] }, { l: 'Long 34 to 38', v: [34, 38, 14] }, { l: 'Short luteal phase', v: [26, 28, 10] }]} onPick={([a, b, l]) => { setMin(a); setMax(b); setLut(l); setPick(b - l); }} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Slider label="Shortest cycle" value={min} min={21} max={42} unit=" d" onChange={(v) => { setMin(v); if (v > max) setMax(v); }} />
        <Slider label="Longest cycle" value={max} min={21} max={42} unit=" d" onChange={(v) => { setMax(v); if (v < min) setMin(v); }} />
        <Slider label="Luteal phase" value={lut} min={9} max={16} unit=" d" onChange={setLut} hint="Mean 12.4 in 612,613 app cycles, usual 7 to 17" />
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1" role="group" aria-label="Cycle days">
        {chances.map((v, i) => {
          const d = i + 1;
          return (
            <button key={d} type="button" onClick={() => setPick(d)} aria-pressed={d === day} aria-label={`Day ${d}, chance ${Math.round(v * 100)} percent`}
              className={cn('rounded-lg border px-1 py-1.5 text-center text-xs', d === day && 'ring-2 ring-primary')} style={{ background: v > 0 ? `hsl(335 70% 55% / ${0.12 + v * 1.7})` : d <= 5 ? 'hsl(352 70% 50% / .08)' : undefined }}>
              <span className="block font-semibold">{d}</span><span className="tabular-nums">{v > 0 ? `${Math.round(v * 100)}%` : '-'}</span>
            </button>
          );
        })}
      </div>
      <Plot h={150} x={[-6, 2]} y={[0, 0.4]} xTicks={[-5, -4, -3, -2, -1, 0, 1]} yTicks={[0, 0.1, 0.2, 0.3]} xLabel="Day of intercourse relative to ovulation" yLabel="Chance" title="Chance of conception by day relative to ovulation">
        {(sx, sy) => <g>{Object.entries(WILCOX).map(([k, v]) => <g key={k}><rect x={sx(+k) - 12} width={24} y={sy(v)} height={sy(0) - sy(v)} rx={3} fill={PINK} fillOpacity={0.75} /><text x={sx(+k)} y={sy(v) - 3} fontSize={9} textAnchor="middle" fill="currentColor">{v.toFixed(2)}</text></g>)}<text x={sx(1)} y={sy(0) - 4} fontSize={9} textAnchor="middle" fill="currentColor">none</text></g>}
      </Plot>
      <div className="mt-3 grid grid-cols-2 gap-2"><Stat label="Window opens and closes" value={`day ${w.first} to ${w.last}`} tone={PINK} /><Stat label="Ovulation expected" value={known ? `day ${w.ovFirst}` : `day ${w.ovFirst} to ${w.ovLast}`} /></div>
      <div className="mt-3"><Verdict tone={c >= 0.2 ? 'ok' : c > 0 ? 'info' : 'warn'} title={`Day ${day}: ${c > 0 ? `about ${Math.round(c * 100)}% from one act` : 'outside the window for these cycles'}`}>
        Ovulation = cycle length minus {lut}. Window = the five days before it plus the day itself.{' '}
        {known ? 'Even with a perfect 28-day cycle ovulation fell exactly 14 days before menses in only 10%.' : `Her cycles vary by ${hi - lo} days, so the chance of each day is averaged over every length from ${lo} to ${hi}.`} To conceive: intercourse every 1 to 2 days across the window. To avoid pregnancy, a calendar is not enough: every day from 6 to 21 had at least a 10% chance of being fertile.
      </Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">Bars are the observed share conceiving, by hCG test, after intercourse on that single day; few cycles stand behind each bar, so the dip at day -3 may be chance. The 1995 paper&apos;s own estimate rises from 10% five days before to 33% on the day.</p>
    </Frame>
  );
}

/* ───────────── 3. cycle-reader ───────────── */
const LABS: Labs = { e2: 240, lh: 38, p4: 0.6, fsh: 'typical', hcg: false, day: 12, len: 28 };
function CycleReader() {
  const [l, setL] = useState<Labs>(LABS);
  const s = (x: Partial<Labs>) => setL((o) => { const n = { ...o, ...x }; return { ...n, day: clamp(n.day, 1, n.len) }; });
  const r = readLabs(l);
  const nat = useMemo(() => cycleCurve(l.len, 'natural', 0.5), [l.len]);
  return (
    <Frame id="cycle-reader" title="Read the panel" sub="A hormone level means nothing without the cycle day. Set both." src={['cy-elecsys', 'cy-asrm26', 'cy-endotext', 'cy-hypop']}>
      <Presets items={[{ l: 'Before ovulation', v: LABS }, { l: 'Day 21 of 35', v: { ...LABS, e2: 190, lh: 20, p4: 0.9, day: 21, len: 35 } }, { l: 'Mid-luteal', v: { ...LABS, e2: 138, lh: 5, p4: 12, day: 21 } }, { l: 'Runner, no periods', v: { ...LABS, e2: 14, lh: 1.5, p4: 0.2, fsh: 'low' as const, day: 25 } }, { l: 'High FSH', v: { ...LABS, e2: 15, lh: 34, p4: 0.2, fsh: 'high' as const, day: 5 } }, { l: 'LH high all month', v: { ...LABS, e2: 62, lh: 17, p4: 0.3, day: 22, len: 38 } }]} onPick={setL} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Estradiol" value={l.e2} min={5} max={600} step={1} unit=" pg/mL" onChange={(v) => s({ e2: v })} accent="hsl(335 65% 50%)" />
        <Slider label="LH" value={l.lh} min={0.5} max={80} step={0.5} unit=" IU/L" onChange={(v) => s({ lh: v })} accent="hsl(265 60% 58%)" />
        <Slider label="Progesterone" value={l.p4} min={0} max={25} step={0.1} unit=" ng/mL" onChange={(v) => s({ p4: v })} accent="hsl(205 75% 45%)" />
        <Segmented label="FSH for this lab" value={l.fsh} options={[{ v: 'low', l: 'Low' }, { v: 'typical', l: 'Typical' }, { v: 'high', l: 'High' }]} onChange={(v) => s({ fsh: v })} />
        <Slider label="Cycle day of the sample" value={l.day} min={1} max={l.len} onChange={(v) => s({ day: v })} />
        <Slider label="Usual cycle length" value={l.len} min={24} max={45} unit=" d" onChange={(v) => s({ len: v })} />
      </div>
      <div className="mt-3"><Toggle label="hCG positive" on={l.hcg} onChange={(v) => s({ hcg: v })} /></div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {([['e2', 'Estradiol, pg/mL', 335, 260, [0, 100, 200]], ['p4', 'Progesterone, ng/mL', 205, 16, [0, 3, 8, 16]]] as const).map(([k, t, h, top, ticks]) => (
          <Plot key={k} w={300} h={160} x={[0, l.len]} y={[0, top]} xTicks={[7, 14, 21, 28, 35, 42].filter((d) => d <= l.len)} yTicks={[...ticks]} xLabel="Cycle day" title={`${t}: her value against a natural cycle of ${l.len} days`}>
            {(sx, sy) => <g><path d={pathOf(nat.map((q) => [q.d, Math.min(top, q[k])]), sx, sy)} fill="none" stroke={`hsl(${h} 65% 50%)`} strokeOpacity={0.55} strokeWidth={2} /><circle cx={sx(l.day)} cy={sy(Math.min(top, l[k]))} r={5.5} fill={`hsl(${h} 70% 48%)`} stroke="hsl(var(--background))" strokeWidth={1.5} /><text x={48} y={12} fontSize={10} fill="currentColor">{t}{l[k] > top ? ' (off the chart)' : ''}</text></g>}
          </Plot>
        ))}
      </div>
      <div className="mt-3"><Verdict tone={r.tone} title={r.title}>{r.why} <b>Next:</b> {r.next}</Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">The curve is the median of one assay; laboratories differ, and FSH is entered as low, typical or high for that reason.</p>
    </Frame>
  );
}

/* ───────────── shared uterus in coronal section ───────────── */
const BODY = 'M180 40 C255 38 288 92 270 142 C258 178 222 196 214 226 L212 264 L148 264 L146 226 C138 196 102 178 90 142 C72 92 105 38 180 40 Z';
const CAVITY = 'M118 88 C150 82 210 82 242 88 C222 130 200 165 190 205 L187 262 L173 262 L170 205 C160 165 138 130 118 88 Z';
function Uterus({ label, vb = '0 0 360 290', thick = 0, under, children }: { label: string; vb?: string; thick?: number; under?: ReactNode; children?: ReactNode }) {
  return (
    <svg viewBox={vb} className="h-auto w-full" role="img" aria-label={label}>
      <title>{label}</title>
      <path d="M96 84 C60 70 40 78 26 104 M264 84 C300 70 320 78 334 104" fill="none" stroke={WALL} strokeWidth={8} strokeLinecap="round" strokeOpacity={0.7} />
      <ellipse cx={34} cy={128} rx={20} ry={14} fill="hsl(35 45% 75%)" stroke="currentColor" strokeOpacity={0.35} /><ellipse cx={326} cy={128} rx={20} ry={14} fill="hsl(35 45% 75%)" stroke="currentColor" strokeOpacity={0.35} />
      {under}
      <path d={BODY} fill="hsl(12 42% 70%)" stroke="currentColor" strokeOpacity={0.4} strokeWidth={1.5} />
      <path d={CAVITY} fill="hsl(345 45% 88%)" stroke={LINING} strokeWidth={4 + thick} strokeLinejoin="round" />
      {children}
    </svg>
  );
}

/* ───────────── 4. palm-coein ───────────── */
const PB: PalmIn = { age: 38, freq: 'normal', irregular: false, heavy: true, long: true, between: true, polyp: false, adeno: false, fibroid: 'sub', biopsy: 'none', screen: false, drug: 'none', unopposed: false, failed: false };
const PCLEAN: PalmIn = { ...PB, long: false, between: false, fibroid: 'none' };
function PalmTool() {
  const [p, setP] = useState<PalmIn>(PB);
  const s = (x: Partial<PalmIn>) => setP((o) => ({ ...o, ...x }));
  const r = palm(p);
  const letters: [keyof typeof r.code, string][] = [['P', 'Polyp'], ['A', 'Adenomyosis'], ['L', 'Leiomyoma'], ['M', 'Malignancy, hyperplasia'], ['C', 'Coagulopathy'], ['O', 'Ovulatory'], ['E', 'Endometrial'], ['I', 'Iatrogenic'], ['N', 'Not classified']];
  return (
    <Frame id="palm-coein" title="PALM-COEIN builder" sub="Describe the bleeding, add what the scan and history show, and the FIGO notation, tests and first treatment build themselves." src={['cy-figo23', 'cy-aafpaub', 'cy-anticoag']}>
      <Presets items={[{ l: 'Submucosal fibroid', v: PB }, { l: '46, irregular, obesity', v: { ...PCLEAN, age: 46, freq: 'infrequent' as const, irregular: true, unopposed: true } }, { l: '15, heavy since menarche', v: { ...PCLEAN, age: 15, long: true, screen: true } }, { l: 'On rivaroxaban', v: { ...PCLEAN, age: 29, drug: 'anticoag' as const } }, { l: 'Round, tender uterus', v: { ...PCLEAN, age: 43, long: true, adeno: true } }, { l: 'Nothing found', v: PCLEAN }]} onPick={setP} />
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Uterus label={`Uterus with findings: ${r.short}`} thick={p.biopsy === 'atypia' ? 8 : p.unopposed ? 5 : 0}>
            {p.polyp && <g><path d="M206 90 C206 108 200 112 200 122" stroke={PINK} strokeWidth={5} fill="none" /><ellipse cx={199} cy={130} rx={9} ry={13} fill={PINK} stroke="currentColor" strokeOpacity={0.4} /><text x={214} y={134} fontSize={11} fontWeight={700} fill="currentColor">P</text></g>}
            {p.adeno && <g>{[[112, 122], [104, 105], [120, 148], [128, 166], [108, 138], [96, 122], [122, 60], [142, 54], [160, 64], [134, 70]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r={4.5} fill="hsl(300 45% 40%)" fillOpacity={0.75} stroke="white" strokeWidth={0.8} />)}<text x={78} y={62} fontSize={11} fontWeight={700} fill="currentColor">A</text></g>}
            {p.fibroid === 'sub' && <g><circle cx={222} cy={122} r={21} fill="hsl(25 40% 80%)" stroke="hsl(20 50% 40%)" strokeWidth={2} /><path d="M208 118 q14 -12 28 0 M208 128 q14 -12 28 0" fill="none" stroke="hsl(20 50% 45%)" /><text x={222} y={136} textAnchor="middle" fontSize={11} fontWeight={700} fill="hsl(20 60% 25%)">SM</text></g>}
            {p.fibroid === 'other' && <g><circle cx={274} cy={112} r={24} fill="hsl(25 40% 80%)" stroke="hsl(20 50% 40%)" strokeWidth={2} /><path d="M258 106 q16 -13 32 0 M258 117 q16 -13 32 0" fill="none" stroke="hsl(20 50% 45%)" /><text x={274} y={130} textAnchor="middle" fontSize={11} fontWeight={700} fill="hsl(20 60% 25%)">O</text></g>}
            {p.biopsy === 'atypia' && <g><path d="M150 96 q10 -10 22 0 q12 -8 20 4 q-4 14 -18 12 q-20 4 -24 -16" fill="hsl(275 45% 45%)" /><text x={172} y={106} textAnchor="middle" fontSize={11} fontWeight={700} fill="white">M</text></g>}
            {p.drug === 'device' && <path d="M156 104 L204 104 M180 104 L180 190" stroke="hsl(210 60% 45%)" strokeWidth={4} strokeLinecap="round" />}
            {(p.heavy || p.long) && <path d="M180 266 q8 12 0 18 q-8 -6 0 -18" fill={RED} />}
          </Uterus>
          <div className="mt-2 grid grid-cols-9 gap-1">
            {letters.map(([k, name]) => { const on = r.code[k] !== '0'; return <div key={k} title={name} className={cn('rounded-lg border py-1 text-center text-sm font-bold', on ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground')}>{k}<span className="block text-[10px] font-medium">{on ? 'yes' : '0'}</span></div>; })}
          </div>
        </div>
        <div className="space-y-2">
          <Slider label="Age" value={p.age} min={12} max={55} unit=" y" onChange={(v) => s({ age: v })} />
          <Segmented label="Frequency" value={p.freq} options={[{ v: 'none', l: 'None' }, { v: 'frequent', l: '< 24 d' }, { v: 'normal', l: '24-38 d' }, { v: 'infrequent', l: '> 38 d' }]} onChange={(v) => s({ freq: v })} />
          <div className="grid grid-cols-2 gap-1.5">
            <Toggle label="Heavy" on={p.heavy} onChange={(v) => s({ heavy: v })} /><Toggle label="Over 8 days" on={p.long} onChange={(v) => s({ long: v })} />
            <Toggle label="Irregular" on={p.irregular} onChange={(v) => s({ irregular: v })} /><Toggle label="Between periods" on={p.between} onChange={(v) => s({ between: v })} />
            <Toggle label="Polyp on scan" on={p.polyp} onChange={(v) => s({ polyp: v })} /><Toggle label="Adenomyosis signs" on={p.adeno} onChange={(v) => s({ adeno: v })} />
            <Toggle label="Bleeding screen +" on={p.screen} onChange={(v) => s({ screen: v })} /><Toggle label="Unopposed estrogen" on={p.unopposed} onChange={(v) => s({ unopposed: v })} />
          </div>
          <Segmented label="Fibroid" value={p.fibroid} options={[{ v: 'none', l: 'None' }, { v: 'sub', l: 'Submucosal' }, { v: 'other', l: 'Other' }]} onChange={(v) => s({ fibroid: v })} />
          <Segmented label="Drug or device" value={p.drug} options={[{ v: 'none', l: 'None' }, { v: 'anticoag', l: 'Anticoagulant' }, { v: 'hormone', l: 'Hormone' }, { v: 'device', l: 'Copper IUD' }]} onChange={(v) => s({ drug: v })} />
          <Segmented label="Biopsy" value={p.biopsy} options={[{ v: 'none', l: 'Not done' }, { v: 'benign', l: 'Benign' }, { v: 'atypia', l: 'Atypia or cancer' }]} onChange={(v) => s({ biopsy: v })} />
          <Toggle label="Treatment failed or bleeding persists" on={p.failed} onChange={(v) => s({ failed: v })} />
        </div>
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone={p.biopsy === 'atypia' ? 'stop' : 'info'} title={r.short}><span className="font-mono text-xs">{r.full}</span><br />Pattern: {r.terms.length ? r.terms.join(', ') : 'within normal limits'}.{r.code.E === '1' && ' Structure, ovulation and hemostasis look normal, so the lining itself is at fault: E is what remains.'}</Verdict>
        <Item title="Tests">{r.tests.map((t) => <span key={t} className="block">- {t}</span>)}</Item>
        <Item title="First treatment">{p.freq === 'none' && !p.heavy ? 'No bleeding to stop. Work up the amenorrhea: see amenorrhea.' : r.treat}</Item>
        {r.bx.length > 0 && p.biopsy === 'none' && <Verdict tone="warn" title="Sample the lining before long-term treatment">Reason: {r.bx.join('; ')}.</Verdict>}
      </div>
    </Frame>
  );
}

/* ───────────── 5. pictorial-loss ───────────── */
const PITEMS: { k: PbacItem; l: string; kind: 'pad' | 'tam' | 'clot'; f: number }[] = [
  { k: 'padLight', l: 'Pad, light', kind: 'pad', f: 0.25 }, { k: 'padMod', l: 'Pad, moderate', kind: 'pad', f: 0.55 }, { k: 'padFull', l: 'Pad, soaked', kind: 'pad', f: 1 },
  { k: 'tamLight', l: 'Tampon, light', kind: 'tam', f: 0.25 }, { k: 'tamMod', l: 'Tampon, moderate', kind: 'tam', f: 0.55 }, { k: 'tamFull', l: 'Tampon, soaked', kind: 'tam', f: 1 },
  { k: 'clotSmall', l: 'Clot, grape', kind: 'clot', f: 0.5 }, { k: 'clotLarge', l: 'Clot, strawberry', kind: 'clot', f: 1 },
];
type Counts = Partial<Record<PbacItem, number>>;
function PadLoss() {
  const [c, setC] = useState<Counts>({ padLight: 3, padMod: 6, padFull: 4, clotLarge: 2 });
  const [flood, setFlood] = useState(false);
  const score = pbacScore(c); const high = score > 100;
  const add = (k: PbacItem, d: number) => setC((o) => ({ ...o, [k]: clamp((o[k] ?? 0) + d, 0, 30) }));
  return (
    <Frame id="pictorial-loss" title="Pictorial loss chart" sub="Count what she used in one whole period. The score stands in for milliliters." src={['cy-pbac', 'cy-higham', 'cy-quinn', 'cy-warner']}>
      <Presets<Counts> items={[{ l: 'Heavy', v: { padLight: 3, padMod: 6, padFull: 4, clotLarge: 2 } }, { l: 'Average', v: { padLight: 6, padMod: 7, tamLight: 3 } }, { l: 'Tampons only', v: { tamLight: 2, tamMod: 6, tamFull: 9, clotSmall: 3 } }]} onPick={setC} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PITEMS.map((i) => (
          <div key={i.k} className="rounded-xl border p-2 text-center">
            <svg viewBox="0 0 80 54" className="mx-auto h-12" role="img" aria-label={i.l}>
              <title>{i.l}</title>
              {i.kind === 'pad' && <><rect x={8} y={12} width={64} height={30} rx={15} fill="hsl(210 20% 95%)" stroke="currentColor" strokeOpacity={0.4} /><ellipse cx={40} cy={27} rx={30 * i.f} ry={13 * Math.sqrt(i.f)} fill={RED} fillOpacity={0.8} /></>}
              {i.kind === 'tam' && <><rect x={20} y={17} width={42} height={20} rx={9} fill="hsl(210 20% 95%)" stroke="currentColor" strokeOpacity={0.4} /><rect x={62 - 42 * i.f} y={17} width={42 * i.f} height={20} rx={9} fill={RED} fillOpacity={0.8} /><path d="M20 27 C10 27 8 40 2 44" fill="none" stroke="currentColor" strokeOpacity={0.5} /></>}
              {i.kind === 'clot' && <ellipse cx={40} cy={27} rx={22 * i.f} ry={16 * i.f} fill="hsl(352 70% 32%)" />}
            </svg>
            <div className="text-xs font-medium">{i.l}</div><div className="text-[11px] text-muted-foreground">{PBAC[i.k]} point{PBAC[i.k] === 1 ? '' : 's'} each</div>
            <div className="mt-1 flex items-center justify-center gap-2">
              <button type="button" aria-label={`One less: ${i.l}`} onClick={() => add(i.k, -1)} className="rounded-lg border p-1 hover:bg-muted"><Minus className="h-3.5 w-3.5" /></button>
              <span className="w-6 text-center font-bold tabular-nums">{c[i.k] ?? 0}</span>
              <button type="button" aria-label={`One more: ${i.l}`} onClick={() => add(i.k, 1)} className="rounded-lg border p-1 hover:bg-muted"><Plus className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 360 44" className="mt-3 h-auto w-full" role="img" aria-label={`Score ${score}, cut-off 100`}>
        <title>{`Score ${score}, cut-off 100`}</title>
        <rect x={4} y={14} width={352} height={12} rx={6} className="text-muted-foreground" fill="currentColor" fillOpacity={0.18} />
        <rect x={4} y={14} width={Math.max(6, (Math.min(300, score) / 300) * 352)} height={12} rx={6} fill={high ? RED : 'hsl(155 60% 40%)'} />
        <line x1={121.3} x2={121.3} y1={8} y2={32} stroke="currentColor" strokeWidth={2} /><text x={121.3} y={42} textAnchor="middle" fontSize={10} fill="currentColor">100</text><text x={352} y={42} textAnchor="end" fontSize={10} fill="currentColor">300+</text>
      </svg>
      <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_2fr]"><Stat label="Score" value={score} tone={high ? RED : undefined} /><Toggle label="Flooding at least once" on={flood} onChange={setFlood} hint="Noted, no points on this chart" /></div>
      <div className="mt-3"><Verdict tone={high || flood ? 'warn' : 'ok'} title={high ? 'Above 100: treat as heavy, check blood count and ferritin' : flood ? 'Under 100, but flooding counts on its own' : 'Not above 100'}>
        {PITEMS.filter((i) => c[i.k]).map((i) => `${c[i.k]} x ${PBAC[i.k]}`).join(' + ') || '0'} = {score}. A score of 100 stood for 80 mL with sensitivity and specificity over 80% in the first study (28 women); a later study found 97% sensitivity and only 7.5% specificity. So a low score is more useful than a high one, and her own account decides about treatment.
      </Verdict></div>
      <div className="mt-2"><Button variant="outline" onClick={() => { setC({}); setFlood(false); }}><RotateCcw className="h-4 w-4" /> Clear</Button></div>
    </Frame>
  );
}

/* ───────────── 6. hmb-options ───────────── */
const HC: HmbCtx = { vte: false, estrogenNo: false, bleeder: false, wantsPregnancy: false, onCoc: false, cavity: false, kidney: false };
function HmbTool() {
  const [c, setC] = useState<HmbCtx>(HC); const [ml, setMl] = useState(170); const [cr, setCr] = useState(0.8);
  const ctx = { ...c, kidney: cr > 1.4 };
  const t = (k: keyof HmbCtx) => (v: boolean) => setC((o) => ({ ...o, [k]: v }));
  const rank = { yes: 0, care: 1, no: 2 };
  const list = HMB.map((o) => ({ o, u: hmbCheck(o.id, ctx) })).sort((a, b) => rank[a.u.use] - rank[b.u.use]);
  const best = list.find((x) => x.u.use === 'yes');
  return (
    <Frame id="hmb-options" title="How much does each treatment cut?" sub="Bars show the range of loss reduction in trials. Set her limits and the list reorders." src={['cy-aafpaub', 'cy-cochhmb', 'cy-eclipse', 'cy-txalabel', 'cy-lukes']}>
      <Presets items={[{ l: 'No limits', v: HC }, { l: 'Trying to conceive', v: { ...HC, wantsPregnancy: true } }, { l: 'Past clot', v: { ...HC, vte: true } }, { l: 'Von Willebrand disease', v: { ...HC, bleeder: true } }]} onPick={(v) => { setC(v); setCr(0.8); }} />
      <div className="grid gap-2 sm:grid-cols-2">
        <Toggle label="Wants pregnancy now" on={c.wantsPregnancy} onChange={t('wantsPregnancy')} /><Toggle label="Past or current clot" on={c.vte} onChange={t('vte')} />
        <Toggle label="No estrogen" hint="Migraine with aura, smoker over 35, hypertension" on={c.estrogenNo} onChange={t('estrogenNo')} /><Toggle label="Bleeding disorder" on={c.bleeder} onChange={t('bleeder')} />
        <Toggle label="Already on a combined pill" on={c.onCoc} onChange={t('onCoc')} /><Toggle label="Cavity distorted" on={c.cavity} onChange={t('cavity')} />
        <Slider label="Loss per cycle now" value={ml} min={60} max={400} step={10} unit=" mL" onChange={setMl} hint="Heavy in trials: over 80 mL" /><Slider label="Creatinine" value={cr} min={0.4} max={7} step={0.1} unit=" mg/dL" onChange={setCr} />
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        {list.map(({ o, u }) => (
          <div key={o.id} className={cn('rounded-xl border p-2.5 text-sm', u.use === 'no' && 'opacity-60')}>
            <div className="flex items-start justify-between gap-2"><span className="font-semibold">{o.name}</span><Tag use={u.use} /></div>
            <svg viewBox="0 0 340 26" className="mt-1 h-auto w-full" role="img" aria-label={`${o.name}: ${o.lo} to ${o.hi} percent less`}>
              <title>{`${o.name}: ${o.lo} to ${o.hi} percent less`}</title>
              <rect x={0} y={6} width={340} height={10} rx={5} className="text-muted-foreground" fill="currentColor" fillOpacity={0.15} />
              <rect x={o.lo * 3.4 - (o.lo === o.hi ? 4 : 0)} y={6} width={Math.max(8, (o.hi - o.lo) * 3.4)} height={10} rx={5} fill={USE[u.use].c} />
              <text x={Math.min(300, o.lo * 3.4)} y={25} fontSize={9} fill="currentColor">{o.lo === o.hi ? `about ${o.lo}%` : `${o.lo} to ${o.hi}%`}</text>
            </svg>
            <div className="text-muted-foreground">{o.id === 'txa' ? `${txaRenal(cr)}, up to 5 days of menses` : o.dose}. Her {ml} mL would become {o.lo === o.hi ? `about ${Math.round(ml * (1 - o.lo / 100))}` : `${Math.round(ml * (1 - o.hi / 100))} to ${Math.round(ml * (1 - o.lo / 100))}`} mL. {u.use === 'yes' ? o.note : `${u.why.charAt(0).toUpperCase()}${u.why.slice(1)}.`}</div>
            {o.ml && <div className="text-xs text-muted-foreground">Against placebo (Cochrane): {Math.abs(o.ml[0]).toFixed(0)} mL less, 95% CI {Math.abs(o.ml[1]).toFixed(0)} less to {o.ml[2] > 0 ? `${o.ml[2].toFixed(0)} more` : `${Math.abs(o.ml[2]).toFixed(o.ml[2] > -1 ? 2 : 0)} less`}.</div>}
          </div>
        ))}
      </div>
      <div className="mt-3"><Verdict tone={best ? 'ok' : 'warn'} title={best ? `Start with: ${best.o.name}` : 'No clean option: weigh the ones marked with care'}>
        ECLIPSE, 571 women: 64% kept the IUD for 2 years, 38% kept other medical treatment. One more woman stays on treatment for every {Math.ceil(nnt(0.64, 0.38))} given the IUD (1 / 0.26 = {nnt(0.64, 0.38).toFixed(1)}). Check ferritin whatever you choose.
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 7. acute-aub ───────────── */
const AC: AcuteIn = { pregnant: false, unstable: false, estrogenNo: false, clot: false, lesion: false, kg: 70 };
function AcuteTool() {
  const [a, setA] = useState<AcuteIn>(AC);
  const t = (k: keyof AcuteIn) => (v: boolean) => setA((o) => ({ ...o, [k]: v }));
  const r = acutePlan(a);
  const tablets = !a.pregnant && !a.unstable;
  return (
    <Frame id="acute-aub" title="Acute heavy bleeding" sub="Two questions set the regimen: is she stable, and can she take estrogen?" src={['cy-acute13', 'cy-aafpaub', 'cy-munro06', 'cy-devore', 'cy-febrasgo']}>
      <Presets items={[{ l: 'Stable, 15 years', v: { ...AC, kg: 52 } }, { l: 'Pale and hypotensive', v: { ...AC, unstable: true } }, { l: 'Past pulmonary embolism', v: { ...AC, clot: true } }, { l: 'Prolapsing fibroid, shock', v: { ...AC, unstable: true, lesion: true } }, { l: 'hCG positive', v: { ...AC, pregnant: true } }]} onPick={setA} />
      <div className="grid gap-2 sm:grid-cols-2">
        <Toggle label="hCG positive" on={a.pregnant} onChange={t('pregnant')} /><Toggle label="Unstable" hint="Tachycardia, hypotension, syncope" on={a.unstable} onChange={t('unstable')} />
        <Toggle label="Past or current clot" on={a.clot} onChange={t('clot')} /><Toggle label="Other reason against estrogen" hint="Stroke, migraine with aura, breast cancer" on={a.estrogenNo} onChange={t('estrogenNo')} />
        <Toggle label="Lesion in the cavity or cervix" on={a.lesion} onChange={t('lesion')} /><Slider label="Weight" value={a.kg} min={35} max={140} unit=" kg" onChange={(v) => setA((o) => ({ ...o, kg: v }))} />
      </div>
      <div className="mt-3"><Verdict tone={r.tone} title={r.title}>{a.pregnant ? 'None of the hormone regimens apply.' : a.clot || a.estrogenNo ? 'Estrogen is out, so the progestin carries the treatment.' : 'Estrogen is allowed. It rebuilds the denuded lining; the progestin then holds it.'}</Verdict></div>
      <ol className="mt-3 space-y-2">
        {r.steps.map((s, i) => <li key={s.t} className="flex gap-2 rounded-xl border p-2.5 text-sm"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{i + 1}</span><span><b>{s.t}.</b> <span className="text-muted-foreground">{s.b}</span></span></li>)}
      </ol>
      {tablets && (
        <Plot h={130} x={[0, 29]} y={[0, 4]} xTicks={[1, 7, 14, 21, 28]} yTicks={[0, 1, 3]} xLabel="Day of treatment" yLabel="Tablets a day" title="Tablet schedule over 28 days">
          {(sx, sy) => <g>{Array.from({ length: 28 }, (_, i) => { const n = i < 7 ? 3 : 1; return <rect key={i} x={sx(i + 1) - 4} width={8} y={sy(n)} height={sy(0) - sy(n)} rx={2} fill={i < 7 ? RED : PINK} fillOpacity={0.8} />; })}<line x1={sx(3)} x2={sx(3)} y1={14} y2={94} stroke="currentColor" strokeDasharray="3 3" /><text x={sx(3) + 3} y={22} fontSize={9} fill="currentColor">bleeding stops, median day 3</text></g>}
        </Plot>
      )}
    </Frame>
  );
}

/* ───────────── 8. fibroid-mapper ───────────── */
type Site = 'fundus' | 'left' | 'right' | 'cervix';
interface Fib { id: number; site: Site; cm: number; pos: number }
const SITE: Record<Site, { p: [number, number]; n: [number, number]; l: string }> = {
  fundus: { p: [180, 85], n: [0, -1], l: 'Fundus' }, left: { p: [134, 122], n: [-0.97, -0.24], l: 'Left wall' }, right: { p: [226, 122], n: [0.97, -0.24], l: 'Right wall' }, cervix: { p: [156, 246], n: [-1, 0], l: 'Cervix' },
};
const K = 9; // px per cm
const typeOf = (f: Fib) => (f.site === 'cervix' ? '8' : figoType(f.cm, f.pos));
function place(f: Fib) {
  const { p, n } = SITE[f.site]; const g = fibroidGeometry(f.cm, f.pos); const r = g.r * K;
  if (f.site === 'cervix') return { x: p[0] - r * 0.4, y: p[1], r };
  const s = clamp((g.c / g.wall - 0.35) / 0.3, 0, 1); const d = g.c * K * (1 - s) + (44 + (g.c - g.wall) * K) * s; // near the outside, measure from the serosa
  const t = typeOf(f); const pull = t === '7' ? 11 : t === '0' ? -10 : 0; // leave room for the stalk
  return { x: p[0] + n[0] * (d + pull), y: p[1] + n[1] * (d + pull), r };
}
const FSTART: Fib[] = [{ id: 1, site: 'right', cm: 3, pos: 22 }, { id: 2, site: 'fundus', cm: 6, pos: 72 }, { id: 3, site: 'left', cm: 3, pos: 50 }];
function FibroidMapper() {
  const [list, setList] = useState<Fib[]>(FSTART); const [sel, setSel] = useState(1); const next = useRef(10);
  const cur = list.find((f) => f.id === sel) ?? list[0];
  const upd = (x: Partial<Fib>) => setList((l) => l.map((f) => (f.id === cur?.id ? { ...f, ...x } : f)));
  const add = () => { const id = next.current++; setList((l) => [...l, { id, site: 'fundus', cm: 4, pos: 50 }]); setSel(id); };
  const type = cur ? typeOf(cur) : '4';
  const routes = cur ? (type === '8' ? [{ n: 'Surgery planned for the site', ok: 'care' as const, why: 'cervical fibroids lie close to the ureter and uterine artery' }, { n: 'Hysterectomy', ok: 'yes' as const, why: 'ends the problem and childbearing' }] : fibroidRoutes(type, cur.cm)) : [];
  const symptoms = cur ? (type === '8' ? ['pressure on bladder or rectum', 'pain with sex', 'obstructed labor'] : fibroidSymptoms(type, cur.cm)) : [];
  const name = type.includes('-') ? type.split('-').map((t) => FIGO_TEXT[t]).join('; also: ') : FIGO_TEXT[type];
  const rims = list.map((f) => { const t = typeOf(f); if (/^[016789]$/.test(t)) return null; const c = place(f); return <circle key={f.id} cx={c.x} cy={c.y} r={c.r + (t === '5' || t.includes('-') ? 3 : 8)} fill="hsl(12 42% 70%)" stroke="currentColor" strokeOpacity={0.35} />; });
  return (
    <Frame id="fibroid-mapper" title="Fibroid mapper" sub="Place a fibroid, slide it from the cavity to the outside, change its size. The FIGO type, the symptoms and the instruments that can reach it follow." src={['cy-figo23', 'cy-pritts', 'cy-rfa', 'cy-jamafib']}>
      <Presets<{ l: Fib[]; s: number }> items={[{ l: 'Three common ones', v: { l: FSTART, s: 1 } }, { l: 'Type 0 on a stalk', v: { l: [{ id: 1, site: 'fundus', cm: 2.5, pos: 0 }], s: 1 } }, { l: 'Transmural 2-5', v: { l: [{ id: 1, site: 'left', cm: 9, pos: 50 }], s: 1 } }, { l: 'Outside on a stalk', v: { l: [{ id: 1, site: 'fundus', cm: 7, pos: 100 }], s: 1 } }]} onPick={(v) => { setList(v.l); setSel(v.s); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <Uterus vb="-60 -65 480 362" label={`Uterus with ${list.length} fibroid${list.length === 1 ? '' : 's'}`} under={rims}>
          {list.map((f, i) => {
            const c = place(f); const t = typeOf(f); const on = f.id === cur?.id; const s = SITE[f.site];
            const stalk = t === '7' ? [s.p[0] + s.n[0] * 44, s.p[1] + s.n[1] * 44] : t === '0' ? s.p : null;
            return (
              <g key={f.id} onClick={() => setSel(f.id)} style={{ cursor: 'pointer' }}>
                {stalk && <line x1={stalk[0]} y1={stalk[1]} x2={c.x} y2={c.y} stroke="hsl(20 45% 45%)" strokeWidth={9} strokeLinecap="round" />}
                <circle cx={c.x} cy={c.y} r={c.r} fill="hsl(28 42% 82%)" stroke={on ? 'hsl(var(--primary))' : 'hsl(20 45% 42%)'} strokeWidth={on ? 3.5 : 1.8} />
                {[0.72, 0.45].map((q) => <path key={q} d={`M${c.x - c.r * q},${c.y} a${c.r * q},${c.r * q * 0.8} 0 1 1 ${c.r * q * 0.4},${c.r * q * 0.7}`} fill="none" stroke="hsl(20 45% 50%)" strokeOpacity={0.6} strokeWidth={1.2} />)}
                <text x={c.x} y={c.y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill="hsl(20 60% 20%)">{t}</text>
                <title>{`Fibroid ${i + 1}, type ${t}`}</title>
              </g>
            );
          })}
        </Uterus>
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {list.map((f, i) => <button key={f.id} type="button" aria-pressed={f.id === cur?.id} onClick={() => setSel(f.id)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', f.id === cur?.id && 'border-primary bg-primary text-primary-foreground')}>{i + 1}: type {typeOf(f)}</button>)}
            <Button variant="outline" className="px-2.5 py-1 text-xs" disabled={list.length >= 5} onClick={add}><Plus className="h-3.5 w-3.5" /> Add</Button>
            <Button variant="ghost" className="px-2 py-1 text-xs" disabled={list.length <= 1} onClick={() => { const rest = list.filter((f) => f.id !== cur?.id); setList(rest); if (rest[0]) setSel(rest[0].id); }}><Trash2 className="h-3.5 w-3.5" /> Remove</Button>
          </div>
          {cur && <>
            <Segmented label="Site" value={cur.site} options={(Object.keys(SITE) as Site[]).map((v) => ({ v, l: SITE[v].l }))} onChange={(v) => upd({ site: v })} />
            <Slider label="Size" value={cur.cm} min={1} max={10} step={0.5} unit=" cm" onChange={(v) => upd({ cm: v })} />
            {cur.site !== 'cervix' && <Slider label="Position" value={cur.pos} min={0} max={100} onChange={(v) => upd({ pos: v })} hint="0 = in the cavity, 50 = mid-wall, 100 = outside" />}
          </>}
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone="info" title={`FIGO type ${type}: ${name}`}>Expect: {symptoms.join('; ')}.{type.includes('-') && ' It touches both surfaces, so both numbers are given, cavity side first.'}</Verdict>
        <div className="grid gap-2 sm:grid-cols-2">{routes.map((x) => <Item key={x.n} title={x.n} right={<Tag use={x.ok} />}>{x.why.charAt(0).toUpperCase() + x.why.slice(1)}.</Item>)}</div>
        <p className="text-xs text-muted-foreground">With several fibroids, treat the one that explains the symptom. Before pregnancy only a fibroid in the cavity has clear evidence for removal.</p>
      </div>
    </Frame>
  );
}

/* ───────────── 9. fibroid-choice ───────────── */
const FC: FibIn = { problem: 'bleed', cavity: false, big: false, future: false, clot: false, bone: false, over50: false };
function FibroidChoice() {
  const [f, setF] = useState<FibIn>(FC);
  const t = (k: keyof FibIn) => (v: boolean) => setF((o) => ({ ...o, [k]: v }));
  const o = fibroidOptions(f); const rank = { yes: 0, care: 1, no: 2 };
  const drugs: [string, number, number][] = [['Relugolix combination, LIBERTY 1', 73, 19], ['Relugolix combination, LIBERTY 2', 71, 15], ['Elagolix + add-back, UF-1', 68.5, 8.7], ['Elagolix + add-back, UF-2', 76.5, 10], ['Linzagolix 200 + add-back, PRIMROSE 1 (EU)', 75.5, 35], ['Linzagolix 200 + add-back, PRIMROSE 2 (EU)', 93.9, 29.4]];
  return (
    <Frame id="fibroid-choice" title="Fibroid treatment chooser" sub="Start from what bothers her and what she plans." src={['cy-liberty', 'cy-elarisuf', 'cy-primrose', 'cy-myfembree', 'cy-femme', 'cy-femme4', 'cy-rfa', 'cy-morcel', 'cy-lupron', 'cy-pritts']}>
      <Presets items={[{ l: '42, heavy bleeding', v: FC }, { l: '34, wants a child', v: { ...FC, problem: 'fertility' as const, cavity: true, future: true } }, { l: '45, bladder pressure', v: { ...FC, problem: 'bulk' as const, big: true } }, { l: 'Chance finding', v: { ...FC, problem: 'none' as const } }, { l: '52, past clot', v: { ...FC, clot: true, over50: true } }]} onPick={setF} />
      <Segmented label="Main problem" value={f.problem} options={[{ v: 'bleed', l: 'Bleeding' }, { v: 'bulk', l: 'Pressure' }, { v: 'fertility', l: 'Fertility' }, { v: 'none', l: 'None' }]} onChange={(v) => setF((x) => ({ ...x, problem: v, future: v === 'fertility' ? true : x.future }))} />
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Toggle label="A fibroid distorts the cavity" on={f.cavity} onChange={t('cavity')} /><Toggle label="Largest over 7 cm" on={f.big} onChange={t('big')} />
        <Toggle label="Wants pregnancy later" on={f.future} onChange={t('future')} /><Toggle label="Past clot, or smoker over 35, or uncontrolled hypertension" on={f.clot} onChange={t('clot')} />
        <Toggle label="Osteoporosis" on={f.bone} onChange={t('bone')} /><Toggle label="Over 50 or after menopause" on={f.over50} onChange={t('over50')} />
      </div>
      {f.over50 && <div className="mt-3"><Verdict tone="warn" title="Over 50: sample the lining if she bleeds, and no power morcellation">Growth after menopause is planned for as possible sarcoma. Unexpected leiomyosarcoma turns up in under 1 to 13 of 10,000 operations, more often with age.</Verdict></div>}
      <div className="mt-3 grid gap-2 sm:grid-cols-2" aria-live="polite">{[...o].sort((a, b) => rank[a.ok] - rank[b.ok]).map((x) => <Item key={x.n} title={x.n} right={<Tag use={x.ok} />}>{x.d}</Item>)}</div>
      {f.problem === 'bleed' && (
        <div className="mt-3 rounded-xl border p-3">
          <div className="text-sm font-semibold">Women whose loss fell below 80 mL and by half, 24 weeks</div>
          {drugs.map(([n, d, p]) => (
            <div key={n} className="mt-2 text-xs"><div className="flex justify-between gap-2"><span>{n}</span><span className="shrink-0 tabular-nums">{d}% vs {p}%, treat {(100 / (d - p)).toFixed(1)}</span></div>
              <div className="relative mt-0.5 h-2.5 rounded-full bg-muted"><div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${d}%`, background: PINK }} /><div className="absolute inset-y-0 left-0 rounded-full border-r-2 border-background" style={{ width: `${p}%`, background: 'hsl(220 10% 55%)' }} /></div></div>
          ))}
          <p className="mt-2 text-xs text-muted-foreground">Grey: placebo. &quot;Treat&quot; is the number needed for one more responder. These trials are not head to head.</p>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 10. endo-map ───────────── */
const ESITES: { id: string; l: string; x: number; y: number; sym: string; sign: string; scan: string; act: string }[] = [
  { id: 'ovary', l: 'Ovary', x: 222, y: 104, sym: 'Dull one-sided pain, or nothing at all.', sign: 'Adnexal fullness, little mobility.', scan: 'Endometrioma: even ground-glass echoes, no inner blood flow. Both ovaries drawn together ("kissing") means adhesions.', act: 'If you operate, strip the wall: drainage alone recurs. Count the cost in ovarian reserve first.' },
  { id: 'usl', l: 'Uterosacral ligament', x: 262, y: 176, sym: 'Deep pain with sex, low back pain during menses.', sign: 'Tender nodule behind the cervix on rectovaginal examination. Examine during menses if you can.', scan: 'Dark thickening beside the cervix.', act: 'Hormones first. Excision by an experienced surgeon: the ureter runs close by.' },
  { id: 'pod', l: 'Pouch of Douglas', x: 246, y: 206, sym: 'Pain with sex and with bowel movements during menses.', sign: 'Fixed, retroverted uterus.', scan: 'Negative sliding sign: uterus and rectum move as one.', act: 'A sealed pouch scores 40 points on its own. Plan with a bowel surgeon.' },
  { id: 'bowel', l: 'Rectum and sigmoid', x: 284, y: 118, sym: 'Painful bowel movements, bloating, sometimes cyclic rectal bleeding.', sign: 'Often none; high nodule on rectal examination.', scan: 'Dark nodule in the muscle layer. MRI maps its length and depth.', act: 'Exclude bowel disease when bleeding is not cyclic. Shave, disc or segment resection by a team.' },
  { id: 'bladder', l: 'Bladder', x: 96, y: 190, sym: 'Painful urination and urgency with menses, sometimes blood in urine. Cultures stay negative.', sign: 'Tender anterior vaginal wall.', scan: 'Nodule in the bladder wall behind the uterus. Check the kidneys: a blocked ureter can be silent.', act: 'Hormones, or partial removal of the wall for resistant pain.' },
  { id: 'myo', l: 'Uterine muscle', x: 146, y: 140, sym: 'Heavy, painful periods, often after 35: adenomyosis.', sign: 'Enlarged, round, tender, soft uterus.', scan: 'Direct: cysts in the muscle, bright islands, lines or buds under the lining. Indirect: globular shape, one thick wall, fan-shaped shadows, broken junctional zone.', act: 'Levonorgestrel IUD first, dienogest next. Hysterectomy cures.' },
  { id: 'peri', l: 'Peritoneum', x: 178, y: 80, sym: 'Any pelvic pain, or infertility alone.', sign: 'Normal examination.', scan: 'Nothing: superficial disease does not show.', act: 'Treat on the story. A normal scan is no reason to stop.' },
  { id: 'scar', l: 'Cesarean scar', x: 40, y: 150, sym: 'A lump near the scar that swells and hurts with each period.', sign: 'Firm tender nodule in the abdominal wall.', scan: 'Irregular dark mass on surface ultrasound.', act: 'Wide excision usually cures.' },
];
function EndoMap() {
  const [id, setId] = useState('usl'); const [seen, setSeen] = useState<string[]>(['usl']); const [view, setView] = useState<'sym' | 'sign' | 'scan' | 'act'>('sym');
  const s = ESITES.find((x) => x.id === id)!;
  const go = (k: string) => { setId(k); setSeen((o) => (o.includes(k) ? o : [...o, k])); };
  return (
    <Frame id="endo-map" title="Where it sits, what it does" sub="Pelvis from the side, front to the left. Tap a site." src={['cy-eshre22', 'cy-acog11', 'cy-musa', 'cy-classif']}>
      <div className="grid gap-4 md:grid-cols-2">
        <svg viewBox="0 0 360 290" className="h-auto w-full" role="img" aria-label={`Side view of the pelvis, selected site: ${s.l}`}>
          <title>{`Side view of the pelvis, selected site: ${s.l}`}</title>
          <path d="M34 20 C28 80 30 150 46 214" fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={5} />
          <ellipse cx={60} cy={222} rx={13} ry={24} fill="hsl(45 30% 80%)" stroke="currentColor" strokeOpacity={0.4} transform="rotate(24 60 222)" />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={318 + Math.sin(i * 0.75) * 14} y={48 + i * 36} width={24} height={30} rx={5} fill="hsl(45 30% 80%)" stroke="currentColor" strokeOpacity={0.35} />)}
          <path d="M300 30 C268 60 312 92 290 122 C272 150 292 190 268 218 C258 236 254 254 252 278" fill="none" stroke="hsl(25 45% 55%)" strokeWidth={24} strokeLinecap="round" strokeOpacity={0.75} />
          <path d="M78 196 C76 164 128 166 140 186 C144 206 118 220 98 218 C86 216 78 208 78 196 Z" fill="hsl(50 75% 70%)" stroke="hsl(45 50% 40%)" strokeWidth={3} />
          <path d="M104 218 L108 278" stroke="hsl(45 50% 45%)" strokeWidth={5} />
          <path d="M222 206 C206 190 198 178 184 160 C190 124 168 88 138 90 C106 92 98 128 124 148 C150 166 172 180 196 216 C202 226 226 222 222 206 Z" fill={WALL} fillOpacity={0.75} stroke="currentColor" strokeOpacity={0.4} />
          <path d="M134 116 C152 130 176 164 208 212" fill="none" stroke={LINING} strokeWidth={5} strokeLinecap="round" />
          <path d="M202 214 C196 240 190 258 186 280 M220 214 C216 240 212 258 208 280" fill="none" stroke="hsl(340 40% 55%)" strokeWidth={4} />
          <path d="M150 92 C176 66 206 70 216 88" fill="none" stroke={WALL} strokeWidth={6} strokeLinecap="round" /><ellipse cx={222} cy={104} rx={19} ry={13} fill="hsl(35 45% 75%)" stroke="currentColor" strokeOpacity={0.4} />
          <path d="M222 202 Q270 178 320 152" fill="none" stroke="hsl(280 35% 55%)" strokeWidth={4} strokeDasharray="7 3" />
          <path d="M52 168 Q90 148 124 156 M186 160 Q214 196 240 214 Q258 196 268 160" fill="none" stroke="hsl(200 50% 50%)" strokeWidth={2} />
          <g fontSize={9} fill="currentColor" className="text-muted-foreground"><text x={90} y={206}>bladder</text><text x={128} y={112}>uterus</text><text x={300} y={20}>bowel</text><text x={322} y={42}>sacrum</text><text x={160} y={272}>vagina</text></g>
          {ESITES.map((e) => <g key={e.id} onClick={() => go(e.id)} style={{ cursor: 'pointer' }}><circle cx={e.x} cy={e.y} r={15} fill="transparent" /><circle cx={e.x} cy={e.y} r={e.id === id ? 9 : 6.5} fill={e.id === id ? 'hsl(300 65% 42%)' : 'hsl(300 55% 55%)'} stroke="white" strokeWidth={1.8} />{seen.includes(e.id) && e.id !== id && <path d={`M${e.x - 3},${e.y} l2,2.5 l4,-5`} fill="none" stroke="white" strokeWidth={1.6} />}</g>)}
        </svg>
        <div>
          <div className="flex flex-wrap gap-1.5">{ESITES.map((e) => <button key={e.id} type="button" aria-pressed={e.id === id} onClick={() => go(e.id)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', e.id === id ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>{e.l}</button>)}</div>
          <div className="mt-3"><Segmented value={view} options={[{ v: 'sym', l: 'Symptom' }, { v: 'sign', l: 'Sign' }, { v: 'scan', l: 'Scan' }, { v: 'act', l: 'Action' }]} onChange={setView} /></div>
          <div className="mt-2 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite"><b>{s.l}.</b> {s[view]}</div>
          <p className="mt-2 text-xs text-muted-foreground">{seen.length} of {ESITES.length} sites seen. Rare sites carry the same clock: shoulder pain (diaphragm) or a collapsed lung with each period.</p>
        </div>
      </div>
      <div className="mt-3"><Verdict tone="info" title="The story is enough to start">ACOG 2026: symptoms, examination or both suffice for hormonal treatment. Ultrasound comes first among images, MRI maps deep disease, and no blood or urine marker is to be used.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 11. dysmenorrhea-lab ───────────── */
const DYS: DysIn = { onset: 'early', worse: false, between: false, sex: false, bleed: false, family: false, failed: false };
function DysLab() {
  const [start, setStart] = useState(8); const [drug, setDrug] = useState(true); const [d, setD] = useState<DysIn>(DYS);
  const t = (k: keyof DysIn) => (v: boolean) => setD((o) => ({ ...o, [k]: v }));
  const hrs = Array.from({ length: 97 }, (_, i) => i - 24);
  const cut = Math.round(100 * (1 - pgArea(drug ? start : null) / pgArea(null)));
  const peak = Math.round(Math.max(...hrs.map((h) => pgLevel(h, drug ? start : null))));
  const c = dysClass(d);
  return (
    <Frame id="dysmenorrhea-lab" title="Period pain lab" sub="Move the first tablet and watch the prostaglandins. Then decide whether this is primary pain at all." src={['cy-aafpdys', 'cy-cochnsaid', 'cy-cmaj', 'cy-eshre22']}>
      <Plot h={210} x={[-24, 72]} y={[0, 108]} xTicks={[-24, 0, 24, 48, 72]} yTicks={[0, 50, 100]} xLabel="Hours from the start of bleeding" yLabel="Prostaglandin, relative" title="Schematic prostaglandin level with and without an NSAID">
        {(sx, sy) => (
          <g>
            <rect x={sx(0)} y={14} width={sx(72) - sx(0)} height={160} fill={RED} fillOpacity={0.05} />
            <line x1={sx(-24)} x2={sx(72)} y1={sy(45)} y2={sy(45)} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="4 3" /><text x={sx(71)} y={sy(45) - 4} textAnchor="end" fontSize={9} fill="currentColor">cramps felt above here</text>
            <path d={pathOf(hrs.map((h) => [h, pgLevel(h, null)]), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} strokeDasharray="5 4" />
            {drug && <><path d={pathOf(hrs.map((h) => [h, pgLevel(h, start)]), sx, sy)} fill="none" stroke={PINK} strokeWidth={3} />{[0, 8, 16, 24, 32, 40, 48].map((k) => start + k).filter((x) => x <= 60).map((x) => <path key={x} d={`M${sx(x)},${sy(0)} l-4,-8 h8 z`} fill="hsl(205 75% 45%)" />)}<text x={sx(start)} y={sy(0) - 11} textAnchor="middle" fontSize={9} fill="currentColor">first dose</text></>}
          </g>
        )}
      </Plot>
      <div className="grid gap-3 sm:grid-cols-2"><Toggle label="Ibuprofen 800 mg, then 400 to 800 mg every 8 hours" on={drug} onChange={setDrug} /><Slider label="First dose" value={start} min={-24} max={30} step={2} unit=" h" onChange={setStart} hint="Negative = before the bleed" /></div>
      <div className="mt-3 grid grid-cols-2 gap-2"><Stat label="Exposure cut in this model" value={`${cut}%`} tone={PINK} /><Stat label="Highest level reached" value={peak} /></div>
      <div className="mt-3"><Verdict tone={!drug ? 'info' : start <= -8 ? 'ok' : start <= 2 ? 'info' : 'warn'} title={!drug ? 'No drug: the full wave' : start <= -8 ? 'Before the bleed: the enzyme is blocked when production starts' : start <= 2 ? 'At first bleeding: good when the date is not predictable' : 'Late: the prostaglandins are already there'}>An NSAID stops new prostaglandin and does not remove what has been made. Take it 1 to 2 days before the bleed and for 2 to 3 days into it. In trials 45 to 53% had good relief against 18% on placebo.</Verdict></div>
      <h4 className="mt-5 font-semibold">Primary or secondary?</h4>
      <div className="mt-2 space-y-2">
        <Segmented label="Onset" value={d.onset} options={[{ v: 'menarche', l: 'First period' }, { v: 'early', l: '6-12 months later' }, { v: 'late', l: 'Years later' }]} onChange={(v) => setD((o) => ({ ...o, onset: v }))} />
        <div className="grid grid-cols-2 gap-1.5"><Toggle label="Getting worse" on={d.worse} onChange={t('worse')} /><Toggle label="Pain between periods" on={d.between} onChange={t('between')} /><Toggle label="Pain with sex" on={d.sex} onChange={t('sex')} /><Toggle label="Abnormal bleeding" on={d.bleed} onChange={t('bleed')} /><Toggle label="Family history" on={d.family} onChange={t('family')} /><Toggle label="No relief after 3 months" on={d.failed} onChange={t('failed')} /></div>
        <Verdict tone={c.secondary ? 'warn' : 'ok'} title={c.secondary ? 'Look for a secondary cause' : 'Fits primary dysmenorrhea: treat now, no pelvic examination needed'}>
          {c.secondary ? `Because of: ${c.flags.join('; ')}. Ultrasound next${d.onset === 'menarche' ? ', with obstruction of the uterus or vagina in mind (see anomalies)' : ''}. A normal scan still leaves endometriosis, so start hormones on suspicion.` : 'Scheduled NSAID, a combined pill or other hormone, or both. Review at 3 months. Number needed to treat: 3 for NSAIDs, 5 for combined pills in adolescents.'}
        </Verdict>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">The curve teaches timing. It is a model, not measured data.</p>
    </Frame>
  );
}

/* ───────────── 12. pain-ladder ───────────── */
const PL0: PainIn = { tried: 'none', wantsPregnancy: false, estrogenNo: false, bone: false, teen: false, endometrioma: false };
const RESP: [string, number, number][] = [['Relugolix combination, SPIRIT 1', 75, 27], ['Relugolix combination, SPIRIT 2', 75, 30], ['Elagolix 150 mg daily, EM-I', 46.4, 19.6], ['Elagolix 150 mg daily, EM-II', 43.4, 22.7], ['Elagolix 200 mg twice daily, EM-I', 75.8, 19.6], ['Elagolix 200 mg twice daily, EM-II', 72.4, 22.7]];
const BONE: [string, number][] = [['Leuprolide alone', 3.2], ['Elagolix 200 mg twice daily', 2.6], ['Relugolix combination', 0.7], ['Elagolix 150 mg', 0.7], ['Leuprolide + add-back', 0.3]];
function PainLadder() {
  const [p, setP] = useState<PainIn>(PL0);
  const t = (k: keyof PainIn) => (v: boolean) => setP((o) => ({ ...o, [k]: v }));
  const steps = painPlan(p);
  return (
    <Frame id="pain-ladder" title="Endometriosis ladder" sub="What she has tried and what she plans decide the next rung. Each rung shows what it costs in bone and hot flushes." src={['cy-eshre22', 'cy-spirit', 'cy-elarisem', 'cy-orilissa', 'cy-myfembree', 'cy-lupron', 'cy-marcoux', 'cy-neta', 'cy-preempt']}>
      <Presets items={[{ l: 'New diagnosis', v: PL0 }, { l: 'Pill failed', v: { ...PL0, tried: 'first' as const } }, { l: 'Wants a child', v: { ...PL0, tried: 'first' as const, wantsPregnancy: true } }, { l: 'Osteoporosis', v: { ...PL0, tried: 'first' as const, bone: true } }, { l: 'All drugs failed', v: { ...PL0, tried: 'second' as const, endometrioma: true } }]} onPick={setP} />
      <Segmented label="Tried so far" value={p.tried} options={[{ v: 'none', l: 'Nothing' }, { v: 'first', l: 'NSAID + pill or progestin' }, { v: 'second', l: 'Antagonist too' }]} onChange={(v) => setP((o) => ({ ...o, tried: v }))} />
      <div className="mt-2 grid grid-cols-2 gap-1.5"><Toggle label="Wants pregnancy now" on={p.wantsPregnancy} onChange={t('wantsPregnancy')} /><Toggle label="No estrogen" on={p.estrogenNo} onChange={t('estrogenNo')} /><Toggle label="Osteoporosis" on={p.bone} onChange={t('bone')} /><Toggle label="Under 18" on={p.teen} onChange={t('teen')} /><Toggle label="Endometrioma on scan" on={p.endometrioma} onChange={t('endometrioma')} /></div>
      <ol className="mt-3 space-y-2" aria-live="polite">
        {steps.map((s, i) => (
          <li key={s.t} className="rounded-xl border p-2.5 text-sm" style={{ marginLeft: `${Math.min(i, 3) * 6}px` }}>
            <div className="font-semibold">{i + 1}. {s.t}</div><div className="text-muted-foreground">{s.b}</div>
            <div className="mt-1 flex flex-wrap gap-1.5 text-xs"><span className="rounded-full bg-muted px-2 py-0.5">Bone: {s.bone}</span><span className="rounded-full bg-muted px-2 py-0.5">Hot flushes: {s.hot}</span></div>
          </li>
        ))}
      </ol>
      {p.endometrioma && <div className="mt-2"><Verdict tone="warn" title="Endometrioma">Hormones ease pain and do not clear the cyst. Remove it for pain, size, doubt about its nature or access to follicles, by cystectomy. Not routinely before IVF, because reserve falls with every operation.</Verdict></div>}
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border p-3"><div className="text-sm font-semibold">Period pain responders, drug vs placebo</div>
          {RESP.map(([n, d, c]) => <div key={n} className="mt-2 text-xs"><div className="flex justify-between gap-2"><span>{n}</span><span className="shrink-0 tabular-nums">{d}% vs {c}%</span></div><div className="relative mt-0.5 h-2.5 rounded-full bg-muted"><div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${d}%`, background: 'hsl(300 50% 52%)' }} /><div className="absolute inset-y-0 left-0 rounded-full border-r-2 border-background" style={{ width: `${c}%`, background: 'hsl(220 10% 55%)' }} /></div></div>)}
          <p className="mt-2 text-xs text-muted-foreground">SPIRIT at 24 weeks, Elaris at 3 months. Not head to head.</p></div>
        <div className="rounded-xl border p-3"><div className="text-sm font-semibold">Spine density lost in 6 months</div>
          {BONE.map(([n, b]) => <div key={n} className="mt-2 text-xs"><div className="flex justify-between gap-2"><span>{n}</span><span className="tabular-nums">-{b}%</span></div><div className="mt-0.5 h-2.5 rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${(b / 3.5) * 100}%`, background: 'hsl(38 80% 50%)' }} /></div></div>)}
          <p className="mt-2 text-xs text-muted-foreground">The larger of two trials where two exist. Caps: relugolix combination and elagolix 150 mg 24 months, elagolix 200 mg twice daily 6 months, leuprolide 12 months in all with add-back.</p></div>
      </div>
    </Frame>
  );
}

/* ───────────── 13. pain-sources ───────────── */
function PainSources() {
  return (
    <Sorter id="pain-sources" title="Where does the pain come from?" sub="Chronic pelvic pain usually has more than one source. Sort each finding." src={['cy-cpp25', 'cy-cpp21', 'cy-eshre22']}
      buckets={[{ id: 'gyn', label: 'Uterus or endometriosis', hue: 335 }, { id: 'mus', label: 'Muscle', hue: 25 }, { id: 'bla', label: 'Bladder', hue: 50 }, { id: 'bow', label: 'Bowel', hue: 130 }, { id: 'ner', label: 'Nerve', hue: 210 }, { id: 'cen', label: 'Sensitization', hue: 275 }]}
      items={[
        { text: 'One-finger pressure on the levator muscle reproduces her pain', bucket: 'mus', why: 'Pelvic floor myofascial pain. Physiotherapy first, trigger point injection if that stalls.' },
        { text: 'Pain grows as the bladder fills and eases after voiding; cultures negative', bucket: 'bla', why: 'Bladder pain syndrome. It often travels with endometriosis.' },
        { text: 'Tender nodule behind the cervix, worse during menses', bucket: 'gyn', why: 'A uterosacral lesion: deep endometriosis.' },
        { text: 'Belly tenderness that grows when she lifts her head off the table', bucket: 'mus', why: 'Carnett sign positive: the abdominal wall is the source, not an organ behind it. An entrapped nerve in the wall gives the same sign.' },
        { text: 'Cramps that ease or worsen with bowel movements, stool form changes', bucket: 'bow', why: 'Irritable bowel syndrome, present in at least 1 in 5 women with chronic pelvic pain.' },
        { text: 'Burning along the inner groin since a wide low transverse incision', bucket: 'ner', why: 'Ilioinguinal or iliohypogastric neuropathy. A local anesthetic block tests and treats.' },
        { text: 'Light touch hurts, pain now covers back and thighs, sleep is poor', bucket: 'cen', why: 'The nervous system has turned the volume up. SNRI or tricyclic, sleep, movement, cognitive behavioral therapy.' },
        { text: 'Heavy, painful periods with a round, tender uterus', bucket: 'gyn', why: 'Adenomyosis. Look for cysts and islands in the muscle on ultrasound.' },
        { text: 'Burning on one side that is worse sitting and gone on the toilet seat', bucket: 'ner', why: 'Pudendal pattern. A toilet seat takes the load off the nerve.' },
        { text: 'Weight loss, blood in stool and night-time diarrhea with pelvic pain', bucket: 'bow', why: 'These are alarm signs, not irritable bowel. Investigate for inflammatory bowel disease or cancer.' },
      ]} />
  );
}

export const TOOLS_CY: Record<string, () => ReactElement> = {
  'cycle-studio': () => <CycleStudio />,
  'fertile-window': () => <FertileTool />,
  'cycle-reader': () => <CycleReader />,
  'palm-coein': () => <PalmTool />,
  'pictorial-loss': () => <PadLoss />,
  'hmb-options': () => <HmbTool />,
  'acute-aub': () => <AcuteTool />,
  'fibroid-mapper': () => <FibroidMapper />,
  'fibroid-choice': () => <FibroidChoice />,
  'endo-map': () => <EndoMap />,
  'dysmenorrhea-lab': () => <DysLab />,
  'pain-ladder': () => <PainLadder />,
  'pain-sources': () => <PainSources />,
};
