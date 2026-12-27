/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Check, Pause, Play, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Cite } from '@/components/ui/Cite';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  EPDS_ACC, LOSS_CS, LOSS_VAG, MILK_DRUGS, MOOD_WINDOWS, SCENS, SEP_ACTS, SERTRALINE_STEPS,
  clamp, dueItems, epdsBand, fluidTarget, fundusAt, headFlags, hormonesAt, lochiaAt, meanPressure, milkDx, milkSim, moodRead, prolactinDay,
  rankFever, rankHeadache, readRid, relativeInfantDose, risksFor, screen100, sepsisDebrief, sepsisRun, sepsisScreen, treatPlan, uterusGrams, weightLossPct,
  type FeverIn, type HeadIn, type MilkIn, type MoodKey, type SepAct, type Site, type TimelineIn, type TreatIn,
} from '@/lib/clinical/pp';

const GREEN = 'hsl(150 60% 40%)';
const RED = 'hsl(350 72% 50%)';
const BLUE = 'hsl(215 75% 55%)';
const AMBER = 'hsl(35 85% 48%)';
const VIOLET = 'hsl(275 55% 58%)';
const TISSUE = 'hsl(12 45% 62%)';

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
function Legend({ items }: { items: { c: string; l: string; dash?: boolean }[] }) {
  return (
    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {items.map((i) => (
        <span key={i.l} className="flex items-center gap-1">
          <svg width="18" height="6" aria-hidden="true"><line x1="0" x2="18" y1="3" y2="3" stroke={i.c} strokeWidth="3" strokeDasharray={i.dash ? '4 3' : undefined} /></svg>{i.l}
        </span>
      ))}
    </div>
  );
}
function List({ items }: { items: ReactNode[] }) {
  return <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((t, k) => <li key={k}>{t}</li>)}</ul>;
}

/* ───────────── 1. postpartum-timeline ───────────── */

const STOPS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 18, 21, 28, 35, 42, 56, 70, 84, 120, 180, 270, 365];
const dayName = (d: number) => (d < 14 ? `Day ${d}` : d < 85 ? `Week ${Math.round((d / 7) * 10) / 10}` : `Month ${Math.round(d / 30.4)}`);

function UterusView({ day }: { day: number }) {
  const lo = lochiaAt(day);
  const g = uterusGrams(day);
  // navel at y 60, top of the symphysis at y 190
  const top = Math.min(214, 190 - fundusAt(day) * 130);
  const cy = Math.max(222, top + 38); const h = cy - top; // cervix stays put, or moves down as the fundus sinks behind the symphysis
  const w = 26 + Math.sqrt(g) * 1.35;
  const label = `Schematic side view of the pelvis: uterus about ${g} grams on ${dayName(day)}, lochia ${lo.name}`;
  return (
    <svg viewBox="0 0 300 290" className="h-auto w-full" role="img" aria-label={label}>
      <title>{label}</title>
      <path d="M70 20 C62 90 66 150 78 186" fill="none" stroke="currentColor" strokeOpacity={0.45} strokeWidth={2} />
      <path d="M232 20 C246 90 236 150 250 200 C258 236 240 262 214 270" fill="none" stroke="currentColor" strokeOpacity={0.3} strokeWidth={9} strokeLinecap="round" />
      <ellipse cx={92} cy={208} rx={13} ry={22} transform="rotate(-28 92 208)" fill="hsl(45 25% 72%)" stroke="currentColor" strokeOpacity={0.5} />
      <ellipse cx={124} cy={226} rx={20} ry={14} fill="hsl(200 60% 65% / .5)" stroke="currentColor" strokeOpacity={0.35} />
      <line x1={58} x2={250} y1={60} y2={60} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 4" />
      <line x1={58} x2={250} y1={190} y2={190} stroke="currentColor" strokeOpacity={0.35} strokeDasharray="4 4" />
      <g fontSize={11} fill="currentColor" className="text-muted-foreground">
        <text x={8} y={57}>navel</text><text x={8} y={186}>symphysis</text><text x={62} y={262}>bladder</text><text x={238} y={284} textAnchor="middle">sacrum</text>
      </g>
      <path d={`M${150 - w * 0.22} ${cy + 14} C${150 - w * 0.75} ${cy - h * 0.35} ${150 - w * 0.6} ${top} 155 ${top} C${160 + w * 0.6} ${top} ${160 + w * 0.7} ${cy - h * 0.35} ${160 + w * 0.22} ${cy + 14} Z`} fill={TISSUE} fillOpacity={0.75} stroke="currentColor" strokeOpacity={0.5} />
      <path d={`M156 ${cy + 8} L156 ${top + h * 0.28}`} stroke={lo.color} strokeWidth={3 + lo.flow * 7} strokeLinecap="round" />
      {lo.flow > 0 && <path d={`M156 ${cy + 16} L152 ${cy + 28}`} fill="none" stroke={lo.color} strokeWidth={2 + lo.flow * 6} strokeLinecap="round" />}
      <text x={156} y={Math.max(18, top - 7)} fontSize={12} fontWeight={700} textAnchor="middle" fill="currentColor">{`fundus, ${g} g`}</text>
    </svg>
  );
}

function PostpartumTimeline() {
  const [k, setK] = useState(5);
  const [o, setO] = useState<TimelineIn>({ nursing: true, cesarean: false, severeBp: false, gdm: false });
  const day = STOPS[k]; const lo = lochiaAt(day); const h = hormonesAt(day, o.nursing);
  const due = dueItems(o).filter((d) => day >= d.from && day <= d.to);
  const risks = risksFor(o);
  const curve = (f: (d: number) => number) => STOPS.map((d, i) => [i, f(d)] as [number, number]);
  const X = (d: number) => { for (let i = 1; i < STOPS.length; i++) if (d <= STOPS[i]) return i - 1 + (d - STOPS[i - 1]) / (STOPS[i] - STOPS[i - 1]); return STOPS.length - 1; };
  const rx = (d: number) => 118 + (X(d) / (STOPS.length - 1)) * 226;
  const now = risks.filter((r) => day >= r.from && day <= r.to);
  return (
    <Frame id="postpartum-timeline" title="The first year, day by day" sub="Move the day. The uterus, lochia, hormones, dangers and jobs move with it." src={['pp-statphys', 'pp-msf', 'pp-msdnormal', 'pp-acog736']}>
      <Slider label={dayName(day)} value={k} min={0} max={STOPS.length - 1} onChange={(v) => setK(Math.round(clamp(v, 0, STOPS.length - 1)))} accent={GREEN} hint="Stops run from the day of birth to one year; the slider number is the stop, not the day." />
      <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Toggle label="Breastfeeding" on={o.nursing} onChange={(v) => setO({ ...o, nursing: v })} />
        <Toggle label="Cesarean" on={o.cesarean} onChange={(v) => setO({ ...o, cesarean: v })} />
        <Toggle label="Severe pressure" on={o.severeBp} onChange={(v) => setO({ ...o, severeBp: v })} />
        <Toggle label="Gestational diabetes" on={o.gdm} onChange={(v) => setO({ ...o, gdm: v })} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <UterusView day={day} />
          <div className="mt-2 flex items-center gap-2 text-sm"><span className="h-4 w-4 shrink-0 rounded-full border" style={{ background: lo.color }} aria-hidden="true" /><span><b>Lochia: {lo.name}.</b> {lo.text}.</span></div>
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold">Hormones (schematic, % of the level at birth or of peak)</div>
          <Plot w={360} h={190} x={[0, STOPS.length - 1]} y={[0, 105]} yTicks={[0, 50, 100]} title="Schematic hormone curves after birth">
            {(sx, sy) => (
              <g fill="none" strokeWidth={2.5}>
                <path d={pathOf(curve((d) => hormonesAt(d, o.nursing).progesterone), sx, sy)} stroke={AMBER} />
                <path d={pathOf(curve((d) => hormonesAt(d, o.nursing).estrogen), sx, sy)} stroke={RED} strokeDasharray="5 3" />
                <path d={pathOf(curve((d) => hormonesAt(d, o.nursing).prolactin), sx, sy)} stroke={BLUE} />
                <line x1={sx(k)} x2={sx(k)} y1={sy(0)} y2={sy(105)} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.6} />
                <g className="text-muted-foreground" fill="currentColor" stroke="none" fontSize={10} textAnchor="middle">
                  {[[0, 'birth'], [7, 'd7'], [14, 'w4'], [19, 'w12'], [23, '1 yr']].map(([i, t]) => <text key={t} x={sx(Number(i))} y={172}>{t}</text>)}
                </g>
              </g>
            )}
          </Plot>
          <Legend items={[{ c: AMBER, l: 'progesterone' }, { c: RED, l: 'estrogen', dash: true }, { c: BLUE, l: 'prolactin' }]} />
          <p className="mt-2 text-sm">{day <= 4 ? 'Progesterone falls more than tenfold. That releases the brake, and milk switches on near hour 60.' : o.nursing ? `Prolactin stays high (about ${Math.round(h.prolactin)}% of peak here), ovulation is held back and estrogen stays low, so the vagina is dry.` : day < 28 ? 'Without suckling, prolactin drops in days and the ovaries wake up.' : 'The ovaries are back. Mean first ovulation falls between day 45 and day 94, often before any period.'}</p>
        </div>
      </div>
      <div className="mt-4 min-w-0">
        <div className="text-sm font-semibold">Dangers: pale bar is the window, dark bar the peak</div>
        <svg viewBox={`0 0 356 ${risks.length * 17 + 18}`} className="h-auto w-full" role="img" aria-label="Windows of risk after birth">
          <title>Windows of risk after birth</title>
          {risks.map((r, i) => {
            const on = day >= r.from && day <= r.to;
            return (
              <g key={r.name}>
                <text x={112} y={i * 17 + 12} fontSize={9.5} textAnchor="end" fill="currentColor" fontWeight={on ? 700 : 400} opacity={on ? 1 : 0.55}>{r.name}</text>
                <rect x={rx(r.from)} y={i * 17 + 4} width={Math.max(3, rx(r.to) - rx(r.from))} height={10} rx={3} fill={`hsl(${r.hue} 65% 50% / .25)`} />
                <rect x={rx(r.peak[0])} y={i * 17 + 4} width={Math.max(3, rx(r.peak[1]) - rx(r.peak[0]))} height={10} rx={3} fill={`hsl(${r.hue} 65% 48%)`} />
              </g>
            );
          })}
          <line x1={rx(day)} x2={rx(day)} y1={0} y2={risks.length * 17 + 4} stroke="currentColor" strokeWidth={1.5} />
          <text x={clamp(rx(day), 135, 335)} y={risks.length * 17 + 15} fontSize={10} textAnchor="middle" fill="currentColor">{dayName(day)}</text>
        </svg>
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2" aria-live="polite">
        <div className="rounded-xl bg-muted/60 p-3"><div className="mb-1 text-sm font-semibold">Due on {dayName(day).toLowerCase()}</div>{due.length ? <List items={due.map((d) => d.text)} /> : <p className="text-sm">Nothing new. Chronic disease care carries on with primary care.</p>}</div>
        <div className="rounded-xl bg-muted/60 p-3"><div className="mb-1 text-sm font-semibold">Watch for</div>{now.length ? <List items={now.map((r) => <span key={r.name}><b>{r.name}.</b> {r.note}</span>)} /> : <p className="text-sm">Mood and general health.</p>}</div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. milk-lab ───────────── */

const MILK0: MilkIn = { feeds: 5, transfer: 85, actH: 60, bottles: 0, cesarean: false, fixDay: 4, fixWake: false, fixLatch: false, fixPump: false };
const MILK_PRESETS: { l: string; v: MilkIn }[] = [
  { l: 'Going well', v: { ...MILK0, feeds: 10, transfer: 90 } },
  { l: 'Sleepy baby', v: MILK0 },
  { l: 'Shallow latch', v: { ...MILK0, feeds: 10, transfer: 40 } },
  { l: 'Late milk', v: { ...MILK0, feeds: 9, transfer: 80, actH: 100, cesarean: true } },
  { l: 'Bottles creeping in', v: { ...MILK0, feeds: 9, transfer: 90, bottles: 5 } },
];

/** Alveolus in section: milk fills it, and a full alveolus slows its own cells. */
function Alveolus({ full, squeeze }: { full: number; squeeze: number }) {
  const r = 40 - squeeze * 6; const f = clamp(full, 0, 1);
  const label = `Milk-making alveolus, ${Math.round(f * 100)}% full between feeds`;
  return (
    <svg viewBox="0 0 170 150" className="h-auto w-full" role="img" aria-label={label}>
      <title>{label}</title>
      <defs><clipPath id="pp-alv"><circle cx={70} cy={70} r={r - 9} /></clipPath></defs>
      {Array.from({ length: 14 }, (_, n) => { const a = (n / 14) * Math.PI * 2; return <circle key={n} cx={70 + r * Math.cos(a)} cy={70 + r * Math.sin(a)} r={8.5} fill={`hsl(330 ${Math.round(65 - f * 40)}% 65%)`} stroke="currentColor" strokeOpacity={0.35} />; })}
      <circle cx={70} cy={70} r={r - 9} fill="hsl(var(--background))" />
      <rect x={20} y={70 + (r - 9) - f * 2 * (r - 9)} width={100} height={100} fill="hsl(45 80% 80%)" clipPath="url(#pp-alv)" />
      <path d={`M${70 + r * 0.7} ${70 + r * 0.6} C120 112 134 118 158 132`} stroke="hsl(45 70% 72%)" strokeWidth={9} fill="none" strokeLinecap="round" />
      <circle cx={70} cy={70} r={r + 13} fill="none" stroke={RED} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="7 5" />
      <g fontSize={9.5} fill="currentColor"><text x={4} y={134}>red ring: muscle,</text><text x={4} y={146}>squeezed by oxytocin</text><text x={120} y={104}>duct</text></g>
    </svg>
  );
}

function MilkLab() {
  const [i, setI] = useState<MilkIn>(MILK0);
  const set = (p: Partial<MilkIn>) => setI((s) => { const n = { ...s, ...p }; return { ...n, bottles: Math.min(n.bottles, n.feeds) }; });
  const fixing = i.fixWake || i.fixLatch || i.fixPump;
  const out = useMemo(() => milkSim(i), [i]);
  const plain = useMemo(() => milkSim({ ...i, fixWake: false, fixLatch: false, fixPump: false }), [i]);
  const dx = milkDx(i);
  const atBreast = Math.max(1, (fixing && i.fixWake ? Math.max(10, i.feeds) : i.feeds) - i.bottles + (i.fixPump ? 3 : 0));
  const prl = prolactinDay(atBreast);
  const ref = i.cesarean ? LOSS_CS : LOSS_VAG;
  const grams = Math.round(3400 * (1 + (out.weight[12]?.[1] ?? 0) / 100));
  const l72 = weightLossPct(3400, grams);
  const removal = clamp(((i.feeds - i.bottles) * i.transfer) / 100 / 7.6, 0, 1);
  const tone = out.nadir >= 10 ? 'stop' : out.nadir >= 8.5 || out.backDay === null ? 'warn' : 'ok';
  return (
    <Frame id="milk-lab" title="Milk lab" sub="Set how the baby feeds. Watch supply and the baby’s weight answer over 2 weeks, then fix it." src={['pp-boss18', 'pp-neville88', 'pp-flaherman15', 'pp-abm3', 'pp-nommsen16']}>
      <Presets items={MILK_PRESETS} onPick={setI} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Feeds in 24 hours" value={i.feeds} min={2} max={14} onChange={(v) => set({ feeds: v })} accent={GREEN} hint="Target: 8 to 12" />
          <Slider label="Milk the baby can move" value={i.transfer} min={20} max={100} step={5} unit="%" onChange={(v) => set({ transfer: v })} accent={GREEN} hint="Low with a shallow latch, sleepiness, prematurity, tongue-tie" />
          <Slider label="Milk comes in at" value={i.actH} min={36} max={132} step={4} unit=" h" onChange={(v) => set({ actH: v })} accent={AMBER} hint="Usual: about 60 hours. Late: past 72" />
          <Slider label="Feeds replaced by a formula bottle" value={i.bottles} min={0} max={i.feeds} onChange={(v) => set({ bottles: v })} accent={BLUE} />
          <Toggle label="Cesarean birth" on={i.cesarean} onChange={(v) => set({ cesarean: v })} />
        </div>
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Alveolus full={1 - removal * 0.8} squeeze={removal} />
            <div className="min-w-0 self-center text-sm">
              <b>{removal > 0.85 ? 'Well drained' : removal > 0.5 ? 'Half drained' : 'Left full'}</b>
              <p className="text-muted-foreground">{removal > 0.85 ? 'Empty cells keep making milk at full rate.' : 'Milk that stays behind tells these cells to slow down. This is local, so one breast can fail while the other thrives.'}</p>
            </div>
          </div>
          <div className="text-xs font-semibold">Prolactin over one day (schematic): {atBreast} removals, mean {prl.mean}% of peak</div>
          <Plot w={360} h={104} x={[0, 24]} y={[0, 105]} xTicks={[0, 6, 12, 18, 24]} yTicks={[0, 100]} title="Schematic prolactin over 24 hours" pad={{ l: 30, r: 8, t: 8, b: 18 }}>
            {(sx, sy) => <path d={pathOf(prl.pts, sx, sy)} fill="none" stroke={BLUE} strokeWidth={1.8} />}
          </Plot>
        </div>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold">Milk made, mL/day</div>
          <Plot w={360} h={220} x={[0, 14]} y={[0, 900]} xTicks={[0, 2, 4, 6, 8, 10, 12, 14]} yTicks={[0, 300, 600, 900]} xLabel="days after birth" title="Milk made per day over the first 2 weeks">
            {(sx, sy) => (
              <g>
                <line x1={sx(5)} x2={sx(5)} y1={sy(369)} y2={sy(627)} stroke="currentColor" strokeOpacity={0.55} strokeWidth={2} />
                <circle cx={sx(5)} cy={sy(498)} r={4} fill="currentColor" opacity={0.7} /><circle cx={sx(8)} cy={sy(650)} r={4} fill="currentColor" opacity={0.7} />
                {fixing && <path d={pathOf(plain.supply, sx, sy)} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="5 4" />}
                <path d={pathOf(out.supply, sx, sy)} fill="none" stroke={GREEN} strokeWidth={3} />
                {fixing && <line x1={sx(i.fixDay)} x2={sx(i.fixDay)} y1={sy(0)} y2={sy(900)} stroke={VIOLET} strokeDasharray="3 3" />}
              </g>
            )}
          </Plot>
          <Legend items={[{ c: GREEN, l: 'this mother' }, ...(fixing ? [{ c: RED, l: 'without the fix', dash: true }] : []), { c: 'currentColor', l: 'published means (dots)' }]} />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold">Baby’s weight, % change from birth</div>
          <Plot w={360} h={220} x={[0, 14]} y={[-20, 5]} xTicks={[0, 2, 4, 6, 8, 10, 12, 14]} yTicks={[-20, -15, -10, -5, 0, 5]} xLabel="days after birth" title="Newborn weight change over the first 2 weeks">
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} y={sy(-10)} width={sx(14) - sx(0)} height={sy(-20) - sy(-10)} fill={RED} fillOpacity={0.1} />
                <line x1={sx(0)} x2={sx(14)} y1={sy(0)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.6} />
                <text x={sx(13.8)} y={sy(-19.2)} fontSize={10} textAnchor="end" fill="currentColor">10% or more: act today</text>
                {ref.map(([d, v]) => <circle key={d} cx={sx(d)} cy={sy(v)} r={4} fill="currentColor" opacity={0.7} />)}
                {fixing && <path d={pathOf(plain.weight.map(([d, v]) => [d, clamp(v, -20, 5)]), sx, sy)} fill="none" stroke={RED} strokeWidth={2} strokeDasharray="5 4" />}
                <path d={pathOf(out.weight.map(([d, v]) => [d, clamp(v, -20, 5)]), sx, sy)} fill="none" stroke={BLUE} strokeWidth={3} />
              </g>
            )}
          </Plot>
          <Legend items={[{ c: BLUE, l: 'this baby' }, { c: 'currentColor', l: `median after ${i.cesarean ? 'cesarean' : 'vaginal'} birth (dots)` }]} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Milk on day 5" value={`${out.day5} mL`} />
        <Stat label="Loss at 72 h" value={`${l72.toFixed(1)}%`} tone={l72 >= 10 ? RED : undefined} />
        <Stat label="Deepest loss" value={`${out.nadir}%`} tone={out.nadir >= 10 ? RED : undefined} />
        <Stat label="Back to birth weight" value={out.backDay === null ? 'after day 14' : `day ${out.backDay}`} />
      </div>
      <p className="mt-1 text-xs text-muted-foreground">At 72 h: 3,400 g birth weight, {grams.toLocaleString('en-US')} g now. ({3400 - grams} ÷ 3,400) × 100 = {l72.toFixed(1)}%.</p>
      <div className="mt-3 space-y-2">
        <Verdict tone={tone} title={tone === 'stop' ? 'Loss reaches 10%: watched feed, bilirubin and a top-up plan today' : tone === 'warn' ? 'Drifting: fix removal now and weigh again within a day or two' : 'On track'}>
          {dx.length === 0 ? 'Enough feeds, good transfer and milk on time. Leave them alone, and check the weight at the usual visit.' : (
            <ul className="space-y-1.5">{dx.map((d) => <li key={d.id}><b>{d.title}.</b> {d.why} <i>{d.fix}</i></li>)}</ul>
          )}
        </Verdict>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="mb-2 text-sm font-semibold">Now fix it</div>
        <div className="grid gap-2 sm:grid-cols-3">
          <Toggle label="Wake to feed" hint="at least 10 a day" on={i.fixWake} onChange={(v) => set({ fixWake: v })} />
          <Toggle label="Correct the latch" hint="85% transfer" on={i.fixLatch} onChange={(v) => set({ fixLatch: v })} />
          <Toggle label="Pump after feeds" hint="6 times, give the milk" on={i.fixPump} onChange={(v) => set({ fixPump: v })} />
        </div>
        <div className="mt-3"><Slider label="Start the fix on day" value={i.fixDay} min={0} max={12} onChange={(v) => set({ fixDay: v })} accent={VIOLET} hint="Slide it later and see how supply and weight pay for the wait." /></div>
        {fixing && <p className="mt-2 text-sm" aria-live="polite">With the fix from day {i.fixDay}: {out.day14} mL/day by day 14 against {plain.day14} mL without it, and a deepest loss of {out.nadir}% against {plain.nadir}%.</p>}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">A teaching model tuned to published averages. It shows direction and rough size, not a forecast for one baby.</p>
    </Frame>
  );
}

/* ───────────── 3. drug-in-milk ───────────── */

function DrugInMilk() {
  const [id, setId] = useState('sertraline');
  const d = MILK_DRUGS.find((x) => x.id === id) ?? MILK_DRUGS[0];
  const [milk, setMilk] = useState(d.milk); const [dose, setDose] = useState(d.dose);
  const [mom, setMom] = useState(70); const [baby, setBaby] = useState(4); const [intake, setIntake] = useState(150); const [pre, setPre] = useState(false);
  const pick = (x: string) => { const n = MILK_DRUGS.find((y) => y.id === x) ?? MILK_DRUGS[0]; setId(n.id); setMilk(n.milk); setDose(n.dose); setMom(70); setIntake(150); };
  const r = relativeInfantDose(milk, dose, mom, intake);
  const read = readRid(r.pct, pre, d.veto);
  const maxMilk = Math.max(300, d.milk * 3); const maxDose = Math.max(50, d.dose * 3);
  const step = maxMilk > 3000 ? 50 : 1;
  const barX = (p: number) => 10 + (clamp(p, 0, 25) / 25) * 340;
  const n = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v.toFixed(v >= 10 ? 1 : 2));
  return (
    <Frame id="drug-in-milk" title="How much drug reaches the baby?" sub="The relative infant dose, worked through with real drugs." src={['pp-ridlam', 'pp-rid24', 'pp-sps', 'pp-ridpain', 'pp-lithium', 'pp-zurlabel', 'pp-fda17']}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {MILK_DRUGS.map((x) => <button key={x.id} type="button" aria-pressed={x.id === id} onClick={() => pick(x.id)} className={cn('rounded-full border px-3 py-1 text-sm transition', x.id === id ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>{x.name}</button>)}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Level in milk" value={milk} min={0} max={maxMilk} step={step} unit=" mcg/L" onChange={setMilk} accent={BLUE} />
          <Slider label="Mother’s dose" value={dose} min={5} max={maxDose} step={5} unit=" mg/day" onChange={setDose} accent={GREEN} />
          <Slider label="Mother’s weight" value={mom} min={45} max={140} unit=" kg" onChange={setMom} />
          <Slider label="Baby’s weight" value={baby} min={1} max={10} step={0.1} unit=" kg" onChange={setBaby} />
          <Slider label="Milk intake" value={intake} min={20} max={200} step={10} unit=" mL/kg/day" onChange={setIntake} hint="150 is the standard. On day 1 the baby takes far less." />
          <Toggle label="Newborn or preterm baby" hint="clears drugs slowly" on={pre} onChange={setPre} />
        </div>
        <div className="space-y-3">
          <ol className="space-y-2 text-sm">
            <li className="rounded-xl bg-muted/60 p-2.5"><b>1. Baby’s dose.</b> {n(milk)} mcg/L × {(intake / 1000).toFixed(2)} L/kg/day = <b>{n(r.infant)} mcg/kg/day</b>, or {n(r.infant * baby)} mcg a day for {baby} kg.</li>
            <li className="rounded-xl bg-muted/60 p-2.5"><b>2. Mother’s dose.</b> {dose} mg × 1,000 ÷ {mom} kg = <b>{n(r.mother)} mcg/kg/day</b>.</li>
            <li className="rounded-xl bg-muted/60 p-2.5"><b>3. Ratio.</b> {n(r.infant)} ÷ {n(r.mother)} × 100 = <b>{r.pct.toFixed(1)}%</b></li>
          </ol>
          <svg viewBox="0 0 360 62" className="h-auto w-full" role="img" aria-label={`Relative infant dose ${r.pct.toFixed(1)} percent`}>
            <title>{`Relative infant dose ${r.pct.toFixed(1)} percent`}</title>
            <rect x={10} y={22} width={136} height={14} fill={GREEN} fillOpacity={0.35} /><rect x={146} y={22} width={204} height={14} fill={AMBER} fillOpacity={0.4} />
            <line x1={146} x2={146} y1={16} y2={42} stroke="currentColor" strokeWidth={2} />
            <g fontSize={10} fill="currentColor"><text x={10} y={54}>0%</text><text x={146} y={54} textAnchor="middle">10%</text><text x={350} y={54} textAnchor="end">25% or more</text></g>
            <path d={`M${barX(r.pct)} 21 l-6 -11 h12 Z`} fill="currentColor" />
          </svg>
          <Verdict tone={read.tone} title={read.title}>{read.text}</Verdict>
          <p className="text-sm"><b>{d.name}:</b> published {d.range}. {d.note}</p>
          {d.back && <p className="text-xs text-muted-foreground">The starting milk level is worked back from the published percentage at 70 kg.</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. mood-sorter ───────────── */

const FEATURES: { k: MoodKey; l: string; h: string }[] = [
  { k: 'tearful', l: 'Tearful, mood swings', h: 'with good hours in between' },
  { k: 'low', l: 'Low mood or no pleasure', h: 'most of the day' },
  { k: 'function', l: 'Cannot function', h: 'self-care or baby care slips' },
  { k: 'worry', l: 'Worry that will not stop', h: 'tense, cannot rest' },
  { k: 'unwanted', l: 'Unwanted, horrifying thoughts', h: 'she knows they are not true' },
  { k: 'checking', l: 'Checking or avoiding', h: 'to keep the baby safe' },
  { k: 'delusion', l: 'Beliefs that are false', h: 'or voices; she is certain' },
  { k: 'confused', l: 'Confused', h: 'loses the date or the thread' },
  { k: 'highEnergy', l: 'No need for sleep', h: 'racing, elated or irritable' },
  { k: 'flashback', l: 'Reliving the birth', h: 'nightmares, avoidance' },
  { k: 'selfHarm', l: 'Thoughts of self-harm', h: 'any answer but “never”' },
];
type MoodSet = { day: number; on: Partial<Record<MoodKey, boolean>> };
const MOOD_PRESETS: { l: string; v: MoodSet }[] = [
  { l: 'Day 4, crying', v: { day: 4, on: { tearful: true } } },
  { l: 'Week 6, empty', v: { day: 42, on: { low: true, function: true, worry: true } } },
  { l: 'Week 3, awful images', v: { day: 21, on: { unwanted: true, checking: true } } },
  { l: 'Day 6, no sleep', v: { day: 6, on: { delusion: true, confused: true, highEnergy: true } } },
];

function MoodSorter() {
  const [s, setS] = useState<MoodSet>(MOOD_PRESETS[2].v);
  const r = moodRead(s.day, s.on);
  const x = (d: number) => 78 + (Math.log10(d + 1) / Math.log10(366)) * 270;
  const active: Record<string, string> = { late: 'depression', harm: 'depression', bipolar: 'psychosis', delirium: 'psychosis' };
  const hit = active[r.id] ?? r.id;
  return (
    <Frame id="mood-sorter" title="Which condition, how urgent?" sub="Set the day, tap what you hear, and read the reasoning." src={r.src}>
      <Presets items={MOOD_PRESETS} onPick={setS} />
      <Slider label="Days since birth" value={s.day} min={1} max={365} onChange={(v) => setS({ ...s, day: v })} accent={VIOLET} />
      <svg viewBox="0 0 356 128" className="mt-2 h-auto w-full" role="img" aria-label="Usual onset windows of mood conditions after birth">
        <title>Usual onset windows of mood conditions after birth</title>
        {MOOD_WINDOWS.map((m, i) => (
          <g key={m.id} opacity={hit === m.id ? 1 : 0.55}>
            <text x={72} y={i * 17 + 13} fontSize={10.5} textAnchor="end" fill="currentColor" fontWeight={hit === m.id ? 700 : 400}>{m.name}</text>
            <rect x={x(m.from)} y={i * 17 + 4} width={x(m.to) - x(m.from)} height={11} rx={4} fill={`hsl(${m.hue} 60% 50% / ${hit === m.id ? 0.85 : 0.4})`} />
          </g>
        ))}
        <line x1={x(s.day)} x2={x(s.day)} y1={0} y2={108} stroke="currentColor" strokeWidth={2} />
        <g fontSize={10} fill="currentColor" textAnchor="middle" className="text-muted-foreground">{[1, 3, 7, 14, 30, 90, 365].map((d) => <text key={d} x={x(d) - (d === 365 ? 8 : 0)} y={122}>{d}</text>)}</g>
      </svg>
      <p className="text-xs text-muted-foreground">Days on a stretched scale. Bars mark the usual onset; blues bars also mark their end.</p>
      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((f) => <Toggle key={f.k} label={f.l} hint={f.h} on={!!s.on[f.k]} onChange={(v) => setS({ ...s, on: { ...s.on, [f.k]: v } })} />)}
      </div>
      <div className="mt-3">
        <Verdict tone={r.tone} title={`${r.dx}. ${r.when}.`}>
          <div className="grid gap-3 md:grid-cols-2">
            <div><div className="font-semibold">Why</div><List items={r.why} /></div>
            <div><div className="font-semibold">What to do</div><List items={r.plan} /></div>
          </div>
        </Verdict>
      </div>
      {s.on.unwanted && s.on.delusion && <p className="mt-2 text-sm"><b>Both selected.</b> The false belief decides: treat as psychosis until a psychiatrist has seen her.</p>}
    </Frame>
  );
}

/* ───────────── 5. epds-reader ───────────── */

const ITEM_TOPICS = ['laughter', 'looking forward', 'self-blame', 'anxiety', 'fear or panic', 'coping', 'sleep', 'sadness', 'crying', 'self-harm'];
type Harm = 'never' | 'yes';

function EpdsReader() {
  const [score, setScore] = useState(8); const [harm, setHarm] = useState<Harm>('yes'); const [prev, setPrev] = useState(10); const [cut, setCut] = useState<'10' | '11' | '13'>('11');
  const eff = harm === 'yes' ? Math.max(1, score) : score;
  const b = epdsBand(eff);
  const [se, sp] = EPDS_ACC[cut]; const g = screen100(prev, se, sp);
  const pos = eff >= Number(cut);
  const cells = Array.from({ length: 100 }, (_, n) => (n < g.tp ? 'tp' : n < g.sick ? 'fn' : n < g.sick + g.fp ? 'fp' : 'tn'));
  const fill = { tp: RED, fn: VIOLET, fp: AMBER, tn: 'hsl(150 30% 60%)' } as const;
  const sx = (v: number) => 12 + (v / 30) * 336;
  return (
    <Frame id="epds-reader" title="Reading the EPDS" sub="Two readings every time: the total, and the self-harm item alone." src={['pp-epds20', 'pp-lifeline', 'pp-hotline']}>
      <Presets items={[{ l: 'Low total, self-harm positive', v: { s: 8, h: 'yes' as Harm } }, { l: 'Total 12', v: { s: 12, h: 'never' as Harm } }, { l: 'Total 21', v: { s: 21, h: 'never' as Harm } }, { l: 'Total 5', v: { s: 5, h: 'never' as Harm } }]} onPick={(v) => { setScore(v.s); setHarm(v.h); }} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Total score" value={eff} min={harm === 'yes' ? 1 : 0} max={30} onChange={setScore} accent={b.tone === 'ok' ? GREEN : b.tone === 'warn' ? AMBER : RED} />
          <svg viewBox="0 0 360 52" className="h-auto w-full" role="img" aria-label={`Score ${eff} of 30: ${b.label}`}>
            <title>{`Score ${eff} of 30: ${b.label}`}</title>
            {[[0, 10, GREEN, 'under 10'], [10, 15, AMBER, 'mild'], [15, 20, 'hsl(20 85% 52%)', 'moderate'], [20, 30, RED, 'severe']].map(([a, z, c, l]) => (
              <g key={String(l)}><rect x={sx(Number(a))} y={18} width={sx(Number(z)) - sx(Number(a)) - 1.5} height={14} fill={String(c)} fillOpacity={0.55} /><text x={(sx(Number(a)) + sx(Number(z))) / 2} y={46} fontSize={10} textAnchor="middle" fill="currentColor">{l}</text></g>
            ))}
            <path d={`M${sx(eff)} 17 l-6 -11 h12 Z`} fill="currentColor" />
          </svg>
          <Segmented label="Self-harm item" value={harm} onChange={setHarm} options={[{ v: 'never', l: 'Never' }, { v: 'yes', l: 'Any other answer' }]} />
          <p className="text-sm text-muted-foreground">The 10 items ask about {ITEM_TOPICS.slice(0, 9).join(', ')} and {ITEM_TOPICS[9]} over the past week. Each scores 0 to 3.</p>
        </div>
        <div className="space-y-2">
          {harm === 'yes' && (
            <Verdict tone="stop" title="Act on this before the total. She does not leave yet.">
              <ol className="list-decimal space-y-1 pl-5">
                <li>Stay with her. Speak alone with her, calmly and directly.</li>
                <li>Ask: thoughts of ending your life? A plan? Intent? Past attempts? Any thoughts about the baby?</li>
                <li>Plan, intent, psychosis or no safe adult: emergency psychiatric care now.</li>
                <li>Otherwise: same-day psychiatric advice, a written safety plan, a support person called, contact within days.</li>
                <li>US help lines, day and night: 988, or 1-833-852-6262 for mothers.</li>
              </ol>
            </Verdict>
          )}
          <Verdict tone={b.tone} title={`${eff} of 30. ${b.label}`}>{b.plan}</Verdict>
        </div>
      </div>
      <div className="mt-4 rounded-xl border p-3">
        <div className="text-sm font-semibold">What does a positive screen mean in your clinic?</div>
        <div className="mt-2 grid gap-4 sm:grid-cols-[minmax(0,1fr)_170px]">
          <div className="space-y-3">
            <Segmented label="Cut-off" value={cut} onChange={setCut} options={[{ v: '10', l: '10 or more' }, { v: '11', l: '11 or more' }, { v: '13', l: '13 or more' }]} />
            <Slider label="Mothers with major depression" value={prev} min={5} max={25} unit="%" onChange={setPrev} />
            <p className="text-sm" aria-live="polite">Sensitivity {Math.round(se * 100)}%, specificity {Math.round(sp * 100)}%. Of 100 mothers, {g.tp + g.fp} screen positive and {g.tp} of them have major depression (about {Math.round(g.ppv * 100)}%). {g.fn} {g.fn === 1 ? 'is' : 'are'} missed. {cut === '13' ? 'A high cut-off gives few false alarms and misses a third.' : 'That is why a positive screen leads to an interview, not a prescription.'}</p>
            <p className="text-sm">Her score of {eff} is <b>{pos ? 'positive' : 'negative'}</b> at this cut-off.</p>
          </div>
          <div className="min-w-0">
            <svg viewBox="0 0 160 160" className="mx-auto h-auto w-full max-w-[200px]" role="img" aria-label={`${g.tp} true positives, ${g.fp} false positives, ${g.fn} missed, ${g.tn} true negatives`}>
              <title>{`${g.tp} true positives, ${g.fp} false positives, ${g.fn} missed, ${g.tn} true negatives`}</title>
              {cells.map((c, n) => {
                const cx = 8 + (n % 10) * 16; const cy = 8 + Math.floor(n / 10) * 16;
                return <g key={n}><circle cx={cx} cy={cy} r={6} fill={fill[c]} fillOpacity={c === 'tn' ? 0.35 : 0.9} />{(c === 'tp' || c === 'fp') && <text x={cx} y={cy + 3.2} fontSize={9} fontWeight={700} textAnchor="middle" fill="white">{c === 'tp' ? '+' : '?'}</text>}{c === 'fn' && <text x={cx} y={cy + 3.2} fontSize={9} fontWeight={700} textAnchor="middle" fill="white">–</text>}</g>;
              })}
            </svg>
            <p className="text-xs text-muted-foreground">+ found, ? false alarm, – missed, pale: well</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. ppd-treatment ───────────── */

const TREAT0: TreatIn = { sev: 'moderate', past: 'none', mania: false, nursing: true, months: 2, earlyOnset: true, helper: true };
const FIT = { first: { l: 'Start here', c: GREEN }, good: { l: 'Add', c: BLUE }, later: { l: 'In reserve', c: AMBER }, no: { l: 'Not now', c: RED } } as const;

function PpdTreatment() {
  const [i, setI] = useState<TreatIn>(TREAT0);
  const set = (p: Partial<TreatIn>) => setI((s) => ({ ...s, ...p }));
  const r = treatPlan(i);
  const zur = !i.mania && r.options.some((o) => o.name.startsWith('Zuranolone') && o.fit !== 'no');
  return (
    <Frame id="ppd-treatment" title="Choose the treatment" sub="Severity, history and home decide. Change one thing and see what moves." src={['pp-ccjm26', 'pp-lifeline', 'pp-zurlabel', 'pp-ppi26', 'pp-sps', 'pp-wesseloo16']}>
      <Presets items={[{ l: 'Mild, first time', v: { ...TREAT0, sev: 'mild' as const } }, { l: 'Moderate, sertraline worked before', v: { ...TREAT0, past: 'ssri' as const } }, { l: 'Severe, partner at home', v: { ...TREAT0, sev: 'severe' as const } }, { l: 'Past mania', v: { ...TREAT0, mania: true } }]} onPick={setI} />
      <div className="grid gap-3 md:grid-cols-2">
        <Segmented label="Severity" value={i.sev} onChange={(v) => set({ sev: v })} options={[{ v: 'mild', l: 'Mild' }, { v: 'moderate', l: 'Moderate' }, { v: 'severe', l: 'Severe' }]} />
        <Segmented label="Earlier antidepressant" value={i.past} onChange={(v) => set({ past: v })} options={[{ v: 'none', l: 'Never' }, { v: 'ssri', l: 'Worked' }, { v: 'failed', l: 'Failed' }]} />
        <Slider label="Months since birth" value={i.months} min={0} max={18} onChange={(v) => set({ months: v })} />
        <div className="grid grid-cols-2 gap-2">
          <Toggle label="Past mania" on={i.mania} onChange={(v) => set({ mania: v })} />
          <Toggle label="Breastfeeding" on={i.nursing} onChange={(v) => set({ nursing: v })} />
          <Toggle label="Early onset" hint="third trimester to week 4" on={i.earlyOnset} onChange={(v) => set({ earlyOnset: v })} />
          <Toggle label="Adult at night" hint="to handle the baby" on={i.helper} onChange={(v) => set({ helper: v })} />
        </div>
      </div>
      <div className="mt-3"><Verdict tone={r.tone} title={r.head} /></div>
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {r.options.map((o) => (
          <div key={o.name} className={cn('rounded-xl border p-3 text-sm', o.fit === 'no' && 'opacity-75')} style={{ borderLeft: `4px solid ${FIT[o.fit].c}` }}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-2"><b>{o.name}</b><span className="rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">{FIT[o.fit].l}</span></div>
            <p className="mt-1">{o.why}</p>
            <p className="mt-1 text-muted-foreground"><b>How:</b> {o.how}</p>
            <p className="text-muted-foreground"><b>When it tells:</b> {o.when}. <b>Milk:</b> {o.milk}.</p>
          </div>
        ))}
      </div>
      {!i.mania && (
        <div className="mt-4 min-w-0">
          <div className="text-sm font-semibold">Two different clocks: dose by day</div>
          <Plot w={360} h={190} x={[0, 28]} y={[0, 110]} xTicks={[0, 4, 11, 14, 15, 28].filter((t) => t !== 14)} yTicks={[0, 25, 50, 100]} xLabel="days of treatment" yLabel="mg a day" title="Sertraline titration and the zuranolone course over 28 days">
            {(sx, sy) => (
              <g>
                {zur && <rect x={sx(0)} y={sy(50)} width={sx(14) - sx(0)} height={sy(0) - sy(50)} fill={VIOLET} fillOpacity={0.22} stroke={VIOLET} strokeOpacity={0.6} />}
                <path d={pathOf(SERTRALINE_STEPS, sx, sy)} fill="none" stroke={GREEN} strokeWidth={3} />
                {zur && <g><line x1={sx(15)} x2={sx(15)} y1={sy(0)} y2={sy(70)} stroke={VIOLET} strokeDasharray="4 3" /><text x={sx(15) + 3} y={sy(64)} fontSize={10} fill="currentColor">trial endpoint, day 15</text></g>}
                <line x1={sx(28)} x2={sx(28)} y1={sy(0)} y2={sy(108)} stroke={GREEN} strokeDasharray="4 3" /><text x={sx(27.6)} y={sy(104)} fontSize={10} textAnchor="end" fill="currentColor">rescore at 4 weeks</text>
              </g>
            )}
          </Plot>
          <Legend items={[{ c: GREEN, l: 'sertraline 25, 50, 100 mg' }, ...(zur ? [{ c: VIOLET, l: 'zuranolone 50 mg, 14 nights' }] : [])]} />
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 7. pp-fever ───────────── */

const SITE_NAMES: Record<Site, string> = { chest: 'Lungs', breast: 'Breast', flank: 'Kidney', uterus: 'Uterus', wound: 'Wound', leg: 'Leg veins' };
const FEV0: FeverIn = { day: 2, route: 'labored', sites: { uterus: true }, shock: false, pain: false, abxH: 0 };
const FEV_PRESETS: { l: string; v: FeverIn }[] = [
  { l: 'Day 2, foul lochia', v: FEV0 },
  { l: 'Day 1, shock and pain', v: { day: 1, route: 'vaginal', sites: {}, shock: true, pain: true, abxH: 0 } },
  { l: 'Day 6, red incision', v: { day: 6, route: 'planned', sites: { wound: true }, shock: false, pain: false, abxH: 0 } },
  { l: 'Day 5, drugs not working', v: { day: 5, route: 'labored', sites: {}, shock: false, pain: false, abxH: 72 } },
  { l: 'Day 20, red breast', v: { day: 20, route: 'vaginal', sites: { breast: true }, shock: false, pain: false, abxH: 0 } },
];

function OrganSpot({ s, x, y, i, toggle, children }: { s: Site; x: number; y: number; i: FeverIn; toggle: (s: Site) => void; children: ReactNode }) {
  const on = !!i.sites[s]; const name = s === 'wound' ? (i.route !== 'vaginal' ? 'Incision' : 'Perineum') : SITE_NAMES[s];
  return (
    <g role="button" tabIndex={0} aria-pressed={on} aria-label={`${name}: ${on ? 'abnormal' : 'normal'}`} className="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" onClick={() => toggle(s)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(s); } }}>
      <g opacity={on ? 1 : 0.6} style={{ filter: on ? `drop-shadow(0 0 5px ${RED})` : undefined }}>{children}</g>
      <text x={x} y={y} fontSize={12} textAnchor="middle" fill="currentColor" fontWeight={on ? 800 : 500}>{on ? `✓ ${name}` : name}</text>
    </g>
  );
}
/** Organ schematic: each organ is a button-like target; a hit organ glows and carries a tick. */
function OrganMap({ i, toggle }: { i: FeverIn; toggle: (s: Site) => void }) {
  const cs = i.route !== 'vaginal'; const top = Math.min(228, 236 - fundusAt(i.day) * 62);
  const c = (s: Site, base: string) => (i.sites[s] ? RED : base);
  return (
    <svg viewBox="0 0 320 350" className="h-auto w-full select-none" role="group" aria-label="Organ map. Tap an organ to mark it abnormal">
      <OrganSpot s="chest" x={160} y={24} i={i} toggle={toggle}>
        <path d="M148 34 C112 38 104 84 110 112 C126 118 142 110 148 96 Z M172 34 C208 38 216 84 210 112 C194 118 178 110 172 96 Z" fill={c('chest', 'hsl(200 45% 68%)')} stroke="currentColor" strokeOpacity={0.4} />
        <path d="M160 28 V56 M160 56 L146 68 M160 56 L174 68" stroke="currentColor" strokeWidth={3} fill="none" strokeOpacity={0.5} />
      </OrganSpot>
      <OrganSpot s="breast" x={50} y={142} i={i} toggle={toggle}>
        <path d="M28 70 C76 62 90 96 74 112 C60 126 36 128 26 122 Z" fill={c('breast', 'hsl(330 45% 74%)')} stroke="currentColor" strokeOpacity={0.4} />
        <g stroke="currentColor" strokeOpacity={0.5} fill="none">{[82, 95, 108].map((y) => <path key={y} d={`M80 98 C62 ${y} 50 ${y} 38 ${y}`} />)}</g>
      </OrganSpot>
      <OrganSpot s="flank" x={266} y={206} i={i} toggle={toggle}>
        <path d="M250 134 C282 128 286 188 254 188 C244 184 256 172 250 162 C244 152 242 140 250 134 Z" fill={c('flank', 'hsl(15 50% 58%)')} stroke="currentColor" strokeOpacity={0.4} />
        <path d="M250 163 C226 176 206 224 190 256" stroke="currentColor" strokeOpacity={0.4} strokeWidth={3} fill="none" />
      </OrganSpot>
      <OrganSpot s="uterus" x={100} y={top - 2} i={i} toggle={toggle}>
        <path d={`M148 270 C120 ${top + 40} 124 ${top} 160 ${top} C196 ${top} 200 ${top + 40} 172 270 Z`} fill={c('uterus', TISSUE)} stroke="currentColor" strokeOpacity={0.5} />
        <path d={`M160 262 V${top + 20}`} stroke={lochiaAt(i.day).color} strokeWidth={6} strokeLinecap="round" />
        <path d={`M132 ${top + 16} C100 ${top + 10} 92 ${top + 24} 86 ${top + 34}`} stroke="currentColor" strokeOpacity={0.4} strokeWidth={3} fill="none" />
      </OrganSpot>
      <OrganSpot s="wound" x={160} y={326} i={i} toggle={toggle}>
        {cs ? <g><path d="M112 292 C140 304 180 304 208 292" stroke={c('wound', 'hsl(330 30% 55%)')} strokeWidth={5} fill="none" />{[122, 141, 160, 179, 198].map((x) => <path key={x} d={`M${x} 292 v14`} stroke="currentColor" strokeWidth={1.5} strokeOpacity={0.6} />)}</g>
          : <g><ellipse cx={160} cy={296} rx={32} ry={9} fill={c('wound', 'hsl(330 30% 65%)')} fillOpacity={0.7} stroke="currentColor" strokeOpacity={0.4} /></g>}
      </OrganSpot>
      <OrganSpot s="leg" x={52} y={330} i={i} toggle={toggle}>
        <path d="M118 250 C84 256 66 276 58 314" stroke={c('leg', 'hsl(220 55% 58%)')} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d="M118 250 C84 256 66 276 58 314" stroke="hsl(var(--background))" strokeWidth={1.5} fill="none" strokeDasharray="3 6" />
      </OrganSpot>
    </svg>
  );
}

function PpFever() {
  const [i, setI] = useState<FeverIn>(FEV0);
  const set = (p: Partial<FeverIn>) => setI((s) => ({ ...s, ...p }));
  const [open, setOpen] = useState(0);
  const ranked = useMemo(() => rankFever(i).slice(0, 4), [i]);
  const at = Math.min(open, ranked.length - 1); const sel = ranked[at];
  const pick = (v: FeverIn) => { setI(v); setOpen(0); };
  return (
    <Frame id="pp-fever" title="Fever after birth: find the source" sub="Set the day and the birth, tap the organ that is abnormal, and read the ranked causes." src={['pp-bcmendo', 'pp-msdendo', 'pp-cochrane15', 'pp-ssi17', 'pp-smfm67', 'pp-msdpyelo', 'pp-abm36', 'pp-ovt18']}>
      <Presets items={FEV_PRESETS} onPick={pick} />
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <OrganMap i={i} toggle={(s) => { set({ sites: { ...i.sites, [s]: !i.sites[s] } }); setOpen(0); }} />
          <p className="text-center text-xs text-muted-foreground">Schematic. A tick and red mark an abnormal finding. The uterus shrinks with the day.</p>
        </div>
        <div className="space-y-3">
          <Slider label="Days since birth" value={i.day} min={0} max={42} onChange={(v) => set({ day: v })} accent={GREEN} />
          <Segmented label="Birth" value={i.route} onChange={(v) => set({ route: v })} options={[{ v: 'vaginal', l: 'Vaginal' }, { v: 'planned', l: 'Planned cesarean' }, { v: 'labored', l: 'Cesarean in labor' }]} />
          <Slider label="Hours on correct antibiotics, still febrile" value={i.abxH} min={0} max={96} step={12} unit=" h" onChange={(v) => set({ abxH: v })} accent={AMBER} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Shock or organ injury" on={i.shock} onChange={(v) => set({ shock: v })} />
            <Toggle label="Pain far beyond findings" on={i.pain} onChange={(v) => set({ pain: v })} />
          </div>
          {i.shock && <Verdict tone="stop" title="Sepsis: the hour has started">Cultures, lactate, broad antibiotics and fluid come before the ranking below.</Verdict>}
        </div>
      </div>
      <div className="mt-4 space-y-1.5" role="tablist" aria-label="Ranked causes">
        {ranked.map((c, k) => (
          <button key={c.id} type="button" role="tab" aria-selected={k === at} onClick={() => setOpen(k)} className={cn('block w-full rounded-xl border p-2 text-left text-sm transition', k === at ? 'border-primary bg-primary/5' : 'hover:bg-muted')}>
            <span className="flex justify-between gap-2"><span className="font-semibold">{k + 1}. {c.name}</span><span className="tabular-nums text-muted-foreground">{c.w} of 100 points</span></span>
            <span className="mt-1 block h-2 rounded-full bg-muted"><span className="block h-2 rounded-full transition-all" style={{ width: `${clamp(c.w, 1, 100)}%`, background: k === 0 ? RED : AMBER }} /></span>
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-2 md:grid-cols-3" aria-live="polite">
        <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Why {sel.name.toLowerCase()}</b>{sel.why.length ? <List items={sel.why} /> : <p>Background chance only. Nothing here points to it.</p>}</div>
        <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Prove it</b><p className="mt-1">{sel.tests}</p></div>
        <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Treat it</b><p className="mt-1">{sel.treat}</p></div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Points are teaching weights from the clues you set. They rank, they do not diagnose.</p>
    </Frame>
  );
}

/* ───────────── 8. sepsis-hour ───────────── */

/** Scrolling pulse strip at the current rate. Stops when paused, hidden or unmounted. */
function PulseStrip({ hr }: { hr: number }) {
  const [on, setOn] = useState(() => typeof window === 'undefined' || !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const [ph, setPh] = useState(0);
  useEffect(() => {
    if (!on) return;
    let id = 0; let last = 0;
    const tick = (now: number) => { if (!document.hidden) { if (last && now - last >= 40) { const dt = Math.min(0.2, (now - last) / 1000); setPh((p) => (p + dt) % 600); last = now; } else if (!last) last = now; } else last = 0; id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on]);
  const rr = 60 / clamp(hr, 40, 200);
  const y = (t: number) => { const u = (((t % rr) + rr) % rr) / rr; const g = (c: number, w: number, a: number) => a * Math.exp(-(((u - c) / w) ** 2)); return 30 - g(0.18, 0.035, 3) + g(0.295, 0.018, 3) - g(0.335, 0.022, 23) + g(0.38, 0.02, 6) - g(0.6, 0.06, 5); };
  const d = Array.from({ length: 481 }, (_, n) => `${n ? 'L' : 'M'}${(n * 0.625).toFixed(2)},${y(ph + (n / 480) * 4).toFixed(1)}`).join(' ');
  return (
    <div className="flex items-center gap-2">
      <svg viewBox="0 0 300 44" className="h-auto w-full min-w-0 rounded-lg bg-muted/50" role="img" aria-label={`Heart rhythm strip at ${Math.round(hr)} beats a minute`}>
        <title>{`Heart rhythm strip at ${Math.round(hr)} beats a minute`}</title><path d={d} fill="none" stroke={GREEN} strokeWidth={1.6} />
      </svg>
      <button type="button" onClick={() => setOn(!on)} aria-label={on ? 'Pause the strip' : 'Run the strip'} className="shrink-0 rounded-full border p-2 hover:bg-muted">{on ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
    </div>
  );
}

function SepsisHour() {
  const [sid, setSid] = useState(SCENS[0].id); const [kg, setKg] = useState(60); const [acts, setActs] = useState<SepAct[]>([]); const [done, setDone] = useState(false);
  const sc = SCENS.find((s) => s.id === sid) ?? SCENS[0];
  const r = useMemo(() => sepsisRun(sc, acts), [sc, acts]);
  const v = r.now; const scr = sepsisScreen(v, acts.includes('labs')); const map = meanPressure(v.sys, v.dia); const goal = fluidTarget(kg);
  const over = done || v.t >= 60;
  const reset = (id = sid) => { setSid(id); setActs([]); setDone(false); };
  const deb = over ? sepsisDebrief(sc, acts, kg) : [];
  const xMax = Math.max(60, v.t);
  const chip = (x: { label: string; hit: boolean; unknown?: boolean }) => <span key={x.label} className={cn('rounded-full border px-2 py-0.5 text-xs', x.hit ? 'border-rose-500 bg-rose-500/15 font-semibold' : 'text-muted-foreground')}>{x.hit ? '! ' : x.unknown ? '? ' : ''}{x.label}</span>;
  return (
    <Frame id="sepsis-hour" title="The sepsis hour" sub="Every action costs minutes. The patient changes with what you do." src={['pp-cmqcc25', 'pp-smfm67', 'pp-bcmsepsis26']}>
      <div className="mb-3 grid gap-3 md:grid-cols-2">
        <Segmented label="Patient" value={sid} onChange={(x) => reset(x)} options={SCENS.map((s) => ({ v: s.id, l: s.name }))} />
        <Slider label="Ideal body weight" value={kg} min={45} max={90} unit=" kg" onChange={setKg} hint={`30 mL/kg × ${kg} kg = ${goal} mL within 3 hours`} />
      </div>
      <p className="mb-3 rounded-xl border-2 border-dashed p-3 text-sm">{sc.story}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <PulseStrip hr={v.hr} />
          <div className="grid grid-cols-3 gap-2">
            <Stat label="Pulse" value={Math.round(v.hr)} tone={v.hr > 110 ? RED : undefined} />
            <Stat label="Pressure" value={`${Math.round(v.sys)}/${Math.round(v.dia)}`} tone={Math.round(map) < 65 ? RED : undefined} />
            <Stat label="MAP" value={Math.round(map)} tone={Math.round(map) < 65 ? RED : undefined} />
            <Stat label="Breathing" value={Math.round(v.rr)} tone={v.rr > 24 ? RED : undefined} />
            <Stat label="Oxygen" value={`${Math.round(v.spo2)}%`} tone={v.spo2 < 92 ? RED : undefined} />
            <Stat label="Temp °C" value={v.temp.toFixed(1)} tone={v.temp >= 38 || v.temp < 36 ? RED : undefined} />
          </div>
          <div className="rounded-xl bg-muted/60 p-3" aria-live="polite">
            <div className="text-sm font-semibold">Step 1, infection signs: {scr.signs.filter((s) => s.hit).length} here, 2 needed</div>
            <div className="mt-1 flex flex-wrap gap-1">{scr.signs.map(chip)}</div>
            <div className="mt-2 text-sm font-semibold">Step 2, organ injury: {scr.sepsis ? 'yes, this is sepsis' : 'none seen yet'}</div>
            <div className="mt-1 flex flex-wrap gap-1">{scr.organs.map(chip)}</div>
          </div>
        </div>
        <div className="min-w-0">
          <Plot w={360} h={210} x={[0, xMax]} y={[30, 170]} xTicks={[0, 15, 30, 45, 60]} yTicks={[40, 65, 90, 120, 150]} xLabel="minutes" title="Pulse and mean pressure over the first hour">
            {(sx, sy) => (
              <g fill="none">
                <rect x={sx(0)} y={sy(65)} width={sx(xMax) - sx(0)} height={sy(30) - sy(65)} fill={RED} fillOpacity={0.09} />
                <line x1={sx(60)} x2={sx(60)} y1={sy(30)} y2={sy(170)} stroke={AMBER} strokeWidth={2} strokeDasharray="5 3" />
                <path d={pathOf(r.trace.map((p) => [p.t, clamp(p.hr, 30, 170)]), sx, sy)} stroke={GREEN} strokeWidth={2.2} />
                <path d={pathOf(r.trace.map((p) => [p.t, meanPressure(p.sys, p.dia)]), sx, sy)} stroke={BLUE} strokeWidth={2.8} />
                <circle cx={sx(v.t)} cy={sy(clamp(v.hr, 30, 170))} r={4} fill={GREEN} /><circle cx={sx(v.t)} cy={sy(map)} r={4} fill={BLUE} />
                {r.times.abx !== undefined && <g><line x1={sx(r.times.abx)} x2={sx(r.times.abx)} y1={sy(30)} y2={sy(160)} stroke={VIOLET} /><text x={sx(r.times.abx) + 3} y={sy(163)} fontSize={10} fill="currentColor">antibiotic</text></g>}
              </g>
            )}
          </Plot>
          <Legend items={[{ c: GREEN, l: 'pulse' }, { c: BLUE, l: 'mean pressure (floor 65)' }, { c: AMBER, l: '60 minutes', dash: true }]} />
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm"><Stat label="Clock" value={`${v.t} min`} tone={v.t > 60 ? RED : undefined} /><Stat label="Fluid" value={`${r.fluid} mL`} /></div>
        </div>
      </div>
      {!over ? (
        <>
          <div className="mb-1 mt-4 text-sm font-semibold">What next?</div>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
            {SEP_ACTS.map((a) => {
              const used = a.once && acts.includes(a.id); const full = a.id === 'fluid' && r.fluid >= 4000;
              return <button key={a.id} type="button" disabled={used || full} onClick={() => setActs([...acts, a.id])} className="rounded-xl border p-2 text-left text-sm transition hover:border-primary hover:bg-primary/5 disabled:opacity-40"><span className="font-medium">{a.label}</span><span className="block text-xs text-muted-foreground">{used ? 'done' : `${a.min} min`}</span></button>;
            })}
          </div>
          <div className="mt-3 flex gap-2"><Button onClick={() => setDone(true)} disabled={acts.length === 0}>Hand over and score</Button><Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Restart</Button></div>
        </>
      ) : (
        <div className="fade-in mt-4 rounded-xl border p-3" aria-live="polite">
          <div className="font-semibold">Debrief: {deb.filter((d) => d.ok).length} of {deb.length} right, handed over at minute {v.t}</div>
          <ul className="mt-2 space-y-1 text-sm">{deb.map((d) => <li key={d.text} className="flex gap-2">{d.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-label="right" /> : <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" aria-label="missed" />}<span>{d.text}</span></li>)}</ul>
          <p className="mt-2 text-sm">Next: {Math.round(map) < 65 ? 'intensive care now, vasopressor to a MAP of 65, hydrocortisone if the need goes on.' : 'recheck vital signs every 30 minutes and repeat lactate in 2 hours if it was raised.'} After the birth, tell the pediatric team when the mother has sepsis.</p>
          <div className="mt-3"><Button variant="outline" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Run it again</Button></div>
        </div>
      )}
      <p className="mt-2 text-xs text-muted-foreground">Vital signs come from a simple teaching model. White cells, the fourth sign of step 1, arrive with the laboratory results.</p>
    </Frame>
  );
}

/* ───────────── 9. pp-headache ───────────── */

const HEAD0: HeadIn = { posture: 'upright', day: 2, sys: 118, dia: 74, neuraxial: 'puncture', sudden: false, focal: false, fever: false, migraine: false };
const HEAD_PRESETS: { l: string; v: HeadIn }[] = [
  { l: 'Day 2 after a dural puncture', v: HEAD0 },
  { l: 'Day 6, 166/108', v: { ...HEAD0, posture: 'same', day: 6, sys: 166, dia: 108, neuraxial: 'epidural' } },
  { l: 'Day 10, worse lying, numb hand', v: { ...HEAD0, posture: 'lying', day: 10, focal: true } },
  { l: 'Sudden, worst ever', v: { ...HEAD0, posture: 'same', day: 7, sys: 132, dia: 82, neuraxial: 'none', sudden: true } },
];

/** Head and spine schematic. The structure at fault lights up: vessels, sinus, or the fluid column. */
function HeadView({ id, posture }: { id: string; posture: HeadIn['posture'] }) {
  const low = id === 'pdph';
  const cap: Record<string, string> = { pre: 'Small arteries leak: brain edema at the back', pdph: 'Fluid leaks below, the brain sags', cvt: 'A clot blocks the venous sinus', migraine: 'Sensitized nerves around vessels', tension: 'Scalp and neck muscles', sah: 'Blood or spasm at the base', mening: 'Inflamed coverings' };
  const label = `Head and spine schematic: ${cap[id] ?? ''}`;
  const sag = low ? 7 : 0;
  return (
    <svg viewBox="0 0 260 280" className="mx-auto h-auto w-full max-w-[300px]" role="img" aria-label={label}>
      <title>{label}</title>
      <path d="M60 128 C36 60 88 18 142 20 C200 22 226 70 214 118 C208 142 190 150 176 154 L172 262 L146 262 L144 158 C104 158 72 152 60 128 Z" fill="hsl(45 25% 80% / .35)" stroke={id === 'mening' ? RED : 'currentColor'} strokeOpacity={id === 'mening' ? 1 : 0.45} strokeWidth={id === 'mening' ? 5 : 3} />
      <g transform={`translate(0 ${sag})`}>
        <path d="M72 116 C54 72 96 34 142 36 C188 38 208 74 200 108 C194 126 172 124 162 128 C146 134 90 138 72 116 Z" fill="hsl(345 35% 72%)" stroke="currentColor" strokeOpacity={0.45} />
        <path d="M86 92 C104 82 112 104 130 92 M100 62 C116 56 124 74 142 64 M152 88 C164 78 176 94 188 84 M156 58 C168 52 176 64 186 62" stroke="currentColor" strokeOpacity={0.3} strokeWidth={2} fill="none" />
        <path d="M160 128 C176 124 192 128 190 138 C182 148 166 144 160 138 Z" fill="hsl(345 30% 62%)" stroke="currentColor" strokeOpacity={0.4} />
        {id === 'pre' && <path d="M172 60 C202 66 204 100 190 112 C174 112 166 84 172 60 Z" fill={AMBER} fillOpacity={0.75} />}
        {id === 'migraine' && <g stroke={VIOLET} strokeWidth={4} fill="none"><path d="M92 118 C84 90 104 70 126 58" /><path d="M104 92 L84 82" /></g>}
        {id === 'sah' && <path d="M88 124 C112 138 142 138 160 128 L158 136 C132 146 104 142 88 130 Z" fill={RED} />}
      </g>
      <path d="M150 140 L154 262 M168 146 L164 262" stroke="hsl(45 40% 60%)" strokeWidth={2} />
      <rect x={151} y={low ? 206 : 150} width={15} height={low ? 54 : 110} fill="hsl(200 75% 62%)" fillOpacity={0.7} />
      <path d="M78 74 C96 26 184 18 206 82 C210 100 208 112 198 122" fill="none" stroke={id === 'cvt' ? RED : 'hsl(215 60% 55%)'} strokeWidth={id === 'cvt' ? 8 : 4} strokeOpacity={id === 'cvt' ? 1 : 0.55} strokeLinecap="round" />
      {id === 'cvt' && <path d="M130 30 C156 28 176 38 190 56" fill="none" stroke="hsl(350 75% 25%)" strokeWidth={9} strokeLinecap="round" />}
      {id === 'tension' && <path d="M66 108 C44 60 86 16 142 14 C192 14 222 50 220 92" fill="none" stroke={AMBER} strokeWidth={6} strokeDasharray="8 5" />}
      {low && <g><path d="M166 236 q12 4 18 14 M166 244 q10 6 12 16" stroke="hsl(200 75% 55%)" strokeWidth={3} fill="none" /><text x={190} y={246} fontSize={11} fill="currentColor">leak</text></g>}
      <text x={130} y={276} fontSize={11} textAnchor="middle" fill="currentColor">{posture === 'upright' ? 'worse upright' : posture === 'lying' ? 'worse lying down' : 'posture makes no difference'}</text>
    </svg>
  );
}

function PpHeadache() {
  const [i, setI] = useState<HeadIn>(HEAD0);
  const set = (p: Partial<HeadIn>) => setI((s) => { const n = { ...s, ...p }; return { ...n, dia: Math.min(n.dia, n.sys - 20) }; });
  const all = useMemo(() => rankHeadache(i), [i]); const top = all[0]; const flags = headFlags(i);
  const severe = i.sys >= 160 || i.dia >= 110;
  return (
    <Frame id="pp-headache" title="Headache after birth" sub="Pressure first, then posture, then the red flags." src={['pp-headache21', 'pp-pdph24', 'pp-ahacvt24']}>
      <Presets items={HEAD_PRESETS} onPick={setI} />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Slider label="Systolic" value={i.sys} min={90} max={210} unit=" mm Hg" onChange={(v) => set({ sys: v })} accent={i.sys >= 160 ? RED : i.sys >= 140 ? AMBER : GREEN} />
            <Slider label="Diastolic" value={i.dia} min={50} max={Math.min(130, i.sys - 20)} unit=" mm Hg" onChange={(v) => set({ dia: v })} accent={i.dia >= 110 ? RED : i.dia >= 90 ? AMBER : GREEN} />
          </div>
          <Slider label="Headache began on day" value={i.day} min={0} max={42} onChange={(v) => set({ day: v })} accent={VIOLET} />
          <Segmented label="Posture" value={i.posture} onChange={(v) => set({ posture: v })} options={[{ v: 'upright', l: 'Worse upright' }, { v: 'same', l: 'No change' }, { v: 'lying', l: 'Worse lying' }]} />
          <Segmented label="Needle in the back" value={i.neuraxial} onChange={(v) => set({ neuraxial: v })} options={[{ v: 'none', l: 'None' }, { v: 'epidural', l: 'Epidural or spinal' }, { v: 'puncture', l: 'Known dural puncture' }]} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label="Peak within a minute" on={i.sudden} onChange={(v) => set({ sudden: v })} />
            <Toggle label="Focal sign, seizure, confusion" on={i.focal} onChange={(v) => set({ focal: v })} />
            <Toggle label="Fever or stiff neck" on={i.fever} onChange={(v) => set({ fever: v })} />
            <Toggle label="Known migraine" on={i.migraine} onChange={(v) => set({ migraine: v })} />
          </div>
        </div>
        <div className="min-w-0"><HeadView id={top.id} posture={i.posture} /><p className="text-center text-sm font-semibold">{top.name}</p></div>
      </div>
      <div className="mt-3">
        <Verdict tone={severe || i.sudden || i.focal || i.fever ? 'stop' : flags.length ? 'warn' : 'info'} title={severe ? 'Severe pressure: repeat in 15 minutes and treat within the hour' : flags.length ? `Red flags: ${flags.join(', ').toLowerCase()}` : 'No red flags with these answers'}>
          <b>Next: </b>{top.next}{severe && top.id !== 'pre' ? ' Lower the pressure at the same time.' : ''}{(i.sudden || i.focal) && top.id === 'pre' ? ' Image the brain and its vessels as soon as she is safe to move.' : ''}
        </Verdict>
      </div>
      <div className="mt-3 space-y-2">
        {all.slice(0, 4).map((c, k) => (
          <div key={c.id} className="text-sm">
            <div className="flex justify-between gap-2"><span className="font-semibold">{k + 1}. {c.name}</span><span className="tabular-nums text-muted-foreground">{c.w} of 100 points</span></div>
            <div className="mt-0.5 h-2 rounded-full bg-muted"><div className="h-2 rounded-full transition-all" style={{ width: `${clamp(c.w, 1, 100)}%`, background: k === 0 ? RED : AMBER }} /></div>
            <p className="mt-0.5 text-muted-foreground">{c.why.length ? c.why.join(' ') : 'Nothing here points to it.'}</p>
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Points are teaching weights. How to lower the pressure: Severe preeclampsia, eclampsia and HELLP.</p>
      <Cite ids={['pp-hearher']} className="mt-2" />
    </Frame>
  );
}

export const TOOLS_PP: Record<string, () => ReactElement> = {
  'postpartum-timeline': () => <PostpartumTimeline />,
  'milk-lab': () => <MilkLab />,
  'drug-in-milk': () => <DrugInMilk />,
  'mood-sorter': () => <MoodSorter />,
  'epds-reader': () => <EpdsReader />,
  'ppd-treatment': () => <PpdTreatment />,
  'pp-fever': () => <PpFever />,
  'sepsis-hour': () => <SepsisHour />,
  'pp-headache': () => <PpHeadache />,
};
