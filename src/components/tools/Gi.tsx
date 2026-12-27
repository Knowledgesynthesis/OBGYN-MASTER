/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw, Shuffle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Sorter, type SortItem } from './Kit';
import {
  DXS, PAIN_NAMES, TITERS, ULCERS, amsel, dilutions, field, gradeOf, nugent, painPlan, pidPlan, rankPain, rankUlcer, readSyphilis, rng, stiRx, titerCurve, titerName, torsionState,
  type Clin, type Dx, type Item, type Org, type PainId, type PainIn, type PidIn, type Prep, type RxIn, type SyphIn, type UlcerId, type UlcerIn,
} from '@/lib/clinical/gi';

const RED = 'hsl(355 70% 50%)';
const BLUE = 'hsl(215 70% 52%)';
const GREEN = 'hsl(150 55% 42%)';
const AMBER = 'hsl(38 85% 48%)';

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
/** Ranked list with bars and the reasons for and against. */
function Ranked({ rows }: { rows: { id: string; name: string; p: number; why: [number, string][] }[] }) {
  return (
    <ol className="space-y-2" aria-live="polite">
      {rows.map((r, k) => (
        <li key={r.id} className="rounded-xl border p-2.5">
          <div className="flex items-baseline justify-between gap-2 text-sm"><span className="font-semibold">{k + 1}. {r.name}</span><span className="tabular-nums text-muted-foreground">{r.p >= 0.995 ? '>99' : r.p < 0.01 ? '<1' : Math.round(r.p * 100)}%</span></div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full transition-all" style={{ width: `${Math.max(1, r.p * 100)}%`, background: k === 0 ? RED : k === 1 ? AMBER : 'hsl(215 15% 55%)' }} /></div>
          <div className="mt-1.5 flex flex-wrap gap-1 text-[11px]">
            {r.why.map((w, j) => <span key={`${w[1]}-${j}`} className={cn('rounded-full px-2 py-0.5', w[0] > 0 ? 'bg-emerald-500/15' : 'bg-rose-500/15')}>{w[0] > 0 ? '+ ' : '− '}{w[1]}</span>)}
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ───────────── 1. wetmount ───────────── */
const blob = (id: number, R: number, n = 9, k = 0.16) => {
  const r = rng(id * 97 + 13);
  return Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.2832; const q = R * (1 - k + r() * k * 2); return `${(q * Math.cos(a)).toFixed(1)},${(q * Math.sin(a)).toFixed(1)}`; }).join(' ');
};
const EPI = 'hsl(200 18% 62%)';
function Cell({ it, t }: { it: Item; t: number }) {
  const wob = it.kind === 'trich';
  const x = it.x + (wob ? 9 * Math.sin(t * 1.3 + it.id * 1.7) + 4 * Math.sin(t * 3.7 + it.id) : 0);
  const y = it.y + (wob ? 9 * Math.cos(t * 1.1 + it.id * 2.3) + 4 * Math.cos(t * 4.3 + it.id * 0.7) : 0);
  const rot = it.rot + (wob ? 50 * Math.sin(t * 1.9 + it.id) : 0);
  const dots = (n: number, a: number, b: number, sz: number) => { const r = rng(it.id * 31 + 5); return Array.from({ length: n }, (_, i) => { const an = r() * 6.2832, d = a + r() * (b - a); return <circle key={i} cx={d * Math.cos(an)} cy={d * Math.sin(an)} r={sz} fill="hsl(215 30% 28%)" />; }); };
  const body: Record<Item['kind'], ReactNode> = {
    cell: <><polygon points={blob(it.id, 25)} fill={EPI} fillOpacity={0.22} stroke="hsl(205 25% 38%)" strokeWidth={1.3} /><circle r={4} fill="hsl(215 30% 40%)" fillOpacity={0.75} /></>,
    clue: <><polygon points={blob(it.id, 25)} fill={EPI} fillOpacity={0.3} /><circle r={4} fill="hsl(215 30% 40%)" fillOpacity={0.6} />{dots(70, 13, 26, 1.15)}</>,
    parabasal: <><circle r={12} fill={EPI} fillOpacity={0.35} stroke="hsl(205 25% 38%)" strokeWidth={1.2} /><circle r={5.6} fill="hsl(215 32% 38%)" fillOpacity={0.75} /></>,
    ghost: <polygon points={blob(it.id, 22)} fill="none" stroke="hsl(205 20% 60%)" strokeOpacity={0.35} strokeDasharray="3 3" />,
    wbc: <><circle r={5.2} fill="hsl(210 25% 80%)" stroke="hsl(215 25% 40%)" strokeWidth={0.9} /><circle cx={-1.6} cy={-1} r={1.7} fill="hsl(230 40% 40%)" /><circle cx={1.6} cy={-0.8} r={1.7} fill="hsl(230 40% 40%)" /><circle cy={1.8} r={1.5} fill="hsl(230 40% 40%)" /></>,
    rod: <rect x={-5.5} y={-0.8} width={11} height={1.6} rx={0.8} fill="hsl(215 30% 32%)" />,
    dots: <ellipse rx={1.7} ry={1.1} fill="hsl(215 30% 30%)" />,
    hypha: <g fill="hsl(150 18% 72%)" stroke="hsl(160 30% 30%)" strokeWidth={1.1}><rect x={-34} y={-2.6} width={22} height={5.2} rx={2.6} /><rect x={-13} y={-2.6} width={24} height={5.2} rx={2.6} /><rect x={10} y={-2.6} width={22} height={5.2} rx={2.6} /><rect x={-13} y={-2.4} width={20} height={4.6} rx={2.3} transform="rotate(48 -13 0)" /><ellipse cx={11} cy={-6} rx={4.4} ry={3.3} /><ellipse cx={-12} cy={-6} rx={4} ry={3} /></g>,
    bud: <g fill="hsl(150 18% 76%)" stroke="hsl(160 30% 30%)" strokeWidth={1}><ellipse rx={4} ry={3.2} /><circle cx={4.8} r={2.1} /></g>,
    trich: <g><path d="M-9 0 C-6 -8 6 -7 10 0 C6 7 -6 8 -9 0 Z" fill="hsl(95 25% 66%)" stroke="hsl(110 30% 28%)" strokeWidth={1.2} /><circle cx={3} cy={-0.5} r={2.2} fill="hsl(110 25% 34%)" />{[0, 1, 2, 3].map((k) => <path key={k} d={`M9 ${(k - 1.5) * 1.2} q6 ${(k - 1.5) * 5 + 3 * Math.sin(t * 16 + k + it.id)} 12 ${(k - 1.5) * 4 - 3 * Math.sin(t * 16 + k)}`} fill="none" stroke="hsl(110 30% 28%)" strokeWidth={0.8} />)}<path d="M-9 0 l-6 0" stroke="hsl(110 30% 28%)" strokeWidth={1} /></g>,
  };
  return <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(0)}) scale(${it.s.toFixed(2)})`}>{body[it.kind]}</g>;
}
function PhPaper({ ph }: { ph: number }) {
  const col = (v: number) => `hsl(${Math.round(52 + ((v - 3.6) / 3.6) * 150)} 62% 48%)`;
  return (
    <svg viewBox="0 0 300 58" className="h-auto w-full" role="img" aria-label={`pH paper reads ${ph.toFixed(1)}`}>
      <title>{`pH paper reads ${ph.toFixed(1)}`}</title>
      {[4, 4.5, 5, 5.5, 6, 6.5, 7].map((v, i) => <g key={v}><rect x={10 + i * 41} y={6} width={34} height={18} rx={3} fill={col(v)} /><text x={27 + i * 41} y={36} fontSize={10} textAnchor="middle" fill="currentColor">{v.toFixed(1)}</text></g>)}
      <path d={`M${10 + Math.max(0, Math.min(6.8, (ph - 4) / 0.5)) * 41 + 17} 40 l-6 10 h12 Z`} fill="currentColor" />
      <line x1={88.5} x2={88.5} y1={2} y2={42} stroke="currentColor" strokeDasharray="3 3" />
    </svg>
  );
}
const ORDER: Dx[] = ['bv', 'vvc', 'trich', 'div', 'normal', 'atrophy'];
const STORY: Record<Dx, string> = {
  bv: '28-year-old, fishy odor after sex, no itch', vvc: '24-year-old, intense itch after antibiotics', trich: '22-year-old, burning and frothy discharge, new partner',
  div: '47-year-old, still has periods, heavy yellow discharge for 2 months', normal: '19-year-old worried about daily white discharge, no itch or odor', atrophy: '64-year-old, dryness and pain with sex',
};
function WetMount() {
  const [n, setN] = useState(0);
  const [prep, setPrep] = useState<Prep>('saline');
  const [ph, setPh] = useState(false);
  const [whiff, setWhiff] = useState(false);
  const [pick, setPick] = useState<Dx | null>(null);
  const [preg, setPreg] = useState(false);
  const [run, setRun] = useState(() => typeof window === 'undefined' || !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [t, setT] = useState(0);
  const dx = ORDER[n % ORDER.length];
  const d = DXS[dx];
  const items = useMemo(() => field(dx, prep, n + 1), [dx, prep, n]);
  const moving = dx === 'trich' && prep === 'saline';
  const last = useRef(0);
  useEffect(() => {
    if (!run || !moving) return;
    let id = 0;
    const loop = (now: number) => {
      if (!document.hidden && now - last.current > 60) { last.current = now; setT((v) => (v + 0.06) % 6283); }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [run, moving]);
  const go = (k: number) => { setN(k); setPick(null); setPh(false); setWhiff(false); setPrep('saline'); };
  return (
    <Frame id="wetmount" title="Wet mount bench" sub="A new patient on every slide. Test, look, name it, treat it." src={['gi-cdcbv', 'gi-cdcvvc', 'gi-cdctrich', 'gi-div']}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/60 p-3 text-sm">
        <span><b>Patient {(n % ORDER.length) + 1} of {ORDER.length}.</b> {STORY[dx]}.</span>
        <Button variant="outline" onClick={() => go(n + 1)}><Shuffle className="h-4 w-4" /> Next patient</Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 300 300" className="mx-auto h-auto w-full max-w-[420px]" role="img" aria-label={`Microscope field, ${prep === 'koh' ? 'KOH' : 'saline'} preparation`}>
            <title>{`Microscope field, ${prep === 'koh' ? 'KOH' : 'saline'} preparation`}</title>
            <defs><clipPath id="gi-scope"><circle cx={150} cy={150} r={146} /></clipPath><radialGradient id="gi-light"><stop offset="0%" stopColor="hsl(52 45% 96%)" /><stop offset="100%" stopColor="hsl(45 22% 82%)" /></radialGradient></defs>
            <circle cx={150} cy={150} r={149} fill="hsl(220 15% 14%)" />
            <circle cx={150} cy={150} r={146} fill="url(#gi-light)" />
            <g clipPath="url(#gi-scope)">{items.map((it) => <Cell key={`${prep}-${it.id}`} it={it} t={it.kind === 'trich' ? t : 0} />)}</g>
          </svg>
          {moving && <div className="mt-1 flex justify-center"><Button variant="outline" onClick={() => setRun(!run)}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {run ? 'Pause movement' : 'Play movement'}</Button></div>}
          <p className="mt-2 text-center text-xs text-muted-foreground">{prep === 'koh' ? 'KOH dissolves epithelium, white cells and trichomonads. Yeast survives.' : 'Saline keeps cells and motile organisms. Read it at once: trichomonads stop moving.'}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Drop on the slide" value={prep} options={[{ v: 'saline', l: 'Saline' }, { v: 'koh', l: '10% KOH' }]} onChange={setPrep} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="pH paper" on={ph} onChange={setPh} />
            <Toggle label="Whiff test" on={whiff} onChange={setWhiff} />
          </div>
          {ph && <div><PhPaper ph={d.ph} /><p className="text-sm">pH <b>{d.ph.toFixed(1)}</b>: {d.ph > 4.5 ? 'above 4.5, so not simple yeast.' : '4.5 or below: yeast or normal.'}</p></div>}
          {whiff && <p className="text-sm">Whiff: <b>{d.whiff ? 'positive, fishy amines' : 'negative'}</b>. Discharge: {d.look.toLowerCase()}.</p>}
          <div>
            <div className="mb-1 text-sm font-medium">Name it</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(Object.keys(DXS) as Dx[]).map((k) => <button key={k} type="button" aria-pressed={pick === k} onClick={() => setPick(k)} className={cn('rounded-xl border p-2 text-left text-sm transition hover:border-primary', pick === k && (k === dx ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10'))}>{DXS[k].name}{pick === k && <b>{k === dx ? ' (right)' : ' (no)'}</b>}</button>)}
            </div>
          </div>
        </div>
      </div>
      {pick && pick !== dx && <div className="mt-3"><Verdict tone="warn" title={`${DXS[pick].name} would look different`}>You would expect: {DXS[pick].cells.toLowerCase()}; pH about {DXS[pick].ph.toFixed(1)}; whiff {DXS[pick].whiff ? 'positive' : 'negative'}. Look again.</Verdict></div>}
      {pick === dx && (
        <div className="fade-in mt-3 space-y-3">
          <Verdict tone={dx === 'normal' ? 'ok' : 'info'} title={d.name}>{d.cells}. pH {d.ph.toFixed(1)}, whiff {d.whiff ? 'positive' : 'negative'}.</Verdict>
          <Toggle label="She is pregnant" on={preg} onChange={setPreg} />
          <div className="rounded-xl border p-3"><Row k="Treatment">{preg ? d.preg : d.rx}</Row><Row k="Partner">{d.partner}</Row><Row k="Sources"><Cite ids={d.src} /></Row></div>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 2. amsel-nugent ───────────── */
const SLIDES = [
  { l: 'Healthy', v: { lac: 34, gar: 0, mob: 0 } }, { l: 'Intermediate', v: { lac: 3, gar: 12, mob: 0 } }, { l: 'Clear BV', v: { lac: 0, gar: 45, mob: 8 } }, { l: 'Low lactobacilli only', v: { lac: 0, gar: 0, mob: 0 } },
];
const band = { normal: ['0 to 3: lactobacilli dominate', 'ok'], mid: ['4 to 6: intermediate flora', 'warn'], bv: ['7 to 10: bacterial vaginosis', 'stop'] } as const;
function AmselNugent() {
  const [g, setG] = useState(SLIDES[1].v);
  const [a, setA] = useState({ dis: true, clue: true, ph: 5, whiff: false });
  const [hide, setHide] = useState(false);
  const [seed, setSeed] = useState(1);
  const [guess, setGuess] = useState<'normal' | 'mid' | 'bv' | null>(null);
  const s = nugent(g.lac, g.gar, g.mob);
  const n = amsel(a.dis, a.clue, a.ph, a.whiff);
  const marks = useMemo(() => {
    const r = rng(g.lac * 101 + g.gar * 13 + g.mob * 7 + seed);
    const mk = (c: number, k: string) => Array.from({ length: c }, (_, i) => { const an = r() * 6.2832, d = Math.sqrt(r()) * 104; return { key: `${k}${i}`, k, x: 120 + d * Math.cos(an), y: 112 + d * Math.sin(an), rot: r() * 360 }; });
    return [...mk(g.lac, 'l'), ...mk(g.gar, 'g'), ...mk(g.mob, 'm')];
  }, [g, seed]);
  const quiz = () => {
    const r = rng(seed * 577 + 11);
    const L = [0, 0, 3, 14, 36], G = [0, 3, 14, 40, 44], M = [0, 0, 3, 9];
    setG({ lac: L[Math.floor(r() * 5)], gar: G[Math.floor(r() * 5)], mob: M[Math.floor(r() * 4)] }); setSeed(seed + 1); setHide(true); setGuess(null);
  };
  const show = !hide || guess !== null;
  return (
    <Frame id="amsel-nugent" title="Amsel at the bedside, Nugent in the laboratory" sub="Two ways to the same diagnosis: four signs, or three shapes counted on a Gram stain" src={['gi-cdcbv', 'gi-vag18', 'gi-nugenttab']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <div className="font-semibold">Amsel: tick what you find</div>
          <Toggle label="Thin, uniform discharge" on={a.dis} onChange={(v) => setA({ ...a, dis: v })} />
          <Toggle label="Clue cells" on={a.clue} onChange={(v) => setA({ ...a, clue: v })} />
          <Toggle label="Whiff test positive" on={a.whiff} onChange={(v) => setA({ ...a, whiff: v })} />
          <Slider label="Vaginal pH" value={a.ph} min={3.8} max={7} step={0.1} onChange={(v) => setA({ ...a, ph: Number(v.toFixed(1)) })} hint={a.ph > 4.5 ? 'Counts: above 4.5' : 'Does not count: 4.5 or below'} />
          <Verdict tone={n >= 3 ? 'stop' : 'ok'} title={`${n} of 4: ${n >= 3 ? 'bacterial vaginosis' : 'not enough for the diagnosis'}`}>{n >= 3 ? 'Treat if she has symptoms.' : n === 2 ? 'One short. Send a Gram stain or a molecular panel.' : 'Look for another cause.'}</Verdict>
        </div>
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">Nugent: one oil-immersion field</span><Button variant="outline" onClick={quiz}><Shuffle className="h-4 w-4" /> Mystery slide</Button></div>
          <Presets items={SLIDES} onPick={(v) => { setG(v); setHide(false); setGuess(null); }} />
          <svg viewBox="0 0 360 226" className="h-auto w-full" role="img" aria-label="Gram stain field with bacterial morphotypes">
            <title>Gram stain field with bacterial morphotypes</title>
            <circle cx={120} cy={112} r={110} fill="hsl(340 45% 94%)" stroke="currentColor" strokeOpacity={0.4} />
            {marks.map((m) => <g key={m.key} transform={`translate(${m.x.toFixed(1)} ${m.y.toFixed(1)}) rotate(${m.rot.toFixed(0)})`}>{m.k === 'l' ? <rect x={-9} y={-1.7} width={18} height={3.4} rx={1} fill="hsl(265 60% 36%)" /> : m.k === 'g' ? <ellipse rx={2.6} ry={1.8} fill="hsl(325 65% 48%)" /> : <path d="M-7 2 Q0 -6 7 2" fill="none" stroke="hsl(345 75% 50%)" strokeWidth={2.2} />}</g>)}
            <g fontSize={11} fill="currentColor">
              <rect x={246} y={38} width={18} height={3.4} fill="hsl(265 60% 55%)" /><text x={246} y={56}>Lactobacillus:</text><text x={246} y={69}>long, gram positive</text>
              <ellipse cx={254} cy={98} rx={4} ry={3} fill="hsl(325 65% 52%)" /><text x={246} y={116}>Gardnerella type:</text><text x={246} y={129}>small, variable</text>
              <path d="M247 160 Q254 152 261 160" fill="none" stroke="hsl(345 75% 55%)" strokeWidth={2.4} /><text x={246} y={176}>Mobiluncus type:</text><text x={246} y={189}>curved</text>
            </g>
          </svg>
          {hide && (
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['normal', 'mid', 'bv'] as const).map((k) => <button key={k} type="button" onClick={() => setGuess(k)} className={cn('rounded-xl border p-2 text-xs transition hover:border-primary', guess === k && (k === s.call ? 'border-emerald-500 bg-emerald-500/10' : 'border-rose-500 bg-rose-500/10'))}>{k === 'normal' ? '0 to 3' : k === 'mid' ? '4 to 6' : '7 to 10'}{guess === k && (k === s.call ? ' right' : ' no')}</button>)}
            </div>
          )}
          {!hide && (
            <div className="mt-2 space-y-2">
              <Slider label="Lactobacilli per field" value={g.lac} min={0} max={40} onChange={(v) => setG({ ...g, lac: v })} />
              <Slider label="Gardnerella type per field" value={g.gar} min={0} max={50} onChange={(v) => setG({ ...g, gar: v })} />
              <Slider label="Curved rods per field" value={g.mob} min={0} max={40} onChange={(v) => setG({ ...g, mob: v })} />
            </div>
          )}
          {show && (
            <div className="mt-3 space-y-2">
              <div className="grid grid-cols-4 gap-2 text-center"><Stat label={`Lacto ${gradeOf(g.lac)}+`} value={s.l} /><Stat label={`Gard ${gradeOf(g.gar)}+`} value={s.g} /><Stat label={`Curved ${gradeOf(g.mob)}+`} value={s.m} /><Stat label="Total" value={s.total} tone={s.call === 'bv' ? RED : undefined} /></div>
              <Verdict tone={band[s.call][1]} title={band[s.call][0]}>Lactobacilli score backwards: many earns 0, none earns 4. Gardnerella type 0 to 4, curved rods 0 to 2. Grades per field: 1+ under 1, 2+ 1 to 4, 3+ 5 to 30, 4+ over 30 (a real count averages several fields).</Verdict>
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. vulva-sorter ───────────── */
const VB = [
  { id: 'ls', label: 'Lichen sclerosus', hue: 210, hint: 'Potent steroid for life' }, { id: 'lp', label: 'Lichen planus', hue: 350, hint: 'Vagina involved' }, { id: 'lsc', label: 'Lichen simplex', hue: 30, hint: 'Itch-scratch cycle' },
  { id: 'cd', label: 'Contact dermatitis', hue: 55, hint: 'Remove the agent' }, { id: 'vd', label: 'Vulvodynia', hue: 270, hint: 'Pain, nothing to see' }, { id: 'bx', label: 'Biopsy first', hue: 0, hint: 'Could be neoplasia' },
];
const VI: SortItem[] = [
  { text: '58-year-old: white, thin, crinkled skin around vulva and anus, labia minora fading, vagina normal.', bucket: 'ls', why: 'Figure-of-eight whitening with loss of architecture and a spared vagina. Confirm by biopsy, then clobetasol 0.05%.' },
  { text: '49-year-old: glazed bright-red vestibule with a lacy white edge, bleeding vaginal walls, sore gums.', bucket: 'lp', why: 'Erosive lichen planus. Vaginal disease in up to 70%, unlike lichen sclerosus. Clobetasol outside, hydrocortisone suppositories inside.' },
  { text: '35-year-old with eczema: thick leathery plaque on one labium majus, scratches in her sleep.', bucket: 'lsc', why: 'Lichenified skin from the itch-scratch cycle. A steroid for 2 to 4 weeks and help for night itch.' },
  { text: '30-year-old: burning, weeping red skin in the exact shape of a new scented pad.', bucket: 'cd', why: 'The shape matches the thing that touched it. Stop it, plain ointment, a short steroid course.' },
  { text: '27-year-old: 6 months of sharp pain when a tampon or a cotton swab touches the vestibule. Skin and tests normal.', bucket: 'vd', why: 'Provoked, localized pain for 3 months or more with no cause. Pelvic floor physical therapy and cognitive behavioral therapy first.' },
  { text: '66-year-old with known lichen sclerosus: a new firm 8 mm ulcer that has not healed in 6 weeks.', bucket: 'bx', why: 'Carcinoma arises in 4 to 5% of lichen sclerosus. An ulcer or lump that persists needs tissue.' },
  { text: '54-year-old: firm painless 3 cm mass at the 5 o\'clock position of the vestibule.', bucket: 'bx', why: 'A new Bartholin mass at 40 or older is biopsied or excised to exclude carcinoma.' },
  { text: '7-year-old with itching and constipation. The note describes a pale ring of skin around vulva and anus, no injury.', bucket: 'ls', why: 'Lichen sclerosus also starts before puberty, when estrogen is low. Treated with the same potent steroid; it is often mistaken for injury.' },
  { text: '45-year-old: burning after using a benzocaine itch cream for 2 weeks, red skin wherever she put it.', bucket: 'cd', why: 'Topical anesthetics are classic allergens. The cream sold for the itch has become its cause.' },
  { text: '71-year-old: dark raised plaque on the labium, bleeds when touched.', bucket: 'bx', why: 'Pigmented, raised, bleeding: melanoma or squamous neoplasia until the pathologist says otherwise.' },
];
const VulvaSorter = () => <Sorter id="vulva-sorter" title="Vulvar skin: name the disease" sub="Color, texture, edge, and whether the vagina is involved" src={['gi-vulva20', 'gi-vulva08', 'gi-ls24', 'gi-bart19']} buckets={VB} items={VI} />;

/* ───────────── 4. ulcer-id ───────────── */
const UP: { l: string; v: UlcerIn }[] = [
  { l: 'Crop of sore blisters', v: { pain: true, many: true, base: 'shallow', firm: false, nodes: 'tender', days: 6 } },
  { l: 'One hard painless sore', v: { pain: false, many: false, base: 'clean', firm: true, nodes: 'firm', days: 21 } },
  { l: 'Ragged, dirty, bubo', v: { pain: true, many: false, base: 'dirty', firm: false, nodes: 'bubo', days: 5 } },
  { l: 'Sore gone, groin swollen', v: { pain: false, many: false, base: 'shallow', firm: false, nodes: 'bubo', days: 18 } },
  { l: 'Beefy, bleeds, painless', v: { pain: false, many: false, base: 'beefy', firm: false, nodes: 'none', days: 60 } },
];
const BASEC = { clean: 'hsl(8 45% 62%)', dirty: 'hsl(52 45% 58%)', beefy: 'hsl(355 78% 42%)', shallow: 'hsl(2 62% 62%)' };
function UlcerArt({ u }: { u: UlcerIn }) {
  const spots: [number, number, number][] = u.many ? [[70, 62, 13], [96, 54, 10], [88, 82, 12], [112, 78, 9], [62, 88, 8], [104, 102, 8]] : [[88, 78, u.base === 'beefy' ? 38 : u.base === 'shallow' ? 14 : 27]];
  const depth = u.base === 'shallow' ? 8 : u.base === 'dirty' ? 30 : u.base === 'beefy' ? 14 : 18;
  const w = u.many ? 16 : u.base === 'beefy' ? 46 : 30;
  const crater = (cx: number, hw: number) => {
    const rim = u.firm ? 9 : 2;
    return `M${cx - hw - 16} 60 Q${cx - hw - 6} ${60 - rim} ${cx - hw} ${58 - rim / 2} ${u.base === 'dirty' ? `L${cx - hw - 5} ${60 + depth * 0.7}` : ''} Q${cx} ${62 + depth * 1.5} ${cx + hw} ${58 - rim / 2} Q${cx + hw + 6} ${60 - rim} ${cx + hw + 16} 60`;
  };
  const xs = u.many ? [232, 274, 316] : [274];
  const nodeR = u.nodes === 'none' ? 0 : u.nodes === 'firm' ? 7 : u.nodes === 'tender' ? 9 : 17;
  return (
    <svg viewBox="0 0 360 186" className="h-auto w-full" role="img" aria-label="Schematic lesion from above and in section">
      <title>Schematic lesion from above and in section</title>
      <rect x={8} y={14} width={160} height={128} rx={14} fill="hsl(18 42% 78%)" />
      {spots.map(([x, y, r], k) => (
        <g key={k}>
          <polygon transform={`translate(${x} ${y})`} points={blob(k + 3, r + 6, u.base === 'dirty' ? 13 : 24, u.base === 'dirty' ? 0.24 : 0.04)} fill="hsl(4 58% 66%)" fillOpacity={0.7} />
          <polygon transform={`translate(${x} ${y})`} points={blob(k + 9, r, u.base === 'dirty' ? 12 : 24, u.base === 'dirty' ? 0.24 : 0.04)} fill={BASEC[u.base]} stroke={u.firm ? 'hsl(15 38% 45%)' : 'hsl(2 45% 48%)'} strokeWidth={u.firm ? 5 : 1.4} />
          {u.base === 'dirty' && <polygon transform={`translate(${x} ${y})`} points={blob(k + 20, r * 0.55, 9, 0.3)} fill="hsl(58 50% 74%)" />}
          {u.base === 'beefy' && [0, 1, 2, 3, 4, 5, 6].map((j) => <circle key={j} cx={x + 21 * Math.cos(j * 0.9)} cy={y + 21 * Math.sin(j * 0.9)} r={7} fill="hsl(355 74% 52%)" />)}
        </g>
      ))}
      <text x={88} y={158} textAnchor="middle" fontSize={11} fill="currentColor">from above</text>
      <path d={`M192 60 H${xs[0] - w - 16} ${xs.map((c, i) => `${crater(c, u.many ? 9 : w)}${i < xs.length - 1 ? '' : ''}`.replace(/^M\S+ \S+/, '')).join(' ')} H354 V112 H192 Z`} fill="hsl(18 42% 78%)" stroke="hsl(15 35% 45%)" strokeWidth={1.5} />
      {u.firm && <path d={`M${274 - w - 12} 74 Q274 ${100 + depth} ${274 + w + 12} 74`} fill="none" stroke="hsl(15 40% 45%)" strokeWidth={7} strokeOpacity={0.45} />}
      <text x={273} y={128} textAnchor="middle" fontSize={11} fill="currentColor">in section{u.firm ? ', firm rim' : ', soft rim'}</text>
      {nodeR > 0 && <g><ellipse cx={226} cy={156} rx={nodeR + 3} ry={nodeR * 0.8} fill={u.nodes === 'bubo' ? 'hsl(350 60% 58%)' : 'hsl(265 35% 62%)'} />{u.nodes === 'bubo' && <ellipse cx={226} cy={156} rx={8} ry={6} fill="hsl(55 60% 74%)" />}</g>}
      <text x={nodeR > 0 ? 252 : 214} y={160} fontSize={11} fill="currentColor">{u.nodes === 'none' ? 'groin nodes: none' : u.nodes === 'firm' ? 'nodes: rubbery, painless' : u.nodes === 'tender' ? 'nodes: tender' : 'bubo: may drain'}</text>
    </svg>
  );
}
function UlcerIdTool() {
  const [u, setU] = useState(UP[0].v);
  const rows = rankUlcer(u);
  const top = ULCERS[rows[0].id as UlcerId];
  const set = <K extends keyof UlcerIn>(k: K, v: UlcerIn[K]) => setU({ ...u, [k]: v });
  return (
    <Frame id="ulcer-id" title="Genital ulcer identifier" sub="Describe the lesion. The drawing, the ranking and the plan follow." src={['gi-ulcer20', 'gi-ulcer12', 'gi-cdcchancroid', 'gi-cdclgv', 'gi-cdcdono']}>
      <Presets items={UP} onPick={setU} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <UlcerArt u={u} />
          <div className="grid grid-cols-2 gap-2"><Toggle label="Painful" on={u.pain} onChange={(v) => set('pain', v)} /><Toggle label="Several lesions" on={u.many} onChange={(v) => set('many', v)} /></div>
          <Segmented label="Base" value={u.base} options={[{ v: 'shallow', l: 'Shallow' }, { v: 'clean', l: 'Clean' }, { v: 'dirty', l: 'Purulent' }, { v: 'beefy', l: 'Beefy red' }]} onChange={(v) => set('base', v)} />
          <Toggle label="Firm, indurated edge" on={u.firm} onChange={(v) => set('firm', v)} />
          <Segmented label="Groin nodes" value={u.nodes} options={[{ v: 'none', l: 'None' }, { v: 'firm', l: 'Rubbery' }, { v: 'tender', l: 'Tender' }, { v: 'bubo', l: 'Bubo' }]} onChange={(v) => set('nodes', v)} />
          <Slider label="Days since the last new exposure" value={u.days} min={1} max={90} unit=" d" onChange={(v) => set('days', v)} />
        </div>
        <div className="min-w-0 space-y-3">
          <Ranked rows={rows.slice(0, 3).map((r) => ({ id: r.id, name: ULCERS[r.id].name, p: r.p, why: r.why }))} />
          <div className="rounded-xl border p-3"><Row k="Agent">{top.bug}</Row><Row k="Test">{top.test}</Row><Row k="Drug">{top.rx}</Row><Row k="Partner">{top.partner}</Row><Row k="Source"><Cite ids={top.src} /></Row></div>
          <Verdict tone="warn" title="On every genital ulcer, whatever the ranking">HSV PCR from the base, RPR and treponemal test, HIV test. Look alone is often wrong. If syphilis is likely, or return is doubtful, treat today. The percentages are teaching weights.</Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. syphilis-serology ───────────── */
const SP: { l: string; v: SyphIn }[] = [
  { l: 'Discordant screen', v: { algo: 'rev', trep: true, rpr: 0, tppa: true, clin: 'none', treated: false, recent: false, preg: false, pcn: false } },
  { l: 'Fresh chancre, RPR negative', v: { algo: 'trad', trep: false, rpr: 0, tppa: false, clin: 'chancre', treated: false, recent: true, preg: false, pcn: false } },
  { l: 'Rash, prozone', v: { algo: 'rev', trep: true, rpr: 0, tppa: true, clin: 'secondary', treated: false, recent: true, preg: false, pcn: false } },
  { l: 'Pregnant, false-positive RPR', v: { algo: 'trad', trep: false, rpr: 2, tppa: false, clin: 'none', treated: false, recent: false, preg: true, pcn: false } },
  { l: 'Pregnant, late latent, allergic', v: { algo: 'rev', trep: true, rpr: 16, tppa: true, clin: 'none', treated: false, recent: false, preg: true, pcn: true } },
];
function SyphilisSerology() {
  const [i, setI] = useState(SP[0].v);
  const [kind, setKind] = useState<'good' | 'serofast' | 'reinfect'>('good');
  const [st, setSt] = useState(7);
  const [now, setNow] = useState(5);
  const o = readSyphilis(i);
  const set = <K extends keyof SyphIn>(k: K, v: SyphIn[K]) => setI({ ...i, [k]: v });
  const startT = TITERS[st], nowT = TITERS[now];
  const d = nowT > 0 ? dilutions(startT, nowT) : -(st);
  const curve = titerCurve(startT, kind);
  const runTrep = i.algo === 'rev' || i.rpr > 0;
  const runRpr = i.algo === 'trad' || i.trep;
  return (
    <Frame id="syphilis-serology" title="Syphilis serology reader" sub="Run either algorithm, get the stage, the dose and the follow-up, then watch the titer" src={['gi-cdcsyph', 'gi-syphlab24', 'gi-cdcps', 'gi-cdclatent']}>
      <Presets items={SP} onPick={setI} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Laboratory algorithm" value={i.algo} options={[{ v: 'trad', l: 'Traditional: RPR first' }, { v: 'rev', l: 'Reverse: treponemal first' }]} onChange={(v) => set('algo', v)} />
          {runRpr && <Slider label={`RPR: ${titerName(i.rpr)}`} value={Math.max(0, TITERS.indexOf(i.rpr))} min={0} max={9} onChange={(v) => set('rpr', TITERS[v])} hint="Step 0 is nonreactive; each step doubles the dilution" />}
          {runTrep && <Toggle label={i.algo === 'rev' ? 'Treponemal immunoassay reactive' : 'Treponemal test reactive'} on={i.trep} onChange={(v) => set('trep', v)} />}
          {o.needTppa && <Toggle label="Tie-breaker: TP-PA reactive" on={i.tppa} onChange={(v) => set('tppa', v)} />}
          <Segmented<Clin> label="On examination" value={i.clin} options={[{ v: 'none', l: 'No signs' }, { v: 'chancre', l: 'Chancre' }, { v: 'secondary', l: 'Rash' }, { v: 'neuro', l: 'Neuro, eye, ear' }]} onChange={(v) => set('clin', v)} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Adequately treated before" on={i.treated} onChange={(v) => set('treated', v)} />
            <Toggle label="Exposure or signs within 1 year" on={i.recent} onChange={(v) => set('recent', v)} />
            <Toggle label="Pregnant" on={i.preg} onChange={(v) => set('preg', v)} />
            <Toggle label="Penicillin allergy" on={i.pcn} onChange={(v) => set('pcn', v)} />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <ol className="space-y-1">
            {o.path.map((x, k) => <li key={x} className="flex items-center gap-2 text-sm"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold">{k + 1}</span>{x}</li>)}
          </ol>
          <Verdict tone={o.tone} title={o.stage}>{o.why}</Verdict>
          <div className="rounded-xl border p-3"><Row k="Treatment">{o.rx}</Row><Row k="Follow-up">{o.follow}</Row>{i.preg && o.treat && <Row k="Baby">Treatment more than 4 weeks before birth, the right dose and the right drug decide how the newborn is evaluated: Syphilis, HIV, hepatitis and herpes.</Row>}</div>
        </div>
      </div>
      <div className="mt-5 grid gap-4 border-t pt-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Segmented label="Titer after treatment" value={kind} options={[{ v: 'good', l: 'Good response' }, { v: 'serofast', l: 'Slow or serofast' }, { v: 'reinfect', l: 'Reinfected' }]} onChange={setKind} />
          <Plot x={[0, 24]} y={[0, 9]} xTicks={[0, 6, 12, 18, 24]} xLabel="months after treatment" yLabel="RPR" title={`RPR over 24 months, start ${titerName(startT)}`}>
            {(sx, sy) => <g>
              {TITERS.map((v, k) => <g key={v} className="text-muted-foreground"><line x1={sx(0)} x2={sx(24)} y1={sy(k)} y2={sy(k)} stroke="currentColor" strokeOpacity={0.12} /><text x={sx(0) - 4} y={sy(k) + 3} fontSize={9} textAnchor="end" fill="currentColor">{v === 0 ? 'neg' : `1:${v}`}</text></g>)}
              <rect x={sx(0)} width={sx(24) - sx(0)} y={sy(Math.max(0, st - 2))} height={Math.max(0, sy(0) - sy(Math.max(0, st - 2)))} fill={GREEN} fillOpacity={0.12} />
              <line x1={sx(12)} x2={sx(12)} y1={sy(9)} y2={sy(0)} stroke={AMBER} strokeDasharray="4 3" />
              <path d={pathOf(curve, sx, sy)} fill="none" stroke={kind === 'good' ? GREEN : kind === 'serofast' ? AMBER : RED} strokeWidth={2.6} />
              {curve.filter(([m]) => m % 6 === 0).map(([m, y]) => <circle key={m} cx={sx(m)} cy={sy(y)} r={3.6} fill="hsl(var(--foreground))" />)}
            </g>}
          </Plot>
          <p className="text-xs text-muted-foreground">Green zone: at least a fourfold fall. Dashed line: 12 months, the usual limit in early syphilis. 10 to 20% of treated patients miss it. The curve is a teaching model.</p>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label={`Titer at treatment: ${titerName(startT)}`} value={st} min={1} max={9} onChange={setSt} />
          <Slider label={`Titer now: ${titerName(nowT)}`} value={now} min={0} max={9} onChange={setNow} />
          <Verdict tone={d <= -2 || nowT === 0 ? 'ok' : d >= 2 ? 'stop' : 'warn'} title={`${titerName(startT)} to ${titerName(nowT)}: ${nowT === 0 ? 'turned nonreactive' : d === 0 ? 'no change' : `${Math.abs(d)} dilution${Math.abs(d) === 1 ? '' : 's'} ${d < 0 ? 'down' : 'up'} (${2 ** Math.abs(d)}-fold)`}`}>
            {d <= -2 || nowT === 0 ? 'A real fall. Go on with the scheduled titers.' : d >= 2 ? 'If it holds for more than 2 weeks: reinfection or treatment failure. Test for HIV, look for neurologic signs, retreat.' : 'One dilution either way is laboratory noise. Two are needed, on the same test, ideally in the same laboratory.'}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. sti-rx ───────────── */
const RP: { l: string; v: RxIn }[] = [
  { l: 'Throat gonorrhea, 82 kg', v: { org: 'gc', kg: 82, preg: false, allergy: false, throat: true, ctOut: false } },
  { l: 'Gonorrhea, 156 kg', v: { org: 'gc', kg: 156, preg: false, allergy: false, throat: false, ctOut: true } },
  { l: 'Chlamydia, pregnant', v: { org: 'ct', kg: 70, preg: true, allergy: false, throat: false, ctOut: false } },
  { l: 'Persistent cervicitis', v: { org: 'mgen', kg: 65, preg: false, allergy: false, throat: false, ctOut: true } },
];
function StiRx() {
  const [i, setI] = useState(RP[0].v);
  const o = stiRx(i);
  const set = <K extends keyof RxIn>(k: K, v: RxIn[K]) => setI({ ...i, [k]: v });
  return (
    <Frame id="sti-rx" title="STI treatment desk" sub="Organism, weight, pregnancy, allergy, site: dose, test of cure, retest, partner" src={['gi-cdcgc', 'gi-cdcct', 'gi-cdcmgen', 'gi-cdctrich', 'gi-cdchsv', 'gi-cdcwarts']}>
      <Presets items={RP} onPick={setI} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented<Org> label="Organism" value={i.org} options={[{ v: 'gc', l: 'Gonorrhea' }, { v: 'ct', l: 'Chlamydia' }, { v: 'mgen', l: 'M. genitalium' }, { v: 'tv', l: 'Trichomonas' }, { v: 'hsv', l: 'Herpes' }, { v: 'warts', l: 'Warts' }]} onChange={(v) => set('org', v)} />
          <Toggle label="Pregnant" on={i.preg} onChange={(v) => set('preg', v)} />
          {(i.org === 'gc' || i.org === 'ct') && <Toggle label="Severe beta-lactam allergy" on={i.allergy} onChange={(v) => set('allergy', v)} />}
          {i.org === 'gc' && <>
            <Slider label="Weight" value={i.kg} min={40} max={200} unit=" kg" onChange={(v) => set('kg', v)} hint="The dose doubles at 150 kg" accent={i.kg >= 150 ? RED : undefined} />
            <Toggle label="Throat infected" on={i.throat} onChange={(v) => set('throat', v)} />
            <Toggle label="Chlamydia excluded by NAAT" on={i.ctOut} onChange={(v) => set('ctOut', v)} />
          </>}
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border-2 border-primary/40 bg-primary/5 p-3" aria-live="polite">
            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Prescribe</div>
            <ul className="mt-1 space-y-1 text-sm font-medium">{o.drug.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <div className="rounded-xl border p-3"><Row k="Test of cure">{o.toc}</Row><Row k="Retest">{o.retest}</Row><Row k="Partner">{o.partner}</Row></div>
          <ul className="space-y-1 text-sm text-muted-foreground">{o.notes.map((x) => <li key={x}>{x}</li>)}</ul>
          <Verdict tone="info" title="With any STI">Test for HIV, syphilis, chlamydia and gonorrhea. No sex until 7 days after both partners are treated. Offer HPV and hepatitis B vaccines, and HIV PrEP.</Verdict>
          <Cite ids={o.src} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. pelvic-pain-engine ───────────── */
const P0: PainIn = { age: 22, hcg: false, onset: 'sudden', side: 'right', vomit: true, fever: false, cmt: false, discharge: false, rlq: false, hematuria: false, shock: false, mid: false, sex: true, scan: 'none' };
const PP: { l: string; v: PainIn }[] = [
  { l: 'Age 13, sudden, vomiting', v: { ...P0, age: 13, sex: false } },
  { l: 'Positive hCG, collapsed', v: { ...P0, age: 29, hcg: true, side: 'left', vomit: false, shock: true, scan: 'fluid' } },
  { l: 'Four days, discharge', v: { ...P0, age: 21, onset: 'gradual', side: 'both', vomit: false, fever: true, cmt: true, discharge: true } },
  { l: 'After sex, cycle day 22', v: { ...P0, age: 25, side: 'left', vomit: false, mid: true, scan: 'fluid' } },
  { l: 'Right side, building up', v: { ...P0, age: 17, onset: 'gradual', fever: true, rlq: true } },
];
const HOT: Record<PainId, string[]> = { ectopic: ['tube'], torsion: ['ovary'], pid: ['uterus', 'tube', 'ovary', 'cervix'], toa: ['tube', 'ovary'], rupture: ['ovary', 'fluid'], appy: ['appendix'], stone: ['ureter'], uti: ['bladder'], other: ['bowel'] };
function PelvisMap({ top, side, fluid }: { top: PainId; side: PainIn['side']; fluid: boolean }) {
  const hot = HOT[top];
  const c = (k: string, base: string, s?: 'left' | 'right') => (hot.includes(k) && (!s || side === 'both' || side === s) ? RED : base);
  const o = (k: string, s?: 'left' | 'right') => (hot.includes(k) && (!s || side === 'both' || side === s) ? 0.9 : 0.4);
  const FLESH = 'hsl(12 45% 62%)', OV = 'hsl(42 45% 66%)';
  /* viewer faces the patient: her right side is on the left of the picture */
  const half = (s: 'left' | 'right', m: number) => (
    <g key={s} transform={m < 0 ? 'translate(360 0) scale(-1 1)' : undefined}>
      <path d="M36 14 C44 70 84 108 128 172 C138 188 150 196 160 200" fill="none" stroke={c('ureter', 'hsl(45 50% 58%)', s)} strokeOpacity={o('ureter', s)} strokeWidth={4} />
      <path d="M154 92 C128 74 96 72 82 92 C78 100 84 108 92 106" fill="none" stroke={c('tube', FLESH, s)} strokeOpacity={o('tube', s)} strokeWidth={9} strokeLinecap="round" />
      <ellipse cx={104} cy={118} rx={17} ry={11} fill={c('ovary', OV, s)} fillOpacity={o('ovary', s) + 0.1} stroke="currentColor" strokeOpacity={0.4} />
      <path d="M120 116 L150 108" stroke={FLESH} strokeOpacity={0.6} strokeWidth={3} />
    </g>
  );
  return (
    <svg viewBox="0 0 360 236" className="h-auto w-full" role="img" aria-label={`Pelvic organs from the front, suspected source: ${PAIN_NAMES[top]}`}>
      <title>{`Pelvic organs from the front, suspected source: ${PAIN_NAMES[top]}`}</title>
      <path d="M14 20 C10 110 60 196 134 226 H226 C300 196 350 110 346 20" fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.25} />
      <path d="M20 30 C26 60 28 82 44 98" fill="none" stroke={c('bowel', 'hsl(20 35% 60%)')} strokeOpacity={o('bowel')} strokeWidth={24} strokeLinecap="round" />
      <path d="M50 102 C62 112 58 128 48 134" fill="none" stroke={c('appendix', 'hsl(20 40% 52%)')} strokeOpacity={hot.includes('appendix') ? 1 : 0.6} strokeWidth={8} strokeLinecap="round" />
      <path d="M338 30 C332 80 318 130 262 150 C230 158 214 150 206 146" fill="none" stroke={c('bowel', 'hsl(20 35% 60%)')} strokeOpacity={o('bowel') * 0.7} strokeWidth={18} strokeLinecap="round" />
      {half('right', 1)}{half('left', -1)}
      {(fluid || hot.includes('fluid')) && <path d="M108 150 Q180 176 252 150 Q240 196 180 200 Q120 196 108 150 Z" fill="hsl(355 65% 48% / .35)" />}
      <path d="M146 82 Q180 62 214 82 Q214 122 194 146 L194 168 H166 L166 146 Q146 122 146 82 Z" fill={c('uterus', FLESH)} fillOpacity={o('uterus') + 0.15} stroke="currentColor" strokeOpacity={0.4} />
      <path d="M170 90 Q180 86 190 90 L181 140 Z" fill="hsl(var(--background))" fillOpacity={0.6} />
      <rect x={164} y={158} width={32} height={18} rx={6} fill={c('cervix', FLESH)} fillOpacity={o('cervix') + 0.1} />
      <ellipse cx={180} cy={208} rx={34} ry={16} fill={c('bladder', 'hsl(205 45% 65%)')} fillOpacity={o('bladder')} stroke="currentColor" strokeOpacity={0.3} />
      <g fontSize={10} fill="currentColor"><text x={8} y={232}>her right</text><text x={352} y={232} textAnchor="end">her left</text><text x={26} y={150}>appendix</text><text x={180} y={58} textAnchor="middle">uterus</text><text x={296} y={120}>ovary</text><text x={180} y={212} textAnchor="middle">bladder</text></g>
    </svg>
  );
}
function PelvicPainEngine() {
  const [i, setI] = useState<PainIn>(PP[0].v);
  const set = <K extends keyof PainIn>(k: K, v: PainIn[K]) => setI({ ...i, [k]: v });
  const rows = rankPain(i);
  const plan = painPlan(i);
  const pre = i.age < 10;
  return (
    <Frame id="pelvic-pain-engine" title="Acute pelvic pain engine" sub="Add findings one at a time and watch the ranking move. The first question is always the pregnancy test." src={['gi-pain23', 'gi-cdcpid', 'gi-acog783', 'gi-clc21']}>
      <Presets items={PP} onPick={setI} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={i.age} min={4} max={80} unit=" y" onChange={(v) => setI({ ...i, age: v, ...(v < 10 || v > 55 ? { hcg: false, mid: false, scan: i.scan === 'iup' ? 'none' : i.scan } : {}), ...(v < 10 ? { sex: false } : {}) })} />
          {i.age >= 10 && i.age <= 55 && <Segmented label="hCG" value={i.hcg ? 'pos' : 'neg'} options={[{ v: 'neg', l: 'Negative' }, { v: 'pos', l: 'Positive' }]} onChange={(v) => setI({ ...i, hcg: v === 'pos', sex: v === 'pos' ? true : i.sex, scan: v === 'neg' && i.scan === 'iup' ? 'none' : i.scan })} />}
          <Segmented label="Onset" value={i.onset} options={[{ v: 'sudden', l: 'Sudden' }, { v: 'waves', l: 'Comes in waves' }, { v: 'gradual', l: 'Over hours or days' }]} onChange={(v) => set('onset', v)} />
          <Segmented label="Side" value={i.side} options={[{ v: 'right', l: 'Right' }, { v: 'left', l: 'Left' }, { v: 'both', l: 'Both or middle' }]} onChange={(v) => set('side', v)} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Vomiting" on={i.vomit} onChange={(v) => set('vomit', v)} />
            <Toggle label="Fever" on={i.fever} onChange={(v) => set('fever', v)} />
            {!pre && <Toggle label="Sexually active" on={i.sex} onChange={(v) => setI({ ...i, sex: v, ...(v ? {} : { hcg: false, scan: i.scan === 'iup' ? 'none' : i.scan }) })} />}
            {!pre && <Toggle label="Pelvic organ tenderness" on={i.cmt} onChange={(v) => set('cmt', v)} hint="cervix, uterus or adnexa" />}
            <Toggle label="Purulent discharge" on={i.discharge} onChange={(v) => set('discharge', v)} />
            <Toggle label="Right lower guarding" on={i.rlq} onChange={(v) => set('rlq', v)} />
            <Toggle label="Blood in urine" on={i.hematuria} onChange={(v) => set('hematuria', v)} />
            {i.age >= 10 && i.age <= 55 && <Toggle label="Second half of cycle" on={i.mid} onChange={(v) => set('mid', v)} />}
            <Toggle label="Shock" on={i.shock} onChange={(v) => set('shock', v)} hint="fast pulse, low pressure" />
          </div>
          <Segmented label="Ultrasound" value={i.scan} options={[{ v: 'none', l: 'Not done' }, { v: 'normal', l: 'Normal' }, { v: 'bigovary', l: 'Swollen ovary' }, { v: 'complex', l: 'Complex mass' }, { v: 'fluid', l: 'Free fluid' }, ...(i.hcg ? [{ v: 'iup' as const, l: 'Pregnancy in uterus' }] : [])]} onChange={(v) => set('scan', v)} />
        </div>
        <div className="min-w-0 space-y-3">
          <PelvisMap top={rows[0].id} side={i.side} fluid={i.scan === 'fluid'} />
          <Verdict tone={plan.tone} title={plan.title}>{plan.body}</Verdict>
          <Ranked rows={rows.slice(0, 4).map((r) => ({ id: r.id, name: PAIN_NAMES[r.id], p: r.p, why: r.why }))} />
          <p className="text-xs text-muted-foreground">Shares come from teaching weights, not from a validated score. They show which finding moves which diagnosis.{pre ? ' Before puberty also think of constipation, torsion of a normal ovary, and abuse.' : i.age > 55 ? ' After menopause a mass is cancer until excluded.' : ''}</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. torsion-lab ───────────── */
const TP = [{ l: 'Loose half turn', v: { deg: 180, h: 3 } }, { l: 'One turn, 8 hours', v: { deg: 360, h: 8 } }, { l: 'Two turns, 30 hours', v: { deg: 720, h: 30 } }];
function TorsionLab() {
  const [v, setV] = useState(TP[1].v);
  const [fixed, setFixed] = useState(false);
  const [view, setView] = useState<'lap' | 'us'>('lap');
  const s = torsionState(v.deg, v.h);
  const shown = fixed ? torsionState(0, v.h) : s;
  const R = 26 * Math.cbrt(s.swell);
  const dark = Math.min(1, (1 - s.V) * (0.35 + 0.65 * (1 - Math.exp(-v.h / 8))));
  const hue = fixed ? 350 : Math.round(42 - dark * 122), sat = 45 + dark * 5, lig = Math.round((fixed ? 66 - dark * 30 : 68 - dark * 42));
  const ovary = dark < 0.2 ? 'hsl(42 48% 68%)' : `hsl(${(hue + 360) % 360} ${sat}% ${lig}%)`;
  const turns = Math.round((fixed ? 0 : v.deg) / 180);
  const cx = 246, cy = 128;
  const flow = [{ k: 'Lymph out', f: shown.L, c: GREEN }, { k: 'Vein out', f: shown.V, c: BLUE }, { k: 'Artery in', f: shown.A, c: RED }];
  const pts: [number, number][] = Array.from({ length: 37 }, (_, k) => [k * 2, torsionState(v.deg, k * 2).loss * 100]);
  return (
    <Frame id="torsion-lab" title="Torsion lab" sub="Twist the pedicle, let time pass, look by laparoscope or ultrasound, then untwist" src={['gi-huang17', 'gi-glowm', 'gi-necro21', 'gi-byrne26']}>
      <Presets items={TP} onPick={(x) => { setV(x); setFixed(false); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <Segmented value={view} options={[{ v: 'lap', l: 'Laparoscope' }, { v: 'us', l: 'Ultrasound' }]} onChange={setView} />
          {view === 'lap' ? (
            <svg viewBox="0 0 360 250" className="mt-2 h-auto w-full" role="img" aria-label={`Adnexa twisted ${fixed ? 0 : v.deg} degrees`}>
              <title>{`Adnexa twisted ${fixed ? 0 : v.deg} degrees`}</title>
              <path d="M8 60 Q58 44 74 92 Q74 150 34 190 L8 190 Z" fill="hsl(12 45% 62%)" fillOpacity={0.65} stroke="currentColor" strokeOpacity={0.35} />
              <text x={14} y={126} fontSize={11} fill="currentColor">uterus</text>
              <path d="M70 84 C120 44 190 40 236 74" fill="none" stroke="hsl(12 45% 62%)" strokeWidth={11} strokeLinecap="round" strokeOpacity={0.85} />
              <text x={138} y={38} fontSize={11} fill="currentColor">tube</text>
              {[0, 1, 2].map((k) => {
                const off = (k - 1) * 5, col = [BLUE, RED, GREEN][k];
                const amp = turns ? 6 : 0;
                const p = Array.from({ length: 41 }, (_, j) => { const u = j / 40; return `${(80 + u * (cx - R - 80)).toFixed(1)},${(124 + (cy - 124) * u + (turns ? amp * Math.sin(u * Math.PI * turns + (k * 2 * Math.PI) / 3) * Math.sin(Math.PI * u) ** 0.4 : off)).toFixed(1)}`; });
                return <path key={k} d={`M${p.join(' L')}`} fill="none" stroke={col} strokeWidth={k === 0 ? 4.4 : 3} strokeOpacity={0.35 + 0.6 * [shown.V, shown.A, shown.L][k]} />;
              })}
              <path d={`M${cx + R * 1.2} ${cy - 4} Q340 ${cy - 10} 356 ${cy - 54}`} fill="none" stroke="hsl(12 45% 62%)" strokeOpacity={0.7} strokeWidth={6} strokeLinecap="round" />
              <text x={356} y={62} textAnchor="end" fontSize={11} fill="currentColor">to pelvic wall</text>
              <text x={92} y={150} fontSize={11} fill="currentColor">pedicle{turns ? `: ${(v.deg / 360).toFixed(1)} turns` : ''}</text>
              <ellipse cx={cx} cy={cy} rx={R * 1.25} ry={R} fill={ovary} stroke="currentColor" strokeOpacity={0.5} />
              {[0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={cx + R * 0.95 * Math.cos(k * 1.05)} cy={cy + R * 0.74 * Math.sin(k * 1.05)} r={4.5} fill="hsl(200 40% 80%)" fillOpacity={0.55} />)}
              <text x={cx} y={234} textAnchor="middle" fontSize={11} fill="currentColor">ovary about {s.volume} mL{fixed ? ', swelling takes days to go' : ''}</text>
            </svg>
          ) : (
            <svg viewBox="0 0 360 250" className="mt-2 h-auto w-full" role="img" aria-label="Schematic ultrasound of the adnexa">
              <title>Schematic ultrasound of the adnexa</title>
              <rect x={0} y={0} width={360} height={250} rx={12} fill="hsl(220 10% 8%)" />
              <path d="M180 0 L350 210 Q180 268 10 210 Z" fill="hsl(220 8% 17%)" />
              <ellipse cx={210} cy={140} rx={R * 1.35} ry={R * 1.05} fill={`hsl(220 5% ${Math.round(42 + 18 * Math.min(1, (s.swell - 1) / 4))}%)`} stroke="hsl(0 0% 70%)" />
              {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const rim = s.swell > 2 ? 0.96 : 0.55 + (k % 3) * 0.16; return <circle key={k} cx={210 + R * 1.2 * rim * Math.cos(k * 0.785)} cy={140 + R * 0.92 * rim * Math.sin(k * 0.785)} r={5} fill="hsl(0 0% 7%)" stroke="hsl(0 0% 78%)" strokeWidth={0.8} />; })}
              {!fixed && s.whirl ? [0, 1, 2].slice(0, Math.max(1, Math.min(3, Math.round(s.turns * 1.5)))).map((k) => <path key={k} d={`M${104 - 8 - k * 7} 128 a${8 + k * 7} ${7 + k * 6} 0 1 1 ${8 + k * 7} ${7 + k * 6}`} fill="none" stroke={k % 2 ? BLUE : RED} strokeOpacity={0.4 + 0.6 * Math.max(shown.V, shown.A)} strokeWidth={3} />) : <path d="M70 128 H150" stroke="hsl(0 0% 60%)" strokeWidth={5} />}
              {shown.A > 0.3 && [0, 1, 2].map((k) => <circle key={k} cx={196 + k * 14} cy={134 + (k % 2) * 12} r={3.4} fill={RED} fillOpacity={shown.A} />)}
              {shown.V > 0.3 && [0, 1, 2].map((k) => <circle key={k} cx={200 + k * 13} cy={152 - (k % 2) * 6} r={3.4} fill={BLUE} fillOpacity={shown.V} />)}
              <g fontSize={11} fill="hsl(0 0% 88%)"><text x={104} y={98} textAnchor="middle">{!fixed && s.whirl ? 'whirlpool' : 'pedicle'}</text><text x={200} y={222} textAnchor="middle">{s.swell > 2 ? 'swollen stroma, follicles at the rim' : 'ovary'}</text><text x={180} y={240} textAnchor="middle">flow: artery {shown.A > 0.3 ? 'seen' : 'lost'}, vein {shown.V > 0.3 ? 'seen' : 'lost'}</text></g>
            </svg>
          )}
          <div className="mt-2 flex justify-center">{fixed ? <Button variant="outline" onClick={() => setFixed(false)}><RotateCcw className="h-4 w-4" /> Twist again</Button> : <Button onClick={() => setFixed(true)}>Untwist the pedicle</Button>}</div>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Twist" value={v.deg} min={0} max={1080} step={30} unit="°" onChange={(x) => { setV({ ...v, deg: x }); setFixed(false); }} />
          <Slider label="Hours since the pain began" value={v.h} min={0} max={72} unit=" h" onChange={(x) => { setV({ ...v, h: x }); setFixed(false); }} />
          <div className="space-y-1.5" aria-live="polite">
            {flow.map((f) => <div key={f.k} className="grid grid-cols-[5.5rem_minmax(0,1fr)_3rem] items-center gap-2 text-sm"><span>{f.k}</span><span className="h-2.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full transition-all" style={{ width: `${f.f * 100}%`, background: f.c }} /></span><span className="text-right tabular-nums">{Math.round(f.f * 100)}%</span></div>)}
          </div>
          {fixed ? <Verdict tone="ok" title="Untwisted: leave the ovary in">Color can stay dark for hours. Of 31 ovaries judged necrotic by eye, 5 (16%) were. In 250 children&apos;s ovaries 94% were kept and 86% of those scanned later were viable. Scan again within 3 months.</Verdict>
            : <Verdict tone={v.deg < 90 ? 'ok' : s.A > 0.5 ? 'warn' : 'stop'} title={s.stage}>{v.deg < 90 ? 'All three channels run.' : s.V > 0.55 ? 'She may feel better when it slips back. The next twist may not.' : s.A > 0.5 ? 'Blood is pumped in and cannot leave. Doppler still shows arterial flow: a "normal" Doppler and a torsed ovary at the same time.' : 'Now Doppler loses flow too. That is a late sign, present in about half of proven cases.'}</Verdict>}
          <Plot h={190} x={[0, 72]} y={[0, 100]} xTicks={[0, 12, 24, 48, 72]} yTicks={[0, 25, 50, 75, 100]} xLabel="hours of pain" yLabel="% tissue at risk" title={`Teaching curve of tissue at risk for a twist of ${v.deg} degrees`}>
            {(sx, sy) => <g><rect x={sx(0)} y={sy(100)} width={sx(24) - sx(0)} height={sy(0) - sy(100)} fill={GREEN} fillOpacity={0.1} /><path d={pathOf(pts, sx, sy)} fill="none" stroke={RED} strokeWidth={2.5} /><circle cx={sx(v.h)} cy={sy(s.loss * 100)} r={4.5} fill={RED} /></g>}
          </Plot>
          <p className="text-xs text-muted-foreground">Green: first 24 hours, when one series of 42 patients found no necrosis on histology. The curve and the flow bars are a teaching model; in real series delay did not reliably predict loss, so late cases are untwisted too.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. pid-regimen ───────────── */
const D0: PidIn = { pain: true, other: false, cmt: true, uterine: false, adnexal: true, support: 1, surg: false, toa: false, preg: false, severe: false, oral: false, failed: false, allergy: false, iud: false, kg: 68, gc: false };
const DP: { l: string; v: PidIn }[] = [
  { l: 'Mild, one sign', v: { ...D0, adnexal: false } }, { l: 'IUD in place', v: { ...D0, iud: true } }, { l: 'Abscess', v: { ...D0, toa: true, severe: true, support: 4 } }, { l: 'No better at 72 h', v: { ...D0, failed: true, support: 3 } },
];
function PidRegimen() {
  const [i, setI] = useState(D0);
  const o = pidPlan(i);
  const set = <K extends keyof PidIn>(k: K, v: PidIn[K]) => setI({ ...i, [k]: v });
  return (
    <Frame id="pid-regimen" title="PID: criteria, setting, regimen" sub="One sign is enough to treat. Six reasons put her in a bed." src={['gi-cdcpid', 'gi-ace21', 'gi-peach02', 'gi-toa19']}>
      <Presets items={DP} onPick={setI} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <div className="text-sm font-semibold">1. Does she meet the criteria?</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Toggle label="At risk, pelvic pain" on={i.pain} onChange={(v) => set('pain', v)} /><Toggle label="Another cause found" on={i.other} onChange={(v) => set('other', v)} />
            <Toggle label="Cervical motion tenderness" on={i.cmt} onChange={(v) => set('cmt', v)} /><Toggle label="Uterine tenderness" on={i.uterine} onChange={(v) => set('uterine', v)} />
            <Toggle label="Adnexal tenderness" on={i.adnexal} onChange={(v) => set('adnexal', v)} />
          </div>
          <Slider label="Supporting findings" value={i.support} min={0} max={6} onChange={(v) => set('support', v)} hint="Temperature above 38.3 °C, mucopus or friable cervix, white cells on wet mount, ESR, CRP, proven gonorrhea or chlamydia" />
          <div className="text-sm font-semibold">2. Any reason for admission?</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Toggle label="Appendicitis not excluded" on={i.surg} onChange={(v) => set('surg', v)} /><Toggle label="Tubo-ovarian abscess" on={i.toa} onChange={(v) => set('toa', v)} /><Toggle label="Pregnant" on={i.preg} onChange={(v) => set('preg', v)} />
            <Toggle label="Severe, vomiting, over 38.5 °C" on={i.severe} onChange={(v) => set('severe', v)} /><Toggle label="Cannot take oral drugs" on={i.oral} onChange={(v) => set('oral', v)} /><Toggle label="Failed oral treatment" on={i.failed} onChange={(v) => set('failed', v)} />
          </div>
          <div className="text-sm font-semibold">3. Modifiers</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><Toggle label="Cephalosporin allergy" on={i.allergy} onChange={(v) => set('allergy', v)} /><Toggle label="IUD in place" on={i.iud} onChange={(v) => set('iud', v)} /><Toggle label="Gonorrhea proven" on={i.gc} onChange={(v) => set('gc', v)} /></div>
          <Slider label="Weight" value={i.kg} min={40} max={200} unit=" kg" onChange={(v) => set('kg', v)} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={o.meets ? 'stop' : 'info'} title={o.meets ? `Treat now: ${o.signs} of 3 signs, one is enough` : i.other ? 'Treat the other cause' : !i.pain ? 'No pelvic pain in an at-risk patient' : 'No sign on examination: not PID by the criteria'}>
            {o.meets ? i.support === 0 ? 'No supporting finding. If the cervix looks normal and the wet mount has no white cells, PID is unlikely: think again, but treat if nothing else explains it.' : `${i.support} supporting finding${i.support === 1 ? '' : 's'} make it more specific.` : 'Pregnancy test, ultrasound, then look again.'}
          </Verdict>
          {o.meets && (
            <>
              <Verdict tone={o.inpt ? 'warn' : 'ok'} title={o.inpt ? 'Admit' : 'Treat at home'}>{o.inpt ? `Because of ${o.admit.join('; ')}.` : 'PEACH, 831 women: pregnancy 42.0% after outpatient and 41.7% after inpatient treatment.'}</Verdict>
              <div className="rounded-xl border-2 border-primary/40 bg-primary/5 p-3" aria-live="polite"><div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Regimen</div><ul className="mt-1 space-y-1 text-sm font-medium">{o.drugs.map((x) => <li key={x}>{x}</li>)}</ul></div>
              <div className="rounded-xl border p-3">
                <Row k="By 72 hours">{o.inpt ? 'Less pain and no fever. If not: scan again, drain or operate.' : 'See her. If no better: check the diagnosis, scan, admit for IV drugs.'}</Row>
                {i.toa && <Row k="Abscess">At least 24 hours in hospital. 5.5 to 6 cm or more: plan image-guided drainage. Rupture: operate now.</Row>}
                {i.iud && <Row k="IUD">Leave it in. Reconsider only if she is no better at 48 to 72 hours.</Row>}
                <Row k="Tests">Pregnancy, gonorrhea, chlamydia, HIV, syphilis; consider M. genitalium (moxifloxacin 14 days if found).</Row>
                <Row k="Partners">Contacts from the 60 days before onset: treat for gonorrhea and chlamydia. Retest her at 3 months if either was found.</Row>
              </div>
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}


export const TOOLS_GI: Record<string, () => ReactElement> = {
  'wetmount': () => <WetMount />,
  'amsel-nugent': () => <AmselNugent />,
  'vulva-sorter': () => <VulvaSorter />,
  'ulcer-id': () => <UlcerIdTool />,
  'syphilis-serology': () => <SyphilisSerology />,
  'sti-rx': () => <StiRx />,
  'pelvic-pain-engine': () => <PelvicPainEngine />,
  'torsion-lab': () => <TorsionLab />,
  'pid-regimen': () => <PidRegimen />,
};
