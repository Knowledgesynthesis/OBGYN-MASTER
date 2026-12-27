/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointer, type ReactElement, type ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eye, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { rangeFill } from '@/lib/range';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Order } from './Kit';
import {
  ACT, ACTS, HBDI, MOVES, POS, WHO_LAG, ZHANG, bishop, clamp, contractions, drillDebrief, drillStart, drillStep, inductionPlan, medianCurve, montevideo, oneIn, ovdCheck, posOf, pressureAt,
  readLabor, readSecond, readUterus, ruptureRisk, stair95, stopRule, tearGrade, toOA, vbacChance, versionPer,
  type Act, type Drill, type Exam, type Grade, type Parity, type PlanIn, type PosCode, type RuptureIn, type Scar, type TearIn, type VbacIn,
} from '@/lib/clinical/lb';

const BONE = 'hsl(42 45% 70%)';
const SKIN = 'hsl(24 55% 72%)';
const PF = 'hsl(350 72% 50%)';
const AF = 'hsl(215 75% 55%)';
const GREEN = 'hsl(155 60% 42%)';
const AMBER = 'hsl(35 90% 50%)';
const TEAL = 'hsl(190 65% 42%)';
const sgn = (v: number) => (v > 0 ? `+${v}` : `${v}`);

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
function List({ items }: { items: string[] }) {
  return <ul className="mt-1 list-disc space-y-0.5 pl-5">{items.map((t) => <li key={t}>{t}</li>)}</ul>;
}
function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span>
    </div>
  );
}
/** Calls back with elapsed seconds while running. Stops on unmount and while the page is hidden. */
function useTicker(on: boolean, cb: (dt: number) => void) {
  const f = useRef(cb);
  useEffect(() => { f.current = cb; });
  useEffect(() => {
    if (!on) return;
    let raf = 0; let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!document.hidden) f.current(dt);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [on]);
}

/* ───────────── shared drawings: pelvis from the side, head from below ───────────── */

/** Curve of the birth canal, sampled: straight down, then forward under the symphysis. */
const AXIS: { x: number; y: number; a: number }[] = (() => {
  const raw: [number, number][] = [];
  for (let i = 0; i <= 60; i++) raw.push([160 + (16 * i) / 60, -60 + (240 * i) / 60]);
  for (let i = 1; i <= 80; i++) { const t = i / 80; const u = 1 - t; raw.push([u * u * 176 + 2 * u * t * 184 + t * t * 62, u * u * 180 + 2 * u * t * 252 + t * t * 268]); }
  for (let i = 1; i <= 40; i++) raw.push([62 - i * 4, 268 + i * 0.5]);
  const out: { x: number; y: number; a: number }[] = [{ x: raw[0][0], y: raw[0][1], a: 0 }];
  for (let i = 1; i < raw.length; i++) { const p = out[i - 1]; out.push({ x: raw[i][0], y: raw[i][1], a: p.a + Math.hypot(raw[i][0] - p.x, raw[i][1] - p.y) }); }
  return out;
})();
const SPINE_ARC = (AXIS.find((p) => p.y >= 200) ?? AXIS[70]).a;
const PX = 12.5; // pixels per centimeter
function axisAt(arc: number) {
  const a = clamp(arc, 0, AXIS[AXIS.length - 1].a);
  let i = AXIS.findIndex((p) => p.a >= a); if (i < 1) i = 1;
  const p = AXIS[i - 1]; const q = AXIS[i]; const t = (a - p.a) / Math.max(0.001, q.a - p.a);
  return { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, rot: (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI - 90 };
}
/** Past +4 the head travels faster on the drawing so that it can leave the canal. */
const advance = (s: number) => (s <= 4 ? s * PX : s <= 5 ? 4 * PX + (s - 4) * 55 : 4 * PX + 55 + (s - 5) * 22);

function PelvisSide({ station, deg, flex, ext = 0, showBody = true, lift = 0, children, label }: { station: number; deg: number; flex: number; ext?: number; showBody?: boolean; lift?: number; children?: ReactNode; label: string }) {
  const head = axisAt(SPINE_ARC + advance(station) - 58);
  const body = axisAt(SPINE_ARC + advance(station) - 148);
  const c = Math.cos((deg * Math.PI) / 180);
  const tilt = head.rot + ext * 28 + (1 - flex) * 38 * c;
  const born = clamp((station - 4) / 4, 0, 1);
  return (
    <svg viewBox="-40 0 400 330" className="h-auto w-full select-none" role="img" aria-label={label}>
      <title>{label}</title>
      <path d="M232 20 L282 20 L284 62 L236 66 Z" fill={BONE} fillOpacity={0.6} stroke="currentColor" strokeOpacity={0.4} />
      <path d="M226 82 C262 96 292 134 294 176 C295 212 284 240 254 262 L244 254 C268 232 274 208 272 180 C270 144 250 118 222 98 Z" fill={BONE} stroke="currentColor" strokeOpacity={0.5} />
      {[[250, 112], [276, 146], [283, 180], [278, 214]].map(([x, y]) => <line key={`s${y}`} x1={x - 12} y1={y + 3} x2={x + 10} y2={y - 6} stroke="currentColor" strokeOpacity={0.35} />)}
      <text x={300} y={150} fontSize={11} fill="currentColor" className="text-muted-foreground">sacrum</text>
      <path d={`M254 262 C ${226 - born * 30} ${286 + born * 22} ${190 - born * 40} ${300 + born * 14} ${150 - born * 40} ${300 + born * 12}`} fill="none" stroke="hsl(350 45% 55%)" strokeWidth={9 - born * 4} strokeLinecap="round" strokeOpacity={0.7} />
      <line x1={100} y1={124 - lift} x2={224} y2={88} stroke={TEAL} strokeDasharray="5 4" strokeOpacity={0.8} />
      <text x={118} y={106 - lift} fontSize={11} fill={TEAL}>inlet</text>
      <line x1={112} y1={200} x2={272} y2={200} stroke={AMBER} strokeDasharray="5 4" strokeOpacity={0.9} />
      <text x={116} y={214} fontSize={11} fill={AMBER}>spines (0)</text>
      {showBody && (
        <g opacity={0.8}>
          <ellipse cx={0} cy={0} rx={50} ry={46} transform={`translate(${body.x.toFixed(1)} ${body.y.toFixed(1)}) rotate(${body.rot.toFixed(1)})`} fill={SKIN} fillOpacity={0.55} stroke="currentColor" strokeOpacity={0.25} />
          <line x1={body.x} y1={body.y} x2={head.x} y2={head.y} stroke={SKIN} strokeWidth={34} strokeLinecap="round" strokeOpacity={0.7} />
        </g>
      )}
      <g transform={`translate(${head.x.toFixed(1)} ${head.y.toFixed(1)}) rotate(${tilt.toFixed(1)})`}>
        <ellipse cx={0} cy={0} rx={48} ry={58} fill={SKIN} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} />
        {Math.abs(c) > 0.3 && <path d={`M${c * 44} -26 q${c * 12} 6 ${c * 1} 12`} fill={SKIN} stroke="currentColor" strokeOpacity={0.7} strokeWidth={1.5} />}
        {Math.abs(c) > 0.3 && <path d={`M${c * 28} -16 l${c * 9} 3`} stroke="currentColor" strokeWidth={2} strokeOpacity={0.8} />}
        <ellipse cx={c * 6} cy={-12} rx={5} ry={8} fill="none" stroke="currentColor" strokeOpacity={0.45} />
        <path d={`M${-c * 26} 42 l-6 9 l12 0 Z`} fill={PF} />
        <path d={`M${c * 27} 38 l7 7 l-7 7 l-7 -7 Z`} fill={AF} />
      </g>
      <g transform={`translate(0 ${-lift})`}>
        <ellipse cx={92} cy={150} rx={12} ry={30} transform="rotate(-14 92 150)" fill={BONE} stroke="currentColor" strokeOpacity={0.6} />
        <text x={16} y={138} fontSize={11} fill="currentColor" className="text-muted-foreground">symphysis</text>
      </g>
      {children}
    </svg>
  );
}

/** Where the landmarks lie for an examiner looking up from below. Center 110, 110. */
function landmarks(deg: number, flex: number, asyn: number, r = 62) {
  const a = (deg * Math.PI) / 180; const ox = Math.sin(a); const oy = -Math.cos(a);
  const dy = asyn * 24; const p = r * (0.18 + 0.5 * (1 - flex)); const q = r * (0.86 - 0.5 * (1 - flex));
  return { pf: [110 + ox * p, 110 + oy * p + dy] as const, af: [110 - ox * q, 110 - oy * q + dy] as const, ox, oy, dy };
}
function PelvisBelow({ deg, flex, asyn = 0, reveal = true, finger, label }: { deg: number; flex: number; asyn?: number; reveal?: boolean; finger?: [number, number]; label: string }) {
  const { pf, af, ox, oy, dy } = landmarks(deg, flex, asyn);
  const id = reveal ? 'open' : 'blind';
  const perp = [-oy, ox];
  const marks = (
    <g>
      <line x1={pf[0]} y1={pf[1]} x2={af[0]} y2={af[1]} stroke="currentColor" strokeWidth={2.5} strokeOpacity={0.8} />
      {[(-1), 1].map((k) => { const b = ((deg + k * 52) * Math.PI) / 180; return <line key={k} x1={pf[0]} y1={pf[1]} x2={pf[0] + Math.sin(b) * 34} y2={pf[1] - Math.cos(b) * 34} stroke="currentColor" strokeWidth={2} strokeOpacity={0.7} />; })}
      <line x1={af[0] - perp[0] * 36} y1={af[1] - perp[1] * 36} x2={af[0] + perp[0] * 36} y2={af[1] + perp[1] * 36} stroke="currentColor" strokeWidth={2} strokeOpacity={0.7} />
      <line x1={af[0]} y1={af[1]} x2={af[0] - ox * 22} y2={af[1] - oy * 22} stroke="currentColor" strokeWidth={2} strokeOpacity={0.7} />
      <circle cx={pf[0]} cy={pf[1]} r={5} fill={PF} />
      <path d={`M${af[0] + ox * 12} ${af[1] + oy * 12} L${af[0] + perp[0] * 9} ${af[1] + perp[1] * 9} L${af[0] - ox * 12} ${af[1] - oy * 12} L${af[0] - perp[0] * 9} ${af[1] - perp[1] * 9} Z`} fill={AF} />
    </g>
  );
  return (
    <svg viewBox="0 0 220 226" className="h-auto w-full select-none" role="img" aria-label={label}>
      <title>{label}</title>
      <defs>
        <clipPath id={`lb-head-${id}`}><circle cx={110} cy={110} r={66} /></clipPath>
        <clipPath id={`lb-finger-${id}`}><circle cx={finger?.[0] ?? 110} cy={finger?.[1] ?? 110} r={17} /></clipPath>
      </defs>
      <ellipse cx={110} cy={112} rx={86} ry={90} fill={BONE} fillOpacity={0.35} stroke="currentColor" strokeOpacity={0.4} />
      <rect x={88} y={14} width={44} height={16} rx={7} fill={BONE} stroke="currentColor" strokeOpacity={0.6} />
      <path d="M82 206 Q110 184 138 206 L128 214 Q110 200 92 214 Z" fill={BONE} stroke="currentColor" strokeOpacity={0.6} />
      <circle cx={28} cy={118} r={6} fill={AMBER} /><circle cx={192} cy={118} r={6} fill={AMBER} />
      <text x={110} y={11} fontSize={10} textAnchor="middle" fill="currentColor">symphysis</text>
      <text x={110} y={224} fontSize={10} textAnchor="middle" fill="currentColor">sacrum</text>
      <text x={3} y={104} fontSize={10} fill="currentColor">her right</text>
      <text x={217} y={104} fontSize={10} textAnchor="end" fill="currentColor">her left</text>
      <circle cx={110} cy={110} r={66} fill={reveal ? SKIN : 'hsl(var(--muted))'} stroke="currentColor" strokeOpacity={0.6} strokeWidth={1.5} />
      <g clipPath={`url(#lb-head-${id})`}>
        {reveal ? marks : (
          <g clipPath={`url(#lb-finger-${id})`}>
            <circle cx={finger?.[0] ?? 110} cy={finger?.[1] ?? 110} r={17} fill={SKIN} />
            {marks}
          </g>
        )}
      </g>
      {!reveal && finger && <circle cx={finger[0]} cy={finger[1]} r={17} fill="none" stroke={TEAL} strokeWidth={3} />}
      {reveal && Math.abs(dy) > 4 && <text x={110} y={dy > 0 ? 62 : 166} fontSize={9} textAnchor="middle" fill="currentColor">{dy > 0 ? 'front bone leads' : 'back bone leads'}</text>}
    </svg>
  );
}

/* ───────────── 1. cardinal-3d ───────────── */

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const PRESENT = [
  { id: 'vertex', l: 'Flexed vertex', cm: 9.5, t: 'Suboccipitobregmatic. The best fit.' },
  { id: 'sinciput', l: 'Unflexed', cm: 11.5, t: 'Occipitofrontal. Common with occiput posterior; slow, but often born.' },
  { id: 'brow', l: 'Brow', cm: 13.5, t: 'Occipitomental. Larger than any pelvic diameter it has to pass, so it must convert or be born by cesarean.' },
  { id: 'face', l: 'Face', cm: 9.5, t: 'Submentobregmatic. Can be born if the chin is anterior; chin posterior cannot extend further and gets stuck.' },
];
function CardinalLab() {
  const [p, setP] = useState(0);
  const [run, setRun] = useState(false);
  const [pr, setPr] = useState('vertex');
  const max = MOVES.length - 1;
  useTicker(run, (dt) => { const n = p + dt * 0.45; setP(Math.min(max, n)); if (n >= max) setRun(false); });
  const i = Math.min(max - 1, Math.floor(p)); const t = p - i;
  const A = MOVES[i]; const B = MOVES[i + 1];
  const s = lerp(A.station, B.station, t); const deg = lerp(A.deg, B.deg, t); const flex = lerp(A.flex, B.flex, t); const ext = lerp(A.ext, B.ext, t);
  const M = MOVES[Math.round(p)];
  const pres = PRESENT.find((x) => x.id === pr) ?? PRESENT[0];
  const go = (k: number) => { setRun(false); setP(clamp(k, 0, max)); };
  return (
    <Frame id="cardinal-3d" title="Birth canal simulator" sub="Move the head through the pelvis. One view is from the side, the other is what the examining hand meets from below." src={['lb-glowmech', 'lb-facebrow']}>
      <div className="grid gap-3 sm:grid-cols-[3fr_2fr]">
        <div className="min-w-0"><PelvisSide station={s} deg={deg} flex={flex} ext={ext} label={`Pelvis in side section, head at ${M.name.toLowerCase()}, station about ${sgn(Math.round(clamp(s, -5, 5)))}`} /></div>
        <div className="min-w-0">
          <PelvisBelow deg={deg} flex={flex} label={`From below: ${posOf(deg).name}`} />
          <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
            <span><b style={{ color: PF }}>Red</b>: posterior fontanelle (Y)</span><span><b style={{ color: AF }}>Blue</b>: anterior fontanelle (diamond)</span>
          </div>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <Button variant="outline" onClick={() => go(Math.ceil(p) - 1)} disabled={p <= 0} aria-label="Previous movement"><ArrowLeft className="h-4 w-4" /></Button>
        <Button onClick={() => { if (p >= max) setP(0); setRun(!run); }}>{run ? <><Pause className="h-4 w-4" /> Pause</> : <><Play className="h-4 w-4" /> Play</>}</Button>
        <Button variant="outline" onClick={() => go(Math.floor(p) + 1)} disabled={p >= max} aria-label="Next movement"><ArrowRight className="h-4 w-4" /></Button>
        <input type="range" style={rangeFill(p, 0, max)} min={0} max={max} step={0.05} value={p} onChange={(e) => go(Number(e.target.value))} className="min-w-0 flex-1" aria-label="Progress through the canal" />
      </div>
      <div className="mt-2 flex flex-wrap gap-1">
        {MOVES.map((m, k) => <button key={m.id} type="button" onClick={() => go(k)} aria-pressed={M.id === m.id} className={cn('rounded-full border px-2 py-0.5 text-xs', M.id === m.id ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{m.name}</button>)}
      </div>
      <div className="mt-3 rounded-xl bg-muted/60 p-3 text-sm" aria-live="polite">
        <div className="font-semibold">{M.name}: {M.does}</div>
        <div className="mt-1"><b>Why.</b> {M.why}</div>
        <div className="mt-1"><b>By touch.</b> {M.feel}</div>
      </div>
      <div className="mt-4">
        <Segmented label="Which diameter leads?" value={pr} options={PRESENT.map((x) => ({ v: x.id, l: x.l }))} onChange={setPr} />
        <svg viewBox="0 0 360 70" className="mt-2 h-auto w-full" role="img" aria-label={`${pres.l}: ${pres.cm} cm against the pelvis`}>
          <title>{`${pres.l}: ${pres.cm} cm against the pelvis`}</title>
          {[{ l: 'Between the spines', v: 10 }, { l: 'Inlet, transverse', v: 13.5 }].map((b, k) => (
            <g key={b.l}><rect x={120} y={6 + k * 22} width={b.v * 16} height={12} rx={3} fill={BONE} stroke="currentColor" strokeOpacity={0.3} /><text x={114} y={16 + k * 22} fontSize={11} textAnchor="end" fill="currentColor">{b.l}</text><text x={124 + b.v * 16} y={16 + k * 22} fontSize={10} fill="currentColor">{b.v}</text></g>
          ))}
          <rect x={120} y={50} width={pres.cm * 16} height={12} rx={3} fill={pres.cm > 13 ? PF : pres.cm > 10 ? AMBER : GREEN} /><text x={114} y={60} fontSize={11} textAnchor="end" fill="currentColor">{pres.l}</text><text x={124 + pres.cm * 16} y={60} fontSize={10} fill="currentColor">{pres.cm} cm</text>
        </svg>
        <p className="text-sm text-muted-foreground">{pres.t}</p>
      </div>
    </Frame>
  );
}

/* ───────────── 2. vaginal-exam ───────────── */

const EXAMS: { deg: number; flex: number; asyn: -1 | 0 | 1; st: number }[] = [
  { deg: 45, flex: 0.95, asyn: 0, st: 1 }, { deg: 180, flex: 0.35, asyn: 0, st: 0 }, { deg: 90, flex: 0.7, asyn: 1, st: -1 }, { deg: 315, flex: 0.9, asyn: 0, st: 2 }, { deg: 225, flex: 0.45, asyn: 0, st: -2 },
  { deg: 270, flex: 0.65, asyn: -1, st: -1 }, { deg: 0, flex: 1, asyn: 0, st: 3 }, { deg: 135, flex: 0.5, asyn: 0, st: 1 }, { deg: 90, flex: 0.8, asyn: 0, st: 0 }, { deg: 270, flex: 0.7, asyn: 1, st: -2 },
];
function ExamTrainer() {
  const [n, setN] = useState(0);
  const [f, setF] = useState<[number, number]>([110, 110]);
  const [ans, setAns] = useState<{ pos?: PosCode; st?: number; as?: number }>({});
  const [shown, setShown] = useState(false);
  const [score, setScore] = useState({ ok: 0, all: 0 });
  const box = useRef<HTMLDivElement>(null);
  const c = EXAMS[n % EXAMS.length];
  const lm = landmarks(c.deg, c.flex, c.asyn);
  const move = (x: number, y: number) => { const d = Math.hypot(x - 110, y - 110); const k = d > 60 ? 60 / d : 1; setF([110 + (x - 110) * k, 110 + (y - 110) * k]); };
  const ptr = (e: RPointer<HTMLDivElement>) => { const r = box.current?.getBoundingClientRect(); if (!r || r.width < 1) return; move(((e.clientX - r.left) / r.width) * 220, ((e.clientY - r.top) / r.height) * 226); };
  const near = (p: readonly [number, number]) => Math.hypot(p[0] - f[0], p[1] - f[1]);
  const vx = lm.af[0] - lm.pf[0]; const vy = lm.af[1] - lm.pf[1]; const u = clamp(((f[0] - lm.pf[0]) * vx + (f[1] - lm.pf[1]) * vy) / Math.max(1, vx * vx + vy * vy), 0, 1);
  const line = Math.hypot(lm.pf[0] + vx * u - f[0], lm.pf[1] + vy * u - f[1]);
  const feel = near(lm.pf) < 15 ? 'A small soft spot. Three sutures meet: a Y.' : near(lm.af) < 18 ? 'A large soft diamond. Four sutures meet.' : line < 14 ? 'One long straight ridge: the sagittal suture. Follow it to an end.' : 'Smooth bone. Keep moving.';
  const truth = posOf(c.deg).c;
  const okPos = ans.pos === truth; const okSt = ans.st === c.st; const okAs = ans.as === c.asyn;
  const ready = ans.pos !== undefined && ans.st !== undefined && ans.as !== undefined;
  const check = () => { setShown(true); setScore((s) => ({ ok: s.ok + (okPos ? 1 : 0) + (okSt ? 1 : 0) + (okAs ? 1 : 0), all: s.all + 3 })); };
  const next = () => { setN(n + 1); setAns({}); setShown(false); setF([110, 110]); };
  const stText = c.st === 0 ? 'The leading bone is level with the ischial spines.' : `The leading bone is ${Math.abs(c.st)} cm ${c.st > 0 ? 'below' : 'above'} the ischial spines.`;
  return (
    <Frame id="vaginal-exam" title="Blind examination" sub="Drag the fingertip over the head. You see only what it touches. Name position, station and tilt." src={['lb-glowmech', 'lb-crico26']}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <div ref={box} className="mx-auto max-w-[20rem] cursor-pointer touch-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); ptr(e); }} onPointerMove={(e) => { if (e.buttons || e.pointerType === 'mouse') ptr(e); }}>
            <PelvisBelow deg={c.deg} flex={c.flex} asyn={c.asyn} reveal={shown} finger={f} label={shown ? `Answer: ${posOf(c.deg).name}` : 'Head from below, covered except under the fingertip'} />
          </div>
          <div className="mt-1 flex justify-center gap-1">
            {([['Left', ArrowLeft, -14, 0], ['Up', ArrowUp, 0, -14], ['Down', ArrowDown, 0, 14], ['Right', ArrowRight, 14, 0]] as const).map(([l, I, dx, dy]) => (
              <button key={l} type="button" aria-label={`Move finger ${l.toLowerCase()}`} onClick={() => move(f[0] + dx, f[1] + dy)} className="rounded-lg border p-2 hover:bg-muted"><I className="h-4 w-4" /></button>
            ))}
          </div>
          <div className="mt-2 rounded-xl border-2 border-dashed p-2 text-center text-sm" aria-live="polite"><b>You feel:</b> {feel}</div>
          <p className="mt-1 text-center text-sm text-muted-foreground">{stText}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="text-xs text-muted-foreground">Patient {(n % EXAMS.length) + 1} of {EXAMS.length}. Right so far: {score.ok} of {score.all}</div>
          <div>
            <div className="mb-1 text-sm font-medium">Position</div>
            <div className="grid grid-cols-4 gap-1">
              {POS.map((p) => <button key={p.c} type="button" disabled={shown} aria-pressed={ans.pos === p.c} onClick={() => setAns({ ...ans, pos: p.c })} className={cn('rounded-lg border px-1 py-1.5 text-sm font-medium', ans.pos === p.c ? 'border-primary bg-primary/10' : 'hover:bg-muted', shown && p.c === truth && 'ring-2 ring-emerald-500')}>{p.c}</button>)}
            </div>
          </div>
          <div>
            <div className="mb-1 text-sm font-medium">Station</div>
            <div className="grid grid-cols-7 gap-1">
              {[-3, -2, -1, 0, 1, 2, 3].map((v) => <button key={v} type="button" disabled={shown} aria-pressed={ans.st === v} onClick={() => setAns({ ...ans, st: v })} className={cn('rounded-lg border py-1.5 text-sm font-medium', ans.st === v ? 'border-primary bg-primary/10' : 'hover:bg-muted', shown && v === c.st && 'ring-2 ring-emerald-500')}>{sgn(v)}</button>)}
            </div>
          </div>
          <div>
            <div className="mb-1 text-sm font-medium">Sagittal suture lies</div>
            <div className="grid grid-cols-3 gap-1">
              {[[-1, 'Near symphysis'], [0, 'Midway'], [1, 'Near sacrum']].map(([v, l]) => <button key={l} type="button" disabled={shown} aria-pressed={ans.as === v} onClick={() => setAns({ ...ans, as: Number(v) })} className={cn('rounded-lg border px-1 py-1.5 text-xs font-medium', ans.as === v ? 'border-primary bg-primary/10' : 'hover:bg-muted', shown && v === c.asyn && 'ring-2 ring-emerald-500')}>{l}</button>)}
            </div>
          </div>
          {!shown ? <Button onClick={check} disabled={!ready}><Eye className="h-4 w-4" /> Uncover</Button> : (
            <>
              <Verdict tone={okPos && okSt && okAs ? 'ok' : 'warn'} title={`${truth}, station ${sgn(c.st)}${c.asyn ? `, ${c.asyn > 0 ? 'anterior' : 'posterior'} asynclitism` : ', synclitic'}`}>
                The occiput (the Y) points {truth === 'OA' ? 'at the symphysis' : truth === 'OP' ? 'at the sacrum' : `to her ${truth[0] === 'L' ? 'left' : 'right'}${truth.endsWith('T') ? ' side' : truth.endsWith('A') ? ' front' : ' back'}`}.
                {c.asyn > 0 && ' The suture sits near the sacrum, so the front parietal bone leads.'}{c.asyn < 0 && ' The suture sits near the symphysis, so the back parietal bone leads.'}
                {c.flex < 0.6 ? ' Both fontanelles are in reach: poor flexion, a larger diameter leads.' : ' Good flexion: the Y is near the middle.'}
              </Verdict>
              <Button onClick={next}>Next patient</Button>
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. mvu-lab ───────────── */

const MVU_PRESETS = [
  { l: 'Strong labor', v: { n: 4, peak: 68, rest: 10, dur: 60 } }, { l: 'Weak labor', v: { n: 3, peak: 45, rest: 10, dur: 45 } },
  { l: 'Too much oxytocin', v: { n: 7, peak: 65, rest: 20, dur: 60 } }, { l: 'High resting tone', v: { n: 4, peak: 72, rest: 30, dur: 70 } },
];
function MvuLab() {
  const [s, setS] = useState(MVU_PRESETS[0].v);
  const [hide, setHide] = useState(false);
  const [guess, setGuess] = useState(150);
  const cs = useMemo(() => contractions(s.n, s.peak, s.dur), [s]);
  const total = montevideo(cs.map((c) => c.peak), s.rest);
  const line = useMemo(() => { const p: [number, number][] = []; for (let i = 0; i <= 300; i++) { const t = i / 30; p.push([t, pressureAt(t, cs, s.rest)]); } return p; }, [cs, s.rest]);
  const v = readUterus(s.n, total, s.rest);
  return (
    <Frame id="mvu-lab" title="Contraction lab" sub="Ten minutes from a pressure catheter. Subtract resting tone from each peak and add." src={['lb-afp25', 'lb-hauth86', 'lb-fhr20']}>
      <Presets items={MVU_PRESETS} onPick={setS} />
      <Plot w={420} h={230} x={[0, 10]} y={[0, 110]} xTicks={[0, 2, 4, 6, 8, 10]} yTicks={[0, 25, 50, 75, 100]} xLabel="minutes" yLabel="mm Hg" title={`Intrauterine pressure, ${s.n} contractions in 10 minutes`}>
        {(sx, sy) => (
          <g>
            <path d={`${pathOf(line, sx, sy)} L${sx(10)},${sy(s.rest)} L${sx(0)},${sy(s.rest)} Z`} fill={TEAL} fillOpacity={0.18} />
            <path d={pathOf(line, sx, sy)} fill="none" stroke={TEAL} strokeWidth={2.2} />
            <line x1={sx(0)} x2={sx(10)} y1={sy(s.rest)} y2={sy(s.rest)} stroke={AMBER} strokeDasharray="4 3" />
            {!hide && cs.map((c, i) => <text key={i} x={sx(clamp(c.t, 0.3, 9.7))} y={sy(c.peak) - 5} fontSize={11} textAnchor="middle" fill="currentColor">{Math.max(0, c.peak - s.rest)}</text>)}
            {hide && cs.map((c, i) => <text key={i} x={sx(clamp(c.t, 0.3, 9.7))} y={sy(c.peak) - 5} fontSize={10} textAnchor="middle" fill="currentColor">{c.peak}</text>)}
          </g>
        )}
      </Plot>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Contractions in 10 minutes" value={s.n} min={0} max={9} onChange={(n) => setS({ ...s, n })} />
        <Slider label="Average peak" value={s.peak} min={25} max={95} unit=" mm Hg" onChange={(peak) => setS({ ...s, peak })} />
        <Slider label="Resting tone" value={s.rest} min={0} max={40} unit=" mm Hg" onChange={(rest) => setS({ ...s, rest })} />
        <Slider label="Length of each" value={s.dur} min={20} max={100} step={5} unit=" s" onChange={(dur) => setS({ ...s, dur })} hint="WHO flags under 20 and over 60 seconds" />
      </div>
      <div className="mt-3"><Toggle label="Test me: hide the sum" hint="The chart then shows raw peaks" on={hide} onChange={setHide} /></div>
      {hide ? (
        <div className="mt-3 space-y-2">
          <Slider label="Your estimate" value={guess} min={0} max={600} step={5} unit=" MVU" onChange={setGuess} />
          <Button onClick={() => setHide(false)}><Eye className="h-4 w-4" /> Show the sum</Button>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          <div className="overflow-x-auto rounded-xl bg-muted/60 p-3 text-sm tabular-nums">{cs.length ? `${cs.map((c) => Math.max(0, c.peak - s.rest)).join(' + ')} = ` : 'No contractions = '}<b>{total} Montevideo units</b></div>
          <Verdict tone={v.tone} title={v.title}>{v.body}</Verdict>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 4. analgesia-pick ───────────── */

interface PainIn { phase: 'early' | 'active' | 'second'; soon: boolean; mobile: boolean; bleed: boolean; strong: boolean }
interface Method { n: string; relief: 1 | 2 | 3; how: string; mother: string; baby: string; fit: (x: PainIn) => { t: 'ok' | 'warn' | 'stop'; why: string } }
const METHODS: Method[] = [
  { n: 'Continuous support, movement', relief: 1, how: 'One person who stays; walking, upright, massage.', mother: 'Cesarean RR 0.78, labor about 35 minutes shorter.', baby: 'No harm.', fit: () => ({ t: 'ok', why: 'For everyone, with any other method.' }) },
  { n: 'Water', relief: 1, how: 'Bath or pool at 37.5 C or below.', mother: 'Relief without drugs. Not within 2 hours of an opioid.', baby: 'Heart checked as usual.', fit: (x) => (x.strong ? { t: 'warn', why: 'Helps, but may not be enough for the relief she wants.' } : { t: 'ok', why: 'Fits an uncomplicated labor.' }) },
  { n: 'Nitrous oxide', relief: 1, how: 'Breathed on demand, starting with the contraction.', mother: 'Nausea, light-headed.', baby: 'No breathing problem from it.', fit: (x) => (x.strong && x.phase === 'active' ? { t: 'warn', why: 'Takes the edge off. Offer a block as well.' } : { t: 'ok', why: x.soon ? 'Works at once and wears off fast: good close to birth.' : 'Keeps her mobile.' }) },
  { n: 'Opioid injection', relief: 2, how: 'IV or IM, with a drug against nausea.', mother: 'Drowsy, nausea; relief is limited.', baby: 'Sleepy, slow breathing, feeding harder for some days.', fit: (x) => (x.soon || x.phase === 'second' ? { t: 'stop', why: 'Birth is close: the baby would be born with the drug on board.' } : { t: 'warn', why: x.mobile ? 'It makes her drowsy, so no walking or pool.' : 'An option in early labor or when a block is ruled out.' }) },
  { n: 'Remifentanil pump', relief: 2, how: '40 mcg per press, 2-minute lockout (off label).', mother: 'Can stop her breathing: one-to-one care and oxygen monitoring.', baby: 'Clears fast.', fit: (x) => (x.mobile ? { t: 'warn', why: 'She stays in bed with a monitor.' } : { t: x.bleed ? 'ok' : 'warn', why: x.bleed ? 'The strongest choice when a needle in the back is unsafe.' : 'Usually kept for patients who cannot have a block.' }) },
  { n: 'Epidural, low dose', relief: 3, how: 'Catheter in the back, dilute mixture.', mother: 'Hypotension, fever, longer second stage, bladder catheter. Headache in 0.4 to 1.6%.', baby: 'No more intensive care, less naloxone than with opioids.', fit: (x) => (x.bleed ? { t: 'stop', why: 'A clotting problem or recent heparin risks a spinal hematoma. Ask anesthesia for limits and timing.' } : x.soon ? { t: 'warn', why: 'May not work before the birth.' } : { t: 'ok', why: x.mobile ? 'Low-dose mixtures let many patients move in bed or stand.' : 'The strongest relief, at any stage.' }) },
  { n: 'Combined spinal-epidural', relief: 3, how: 'One spinal dose, then the catheter.', mother: 'Works within minutes. Itching; watch the blood pressure.', baby: 'Short slowing of the heart can follow.', fit: (x) => (x.bleed ? { t: 'stop', why: 'Same bar as an epidural.' } : { t: 'ok', why: x.soon ? 'Fast enough for late labor.' : 'Useful when relief is wanted quickly.' }) },
];
function AnalgesiaPick() {
  const [x, setX] = useState<PainIn>({ phase: 'active', soon: false, mobile: false, bleed: false, strong: true });
  const rank = { ok: 0, warn: 1, stop: 2 } as const;
  const rows = METHODS.map((m) => ({ m, f: m.fit(x) })).sort((a, b) => rank[a.f.t] - rank[b.f.t] || (x.strong ? b.m.relief - a.m.relief : a.m.relief - b.m.relief));
  const tone = { ok: ['Fits', 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'], warn: ['With care', 'bg-amber-500/15 text-amber-900 dark:text-amber-200'], stop: ['Not now', 'bg-rose-500/15 text-rose-900 dark:text-rose-200'] } as const;
  return (
    <Frame id="analgesia-pick" title="Pain relief picker" sub="Describe the moment. Each method says why it fits, and what reaches the baby." src={['lb-nice235', 'lb-epi18', 'lb-pdph', 'lb-afp21']}>
      <Presets items={[{ l: 'Early labor, wants to walk', v: { phase: 'early', soon: false, mobile: true, bleed: false, strong: false } as PainIn }, { l: '9 cm, birth soon', v: { phase: 'active', soon: true, mobile: false, bleed: false, strong: true } as PainIn }, { l: 'Low platelets', v: { phase: 'active', soon: false, mobile: false, bleed: true, strong: true } as PainIn }]} onPick={setX} />
      <Segmented label="Where in labor" value={x.phase} options={[{ v: 'early', l: 'Latent' }, { v: 'active', l: 'Active' }, { v: 'second', l: 'Pushing' }]} onChange={(phase) => setX({ ...x, phase })} />
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <Toggle label="Birth likely within 2 hours" on={x.soon} onChange={(soon) => setX({ ...x, soon })} />
        <Toggle label="Wants to stay mobile" on={x.mobile} onChange={(mobile) => setX({ ...x, mobile })} />
        <Toggle label="Clotting problem or recent heparin" on={x.bleed} onChange={(bleed) => setX({ ...x, bleed })} />
        <Toggle label="Wants the strongest relief" on={x.strong} onChange={(strong) => setX({ ...x, strong })} />
      </div>
      <ul className="mt-3 space-y-2" aria-live="polite">
        {rows.map(({ m, f }) => (
          <li key={m.n} className={cn('rounded-xl border p-3 text-sm', f.t === 'stop' && 'opacity-75')}>
            <div className="flex flex-wrap items-center gap-2"><b>{m.n}</b><span className={cn('rounded-full px-2 py-0.5 text-xs font-semibold', tone[f.t][1])}>{tone[f.t][0]}</span><span className="text-xs text-muted-foreground">relief {m.relief} of 3</span></div>
            <div className="mt-0.5">{f.why}</div>
            <div className="mt-1 text-xs text-muted-foreground">{m.how} <b>Mother:</b> {m.mother} <b>Baby:</b> {m.baby}</div>
          </li>
        ))}
      </ul>
    </Frame>
  );
}

/* ───────────── 5. partograph ───────────── */

interface PartoIn { parity: Parity; ruptured: boolean; oxytocin: boolean; mvu: number; exams: Exam[] }
const PARTO: { l: string; v: PartoIn }[] = [
  { l: 'Stuck at 5 cm?', v: { parity: '0', ruptured: false, oxytocin: false, mvu: 160, exams: [{ t: 0, d: 4 }, { t: 5, d: 5 }, { t: 9, d: 5 }] } },
  { l: 'Normal', v: { parity: '0', ruptured: true, oxytocin: false, mvu: 230, exams: [{ t: 0, d: 4 }, { t: 3, d: 6 }, { t: 5, d: 8.5 }] } },
  { l: 'Slow but moving', v: { parity: '0', ruptured: true, oxytocin: true, mvu: 210, exams: [{ t: 0, d: 5 }, { t: 3, d: 6 }, { t: 6, d: 7 }, { t: 9, d: 8 }] } },
  { l: 'Arrested', v: { parity: '0', ruptured: true, oxytocin: true, mvu: 240, exams: [{ t: 0, d: 5 }, { t: 3, d: 7 }, { t: 5, d: 7 }, { t: 7.5, d: 7 }] } },
  { l: 'Too early to say', v: { parity: '1', ruptured: false, oxytocin: false, mvu: 150, exams: [{ t: 0, d: 6 }, { t: 3, d: 7 }, { t: 6, d: 7 }] } },
];
function Partograph() {
  const [s, setS] = useState<PartoIn>(PARTO[0].v);
  const [gap, setGap] = useState(2);
  const [gain, setGain] = useState(1);
  const [lay, setLay] = useState({ median: true, p95: true, fried: true });
  const last = s.exams[s.exams.length - 1]; const first = s.exams[0];
  const r = readLabor(s);
  const med = useMemo(() => medianCurve(s.parity, first.d), [s.parity, first.d]);
  const st = useMemo(() => stair95(s.parity, first.d), [s.parity, first.d]);
  const f0 = s.exams.find((e) => e.d >= 4) ?? null; const slope = s.parity === '0' ? 1.2 : 1.5;
  const fEnd = f0 ? f0.t + (10 - f0.d) / slope : 0;
  const xMax = Math.max(12, Math.ceil(last.t + gap + 1), lay.p95 && st.length ? 18 : 0);
  const nextD = Math.min(10, last.d + gain);
  const full = last.d >= 10 || last.t >= 36;
  const add = () => { if (!full) setS({ ...s, exams: [...s.exams, { t: Math.round((last.t + gap) * 2) / 2, d: nextD }] }); };
  const ticks: number[] = []; for (let k = 0; k <= xMax; k += xMax > 24 ? 6 : 3) ticks.push(k);
  const cm = Math.floor(last.d); const row = ZHANG[s.parity][cm];
  return (
    <Frame id="partograph" title="Live labor curve" sub="Add examinations as they come. The reading says normal, slow, arrested or too early, and what is still missing before a cesarean." src={['lb-cpg8', 'lb-afp25', 'lb-zhang10', 'lb-fried', 'lb-wholcg']}>
      <Presets items={PARTO} onPick={(v) => { setS(v); setGap(2); setGain(1); }} />
      <Plot w={420} h={270} x={[0, xMax]} y={[0, 10]} xTicks={ticks} yTicks={[0, 2, 4, 6, 8, 10]} xLabel="hours since the first examination" yLabel="dilation, cm" title={`Labor curve with ${s.exams.length} examinations, last ${last.d} cm at ${last.t} hours`}>
        {(sx, sy) => (
          <g>
            <rect x={sx(0)} y={sy(6)} width={sx(xMax) - sx(0)} height={sy(0) - sy(6)} fill="currentColor" fillOpacity={0.05} />
            <line x1={sx(0)} x2={sx(xMax)} y1={sy(6)} y2={sy(6)} stroke="currentColor" strokeDasharray="2 3" strokeOpacity={0.6} />
            <text x={sx(xMax) - 4} y={sy(6) + 12} fontSize={10} textAnchor="end" fill="currentColor">latent below 6 cm: no arrest</text>
            {lay.median && med.length > 1 && <path d={pathOf(med.filter(([t]) => t <= xMax), sx, sy)} fill="none" stroke={GREEN} strokeWidth={2} />}
            {lay.p95 && st.length > 0 && <path d={pathOf(st.filter(([t]) => t <= xMax), sx, sy)} fill="none" stroke={AMBER} strokeWidth={2} strokeDasharray="6 3" />}
            {lay.fried && f0 && <line x1={sx(f0.t)} y1={sy(f0.d)} x2={sx(Math.min(fEnd, xMax))} y2={sy(Math.min(10, f0.d + (Math.min(fEnd, xMax) - f0.t) * slope))} stroke="hsl(280 55% 60%)" strokeWidth={1.8} strokeDasharray="2 3" />}
            <path d={pathOf(s.exams.map((e) => [e.t, e.d]), sx, sy)} fill="none" stroke={PF} strokeWidth={2.6} />
            {s.exams.map((e, i) => <g key={i}><circle cx={sx(e.t)} cy={sy(e.d)} r={5} fill={PF} /><text x={sx(e.t)} y={sy(e.d) - 9} fontSize={10} textAnchor="middle" fill="currentColor">{e.d}</text></g>)}
            {!full && <circle cx={sx(last.t + gap)} cy={sy(nextD)} r={5} fill="none" stroke={PF} strokeDasharray="2 2" strokeWidth={2} />}
          </g>
        )}
      </Plot>
      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
        {([['median', 'Median (Zhang)', GREEN, true], ['p95', '95th centile (Zhang)', AMBER, st.length > 0], ['fried', `Friedman ${slope} cm/h`, 'hsl(280 55% 60%)', !!f0]] as const).map(([k, l, c, on]) => (
          <button key={k} type="button" aria-pressed={lay[k]} onClick={() => setLay({ ...lay, [k]: !lay[k] })} className={cn('flex items-center gap-1.5 rounded-full border px-2.5 py-1', !lay[k] && 'opacity-50')}><span className="h-2 w-4 rounded" style={{ background: c }} />{l}{!on && ' (no data here)'}</button>
        ))}
      </div>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Births before" value={s.parity} options={[{ v: '0', l: 'None' }, { v: '1', l: 'One' }, { v: '2', l: 'Two or more' }]} onChange={(parity) => setS({ ...s, parity })} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Membranes ruptured" on={s.ruptured} onChange={(ruptured) => setS({ ...s, ruptured })} />
            <Toggle label="Oxytocin running" on={s.oxytocin} onChange={(oxytocin) => setS({ ...s, oxytocin })} />
          </div>
          <Slider label="Contractions" value={s.mvu} min={50} max={350} step={10} unit=" MVU" onChange={(mvu) => setS({ ...s, mvu })} hint="More than 200 is adequate" />
          <div className="rounded-xl border p-3">
            <div className="text-sm font-semibold">Next examination</div>
            <Slider label="Hours later" value={gap} min={0.5} max={8} step={0.5} unit=" h" onChange={setGap} />
            <Slider label="Change" value={gain} min={0} max={5} step={0.5} unit=" cm" onChange={setGain} />
            <div className="mt-2 flex flex-wrap gap-2">
              <Button onClick={add} disabled={full}>Add: {nextD} cm at {last.t + gap} h</Button>
              <Button variant="outline" disabled={s.exams.length < 2} onClick={() => setS({ ...s, exams: s.exams.slice(0, -1) })}>Undo</Button>
              <Button variant="outline" onClick={() => setS({ ...s, exams: [{ t: 0, d: 4 }] })}><RotateCcw className="h-4 w-4" /> New labor</Button>
            </div>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.tone} title={r.title}><List items={r.why} /></Verdict>
          <div className="rounded-xl border p-3 text-sm">
            <b>{r.call === 'arrest' ? 'All three tests are met' : 'Still missing before a cesarean for arrest'}</b>
            {r.missing.length > 0 ? <List items={r.missing} /> : <p className="mt-1 text-muted-foreground">{r.call === 'complete' ? 'This question no longer applies.' : '6 cm or more, ruptured membranes, and the hours.'}</p>}
          </div>
          <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Next.</b> {r.next}</div>
          <div className="grid grid-cols-3 gap-2">
            <Stat label="No change for" value={`${r.still} h`} />
            <Stat label={`Median, ${cm} to ${Math.min(10, cm + 1)} cm`} value={row ? `${row[0]} h` : 'n/a'} />
            <Stat label="95th centile" value={row ? `${row[1]} h` : 'n/a'} />
          </div>
          {WHO_LAG[cm] !== undefined && <p className="text-xs text-muted-foreground">WHO Labour Care Guide: review at {cm} cm if there is no change for {WHO_LAG[cm]} h.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. second-stage ───────────── */

interface SsIn { nullip: boolean; push: number; station: number; deg: number; descending: boolean; fhrBad: boolean }
const SS: { l: string; v: SsIn }[] = [
  { l: 'One hour, on track', v: { nullip: true, push: 1, station: 2, deg: 0, descending: true, fhrBad: false } },
  { l: 'Posterior and stuck', v: { nullip: true, push: 1.5, station: 1, deg: 180, descending: false, fhrBad: false } },
  { l: 'Over the limit, low head', v: { nullip: true, push: 3.25, station: 3, deg: 0, descending: true, fhrBad: false } },
  { l: 'Bradycardia, head high', v: { nullip: false, push: 0.5, station: 0, deg: 90, descending: true, fhrBad: true } },
];
function SecondStage() {
  const [s, setS] = useState(SS[0].v);
  const o = readSecond(s);
  return (
    <Frame id="second-stage" title="Second stage navigator" sub="Count pushing time only. Station and position decide what can be done." src={['lb-cmqcc', 'lb-afp25', 'lb-propop', 'lb-crico26']}>
      <Presets items={SS} onPick={setS} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0"><PelvisSide station={s.station} deg={s.deg} flex={toOA(s.deg) >= 135 ? 0.4 : 0.9} label={`Head at station ${sgn(s.station)}, ${posOf(s.deg).name}`} /></div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Births before" value={s.nullip ? 'n' : 'm'} options={[{ v: 'n', l: 'First birth' }, { v: 'm', l: 'Later birth' }]} onChange={(v) => setS({ ...s, nullip: v === 'n' })} />
          <Slider label="Pushing" value={s.push} min={0} max={5} step={0.25} unit=" h" onChange={(push) => setS({ ...s, push })} />
          <Slider label="Station" value={s.station} min={-2} max={4} onChange={(station) => setS({ ...s, station })} />
          <Segmented label="Occiput" value={String(s.deg)} options={[{ v: '0', l: 'Anterior' }, { v: '90', l: 'Left side' }, { v: '180', l: 'Posterior' }]} onChange={(v) => setS({ ...s, deg: Number(v) })} />
          <Toggle label="Descending with pushing" on={s.descending} onChange={(descending) => setS({ ...s, descending })} />
          <Toggle label="Tracing that calls for birth now" on={s.fhrBad} onChange={(fhrBad) => setS({ ...s, fhrBad })} />
        </div>
      </div>
      <div className="mt-3">
        <div className="relative h-6 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${s.push} hours of pushing, limit ${o.limit} hours`}>
          <div className="h-full" style={{ width: `${o.pct}%`, background: o.over ? PF : TEAL }} />
          <div className="absolute top-0 h-full w-0.5 bg-foreground" style={{ left: `${(o.limit / (o.limit + 1)) * 100}%` }} />
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground">Line: {o.limit} h of pushing. ACOG 2024 no longer adds an hour for an epidural; many units still do.</div>
      </div>
      <div className="mt-3"><Verdict tone={o.tone} title={o.title}><List items={o.steps} /></Verdict></div>
    </Frame>
  );
}

/* ───────────── 7. bishop-lab ───────────── */

interface BIn { dil: number; eff: number; sta: number; con: 0 | 1 | 2; pos: 0 | 1 | 2 }
const BP: { l: string; v: BIn }[] = [
  { l: 'Long and closed', v: { dil: 0, eff: 20, sta: -3, con: 0, pos: 0 } }, { l: 'Halfway', v: { dil: 2, eff: 50, sta: -2, con: 1, pos: 1 } }, { l: 'Ready', v: { dil: 3, eff: 80, sta: -1, con: 2, pos: 2 } },
];
function BishopLab() {
  const [s, setS] = useState<BIn>(BP[1].v);
  const b = bishop(s);
  const len = 78 * (1 - s.eff / 100) + 7; const gap = 3 + s.dil * 13; const tilt = (1 - s.pos) * 22;
  const headY = 78 + (s.sta + 3) * 11; const soft = ['hsl(12 45% 48%)', 'hsl(12 50% 60%)', 'hsl(12 60% 72%)'][s.con];
  const cyTop = headY + 52;
  const verdict = b.band === 'unfavorable' ? { t: 'warn' as const, h: `Score ${b.total}: unfavorable`, d: 'Ripen first: balloon, misoprostol, or both. With a uterine scar, a balloon only.' } : b.band === 'favorable' ? { t: 'ok' as const, h: `Score ${b.total}: favorable`, d: 'Oxytocin, with amniotomy when the head is applied. No ripening.' } : { t: 'info' as const, h: `Score ${b.total}: in between`, d: 'Above the ripening line (5 or less) and not above 8. Most go straight to oxytocin.' };
  return (
    <Frame id="bishop-lab" title="Bishop lab" sub="Change the cervix and watch the score follow." src={['lb-iol22', 'lb-laughon11']}>
      <Presets items={BP} onPick={setS} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 300 300" className="h-auto w-full" role="img" aria-label={`Cervix ${s.dil} cm, ${s.eff}% effaced, station ${sgn(s.sta)}`}>
            <title>{`Cervix ${s.dil} cm, ${s.eff}% effaced, station ${sgn(s.sta)}`}</title>
            <path d="M40 20 C40 110 60 150 96 170 L96 290 M260 20 C260 110 240 150 204 170 L204 290" fill="none" stroke="hsl(350 40% 60%)" strokeWidth={8} strokeOpacity={0.45} />
            <line x1={20} x2={280} y1={163} y2={163} stroke={AMBER} strokeDasharray="5 4" /><text x={22} y={158} fontSize={11} fill={AMBER}>spines</text>
            <circle cx={150} cy={headY} r={50} fill={SKIN} stroke="currentColor" strokeOpacity={0.5} strokeWidth={1.5} /><text x={150} y={headY + 4} fontSize={13} textAnchor="middle" fill="hsl(20 40% 20%)">{sgn(s.sta)}</text>
            <g transform={`rotate(${tilt} 150 ${cyTop})`}>
              <path d={`M${150 - gap / 2 - 26} ${cyTop - 12} Q${150 - gap / 2 - 4} ${cyTop - 4} ${150 - gap / 2} ${cyTop} L${150 - gap / 2} ${cyTop + len} Q${150 - gap / 2 - 12} ${cyTop + len + 8} ${150 - gap / 2 - 26} ${cyTop + len - 4} Z`} fill={soft} stroke="currentColor" strokeOpacity={0.5} />
              <path d={`M${150 + gap / 2 + 26} ${cyTop - 12} Q${150 + gap / 2 + 4} ${cyTop - 4} ${150 + gap / 2} ${cyTop} L${150 + gap / 2} ${cyTop + len} Q${150 + gap / 2 + 12} ${cyTop + len + 8} ${150 + gap / 2 + 26} ${cyTop + len - 4} Z`} fill={soft} stroke="currentColor" strokeOpacity={0.5} />
              <text x={150} y={cyTop + len + 22} fontSize={12} textAnchor="middle" fill="currentColor">{s.dil} cm</text>
            </g>
            <text x={8} y={292} fontSize={10} fill="currentColor">sacrum side</text><text x={292} y={292} fontSize={10} textAnchor="end" fill="currentColor">front</text>
          </svg>
        </div>
        <div className="min-w-0 space-y-2">
          <Slider label="Dilation" value={s.dil} min={0} max={6} unit=" cm" onChange={(dil) => setS({ ...s, dil })} />
          <Slider label="Effacement" value={s.eff} min={0} max={100} step={10} unit="%" onChange={(eff) => setS({ ...s, eff })} />
          <Slider label="Station" value={s.sta} min={-3} max={2} onChange={(sta) => setS({ ...s, sta })} />
          <Segmented label="Consistency" value={String(s.con)} options={[{ v: '0', l: 'Firm' }, { v: '1', l: 'Medium' }, { v: '2', l: 'Soft' }]} onChange={(v) => setS({ ...s, con: Number(v) as 0 | 1 | 2 })} />
          <Segmented label="Position" value={String(s.pos)} options={[{ v: '0', l: 'Posterior' }, { v: '1', l: 'Mid' }, { v: '2', l: 'Anterior' }]} onChange={(v) => setS({ ...s, pos: Number(v) as 0 | 1 | 2 })} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-1 text-center text-xs">
        {([['Dilation', b.d, 3], ['Effaced', b.e, 3], ['Station', b.s, 3], ['Feel', b.con, 2], ['Position', b.pos, 2]] as const).map(([l, v, m]) => (
          <div key={l} className="rounded-lg bg-muted/60 p-1.5"><div className="truncate text-muted-foreground">{l}</div><div className="text-lg font-bold tabular-nums">{v}<span className="text-xs font-normal text-muted-foreground">/{m}</span></div></div>
        ))}
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={verdict.t} title={`${verdict.h} (of 13)`}>{verdict.d}</Verdict>
        <Verdict tone="info" title={`Simplified score ${b.simple} of 9`}>{b.simple > 5 ? 'Over 5: about 88% of first inductions at this level ended in vaginal birth.' : '5 or less. A low score is a weak predictor: about two thirds still deliver vaginally.'} It uses only dilation, effacement and station.</Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 8. induction-planner ───────────── */

const IP: { l: string; v: PlanIn }[] = [
  { l: 'First birth, Bishop 3', v: { bishop: 3, nullip: true, scar: 'none', ruptured: false, contractions: 1, outpatient: false } },
  { l: 'One prior cesarean', v: { bishop: 3, nullip: false, scar: 'transverse', ruptured: false, contractions: 0, outpatient: false } },
  { l: 'Waters broken, Bishop 4', v: { bishop: 4, nullip: true, scar: 'none', ruptured: true, contractions: 1, outpatient: false } },
  { l: 'Ripening at home', v: { bishop: 4, nullip: true, scar: 'none', ruptured: false, contractions: 0, outpatient: true } },
];
function InductionPlanner() {
  const [s, setS] = useState(IP[0].v);
  const p = inductionPlan(s);
  return (
    <Frame id="induction-planner" title="Induction planner" sub="From the cervix and the history to a sequence with times." src={['lb-cpg9', 'lb-iol22', 'lb-levine16', 'lb-afp21', 'lb-aafpvbac']}>
      <Presets items={IP} onPick={setS} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Bishop score" value={s.bishop} min={0} max={13} onChange={(v) => setS({ ...s, bishop: v })} hint="5 or less: ripen" />
        <Slider label="Contractions in 10 minutes" value={s.contractions} min={0} max={6} onChange={(v) => setS({ ...s, contractions: v })} hint="More than 3: no prostaglandin" />
        <Segmented label="Uterine scar" value={s.scar} options={[{ v: 'none', l: 'None' }, { v: 'transverse', l: 'Low transverse' }, { v: 'classical', l: 'Classical, T' }]} onChange={(scar) => setS({ ...s, scar })} />
        <div className="grid gap-2">
          <Toggle label="Membranes ruptured" on={s.ruptured} onChange={(ruptured) => setS({ ...s, ruptured, outpatient: ruptured ? false : s.outpatient })} />
          <Toggle label="Low risk, wants ripening at home" on={s.outpatient} onChange={(outpatient) => setS({ ...s, outpatient, ruptured: outpatient ? false : s.ruptured })} />
        </div>
      </div>
      <div className="mt-3"><Verdict tone={p.tone} title={p.title}>{p.tone === 'stop' ? 'The scar decides before the cervix does.' : 'Reactive tracing first. Watch the uterus and the heart after each dose.'}</Verdict></div>
      <ol className="mt-3 border-l-2 pl-4" aria-live="polite" style={{ borderColor: TEAL }}>
        {p.steps.map((x) => (
          <li key={x.at + x.what} className="relative pb-3 text-sm">
            <span className="absolute -left-[22px] top-1 h-3 w-3 rounded-full" style={{ background: TEAL }} />
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{x.at}</div>
            <div className="font-semibold">{x.what}</div><div className="text-muted-foreground">{x.why}</div>
          </li>
        ))}
      </ol>
      <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-sm"><b>Leave out</b><List items={p.no} /></div>
    </Frame>
  );
}

/* ───────────── 9. arrive-lab ───────────── */

const TRIALS = [
  { id: 'cs', l: 'Cesarean', a: 18.6, b: 22.2, rr: 'RR 0.84 (0.76 to 0.93)', sig: true, src: 'ARRIVE, 6,106 low-risk first pregnancies', arms: ['Induction at 39 weeks', 'Waiting'], say: 'About one fewer cesarean for every 28 inductions.' },
  { id: 'baby', l: 'Newborn harm', a: 4.3, b: 5.4, rr: 'RR 0.80 (0.64 to 1.00)', sig: false, src: 'ARRIVE, death or severe newborn complication', arms: ['Induction at 39 weeks', 'Waiting'], say: 'The interval touches 1.00: no proven gain, and no sign of harm.' },
  { id: 'big', l: 'Big baby: dystocia', a: 2.3, b: 3.1, rr: 'RR 0.75 (0.51 to 1.09)', sig: false, src: 'Big Baby trial, 2,893 with estimated weight over the 90th centile', arms: ['Induction at 38+0 to 38+4', 'Usual care'], say: 'Not significant for everyone randomized. In those treated as planned: 2.3 against 3.7%, RR 0.62 (0.41 to 0.92).' },
];
function Dots({ pct, hue, label }: { pct: number; hue: number; label: string }) {
  const n = Math.round(pct * 5);
  return (
    <div className="min-w-0">
      <div className="text-sm font-medium">{label}</div>
      <svg viewBox="0 0 252 202" className="h-auto w-full" role="img" aria-label={`${label}: ${n} of 500`}>
        <title>{`${label}: ${n} of 500`}</title>
        {Array.from({ length: 500 }, (_, i) => <rect key={i} x={(i % 25) * 10 + 1} y={Math.floor(i / 25) * 10 + 1} width={8} height={8} rx={2} fill={i < n ? `hsl(${hue} 70% 50%)` : 'currentColor'} fillOpacity={i < n ? 1 : 0.13} />)}
      </svg>
      <div className="text-lg font-bold tabular-nums">{pct}% <span className="text-sm font-normal text-muted-foreground">{n} of 500</span></div>
    </div>
  );
}
function ArriveLab() {
  const [k, setK] = useState('cs');
  const [n, setN] = useState(500);
  const t = TRIALS.find((x) => x.id === k) ?? TRIALS[0];
  const diff = t.b - t.a; const fewer = Math.round((n * diff) / 100);
  return (
    <Frame id="arrive-lab" title="Should we induce? Two trials in dots" sub="Each square is one patient." src={['lb-arrive', 'lb-bigbaby']}>
      <Segmented label="Outcome" value={k} options={TRIALS.map((x) => ({ v: x.id, l: x.l }))} onChange={setK} />
      <div className="mt-3 grid grid-cols-2 gap-4"><Dots pct={t.a} hue={170} label={t.arms[0]} /><Dots pct={t.b} hue={15} label={t.arms[1]} /></div>
      <div className="mt-3"><Slider label="If your unit did this for" value={n} min={100} max={3000} step={100} unit=" patients" onChange={setN} /></div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Difference" value={`${diff.toFixed(1)} points`} /><Stat label="Fewer events" value={fewer} /><Stat label="One fewer per" value={Math.round(100 / diff)} />
      </div>
      <div className="mt-3"><Verdict tone={t.sig ? 'ok' : 'info'} title={`${t.rr}: ${t.sig ? 'significant' : 'not statistically significant'}`}>{t.say} {!t.sig && 'So the numbers above are an estimate that could be zero.'} Source: {t.src}.</Verdict></div>
    </Frame>
  );
}

/* ───────────── 10. cesarean-layers ───────────── */

const LAYERS: { id: string; n: string; h: number; fill: string; open: string; close: 'close' | 'optional' | 'leave'; why: string }[] = [
  { id: 'skin', n: 'Skin', h: 16, fill: 'hsl(24 55% 72%)', open: 'Low transverse cut, after cefazolin and a chlorhexidine-alcohol prep that has dried.', close: 'close', why: 'Closed last. Many surgeons use a buried running suture.' },
  { id: 'fat', n: 'Subcutaneous fat', h: 34, fill: 'hsl(48 85% 65%)', open: 'Cut in the midline, then spread with the fingers.', close: 'optional', why: 'Commonly stitched when it is 2 cm or deeper; left alone when thin.' },
  { id: 'fascia', n: 'Rectus sheath (fascia)', h: 13, fill: 'hsl(210 25% 82%)', open: 'Nick each side of the midline, then extend sideways.', close: 'close', why: 'Always. This layer holds the abdominal wall together.' },
  { id: 'muscle', n: 'Rectus muscles', h: 28, fill: 'hsl(355 55% 52%)', open: 'Part them in the midline. They are not cut.', close: 'leave', why: 'They fall back together. Stitches add pain.' },
  { id: 'perit', n: 'Parietal peritoneum', h: 9, fill: 'hsl(190 45% 75%)', open: 'Enter high, away from the bladder, by finger or scissors.', close: 'optional', why: 'Closing or not made no difference in CORONIS (RR 1.06, 0.94 to 1.20).' },
  { id: 'flap', n: 'Bladder peritoneum', h: 9, fill: 'hsl(200 45% 65%)', open: 'Opening it moves the bladder down. Many surgeons now skip the flap.', close: 'leave', why: 'It heals by itself.' },
  { id: 'uterus', n: 'Lower uterine segment', h: 30, fill: 'hsl(350 50% 45%)', open: 'Short transverse cut, widened with the fingers. A cut that goes up into the thick part (T or classical) changes every later pregnancy.', close: 'close', why: 'One or two layers: no difference in the main outcome at 6 weeks (RR 0.96, 0.85 to 1.08).' },
  { id: 'memb', n: 'Membranes', h: 7, fill: 'hsl(160 45% 62%)', open: 'Open, reach in, lift the head, and bring the baby out.', close: 'leave', why: 'Gone with the placenta. Check that none is left.' },
];
const SHUF = [4, 0, 6, 2, 7, 3, 5, 1];
function CesareanLayers() {
  const [open, setOpen] = useState(0);
  const [miss, setMiss] = useState<string | null>(null);
  const [errs, setErrs] = useState(0);
  const [cl, setCl] = useState<Record<string, 'close' | 'optional' | 'leave'>>({});
  const [labor, setLabor] = useState(true);
  const [kg, setKg] = useState(84);
  const born = open === LAYERS.length;
  const order = [...LAYERS].reverse().filter((l) => l.id !== 'memb');
  const cur = order.find((l) => cl[l.id] === undefined);
  const tap = (k: number) => { if (k === open) { setOpen(open + 1); setMiss(null); } else { setMiss(LAYERS[k].n); setErrs(errs + 1); } };
  const reset = () => { setOpen(0); setMiss(null); setErrs(0); setCl({}); };
  let y = 14;
  const right = order.filter((l) => cl[l.id] === l.close).length;
  return (
    <Frame id="cesarean-layers" title="Cesarean, layer by layer" sub="Open in order down to the baby, then decide what to close." src={['lb-periop', 'lb-csoap', 'lb-coronis', 'lb-eras25']}>
      <div className="mb-3 grid gap-3 rounded-xl border p-3 sm:grid-cols-2">
        <div className="space-y-2">
          <Toggle label="In labor or membranes ruptured" on={labor} onChange={setLabor} />
          <Slider label="Weight" value={kg} min={45} max={180} unit=" kg" onChange={setKg} />
        </div>
        <div className="text-sm" aria-live="polite">
          <b>Before the incision</b>
          <List items={[kg > 120 ? 'Cefazolin 2 g IV; 3 g may be considered above 120 kg (gain not proven in obstetrics)' : 'Cefazolin 2 g IV', 'Within 60 minutes before the cut, not after cord clamping', ...(labor ? ['Azithromycin 500 mg IV: infection 6.1 against 12.0%', 'Vaginal povidone-iodine: most gain in labor or after rupture'] : ['No azithromycin: the trial was in labor or after rupture']), 'Compression devices on both legs']} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 320 250" className="h-auto w-full" role="img" aria-label={`Abdominal wall and uterus in section, ${open} of ${LAYERS.length} layers open`}>
            <title>{`Abdominal wall and uterus in section, ${open} of ${LAYERS.length} layers open`}</title>
            {LAYERS.map((l, k) => {
              const y0 = y; y += l.h + 3; const isOpen = k < open; const done = cl[l.id]; const g = isOpen && !(done === 'close') ? 26 : 0;
              return (
                <g key={l.id}>
                  <rect x={12} y={y0} width={98 - g} height={l.h} fill={l.fill} stroke="currentColor" strokeOpacity={0.3} />
                  <rect x={110 + g} y={y0} width={98 - g} height={l.h} fill={l.fill} stroke="currentColor" strokeOpacity={0.3} />
                  {done === 'close' && <path d={`M102 ${y0 + l.h / 2} l4 -4 l4 8 l4 -8 l4 4`} fill="none" stroke="currentColor" strokeWidth={1.8} />}
                  <text x={214} y={y0 + l.h / 2 + 4} fontSize={10.5} fill="currentColor" fontWeight={k === open - 1 ? 700 : 400}>{isOpen || born ? l.n : k === open ? '?' : ''}</text>
                </g>
              );
            })}
            <circle cx={110} cy={y + 34} r={32} fill={SKIN} fillOpacity={born ? 0.35 : 0.9} stroke="currentColor" strokeOpacity={0.4} /><text x={110} y={y + 38} fontSize={11} textAnchor="middle" fill="hsl(20 40% 20%)">{born ? 'born' : 'head'}</text>
          </svg>
        </div>
        <div className="min-w-0 space-y-3">
          {!born ? (
            <>
              <div className="text-sm font-medium">Tap layer {open + 1} of {LAYERS.length}</div>
              <div className="flex flex-wrap gap-2">{SHUF.filter((k) => k >= open).map((k) => <button key={k} type="button" onClick={() => tap(k)} className={cn('rounded-xl border px-3 py-1.5 text-sm hover:border-primary', miss === LAYERS[k].n && 'border-rose-500 bg-rose-500/10')}>{LAYERS[k].n}</button>)}</div>
              <div aria-live="polite" className="text-sm">{miss ? <Verdict tone="warn" title={`${miss} comes later`} /> : open > 0 ? <Verdict tone="ok" title={LAYERS[open - 1].n}>{LAYERS[open - 1].open}</Verdict> : <p className="text-muted-foreground">Start at the surface.</p>}</div>
            </>
          ) : cur ? (
            <>
              <Verdict tone="ok" title={`Baby born, ${errs} wrong tap${errs === 1 ? '' : 's'}`}>Cord at 60 seconds or later if the baby is well. Oxytocin, placenta by gentle traction, then close from the inside out.</Verdict>
              <div className="text-sm font-medium">{cur.n}: close it?</div>
              <div className="grid grid-cols-3 gap-2">{(['close', 'optional', 'leave'] as const).map((c) => <button key={c} type="button" onClick={() => setCl({ ...cl, [cur.id]: c })} className="rounded-xl border p-2 text-sm font-medium capitalize hover:border-primary">{c === 'close' ? 'Always' : c === 'optional' ? 'Depends' : 'Leave'}</button>)}</div>
            </>
          ) : <Verdict tone="ok" title={`Closed: ${right} of ${order.length} choices right`}>Catheter out right after surgery, food within 2 hours, walking as soon as the block wears off.</Verdict>}
          {born && <ul className="space-y-1 text-sm">{order.filter((l) => cl[l.id]).map((l) => <li key={l.id}><b>{cl[l.id] === l.close ? 'Right' : 'Not quite'}, {l.n.toLowerCase()}:</b> {l.why}</li>)}</ul>}
          {(open > 0 || errs > 0) && <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Start over</Button>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 11. ovd-check ───────────── */

const OV0 = { station: 1, dil: 10, ruptured: true, known: false, bladder: false, weeks: 39, bleeding: false, consent: true, backup: false, anesthesia: true };
function OvdCheck() {
  const [s, setS] = useState(OV0);
  const [caput, setCaput] = useState(1);
  const [p, setP] = useState({ pulls: 0, pops: 0, min: 0 });
  const r = ovdCheck(s); const st = stopRule(p.pulls, p.pops, p.min);
  const go = r.tone === 'ok';
  const upd = (d: Partial<typeof OV0>) => { setS({ ...s, ...d }); setP({ pulls: 0, pops: 0, min: 0 }); };
  return (
    <Frame id="ovd-check" title="Vacuum or forceps: go or no go" sub="Check the list aloud, then count pulls, detachments and minutes." src={['lb-crico26', 'lb-msdovd', 'lb-ovdcoch', 'lb-ranzsgh', 'lb-anode']}>
      <Presets items={[{ l: 'Caput fools you', v: { s: { ...OV0, station: 0, known: true, bladder: true, backup: true }, c: 2 } }, { l: 'All set', v: { s: { ...OV0, station: 3, known: true, bladder: true, backup: true }, c: 0 } }, { l: '33 weeks', v: { s: { ...OV0, station: 3, known: true, bladder: true, backup: true, weeks: 33 }, c: 0 } }]} onPick={(v) => { setS(v.s); setCaput(v.c); setP({ pulls: 0, pops: 0, min: 0 }); }} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <PelvisSide station={s.station} deg={0} flex={0.95} label={`Bone at ${sgn(s.station)}, scalp ${caput} cm lower`} />
          <Slider label="Leading bone" value={s.station} min={-2} max={4} onChange={(station) => upd({ station })} />
          <Slider label="Scalp swelling on top of it" value={caput} min={0} max={3} unit=" cm" onChange={setCaput} hint={caput > 0 ? `The finger meets scalp at ${sgn(s.station + caput)}. Record ${sgn(s.station)}.` : 'No caput: scalp and bone agree.'} />
        </div>
        <div className="min-w-0 space-y-2">
          <Slider label="Cervix" value={s.dil} min={6} max={10} unit=" cm" onChange={(dil) => upd({ dil })} />
          <Slider label="Gestational age" value={s.weeks} min={28} max={42} unit=" wk" onChange={(weeks) => upd({ weeks })} />
          <div className="grid grid-cols-2 gap-2">
            {([['ruptured', 'Membranes ruptured'], ['known', 'Position known'], ['bladder', 'Bladder empty'], ['anesthesia', 'Good pain relief'], ['consent', 'Consent'], ['backup', 'Room and newborn team'], ['bleeding', 'Fetal bleeding disorder']] as const).map(([k, l]) => <Toggle key={k} label={l} on={s[k]} onChange={(v) => upd({ [k]: v })} />)}
          </div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={r.tone} title={r.title}>{r.fails.length ? <List items={r.fails} /> : r.vacuum ? 'Vacuum: easier on the mother, more cephalohematoma and slips. Forceps: fewer failures (RR 0.58), more sphincter tears (RR 1.83). Use the one you do well.' : 'Vacuum is avoided under 34 weeks: bleeding in the brain.'}</Verdict></div>
      {go && (
        <div className="mt-3 rounded-xl border p-3">
          <div className="grid grid-cols-3 gap-2"><Stat label="Pulls" value={p.pulls} /><Stat label="Cup off" value={p.pops} /><Stat label="Minutes" value={p.min} /></div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button disabled={st.stop} onClick={() => setP({ ...p, pulls: p.pulls + 1, min: Math.min(15, p.min + 3) })}>Pull with a contraction</Button>
            <Button variant="outline" disabled={st.stop || !r.vacuum} onClick={() => setP({ ...p, pops: p.pops + 1, min: Math.min(15, p.min + 1) })}>Cup comes off</Button>
            <Button variant="outline" onClick={() => setP({ pulls: 0, pops: 0, min: 0 })}><RotateCcw className="h-4 w-4" /> Reset</Button>
          </div>
          <div className="mt-2"><Verdict tone={st.stop ? 'stop' : 'info'} title={st.title}>{st.stop ? 'Cesarean unless birth is about to happen. No routine change to the other instrument.' : 'No descent with a pull: stop and rethink.'}{p.pulls > 3 || p.pops > 2 ? ' Newborn: closer watch for subgaleal bleeding (hourly for 2 hours, then every 2 hours for 6).' : ''}</Verdict></div>
          <p className="mt-2 text-sm text-muted-foreground">After birth: one IV antibiotic dose, a look at the sphincter, and the baby&apos;s scalp checked at 1 hour.</p>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 12. tolac-lab ───────────── */

const VB: { l: string; v: { v: VbacIn; r: RuptureIn } }[] = [
  { l: 'First cesarean for breech', v: { v: { age: 30, kg: 65, cm: 165, arrest: false, prior: 'none', htn: false }, r: { scar: 'transverse', onset: 'spont', short: false, two: false } } },
  { l: 'Arrest last time, induced now', v: { v: { age: 34, kg: 92, cm: 158, arrest: true, prior: 'none', htn: false }, r: { scar: 'transverse', onset: 'oxytocin', short: false, two: false } } },
  { l: 'Had a VBAC', v: { v: { age: 33, kg: 70, cm: 163, arrest: false, prior: 'vbac', htn: false }, r: { scar: 'transverse', onset: 'spont', short: false, two: false } } },
  { l: 'Classical scar', v: { v: { age: 29, kg: 68, cm: 164, arrest: false, prior: 'none', htn: false }, r: { scar: 'classical', onset: 'spont', short: false, two: false } } },
];
function TolacLab() {
  const [s, setS] = useState(VB[0].v);
  const v = (d: Partial<VbacIn>) => setS({ ...s, v: { ...s.v, ...d } });
  const r = (d: Partial<RuptureIn>) => setS({ ...s, r: { ...s.r, ...d } });
  const ch = vbacChance(s.v); const ru = ruptureRisk(s.r); const n = Math.round(ru.point * 10);
  return (
    <Frame id="tolac-lab" title="Labor after cesarean: both numbers" sub="Chance of vaginal birth from the 2021 MFMU equation, risk of rupture from published series." src={['lb-grobman21', 'lb-landon04', 'lb-landon06', 'lb-ggcvbac', 'lb-aafpvbac', 'lb-bujold10', 'lb-rupture02']}>
      <Presets items={VB} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="grid gap-2 sm:grid-cols-3">
            <Slider label="Age" value={s.v.age} min={16} max={48} onChange={(age) => v({ age })} />
            <Slider label="Weight before" value={s.v.kg} min={40} max={150} unit=" kg" onChange={(kg) => v({ kg })} />
            <Slider label="Height" value={s.v.cm} min={140} max={185} unit=" cm" onChange={(cm) => v({ cm })} />
          </div>
          <Segmented label="Earlier vaginal birth" value={s.v.prior} options={[{ v: 'none', l: 'None' }, { v: 'before', l: 'Before the cesarean' }, { v: 'vbac', l: 'After it (VBAC)' }]} onChange={(prior) => v({ prior })} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Cesarean was for arrest" on={s.v.arrest} onChange={(arrest) => v({ arrest })} /><Toggle label="Treated chronic hypertension" on={s.v.htn} onChange={(htn) => v({ htn })} /></div>
          <div className="rounded-xl bg-muted/60 p-3">
            <div className="flex items-baseline justify-between"><span className="text-sm">Chance of vaginal birth</span><span className="text-2xl font-bold tabular-nums">{ch}%</span></div>
            <div className="mt-1 h-3 overflow-hidden rounded-full bg-muted"><div className="h-full" style={{ width: `${ch}%`, background: GREEN }} /></div>
            <p className="mt-1 text-xs text-muted-foreground">log-odds = -5.952 - 0.023 age - 0.024 kg + 0.056 cm - 0.597 arrest + 0.868 vaginal birth before (or 1.869 VBAC) - 0.966 treated hypertension. AUC 0.75. One low transverse cesarean, term, single baby head down.</p>
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <Segmented<Scar> label="Scar" value={s.r.scar} options={[{ v: 'transverse', l: 'Low transverse' }, { v: 'vertical', l: 'Low vertical' }, { v: 'classical', l: 'Classical, T' }]} onChange={(scar) => r({ scar })} />
          <Segmented label="Labor starts by" value={s.r.onset} options={[{ v: 'spont', l: 'Itself' }, { v: 'balloon', l: 'Balloon' }, { v: 'oxytocin', l: 'Oxytocin' }, { v: 'pge2', l: 'Prostaglandin' }]} onChange={(onset) => r({ onset })} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Under 18 months since" on={s.r.short} onChange={(short) => r({ short })} /><Toggle label="Two or more cesareans" on={s.r.two} onChange={(two) => r({ two })} /></div>
          <div className="rounded-xl bg-muted/60 p-3">
            <div className="flex items-baseline justify-between gap-2"><span className="text-sm">Rupture: {n} in 1,000</span><span className="text-2xl font-bold tabular-nums">{ru.lo === ru.hi ? ru.lo : `${ru.lo} to ${ru.hi}`}%</span></div>
            <svg viewBox="0 0 300 120" className="mt-1 h-auto w-full" role="img" aria-label={`${n} of 1,000 squares marked`}>
              <title>{`${n} of 1,000 squares marked`}</title>
              {Array.from({ length: 1000 }, (_, i) => <rect key={i} x={(i % 50) * 6} y={Math.floor(i / 50) * 6} width={5} height={5} fill={i < n ? PF : 'currentColor'} fillOpacity={i < n ? 1 : 0.12} />)}
            </svg>
            <p className="mt-1 text-xs text-muted-foreground">{ru.from}. About 1 in {oneIn(ru.point)}.</p>
          </div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={ru.tone} title={s.r.scar === 'classical' ? 'No trial of labor: planned cesarean before labor' : s.r.onset === 'pge2' ? 'Do not use a prostaglandin with a scar' : 'A trial of labor can be offered'}>
        {ru.flags.length > 0 && <List items={ru.flags} />}
        <p className="mt-1">{s.r.scar === 'classical' ? 'The equation on the left does not apply to this scar.' : 'Continuous monitoring, IV access, and a team that can operate at once. After a successful VBAC the next births are safer. After another cesarean, placenta risks rise.'}</p>
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 13. breech-version ───────────── */

type BT = 'frank' | 'complete' | 'footling';
const LEGS: Record<BT, { d: string; t: string }> = {
  frank: { d: 'M-14 52 Q-46 44 -44 0 L-34 -52 M14 52 Q46 44 44 0 L34 -52', t: 'Hips bent, knees straight, feet by the face. The most common type at term. The buttocks fill the pelvis well.' },
  complete: { d: 'M-14 52 Q-48 40 -40 14 Q-34 40 -12 66 M14 52 Q48 40 40 14 Q34 40 12 66', t: 'Hips and knees bent, feet beside the buttocks.' },
  footling: { d: 'M-12 54 Q-20 74 -14 104 M14 52 Q46 40 40 14 Q34 40 16 60', t: 'One or both feet lead. The gap lets the cord fall through: cesarean if it stays.' },
};
const BV0 = { type: 'frank' as BT, nullip: true, weeks: 37, previa: false, rom: false, scar: false, trace: true, neg: false };
function BreechVersion() {
  const [s, setS] = useState(BV0);
  const [turn, setTurn] = useState(0);
  const bars: string[] = [];
  if (s.previa) bars.push('Placenta previa: cesarean anyway.');
  if (s.rom) bars.push('Ruptured membranes.');
  if (s.scar) bars.push('Classical scar: cesarean anyway.');
  if (!s.trace) bars.push('Tracing not reassuring: sort this out first.');
  const early = s.weeks < 37; const can = bars.length === 0 && !early;
  const o = versionPer(100, s.nullip);
  const set = (d: Partial<typeof BV0>) => { setS({ ...s, ...d }); setTurn(0); };
  const t = can ? turn : 0;
  return (
    <Frame id="breech-version" title="Breech and version" sub="Pick the type, check the bars, then turn the baby." src={['lb-ecvscot', 'lb-bcmbreech', 'lb-crico26', 'lb-tbt']}>
      <Presets items={[{ l: 'First baby, 37 weeks', v: BV0 }, { l: 'Third baby, 38 weeks', v: { ...BV0, nullip: false, weeks: 38, type: 'complete' as BT } }, { l: 'Ruptured, foot down', v: { ...BV0, rom: true, weeks: 39, type: 'footling' as BT } }]} onPick={(v) => { setS(v); setTurn(0); }} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 300 300" className="h-auto w-full" role="img" aria-label={t >= 170 ? 'Fetus head down' : `Fetus in ${s.type} breech`}>
            <title>{t >= 170 ? 'Fetus head down' : `Fetus in ${s.type} breech`}</title>
            <path d="M150 14 C240 14 268 90 258 160 C250 214 214 246 186 262 L186 290 L114 290 L114 262 C86 246 50 214 42 160 C32 90 60 14 150 14 Z" fill="hsl(12 45% 62%)" fillOpacity={0.3} stroke="currentColor" strokeOpacity={0.4} />
            {s.previa && <ellipse cx={150} cy={256} rx={42} ry={12} fill="hsl(330 48% 46%)" />}
            <g transform={`rotate(${t} 150 138)`}>
              <g transform="translate(150 146)">
                <path d={LEGS[s.type].d} fill="none" stroke={SKIN} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" />
                <ellipse cx={0} cy={6} rx={32} ry={56} fill={SKIN} stroke="currentColor" strokeOpacity={0.4} />
                <circle cx={0} cy={-76} r={34} fill={SKIN} stroke="currentColor" strokeOpacity={0.5} />
              </g>
            </g>
          </svg>
          <Slider label="Turn the baby" value={t} min={0} max={180} step={5} unit=" degrees" onChange={(v) => { if (can) setTurn(v); }} hint={can ? (t >= 170 ? 'Head down.' : 'Steady pressure: lift the buttocks, guide the head around.') : 'Locked: see the reasons.'} />
        </div>
        <div className="min-w-0 space-y-2">
          <Segmented label="Type" value={s.type} options={[{ v: 'frank', l: 'Frank' }, { v: 'complete', l: 'Complete' }, { v: 'footling', l: 'Footling' }]} onChange={(type) => set({ type })} />
          <p className="text-sm text-muted-foreground">{LEGS[s.type].t}</p>
          <Segmented label="Births before" value={s.nullip ? 'n' : 'm'} options={[{ v: 'n', l: 'None' }, { v: 'm', l: 'One or more' }]} onChange={(v) => set({ nullip: v === 'n' })} />
          <Slider label="Gestational age" value={s.weeks} min={32} max={41} unit=" wk" onChange={(weeks) => set({ weeks })} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Previa" on={s.previa} onChange={(previa) => set({ previa })} /><Toggle label="Membranes ruptured" on={s.rom} onChange={(rom) => set({ rom })} />
            <Toggle label="Classical scar" on={s.scar} onChange={(scar) => set({ scar })} /><Toggle label="Reactive tracing" on={s.trace} onChange={(trace) => set({ trace })} />
            <Toggle label="Rh negative" on={s.neg} onChange={(neg) => set({ neg })} />
          </div>
        </div>
      </div>
      <div className="mt-3">
        {can ? (
          <>
            <div className="grid grid-cols-3 gap-2"><Stat label="Of 100: turned" value={o.success} tone={GREEN} /><Stat label="Still breech" value={o.breech} /><Stat label="Emergency cesarean" value={o.emergency} tone={PF} /></div>
            <div className="mt-2"><Verdict tone="ok" title="Offer external cephalic version"><List items={['Ultrasound of position, fluid and placenta; consent; operating room free.', 'Short-acting beta agonist (terbutaline). A neuraxial block may help.', 'Fetal heart checked at least every 30 seconds while turning. Stop if it stays slow.', 'Monitor for an hour afterward.', ...(s.neg ? ['Rh negative: give Rh immune globulin (dosing at transfusion-master.vercel.app).'] : [])]} /></Verdict></div>
          </>
        ) : (
          <Verdict tone={bars.length ? 'stop' : 'info'} title={bars.length ? 'No version' : 'Too early'}>{bars.length ? <List items={[...bars, s.rom && s.weeks >= 37 ? 'Persistent breech with ruptured membranes: cesarean for most.' : 'Plan the birth with the team.']} /> : 'Many babies still turn before 37 weeks. Recheck by ultrasound at 36 to 37 weeks. UK units offer version from 36+0 in a first pregnancy.'}</Verdict>
        )}
      </div>
      <div className="mt-3 rounded-xl border p-3 text-sm"><b>If it stays breech</b>
        <Row k="Planned cesarean">Death or serious harm to the baby 1.6% (Term Breech Trial).</Row>
        <Row k="Planned vaginal">5.0% in that trial. {s.type === 'footling' ? 'Ruled out for a footling breech.' : 'Only with a skilled team, 37 weeks or more, 2,500 to 4,000 g, head flexed.'}</Row>
      </div>
    </Frame>
  );
}

/* ───────────── 14. shoulder-sim ───────────── */

const SDS = [{ id: '40', l: 'Case A', need: 40 }, { id: '65', l: 'Case B', need: 65 }, { id: '105', l: 'Case C', need: 105 }, { id: '135', l: 'Case D', need: 135 }];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function ShoulderSim() {
  const [sc, setSc] = useState('105');
  const need = SDS.find((x) => x.id === sc)?.need ?? 105;
  const [d, setD] = useState<Drill>(() => drillStart(105));
  const [run, setRun] = useState(false);
  const [last, setLast] = useState<Act | null>(null);
  useTicker(run && !d.done, (dt) => setD((s) => (s.done || s.sec >= 900 ? s : { ...s, sec: s.sec + dt * 2 })));
  const reset = (n: number) => { setD(drillStart(n)); setLast(null); setRun(false); };
  const act = (a: Act) => { setD((s) => drillStep(s, a)); setLast(a); };
  const has = (a: Act) => d.log.some((l) => l.id === a);
  const lift = has('mcroberts') ? 15 : 0; const rot = (has('rubin') ? 30 : 0) + (has('woods') ? 40 : 0);
  const w = 74 - (has('suprapubic') ? 8 : 0) - (has('posterior') ? 16 : 0);
  const time = HBDI(d.sec); const pct = Math.round((d.free / d.need) * 100);
  const deb = d.done ? drillDebrief(d) : [];
  return (
    <Frame id="shoulder-sim" title="Shoulder dystocia drill" sub="The head is out and pulls back. The clock counts head to body, at twice real speed. Each maneuver costs time and changes the fit." src={['lb-sd20', 'lb-bcmsd', 'lb-sdscot', 'lb-leung11']}>
      <Segmented label="Patient" value={sc} options={SDS.map((x) => ({ v: x.id, l: x.l }))} onChange={(v) => { setSc(v); reset(SDS.find((x) => x.id === v)?.need ?? 105); }} />
      <div className="mt-3 grid gap-3 sm:grid-cols-[3fr_2fr]">
        <div className="min-w-0">
          <PelvisSide station={d.done ? 10 : 5.9} deg={90} flex={0.5} ext={1} lift={lift} label={d.done ? 'Shoulders free, body born' : `Anterior shoulder behind the symphysis, ${pct}% of the way free`}>
            {!d.done && <g><circle cx={128} cy={172 - lift * 0.2} r={9} fill="none" stroke={PF} strokeWidth={3} /><text x={16} y={186} fontSize={11} fill={PF}>caught here</text><path d="M96 180 L118 174" stroke={PF} strokeWidth={1.5} /></g>}
            {lift > 0 && <text x={16} y={96} fontSize={11} fill={GREEN}>symphysis moved up</text>}
            {has('suprapubic') && <g><path d="M46 84 L88 112" stroke={GREEN} strokeWidth={4} /><path d="M92 116 L80 114 L86 104 Z" fill={GREEN} /><text x={16} y={76} fontSize={11} fill={GREEN}>pressure</text></g>}
            {has('posterior') && <path d="M214 200 Q200 250 150 262" fill="none" stroke={SKIN} strokeWidth={13} strokeLinecap="round" />}
          </PelvisSide>
        </div>
        <div className="min-w-0">
          <svg viewBox="0 0 220 226" className="h-auto w-full" role="img" aria-label={`Shoulders from below, ${Math.round(w)} units wide, turned ${rot} degrees`}>
            <title>{`Shoulders from below, ${Math.round(w)} units wide, turned ${rot} degrees`}</title>
            <ellipse cx={110} cy={112} rx={86} ry={90} fill={BONE} fillOpacity={0.35} stroke="currentColor" strokeOpacity={0.4} />
            <rect x={86} y={18 - lift * 0.6} width={48} height={22} rx={8} fill={BONE} stroke="currentColor" strokeOpacity={0.6} /><text x={110} y={12} fontSize={10} textAnchor="middle" fill="currentColor">{lift ? '' : 'symphysis'}</text>
            <path d="M82 206 Q110 184 138 206 L128 214 Q110 200 92 214 Z" fill={BONE} stroke="currentColor" strokeOpacity={0.6} /><text x={110} y={224} fontSize={10} textAnchor="middle" fill="currentColor">sacrum</text>
            <g transform={`rotate(${rot} 110 108)`}>
              <ellipse cx={110} cy={108} rx={26} ry={w} fill={SKIN} stroke={d.done ? GREEN : PF} strokeWidth={2.5} />
              <text x={110} y={108 - w + 18} fontSize={10} textAnchor="middle" fill="hsl(20 40% 20%)">front</text><text x={110} y={108 + w - 10} fontSize={10} textAnchor="middle" fill="hsl(20 40% 20%)">back</text>
            </g>
          </svg>
          <p className="text-center text-xs text-muted-foreground">Shoulders from below: shorter or turned means they fit.</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Stat label="Head to body" value={mmss(d.sec)} tone={d.sec >= 300 ? PF : d.sec >= 180 ? AMBER : undefined} /><Stat label="Shoulder free" value={`${pct}%`} /><Stat label="Brain injury at this time" value={`${time.hie}%`} />
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full" style={{ width: `${Math.min(100, (d.sec / 600) * 100)}%`, background: d.sec >= 300 ? PF : TEAL }} /></div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => setRun(!run)} disabled={d.done}>{run ? <><Pause className="h-4 w-4" /> Pause clock</> : <><Play className="h-4 w-4" /> Run clock</>}</Button>
        <Button variant="outline" onClick={() => reset(need)}><RotateCcw className="h-4 w-4" /> Start over</Button>
      </div>
      {!d.done && <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">{ACTS.map((a) => <button key={a.id} type="button" onClick={() => act(a.id)} className="rounded-xl border p-2 text-left text-sm hover:border-primary hover:bg-primary/5"><span className="font-medium">{a.name}</span><span className="block text-xs text-muted-foreground">{a.sec} s{has(a.id) ? ', done' : ''}</span></button>)}</div>}
      <div className="mt-3" aria-live="polite">
        {last && !d.done && <Verdict tone={ACT[last].good ? (ACT[last].free ? 'ok' : 'info') : 'stop'} title={ACT[last].name}>{ACT[last].does}{ACT[last].good && ACT[last].free ? ' Not enough yet: go to the next.' : ''}</Verdict>}
        {d.done && (
          <Verdict tone={time.long ? 'stop' : 'ok'} title={`Born at ${mmss(d.sec)}: debrief`}>
            <ul className="mt-1 space-y-1">{deb.map((x) => <li key={x.text}><b>{x.ok ? 'Good.' : 'Improve.'}</b> {x.text}</li>)}</ul>
            <p className="mt-2"><b>Your record:</b> {d.log.map((l) => `${ACT[l.id].name} at ${mmss(l.at)}`).join('; ')}. Add which shoulder was in front, who was there, cord gases and Apgar scores.</p>
          </Verdict>
        )}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">How far each maneuver moves the shoulder is a teaching model. Times, success rates and injury rates are from the sources above.</p>
    </Frame>
  );
}

/* ───────────── 15. cord-prolapse ───────────── */

const CORD = [
  { label: 'Recognize it', detail: 'Sudden slow heart after the membranes break, or a pulsing loop beside your fingers. Check at every exam when the head is high.' },
  { label: 'Call for help, hand stays in', detail: 'Obstetric, anesthetic and newborn teams. Someone else makes the calls and notes the time.' },
  { label: 'Lift the head off the cord', detail: 'Two fingers or the whole hand, pushing the presenting part up. Touch the cord as little as possible and do not push it back above the head.' },
  { label: 'Oxytocin off, hips up', detail: 'Knee-chest, or lying on the left side with the hips on a pillow.' },
  { label: 'Terbutaline 0.25 mg if the heart stays slow', detail: 'It stops the contractions that squeeze the cord.' },
  { label: 'Go to the operating room together', detail: 'The hand stays in on the way. For a long transfer, 500 mL of saline in the bladder can replace it.' },
  { label: 'Empty the bladder', detail: 'If you filled it, drain it before any birth, or the surgeon meets it first.' },
  { label: 'Birth by the fastest safe route', detail: 'Cesarean unless fully dilated and an instrument birth is quick and safe. Within 30 minutes, at once if the tracing is abnormal.' },
  { label: 'Newborn team and cord gases', detail: 'Paired samples. A well baby can still have the cord clamped later.' },
];

/* ───────────── 16. tear-grader ───────────── */

const G: Record<Exclude<Grade, 'none'>, { n: string; fix: string; after: string }> = {
  1: { n: 'First degree', fix: 'Skin or lining only. Glue or a few 3-0 stitches if it bleeds; otherwise leave it.', after: 'Cooling, acetaminophen and an NSAID.' },
  2: { n: 'Second degree', fix: 'Lining, then muscle, then skin: continuous 3-0 polyglactin 910.', after: 'Keep dry, pelvic floor exercises from day 2 or 3, a laxative to avoid straining.' },
  '3a': { n: 'Third degree, 3a', fix: 'Under half of the external sphincter: end to end, 2-0 or 3-0 polyglactin or polydioxanone. In the operating room with a block.', after: 'One IV antibiotic dose, osmotic laxative for about 2 weeks, no suppositories, review within 3 weeks.' },
  '3b': { n: 'Third degree, 3b', fix: 'More than half: end to end if any fibers are left, end to end or overlapped if it is torn through.', after: 'As for 3a, with pelvic floor physiotherapy.' },
  '3c': { n: 'Third degree, 3c', fix: 'Internal sphincter first, end to end, 3-0, as its own layer. Then the external sphincter.', after: 'As for 3b. The internal sphincter holds at rest, so missing it means leakage.' },
  4: { n: 'Fourth degree', fix: 'Anal lining first (4-0 or 3-0), then internal, then external sphincter, then the rest. Most experienced surgeon available.', after: 'As for 3c. Discuss the route of the next birth in clinic.' },
  buttonhole: { n: 'Buttonhole tear', fix: 'Anal lining torn above a whole sphincter. Close the lining, put tissue between, then close the vagina.', after: 'Found only by a finger in the rectum. Missed, it becomes a fistula.' },
};
const TQ: TearIn[] = [
  { skin: true, muscle: true, eas: 1, ias: false, mucosa: false }, { skin: true, muscle: true, eas: 0, ias: false, mucosa: false }, { skin: true, muscle: true, eas: 2, ias: true, mucosa: false }, { skin: false, muscle: false, eas: 0, ias: false, mucosa: true },
  { skin: true, muscle: true, eas: 2, ias: true, mucosa: true }, { skin: true, muscle: true, eas: 2, ias: false, mucosa: false }, { skin: true, muscle: false, eas: 0, ias: false, mucosa: false },
];
const GL: Exclude<Grade, 'none'>[] = ['1', '2', '3a', '3b', '3c', '4', 'buttonhole'];
function TearDraw({ t }: { t: TearIn }) {
  const cut = 'hsl(var(--background))';
  return (
    <svg viewBox="0 0 320 270" className="h-auto w-full" role="img" aria-label="Schematic section through the perineal body and the anal canal">
      <title>Schematic section through the perineal body and the anal canal</title>
      <rect x={60} y={14} width={200} height={16} rx={5} fill="hsl(345 60% 72%)" /><text x={266} y={26} fontSize={10.5} fill="currentColor">lining, skin</text>
      <path d="M70 34 L250 34 L206 100 L114 100 Z" fill="hsl(5 50% 52%)" fillOpacity={0.85} /><text x={246} y={70} fontSize={10.5} fill="currentColor">muscle</text>
      <circle cx={160} cy={184} r={78} fill="hsl(12 60% 48%)" /><circle cx={160} cy={184} r={52} fill="hsl(28 65% 68%)" /><circle cx={160} cy={184} r={30} fill="hsl(345 60% 72%)" /><circle cx={160} cy={184} r={19} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.4} />
      <text x={6} y={150} fontSize={10.5} fill="currentColor">external</text><path d="M48 152 L92 158" stroke="currentColor" strokeOpacity={0.6} /><text x={6} y={196} fontSize={10.5} fill="currentColor">internal</text><path d="M46 192 L116 188" stroke="currentColor" strokeOpacity={0.6} /><text x={252} y={196} fontSize={10.5} fill="currentColor">anal lining</text><path d="M250 192 L184 186" stroke="currentColor" strokeOpacity={0.6} />
      {t.skin && <path d="M148 10 L172 10 L168 32 L152 32 Z" fill={cut} stroke={PF} strokeWidth={2} />}
      {t.muscle && <path d="M150 32 L170 32 L165 102 L155 102 Z" fill={cut} stroke={PF} strokeWidth={2} />}
      {t.eas > 0 && <path d={t.eas === 1 ? 'M154 104 L166 104 L161 117 L159 117 Z' : 'M152 104 L168 104 L165 133 L155 133 Z'} fill={cut} stroke={PF} strokeWidth={2} />}
      {t.ias && <path d="M155 133 L165 133 L163 155 L157 155 Z" fill={cut} stroke={PF} strokeWidth={2} />}
      {t.mucosa && <path d="M156 154 L164 154 L163 167 L157 167 Z" fill={cut} stroke={PF} strokeWidth={2} />}
    </svg>
  );
}
function TearGrader() {
  const [mode, setMode] = useState<'build' | 'quiz'>('build');
  const [t, setT] = useState<TearIn>(TQ[0]);
  const [q, setQ] = useState(0);
  const [pick, setPick] = useState<Grade | null>(null);
  const cur = mode === 'quiz' ? TQ[q % TQ.length] : t; const g = tearGrade(cur); const show = mode === 'build' || pick !== null;
  return (
    <Frame id="tear-grader" title="Tear grader" sub="Which layers are open? The grade, the stitches and the aftercare follow." src={['lb-tears21', 'lb-oasiggc', 'lb-duggal08']}>
      <Segmented label="Mode" value={mode} options={[{ v: 'build', l: 'Build a tear' }, { v: 'quiz', l: 'Test me' }]} onChange={(m) => { setMode(m); setPick(null); }} />
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div className="min-w-0"><TearDraw t={cur} /></div>
        <div className="min-w-0 space-y-2">
          {mode === 'build' ? (
            <>
              <Toggle label="Skin or vaginal lining" on={t.skin} onChange={(skin) => setT({ ...t, skin })} />
              <Toggle label="Perineal muscle" on={t.muscle} onChange={(muscle) => setT({ ...t, muscle })} />
              <Segmented label="External sphincter" value={String(t.eas)} options={[{ v: '0', l: 'Whole' }, { v: '1', l: 'Under half' }, { v: '2', l: 'Over half' }]} onChange={(v) => setT({ ...t, eas: Number(v) as 0 | 1 | 2 })} />
              <Toggle label="Internal sphincter" on={t.ias} onChange={(ias) => setT({ ...t, ias })} />
              <Toggle label="Anal lining" on={t.mucosa} onChange={(mucosa) => setT({ ...t, mucosa })} />
            </>
          ) : (
            <>
              <div className="text-sm font-medium">Tear {(q % TQ.length) + 1} of {TQ.length}: name the grade</div>
              <div className="grid grid-cols-2 gap-2">{GL.map((k) => <button key={k} type="button" disabled={pick !== null} onClick={() => setPick(k)} className={cn('rounded-xl border p-2 text-left text-sm hover:border-primary', pick !== null && k === g && 'ring-2 ring-emerald-500', pick === k && k !== g && 'ring-2 ring-rose-500')}>{G[k].n}</button>)}</div>
              {pick !== null && <Button onClick={() => { setQ(q + 1); setPick(null); }}>Next tear</Button>}
            </>
          )}
        </div>
      </div>
      {show && <div className="mt-3">{g === 'none' ? <Verdict tone="ok" title="No tear">Still look, and feel, before you leave the room.</Verdict> : <Verdict tone={g === '1' || g === '2' ? 'info' : 'warn'} title={`${pick !== null ? (pick === g ? 'Right: ' : 'It is: ') : ''}${G[g].n}`}><p><b>Repair.</b> {G[g].fix}</p><p className="mt-1"><b>After.</b> {G[g].after}</p></Verdict>}</div>}
    </Frame>
  );
}

export const TOOLS_LB: Record<string, () => ReactElement> = {
  'cardinal-3d': () => <CardinalLab />,
  'vaginal-exam': () => <ExamTrainer />,
  'mvu-lab': () => <MvuLab />,
  'analgesia-pick': () => <AnalgesiaPick />,
  'partograph': () => <Partograph />,
  'second-stage': () => <SecondStage />,
  'bishop-lab': () => <BishopLab />,
  'induction-planner': () => <InductionPlanner />,
  'arrive-lab': () => <ArriveLab />,
  'cesarean-layers': () => <CesareanLayers />,
  'ovd-check': () => <OvdCheck />,
  'tolac-lab': () => <TolacLab />,
  'breech-version': () => <BreechVersion />,
  'shoulder-sim': () => <ShoulderSim />,
  'cord-prolapse': () => <Order id="cord-prolapse" title="Cord prolapse: put the steps in order" sub="Every step keeps the head off the cord." src={['lb-cordggc', 'lb-cord18']} steps={CORD} />,
  'tear-grader': () => <TearGrader />,
};
