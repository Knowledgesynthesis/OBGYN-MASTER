/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { rangeFill } from '@/lib/range';
import { Plot, type Scale } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Sorter, Tree } from './Kit';
import {
  bsa, classifyLoss, clamp, comma, fallMultiple, fertilize, firstNormalWeek, gtnCriterion, gtnParts, gtnTier, moleSeries, mtxCheck, mtxDose,
  mtxNext, mtxSuccess, readHcg, readUs, riseFloor, round, rplPlan, wd,
  type Antecedent, type Cardiac, type Egg, type GtnIn, type LossIn, type MolePattern, type MtxIn, type Prior, type RplIn, type SpermPlan, type UsIn,
} from '@/lib/clinical/ea';

/* ───────────────────────── shared pieces ───────────────────────── */

const G = 'hsl(150 60% 40%)';
const R = 'hsl(350 75% 52%)';
const A = 'hsl(35 90% 48%)';
const B = 'hsl(210 75% 52%)';

function Presets<T>({ items, onPick, label = 'Patients' }: { items: { l: string; v: T }[]; onPick: (v: T) => void; label?: string }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">{label}:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>
      ))}
    </div>
  );
}

/** Slider on a log scale, for hormone levels. */
function LogSlider({ label, value, min, max, unit, onChange }: { label: string; value: number; min: number; max: number; unit: string; onChange: (v: number) => void }) {
  const pos = (Math.log(value / min) / Math.log(max / min)) * 200;
  const snap = (v: number) => { const m = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / m) * m; };
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-base font-semibold tabular-nums">{comma(value)} <span className="text-xs font-normal text-muted-foreground">{unit}</span></span>
      </span>
      <input type="range" style={rangeFill(pos, 0, 200)} min={0} max={200} step={1} value={Math.round(clamp(pos, 0, 200))} aria-label={label} aria-valuetext={`${comma(value)} ${unit}`}
        onChange={(e) => onChange(clamp(snap(min * (max / min) ** (Number(e.target.value) / 200)), min, max))} className="mt-1 w-full" />
    </label>
  );
}

function LogGrid({ ticks, sx, sy, x }: { ticks: number[]; sx: Scale; sy: Scale; x: [number, number] }) {
  return (
    <g className="text-muted-foreground" fontSize={9}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={sx(x[0])} x2={sx(x[1])} y1={sy(Math.log10(t))} y2={sy(Math.log10(t))} stroke="currentColor" strokeOpacity={0.14} />
          <text x={sx(x[0]) - 4} y={sy(Math.log10(t)) + 3} textAnchor="end" fill="currentColor">{t >= 1000 ? `${t / 1000}k` : t}</text>
        </g>
      ))}
    </g>
  );
}

function Bullets({ items }: { items: ReactNode[] }) {
  return <ul className="mt-1 list-disc space-y-0.5 pl-4">{items.map((t, i) => <li key={i}>{t}</li>)}</ul>;
}

/* ───────────────────────── 1. hcg-lab ───────────────────────── */

const HCG_PRESETS = [
  { l: 'Low start, good rise', v: { a: 420, b: 760, h: 48 } },
  { l: 'High start, 40% rise', v: { a: 4200, b: 5900, h: 48 } },
  { l: 'Slow rise', v: { a: 1100, b: 1350, h: 48 } },
  { l: 'Plateau', v: { a: 1400, b: 1350, h: 48 } },
  { l: 'Clean fall', v: { a: 2000, b: 800, h: 48 } },
];

function HcgLab() {
  const [v, setV] = useState({ a: 1100, b: 1350, h: 48 });
  const r = readHcg(v.a, v.b, v.h);
  const day = v.h / 24;
  const X: [number, number] = [0, 7];
  const top = Math.log10(clamp(Math.max(v.a * 4.5, v.b * 2, 6000), 6000, 300000));
  const bot = Math.log10(Math.max(1, Math.min(v.a * 0.05, v.b * 0.5)));
  const days = Array.from({ length: 29 }, (_, i) => i / 4);
  const L = (m: number) => clamp(Math.log10(Math.max(1, m)), bot, top);
  const floor = days.map((d) => [d, L(v.a * riseFloor(v.a, d * 24))] as [number, number]);
  const slow = days.map((d) => [d, L(v.a * fallMultiple(v.a, d * 24, 'slow'))] as [number, number]);
  const mean = days.map((d) => [d, L(v.a * fallMultiple(v.a, d * 24, 'mean'))] as [number, number]);
  const ticks = [1, 3, 10, 30, 100, 300, 1000, 3000, 10000, 30000, 100000, 300000].filter((t) => Math.log10(t) >= bot && Math.log10(t) <= top);
  const color = r.path === 'rise' ? G : r.path === 'fall' ? B : R;
  const proj = L(v.b * r.ratio ** ((7 - day) / day));
  const out = {
    rise: { tone: 'info' as const, t: 'Rise within the range of an ongoing pregnancy', d: `It rose ${round(r.pct)}% and needed at least ${round(r.floorPct)}% from this starting level. This does not say where the pregnancy is: ectopics can rise like this. ${r.daysTo3500 === 0 ? 'hCG is at or above 3,500, so a sac should be visible now: scan.' : `At this pace hCG passes 3,500 in about ${round(r.daysTo3500 ?? 0, 1)} days: plan the scan then, sooner with pain.`}` },
    slow: { tone: 'stop' as const, t: 'Too slow: failing or ectopic', d: `It rose ${round(r.pct)}%, and 99% of ongoing pregnancies from this level rise at least ${round(r.floorPct)}%. Scan now, examine, and repeat hCG in 48 hours. If the pregnancy is wanted and she is stable, a second abnormal interval is worth waiting for before any treatment.` },
    plateau: { tone: 'stop' as const, t: 'Plateau or slow fall: ectopic not excluded', d: `It changed by ${round(r.pct)}%. A pregnancy resolving alone from this level falls at least ${round(r.slowFallPct)}% in this time. Trophoblast is still alive somewhere. Scan, and discuss uterine aspiration or treatment for ectopic; repeat hCG in 48 hours if she is stable.` },
    fall: { tone: 'ok' as const, t: 'Falling as a resolving pregnancy does', d: `It fell ${Math.abs(round(r.pct))}%; the slowest acceptable is ${round(r.slowFallPct)}% and the average ${round(r.meanFallPct)}%. The pregnancy is ending. Ectopic is less likely, not excluded: follow hCG weekly to the nonpregnant level, and return at once for pain or fainting.` },
  }[r.path];
  return (
    <Frame id="hcg-lab" title="hCG trend laboratory" sub="Two values and the hours between them. The bands move with the starting level, because the rule does." src={['ea-barnhart16', 'ea-butts', 'ea-connolly', 'ea-pb193']}>
      <Presets items={HCG_PRESETS} onPick={setV} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <LogSlider label="First hCG" value={v.a} min={50} max={20000} unit="mIU/mL" onChange={(a) => setV({ ...v, a })} />
          <LogSlider label="Second hCG" value={v.b} min={10} max={60000} unit="mIU/mL" onChange={(b) => setV({ ...v, b })} />
          <Slider label="Hours between" value={v.h} min={24} max={120} step={6} unit=" h" onChange={(h) => setV({ ...v, h })} hint="Draw at 48 hours when you can" />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Change" value={`${r.pct >= 0 ? '+' : ''}${round(r.pct)}%`} tone={color} />
            <Stat label="Minimum rise in this time" value={`+${round(r.floorPct)}%`} />
            <Stat label={r.dbl !== null && r.dbl < 0 ? 'Half-life' : 'Doubling time'} value={r.dbl === null ? 'flat' : `${round(Math.abs(r.dbl) / 24, 1)} days`} />
            <Stat label="Slowest normal fall" value={`−${round(r.slowFallPct)}%`} />
          </div>
        </div>
        <div className="min-w-0">
          <Plot w={360} h={270} x={X} y={[bot, top]} xTicks={[0, 1, 2, 3, 4, 5, 6, 7]} xLabel="Days from the first test" title={`hCG from ${comma(v.a)} to ${comma(v.b)} in ${v.h} hours on a log scale`}>
            {(sx, sy) => (
              <>
                <path d={`${pathOf(floor, sx, sy)} L${sx(7)},${sy(top)} L${sx(0)},${sy(top)} Z`} fill={G} fillOpacity={0.13} />
                <path d={`${pathOf(slow, sx, sy)} L${sx(7)},${sy(bot)} L${sx(0)},${sy(bot)} Z`} fill={B} fillOpacity={0.13} />
                <LogGrid ticks={ticks} sx={sx} sy={sy} x={X} />
                <path d={pathOf(floor, sx, sy)} fill="none" stroke={G} strokeWidth={1.8} strokeDasharray="5 3" />
                <path d={pathOf(slow, sx, sy)} fill="none" stroke={B} strokeWidth={1.8} strokeDasharray="5 3" />
                <path d={pathOf(mean, sx, sy)} fill="none" stroke={B} strokeWidth={1} strokeOpacity={0.6} />
                <line x1={sx(0)} x2={sx(7)} y1={sy(Math.log10(3500))} y2={sy(Math.log10(3500))} stroke={A} strokeWidth={1.4} strokeDasharray="2 3" />
                <g fontSize={9} fontWeight={600}>
                  <text x={sx(7) - 2} y={sy(Math.log10(3500)) + (sy(Math.log10(3500)) - sy(top) < 26 ? 10 : -3)} textAnchor="end" fill={A}>3,500: sac visible in 99%</text>
                  <text x={sx(0.1)} y={sy(top) + 10} fill={G}>ongoing range (above the slowest 1%)</text>
                  <text x={sx(0.1)} y={sy(bot) - 4} fill={B}>resolving range</text>
                  <text x={sx(6.9)} y={sy(L(v.a)) + 3} textAnchor="end" fill={R}>worry zone</text>
                </g>
                <path d={pathOf([[day, L(v.b)], [7, proj]], sx, sy)} stroke={color} strokeWidth={1.6} strokeDasharray="3 4" fill="none" />
                <path d={pathOf([[0, L(v.a)], [day, L(v.b)]], sx, sy)} stroke={color} strokeWidth={3} fill="none" />
                {[[0, v.a], [day, v.b]].map(([d, h], k) => (
                  <g key={k}><circle cx={sx(d)} cy={sy(L(h))} r={5} fill={color} stroke="white" strokeWidth={1.5} /><text x={sx(d) + 7} y={sy(L(h)) + (k ? -6 : 13)} fontSize={10} fontWeight={700} fill="currentColor">{comma(h)}</text></g>
                ))}
              </>
            )}
          </Plot>
          <p className="text-xs text-muted-foreground">Dashed colored line: where this pace leads. Rules: {v.a < 1500 ? 'start under 1,500, at least 49% in 48 h' : v.a <= 3000 ? 'start 1,500 to 3,000, at least 40% in 48 h' : 'start over 3,000, at least 33% in 48 h'}.</p>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={out.tone} title={out.t}>{out.d}</Verdict></div>
    </Frame>
  );
}

/* ───────────────────────── 2. early-us ───────────────────────── */

const SPECK = (() => { let s = 77; const n = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; return Array.from({ length: 240 }, () => [n() * 360, n() * 220, 0.5 + n() * 1.4, 0.08 + n() * 0.25] as const); })();

const US_PRESETS: { l: string; v: UsIn }[] = [
  { l: 'Early sac', v: { msd: 8, yolk: 'none', crl: 0, cardiac: 'none', prior: 'none', priorDays: 7 } },
  { l: '6-week embryo', v: { msd: 17, yolk: 'normal', crl: 5, cardiac: 'present', prior: 'none', priorDays: 7 } },
  { l: 'Small embryo, no activity', v: { msd: 16, yolk: 'normal', crl: 5, cardiac: 'none', prior: 'none', priorDays: 7 } },
  { l: 'Large empty sac', v: { msd: 27, yolk: 'none', crl: 0, cardiac: 'none', prior: 'none', priorDays: 7 } },
  { l: 'No change in 12 days', v: { msd: 19, yolk: 'normal', crl: 0, cardiac: 'none', prior: 'yolk', priorDays: 12 } },
];

function ScanDrawing({ i }: { i: UsIn }) {
  const k = 3.1;
  const rx = (i.msd / 2) * k * 1.12;
  const ry = (i.msd / 2) * k * 0.88;
  const cx = 186;
  const cy = 108;
  const el = Math.min(i.crl * k, rx * 1.7);
  const yr = i.yolk === 'large' ? 4.2 * k : 2.2 * k;
  const fit = Math.min(yr, Math.max(3, ry * 0.7));
  return (
    <svg viewBox="0 0 360 232" className="h-auto w-full rounded-xl" role="img" aria-label="Schematic transvaginal scan">
      <title>{`Schematic scan: sac ${i.msd} mm, ${i.yolk === 'none' ? 'no yolk sac' : 'yolk sac seen'}, ${i.crl > 0 ? `embryo ${i.crl} mm` : 'no embryo'}`}</title>
      <rect width={360} height={232} fill="hsl(220 15% 7%)" />
      <path d="M150 4 Q180 -4 210 4 L352 206 Q180 246 8 206 Z" fill="hsl(220 6% 20%)" />
      <path d="M58 112 Q62 44 186 38 Q312 42 318 112 Q310 186 186 192 Q64 186 58 112 Z" fill="hsl(220 5% 34%)" />
      <ellipse cx={cx} cy={cy} rx={Math.max(rx + 12, 74)} ry={Math.max(ry + 10, 26)} fill="hsl(220 5% 52%)" />
      {SPECK.map(([x, y, r, o], n) => <circle key={n} cx={x} cy={y} r={r} fill="white" fillOpacity={o} />)}
      <ellipse cx={cx} cy={cy} rx={rx + 4} ry={ry + 4} fill="hsl(220 5% 82%)" />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="hsl(220 15% 5%)" />
      {i.yolk !== 'none' && <circle cx={cx + rx * 0.42} cy={cy - ry * 0.2} r={fit} fill="none" stroke="hsl(220 5% 88%)" strokeWidth={2.2} />}
      {i.crl > 0 && (
        <g>
          <ellipse cx={cx - rx * 0.12} cy={cy + ry * 0.42} rx={Math.max(2.5, el / 2)} ry={Math.max(1.8, el / 5)} fill="hsl(220 5% 78%)" />
          {i.cardiac !== 'none'
            ? <circle cx={cx - rx * 0.12} cy={cy + ry * 0.42} r={Math.max(1.6, el / 9)} fill="hsl(0 80% 60%)" className="motion-safe:animate-pulse" />
            : null}
          <g stroke="hsl(55 95% 60%)" strokeWidth={1}><line x1={cx - rx * 0.12 - el / 2} x2={cx - rx * 0.12 + el / 2} y1={cy + ry * 0.42 + el / 5 + 5} y2={cy + ry * 0.42 + el / 5 + 5} /></g>
        </g>
      )}
      <g stroke="hsl(190 90% 65%)" strokeWidth={1} strokeDasharray="3 2"><line x1={cx - rx} x2={cx + rx} y1={cy} y2={cy} /></g>
      <g fontSize={11} fill="white">
        <text x={10} y={18}>MSD {i.msd} mm</text>
        <text x={10} y={32}>{i.crl > 0 ? `CRL ${i.crl} mm` : 'No embryo'}</text>
        <text x={350} y={18} textAnchor="end">{i.crl > 0 ? (i.cardiac === 'none' ? 'No cardiac activity' : i.cardiac === 'slow' ? 'Cardiac activity 85/min or less' : 'Cardiac activity') : ''}</text>
        <line x1={300} x2={300 + 10 * k} y1={222} y2={222} stroke="white" strokeWidth={2} />
        <text x={300} y={217} fontSize={9}>10 mm</text>
      </g>
    </svg>
  );
}

function EarlyUs() {
  const [i, setI] = useState<UsIn>(US_PRESETS[2].v);
  const r = readUs(i);
  const v = {
    ongoing: { tone: 'ok' as const, t: 'Ongoing: definite intrauterine pregnancy with cardiac activity' },
    early: { tone: 'info' as const, t: 'Too early to say: nothing abnormal yet' },
    concerning: { tone: 'warn' as const, t: 'Concerning for early pregnancy loss, not diagnostic' },
    diagnostic: { tone: 'stop' as const, t: 'Diagnostic of early pregnancy loss' },
  }[r.state];
  return (
    <Frame id="early-us" title="Build the early scan" sub="Set the measurements and see which limit is crossed. One diagnostic finding is enough; concerning ones only buy a rescan." src={['ea-doubilet', 'ea-aafp19', 'ea-lexicon', 'ea-crl']}>
      <Presets items={US_PRESETS} onPick={setI} label="Scans" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0"><ScanDrawing i={i} />
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Stat label={`Rough age from ${r.gaFrom}`} value={`${wd(r.ga)} wk`} />
            <Stat label="Location" value={r.location === 'definite' ? 'Definite IUP' : 'Probable IUP'} />
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Mean sac diameter" value={i.msd} min={3} max={40} unit=" mm" onChange={(msd) => setI({ ...i, msd, crl: Math.min(i.crl, msd) })} />
          <Segmented label="Yolk sac" value={i.yolk} options={[{ v: 'none', l: 'Not seen' }, { v: 'normal', l: 'Seen' }, { v: 'large', l: 'Over 7 mm' }]} onChange={(yolk) => setI({ ...i, yolk })} />
          <Slider label="Crown-rump length (0 = no embryo)" value={i.crl} min={0} max={Math.min(20, i.msd)} unit=" mm" onChange={(crl) => setI({ ...i, crl })} />
          {i.crl > 0 && <Segmented<Cardiac> label="Cardiac activity" value={i.cardiac} options={[{ v: 'none', l: 'None' }, { v: 'slow', l: '85/min or less' }, { v: 'present', l: 'Present' }]} onChange={(cardiac) => setI({ ...i, cardiac })} />}
          <Segmented<Prior> label="An earlier scan showed" value={i.prior} options={[{ v: 'none', l: 'No earlier scan' }, { v: 'empty', l: 'Sac only' }, { v: 'yolk', l: 'Sac + yolk sac' }]} onChange={(prior) => setI({ ...i, prior })} />
          {i.prior !== 'none' && <Slider label="Days since that scan" value={i.priorDays} min={3} max={21} unit=" d" onChange={(priorDays) => setI({ ...i, priorDays })} />}
        </div>
      </div>
      <div className="mt-3"><Verdict tone={v.tone} title={v.t}>
        {r.reasons.length > 0 && <Bullets items={r.reasons} />}
        <p className="mt-1">{r.rescan}. {r.gaFrom === 'MSD' ? 'Sac size plus 30 days is a rough guide only; date by crown-rump length later.' : ''}</p>
      </Verdict></div>
    </Frame>
  );
}

/* ───────────────────────── 3. pul-sorter ───────────────────────── */

const PulSorter = () => (
  <Sorter id="pul-sorter" title="Positive test, uncertain scan: what now?" sub="Sort each patient by the next step." src={['ea-pb193', 'ea-nice126', 'ea-lexicon']}
    buckets={[
      { id: 'now', label: 'Act now', hue: 350, hint: 'operate or treat today' },
      { id: 'wait', label: 'Repeat in 48 hours', hue: 35, hint: 'location unknown, stable' },
      { id: 'scan', label: 'Ultrasound decides', hue: 210, hint: 'hCG adds nothing' },
    ]}
    items={[
      { text: 'hCG 900, empty uterus, no pain, stable, first test', bucket: 'wait', why: 'One value has no direction. The second one, 48 hours later, does.' },
      { text: 'hCG 340, fainting, free fluid up to the liver', bucket: 'now', why: 'Rupture happens at low levels too. Instability outranks the number.' },
      { text: 'Sac with yolk sac in the uterus, spotting', bucket: 'scan', why: 'Definite intrauterine pregnancy. From here ultrasound follows progress.' },
      { text: 'hCG 2,900, no sac, wanted pregnancy, no mass, stable', bucket: 'wait', why: 'Under 3,500 a normal pregnancy can still be invisible. Do nothing that could harm it.' },
      { text: 'Adnexal ring with an embryo, hCG 6,200, mild pain', bucket: 'now', why: 'The ectopic is located. Choose surgery or methotrexate today.' },
      { text: 'Embryo 6 mm, no cardiac activity, wanted', bucket: 'scan', why: 'Under 7 mm is concerning only. Rescan in 7 to 10 days.' },
      { text: 'Bled heavily at home, uterus empty, no earlier scan, hCG 1,300', bucket: 'wait', why: 'Never seen in the uterus, so it is a pregnancy of unknown location, not a complete loss.' },
      { text: 'hCG 1,500 then 1,560, empty uterus, new one-sided pain and guarding', bucket: 'now', why: 'An abnormal trend with peritoneal signs is a surgical problem.' },
    ]} />
);

/* ───────────────────────── 4. ectopic-map ───────────────────────── */

interface Site { id: string; name: string; freq: string; x: number; y: number; r: number; look: string; danger: string; treat: string }
const SITES: Site[] = [
  { id: 'amp', name: 'Ampulla', freq: '70.0%', x: 74, y: 62, r: 15, look: 'Ring or solid mass beside the ovary that slides apart from it.', danger: 'The wide part of the tube stretches; it bleeds into the pelvis or aborts through the end.', treat: 'Waiting, methotrexate or laparoscopic salpingectomy, by stability, hCG and wishes.' },
  { id: 'isth', name: 'Isthmus', freq: '12.0%', x: 121, y: 70, r: 9, look: 'Small mass close to the uterus, outside the muscle.', danger: 'Narrow, thick-walled tube with little room to stretch.', treat: 'As for the ampulla.' },
  { id: 'fim', name: 'Fimbria', freq: '11.1%', x: 40, y: 92, r: 9, look: 'Mass at the outer end, next to the ovary, often with blood around it.', danger: 'Bleeds from the open end.', treat: 'As for the ampulla; tissue may be expressed at surgery.' },
  { id: 'int', name: 'Interstitial tube', freq: '2.4%', x: 214, y: 78, r: 8, look: 'Empty cavity, sac over 1 cm from its lateral edge, muscle under 5 mm around it, a bright line from the cavity to the sac.', danger: 'Muscle hides the growth, and rupture is through the vascular horn: heavy bleeding.', treat: 'Surgical removal through the cornu; local methotrexate only for small, deep ones.' },
  { id: 'ov', name: 'Ovary', freq: '3.2%', x: 290, y: 122, r: 14, look: 'Thick bright ring inside the ovary that does not slide away from it.', danger: 'Looks like a ruptured corpus luteum.', treat: 'Laparoscopic removal, keeping the ovary where possible.' },
  { id: 'cx', name: 'Cervix', freq: 'about 1%', x: 180, y: 194, r: 9, look: 'Sac below the internal os with cardiac activity or flow around it; the canal is ballooned and the cavity empty.', danger: 'No muscle to clamp the vessels: evacuation can bleed massively.', treat: 'Evacuation with embolization (about 87% success) or methotrexate (about 58%). Never a routine curettage.' },
  { id: 'scar', name: 'Cesarean scar', freq: '1 to 3%', x: 168, y: 156, r: 9, look: 'Sac low and in front, in the scar niche, with 1 to 3 mm or less of muscle toward the bladder and rich flow.', danger: 'Rupture, hemorrhage, and accreta spectrum if it continues.', treat: 'Resection or guided aspiration, or methotrexate into the sac. Not systemic methotrexate alone, not waiting, not sharp curettage alone.' },
  { id: 'abd', name: 'Abdomen', freq: '1.3%', x: 322, y: 186, r: 13, look: 'Sac or fetus outside uterus, tubes and ovaries, often low in the pelvis.', danger: 'Placenta on bowel or vessels bleeds when removed.', treat: 'Early: laparoscopic removal. Late: planned surgery with a specialist team.' },
  { id: 'het', name: 'Heterotopic', freq: 'up to 1 in 100 after IVF', x: 180, y: 96, r: 12, look: 'A normal sac in the cavity and a second pregnancy elsewhere.', danger: 'The normal sac ends the search too early.', treat: 'Remove the ectopic by surgery. No systemic methotrexate if she wants the intrauterine pregnancy.' },
];

function EctopicMap() {
  const [id, setId] = useState('amp');
  const s = SITES.find((x) => x.id === id) ?? SITES[0];
  return (
    <Frame id="ectopic-map" title="Where it hides" sub="Tap a site on the drawing or in the list. The uterus is cut open from the front." src={['ea-sites', 'ea-pb193', 'ea-farren', 'ea-smfm63', 'ea-interst']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 230" className="h-auto w-full" role="img" aria-label="Uterus, tubes and ovaries in coronal section with ectopic sites">
            <title>{`Selected site: ${s.name}, ${s.freq}`}</title>
            {/* tubes */}
            {[1, -1].map((m) => (
              <g key={m} transform={m === 1 ? undefined : 'translate(360 0) scale(-1 1)'} fill="none" strokeLinecap="round">
                <path d="M148 80 C130 66 118 72 104 66 C88 56 66 48 52 70 C46 82 40 86 36 96" stroke="hsl(340 55% 62%)" strokeWidth={15} />
                <path d="M150 82 C130 68 118 74 104 68 C88 60 68 54 56 72 C50 84 44 88 40 96" stroke="hsl(340 60% 88%)" strokeWidth={3} />
                <path d="M36 96 l-9 7 M38 98 l-3 11 M42 98 l5 9" stroke="hsl(340 55% 62%)" strokeWidth={4} />
              </g>
            ))}
            {/* ovaries */}
            <ellipse cx={70} cy={122} rx={24} ry={15} fill="hsl(40 45% 78%)" stroke="hsl(35 40% 50%)" />
            <ellipse cx={290} cy={122} rx={24} ry={15} fill="hsl(40 45% 78%)" stroke="hsl(35 40% 50%)" />
            <path d="M94 118 Q124 108 148 104 M266 118 Q236 108 212 104" stroke="hsl(35 30% 55%)" strokeWidth={4} fill="none" />
            {/* uterus */}
            <path d="M144 74 Q180 40 216 74 Q222 110 206 144 L204 206 Q180 218 156 206 L154 144 Q138 110 144 74 Z" fill="hsl(345 50% 66%)" stroke="hsl(345 45% 42%)" strokeWidth={1.5} />
            <path d="M156 82 Q180 74 204 82 Q194 118 184 148 L184 210 L176 210 L176 148 Q166 118 156 82 Z" fill="hsl(345 60% 90%)" />
            <path d="M158 158 L174 154" stroke="hsl(0 0% 100% / .85)" strokeWidth={3} strokeDasharray="3 2" />
            <g fontSize={9} fill="currentColor" className="text-muted-foreground">
              <text x={232} y={160}>internal os</text><line x1={230} x2={188} y1={157} y2={152} stroke="currentColor" strokeWidth={0.7} />
              <text x={96} y={168} textAnchor="middle">scar</text><line x1={108} x2={156} y1={165} y2={158} stroke="currentColor" strokeWidth={0.7} />
              <text x={62} y={152} textAnchor="middle">ovary</text><text x={180} y={228} textAnchor="middle">cervix</text>
            </g>
            {SITES.map((p) => (
              <g key={p.id} onClick={() => setId(p.id)} className="cursor-pointer">
                <circle cx={p.x} cy={p.y} r={p.r + 6} fill="white" fillOpacity={0} />
                <circle cx={p.x} cy={p.y} r={p.r} fill={p.id === id ? 'hsl(0 80% 50%)' : 'hsl(0 75% 50% / .35)'} stroke="hsl(0 75% 40%)" strokeWidth={p.id === id ? 2.5 : 1} />
                <circle cx={p.x} cy={p.y} r={p.r * 0.45} fill="hsl(0 0% 12%)" fillOpacity={0.75} />
              </g>
            ))}
          </svg>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {SITES.map((p) => (
              <button key={p.id} type="button" aria-pressed={p.id === id} onClick={() => setId(p.id)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', p.id === id ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>{p.name}</button>
            ))}
          </div>
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          <Stat label={s.name} value={s.freq} />
          <dl className="space-y-2 text-sm">
            <div><dt className="font-semibold">On the scan</dt><dd>{s.look}</dd></div>
            <div><dt className="font-semibold">Danger</dt><dd>{s.danger}</dd></div>
            <div><dt className="font-semibold">Treatment</dt><dd>{s.treat}</dd></div>
          </dl>
          <p className="text-xs text-muted-foreground">Percentages: 1,800 surgically treated cases for tube, ovary and abdomen; cervix and scar from ACOG, which counts other series, so the list does not add to 100.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 5. mtx-planner ───────────────────────── */

const MTX0: MtxIn = { stable: true, iupPossible: false, counts: false, liverKidney: false, lungUlcer: false, immune: false, breastfeeding: false, followUp: true, hcg: 3200, mass: 2.4, cardiac: false, refusesBlood: false };
const MTX_PRESETS = [
  { l: 'Good candidate', v: { i: MTX0, cm: 165, kg: 70, d4: 3900, d7: 3000 } },
  { l: 'Needs a second dose', v: { i: { ...MTX0, hcg: 2000 }, cm: 158, kg: 58, d4: 2600, d7: 2300 } },
  { l: 'High hCG, cardiac activity', v: { i: { ...MTX0, hcg: 9000, mass: 3.8, cardiac: true }, cm: 172, kg: 92, d4: 9800, d7: 9100 } },
  { l: 'Ruptured', v: { i: { ...MTX0, stable: false, hcg: 2400 }, cm: 160, kg: 64, d4: 2400, d7: 2400 } },
];

function MtxPlanner() {
  const [s, setS] = useState(MTX_PRESETS[0].v);
  const [protocol, setProtocol] = useState<'single' | 'two'>('single');
  const set = (p: Partial<MtxIn>) => setS({ ...s, i: { ...s.i, ...p } });
  const c = mtxCheck(s.i);
  const area = bsa(s.cm, s.kg);
  const dose = mtxDose(s.cm, s.kg);
  const n = mtxNext(protocol, s.d4, s.d7);
  const need = s.d4 * 0.85;
  const top = Math.max(s.i.hcg, s.d4, s.d7) * 1.25;
  const step = 10 ** Math.floor(Math.log10(top));
  const yt = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => k * step * (top / step < 2.5 ? 0.5 : 1)).filter((t) => t <= top);
  return (
    <Frame id="mtx-planner" title="Methotrexate planner" sub="Eligible or not, how much, and what day 7 tells you." src={['ea-pb193', 'ea-aafp20']}>
      <Presets items={MTX_PRESETS} onPick={setS} />
      <h4 className="mb-1 text-sm font-semibold">1. Can she have it?</h4>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <Toggle label="Stable, no sign of rupture" on={s.i.stable} onChange={(stable) => set({ stable })} />
        <Toggle label="Can attend days 4 and 7" on={s.i.followUp} onChange={(followUp) => set({ followUp })} />
        <Toggle label="Intrauterine pregnancy still possible" on={s.i.iupPossible} onChange={(iupPossible) => set({ iupPossible })} />
        <Toggle label="Cytopenia, moderate or worse" hint="red cells, white cells or platelets" on={s.i.counts} onChange={(counts) => set({ counts })} />
        <Toggle label="Liver or kidney disease" on={s.i.liverKidney} onChange={(liverKidney) => set({ liverKidney })} />
        <Toggle label="Active lung disease or peptic ulcer" on={s.i.lungUlcer} onChange={(lungUlcer) => set({ lungUlcer })} />
        <Toggle label="Immunodeficiency" on={s.i.immune} onChange={(immune) => set({ immune })} />
        <Toggle label="Breastfeeding" on={s.i.breastfeeding} onChange={(breastfeeding) => set({ breastfeeding })} />
        <Toggle label="Embryonic cardiac activity" on={s.i.cardiac} onChange={(cardiac) => set({ cardiac })} />
        <Toggle label="Declines transfusion" on={s.i.refusesBlood} onChange={(refusesBlood) => set({ refusesBlood })} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <LogSlider label="hCG on day 1" value={s.i.hcg} min={200} max={20000} unit="mIU/mL" onChange={(hcg) => set({ hcg })} />
        <Slider label="Mass" value={s.i.mass} min={0.5} max={6} step={0.1} unit=" cm" onChange={(mass) => set({ mass })} />
      </div>
      <div className="mt-3">
        <Verdict tone={c.tier === 'no' ? 'stop' : c.tier === 'relative' ? 'warn' : 'ok'} title={c.tier === 'no' ? (s.i.stable ? 'No methotrexate' : 'No methotrexate: resuscitate and operate') : c.tier === 'relative' ? 'Possible, with a higher chance of failure' : 'Suitable'}>
          {c.absolute.length + c.relative.length > 0 && <Bullets items={[...c.absolute, ...c.relative]} />}
          {c.tier !== 'no' && <p className="mt-1">Published success of one dose at this hCG: about {mtxSuccess(s.i.hcg)}%.{s.i.hcg > 5000 ? ' Discuss the two-dose plan or surgery.' : ''}</p>}
        </Verdict>
      </div>
      {c.tier !== 'no' && (
        <>
          <h4 className="mb-1 mt-4 text-sm font-semibold">2. Dose</h4>
          <div className="grid gap-3 sm:grid-cols-2">
            <Slider label="Height" value={s.cm} min={140} max={190} unit=" cm" onChange={(cm) => setS({ ...s, cm })} />
            <Slider label="Weight" value={s.kg} min={40} max={150} unit=" kg" onChange={(kg) => setS({ ...s, kg })} />
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Stat label={`√(${s.cm} × ${s.kg} ÷ 3,600)`} value={`${area.toFixed(2)} m²`} />
            <Stat label="50 mg/m² intramuscular" value={`${round(dose)} mg`} />
          </div>
          <h4 className="mb-1 mt-4 text-sm font-semibold">3. Day 4 to day 7</h4>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="min-w-0 space-y-3">
              <Segmented label="Plan" value={protocol} options={[{ v: 'single', l: 'Single dose' }, { v: 'two', l: 'Two dose (days 1 and 4)' }]} onChange={setProtocol} />
              <LogSlider label="hCG on day 4" value={s.d4} min={100} max={20000} unit="mIU/mL" onChange={(d4) => setS({ ...s, d4 })} />
              <LogSlider label="hCG on day 7" value={s.d7} min={50} max={20000} unit="mIU/mL" onChange={(d7) => setS({ ...s, d7 })} />
            </div>
            <Plot w={360} h={220} x={[1, 8]} y={[0, top]} xTicks={[1, 4, 7]} yTicks={yt} xLabel="Day" yLabel="hCG" title={`hCG ${comma(s.i.hcg)}, ${comma(s.d4)}, ${comma(s.d7)} on days 1, 4 and 7`}>
              {(sx, sy) => (
                <>
                  <rect x={sx(4)} y={sy(need)} width={sx(8) - sx(4)} height={sy(0) - sy(need)} fill={G} fillOpacity={0.12} />
                  <line x1={sx(4)} x2={sx(8)} y1={sy(need)} y2={sy(need)} stroke={G} strokeDasharray="5 3" strokeWidth={1.6} />
                  <text x={sx(4.1)} y={sy(0) - 6} fontSize={9} fontWeight={600} fill={G}>15% under day 4: {comma(need)}</text>
                  <path d={pathOf([[1, s.i.hcg], [4, s.d4], [7, s.d7]], sx, sy)} fill="none" stroke="currentColor" strokeWidth={2.2} />
                  {[[1, s.i.hcg], [4, s.d4], [7, s.d7]].map(([d, h]) => (
                    <g key={d}><circle cx={sx(d)} cy={sy(h)} r={4.5} fill={d === 7 ? (n.ok ? G : R) : B} stroke="white" /><text x={sx(d)} y={sy(h) - 8} fontSize={10} textAnchor="middle" fontWeight={700} fill="currentColor">{comma(h)}</text></g>
                  ))}
                </>
              )}
            </Plot>
          </div>
          <div className="mt-2"><Verdict tone={n.ok ? 'ok' : 'warn'} title={`Day 4 to 7: (${comma(s.d4)} − ${comma(s.d7)}) ÷ ${comma(s.d4)} = ${n.fall >= 0 ? `${round(n.fall, 1)}% fall` : `${round(-n.fall, 1)}% rise`}`}>
            {n.text}{s.d4 > s.i.hcg ? ' The rise from day 1 to day 4 is expected and is not failure.' : ''} New severe pain, fainting or shoulder pain overrides every number.
          </Verdict></div>
        </>
      )}
    </Frame>
  );
}

/* ───────────────────────── 6. ectopic-triage ───────────────────────── */

const EctopicTriage = () => (
  <Tree id="ectopic-triage" title="Pregnant with pain or bleeding" sub="Walk one patient through the emergency department." src={['ea-pb193', 'ea-aafp20', 'ea-acepnow']} start="vitals"
    nodes={{
      vitals: { q: 'How is she?', help: 'Pulse, blood pressure, belly. A young patient can hold her pressure until late.', options: [
        { label: 'Shocked, fainting or rigid abdomen', next: 'fluid' }, { label: 'Stable', next: 'scan' }] },
      fluid: { q: 'Bedside ultrasound while two large lines go in', help: 'Do not send her to the radiology suite.', options: [
        { label: 'Free fluid, nothing in the uterus', result: { tone: 'stop', title: 'Ruptured ectopic until surgery proves otherwise', body: 'Activate blood, call gynecology and anesthesia, operate now. Do not wait for hCG.', src: ['ea-pb193'] } },
        { label: 'No free fluid, heavy vaginal bleeding', result: { tone: 'stop', title: 'Think uterine hemorrhage', body: 'Resuscitate, look for tissue in the cervix (removing it can stop the bleeding), and prepare for aspiration.', src: ['ea-aafp19'] } },
        { label: 'No free fluid, no bleeding', result: { tone: 'warn', title: 'Look for another cause too', body: 'Sepsis, torsion, appendicitis, ruptured cyst. Keep ectopic on the list and get formal imaging with a doctor beside her.', src: ['ea-aafp20'] } }] },
      scan: { q: 'Transvaginal scan, whatever the hCG. What does it show?', help: 'Waiting for a "high enough" level misses ectopics.', options: [
        { label: 'Yolk sac or embryo in the uterus', next: 'ivf' }, { label: 'Mass beside the ovary, or embryo outside the uterus', next: 'mass' },
        { label: 'Empty sac in the uterus, no yolk sac', result: { tone: 'info', title: 'Probable intrauterine pregnancy', body: 'Rescan in 7 to 10 days. Return for pain or fainting. If the pain is one-sided, look at the adnexa again today.', src: ['ea-lexicon'] } },
        { label: 'Nothing anywhere', next: 'hcg' }] },
      ivf: { q: 'Did she conceive with IVF or ovulation drugs, or is the pain unexplained?', options: [
        { label: 'Yes', result: { tone: 'warn', title: 'Search for a heterotopic pregnancy', body: 'After IVF it reaches 1 in 100. Examine both adnexa and the pelvis for fluid before calling it safe.', src: ['ea-pb193'] } },
        { label: 'No', result: { tone: 'ok', title: 'Definite intrauterine pregnancy', body: 'Ectopic is effectively excluded. Follow the pregnancy by ultrasound.', src: ['ea-pb193', 'ea-lexicon'] } }] },
      mass: { q: 'Cardiac activity, hCG over 5,000, mass over 4 cm, or a contraindication to methotrexate?', options: [
        { label: 'Any of these, or she prefers surgery', result: { tone: 'warn', title: 'Laparoscopy is the stronger choice', body: 'Salpingectomy if the other tube looks healthy. Salpingostomy if it does not, with hCG follow-up to the nonpregnant level.', src: ['ea-pb193', 'ea-esep'] } },
        { label: 'None, hCG under 200 and falling', result: { tone: 'ok', title: 'Waiting is reasonable', body: 'About 88% resolve. hCG every 48 hours at first; treat if it stalls or pain starts.', src: ['ea-pb193', 'ea-aafp20'] } },
        { label: 'None, and she can come back', result: { tone: 'ok', title: 'Methotrexate 50 mg/m²', body: 'After blood count, liver and kidney tests. hCG on days 4 and 7. Use the planner below for the dose.', src: ['ea-pb193'] } }] },
      hcg: { q: 'Pregnancy of unknown location. What is the hCG?', options: [
        { label: 'Under 3,500', result: { tone: 'info', title: 'Home with a 48-hour test and clear warnings', body: 'She must be stable and able to return. Repeat hCG at 48 hours and judge it by the starting level. No methotrexate on one value.', src: ['ea-pb193', 'ea-connolly'] } },
        { label: '3,500 or more', result: { tone: 'warn', title: 'Abnormal is likely, not certain', body: 'With no sac above the discriminatory level, 50 to 70% are ectopic. Get an expert scan and gynecology today. If the pregnancy is wanted, repeat hCG and scan before any treatment that would end it.', src: ['ea-pb193'] } }] },
    }} />
);

/* ───────────────────────── 7. loss-classifier ───────────────────────── */

const LOSS_PRESETS: { l: string; v: LossIn }[] = [
  { l: 'Spotting, ongoing', v: { os: 'closed', scan: 'cardiac', bleeding: 'some', fever: false, passed: false } },
  { l: 'No symptoms, no activity', v: { os: 'closed', scan: 'dead', bleeding: 'none', fever: false, passed: false } },
  { l: 'Heavy, tissue left', v: { os: 'open', scan: 'tissue', bleeding: 'heavy', fever: false, passed: true } },
  { l: 'Empty, never scanned', v: { os: 'closed', scan: 'empty', bleeding: 'some', fever: false, passed: false } },
  { l: 'Fever and tissue', v: { os: 'open', scan: 'tissue', bleeding: 'some', fever: true, passed: true } },
];

function LossDrawing({ i }: { i: LossIn }) {
  const open = i.os === 'open';
  const w = open ? 13 : 2.5;
  const drops = i.bleeding === 'none' ? 0 : i.bleeding === 'some' ? 3 : 9;
  return (
    <svg viewBox="0 0 240 250" className="mx-auto h-auto w-full max-w-[300px]" role="img" aria-label="Uterus in section">
      <title>{`Cervix ${i.os}, bleeding ${i.bleeding}, cavity: ${i.scan}`}</title>
      <path d="M58 70 Q120 6 182 70 Q196 120 164 158 L156 214 Q120 226 84 214 L76 158 Q44 120 58 70 Z" fill={i.fever ? 'hsl(10 75% 60%)' : 'hsl(345 50% 68%)'} stroke="hsl(345 45% 42%)" strokeWidth={2} />
      <path d={`M80 76 Q120 58 160 76 Q152 122 ${120 + w} 156 L${120 + w} 220 L${120 - w} 220 L${120 - w} 156 Q88 122 80 76 Z`} fill="hsl(345 60% 91%)" />
      {(i.scan === 'cardiac' || i.scan === 'dead' || i.scan === 'uncertain') && (
        <g>
          <ellipse cx={120} cy={open && i.scan === 'dead' ? 124 : 96} rx={27} ry={21} fill="hsl(215 30% 22%)" stroke="hsl(0 0% 96%)" strokeWidth={4} />
          <ellipse cx={118} cy={(open && i.scan === 'dead' ? 124 : 96) + 5} rx={i.scan === 'uncertain' ? 6 : 12} ry={i.scan === 'uncertain' ? 3 : 5} fill="hsl(30 50% 78%)" />
          {i.scan === 'cardiac' && <circle cx={118} cy={101} r={2.6} fill="hsl(0 85% 55%)" className="motion-safe:animate-pulse" />}
          <circle cx={134} cy={open && i.scan === 'dead' ? 116 : 88} r={5} fill="none" stroke="hsl(45 70% 75%)" strokeWidth={1.8} />
        </g>
      )}
      {i.scan === 'tissue' && <path d="M96 80 Q108 72 122 82 Q140 76 144 92 Q138 112 122 112 Q100 114 96 80 Z" fill="hsl(5 55% 42%)" />}
      {i.scan === 'empty' && <path d="M120 80 L120 150" stroke="hsl(345 40% 60%)" strokeWidth={3} />}
      {Array.from({ length: drops }, (_, k) => <ellipse key={k} cx={108 + (k % 3) * 12} cy={228 + Math.floor(k / 3) * 7} rx={2.6} ry={3.4} fill="hsl(355 80% 45%)" />)}
      <g fontSize={10} fill="currentColor"><text x={186} y={190} >{open ? 'os open' : 'os closed'}</text><line x1={184} x2={120 + w} y1={187} y2={180} stroke="currentColor" strokeWidth={0.8} /></g>
    </svg>
  );
}

function LossClassifier() {
  const [i, setI] = useState<LossIn>(LOSS_PRESETS[0].v);
  const r = classifyLoss(i);
  return (
    <Frame id="loss-classifier" title="Name the state" sub="Cervix, scan, bleeding and fever give one name and one next step." src={['ea-lexicon', 'ea-aafp19', 'ea-prism', 'ea-nice126']}>
      <Presets items={LOSS_PRESETS} onPick={setI} />
      <div className="grid gap-4 md:grid-cols-2">
        <LossDrawing i={i} />
        <div className="min-w-0 space-y-3">
          <Segmented label="Internal os" value={i.os} options={[{ v: 'closed', l: 'Closed' }, { v: 'open', l: 'Open' }]} onChange={(os) => setI({ ...i, os })} />
          <Segmented label="Scan" value={i.scan} options={[{ v: 'cardiac', l: 'Cardiac activity' }, { v: 'uncertain', l: 'Concerning' }, { v: 'dead', l: 'Loss diagnosed' }, { v: 'tissue', l: 'Tissue left' }, { v: 'empty', l: 'Empty' }]} onChange={(scan) => setI({ ...i, scan })} />
          <Segmented label="Bleeding" value={i.bleeding} options={[{ v: 'none', l: 'None' }, { v: 'some', l: 'Light' }, { v: 'heavy', l: 'Heavy' }]} onChange={(bleeding) => setI({ ...i, bleeding })} />
          <Toggle label="Fever or uterine tenderness" on={i.fever} onChange={(fever) => setI({ ...i, fever })} />
          <Toggle label="A pregnancy was seen in the uterus before, and tissue passed" on={i.passed} onChange={(passed) => setI({ ...i, passed })} />
        </div>
      </div>
      <div className="mt-3"><Verdict tone={r.tone} title={r.name}>
        <p><b>Old name:</b> {r.old}.</p><p><b>Why:</b> {r.why}</p><p><b>Next:</b> {r.next}</p>
      </Verdict></div>
    </Frame>
  );
}

/* ───────────────────────── 8. loss-options ───────────────────────── */

type LossType = 'unpassed' | 'incomplete';
type Route = 'wait' | 'tablets' | 'aspiration';
const MIST: Record<LossType, Record<Route, { unplanned: number; bleed: number; inf: number }>> = {
  unpassed: { wait: { unplanned: 50, bleed: 12, inf: 3 }, tablets: { unplanned: 15, bleed: 11, inf: 2 }, aspiration: { unplanned: 6, bleed: 9, inf: 3 } },
  incomplete: { wait: { unplanned: 25, bleed: 10, inf: 2 }, tablets: { unplanned: 7, bleed: 9, inf: 2 }, aspiration: { unplanned: 2, bleed: 7, inf: 3 } },
};
const ADMIT: Record<Route, number> = { wait: 49, tablets: 18, aspiration: 8 };
const ROUTES: { v: Route; l: string }[] = [{ v: 'wait', l: 'Waiting' }, { v: 'tablets', l: 'Tablets' }, { v: 'aspiration', l: 'Aspiration' }];

function Icons({ n, label }: { n: number; label: string }) {
  return (
    <svg viewBox="0 0 208 108" className="h-auto w-full" role="img" aria-label={`${n} of 100: ${label}`}>
      <title>{`${n} of 100: ${label}`}</title>
      {Array.from({ length: 100 }, (_, k) => {
        const x = 8 + (k % 20) * 10.1;
        const y = 8 + Math.floor(k / 20) * 20;
        const on = k < n;
        return <g key={k} fill={on ? R : 'hsl(150 40% 45% / .45)'}><circle cx={x} cy={y} r={3} /><path d={`M${x - 3.6} ${y + 12} v-5 a3.6 3.6 0 0 1 7.2 0 v5 z`} /></g>;
      })}
    </svg>
  );
}

function LossOptions() {
  const [type, setType] = useState<LossType>('unpassed');
  const [route, setRoute] = useState<Route>('wait');
  const [mife, setMife] = useState(true);
  const d = MIST[type][route];
  const pre = mife ? { done: 84, asp: 9 } : { done: 67, asp: 24 };
  return (
    <Frame id="loss-options" title="Waiting, tablets or aspiration" sub="What happens to 100 women who choose each route. MIST, 1,200 women under 13 weeks." src={['ea-mist', 'ea-prefair', 'ea-zhang', 'ea-nice126']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Segmented label="What the scan shows" value={type} options={[{ v: 'unpassed', l: 'Not yet passed' }, { v: 'incomplete', l: 'Incomplete' }]} onChange={setType} />
        <Segmented label="Her choice" value={route} options={ROUTES} onChange={setRoute} />
      </div>
      <div className="mt-3 grid items-center gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1 text-sm font-semibold">Unplanned curettage: {d.unplanned} of 100</div>
          <Icons n={d.unplanned} label="needed a curettage they had not planned" />
        </div>
        <div className="grid grid-cols-2 gap-2" aria-live="polite">
          <Stat label="Median bleeding" value={`${d.bleed} days`} />
          <Stat label="Infection by 14 days" value={`${d.inf}%`} />
          <Stat label="Unplanned admission*" value={`${ADMIT[route]}%`} />
          <Stat label="How" value={<span className="text-sm">{route === 'wait' ? 'No treatment, 7 to 14 days first' : route === 'tablets' ? (type === 'unpassed' ? 'Mifepristone, then misoprostol' : 'Misoprostol 600 mcg once') : 'Suction, clinic or theatre'}</span>} />
        </div>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">*Admission is for both groups together. For aspiration, "unplanned" means a repeat procedure.</p>
      {route === 'tablets' && type === 'unpassed' && (
        <div className="mt-3 rounded-xl border p-3">
          <Toggle label="Mifepristone 200 mg first" hint="PreFaiR, 300 women: one dose of misoprostol 800 mcg vaginally about 24 hours later" on={mife} onChange={setMife} />
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <div><div className="text-sm font-semibold">Aspiration needed: {pre.asp} of 100</div><Icons n={pre.asp} label="needed aspiration" /></div>
            <Verdict tone={mife ? 'ok' : 'warn'} title={`${pre.done}% passed the sac after one dose`}>{mife ? 'Relative risk of needing aspiration 0.37 (95% CI 0.21 to 0.68) compared with misoprostol alone.' : 'Without mifepristone about 1 in 4 went on to aspiration.'}</Verdict>
          </div>
        </div>
      )}
      <div className="mt-3"><Verdict tone="info" title={route === 'wait' ? 'Suits a stable woman who wants no treatment and can come back' : route === 'tablets' ? 'Suits a woman who wants it at home and at a planned time' : 'Suits heavy bleeding, infection, anemia, or a wish to be finished'}>
        Infection hardly differs, so preference decides. Heavy bleeding, fever or instability removes the choice: aspirate.
      </Verdict></div>
    </Frame>
  );
}

/* ───────────────────────── 9. rpl-workup ───────────────────────── */

const RPL_PRESETS: { l: string; v: RplIn }[] = [
  { l: 'Two early losses, no tissue', v: { losses: 2, consecutive: true, tissue: 'none', aplFlag: false, glucoseRisk: false } },
  { l: 'Age 41, trisomy found', v: { losses: 2, consecutive: true, tissue: 'aneuploid', aplFlag: false, glucoseRisk: true } },
  { l: 'Three, last at 11 weeks', v: { losses: 3, consecutive: true, tissue: 'euploid', aplFlag: true, glucoseRisk: false } },
  { l: 'Unbalanced translocation', v: { losses: 3, consecutive: false, tissue: 'unbalanced', aplFlag: false, glucoseRisk: false } },
];

function RplWorkup() {
  const [i, setI] = useState<RplIn>(RPL_PRESETS[2].v);
  const plan = rplPlan(i);
  const defs = [
    { n: 'ASRM 2026', ok: i.losses >= 2, rule: 'two or more, any order' },
    { n: 'ESHRE 2022', ok: i.losses >= 2, rule: 'two or more' },
    { n: 'RCOG 2023', ok: i.losses >= 3, rule: 'three or more, judgment after two' },
  ];
  return (
    <Frame id="rpl-workup" title="Recurrent loss: which tests, and why" sub="Change the history and watch the list. Based on the ASRM 2026 opinion." src={['ea-asrm26', 'ea-eshre', 'ea-rcog17', 'ea-alife2', 'ea-tablet', 'ea-aps23']}>
      <Presets items={RPL_PRESETS} onPick={setI} label="Histories" />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Losses" value={i.losses} min={1} max={5} onChange={(losses) => setI({ ...i, losses })} />
          <Segmented label="Tissue result" value={i.tissue} options={[{ v: 'none', l: 'Not tested' }, { v: 'aneuploid', l: 'Aneuploid' }, { v: 'euploid', l: 'Normal' }, { v: 'unbalanced', l: 'Unbalanced' }]} onChange={(tissue) => setI({ ...i, tissue })} />
          <Toggle label="Losses in a row" on={i.consecutive} onChange={(consecutive) => setI({ ...i, consecutive })} />
          <Toggle label="Clot, loss at 10 weeks or later, or severe placental disease" on={i.aplFlag} onChange={(aplFlag) => setI({ ...i, aplFlag })} />
          <Toggle label="Diabetes risk factor" hint="high BMI, over 40, PCOS, earlier gestational diabetes" on={i.glucoseRisk} onChange={(glucoseRisk) => setI({ ...i, glucoseRisk })} />
          <div className="space-y-1 text-sm">
            {defs.map((d) => <div key={d.n} className="flex justify-between gap-2 rounded-lg bg-muted/60 px-2.5 py-1"><span>{d.n} <span className="text-xs text-muted-foreground">({d.rule})</span></span><b>{d.ok ? 'Meets' : 'Not yet'}</b></div>)}
          </div>
        </div>
        <ul className="min-w-0 space-y-1.5" aria-live="polite">
          {plan.map((t) => (
            <li key={t.name} className={cn('rounded-xl border p-2.5 text-sm', t.order ? 'border-emerald-500/50 bg-emerald-500/10' : 'opacity-75')}>
              <div className="flex items-baseline justify-between gap-2"><span className="font-semibold">{t.name}</span><span className="shrink-0 text-xs font-bold">{t.order ? 'ORDER' : 'SKIP'}</span></div>
              <div className="text-xs text-muted-foreground">{t.why}</div>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3"><Verdict tone={i.losses < 2 ? 'info' : 'ok'} title={i.losses < 2 ? 'One loss: no work-up' : i.tissue === 'aneuploid' ? 'The loss is explained: most of the list falls away' : 'Test, then treat only what works'}>
        {i.losses < 2 ? 'Risk rises only from odds of 1 to about 1.5 after one loss. Reassure, and look at antiphospholipid features if it was at 10 weeks or later.' : 'What works: aspirin plus heparin for antiphospholipid syndrome, correcting thyroid disease and diabetes, and support. 50 to 80% have a later success without specific treatment.'}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────────────────── 10. abortion-methods ───────────────────────── */

type Method = 'tablets' | 'aspiration' | 'de' | 'induction';
const METHODS: { id: Method; name: string; from: number; to: number; hue: number; note: string }[] = [
  { id: 'tablets', name: 'Tablets (US label)', from: 35, to: 70, hue: 320, note: 'to 10 weeks' },
  { id: 'aspiration', name: 'Aspiration', from: 35, to: 97, hue: 210, note: 'below 14 weeks' },
  { id: 'de', name: 'D&E', from: 98, to: 161, hue: 35, note: 'from 14 weeks' },
  { id: 'induction', name: 'Medical, repeated doses', from: 84, to: 161, hue: 150, note: 'from 12 weeks' },
];

function AbortionMethods() {
  const [d, setD] = useState(60);
  const [m, setM] = useState<Method>('tablets');
  const open = METHODS.filter((x) => d >= x.from && d <= x.to);
  const cur = open.find((x) => x.id === m) ?? open[0];
  const lab = d <= 49 ? [98.1, 0.3, '49 days or less'] : d <= 56 ? [96.8, 0.8, '50 to 56 days'] : d <= 63 ? [94.7, 2, '57 to 63 days'] : [92.7, 3.1, '64 to 70 days'];
  const x = (v: number) => 96 + ((v - 35) / 126) * 252;
  const det: Record<Method, { how: string; num: { l: string; v: string }[]; know: string }> = {
    tablets: { how: 'Mifepristone 200 mg by mouth blocks progesterone. Misoprostol 800 mcg in the cheeks 24 to 48 hours later makes the uterus contract.', num: [{ l: `Complete, ${lab[2]}`, v: `${lab[0]}%` }, { l: 'Procedure needed', v: `${lab[1]}%` }, { l: 'Major complication', v: '0.31%' }, { l: 'Bleeding', v: '9 to 16 days' }], know: d > 63 ? 'At 64 to 70 days a second misoprostol dose reached 99.6% in one series. After 70 days this is off the US label; WHO supports it to 12 weeks.' : 'Exclude ectopic and remove any IUD first. Confirm completion at 7 to 14 days.' },
    aspiration: { how: 'Local or deeper anesthesia, gentle dilation, then a soft or rigid tube and suction for a few minutes. The tissue is checked at once.', num: [{ l: 'Major complication', v: '0.16%' }, { l: 'All complications', v: '1.3%' }, { l: 'Antibiotic', v: 'Before' }, { l: 'IUD', v: 'Same day' }], know: 'Suction has replaced sharp curettage. No villi in the tissue means search for an ectopic.' },
    de: { how: 'The cervix is prepared with medicine, osmotic dilators or both, then the uterus is emptied with suction and forceps under ultrasound.', num: [{ l: 'Major complication, later procedures', v: '0.41%' }, { l: 'Complications in one cohort', v: '3%' }, { l: 'Antibiotic', v: 'Before' }, { l: 'Dilators plus medicine', v: 'From 19 wk' }], know: 'In a US cohort for fetal anomaly or death, D&E had fewer complications than induction: 3% against 24%.' },
    induction: { how: 'Mifepristone 200 mg, then misoprostol 400 mcg every 3 hours until the pregnancy passes, in a facility.', num: [{ l: 'Complications in one cohort', v: '24%' }, { l: 'Dose interval', v: '3 hours' }, { l: 'Antibiotic', v: 'Not routine' }, { l: 'Intact fetus', v: 'Yes' }], know: 'It lets a family hold their baby and allows a full examination.' },
  };
  const k = det[cur.id];
  return (
    <Frame id="abortion-methods" title="Method by gestation" sub="Move the gestation. The methods that fit light up, with how each works and its numbers." src={['ea-label', 'ea-who', 'ea-upadhyay15', 'ea-bryant', 'ea-aafp21', 'ea-zane']}>
      <Slider label={`Gestation: ${wd(d)} weeks`} value={d} min={35} max={161} unit=" days" onChange={setD} />
      <svg viewBox="0 0 360 126" className="mt-2 h-auto w-full" role="img" aria-label="Methods by gestational age">
        <title>{`At ${wd(d)} weeks: ${open.map((o) => o.name).join(', ')}`}</title>
        {METHODS.map((b, n) => {
          const on = d >= b.from && d <= b.to;
          return (
            <g key={b.id} onClick={() => on && setM(b.id)} className={on ? 'cursor-pointer' : undefined}>
              <text x={92} y={21 + n * 24} fontSize={9} textAnchor="end" fill="currentColor" fontWeight={on ? 700 : 400}>{b.id === 'induction' ? 'Repeated doses' : b.name.replace(' (US label)', '')}</text>
              <rect x={x(b.from)} y={10 + n * 24} width={x(b.to) - x(b.from)} height={17} rx={5} fill={`hsl(${b.hue} 65% 50%)`} fillOpacity={on ? 0.75 : 0.22} stroke={cur.id === b.id ? 'currentColor' : 'none'} strokeWidth={1.6} />
              <text x={x(b.from) + 5} y={22 + n * 24} fontSize={8.5} fill="currentColor">{b.note}</text>
            </g>
          );
        })}
        <line x1={x(d)} x2={x(d)} y1={4} y2={108} stroke={R} strokeWidth={2} />
        <g fontSize={9} fill="currentColor" className="text-muted-foreground">{[5, 8, 10, 12, 14, 18, 22].map((w) => <text key={w} x={x(w * 7)} y={120} textAnchor="middle">{w === 5 ? '5 wk' : w}</text>)}</g>
      </svg>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {METHODS.map((b) => { const on = open.includes(b); return <button key={b.id} type="button" disabled={!on} aria-pressed={cur.id === b.id} onClick={() => setM(b.id)} className={cn('rounded-full border px-3 py-1 text-xs font-medium transition', cur.id === b.id ? 'border-primary bg-primary/10' : on ? 'hover:bg-muted' : 'opacity-40')}>{b.name}</button>; })}
      </div>
      <div className="mt-3 rounded-xl border p-3" aria-live="polite">
        <div className="font-semibold">{cur.name}</div>
        <p className="mt-1 text-sm">{k.how}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{k.num.map((s) => <Stat key={s.l} label={s.l} value={<span className="text-base">{s.v}</span>} />)}</div>
        <p className="mt-2 text-sm text-muted-foreground">{k.know}</p>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">US mortality 1998 to 2010: 0.3 per 100,000 at 8 weeks or less, 6.7 at 18 weeks or more. State law may set a lower limit than medicine does.</p>
    </Frame>
  );
}

/* ───────────────────────── 11. after-warning ───────────────────────── */

const AfterWarning = () => (
  <Sorter id="after-warning" title="The phone call after tablets or a procedure" sub="Expected, call today, or emergency?" src={['ea-label', 'ea-aafp21']}
    buckets={[
      { id: 'ok', label: 'Expected', hue: 150, hint: 'explain and reassure' },
      { id: 'call', label: 'Same-day contact', hue: 35, hint: 'needs an assessment' },
      { id: 'er', label: 'Emergency now', hue: 0, hint: 'send to hospital' },
    ]}
    items={[
      { text: 'Cramps and clots 3 hours after misoprostol, one pad an hour', bucket: 'ok', why: 'The heavy phase lasts about 3 to 5 hours. One pad an hour is under the limit.' },
      { text: 'Two thick pads soaked each hour for the last two hours', bucket: 'er', why: 'This is the label’s limit. She may need emptying of the uterus and blood.' },
      { text: 'Chills and 37.9 °C an hour after misoprostol', bucket: 'ok', why: 'A brief low fever is a prostaglandin effect. It should be gone by the next day.' },
      { text: 'Day 3: weak, vomiting, heart racing, no fever', bucket: 'er', why: 'Illness more than 24 hours after misoprostol can be clostridial sepsis, which may never cause fever.' },
      { text: 'No bleeding at all 2 days after misoprostol', bucket: 'call', why: 'The treatment failed or the pregnancy is ectopic. She needs a scan. One-sided pain makes it an emergency.' },
      { text: 'Fainted, with pain at the tip of the shoulder', bucket: 'er', why: 'Blood under the diaphragm: ruptured ectopic until proved otherwise.' },
      { text: 'Light brown spotting on day 12', bucket: 'ok', why: 'Bleeding lasts 9 to 16 days on average.' },
      { text: '38.4 °C for 6 hours on day 4, with belly pain', bucket: 'er', why: 'Fever of 38 °C or higher for more than 4 hours needs examination, cultures and antibiotics without delay.' },
      { text: 'Still nauseated and breasts tender 2 weeks later', bucket: 'call', why: 'Possible continuing pregnancy. Check with a scan or hCG.' },
    ]} />
);

/* ───────────────────────── 12. mole-genetics ───────────────────────── */

function Sperm({ x, y, s, dup }: { x: number; y: number; s: 'X' | 'Y'; dup?: boolean }) {
  const c = s === 'X' ? 'hsl(210 75% 52%)' : 'hsl(190 75% 42%)';
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-11 0 q-9 -7 -17 0 t-17 0" fill="none" stroke={c} strokeWidth={2.2} strokeLinecap="round" />
      <ellipse cx={0} cy={0} rx={12} ry={8.5} fill={c} />
      <text x={0} y={3.5} fontSize={10} textAnchor="middle" fill="white" fontWeight={700}>{s}</text>
      {dup && <text x={0} y={-13} fontSize={9} textAnchor="middle" fill="currentColor">copies itself</text>}
    </g>
  );
}

function MoleGenetics() {
  const [egg, setEgg] = useState<Egg>('empty');
  const [plan, setPlan] = useState<SpermPlan>('dup');
  const [s1, setS1] = useState<'X' | 'Y'>('X');
  const [s2, setS2] = useState<'X' | 'Y'>('Y');
  const r = fertilize(egg, plan, s1, s2);
  const sets = [...(egg === 'normal' ? [{ c: 'hsl(335 70% 55%)', t: 'X', m: 'mother' }] : []), ...(plan === 'one' ? [s1] : plan === 'dup' ? [s1, s1] : [s1, s2]).map((t) => ({ c: t === 'X' ? 'hsl(210 75% 52%)' : 'hsl(190 75% 42%)', t, m: 'father' }))];
  const swollen = r.kind === 'complete' ? 10 : r.kind === 'partial' ? 4 : 0;
  const tone = r.kind === 'normal' ? 'ok' : r.kind === 'none' ? 'info' : 'warn';
  return (
    <Frame id="mole-genetics" title="Build the conception" sub="Choose an egg and a sperm. The balance of mother’s and father’s genes decides what grows." src={['ea-joyce', 'ea-figo25', 'ea-albright']}>
      <Presets label="Show me" items={[
        { l: 'Normal', v: ['normal', 'one', 'X', 'Y'] as const }, { l: 'Common complete mole', v: ['empty', 'dup', 'X', 'Y'] as const },
        { l: 'Two-sperm complete mole', v: ['empty', 'two', 'X', 'Y'] as const }, { l: 'Partial mole', v: ['normal', 'two', 'X', 'Y'] as const },
      ]} onPick={([e, p, a, b]) => { setEgg(e); setPlan(p); setS1(a); setS2(b); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <svg viewBox="0 0 360 236" className="h-auto w-full" role="img" aria-label="Fertilization and the placenta that results">
          <title>{`Result: ${r.karyotype}, ${r.kind}`}</title>
          <circle cx={148} cy={62} r={42} fill="hsl(40 70% 85%)" stroke="hsl(40 50% 55%)" strokeWidth={5} />
          <circle cx={148} cy={62} r={14} fill={egg === 'normal' ? 'hsl(335 70% 55%)' : 'none'} stroke="hsl(335 60% 45%)" strokeDasharray={egg === 'normal' ? undefined : '3 3'} strokeWidth={1.6} />
          <text x={148} y={66} fontSize={10} textAnchor="middle" fontWeight={700} fill={egg === 'normal' ? 'white' : 'hsl(335 60% 35%)'}>{egg === 'normal' ? 'X' : 'empty'}</text>
          <Sperm x={66} y={plan === 'two' ? 42 : 62} s={s1} dup={plan === 'dup'} />
          {plan === 'two' && <Sperm x={66} y={84} s={s2} />}
          <path d="M202 62 h26 m-7 -6 l7 6 l-7 6" stroke="currentColor" fill="none" strokeWidth={2} />
          {sets.map((c, k) => (
            <g key={k}><rect x={242 + k * 38} y={36} width={28} height={48} rx={8} fill={c.c} /><text x={256 + k * 38} y={64} fontSize={13} textAnchor="middle" fill="white" fontWeight={700}>{c.t}</text><text x={256 + k * 38} y={98} fontSize={8.5} textAnchor="middle" fill="currentColor">{c.m}</text></g>
          ))}
          <text x={242} y={26} fontSize={10} fontWeight={700} fill="currentColor">{sets.length} set{sets.length > 1 ? 's' : ''} of 23</text>
          {/* placenta strip */}
          <text x={10} y={132} fontSize={10} fontWeight={700} fill="currentColor">Placental villi</text>
          <rect x={10} y={140} width={230} height={86} rx={10} fill="hsl(345 50% 60% / .16)" stroke="currentColor" strokeOpacity={0.3} />
          {r.kind !== 'none' && Array.from({ length: 10 }, (_, k) => {
            const big = k * 7 % 10 < swollen;
            const x = 32 + (k % 5) * 46;
            const y = 162 + Math.floor(k / 5) * 42;
            return <g key={k}><circle cx={x} cy={y} r={big ? 17 : 8} fill={big ? 'hsl(200 60% 82%)' : 'hsl(345 55% 62%)'} stroke="hsl(345 45% 45%)" strokeWidth={big ? 1.6 : 1.2} />{!big && <circle cx={x} cy={y} r={2.4} fill="hsl(0 70% 45%)" />}</g>;
          })}
          <text x={300} y={132} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">Fetus</text>
          <circle cx={300} cy={184} r={42} fill="hsl(210 40% 60% / .14)" stroke="currentColor" strokeOpacity={0.3} />
          {r.kind === 'normal' || r.kind === 'partial'
            ? <g fill="hsl(28 50% 65%)" transform={r.kind === 'partial' ? 'translate(300 184) scale(.6) translate(-300 -184)' : undefined}><circle cx={291} cy={168} r={12} /><path d="M285 180 Q312 178 316 200 Q306 214 292 204 Q282 194 285 180 Z" /></g>
            : <text x={300} y={188} fontSize={11} textAnchor="middle" fill="currentColor">none</text>}
        </svg>
        <div className="min-w-0 space-y-3">
          <Segmented label="Egg" value={egg} options={[{ v: 'normal', l: 'Normal (23,X)' }, { v: 'empty', l: 'No working DNA' }]} onChange={setEgg} />
          <Segmented label="Sperm" value={plan} options={[{ v: 'one', l: 'One' }, { v: 'dup', l: 'One, duplicated' }, { v: 'two', l: 'Two' }]} onChange={setPlan} />
          <Segmented label={plan === 'two' ? 'First sperm carries' : 'Sperm carries'} value={s1} options={[{ v: 'X', l: 'X' }, { v: 'Y', l: 'Y' }]} onChange={setS1} />
          {plan === 'two' && <Segmented label="Second sperm carries" value={s2} options={[{ v: 'X', l: 'X' }, { v: 'Y', l: 'Y' }]} onChange={setS2} />}
          <div className="grid grid-cols-2 gap-2"><Stat label="Karyotype" value={r.karyotype} /><Stat label="Neoplasia after it" value={r.neoplasia} /></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={tone} title={{ normal: 'Normal conception', complete: 'Complete mole', partial: 'Partial mole', none: 'Nothing develops' }[r.kind]}>
        <p>{r.why}</p>
        <Bullets items={[`p57 staining: ${r.p57}`, `Villi: ${r.villi}`, `Fetus: ${r.fetus}`, `How often: ${r.share}`]} />
      </Verdict></div>
    </Frame>
  );
}

/* ───────────────────────── 13. mole-followup ───────────────────────── */

const PATTERNS: MolePattern[] = ['rise', 'normal', 'plateau'];
function MoleFollowup() {
  const [n, setN] = useState(0);
  const [week, setWeek] = useState(1);
  const [call, setCall] = useState<number | null>(null);
  const p = PATTERNS[n % 3];
  const vals = useMemo(() => moleSeries(p, 60000 + ((n * 37) % 5) * 45000), [p, n]);
  const crit = gtnCriterion(vals);
  const norm = firstNormalWeek(vals);
  const last = vals.length - 1;
  const done = call !== null || week >= last;
  const Y: [number, number] = [0, 5.9];
  const reset = (k: number) => { setN(k); setWeek(1); setCall(null); };
  const verdict = () => {
    if (call !== null) {
      if (crit && call === crit.week) return { tone: 'ok' as const, t: `Right, week ${call}: ${crit.type === 'rise' ? 'three weekly values in a row, each higher' : 'four values over three weeks without a fall'}`, d: 'Exclude a new pregnancy, then stage and score. No biopsy is needed.' };
      if (crit && call > crit.week) return { tone: 'warn' as const, t: `Neoplasia, but the criterion was already met in week ${crit.week}`, d: crit.type === 'rise' ? 'Three consecutive weekly values were rising by then.' : 'Four values over three weeks had stayed within 10% of each other by then.' };
      if (crit) return { tone: 'stop' as const, t: 'Too early to call', d: `One flat or higher value can be noise. This curve meets the criterion in week ${crit.week}.` };
      return { tone: 'stop' as const, t: 'Not neoplasia', d: `The curve falls at every test and is under 5 mIU/mL by week ${norm}. Treating here would give chemotherapy to a healthy woman.` };
    }
    if (done) return crit ? { tone: 'warn' as const, t: `You watched past the diagnosis (week ${crit.week})`, d: crit.type === 'rise' ? 'It had risen on three weekly tests in a row.' : 'It had not fallen across four tests in three weeks.' }
      : { tone: 'ok' as const, t: `Right to wait: normal by week ${norm}`, d: 'Complete mole: now monthly for 6 months. Partial mole: one more test in a month.' };
    return null;
  };
  const v = verdict();
  const shown = vals.slice(0, week + 1);
  const span = crit && done ? [crit.type === 'rise' ? crit.week - 2 : crit.week - 3, crit.week] : null;
  return (
    <Frame id="mole-followup" title="Watch the curve, call it in time" sub="Weekly hCG after a mole is evacuated. Draw the next test, or say when it becomes neoplasia." src={['ea-figo25', 'ea-albright']}>
      <Plot w={360} h={250} x={[0, 11]} y={Y} xTicks={[0, 2, 4, 6, 8, 10]} xLabel="Weeks after evacuation" title={`Weekly hCG on a log scale, ${week} weeks shown`}>
        {(sx, sy) => (
          <>
            <LogGrid ticks={[1, 10, 100, 1000, 10000, 100000]} sx={sx} sy={sy} x={[0, 11]} />
            <line x1={sx(0)} x2={sx(11)} y1={sy(Math.log10(5))} y2={sy(Math.log10(5))} stroke={G} strokeDasharray="5 3" strokeWidth={1.4} />
            <text x={sx(0.1)} y={sy(Math.log10(5)) + 11} fontSize={9} fontWeight={600} fill={G}>normal: under 5</text>
            {span && <rect x={sx(span[0]) - 5} y={sy(Y[1])} width={sx(span[1]) - sx(span[0]) + 10} height={sy(0) - sy(Y[1])} fill={R} fillOpacity={0.14} />}
            <path d={pathOf(shown.map((h, w) => [w, Math.log10(Math.max(1, h))]), sx, sy)} fill="none" stroke={B} strokeWidth={2.2} />
            {shown.map((h, w) => (
              <g key={w}><circle cx={sx(w)} cy={sy(Math.log10(Math.max(1, h)))} r={4} fill={B} stroke="white" /><text x={sx(w)} y={sy(Math.log10(Math.max(1, h))) - 8} fontSize={8} textAnchor="middle" fill="currentColor">{h >= 1000 ? `${round(h / 1000, 1)}k` : Math.round(h)}</text></g>
            ))}
          </>
        )}
      </Plot>
      <div className="mt-2 flex flex-wrap gap-2">
        {!done ? (
          <>
            <Button onClick={() => setWeek(week + 1)}>Next weekly hCG</Button>
            <Button variant="outline" onClick={() => setCall(week)}>This is neoplasia</Button>
          </>
        ) : <Button variant="outline" onClick={() => reset(n + 1)}><RotateCcw className="h-4 w-4" /> Next patient</Button>}
      </div>
      <div className="mt-3">
        {v ? <Verdict tone={v.tone} title={v.t}>{v.d}</Verdict> : <Verdict tone="info" title={`Week ${week}: ${comma(vals[week])} mIU/mL, ${vals[week] <= vals[week - 1] ? 'down' : 'up'} ${Math.abs(round((vals[week] / vals[week - 1] - 1) * 100))}% in a week`}>Criteria: plateau over four values and three weeks, or a rise on three weekly values in a row. The tool counts changes within 10% as flat.</Verdict>}
      </div>
    </Frame>
  );
}

/* ───────────────────────── 14. gtn-score ───────────────────────── */

const GTN_PRESETS: { l: string; v: GtnIn }[] = [
  { l: 'After a mole, uterus only', v: { age: 28, antecedent: 'mole', months: 3, hcg: 8000, size: 1, site: 'none', mets: 0, drugs: 0 } },
  { l: 'After a birth, lungs', v: { age: 42, antecedent: 'term', months: 8, hcg: 45000, size: 5, site: 'lung', mets: 3, drugs: 0 } },
  { l: 'After a birth, brain', v: { age: 33, antecedent: 'term', months: 14, hcg: 380000, size: 6, site: 'brain', mets: 10, drugs: 0 } },
];

function GtnScore() {
  const [i, setI] = useState<GtnIn>(GTN_PRESETS[1].v);
  const [vag, setVag] = useState(false);
  const parts = gtnParts(i);
  const total = parts.reduce((s, x) => s + x.pts, 0);
  const tier = gtnTier(total);
  const stage = i.site === 'none' ? (vag ? 'II' : 'I') : i.site === 'lung' ? 'III' : 'IV';
  const hue = tier === 'low' ? 150 : tier === 'high' ? 35 : 0;
  const max = 25;
  return (
    <Frame id="gtn-score" title="FIGO stage and prognostic score" sub="Eight questions choose between one drug and several." src={['ea-figo25', 'ea-jco25']}>
      <Presets items={GTN_PRESETS} onPick={(v) => { setI(v); setVag(false); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={i.age} min={14} max={55} unit=" y" onChange={(age) => setI({ ...i, age })} />
          <Segmented<Antecedent> label="Last pregnancy was" value={i.antecedent} options={[{ v: 'mole', l: 'Mole' }, { v: 'abortion', l: 'Loss or abortion' }, { v: 'term', l: 'Term' }]} onChange={(antecedent) => setI({ ...i, antecedent })} />
          <Slider label="Months since it" value={i.months} min={0} max={36} unit=" mo" onChange={(months) => setI({ ...i, months })} />
          <LogSlider label="hCG before treatment" value={i.hcg} min={100} max={2000000} unit="mIU/mL" onChange={(hcg) => setI({ ...i, hcg })} />
          <Slider label="Largest tumor, uterus included" value={i.size} min={0} max={12} step={0.5} unit=" cm" onChange={(size) => setI({ ...i, size })} />
          <Segmented label="Worst metastatic site" value={i.site} options={[{ v: 'none', l: 'None' }, { v: 'lung', l: 'Lung' }, { v: 'spleen', l: 'Spleen, kidney' }, { v: 'gi', l: 'Bowel' }, { v: 'brain', l: 'Brain, liver' }]} onChange={(site) => setI({ ...i, site, mets: site === 'none' ? 0 : Math.max(1, i.mets) })} />
          {i.site !== 'none' ? <Slider label="Number of metastases" value={Math.max(1, i.mets)} min={1} max={15} onChange={(mets) => setI({ ...i, mets })} />
            : <Toggle label="Adnexa or vagina involved" hint="changes the stage, not the score here" on={vag} onChange={setVag} />}
          <Segmented label="Failed chemotherapy" value={String(i.drugs) as '0' | '1' | '2'} options={[{ v: '0', l: 'None' }, { v: '1', l: 'One drug' }, { v: '2', l: 'Two or more' }]} onChange={(d) => setI({ ...i, drugs: Number(d) as 0 | 1 | 2 })} />
        </div>
        <div className="min-w-0">
          <div className="grid grid-cols-2 gap-2" aria-live="polite">
            <Stat label="Stage : score" value={`${stage} : ${total}`} tone={`hsl(${hue} 70% 45%)`} />
            <Stat label="Risk group" value={tier === 'low' ? 'Low' : tier === 'high' ? 'High' : 'Ultra-high'} tone={`hsl(${hue} 70% 45%)`} />
          </div>
          <svg viewBox="0 0 340 58" className="mt-3 h-auto w-full" role="img" aria-label="Score on the risk scale">
            <title>{`Score ${total}: ${tier} risk`}</title>
            {[[0, 6.5, 150, 'low 0 to 6'], [6.5, 12.5, 35, 'high 7 to 12'], [12.5, max, 0, 'ultra-high 13+']].map(([a, b, h, t]) => (
              <g key={String(t)}><rect x={10 + (Number(a) / max) * 320} y={22} width={((Number(b) - Number(a)) / max) * 320} height={14} fill={`hsl(${h} 65% 50% / .55)`} /><text x={10 + ((Number(a) + Number(b)) / 2 / max) * 320} y={50} fontSize={9} textAnchor="middle" fill="currentColor">{t}</text></g>
            ))}
            <path d={`M${10 + (Math.min(total, max) / max) * 320} 21 l-6 -10 h12 z`} fill="currentColor" />
            <text x={10 + (Math.min(total, max) / max) * 320} y={9} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">{total}</text>
          </svg>
          <ul className="mt-2 space-y-1">
            {parts.map((x) => (
              <li key={x.label} className="flex items-center gap-2 text-sm">
                <span className="w-44 shrink-0 text-muted-foreground">{x.label}</span>
                <span className="flex flex-1 gap-0.5" aria-hidden="true">{[1, 2, 3, 4].map((q) => <span key={q} className="h-2.5 flex-1 rounded-sm" style={{ background: q <= x.pts ? `hsl(${hue} 70% 48%)` : 'hsl(var(--muted))' }} />)}</span>
                <b className="w-5 text-right tabular-nums">{x.pts}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={tier === 'low' ? 'ok' : tier === 'high' ? 'warn' : 'stop'} title={tier === 'low' ? 'One drug: methotrexate with folinic acid, or dactinomycin' : tier === 'high' ? 'Several drugs: EMA-CO' : 'Gentle induction first, then EMA-CO or EP/EMA'}>
        {tier === 'low' ? <>Cure is close to 100% overall, though about 30% need a second drug. Give 2 to 3 more cycles after hCG is normal.{total >= 5 ? ' At 5 or 6, with metastases, choriocarcinoma or very high hCG, discuss several drugs from the start.' : ''}</>
          : tier === 'high' ? 'Etoposide, methotrexate and dactinomycin alternate weekly with cyclophosphamide and vincristine. Survival is over 90% in recent series. Refer to a trophoblastic disease center.'
            : 'One to three weekly courses of low-dose etoposide and cisplatin reduce early deaths from bleeding metastases. Survival of 80 to 85% is reported. PD-1 blockade is the rescue when several drugs fail.'}
        <span className="mt-1 block">Afterward: hCG monthly for 12 months, with contraception.</span>
      </Verdict></div>
    </Frame>
  );
}

export const TOOLS_EA: Record<string, () => ReactElement> = {
  'hcg-lab': () => <HcgLab />,
  'early-us': () => <EarlyUs />,
  'pul-sorter': () => <PulSorter />,
  'ectopic-map': () => <EctopicMap />,
  'mtx-planner': () => <MtxPlanner />,
  'ectopic-triage': () => <EctopicTriage />,
  'loss-classifier': () => <LossClassifier />,
  'loss-options': () => <LossOptions />,
  'rpl-workup': () => <RplWorkup />,
  'abortion-methods': () => <AbortionMethods />,
  'after-warning': () => <AfterWarning />,
  'mole-genetics': () => <MoleGenetics />,
  'mole-followup': () => <MoleFollowup />,
  'gtn-score': () => <GtnScore />,
};
