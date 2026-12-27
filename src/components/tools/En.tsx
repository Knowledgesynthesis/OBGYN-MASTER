/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  AGES, IVF_AGES, SEMEN_REF, WHI, amen, clamp, cumConst, flush, funnel, hookRead, ht, nextCycle, nextMonths, per1000x5, poi, prolactin, round, semen, stim, straw,
  type AmenIn, type HtIn, type Level, type Semen,
} from '@/lib/clinical/en';

const GOOD = 'hsl(160 65% 38%)';
const BAD = 'hsl(350 70% 52%)';
const USE = { yes: { c: 'hsl(155 65% 38%)', t: 'Fits' }, care: { c: 'hsl(38 85% 42%)', t: 'With care' }, no: { c: 'hsl(350 65% 50%)', t: 'Not here' } } as const;

function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Try:</span>
      {items.map((p) => <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>)}
    </div>
  );
}
function Item({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <div className="rounded-xl border p-2.5 text-sm">
      <div className="flex items-start justify-between gap-2"><span className="min-w-0 font-semibold">{title}</span>{right}</div>
      <div className="mt-0.5 text-muted-foreground">{children}</div>
    </div>
  );
}
function Steps({ list }: { list: string[] }) {
  return <ul className="list-disc space-y-1 pl-5 text-sm">{list.map((s) => <li key={s}>{s}</li>)}</ul>;
}
/** A looping clock from 0 to max. Starts paused when the reader prefers less motion. */
function useClock(max: number, perSec: number, start = 0) {
  const [t, setT] = useState(start);
  const [run, setRun] = useState(false);
  const last = useRef(0);
  useEffect(() => {
    if (!run) return;
    let id = 0; last.current = 0;
    const tick = (now: number) => {
      if (!document.hidden && last.current) { const dt = Math.min(0.1, (now - last.current) / 1000); setT((v) => (v + dt * perSec > max ? 0 : v + dt * perSec)); }
      last.current = now; id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [run, max, perSec]);
  return { t: clamp(t, 0, max), setT, run, setRun };
}
function PlayBtn({ run, set }: { run: boolean; set: (v: boolean) => void }) {
  return <Button variant="outline" onClick={() => set(!run)}>{run ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}{run ? 'Pause' : 'Play'}</Button>;
}

/* ───────────── ht-risk ───────────── */
const OUT: { k: string; l: string }[] = [
  { k: 'breast', l: 'Breast cancer' }, { k: 'chd', l: 'Coronary disease' }, { k: 'stroke', l: 'Stroke' }, { k: 'pe', l: 'Lung embolism' },
  { k: 'colon', l: 'Colorectal cancer' }, { k: 'diabetes', l: 'New diabetes' }, { k: 'fracture', l: 'Any fracture' }, { k: 'death', l: 'Death, any cause' },
];
const HT0: HtIn = { age: 53, since: 2, uterus: true, symptoms: true, breastCa: false, clot: false, heart: false, liver: false, bleed: false, route: 'patch' };
function HtRisk() {
  const [s, setS] = useState<HtIn>(HT0);
  const [k, setK] = useState('breast');
  const up = (p: Partial<HtIn>) => setS((v) => ({ ...v, ...p }));
  const r = ht(s);
  const row = WHI[r.reg][r.band];
  const [h, p] = row[k];
  const a = per1000x5(h); const b = per1000x5(p); const d = round(a - b, 1);
  const base = Math.round(Math.min(a, b)); const top = Math.round(Math.max(a, b));
  const name = OUT.find((o) => o.k === k)?.l ?? '';
  const dots = useMemo(() => Array.from({ length: 1000 }, (_, i) => i), []);
  const why = r.stops.length ? `Do not start systemic hormones: ${r.stops.join('; ')}. The nonhormonal list and low-dose vaginal treatment remain.`
    : r.early ? 'Menopause before 45: treat to at least the usual age of about 51, with or without symptoms. WHI had no women this young, so its numbers do not apply.'
      : !s.symptoms ? 'No symptoms, so there is little to gain. WHI does not support hormones to prevent heart disease, dementia or other chronic illness.'
        : r.window ? 'Under 60, within 10 years, with symptoms and no contraindication: benefit outweighs risk.'
          : 'Past 60 or more than 10 years since menopause: heart disease, stroke, clots and dementia are more common in absolute numbers. Try the nonhormonal list first.';
  return (
    <Frame id="ht-risk" title="Hormone therapy: is she a candidate, and what does it cost?" sub="Build the patient. Then read each risk as people out of 1000 over 5 years." src={['en-whiage', 'en-whi13', 'en-ht22', 'en-contra', 'en-prog']}>
      <Presets onPick={setS} items={[
        { l: '53, nine flushes a day', v: HT0 }, { l: '55, hysterectomy', v: { ...HT0, age: 55, since: 4, uterus: false } },
        { l: '66, wants prevention', v: { ...HT0, age: 66, since: 15, symptoms: false } }, { l: '41, periods stopped', v: { ...HT0, age: 41, since: 1 } },
      ]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Age" value={s.age} min={38} max={79} unit=" y" onChange={(v) => up({ age: v, since: Math.min(s.since, v - 36) })} />
          <Slider label="Years since the last period" value={s.since} min={0} max={Math.min(35, s.age - 36)} unit=" y" onChange={(v) => up({ since: v })} />
          <Segmented label="Route" value={s.route} options={[{ v: 'patch', l: 'Skin (patch, gel)' }, { v: 'oral', l: 'Tablet' }]} onChange={(v) => up({ route: v })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Has a uterus" on={s.uterus} onChange={(v) => up({ uterus: v })} />
            <Toggle label="Troubling symptoms" on={s.symptoms} onChange={(v) => up({ symptoms: v })} />
            <Toggle label="Breast cancer" on={s.breastCa} onChange={(v) => up({ breastCa: v })} />
            <Toggle label="Earlier clot" on={s.clot} onChange={(v) => up({ clot: v })} />
            <Toggle label="Heart attack or stroke" on={s.heart} onChange={(v) => up({ heart: v })} />
            <Toggle label="Active liver disease" on={s.liver} onChange={(v) => up({ liver: v })} />
            <Toggle label="Unexplained bleeding" on={s.bleed} onChange={(v) => up({ bleed: v })} />
          </div>
          <Verdict tone={r.tone} title={r.stops.length ? 'Not a candidate for systemic therapy' : r.tone === 'ok' ? 'Good candidate' : 'Benefit no longer clearly outweighs risk'}>{why}</Verdict>
          {!r.stops.length && (
            <Item title={s.uterus ? 'Regimen: estrogen plus a progestogen' : 'Regimen: estrogen alone'}>
              {s.route === 'patch' ? `Estradiol patch, ${r.early ? '75 to 100' : '25 to 50'} mcg a day. The skin route skips the liver: lower clot and stroke risk in observational studies.` : `Estradiol tablet, ${r.early ? '2' : '0.5 to 1'} mg a day. The first pass through the liver raises clotting factors.`}{' '}
              {s.uterus ? (s.since < 1 ? 'Progesterone 200 mg for 12 nights a month: a planned bleed.' : 'Progesterone 100 mg every night: no planned bleed. A 52 mg hormonal IUD also protects the lining.') : 'No lining to protect, so no progestogen.'}
            </Item>
          )}
        </div>
        <div className="min-w-0">
          <div className="mb-1 text-sm font-semibold">{r.reg === 'ep' ? 'Estrogen plus progestin' : 'Estrogen alone'}, WHI ages {r.band}s: change per 1000 women over 5 years</div>
          <div className="space-y-1" role="radiogroup" aria-label="Outcome">
            {OUT.map((o) => {
              const diff = round(per1000x5(row[o.k][0] - row[o.k][1]), 1); const w = Math.min(50, Math.abs(diff) * 1.25);
              return (
                <button key={o.k} type="button" role="radio" aria-checked={k === o.k} onClick={() => setK(o.k)} className={cn('grid w-full grid-cols-[7.5rem_1fr_4.5rem] items-center gap-2 rounded-lg px-2 py-1 text-left text-xs transition', k === o.k ? 'bg-muted font-semibold' : 'hover:bg-muted/60')}>
                  <span>{o.l}</span>
                  <span className="relative block h-3 rounded bg-muted-foreground/10"><span className="absolute left-1/2 top-0 h-3 w-px bg-muted-foreground/60" /><span className="absolute top-0 h-3 rounded" style={{ width: `${w}%`, left: diff >= 0 ? '50%' : `${50 - w}%`, background: diff > 0 ? BAD : GOOD }} /></span>
                  <span className="text-right tabular-nums">{diff === 0 ? 'same' : `${Math.abs(diff)} ${diff > 0 ? 'more' : 'fewer'}`}</span>
                </button>
              );
            })}
          </div>
          <svg viewBox="0 0 360 234" className="mt-3 h-auto w-full" role="img" aria-label={`${name}: ${a} per 1000 with hormones, ${b} per 1000 with placebo`}>
            <title>{`${name}: ${a} per 1000 with hormones, ${b} per 1000 with placebo`}</title>
            {dots.map((i) => {
              const c = i % 40; const y = Math.floor(i / 40); const hit = i < base; const ex = i >= base && i < top;
              return <circle key={i} cx={6 + c * 8.9} cy={6 + y * 9.1} r={ex ? 3.9 : 3} fill={hit ? 'hsl(220 15% 45%)' : ex ? (d > 0 ? BAD : 'none') : 'hsl(220 15% 60% / .22)'} stroke={ex ? (d > 0 ? BAD : GOOD) : 'none'} strokeWidth={ex ? 1.8 : 0} />;
            })}
          </svg>
          <p className="text-sm" aria-live="polite"><b>{name}:</b> {a} per 1000 with hormones, {b} with placebo over 5 years. {d === 0 ? 'No difference.' : d > 0 ? `${d} more, the filled red dots (rounded to whole people).` : `${Math.abs(d)} fewer, the open green rings (rounded to whole people).`}</p>
          <p className="mt-1 text-xs text-muted-foreground">Rate per 10,000 a year times 0.5. WHI gave oral conjugated estrogen 0.625 mg, with medroxyprogesterone 2.5 mg if she had a uterus. Most differences within one age group could be chance.{r.early ? ' She is younger than anyone in the trial.' : ''}</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── flush-lab ───────────── */
function FlushLab() {
  const [e2, setE2] = useState(8);
  const [nk3, setNk3] = useState(false);
  const [ssri, setSsri] = useState(false);
  const [room, setRoom] = useState(22);
  const { t, setT, run, setRun } = useClock(24, 1.6, 14);
  const f = useMemo(() => flush({ e2, nk3, ssri, room }), [e2, nk3, ssri, room]);
  const p = f.pts[clamp(Math.round(t * 12), 0, f.pts.length - 1)];
  const cell = 10 + f.kndy * 0.12;
  return (
    <Frame id="flush-lab" title="Hot flush lab" sub="One day of core temperature. When the line crosses the sweating threshold she flushes. Widen the zone and the same day is quiet." src={['en-kndy', 'en-fez', 'en-elin']}>
      <Presets onPick={(v) => { setE2(v.e2); setNk3(v.nk3); setSsri(v.ssri); }} items={[
        { l: 'Before menopause', v: { e2: 95, nk3: false, ssri: false } }, { l: 'After, untreated', v: { e2: 5, nk3: false, ssri: false } }, { l: 'Patch', v: { e2: 60, nk3: false, ssri: false } }, { l: 'NK3 blocker', v: { e2: 5, nk3: true, ssri: false } },
      ]} />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <div className="space-y-3">
          <Slider label="Estradiol effect" value={e2} min={0} max={100} unit="%" onChange={setE2} hint="100 is a cycling woman. A patch lifts it partway." accent="hsl(335 65% 55%)" />
          <Slider label="Room temperature" value={room} min={16} max={30} unit=" °C" onChange={setRoom} />
          <Toggle label="NK3 receptor blocker" hint="Fezolinetant, elinzanetant" on={nk3} onChange={setNk3} />
          <Toggle label="SSRI or SNRI" hint="Low-dose paroxetine, venlafaxine" on={ssri} onChange={setSsri} />
          <div className="grid grid-cols-2 gap-2"><Stat label="Flushes this day" value={f.count} tone={f.count > 3 ? BAD : GOOD} /><Stat label="Zone width" value={`${round(f.zone, 2)} °C`} /></div>
        </div>
        <div className="min-w-0">
          <svg viewBox="0 0 360 104" className="h-auto w-full" role="img" aria-label="KNDy neuron, NK3 receptor, heat center and skin">
            <title>{`KNDy activity ${f.kndy}%, signal reaching the heat center ${f.signal}%`}</title>
            <g className="text-muted-foreground" fontSize={9} fill="currentColor" textAnchor="middle"><text x={50} y={98}>KNDy neuron {f.kndy}%</text><text x={165} y={98}>NK3 receptor</text><text x={248} y={98}>Heat center {f.signal}%</text><text x={326} y={98}>Skin vessel</text></g>
            <path d={`M50,46 m${-cell},0 l${cell * 0.6},${-cell} l${cell * 0.9},${cell * 0.2} l${cell * 0.5},${cell * 0.8} l${-cell * 0.5},${cell * 0.9} l${-cell * 0.9},${cell * 0.1} z`} fill="hsl(25 85% 55%)" stroke="hsl(25 80% 35%)" strokeWidth={1.5} />
            <circle cx={50} cy={46} r={4} fill="hsl(25 80% 30%)" />
            <line x1={50 + cell} x2={150} y1={46} y2={46} stroke="hsl(25 85% 50%)" strokeWidth={1 + f.kndy / 30} />
            {[0, 1, 2, 3].filter((i) => f.kndy > i * 25).map((i) => <circle key={i} cx={154 + (i % 2) * 6} cy={38 + i * 5} r={2.2} fill="hsl(25 90% 50%)" />)}
            <path d="M170,30 q10,16 0,32" fill="none" stroke="hsl(210 70% 50%)" strokeWidth={5} />
            {nk3 && <g><rect x={160} y={32} width={7} height={28} rx={2} fill="hsl(150 60% 38%)" /><text x={164} y={26} fontSize={9} textAnchor="middle" fill="hsl(150 60% 38%)">blocked</text></g>}
            <line x1={178} x2={232} y1={46} y2={46} stroke="hsl(210 70% 50%)" strokeWidth={1 + f.signal / 30} />
            <circle cx={248} cy={46} r={16} fill={`hsl(${210 - f.signal * 2} 70% 55%)`} />
            <line x1={264} x2={308} y1={46} y2={46} stroke="currentColor" strokeOpacity={0.4} />
            <circle cx={326} cy={46} r={8 + p.skin * 3.6} fill={p.on ? 'hsl(5 80% 55%)' : 'hsl(5 50% 70%)'} stroke="hsl(5 70% 40%)" />
          </svg>
          <Plot h={220} x={[0, 24]} y={[36.75, 37.55]} xTicks={[0, 6, 12, 18, 24]} yTicks={[36.8, 37, 37.2, 37.4]} xLabel="Hour of the day" yLabel="Core temperature, °C" title={`Core temperature over a day with ${f.count} flushes`}>
            {(sx, sy) => (
              <g>
                <rect x={sx(0)} width={sx(24) - sx(0)} y={sy(f.sweat)} height={Math.max(1, sy(f.shiver) - sy(f.sweat))} fill="hsl(160 60% 45% / .16)" />
                <line x1={sx(0)} x2={sx(24)} y1={sy(f.sweat)} y2={sy(f.sweat)} stroke={BAD} strokeDasharray="4 3" /><text x={sx(0.3)} y={sy(f.sweat) - 4} fontSize={9} fill={BAD}>sweating starts</text>
                <line x1={sx(0)} x2={sx(24)} y1={sy(f.shiver)} y2={sy(f.shiver)} stroke="hsl(210 70% 50%)" strokeDasharray="4 3" /><text x={sx(0.3)} y={sy(f.shiver) + 11} fontSize={9} fill="hsl(210 70% 50%)">shivering starts</text>
                {f.pts.map((q, i) => (q.on && (i === 0 || !f.pts[i - 1].on) ? <text key={q.h} x={sx(q.h)} y={24} fontSize={11} textAnchor="middle" fill={BAD}>▼</text> : null))}
                <path d={pathOf(f.pts.map((q) => [q.h, clamp(q.core, 36.75, 37.55)]), sx, sy)} fill="none" stroke="hsl(25 85% 50%)" strokeWidth={2} />
                <line x1={sx(p.h)} x2={sx(p.h)} y1={14} y2={184} stroke="currentColor" /><circle cx={sx(p.h)} cy={sy(clamp(p.core, 36.75, 37.55))} r={4} fill="hsl(25 85% 50%)" />
              </g>
            )}
          </Plot>
          <div className="flex items-center gap-3"><PlayBtn run={run} set={setRun} /><div className="flex-1"><Slider label="Hour" value={round(t, 1)} min={0} max={24} step={0.1} onChange={(v) => { setRun(false); setT(v); }} /></div></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={f.count > 3 ? 'warn' : 'ok'} title={p.on ? 'Flush: vessels open, she sweats, core temperature falls' : f.count ? `Quiet at this moment, ${f.count} flushes in the day` : 'No flush today'}>
        {nk3 ? 'Estradiol is unchanged and the neurons still fire. The blocker stops the message at the receptor.' : e2 > 50 ? 'Estradiol quiets the neurons at the source, so the zone is wide and ordinary drifts pass unnoticed.' : ssri ? 'Serotonin drugs dampen the center. They help, less than estrogen.' : 'The neurons are large and loud. The zone is almost closed, so a drift of a tenth of a degree is enough.'} Teaching model: the direction is real, the counts are not a prediction.
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── straw-stage ───────────── */
const STAGES = [{ id: '-3b', w: 40 }, { id: '-3a', w: 40 }, { id: '-2', w: 56 }, { id: '-1', w: 50 }, { id: '+1b', w: 34 }, { id: '+1c', w: 60 }, { id: '+2', w: 72 }];
function StrawStage() {
  const [diff, setDiff] = useState(9);
  const [gap, setGap] = useState(42);
  const [since, setSince] = useState(1);
  const [fsh, setFsh] = useState(14);
  const s = straw({ diff, gap, since, fsh });
  let x = 4; const pos = STAGES.map((q) => { const o = { ...q, x }; x += q.w; return o; });
  const me = pos.find((q) => q.id === s.id) ?? pos[0];
  const mid = me.x + me.w / 2;
  return (
    <Frame id="straw-stage" title="Which stage is she in?" sub="Periods set the stage. FSH only supports it." src={['en-straw', 'en-swan', 'en-spr']}>
      <Presets onPick={(v) => { setDiff(v[0]); setGap(v[1]); setSince(v[2]); setFsh(v[3]); }} items={[
        { l: '44, regular', v: [2, 28, 0, 12] }, { l: '47, erratic', v: [10, 40, 1, 18] }, { l: '50, FSH "normal"', v: [20, 95, 3, 9] }, { l: '55, vaginal pain', v: [0, 28, 40, 70] },
      ]} />
      <svg viewBox="0 0 360 172" className="h-auto w-full" role="img" aria-label={`Stage ${s.id}: ${s.name}`}>
        <title>{`Stage ${s.id}: ${s.name}`}</title>
        <path d="M4,96 C60,94 90,82 120,70 S 160,96 178,52 S 215,34 356,38" fill="none" stroke="hsl(28 85% 50%)" strokeWidth={2.4} />
        <path d="M4,42 C70,40 100,58 122,34 S 150,86 172,60 S 205,104 240,106 L356,108" fill="none" stroke="hsl(335 65% 55%)" strokeWidth={2.4} />
        <path d="M4,72 C40,86 80,100 140,110 L356,113" fill="none" stroke="hsl(210 65% 50%)" strokeWidth={2} strokeDasharray="5 3" />
        <g fontSize={9}><text x={300} y={30} fill="hsl(28 85% 45%)">FSH</text><text x={8} y={34} fill="hsl(335 65% 50%)">Estradiol</text><text x={8} y={66} fill="hsl(210 65% 50%)">AMH</text></g>
        {pos.map((q) => <g key={q.id}><rect x={q.x} y={122} width={q.w - 2} height={20} rx={3} fill={q.id === s.id ? 'hsl(25 80% 50%)' : 'hsl(25 40% 50% / .2)'} /><text x={q.x + q.w / 2 - 1} y={136} fontSize={10} textAnchor="middle" fill={q.id === s.id ? '#fff' : 'currentColor'}>{q.id}</text></g>)}
        <line x1={190} x2={190} y1={14} y2={146} stroke="currentColor" strokeDasharray="3 3" strokeOpacity={0.6} /><text x={190} y={11} fontSize={9} textAnchor="middle" fill="currentColor">final period</text>
        <path d={`M${mid},146 l-6,10 h12 z`} fill="hsl(25 80% 50%)" /><text x={clamp(mid, 60, 300)} y={168} fontSize={10} fontWeight={700} textAnchor="middle" fill="currentColor">she is here</text>
      </svg>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Difference between neighboring cycles" value={diff} min={0} max={40} unit=" d" onChange={setDiff} hint="7 or more, again within 10 cycles" />
        <Slider label="Longest gap this year" value={gap} min={21} max={180} unit=" d" onChange={setGap} hint="60 or more marks the late transition" />
        <Slider label="Months since the last period" value={since} min={0} max={180} unit=" mo" onChange={setSince} hint="12 or more confirms menopause" />
        <Slider label="One FSH" value={fsh} min={3} max={120} unit=" IU/L" onChange={setFsh} hint="Move it: from the early transition on, the stage does not change" />
      </div>
      <div className="mt-3"><Verdict tone="info" title={`Stage ${s.id}: ${s.name}`}>{s.what} Lasts: {s.lasts}. {since < 12 ? 'Contraception still matters.' : 'Any new bleeding from here on needs a workup.'}{fsh < 25 && s.id === '-1' ? ` An FSH of ${fsh} does not contradict this.` : ''}</Verdict></div>
      <p className="mt-2 text-xs text-muted-foreground">Curves show the direction of change, not measured values.</p>
    </Frame>
  );
}

/* ───────────── meno-options ───────────── */
const MO0 = { flush: true, dry: false, sleep: true, uti: false, noHt: false, tamox: false, liver: false, kidney: false, old: false, preg: false };
type Mo = typeof MO0;
function MenoOptions() {
  const [s, setS] = useState<Mo>({ ...MO0, noHt: true });
  const up = (k: keyof Mo) => (v: boolean) => setS((o) => ({ ...o, [k]: v }));
  type U = keyof typeof USE;
  const list: { l: string; u: U; why: string; show: boolean }[] = [
    { l: 'Systemic hormone therapy', show: s.flush, u: s.noHt || s.tamox ? 'no' : s.liver ? 'no' : 'yes', why: s.tamox ? 'Estrogen-sensitive cancer.' : s.noHt ? 'She has a contraindication or does not want it.' : s.liver ? 'Active liver disease.' : 'The most effective treatment. Check age and years since menopause in the tool above.' },
    { l: 'Fezolinetant 45 mg daily', show: s.flush, u: s.liver || s.kidney ? 'no' : 'yes', why: s.liver ? 'Boxed warning for liver injury. Contraindicated in cirrhosis.' : s.kidney ? 'Contraindicated below an eGFR of 30.' : 'About 2.5 fewer flushes a day than placebo at 12 weeks. Liver tests before, months 1, 2, 3, 6 and 9. No CYP1A2 inhibitors.' },
    { l: 'Elinzanetant 120 mg at bedtime', show: s.flush, u: s.liver || s.preg ? 'no' : s.old ? 'care' : 'yes', why: s.preg ? 'Contraindicated in pregnancy. Use contraception.' : s.liver ? 'Do not start with ALT or AST at 2 times the upper limit or more.' : `About 3.2 fewer a day.${s.sleep ? ' The bedtime dose and drowsiness suit poor sleep.' : ' Watch for drowsiness.'} Liver tests before and at 3 months. Grapefruit and CYP3A4 drugs interact.` },
    { l: 'Paroxetine 7.5 mg', show: s.flush, u: s.tamox ? 'no' : 'yes', why: s.tamox ? 'Blocks CYP2D6 and with it the activation of tamoxifen.' : 'Low dose. Serotonin drugs cut flushes by 24 to 69% in trials.' },
    { l: 'Venlafaxine, escitalopram', show: s.flush, u: 'yes', why: 'Works within the same range. Good with low mood. Taper to stop.' },
    { l: 'Gabapentin at night', show: s.flush, u: s.old || s.kidney ? 'care' : 'yes', why: s.kidney ? 'Cleared by the kidney: lower the dose.' : s.old ? 'Dizziness and falls.' : `Flushes fell by about half.${s.sleep ? ' The drowsiness helps sleep.' : ' Drowsiness is the price.'}` },
    { l: 'Oxybutynin 2.5 to 5 mg twice daily', show: s.flush, u: s.old ? 'care' : 'yes', why: s.old ? 'Anticholinergic load: confusion, constipation, dry mouth.' : 'Also calms an overactive bladder. Dry mouth.' },
    { l: 'Cognitive behavioral therapy, hypnosis', show: s.flush || s.sleep, u: 'yes', why: 'Good evidence, no interactions, helps sleep.' },
    { l: 'Low-dose vaginal estrogen or DHEA', show: s.dry || s.uti, u: s.tamox ? 'care' : 'yes', why: s.tamox ? 'Possible after a shared decision with the oncologist.' : `Treats the tissue itself.${s.uti ? ' Vaginal estrogen lowers the number of urinary infections.' : ''} No progestogen, no routine scan.` },
    { l: 'Moisturizer and lubricant', show: s.dry, u: 'yes', why: 'Moisturizer on a schedule, lubricant for sex. Alone or with hormones.' },
    { l: 'Clonidine, pregabalin, soy, black cohosh, acupuncture', show: s.flush, u: 'no', why: 'Not recommended for flushes in the 2023 statement.' },
    { l: 'Vaginal laser', show: s.dry, u: 'no', why: 'The 2025 guideline does not support it outside trials.' },
  ];
  const shown = list.filter((o) => o.show).sort((a, b) => ['yes', 'care', 'no'].indexOf(a.u) - ['yes', 'care', 'no'].indexOf(b.u));
  return (
    <Frame id="meno-options" title="Match the treatment to the woman" sub="Switch on what she has. The list reorders and says why." src={['en-nonh', 'en-ccjm', 'en-fez', 'en-elin', 'en-gsm']}>
      <Presets onPick={setS} items={[
        { l: 'Tamoxifen, no sleep', v: { ...MO0, noHt: true, tamox: true } }, { l: 'Earlier clot', v: { ...MO0, noHt: true, sleep: false } }, { l: 'Dry, infections', v: { ...MO0, flush: false, sleep: false, dry: true, uti: true } }, { l: 'Cirrhosis', v: { ...MO0, liver: true } },
      ]} />
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <Toggle label="Flushes, night sweats" on={s.flush} onChange={up('flush')} /><Toggle label="Poor sleep" on={s.sleep} onChange={up('sleep')} />
        <Toggle label="Dryness, pain with sex" on={s.dry} onChange={up('dry')} /><Toggle label="Repeated urinary infections" on={s.uti} onChange={up('uti')} />
        <Toggle label="No systemic hormones" hint="Contraindicated or not wanted" on={s.noHt} onChange={up('noHt')} /><Toggle label="Takes tamoxifen" on={s.tamox} onChange={up('tamox')} />
        <Toggle label="Cirrhosis or high liver tests" on={s.liver} onChange={up('liver')} /><Toggle label="eGFR under 30" on={s.kidney} onChange={up('kidney')} />
        <Toggle label="Over 65 or falls" on={s.old} onChange={up('old')} /><Toggle label="Could still conceive" on={s.preg} onChange={up('preg')} />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2" aria-live="polite">
        {shown.length ? shown.map((o) => <Item key={o.l} title={o.l} right={<span className="shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white" style={{ background: USE[o.u].c }}>{USE[o.u].t}</span>}>{o.why}</Item>) : <p className="text-sm text-muted-foreground">Switch on a symptom to see treatments.</p>}
      </div>
    </Frame>
  );
}

/* ───────────── fertility-odds ───────────── */
type Cause = 'none' | 'anov' | 'tube' | 'male' | 'unex';
const CAUSES: { v: Cause; l: string }[] = [{ v: 'none', l: 'Not tested' }, { v: 'unex', l: 'Unexplained' }, { v: 'anov', l: 'No ovulation' }, { v: 'tube', l: 'Tubes blocked' }, { v: 'male', l: 'Severe male' }];
const IVF_OF = [0, 0, 0, 0, 1, 2, 3];
function FertilityOdds() {
  const [g, setG] = useState(4);
  const [n, setN] = useState(6);
  const [cause, setCause] = useState<Cause>('none');
  const over35 = g >= 4;
  const A = IVF_AGES[IVF_OF[g]];
  const blocked = cause === 'anov' || cause === 'tube' || cause === 'male';
  const now = nextCycle(g, n); const six = nextMonths(g, n, 6); const yr = nextMonths(g, n, 12);
  const pts = Array.from({ length: 25 }, (_, i): [number, number] => [i, i ? nextMonths(g, 0, i) : 0]);
  const due = cause !== 'none' || n >= (over35 ? 6 : 12) || g === 6;
  const rows: { l: string; v: number; c: string }[] = blocked ? [] : [{ l: 'Next cycle, no treatment', v: now, c: 'hsl(210 65% 50%)' }, { l: 'Next 6 cycles, no treatment', v: six, c: 'hsl(210 65% 50%)' }];
  if (cause === 'unex' || cause === 'none') rows.push({ l: 'Clomiphene + insemination, 1 cycle', v: 7.6, c: 'hsl(75 60% 38%)' }, { l: 'The same, 3 cycles', v: cumConst(7.6, 3), c: 'hsl(75 60% 38%)' });
  if (cause === 'anov') rows.push({ l: 'Clomiphene, up to 5 cycles (live birth)', v: 19.1, c: 'hsl(75 60% 38%)' }, { l: 'Letrozole, up to 5 cycles (live birth)', v: 27.5, c: 'hsl(75 60% 38%)' });
  rows.push({ l: `IVF, one egg retrieval, ${A.l.toLowerCase()} (live birth)`, v: A.lb, c: 'hsl(320 55% 50%)' });
  const say: Record<Cause, string> = {
    none: due ? 'Time to start: semen analysis, ovulation, tubes and uterus, all this month.' : `Keep trying. Sex every 1 to 2 days in the fertile window. Start the workup at ${over35 ? '6' : '12'} months.`,
    unex: 'All tests normal. WHO suggests waiting first, 3 to 6 months in the studies. Then clomiphene or letrozole with insemination, then IVF. Older: go faster.',
    anov: 'Natural chance is close to zero until she ovulates, and good once she does. Letrozole first in PCOS. In hypothalamic amenorrhea restore energy first.',
    tube: 'Sperm and egg cannot meet. IVF, after a fluid-filled tube is removed or blocked. Under 35 with mild damage, surgery is an alternative.',
    male: 'Look for a treatable cause first: testosterone use, varicocele, low hormones. Then ICSI, or donor sperm if they prefer.',
  };
  return (
    <Frame id="fertility-odds" title="What is the chance, and is it time to act?" sub="Real cumulative rates by age. See why the chance per cycle falls the longer a couple has tried." src={['en-presto', 'en-fastt', 'en-ppcos2', 'en-sart', 'en-def', 'en-who25']}>
      <Presets onPick={(v) => { setG(v.g); setN(v.n); setCause(v.c); }} items={[
        { l: '29, 4 months', v: { g: 2, n: 4, c: 'none' as Cause } }, { l: '38, 7 months', v: { g: 5, n: 7, c: 'none' as Cause } }, { l: '30, PCOS', v: { g: 2, n: 12, c: 'anov' as Cause } }, { l: '33, unexplained 2 years', v: { g: 3, n: 24, c: 'unex' as Cause } },
      ]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <div><div className="mb-1 text-sm font-medium">Her age</div><div className="flex flex-wrap gap-1.5">{AGES.map((a, i) => <button key={a.id} type="button" aria-pressed={g === i} onClick={() => setG(i)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', g === i ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>{a.l}</button>)}</div></div>
          <Slider label="Cycles tried without success" value={n} min={0} max={24} onChange={setN} />
          <div><div className="mb-1 text-sm font-medium">What the tests found</div><div className="flex flex-wrap gap-1.5">{CAUSES.map((c) => <button key={c.v} type="button" aria-pressed={cause === c.v} onClick={() => setCause(c.v)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', cause === c.v ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>{c.l}</button>)}</div></div>
          {!blocked && <div className="grid grid-cols-3 gap-2"><Stat label="Next cycle" value={`${round(now)}%`} /><Stat label="Next 6" value={`${round(six)}%`} /><Stat label="Next 12" value={`${round(yr)}%`} /></div>}
          <Verdict tone={due ? 'warn' : 'ok'} title={due ? 'Evaluate now' : 'Not yet infertility'}>{say[cause]}</Verdict>
        </div>
        <div className="min-w-0">
          <Plot h={210} x={[0, 24]} y={[0, 100]} xTicks={[0, 6, 12, 18, 24]} yTicks={[0, 25, 50, 75, 100]} xLabel="Cycles of trying" yLabel="Pregnant, %" title={`Cumulative chance at ${AGES[g].l}`}>
            {(sx, sy) => (
              <g>
                {AGES.map((a, i) => (i === g ? null : <path key={a.id} d={pathOf(Array.from({ length: 25 }, (_, q): [number, number] => [q, q ? nextMonths(i, 0, q) : 0]), sx, sy)} fill="none" stroke="currentColor" strokeOpacity={0.15} />))}
                <path d={pathOf(pts, sx, sy)} fill="none" stroke="hsl(75 65% 38%)" strokeWidth={2.6} />
                <circle cx={sx(6)} cy={sy(AGES[g].c6)} r={4} fill="none" stroke="currentColor" /><circle cx={sx(12)} cy={sy(AGES[g].c12)} r={4} fill="none" stroke="currentColor" />
                <line x1={sx(n)} x2={sx(n)} y1={14} y2={174} stroke="currentColor" strokeDasharray="3 3" />
              </g>
            )}
          </Plot>
          <div className="mt-2 space-y-1.5">
            {rows.map((r) => <div key={r.l} className="text-xs"><div className="flex justify-between gap-2"><span>{r.l}</span><b className="tabular-nums">{round(r.v, 1)}%</b></div><div className="h-2.5 rounded bg-muted-foreground/10"><div className="h-2.5 rounded" style={{ width: `${clamp(r.v, 0, 100)}%`, background: r.c }} /></div></div>)}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Open circles: measured in the PRESTO cohort at 6 and 12 cycles. The line between and beyond them is a fitted model{g === 6 ? ' (constant chance per cycle, which overshoots the 6-cycle point)' : ''}. Bars come from different studies, so compare the size, not the decimals.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── semen-reader ───────────── */
const SEM: { k: keyof Semen; l: string; u: string; max: number; step: number; ref: number }[] = [
  { k: 'vol', l: 'Volume', u: ' mL', max: 8, step: 0.1, ref: SEMEN_REF.vol }, { k: 'conc', l: 'Concentration', u: ' M/mL', max: 120, step: 0.5, ref: SEMEN_REF.conc },
  { k: 'tot', l: 'Total motility', u: '%', max: 90, step: 1, ref: SEMEN_REF.tot }, { k: 'prog', l: 'Progressive motility', u: '%', max: 90, step: 1, ref: SEMEN_REF.prog },
  { k: 'vital', l: 'Vitality', u: '%', max: 100, step: 1, ref: SEMEN_REF.vital }, { k: 'morph', l: 'Normal forms', u: '%', max: 30, step: 1, ref: SEMEN_REF.morph },
];
function SemenReader() {
  const [s, setS] = useState<Semen>({ vol: 2.6, conc: 9, tot: 38, prog: 24, vital: 60, morph: 3 });
  const r = semen(s);
  const { t, run, setRun } = useClock(60, 6);
  const count = clamp(Math.round(s.conc / 1.5), 0, 60);
  const prog = Math.min(s.prog, s.tot);
  return (
    <Frame id="semen-reader" title="Read the semen analysis" sub="Fifth centiles of men whose partners conceived within a year, WHO 2021." src={['en-semen', 'en-semen2', 'en-aua', 'en-who25']}>
      <Presets onPick={setS} items={[
        { l: 'Normal', v: { vol: 3.2, conc: 62, tot: 60, prog: 48, vital: 78, morph: 8 } }, { l: 'Low on three', v: { vol: 2.6, conc: 9, tot: 38, prog: 24, vital: 60, morph: 3 } },
        { l: 'No sperm, low volume', v: { vol: 0.8, conc: 0, tot: 0, prog: 0, vital: 0, morph: 0 } }, { l: 'Used testosterone', v: { vol: 3, conc: 0.5, tot: 30, prog: 18, vital: 55, morph: 2 } },
      ]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          {SEM.map((m) => <Slider key={m.k} label={`${m.l}${r.low[m.k] ? ': low' : ''}`} value={s[m.k]} min={0} max={m.max} step={m.step} unit={m.u} onChange={(v) => setS((o) => ({ ...o, [m.k]: v }))} hint={`Lower limit ${m.ref}${m.u}`} accent={r.low[m.k] ? BAD : GOOD} />)}
        </div>
        <div className="min-w-0 space-y-3">
          <svg viewBox="0 0 360 170" className="h-auto w-full" role="img" aria-label={`Counting chamber with ${count} sperm drawn`}>
            <title>{`Counting chamber: ${s.conc} million/mL, ${prog}% moving forward`}</title>
            <rect x={2} y={2} width={356} height={166} rx={10} fill="hsl(75 30% 50% / .1)" stroke="currentColor" strokeOpacity={0.3} />
            {[72, 144, 216, 288].map((v) => <line key={v} x1={v} x2={v} y1={2} y2={168} stroke="currentColor" strokeOpacity={0.12} />)}{[56, 112].map((v) => <line key={v} x1={2} x2={358} y1={v} y2={v} stroke="currentColor" strokeOpacity={0.12} />)}
            {Array.from({ length: count }, (_, i) => {
              const x0 = 14 + ((i * 83.7) % 332); const y0 = 14 + ((i * 47.3) % 142); const share = ((i * 37) % 100);
              const fwd = share < prog; const wig = !fwd && share < s.tot; const a = (i * 57) % 360; const rad = (a * Math.PI) / 180;
              const go = fwd ? ((t * 9 + i * 11) % 60) - 30 : 0; const x = clamp(x0 + go * Math.cos(rad), 8, 352); const y = clamp(y0 + go * Math.sin(rad), 8, 162);
              const w = fwd || wig ? 3 * Math.sin(t * 3 + i) : 0;
              return <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a})`}><path d={`M-3,0 Q-8,${(-w).toFixed(1)} -13,0 T-22,${w.toFixed(1)}`} fill="none" stroke={fwd ? GOOD : wig ? 'hsl(38 85% 45%)' : 'hsl(220 10% 55%)'} /><ellipse rx={3.4} ry={2.2} fill={fwd ? GOOD : wig ? 'hsl(38 85% 45%)' : 'hsl(220 10% 55%)'} /></g>;
            })}
            {count === 0 && <text x={180} y={90} textAnchor="middle" fontSize={13} fill="currentColor">{s.conc === 0 ? 'No sperm seen' : 'Very few sperm'}</text>}
          </svg>
          <div className="flex flex-wrap items-center gap-3 text-xs"><PlayBtn run={run} set={setRun} /><span>Green moves forward, amber twitches, gray is still.</span></div>
          <div className="grid grid-cols-2 gap-2"><Stat label="Total count (limit 39 M)" value={`${round(r.total, 1)} M`} tone={r.low.total ? BAD : GOOD} /><Stat label="Total moving forward" value={`${round(r.tpm, 1)} M`} /></div>
          <p className="text-xs text-muted-foreground">Total = {s.vol} mL × {s.conc} M/mL = {round(r.total, 1)} M. Moving forward = {round(r.total, 1)} × {prog}%.</p>
          <Verdict tone={r.azoo ? 'stop' : r.names.length ? 'warn' : 'ok'} title={r.names.length ? r.names.join(' + ') : 'All values in range'}><Steps list={r.next} /></Verdict>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── ivf-walk ───────────── */
function IvfWalk() {
  const [g, setG] = useState(0);
  const [reserve, setReserve] = useState(16);
  const [dose, setDose] = useState(50);
  const [pcosOn, setPcosOn] = useState(false);
  const [prior, setPrior] = useState(false);
  const [trigger, setTrigger] = useState<'hcg' | 'agonist'>('hcg');
  const [freeze, setFreeze] = useState(false);
  const { t, setT, run, setRun } = useClock(19, 1.5, 9);
  const base = { reserve, dose: dose / 100, pcos: pcosOn, prior, trigger, freeze };
  const s = stim(base, Math.min(t, 11));
  const f = funnel(s.eggs, g);
  const phase = t < 11 ? 0 : t < 13 ? 1 : t < 14 ? 2 : 3;
  const P = ['Stimulation', 'Trigger', 'Egg collection', freeze ? 'Laboratory, then the freezer' : 'Laboratory, then transfer'];
  const pts = Array.from({ length: 23 }, (_, i): [number, number] => [i / 2, stim(base, i / 2).e2]);
  const maxY = Math.max(2000, Math.ceil(s.peak / 1000) * 1000);
  const bars = [{ l: 'Eggs', v: f.eggs, n: '' }, { l: 'Mature', v: f.mature, n: '82%' }, { l: 'Fertilized', v: f.two, n: '72%' }, { l: 'Blastocyst', v: f.blast, n: `${100 - IVF_AGES[g].arrest}%` }, { l: 'Euploid', v: f.eup, n: `${IVF_AGES[g].eup}%` }];
  const shown = phase < 2 ? 0 : phase === 2 ? 2 : t < 15 ? 3 : t < 18 ? 4 : 5;
  return (
    <Frame id="ivf-walk" title="Walk through an IVF cycle" sub="Follicles grow, eggs are collected, most are lost on the way. Change her age and ovary, then choose the trigger." src={['en-ohss', 'en-kpi', 'en-arrest', 'en-euploid', 'en-sart', 'en-limits']}>
      <Presets onPick={(v) => { setG(v.g); setReserve(v.r); setPcosOn(v.p); setTrigger(v.t); setFreeze(v.f); }} items={[
        { l: '31, average ovary', v: { g: 0, r: 16, p: false, t: 'hcg' as const, f: false } }, { l: '30, PCOS, hCG trigger', v: { g: 0, r: 34, p: true, t: 'hcg' as const, f: false } }, { l: 'Same, made safe', v: { g: 0, r: 34, p: true, t: 'agonist' as const, f: true } }, { l: '42, low reserve', v: { g: 3, r: 6, p: false, t: 'hcg' as const, f: false } },
      ]} />
      <div className="mb-3 grid grid-cols-4 gap-1 text-center text-[11px] sm:text-xs">{P.map((l, i) => <button key={i} type="button" aria-pressed={phase === i} onClick={() => { setRun(false); setT([9, 12, 13.5, 18.5][i]); }} className={cn('rounded-lg px-1 py-1.5 font-medium', phase === i ? 'bg-primary text-primary-foreground' : 'bg-muted')}>{l}</button>)}</div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 190" className="h-auto w-full" role="img" aria-label={phase < 3 ? `Ovary with ${s.n} follicles of ${s.size} mm` : 'Embryos in the laboratory'}>
            <title>{phase < 3 ? `Ovary with ${s.n} follicles of ${s.size} mm` : 'Embryos in the laboratory'}</title>
            {phase < 3 ? (
              <g>
                <ellipse cx={180} cy={95} rx={70 + s.n * 1.5 + s.size} ry={50 + s.n * 0.5 + s.size * 0.7} fill="hsl(345 40% 70% / .35)" stroke="hsl(345 45% 45%)" />
                {Array.from({ length: s.n }, (_, i) => { const a = i * 2.4; const R = Math.sqrt((i + 0.5) / s.n); const rad = clamp(s.size * (s.n > 20 ? 0.6 : 0.8), 2, 16); return <circle key={i} cx={180 + Math.cos(a) * R * (56 + s.n * 1.5)} cy={95 + Math.sin(a) * R * (36 + s.n * 0.6)} r={phase === 2 ? rad * 0.5 : rad} fill={phase === 2 ? 'hsl(45 80% 60% / .5)' : 'hsl(195 70% 70% / .6)'} stroke="hsl(195 60% 40%)" />; })}
                {phase === 2 && <g><line x1={10} y1={180} x2={150} y2={110} stroke="currentColor" strokeWidth={3} /><text x={14} y={168} fontSize={10} fill="currentColor">needle through the vagina</text></g>}
                <text x={352} y={16} textAnchor="end" fontSize={10} fill="currentColor">{s.n} follicles, about {phase === 0 ? s.size : 19} mm</text>
              </g>
            ) : (
              <g>
                {Array.from({ length: Math.min(24, s.eggs) }, (_, i) => {
                  const x = 28 + (i % 8) * 43; const y = 34 + Math.floor(i / 8) * 56;
                  const st = i < Math.round(f.eup) ? 4 : i < Math.round(f.blast) ? 3 : i < Math.round(f.two) ? 2 : i < Math.round(f.mature) ? 1 : 0;
                  const dead = st < Math.min(4, shown - 1); const cells = t < 15 ? 2 : t < 17 ? 8 : 24;
                  return <g key={i} opacity={dead ? 0.28 : 1}><circle cx={x} cy={y} r={15} fill="hsl(45 60% 75% / .4)" stroke={st === 4 && shown === 5 ? GOOD : 'hsl(35 50% 45%)'} strokeWidth={st === 4 && shown === 5 ? 3 : 1.2} />{!dead && Array.from({ length: cells }, (_, c) => { const q = c * 2.4; const R = 10 * Math.sqrt((c + 0.5) / cells); return <circle key={c} cx={x + Math.cos(q) * R} cy={y + Math.sin(q) * R} r={cells === 2 ? 4 : cells === 8 ? 3 : 1.7} fill="hsl(35 60% 55%)" />; })}{dead && <path d={`M${x - 6},${y - 6} l12,12 m0,-12 l-12,12`} stroke={BAD} strokeWidth={2} />}</g>;
                })}
                <text x={352} y={184} textAnchor="end" fontSize={10} fill="currentColor">day {round(clamp(t - 13.5, 0, 6))} after collection{s.eggs > 24 ? ', first 24 shown' : ''}</text>
              </g>
            )}
          </svg>
          <Plot h={150} x={[0, 11]} y={[0, maxY]} xTicks={[0, 3, 6, 9, 11]} yTicks={[0, maxY / 2, maxY]} xLabel="Day of injections" yLabel="Estradiol, pg/mL" title="Modeled estradiol during stimulation">
            {(sx, sy) => <g>{maxY >= 3500 && <g><line x1={sx(0)} x2={sx(11)} y1={sy(3500)} y2={sy(3500)} stroke={BAD} strokeDasharray="4 3" /><text x={sx(0.2)} y={sy(3500) - 3} fontSize={9} fill={BAD}>OHSS risk over 3,500</text></g>}<rect x={sx(5)} y={14} width={sx(11) - sx(5)} height={5} fill="hsl(270 50% 55%)" /><text x={sx(5)} y={29} fontSize={9} fill="hsl(270 50% 55%)">antagonist blocks the LH surge</text><path d={pathOf(pts, sx, sy)} fill="none" stroke="hsl(335 65% 55%)" strokeWidth={2.4} /><circle cx={sx(Math.min(t, 11))} cy={sy(Math.min(maxY, s.e2))} r={4} fill="hsl(335 65% 55%)" /></g>}
          </Plot>
          <div className="flex items-center gap-3"><PlayBtn run={run} set={setRun} /><div className="flex-1"><Slider label="Day" value={round(t, 1)} min={0} max={19} step={0.5} onChange={(v) => { setRun(false); setT(v); }} /></div></div>
        </div>
        <div className="space-y-3">
          <div><div className="mb-1 text-sm font-medium">Age at egg collection</div><div className="flex flex-wrap gap-1.5">{IVF_AGES.map((a, i) => <button key={a.id} type="button" aria-pressed={g === i} onClick={() => setG(i)} className={cn('rounded-full border px-2.5 py-1 text-xs font-medium', g === i ? 'border-primary bg-primary text-primary-foreground' : 'hover:bg-muted')}>{a.l}</button>)}</div></div>
          <Slider label="Antral follicle count" value={reserve} min={2} max={45} onChange={setReserve} hint="Her reserve sets the number of eggs" />
          <Slider label="FSH dose, share of the usual maximum" value={dose} min={0} max={100} step={10} unit="%" onChange={setDose} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="PCOS" on={pcosOn} onChange={setPcosOn} /><Toggle label="OHSS in an earlier cycle" on={prior} onChange={setPrior} /></div>
          <Segmented label="Trigger" value={trigger} options={[{ v: 'hcg', l: 'hCG' }, { v: 'agonist', l: 'GnRH agonist' }]} onChange={setTrigger} />
          <Toggle label="Freeze all embryos" hint="Transfer in a later cycle" on={freeze} onChange={setFreeze} />
          <Verdict tone={s.level === 'high' ? 'stop' : s.level === 'less' ? 'warn' : 'ok'} title={s.level === 'low' ? 'Low risk of hyperstimulation' : s.level === 'high' ? 'High risk of hyperstimulation: change the plan' : s.level === 'less' ? 'Risk lowered, one step left' : 'At risk, and protected'}>
            {s.risk.length ? `Risk: ${s.risk.join(', ')}. ` : 'None of the listed risk factors. '}
            {s.level === 'high' ? 'Agonist trigger, freeze all, consider cabergoline.' : s.level === 'less' ? (trigger === 'agonist' ? 'A fresh transfer after an agonist needs strong luteal support, and a pregnancy brings its own hCG. Freezing removes both.' : 'hCG still acts for days. An agonist trigger is safer.') : s.level === 'cut' ? 'A short LH surge and no pregnancy hCG this month.' : ''}
          </Verdict>
        </div>
      </div>
      <div className="mt-4">
        <div className="mb-1 text-sm font-semibold">From eggs to a normal embryo (average)</div>
        <div className="grid grid-cols-5 gap-1.5 text-center text-[11px] sm:text-xs">
          {bars.map((b, i) => <div key={b.l} className="flex flex-col justify-end"><div className="font-bold tabular-nums">{b.v}</div><div className="mx-auto w-3/4 rounded-t" style={{ height: `${Math.max(3, (b.v / Math.max(1, f.eggs)) * 90)}px`, background: `hsl(${75 + i * 45} 55% 48%)` }} /><div className="border-t pt-1">{b.l}</div><div className="text-muted-foreground">{b.n ? `${b.n} go on` : 'collected'}</div></div>)}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3"><Stat label="At least one euploid embryo" value={`${f.atLeastOne}%`} /><Stat label={`US live birth per retrieval, ${IVF_AGES[g].l.toLowerCase()}`} value={`${IVF_AGES[g].lb}%`} /><Stat label="Embryos to transfer" value={g < 2 ? '1' : g === 2 ? '1, at most 2' : g === 3 ? '1, at most 3' : 'Individual'} /></div>
        <p className="mt-2 text-xs text-muted-foreground">Maturity and fertilization are midpoints of laboratory targets (75 to 90%, 65 to 80%). Arrest and euploid rates are measured by age. Follicle growth and estradiol are a model. One euploid embryo is the limit at every age.</p>
      </div>
    </Frame>
  );
}

/* ───────────── infertility-workup ───────────── */
function Workup() {
  const [regular, setRegular] = useState<'yes' | 'no'>('yes');
  const [tube, setTube] = useState<'todo' | 'open' | 'hydro' | 'block'>('todo');
  const [cav, setCav] = useState<'todo' | 'ok' | 'polyp' | 'septum'>('todo');
  const [sem, setSem] = useState<'todo' | 'ok' | 'low' | 'zero'>('todo');
  const [path, setPath] = useState<'couple' | 'female' | 'single'>('couple');
  const todo: string[] = []; const plan: string[] = [];
  if (regular === 'no') { todo.push('hCG, TSH, prolactin, FSH and estradiol: find out why she does not ovulate.'); plan.push('Fix ovulation: letrozole in PCOS, cabergoline for high prolactin, energy balance in hypothalamic amenorrhea.'); }
  if (path === 'couple') { if (sem === 'todo') todo.push('Semen analysis.'); if (sem === 'low') plan.push('Repeat the semen sample, examine him, test hormones. Insemination for mild, ICSI for severe problems.'); if (sem === 'zero') plan.push('Azoospermia: blockage or production failure? FSH, testosterone, genetics. Surgical sperm retrieval with ICSI, or donor sperm.'); }
  else plan.push('Donor sperm from a bank that tests and quarantines: insemination timed to ovulation, IVF if tubes or age require it.');
  if (tube === 'todo') todo.push('Hysterosalpingogram or contrast ultrasound.');
  if (tube === 'hydro') plan.push('Fluid-filled tube: remove or block it before IVF.'); if (tube === 'block') plan.push('Both tubes blocked: IVF.');
  if (cav === 'todo') todo.push('Vaginal ultrasound, with saline if the lining looks irregular.'); if (cav === 'polyp') plan.push('Polyp or submucous fibroid: hysteroscopic removal.'); if (cav === 'septum') plan.push('Septum without recurrent loss: WHO 2025 suggests leaving it.');
  const ready = !todo.length;
  const unexplained = ready && regular === 'yes' && tube === 'open' && cav === 'ok' && (path !== 'couple' || sem === 'ok');
  if (unexplained && path === 'couple') plan.push('Unexplained: expectant care, then clomiphene or letrozole with insemination, then IVF.');
  if (path === 'female') plan.push('Reciprocal IVF is possible: one partner gives the egg, the other carries.');
  const col = (v: string) => (v === 'todo' ? 'hsl(220 10% 60%)' : v === 'ok' || v === 'open' || v === 'yes' ? GOOD : v === 'septum' ? 'hsl(38 85% 45%)' : BAD);
  return (
    <Frame id="infertility-workup" title="Workup: four questions on one drawing" sub="Fill in what you know. What is missing and what to treat appear below." src={['en-eval', 'en-who25', 'en-aua', 'en-def']}>
      <div className="grid gap-4 lg:grid-cols-2">
        <svg viewBox="0 0 360 230" className="h-auto w-full" role="img" aria-label="Uterus, tubes, ovaries and sperm, colored by result">
          <title>Uterus, tubes, ovaries and sperm, colored by result</title>
          <path d="M130,70 Q180,52 230,70 Q226,130 200,165 L198,205 H162 L160,165 Q134,130 130,70 Z" fill="hsl(12 45% 62% / .5)" stroke="hsl(12 45% 40%)" strokeWidth={2} />
          <path d="M150,82 Q180,92 210,82 L184,150 H176 Z" fill={col(cav)} fillOpacity={0.55} stroke={col(cav)} />
          {cav === 'polyp' && <circle cx={172} cy={100} r={9} fill={BAD} />}{cav === 'septum' && <path d="M174,86 L186,86 L180,128 Z" fill="hsl(12 45% 50%)" />}
          {[-1, 1].map((d) => (
            <g key={d}>
              <path d={`M${180 + d * 48},74 C${180 + d * 80},44 ${180 + d * 120},50 ${180 + d * 134},86`} fill="none" stroke={col(tube)} strokeWidth={tube === 'hydro' ? 16 : 7} strokeLinecap="round" strokeOpacity={0.8} />
              {tube === 'block' && <path d={`M${180 + d * 80 - 7},46 l14,14 m0,-14 l-14,14`} stroke="currentColor" strokeWidth={2.5} />}
              <ellipse cx={180 + d * 118} cy={118} rx={27} ry={17} fill={col(regular)} fillOpacity={0.35} stroke={col(regular)} strokeWidth={2} />
              <circle cx={180 + d * 112} cy={116} r={regular === 'yes' && d === 1 ? 10 : 4} fill="hsl(195 70% 70% / .8)" stroke="hsl(195 60% 40%)" />
            </g>
          ))}
          {path === 'couple' && sem !== 'zero' && Array.from({ length: sem === 'low' ? 2 : 7 }, (_, i) => <g key={i} transform={`translate(${163 + (i % 4) * 11} ${186 + Math.floor(i / 4) * 12})`}><ellipse rx={2} ry={3} fill={col(sem)} /><path d="M0,3 q3,5 0,10" stroke={col(sem)} fill="none" /></g>)}
          <g fontSize={10} fill="currentColor" textAnchor="middle"><text x={62} y={152}>ovulation</text><text x={52} y={48}>tubes</text><text x={180} y={44}>cavity</text><text x={258} y={200}>{path === 'couple' ? 'sperm' : 'donor sperm'}</text></g>
        </svg>
        <div className="space-y-2.5">
          <Segmented label="Who is trying" value={path} options={[{ v: 'couple', l: 'Woman and man' }, { v: 'female', l: 'Two women' }, { v: 'single', l: 'Single' }]} onChange={setPath} />
          <Segmented label="Cycles 25 to 35 days" value={regular} options={[{ v: 'yes', l: 'Yes' }, { v: 'no', l: 'No' }]} onChange={setRegular} />
          {path === 'couple' && <Segmented label="Semen" value={sem} options={[{ v: 'todo', l: 'Not done' }, { v: 'ok', l: 'In range' }, { v: 'low', l: 'Low' }, { v: 'zero', l: 'No sperm' }]} onChange={setSem} />}
          <Segmented label="Tubes" value={tube} options={[{ v: 'todo', l: 'Not done' }, { v: 'open', l: 'Open' }, { v: 'hydro', l: 'Fluid' }, { v: 'block', l: 'Blocked' }]} onChange={setTube} />
          <Segmented label="Cavity" value={cav} options={[{ v: 'todo', l: 'Not done' }, { v: 'ok', l: 'Clear' }, { v: 'polyp', l: 'Polyp' }, { v: 'septum', l: 'Septum' }]} onChange={setCav} />
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Verdict tone={ready ? 'ok' : 'warn'} title={ready ? 'Workup complete' : `Still missing: ${todo.length}`}>{ready ? 'Add AMH or an antral follicle count when treatment is planned.' : <Steps list={todo} />}</Verdict>
        <Verdict tone="info" title={unexplained && path === 'couple' ? 'Unexplained infertility' : 'Plan'}>{plan.length ? <Steps list={plan} /> : 'Nothing abnormal so far. Finish the tests.'}</Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── amenorrhea-axis ───────────── */
const AM0: AmenIn = { primary: false, breasts: true, uterus: true, hcg: false, tsh: 2, prl: 12, fsh: 4, e2: 14, androgen: false, scraped: false, bleed: 'none' };
const PIECES: { id: Level[]; l: string; y: number }[] = [{ id: ['hypothalamus'], l: 'Hypothalamus', y: 26 }, { id: ['pituitary'], l: 'Pituitary', y: 82 }, { id: ['ovary', 'feedback'], l: 'Ovary', y: 146 }, { id: ['outflow', 'pregnancy'], l: 'Uterus', y: 216 }];
function AmenAxis() {
  const [s, setS] = useState<AmenIn>(AM0);
  const up = (p: Partial<AmenIn>) => setS((v) => ({ ...v, ...p }));
  const r = amen(s);
  const hot = (ids: Level[]) => ids.includes(r.level);
  const fill = (ids: Level[], c: string) => (hot(ids) ? BAD : c);
  const fshW = clamp(1 + s.fsh / 14, 1, 7); const e2W = clamp(1 + s.e2 / 30, 1, 7);
  const lining = !s.uterus ? 0 : clamp(4 + s.e2 / 9, 4, 18);
  return (
    <Frame id="amenorrhea-axis" title="Where is the axis broken?" sub="Enter her results. The failing level turns red, with the reason and the next step." src={['en-amen', 'en-fha', 'en-poi', 'en-prl']}>
      <Presets onPick={setS} items={[
        { l: 'Runner, 19', v: AM0 }, { l: 'Flushes at 34', v: { ...AM0, fsh: 62, e2: 10 } }, { l: 'Milk and headache', v: { ...AM0, prl: 140, fsh: 3, e2: 18 } }, { l: 'Hair, 4 periods a year', v: { ...AM0, fsh: 6, e2: 62, androgen: true } },
        { l: 'After a curettage', v: { ...AM0, fsh: 6, e2: 90, scraped: true, bleed: 'noEP' } }, { l: '16, never, no uterus', v: { ...AM0, primary: true, uterus: false, fsh: 5, e2: 80 } }, { l: 'Tired, TSH 30', v: { ...AM0, tsh: 30, prl: 44, fsh: 5, e2: 45 } },
      ]} />
      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <svg viewBox="0 0 320 268" className="mx-auto h-auto w-full max-w-md" role="img" aria-label={`Hormone axis: ${r.title}`}>
          <title>{`Hormone axis: ${r.title}`}</title>
          <path d="M112,12 Q160,-2 208,12 Q216,34 176,44 H144 Q104,34 112,12 Z" fill={fill(['hypothalamus'], 'hsl(270 40% 65% / .55)')} stroke="hsl(270 40% 40%)" />
          <path d="M156,44 h8 v22 h-8 z" fill="hsl(270 30% 55% / .6)" />
          <ellipse cx={160} cy={82} rx={26} ry={15} fill={fill(['pituitary'], 'hsl(210 55% 65% / .6)')} stroke="hsl(210 50% 40%)" />
          <path d="M262,66 q12,-10 12,10 q0,18 -12,12 q-12,6 -12,-12 q0,-20 12,-10" fill={fill(['thyroid'], 'hsl(20 50% 60% / .4)')} stroke="hsl(20 50% 40%)" /><text x={262} y={108} fontSize={9} textAnchor="middle" fill="currentColor">Thyroid</text>
          <line x1={160} x2={160} y1={97} y2={126} stroke="hsl(28 85% 50%)" strokeWidth={fshW} /><path d="M153,124 h14 l-7,9 z" fill="hsl(28 85% 50%)" />
          <text x={172} y={116} fontSize={10} fill="hsl(28 85% 42%)">FSH {s.fsh}</text>
          <ellipse cx={160} cy={150} rx={36} ry={18} fill={fill(['ovary', 'feedback'], 'hsl(345 45% 70% / .55)')} stroke="hsl(345 45% 42%)" />
          {(r.level === 'ovary' ? [] : r.level === 'feedback' ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2]).map((i) => <circle key={i} cx={160 + Math.cos(i * 0.785) * (r.level === 'feedback' ? 26 : 16)} cy={150 + Math.sin(i * 0.785) * (r.level === 'feedback' ? 11 : 7)} r={r.level === 'feedback' ? 3.4 : i === 0 && s.e2 > 40 ? 7 : 3} fill="hsl(195 70% 75%)" stroke="hsl(195 60% 40%)" />)}
          <path d="M122,150 C64,140 66,84 130,82" fill="none" stroke="hsl(335 65% 55%)" strokeWidth={e2W} strokeOpacity={0.75} /><text x={14} y={118} fontSize={10} fill="hsl(335 65% 48%)">Estradiol {s.e2}</text>
          <line x1={160} x2={160} y1={168} y2={184} stroke="hsl(335 65% 55%)" strokeWidth={e2W} strokeOpacity={0.75} />
          {s.uterus ? <g><path d="M124,190 Q160,178 196,190 Q194,226 174,244 V262 H146 V244 Q126,226 124,190 Z" fill={hot(['outflow']) ? 'hsl(350 60% 60% / .5)' : 'hsl(12 45% 62% / .5)'} stroke={hot(['outflow']) ? BAD : 'hsl(12 45% 40%)'} strokeWidth={hot(['outflow']) ? 3 : 1.5} /><path d={`M${160 - lining},198 Q160,204 ${160 + lining},198 L163,238 H157 Z`} fill={hot(['outflow']) ? 'hsl(220 10% 75%)' : 'hsl(345 60% 55%)'} />{r.level === 'pregnancy' && <circle cx={160} cy={210} r={9} fill="hsl(45 85% 60%)" stroke="hsl(35 70% 40%)" />}</g>
            : <path d="M124,190 Q160,178 196,190 Q194,226 174,244 V262 H146 V244 Q126,226 124,190 Z" fill="none" stroke={BAD} strokeDasharray="5 4" strokeWidth={2} />}
          {PIECES.map((p) => <text key={p.l} x={210} y={p.y + (p.y > 200 ? 0 : 4)} fontSize={11} fontWeight={hot(p.id) ? 700 : 400} fill={hot(p.id) ? BAD : 'currentColor'}>{p.l}{hot(p.id) && r.level !== 'pregnancy' ? ' ✕' : ''}</text>)}
        </svg>
        <div className="space-y-3">
          <Segmented label="Periods" value={s.primary ? 'p' : 's'} options={[{ v: 's', l: 'Had them, stopped' }, { v: 'p', l: 'Never came' }]} onChange={(v) => up({ primary: v === 'p' })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Pregnancy test positive" on={s.hcg} onChange={(v) => up({ hcg: v })} /><Toggle label="Breast development" on={s.breasts} onChange={(v) => up({ breasts: v })} />
            <Toggle label="Uterus on ultrasound" on={s.uterus} onChange={(v) => up({ uterus: v })} /><Toggle label="High testosterone or hirsutism" on={s.androgen} onChange={(v) => up({ androgen: v })} />
            <Toggle label="Earlier curettage or ablation" on={s.scraped} onChange={(v) => up({ scraped: v })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Slider label="TSH" value={s.tsh} min={0.5} max={60} step={0.5} unit=" mIU/L" onChange={(v) => up({ tsh: v })} /><Slider label="Prolactin" value={s.prl} min={2} max={400} unit=" ng/mL" onChange={(v) => up({ prl: v })} />
            <Slider label="FSH" value={s.fsh} min={0.5} max={100} step={0.5} unit=" IU/L" onChange={(v) => up({ fsh: v })} /><Slider label="Estradiol" value={s.e2} min={5} max={200} unit=" pg/mL" onChange={(v) => up({ e2: v })} />
          </div>
          <Segmented label="Withdrawal test" value={s.bleed} options={[{ v: 'none', l: 'Not done' }, { v: 'yes', l: 'Progestin: bled' }, { v: 'noP', l: 'Progestin: no bleed' }, { v: 'noEP', l: 'Estrogen + progestin: no bleed' }]} onChange={(v) => up({ bleed: v })} />
        </div>
      </div>
      <div className="mt-3"><Verdict tone={r.level === 'unclear' || r.level === 'pregnancy' ? 'info' : 'warn'} title={r.title}>
        <p>{r.why}</p><div className="mt-2"><Steps list={r.next} /></div>
        {s.prl > 20 && s.prl <= 40 && <p className="mt-2">Prolactin of {s.prl} is borderline: repeat it rested before it changes anything.</p>}
        {s.bleed === 'yes' && s.e2 < 30 && <p className="mt-2">She bled although estradiol is low: the lining saw some estrogen lately. Trust the pattern over one test.</p>}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── prolactin-lab ───────────── */
type PrlCtx = 'none' | 'drug' | 'thyroid' | 'preg';
function ProlactinLab() {
  const [lg, setLg] = useState(4.6);
  const [macro, setMacro] = useState(0);
  const [dil, setDil] = useState(false);
  const [mass, setMass] = useState(42);
  const [ctx, setCtx] = useState<PrlCtx>('none');
  const [sym, setSym] = useState(true);
  const truth = Math.round(10 ** lg);
  const r = prolactin(truth, macro, dil);
  const lines = Array.from({ length: 61 }, (_, i): [number, number] => { const x = 1 + (i * 4) / 60; return [x, clamp(Math.log10(Math.max(1, hookRead(10 ** x))), 0, 5)]; });
  let tone: 'ok' | 'warn' | 'stop' | 'info' = 'info'; let title = ''; let body = '';
  if (ctx === 'preg') { title = 'Pregnancy raises prolactin'; body = 'Expected, and it cannot be used to follow a tumor now. Follow symptoms, and visual fields if the tumor is large.'; }
  else if (r.read <= 20) { tone = mass >= 30 ? 'warn' : 'ok'; title = mass >= 30 ? 'Normal number, large mass: do not trust it' : 'Normal prolactin'; body = mass >= 30 ? 'Ask for a 1:100 dilution before anyone plans surgery.' : 'Under 20 ng/mL. Look elsewhere for the missing periods.'; }
  else if (r.hooked && mass >= 30) { tone = 'stop'; title = 'Hook effect: the reading is false'; body = `The machine reports ${r.read.toLocaleString('en-US')}, the blood holds ${truth.toLocaleString('en-US')} ng/mL. Turn on the dilution. It decides between surgery and tablets.`; }
  else if (macro >= 60 && !sym) { tone = 'ok'; title = 'Macroprolactin'; body = `Only ${r.recovery}% is left after PEG precipitation. The rest is bound to antibody and does nothing. No MRI, no cabergoline.`; }
  else if (ctx === 'thyroid') { tone = 'warn'; title = 'Treat the thyroid first'; body = 'High TRH drives prolactin. Levothyroxine, then repeat. An MRI now may show a swollen pituitary that shrinks with treatment.'; }
  else if (ctx === 'drug') { tone = 'warn'; title = r.xuln > 10 ? 'Too high for the drug alone' : 'Drug effect is likely'; body = r.xuln > 10 ? 'Above 10 times the upper limit on an antipsychotic is uncommon: suspect a prolactinoma and image.' : 'Antipsychotics and metoclopramide block dopamine. Prolactin falls within 48 to 96 hours of stopping. Agree any change with the prescriber. Image if it cannot be stopped.'; }
  else if (r.xuln < 5) { tone = 'info'; title = `${r.xuln} times the upper limit: repeat it`; body = 'Stress and the needle raise it. Repeat rested. Check drugs, TSH, kidney function and pregnancy before an MRI.'; }
  else if (mass >= 10 && r.xuln <= 6) { tone = 'warn'; title = 'Mass with a modest rise: stalk effect?'; body = 'Another tumor can press on the stalk and cut off dopamine. That raises prolactin up to about 6 times the limit. Cabergoline would lower the number and not the tumor.'; }
  else { tone = 'stop'; title = mass >= 40 && truth >= 1000 ? 'Giant prolactinoma' : mass >= 10 ? 'Macroprolactinoma' : 'Prolactinoma likely'; body = `${r.xuln.toLocaleString('en-US')} times the limit. Pituitary MRI${mass >= 10 ? ', visual fields and the other pituitary hormones' : ''}. Cabergoline shrinks it, so tablets come before surgery${mass >= 10 ? ' even with visual loss, under close watch' : '. With a small tumor and no wish for pregnancy, sex hormones alone are an option'}.`; }
  return (
    <Frame id="prolactin-lab" title="Prolactin lab: can you trust the number?" sub="Set what is really in the blood. See what the machine prints." src={['en-prl', 'en-amen']}>
      <Presets onPick={(v) => { setLg(v.l); setMacro(v.m); setMass(v.s); setCtx(v.c); setSym(v.y); setDil(false); }} items={[
        { l: 'Giant mass, modest number', v: { l: 4.6, m: 0, s: 42, c: 'none' as PrlCtx, y: true } }, { l: 'High, no symptoms', v: { l: 2.1, m: 85, s: 0, c: 'none' as PrlCtx, y: false } }, { l: 'On risperidone', v: { l: 1.95, m: 0, s: 0, c: 'drug' as PrlCtx, y: true } }, { l: 'Small tumor', v: { l: 2.3, m: 0, s: 6, c: 'none' as PrlCtx, y: true } }, { l: 'Stalk effect', v: { l: 2.02, m: 0, s: 24, c: 'none' as PrlCtx, y: true } },
      ]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Slider label={`Prolactin in the blood: ${truth.toLocaleString('en-US')} ng/mL (log scale)`} value={lg} min={1} max={5} step={0.05} onChange={setLg} />
          <Slider label="Share bound to antibody" value={macro} min={0} max={95} step={5} unit="%" onChange={setMacro} />
          <Slider label="Mass on MRI" value={mass} min={0} max={60} unit=" mm" onChange={setMass} hint="10 mm or more is a macroadenoma" />
          <Segmented label="Context" value={ctx} options={[{ v: 'none', l: 'None' }, { v: 'drug', l: 'Antipsychotic' }, { v: 'thyroid', l: 'TSH high' }, { v: 'preg', l: 'Pregnant' }]} onChange={setCtx} />
          <div className="grid gap-2 sm:grid-cols-2"><Toggle label="Dilute 1:100" on={dil} onChange={setDil} /><Toggle label="No periods or milk" on={sym} onChange={setSym} /></div>
        </div>
        <div className="min-w-0 space-y-2">
          <Plot h={210} x={[1, 5]} y={[0, 5]} xTicks={[1, 2, 3, 4, 5]} yTicks={[0, 1, 2, 3, 4, 5]} xLabel="Real prolactin, powers of ten (ng/mL)" yLabel="What the machine reads" title="Assay reading against real prolactin, with the hook">
            {(sx, sy) => <g>
              <line x1={sx(1)} y1={sy(1)} x2={sx(5)} y2={sy(5)} stroke="currentColor" strokeDasharray="4 3" strokeOpacity={0.4} /><text x={sx(3.5)} y={sy(4.1)} fontSize={9} textAnchor="end" fill="currentColor">true value</text>
              <path d={pathOf(lines, sx, sy)} fill="none" stroke="hsl(210 70% 50%)" strokeWidth={2.4} /><text x={sx(4.5)} y={sy(2.2)} fontSize={9} textAnchor="middle" fill="hsl(210 70% 50%)">the hook</text>
              <circle cx={sx(lg)} cy={sy(clamp(Math.log10(Math.max(1, r.read)), 0, 5))} r={6} fill={r.hooked ? BAD : GOOD} />
            </g>}
          </Plot>
          <svg viewBox="0 0 360 74" className="h-auto w-full" role="img" aria-label="Capture and signal antibodies with prolactin">
            <title>{r.hooked ? 'Too much prolactin: capture and signal antibodies are filled separately, no sandwich' : 'Sandwich: one prolactin between two antibodies gives a signal'}</title>
            <line x1={4} x2={356} y1={66} y2={66} stroke="currentColor" strokeWidth={2} />
            {Array.from({ length: 9 }, (_, i) => { const x = 24 + i * 39; return <g key={i}><path d={`M${x},66 v-10 m0,0 l-6,-8 m6,8 l6,-8`} stroke="hsl(210 60% 50%)" strokeWidth={2.5} fill="none" /><circle cx={x} cy={43} r={5} fill="hsl(45 85% 55%)" />{r.hooked ? <g><circle cx={x + 17} cy={22} r={5} fill="hsl(45 85% 55%)" /><circle cx={x - 12} cy={14} r={5} fill="hsl(45 85% 55%)" /></g> : <g><path d={`M${x},22 v8 m0,0 l-6,7 m6,-7 l6,7`} stroke={GOOD} strokeWidth={2.5} fill="none" /><circle cx={x} cy={18} r={4} fill={GOOD} /></g>}</g>; })}
          </svg>
          <p className="text-xs text-muted-foreground">{r.hooked ? 'So much prolactin that both antibodies fill up separately. No sandwich, little signal.' : 'Each prolactin sits between two antibodies. More sandwiches, more signal.'} Model curve; each assay hooks at its own level.</p>
          <div className="grid grid-cols-3 gap-2"><Stat label="Printed, ng/mL" value={r.read.toLocaleString('en-US')} tone={r.hooked ? BAD : undefined} /><Stat label="Times limit of 20" value={r.xuln.toLocaleString('en-US')} /><Stat label="After PEG" value={`${r.recovery}%`} /></div>
        </div>
      </div>
      <div className="mt-3"><Verdict tone={tone} title={title}>{body}</Verdict></div>
    </Frame>
  );
}

/* ───────────── poi-check ───────────── */
function PoiCheck() {
  const [age, setAge] = useState(33);
  const [months, setMonths] = useState(7);
  const [fsh, setFsh] = useState(58);
  const [iatro, setIatro] = useState(false);
  const [uterus, setUterus] = useState(true);
  const [hcg, setHcg] = useState(false);
  const r = poi({ age, months, fsh, iatro, uterus, hcg });
  const yrs = Math.max(0, 51 - age);
  const bone = (a: number, treat: boolean) => { const peak = 100 - Math.max(0, 25 - a) * 1.2; if (a < age) return peak; const lossFast = Math.min(8, a - age) * 1.6 + Math.max(0, a - age - 8) * 0.6; const late = Math.min(8, Math.max(0, a - 51)) * 1.6 + Math.max(0, a - 59) * 0.6; return clamp(100 - Math.max(0, 25 - age) * 1.2 - (treat ? late : lossFast), 40, 100); };
  const xs = Array.from({ length: 56 }, (_, i) => 15 + i);
  const tests = iatro ? ['Bone density now.', 'Thyroid test if the neck was irradiated.', 'No genetic tests: the cause is known.'] : ['Karyotype.', 'FMR1 premutation, a specific test and not part of a gene panel.', '21-hydroxylase antibodies: they warn of adrenal failure.', 'TSH now and every 5 years.', 'Bone density now.'];
  return (
    <Frame id="poi-check" title="Is this ovarian insufficiency, and what does she need?" sub="The 2024 criteria, the tests for a cause, and what estrogen does to her bones." src={['en-poi', 'en-amen']}>
      <Presets onPick={(v) => { setAge(v.a); setMonths(v.m); setFsh(v.f); setIatro(v.i); setHcg(false); }} items={[
        { l: '33, FSH 58', v: { a: 33, m: 7, f: 58, i: false } }, { l: '17, never started', v: { a: 17, m: 24, f: 82, i: false } }, { l: '29, after chemotherapy', v: { a: 29, m: 9, f: 44, i: true } }, { l: '42, FSH 40', v: { a: 42, m: 6, f: 40, i: false } }, { l: '36, one late period', v: { a: 36, m: 2, f: 13, i: false } },
      ]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <Slider label="Age" value={age} min={15} max={50} unit=" y" onChange={setAge} /><Slider label="Months of absent or irregular periods" value={months} min={0} max={36} unit=" mo" onChange={setMonths} /><Slider label="FSH" value={fsh} min={2} max={120} unit=" IU/L" onChange={setFsh} />
          <div className="grid gap-2 sm:grid-cols-3"><Toggle label="After chemo, radiation or surgery" on={iatro} onChange={setIatro} /><Toggle label="Has a uterus" on={uterus} onChange={setUterus} /><Toggle label="hCG positive" on={hcg} onChange={setHcg} /></div>
          <ul className="space-y-1 text-sm">{r.crit.map((c) => <li key={c.l} className="flex items-center gap-2"><span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: c.ok ? GOOD : BAD }}>{c.ok ? '✓' : '✕'}</span>{c.l}</li>)}</ul>
          <Verdict tone={r.met ? 'stop' : r.early ? 'warn' : 'info'} title={r.met ? 'Premature ovarian insufficiency' : r.early ? 'Early menopause (40 to 44)' : hcg ? 'Pregnant: stop here' : 'Criteria not met'}>
            {r.met ? 'One FSH is enough. Repeat in 4 to 6 weeks only if something does not fit.' : r.early ? 'Not insufficiency by age, and the advice on estrogen is the same: replace it to at least the usual age of menopause.' : hcg ? 'FSH means nothing now.' : months < 4 ? 'Under 4 months. Check hCG, TSH and prolactin, and look again.' : fsh <= 25 ? 'FSH is not over 25. Go back to the axis: brain, pituitary, androgens or lining.' : 'At this age this is the normal transition.'}
          </Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <Plot h={210} x={[15, 70]} y={[55, 105]} xTicks={[20, 30, 40, 51, 60, 70]} yTicks={[60, 80, 100]} xLabel="Age" yLabel="Bone, % of peak" title="Bone with and without estrogen replacement">
            {(sx, sy) => <g>
              {(r.met || r.early) && <path d={pathOf(xs.map((a) => [a, bone(a, false)]), sx, sy)} fill="none" stroke={BAD} strokeWidth={2.4} strokeDasharray="6 3" />}
              <path d={pathOf(xs.map((a) => [a, bone(a, true)]), sx, sy)} fill="none" stroke={GOOD} strokeWidth={2.4} />
              <line x1={sx(51)} x2={sx(51)} y1={14} y2={174} stroke="currentColor" strokeDasharray="3 3" strokeOpacity={0.5} />
              <text x={sx(16)} y={sy(62)} fontSize={9} fill={GOOD}>{r.met || r.early ? 'estrogen to 51' : 'usual course'}</text>{(r.met || r.early) && <text x={sx(16)} y={sy(58)} fontSize={9} fill={BAD}>no estrogen (dashed)</text>}
            </g>}
          </Plot>
          <p className="text-xs text-muted-foreground">Model curve: the direction is established, the exact percentages are not patient data.</p>
          {(r.met || r.early) && <>
            <Item title={`Hormones: ${yrs} year${yrs === 1 ? "" : "s"} to go`}>{r.met ? 'Estradiol 2 mg a day or more by mouth, or a patch of 100 mcg.' : 'Estradiol by patch or mouth, dose by symptoms and bone.'} {uterus ? 'Add a progestogen, more of it with higher estrogen: 200 mg progesterone 12 nights a month, or a daily regimen.' : 'No uterus, no progestogen.'}{age < 18 ? ' If puberty is not complete, start low and rise slowly with a specialist (puberty).' : ''}</Item>
            <Item title="Tests for the cause and the damage"><Steps list={tests} /></Item>
            <Item title="Say this too">Her ovary may work now and then: contraception if she does not want a pregnancy. For a pregnancy, egg donation is the established way. Offer support, because this is a loss.</Item>
          </>}
        </div>
      </div>
    </Frame>
  );
}


export const TOOLS_EN: Record<string, () => ReactElement> = {
  'ht-risk': () => <HtRisk />,
  'flush-lab': () => <FlushLab />,
  'straw-stage': () => <StrawStage />,
  'meno-options': () => <MenoOptions />,
  'fertility-odds': () => <FertilityOdds />,
  'semen-reader': () => <SemenReader />,
  'ivf-walk': () => <IvfWalk />,
  'infertility-workup': () => <Workup />,
  'amenorrhea-axis': () => <AmenAxis />,
  'prolactin-lab': () => <ProlactinLab />,
  'poi-check': () => <PoiCheck />,
};
