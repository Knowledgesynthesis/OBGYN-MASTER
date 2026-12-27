/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  FINDINGS, GROWTH, anemiaGrade, bleedPlan, boneAgeDelta, cleftCm, clamp, develop, ductCall, gnrhTest, growthCurve, hpvPlan, massCall, obstruct, pbac, prepubRank, pubertyCall, readGnrh, septumAngle, taper,
  type AxisIn, type BleedIn, type Block, type DuctIn, type Finding, type GrowthKind, type MassIn, type PubertyIn, type SexIn,
} from '@/lib/clinical/ag';

const PINK = 'hsl(330 65% 55%)';
const PURPLE = 'hsl(265 60% 60%)';
const GREEN = 'hsl(155 60% 42%)';
const ORANGE = 'hsl(28 85% 52%)';
const RED = 'hsl(350 72% 50%)';
const BLUE = 'hsl(215 70% 55%)';
const MUSCLE = 'hsl(12 48% 64%)';
const BLOOD = 'hsl(350 60% 34%)';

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
function List({ items, title }: { items: string[]; title: string }) {
  return (
    <div className="mt-3">
      <div className="text-sm font-semibold">{title}</div>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{items.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  );
}

/* ───────────── 1. puberty-timeline ───────────── */
type Ev = 'thel' | 'pub' | 'spurt' | 'men';
const EVS: { k: Ev; l: string; lo: number; mean: number; hi: number; open: boolean; hue: number; dflt: number }[] = [
  { k: 'thel', l: 'Breast onset', lo: 8, mean: 10.2, hi: 13, open: false, hue: 330, dflt: 10.2 },
  { k: 'pub', l: 'Pubic hair', lo: 8, mean: 11.6, hi: 14, open: true, hue: 265, dflt: 11.6 },
  { k: 'spurt', l: 'Peak growth', lo: 9.5, mean: 11.5, hi: 13.5, open: false, hue: 155, dflt: 11.5 },
  { k: 'men', l: 'First period', lo: 11, mean: 12.6, hi: 15, open: false, hue: 350, dflt: 12.6 },
];
const PT: { l: string; v: PubertyIn }[] = [
  { l: 'Average girl, 13', v: { age: 13, thel: 10.2, pub: 11.6, spurt: 11.5, men: 12.6, rapid: false } },
  { l: 'Toddler with breast tissue', v: { age: 1.6, thel: 1.2, pub: null, spurt: null, men: null, rapid: false } },
  { l: '6-year-old, fast change', v: { age: 6.5, thel: 5.8, pub: 6.3, spurt: 6.4, men: null, rapid: true } },
  { l: '7½, slow', v: { age: 7.8, thel: 7.5, pub: null, spurt: null, men: null, rapid: false } },
  { l: 'Bleeding, no breast', v: { age: 5, thel: null, pub: null, spurt: null, men: 5, rapid: false } },
  { l: '14, nothing yet', v: { age: 14, thel: null, pub: 13, spurt: null, men: null, rapid: false } },
  { l: '16, no period, no hair', v: { age: 16, thel: 10.5, pub: null, spurt: 11.8, men: null, rapid: false } },
];
function PubertyTimeline() {
  const [s, setS] = useState<PubertyIn>(PT[0].v);
  const out = pubertyCall(s);
  const setAge = (age: number) => setS((p) => ({ ...p, age, thel: p.thel === null ? null : Math.min(p.thel, age), pub: p.pub === null ? null : Math.min(p.pub, age), spurt: p.spurt === null ? null : Math.min(p.spurt, age), men: p.men === null ? null : Math.min(p.men, age) }));
  return (
    <Frame id="puberty-timeline" title="Puberty timeline" sub="Set her age and when each event happened. The chart shows the usual window and names the pattern." src={['ag-es26', 'ag-aafp25', 'ag-female', 'ag-msd', 'ag-aap16', 'ag-harrington22']}>
      <Presets items={PT} onPick={setS} />
      <Plot w={380} h={230} x={[0, 17]} y={[0, 4]} xTicks={[2, 4, 6, 8, 10, 12, 14, 16]} xLabel="Age (years)" title="Ages of the four events of puberty against their usual windows" pad={{ l: 74, r: 10, t: 14, b: 36 }}>
        {(sx, sy) => (
          <>
            {EVS.map((e, i) => {
              const y = sy(3.5 - i);
              const v = s[e.k];
              return (
                <g key={e.k}>
                  <text x={68} y={y + 3} textAnchor="end" fontSize={10.5} fill="currentColor">{e.l}</text>
                  <rect x={sx(e.lo)} y={y - 10} width={sx(e.hi) - sx(e.lo)} height={20} rx={6} fill={`hsl(${e.hue} 60% 55% / .22)`} stroke={`hsl(${e.hue} 55% 50% / .6)`} strokeDasharray={e.open ? '4 3' : undefined} />
                  <line x1={sx(e.mean)} x2={sx(e.mean)} y1={y - 10} y2={y + 10} stroke={`hsl(${e.hue} 60% 45%)`} strokeWidth={2} />
                  {v !== null
                    ? <g><circle cx={sx(v)} cy={y} r={6.5} fill={`hsl(${e.hue} 70% 48%)`} stroke="hsl(var(--background))" strokeWidth={2} /><text x={sx(v)} y={y - 13} textAnchor="middle" fontSize={9} fill="currentColor">{`${v.toFixed(1)}, ${out.flags[e.k]}`}</text></g>
                    : <text x={sx(1)} y={y + 3} fontSize={9} fill="currentColor" className="text-muted-foreground">{out.flags[e.k]}</text>}
                </g>
              );
            })}
            <line x1={sx(s.age)} x2={sx(s.age)} y1={sy(4)} y2={sy(0)} stroke="currentColor" strokeWidth={1.5} strokeDasharray="5 3" />
            <text x={clamp(sx(s.age), 90, 350)} y={11} textAnchor="middle" fontSize={9.5} fill="currentColor" fontWeight={600}>now</text>
          </>
        )}
      </Plot>
      <p className="mb-3 text-xs text-muted-foreground">Bars run from the early limit to the age for action; the line marks the US mean. Pubic hair has no agreed late limit, so its bar is dashed.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Age now" min={1} max={17} step={0.1} value={s.age} onChange={setAge} unit=" y" />
        <Toggle label="Fast tempo" hint="stage 3 within 6 months, or growth over 6 cm a year" on={s.rapid} onChange={(rapid) => setS({ ...s, rapid })} />
        {EVS.map((e) => {
          const v = s[e.k];
          return (
            <div key={e.k} className="rounded-xl border p-2">
              <Toggle label={`${e.l}: ${v === null ? 'not yet' : 'has happened'}`} on={v !== null} onChange={(on) => setS({ ...s, [e.k]: on ? Math.min(e.dflt, s.age) : null })} />
              {v !== null && <div className="mt-2"><Slider label="At age" min={0.5} max={Math.max(1, s.age)} step={0.1} value={Math.min(v, Math.max(1, s.age))} onChange={(x) => setS({ ...s, [e.k]: Math.min(x, s.age) })} unit=" y" /></div>}
            </div>
          );
        })}
      </div>
      <div className="mt-4"><Verdict tone={out.tone} title={out.title}>{out.why.join(' ')}</Verdict></div>
      <List title="Next" items={out.next} />
    </Frame>
  );
}

/* ───────────── 2. gnrh-test ───────────── */
const GN: { l: string; v: AxisIn }[] = [
  { l: 'Premature thelarche', v: { drive: 8, autonomous: 0, treated: false } },
  { l: 'Central precocious', v: { drive: 70, autonomous: 0, treated: false } },
  { l: 'Ovarian cyst or tumor', v: { drive: 5, autonomous: 80, treated: false } },
  { l: 'Central, on treatment', v: { drive: 70, autonomous: 0, treated: true } },
];
function GnrhTest() {
  const [s, setS] = useState<AxisIn>(GN[1].v);
  const g = useMemo(() => gnrhTest(s), [s]);
  const r = readGnrh(g.lh0, g.peak, g.ratio, g.e2, s.treated);
  const top = Math.max(15, Math.ceil(g.peak / 5) * 5);
  return (
    <Frame id="gnrh-test" title="GnRH stimulation test" sub="Turn the hypothalamus up, or add estrogen from elsewhere, and watch LH and FSH answer the injection." src={['ag-es26', 'ag-gnrh23', 'ag-cppview24', 'ag-aap16', 'ag-fensolvi']}>
      <Presets items={GN} onPick={setS} />
      <Plot x={[0, 120]} y={[0, top]} xTicks={[0, 30, 60, 90, 120]} yTicks={[0, 5, 10, 15, 20, 25, 30].filter((v) => v <= top)} xLabel="Minutes after GnRH" yLabel="IU/L" title="LH and FSH after a GnRH injection">
        {(sx, sy) => (
          <>
            <line x1={sx(0)} x2={sx(120)} y1={sy(5)} y2={sy(5)} stroke={ORANGE} strokeDasharray="5 3" strokeWidth={1.5} />
            <text x={sx(119)} y={sy(5) - 4} textAnchor="end" fontSize={9.5} fill={ORANGE}>LH 5: central</text>
            <path d={pathOf(g.pts.map((p) => [p.t, p.lh]), sx, sy)} fill="none" stroke={PINK} strokeWidth={3} />
            <path d={pathOf(g.pts.map((p) => [p.t, p.fsh]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.5} strokeDasharray="7 3" />
          </>
        )}
      </Plot>
      <div className="mb-3 flex gap-4 text-xs"><span><b style={{ color: PINK }}>solid</b> LH</span><span><b style={{ color: BLUE }}>dashed</b> FSH</span><span className="text-muted-foreground">model curves</span></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Hypothalamic GnRH drive" min={0} max={100} value={s.drive} onChange={(drive) => setS({ ...s, drive })} unit="%" />
        <Slider label="Estrogen made outside the axis" min={0} max={100} value={s.autonomous} onChange={(autonomous) => setS({ ...s, autonomous })} unit="%" />
        <Toggle label="On a long-acting GnRH agonist" on={s.treated} onChange={(treated) => setS({ ...s, treated })} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Basal LH" value={`${g.lh0.toFixed(2)} IU/L`} />
        <Stat label="Peak LH" value={`${g.peak.toFixed(1)} IU/L`} />
        <Stat label="LH:FSH at 30 min" value={g.ratio.toFixed(2)} />
        <Stat label="Estradiol" value={`${g.e2.toFixed(0)} pg/mL`} />
      </div>
      <div className="mt-3"><Verdict tone={r.tone} title={r.title}>{r.why}</Verdict></div>
      <p className="mt-2 text-sm"><b>Next:</b> {r.next}</p>
    </Frame>
  );
}

/* ───────────── 3. growth-puberty ───────────── */
const GCOL: Record<GrowthKind, string> = { normal: 'hsl(210 8% 55%)', early: RED, treated: GREEN, delay: BLUE, turner: PURPLE };
const GTXT: Record<GrowthKind, string> = {
  normal: 'Peak velocity near 8.3 cm a year at 11.5, about 6 months to a year before the first period. Growth is about 99% complete at a bone age of 15.',
  early: 'Tall as a child, short as an adult. Estrogen speeds growth, but it matures the growth plates faster still, so the curve stops early.',
  treated: 'A GnRH agonist drops velocity back to a childhood rate and lets bone age wait. The height benefit is agreed only when onset was before 6 years; from 6 to 8 it varies, after 8 there is none. Stop at about 10 to 11 years or a bone age of 11 to 12.',
  delay: 'Bone age runs behind age, so growth time is left over. Velocity stays normal for the bone age. Adult height is near the family target.',
  turner: 'Low velocity in childhood and no spurt without estrogen. Growth hormone 45 to 50 mcg/kg/day and low-dose estradiol at 11 to 12 change this curve. Short girl with no puberty: send a karyotype.',
};
function GrowthPuberty() {
  const [kind, setKind] = useState<GrowthKind>('early');
  const [view, setView] = useState<'v' | 'h' | 'ba'>('v');
  const [age, setAge] = useState(7.3);
  const [bone, setBone] = useState(9.8);
  const c = useMemo(() => growthCurve(kind), [kind]);
  const n = useMemo(() => growthCurve('normal'), []);
  const at = c[clamp(Math.round(age * 10), 0, 180)];
  const nat = n[clamp(Math.round(age * 10), 0, 180)];
  const range: [number, number] = view === 'v' ? [0, 12] : view === 'h' ? [70, 175] : [0, 18];
  const from = 20;
  const d = boneAgeDelta(age, bone);
  return (
    <Frame id="growth-puberty" title="Growth and bone age by pattern" sub="Pick a pattern and compare it with the average girl (gray, dashed)." src={['ag-es26', 'ag-female', 'ag-carel09', 'ag-cppreview19', 'ag-turner24', 'ag-harrington22']}>
      <div className="grid gap-3">
        <Segmented value={kind} onChange={setKind} label="Pattern" options={[{ v: 'normal', l: 'Average' }, { v: 'early', l: 'Early' }, { v: 'treated', l: 'Early, treated' }, { v: 'delay', l: 'Delay' }, { v: 'turner', l: 'Turner' }]} />
        <Segmented value={view} onChange={setView} options={[{ v: 'v', l: 'Velocity' }, { v: 'h', l: 'Height' }, { v: 'ba', l: 'Bone age' }]} />
      </div>
      <div className="mt-3">
        <Plot x={[2, 18]} y={range} xTicks={[2, 4, 6, 8, 10, 12, 14, 16, 18]} yTicks={view === 'v' ? [0, 2, 4, 6, 8, 10, 12] : view === 'h' ? [80, 100, 120, 140, 160] : [0, 4, 8, 12, 16]} xLabel="Age (years)" yLabel={view === 'v' ? 'cm per year' : view === 'h' ? 'Height (cm)' : 'Bone age (years)'} title={`${GROWTH[kind].name}: ${view === 'v' ? 'height velocity' : view === 'h' ? 'height' : 'bone age'} by age`}>
          {(sx, sy) => (
            <>
              <path d={pathOf(n.slice(from).map((p) => [p.t, clamp(p[view], range[0], range[1])]), sx, sy)} fill="none" stroke={GCOL.normal} strokeWidth={2} strokeDasharray="5 4" />
              <path d={pathOf(c.slice(from).map((p) => [p.t, clamp(p[view], range[0], range[1])]), sx, sy)} fill="none" stroke={GCOL[kind]} strokeWidth={3} />
              <line x1={sx(age)} x2={sx(age)} y1={sy(range[0])} y2={sy(range[1])} stroke="currentColor" strokeOpacity={0.4} strokeDasharray="3 3" />
              <circle cx={sx(at.t)} cy={sy(clamp(at[view], range[0], range[1]))} r={5} fill={GCOL[kind]} stroke="hsl(var(--background))" strokeWidth={2} />
            </>
          )}
        </Plot>
      </div>
      <p className="mb-2 text-xs text-muted-foreground">Model curves shaped from the published milestones; not a growth chart for plotting a patient.</p>
      <Slider label="Read the curve at age" min={2} max={18} step={0.1} value={age} onChange={setAge} unit=" y" />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Velocity" value={`${at.v.toFixed(1)} cm/y`} /><Stat label="Height vs average" value={`${at.h - nat.h >= 0 ? '+' : ''}${(at.h - nat.h).toFixed(1)} cm`} />
        <Stat label="Model bone age" value={`${at.ba.toFixed(1)} y`} /><Stat label="Adult height vs average" value={`${c[180].h - n[180].h >= 0 ? '+' : ''}${(c[180].h - n[180].h).toFixed(0)} cm`} />
      </div>
      <div className="mt-3"><Verdict tone={kind === 'normal' || kind === 'delay' ? 'ok' : kind === 'treated' ? 'info' : 'warn'} title={GROWTH[kind].name}>{GTXT[kind]}</Verdict></div>
      <div className="mt-4 rounded-xl border p-3">
        <Slider label="Bone age on her film" min={2} max={17} step={0.1} value={bone} onChange={setBone} unit=" y" />
        <p className="mt-2 text-sm" aria-live="polite"><b>Bone age minus age: {bone.toFixed(1)} − {age.toFixed(1)} = {d > 0 ? '+' : ''}{d.toFixed(1)} years.</b> {d >= 2 ? 'Clearly advanced: sex steroids have been acting for a while. Measure LH and estradiol, and 17-hydroxyprogesterone if there is hair or odor.' : d >= 1 ? 'Mildly advanced: common in premature adrenarche and obesity. Read it with velocity.' : d <= -1.5 ? 'Delayed: constitutional delay, undernutrition, chronic disease, hypothyroidism, growth hormone deficiency or Turner syndrome.' : 'Close to her age.'}</p>
      </div>
    </Frame>
  );
}

/* ───────────── shared schematic: uterus, tubes, ovaries, kidneys in coronal section ───────────── */
const HALF = 'M94 92 C102 68 146 72 157 98 L174 200 L174 234 L138 234 L135 200 Z';
const HALF_CAV = 'M110 98 L138 97 L162 200 L162 232 L150 232 L148 200 Z';
function HalfUterus({ mirror, rudiment, blood }: { mirror?: boolean; rudiment?: boolean; blood?: boolean }) {
  return (
    <g transform={mirror ? 'translate(360 0) scale(-1 1)' : undefined}>
      {rudiment
        ? <g><path d="M96 98 C100 82 132 84 136 104 C138 122 108 126 98 112 Z" fill={MUSCLE} stroke="currentColor" strokeOpacity={0.5} />{blood && <ellipse cx={116} cy={105} rx={11} ry={8} fill={BLOOD} />}</g>
        : <g><path d={HALF} fill={MUSCLE} stroke="currentColor" strokeOpacity={0.5} /><path d={HALF_CAV} fill={blood ? BLOOD : 'hsl(345 60% 86%)'} /></g>}
    </g>
  );
}
function Adnexa({ mirror, tube, testis, streak }: { mirror?: boolean; tube: boolean; testis?: boolean; streak?: boolean }) {
  return (
    <g transform={mirror ? 'translate(360 0) scale(-1 1)' : undefined}>
      {tube && <path d="M98 92 C76 74 44 84 46 112 M46 112 l-7 7 M46 112 l0 9 M46 112 l7 7" fill="none" stroke={PINK} strokeWidth={5} strokeLinecap="round" />}
      {streak ? <path d="M52 138 L82 134" stroke="currentColor" strokeOpacity={0.6} strokeWidth={5} strokeLinecap="round" />
        : <ellipse cx={66} cy={137} rx={testis ? 14 : 17} ry={testis ? 17 : 11} fill={testis ? 'hsl(215 45% 68%)' : 'hsl(42 60% 74%)'} stroke="currentColor" strokeOpacity={0.5} />}
    </g>
  );
}
function Kidney({ x, missing }: { x: number; missing?: boolean }) {
  const right = x > 180;
  return (
    <g>
      <path transform={`translate(${x} 34) scale(${right ? 1 : -1} 1)`} d="M-6 -20 C18 -26 20 24 -4 20 C-14 16 -4 6 -6 0 C-8 -6 -16 -14 -6 -20 Z" fill={missing ? 'none' : 'hsl(8 45% 48%)'} stroke="currentColor" strokeOpacity={missing ? 0.7 : 0.4} strokeDasharray={missing ? '3 3' : undefined} />
      <text x={x} y={68} textAnchor="middle" fontSize={9} fill="currentColor" className="text-muted-foreground">{missing ? 'check kidney' : 'kidney'}</text>
    </g>
  );
}

/* ───────────── 4. duct-builder ───────────── */
const base: DuctIn = { left: 'full', right: 'full', fusion: 100, septum: 0, outlet: 'open', functional: false };
const DB: { l: string; v: DuctIn }[] = [
  { l: 'Normal', v: base }, { l: 'Septate', v: { ...base, septum: 3 } }, { l: 'Bicornuate', v: { ...base, fusion: 45 } }, { l: 'Didelphys', v: { ...base, fusion: 0, septum: 5 } },
  { l: 'OHVIRA', v: { ...base, fusion: 0, septum: 5, outlet: 'hemi' } }, { l: 'Unicornuate + horn', v: { ...base, right: 'rudiment', functional: true } }, { l: 'MRKH', v: { ...base, left: 'absent', right: 'absent' } },
];
const DOPT = [{ v: 'full' as const, l: 'Complete' }, { v: 'rudiment' as const, l: 'Stops early' }, { v: 'absent' as const, l: 'Absent' }];
function DuctBuilder() {
  const [s, setS] = useState<DuctIn>(DB[1].v);
  const both = s.left === 'full' && s.right === 'full';
  const none = s.left !== 'full' && s.right !== 'full';
  const apart = both && s.fusion <= 5;
  const cleft = cleftCm(s.fusion);
  const out = ductCall(s);
  const cl = clamp(cleft, 0, 5) * 18;
  const tip = Math.min(196, 95 + cl + clamp(s.septum, 0, 5) * 20);
  const hemi = apart && s.outlet === 'hemi';
  const trans = both && s.outlet === 'transverse' && !apart;
  const horn = s.left === 'rudiment' || s.right === 'rudiment';
  const label = `Schematic of the internal tract: ${out.name}`;
  return (
    <Frame id="duct-builder" title="Duct builder" sub="Two ducts must grow, fuse and lose the wall between them. Break any step and see what forms." src={['ag-asrm21', 'ag-septum24', 'ag-chanprev', 'ag-chanout', 'ag-acog728', 'ag-endotext']}>
      <Presets items={DB} onPick={setS} />
      <svg viewBox="0 0 360 300" className="h-auto w-full" role="img" aria-label={label}>
        <title>{label}</title>
        <Kidney x={34} missing={none || s.left !== 'full'} /><Kidney x={326} missing={none || s.right !== 'full' || hemi} />
        <Adnexa tube={s.left !== 'absent'} /><Adnexa mirror tube={s.right !== 'absent'} />
        {!none && <rect x={both ? 140 : s.left === 'full' ? 134 : 182} y={232} width={both ? 80 : 44} height={54} rx={6} fill="hsl(340 55% 80% / .55)" stroke="currentColor" strokeOpacity={0.4} />}
        {none && <g><path d="M140 270 L140 286 L220 286 L220 270" fill="hsl(340 55% 80% / .5)" stroke="currentColor" strokeOpacity={0.5} /><text x={180} y={262} textAnchor="middle" fontSize={10} fill="currentColor">short or no upper vagina</text></g>}
        {both && !apart && (
          <g>
            <path d={`M96 92 C108 64 166 64 180 ${74 + cl} C194 64 252 64 264 92 L208 200 L208 234 L152 234 L152 200 Z`} fill={MUSCLE} stroke="currentColor" strokeOpacity={0.5} />
            <path d={`M116 97 L180 ${tip} L244 97 L190 200 L190 232 L170 232 L170 200 Z`} fill="hsl(345 60% 86%)" />
            {s.septum > 0.2 && cl < 60 && <g stroke={BLUE} strokeWidth={1.2}><line x1={116} x2={244} y1={97 + cl} y2={97 + cl} strokeDasharray="4 3" /><line x1={180} x2={180} y1={97 + cl} y2={tip} strokeWidth={2} /></g>}
          </g>
        )}
        {(apart || s.left !== 'full' || s.right !== 'full') && s.left !== 'absent' && <HalfUterus rudiment={s.left === 'rudiment'} blood={s.left === 'rudiment' && s.functional} />}
        {(apart || s.left !== 'full' || s.right !== 'full') && s.right !== 'absent' && <HalfUterus mirror rudiment={s.right === 'rudiment'} blood={(s.right === 'rudiment' && s.functional) || hemi} />}
        {apart && <line x1={180} x2={180} y1={232} y2={hemi ? 270 : 284} stroke="currentColor" strokeWidth={4} strokeOpacity={0.6} />}
        {hemi && <path d="M182 236 L222 236 C238 262 222 280 182 274 Z" fill={BLOOD} stroke="currentColor" strokeOpacity={0.5} />}
        {trans && <g><rect x={141} y={236} width={78} height={26} fill={BLOOD} /><rect x={140} y={261} width={80} height={6} fill="currentColor" fillOpacity={0.6} /></g>}
        <text x={180} y={18} textAnchor="middle" fontSize={12} fontWeight={600} fill="currentColor">{hemi ? 'Didelphys, one side blocked' : horn && !none ? 'Unicornuate with a horn' : out.name}</text>
      </svg>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <Stat label="Outer cleft" value={both ? (apart ? 'complete' : `${cleft.toFixed(1)} cm`) : 'none'} />
        <Stat label="Inner wall" value={both && !apart ? `${s.septum.toFixed(1)} cm` : 'none'} />
        <Stat label="Tip angle" value={both && !apart && s.septum > 0 ? `${septumAngle(s.septum)}°` : 'none'} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented label="Step 1. Left duct" value={s.left} options={DOPT} onChange={(left) => setS({ ...s, left })} />
        <Segmented label="Step 1. Right duct" value={s.right} options={DOPT} onChange={(right) => setS({ ...s, right })} />
        {both && <Slider label="Step 2. Fusion of the ducts" min={0} max={100} step={5} value={s.fusion} unit="%" onChange={(fusion) => setS({ ...s, fusion })} hint="Weeks 8 to 10. Under 80% leaves an outer cleft over 1 cm." />}
        {both && !apart && <Slider label="Step 3. Wall left after resorption" min={0} max={5} step={0.1} value={s.septum} unit=" cm" onChange={(septum) => setS({ ...s, septum })} hint="Septate: over 1 cm with an angle under 90°." />}
        {horn && !none && <Toggle label="The horn holds working endometrium" on={s.functional} onChange={(functional) => setS({ ...s, functional })} />}
        {both && <Segmented label="Step 4. Vagina" value={s.outlet} options={[{ v: 'open', l: 'Open' }, { v: 'transverse', l: 'Transverse wall' }, { v: 'hemi', l: 'One side blocked' }]} onChange={(outlet) => setS({ ...s, outlet, fusion: outlet === 'hemi' ? 0 : outlet === 'transverse' && s.fusion <= 5 ? 100 : s.fusion, septum: outlet === 'transverse' ? 0 : s.septum })} />}
      </div>
      <div className="mt-3"><Verdict tone={out.tone} title={out.name}>{out.error}</Verdict></div>
      <div className="mt-2">
        <Row k="How common">{out.freq}</Row><Row k="Symptoms">{out.symptoms}</Row><Row k="Kidney">{out.kidney}</Row><Row k="Pregnancy">{out.pregnancy}</Row><Row k="What to do">{out.next}</Row>
      </div>
    </Frame>
  );
}

/* ───────────── 5. sex-development ───────────── */
const SD: { l: string; v: SexIn }[] = [
  { l: 'Typical XX', v: { chrom: 'XX', sry: false, amh: true, testo: true, receptor: true, cyp21: true } },
  { l: 'Typical XY', v: { chrom: 'XY', sry: true, amh: true, testo: true, receptor: true, cyp21: true } },
  { l: 'CAH, XX', v: { chrom: 'XX', sry: false, amh: true, testo: true, receptor: true, cyp21: false } },
  { l: 'CAIS', v: { chrom: 'XY', sry: true, amh: true, testo: true, receptor: false, cyp21: true } },
  { l: 'Swyer', v: { chrom: 'XY', sry: false, amh: true, testo: true, receptor: true, cyp21: true } },
  { l: 'No AMH, XY', v: { chrom: 'XY', sry: true, amh: false, testo: true, receptor: true, cyp21: true } },
  { l: 'Turner', v: { chrom: 'X0', sry: false, amh: true, testo: true, receptor: true, cyp21: true } },
];
function SexDevelopment() {
  const [s, setS] = useState<SexIn>(SD[3].v);
  const d = develop(s);
  const testis = d.gonad === 'testes';
  const label = `Internal ducts: ${d.gonad}, ${d.uterus ? 'uterus and tubes present' : 'no uterus or tubes'}, ${d.wolff ? 'vas deferens present' : 'no vas deferens'}`;
  const steps = [
    { t: 'day 41-44', l: 'SRY', on: s.chrom !== 'X0' && s.sry }, { t: 'week 7-8', l: 'AMH', on: testis && s.amh }, { t: 'week 7-9', l: 'Testosterone', on: testis && s.testo }, { t: 'week 8-10', l: d.uterus ? 'Müllerian ducts stay' : 'Müllerian ducts go', on: d.uterus }, { t: 'from week 10', l: d.wolff ? 'Wolffian ducts stay' : 'Wolffian ducts go', on: d.wolff },
  ];
  return (
    <Frame id="sex-development" title="Sex development switchboard" sub="Flip genes and hormones. Internal ducts, blood results and puberty follow." src={['ag-endotext', 'ag-sfe15', 'ag-cah18', 'ag-cais21', 'ag-turner24']}>
      <Presets items={SD} onPick={setS} />
      <div className="mb-3 flex gap-1 overflow-x-auto pb-1">
        {steps.map((x) => (
          <div key={x.t + x.l} className={cn('min-w-[6.2rem] flex-1 rounded-lg border p-2 text-xs', x.on ? 'border-primary bg-primary/10' : 'opacity-60')}><div className="text-muted-foreground">{x.t}</div><div className="font-semibold">{x.l}</div><div>{x.on ? 'on' : 'off'}</div></div>
        ))}
      </div>
      <svg viewBox="0 60 360 230" className="h-auto w-full" role="img" aria-label={label}>
        <title>{label}</title>
        <Adnexa tube={d.uterus} testis={testis} streak={d.gonad === 'streak gonads'} /><Adnexa mirror tube={d.uterus} testis={testis} streak={d.gonad === 'streak gonads'} />
        {d.uterus && <g><path d="M96 92 C108 68 166 68 180 74 C194 68 252 68 264 92 L208 200 L208 234 L152 234 L152 200 Z" fill={MUSCLE} fillOpacity={s.chrom === 'X0' || d.gonad === 'streak gonads' ? 0.55 : 1} stroke="currentColor" strokeOpacity={0.5} /><path d="M116 97 L244 97 L190 200 L190 232 L170 232 L170 200 Z" fill="hsl(345 60% 86%)" /></g>}
        {d.wolff && <g fill="none" stroke={BLUE} strokeWidth={5} strokeLinecap="round"><path d="M66 154 C70 200 120 226 168 236" /><path d="M294 154 C290 200 240 226 192 236" /><ellipse cx={180} cy={242} rx={20} ry={10} fill="hsl(215 50% 60% / .5)" strokeWidth={2} /></g>}
        {!d.wolff && !d.uterus && <text x={180} y={206} textAnchor="middle" fontSize={11} fill="currentColor">no uterus, no tubes, no vas deferens</text>}
        {!d.wolff && <g><rect x={150} y={d.uterus ? 234 : 252} width={60} height={d.uterus ? 48 : 30} rx={6} fill="hsl(340 55% 80% / .55)" stroke="currentColor" strokeOpacity={0.4} /><text x={216} y={272} fontSize={10} fill="currentColor">{d.uterus ? 'vagina' : 'short, blind vagina'}</text></g>}
        <text x={d.wolff ? 26 : 66} y={d.wolff ? 141 : 172} textAnchor="middle" fontSize={10} fill="currentColor">{d.gonad}</text>
      </svg>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="Sex chromosomes" value={s.chrom} options={[{ v: 'XX', l: '46,XX' }, { v: 'XY', l: '46,XY' }, { v: 'X0', l: '45,X' }]} onChange={(chrom) => setS({ ...s, chrom, sry: chrom === 'XY' })} />
        {s.chrom !== 'X0' && <Toggle label="SRY present and working" on={s.sry} onChange={(sry) => setS({ ...s, sry })} />}
        <Toggle label="AMH and its receptor work" on={s.amh} onChange={(amh) => setS({ ...s, amh })} />
        <Toggle label="Testes can make testosterone" on={s.testo} onChange={(testo) => setS({ ...s, testo })} />
        <Toggle label="Androgen receptor works" on={s.receptor} onChange={(receptor) => setS({ ...s, receptor })} />
        <Toggle label="21-hydroxylase works" on={s.cyp21} onChange={(cyp21) => setS({ ...s, cyp21 })} />
      </div>
      <div className="mt-3"><Verdict tone={d.emergency ? 'stop' : d.name.startsWith('Typical') ? 'ok' : 'info'} title={d.name}>{`Newborn examination: ${d.ext}. ${d.puberty}`}</Verdict></div>
      <div className="mt-2">{d.labs.map((l) => <Row key={l.k} k={l.k}><span className={l.hi ? 'font-semibold text-rose-600 dark:text-rose-300' : undefined}>{l.v}{l.hi ? ' (abnormal)' : ''}</span></Row>)}</div>
      {d.emergency && <p className="mt-2 text-sm"><b>Act now:</b> electrolytes and glucose daily, 17-hydroxyprogesterone after 36 hours of age. In shock: save the blood sample, then hydrocortisone 25 mg IV and saline. Continue hydrocortisone 10 to 15 mg/m²/day in three doses, fludrocortisone 0.05 to 0.2 mg/day and sodium chloride 1 to 2 g/day in infancy.</p>}
      {d.yRisk && <p className="mt-2 text-sm"><b>Gonads:</b> {d.yRisk}</p>}
    </Frame>
  );
}

/* ───────────── 6. obstruction-lab ───────────── */
const OB: { l: string; v: { m: number; loss: number; b: Block } }[] = [
  { l: 'Hymen, 2 months', v: { m: 2, loss: 50, b: 'hymen' } }, { l: 'Hymen, 11 months', v: { m: 11, loss: 60, b: 'hymen' } }, { l: 'Septum, 7 months', v: { m: 7, loss: 50, b: 'septum' } }, { l: 'One side, 8 months', v: { m: 8, loss: 60, b: 'hemi' } },
];
const STG = ['No blood trapped yet', 'Cyclic cramps, nothing to see', 'Vagina filling (hematocolpos)', 'Uterus filling (hematometra)', 'Blood backing through the tubes'];
const BLK: Record<Block, { name: string; exam: string; plan: string; dont: string }> = {
  hymen: { name: 'Imperforate hymen', exam: 'Thin bulging membrane at the opening, often bluish, that moves with straining.', plan: 'Ultrasound, then one planned opening of the membrane in the operating room with the blood drained fully.', dont: 'Do not puncture it with a needle in clinic. A small hole drains badly, seals over and lets bacteria into old blood.' },
  septum: { name: 'Transverse vaginal septum', exam: 'Normal opening with a short blind vagina. No bulge at the opening.', plan: 'MRI for level and thickness. Suppress menses and control pain while a specialized center plans resection.', dont: 'Do not treat it as a hymen. Cutting an unmeasured septum can injure bladder or rectum and scar the vagina shut.' },
  hemi: { name: 'Obstructed hemivagina (OHVIRA)', exam: 'Periods are regular. A mass bulges from one side of the vagina, more often the right.', plan: 'Kidney ultrasound and pelvic MRI, then resection of the wall on the blocked side.', dont: 'Do not stop at "she has periods, so nothing is blocked". Dysmenorrhea that climbs in the first year after menarche plus one kidney is OHVIRA until imaged.' },
};
function ObstructionLab() {
  const [s, setS] = useState(OB[1].v);
  const o = obstruct(s.m, s.loss, s.b);
  const b = BLK[s.b];
  const vf = clamp(o.vagina / o.cap, 0, 1);
  const uf = clamp(o.uterus / 120, 0, 1);
  const hemi = s.b === 'hemi';
  const low = s.b === 'hymen' ? 282 : s.b === 'septum' ? 250 : 272;
  const w = 14 + 34 * vf;
  const top = 172;
  const label = `${b.name}: ${o.vol} mL retained, ${STG[o.stage]}`;
  return (
    <Frame id="obstruction-lab" title="Obstruction lab" sub="Periods start, the way out is closed. Move the months and watch the blood collect." src={['ag-egbe19', 'ag-acog779', 'ag-hymenop', 'ag-hwws21', 'ag-asrm21']}>
      <Presets items={OB} onPick={setS} />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <svg viewBox="0 0 360 300" className="h-auto w-full" role="img" aria-label={label}>
          <title>{label}</title>
          {hemi
            ? <g><Adnexa tube /><Adnexa mirror tube /><HalfUterus /><HalfUterus mirror blood={o.uterus > 0} /><path d="M140 234 L176 234 L176 284 L140 284 Z" fill="hsl(340 55% 80% / .55)" stroke="currentColor" strokeOpacity={0.4} /><path d={`M180 234 L222 234 C${230 + 24 * vf} 250 ${226 + 20 * vf} 276 180 272 Z`} fill={vf > 0 ? BLOOD : 'none'} fillOpacity={0.25 + 0.75 * vf} stroke="currentColor" strokeOpacity={0.5} /></g>
            : <g>
                <g transform="translate(43 18) scale(.76 .74)"><Adnexa tube /><Adnexa mirror tube /><path d="M96 92 C108 68 166 68 180 74 C194 68 252 68 264 92 L208 200 L208 220 L152 220 L152 200 Z" fill={MUSCLE} stroke="currentColor" strokeOpacity={0.5} /><path d={`M${116 - 10 * uf} 97 L${244 + 10 * uf} 97 L190 200 L190 218 L170 218 L170 200 Z`} fill={uf > 0 ? BLOOD : 'hsl(345 60% 86%)'} /></g>
                <path d={`M${180 - w} ${top + 8} C${180 - w - 6} ${top + 40} ${180 - w - 4} ${low - 20} ${180 - w + 4} ${low} L${180 + w - 4} ${low} C${180 + w + 4} ${low - 20} ${180 + w + 6} ${top + 40} ${180 + w} ${top + 8} Z`} fill={vf > 0 ? BLOOD : 'hsl(340 55% 80% / .55)'} fillOpacity={vf > 0 ? 0.35 + 0.65 * vf : 1} stroke="currentColor" strokeOpacity={0.5} />
                <rect x={180 - w} y={low - 1} width={2 * w} height={s.b === 'hymen' ? 3 : 8} fill={ORANGE} />
                {s.b === 'septum' && <rect x={166} y={258} width={28} height={28} fill="hsl(340 55% 80% / .55)" stroke="currentColor" strokeOpacity={0.4} />}
              </g>}
          {o.tubes > 0 && <g fill={BLOOD}><circle cx={hemi ? 314 : 78} cy={hemi ? 128 : 109} r={5} /><circle cx={hemi ? 322 : 70} cy={hemi ? 140 : 120} r={3.5} />{!hemi && <circle cx={282} cy={109} r={4} />}</g>}
          <text x={8} y={292} fontSize={10} fill="currentColor">{hemi ? 'blocked side: right' : s.b === 'hymen' ? 'orange: thin membrane at the opening' : 'orange: septum higher up'}</text>
        </svg>
        <div className="space-y-3">
          <Segmented value={s.b} label="Level of the block" options={[{ v: 'hymen', l: 'Hymen' }, { v: 'septum', l: 'Septum' }, { v: 'hemi', l: 'One side' }]} onChange={(x) => setS({ ...s, b: x })} />
          <Slider label="Months since the first hidden period" min={0} max={18} value={s.m} onChange={(m) => setS({ ...s, m })} />
          <Slider label="Loss per period" min={20} max={100} step={5} value={s.loss} unit=" mL" onChange={(loss) => setS({ ...s, loss })} />
          <div className="grid grid-cols-2 gap-2"><Stat label="Blood retained" value={`${o.vol} mL`} /><Stat label="Outside periods" value={hemi ? 'regular' : 'none'} /></div>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">{`Volume = months × loss ${hemi ? '× half (one side) ' : ''}× 0.9. The fill levels are a teaching model; one published case drained about 700 mL.`}</p>
      <div className="mt-3"><Verdict tone={o.stage >= 3 ? 'stop' : o.stage === 0 ? 'info' : 'warn'} title={`${b.name}: ${STG[o.stage]}`}>{o.stage >= 3 ? 'Expect a pelvic mass, constant ache, constipation and sometimes urinary retention. A 13 to 15-year-old who cannot pass urine and has never had a period needs this diagnosis considered at once.' : o.stage === 2 ? 'Monthly pain with pressure on bladder and rectum. Backache and constipation are easy to misread.' : o.stage === 1 ? 'Cramps for a few days each month, normal breasts, no bleeding seen.' : 'Silent before menarche.'}</Verdict></div>
      <div className="mt-2"><Row k="Examination">{b.exam}</Row><Row k="Plan">{b.plan}</Row><Row k="Do not"><b>{b.dont}</b></Row><Row k="Urgency">Not a surgical emergency in general. Drain the bladder first, treat pain, stop menses with hormones, and operate once with the full picture. Fever changes that.</Row></div>
    </Frame>
  );
}

/* ───────────── 7. teen-bleed ───────────── */
const b0: BleedIn = { hb: 9.2, pads: 0.7, unstable: false, symptoms: true, noEstrogen: false, under40: false, long: true, anemia: false, family: true, procedure: false };
const TB: { l: string; v: BleedIn }[] = [
  { l: 'Hb 9.2, pad every 90 min', v: b0 },
  { l: 'Hb 5.8, dizzy, soaking', v: { ...b0, hb: 5.8, pads: 1.5, unstable: true, anemia: true } },
  { l: 'Hb 9, aura migraine', v: { ...b0, hb: 9, pads: 0.5, noEstrogen: true, family: false } },
  { l: 'Hb 11.4, light flow', v: { ...b0, hb: 11.4, pads: 0.2, symptoms: false, long: false, family: false } },
];
const REG: Record<string, { name: string; dose: string; note: string; src: string }> = {
  iv: { name: 'IV conjugated estrogen, then a combined pill', dose: '25 mg IV every 4 to 6 hours until bleeding slows, usually within 24 hours, then the pill taper with 30 to 50 mcg ethinyl estradiol.', note: 'Give ondansetron 4 mg every 8 hours as needed. A progestin must follow, or she bleeds again.', src: 'doses of estrogen on day 1, then pills' },
  coc3: { name: 'Combined pill taper', dose: 'One 30 mcg pill three times daily for 3 days, twice daily for 2 days, then daily. Skip the placebo week.', note: 'Antiemetic whenever she takes more than one a day. Other pathways stay on twice daily for 14 days: follow your own.', src: 'pills' },
  coc2: { name: 'Combined pill, short boost', dose: 'One pill twice daily for 4 days, then daily.', note: 'Norethindrone acetate 5 mg twice daily is the option without estrogen.', src: 'pills' },
  coc1: { name: 'Combined pill once daily', dose: 'One pill daily, or norethindrone acetate 5 mg daily.', note: 'A levonorgestrel IUD is a good long-term choice, with or without a bleeding disorder.', src: 'pills' },
  mpa: { name: 'Oral medroxyprogesterone taper', dose: '10 mg every 6 hours until bleeding slows, every 8 hours for 3 days, every 12 hours for 2 days, then daily.', note: 'Range in the ACOG summary: 10 to 20 mg every 6 to 12 hours, or norethindrone acetate 5 to 10 mg every 6 hours.', src: 'doses (10 mg)' },
  neta: { name: 'Norethindrone acetate', dose: '5 mg daily, or twice daily while she bleeds.', note: 'No estrogen, so it fits migraine with aura or past clots.', src: 'tablets' },
  watch: { name: 'No hormone needed today', dose: 'NSAID with periods if cramps, a period diary, ferritin.', note: 'Hormones stay an option if she wants lighter or predictable periods.', src: 'doses' },
};
function Taper({ reg }: { reg: string }) {
  const d = taper(reg);
  return (
    <Plot w={360} h={130} x={[0.5, 14.5]} y={[0, 4.4]} xTicks={[1, 3, 5, 7, 9, 11, 13]} yTicks={[0, 1, 2, 3, 4]} xLabel="Day" yLabel="per day" title={`${REG[reg].name}: ${REG[reg].src} per day over two weeks`} pad={{ l: 36, r: 8, t: 14, b: 32 }}>
      {(sx, sy) => d.map((n, i) => (
        <g key={i}>{n > 0 && <rect x={sx(i + 1) - 8} width={16} y={sy(n)} height={sy(0) - sy(n)} rx={3} fill={reg === 'iv' && i === 0 ? RED : PINK} />}{n > 0 && <text x={sx(i + 1)} y={sy(n) - 3} textAnchor="middle" fontSize={9} fill="currentColor">{n}</text>}</g>
      ))}
    </Plot>
  );
}
function TeenBleed() {
  const [s, setS] = useState<BleedIn>(b0);
  const [p, setP] = useState({ light: 3, mid: 8, full: 6, small: 2, large: 2 });
  const o = bleedPlan(s);
  const r = REG[o.reg];
  const score = pbac(p);
  const zones = [{ a: 4, b: 7, l: 'severe', c: 350 }, { a: 7, b: 10, l: 'moderate', c: 28 }, { a: 10, b: 12, l: 'mild', c: 48 }, { a: 12, b: 15, l: 'none', c: 155 }];
  return (
    <Frame id="teen-bleed" title="Acute heavy bleeding in a teenager" sub="Set hemoglobin, flow, stability and history. The tool grades it, picks the regimen and lists the tests." src={['ag-hmb20', 'ag-phx26', 'ag-cmn', 'ag-vwd21', 'ag-pbac']}>
      <Presets items={TB} onPick={setS} />
      <svg viewBox="0 0 360 52" className="h-auto w-full" role="img" aria-label={`Hemoglobin ${s.hb.toFixed(1)}, anemia ${anemiaGrade(s.hb)}`}>
        <title>{`Hemoglobin ${s.hb.toFixed(1)} g/dL on the anemia scale`}</title>
        {zones.map((z) => <g key={z.l}><rect x={10 + ((z.a - 4) / 11) * 340} width={((z.b - z.a) / 11) * 340} y={20} height={14} fill={`hsl(${z.c} 70% 52% / .45)`} /><text x={10 + (((z.a + z.b) / 2 - 4) / 11) * 340} y={48} textAnchor="middle" fontSize={10} fill="currentColor">{z.l}</text></g>)}
        <path d={`M${10 + ((clamp(s.hb, 4, 15) - 4) / 11) * 340} 20 l-6 -9 h12 Z`} fill="currentColor" />
        <text x={clamp(10 + ((clamp(s.hb, 4, 15) - 4) / 11) * 340, 30, 330)} y={9} textAnchor="middle" fontSize={10} fontWeight={600} fill="currentColor">{s.hb.toFixed(1)}</text>
      </svg>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <Slider label="Hemoglobin" min={4} max={15} step={0.1} value={s.hb} unit=" g/dL" onChange={(hb) => setS({ ...s, hb })} />
        <Slider label="Soaked pads per hour now" min={0} max={3} step={0.1} value={s.pads} onChange={(pads) => setS({ ...s, pads })} />
        <Toggle label="Unstable: fast pulse, low pressure, faint" on={s.unstable} onChange={(unstable) => setS({ ...s, unstable })} />
        <Toggle label="Symptoms of anemia" on={s.symptoms} onChange={(symptoms) => setS({ ...s, symptoms })} />
        <Toggle label="Estrogen contraindicated" hint="clot, thrombophilia, stroke, migraine with aura" on={s.noEstrogen} onChange={(noEstrogen) => setS({ ...s, noEstrogen })} />
        <Toggle label="Weighs under 40 kg" on={s.under40} onChange={(under40) => setS({ ...s, under40 })} />
      </div>
      <div className="mt-3 text-sm font-medium">Bleeding-disorder screen: one yes is positive (sensitivity 89%)</div>
      <div className="mt-1 grid gap-2 sm:grid-cols-2">
        <Toggle label="7 days or more, with flooding or a change every 2 h or less" on={s.long} onChange={(long) => setS({ ...s, long })} />
        <Toggle label="Has been treated for anemia" on={s.anemia} onChange={(anemia) => setS({ ...s, anemia })} />
        <Toggle label="Family bleeding disorder" on={s.family} onChange={(family) => setS({ ...s, family })} />
        <Toggle label="Bled heavily after a tooth, surgery or birth" on={s.procedure} onChange={(procedure) => setS({ ...s, procedure })} />
      </div>
      <div className="mt-3"><Verdict tone={o.admit ? 'stop' : o.grade === 'none' ? 'ok' : 'warn'} title={`${o.admit ? 'Admit' : 'Treat at home'}: anemia ${o.grade}, flow ${o.flow}${o.transfuse ? ', transfuse' : ''}`}>{o.admit ? `Reasons: ${o.admitWhy.join('; ')}.` : 'No admission trigger. See her within days, sooner if a pad soaks through every 1 to 2 hours.'}{o.transfuse ? ' Red cells: hemoglobin under 7, under 8 with symptoms, or unstable.' : ''}</Verdict></div>
      <div className="mt-3 rounded-xl border p-3"><div className="font-semibold">{r.name}</div><p className="mt-1 text-sm">{r.dose}</p>{o.reg !== 'watch' && <Taper reg={o.reg} />}<p className="text-sm text-muted-foreground">{r.note}</p></div>
      <div className="mt-2">
        <Row k="First tests">Pregnancy test in everyone, CBC, ferritin{s.hb < 10 ? ', type and screen' : ''}.</Row>
        <Row k="Clotting tests">{o.workup ? 'PT, aPTT, fibrinogen, VWF antigen, VWF activity, factor VIII. Draw before estrogen or transfusion where you can, because stress and estrogen raise VWF. VWF under 0.30 IU/mL is VWD; under 0.50 with abnormal bleeding also counts. Repeat a normal result once she is well.' : 'Not needed on this history. Ask the four questions again next visit.'}</Row>
        <Row k="Tranexamic acid">{o.reg === 'watch' ? 'Not needed.' : `${o.txa} mg by mouth three times daily, up to 5 days, when hormones fail or cannot be used. Not with an active clot.`}</Row>
        <Row k="Iron">{s.hb < 12 ? 'Ferrous sulfate 325 mg (65 mg elemental) once daily or every other day for 3 months after hemoglobin recovers; IV iron if severe or not tolerated.' : 'Treat a low ferritin even when hemoglobin is normal.'}</Row>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">Pictorial blood chart for one period</div>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <Slider label="Pads, light stain (1)" min={0} max={20} value={p.light} onChange={(light) => setP({ ...p, light })} />
          <Slider label="Pads, half (5)" min={0} max={20} value={p.mid} onChange={(mid) => setP({ ...p, mid })} />
          <Slider label="Pads, soaked (20)" min={0} max={20} value={p.full} onChange={(full) => setP({ ...p, full })} />
          <Slider label="Small clots (1)" min={0} max={10} value={p.small} onChange={(small) => setP({ ...p, small })} />
          <Slider label="Large clots (5)" min={0} max={10} value={p.large} onChange={(large) => setP({ ...p, large })} />
        </div>
        <p className="mt-2 text-sm" aria-live="polite"><b>{p.light} + 5×{p.mid} + 20×{p.full} + {p.small} + 5×{p.large} = {score}.</b> {score >= 100 ? 'At 100 or more, loss over 80 mL is likely: ferritin and the four questions.' : 'Under 100: heavy loss is less likely, but how it affects her school and sport still counts.'}</p>
      </div>
    </Frame>
  );
}

/* ───────────── 8. prepub-sorter ───────────── */
const PS: { l: string; v: Finding[] }[] = [
  { l: 'Day 5 of life, blood', v: ['newborn', 'blood'] }, { l: 'Foul and bloody discharge', v: ['foul', 'blood'] }, { l: 'White itchy skin', v: ['white', 'blood'] }, { l: 'Ring at the urethra', v: ['ring', 'blood'] }, { l: 'Fell on a bar', v: ['fall', 'blood'] },
];
function PrepubSorter() {
  const [sel, setSel] = useState<Finding[]>(['foul', 'blood']);
  const ranked = prepubRank(sel);
  const max = Math.max(1, ...ranked.map((r) => r.score));
  const toggle = (k: Finding) => setSel((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]));
  const none = ranked.length === 0;
  return (
    <Frame id="prepub-sorter" title="Before puberty: finding to cause" sub="Tap what the parent reports and what you see. Causes re-rank, each with its first step." src={['ag-rch', 'ag-glowm', 'ag-aap13', 'ag-cdcchild']}>
      <Presets items={PS} onPick={(v) => setSel([...v])} />
      <div className="flex flex-wrap gap-2">
        {FINDINGS.map((f) => {
          const on = sel.includes(f.k);
          return <button key={f.k} type="button" aria-pressed={on} onClick={() => toggle(f.k)} className={cn('rounded-full border px-3 py-1.5 text-sm transition', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}>{on ? '✓ ' : ''}{f.l}</button>;
        })}
      </div>
      <div className="mt-4 space-y-2" aria-live="polite">
        {none && <p className="rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Pick at least one finding.</p>}
        {ranked.map((r, i) => (
          <div key={r.name} className="rounded-xl border p-3">
            <div className="flex items-baseline justify-between gap-2"><span className="font-semibold">{i + 1}. {r.name}</span><span className="text-xs text-muted-foreground">fit {Math.round((r.score / max) * 100)}%</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.round((r.score / max) * 100)}%` }} /></div>
            <p className="mt-2 text-sm"><b>First step:</b> {r.step}</p>
          </div>
        ))}
      </div>
      {!sel.includes('newborn') && <div className="mt-3"><Verdict tone="warn" title="Ask about safety every time">Consider abuse when the story does not fit or changes, when a child tells you, or when a test shows gonorrhea, chlamydia, syphilis or trichomonas after the newborn period. A normal examination does not rule it out. Ask open questions, write her words down exactly, and report on reasonable suspicion: every state requires it. You do not need proof.</Verdict></div>}
      <p className="mt-2 text-xs text-muted-foreground">Fit is a teaching score for the findings chosen, not a probability.</p>
    </Frame>
  );
}

/* ───────────── 9. peds-mass ───────────── */
const m0: MassIn = { age: 14, size: 6, solid: false, fat: false, afp: false, hcg: false, ldh: false, inhibin: false, ca125: false, testo: false, pain: false };
const PM: { l: string; v: MassIn }[] = [
  { l: '14 y, 6 cm simple cyst', v: m0 }, { l: '12 y, fat and calcium', v: { ...m0, age: 12, size: 7, fat: true } }, { l: '15 y, solid, LDH up', v: { ...m0, age: 15, size: 13, solid: true, ldh: true } },
  { l: '6 y, breast tissue, inhibin up', v: { ...m0, age: 6, size: 9, solid: true, inhibin: true } }, { l: 'Newborn, 5 cm cyst', v: { ...m0, age: 0, size: 5, afp: true } }, { l: '11 y, 5 cm, sudden pain', v: { ...m0, age: 11, size: 5, pain: true } },
];
function PedsMass() {
  const [s, setS] = useState<MassIn>(PM[2].v);
  const o = massCall(s);
  const max = Math.max(1, ...o.ranked.map((r) => r.s));
  const R = clamp(s.size * 4.2, 6, 82);
  const mk: { k: 'afp' | 'hcg' | 'ldh' | 'inhibin' | 'ca125' | 'testo'; l: string }[] = [{ k: 'afp', l: 'AFP' }, { k: 'hcg', l: 'hCG' }, { k: 'ldh', l: 'LDH' }, { k: 'inhibin', l: 'Inhibin' }, { k: 'ca125', l: 'CA-125' }, { k: 'testo', l: 'Testosterone' }];
  const title = s.pain ? 'Suspected torsion: operate today' : o.high ? `Possible cancer: ${o.concern.join(', ')}` : o.neonatalBig ? 'Newborn cyst over 4 cm: surgical opinion' : s.fat ? 'Likely mature teratoma' : 'Likely benign: watch';
  const plan = s.pain ? 'Sudden pain with a mass or a big ovary is torsion until laparoscopy. Doppler flow can be present. Untwist and keep the ovary whatever its color; send markers, and return for the mass if it looks like a tumor.'
    : o.high ? 'Markers back before surgery, MRI, and a joint plan by pediatric surgery and pediatric gynecology, with oncology. Remove the tumor whole and stage it: washings, look at the other ovary, omentum and nodes. Most of these cancers are germ cell and curable while keeping the other ovary and the uterus.'
    : o.neonatalBig ? 'Maternal and placental hormones make these cysts. Most shrink: 74% within 18 months. Ultrasound every 6 to 9 weeks. Over 4 cm or with debris, ask a pediatric surgeon about drainage.'
    : s.fat ? 'Plan an ovary-sparing removal by a surgeon who does this in teenagers. Send markers first.'
    : s.size > 5 ? 'Ultrasound again in 6 to 8 weeks. Teach torsion signs: sudden one-sided pain with vomiting.' : 'A follicle or small cyst. No surgery; repeat imaging only for symptoms or before the first period.';
  return (
    <Frame id="peds-mass" title="Ovarian mass in a child or teenager" sub="Age, size, solid part and markers point to the tumor and to the right surgeon." src={['ag-cogmass23', 'ag-choa25', 'ag-minneci23', 'ag-neocyst25', 'ag-acog783']}>
      <Presets items={PM} onPick={setS} />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <svg viewBox="0 0 220 200" className="h-auto w-full rounded-xl" style={{ background: 'hsl(220 12% 10%)' }} role="img" aria-label={`Schematic ultrasound of a ${s.size} cm mass, ${s.solid ? 'with a solid part' : 'no solid part'}`}>
          <title>{`Schematic ultrasound: ${s.size} cm mass`}</title>
          <circle cx={110} cy={96} r={R} fill={s.fat ? 'hsl(0 0% 46%)' : s.solid ? 'hsl(0 0% 24%)' : 'hsl(0 0% 5%)'} stroke="hsl(0 0% 75%)" strokeWidth={2.5} />
          {s.solid && <path d={`M${110 - R * 0.75} ${96 + R * 0.55} Q${110 - R * 0.3} ${96 - R * 0.55} ${110 + R * 0.25} ${96 + R * 0.1} T${110 + R * 0.72} ${96 + R * 0.6} Q110 ${96 + R * 1.05} ${110 - R * 0.75} ${96 + R * 0.55} Z`} fill="hsl(0 0% 58%)" />}
          {s.fat && <g><circle cx={110 - R * 0.35} cy={96 - R * 0.3} r={R * 0.28} fill="hsl(0 0% 88%)" /><rect x={110 - R * 0.42} y={96 - R * 0.02} width={R * 0.16} height={R * 0.9} fill="hsl(0 0% 14%)" /></g>}
          <line x1={110 - R} x2={110 + R} y1={186} y2={186} stroke="hsl(50 90% 60%)" strokeWidth={1.5} /><text x={110} y={197} textAnchor="middle" fontSize={11} fill="hsl(50 90% 70%)">{`${s.size.toFixed(1)} cm`}</text>
          <text x={8} y={14} fontSize={10} fill="hsl(0 0% 80%)">schematic</text>
        </svg>
        <div className="space-y-3">
          <Slider label="Age" min={0} max={18} value={s.age} unit={s.age === 0 ? ' (newborn)' : ' y'} onChange={(age) => setS({ ...s, age })} />
          <Slider label="Largest diameter" min={1} max={20} step={0.5} value={s.size} unit=" cm" onChange={(size) => setS({ ...s, size })} />
          <Toggle label="Solid part" on={s.solid} onChange={(solid) => setS({ ...s, solid })} />
          <Toggle label="Fat or calcium" on={s.fat} onChange={(fat) => setS({ ...s, fat })} />
          <Toggle label="Sudden severe pain, vomiting" on={s.pain} onChange={(pain) => setS({ ...s, pain })} />
        </div>
      </div>
      <div className="mt-3 text-sm font-medium">Raised markers</div>
      <div className="mt-1 flex flex-wrap gap-2">{mk.map((x) => <button key={x.k} type="button" aria-pressed={s[x.k]} onClick={() => setS({ ...s, [x.k]: !s[x.k] })} className={cn('rounded-full border px-3 py-1.5 text-sm', s[x.k] ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}>{x.l}{s[x.k] ? ' ↑' : ''}</button>)}</div>
      {o.infant && s.afp && <p className="mt-2 text-sm"><b>AFP in an infant:</b> it is high in every newborn and falls over months. Follow the fall instead of calling it a tumor.</p>}
      <div className="mt-3"><Verdict tone={s.pain || o.high ? 'stop' : o.neonatalBig ? 'warn' : 'ok'} title={title}>{plan}</Verdict></div>
      <div className="mt-3 space-y-2">
        {o.ranked.map((r) => <div key={r.name} className="text-sm"><div className="flex justify-between gap-2"><span className="font-medium">{r.name}</span><span className="text-xs text-muted-foreground">fit {Math.round((r.s / max) * 100)}%</span></div><div className="h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${Math.round((r.s / max) * 100)}%` }} /></div><div className="text-xs text-muted-foreground">{r.why}</div></div>)}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">A shared risk algorithm at 11 children's hospitals cut needless removal of an ovary for benign tumors from 16.1% to 8.4% (519 patients aged 6 to 21).</p>
    </Frame>
  );
}

/* ───────────── 10. teen-visit ───────────── */
function TeenVisit() {
  const [age, setAge] = useState(14);
  const [active, setActive] = useState(false);
  const [immuno, setImmuno] = useState(false);
  const [start, setStart] = useState(11);
  const h = hpvPlan(start, immuno);
  const items: { k: string; on: boolean; body: string }[] = [
    { k: 'Period as a vital sign', on: age >= 11, body: 'First day of the last period, cycle length (21 to 45 days in the early years), days of flow, products per day, missed school.' },
    { k: 'Time alone', on: age >= 11, body: 'Part of every visit without the parent. Say first what stays private and what cannot: danger to her or others, and abuse.' },
    { k: 'First reproductive health visit', on: age >= 13 && age <= 15, body: 'Between 13 and 15. Talk, not a pelvic exam: an internal exam needs a symptom.' },
    { k: 'Chlamydia and gonorrhea test', on: active && age <= 24, body: 'Yearly while sexually active, by urine or a self-taken vaginal swab.' },
    { k: 'Contraception', on: active || age >= 13, body: 'Offer the full range, including implant and IUD. Teenagers can use every method; none is barred by age alone.' },
    { k: 'HPV vaccine', on: age >= 9, body: 'Start at 9 to 12. Catch up at any visit.' },
    { k: 'Tdap and MenACWY', on: (age >= 11 && age <= 13) || age === 16, body: age === 16 ? 'MenACWY second dose at 16.' : 'Tdap once at 11 to 12; MenACWY at 11 to 12, then 16.' },
    { k: 'Cervical screening', on: age >= 21, body: age >= 21 ? 'Cytology every 3 years from 21 to 29.' : 'Not before 21, whatever the sexual history.' },
  ];
  return (
    <Frame id="teen-visit" title="Adolescent visit planner" sub="Set the age and see what is due, what waits and how the vaccine course runs." src={['ag-visit10', 'ag-acog651', 'ag-cdcvax', 'ag-stay26', 'ag-aap25', 'ag-uspstfct', 'ag-fl384', 'ag-fl1014', 'ag-fl381']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Age today" min={9} max={21} value={age} unit=" y" onChange={(a) => { setAge(a); setStart((x) => Math.min(x, a)); }} />
        <Toggle label="Sexually active" on={active} onChange={setActive} />
      </div>
      <ul className="mt-3 space-y-2" aria-live="polite">
        {items.map((i) => <li key={i.k} className={cn('rounded-xl border p-3 text-sm', i.on ? 'border-emerald-500/50 bg-emerald-500/10' : 'opacity-70')}><div className="flex justify-between gap-2"><b>{i.k}</b><span className="text-xs font-semibold">{i.on ? 'due' : 'not now'}</span></div><div className="mt-0.5">{i.body}</div></li>)}
      </ul>
      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">HPV vaccine course</div>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <Slider label="Age at first dose" min={9} max={21} value={start} unit=" y" onChange={(v) => setStart(v)} />
          <Toggle label="Immunocompromised" on={immuno} onChange={setImmuno} />
        </div>
        <svg viewBox="0 0 360 60" className="mt-2 h-auto w-full" role="img" aria-label={`${h.doses} doses at ${h.times}`}>
          <title>{`${h.doses} doses at ${h.times}`}</title>
          <line x1={20} x2={340} y1={24} y2={24} stroke="currentColor" strokeOpacity={0.4} />
          {(h.doses === 2 ? [0, 9] : [0, 1.5, 6]).map((m, i) => <g key={m}><circle cx={26 + m * 25} cy={24} r={9} fill={GREEN} /><text x={26 + m * 25} y={28} textAnchor="middle" fontSize={10} fill="white">{i + 1}</text></g>)}
          {[0, 3, 6, 9, 12].map((m) => <text key={m} x={26 + m * 25} y={52} textAnchor="middle" fontSize={9} fill="currentColor">{`${m} mo`}</text>)}
        </svg>
        <p className="text-sm"><b>{h.doses} doses: {h.times}.</b> {h.doses === 2 ? 'First dose before the 15th birthday.' : immuno ? 'Three doses at any age when immunocompromised.' : 'First dose on or after the 15th birthday.'} The one-dose schedule CDC posted on 5 January 2026 was stayed by a federal court on 16 March 2026; CDC's schedule in force and the AAP schedule both keep these counts.</p>
      </div>
      <div className="mt-3 rounded-xl border p-3 text-sm">
        <div className="font-semibold">Consent under 18 in Florida</div>
        <ul className="mt-1 list-disc space-y-1 pl-5"><li>General care needs written parental consent (s. 1014.06), unless another law says otherwise.</li><li>STI examination and treatment: no parental consent, and the visit is confidential, billing included (s. 384.30).</li><li>Contraception without a parent: if she is married, a parent, pregnant, or would face a probable health hazard in the physician's opinion (s. 381.0051).</li></ul>
        <p className="mt-1 text-muted-foreground">Other states differ. Check the law where you practice.</p>
      </div>
    </Frame>
  );
}

export const TOOLS_AG: Record<string, () => ReactElement> = {
  'puberty-timeline': () => <PubertyTimeline />,
  'gnrh-test': () => <GnrhTest />,
  'growth-puberty': () => <GrowthPuberty />,
  'duct-builder': () => <DuctBuilder />,
  'sex-development': () => <SexDevelopment />,
  'obstruction-lab': () => <ObstructionLab />,
  'teen-bleed': () => <TeenBleed />,
  'prepub-sorter': () => <PrepubSorter />,
  'peds-mass': () => <PedsMass />,
  'teen-visit': () => <TeenVisit />,
};
