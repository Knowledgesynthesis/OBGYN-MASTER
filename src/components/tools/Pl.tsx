/* eslint-disable react-refresh/only-export-components */
import { useMemo, useRef, useState, type PointerEvent as RPointer, type ReactElement, type ReactNode } from 'react';
import { ArrowRight, Eye, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ACTS, EBL_SCENES, LATE_NAMES, MARKERS, PAS_NO_PREVIA, PAS_PREVIA, PREVIA_BLEED, SCENES,
  bloodVolumeOf, clamp, debrief, dicScore, eblTotal, fetalLoss, lrNeg, lrPos, mapPlan, maternalVolume, pasRisk, pickDrugs, placentaClass, postTest,
  pphCall, rankLate, shockBand, shockIndex, simStart, simStep, traumaPlan, txa, vaginalSuccess, weighed,
  type Act, type DrugIn, type Late, type LateIn, type SimState, type TraumaIn,
} from '@/lib/clinical/pl';

const RED = 'hsl(350 72% 48%)';
const PLAC = 'hsl(330 48% 46%)';
const BLUE = 'hsl(215 70% 52%)';
const WALL = 'hsl(12 45% 62%)';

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
function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span>
    </div>
  );
}

/* ───────────── 1. placenta-map ───────────── */

const CX = 180, CY = 128, RX = 104, RY = 102;
const RAD = 0.021; // radians of wall per mm near the os; the lower segment is drawn enlarged
const wall = (t: number, side: number, inset = 0): [number, number] => [CX + side * (RX - inset) * Math.sin(t), CY + (RY - inset) * Math.cos(t)];
function band(t0: number, t1: number, side: number, thick: number) {
  const n = 48; const out: string[] = []; const inn: string[] = [];
  for (let i = 0; i <= n; i++) {
    const t = t0 + ((t1 - t0) * i) / n;
    const taper = Math.sqrt(Math.max(0, Math.sin((Math.PI * i) / n)));
    const [a, b] = wall(t, side); const [c, d] = wall(t, side, thick * taper);
    out.push(`${a.toFixed(1)},${b.toFixed(1)}`); inn.unshift(`${c.toFixed(1)},${d.toFixed(1)}`);
  }
  return `M${out.join(' L')} L${inn.join(' L')} Z`;
}
/** Uterus in section with the cervix below; the fetal head is a plain circle. */
function UterusBase({ children, label, tone }: { children: ReactNode; label: string; tone?: string }) {
  return (
    <svg viewBox="0 0 360 300" className="h-auto w-full touch-pan-y select-none" role="img" aria-label={label}>
      <title>{label}</title>
      <ellipse cx={CX} cy={CY} rx={RX + 13} ry={RY + 13} fill={tone ?? WALL} fillOpacity={0.45} stroke="currentColor" strokeOpacity={0.35} />
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="hsl(200 60% 70% / .22)" stroke="currentColor" strokeOpacity={0.3} />
      <path d="M160 226 C156 246 154 268 150 288 L176 288 L178 230 Z" fill={WALL} fillOpacity={0.75} stroke="currentColor" strokeOpacity={0.35} />
      <path d="M200 226 C204 246 206 268 210 288 L184 288 L182 230 Z" fill={WALL} fillOpacity={0.75} stroke="currentColor" strokeOpacity={0.35} />
      <text x={222} y={280} fontSize={11} fill="currentColor" className="text-muted-foreground">cervix</text>
      {children}
    </svg>
  );
}
function FetusShape({ x = 180, y = 150, pale = false }: { x?: number; y?: number; pale?: boolean }) {
  const c = pale ? 'hsl(210 15% 78%)' : 'hsl(24 55% 72%)';
  return (
    <g transform={`translate(${x} ${y})`} opacity={0.9}>
      <path d="M10 -30 C44 -40 46 -78 20 -92 M-6 -84 C10 -108 44 -104 48 -82" fill="none" stroke={c} strokeWidth={11} strokeLinecap="round" />
      <path d="M-10 -14 C-48 -34 -52 -84 -16 -98 C10 -106 30 -92 26 -66 C24 -50 16 -40 12 -20 Z" fill={c} stroke="currentColor" strokeOpacity={0.3} />
      <ellipse cx={0} cy={2} rx={27} ry={31} fill={c} stroke="currentColor" strokeOpacity={0.35} />
      <path d="M8 -34 C30 -38 34 -20 24 -12" fill="none" stroke={c} strokeWidth={8} strokeLinecap="round" />
      <path d="M8 -34 C30 -38 34 -20 24 -12" fill="none" stroke="currentColor" strokeOpacity={0.25} strokeWidth={1} />
      <path d="M12 4 L18 4" stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} />
    </g>
  );
}

const MAP_PRESETS = [
  { l: '20 weeks, 12 mm', v: { weeks: 20, edge: 12, vessels: false, cs: 0, ant: false } },
  { l: '36 weeks, covers the os', v: { weeks: 36, edge: -15, vessels: false, cs: 0, ant: false } },
  { l: 'Previa over 3 scars', v: { weeks: 30, edge: -20, vessels: false, cs: 3, ant: true } },
  { l: 'Vessel over the os', v: { weeks: 32, edge: 26, vessels: true, cs: 0, ant: false } },
];

function PlacentaMap() {
  const [s, setS] = useState(MAP_PRESETS[0].v);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef(false);
  const side = s.ant ? -1 : 1;
  const t0 = s.edge * RAD;
  const plan = mapPlan({ weeks: s.weeks, edge: s.edge, vessels: s.vessels, cesareans: s.cs, anterior: s.ant });
  const move = (e: RPointer<HTMLDivElement>) => {
    if (!drag.current || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (r.width < 1) return;
    const x = ((e.clientX - r.left) / r.width) * 360 - CX;
    const y = ((e.clientY - r.top) / r.height) * 300 - CY;
    const t = Math.atan2((side * x) / RX, y / RY);
    setS((p) => ({ ...p, edge: Math.round(clamp(t / RAD, -30, 60)) }));
  };
  const [ex, ey] = wall(t0, side);
  const arc = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 12; i++) { const [a, b] = wall((t0 * i) / 12, side, -7); pts.push(`${a.toFixed(1)},${b.toFixed(1)}`); }
    return `M${pts.join(' L')}`;
  }, [t0, side]);
  const cls = placentaClass(s.edge);
  const [lx, ly] = wall(0.95, -side, 9);
  const [vx, vy] = wall(Math.max(t0, 0.12), side, 10);
  const vag = vaginalSuccess(s.edge);
  return (
    <Frame id="placenta-map" title="Placenta map" sub="Drag the placental edge, or use the slider. The plan follows the millimeters." src={['pl-bcmprevia25', 'pl-rcog27a', 'pl-jansen19', 'pl-smfm37']}>
      <Presets items={MAP_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div ref={ref} className="cursor-grab active:cursor-grabbing"
            onPointerDown={(e) => { drag.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); }}
            onPointerMove={move} onPointerUp={() => { drag.current = false; }} onPointerCancel={() => { drag.current = false; }}>
            <UterusBase label={`Uterus in section, placental edge ${s.edge > 0 ? `${s.edge} mm from the internal os` : 'covering the internal os'}`}>
              <FetusShape x={180} y={138} />
              <path d={band(t0, t0 + 1.55, side, 30)} fill={PLAC} fillOpacity={0.88} stroke="currentColor" strokeOpacity={0.4} />
              {s.vessels && (
                <g>
                  <path d={band(0.8, 1.15, -side, 18)} fill={PLAC} fillOpacity={0.8} />
                  <path d={`M${vx.toFixed(1)} ${vy.toFixed(1)} Q180 236 ${lx.toFixed(1)} ${ly.toFixed(1)}`} fill="none" stroke={RED} strokeWidth={3.5} />
                  <path d={`M${vx.toFixed(1)} ${(vy - 5).toFixed(1)} Q180 229 ${lx.toFixed(1)} ${(ly - 5).toFixed(1)}`} fill="none" stroke={BLUE} strokeWidth={2.5} />
                </g>
              )}
              {s.cs > 0 && Array.from({ length: s.cs }, (_, k) => {
                const [a, b] = wall(0.42 + k * 0.1, -1, -14); const [c, d] = wall(0.42 + k * 0.1, -1, 1);
                return <line key={`scar${k}`} x1={a} y1={b} x2={c} y2={d} stroke="hsl(45 90% 45%)" strokeWidth={3} />;
              })}
              {s.cs > 0 && <text x={62} y={250} fontSize={11} fill="currentColor">{s.cs} scar{s.cs > 1 ? 's' : ''}</text>}
              <circle cx={180} cy={230} r={5} fill="none" stroke="currentColor" strokeWidth={2} />
              <text x={180} y={252} fontSize={11} textAnchor="middle" fill="currentColor">os</text>
              {s.edge > 0 && <path d={arc} fill="none" stroke="hsl(265 80% 60%)" strokeWidth={3} strokeDasharray="4 3" />}
              <circle cx={ex} cy={ey} r={8} fill="hsl(265 80% 60%)" stroke="white" strokeWidth={2} />
              <text x={8} y={18} fontSize={12} fontWeight={700} fill="currentColor">{s.edge > 0 ? `edge ${s.edge} mm from os` : `covers the os by ${-s.edge} mm`}</text>
              <text x={8} y={292} fontSize={10} fill="currentColor" className="text-muted-foreground">front</text>
              <text x={352} y={292} fontSize={10} textAnchor="end" fill="currentColor" className="text-muted-foreground">back</text>
            </UterusBase>
          </div>
          <Slider label="Edge to internal os" value={s.edge} min={-30} max={60} unit=" mm" onChange={(edge) => setS({ ...s, edge })} hint="0 or less: the placenta covers the os" />
          <Slider label="Gestation" value={s.weeks} min={16} max={38} unit=" weeks" onChange={(weeks) => setS({ ...s, weeks })} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={plan.tone} title={plan.title}>{plan.delivery}</Verdict>
          <div>
            <Row k="Will it clear?">{plan.chance}</Row>
            <Row k="Next scan">{plan.rescan}</Row>
            {plan.extra.map((x, i) => <Row key={`x${i}`} k={i === 0 ? 'Also' : ''}>{x}</Row>)}
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Front wall" hint="over any cesarean scar" on={s.ant} onChange={(ant) => setS({ ...s, ant })} />
            <Toggle label="Fetal vessels over the os" hint="extra lobe, type 2" on={s.vessels} onChange={(vessels) => setS({ ...s, vessels })} />
          </div>
          <Slider label="Prior cesareans" value={s.cs} min={0} max={5} onChange={(cs) => setS({ ...s, cs })} />
          {cls === 'previa' ? (
            <div>
              <div className="text-sm font-medium">Emergency bleed by the end of each week, with previa</div>
              <Plot w={360} h={170} x={[34.4, 38.6]} y={[0, 70]} xTicks={[35, 36, 37, 38]} yTicks={[0, 20, 40, 60]} xLabel="Weeks" yLabel="%" title="Cumulative risk of an emergency bleed with placenta previa by week">
                {(sx, sy) => PREVIA_BLEED.map(([w, p]) => (
                  <g key={w}>
                    <rect x={sx(w) - 20} width={40} y={sy(p)} height={sy(0) - sy(p)} rx={3} fill={RED} fillOpacity={w >= 36 && w <= 37 ? 0.95 : 0.45} />
                    <text x={sx(w)} y={sy(p) - 4} textAnchor="middle" fontSize={11} fontWeight={700} fill="currentColor">{p}%</text>
                  </g>
                ))}
              </Plot>
              <p className="text-xs text-muted-foreground">Dark bars: the delivery window. Waiting one more week doubles the risk.</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              {[['1 to 10 mm', 43], ['11 to 20 mm', 85], ['over 20 mm', 82]].map(([l, v]) => (
                <div key={String(l)} className={cn('rounded-xl border p-2', vag === v && !s.vessels && 'border-primary bg-primary/10')}>
                  <div className="text-lg font-bold">{v}%</div><div className="text-xs text-muted-foreground">vaginal birth in labor, {l}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. pas-risk ───────────── */

/** Schematic gray-scale scan of placenta, muscle and bladder; each marker changes the drawing. */
function PasScan({ on, setOn }: { on: Record<string, boolean>; setOn: (id: string) => void }) {
  const muscle = on.thin ? 5 : 20;
  const mt = on.clear ? 107 : 116;
  const holes = [[86, 62, 13, 7], [140, 46, 9, 11], [190, 66, 16, 8], [246, 50, 10, 6], [122, 82, 7, 5]];
  return (
    <svg viewBox="0 0 340 210" className="h-auto w-full rounded-xl" role="img" aria-label="Schematic ultrasound of placenta, uterine wall and bladder">
      <title>{`Schematic scan with ${Object.values(on).filter(Boolean).length} accreta signs shown`}</title>
      <rect width={340} height={210} fill="#0b0d10" />
      <path d="M20 18 Q170 4 320 18 L320 108 Q170 122 20 108 Z" fill="#8d9298" />
      {Array.from({ length: 60 }, (_, i) => <circle key={`sp${i}`} cx={26 + ((i * 53) % 288)} cy={20 + ((i * 29) % 82)} r={1.4} fill={i % 2 ? '#b9bec4' : '#6b7076'} />)}
      {on.lacunae && holes.map(([x, y, a, b], i) => <ellipse key={`h${i}`} cx={x} cy={y} rx={a} ry={b} fill="#15181c" stroke="#c9ced4" strokeWidth={0.6} />)}
      {!on.clear && <path d="M20 112 Q170 126 320 112" stroke="#05070a" strokeWidth={5} fill="none" />}
      <path d={`M20 ${mt} Q170 ${mt + 14} 320 ${mt} L320 ${mt + muscle} Q170 ${mt + 14 + muscle} 20 ${mt + muscle} Z`} fill="#5a6067" />
      {on.bridge && [92, 150, 212, 262].map((x, i) => <path key={`b${x}`} d={`M${x} 96 L${x + (i % 2 ? 6 : -5)} ${mt + 18 + muscle}`} stroke={i % 2 ? '#e0484f' : '#4a86e8'} strokeWidth={3.5} fill="none" strokeLinecap="round" />)}
      <path d={`M40 ${mt + 10 + muscle} Q170 ${mt + 24 + muscle} 300 ${mt + 10 + muscle} L286 196 Q170 206 54 196 Z`} fill="#050608" />
      <path d={`M40 ${mt + 10 + muscle} Q170 ${mt + 24 + muscle} 300 ${mt + 10 + muscle}`} stroke="#f2f4f6" strokeWidth={3} fill="none" strokeDasharray={on.bladder ? '26 16 40 22 12 18' : undefined} />
      <g fontSize={11} fill="#ffffff" fontWeight={600}><text x={28} y={34}>placenta</text><text x={28} y={on.thin ? mt + 15 : mt + 14}>{on.clear ? 'muscle' : 'clear zone, muscle'}</text><text x={150} y={190}>bladder</text></g>
      {MARKERS.map((m, i) => (
        <g key={m.id} role="button" tabIndex={0} aria-label={`${on[m.id] ? 'Remove' : 'Add'} sign: ${m.name}`} onClick={() => setOn(m.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOn(m.id); } }} className="cursor-pointer">
          <circle cx={316} cy={36 + i * 32} r={11} fill={on[m.id] ? 'hsl(275 70% 55%)' : '#22262b'} stroke="#ffffff" strokeWidth={1.2} />
          <text x={316} y={40 + i * 32} fontSize={11} fontWeight={700} textAnchor="middle" fill="#ffffff">{i + 1}</text>
        </g>
      ))}
    </svg>
  );
}

const GRADES: { v: string; l: string; d: number; text: string }[] = [
  { v: '0', l: 'Normal', d: 0, text: 'Decidua lies between villi and muscle. The placenta peels off along it.' },
  { v: '1', l: '1', d: 14, text: 'Villi sit on the muscle with no decidua between. The placenta does not separate cleanly; pulling leaves pieces and opens vessels.' },
  { v: '2', l: '2', d: 34, text: 'Villi inside the muscle. The surgeon sees a bulge, a dense net of vessels on the surface, and dimpling when the cord is pulled.' },
  { v: '3a', l: '3a', d: 52, text: 'Placenta reaches through the serosa. Only a clear, thin layer covers it; the bladder still peels off.' },
  { v: '3b', l: '3b', d: 66, text: 'Placenta grows into the bladder. No plane can be found between bladder and uterus.' },
  { v: '3c', l: '3c', d: 60, text: 'Placenta grows into the sidewall, broad ligament, vagina or another pelvic organ.' },
];
function GradeDrawing({ g }: { g: typeof GRADES[number] }) {
  const xs = [142, 180, 218, 256, 294];
  return (
    <svg viewBox="0 0 340 150" className="h-auto w-full" role="img" aria-label={`Depth of villi, grade ${g.l}`}>
      <title>{`Depth of placental villi: ${g.l}`}</title>
      <rect x={20} y={10} width={300} height={34} fill={PLAC} fillOpacity={0.6} />
      <rect x={20} y={44} width={300} height={10} fill="hsl(45 80% 65%)" fillOpacity={g.v === '0' ? 0.9 : 0.25} />
      <rect x={20} y={54} width={300} height={44} fill={WALL} fillOpacity={0.7} />
      <rect x={20} y={98} width={300} height={4} fill="currentColor" fillOpacity={0.45} />
      <rect x={20} y={106} width={300} height={34} rx={8} fill="hsl(50 70% 55%)" fillOpacity={0.25} stroke="currentColor" strokeOpacity={0.3} />
      {xs.map((x, i) => { const d = g.d * (i % 2 ? 0.78 : 1); return <path key={x} d={`M${x} 34 C${x - 12} ${44 + d / 2} ${x - 5} ${44 + d} ${x} ${44 + d} C${x + 5} ${44 + d} ${x + 12} ${44 + d / 2} ${x} 34`} fill={PLAC} stroke="currentColor" strokeOpacity={0.35} />; })}
      <g fontSize={10} fill="currentColor"><text x={26} y={22}>placenta</text><text x={26} y={53}>decidua{g.v === '0' ? '' : ' (missing)'}</text><text x={26} y={92}>muscle</text><text x={26} y={134}>{g.v === '3c' ? 'other pelvic organ' : 'bladder'}</text></g>
    </svg>
  );
}

function PasRisk() {
  const [prior, setPrior] = useState(2);
  const [previa, setPrevia] = useState(true);
  const [on, setOn] = useState<Record<string, boolean>>({ lacunae: true });
  const [mk, setMk] = useState('lacunae');
  const [present, setPresent] = useState(true);
  const [grade, setGrade] = useState('2');
  const risk = pasRisk(prior, previa);
  const m = MARKERS.find((x) => x.id === mk) ?? MARKERS[0];
  const lr = present ? lrPos(m) : lrNeg(m);
  const post = postTest(risk, lr);
  const n = Object.values(on).filter(Boolean).length;
  const g = GRADES.find((x) => x.v === grade) ?? GRADES[0];
  const high = risk >= 10 || n >= 2 || (n >= 1 && prior > 0);
  const ord = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth or later'][clamp(prior, 0, 5)];
  const data = previa ? PAS_PREVIA : PAS_NO_PREVIA;
  const top = previa ? 80 : 6;
  return (
    <Frame id="pas-risk" title="Accreta risk and scan signs" sub="Scars and previa set the starting risk. The scan moves it." src={['pl-silver06', 'pl-bcmpas25', 'pl-maged23', 'pl-einerson23']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Prior cesareans" value={prior} min={0} max={5} unit={prior === 5 ? ' or more' : ''} onChange={setPrior} hint={`The coming birth would be the ${ord} cesarean`} />
          <Toggle label="Placenta previa" on={previa} onChange={setPrevia} />
          <Plot w={360} h={190} x={[0.4, 6.6]} y={[0, top]} xTicks={[1, 2, 3, 4, 5, 6]} yTicks={previa ? [0, 20, 40, 60, 80] : [0, 2, 4, 6]} xLabel="Number of the cesarean being done" yLabel="Accreta %" title="Risk of accreta by cesarean number">
            {(sx, sy) => data.map((v, i) => (
              <g key={`r${i}`}>
                <rect x={sx(i + 1) - 17} width={34} y={sy(v)} height={Math.max(1, sy(0) - sy(v))} rx={3} fill="hsl(275 65% 55%)" fillOpacity={i === prior ? 1 : 0.35} />
                <text x={sx(i + 1)} y={sy(v) - 4} fontSize={11} textAnchor="middle" fontWeight={i === prior ? 800 : 500} fill="currentColor">{v}%</text>
              </g>
            ))}
          </Plot>
          <div className="rounded-xl border p-3">
            <div className="text-sm font-medium">What one sign does to the risk</div>
            <div className="mt-2 flex flex-wrap gap-1">
              {MARKERS.map((x) => <button key={x.id} type="button" aria-pressed={mk === x.id} onClick={() => setMk(x.id)} className={cn('rounded-full border px-2 py-1 text-xs', mk === x.id && 'border-primary bg-primary/10 font-semibold')}>{x.name}</button>)}
            </div>
            <div className="mt-2"><Segmented value={present ? 'y' : 'n'} options={[{ v: 'y', l: 'Sign seen' }, { v: 'n', l: 'Sign absent' }]} onChange={(v) => setPresent(v === 'y')} /></div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              <Stat label="Before" value={`${risk}%`} /><Stat label="Likelihood ratio" value={lr.toFixed(lr >= 10 ? 0 : 2)} /><Stat label="After" value={`${post < 1 ? post.toFixed(2) : Math.round(post)}%`} tone="hsl(275 65% 55%)" />
            </div>
            <p className="mt-2 text-xs text-muted-foreground">Sensitivity {Math.round(m.sens * 1000) / 10}%, specificity {Math.round(m.spec * 1000) / 10}%. One sign at a time: signs travel together, so their ratios must not be multiplied.</p>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <PasScan on={on} setOn={(id) => setOn((p) => ({ ...p, [id]: !p[id] }))} />
          <ul className="grid gap-1 text-sm">
            {MARKERS.map((x, i) => (
              <li key={x.id}><button type="button" aria-pressed={!!on[x.id]} onClick={() => setOn((p) => ({ ...p, [x.id]: !p[x.id] }))} className={cn('w-full rounded-lg border px-2 py-1.5 text-left', on[x.id] && 'border-primary bg-primary/10')}><b>{i + 1}. {x.name}</b>{on[x.id] ? ' (shown)' : ''}: <span className="text-muted-foreground">{x.text}</span></button></li>
            ))}
          </ul>
          <Verdict tone={high ? 'stop' : risk >= 3 || n > 0 ? 'warn' : 'ok'} title={high ? 'Plan for accreta' : risk >= 3 || n > 0 ? 'Targeted scan by an experienced operator' : 'Low risk'}>
            {high ? 'Accreta center, blood bank, urology and NICU told, steroids, birth at 34+0 to 35+6, placenta left alone, hysterectomy or agreed conservative care.' : risk >= 3 || n > 0 ? 'Look for all five signs at 28 to 32 weeks. A clean scan lowers the risk and does not erase it.' : 'Routine scan of the placental site is enough.'}
          </Verdict>
        </div>
      </div>
      <div className="mt-4 grid gap-3 border-t pt-3 sm:grid-cols-2">
        <div className="min-w-0"><Segmented label="FIGO grade: how deep the villi go" value={grade} options={GRADES.map((x) => ({ v: x.v, l: x.l }))} onChange={setGrade} /><p className="mt-2 text-sm" aria-live="polite">{g.text}</p></div>
        <GradeDrawing g={g} />
      </div>
    </Frame>
  );
}

/* ───────────── 3. apt-lab ───────────── */

/** Deterministic fetal heart rate strip: normal, or sinusoidal in fetal anemia, or terminal. */
function fhrPoints(kind: 'normal' | 'sinusoidal' | 'late' | 'brady' | 'absent'): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= 240; i++) {
    const t = i / 60; // minutes
    const j = Math.sin(i * 1.7) * 2.6 + Math.sin(i * 0.63 + 1) * 3.4;
    let v = 142 + j;
    if (kind === 'normal') { const a = t % 2; v += a > 0.7 && a < 1.1 ? 20 * Math.sin(((a - 0.7) / 0.4) * Math.PI) : 0; }
    if (kind === 'sinusoidal') v = 138 + 11 * Math.sin(t * 4 * 2 * Math.PI);
    if (kind === 'late') { const a = (t + 0.4) % 2; v = 150 + j * 0.25 - (a > 0.7 && a < 1.7 ? 28 * Math.sin((a - 0.7) * Math.PI) : 0); }
    if (kind === 'brady') v = t < 1 ? 140 + j : Math.max(64, 140 - (t - 1) * 90) + j * 0.4;
    if (kind === 'absent') v = 50;
    out.push([t, v]);
  }
  return out;
}
function Strip({ kind, label }: { kind: Parameters<typeof fhrPoints>[0]; label: string }) {
  const pts = useMemo(() => fhrPoints(kind), [kind]);
  return (
    <Plot w={360} h={130} x={[0, 4]} y={[50, 200]} xTicks={[0, 1, 2, 3, 4]} yTicks={[60, 110, 160]} xLabel="Minutes" yLabel="Beats/min" title={label} pad={{ l: 40, r: 8, t: 8, b: 32 }}>
      {(sx, sy) => (
        <g>
          <rect x={sx(0)} width={sx(4) - sx(0)} y={sy(160)} height={sy(110) - sy(160)} fill="hsl(150 60% 45%)" fillOpacity={0.12} />
          {kind === 'absent' ? <text x={sx(2)} y={sy(120)} textAnchor="middle" fontSize={13} fill="currentColor">no fetal heart activity</text> : <path d={pathOf(pts, sx, sy)} fill="none" stroke={kind === 'normal' ? 'hsl(150 60% 38%)' : RED} strokeWidth={1.8} />}
        </g>
      )}
    </Plot>
  );
}

function AptLab() {
  const [weeks, setWeeks] = useState(37);
  const [loss, setLoss] = useState(90);
  const [src, setSrc] = useState<'mother' | 'fetus'>('fetus');
  const f = fetalLoss(weeks, loss);
  const level = clamp(100 - f.pct, 0, 100);
  const spoon = loss < 15 ? `${Math.max(1, Math.round(loss / 5))} teaspoon${Math.round(loss / 5) > 1 ? 's' : ''}` : loss < 120 ? `${Math.round(loss / 15)} tablespoon${Math.round(loss / 15) > 1 ? 's' : ''}` : `${(loss / 240).toFixed(1)} of a cup`;
  const tone = f.band === 'lethal' ? 'stop' : f.band === 'harm' ? 'stop' : loss > 0 ? 'warn' : 'ok';
  return (
    <Frame id="apt-lab" title="How little a fetus can lose" sub="In vasa previa every milliliter on the sheet belongs to the baby." src={['pl-hadlock91', 'pl-fpv', 'pl-fmh11', 'pl-oyelese23', 'pl-apt']}>
      <Presets items={[{ l: '28 weeks, 25 mL', v: [28, 25] }, { l: '34 weeks, 60 mL', v: [34, 60] }, { l: 'Term, 200 mL', v: [39, 200] }]} onPick={([w, l]) => { setWeeks(w); setLoss(l); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Gestation" value={weeks} min={24} max={41} unit=" weeks" onChange={setWeeks} />
          <Slider label="Fetal blood lost" value={loss} min={0} max={320} step={5} unit=" mL" onChange={setLoss} hint={loss > 0 ? `about ${spoon}` : 'nothing lost'} accent={RED} />
          <svg viewBox="0 0 340 190" className="h-auto w-full" role="img" aria-label={`Fetal and placental blood ${f.volume} mL, ${level}% left`}>
            <title>{`Fetus and placenta hold ${f.volume} mL; ${level}% left after losing ${loss} mL`}</title>
            <rect x={24} y={16} width={90} height={150} rx={14} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={2} />
            <rect x={27} y={19 + 144 * (1 - level / 100)} width={84} height={Math.max(0, 144 * (level / 100))} rx={10} fill={RED} fillOpacity={0.8} />
            {[{ v: f.harm, l: `${f.harm} mL: harm` }, { v: f.lethal, l: `${f.lethal} mL: most die` }].map((k) => {
              const y = 19 + 144 * clamp(k.v / Math.max(1, f.volume), 0, 1);
              return <g key={k.l}><line x1={20} x2={126} y1={y} y2={y} stroke="currentColor" strokeWidth={2} strokeDasharray="5 3" /><text x={132} y={y + 4} fontSize={11.5} fill="currentColor">{k.l}</text></g>;
            })}
            <text x={69} y={184} fontSize={11} textAnchor="middle" fill="currentColor">{level}% left</text>
            <text x={232} y={160} fontSize={11} fill="currentColor" className="text-muted-foreground">weight {f.weight} g</text>
            <text x={232} y={176} fontSize={11} fill="currentColor" className="text-muted-foreground">holds {f.volume} mL</text>
          </svg>
          <p className="text-xs text-muted-foreground">Median weight by week (Hadlock); fetus plus placenta = 1 + 0.14 x grams. The fetus alone holds about 300 mL at term. Marks: 20 and 80 mL per kg.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="Loss per kg" value={`${f.perKg} mL/kg`} /><Stat label="Share of all blood" value={`${f.pct}%`} tone={RED} /></div>
          <Verdict tone={tone} title={f.band === 'lethal' ? 'Two thirds died before birth at this loss' : f.band === 'harm' ? 'Over 20 mL/kg: risk of death and brain injury' : loss > 0 ? 'Below 20 mL/kg, and still bleeding' : 'No loss'}>
            {loss > 0 ? 'The mother\'s pulse and pressure stay normal, because it is not her blood. Deliver now.' : 'Move the slider to start the bleed.'}
          </Verdict>
          <Strip kind={f.band === 'lethal' ? 'brady' : f.band === 'harm' ? 'sinusoidal' : 'normal'} label={f.band === 'harm' ? 'Sinusoidal tracing of fetal anemia' : f.band === 'lethal' ? 'Terminal bradycardia' : 'Normal tracing'} />
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>Cesarean at once, general anesthesia if that is fastest.</li>
            <li>Neonatal team and emergency-release O-negative blood to the room.</li>
            <li>Pale baby without response to ventilation: volume by umbilical vein over 5 to 10 minutes.</li>
            <li>Repeat the baby's hemoglobin within hours.</li>
          </ol>
          <div className="rounded-xl border p-3">
            <Segmented label="Apt test: whose blood is in the tube?" value={src} options={[{ v: 'mother', l: 'Maternal' }, { v: 'fetus', l: 'Fetal' }]} onChange={setSrc} />
            <div className="mt-2 flex items-center gap-3">
              <svg viewBox="0 0 110 80" className="h-20 w-28 shrink-0" role="img" aria-label={`Tube after alkali: ${src === 'fetus' ? 'pink' : 'yellow-brown'}`}>
                <title>{`After alkali the tube is ${src === 'fetus' ? 'pink' : 'yellow-brown'}`}</title>
                {[14, 70].map((x, i) => <g key={x}><rect x={x} y={8} width={24} height={54} rx={10} fill={i === 0 ? 'hsl(350 70% 72%)' : src === 'fetus' ? 'hsl(350 70% 72%)' : 'hsl(38 60% 45%)'} stroke="currentColor" strokeOpacity={0.5} /><text x={x + 12} y={76} fontSize={9} textAnchor="middle" fill="currentColor">{i === 0 ? 'before' : 'alkali'}</text></g>)}
                <path d="M44 34 L62 34 M56 29 L62 34 L56 39" stroke="currentColor" fill="none" />
              </svg>
              <p className="text-sm">{src === 'fetus' ? 'Stays pink: fetal hemoglobin resists alkali.' : 'Turns yellow-brown within 2 minutes: adult hemoglobin breaks down.'} It needs a centrifuge and a trained reader, so it suits a small bleed with a normal tracing. It never delays birth.</p>
            </div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. bleed-late ───────────── */

const LATE_PRESETS: { l: string; v: LateIn }[] = [
  { l: 'Hard uterus, one spot', v: { pain: 'constant', tone: 'rigid', fhr: 'late', scan: 'clear', sbp: 96, hr: 122, fib: 210, scar: false, rom: false, blood: 40 } },
  { l: 'Painless gush', v: { pain: 'none', tone: 'soft', fhr: 'normal', scan: 'over', sbp: 112, hr: 98, fib: 470, scar: true, rom: false, blood: 400 } },
  { l: 'Red fluid at rupture', v: { pain: 'none', tone: 'normal', fhr: 'sinusoidal', scan: 'clear', sbp: 122, hr: 84, fib: 480, scar: false, rom: true, blood: 100 } },
  { l: 'Scar, pain, bradycardia', v: { pain: 'constant', tone: 'soft', fhr: 'brady', scan: 'clear', sbp: 88, hr: 128, fib: 420, scar: true, rom: false, blood: 100 } },
];
const LATE_WHERE: Record<Late, string> = {
  abruption: 'Blood collects between placenta and wall. What shows on the pad is the part that found a way down.',
  previa: 'Blood comes from the bed of a placenta that covers the os, straight into the vagina. Little stays hidden.',
  vasa: 'A fetal vessel in the membranes has torn over the os. The blood is the baby\'s.',
  rupture: 'The scar has opened. Blood goes into the abdomen, and the fetus may follow. See Emergencies at delivery and tears.',
  show: 'A little blood with mucus from the opening cervix, or a cervical or vaginal lesion.',
};
function LateDrawing({ k, heavy }: { k: Late; heavy: boolean }) {
  const t0 = k === 'previa' ? -0.35 : 1.0;
  const t1 = k === 'previa' ? 1.1 : 2.5;
  return (
    <UterusBase label={`Where the blood is: ${LATE_NAMES[k]}`} tone={k === 'abruption' ? 'hsl(290 40% 48%)' : undefined}>
      <FetusShape x={176} y={140} pale={k === 'vasa'} />
      <path d={band(t0, t1, 1, 28)} fill={PLAC} fillOpacity={0.88} stroke="currentColor" strokeOpacity={0.4} />
      {k === 'abruption' && (
        <g>
          <path d={band(t0 + 0.15, t1 - 0.35, 1, 14)} fill="hsl(350 80% 28%)" />
          {heavy && <path d={`M${wall(t0, 1, 2).map((v) => v.toFixed(1)).join(' ')} Q246 226 184 234 L182 288`} fill="none" stroke="hsl(350 80% 30%)" strokeWidth={6} strokeLinecap="round" />}
          <text x={352} y={24} fontSize={12} textAnchor="end" fontWeight={700} fill="currentColor">clot behind placenta</text>
        </g>
      )}
      {k === 'previa' && <path d="M180 226 L180 292" stroke={RED} strokeWidth={9} strokeLinecap="round" />}
      {k === 'vasa' && (
        <g>
          <path d="M250 194 Q222 226 176 226 Q140 224 112 196" fill="none" stroke={RED} strokeWidth={4} />
          <path d="M180 228 L180 290" stroke={RED} strokeWidth={5} strokeDasharray="7 5" />
          <circle cx={180} cy={227} r={6} fill="none" stroke={RED} strokeWidth={2} />
          <text x={8} y={24} fontSize={12} fontWeight={700} fill="currentColor">pale fetus, mother well</text>
        </g>
      )}
      {k === 'rupture' && (
        <g>
          <path d="M112 196 L88 222 L104 230 L128 214 Z" fill="hsl(var(--background))" stroke={RED} strokeWidth={2.5} />
          <ellipse cx={58} cy={248} rx={44} ry={22} fill={RED} fillOpacity={0.75} />
          <text x={8} y={24} fontSize={12} fontWeight={700} fill="currentColor">blood in the abdomen</text>
        </g>
      )}
      {k === 'show' && <path d="M180 262 L180 288" stroke={RED} strokeWidth={3} strokeDasharray="3 5" strokeLinecap="round" />}
    </UterusBase>
  );
}
function lateActions(f: LateIn, k: Late): string[] {
  const bad = f.fhr === 'brady' || f.fhr === 'sinusoidal' || f.fhr === 'late';
  const shock = shockIndex(f.hr, f.sbp) > 0.9;
  const a = [shock ? 'Call the hemorrhage team; two large IV lines; blood on its way.' : 'IV line, blood count, type and crossmatch, clotting with fibrinogen.'];
  if (f.scan === 'none') a.push('Scan for the placental site before any finger goes in.');
  else if (k === 'previa') a.push('No digital exam, now or later.');
  else a.push('Previa is excluded: a speculum or digital exam is allowed.');
  if (f.fhr === 'absent') a.push('Fetal death: aim for vaginal birth unless previa, rupture or the mother\'s state forbid it.');
  else if (k === 'vasa') a.push('Cesarean now. NICU team and O-negative blood for the baby.');
  else if (k === 'rupture') a.push('Laparotomy now: baby out, then repair or hysterectomy.');
  else if (bad) a.push('Cesarean now: the fetus is failing. Do not wait for more tests.');
  else if (shock) a.push('Mother unstable: deliver, whatever the gestation.');
  else a.push('Stable: continuous tracing, admit, steroids if birth before 34 weeks is possible.');
  if (f.fib < 300 && f.fib >= 200) a.push(`Fibrinogen ${f.fib} is low for pregnancy: repeat in 30 to 60 minutes, order cryoprecipitate.`);
  else if (f.fib < 200) a.push(`Fibrinogen ${f.fib}: give cryoprecipitate or concentrate now, aim above 200 mg/dL.`);
  else a.push('Repeat clotting tests while bleeding goes on.');
  a.push('Rh negative: Kleihauer-Betke test and Rh immune globulin. Expect hemorrhage after birth.');
  return a;
}
function BleedLate() {
  const [f, setF] = useState<LateIn>(LATE_PRESETS[0].v);
  const rank = useMemo(() => rankLate(f), [f]);
  const [view, setView] = useState<Late | null>(null);
  const top = rank[0];
  const shown = view ?? top.k;
  const set = (p: Partial<LateIn>) => { setView(null); setF((o) => ({ ...o, ...p })); };
  const si = shockIndex(f.hr, f.sbp);
  return (
    <Frame id="bleed-late" title="Whose blood, and from where?" sub="Set the findings. The drawing shows where the blood sits; the list says what to do first." src={['pl-msdabruption', 'pl-brandt23', 'pl-oyelese23', 'pl-trauma14']}>
      <Presets items={LATE_PRESETS} onPick={(v) => { setView(null); setF(v); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Pain" value={f.pain} options={[{ v: 'none', l: 'None' }, { v: 'crampy', l: 'Comes and goes' }, { v: 'constant', l: 'Constant' }]} onChange={(pain) => set({ pain })} />
          <Segmented label="Uterus between contractions" value={f.tone} options={[{ v: 'soft', l: 'Soft' }, { v: 'normal', l: 'Normal' }, { v: 'rigid', l: 'Rigid, tender' }]} onChange={(tone) => set({ tone })} />
          <Segmented label="Tracing" value={f.fhr} options={[{ v: 'normal', l: 'Normal' }, { v: 'late', l: 'Late decels' }, { v: 'sinusoidal', l: 'Sinusoidal' }, { v: 'brady', l: 'Bradycardia' }, { v: 'absent', l: 'No heartbeat' }]} onChange={(fhr) => set({ fhr })} />
          <Segmented label="Scan" value={f.scan} options={[{ v: 'none', l: 'Not done' }, { v: 'clear', l: 'Not over os, no clot' }, { v: 'over', l: 'Over the os' }, { v: 'clot', l: 'Clot behind' }]} onChange={(scan) => set({ scan })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Slider label="Systolic" value={f.sbp} min={60} max={170} unit=" mm Hg" onChange={(sbp) => set({ sbp })} />
            <Slider label="Pulse" value={f.hr} min={55} max={160} unit="/min" onChange={(hr) => set({ hr })} />
            <Slider label="Visible blood" value={f.blood} min={0} max={1500} step={20} unit=" mL" onChange={(blood) => set({ blood })} />
            <Slider label="Fibrinogen" value={f.fib} min={50} max={600} step={10} unit=" mg/dL" onChange={(fib) => set({ fib })} hint="late pregnancy: 400 to 600" />
            <Toggle label="Uterine scar" on={f.scar} onChange={(scar) => set({ scar })} />
            <Toggle label="Began as waters broke" on={f.rom} onChange={(rom) => set({ rom })} />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <LateDrawing k={shown} heavy={f.blood >= 100} />
          <p className="text-sm"><b>{LATE_NAMES[shown]}.</b> {LATE_WHERE[shown]}</p>
          <div className="space-y-1.5" aria-live="polite">
            {rank.map((r) => (
              <button key={r.k} type="button" onClick={() => setView(r.k)} aria-pressed={shown === r.k} className={cn('block w-full rounded-lg border px-2 py-1.5 text-left text-sm', shown === r.k && 'border-primary bg-primary/5')}>
                <span className="flex justify-between gap-2"><b>{LATE_NAMES[r.k]}</b><span className="tabular-nums">{r.share}</span></span>
                <span className="mt-1 block h-1.5 rounded-full bg-muted"><span className="block h-1.5 rounded-full" style={{ width: `${r.share}%`, background: 'hsl(290 60% 52%)' }} /></span>
                {r.why.length > 0 && <span className="mt-1 block text-xs text-muted-foreground">{r.why.join('; ')}</span>}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Bars show the weight of the findings on a teaching scale of 100. They are not a validated probability.</p>
        </div>
      </div>
      <div className="mt-4 grid gap-3 border-t pt-3 lg:grid-cols-2">
        <Strip kind={f.fhr} label={`Tracing: ${f.fhr === 'absent' ? 'no heartbeat' : f.fhr}`} />
        <Verdict tone={si > 1 || f.fhr !== 'normal' || f.fib < 200 ? 'stop' : si >= 0.9 || f.fib < 300 ? 'warn' : 'info'} title={`First five actions (shock index ${si.toFixed(2)})`}>
          <ol className="list-decimal space-y-1 pl-5">{lateActions(f, top.k).map((x) => <li key={x}>{x}</li>)}</ol>
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 5. trauma-clock ───────────── */

const T_PRESETS: { l: string; v: TraumaIn }[] = [
  { l: 'Low-speed collision', v: { weeks: 30, ctx: 2, major: false, bleed: false, tender: false, fhrBad: false, kbPos: false, rhNeg: false, arrest: false } },
  { l: 'Fall, 8 contractions', v: { weeks: 27, ctx: 8, major: false, bleed: false, tender: true, fhrBad: false, kbPos: false, rhNeg: true, arrest: false } },
  { l: 'High-speed crash', v: { weeks: 33, ctx: 10, major: true, bleed: true, tender: true, fhrBad: true, kbPos: true, rhNeg: false, arrest: false } },
  { l: 'Arrest at 31 weeks', v: { weeks: 31, ctx: 0, major: true, bleed: false, tender: false, fhrBad: true, kbPos: false, rhNeg: false, arrest: true } },
];
function TraumaClock() {
  const [t, setT] = useState<TraumaIn>(T_PRESETS[1].v);
  const [min, setMin] = useState(0);
  const p = traumaPlan(t);
  const set = (x: Partial<TraumaIn>) => setT((o) => ({ ...o, ...x }));
  const gx = (h: number) => 20 + (h / 24) * 320;
  const steps = min < 4 ? 'Compressions, airway, uterus pushed to the left by hand. Someone opens the scalpel now.' : min < 5 ? 'No pulse at 4 minutes: incision where she lies.' : 'Baby should be out. Go on with compressions, close later.';
  return (
    <Frame id="trauma-clock" title="Trauma clock" sub="How long to watch, what to send, when to open." src={['pl-trauma14', 'pl-fmh11']}>
      <Presets items={T_PRESETS} onPick={(v) => { setT(v); setMin(0); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Gestation" value={t.weeks} min={12} max={40} unit=" weeks" onChange={(weeks) => set({ weeks })} />
          <Slider label="Contractions in the first 4 hours" value={t.ctx} min={0} max={24} onChange={(ctx) => set({ ctx })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="High-energy or serious injury" on={t.major} onChange={(major) => set({ major })} />
            <Toggle label="Vaginal bleeding" on={t.bleed} onChange={(bleed) => set({ bleed })} />
            <Toggle label="Tender uterus" on={t.tender} onChange={(tender) => set({ tender })} />
            <Toggle label="Nonreassuring tracing" on={t.fhrBad} onChange={(fhrBad) => set({ fhrBad })} />
            <Toggle label="Kleihauer-Betke positive" on={t.kbPos} onChange={(kbPos) => set({ kbPos })} />
            <Toggle label="Rh negative" on={t.rhNeg} onChange={(rhNeg) => set({ rhNeg })} />
          </div>
          <Toggle label="No pulse" hint="cardiac arrest" on={t.arrest} onChange={(arrest) => { set({ arrest }); setMin(0); }} />
        </div>
        <div className="min-w-0 space-y-3">
          {t.arrest ? (
            <>
              <Slider label="Minutes since arrest" value={min} min={0} max={10} unit=" min" onChange={setMin} accent={RED} />
              <svg viewBox="0 0 360 90" className="h-auto w-full" role="img" aria-label={`Minute ${min} after arrest`}>
                <title>{`Minute ${min}: incision due at 4, birth by 5`}</title>
                <rect x={20} y={34} width={320} height={16} rx={8} fill="currentColor" fillOpacity={0.12} />
                <rect x={20 + 4 * 32} y={30} width={32} height={24} rx={4} fill={RED} fillOpacity={0.75} />
                <text x={20 + 4 * 32 + 16} y={24} fontSize={11} textAnchor="middle" fill="currentColor">cut, deliver</text>
                <circle cx={20 + min * 32} cy={42} r={9} fill="hsl(265 80% 60%)" stroke="white" strokeWidth={2} />
                {[0, 4, 5, 10].map((m) => <text key={m} x={20 + m * 32} y={74} fontSize={11} textAnchor="middle" fill="currentColor">{m}</text>)}
              </svg>
              <Verdict tone="stop" title={t.weeks < 20 ? 'Below 20 weeks: standard resuscitation' : t.weeks < 23 ? 'Hysterotomy for the mother' : 'Hysterotomy for mother and baby'}>
                {t.weeks < 20 ? 'The uterus is too small to block the great vessels. Opening it does not help.' : steps}
              </Verdict>
            </>
          ) : (
            <>
              <svg viewBox="0 0 360 120" className="h-auto w-full" role="img" aria-label={`Monitoring for ${p.hours} hours`}>
                <title>{`Monitoring line: ${p.hours} hours`}</title>
                <rect x={20} y={40} width={320} height={18} rx={9} fill="currentColor" fillOpacity={0.12} />
                <rect x={20} y={40} width={Math.max(0, gx(p.hours) - 20)} height={18} rx={9} fill={p.hours === 24 ? RED : 'hsl(150 60% 40%)'} fillOpacity={0.8} />
                {Array.from({ length: t.ctx }, (_, i) => { const x = gx(((i + 0.5) / Math.max(1, t.ctx)) * 4); return <path key={`c${i}`} d={`M${(x - 1.4).toFixed(1)} 38 L${x.toFixed(1)} 20 L${(x + 1.4).toFixed(1)} 38`} stroke="hsl(265 80% 60%)" strokeWidth={1.6} fill="none" />; })}
                {[0, 4, 12, 24].map((h) => <g key={h}><line x1={gx(h)} x2={gx(h)} y1={58} y2={66} stroke="currentColor" /><text x={gx(h)} y={80} fontSize={11} textAnchor="middle" fill="currentColor">{h} h</text></g>)}
                <text x={20} y={104} fontSize={11} fill="currentColor" className="text-muted-foreground">spikes: contractions in the first 4 hours</text>
              </svg>
              <Verdict tone={p.hours === 24 ? 'stop' : p.hours === 4 ? 'info' : 'ok'} title={p.hours === 0 ? 'No monitoring period' : p.hours === 4 ? 'At least 4 hours, then home if quiet' : 'Monitor for 24 hours'}>
                {p.why.length ? <ul className="list-disc pl-4">{p.why.map((w) => <li key={w}>{w}</li>)}</ul> : 'Fewer than 6 contractions, no bleeding, no tenderness, normal tracing. Tell her to return for bleeding, pain, fluid or fewer movements.'}
              </Verdict>
              <div>
                <Row k="Send">Blood count, type and screen{t.weeks >= 20 && (p.hours === 24) ? ', clotting with fibrinogen' : ''}{t.major || t.kbPos ? ', Kleihauer-Betke whatever the Rh type' : t.rhNeg ? ', Kleihauer-Betke to size the dose' : ''}.</Row>
                <Row k="Rh">{t.rhNeg ? 'Rh immune globulin, unless the injury was far from the uterus (a finger or a foot).' : 'Rh positive: none.'}</Row>
                <Row k="Deliver when">{t.weeks < 20 ? 'Not a question at this gestation.' : t.fhrBad && t.weeks >= 23 ? 'Now, if the tracing does not recover once the mother is resuscitated.' : 'The mother cannot be stabilized, or the tracing fails.'}</Row>
                <Row k="Ask">Alone: did someone do this to you?</Row>
              </div>
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. pph-sim ───────────── */

/** Uterus after birth. tone 0 = soft and high, 1 = firm and small. */
function PostUterus({ st, found, cause }: { st: SimState; found: boolean; cause: string }) {
  const k = clamp(st.tone, 0, 1);
  const w = 92 - 28 * k; const h = 92 - 26 * k; const cy = 104 + 12 * k;
  const flow = clamp(st.rate / 90, 0, 1.2);
  return (
    <svg viewBox="0 0 300 250" className="h-auto w-full" role="img" aria-label={`Uterus ${k > 0.65 ? 'firm' : k > 0.4 ? 'half firm' : 'soft'}, bleeding ${Math.round(st.rate)} mL per minute`}>
      <title>{`Uterus ${k > 0.65 ? 'firm' : k > 0.4 ? 'half firm' : 'soft'}; loss ${Math.round(st.rate)} mL per minute`}</title>
      <line x1={10} x2={290} y1={100} y2={100} stroke="currentColor" strokeOpacity={0.3} strokeDasharray="4 4" />
      <text x={288} y={95} fontSize={11} textAnchor="end" fill="currentColor" className="text-muted-foreground">navel</text>
      <path d={`M${150 - w} ${cy} C${150 - w} ${cy - h * 1.15} ${150 + w} ${cy - h * 1.15} ${150 + w} ${cy} C${150 + w} ${cy + 44} 176 186 168 214 L132 214 C124 186 ${150 - w} ${cy + 44} ${150 - w} ${cy} Z`} fill={WALL} fillOpacity={0.35 + 0.5 * k} stroke="currentColor" strokeOpacity={0.45} strokeWidth={1 + 3 * k} />
      <path d={`M150 ${cy - h * 0.5} C${150 + (1 - k) * 46 + 5} ${cy} 160 170 153 212 L147 212 C140 170 ${150 - (1 - k) * 46 - 5} ${cy} 150 ${cy - h * 0.5} Z`} fill={RED} fillOpacity={0.75} />
      {found && cause === 'tissue' && !st.fixed && <ellipse cx={164} cy={cy + 6} rx={17} ry={12} fill={PLAC} stroke="currentColor" />}
      {found && cause === 'trauma' && <path d="M166 214 L176 224 L166 232 L178 242" stroke={st.fixed ? 'hsl(150 60% 40%)' : RED} strokeWidth={3.5} fill="none" strokeDasharray={st.fixed ? '4 3' : undefined} />}
      {st.rate > 9 && Array.from({ length: 1 + Math.round(flow * 5) }, (_, i) => <circle key={`d${i}`} cx={150 + ((i * 7) % 13) - 6} cy={222 + i * 5} r={2.5 + flow * 2} fill={RED} />)}
      <text x={10} y={22} fontSize={13} fontWeight={700} fill="currentColor">{k > 0.65 ? 'Firm' : k > 0.4 ? 'Half firm' : 'Soft, boggy'}</text>
      <text x={10} y={240} fontSize={12} fill="currentColor">{Math.round(st.rate)} mL/min</text>
    </svg>
  );
}

function PphSim() {
  const [idx, setIdx] = useState(0);
  const sc = SCENES[clamp(idx, 0, SCENES.length - 1)];
  const [hist, setHist] = useState<SimState[]>(() => [simStart(SCENES[0])]);
  const st = hist[hist.length - 1];
  const start = (i: number) => { setIdx(i); setHist([simStart(SCENES[i])]); };
  const act = (a: Act | null) => setHist((h) => { const last = h[h.length - 1]; return last.done === 'run' ? [...h, simStep(sc, last, a)] : h; });
  const call = pphCall(st.loss, st.hr, st.sbp, st.dbp);
  const band = shockBand(st.si);
  const db = debrief(st);
  const bv = bloodVolumeOf(sc);
  const last = st.log[st.log.length - 1];
  const maxT = Math.max(15, st.min);
  return (
    <Frame id="pph-sim" title="Hemorrhage simulator" sub="The cause is hidden. Every action costs minutes, and every minute costs blood." src={['pl-who25', 'pl-emotive23', 'pl-woman17', 'pl-methergine', 'pl-hemabate', 'pl-pearle20']}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {SCENES.map((x, i) => <button key={x.id} type="button" aria-pressed={i === idx} onClick={() => start(i)} className={cn('rounded-xl border px-3 py-1.5 text-sm', i === idx && 'border-primary bg-primary/10 font-semibold')}>{x.name}</button>)}
      </div>
      <p className="mb-3 text-sm">{sc.intro}</p>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="min-w-0 space-y-3">
          <PostUterus st={st} found={st.found} cause={sc.cause} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Minute" value={st.min} />
            <Stat label="Weighed loss" value={`${Math.round(st.loss)} mL`} tone={RED} />
            <Stat label="Share of blood" value={`${Math.round((st.loss / bv) * 100)}%`} />
            <Stat label="Pulse" value={st.hr} />
            <Stat label="BP" value={`${st.sbp}/${st.dbp}`} />
            <Stat label="Shock index" value={st.si.toFixed(2)} tone={band.tone === 'stop' ? RED : band.tone === 'warn' ? 'hsl(35 90% 45%)' : undefined} />
          </div>
          <div className="text-sm text-muted-foreground">Fibrinogen {st.log.some((l) => l.act === 'call') ? `${Math.round(st.fib)} mg/dL` : 'unknown: no bloods sent'}</div>
          <Verdict tone={call.who ? 'stop' : 'info'} title={call.us ? 'Hemorrhage by every definition' : call.who ? 'Treat now (WHO 2025 trigger met)' : 'Below the trigger'}>
            {call.signs.length ? `Abnormal: ${call.signs.join(', ')}.` : `Vital signs normal after ${Math.round(st.loss)} mL. That is the trap.`}
          </Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          {st.done === 'run' ? (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {ACTS.map((a) => {
                const n = st.log.filter((l) => l.act === a.id).length;
                return (
                  <button key={a.id} type="button" onClick={() => act(a.id)} className="rounded-xl border px-2.5 py-1.5 text-left text-sm transition hover:border-primary hover:bg-primary/5">
                    <span className="flex justify-between gap-1"><b>{a.name}</b>{n > 0 && <span className="text-xs text-muted-foreground">x{n}</span>}</span>
                    <span className="block text-xs text-muted-foreground">{a.dose}</span>
                  </button>
                );
              })}
              <button type="button" onClick={() => act(null)} className="rounded-xl border border-dashed px-2.5 py-1.5 text-left text-sm hover:bg-muted"><b>Wait and watch</b><span className="block text-xs text-muted-foreground">one minute</span></button>
            </div>
          ) : (
            <Verdict tone={st.done === 'stopped' ? (db.all && st.loss < 1500 ? 'ok' : 'warn') : 'stop'} title={st.done === 'stopped' ? `Bleeding stopped at minute ${st.min}, ${Math.round(st.loss)} mL lost` : `Not controlled: ${Math.round(st.loss)} mL lost by minute ${st.min}`}>
              <p>{sc.reveal}</p>
              <ul className="mt-2 space-y-0.5">
                {db.rows.map((r) => <li key={r.act}>{r.at === null ? 'Missing' : r.at <= 15 ? 'In time' : 'Late'}: <b>{r.name}</b>{r.at === null ? '' : `, minute ${r.at}`}</li>)}
              </ul>
              <p className="mt-2">{db.all ? 'All six parts of the bundle started within 15 minutes. In E-MOTIVE this cut severe hemorrhage from 4.3 to 1.6%.' : 'The bundle was not complete within 15 minutes. In E-MOTIVE usual care completed it in 19% and had 4.3% severe hemorrhage.'} {db.errors > 0 ? `${db.errors} unsafe or useless order${db.errors > 1 ? 's' : ''}: see the log.` : 'No unsafe orders.'}</p>
            </Verdict>
          )}
          {last && <div aria-live="polite" className={cn('rounded-xl border-l-4 bg-muted/60 p-2.5 text-sm', last.tone === 'stop' ? 'border-rose-500' : last.tone === 'warn' ? 'border-amber-500' : 'border-emerald-500')}><b>Minute {last.min}.</b> {last.text}</div>}
          <Plot w={360} h={170} x={[0, maxT]} y={[0, Math.max(1500, Math.ceil(st.loss / 500) * 500)]} xTicks={[0, 15, 30, 45, 60].filter((v) => v <= maxT)} yTicks={[0, 500, 1000, 1500, 3000, 4500].filter((v) => v <= Math.max(1500, st.loss))} xLabel="Minutes" yLabel="Loss mL" title="Cumulative blood loss">
            {(sx, sy) => (
              <g>
                <line x1={sx(15)} x2={sx(15)} y1={sy(0)} y2={14} stroke="hsl(265 80% 60%)" strokeDasharray="4 3" />
                <text x={sx(15) - 3} y={24} fontSize={10} textAnchor="end" fill="currentColor">bundle limit</text>
                <path d={pathOf(hist.map((h): [number, number] => [h.min, h.loss]), sx, sy)} fill="none" stroke={RED} strokeWidth={2.5} />
                <circle cx={sx(st.min)} cy={sy(st.loss)} r={4} fill={RED} />
              </g>
            )}
          </Plot>
          <div className="flex justify-end"><Button variant="outline" onClick={() => start(idx)}><RotateCcw className="h-4 w-4" /> Restart this bed</Button></div>
          {st.log.length > 1 && (
            <details className="text-sm"><summary className="cursor-pointer font-medium">Log ({st.log.length})</summary>
              <ol className="mt-1 space-y-1">{st.log.map((l, i) => <li key={`l${i}`}><b>{l.min}</b> {ACTS.find((a) => a.id === l.act)?.name}: <span className="text-muted-foreground">{l.text}</span></li>)}</ol>
            </details>
          )}
          <p className="text-xs text-muted-foreground">Teaching model for a {sc.kg} kg patient with {(bv / 1000).toFixed(1)} L of blood. Rates and responses are set to show the order of events, not to predict one patient.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. ebl-lab ───────────── */

function Pad({ x, y, fill, n }: { x: number; y: number; fill: number; n: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={58} height={40} rx={6} fill="hsl(200 30% 92%)" stroke="hsl(200 20% 55%)" />
      {fill > 0 && <ellipse cx={29} cy={20} rx={6 + 21 * fill} ry={4 + 14 * fill} fill={RED} fillOpacity={0.75} />}
      <text x={29} y={53} fontSize={10} textAnchor="middle" fill="currentColor">{n}</text>
    </g>
  );
}
function EblLab() {
  const [i, setI] = useState(1);
  const [guess, setGuess] = useState(500);
  const [show, setShow] = useState(false);
  const [wet, setWet] = useState(330);
  const [dry, setDry] = useState(80);
  const [hr, setHr] = useState(104);
  const [sbp, setSbp] = useState(112);
  const s = EBL_SCENES[clamp(i, 0, EBL_SCENES.length - 1)];
  const t = eblTotal(s);
  const pick = (k: number) => { setI(k); setShow(false); setGuess(500); };
  const off = t.total > 0 ? Math.round(((guess - t.total) / t.total) * 100) : 0;
  const level = clamp(s.drapeTotal / 1300, 0, 1);
  const pads = s.items.flatMap((it) => Array.from({ length: Math.min(it.n, 7) }, (_, k) => ({ key: `${it.name}${k}`, name: it.name, fill: clamp(weighed(it.wet, it.dry) / 260, 0, 1) }))).slice(0, 8);
  const call = pphCall(t.total, hr, sbp, 68);
  return (
    <Frame id="ebl-lab" title="Guess, then weigh" sub="Look at the bed, commit to a number, then put it on the scale." src={['pl-qbl', 'pl-who25', 'pl-aafp17']}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {EBL_SCENES.map((x, k) => <button key={x.name} type="button" aria-pressed={k === i} onClick={() => pick(k)} className={cn('rounded-xl border px-3 py-1.5 text-sm', k === i && 'border-primary bg-primary/10 font-semibold')}>{x.name}</button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 220" className="h-auto w-full" role="img" aria-label={`Drape, ${pads.length} pads and ${s.clots > 0 ? 'clots' : 'no clots'}`}>
            <title>{`${s.name}: drape, pads and clots`}</title>
            <path d="M14 20 L110 20 L78 168 L46 168 Z" fill="hsl(200 40% 85% / .35)" stroke="currentColor" strokeOpacity={0.5} />
            <clipPath id="pl-ebl-clip"><path d="M14 20 L110 20 L78 168 L46 168 Z" /></clipPath>
            <g clipPath="url(#pl-ebl-clip)">
              <rect x={10} width={104} y={168 - 140 * level} height={140 * level} fill={RED} fillOpacity={0.6} />
              {show && s.beforePlacenta > 0 && <rect x={10} width={104} y={168 - 140 * level} height={140 * level * (s.beforePlacenta / s.drapeTotal)} fill="hsl(48 80% 60%)" fillOpacity={0.85} />}
            </g>
            <text x={62} y={186} fontSize={11} textAnchor="middle" fill="currentColor">{show ? `drape ${s.drapeTotal} mL` : 'drape'}</text>
            {show && s.beforePlacenta > 0 && <text x={62} y={201} fontSize={10} textAnchor="middle" fill="currentColor">yellow: {s.beforePlacenta} fluid</text>}
            {pads.map((p, k) => <Pad key={p.key} x={128 + (k % 3) * 74} y={12 + Math.floor(k / 3) * 62} fill={p.fill} n={p.name.replace('Perineal pad', 'Peri pad')} />)}
            {s.clots > 0 && <g><path d="M250 196 C244 176 274 168 288 178 C306 168 322 188 312 202 C300 216 262 214 250 196 Z" fill="hsl(350 80% 24%)" /><text x={322} y={214} fontSize={10} textAnchor="end" fill="currentColor">{show ? `clots ${s.clots} mL` : 'clots'}</text></g>}
          </svg>
          <Slider label="Your estimate" value={guess} min={50} max={2500} step={50} unit=" mL" onChange={(v) => { setGuess(v); setShow(false); }} />
          <div className="mt-2 flex gap-2">
            <Button onClick={() => setShow(true)}><Eye className="h-4 w-4" /> Weigh it</Button>
            <Button variant="outline" onClick={() => pick((i + 1) % EBL_SCENES.length)}><ArrowRight className="h-4 w-4" /> Next bed</Button>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          {show ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <tbody>
                    <tr className="border-b"><td className="py-1">Drape {s.drapeTotal} minus {s.beforePlacenta} before the placenta</td><td className="text-right tabular-nums">{t.drape} mL</td></tr>
                    {s.items.map((it) => <tr key={it.name} className="border-b"><td className="py-1">{it.n} x {it.name.toLowerCase()} ({it.wet} g wet minus {it.dry} g dry)</td><td className="text-right tabular-nums">{it.n * weighed(it.wet, it.dry)} mL</td></tr>)}
                    <tr className="border-b"><td className="py-1">Clots</td><td className="text-right tabular-nums">{s.clots} mL</td></tr>
                    <tr><td className="py-1 font-bold">Total</td><td className="text-right font-bold tabular-nums">{t.total} mL</td></tr>
                  </tbody>
                </table>
              </div>
              <Verdict tone={Math.abs(off) <= 15 ? 'ok' : 'warn'} title={Math.abs(off) <= 15 ? `Within ${Math.abs(off)}%` : off < 0 ? `You were ${-off}% too low` : `You were ${off}% too high`}>
                {s.note} Trained staff estimate 33 to 50% low.
              </Verdict>
              <div className="grid gap-3 sm:grid-cols-2">
                <Slider label="Pulse" value={hr} min={60} max={150} unit="/min" onChange={setHr} />
                <Slider label="Systolic" value={sbp} min={70} max={150} unit=" mm Hg" onChange={setSbp} />
              </div>
              <Verdict tone={call.who ? 'stop' : 'ok'} title={call.who ? 'Start the bundle' : 'Below the trigger: keep measuring'}>
                {call.signs.length ? `Abnormal: ${call.signs.join(', ')}. ` : 'No abnormal sign. '}{call.us ? 'Also over 1,000 mL: hemorrhage by the US definition.' : call.who ? 'Under 1,000 mL, so the US definition is not met yet. Treat anyway.' : 'Trigger: 300 mL with an abnormal sign, or 500 mL.'}
              </Verdict>
            </>
          ) : <div className="rounded-xl border-2 border-dashed p-4 text-sm text-muted-foreground">Set your estimate, then weigh it. The drape can hold amniotic fluid as well as blood.</div>}
          <div className="rounded-xl border p-3">
            <div className="text-sm font-medium">One pad on the scale</div>
            <div className="mt-1 grid gap-3 sm:grid-cols-2">
              <Slider label="Wet weight" value={wet} min={10} max={800} step={5} unit=" g" onChange={setWet} />
              <Slider label="Dry weight" value={dry} min={5} max={150} step={5} unit=" g" onChange={setDry} />
            </div>
            <p className="mt-1 text-sm" aria-live="polite">{wet} - {dry} = <b>{weighed(wet, dry)} mL</b>{wet < dry ? '. Wet weight below dry weight: check the scale.' : ' of blood (1 g = 1 mL).'}</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. uterotonic-picker ───────────── */

const D0: DrugIn = { asthma: false, htn: false, organ: false, iv: true, cold: true, us: true, oxyGiven: false, bleeding: true };
const D_PRESETS: { l: string; v: DrugIn }[] = [
  { l: 'First minutes', v: D0 },
  { l: 'Preeclampsia, oxytocin running', v: { ...D0, htn: true, oxyGiven: true } },
  { l: 'Asthma and hypertension', v: { ...D0, asthma: true, htn: true, oxyGiven: true } },
  { l: 'Home birth abroad, no fridge', v: { ...D0, iv: false, cold: false, us: false } },
  { l: 'Prevention', v: { ...D0, bleeding: false } },
];
const ST = {
  now: { l: 'Now', c: 'border-emerald-500/60 bg-emerald-500/10' }, next: { l: 'Next', c: 'border-sky-500/60 bg-sky-500/10' },
  never: { l: 'Never here', c: 'border-rose-500/60 bg-rose-500/10' }, no: { l: 'Not now', c: 'border-border bg-muted/40' },
} as const;
function UterotonicPicker() {
  const [d, setD] = useState<DrugIn>(D_PRESETS[1].v);
  const [birth, setBirth] = useState(40);
  const [first, setFirst] = useState(false);
  const [gap, setGap] = useState(35);
  const set = (p: Partial<DrugIn>) => setD((o) => ({ ...o, ...p }));
  const rows = pickDrugs(d);
  const tx = txa(birth, first ? Math.min(gap, birth) : null, d.bleeding);
  const order = { now: 0, next: 1, no: 2, never: 3 };
  const list = rows.filter((r) => r.name !== 'Tranexamic acid').sort((a, b) => order[a.status] - order[b.status]);
  const both = d.bleeding && d.htn && (d.asthma || d.organ);
  return (
    <Frame id="uterotonic-picker" title="Which drug now, which never" sub="Set the patient and the room." src={['pl-who25', 'pl-methergine', 'pl-hemabate', 'pl-tch24', 'pl-fpin23', 'pl-woman17']}>
      <Presets items={D_PRESETS} onPick={setD} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented value={d.bleeding ? 'b' : 'p'} options={[{ v: 'b', l: 'She is bleeding' }, { v: 'p', l: 'Prevention at birth' }]} onChange={(v) => set({ bleeding: v === 'b' })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Hypertension" hint="chronic, gestational, preeclampsia" on={d.htn} onChange={(htn) => set({ htn })} />
            <Toggle label="Asthma" on={d.asthma} onChange={(asthma) => set({ asthma })} />
            <Toggle label="Active heart, lung, kidney or liver disease" on={d.organ} onChange={(organ) => set({ organ })} />
            <Toggle label="Oxytocin already running" on={d.oxyGiven} onChange={(oxyGiven) => set({ oxyGiven })} />
            <Toggle label="IV line in place" on={d.iv} onChange={(iv) => set({ iv })} />
            <Toggle label="Refrigerated drugs" on={d.cold} onChange={(cold) => set({ cold })} />
            <Toggle label="In the United States" on={d.us} onChange={(us) => set({ us })} />
          </div>
          <div className="rounded-xl border p-3">
            <div className="text-sm font-medium">Tranexamic acid window</div>
            <Slider label="Minutes since birth" value={birth} min={0} max={360} step={5} unit=" min" onChange={setBirth} />
            <svg viewBox="0 0 340 46" className="h-auto w-full" role="img" aria-label="Tranexamic acid window: 180 minutes">
              <title>{`${birth} minutes since birth; the window closes at 180`}</title>
              <rect x={10} y={12} width={160} height={14} rx={7} fill="hsl(150 60% 42%)" fillOpacity={0.6} /><rect x={170} y={12} width={160} height={14} rx={7} fill={RED} fillOpacity={0.35} />
              <circle cx={10 + (birth / 360) * 320} cy={19} r={7} fill="hsl(265 80% 60%)" stroke="white" strokeWidth={2} />
              <text x={170} y={42} fontSize={11} textAnchor="middle" fill="currentColor">3 h</text><text x={10} y={42} fontSize={11} fill="currentColor">birth</text><text x={330} y={42} fontSize={11} textAnchor="end" fill="currentColor">6 h</text>
            </svg>
            <Toggle label="First gram already given" on={first} onChange={setFirst} />
            {first && <Slider label="Minutes since the first gram" value={gap} min={0} max={180} step={5} unit=" min" onChange={setGap} />}
            <p className="mt-2 text-sm font-medium" aria-live="polite">{tx.text}{tx.give && !d.iv ? ' Get an IV line first: other routes are unproven.' : ''}</p>
          </div>
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          {list.map((r) => (
            <div key={r.name} className={cn('rounded-xl border p-3 text-sm', ST[r.status].c)}>
              <div className="flex items-baseline justify-between gap-2"><b className="text-base">{r.name}</b><span className="rounded-full border px-2 text-xs font-semibold">{ST[r.status].l}</span></div>
              <div className="font-medium">{r.dose}</div><div className="text-muted-foreground">{r.why}</div>
            </div>
          ))}
          <Verdict tone={both ? 'stop' : 'info'} title={both ? 'Both second-line injections are out: go to a device' : d.bleeding ? 'Uterus still soft after the second drug?' : 'Then hands off'}>
            {d.bleeding ? 'Vacuum device or balloon before loss reaches 1,500 mL. Uterus firm and still bleeding? Stop the drugs and look for a tear, a lobe or failed clotting.' : 'Check the tone of the uterus. Sustained massage adds nothing once an oxytocic is in.'}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. afe-check ───────────── */

const AFE_STEPS: { m: number; t: string; d: string }[] = [
  { m: 0, t: 'Call the code', d: 'Obstetrics, anesthesia, critical care, neonatal team. Say "possible amniotic fluid embolism".' },
  { m: 1, t: 'Oxygen, airway, CPR if no pulse', d: 'Push the uterus aside by hand. Standard drugs and shocks: pregnancy changes nothing.' },
  { m: 4, t: 'Arrest at 23 weeks or more: deliver', d: 'Incision at 4 minutes, baby out by 5, where she lies. SMFM: immediate delivery.' },
  { m: 5, t: 'Norepinephrine 0.05 to 3.3 mcg/kg/min', d: 'Mean pressure 65 mm Hg, saturation 94 to 98%. Spare the fluids.' },
  { m: 6, t: 'Echo: right ventricle dilated?', d: 'Dobutamine 2.5 to 5 mcg/kg/min or milrinone 0.25 to 0.75; inhaled nitric oxide 5 to 40 ppm.' },
  { m: 8, t: 'Massive transfusion called before she bleeds', d: 'Platelets, INR, fibrinogen now and again soon. Cryoprecipitate for fibrinogen under 200 mg/dL.' },
  { m: 10, t: 'Uterotonics, tranexamic acid, device', d: 'Atony comes with it. Avoid methylergonovine or carboprost where her heart and lungs cannot bear them.' },
];
interface Afe { arrest: boolean; hypo: boolean; resp: boolean; time: boolean; fever: boolean; plt: number; pt: number; fib: number }
const AFE_PRESETS: { l: string; v: Afe }[] = [
  { l: 'Collapse at 8 cm', v: { arrest: true, hypo: true, resp: true, time: true, fever: false, plt: 46, pt: 70, fib: 80 } },
  { l: 'Heavy atony, then low BP', v: { arrest: false, hypo: true, resp: false, time: true, fever: false, plt: 110, pt: 20, fib: 210 } },
  { l: 'Fever 39 C and shock', v: { arrest: false, hypo: true, resp: true, time: true, fever: true, plt: 85, pt: 35, fib: 320 } },
];
function AfeCheck() {
  const [a, setA] = useState<Afe>(AFE_PRESETS[0].v);
  const [min, setMin] = useState(4);
  const set = (p: Partial<Afe>) => setA((o) => ({ ...o, ...p }));
  const d = dicScore(a.plt, a.pt, a.fib);
  const crit = [
    { ok: a.arrest || (a.hypo && a.resp), t: 'Sudden arrest, or systolic under 90 plus respiratory compromise' },
    { ok: d.overt, t: `Overt DIC: score ${d.total} (needs 3 or more)` },
    { ok: a.time, t: 'Began in labor or within 30 minutes of the placenta' },
    { ok: !a.fever, t: 'No fever of 38.0 C or more in labor' },
  ];
  const met = crit.filter((c) => c.ok).length;
  const act = a.arrest || (a.hypo && a.resp);
  const alt = a.fever ? 'Fever points to sepsis first: cultures and antibiotics now.' : !act && a.hypo ? 'Hypotension without a breathing problem after blood loss is hemorrhagic shock until shown otherwise.' : !d.overt && act ? 'Clotting may fail only later: repeat the tests. Also think of pulmonary embolism, a high spinal block, anaphylaxis and heart failure.' : 'Other causes to keep in mind: pulmonary embolism, high spinal block, anaphylaxis, sepsis, heart failure.';
  return (
    <Frame id="afe-check" title="Amniotic fluid embolism check" sub="Four research criteria, the DIC score, and the first ten minutes." src={['pl-clark16', 'pl-smfm9', 'pl-aok22', 'pl-trauma14']}>
      <Presets items={AFE_PRESETS} onPick={setA} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Cardiac arrest" on={a.arrest} onChange={(arrest) => set({ arrest })} />
            <Toggle label="Systolic under 90" on={a.hypo} onChange={(hypo) => set({ hypo })} />
            <Toggle label="Breathless, cyanotic or SpO2 under 90%" on={a.resp} onChange={(resp) => set({ resp })} />
            <Toggle label="In labor or 30 min after placenta" on={a.time} onChange={(time) => set({ time })} />
            <Toggle label="Fever in labor" on={a.fever} onChange={(fever) => set({ fever })} />
          </div>
          <Slider label="Platelets" value={a.plt} min={10} max={300} unit=" thousand/mm3" onChange={(plt) => set({ plt })} hint={`${d.p} point${d.p === 1 ? '' : 's'} (under 100: 1, under 50: 2)`} />
          <Slider label="PT or INR above normal" value={a.pt} min={0} max={150} step={5} unit="%" onChange={(pt) => set({ pt })} hint={`${d.t} point${d.t === 1 ? '' : 's'} (25 to 50%: 1, over 50%: 2)`} />
          <Slider label="Fibrinogen" value={a.fib} min={30} max={600} step={10} unit=" mg/dL" onChange={(fib) => set({ fib })} hint={`${d.f} point${d.f === 1 ? '' : 's'} (under 200: 1)`} />
          <ul className="space-y-1 text-sm" aria-live="polite">
            {crit.map((c) => <li key={c.t} className={cn('rounded-lg border px-2 py-1.5', c.ok ? 'border-emerald-500/50 bg-emerald-500/10' : 'opacity-70')}><b>{c.ok ? 'Met' : 'Not met'}</b>: {c.t}</li>)}
          </ul>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={met === 4 ? 'stop' : act ? 'stop' : 'warn'} title={met === 4 ? 'All four met: amniotic fluid embolism' : act ? `${met} of 4 met: treat as one while you look` : `${met} of 4 met: another cause is more likely`}>
            {alt} The criteria were written for research. No blood test confirms or excludes the diagnosis.
          </Verdict>
          <Slider label="Minute" value={min} min={0} max={10} onChange={setMin} accent="hsl(345 70% 50%)" />
          <ol className="space-y-1.5">
            {AFE_STEPS.map((s) => (
              <li key={s.m} className={cn('flex gap-2 rounded-xl border p-2 text-sm transition', s.m <= min ? 'border-primary/50 bg-primary/5' : 'opacity-50')}>
                <span className="flex h-7 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-xs font-bold tabular-nums">{s.m} min</span>
                <span><b>{s.t}.</b> <span className="text-muted-foreground">{s.d}</span></span>
              </li>
            ))}
          </ol>
          <svg viewBox="0 0 340 110" className="h-auto w-full" role="img" aria-label="Right heart failure first, left heart failure later, then coagulopathy">
            <title>Right heart failure first, left heart later, then coagulopathy</title>
            <path d="M20 84 C40 10 90 14 130 60 S210 84 320 86" fill="none" stroke="hsl(215 70% 52%)" strokeWidth={3} />
            <path d="M20 86 C90 86 110 30 170 30 S260 70 320 80" fill="none" stroke={RED} strokeWidth={3} />
            <path d="M20 86 C130 86 170 80 210 40 S290 22 320 24" fill="none" stroke="hsl(35 90% 48%)" strokeWidth={3} strokeDasharray="6 4" />
            <g fontSize={10.5} fill="currentColor"><text x={28} y={16}>right heart</text><text x={132} y={22}>left heart</text><text x={236} y={13}>clotting failure</text><text x={20} y={104}>collapse</text><text x={320} y={104} textAnchor="end">hours (order only, no scale)</text></g>
          </svg>
          <p className="text-xs text-muted-foreground">Atropine 0.2 mg, ondansetron 8 mg and ketorolac 15 mg ("A-OK") appear in case reports. Nobody has tested them in a trial, and ketorolac impairs platelets.</p>
        </div>
      </div>
      <BloodVolume />
    </Frame>
  );
}
function BloodVolume() {
  const [kg, setKg] = useState(70);
  const [bmi, setBmi] = useState(24);
  const v = maternalVolume(kg, bmi);
  return (
    <div className="mt-4 grid gap-3 border-t pt-3 sm:grid-cols-2">
      <div className="space-y-2"><Slider label="Weight in late pregnancy" value={kg} min={45} max={160} unit=" kg" onChange={setKg} /><Slider label="Body mass index" value={bmi} min={18} max={55} onChange={setBmi} /></div>
      <div className="space-y-2 text-sm"><Stat label="Her blood volume" value={`${(v / 1000).toFixed(1)} L`} /><p>{Math.round(v / kg)} mL per kg at this body mass index. 1,500 mL is {Math.round((1500 / v) * 100)}% of it. The rule of 100 mL per kg would say {(kg / 10).toFixed(1)} L.</p></div>
    </div>
  );
}

export const TOOLS_PL: Record<string, () => ReactElement> = {
  'placenta-map': () => <PlacentaMap />,
  'pas-risk': () => <PasRisk />,
  'apt-lab': () => <AptLab />,
  'bleed-late': () => <BleedLate />,
  'trauma-clock': () => <TraumaClock />,
  'pph-sim': () => <PphSim />,
  'ebl-lab': () => <EblLab />,
  'uterotonic-picker': () => <UterotonicPicker />,
  'afe-check': () => <AfeCheck />,
};
