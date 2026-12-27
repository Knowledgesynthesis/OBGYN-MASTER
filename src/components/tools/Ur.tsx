/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { rangeFill } from '@/lib/range';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CAPACITY, COMPS, NEVER, OPS, SIGNS,
  assaultPlan, bladderDx, caprini, cefazolinDoses, cefazolinG, clamp, fluidCall, ladder, makeDiary, planVisit, popqRead, rankPain, rankPostop, readDiary, sign, simBladder, tidyPopq,
  type AssaultIn, type BladderDx, type BladderIn, type CapIn, type LadderIn, type Medium, type Op, type PainFlag, type PopQ, type Profile, type Sign, type Site, type WellIn,
} from '@/lib/clinical/ur';

const RED = 'hsl(350 72% 50%)';
const BLUE = 'hsl(215 75% 55%)';
const GOLD = 'hsl(40 85% 50%)';
const GREEN = 'hsl(155 60% 42%)';
const TISSUE = 'hsl(350 50% 66%)';
const BONE = 'hsl(42 35% 76%)';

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
function Line({ mark, tone, title, children }: { mark: string; tone: string; title: string; children: ReactNode }) {
  return (
    <li className="rounded-xl border p-2.5 text-sm" style={{ borderLeft: `4px solid ${tone}` }}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-2"><span className="min-w-0 font-semibold">{title}</span><span className="text-xs font-semibold" style={{ color: tone }}>{mark}</span></div>
      <div className="mt-0.5 text-muted-foreground">{children}</div>
    </li>
  );
}

/* ───────────── 1. popq-lab ───────────── */

const PX = 12;
const HX = 172, HY = 172;
/** cm: distance from the hymen (negative inside). side: cm across, negative toward the pubic bone. */
const at = (cm: number, side: number): [number, number] => [HX - cm * PX * 0.42 + side * PX * 0.907, HY + cm * PX * 0.907 + side * PX * 0.42];
const f1 = (p: [number, number]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
function smooth(pts: [number, number][]) {
  let d = `M${f1(pts[0])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(pts.length - 1, i + 2)];
    d += ` C${f1([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${f1([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6])} ${f1(c)}`;
  }
  return d;
}
const POP_PRESETS: { l: string; v: PopQ }[] = [
  { l: 'Cystocele', v: { Aa: 1, Ba: 3, C: -5, D: -7, Ap: -2, Bp: -2, gh: 4.5, pb: 3, tvl: 9, cervix: true } },
  { l: 'Normal support', v: { Aa: -3, Ba: -3, C: -8, D: -9.5, Ap: -3, Bp: -3, gh: 3, pb: 3, tvl: 10, cervix: true } },
  { l: 'Rectocele', v: { Aa: -2.5, Ba: -2.5, C: -7, D: -8.5, Ap: 0, Bp: 1, gh: 4, pb: 2, tvl: 9, cervix: true } },
  { l: 'Uterus outside', v: { Aa: 3, Ba: 7.5, C: 7.5, D: 5, Ap: 3, Bp: 6, gh: 6, pb: 2, tvl: 9, cervix: true } },
  { l: 'Vault after hysterectomy', v: { Aa: 0, Ba: 3, C: 4, D: -8, Ap: 0, Bp: 2, gh: 5, pb: 2.5, tvl: 8, cervix: false } },
];
function PopqLab() {
  const [p, setP] = useState<PopQ>(POP_PRESETS[0].v);
  const [bother, setBother] = useState(true);
  const [sex, setSex] = useState(true);
  const [surgery, setSurgery] = useState(false);
  const r = popqRead(p);
  const set = (k: Exclude<keyof PopQ, 'cervix'>) => (v: number) => setP((o) => {
    const n = { ...o, [k]: v };
    if (k === 'Ba') n.Aa = Math.min(n.Aa, v);
    if (k === 'Bp') n.Ap = Math.min(n.Ap, v);
    if (k === 'D') n.C = Math.max(n.C, v);
    return tidyPopq(n);
  });
  const w = 0.35 + p.gh * 0.12;
  const fb = clamp((p.Ba + 3) / 4, 0, 1), bb = clamp((p.Bp + 3) / 4, 0, 1);
  const front: [number, number][] = [at(0, -w), at(Math.min(p.Aa, p.Ba - 0.5 * fb), -w - 0.2 - 1.3 * fb), at(p.Ba, -w * 0.55 - 0.4 * fb), at(p.Ba * 0.6 + p.C * 0.4, -0.3 + 0.35 * fb), at(p.C, -0.25)];
  const backTop = p.cervix ? p.D : p.C;
  const back: [number, number][] = [at(0, w), at(Math.min(p.Ap, p.Bp - 0.5 * bb), w + 0.2 + 1.3 * bb), at(p.Bp, w * 0.55 + 0.4 * bb), at(p.Bp * 0.6 + backTop * 0.4, 0.4), at(backTop, 0.5)];
  const bl = at(clamp(-5 + (p.Ba + 3) * 0.75, -5, 2.5), -3 + clamp((p.Ba + 3) * 0.18, 0, 1.6));
  const ut = at(p.C - 3.4, 0.1);
  const anus = at(1, w + p.pb * 0.95);
  const lead = { anterior: 'front wall', apical: 'apex', posterior: 'back wall' };
  const tone = r.stage === 0 ? 'ok' : r.stage <= 1 ? 'info' : r.stage === 2 ? 'warn' : 'stop';
  const opts: { t: string; b: string; on: boolean }[] = !bother ? [{ t: 'No treatment', b: 'It does not bother her. Explain, offer pelvic floor training, review if symptoms start.', on: true }] : [
    { t: 'Pelvic floor training', b: r.stage <= 2 ? 'May ease symptoms in mild descent; it does not lift the wall back.' : 'Eases some symptoms; unlikely to be enough at this stage.', on: r.stage <= 2 },
    { t: 'Pessary', b: p.gh >= 5 || p.tvl <= 6.5 ? 'Harder to keep in with a wide hiatus or a short vagina: try a space-filling shape.' : 'A ring first. Over 85% can be fitted.', on: true },
    ...(surgery ? [
      sex ? { t: r.compartments.includes('apical') || p.C > -p.tvl / 2 ? 'Apical suspension or sacral colpopexy' : r.compartments.includes('posterior') ? 'Posterior repair, checking the apex' : 'Anterior repair with apical support', b: 'Repair the wall and hold the top. Colpopexy lasts longest (bulge felt again in 8% v 18%), at the price of abdominal mesh.', on: true }
        : { t: 'Colpocleisis', b: 'Closes the vagina: highest cure, short operation, no intercourse afterward.', on: true },
      { t: 'Test for hidden stress leakage first', b: 'Cough with the prolapse pushed up. Up to half leak after repair.', on: r.stage >= 2 },
    ] : []),
  ];
  const cells: [string, string][] = [['Aa', sign(p.Aa)], ['Ba', sign(p.Ba)], ['C', sign(p.C)], ['gh', String(p.gh)], ['pb', String(p.pb)], ['tvl', String(p.tvl)], ['Ap', sign(p.Ap)], ['Bp', sign(p.Bp)], ['D', p.cervix ? sign(p.D) : 'none']];
  return (
    <Frame id="popq-lab" title="POP-Q lab" sub="Move the nine measurements. The pelvis, the stage and the options follow." src={['ur-popqtext', 'ur-popqrev17', 'ur-cochpop23', 'ur-aafppop17']}>
      <Presets items={POP_PRESETS} onPick={setP} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 300" className="h-auto w-full text-foreground" role="img" aria-label={`Pelvis in side section, leading edge ${sign(r.lead)} cm`}>
            <title>{`Pelvis in side section, leading edge ${sign(r.lead)} cm`}</title>
            <path d="M262 14 C306 40 322 96 306 142 C302 156 292 168 282 174 L274 162 C290 146 296 122 292 98 C286 66 272 42 250 26 Z" fill={BONE} stroke="currentColor" strokeOpacity={0.35} />
            <text x={302} y={190} fontSize={10} fill="currentColor" opacity={0.7} textAnchor="middle">sacrum</text>
            <ellipse cx={104} cy={116} rx={13} ry={24} transform="rotate(-38 104 116)" fill={BONE} stroke="currentColor" strokeOpacity={0.35} />
            <text x={90} y={156} fontSize={10} fill="currentColor" opacity={0.7} textAnchor="middle">pubis</text>
            {[-8, -4, 0, 4, 8].map((c) => { const [x, y] = at(c, -11); return <g key={c}><line x1={x} y1={y} x2={x + 7} y2={y + 3.2} stroke="currentColor" strokeOpacity={0.5} /><text x={x + 10} y={y + 8} fontSize={9} fill="currentColor" opacity={0.7}>{sign(c)}</text></g>; })}
            <path d={`M${f1(at(-10, w + 2.6))} C${f1(at(-6, w + 3.4))} ${f1(at(-2, w + 3))} ${anus[0].toFixed(1)} ${anus[1].toFixed(1)}`} fill="none" stroke="hsl(25 45% 55%)" strokeOpacity={0.55} strokeWidth={15} strokeLinecap="round" />
            <path d={`${smooth(back)}${backTop < -2 ? ` L${f1(at(-3, w + 1.1))}` : ''} Z`} fill="hsl(25 45% 55%)" fillOpacity={0.35} />
            <ellipse cx={bl[0]} cy={bl[1]} rx={25} ry={19} transform={`rotate(-30 ${bl[0].toFixed(1)} ${bl[1].toFixed(1)})`} fill="hsl(200 75% 60%)" fillOpacity={0.5} stroke="currentColor" strokeOpacity={0.35} />
            <text x={bl[0]} y={bl[1] + 3} fontSize={10} textAnchor="middle" fill="currentColor">bladder</text>
            <path d={`${smooth(front)}${p.C < -2 ? ` L${f1(at(-3, -w - 1.1))}` : ''} Z`} fill="hsl(200 75% 60%)" fillOpacity={0.35} />
            {p.cervix && (
              <g transform={`rotate(24.8 ${ut[0].toFixed(1)} ${ut[1].toFixed(1)})`}>
                <path d={`M${(ut[0] - 9).toFixed(1)} ${(ut[1] + 40).toFixed(1)} C${(ut[0] - 9).toFixed(1)} ${(ut[1] + 12).toFixed(1)} ${(ut[0] - 25).toFixed(1)} ${(ut[1] + 4).toFixed(1)} ${(ut[0] - 23).toFixed(1)} ${(ut[1] - 14).toFixed(1)} C${(ut[0] - 18).toFixed(1)} ${(ut[1] - 34).toFixed(1)} ${(ut[0] + 18).toFixed(1)} ${(ut[1] - 34).toFixed(1)} ${(ut[0] + 23).toFixed(1)} ${(ut[1] - 14).toFixed(1)} C${(ut[0] + 25).toFixed(1)} ${(ut[1] + 4).toFixed(1)} ${(ut[0] + 9).toFixed(1)} ${(ut[1] + 12).toFixed(1)} ${(ut[0] + 9).toFixed(1)} ${(ut[1] + 40).toFixed(1)} Z`} fill={TISSUE} stroke="currentColor" strokeOpacity={0.4} />
                <line x1={ut[0]} x2={ut[0]} y1={ut[1] - 14} y2={ut[1] + 38} stroke="currentColor" strokeOpacity={0.4} />
              </g>
            )}
            <path d={smooth(front)} fill="none" stroke={BLUE} strokeWidth={3.5} strokeLinecap="round" />
            <path d={smooth(back)} fill="none" stroke={GOLD} strokeWidth={3.5} strokeLinecap="round" />
            <line x1={at(0, -4.2)[0]} y1={at(0, -4.2)[1]} x2={at(0, 7)[0]} y2={at(0, 7)[1]} stroke={RED} strokeWidth={1.5} strokeDasharray="5 4" />
            <text x={at(0, 7)[0] + 4} y={at(0, 7)[1] + 4} fontSize={11} fontWeight={700} fill={RED}>hymen = 0</text>
            {([['Ba', at(p.Ba, -w * 0.55 - 0.4 * fb), BLUE, -1], ['Bp', at(p.Bp, w * 0.55 + 0.4 * bb), GOLD, 1], ['C', at(p.C, 0), RED, 1]] as [string, [number, number], string, number][]).map(([l, q, c, s]) => (
              <g key={l}><circle cx={q[0]} cy={q[1]} r={4.5} fill={c} stroke="hsl(var(--background))" strokeWidth={1.5} /><text x={q[0] + s * 9} y={q[1] + 4} fontSize={11} fontWeight={700} textAnchor={s < 0 ? 'end' : 'start'} fill="currentColor">{l}</text></g>
            ))}
          </svg>
          <p className="mt-1 text-xs text-muted-foreground">Blue: front wall with the bladder behind it. Gold: back wall with the rectum behind it. Red dot: cervix or cuff. Ruler in cm.</p>
          <div className="mt-1 grid grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border text-center text-sm" aria-label="POP-Q grid">
            {cells.map(([k, v]) => <div key={k} className="bg-card py-1.5"><span className="text-xs text-muted-foreground">{k}</span> <b className="tabular-nums">{v}</b></div>)}
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <Slider label="Aa, front" value={p.Aa} min={-3} max={3} step={0.5} onChange={set('Aa')} accent={BLUE} />
            <Slider label="Ba, front lowest" value={p.Ba} min={-3} max={p.tvl} step={0.5} onChange={set('Ba')} accent={BLUE} />
            <Slider label="Ap, back" value={p.Ap} min={-3} max={3} step={0.5} onChange={set('Ap')} accent={GOLD} />
            <Slider label="Bp, back lowest" value={p.Bp} min={-3} max={p.tvl} step={0.5} onChange={set('Bp')} accent={GOLD} />
            <Slider label={p.cervix ? 'C, cervix' : 'C, cuff'} value={p.C} min={-p.tvl} max={p.tvl} step={0.5} onChange={set('C')} accent={RED} />
            {p.cervix && <Slider label="D, back fornix" value={p.D} min={-p.tvl} max={p.tvl} step={0.5} onChange={set('D')} />}
            <Slider label="gh, hiatus" value={p.gh} min={1} max={9} step={0.5} unit=" cm" onChange={set('gh')} />
            <Slider label="pb, perineum" value={p.pb} min={1} max={6} step={0.5} unit=" cm" onChange={set('pb')} />
            <Slider label="tvl, length" value={p.tvl} min={6} max={12} step={0.5} unit=" cm" onChange={set('tvl')} />
          </div>
          <Toggle label="Cervix present" on={p.cervix} onChange={(v) => setP((o) => tidyPopq({ ...o, cervix: v }))} />
          <Verdict tone={tone} title={`Stage ${['0', 'I', 'II', 'III', 'IV'][r.stage]}${r.stage ? `: ${r.compartments.map((c) => lead[c]).join(' and ')} leads` : ': normal support'}`}>{r.why}</Verdict>
          <div className="grid gap-2 sm:grid-cols-3">
            <Toggle label="Bothers her" on={bother} onChange={setBother} />
            <Toggle label="Wants surgery" on={surgery} onChange={setSurgery} />
            <Toggle label="Wants intercourse" on={sex} onChange={setSex} />
          </div>
          <ul className="space-y-1.5" aria-live="polite">{opts.map((o) => <Line key={o.t} title={o.t} mark={o.on ? 'fits' : 'limited'} tone={o.on ? GREEN : GOLD}>{o.b}</Line>)}</ul>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. bladder-lab ───────────── */

const BL_PRESETS: { l: string; v: BladderIn }[] = [
  { l: 'Stress', v: { rest: 28, transfer: 0.55, cough: 80, overact: 0, contract: 40, resist: 15 } },
  { l: 'Healthy', v: { rest: 65, transfer: 0.95, cough: 80, overact: 0, contract: 40, resist: 15 } },
  { l: 'Urge', v: { rest: 55, transfer: 0.95, cough: 80, overact: 50, contract: 40, resist: 15 } },
  { l: 'Mixed', v: { rest: 28, transfer: 0.55, cough: 80, overact: 40, contract: 40, resist: 15 } },
  { l: 'Blocked outlet', v: { rest: 65, transfer: 0.95, cough: 60, overact: 10, contract: 60, resist: 52 } },
  { l: 'Weak detrusor', v: { rest: 50, transfer: 0.9, cough: 60, overact: 0, contract: 14, resist: 12 } },
];
const DX: Record<BladderDx, { t: string; tone: 'ok' | 'warn' | 'stop' | 'info'; b: string }> = {
  dry: { t: 'Continent', tone: 'ok', b: 'Urethral pressure stays above bladder pressure through every cough and to full capacity.' },
  stress: { t: 'Stress incontinence', tone: 'warn', b: 'The cough raises the abdomen, too little of the push reaches the urethra, and closure falls to zero for a second. The detrusor line is flat. Train the pelvic floor; a sling restores the support.' },
  urge: { t: 'Urge incontinence from detrusor overactivity', tone: 'warn', b: 'The detrusor contracts during filling while the abdominal line stays flat. Coughs do not leak. Bladder training, a beta-3 agonist, toxin or nerve stimulation; a sling would not help.' },
  mixed: { t: 'Mixed incontinence', tone: 'stop', b: 'Both mechanisms leak. Treat the one that bothers her most, starting with training that helps both.' },
  urgency: { t: 'Overactive bladder, dry', tone: 'info', b: 'Contractions cause urgency, but the outlet holds. The same treatments apply as for urge leakage.' },
  obstructed: { t: 'Incomplete emptying: outlet resistance', tone: 'stop', b: 'High detrusor pressure and a large residual. Over 20 cm H2O at peak flow suggests obstruction in a woman: look for prolapse or a tight sling.' },
  underactive: { t: 'Incomplete emptying: weak detrusor', tone: 'stop', b: 'Low pressure, poor flow, large residual: overflow follows. Think of diabetes, spinal disease, opioids and anticholinergics. Teach self-catheterization; avoid antimuscarinics and toxin.' },
};
function BladderLab() {
  const [i, setI] = useState<BladderIn>(BL_PRESETS[0].v);
  const [v, setV] = useState(230);
  const [run, setRun] = useState(false);
  const s = useMemo(() => simBladder(i), [i]);
  const dx = DX[bladderDx(i)];
  useEffect(() => {
    if (!run) return;
    let id = 0; let last = performance.now(); let acc = 0;
    const tick = (now: number) => {
      const dt = Math.min(100, now - last); last = now;
      if (!document.hidden) {
        acc += dt * 0.045;
        if (acc >= 2) { const add = Math.floor(acc / 2) * 2; acc -= add; setV((x) => (x + add > CAPACITY ? 0 : x + add)); }
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run]);
  const pt = s.pts[clamp(Math.round(v / 2), 0, s.pts.length - 1)];
  const leaking = pt.closure <= 0;
  const set = (k: keyof BladderIn) => (n: number) => setI((o) => ({ ...o, [k]: n }));
  const ry = 26 + 44 * Math.sqrt(v / CAPACITY);
  const open = clamp((10 - pt.closure) / 10, 0, 1) * 7;
  const LINES: { k: 'ure' | 'abd' | 'det'; l: string; c: string; dash?: string }[] = [{ k: 'ure', l: 'urethra', c: GREEN }, { k: 'abd', l: 'abdomen', c: BLUE, dash: '4 3' }, { k: 'det', l: 'detrusor', c: RED }];
  return (
    <Frame id="bladder-lab" title="Bladder lab" sub="Fill the bladder, cough, let the detrusor misbehave. It leaks when closure pressure reaches zero. A teaching model, in cm H2O." src={['ur-urodyn', 'ur-aafpui19']}>
      <Presets items={BL_PRESETS} onPick={setI} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 200" className="h-auto w-full text-foreground" role="img" aria-label={`Bladder at ${v} mL, ${leaking ? 'leaking' : 'dry'}`}>
            <title>{`Bladder at ${v} mL, ${leaking ? 'leaking' : 'dry'}`}</title>
            <ellipse cx={120} cy={138 - ry} rx={ry * 1.25} ry={ry} fill="hsl(48 90% 60%)" fillOpacity={0.35} stroke={pt.det > 12 ? RED : TISSUE} strokeWidth={4 + clamp(pt.det / 6, 0, 8)} />
            <text x={120} y={138 - ry + 4} textAnchor="middle" fontSize={13} fontWeight={700} fill="currentColor">{`${v} mL`}</text>
            <path d={`M${114 - open} 138 L${114 - open} 178 M${126 + open} 138 L${126 + open} 178`} stroke={GREEN} strokeWidth={6} strokeLinecap="round" />
            {leaking && [0, 1, 2].map((k) => <circle key={k} cx={120 + (k - 1) * 4} cy={184 + k * 5} r={3} fill={GOLD} />)}
            {pt.abd > 25 && <g fill="none" stroke={BLUE} strokeWidth={3}><path d="M44 28 L64 46 M196 28 L176 46 M120 2 L120 14" /></g>}
            <g fontSize={11} fill="currentColor">
              <text x={228} y={34}>Pushing out</text><text x={228} y={50} fontWeight={700} fill={RED}>{`bladder ${Math.round(pt.abd + pt.det)}`}</text><text x={228} y={64} fontSize={9.5}>{`abdomen ${Math.round(pt.abd)} + detrusor ${Math.round(pt.det)}`}</text>
              <text x={228} y={88}>Holding shut</text><text x={228} y={104} fontWeight={700} fill={GREEN}>{`urethra ${Math.round(pt.ure)}`}</text>
              <text x={228} y={126}>Closure</text><text x={228} y={148} fontSize={18} fontWeight={800} fill={leaking ? RED : GREEN}>{`${Math.round(pt.closure)}${leaking ? ' LEAK' : ' dry'}`}</text>
            </g>
          </svg>
          <Plot title="Pressures during filling" x={[0, CAPACITY]} y={[0, 160]} xTicks={[0, 100, 200, 300, 400]} yTicks={[0, 40, 80, 120, 160]} xLabel="Bladder volume, mL" yLabel="cm H2O" h={220}>
            {(sx, sy) => (
              <g>
                {LINES.map((l) => <path key={l.k} d={pathOf(s.pts.map((q) => [q.v, clamp(q[l.k], 0, 160)]), sx, sy)} fill="none" stroke={l.c} strokeWidth={2} strokeDasharray={l.dash} />)}
                {s.leaks.map((l) => <text key={`${l.v}${l.cause}`} x={sx(l.v)} y={sy(150)} fontSize={9} fontWeight={700} textAnchor="middle" fill={RED}>leak</text>)}
                <line x1={sx(v)} x2={sx(v)} y1={sy(0)} y2={sy(160)} stroke="currentColor" strokeOpacity={0.6} />
              </g>
            )}
          </Plot>
          <div className="flex flex-wrap gap-3 text-xs">{LINES.map((l) => <span key={l.k} className="flex items-center gap-1"><span className="inline-block h-0.5 w-4" style={{ background: l.c }} />{l.l}</span>)}</div>
          <div className="mt-2 flex items-end gap-3"><Button variant="outline" onClick={() => setRun((x) => !x)}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {run ? 'Pause' : 'Fill'}</Button><div className="flex-1"><Slider label="Volume" value={v} min={0} max={CAPACITY} step={2} unit=" mL" onChange={(n) => { setRun(false); setV(n); }} /></div></div>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Resting urethral closure" value={i.rest} min={10} max={80} unit=" cm H2O" onChange={set('rest')} hint="Sphincter strength" />
          <Slider label="Cough push that reaches the urethra" value={Math.round(i.transfer * 100)} min={30} max={100} step={5} unit="%" onChange={(n) => set('transfer')(n / 100)} hint="Support under the urethra" />
          <Slider label="Cough strength" value={i.cough} min={20} max={100} step={5} unit=" cm H2O" onChange={set('cough')} />
          <Slider label="Involuntary contractions" value={i.overact} min={0} max={70} step={5} unit=" cm H2O" onChange={set('overact')} />
          <Slider label="Detrusor strength when voiding" value={i.contract} min={0} max={80} step={2} unit=" cm H2O" onChange={set('contract')} />
          <Slider label="Outlet resistance when voiding" value={i.resist} min={5} max={60} unit=" cm H2O" onChange={set('resist')} />
          <Verdict tone={dx.tone} title={dx.t}>{dx.b}</Verdict>
          <div className="grid grid-cols-3 gap-2"><Stat label="Leaks on cough" value={s.leaks.filter((l) => l.cause === 'cough').length} /><Stat label="Leaks on contraction" value={s.leaks.filter((l) => l.cause === 'detrusor').length} /><Stat label="Residual" value={`${s.residual} mL`} tone={s.residual >= 150 ? RED : undefined} /></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 3. diary-reader ───────────── */

const PATTERNS: { k: Profile; l: string; why: string; act: string }[] = [
  { k: 'usual', l: 'Usual pattern', why: 'Fair volumes, few voids, no leaks, little urine at night.', act: 'Reassure. Look elsewhere if she still has symptoms.' },
  { k: 'urge', l: 'Overactive bladder', why: 'Small, frequent voids with strong urgency, by day and by night.', act: 'Bladder training, less caffeine, then a drug or a procedure she chooses.' },
  { k: 'stress', l: 'Stress leakage', why: 'Normal volumes and number of voids; leaks only with effort.', act: 'Cough test, supervised pelvic floor training.' },
  { k: 'mixed', l: 'Mixed leakage', why: 'Leaks with effort and with urgency, and small volumes.', act: 'Treat the more bothersome part first.' },
  { k: 'polyuria', l: 'Drinks or makes too much', why: 'The 24-hour volume is over the limit of 40 mL/kg or 3,000 mL.', act: 'Ask about intake; test glucose, calcium, kidney function; think of lithium and diabetes insipidus.' },
  { k: 'nocturnal', l: 'Night-time urine excess', why: 'A third or more of all urine is made at night while the 24-hour total is normal.', act: 'Evening fluids, leg swelling, sleep apnea, heart failure, timing of diuretics. Bladder drugs miss the point.' },
];
const ORDER: Profile[] = ['urge', 'nocturnal', 'stress', 'polyuria', 'mixed', 'usual'];
function DiaryReader() {
  const [n, setN] = useState(0);
  const [kg, setKg] = useState(68);
  const [pick, setPick] = useState<Profile | null>(null);
  const d = useMemo(() => makeDiary(ORDER[n % ORDER.length], n + 1), [n]);
  const r = readDiary(d, kg);
  const right = PATTERNS.find((x) => x.k === r.dx) ?? PATTERNS[0];
  const URGE = ['hsl(200 40% 60%)', 'hsl(200 65% 55%)', 'hsl(35 85% 52%)', 'hsl(350 75% 52%)'];
  return (
    <Frame id="diary-reader" title="Diary reader" sub="Three generated days, 7 am to 7 am. Read the pattern before you look at the sums." src={['ur-nocturia20', 'ur-aafpui19']}>
      <svg viewBox="0 0 360 250" className="h-auto w-full text-foreground" role="img" aria-label={`Bladder diary number ${n + 1}: bars show voided volume`}>
        <title>{`Bladder diary number ${n + 1}: bars show voided volume`}</title>
        {[1, 2, 3].map((day) => {
          const base = day * 78 - 10;
          const x = (t: number) => 30 + ((t - 6.4) / 25) * 322;
          return (
            <g key={day}>
              <rect x={x(23)} y={base - 62} width={x(31) - x(23)} height={62} fill="currentColor" opacity={0.08} />
              <line x1={28} x2={354} y1={base} y2={base} stroke="currentColor" strokeOpacity={0.4} />
              <text x={2} y={base - 26} fontSize={10} fill="currentColor">{`Day ${day}`}</text>
              {d.filter((e) => e.day === day).map((e, k) => (
                <g key={k}>
                  <rect x={x(e.t) - 3.5} y={base - e.vol / 9} width={7} height={e.vol / 9} rx={1.5} fill={URGE[e.urge]} />
                  {e.urge === 3 && <text x={x(e.t)} y={base - e.vol / 9 - 3} fontSize={9} fontWeight={800} textAnchor="middle" fill="currentColor">!</text>}
                  {e.leak && <text x={x(e.t)} y={base + 9} fontSize={9} fontWeight={800} textAnchor="middle" fill={e.leak === 'cough' ? BLUE : RED}>{e.leak === 'cough' ? 'E' : 'U'}</text>}
                </g>
              ))}
            </g>
          );
        })}
        {[7, 11, 15, 19, 23, 27, 31].map((t) => <text key={t} x={30 + ((t - 6.4) / 25) * 322} y={246} fontSize={9} textAnchor="middle" fill="currentColor" opacity={0.7}>{`${((t % 24) + 11) % 12 + 1}${t % 24 < 12 ? 'am' : 'pm'}`}</text>)}
      </svg>
      <p className="mt-1 text-xs text-muted-foreground">Bar height: volume. ! strong urgency. E: leak with effort. U: leak with urgency. Shaded: bed, 11 pm to 7 am. The first morning void counts as night urine.</p>
      <div className="mt-3 text-sm font-medium">What does this diary show?</div>
      <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {PATTERNS.map((x) => <button key={x.k} type="button" onClick={() => setPick(x.k)} aria-pressed={pick === x.k} className={cn('rounded-xl border p-2 text-left text-sm transition hover:border-primary', pick === x.k && (x.k === r.dx ? 'ring-2 ring-emerald-500' : 'ring-2 ring-rose-500'))}>{x.l}</button>)}
      </div>
      {pick && (
        <div className="fade-in mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            <Stat label="Urine in 24 h" value={`${Math.round(r.daily)} mL`} tone={r.daily >= r.limit ? RED : undefined} />
            <Stat label="Voids in 24 h" value={r.voids.toFixed(1)} />
            <Stat label="Night share" value={`${Math.round(r.npi * 100)}%`} tone={r.npi >= 0.33 ? RED : undefined} />
            <Stat label="Largest void" value={`${r.mvv} mL`} tone={r.mvv < 250 ? RED : undefined} />
            <Stat label="Leaks: effort / urge" value={`${r.coughLeaks} / ${r.urgeLeaks}`} />
          </div>
          <Verdict tone={pick === r.dx ? 'ok' : 'warn'} title={pick === r.dx ? `Right: ${right.l}` : `Look again: ${right.l}`}>{right.why} {right.act}</Verdict>
          <Slider label="Her weight, for the 40 mL/kg limit" value={kg} min={40} max={120} unit=" kg" onChange={setKg} hint={`Limit ${Math.round(r.limit).toLocaleString('en-US')} mL a day (never above 3,000)`} />
        </div>
      )}
      <div className="mt-3 flex justify-end"><Button variant="outline" onClick={() => { setN((x) => x + 1); setPick(null); }}>Next diary</Button></div>
    </Frame>
  );
}

/* ───────────── 4. ui-ladder ───────────── */

function UiLadder() {
  const [i, setI] = useState<LadderIn>({ type: 'urge', training: true, older: true, bpHigh: false, retain: false, drugFailed: false, meno: true });
  const steps = ladder(i);
  const t = (k: Exclude<keyof LadderIn, 'type'>) => (v: boolean) => setI((o) => ({ ...o, [k]: v }));
  const simple = i.type === 'stress' || i.type === 'urge' || i.type === 'mixed';
  const M = { now: { l: 'offer now', c: GREEN }, next: { l: 'possible, her choice', c: BLUE }, avoid: { l: 'avoid', c: RED } };
  return (
    <Frame id="ui-ladder" title="Incontinence planner" sub="Name the type, add what is special about her, and read what fits today." src={['ur-aafpui19', 'ur-auanews24', 'ur-botox', 'ur-coupland19', 'ur-tomus10', 'ur-bladder22']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Segmented label="Type of leakage" value={i.type} onChange={(v) => setI((o) => ({ ...o, type: v }))} options={[{ v: 'stress', l: 'Stress' }, { v: 'urge', l: 'Urge' }, { v: 'mixed', l: 'Mixed' }, { v: 'retention', l: 'Overflow' }, { v: 'fistula', l: 'Constant' }]} />
          {simple ? (
            <>
              <Toggle label="Pelvic floor training done" on={i.training} onChange={t('training')} />
              {i.type !== 'stress' && <Toggle label="Older, or memory trouble" on={i.older} onChange={t('older')} />}
              {i.type !== 'stress' && <Toggle label="Blood pressure 180/110 mm Hg or more" on={i.bpHigh} onChange={t('bpHigh')} />}
              <Toggle label="Residual over 200 mL" on={i.retain} onChange={t('retain')} />
              {i.type !== 'stress' && <Toggle label="A drug has failed" on={i.drugFailed} onChange={t('drugFailed')} />}
              {i.type !== 'stress' && <Toggle label="After menopause" on={i.meno} onChange={t('meno')} />}
            </>
          ) : <p className="text-sm text-muted-foreground">{i.type === 'fistula' ? 'Wet day and night, often after hysterectomy, radiation or obstructed labor.' : 'Dribbling, straining, a full lower abdomen, a large residual.'}</p>}
        </div>
        <ul className="min-w-0 space-y-1.5" aria-live="polite">{steps.map((s) => <Line key={s.name} title={s.name} mark={M[s.status].l} tone={M[s.status].c}>{s.why}</Line>)}</ul>
      </div>
    </Frame>
  );
}

/* ───────────── 5. ureter-map ───────────── */

const UPTS: [number, number][] = [[236, 8], [250, 44], [264, 78], [284, 120], [284, 158], [258, 188], [228, 224], [214, 248], [204, 268]];
const STATIONS: { k: string; n: string; i: number; hurt: string; see: string }[] = [
  { k: 'brim', n: 'Pelvic brim, at the IP ligament', i: 2, hurt: 'Clamping or sealing the ovarian vessels. The ureter lies at the base of the ligament.', see: 'Open the peritoneum beside the ligament, find the ureter on the medial leaf, then make a window between the two.' },
  { k: 'fossa', n: 'Side wall below the ovary', i: 4, hurt: 'Peeling an ovary or endometriosis off the peritoneum.', see: 'Follow it down from the brim. It is stuck to the inner sheet of peritoneum.' },
  { k: 'artery', n: 'Under the uterine artery', i: 5, hurt: 'A second clamp or a wide seal for bleeding, placed too far out.', see: 'Push the uterus toward the head, push the bladder down, seal close to the uterus. The gap grows from 1.5 to 4 or 5 cm.' },
  { k: 'cuff', n: 'Beside the vaginal cuff', i: 6, hurt: 'Corner stitches of the cuff, or uterosacral stitches that kink it.', see: 'Free the bladder well below the cuff. Look for urine jets after suspension stitches.' },
  { k: 'trigone', n: 'Entry to the bladder', i: 8, hurt: 'Pushing the bladder off a scarred cervix, or closing a bladder hole near the trigone.', see: 'Cystoscopy: a jet from each side. Weak or none: remove the last stitch or pass a stent.' },
];
const UOPS: { k: string; l: string; risk: string[]; note: string }[] = [
  { k: 'hyst', l: 'Total hysterectomy', risk: ['artery', 'cuff', 'trigone'], note: 'About 0.3% open or laparoscopic, 0.04% vaginal in 5,279 operations.' },
  { k: 'bso', l: 'Removal of tube and ovary', risk: ['brim', 'fossa'], note: 'The seal on the IP ligament is the moment of danger.' },
  { k: 'endo', l: 'Endometriosis excision', risk: ['fossa', 'artery'], note: 'Scar pulls the ureter inward, toward the cervix.' },
  { k: 'usls', l: 'Uterosacral suspension', risk: ['cuff', 'fossa'], note: 'The stitch does not cut the ureter: it kinks it. Always look for jets.' },
  { k: 'bleed', l: 'Emergency hysterectomy after birth', risk: ['artery', 'cuff', 'trigone'], note: 'Blood hides the plane, and the lower segment is wide and soft. See Postpartum hemorrhage.' },
];
const UQUIZ: { q: string; a: string; why: string }[] = [
  { q: 'Left ovary removed for a cyst. On day 5: left flank pain and a dilated ureter down to the pelvic inlet.', a: 'brim', why: 'Blocked at the inlet means the IP ligament seal caught it.' },
  { q: 'Bleeding from the uterine pedicle; two extra clamps were placed toward the side wall.', a: 'artery', why: 'Water runs under the bridge about 1.5 cm lateral to the pedicle.' },
  { q: 'After uterosacral suspension no urine jet is seen on the right.', a: 'cuff', why: 'The stitch has kinked it beside the vaginal vault. Release that stitch and look again.' },
  { q: 'Three cesareans. The bladder tears near its base while being pushed off the cervix.', a: 'trigone', why: 'A low hole lies next to the openings of both ureters. Check the jets before closing.' },
];
function UreterMap() {
  const [op, setOp] = useState('hyst');
  const [pos, setPos] = useState(62);
  const [up, setUp] = useState(false);
  const [q, setQ] = useState(0);
  const [mode, setMode] = useState<'follow' | 'quiz'>('follow');
  const [pick, setPick] = useState<string | null>(null);
  const o = UOPS.find((x) => x.k === op) ?? UOPS[0];
  const shift = up ? -16 : 0;
  const seg = (clamp(pos, 0, 100) / 100) * (UPTS.length - 1);
  const k = Math.min(UPTS.length - 2, Math.floor(seg));
  const fr = seg - k;
  const dot: [number, number] = [UPTS[k][0] + (UPTS[k + 1][0] - UPTS[k][0]) * fr, UPTS[k][1] + (UPTS[k + 1][1] - UPTS[k][1]) * fr];
  const near = STATIONS.reduce((b, s) => (Math.abs(s.i - seg) < Math.abs(b.i - seg) ? s : b), STATIONS[0]);
  const quiz = UQUIZ[q % UQUIZ.length];
  const mirror = UPTS.map(([x, y]): [number, number] => [360 - x, y]);
  const tap = (s: (typeof STATIONS)[number]) => { if (mode === 'quiz') { if (!pick) setPick(s.k); } else setPos(Math.round((s.i / (UPTS.length - 1)) * 100)); };
  return (
    <Frame id="ureter-map" title="Follow the ureter" sub="Pelvis from the front. Pick an operation, then slide along the ureter or tap a numbered point." src={['ur-ureteranat', 'ur-ureter20']}>
      <Segmented value={mode} onChange={(v) => { setMode(v); setPick(null); }} options={[{ v: 'follow', l: 'Follow it' }, { v: 'quiz', l: 'Where was it hurt?' }]} />
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <svg viewBox="0 0 360 320" className="h-auto w-full text-foreground" role="img" aria-label={`Ureter map, marker at: ${near.n}`}>
          <title>{`Ureter map, marker at: ${near.n}`}</title>
          <g fill="none" stroke={RED} strokeLinecap="round">
            <path d="M180 0 L180 26" strokeWidth={14} /><path d="M180 26 C200 48 232 62 250 84 C284 112 316 124 344 132" strokeWidth={9} /><path d="M180 26 C160 48 128 62 110 84 C76 112 44 124 16 132" strokeWidth={9} />
            <path d="M252 86 C282 110 300 140 302 168" strokeWidth={6} /><path d="M108 86 C78 110 60 140 58 168" strokeWidth={6} />
          </g>
          <text x={356} y={152} fontSize={9} textAnchor="end" fill="currentColor" opacity={0.75}>iliac artery</text>
          <g transform={`translate(0 ${shift})`}>
            <path d="M160 238 C160 214 156 204 144 184 C130 160 132 128 156 118 C172 112 188 112 204 118 C228 128 230 160 216 184 C204 204 200 214 200 238 Z" fill={TISSUE} fillOpacity={0.85} stroke="currentColor" strokeOpacity={0.4} />
            <path d="M172 140 L188 140 L182 180 L181 236 L179 236 L178 180 Z" fill="currentColor" opacity={0.25} />
            <text x={180} y={130} fontSize={10} textAnchor="middle" fill="currentColor">uterus</text>
            <path d="M206 126 C226 112 244 116 252 128 M154 126 C134 112 116 116 108 128" fill="none" stroke="hsl(335 55% 60%)" strokeWidth={5} strokeLinecap="round" />
            <ellipse cx={246} cy={142} rx={14} ry={9} fill="hsl(40 45% 80%)" stroke="currentColor" strokeOpacity={0.4} /><ellipse cx={114} cy={142} rx={14} ry={9} fill="hsl(40 45% 80%)" stroke="currentColor" strokeOpacity={0.4} />
          </g>
          <path d={`M252 ${138 + shift} C264 118 272 98 270 62 M108 ${138 + shift} C96 118 88 98 90 62`} fill="none" stroke="hsl(290 40% 55%)" strokeWidth={5} strokeLinecap="round" />
          <text x={280} y={62} fontSize={9} fill="currentColor" opacity={0.75}>IP ligament</text>
          <path d="M160 238 L160 262 M200 238 L200 262" stroke={TISSUE} strokeWidth={5} />
          <ellipse cx={180} cy={284} rx={56} ry={27} fill="hsl(200 75% 60%)" fillOpacity={0.45} stroke="currentColor" strokeOpacity={0.4} />
          <path d="M156 270 L204 270 L180 296 Z" fill="none" stroke="currentColor" strokeOpacity={0.45} strokeDasharray="3 3" />
          <text x={180} y={307} fontSize={10} textAnchor="middle" fill="currentColor">bladder</text>
          <path d={smooth(mirror)} fill="none" stroke={GOLD} strokeWidth={5} strokeLinecap="round" opacity={0.55} />
          <path d={smooth(UPTS)} fill="none" stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
          <path d={`M301 164 C286 ${176 + shift / 2} 240 ${186 + shift} 208 ${196 + shift} M59 164 C74 ${176 + shift / 2} 120 ${186 + shift} 152 ${196 + shift}`} fill="none" stroke={RED} strokeWidth={5} strokeLinecap="round" />
          <text x={356} y={186} fontSize={9} textAnchor="end" fill="currentColor" opacity={0.75}>uterine artery</text>
          {STATIONS.map((s, n) => {
            const [x, y] = UPTS[s.i];
            const hot = mode === 'follow' && o.risk.includes(s.k);
            const res = mode === 'quiz' && pick ? (s.k === quiz.a ? GREEN : s.k === pick ? RED : null) : null;
            return (
              <g key={s.k} role="button" tabIndex={0} aria-label={`Point ${n + 1}: ${s.n}`} className="cursor-pointer" onClick={() => tap(s)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(s); } }}>
                <circle cx={x} cy={y} r={16} fill="white" fillOpacity={0} />
                {hot && <circle cx={x} cy={y} r={14} fill={RED} fillOpacity={0.22} stroke={RED} strokeWidth={1.5} />}
                <circle cx={x} cy={y} r={9} fill={res ?? (hot ? RED : 'hsl(var(--card))')} stroke={hot || res ? 'white' : 'currentColor'} strokeWidth={1.5} />
                <text x={x} y={y + 3.5} fontSize={10} fontWeight={800} textAnchor="middle" fill={hot || res ? 'white' : 'currentColor'}>{n + 1}</text>
              </g>
            );
          })}
          {mode === 'follow' && <circle cx={dot[0]} cy={dot[1]} r={6} fill="none" stroke={BLUE} strokeWidth={3} pointerEvents="none" />}
        </svg>
        <div className="min-w-0 space-y-3">
          {mode === 'follow' ? (
            <>
              <div className="flex flex-wrap gap-1.5">{UOPS.map((x) => <button key={x.k} type="button" aria-pressed={op === x.k} onClick={() => setOp(x.k)} className={cn('rounded-full border px-3 py-1 text-sm transition hover:border-primary', op === x.k && 'border-primary bg-primary/10 font-semibold')}>{x.l}</button>)}</div>
              <p className="text-sm text-muted-foreground">{o.note} Red points: where this operation injures it.</p>
              <Slider label="Along the ureter, down to the bladder" value={pos} min={0} max={100} unit="%" onChange={setPos} />
              <Toggle label="Uterus pushed toward the head" on={up} onChange={setUp} hint={up ? 'Gap at the artery about 4 to 5 cm' : 'Gap at the artery about 1.5 cm'} />
              <Verdict tone={o.risk.includes(near.k) ? 'stop' : 'info'} title={near.n}><b>How it is hurt:</b> {near.hurt}<br /><b>How to protect it:</b> {near.see}</Verdict>
              <p className="text-xs text-muted-foreground">A ureter squirms when touched (peristalsis). A vessel pulses or stays still.</p>
            </>
          ) : (
            <>
              <div className="rounded-xl border-2 border-dashed p-3 text-sm font-medium">{quiz.q}</div>
              <p className="text-sm text-muted-foreground">Tap the numbered point where the injury is.</p>
              {pick && <Verdict tone={pick === quiz.a ? 'ok' : 'warn'} title={pick === quiz.a ? 'Right' : `It is: ${STATIONS.find((s) => s.k === quiz.a)?.n ?? ''}`}>{quiz.why}</Verdict>}
              {pick && <Button onClick={() => { setQ((x) => x + 1); setPick(null); }}>Next patient</Button>}
            </>
          )}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. hysteroscopy-fluid ───────────── */

interface HyIn { medium: Medium; mono: boolean; inn: number; out: number; frail: boolean; na: number; press: number; map: number }
const HY_PRESETS: { l: string; v: HyIn }[] = [
  { l: 'Glycine, fibroid', v: { medium: 'glycine', mono: true, inn: 3400, out: 2500, frail: false, na: 139, press: 90, map: 88 } },
  { l: 'Saline, polyp', v: { medium: 'saline', mono: false, inn: 1800, out: 1650, frail: false, na: 140, press: 75, map: 90 } },
  { l: 'Saline, heart failure', v: { medium: 'saline', mono: false, inn: 4200, out: 2600, frail: true, na: 137, press: 85, map: 80 } },
];
function HysteroFluid() {
  const [s, setS] = useState<HyIn>(HY_PRESETS[0].v);
  const set = <K extends keyof HyIn>(k: K) => (v: HyIn[K]) => setS((o) => { const n = { ...o, [k]: v }; return { ...n, out: Math.min(n.out, n.inn) }; });
  const r = fluidCall(s.medium, s.inn, s.out, s.frail, s.na);
  const max = Math.max(3000, r.deficit);
  const wrong = s.mono && s.medium === 'saline';
  const X = (v: number) => 20 + (Math.min(v, max) / max) * 320;
  const bag = 118 - clamp((s.press - 40) * 0.7, 0, 80);
  const tone = r.state === 'stop' ? 'stop' : r.state === 'warn' ? 'warn' : 'ok';
  return (
    <Frame id="hysteroscopy-fluid" title="Fluid deficit: stop or go" sub="Deficit = fluid in minus fluid recovered. The medium and the patient set the line." src={['ur-fluid16']}>
      <Presets items={HY_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <svg viewBox="0 0 360 236" className="h-auto w-full text-foreground" role="img" aria-label={`Fluid deficit ${r.deficit} mL, stop line ${r.stop} mL`}>
            <title>{`Fluid deficit ${r.deficit} mL, stop line ${r.stop} mL`}</title>
            <rect x={34} y={bag - 30} width={34} height={44} rx={7} fill={s.medium === 'saline' ? 'hsl(200 75% 62%)' : 'hsl(48 80% 60%)'} fillOpacity={0.6} stroke="currentColor" strokeOpacity={0.5} />
            <text x={76} y={bag - 6} fontSize={10} fill="currentColor">{s.medium === 'saline' ? 'saline' : '1.5% glycine'}</text>
            <path d={`M51 ${bag + 14} C51 176 110 150 150 113`} fill="none" stroke="currentColor" strokeOpacity={0.5} strokeWidth={2.5} />
            <path d="M236 150 C226 160 206 152 200 138 C186 96 214 60 254 60 C294 60 322 96 308 138 C302 152 282 160 272 150 L268 168 L240 168 Z" fill={TISSUE} fillOpacity={0.8} stroke="currentColor" strokeOpacity={0.4} transform="rotate(90 254 112) translate(0 -8)" />
            <ellipse cx={272} cy={112} rx={28} ry={20} fill="hsl(200 60% 82%)" fillOpacity={0.85} />
            <circle cx={288} cy={102} r={9} fill="hsl(20 45% 60%)" stroke="currentColor" strokeOpacity={0.4} />
            <rect x={148} y={108} width={118} height={8} rx={3} fill="currentColor" opacity={0.65} />
            {r.deficit > 0 && [0, 1, 2].map((k) => <path key={k} d={`M${254 + k * 18} 92 l${-6 + k * 6} -26 m0 0 l-4 7 m4 -7 l5 6`} fill="none" stroke={BLUE} strokeWidth={1 + clamp(r.deficit / 900, 0, 3)} />)}
            <text x={262} y={40} fontSize={10} textAnchor="middle" fill="currentColor">{`into the veins: up to ${r.deficit.toLocaleString('en-US')} mL`}</text>
            <rect x={20} y={192} width={320} height={16} rx={8} fill="currentColor" opacity={0.12} />
            <rect x={20} y={192} width={Math.max(2, X(r.deficit) - 20)} height={16} rx={8} fill={r.state === 'stop' ? RED : r.state === 'warn' ? GOLD : GREEN} />
            <line x1={X(r.stop)} x2={X(r.stop)} y1={184} y2={214} stroke={RED} strokeWidth={2.5} /><text x={X(r.stop)} y={226} fontSize={10} fontWeight={700} textAnchor="middle" fill={RED}>{`stop ${r.stop}`}</text>
            <line x1={X(r.warn)} x2={X(r.warn)} y1={188} y2={212} stroke={GOLD} strokeWidth={2} /><text x={X(r.warn)} y={184} fontSize={9} textAnchor="middle" fill="currentColor">{`alert ${r.warn}`}</text>
          </svg>
          <div className="grid grid-cols-3 gap-2"><Stat label="Deficit" value={`${r.deficit} mL`} /><Stat label="Left before stop" value={`${Math.max(0, r.stop - r.deficit)} mL`} /><Stat label="Expected sodium" value={`${r.na}`} tone={r.na < 130 ? RED : undefined} /></div>
          <Verdict tone={tone} title={r.state === 'stop' ? 'Stop the operation' : r.state === 'warn' ? 'Tell the anesthetist, plan the finish' : 'Go on, count every few minutes'}>
            {`${s.inn} - ${s.out} = ${r.deficit} mL against a stop line of ${r.stop} mL${s.frail ? ' (lower because of age, heart or kidney)' : ''}. `}
            {s.medium === 'glycine' ? `About 10 mmol/L of sodium lost per liter absorbed: ${s.na} may fall to about ${r.na}.` : 'Saline leaves sodium alone; the danger is fluid in the lungs.'}
            {r.state === 'stop' && ' Check electrolytes, catheter, strict balance. Sodium under 120 or any symptom: 3% saline and critical care.'}
          </Verdict>
          {wrong && <Verdict tone="stop" title="This loop will not cut">Saline conducts, so a monopolar current spreads. Use a bipolar loop or a shaver.</Verdict>}
          {s.press > s.map && <Verdict tone="warn" title="Pressure above mean arterial pressure">Fluid is being driven into open vessels. Turn it down to the lowest pressure that gives a view.</Verdict>}
        </div>
        <div className="min-w-0 space-y-3">
          <Segmented label="Medium" value={s.medium} onChange={set('medium')} options={[{ v: 'saline', l: 'Saline' }, { v: 'glycine', l: '1.5% glycine' }]} />
          <Toggle label="Monopolar loop" on={s.mono} onChange={set('mono')} hint="Off: bipolar loop or shaver" />
          <Toggle label="Elderly, or heart or kidney disease" on={s.frail} onChange={set('frail')} />
          <Slider label="Fluid in" value={s.inn} min={0} max={8000} step={50} unit=" mL" onChange={set('inn')} />
          <Slider label="Fluid recovered (outflow, drapes, floor)" value={s.out} min={0} max={8000} step={50} unit=" mL" onChange={set('out')} hint="Cannot exceed the fluid in" />
          <Slider label="Sodium before surgery" value={s.na} min={125} max={148} unit=" mmol/L" onChange={set('na')} />
          <Slider label="Distension pressure" value={s.press} min={40} max={150} step={5} unit=" mm Hg" onChange={set('press')} />
          <Slider label="Mean arterial pressure" value={s.map} min={55} max={120} unit=" mm Hg" onChange={set('map')} />
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. vte-antibiotic ───────────── */

const CAP_PRESETS: { l: string; v: CapIn; kg: number }[] = [
  { l: 'Hysterectomy, 48', v: { age: 48, bmi: 31, op: 'hyst', cancer: false, vte: false, family: false, clotting: false, estrogen: false, bed: false }, kg: 84 },
  { l: 'Ovarian cancer, 66', v: { age: 66, bmi: 33, op: 'cancer', cancer: true, vte: false, family: false, clotting: false, estrogen: false, bed: false }, kg: 90 },
  { l: 'Hysteroscopy, 35', v: { age: 35, bmi: 23, op: 'hysteroscopy', cancer: false, vte: false, family: false, clotting: false, estrogen: true, bed: false }, kg: 62 },
  { l: 'Sling, 125 kg', v: { age: 57, bmi: 44, op: 'pop', cancer: false, vte: true, family: false, clotting: false, estrogen: false, bed: false }, kg: 125 },
];
function VteAntibiotic() {
  const [i, setI] = useState<CapIn>(CAP_PRESETS[0].v);
  const [kg, setKg] = useState(84);
  const [allergy, setAllergy] = useState(false);
  const [hours, setHours] = useState(2);
  const [ebl, setEbl] = useState(200);
  const c = caprini(i);
  const op = OPS.find((o) => o.k === i.op) ?? OPS[0];
  const set = <K extends keyof CapIn>(k: K) => (v: CapIn[K]) => setI((o) => ({ ...o, [k]: v }));
  const n = cefazolinDoses(hours, ebl);
  const cols = ['hsl(155 60% 42%)', 'hsl(90 50% 45%)', GOLD, RED];
  return (
    <Frame id="vte-antibiotic" title="Clots and germs: the preoperative order" sub="One set of facts about the patient, two orders." src={['ur-accp12', 'ur-caprini05', 'ur-ucsfabx23', 'ur-bcabx25', 'ur-eras19']}>
      <Presets items={CAP_PRESETS.map((p) => ({ l: p.l, v: p }))} onPick={(p) => { setI(p.v); setKg(p.kg); setAllergy(false); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <label className="block text-sm font-medium">Operation
            <select value={i.op} onChange={(e) => set('op')(e.target.value as Op)} className="mt-1 w-full rounded-xl border bg-card px-3 py-2 text-sm">{OPS.map((o) => <option key={o.k} value={o.k}>{o.l}</option>)}</select>
          </label>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1">
            <Slider label="Age" value={i.age} min={16} max={90} onChange={set('age')} />
            <Slider label="BMI" value={i.bmi} min={16} max={60} onChange={set('bmi')} />
            <Slider label="Weight" value={kg} min={40} max={180} unit=" kg" onChange={setKg} />
            <Slider label="Duration" value={hours} min={0.5} max={10} step={0.5} unit=" h" onChange={setHours} />
          </div>
          <Slider label="Blood loss" value={ebl} min={0} max={3000} step={100} unit=" mL" onChange={setEbl} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Cancer" on={i.cancer || i.op === 'cancer'} onChange={(v) => setI((o) => ({ ...o, cancer: v, op: !v && o.op === 'cancer' ? 'hyst' : o.op }))} />
            <Toggle label="Previous clot" on={i.vte} onChange={set('vte')} />
            <Toggle label="Family history of clots" on={i.family} onChange={set('family')} />
            <Toggle label="Thrombophilia" on={i.clotting} onChange={set('clotting')} />
            <Toggle label="On estrogen" on={i.estrogen} onChange={set('estrogen')} />
            <Toggle label="In bed over 72 hours" on={i.bed} onChange={set('bed')} />
            <Toggle label="Severe beta-lactam allergy" on={allergy} onChange={setAllergy} />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border p-3">
            <div className="flex items-baseline justify-between gap-2"><span className="font-semibold">Caprini score</span><span className="text-3xl font-bold tabular-nums" style={{ color: cols[c.tier] }}>{c.total}</span></div>
            <div className="mt-2 grid grid-cols-4 gap-1 text-center text-[11px]">{['0', '1 to 2', '3 to 4', '5 or more'].map((l, k) => <div key={l} className="rounded-lg py-1 font-semibold" style={{ background: cols[k], color: 'white', opacity: c.tier === k ? 1 : 0.3 }}>{l}</div>)}</div>
            <ul className="mt-2 space-y-0.5 text-sm">{c.items.map((x) => <li key={x.l} className="flex justify-between gap-2"><span>{x.l}</span><b className="tabular-nums">+{x.p}</b></li>)}</ul>
          </div>
          <Verdict tone={c.tier === 3 ? 'stop' : c.tier === 2 ? 'warn' : 'ok'} title={`${c.name} risk: ${c.risk} without prevention`}>{c.plan}{c.extended ? ' Continue heparin for 28 days after cancer surgery.' : ''}{c.tier >= 2 ? ' If the bleeding risk is high, start with devices and add heparin later.' : ''}</Verdict>
          <Verdict tone={op.abx === 'none' ? 'ok' : 'info'} title={op.abx === 'none' ? 'No antibiotic' : op.abx === 'doxy' ? 'Doxycycline 200 mg by mouth, 1 hour before' : allergy ? 'Clindamycin 900 mg + gentamicin 5 mg/kg IV' : `Cefazolin ${cefazolinG(kg)} g IV within 60 minutes before incision`}>
            {op.note} {op.abx === 'cefazolin' && !allergy && (kg >= 120 ? 'At 120 kg or more: 3 g. ' : 'Under 120 kg: 2 g. ')}
            {op.abx === 'cefazolin' && !allergy && (n > 1 ? `Doses in the operating room: ${n} (every 4 hours${ebl >= 1500 ? ', and one for blood loss of 1.5 L or more' : ''}).` : 'One dose is enough for this duration and blood loss.')}
            {op.abx === 'cefazolin' && allergy && `Gentamicin about ${Math.round(kg * 5)} mg; use an adjusted weight if far above ideal. Clindamycin repeats at 6 hours.`}
            {op.abx !== 'none' && ' Stop when the wound is closed.'}
          </Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. postop-day ───────────── */

const PO_PRESETS: { l: string; v: { day: number; signs: Sign[] } }[] = [
  { l: 'Day 8, flank pain', v: { day: 8, signs: ['flank', 'fever', 'oliguria'] } },
  { l: 'Day 1, fever only', v: { day: 1, signs: ['fever'] } },
  { l: 'Day 3, swollen belly', v: { day: 3, signs: ['fever', 'distension', 'pain'] } },
  { l: 'Hour 6, fast pulse', v: { day: 0, signs: ['bleed', 'oliguria'] } },
  { l: 'Day 14, watery leak', v: { day: 14, signs: ['watery'] } },
];
function PostopDay() {
  const [day, setDay] = useState(8);
  const [signs, setSigns] = useState<Sign[]>(['flank', 'fever', 'oliguria']);
  const ranked = rankPostop(day, signs);
  const top = ranked.slice(0, 3);
  const X = (d: number) => 132 + (Math.sqrt(d) / Math.sqrt(30)) * 220;
  return (
    <Frame id="postop-day" title="What day is it?" sub="Slide the day after a hysterectomy and switch on what you find. The windows are typical, not absolute; the ranking is a teaching model." src={['ur-fever06', 'ur-ureter20', 'ur-cuff12', 'ur-bladder22', 'ur-nerve22']}>
      <Presets items={PO_PRESETS} onPick={(p) => { setDay(p.day); setSigns(p.signs); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 268" className="h-auto w-full text-foreground" role="img" aria-label={`Typical windows of complications, day ${day} marked`}>
            <title>{`Typical windows of complications, day ${day} marked`}</title>
            {COMPS.map((c, n) => {
              const on = top.some((t) => t.c.k === c.k);
              const y = 8 + n * 19;
              return (
                <g key={c.k} opacity={on ? 1 : 0.45}>
                  <text x={128} y={y + 10} fontSize={9} textAnchor="end" fontWeight={on ? 700 : 400} fill="currentColor">{({ bleed: 'Bleeding', benign: 'Fever of surgery', nerve: 'Nerve injury', bowel: 'Bowel injury', ureter: 'Ureter injury', uti: 'Urine infection', ssi: 'Wound infection', cuff: 'Pelvic abscess', vte: 'Clot', fistula: 'Fistula', dehisce: 'Cuff opening', ileus: 'Ileus' } as Record<string, string>)[c.k]}</text>
                  <rect x={X(c.from)} y={y} width={Math.max(6, X(c.to) - X(c.from))} height={13} rx={6} fill={on ? RED : BLUE} fillOpacity={0.75} />
                </g>
              );
            })}
            <line x1={X(day)} x2={X(day)} y1={2} y2={240} stroke="currentColor" strokeWidth={2} />
            {[0, 1, 2, 5, 10, 20, 30].map((d) => <text key={d} x={X(d)} y={252} fontSize={9} textAnchor="middle" fill="currentColor">{d}</text>)}
            <text x={240} y={265} fontSize={9} textAnchor="middle" fill="currentColor" opacity={0.7}>days after surgery (early days stretched)</text>
          </svg>
          <Slider label="Day after surgery" value={day} min={0} max={30} onChange={setDay} />
          <div className="mt-2 flex flex-wrap gap-1.5">{SIGNS.map((s) => { const on = signs.includes(s.k); return <button key={s.k} type="button" aria-pressed={on} onClick={() => setSigns((o) => (on ? o.filter((k) => k !== s.k) : [...o, s.k]))} className={cn('rounded-full border px-3 py-1 text-sm transition hover:border-primary', on && 'border-primary bg-primary/10 font-semibold')}>{on ? '✓ ' : ''}{s.l}</button>; })}</div>
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          {top.length === 0 && <Verdict tone="info" title="Switch on a sign">A smooth recovery needs no test.</Verdict>}
          {top.map((t, n) => (
            <div key={t.c.k} className={cn('rounded-xl border p-3 text-sm', n === 0 && 'border-primary bg-primary/5')}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-2"><span className="font-semibold">{n + 1}. {t.c.name}</span><span className="text-xs text-muted-foreground">{t.inWindow ? 'fits the day' : `usual window day ${t.c.from} to ${t.c.to}`}</span></div>
              <div className="mt-1"><b>Test:</b> {t.c.test}.</div>
              <div className="text-muted-foreground">{t.c.act}</div>
            </div>
          ))}
          {signs.includes('fever') && <p className="text-xs text-muted-foreground">{day <= 2 ? 'In the first 48 hours fewer than 10% of fevers are infections. Atelectasis is not a cause.' : day >= 5 ? 'About 90% of fevers that start on day 5 or later are infections: wound 42%, urine 29%, lung 12%.' : 'From day 3 infection becomes likely: look at the wound, the urine and the lungs.'}</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. well-woman-planner ───────────── */

const WW_PRESETS: { l: string; v: WellIn }[] = [
  { l: '57, average risk', v: { age: 57, cervix: true, hysteroHigh: false, lastCx: 3, cxTest: 'hpv', adequate: true, lastMam: 2, lastColon: 7, active: true, packs: 0, bmi: 28, boneRisk: false, hpvDone: false, pregPossible: false } },
  { l: '19, first visit', v: { age: 19, cervix: true, hysteroHigh: false, lastCx: NEVER, cxTest: 'pap', adequate: false, lastMam: NEVER, lastColon: NEVER, active: true, packs: 0, bmi: 22, boneRisk: false, hpvDone: false, pregPossible: true } },
  { l: '32, wants a baby', v: { age: 32, cervix: true, hysteroHigh: false, lastCx: 4, cxTest: 'pap', adequate: false, lastMam: NEVER, lastColon: NEVER, active: true, packs: 0, bmi: 24, boneRisk: false, hpvDone: true, pregPossible: true } },
  { l: '68, smoker', v: { age: 68, cervix: true, hysteroHigh: false, lastCx: 4, cxTest: 'hpv', adequate: true, lastMam: 3, lastColon: NEVER, active: false, packs: 35, bmi: 21, boneRisk: true, hpvDone: false, pregPossible: false } },
];
const BARS: { l: string; a: number; b: number; c: string }[] = [
  { l: 'HPV vaccine', a: 13, b: 26, c: GREEN }, { l: 'Chlamydia test', a: 13, b: 24, c: GOLD }, { l: 'HIV, once', a: 15, b: 65, c: GOLD }, { l: 'Hepatitis C, once', a: 18, b: 79, c: GOLD },
  { l: 'Cervix', a: 21, b: 65, c: RED }, { l: 'Diabetes, BMI 25+', a: 35, b: 70, c: BLUE }, { l: 'Mammogram', a: 40, b: 74, c: RED }, { l: 'Bowel', a: 45, b: 75, c: RED },
  { l: 'Lung CT, smokers', a: 50, b: 80, c: RED }, { l: 'Zoster vaccine', a: 50, b: 90, c: GREEN }, { l: 'Bone density', a: 65, b: 90, c: BLUE }, { l: 'RSV vaccine', a: 75, b: 90, c: GREEN },
];
const yrs = (n: number) => (n >= NEVER ? 'never' : `${n} y ago`);
function LastTest({ label, value, max, onChange }: { label: string; value: number; max: number; onChange: (v: number) => void }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm"><span className="font-medium">{label}</span><span className="font-semibold tabular-nums">{yrs(value)}</span></div>
      <input type="range" style={rangeFill(Math.min(value, max + 1), 0, max + 1)} aria-label={label} aria-valuetext={yrs(value)} min={0} max={max + 1} value={value >= NEVER ? max + 1 : value} onChange={(e) => { const n = Number(e.target.value); onChange(n > max ? NEVER : n); }} className="mt-1 w-full" />
    </div>
  );
}
function WellWomanPlanner() {
  const [i, setI] = useState<WellIn>(WW_PRESETS[0].v);
  const set = <K extends keyof WellIn>(k: K) => (v: WellIn[K]) => setI((o) => ({ ...o, [k]: v }));
  const items = planVisit(i);
  const due = items.filter((x) => x.due === 'due');
  const later = items.filter((x) => x.due === 'later');
  const no = items.filter((x) => x.due === 'no');
  const X = (a: number) => 108 + ((a - 13) / 77) * 244;
  return (
    <Frame id="well-woman-planner" title="Well-woman planner" sub="Average-risk schedule. Set her age, history and last tests." src={['ur-wpsi26', 'ur-hrsa26', 'ur-hrsacx26']}>
      <Presets items={WW_PRESETS} onPick={setI} />
      <svg viewBox="0 0 360 218" className="h-auto w-full text-foreground" role="img" aria-label={`Preventive services by age, age ${i.age} marked`}>
        <title>{`Preventive services by age, age ${i.age} marked`}</title>
        {BARS.map((b, n) => { const on = i.age >= b.a && i.age <= b.b; return (
          <g key={b.l} opacity={on ? 1 : 0.4}><text x={104} y={14 + n * 16} fontSize={9.5} textAnchor="end" fontWeight={on ? 700 : 400} fill="currentColor">{b.l}</text><rect x={X(b.a)} y={5 + n * 16} width={X(b.b) - X(b.a)} height={11} rx={5} fill={b.c} /></g>); })}
        <line x1={X(i.age)} x2={X(i.age)} y1={0} y2={198} stroke="currentColor" strokeWidth={2} />
        {[13, 20, 30, 40, 50, 60, 70, 80, 90].map((a) => <text key={a} x={X(a)} y={211} fontSize={9} textAnchor="middle" fill="currentColor">{a}</text>)}
      </svg>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Slider label="Age" value={i.age} min={13} max={90} onChange={set('age')} />
          <Slider label="BMI" value={i.bmi} min={16} max={50} onChange={set('bmi')} />
          <Slider label="Smoking, pack-years" value={i.packs} min={0} max={60} onChange={set('packs')} hint="Smoking now, or stopped within 15 years" />
          <Toggle label="Cervix present" on={i.cervix} onChange={set('cervix')} />
          <Toggle label="Earlier high-grade cervical lesion" on={i.hysteroHigh} onChange={set('hysteroHigh')} />
          {(i.cervix || i.hysteroHigh) && (
            <>
              <Segmented label="Last cervical test" value={i.cxTest} onChange={set('cxTest')} options={[{ v: 'pap', l: 'Cytology' }, { v: 'hpv', l: 'HPV or cotest' }]} />
              <LastTest label="When (normal result)" value={i.lastCx} max={12} onChange={set('lastCx')} />
              {i.age > 65 && <Toggle label="Adequate normal tests before 65" on={i.adequate} onChange={set('adequate')} />}
            </>
          )}
          <LastTest label="Last mammogram" value={i.lastMam} max={10} onChange={set('lastMam')} />
          <LastTest label="Last colonoscopy" value={i.lastColon} max={12} onChange={set('lastColon')} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Sexually active" on={i.active} onChange={set('active')} />
            <Toggle label="HPV series complete" on={i.hpvDone} onChange={set('hpvDone')} />
            <Toggle label="Pregnancy possible" on={i.pregPossible} onChange={set('pregPossible')} />
            <Toggle label="Fracture risk factor" on={i.boneRisk} onChange={set('boneRisk')} />
          </div>
        </div>
        <div className="min-w-0" aria-live="polite">
          <div className="font-semibold">Due today ({due.length})</div>
          <ul className="mt-1 space-y-1.5">{due.map((x) => <Line key={x.name} title={x.name} mark="due" tone={GREEN}>{x.why} <Cite ids={[x.src]} /></Line>)}</ul>
          {later.length > 0 && <><div className="mt-3 font-semibold">Up to date</div><ul className="mt-1 space-y-1.5">{later.map((x) => <Line key={x.name} title={x.name} mark="later" tone={BLUE}>{x.why} <Cite ids={[x.src]} /></Line>)}</ul></>}
          <div className="mt-3 font-semibold">Not needed</div>
          <ul className="mt-1 space-y-1.5">{no.map((x) => <Line key={x.name} title={x.name} mark="skip" tone="hsl(220 10% 55%)">{x.why} <Cite ids={[x.src]} /></Line>)}</ul>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. dyspareunia-path ───────────── */

const ZONES: { k: Site; l: string; x: number; y: number; how: string }[] = [
  { k: 'vestibule', l: 'Entrance (vestibule)', x: 150, y: 226, how: 'Touch with a cotton swab around the clock.' },
  { k: 'muscle', l: 'Pelvic floor muscle', x: 218, y: 206, how: 'One finger, press the levator at 5 and 7 o\'clock.' },
  { k: 'vagina', l: 'Vaginal wall', x: 178, y: 170, how: 'Look at color, folds and discharge; test the pH.' },
  { k: 'uterosacral', l: 'Behind the cervix', x: 236, y: 118, how: 'Rectovaginal exam: feel for nodules.' },
  { k: 'adnexa', l: 'Ovary and side wall', x: 172, y: 50, how: 'Two hands, then ultrasound.' },
  { k: 'bladder', l: 'Bladder base', x: 122, y: 134, how: 'Press the front wall upward.' },
];
const PF: { k: PainFlag; l: string }[] = [{ k: 'meno', l: 'After menopause' }, { k: 'birth', l: 'Recent birth or breastfeeding' }, { k: 'cyclic', l: 'Worse before periods' }, { k: 'white', l: 'White, crinkled skin' }, { k: 'discharge', l: 'New discharge' }, { k: 'fear', l: 'Tampons impossible, fear first' }];
const DY_PRESETS: { l: string; v: { site: Site; flags: PainFlag[] } }[] = [
  { l: '61, burning', v: { site: 'vestibule', flags: ['meno'] } }, { l: '26, swab pain', v: { site: 'vestibule', flags: [] } }, { l: '31, deep, cyclic', v: { site: 'uterosacral', flags: ['cyclic'] } }, { l: '23, never possible', v: { site: 'muscle', flags: ['fear'] } },
];
function DyspareuniaPath() {
  const [site, setSite] = useState<Site>('vestibule');
  const [flags, setFlags] = useState<PainFlag[]>(['meno']);
  const r = rankPain(site, flags).slice(0, 3);
  const z = ZONES.find((x) => x.k === site) ?? ZONES[0];
  return (
    <Frame id="dyspareunia-path" title="Map the pain" sub="Tap the point that reproduces her pain, then add what the history says. The ranking is a teaching model." src={['ur-aafpdysp21', 'ur-aafpfsd25', 'ur-gsm25']}>
      <Presets items={DY_PRESETS} onPick={(p) => { setSite(p.site); setFlags(p.flags); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 262" className="h-auto w-full text-foreground" role="img" aria-label={`Pelvis in side section, pain point: ${z.l}`}>
            <title>{`Pelvis in side section, pain point: ${z.l}`}</title>
            <path d="M286 14 C328 50 334 120 306 168 L294 158 C312 118 308 64 272 28 Z" fill={BONE} stroke="currentColor" strokeOpacity={0.35} />
            <ellipse cx={84} cy={146} rx={13} ry={25} transform="rotate(-35 84 146)" fill={BONE} stroke="currentColor" strokeOpacity={0.35} />
            <path d="M262 40 C276 90 274 150 246 196 L262 240" fill="none" stroke="hsl(25 45% 55%)" strokeOpacity={0.55} strokeWidth={18} strokeLinecap="round" />
            <ellipse cx={122} cy={118} rx={36} ry={24} transform="rotate(-20 122 118)" fill="hsl(200 75% 60%)" fillOpacity={0.45} stroke="currentColor" strokeOpacity={0.35} />
            <path d="M150 228 C160 190 186 150 214 122" fill="none" stroke={TISSUE} strokeWidth={17} strokeLinecap="round" /><path d="M150 228 C160 190 186 150 214 122" fill="none" stroke="hsl(var(--background))" strokeWidth={4} />
            <path d="M222 128 C214 118 208 112 196 104 C170 90 140 78 146 58 C152 40 190 44 206 66 C218 82 228 100 236 114 Z" fill={TISSUE} stroke="currentColor" strokeOpacity={0.4} />
            <ellipse cx={176} cy={34} rx={14} ry={10} fill="hsl(40 45% 80%)" stroke="currentColor" strokeOpacity={0.4} />
            <path d="M104 178 C140 206 190 214 250 196" fill="none" stroke="hsl(5 55% 50%)" strokeWidth={7} strokeOpacity={0.6} strokeLinecap="round" />
            <g fontSize={9.5} fill="currentColor" opacity={0.75}><text x={104} y={112}>bladder</text><text x={160} y={70}>uterus</text><text x={278} y={110}>rectum</text><text x={196} y={36}>ovary</text><text x={62} y={186}>levator</text></g>
            {ZONES.map((s) => { const on = s.k === site; return (
              <g key={s.k} role="button" tabIndex={0} aria-label={`Pain at: ${s.l}`} aria-pressed={on} className="cursor-pointer" onClick={() => setSite(s.k)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSite(s.k); } }}>
                <circle cx={s.x} cy={s.y} r={17} fill="white" fillOpacity={0} /><circle cx={s.x} cy={s.y} r={on ? 11 : 8} fill={on ? RED : 'hsl(var(--card))'} fillOpacity={on ? 0.9 : 0.8} stroke={on ? 'white' : RED} strokeWidth={2} /><text x={s.x} y={s.y + 4} textAnchor="middle" fontSize={12} fontWeight={800} fill={on ? 'white' : RED}>{on ? '!' : '+'}</text>
              </g>); })}
          </svg>
          <div className="flex flex-wrap gap-1.5">{ZONES.map((s) => <button key={s.k} type="button" aria-pressed={site === s.k} onClick={() => setSite(s.k)} className={cn('rounded-full border px-3 py-1 text-xs transition hover:border-primary', site === s.k && 'border-primary bg-primary/10 font-semibold')}>{s.l}</button>)}</div>
          <p className="mt-2 text-sm"><b>How to test it:</b> {z.how}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">{PF.map((f) => <Toggle key={f.k} label={f.l} on={flags.includes(f.k)} onChange={(v) => setFlags((o) => (v ? [...o.filter((x) => x !== f.k), f.k] : o.filter((x) => x !== f.k)))} />)}</div>
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          {r.map(({ c }, n) => (
            <div key={c.k} className={cn('rounded-xl border p-3 text-sm', n === 0 && 'border-primary bg-primary/5')}>
              <div className="font-semibold">{n + 1}. {c.name}</div>
              <div className="mt-1"><b>Clue:</b> {c.clue}</div><div><b>Test:</b> {c.test}</div><div className="text-muted-foreground"><b>Treat:</b> {c.treat}</div>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Order of the exam: look, swab, one finger, two hands, speculum last. She can stop it at any point. Ask everyone about past or present coercion.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 11. assault-care ───────────── */

const AS_PRESETS: { l: string; v: AssaultIn }[] = [
  { l: '20 h, age 22', v: { hours: 20, kg: 63, age: 22, pregnant: false, canConceive: true, hepB: true, hpv: false, hivRisk: true, strangled: false, drugged: false } },
  { l: '80 h, age 18', v: { hours: 80, kg: 64, age: 18, pregnant: false, canConceive: true, hepB: true, hpv: true, hivRisk: true, strangled: false, drugged: false } },
  { l: '9 h, pregnant', v: { hours: 9, kg: 78, age: 29, pregnant: true, canConceive: true, hepB: false, hpv: true, hivRisk: true, strangled: true, drugged: false } },
  { l: '14 h, memory gap', v: { hours: 14, kg: 152, age: 35, pregnant: false, canConceive: true, hepB: false, hpv: false, hivRisk: true, strangled: false, drugged: true } },
];
const WINDOWS = [{ l: 'Blood for drugs', h: 24 }, { l: 'HIV prophylaxis', h: 72 }, { l: 'Emergency contraception', h: 120 }, { l: 'Evidence kit', h: 120 }];
function AssaultCare() {
  const [i, setI] = useState<AssaultIn>(AS_PRESETS[0].v);
  const set = <K extends keyof AssaultIn>(k: K) => (v: AssaultIn[K]) => setI((o) => ({ ...o, [k]: v }));
  const r = assaultPlan(i);
  const X = (h: number) => 128 + (h / 168) * 222;
  const M = { give: { l: 'give', c: GREEN }, ask: { l: 'offer', c: BLUE }, skip: { l: 'no', c: 'hsl(220 10% 55%)' } };
  return (
    <Frame id="assault-care" title="Care after sexual assault" sub="Injuries first. Then the clocks, the medicines and the dates. Every step is her choice." src={['ur-cdcassault', 'ur-npep25', 'ur-spr24ec', 'ur-uwforensic', 'ur-strang17']}>
      <Presets items={AS_PRESETS} onPick={setI} />
      <svg viewBox="0 0 360 112" className="h-auto w-full text-foreground" role="img" aria-label={`Time windows, ${i.hours} hours since the assault`}>
        <title>{`Time windows, ${i.hours} hours since the assault`}</title>
        {WINDOWS.map((w, n) => { const open = i.hours <= w.h; return (
          <g key={w.l}><text x={124} y={18 + n * 20} fontSize={9.5} textAnchor="end" fill="currentColor">{w.l}</text><rect x={X(0)} y={8 + n * 20} width={X(w.h) - X(0)} height={13} rx={6} fill={open ? GREEN : 'hsl(220 10% 60%)'} fillOpacity={open ? 0.85 : 0.4} /><text x={X(w.h) + 4} y={18 + n * 20} fontSize={9} fill="currentColor">{open ? `${w.h - i.hours} h left` : 'closed'}</text></g>); })}
        <line x1={X(i.hours)} x2={X(i.hours)} y1={2} y2={90} stroke={RED} strokeWidth={2.5} />
        {[0, 24, 72, 120, 168].map((h) => <text key={h} x={X(h)} y={104} fontSize={9} textAnchor="middle" fill="currentColor">{`${h} h`}</text>)}
      </svg>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <Slider label="Hours since the assault" value={i.hours} min={1} max={168} unit=" h" onChange={set('hours')} />
          <Slider label="Weight" value={i.kg} min={35} max={180} unit=" kg" onChange={set('kg')} />
          <Slider label="Age" value={i.age} min={13} max={80} onChange={set('age')} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Contact with HIV risk" on={i.hivRisk} onChange={set('hivRisk')} hint="Source positive or unknown" />
            <Toggle label="Strangled" on={i.strangled} onChange={set('strangled')} />
            <Toggle label="Pregnancy possible" on={i.canConceive} onChange={(v) => setI((o) => ({ ...o, canConceive: v, pregnant: v && o.pregnant }))} />
            <Toggle label="Pregnancy test positive" on={i.pregnant} onChange={(v) => setI((o) => ({ ...o, pregnant: v, canConceive: v || o.canConceive }))} />
            <Toggle label="Hepatitis B immune" on={i.hepB} onChange={set('hepB')} />
            <Toggle label="HPV series complete" on={i.hpv} onChange={set('hpv')} />
            <Toggle label="Memory gap, drugging suspected" on={i.drugged} onChange={set('drugged')} />
          </div>
          <Verdict tone="info" title="Before any drug">Private room, an advocate, consent step by step. Baseline: pregnancy test, HIV, hepatitis B, syphilis, creatinine, liver enzymes, and NAAT from the sites involved. Results do not delay treatment.</Verdict>
          {r.minor && <Verdict tone="warn" title="Under 18">A report to child protection is required. Involve a team trained in adolescent care, and tell her first what you must share.</Verdict>}
        </div>
        <div className="min-w-0" aria-live="polite">
          <ul className="space-y-1.5">{r.items.map((x) => <Line key={x.name} title={x.name} mark={M[x.on].l} tone={M[x.on].c}><span className="font-medium text-foreground">{x.dose}.</span> {x.why}</Line>)}</ul>
          <div className="mt-3 font-semibold">Follow-up</div>
          <ol className="mt-1 divide-y rounded-xl border text-sm">{r.follow.map((f) => <li key={`${f.when}${f.what}`} className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2 px-3 py-1.5"><b>{f.when}</b><span>{f.what}</span></li>)}</ol>
          <div className="mt-2 flex justify-end"><Button variant="outline" onClick={() => setI(AS_PRESETS[0].v)}><RotateCcw className="h-4 w-4" /> Reset</Button></div>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_UR: Record<string, () => ReactElement> = {
  'popq-lab': () => <PopqLab />,
  'bladder-lab': () => <BladderLab />,
  'diary-reader': () => <DiaryReader />,
  'ui-ladder': () => <UiLadder />,
  'ureter-map': () => <UreterMap />,
  'hysteroscopy-fluid': () => <HysteroFluid />,
  'vte-antibiotic': () => <VteAntibiotic />,
  'postop-day': () => <PostopDay />,
  'well-woman-planner': () => <WellWomanPlanner />,
  'dyspareunia-path': () => <DyspareuniaPath />,
  'assault-care': () => <AssaultCare />,
};
