/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as RKey, type ReactElement, type ReactNode } from 'react';
import { ArrowRight, Eye, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CIN3, CYTO_NAMES, GENES, GRADES, HPV_NAMES, ORADS_RISK, RFS5, SCENES_N,
  ccs, clamp, cxPlan, cxStage, discharge, ecClass, ecStage, firstTest, iota, lump, orads, oradsAction, pmb, pmbFactors, rankTumors, rfsAt, rmi, rng, roma, romaHigh, scene, scr, siteHit, story, uPoints,
  type Bx, type CcsIn, type ColpoGrade, type CxIn, type Cyto, type DisIn, type EcClass, type EcIn, type Gene, type Hist, type Hpv, type LumpIn, type MarkIn, type MassIn, type Path, type PmbIn, type Scene,
} from '@/lib/clinical/on';

const RED = 'hsl(352 72% 50%)';
const PINK = 'hsl(345 62% 72%)';
const PURPLE = 'hsl(285 45% 45%)';
const GREEN = 'hsl(150 55% 40%)';
const AMBER = 'hsl(36 85% 48%)';
const BLUE = 'hsl(212 70% 52%)';
const WALL = 'hsl(350 40% 66%)';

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
function Why({ items }: { items: string[] }) {
  return items.length ? <ul className="list-disc space-y-0.5 pl-4 text-sm text-muted-foreground">{items.map((w) => <li key={w}>{w}</li>)}</ul> : null;
}
/** 1000 women or 100 women as dots, the first n colored. */
function Dots({ total, n, color, label }: { total: 100 | 1000; n: number; color: string; label: string }) {
  const cols = total === 100 ? 25 : 50; const g = 360 / cols; const rows = total / cols;
  const k = Math.round(clamp(n, 0, total));
  return (
    <svg viewBox={`0 0 360 ${rows * g}`} className="h-auto w-full" role="img" aria-label={label}>
      <title>{label}</title>
      {Array.from({ length: total }, (_, i) => <circle key={i} cx={(i % cols) * g + g / 2} cy={Math.floor(i / cols) * g + g / 2} r={g * 0.34} fill={i < k ? color : 'currentColor'} fillOpacity={i < k ? 1 : 0.16} />)}
    </svg>
  );
}
function useTicker(on: boolean, cb: (dt: number) => void) {
  const f = useRef(cb);
  useEffect(() => { f.current = cb; });
  useEffect(() => {
    if (!on) return;
    let raf = 0; let last = performance.now();
    const step = (now: number) => { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!document.hidden) f.current(dt); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [on]);
}
const pct = (v: number) => (v >= 10 ? v.toFixed(0) : v >= 0.1 ? v.toFixed(1) : v.toFixed(3));

/* ───────────── 1. ccs-engine ───────────── */
const CCS0: CcsIn = { age: 38, hpv: 'h16', cyto: 'nilm', hist: 'unknown', self: false, preg: false, hiv: false, hyst: false };
const CCS_PRE: { l: string; v: CcsIn }[] = [
  { l: 'HPV 16, normal smear', v: CCS0 },
  { l: 'ASC-US, negative HPV 4 years ago', v: { ...CCS0, age: 33, hpv: 'any', cyto: 'ascus', hist: 'neg' } },
  { l: 'LSIL at 22', v: { ...CCS0, age: 22, hpv: 'none', cyto: 'lsil' } },
  { l: 'Pregnant with HSIL', v: { ...CCS0, age: 30, hpv: 'any', cyto: 'hsil', preg: true } },
  { l: 'Home swab, HPV 31', v: { ...CCS0, age: 36, hpv: 'other', cyto: 'none', self: true } },
];
const HPV_ROWS: Hpv[] = ['h16', 'h18', 'any', 'other', 'low'];
const CYTO_COLS: Cyto[] = ['nilm', 'ascus', 'lsil', 'hsil'];
const heat = (r: number) => (r >= 60 ? 0 : r >= 25 ? 14 : r >= 4 ? 38 : 150);
function CcsEngine() {
  const [s, setS] = useState<CcsIn>(CCS0);
  const set = (p: Partial<CcsIn>) => setS((q) => ({ ...q, ...p }));
  const canPreg = s.age <= 50 && !s.hyst;
  const v = { ...s, preg: s.preg && canPreg };
  const o = ccs(v);
  const lx = (r: number) => 14 + ((Math.log10(clamp(r, 0.1, 100)) + 1) / 3) * 332;
  const bands: [number, number, string, number][] = [[0.1, 4, 'return in 1 to 5 y', 150], [4, 25, 'colposcopy', 38], [25, 60, 'either', 14], [60, 100, 'excise', 0]];
  return (
    <Frame id="ccs-engine" title="Screening engine: from result to action" sub="Set the woman and her result. The engine finds the published risk of CIN 3 or worse and the rule that fires." src={['on-asccp19', 'on-geno24', 'on-risk20', 'on-acogcx26', 'on-hrsa']}>
      <Presets items={CCS_PRE} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={s.age} min={18} max={75} unit=" y" onChange={(age) => set({ age })} />
          <Segmented<Hpv> label="HPV test" value={s.hpv} onChange={(hpv) => set({ hpv })} options={[{ v: 'none', l: 'Not done' }, { v: 'neg', l: 'Negative' }, { v: 'any', l: '+, no type' }, { v: 'h16', l: '16' }, { v: 'h18', l: '18' }, { v: 'other', l: '31, 45, 52...' }, { v: 'low', l: '56/59/66' }]} />
          <Segmented<Cyto> label="Cytology" value={s.cyto} onChange={(cyto) => set({ cyto })} options={(Object.keys(CYTO_NAMES) as Cyto[]).map((k) => ({ v: k, l: k === 'nilm' ? 'NILM' : k === 'unsat' ? 'Unsat.' : CYTO_NAMES[k] }))} />
          <Segmented<Hist> label="History" value={s.hist} onChange={(hist) => set({ hist })} options={[{ v: 'unknown', l: 'Unknown' }, { v: 'neg', l: 'HPV negative before' }, { v: 'pos', l: 'HPV positive last time' }, { v: 'treated', l: 'CIN 2+ treated' }]} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Self-collected" on={s.self} onChange={(self) => set({ self })} />
            <Toggle label="Pregnant" on={v.preg} onChange={(preg) => set({ preg: preg && canPreg })} />
            <Toggle label="HIV" on={s.hiv} onChange={(hiv) => set({ hiv })} />
            <Toggle label="Cervix removed" on={s.hyst} onChange={(hyst) => set({ hyst })} />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={o.tone} title={o.title}>{o.body}</Verdict>
          <Why items={o.why} />
          <svg viewBox="0 0 360 84" className="h-auto w-full" role="img" aria-label={`Risk ladder, ${o.risk === null ? 'no published figure for this pair' : `risk ${o.risk} percent`}`}>
            <title>{`Immediate risk of CIN 3 or worse on a log scale`}</title>
            {bands.map(([a, b, l, h]) => <g key={l}><rect x={lx(a)} y={30} width={lx(b) - lx(a)} height={18} fill={`hsl(${h} 70% 50% / .45)`} stroke="currentColor" strokeOpacity={0.3} /><text x={(lx(a) + lx(b)) / 2} y={62} fontSize={9} textAnchor="middle" fill="currentColor">{l}</text></g>)}
            {[0.1, 1, 4, 25, 60].map((t) => <text key={t} x={lx(t)} y={76} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{t}%</text>)}
            {o.risk !== null && <g><path d={`M${lx(o.risk)} 29 l-6 -10 h12 Z`} fill={RED} /><text x={clamp(lx(o.risk), 28, 332)} y={14} fontSize={12} fontWeight={700} textAnchor="middle" fill="currentColor">{o.risk}%</text></g>}
          </svg>
          <p className="text-xs text-muted-foreground">{o.note}{s.age < 25 && o.risk !== null ? ' Under 25 the ladder does not set the action; cytology does.' : ''}</p>
          <Cite ids={o.src} />
        </div>
      </div>
      <div className="mt-4 overflow-x-auto">
        <div className="mb-1 text-sm font-medium">Risk map: tap a cell to load it</div>
        <table className="w-full min-w-[320px] text-center text-xs">
          <thead><tr><th className="p-1 text-left font-medium text-muted-foreground">Immediate CIN 3+</th>{CYTO_COLS.map((c) => <th key={c} className="p-1 font-medium">{c === 'nilm' ? 'NILM' : CYTO_NAMES[c]}</th>)}</tr></thead>
          <tbody>{HPV_ROWS.map((h) => (
            <tr key={h}><th className="p-1 text-left font-medium">{h === 'other' ? '45, 31, 33/58, 52...' : h === 'low' ? '56/59/66' : h === 'any' ? 'Any type' : HPV_NAMES[h]}</th>
              {CYTO_COLS.map((c) => { const r = CIN3[h]?.[c] ?? 0; const on = s.hpv === h && s.cyto === c; return <td key={c} className="p-0.5"><button type="button" aria-pressed={on} aria-label={`${HPV_NAMES[h]} with ${CYTO_NAMES[c]}, risk ${r} percent`} onClick={() => set({ hpv: h, cyto: c, self: false })} className={cn('w-full rounded-lg border py-1.5 font-semibold tabular-nums', on && 'ring-2 ring-primary')} style={{ background: `hsl(${heat(r)} 70% 50% / .25)` }}>{r}%</button></td>; })}
            </tr>))}</tbody>
        </table>
      </div>
    </Frame>
  );
}

/* ───────────── 2. colpo-lab ───────────── */
type View = 'saline' | 'acetic' | 'iodine' | 'green';
/** How white the lesion looks t seconds after acetic acid. */
const aceto = (g: ColpoGrade, t: number) => (g === 'normal' ? 0.12 * clamp(t / 30, 0, 1) * clamp((90 - t) / 40, 0, 1) : g === 'g1' ? 0.55 * clamp((t - 20) / 30, 0, 1) * clamp((130 - t) / 60, 0.1, 1) : 0.95 * clamp(t / 12, 0, 1) * clamp((220 - t) / 80, 0.6, 1));
const P0 = 160;
const polar = (r: number, hr: number): [number, number] => { const a = (hr / 12) * 2 * Math.PI; return [P0 + r * Math.sin(a), P0 - r * Math.cos(a)]; };
function patch(s: Scene) {
  const r = rng(s.seed); const h0 = s.clock - s.span / 2, h1 = s.clock + s.span / 2; const n = 18; const pts: string[] = [];
  const amp = s.grade === 'g1' ? 13 : s.grade === 'inv' ? 9 : 4; const deep = s.grade === 'g1' ? 34 : 46;
  for (let i = 0; i <= n; i++) { const e = Math.sin((Math.PI * i) / n); const [x, y] = polar(s.scj + 6 + deep * Math.sqrt(e) + (r() - 0.5) * amp * 2 * e, h0 + ((h1 - h0) * i) / n); pts.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
  for (let i = n; i >= 0; i--) { const [x, y] = polar(s.scj + (r() - 0.5) * 3, h0 + ((h1 - h0) * i) / n); pts.push(`${x.toFixed(1)},${y.toFixed(1)}`); }
  return `M${pts.join(' L')} Z`;
}
function CervixView({ s, view, t, hours, onHour, reveal }: { s: Scene; view: View; t: number; hours: number[]; onHour: (h: number) => void; reveal: boolean }) {
  const d = useMemo(() => patch(s), [s]);
  const deco = useMemo(() => {
    const r = rng(s.seed + 5);
    const villi = Array.from({ length: 70 }, () => { const a = r() * 12, q = 8 + Math.sqrt(r()) * Math.max(2, s.scj - 8); return [...polar(q, a), 2 + r() * 2] as [number, number, number]; });
    const glands = Array.from({ length: 9 }, () => polar(s.scj + 12 + r() * 45, r() * 12));
    const grid = s.grade === 'g2' || s.grade === 'inv' ? 12 : 7; const lines: string[] = []; const dots: [number, number][] = [];
    for (let x = 20; x < 300; x += grid) for (let y = 20; y < 300; y += grid) { const j = grid * 0.35; const px = x + (r() - 0.5) * j, py = y + (r() - 0.5) * j; if (s.grade !== 'g2' || (x + y) % 3 < 2) lines.push(`M${px.toFixed(1)} ${py.toFixed(1)} l${grid} ${((r() - 0.5) * j).toFixed(1)} M${px.toFixed(1)} ${py.toFixed(1)} l${((r() - 0.5) * j).toFixed(1)} ${grid}`); if (r() > 0.6) dots.push([px + grid / 2, py + grid / 2]); }
    const wild = Array.from({ length: 7 }, () => { const [x, y] = polar(s.scj + 12 + r() * 30, s.clock + (r() - 0.5) * s.span * 0.7); return `M${x.toFixed(1)} ${y.toFixed(1)} q${(r() * 14 - 4).toFixed(1)} ${(-10 * r()).toFixed(1)} ${(6 + r() * 8).toFixed(1)} ${(r() * 8).toFixed(1)} t${(r() * 12 - 6).toFixed(1)} ${(8 * r()).toFixed(1)}`; });
    return { villi, glands, lines: lines.join(' '), dots, wild };
  }, [s]);
  const bg = view === 'iodine' ? 'hsl(22 55% 28%)' : view === 'green' ? 'hsl(130 18% 55%)' : 'hsl(348 55% 76%)';
  const col = view === 'iodine' ? 'hsl(14 55% 60%)' : view === 'green' ? 'hsl(130 25% 32%)' : 'hsl(355 65% 52%)';
  const w = view === 'saline' ? 0 : view === 'iodine' ? (s.grade === 'normal' ? 0 : 0.95) : aceto(s.grade, t);
  const fill = view === 'iodine' ? 'hsl(46 75% 62%)' : view === 'green' ? 'hsl(110 25% 90%)' : 'hsl(30 25% 95%)';
  const vessel = view === 'green' ? 'hsl(130 30% 14%)' : 'hsl(355 75% 38%)';
  const key = (e: RKey, h: number) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onHour(h); } };
  return (
    <svg viewBox="0 0 320 320" className="mx-auto h-auto w-full max-w-md rounded-2xl" style={{ background: 'hsl(345 30% 16%)' }} role="group" aria-label={`Schematic cervix, ${view} view`}>
      <title>{`Schematic cervix through a colposcope`}</title>
      <defs><clipPath id="on-colpo-clip"><path d={d} /></clipPath></defs>
      <circle cx={P0} cy={P0} r={140} fill={bg} />
      <circle cx={P0} cy={P0} r={140} fill="none" stroke="hsl(345 30% 30%)" strokeWidth={5} />
      {s.scj > 14 && <circle cx={P0} cy={P0} r={s.scj} fill={col} />}
      {s.scj > 14 && deco.villi.map(([x, y, q], i) => <circle key={i} cx={x} cy={y} r={q} fill={view === 'green' ? 'hsl(130 25% 42%)' : 'hsl(355 70% 64%)'} fillOpacity={0.7} />)}
      {deco.glands.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={2.6} fill="none" stroke={s.grade === 'g2' && view === 'acetic' ? 'hsl(30 20% 97%)' : vessel} strokeOpacity={0.6} strokeWidth={s.grade === 'g2' ? 2 : 1} />)}
      {s.scj > 14 && view === 'acetic' && <circle cx={P0} cy={P0} r={s.scj + 3} fill="none" stroke="hsl(30 25% 96%)" strokeOpacity={0.3 * clamp(t / 20, 0, 1)} strokeWidth={5} />}
      {s.grade !== 'normal' && <>
        <path d={d} fill={fill} fillOpacity={w} stroke={s.grade === 'g1' ? 'none' : fill} strokeOpacity={w} strokeWidth={2} />
        {view !== 'iodine' && <g clipPath="url(#on-colpo-clip)" opacity={view === 'saline' ? 0.25 : 0.35 + 0.65 * w}>
          <path d={deco.lines} stroke={vessel} strokeWidth={s.grade === 'g1' ? 0.7 : 1.7} fill="none" />
          {deco.dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={s.grade === 'g1' ? 0.9 : 2} fill={vessel} />)}
        </g>}
        {s.grade === 'g2' && view === 'acetic' && (() => { const [x, y] = polar(s.scj + 20, s.clock); return <path d={d} transform={`translate(${x * 0.45} ${y * 0.45}) scale(.55)`} fill="hsl(0 0% 100%)" fillOpacity={0.55 * w} stroke="hsl(0 0% 100%)" strokeOpacity={w} strokeWidth={3} />; })()}
        {s.grade === 'inv' && <g>{deco.wild.map((p, i) => <path key={i} d={p} fill="none" stroke={vessel} strokeWidth={2.6} strokeLinecap="round" />)}{(() => { const [x, y] = polar(s.scj + 24, s.clock); return <ellipse cx={x} cy={y} rx={13} ry={9} fill={view === 'green' ? 'hsl(130 30% 20%)' : 'hsl(5 65% 35%)'} />; })()}</g>}
      </>}
      <ellipse cx={P0} cy={P0} rx={s.tz === 3 ? 13 : 11} ry={s.tz === 3 ? 4 : 6} fill="hsl(350 50% 14%)" />
      {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => {
        const [x, y] = polar(128, h); const on = hours.includes(h); const [a, b] = polar(140, h - 0.5); const [c, e] = polar(140, h + 0.5);
        return (
          <g key={h} role="button" tabIndex={0} aria-pressed={on} aria-label={`Biopsy at ${h} o'clock`} onClick={() => onHour(h)} onKeyDown={(ev) => key(ev, h)} className="cursor-pointer">
            <path d={`M${P0} ${P0} L${a} ${b} A140 140 0 0 1 ${c} ${e} Z`} fill="transparent" />
            {on && (() => { const [m, n] = polar(s.scj + 20, h); return <circle cx={m} cy={n} r={6} fill="none" stroke="hsl(200 95% 45%)" strokeWidth={3} />; })()}
            <circle cx={x} cy={y} r={9} fill="hsl(0 0% 100%)" fillOpacity={0.8} stroke={reveal && siteHit(s, h) ? 'hsl(150 70% 35%)' : 'none'} strokeWidth={3} /><text x={x} y={y + 3.5} fontSize={10} textAnchor="middle" fill="hsl(340 30% 20%)" fontWeight={600}>{h}</text>
          </g>
        );
      })}
    </svg>
  );
}
function ColpoLab() {
  const [k, setK] = useState(0); const [view, setView] = useState<View>('acetic'); const [t, setT] = useState(40);
  const [guess, setGuess] = useState<ColpoGrade | null>(null); const [hours, setHours] = useState<number[]>([]); const [shown, setShown] = useState(false);
  const s = useMemo(() => scene(k), [k]);
  const next = () => { setK((k + 1) % SCENES_N); setGuess(null); setHours([]); setShown(false); setView('acetic'); setT(40); };
  const hit = hours.filter((h) => siteHit(s, h)).length; const g = GRADES[s.grade];
  const siteOk = s.grade === 'normal' ? hours.length === 0 : hit >= Math.min(2, s.span) && hours.length <= 4;
  return (
    <Frame id="colpo-lab" title="Colposcopy lab" sub="A generated cervix. Work through the views, grade the worst area, mark 2 to 4 biopsies, then check." src={['on-ifcpc', 'on-asccp19']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <CervixView s={s} view={view} t={t} hours={hours} reveal={shown} onHour={(h) => { if (!shown) setHours((q) => (q.includes(h) ? q.filter((x) => x !== h) : q.length < 4 ? [...q, h] : q)); }} />
          <div className="mt-2 text-xs text-muted-foreground">Case {k + 1} of {SCENES_N}: {s.age} years, {s.ref}. Schematic, tap an hour to place or remove a biopsy.</div>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented<View> label="View" value={view} onChange={setView} options={[{ v: 'saline', l: 'Saline' }, { v: 'acetic', l: 'Acetic acid' }, { v: 'iodine', l: 'Iodine' }, { v: 'green', l: 'Green filter' }]} />
          {(view === 'acetic' || view === 'green') && <Slider label="Seconds after acetic acid" value={t} min={0} max={180} step={5} unit=" s" onChange={setT} hint="Major lesions whiten fast and stay. Minor ones come late and fade." />}
          <Segmented<ColpoGrade> label="Your grade" value={(guess ?? '') as ColpoGrade} onChange={(v) => { if (!shown) setGuess(v); }} options={[{ v: 'normal', l: 'Normal' }, { v: 'g1', l: 'Minor' }, { v: 'g2', l: 'Major' }, { v: 'inv', l: 'Invasion?' }]} />
          <div className="text-sm text-muted-foreground">Biopsies: {hours.length ? [...hours].sort((a, b) => a - b).map((h) => `${h}`).join(', ') : 'none'}</div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setShown(true)} disabled={!guess || shown}><Eye className="h-4 w-4" /> Check</Button>
            <Button variant="outline" onClick={next}><ArrowRight className="h-4 w-4" /> Next cervix</Button>
          </div>
          {shown && guess && (
            <Verdict tone={guess === s.grade && siteOk ? 'ok' : guess === s.grade || siteOk ? 'warn' : 'stop'} title={`${g.name}${guess === s.grade ? ': grade right' : `, you said ${GRADES[guess].name.toLowerCase()}`}`}>
              <p>{g.signs}</p>
              <p className="mt-1">{s.grade === 'normal' ? (hours.length ? 'There was no lesion to sample.' : 'Right to leave it alone.') : `Lesion at ${s.clock} o'clock. ${hit} of ${hours.length} biopsies hit it${siteOk ? ', enough.' : '. Aim for 2 to 4 inside the white area, next to the junction.'}`}</p>
              <p className="mt-1">{g.histo}. {g.next}</p>
              <p className="mt-1">Transformation zone type {s.tz}: {s.tz === 1 ? 'junction fully seen on the ectocervix.' : s.tz === 2 ? 'part of the junction sits in the canal; open it with an endocervical speculum.' : 'junction hidden in the canal. Sample the canal, and a normal look does not clear her.'}</p>
            </Verdict>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. hpv-story ───────────── */
const PATHS: { v: Path; l: string }[] = [{ v: 'clear', l: 'Clears' }, { v: 'treated', l: 'Persists, found, treated' }, { v: 'untreated', l: 'Persists, never found' }, { v: 'vaccine', l: 'Vaccinated first' }];
function HpvStory() {
  const [path, setPath] = useState<Path>('untreated'); const [y, setY] = useState(4); const [run, setRun] = useState(false);
  useTicker(run, (dt) => setY((q) => { const n = q + dt * 1.6; if (n >= 30) { setRun(false); return 30; } return n; }));
  const p = story(path, y); const R = 9, C = 17;
  const jit = useMemo(() => { const r = rng(42); return Array.from({ length: R * C }, () => [r() - 0.5, r() - 0.5, r(), r()]); }, []);
  const deep = useMemo(() => { const r = rng(9); return Array.from({ length: 16 }, () => [r(), r(), r()]); }, []);
  const phases = useMemo(() => { const out: { a: number; b: number; phase: string }[] = []; for (let q = 0; q < 30; q += 0.5) { const ph = story(path, q).phase; const l = out[out.length - 1]; if (l && l.phase === ph) l.b = q + 0.5; else out.push({ a: q, b: q + 0.5, phase: ph }); } return out; }, [path]);
  const hue: Record<string, number> = { Protected: 150, Infection: 50, 'Productive infection': 45, Cleared: 150, 'Persistent infection': 36, 'CIN 2': 22, 'CIN 3': 8, Treated: 150, Invasion: 345 };
  return (
    <Frame id="hpv-story" title="Thirty years in the epithelium" sub="Choose a path, then play or drag through the years. Surface at the top, basement membrane at the bottom." src={['on-nci', 'on-mccredie', 'on-asccp19']}>
      <Segmented<Path> value={path} onChange={(v) => { setPath(v); setY(v === 'clear' ? 1 : 4); }} options={PATHS} label="Path" />
      <div className="mt-3 grid gap-4 md:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0">
          <svg viewBox="0 0 360 262" className="h-auto w-full rounded-2xl border" role="img" aria-label={`Epithelium at year ${y.toFixed(1)}: ${p.phase}`}>
            <title>{`Cross-section of cervical epithelium, ${p.phase}`}</title>
            <rect width={360} height={204} fill="hsl(330 60% 90%)" /><rect y={204} width={360} height={58} fill="hsl(8 45% 82%)" />
            {Array.from({ length: R }, (_, row) => Array.from({ length: C }, (_, c) => {
              const [jx, jy, q, z] = jit[row * C + c]; const bad = row < p.layers; const flat = bad ? 0.15 : row / (R - 1);
              const x = 11 + c * 21 + jx * (bad ? 7 : 3) + (row % 2) * 9 - 4; const cy = 192 - row * 22 + jy * (bad ? 5 : 2);
              const rx = 7 + flat * 5, ry = 8.5 - flat * 5; const koilo = p.phase === 'Productive infection' && row > 5 && q > 0.45; const nr = bad ? 4.8 + q * 2.2 : 3.4 - flat * 1.8;
              return (
                <g key={`${row}-${c}`}>
                  <ellipse cx={x} cy={cy} rx={rx} ry={ry} fill={bad ? 'hsl(300 35% 74%)' : 'hsl(330 55% 82%)'} stroke="hsl(325 35% 58%)" strokeWidth={0.7} />
                  {koilo && <ellipse cx={x} cy={cy} rx={rx * 0.62} ry={ry * 0.8} fill="hsl(330 70% 96%)" />}
                  <ellipse cx={x} cy={cy} rx={Math.max(1.2, nr)} ry={Math.max(1, nr * (0.75 + z * 0.4))} fill={bad ? 'hsl(270 50% 26%)' : 'hsl(275 40% 45%)'} />
                  {q < p.virus * (0.2 + (row / R) * 0.8) && <circle cx={x + 4} cy={cy - 3} r={1.8} fill="hsl(195 95% 42%)" />}
                </g>
              );
            }))}
            {p.breach ? <path d="M0 204 H120 M168 204 H226 M262 204 H360" stroke="hsl(275 45% 30%)" strokeWidth={3} /> : <path d="M0 204 H360" stroke="hsl(275 45% 30%)" strokeWidth={3} />}
            {p.breach && deep.map(([a, b, q], i) => <ellipse key={i} cx={122 + a * 138} cy={212 + b * 36} rx={6 + q * 3} ry={5 + q * 2} fill="hsl(270 50% 32%)" stroke="hsl(300 35% 74%)" />)}
            <path d="M10 246 q40 -14 80 0 t90 0 t90 0 t90 0" stroke={RED} strokeWidth={4} fill="none" strokeOpacity={0.6} />
            {path === 'vaccine' && Array.from({ length: 14 }, (_, i) => <path key={i} d={`M${16 + i * 25} 200 v-6 m0 0 l-4 -5 m4 5 l4 -5`} stroke="hsl(150 70% 30%)" strokeWidth={2} fill="none" />)}
            <text x={6} y={12} fontSize={10} fill="hsl(330 40% 25%)">surface</text><text x={6} y={258} fontSize={10} fill="hsl(10 40% 25%)">stroma and vessels</text>
          </svg>
          <svg viewBox="0 0 360 30" className="mt-2 h-auto w-full" role="img" aria-label="Timeline of phases"><title>{`Timeline of phases, 30 years`}</title>
            {phases.map((q) => <g key={q.a}><rect x={q.a * 12} y={4} width={(q.b - q.a) * 12} height={14} fill={`hsl(${hue[q.phase] ?? 200} 65% 50% / .6)`} />{(q.b - q.a) * 12 > q.phase.length * 5.4 && <text x={((q.a + q.b) / 2) * 12} y={14.5} fontSize={9} textAnchor="middle" fill="currentColor">{q.phase}</text>}</g>)}
            <line x1={y * 12} x2={y * 12} y1={0} y2={22} stroke="currentColor" strokeWidth={2} />{[0, 10, 20, 30].map((q) => <text key={q} x={clamp(q * 12, 6, 352)} y={29} fontSize={8} textAnchor="middle" fill="currentColor">{q} y</text>)}
          </svg>
          <div className="flex items-end gap-3"><Button variant="outline" onClick={() => { if (!run && y >= 30) setY(0); setRun(!run); }}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{run ? 'Pause' : 'Play'}</Button><div className="flex-1"><Slider label="Years since infection" value={Number(y.toFixed(1))} min={0} max={30} step={0.5} unit=" y" onChange={(v) => { setRun(false); setY(v); }} /></div></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={p.breach ? 'stop' : p.layers >= 5 ? 'warn' : p.layers ? 'info' : 'ok'} title={p.phase}>{p.text}</Verdict>
          <div className="grid grid-cols-2 gap-2"><Stat label="HPV test today" value={p.hpv} tone={p.hpv === 'Positive' ? RED : GREEN} /><Stat label="Abnormal layers" value={`${p.layers} of 9`} /></div>
          <Row k="Cytology">{p.cyto}</Row>
          <Row k="Screening finds it?">{p.layers >= 5 && !p.breach ? 'Yes. This is the window: precancer, no symptoms, curable by excision.' : p.breach ? 'Late. She may bleed after sex by now.' : p.hpv === 'Positive' ? 'It finds the virus. Most of these infections will go, so she is watched, not treated.' : 'Nothing to find.'}</Row>
          <p className="text-xs text-muted-foreground">The years are a typical course. Only the 30-year cancer risks (31.3 and 0.7%) are measured; the dates of each step vary widely.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. cx-stage ───────────── */
const CX0: CxIn = { depth: 9, size: 25, vagina: 'no', para: 'no', kidney: false, nodes: 'no', organ: false, distant: false, lvsi: false, fert: false };
function CxStageTool() {
  const [s, setS] = useState<CxIn>(CX0);
  const set = (p: Partial<CxIn>) => setS((q) => ({ ...q, ...p }));
  const st = cxStage(s); const pl = cxPlan(st, s); const r = clamp(s.size * 0.75, 3, 58); const micro = s.depth <= 5;
  return (
    <Frame id="cx-stage" title="Stage and treat a cervical cancer" sub="Build the tumor and its spread. FIGO 2018 uses examination, imaging and pathology together." src={['on-figocx', 'on-figocxrx', 'on-shape', 'on-lacc', 'on-acscxsurv']}>
      <Presets items={[{ l: 'Found on a cone', v: { ...CX0, depth: 2, size: 5 } }, { l: '18 mm, low risk', v: { ...CX0, depth: 7, size: 18, fert: true } }, { l: '5 cm with parametrium', v: { ...CX0, depth: 25, size: 50, para: 'yes' as const } }, { l: 'Small, but a node lights up', v: { ...CX0, nodes: 'pelvic' as const } }]} onPick={setS} />
      <div className="grid gap-4 md:grid-cols-2">
        <svg viewBox="0 0 360 300" className="h-auto w-full" role="img" aria-label={`Pelvis from the front, stage ${st}`}>
          <title>{`Coronal schematic of uterus, cervix and pelvis: stage ${st}`}</title>
          <path d="M18 60 C10 140 30 230 60 290 M342 60 C350 140 330 230 300 290" stroke="currentColor" strokeOpacity={0.5} strokeWidth={9} fill="none" /><text x={10} y={50} fontSize={10} fill="currentColor">side wall</text>
          <path d="M120 40 C120 14 240 14 240 40 C244 90 214 116 208 150 L152 150 C146 116 116 90 120 40 Z" fill={WALL} fillOpacity={0.6} stroke="currentColor" strokeOpacity={0.4} /><path d="M150 46 H210 L184 128 V206 H176 V128 Z" fill="hsl(350 55% 42%)" fillOpacity={0.55} />
          <rect x={138} y={150} width={84} height={58} rx={18} fill={WALL} fillOpacity={0.85} stroke="currentColor" strokeOpacity={0.4} />
          <path d="M126 186 C124 230 132 262 138 294 L222 294 C228 262 236 230 234 186" fill="hsl(345 50% 80% / .35)" stroke="currentColor" strokeOpacity={0.45} strokeWidth={3} /><line x1={130} x2={230} y1={262} y2={262} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 4" /><text x={236} y={278} fontSize={9} fill="currentColor">lower third</text>
          {([[70, 1], [290, -1]] as const).map(([kx, sgn]) => <g key={kx}><ellipse cx={kx} cy={26} rx={15} ry={20} fill={s.kidney && sgn === 1 ? AMBER : 'hsl(10 35% 55%)'} fillOpacity={0.8} /><path d={`M${kx + sgn * 8} 40 C${kx + sgn * 20} 100 ${kx + sgn * 30} 140 ${kx + sgn * 62} 214`} stroke={s.kidney && sgn === 1 ? AMBER : 'currentColor'} strokeOpacity={s.kidney && sgn === 1 ? 1 : 0.35} strokeWidth={s.kidney && sgn === 1 ? 6 : 2} fill="none" /></g>)}
          <ellipse cx={180} cy={196} rx={r} ry={r * 0.72} fill={PURPLE} fillOpacity={micro ? 0.35 : 0.8} />
          {s.para !== 'no' && <path d={s.para === 'wall' ? 'M150 176 C110 160 70 170 34 182 C62 210 110 214 150 206 Z' : 'M150 176 C126 168 104 174 88 186 C106 204 128 208 150 204 Z'} fill={PURPLE} fillOpacity={0.75} />}
          {s.vagina !== 'no' && <path d={s.vagina === 'lower' ? 'M222 196 C240 220 236 270 224 288 L206 288 C214 250 212 220 200 206 Z' : 'M222 196 C238 210 236 232 230 246 L212 246 C214 226 210 214 200 206 Z'} fill={PURPLE} fillOpacity={0.75} />}
          {s.organ && <ellipse cx={180} cy={246} rx={34} ry={14} fill={RED} fillOpacity={0.6} />}
          {([[96, 120], [84, 146], [264, 120], [276, 146]] as const).map(([a, b]) => <circle key={`${a}-${b}`} cx={a} cy={b} r={6} fill={s.nodes !== 'no' ? PURPLE : 'hsl(100 30% 60%)'} stroke="currentColor" strokeOpacity={0.4} />)}
          {([[168, 6], [192, 6]] as const).map(([a, b]) => <circle key={a} cx={a} cy={b} r={5} fill={s.nodes === 'pa' ? PURPLE : 'hsl(100 30% 60%)'} stroke="currentColor" strokeOpacity={0.4} />)}
          {s.distant && <text x={300} y={20} fontSize={11} fontWeight={700} fill={RED}>distant</text>}
        </svg>
        <div className="min-w-0 space-y-3">
          <Slider label="Depth of invasion" value={s.depth} min={1} max={30} unit=" mm" onChange={(depth) => set({ depth })} hint={micro ? 'Up to 5 mm it is stage IA, seen only under the microscope; width does not count.' : 'Over 5 mm: IB, sorted by size.'} />
          <Slider label="Largest size" value={s.size} min={2} max={80} unit=" mm" onChange={(size) => set({ size })} />
          <Segmented label="Vagina" value={s.vagina} onChange={(vagina) => set({ vagina })} options={[{ v: 'no', l: 'Free' }, { v: 'upper', l: 'Upper two thirds' }, { v: 'lower', l: 'Lower third' }]} />
          <Segmented label="Parametrium" value={s.para} onChange={(para) => set({ para })} options={[{ v: 'no', l: 'Free' }, { v: 'yes', l: 'Invaded' }, { v: 'wall', l: 'To the side wall' }]} />
          <Segmented label="Nodes" value={s.nodes} onChange={(nodes) => set({ nodes })} options={[{ v: 'no', l: 'Clear' }, { v: 'pelvic', l: 'Pelvic' }, { v: 'pa', l: 'Para-aortic' }]} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Blocked kidney" on={s.kidney} onChange={(kidney) => set({ kidney })} /><Toggle label="Bladder or rectum" on={s.organ} onChange={(organ) => set({ organ })} /><Toggle label="Distant spread" on={s.distant} onChange={(distant) => set({ distant })} /><Toggle label="Vessels invaded" on={s.lvsi} onChange={(lvsi) => set({ lvsi })} /><Toggle label="Wants a pregnancy" on={s.fert} onChange={(fert) => set({ fert })} /></div>
        </div>
      </div>
      <div className="mt-4"><Verdict tone={st.startsWith('IA') ? 'ok' : st.startsWith('I') && !st.startsWith('II') && !st.startsWith('IV') && st !== 'IB3' ? 'info' : st === 'IVB' ? 'stop' : 'warn'} title={`FIGO 2018 stage ${st}`}><p>{pl.rx}</p>{s.fert && <p className="mt-1"><b>Fertility:</b> {pl.fert}</p>}<p className="mt-1">{pl.why} {pl.surv}</p></Verdict></div>
    </Frame>
  );
}

/* ───────────── 5. pmb-engine ───────────── */
const PMB0: PmbIn = { prior: 9, bleed: true, recur: false, mm: 3.5, seen: true, bx: 'none', tam: false, ht: false, obese: true, dm: false, nulli: false, lynch: false, black: false, keep: false };
function PmbEngine() {
  const [s, setS] = useState<PmbIn>(PMB0); const set = (p: Partial<PmbIn>) => setS((q) => ({ ...q, ...p }));
  const o = pmb(s); const f = pmbFactors(s); const h = clamp(s.mm * 2.6, 3, 62);
  return (
    <Frame id="pmb-engine" title="Bleeding after menopause: the next step" sub="Scan, biopsy and risk factors in, one action out, with the chance of cancer." src={['on-ccpmb', 'on-cogpmb', 'on-clarke', 'on-sb98', 'on-doll24']}>
      <Presets items={[{ l: 'One bleed, 3 mm, no risks', v: { ...PMB0, mm: 3, obese: false } }, { l: 'Bled twice, 3.8 mm, hidden', v: { ...PMB0, recur: true, mm: 3.8, seen: false, black: true, dm: true, bx: 'insuff' as const } }, { l: 'No bleeding, 7 mm', v: { ...PMB0, bleed: false, mm: 7, obese: false } }, { l: 'Atypia, wants children', v: { ...PMB0, bx: 'ein' as const, mm: 14, keep: true } }]} onPick={setS} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 200" className="h-auto w-full rounded-2xl" role="img" aria-label={`Schematic ultrasound, endometrium ${s.mm} millimeters${s.seen ? '' : ', partly hidden'}`}>
            <title>{`Schematic side view of the uterus on ultrasound`}</title>
            <rect width={360} height={200} fill="hsl(220 12% 9%)" /><path d="M180 -60 L-30 210 H390 Z" fill="hsl(220 8% 17%)" />
            <path d="M58 116 C60 62 130 40 200 50 C262 58 300 84 336 88 L334 122 C300 122 262 146 200 154 C130 162 62 160 58 116 Z" fill="hsl(220 6% 42%)" />
            <path d={`M86 ${108 - h / 2} C130 ${98 - h / 2} 190 ${98 - h / 2} 238 102 C190 ${108 + h / 2} 130 ${112 + h / 2} 86 ${112 + h / 2} C76 ${108 + h / 4} 76 ${108 - h / 4} 86 ${108 - h / 2} Z`} fill={s.bx === 'cancer' || s.bx === 'ein' ? 'hsl(40 25% 76%)' : 'hsl(220 8% 82%)'} />
            {!s.seen && <><circle cx={196} cy={78} r={30} fill="hsl(220 6% 30%)" stroke="hsl(220 6% 55%)" /><path d="M170 92 L222 92 L262 200 L150 200 Z" fill="hsl(220 12% 7%)" fillOpacity={0.88} /></>}
            {s.seen && <g stroke="hsl(50 95% 60%)" strokeWidth={1.6}><line x1={140} x2={140} y1={102 - h / 2} y2={110 + h / 2} /><path d={`M135 ${102 - h / 2} h10 M135 ${110 + h / 2} h10`} /></g>}
            <text x={12} y={188} fontSize={12} fill="hsl(50 95% 65%)">{s.seen ? `${s.mm.toFixed(1)} mm` : 'lining not fully seen'}</text>
          </svg>
          <Slider label="Endometrial thickness" value={s.mm} min={1} max={25} step={0.5} unit=" mm" onChange={(mm) => set({ mm })} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="She is bleeding" on={s.bleed} onChange={(bleed) => set({ bleed, recur: bleed && s.recur })} /><Toggle label="Bled more than once" on={s.recur} onChange={(recur) => set({ recur, bleed: recur || s.bleed })} /><Toggle label="Lining fully seen" on={s.seen} onChange={(seen) => set({ seen })} /><Toggle label="Wants to keep uterus" on={s.keep} onChange={(keep) => set({ keep })} /></div>
          <Segmented<Bx> label="Biopsy result" value={s.bx} onChange={(bx) => set({ bx })} options={[{ v: 'none', l: 'Not done' }, { v: 'benign', l: 'Benign' }, { v: 'insuff', l: 'Insufficient' }, { v: 'polyp', l: 'Polyp' }, { v: 'hyper', l: 'Hyperplasia' }, { v: 'ein', l: 'Atypia / EIN' }, { v: 'cancer', l: 'Cancer' }]} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="text-sm font-medium">Risk factors</div>
          <div className="grid grid-cols-2 gap-2">{([['obese', 'BMI above 30'], ['dm', 'Diabetes'], ['nulli', 'No births'], ['ht', 'Hormone therapy'], ['tam', 'Tamoxifen'], ['lynch', 'Lynch syndrome'], ['black', 'Black']] as const).map(([k, l]) => <Toggle key={k} label={l} on={s[k]} onChange={(v) => set({ [k]: v } as Partial<PmbIn>)} />)}</div>
          <Segmented label="Starting risk with bleeding" value={String(s.prior)} onChange={(v) => set({ prior: Number(v) })} options={[{ v: '5', l: '5% (North America)' }, { v: '9', l: '9% (pooled)' }, { v: '13', l: '13% (Western Europe)' }]} />
          <Verdict tone={o.tone} title={o.title}>{o.body}</Verdict>
          <div className="rounded-xl bg-muted/50 p-3">
            <div className="mb-1 flex items-baseline justify-between text-sm"><span>Chance of cancer{s.bx === 'hyper' ? ' by 19 years' : ''}</span><b className="text-lg tabular-nums">{o.p >= 1 ? 'proven' : `${pct(o.p * 100)}%`}</b></div>
            <Dots total={100} n={o.p * 100} color={RED} label={`${pct(o.p * 100)} of 100 women`} />
            <p className="mt-1 text-xs text-muted-foreground">{o.pNote}</p>
          </div>
          <div className="text-xs text-muted-foreground">Risk factors counted: {f.length ? f.join(', ') : 'none'}.</div>
          <Cite ids={o.src} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. ec-molecular ───────────── */
const CLASSES: EcClass[] = ['POLEmut', 'NSMP', 'MMRd', 'p53abn'];
const CLS: Record<EcClass, { hue: number; what: string; adj: string; adv: string }> = {
  POLEmut: { hue: 150, what: 'The proofreading part of DNA polymerase is broken. Thousands of mutations make the tumor visible to T cells.', adj: 'None in early disease, whatever the grade.', adv: 'Rare. Discuss trials; immunotherapy is a reasonable idea.' },
  NSMP: { hue: 212, what: 'None of the three markers. Mostly low-grade, estrogen driven; receptor status refines the outlook.', adj: 'By stage, grade, vessels and receptors: nothing, brachytherapy or pelvic radiation.', adv: 'Chemotherapy with immunotherapy; hormones for slow receptor-positive relapse.' },
  MMRd: { hue: 36, what: 'Copy errors go unrepaired. 25 to 30% of all endometrial cancers. Lynch syndrome sits in this group.', adj: 'Radiation by stage. Adding chemotherapy did not help in PORTEC-3 (68 against 76%).', adv: 'Carboplatin, paclitaxel and pembrolizumab or dostarlimab: the biggest gain of any class.' },
  p53abn: { hue: 352, what: 'The genome guardian is lost, chromosomes break. Most serous cancers and some high-grade endometrioid.', adj: 'Chemotherapy with radiation: 59 against 36% free of recurrence at 5 years.', adv: 'Chemotherapy with immunotherapy. Test HER2 in serous tumors.' },
};
function EcMolecular() {
  const [pole, setPole] = useState(false); const [mmr, setMmr] = useState(false); const [p53, setP53] = useState(true); const [inv, setInv] = useState(true);
  const [loss, setLoss] = useState<'mlh1' | 'msh2' | 'msh6' | 'pms2'>('mlh1'); const [meth, setMeth] = useState<'unknown' | 'yes' | 'no'>('unknown');
  const c = ecClass(pole, mmr, p53); const i = CLS[c]; const n = [pole, mmr, p53].filter(Boolean).length;
  const st = ecStage({ myo: inv ? 30 : 0, aggr: false, lvsi: false, cx: false, adnexa: false, onlyOvary: false, serosa: false, vagina: false, pelvicP: false, nodes: 'no', organ: false, abdP: false, distant: false, cls: c });
  const lynch = loss === 'mlh1' ? (meth === 'yes' ? 'Silenced in the tumor: sporadic. No germline test unless the family history is strong.' : meth === 'no' ? 'No methylation: offer germline testing for Lynch syndrome.' : 'Test MLH1 methylation. About 90% are sporadic silencing.') : `Loss of ${loss.toUpperCase()} is seldom sporadic: go straight to germline testing.`;
  return (
    <Frame id="ec-molecular" title="Endometrial cancer by molecule" sub="Switch the three tests. The order POLE, MMR, p53 decides when more than one is abnormal." src={['on-portec3', 'on-figo23', 'on-mmr', 'on-seom25']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Toggle label="POLE mutation (sequencing)" on={pole} onChange={setPole} />
          <Toggle label="Mismatch-repair protein lost (stain)" on={mmr} onChange={setMmr} />
          <Toggle label="p53 abnormal (stain)" on={p53} onChange={setP53} />
          <Toggle label="Invades muscle" hint="Low-grade look, confined to the uterus" on={inv} onChange={setInv} />
          <svg viewBox="0 0 360 74" className="h-auto w-full" role="img" aria-label={`Decision order, result ${c}`}><title>{`Decision order for the molecular class`}</title>
            {([['POLE?', 'POLEmut'], ['MMR lost?', 'MMRd'], ['p53 abnormal?', 'p53abn'], ['none', 'NSMP']] as [string, EcClass][]).map(([l, k], j) => <g key={k} opacity={c === k ? 1 : 0.4}><rect x={4 + j * 89} y={4} width={80} height={26} rx={8} fill="currentColor" fillOpacity={0.1} stroke="currentColor" /><text x={44 + j * 89} y={21} fontSize={10} textAnchor="middle" fill="currentColor">{l}</text><path d={`M${44 + j * 89} 30 v10`} stroke="currentColor" /><rect x={4 + j * 89} y={42} width={80} height={26} rx={8} fill={`hsl(${CLS[k].hue} 65% 45%)`} /><text x={44 + j * 89} y={59} fontSize={11} fontWeight={700} textAnchor="middle" fill="white">{k}</text></g>)}
          </svg>
          {mmr && <div className="space-y-2 rounded-xl border p-3"><Segmented label="Which protein is lost?" value={loss} onChange={setLoss} options={[{ v: 'mlh1', l: 'MLH1 + PMS2' }, { v: 'msh2', l: 'MSH2 + MSH6' }, { v: 'msh6', l: 'MSH6' }, { v: 'pms2', l: 'PMS2' }]} />{loss === 'mlh1' && <Segmented label="MLH1 methylation" value={meth} onChange={setMeth} options={[{ v: 'unknown', l: 'Not tested' }, { v: 'yes', l: 'Methylated' }, { v: 'no', l: 'Not methylated' }]} />}<p className="text-sm" aria-live="polite">{lynch}</p></div>}
        </div>
        <div className="min-w-0 space-y-3">
          <Plot x={[0, 5]} y={[0, 100]} xTicks={[0, 1, 2, 3, 4, 5]} yTicks={[0, 25, 50, 75, 100]} xLabel="Years" yLabel="Free of recurrence, %" title="Recurrence-free survival by class">
            {(sx, sy) => <>{CLASSES.map((k) => <g key={k} opacity={k === c ? 1 : 0.35}><path d={pathOf(Array.from({ length: 21 }, (_, q) => [q / 4, rfsAt(k, q / 4)] as [number, number]), sx, sy)} fill="none" stroke={`hsl(${CLS[k].hue} 70% 48%)`} strokeWidth={k === c ? 4 : 2} /><text x={sx(k === 'p53abn' ? 1.1 : k === 'MMRd' ? 3.9 : 2.9)} y={sy(rfsAt(k, k === 'p53abn' ? 1.1 : k === 'MMRd' ? 3.9 : 2.9)) + (k === 'POLEmut' ? 12 : k === 'NSMP' ? -5 : k === 'MMRd' ? 15 : 24)} fontSize={10} fontWeight={k === c ? 700 : 400} fill="currentColor">{k} {RFS5[k]}%</text></g>)}</>}
          </Plot>
          <Verdict tone={c === 'POLEmut' ? 'ok' : c === 'p53abn' ? 'stop' : 'info'} title={`${c}: FIGO 2023 ${st.figo}`}><p>{i.what}</p>{n > 1 && <p className="mt-1">More than one test is abnormal: {c} wins, the other change is a passenger.</p>}</Verdict>
          <Row k="Stage effect">{st.why}</Row><Row k="After surgery">{i.adj}</Row><Row k="If advanced">{i.adv}</Row>
          <p className="text-xs text-muted-foreground">Curves are straight-rate lines through the 5-year values of 410 high-risk cancers in PORTEC-3; the shape in between is a simplification.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. ec-stage ───────────── */
const EC0: EcIn = { myo: 30, aggr: false, lvsi: false, cx: false, adnexa: false, onlyOvary: false, serosa: false, vagina: false, pelvicP: false, nodes: 'no', organ: false, abdP: false, distant: false, cls: 'unknown' };
function EcStageTool() {
  const [s, setS] = useState<EcIn>(EC0); const set = (p: Partial<EcIn>) => setS((q) => ({ ...q, ...p }));
  const o = ecStage(s); const d = 10 + s.myo * 0.44; const T = 'hsl(285 50% 45%)';
  return (
    <Frame id="ec-stage" title="Stage an endometrial cancer, 2023 and 2009" sub="Paint the spread. Both systems answer side by side, because reports still use both." src={['on-figo23tab', 'on-figo23']}>
      <Presets items={[{ l: 'Low grade, 30%', v: EC0 }, { l: 'Same, p53 abnormal', v: { ...EC0, cls: 'p53abn' as const } }, { l: 'Uterus and one ovary', v: { ...EC0, adnexa: true, onlyOvary: true } }, { l: 'Serous in a polyp', v: { ...EC0, myo: 0, aggr: true } }, { l: 'POLE, grade 3, deep', v: { ...EC0, myo: 80, aggr: true, cls: 'POLEmut' as const } }]} onPick={setS} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 260" className="h-auto w-full" role="img" aria-label={`Uterus in section, stage ${o.figo}`}><title>{`Uterus in coronal section with tumor, stage ${o.figo}`}</title>
            <path d="M100 60 C98 14 262 14 260 60 C262 118 222 146 214 178 L146 178 C138 146 98 118 100 60 Z" fill={WALL} fillOpacity={0.7} stroke={s.serosa ? T : 'currentColor'} strokeWidth={s.serosa ? 7 : 2} strokeOpacity={s.serosa ? 1 : 0.4} />
            <path d="M144 62 H216 L184 150 H176 Z" fill="hsl(350 45% 82%)" stroke="currentColor" strokeOpacity={0.4} />
            {s.myo > 0 ? <path d={`M150 62 C156 ${62 - d} 206 ${62 - d} 210 62 L196 104 L166 104 Z`} fill={T} /> : <circle cx={178} cy={74} r={9} fill={T} />}
            <line x1={222} x2={222} y1={18} y2={62} stroke="currentColor" strokeOpacity={0.5} /><path d="M218 40 h8" stroke="currentColor" /><text x={266} y={43} fontSize={9} fill="currentColor">half wall</text><path d="M228 40 H262" stroke="currentColor" strokeOpacity={0.3} strokeDasharray="2 3" />
            {s.lvsi && Array.from({ length: 6 }, (_, k) => <circle key={k} cx={130 + k * 20} cy={34 + (k % 2) * 9} r={4} fill={T} stroke="white" />)}
            <rect x={146} y={178} width={68} height={38} rx={10} fill={s.cx ? T : WALL} fillOpacity={s.cx ? 0.85 : 0.8} stroke="currentColor" strokeOpacity={0.4} /><path d="M140 204 L136 256 M220 204 L224 256" stroke={s.vagina ? T : 'currentColor'} strokeWidth={s.vagina ? 8 : 3} strokeOpacity={s.vagina ? 1 : 0.4} />
            <path d="M104 44 C70 26 54 44 46 62 M256 44 C290 26 306 44 314 62" stroke="currentColor" strokeOpacity={0.45} strokeWidth={5} fill="none" />
            <ellipse cx={50} cy={84} rx={24} ry={16} fill={s.adnexa ? T : 'hsl(40 30% 75%)'} stroke="currentColor" strokeOpacity={0.4} /><ellipse cx={310} cy={84} rx={24} ry={16} fill={s.adnexa && !s.onlyOvary ? T : 'hsl(40 30% 75%)'} stroke="currentColor" strokeOpacity={0.4} />
            {([[84, 160], [96, 184], [276, 160], [264, 184]] as const).map(([a, b]) => <circle key={a} cx={a} cy={b} r={7} fill={s.nodes !== 'no' ? T : 'hsl(100 30% 60%)'} />)}{([[166, 6], [194, 6]] as const).map(([a, b]) => <circle key={a} cx={a} cy={b} r={5} fill={s.nodes === 'pa' ? T : 'hsl(100 30% 60%)'} />)}
            {s.pelvicP && [[60, 220], [90, 236], [290, 226]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={6} fill={T} />)}{s.abdP && [[20, 20], [40, 10], [334, 16]].map(([a, b]) => <circle key={a} cx={a} cy={b} r={7} fill={T} />)}{s.organ && <text x={236} y={250} fontSize={10} fill={RED} fontWeight={700}>bladder or bowel mucosa</text>}{s.distant && <text x={4} y={252} fontSize={11} fill={RED} fontWeight={700}>distant</text>}
          </svg>
          <Verdict tone={o.figo.startsWith('IA') ? 'ok' : o.figo.startsWith('IV') ? 'stop' : o.figo.startsWith('III') || o.figo.startsWith('II') ? 'warn' : 'info'} title={`FIGO 2023: ${o.figo}`}>{o.why}</Verdict>
          <div className="grid grid-cols-2 gap-2"><Stat label="2023" value={o.figo} /><Stat label="2009" value={o.old} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Muscle invasion" value={s.myo} min={0} max={95} step={5} unit="%" onChange={(myo) => set({ myo })} hint={s.myo === 0 ? 'Limited to the endometrium or a polyp' : s.myo < 50 ? 'Less than half the wall' : 'Half the wall or more'} />
          <Segmented label="Histology" value={s.aggr ? 'a' : 'n'} onChange={(v) => set({ aggr: v === 'a' })} options={[{ v: 'n', l: 'Endometrioid grade 1 to 2' }, { v: 'a', l: 'Grade 3, serous, clear cell, carcinosarcoma' }]} />
          <Segmented<EcIn['cls']> label="Molecular class" value={s.cls} onChange={(cls) => set({ cls })} options={[{ v: 'unknown', l: 'Not done' }, { v: 'POLEmut', l: 'POLE' }, { v: 'MMRd', l: 'MMRd' }, { v: 'NSMP', l: 'NSMP' }, { v: 'p53abn', l: 'p53' }]} />
          <Segmented label="Nodes" value={s.nodes} onChange={(nodes) => set({ nodes })} options={[{ v: 'no', l: 'Clear' }, { v: 'pelvic', l: 'Pelvic' }, { v: 'pa', l: 'Para-aortic' }]} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="5 or more vessels" on={s.lvsi} onChange={(lvsi) => set({ lvsi })} /><Toggle label="Cervical stroma" on={s.cx} onChange={(cx) => set({ cx })} /><Toggle label="Tube or ovary" on={s.adnexa} onChange={(adnexa) => set({ adnexa, onlyOvary: adnexa && s.onlyOvary })} /><Toggle label="Only one intact ovary" on={s.onlyOvary} onChange={(onlyOvary) => set({ onlyOvary, adnexa: onlyOvary || s.adnexa })} /><Toggle label="Serosa" on={s.serosa} onChange={(serosa) => set({ serosa })} /><Toggle label="Vagina, parametrium" on={s.vagina} onChange={(vagina) => set({ vagina })} /><Toggle label="Pelvic peritoneum" on={s.pelvicP} onChange={(pelvicP) => set({ pelvicP })} /><Toggle label="Bladder, bowel" on={s.organ} onChange={(organ) => set({ organ })} /><Toggle label="Abdomen" on={s.abdP} onChange={(abdP) => set({ abdP })} /><Toggle label="Distant" on={s.distant} onChange={(distant) => set({ distant })} /></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. iota-lab ───────────── */
const M0: MassIn = { loc: 'uni', mm: 45, irregular: false, solid: 0, pap: 0, flow: 1, shadow: false, ascites: false, echoes: false, known: 'none', post: false };
const RULE: Record<string, string> = { M1: 'irregular solid', M2: 'ascites', M3: '4 or more papillae', M4: 'irregular multilocular-solid, 10 cm or more', M5: 'very strong flow', B1: 'unilocular', B2: 'largest solid part under 7 mm', B3: 'acoustic shadow', B4: 'smooth multilocular under 10 cm', B5: 'no flow' };
function ScanMass({ x }: { x: MassIn }) {
  const z = 190 / Math.max(x.mm, 60); const R = (x.mm / 2) * z; const cx = 180, cy = 132; const irr = x.irregular;
  const g = useMemo(() => {
    const r = rng(77); const e = Array.from({ length: 48 }, () => r()); return { e, sp: Array.from({ length: 150 }, () => [r(), r(), r()]), col: Array.from({ length: 40 }, () => [r(), r(), r()]) };
  }, []);
  const edge = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI; const q = 1 + (irr ? (g.e[i] - 0.5) * 0.17 : 0); return `${(cx + R * 1.12 * q * Math.cos(a)).toFixed(1)},${(cy + R * 0.82 * q * Math.sin(a)).toFixed(1)}`; });
  const d = `M${edge.join(' L')} Z`; const solid = x.loc === 'solid'; const ser = clamp((x.solid / 2) * z, 0, R * 0.72);
  const flowN = [0, 0, 7, 18, 36][clamp(Math.round(x.flow), 0, 4)];
  const echo = x.echoes || x.known === 'endometrioma'; const derm = x.known === 'dermoid'; const hem = x.known === 'hemorrhagic';
  const desc = `${x.mm} mm ${solid ? 'solid mass' : x.loc === 'uni' ? 'cyst with one chamber' : x.loc === 'bi' ? 'cyst with two chambers' : 'cyst with many chambers'}`;
  return (
    <svg viewBox="0 0 360 264" className="h-auto w-full rounded-2xl" role="img" aria-label={`Schematic ultrasound: ${desc}`}><title>{`Schematic ultrasound of an adnexal mass, ${desc}`}</title>
      <defs><clipPath id="on-mass-clip"><path d={d} /></clipPath></defs>
      <rect width={360} height={264} fill="hsl(220 14% 6%)" /><path d="M180 -110 L-50 290 H410 Z" fill="hsl(220 6% 25%)" />
      {g.sp.map(([a, b, c], i) => <circle key={i} cx={a * 360} cy={b * 264} r={0.8 + c * 1.6} fill="hsl(220 5% 45%)" fillOpacity={0.5} />)}
      {x.ascites && <path d="M20 214 C80 178 120 238 180 236 C240 238 290 178 340 214 L352 264 H8 Z M22 60 C44 92 40 140 24 170 C10 130 10 90 22 60 Z" fill="hsl(220 25% 5%)" stroke="hsl(220 5% 55%)" />}
      <path d={d} fill={solid ? 'hsl(220 5% 48%)' : echo ? 'hsl(220 5% 34%)' : 'hsl(220 30% 4%)'} stroke="hsl(220 5% 78%)" strokeWidth={irr ? 4 : 2.4} />
      <g clipPath="url(#on-mass-clip)">
        {solid && g.sp.map(([a, b, c], i) => <circle key={i} cx={cx + (a - 0.5) * R * 2.3} cy={cy + (b - 0.5) * R * 1.8} r={1 + c * 3} fill={`hsl(220 5% ${36 + c * 32}%)`} />)}
        {echo && g.sp.map(([a, b], i) => <circle key={i} cx={cx + (a - 0.5) * R * 2.3} cy={cy + (b - 0.5) * R * 1.8} r={1.1} fill="hsl(220 5% 60%)" />)}
        {hem && Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${cx - R * 1.1 + i * R * 0.26} ${cy - R} q${R * 0.3} ${R * 0.7} ${-R * 0.1} ${R * 2}`} stroke="hsl(220 5% 55%)" strokeWidth={1} fill="none" />)}
        {derm && <><circle cx={cx + R * 0.35} cy={cy - R * 0.1} r={R * 0.42} fill="hsl(220 5% 88%)" />{g.sp.slice(0, 26).map(([a, b], i) => <path key={i} d={`M${cx - R + a * R * 1.6} ${cy - R * 0.7 + b * R * 1.4} l${5 + a * 9} ${b * 5 - 2}`} stroke="hsl(220 5% 82%)" strokeWidth={1} />)}</>}
        {x.loc === 'bi' && <path d={`M${cx - 6} ${cy - R} Q${cx + 14} ${cy} ${cx - 2} ${cy + R}`} stroke="hsl(220 5% 78%)" strokeWidth={irr ? 4.5 : 1.8} fill="none" />}
        {x.loc === 'multi' && <path d={`M${cx - R * 0.45} ${cy - R} Q${cx - R * 0.2} ${cy} ${cx - R * 0.5} ${cy + R} M${cx + R * 0.35} ${cy - R} Q${cx + R * 0.15} ${cy} ${cx + R * 0.45} ${cy + R} M${cx - R * 0.35} ${cy + 4} Q${cx} ${cy - 14} ${cx + R * 0.26} ${cy + 6} M${cx + R * 0.27} ${cy - R * 0.2} H${cx + R * 1.2}`} stroke="hsl(220 5% 78%)" strokeWidth={irr ? 4.5 : 1.8} fill="none" />}
        {!solid && x.solid > 0 && <ellipse cx={cx + R * 0.45} cy={cy + R * 0.6} rx={Math.max(4, ser)} ry={Math.max(3, ser * 0.75)} fill="hsl(220 5% 56%)" />}
        {!solid && Array.from({ length: x.pap }, (_, i) => { const a = Math.PI * (1.05 + i * 0.21); return <circle key={i} cx={cx + R * 1.03 * Math.cos(a)} cy={cy + R * 0.74 * Math.sin(a)} r={Math.max(5, R * 0.11)} fill="hsl(220 5% 66%)" />; })}
        {g.col.slice(0, flowN).map(([a, b, c], i) => { const px = solid ? cx + (a - 0.5) * R * 1.6 : x.solid > 0 ? cx + R * 0.45 + (a - 0.5) * Math.max(10, ser * 1.5) : cx + R * 1.06 * Math.cos(a * 6.28); const py = solid ? cy + (b - 0.5) * R * 1.2 : x.solid > 0 ? cy + R * 0.6 + (b - 0.5) * Math.max(8, ser) : cy + R * 0.77 * Math.sin(a * 6.28); return <ellipse key={i} cx={px} cy={py} rx={3 + c * 3} ry={2.2} fill={i % 3 ? 'hsl(8 90% 52%)' : 'hsl(212 90% 58%)'} />; })}
      </g>
      {(x.shadow || derm) && <path d={`M${cx - R * 0.3} ${cy + R * 0.5} L${cx + R * 0.7} ${cy + R * 0.5} L${cx + R} 264 L${cx - R * 0.55} 264 Z`} fill="hsl(220 20% 3%)" fillOpacity={0.8} />}
      <g stroke="white" strokeWidth={2}><line x1={14} x2={14 + 20 * z} y1={250} y2={250} /></g><text x={14} y={244} fontSize={10} fill="white">2 cm</text>
    </svg>
  );
}
function IotaLab() {
  const [x, setX] = useState<MassIn>({ ...M0, loc: 'multi', mm: 95, irregular: true, solid: 26, flow: 3, post: true }); const set = (p: Partial<MassIn>) => setX((q) => ({ ...q, ...p, ...(p.known ? {} : { known: 'none' as const }) }));
  const r = iota(x); const o = orads(x); const cat = o.cat; const hues = [0, 200, 150, 60, 28, 352];
  const solid = x.loc === 'solid';
  return (
    <Frame id="iota-lab" title="Build a mass, read the risk" sub="Every control redraws the scan. IOTA simple rules and O-RADS answer together and say why." src={['on-iota08', 'on-orads', 'on-oradstab', 'on-simple']}>
      <Presets items={[{ l: 'Simple 4.5 cm', v: M0 }, { l: 'Endometrioma', v: { ...M0, mm: 60, known: 'endometrioma' as const, echoes: true } }, { l: 'Dermoid', v: { ...M0, mm: 70, known: 'dermoid' as const, shadow: true } }, { l: 'Fibroma', v: { ...M0, loc: 'solid' as const, mm: 65, flow: 2, shadow: true, post: true } }, { l: 'Papillae in a cyst', v: { ...M0, mm: 80, pap: 5, solid: 9, flow: 3 } }, { l: 'Serous cancer', v: { ...M0, loc: 'multi' as const, mm: 120, irregular: true, solid: 50, flow: 4, ascites: true, post: true } }]} onPick={setX} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <ScanMass x={x} />
          <div className="flex gap-1" role="img" aria-label={`O-RADS ${cat}`}>{[1, 2, 3, 4, 5].map((c) => <div key={c} className={cn('flex-1 rounded-lg border p-1.5 text-center text-xs', c === cat ? 'font-bold ring-2 ring-primary' : 'opacity-50')} style={{ background: `hsl(${hues[c]} 65% 50% / .25)` }}>{c}<span className="block text-[10px] leading-tight">{ORADS_RISK[c]}</span></div>)}</div>
          <Verdict tone={cat <= 2 ? 'ok' : cat === 3 ? 'info' : cat === 4 ? 'warn' : 'stop'} title={`O-RADS ${cat}: ${ORADS_RISK[cat]}`}><p>{o.why}.</p><p className="mt-1">{oradsAction(cat, x)}</p>{x.ascites && cat < 3 && <p className="mt-1">Ascites beside a harmless cyst points elsewhere: liver, heart, or another tumor.</p>}</Verdict>
          <Verdict tone={r.verdict === 'benign' ? 'ok' : r.verdict === 'malignant' ? 'stop' : 'warn'} title={`IOTA simple rules: ${r.verdict}`}><p>{r.m.length ? `Malignant signs: ${r.m.map((k) => `${k} ${RULE[k]}`).join(', ')}.` : 'No malignant sign.'} {r.b.length ? `Benign signs: ${r.b.map((k) => `${k} ${RULE[k]}`).join(', ')}.` : 'No benign sign.'}</p>{r.verdict === 'inconclusive' && <p className="mt-1">Both kinds or neither: about 1 mass in 4 ends here. Ask an expert or get MRI.</p>}</Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Chambers" value={x.loc} onChange={(loc) => set({ loc, ...(loc === 'solid' ? { solid: 0, pap: 0, echoes: false } : {}) })} options={[{ v: 'uni', l: '1' }, { v: 'bi', l: '2' }, { v: 'multi', l: '3 or more' }, { v: 'solid', l: 'Solid' }]} />
          <Slider label="Largest diameter" value={x.mm} min={20} max={200} step={5} unit=" mm" onChange={(mm) => set({ mm })} />
          {!solid && <><Slider label="Largest solid part" value={x.solid} min={0} max={60} unit=" mm" onChange={(v) => set({ solid: x.pap > 0 ? Math.max(3, v) : v })} hint="Zero means none. Solid tissue counts from 3 mm." /><Slider label="Papillary projections" value={x.pap} min={0} max={6} onChange={(pap) => set({ pap, solid: pap > 0 ? Math.max(3, x.solid) : x.solid })} /></>}
          <Slider label="Color score" value={x.flow} min={1} max={4} onChange={(flow) => set({ flow })} hint={['none', 'minimal', 'moderate', 'very strong'][x.flow - 1]} />
          <div className="grid grid-cols-2 gap-2"><Toggle label={solid ? 'Irregular outline' : 'Irregular walls'} on={x.irregular} onChange={(irregular) => set({ irregular })} /><Toggle label="Shadow behind" on={x.shadow} onChange={(shadow) => set({ shadow })} />{!solid && <Toggle label="Internal echoes" on={x.echoes} onChange={(echoes) => set({ echoes })} />}<Toggle label="Ascites" on={x.ascites} onChange={(ascites) => set({ ascites })} /><Toggle label="After menopause" on={x.post} onChange={(post) => setX((q) => ({ ...q, post }))} /></div>
          <p className="text-xs text-muted-foreground">Presets for dermoid and endometrioma use the "classic benign lesion" rule. Any change to the picture drops that label.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. rmi-calc ───────────── */
const U_ITEMS = ['Multilocular', 'Solid areas', 'Both sides', 'Ascites', 'Metastases seen'];
function RmiCalc() {
  const [u, setU] = useState([true, true, false, false, false]); const [post, setPost] = useState(true); const [ca, setCa] = useState(60); const [he, setHe] = useState(90);
  const n = u.filter(Boolean).length; const v = rmi(n, post, ca); const ro = roma(he, ca, post); const hi = romaHigh(ro, post); const cut = post ? 2.77 : 1.31;
  const lx = (q: number) => 10 + (Math.log10(clamp(q, 1, 10000)) / 4) * 340;
  return (
    <Frame id="rmi-calc" title="RMI and ROMA" sub="Two scores that sort masses before surgery. Watch how the factor of 9 after menopause works." src={['on-rmi90', 'on-rmiuk', 'on-roma']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="text-sm font-medium">Ultrasound features</div>
          <div className="grid grid-cols-2 gap-2">{U_ITEMS.map((l, i) => <Toggle key={l} label={l} on={u[i]} onChange={(b) => setU((q) => q.map((w, j) => (j === i ? b : w)))} />)}<Toggle label="After menopause" on={post} onChange={setPost} /></div>
          <Slider label="CA-125" value={ca} min={5} max={1000} step={5} unit=" U/mL" onChange={setCa} />
          <Slider label="HE4" value={he} min={20} max={800} step={5} unit=" pmol/L" onChange={setHe} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3 text-center text-lg font-semibold tabular-nums">U {uPoints(n)} x M {post ? 3 : 1} x {ca} = <span style={{ color: v >= 200 ? RED : GREEN }}>{v.toLocaleString('en-US')}</span></div>
          <svg viewBox="0 0 360 50" className="h-auto w-full" role="img" aria-label={`RMI ${v} against a cut-off of 200`}><title>{`RMI on a log scale with the 200 cut-off`}</title><rect x={10} y={18} width={lx(200) - 10} height={12} fill="hsl(150 60% 45% / .5)" /><rect x={lx(200)} y={18} width={350 - lx(200)} height={12} fill="hsl(352 70% 50% / .5)" />{[1, 10, 100, 200, 1000, 10000].map((q) => <text key={q} x={clamp(lx(q), 8, 340)} y={44} fontSize={9} textAnchor="middle" fill="currentColor">{q}</text>)}<path d={`M${lx(v)} 18 l-6 -10 h12 Z`} fill="currentColor" /></svg>
          <Verdict tone={v >= 200 ? 'stop' : 'info'} title={v >= 200 ? 'RMI 200 or more: gynecologic oncology' : v === 0 ? 'RMI 0: no worrying ultrasound feature' : 'RMI under 200'}>{v >= 200 ? 'In the 1990 series this caught 85% of cancers at 97% specificity.' : 'A low score does not outrank a worrying picture. Stage I, mucinous and borderline tumors often sit here.'}</Verdict>
          <Verdict tone={hi ? 'stop' : 'info'} title={`ROMA ${ro.toFixed(2)} of 10: ${hi ? 'high' : 'low'} likelihood`}>Cut-off {cut} {post ? 'after' : 'before'} menopause with the HE4 EIA and ARCHITECT CA 125 II tests. Other assays use other cut-offs. HE4 stays low in endometriosis, and rises with kidney failure.</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. ovary-markers ───────────── */
const MK0: MarkIn = { age: 15, ca125: false, afp: true, hcg: false, ldh: false, inhibin: false, testo: false, cea: false, estro: false, dermoid: false };
const MKL: [keyof MarkIn, string, string][] = [['ca125', 'CA-125', 'over 35 U/mL'], ['afp', 'AFP', 'raised'], ['hcg', 'hCG', 'not pregnant'], ['ldh', 'LDH', 'raised'], ['inhibin', 'Inhibin B or AMH', 'raised'], ['testo', 'Testosterone', 'raised, virilized'], ['cea', 'CEA or CA 19-9', 'raised'], ['estro', 'Estrogen signs', 'early puberty or bleeding'], ['dermoid', 'Fat or hair on scan', 'shadowing']];
function OvaryMarkers() {
  const [s, setS] = useState<MarkIn>(MK0); const r = rankTumors(s); const top = r[0].t; const cellHue: Record<string, number> = { 'Tube (fimbria)': 285, Epithelium: 212, 'Germ cell': 36, 'Sex cord': 150 };
  return (
    <Frame id="ovary-markers" title="Name the tumor from age and markers" sub="Which cell did it come from? Set the age, tick what is abnormal." src={['on-germ', 'on-figoov', 'on-afpmass']}>
      <Presets items={[{ l: 'Girl of 15, AFP', v: MK0 }, { l: 'Girl of 13, LDH', v: { ...MK0, age: 13, afp: false, ldh: true } }, { l: 'Bleeding at 60, inhibin', v: { ...MK0, age: 60, afp: false, inhibin: true, estro: true } }, { l: 'Voice change at 26', v: { ...MK0, age: 26, afp: false, testo: true } }, { l: 'CA-125 at 66', v: { ...MK0, age: 66, afp: false, ca125: true } }]} onPick={setS} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={s.age} min={4} max={85} unit=" y" onChange={(age) => setS((q) => ({ ...q, age }))} />
          <div className="grid grid-cols-2 gap-2">{MKL.map(([k, l, h]) => <Toggle key={k} label={l} hint={h} on={s[k] === true} onChange={(v) => setS((q) => ({ ...q, [k]: v }))} />)}</div>
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label={`Ovary and tube in section; origin ${top.cell}`}><title>{`Ovary and tube with the cell of origin marked`}</title>
            <path d="M20 40 C80 10 150 14 210 34 C240 44 262 40 276 30" stroke={PINK} strokeWidth={12} fill="none" strokeLinecap="round" />{[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M270 32 q${16 + i * 5} ${-14 + i * 10} ${30 - i * 2} ${-10 + i * 16}`} stroke={top.cell === 'Tube (fimbria)' ? PURPLE : PINK} strokeWidth={top.cell === 'Tube (fimbria)' ? 8 : 5} fill="none" strokeLinecap="round" />)}
            <ellipse cx={210} cy={100} rx={86} ry={42} fill="hsl(40 35% 80%)" stroke={top.cell === 'Epithelium' ? BLUE : 'hsl(40 25% 45%)'} strokeWidth={top.cell === 'Epithelium' ? 7 : 2} />
            {([[165, 96, 13], [210, 84, 9], [248, 106, 16], [198, 118, 7]] as const).map(([x, y, q]) => <g key={x}><circle cx={x} cy={y} r={q} fill="hsl(40 40% 90%)" stroke={top.cell === 'Sex cord' ? GREEN : 'hsl(40 25% 50%)'} strokeWidth={top.cell === 'Sex cord' ? 5 : 1.5} /><circle cx={x} cy={y} r={q * 0.4} fill={top.cell === 'Germ cell' ? AMBER : 'hsl(330 30% 60%)'} /></g>)}
            <text x={8} y={138} fontSize={12} fontWeight={600} fill="currentColor">{top.cell}</text>
          </svg>
          <div className="space-y-1.5" aria-live="polite">{r.slice(0, 5).map(({ t, p }) => <div key={t.id} className="text-sm"><div className="flex justify-between"><span>{t.name}</span><span className="tabular-nums text-muted-foreground">{t.cell}</span></div><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${clamp(p * 100, 2, 100)}%`, background: `hsl(${cellHue[t.cell] ?? 200} 65% 50%)` }} /></div></div>)}</div>
          <Verdict tone="info" title={top.name}><p>{top.key}</p><p className="mt-1">{top.rx}</p></Verdict>
          <p className="text-xs text-muted-foreground">Bars are teaching weights from the marker table, not probabilities. Under 30: draw AFP, hCG, LDH before surgery.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 11. brca-planner ───────────── */
function BrcaPlanner() {
  const [g, setG] = useState<Gene>('BRCA1'); const [age, setAge] = useState(34); const [kids, setKids] = useState(false); const [bc, setBc] = useState(false);
  const x = GENES[g]; const lx = (a: number) => 14 + ((a - 20) / 60) * 332; const lynch = x.endo !== null;
  const op = lynch ? 'hysterectomy with tubes and ovaries' : 'removal of tubes and ovaries';
  const state = age < x.from ? 'before' : age <= x.to ? 'in' : 'after';
  const max = Math.max(x.ov[1], x.endo ?? 0, 10);
  return (
    <Frame id="brca-planner" title="Hereditary risk planner" sub="Gene and age in; risk, the surgery window and what to do meanwhile out." src={['on-kuchen', 'on-hbocsurg', 'on-rrso', 'on-hrtrrso', 'on-plsd']}>
      <Segmented<Gene> label="Gene" value={g} onChange={setG} options={(Object.keys(GENES) as Gene[]).map((k) => ({ v: k, l: k }))} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 96" className="h-auto w-full" role="img" aria-label={`Surgery window ${x.from} to ${x.to}, her age ${age}`}><title>{`Life line with the surgery window for ${g}`}</title>
            <line x1={14} x2={346} y1={50} y2={50} stroke="currentColor" strokeOpacity={0.4} strokeWidth={3} /><rect x={lx(x.from)} y={38} width={lx(x.to) - lx(x.from)} height={24} rx={6} fill="hsl(285 55% 50% / .55)" /><text x={clamp((lx(x.from) + lx(x.to)) / 2, 40, 320)} y={30} fontSize={10} textAnchor="middle" fill="currentColor">surgery window</text>
            <line x1={lx(51)} x2={lx(51)} y1={42} y2={74} stroke="currentColor" strokeDasharray="3 3" /><text x={lx(51)} y={86} fontSize={9} textAnchor="middle" fill="currentColor">menopause 51</text>
            {[20, 30, 40, 60, 70, 80].map((a) => <text key={a} x={lx(a)} y={74} fontSize={9} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{a}</text>)}
            <path d={`M${lx(age)} 48 l-7 -14 h14 Z`} fill={RED} /><text x={clamp(lx(age), 20, 340)} y={14} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">{age} now</text>
          </svg>
          <Slider label="Her age" value={age} min={20} max={80} unit=" y" onChange={setAge} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Childbearing done" on={kids} onChange={setKids} /><Toggle label="Had breast cancer" on={bc} onChange={setBc} /></div>
          <div className="space-y-2 rounded-xl border p-3 text-sm"><div>Ovarian cancer: <b>{x.ovText}</b></div><div className="relative h-3 rounded-full bg-muted"><div className="absolute h-3 rounded-full" style={{ left: `${(x.ov[0] / max) * 100}%`, width: `${((x.ov[1] - x.ov[0]) / max) * 100}%`, background: PURPLE }} /></div>{x.endo !== null && <><div>Endometrial cancer: <b>{x.endo}% by 75</b></div><div className="h-3 rounded-full bg-muted"><div className="h-3 rounded-full" style={{ width: `${(x.endo / max) * 100}%`, background: PINK }} /></div></>}<div>Breast: <b>{x.breast}</b></div><p className="text-xs text-muted-foreground">Population: ovary 1.1%, uterus 3.1% over life.</p></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={state === 'in' && kids ? 'stop' : state === 'after' ? 'warn' : 'info'} title={state === 'before' ? `${x.from - age} year${x.from - age === 1 ? '' : 's'} to the window` : state === 'in' ? (kids ? 'Now is the time' : 'In the window, family not complete') : 'Past the usual window: still worth doing'}>{state === 'before' ? `Plan children, then ${op} at ${x.ages}.` : state === 'in' ? (kids ? `Recommend ${op}. Take washings and have the tubes cut finely: hidden cancer sits in the fimbria.` : 'Talk about timing, egg storage and embryo testing. Each year of delay has a price that differs by gene.') : `If the tubes and ovaries are still in, offer ${op}. The risk goes on to 80.`}</Verdict>
          <Row k="Gain">{lynch ? 'Removes the endometrial and ovarian risk almost entirely. Colon screening goes on.' : 'In BRCA carriers: ovarian cancer HR 0.19 (0.13 to 0.27), death from any cause HR 0.32, both from cohorts. A small peritoneal risk stays.'}</Row>
          <Row k="Price">{age < 51 ? 'Instant menopause: hot flashes, bone loss, heart risk.' : 'Little hormonal cost after natural menopause.'}</Row>
          <Row k="Hormones">{age >= 51 ? 'Usually none after about 51.' : bc ? 'Usually barred after receptor-positive breast cancer. Decide triple-negative cases with oncology.' : 'Offer until about 51. Short use did not raise breast cancer in carriers. Estrogen alone if the uterus is out.'}</Row>
          <Row k="Meanwhile">{g === 'BRCA1' || g === 'BRCA2' || g === 'PALB2' ? 'Yearly breast MRI and mammogram from about 30. Talk about risk-reducing mastectomy.' : lynch ? 'Colonoscopy on schedule. Sample the endometrium at any abnormal bleeding.' : 'Pill use lowers ovarian risk. Review breast risk with the family history.'}</Row>
          <Row k="Not useful">CA-125 and ultrasound as a substitute for surgery: no proof that they save lives.</Row>
          <p className="text-sm text-muted-foreground">{x.note} Tubes first and ovaries later is still under trial.</p>
          <Cite ids={x.src} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 12. breast-lump ───────────── */
const L0: LumpIn = { shape: 'oval', margin: 'circ', echo: 'hypo', post: 'none', tall: false, flow: false, calc: false, node: false };
function ScanLump({ x }: { x: LumpIn }) {
  const g = useMemo(() => { const r = rng(21); return { e: Array.from({ length: 40 }, () => r()), s: Array.from({ length: 220 }, () => [r(), r(), r()]) }; }, []);
  const rx = x.shape === 'round' ? 40 : x.tall ? 32 : 58, ry = x.shape === 'round' ? 40 : x.tall ? 52 : 32; const cx = 180, cy = 118;
  const pts = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 2 * Math.PI; let q = 1; if (x.shape === 'irregular') q += (g.e[Math.floor(i / 4)] - 0.45) * 0.5; if (x.margin === 'spiculated') q += i % 2 ? 0.34 : -0.05; if (x.margin === 'angular') q += i % 5 === 0 ? 0.22 : 0; return `${(cx + rx * q * Math.cos(a)).toFixed(1)},${(cy + ry * q * Math.sin(a)).toFixed(1)}`; });
  const fill = x.echo === 'anechoic' ? 'hsl(220 30% 4%)' : x.echo === 'debris' ? 'hsl(220 8% 17%)' : 'hsl(220 5% 26%)';
  return (
    <svg viewBox="0 0 360 240" className="h-auto w-full rounded-2xl" role="img" aria-label="Schematic breast ultrasound"><title>{`Schematic breast ultrasound of the lump`}</title>
      <defs><filter id="on-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.2" /></filter></defs>
      <rect width={360} height={240} fill="hsl(220 5% 40%)" /><rect width={360} height={10} fill="hsl(220 5% 78%)" /><rect y={10} width={360} height={34} fill="hsl(220 5% 27%)" />
      {g.s.map(([a, b, c], i) => <ellipse key={i} cx={a * 360} cy={44 + b * 158} rx={5 + c * 14} ry={1 + c * 1.8} fill={`hsl(220 5% ${42 + c * 26}%)`} fillOpacity={0.6} />)}
      <rect y={204} width={360} height={36} fill="hsl(220 5% 22%)" /><path d="M0 204 H360 M0 214 H360 M0 224 H360" stroke="hsl(220 5% 45%)" /><text x={6} y={234} fontSize={9} fill="white">muscle</text>
      {x.post === 'enhance' && <path d={`M${cx - rx * 0.9} ${cy + ry * 0.6} H${cx + rx * 0.9} L${cx + rx * 1.1} 204 H${cx - rx * 1.1} Z`} fill="hsl(220 5% 88%)" fillOpacity={0.6} />}{x.post === 'shadow' && <path d={`M${cx - rx * 0.8} ${cy + ry * 0.5} H${cx + rx * 0.8} L${cx + rx} 240 H${cx - rx} Z`} fill="hsl(220 15% 5%)" fillOpacity={0.8} />}
      <polygon points={pts.join(' ')} fill={fill} stroke={x.margin === 'circ' ? 'hsl(220 5% 88%)' : 'none'} strokeWidth={2} filter={x.margin === 'indistinct' ? 'url(#on-blur)' : undefined} />
      {x.echo === 'mixed' && <ellipse cx={cx + rx * 0.25} cy={cy} rx={rx * 0.45} ry={ry * 0.5} fill="hsl(220 30% 4%)" />}{x.echo === 'debris' && Array.from({ length: 24 }, (_, i) => <circle key={i} cx={cx + (g.e[i] - 0.5) * rx * 1.4} cy={cy + (g.e[i + 10] - 0.5) * ry * 1.3} r={1.2} fill="hsl(220 5% 70%)" />)}
      {x.calc && Array.from({ length: 9 }, (_, i) => <circle key={i} cx={cx + (g.e[i] - 0.5) * rx * 1.2} cy={cy + (g.e[i + 9] - 0.5) * ry * 1.1} r={2} fill="white" />)}
      {x.flow && Array.from({ length: 8 }, (_, i) => <ellipse key={i} cx={cx + (g.e[i + 3] - 0.5) * rx * 1.8} cy={cy + (g.e[i + 15] - 0.5) * ry * 1.7} rx={5} ry={2.4} fill={i % 2 ? 'hsl(8 90% 52%)' : 'hsl(212 90% 58%)'} />)}
      {x.node && <g><rect x={278} y={50} width={78} height={58} rx={6} fill="hsl(220 10% 12%)" stroke="white" /><ellipse cx={317} cy={82} rx={24} ry={18} fill="hsl(220 5% 24%)" stroke="hsl(220 5% 60%)" /><text x={283} y={61} fontSize={9} fill="white">armpit node</text></g>}
    </svg>
  );
}
function BreastLump() {
  const [age, setAge] = useState(44); const [preg, setPreg] = useState(false); const [x, setX] = useState<LumpIn>({ ...L0, shape: 'irregular', margin: 'angular', tall: true, post: 'shadow' });
  const set = (p: Partial<LumpIn>) => setX((q) => ({ ...q, ...p })); const canP = age >= 15 && age <= 50; const pr = preg && canP; const o = lump(x); const f = firstTest(age, pr);
  const lx = (r: number) => 10 + (r / 100) * 340; const teen = age < 20;
  return (
    <Frame id="breast-lump" title="Lump clinic" sub="Age picks the first test. The picture sets the BI-RADS category, the chance of cancer and the next step." src={['on-afpbreast', 'on-birads', 'on-stavros', 'on-afpteen', 'on-pdqpreg']}>
      <Presets items={[{ l: 'Fibroadenoma, 24', v: { a: 24, p: false, x: L0 } }, { l: 'Simple cyst, 46', v: { a: 46, p: false, x: { ...L0, echo: 'anechoic' as const, post: 'enhance' as const } } }, { l: 'Nursing, 34', v: { a: 34, p: true, x: { ...L0, shape: 'irregular' as const, margin: 'indistinct' as const, tall: true, post: 'shadow' as const } } }, { l: 'Spiky mass, 61', v: { a: 61, p: false, x: { ...L0, shape: 'irregular' as const, margin: 'spiculated' as const, tall: true, post: 'shadow' as const, node: true } } }]} onPick={(v) => { setAge(v.a); setPreg(v.p); setX(v.x); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={age} min={12} max={85} unit=" y" onChange={setAge} /><Toggle label="Pregnant or nursing" on={pr} onChange={(v) => setPreg(v && canP)} />
          <div className="rounded-xl bg-muted/50 p-3 text-sm"><b>{f.t}.</b> {f.why}{teen ? ' In teenagers up to 95% of masses are fibroadenomas and 0.02% of removed masses are malignant; watch 2 to 4 months unless it is over 2 cm or growing.' : ''}</div>
          <ScanLump x={x} />
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Shape" value={x.shape} onChange={(shape) => set({ shape })} options={[{ v: 'oval', l: 'Oval' }, { v: 'round', l: 'Round' }, { v: 'irregular', l: 'Irregular' }]} />
          <Segmented label="Edge" value={x.margin} onChange={(margin) => set({ margin })} options={[{ v: 'circ', l: 'Smooth' }, { v: 'indistinct', l: 'Indistinct' }, { v: 'angular', l: 'Angular' }, { v: 'spiculated', l: 'Spiculated' }]} />
          <Segmented label="Inside" value={x.echo} onChange={(echo) => set({ echo })} options={[{ v: 'anechoic', l: 'Clear fluid' }, { v: 'debris', l: 'Fluid with debris' }, { v: 'hypo', l: 'Solid' }, { v: 'mixed', l: 'Solid and cystic' }]} />
          <Segmented label="Behind it" value={x.post} onChange={(post) => set({ post })} options={[{ v: 'none', l: 'Nothing' }, { v: 'enhance', l: 'Bright' }, { v: 'shadow', l: 'Shadow' }]} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Taller than wide" on={x.tall} onChange={(tall) => set({ tall })} /><Toggle label="Blood flow inside" on={x.flow} onChange={(flow) => set({ flow })} /><Toggle label="Calcifications" on={x.calc} onChange={(calc) => set({ calc })} /><Toggle label="Abnormal node" on={x.node} onChange={(node) => set({ node })} /></div>
          <svg viewBox="0 0 360 40" className="h-auto w-full" role="img" aria-label={`Chance of cancer ${o.lo} to ${o.hi} percent`}><title>{`Chance of cancer for BI-RADS ${o.cat}`}</title><rect x={10} y={8} width={340} height={12} rx={6} fill="currentColor" fillOpacity={0.12} /><rect x={lx(o.lo)} y={8} width={Math.max(4, lx(o.hi) - lx(o.lo))} height={12} rx={4} fill={o.lo >= 50 ? RED : o.lo >= 2 ? AMBER : GREEN} />{[0, 10, 50, 95].map((q) => <text key={q} x={clamp(lx(q), 12, 340)} y={34} fontSize={9} textAnchor="middle" fill="currentColor">{q}%</text>)}</svg>
          <Verdict tone={o.cat === '2' ? 'ok' : o.cat === '3' ? 'info' : o.cat === '4A' || o.cat === '4B' ? 'warn' : 'stop'} title={`BI-RADS ${o.cat}: ${o.name}${o.cat === '2' ? '' : o.cat === '5' ? ', 95% or more' : `, ${o.lo ? `${o.lo} to ${o.hi}%` : 'under 2%'}`}`}><p>{o.next}</p>{o.bad.length > 0 && <p className="mt-1">Suspicious: {o.bad.join(', ')}.</p>}{pr && o.cat !== '2' && <p className="mt-1">Pregnant or nursing: a core biopsy is safe. Do not wait for weaning or birth.</p>}</Verdict>
          <p className="text-xs text-muted-foreground">Bands are the BI-RADS bands. How signs add up here is a teaching rule; the radiologist decides.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 13. screening-tradeoff ───────────── */
const OUT = [['dead', 'Deaths averted', GREEN], ['fp', 'False-positive recalls', AMBER], ['bx', 'Benign biopsies', BLUE], ['over', 'Overdiagnosed', RED]] as const;
function ScreeningTradeoff() {
  const [iv, setIv] = useState('2'); const [st, setSt] = useState('40'); const [sp, setSp] = useState('74'); const [see, setSee] = useState<(typeof OUT)[number][0]>('dead');
  const a = scr(Number(iv), Number(st), Number(sp)); const b = scr(2, 50, 74); const sel = OUT.find((o) => o[0] === see) ?? OUT[0]; const same = iv === '2' && st === '50' && sp === '74';
  const n = a[see]; const sig = (v: number) => (v > 0 ? `+${Number(v.toFixed(1))}` : `${Number(v.toFixed(1))}`);
  return (
    <Frame id="screening-tradeoff" title="Mammography trade-off, per 1000 women" sub="Median results of six national models, tomosynthesis against no screening, counted over a lifetime." src={['on-cisnet', 'on-uspstfbr', 'on-acsbr']}>
      <div className="grid gap-3 sm:grid-cols-3"><Segmented label="How often" value={iv} onChange={setIv} options={[{ v: '2', l: 'Every 2 years' }, { v: '1', l: 'Yearly' }]} /><Segmented label="Start at" value={st} onChange={setSt} options={[{ v: '40', l: '40' }, { v: '45', l: '45' }, { v: '50', l: '50' }]} /><Segmented label="Stop at" value={sp} onChange={setSp} options={[{ v: '74', l: '74' }, { v: '79', l: '79' }]} /></div>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{OUT.map(([k, l, c]) => <button key={k} type="button" aria-pressed={see === k} onClick={() => setSee(k)} className={cn('rounded-xl border p-2 text-left', see === k && 'ring-2 ring-primary')}><span className="block text-xs text-muted-foreground">{l}</span><span className="text-xl font-bold tabular-nums" style={{ color: c }}>{a[k].toLocaleString('en-US')}</span><span className="block text-xs">{same ? 'reference plan' : `${sig(a[k] - b[k])} against 2-yearly 50 to 74`}</span></button>)}</div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="min-w-0"><div className="mb-1 text-sm font-medium">{sel[1]} among 1000 women</div><Dots total={1000} n={Math.min(1000, n)} color={sel[2]} label={`${n} ${sel[1].toLowerCase()} per 1000 women`} /><p className="mt-1 text-xs text-muted-foreground">{n > 1000 ? 'More than 1000: on average every woman is called back at least once over the years.' : see === 'dead' ? 'Rounded to whole women.' : ''}</p></div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="Mammograms" value={a.mam.toLocaleString('en-US')} /><Stat label="Lower breast cancer mortality" value={`${a.mort}%`} /><Stat label="Life-years gained" value={a.ly} /><Stat label="Recalls per death averted" value={Math.round(a.fp / a.dead)} /></div>
          <Verdict tone="info" title={iv === '2' && st === '40' && sp === '74' ? 'This is the USPSTF 2024 plan' : iv === '1' && st === '45' ? 'Close to the American Cancer Society plan (yearly 45 to 54, then every 1 or 2 years)' : iv === '1' ? 'More screening, more of both columns' : 'An option inside the evidence'}>{`It takes ${Math.round(a.mam / a.dead).toLocaleString('en-US')} mammograms and ${Math.round(a.fp / a.dead)} false alarms for each death averted. ${same ? '' : `Compared with 2-yearly 50 to 74: ${sig(a.dead - b.dead)} deaths averted, ${sig(a.fp - b.fp)} false alarms, ${sig(a.over - b.over)} overdiagnosed.`}`}</Verdict>
          <p className="text-xs text-muted-foreground">For average risk. Black women gain more from starting at 40 (about 1.8 more deaths averted per 1000 than from 50). BRCA carriers and others at high risk need MRI, not this table.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 14. nipple-discharge ───────────── */
const D0: DisIn = { spont: true, uni: true, single: true, color: 'bloody', mass: false, preg: false, age: 48 };
function NippleDischarge() {
  const [s, setS] = useState<DisIn>(D0); const set = (p: Partial<DisIn>) => setS((q) => ({ ...q, ...p })); const pr = s.preg && s.age <= 50 && s.age >= 18; const o = discharge({ ...s, preg: pr });
  const col = { milky: 'hsl(45 40% 92%)', green: 'hsl(95 35% 42%)', clear: 'hsl(200 60% 82%)', bloody: 'hsl(355 75% 42%)' }[s.color];
  return (
    <Frame id="nipple-discharge" title="Nipple discharge: harmless, hormonal or a duct problem" sub="Six questions sort it. The ducts light up as you answer." src={['on-afpbreast', 'on-afpbreast12']}>
      <Presets items={[{ l: 'Blood on the bra', v: D0 }, { l: 'Green when squeezed', v: { ...D0, spont: false, uni: false, single: false, color: 'green' as const, age: 38 } }, { l: 'Milk, not pregnant', v: { ...D0, uni: false, single: false, color: 'milky' as const, age: 31 } }, { l: 'Late pregnancy, both sides bloody', v: { ...D0, uni: false, single: false, preg: true, age: 27 } }]} onPick={setS} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 170" className="h-auto w-full" role="img" aria-label={`Duct diagram: ${s.uni ? 'one side' : 'both sides'}, ${s.single ? 'one duct' : 'many ducts'}, ${s.color}`}><title>{`Ducts of both breasts in schematic section`}</title>
            {[90, 270].map((cx, side) => { const act = side === 0 || !s.uni; return <g key={cx}><path d={`M${cx - 74} 20 C${cx - 78} 110 ${cx - 24} 130 ${cx} 134 C${cx + 24} 130 ${cx + 78} 110 ${cx + 74} 20`} fill="hsl(28 45% 82% / .45)" stroke="currentColor" strokeOpacity={0.4} strokeWidth={2} /><rect x={cx - 8} y={130} width={16} height={11} rx={4} fill="hsl(10 40% 60%)" />
              {[-2, -1, 0, 1, 2].map((k) => { const on = act && (!s.single || k === 1); return <g key={k}><path d={`M${cx + k * 2.4} 136 Q${cx + k * 10} 96 ${cx + k * 27} 50`} stroke={on ? col : 'hsl(28 20% 62%)'} strokeWidth={on ? 5 : 2.4} fill="none" strokeLinecap="round" />{[-7, 0, 7].map((q) => <circle key={q} cx={cx + k * 27 + q} cy={44 - Math.abs(q) * 0.5} r={5} fill={on ? col : 'hsl(28 25% 74%)'} />)}</g>; })}
              {act && <path d={`M${cx} 146 c-5 7 -6 14 0 15 c6 -1 5 -8 0 -15 Z`} fill={col} stroke="currentColor" strokeOpacity={0.4} />}{act && s.single && s.color !== 'milky' && s.color !== 'green' && <circle cx={cx + 9} cy={104} r={5} fill={PURPLE} />}{s.mass && side === 0 && <circle cx={cx - 40} cy={84} r={11} fill={PURPLE} />}</g>; })}
          </svg>
          <Slider label="Age" value={s.age} min={18} max={85} unit=" y" onChange={(age) => set({ age })} />
          <Segmented label="Fluid" value={s.color} onChange={(color) => set({ color })} options={[{ v: 'milky', l: 'Milky' }, { v: 'green', l: 'Green, gray' }, { v: 'clear', l: 'Clear, serous' }, { v: 'bloody', l: 'Bloody' }]} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Comes on its own" on={s.spont} onChange={(spont) => set({ spont })} /><Toggle label="One breast" on={s.uni} onChange={(uni) => set({ uni, single: uni && s.single })} /><Toggle label="One duct" on={s.single} onChange={(single) => set({ single, uni: single || s.uni })} /><Toggle label="A lump too" on={s.mass} onChange={(mass) => set({ mass })} /><Toggle label="Pregnant or nursing" on={pr} onChange={(preg) => set({ preg: preg && s.age <= 50 && s.age >= 18 })} /></div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="flex gap-1 text-center text-xs" aria-hidden="true">{([['physio', 'Physiologic', 150], ['galact', 'Hormonal', 212], ['patho', 'Pathologic', 352]] as const).map(([k, l, h]) => <div key={k} className={cn('flex-1 rounded-lg border p-2', o.path === k ? 'font-bold ring-2 ring-primary' : 'opacity-50')} style={{ background: `hsl(${h} 65% 50% / .22)` }}>{l}</div>)}</div>
          <Verdict tone={o.tone} title={o.title}>{o.body}</Verdict>
          {o.why.length > 0 && <div className="text-sm">Pointing to a duct problem: {o.why.join(', ')}.</div>}
          <Row k="Usual cause">{o.path === 'patho' ? 'Papilloma, then duct widening. Cancer in up to 21% of those biopsied.' : o.path === 'galact' ? 'Prolactin: pregnancy, drugs, thyroid, pituitary adenoma.' : 'Duct fluid that squeezing brings out. Harmless.'}</Row>
          <Row k="Do not">{o.path === 'patho' ? 'Trust cytology or a normal mammogram alone.' : o.path === 'galact' ? 'Order a mammogram for milk.' : 'Keep checking by squeezing: it keeps the fluid coming.'}</Row>
          <Button variant="outline" onClick={() => setS(D0)}><RotateCcw className="h-4 w-4" /> Reset</Button>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_ON: Record<string, () => ReactElement> = {
  'ccs-engine': () => <CcsEngine />,
  'colpo-lab': () => <ColpoLab />,
  'hpv-story': () => <HpvStory />,
  'cx-stage': () => <CxStageTool />,
  'pmb-engine': () => <PmbEngine />,
  'ec-molecular': () => <EcMolecular />,
  'ec-stage': () => <EcStageTool />,
  'iota-lab': () => <IotaLab />,
  'rmi-calc': () => <RmiCalc />,
  'ovary-markers': () => <OvaryMarkers />,
  'brca-planner': () => <BrcaPlanner />,
  'breast-lump': () => <BreastLump />,
  'screening-tradeoff': () => <ScreeningTradeoff />,
  'nipple-discharge': () => <NippleDischarge />,
};
