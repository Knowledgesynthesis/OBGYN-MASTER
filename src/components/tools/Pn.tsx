/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CARRIER_CONDS, CF_TESTS, CURVES, IMAGING, LABS, SCHEDULE, STAGES, TERATOGENS, TRANSFER_DRUGS,
  addDays, bmiOf, carrierRisk, clamp, crlToDays, crlToDaysIg, curvePoints, dateEngine, doseRead, drugSwap,
  exposureClock, fetalFraction, gaLabel, gainTarget, iconArray, labRange, npvOf, ntRead, ppvOf, priorRisk,
  readLab, screenOptions, stageAt, transfer, vaccinePlan, visitPlan,
  type Lab, type TransferIn,
} from '@/lib/clinical/pn';

const PINK = 'hsl(330 65% 50%)';
const TEAL = 'hsl(175 60% 38%)';
const AMBER = 'hsl(38 85% 48%)';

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
    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span><span className="min-w-0">{children}</span>
    </div>
  );
}
function Chips<T extends string>({ items, value, onChange, label }: { items: { v: T; l: string }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map((o) => (
        <button key={o.v} type="button" role="radio" aria-checked={value === o.v} onClick={() => onChange(o.v)}
          className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', value === o.v ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-muted')}>
          {o.l}
        </button>
      ))}
    </div>
  );
}

/* ───────────── 1. preg-labs ───────────── */

/** Two ranges on one axis: the non-pregnant reference and the pregnancy reference, with the value marked. */
function RangeBar({ lab, week, value }: { lab: Lab; week: number; value: number }) {
  const pr = labRange(lab, week);
  const lo = Math.min(lab.np[0], pr[0], value);
  const hi = Math.max(lab.np[1], pr[1], value);
  const pad = (hi - lo) * 0.12 || 1;
  const x0 = lo - pad, x1 = hi + pad;
  const sx = (v: number) => 20 + ((v - x0) / (x1 - x0)) * 300;
  const fmt = (v: number) => String(Number(v.toFixed(Math.abs(v) >= 100 ? 0 : 2)));
  return (
    <svg viewBox="0 0 340 118" className="h-auto w-full" role="img" aria-label={`${lab.name}: non-pregnant ${fmt(lab.np[0])} to ${fmt(lab.np[1])}, pregnancy ${fmt(pr[0])} to ${fmt(pr[1])}, value ${fmt(value)} ${lab.unit}`}>
      <title>{`${lab.name} reference ranges with the entered value`}</title>
      <g fontSize={9} className="text-muted-foreground" fill="currentColor">
        <text x={20} y={16}>Not pregnant</text>
        <rect x={sx(lab.np[0])} y={20} width={Math.max(2, sx(lab.np[1]) - sx(lab.np[0]))} height={14} rx={4} fill="currentColor" fillOpacity={0.25} />
        <text x={sx(lab.np[0])} y={45} textAnchor="middle">{fmt(lab.np[0])}</text>
        <text x={sx(lab.np[1])} y={45} textAnchor="middle">{fmt(lab.np[1])}</text>
        <text x={20} y={66}>{`Pregnancy, trimester ${week < 14 ? 1 : week < 28 ? 2 : 3}`}</text>
        <rect x={sx(pr[0])} y={70} width={Math.max(2, sx(pr[1]) - sx(pr[0]))} height={14} rx={4} fill={PINK} fillOpacity={0.5} />
        <text x={sx(pr[0])} y={95} textAnchor="middle">{fmt(pr[0])}</text>
        <text x={sx(pr[1])} y={95} textAnchor="middle">{fmt(pr[1])}</text>
      </g>
      <line x1={sx(value)} x2={sx(value)} y1={14} y2={100} stroke={TEAL} strokeWidth={2.5} />
      <circle cx={sx(value)} cy={14} r={4} fill={TEAL} />
      <text x={sx(value)} y={112} textAnchor="middle" fontSize={10} fontWeight={700} fill={TEAL}>{fmt(value)}</text>
    </svg>
  );
}

const LAB_PRESETS = [
  { l: 'Creatinine 1.0 at 30 weeks', v: { id: 'cr', week: 30, value: 1.0 } },
  { l: 'pCO2 40 at 34 weeks', v: { id: 'pco2', week: 34, value: 40 } },
  { l: 'Platelets 120 at 38 weeks', v: { id: 'plt', week: 38, value: 120 } },
  { l: 'White cells 14 at 36 weeks', v: { id: 'wbc', week: 36, value: 14 } },
  { l: 'ALT 45 at 32 weeks', v: { id: 'alt', week: 32, value: 45 } },
];

function PregLabs() {
  const [s, setS] = useState(LAB_PRESETS[0].v);
  const lab = LABS.find((l) => l.id === s.id) ?? LABS[0];
  const pr = labRange(lab, s.week);
  const read = readLab(lab, s.week, s.value);
  const span = Math.max(lab.np[1], pr[1]) * 1.6;
  const step = span > 400 ? 1 : span > 40 ? 0.5 : 0.01;
  const tone = read.verdict === 'normal' ? 'ok' : read.verdict === 'normal-for-pregnancy' ? 'info' : read.verdict === 'missed' ? 'stop' : 'warn';
  const title = read.verdict === 'normal' ? 'Normal either way'
    : read.verdict === 'normal-for-pregnancy' ? 'Abnormal on the lab report, normal in pregnancy'
      : read.verdict === 'missed' ? 'Reads normal on the report and is abnormal in pregnancy'
        : 'Abnormal in pregnancy and outside the non-pregnant range too';
  return (
    <Frame id="preg-labs" title="Is this result normal for pregnancy?" sub="Pick a test, a gestation and a value: the pregnancy range sits beside the non-pregnant one" src={['pn-markanovic', 'pn-somapillay']}>
      <Presets items={LAB_PRESETS} onPick={(v) => setS(v)} />
      <div className="mb-3">
        <Chips label="Test" value={s.id} items={LABS.map((l) => ({ v: l.id, l: l.name }))} onChange={(v) => {
          const nl = LABS.find((l) => l.id === v) ?? LABS[0];
          const mid = (labRange(nl, s.week)[0] + labRange(nl, s.week)[1]) / 2;
          setS({ ...s, id: v, value: Math.round(mid * 100) / 100 });
        }} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Gestational age" value={s.week} min={4} max={41} unit=" weeks" accent={PINK} onChange={(week) => setS({ ...s, week })} />
        <Slider label={`${lab.name} (${lab.unit})`} value={s.value} min={0} max={Math.round(span * 100) / 100} step={step} accent={TEAL} onChange={(value) => setS({ ...s, value })} />
      </div>
      <div className="mt-3 rounded-xl bg-muted/50 p-2">
        <RangeBar lab={lab} week={s.week} value={s.value} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Pregnancy range" value={`${pr[0]} to ${pr[1]}`} />
        <Stat label="Not pregnant" value={`${lab.np[0]} to ${lab.np[1]}`} />
        <Stat label="Midpoint shift" value={`${read.shift > 0 ? '+' : ''}${read.shift}%`} tone={read.shift > 0 ? AMBER : TEAL} />
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={tone} title={title}>
          <p>{lab.why}</p>
          {lab.si && <p className="mt-1">SI units: {lab.si}.</p>}
        </Verdict>
        {lab.trap && <div className="rounded-xl border border-dashed p-3 text-sm"><span className="font-semibold">The trap. </span>{lab.trap}</div>}
      </div>
    </Frame>
  );
}

/* ───────────── 2. body-curves ───────────── */

function BodyCurves() {
  const [on, setOn] = useState<string[]>(['plasma', 'co', 'svr']);
  const [week, setWeek] = useState(28);
  const shown = CURVES.filter((c) => on.includes(c.id));
  const toggle = (id: string) => setOn((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <Frame id="body-curves" title="What changes, by how much, and when" sub="Percent change from the non-pregnant value across the pregnancy" src={['pn-somapillay']}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {CURVES.map((c) => (
          <button key={c.id} type="button" aria-pressed={on.includes(c.id)} onClick={() => toggle(c.id)}
            className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', on.includes(c.id) ? 'text-white' : 'hover:bg-muted')}
            style={on.includes(c.id) ? { background: `hsl(${c.hue} 70% 45%)`, borderColor: `hsl(${c.hue} 70% 45%)` } : undefined}>
            {c.name}
          </button>
        ))}
      </div>
      <Plot w={360} h={250} x={[4, 40]} y={[-40, 60]} xLabel="weeks" yLabel="% change" xTicks={[8, 16, 24, 32, 40]} yTicks={[-40, -20, 0, 20, 40, 60]} title="Maternal physiology against gestational age">
        {(sx, sy) => (
          <g>
            <line x1={sx(4)} x2={sx(40)} y1={sy(0)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.5} strokeDasharray="3 3" />
            {shown.map((c) => (
              <path key={c.id} d={pathOf(curvePoints(c), sx, sy)} fill="none" stroke={`hsl(${c.hue} 70% 45%)`} strokeWidth={2.2} />
            ))}
            <line x1={sx(week)} x2={sx(week)} y1={sy(-40)} y2={sy(60)} stroke={PINK} strokeWidth={1.5} />
            {shown.map((c) => (
              <circle key={`d${c.id}`} cx={sx(week)} cy={sy(clamp(c.at(week), -40, 60))} r={4} fill={`hsl(${c.hue} 70% 45%)`} stroke="white" strokeWidth={1} />
            ))}
          </g>
        )}
      </Plot>
      <Slider label="Week marker" value={week} min={4} max={40} unit=" weeks" accent={PINK} onChange={setWeek} />
      <div className="mt-3 space-y-2" aria-live="polite">
        {shown.length === 0 && <p className="text-sm text-muted-foreground">Turn on a curve to see its value and the reason behind it.</p>}
        {shown.map((c) => (
          <div key={c.id} className="rounded-xl border p-3 text-sm" style={{ borderColor: `hsl(${c.hue} 70% 45% / .5)` }}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">{c.name}</span>
              <span className="tabular-nums font-bold" style={{ color: `hsl(${c.hue} 70% 40%)` }}>{c.at(week) > 0 ? '+' : ''}{c.at(week)}% at {week} weeks</span>
            </div>
            <div className="text-xs text-muted-foreground">Peak: {c.peak}</div>
            <p className="mt-1">{c.why}</p>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/* ───────────── 3. placenta-transfer ───────────── */

function Villus({ score }: { score: number }) {
  const n = Math.max(0, Math.min(6, Math.round(score / 16)));
  return (
    <svg viewBox="0 0 340 210" className="h-auto w-full" role="img" aria-label={`Chorionic villus in section: ${n} of 6 arrows cross to the fetal capillary`}>
      <title>{`Terminal villus bathed in maternal blood, with transfer shown as arrows across the syncytiotrophoblast`}</title>
      <rect x={0} y={0} width={340} height={210} rx={10} fill="hsl(350 60% 50% / .10)" />
      <text x={10} y={16} fontSize={10} className="text-muted-foreground" fill="currentColor">Intervillous space (maternal blood)</text>
      {[30, 90, 150, 210, 270].map((x, i) => (
        <circle key={x} cx={x + (i % 2) * 14} cy={i % 2 ? 180 : 40} r={5} fill="hsl(350 70% 45%)" fillOpacity={0.5} />
      ))}
      <g>
        <path d="M60 196 C60 150 86 130 96 96 C104 68 126 56 150 58 C178 60 196 80 196 104 C196 134 172 150 168 196 Z" fill="hsl(24 45% 80%)" stroke="currentColor" strokeOpacity={0.4} />
        <path d="M78 196 C80 152 104 132 112 102 C120 76 136 70 150 72 C170 74 182 88 182 106 C182 134 156 152 152 196 Z" fill="hsl(200 50% 85%)" stroke="currentColor" strokeOpacity={0.25} />
        <path d="M96 196 C98 156 118 136 126 108 C132 88 142 84 150 86 C162 88 168 96 168 108 C168 132 142 154 138 196" fill="none" stroke="hsl(215 70% 50%)" strokeWidth={9} strokeLinecap="round" />
        <text x={196} y={120} fontSize={10} className="text-muted-foreground" fill="currentColor">syncytio-</text>
        <text x={196} y={132} fontSize={10} className="text-muted-foreground" fill="currentColor">trophoblast</text>
        <text x={196} y={154} fontSize={10} fill="hsl(215 70% 45%)">fetal capillary</text>
      </g>
      {Array.from({ length: n }).map((_, i) => (
        <g key={i}>
          <path d={`M${40 + i * 2} ${70 + i * 20} L${96 + i * 2} ${80 + i * 18}`} stroke={TEAL} strokeWidth={2} markerEnd="" />
          <circle cx={96 + i * 2} cy={80 + i * 18} r={3.2} fill={TEAL} />
        </g>
      ))}
      {n === 0 && <text x={30} y={110} fontSize={11} fill="hsl(350 70% 40%)">stays on the maternal side</text>}
    </svg>
  );
}

function PlacentaTransfer() {
  const [s, setS] = useState<TransferIn>(TRANSFER_DRUGS[0].v);
  const [note, setNote] = useState(TRANSFER_DRUGS[0].note);
  const out = transfer(s);
  return (
    <Frame id="placenta-transfer" title="Will it cross the placenta?" sub="Four properties decide passive diffusion; efflux pumps subtract" src={['pn-transfer', 'pn-igg']}>
      <Presets items={TRANSFER_DRUGS.map((d) => ({ l: d.l.split(' and ')[0], v: d }))} onPick={(d) => { setS(d.v); setNote(d.note); }} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Molecular weight" value={s.mw} min={100} max={20000} step={50} unit=" Da" accent={PINK} onChange={(mw) => setS({ ...s, mw })} hint="Under 500 Da crosses freely; over 1,000 Da barely diffuses" />
        <Slider label="Lipid solubility" value={s.lipophilic} min={0} max={100} unit="%" accent={TEAL} onChange={(lipophilic) => setS({ ...s, lipophilic })} />
        <Slider label="Ionized at pH 7.4" value={s.ionized} min={0} max={100} unit="%" accent={AMBER} onChange={(ionized) => setS({ ...s, ionized })} />
        <Slider label="Protein bound" value={s.bound} min={0} max={100} unit="%" accent={AMBER} onChange={(bound) => setS({ ...s, bound })} />
      </div>
      <div className="mt-3"><Toggle label="P-glycoprotein or BCRP substrate" hint="The trophoblast pumps it back toward the mother" on={s.pgp} onChange={(pgp) => setS({ ...s, pgp })} /></div>
      <div className="mt-3 rounded-xl bg-muted/40 p-2"><Villus score={out.score} /></div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Stat label="Transfer index" value={`${out.score}/100`} tone={out.band === 'free' ? 'hsl(350 70% 45%)' : out.band === 'partial' ? AMBER : TEAL} />
        <Stat label="Expected transfer" value={out.band === 'free' ? 'Free' : out.band === 'partial' ? 'Partial' : 'Minimal'} />
      </div>
      <Verdict tone={out.band === 'free' ? 'warn' : out.band === 'partial' ? 'info' : 'ok'} title={out.band === 'free' ? 'Reaches the fetus in therapeutic amounts' : out.band === 'partial' ? 'Crosses in part' : 'Stays essentially maternal'}>
        <ul className="list-disc space-y-0.5 pl-5">{out.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
      </Verdict>
      <div className="mt-2 rounded-xl border border-dashed p-3 text-sm">{note}</div>
      <p className="mt-2 text-xs text-muted-foreground">The index is a teaching weighting of the four classic properties, not a measured fetal-to-maternal ratio. Two routes break the size rule in opposite directions: FcRn carries 150,000 Da IgG across from about 13 weeks, and efflux pumps keep out small molecules that should have crossed.</p>
    </Frame>
  );
}

/* ───────────── 4. edd-engine ───────────── */

const iso = (d: Date) => d.toISOString().slice(0, 10);
const parse = (s: string) => {
  const t = Date.parse(`${s}T00:00:00Z`);
  return Number.isFinite(t) ? new Date(t) : null;
};
function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      <input type="date" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
        className="mt-1 w-full rounded-xl border bg-background px-2 py-1.5 text-sm" />
    </label>
  );
}

function EddEngine() {
  const today = useMemo(() => new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00Z'), []);
  const [mode, setMode] = useState<'lmp' | 'ivf'>('lmp');
  const [lmp, setLmp] = useState(iso(addDays(today, -84)));
  const [cycle, setCycle] = useState(28);
  const [scan, setScan] = useState(iso(addDays(today, -14)));
  const [crl, setCrl] = useState(62);
  const [useScan, setUseScan] = useState(true);
  const [ivf, setIvf] = useState(iso(addDays(today, -70)));
  const [embryoDay, setEmbryoDay] = useState(5);

  const out = dateEngine({
    lmp: mode === 'lmp' ? parse(lmp) : null, cycle, scan: useScan ? parse(scan) : null,
    crl: useScan ? crl : null, biometryWeeks: null,
    ivf: mode === 'ivf' ? parse(ivf) : null, embryoDay, today,
  });
  const fmt = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : '-');
  const ga = out.gaToday;
  const ahead = SCHEDULE.filter((m) => ga !== null && m.day >= ga).slice(0, 4);

  return (
    <Frame id="edd-engine" title="Dating engine: which date wins, and why" sub="Last period, cycle length, a scan measurement or an embryo transfer" src={['pn-acog700', 'pn-robinson', 'pn-ig21']}>
      <Segmented label="How was this pregnancy conceived?" value={mode} onChange={setMode} options={[{ v: 'lmp', l: 'Spontaneous' }, { v: 'ivf', l: 'IVF or frozen transfer' }]} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {mode === 'lmp' ? (
          <>
            <DateField label="First day of the last period" value={lmp} onChange={setLmp} />
            <Slider label="Usual cycle length" value={cycle} min={21} max={45} unit=" days" accent={PINK} onChange={setCycle} hint="Naegele assumes 28 days; each extra day moves the due date a day later" />
          </>
        ) : (
          <>
            <DateField label="Date of embryo transfer" value={ivf} onChange={setIvf} />
            <Slider label="Embryo age at transfer" value={embryoDay} min={0} max={6} unit=" days" accent={PINK} onChange={setEmbryoDay} hint="Day 5 blastocyst: due date is transfer + 261 days (conception + 266)" />
          </>
        )}
      </div>
      <div className="mt-3"><Toggle label="An ultrasound was done" on={useScan} onChange={setUseScan} /></div>
      {useScan && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <DateField label="Date of the scan" value={scan} onChange={setScan} />
          <Slider label="Crown-rump length" value={crl} min={5} max={84} unit=" mm" accent={TEAL} onChange={setCrl} hint="Valid to 84 mm (about 13+6); after that use head circumference and other biometry" />
        </div>
      )}

      <div className="mt-4 rounded-xl border p-3">
        <Row k="By last period">{fmt(out.eddLmp)}{out.eddLmp && cycle !== 28 ? ` (${cycle > 28 ? '+' : ''}${cycle - 28} days for cycle length)` : ''}</Row>
        <Row k="By ultrasound">{fmt(out.eddScan)}{out.gaAtScan !== null ? ` - the scan read ${gaLabel(out.gaAtScan)} that day (Robinson ${crlToDays(crl).toFixed(1)} days, INTERGROWTH ${crlToDaysIg(crl).toFixed(1)})` : ''}</Row>
        <Row k="By IVF">{fmt(out.eddIvf)}</Row>
        <Row k="Discrepancy">{out.diff === null ? '-' : `${out.diff} days${out.limit ? `, limit ${out.limit.days} days at ${out.limit.window}` : ''}`}</Row>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Due date used" value={fmt(out.best)} tone={PINK} />
        <Stat label="Source" value={out.source} />
        <Stat label="Today" value={ga === null ? '-' : `${gaLabel(ga)} weeks`} />
      </div>
      <Verdict tone={out.redated ? 'warn' : out.source === 'none' ? 'info' : 'ok'} title={out.redated ? 'Redate to the scan' : out.source === 'IVF' ? 'The transfer date sets the due date' : out.source === 'none' ? 'Enter a date to start' : 'Keep the menstrual date'}>
        <p>{out.why}</p>
        {out.suboptimal && out.source !== 'none' && <p className="mt-1">No scan before 22+0, so this pregnancy is suboptimally dated: label it as such, because thresholds for growth, induction and timing of delivery all rest on the date.</p>}
      </Verdict>
      {ga !== null && (
        <div className="mt-3">
          <div className="mb-1 text-sm font-semibold">Next on the calendar</div>
          <svg viewBox="0 0 340 74" className="h-auto w-full" role="img" aria-label={`Timeline: today is ${gaLabel(ga)} weeks of 40`}>
            <title>{`Pregnancy timeline with today at ${gaLabel(ga)}`}</title>
            <line x1={14} x2={326} y1={34} y2={34} stroke="currentColor" strokeOpacity={0.3} strokeWidth={6} strokeLinecap="round" />
            <line x1={14} x2={14 + (clamp(ga, 0, 294) / 294) * 312} y1={34} y2={34} stroke={PINK} strokeWidth={6} strokeLinecap="round" />
            {SCHEDULE.map((m) => (
              <circle key={m.day} cx={14 + (m.day / 294) * 312} cy={34} r={3} fill={m.day <= ga ? PINK : 'currentColor'} fillOpacity={m.day <= ga ? 1 : 0.35} />
            ))}
            <g fontSize={9} className="text-muted-foreground" fill="currentColor">
              <text x={14} y={20}>0</text><text x={160} y={20} textAnchor="middle">20 weeks</text><text x={326} y={20} textAnchor="end">42</text>
              <text x={clamp(14 + (clamp(ga, 0, 294) / 294) * 312, 20, 310)} y={58} textAnchor="middle" fontWeight={700} fill={PINK}>{gaLabel(ga)}</text>
            </g>
          </svg>
          <ul className="mt-1 space-y-1 text-sm">
            {ahead.map((m) => (
              <li key={m.day} className="flex gap-2"><span className="w-16 shrink-0 tabular-nums text-muted-foreground">{gaLabel(m.day)}</span><span><b>{m.label}.</b> {m.detail}</span></li>
            ))}
            {ahead.length === 0 && <li className="text-muted-foreground">Past 42+0 on these dates: check the dating again before acting on it.</li>}
          </ul>
        </div>
      )}
    </Frame>
  );
}

/* ───────────── 5. fetal-timeline ───────────── */

function EmbryoDraw({ week }: { week: number }) {
  const w = clamp(week, 4, 40);
  const scale = clamp(Math.log(w / 3) / Math.log(13), 0.12, 1);
  const r = 26 + scale * 52;
  return (
    <svg viewBox="0 0 340 190" className="h-auto w-full" role="img" aria-label={`Schematic of the gestational sac and fetus at ${w} weeks`}>
      <title>{`Gestational sac, placenta and fetus drawn to relative scale at ${w} weeks`}</title>
      <ellipse cx={150} cy={95} rx={r + 24} ry={r + 18} fill="hsl(200 60% 70% / .18)" stroke="currentColor" strokeOpacity={0.25} />
      <path d={`M${150 - r - 20} ${95 - 18} A ${r + 22} ${r + 18} 0 0 1 ${150 + r * 0.2} ${95 - r - 14}`} fill="none" stroke={PINK} strokeWidth={8} strokeLinecap="round" strokeOpacity={0.55} />
      <text x={16} y={22} fontSize={10} className="text-muted-foreground" fill="currentColor">placenta</text>
      <text x={16} y={176} fontSize={10} className="text-muted-foreground" fill="currentColor">amniotic cavity</text>
      {w < 7 ? (
        <g>
          <path d={`M${150 - scale * 26} 95 C ${150 - scale * 10} ${95 - scale * 34}, ${150 + scale * 24} ${95 - scale * 22}, ${150 + scale * 20} ${95 + scale * 16}`} fill="none" stroke="hsl(24 55% 60%)" strokeWidth={Math.max(5, scale * 20)} strokeLinecap="round" />
          <text x={150} y={95 + r + 28} textAnchor="middle" fontSize={10} fill="currentColor" className="text-muted-foreground">C-shaped embryo, neural tube closing</text>
        </g>
      ) : (
        <g transform={`translate(150 95) scale(${0.3 + scale * 0.75})`}>
          <ellipse cx={0} cy={-26} rx={21} ry={23} fill="hsl(24 55% 72%)" stroke="currentColor" strokeOpacity={0.35} />
          <path d="M-14 -6 C-26 14 -20 38 -2 44 C16 50 28 34 24 16 C22 4 16 -2 12 -6 Z" fill="hsl(24 55% 72%)" stroke="currentColor" strokeOpacity={0.3} />
          <path d="M-12 6 C-26 12 -30 26 -22 34" fill="none" stroke="hsl(24 55% 72%)" strokeWidth={7} strokeLinecap="round" />
          <path d="M12 10 C26 16 28 30 20 38" fill="none" stroke="hsl(24 55% 72%)" strokeWidth={7} strokeLinecap="round" />
          <path d="M-2 44 C-6 56 -16 62 -22 60" fill="none" stroke="hsl(24 55% 72%)" strokeWidth={8} strokeLinecap="round" />
          <path d="M14 42 C20 54 28 58 34 56" fill="none" stroke="hsl(24 55% 72%)" strokeWidth={8} strokeLinecap="round" />
          <circle cx={-7} cy={-28} r={2.4} fill="currentColor" fillOpacity={0.6} />
          <path d="M16 20 C34 26 52 20 64 4" fill="none" stroke={PINK} strokeWidth={4} strokeOpacity={0.6} strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function FetalTimeline() {
  const [week, setWeek] = useState(12);
  const st = stageAt(week);
  const next = STAGES.find((s) => s.week > st.week);
  return (
    <Frame id="fetal-timeline" title="The fetus week by week" sub="Size, what forms, and what can go wrong in that window" src={['pn-perinatology', 'pn-medline', 'pn-bell22']}>
      <Slider label="Gestational age (menstrual weeks)" value={week} min={4} max={40} unit=" weeks" accent={PINK} onChange={setWeek} hint="Conceptional age is 2 weeks less: a 6-week pregnancy holds a 4-week embryo" />
      <div className="mt-2 rounded-xl bg-muted/40 p-2"><EmbryoDraw week={week} /></div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Stage shown" value={`${st.week} weeks`} tone={PINK} />
        <Stat label={st.crl ? 'Crown-rump length' : 'Crown-heel length'} value={st.crl ? `${st.crl} cm` : st.length ? `${st.length} cm` : '-'} />
        <Stat label="Weight" value={st.grams ? `${st.grams} g` : 'under 1 g'} />
        <Stat label="Trimester" value={st.week < 14 ? 'First' : st.week < 28 ? 'Second' : 'Third'} />
      </div>
      <div className="mt-3 space-y-2 text-sm" aria-live="polite">
        <div className="rounded-xl border p-3"><span className="font-semibold">Happening now. </span>{st.events}</div>
        <div className="rounded-xl border border-dashed p-3"><span className="font-semibold">Vulnerable to. </span>{st.risk}</div>
        {next && <p className="text-muted-foreground">Next milestone at {next.week} weeks: {next.events}</p>}
      </div>
    </Frame>
  );
}

/* ───────────── 6. visit-planner ───────────── */

const VISIT_PRESETS = [
  { l: '9 weeks, first visit', v: { ga: 63, rhNeg: false, priorPreeclampsia: false, bmi: 24, age: 28, chronicHtn: false, diabetesRisk: false } },
  { l: '28 weeks, Rh negative', v: { ga: 196, rhNeg: true, priorPreeclampsia: false, bmi: 26, age: 31, chronicHtn: false, diabetesRisk: false } },
  { l: '34 weeks, prior preeclampsia', v: { ga: 238, rhNeg: false, priorPreeclampsia: true, bmi: 33, age: 38, chronicHtn: true, diabetesRisk: true } },
  { l: '37 weeks, late to care', v: { ga: 259, rhNeg: true, priorPreeclampsia: false, bmi: 29, age: 22, chronicHtn: false, diabetesRisk: false } },
];
const STATE_STYLE = {
  overdue: { cls: 'border-rose-500/50 bg-rose-500/10', label: 'Overdue' },
  now: { cls: 'border-emerald-500/50 bg-emerald-500/10', label: 'Due now' },
  later: { cls: 'border-sky-500/40 bg-sky-500/5', label: 'Later' },
} as const;

function VisitPlanner() {
  const [s, setS] = useState(VISIT_PRESETS[0].v);
  const plan = visitPlan(s.ga, s);
  const groups = (['overdue', 'now', 'later'] as const).map((k) => ({ k, items: plan.filter((p) => p.state === k) }));
  return (
    <Frame id="visit-planner" title="What is due at this visit" sub="Gestation plus risk factors, read against the tailored schedule" src={['pn-acog8', 'pn-mipath', 'pn-uspstfasb', 'pn-vax']}>
      <Presets items={VISIT_PRESETS} onPick={setS} />
      <Slider label="Gestational age today" value={s.ga} min={28} max={287} unit=" days" accent={PINK} onChange={(ga) => setS({ ...s, ga })} hint={`${gaLabel(s.ga)} weeks`} />
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Toggle label="Rh D negative, unsensitized" on={s.rhNeg} onChange={(rhNeg) => setS({ ...s, rhNeg })} />
        <Toggle label="Prior preeclampsia" on={s.priorPreeclampsia} onChange={(priorPreeclampsia) => setS({ ...s, priorPreeclampsia })} />
        <Toggle label="Chronic hypertension" on={s.chronicHtn} onChange={(chronicHtn) => setS({ ...s, chronicHtn })} />
        <Toggle label="Risk factors for diabetes" on={s.diabetesRisk} onChange={(diabetesRisk) => setS({ ...s, diabetesRisk })} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Body mass index before pregnancy" value={s.bmi} min={16} max={55} step={0.5} accent={TEAL} onChange={(bmi) => setS({ ...s, bmi })} />
        <Slider label="Age" value={s.age} min={14} max={48} unit=" years" accent={TEAL} onChange={(age) => setS({ ...s, age })} />
      </div>
      <svg viewBox="0 0 340 56" className="mt-3 h-auto w-full" role="img" aria-label={`Visit timeline, today at ${gaLabel(s.ga)}`}>
        <title>{`Prenatal visit timeline with today marked at ${gaLabel(s.ga)}`}</title>
        <line x1={12} x2={328} y1={30} y2={30} stroke="currentColor" strokeOpacity={0.25} strokeWidth={5} strokeLinecap="round" />
        {[[0, 10], [10, 14], [18, 22], [24, 28], [27, 36], [36, 38], [39, 41]].map(([a, b], i) => (
          <rect key={i} x={12 + (a / 42) * 316} y={25} width={Math.max(3, ((b - a) / 42) * 316)} height={10} rx={3} fill={PINK} fillOpacity={0.35} />
        ))}
        <line x1={12 + (clamp(s.ga / 7, 0, 42) / 42) * 316} x2={12 + (clamp(s.ga / 7, 0, 42) / 42) * 316} y1={14} y2={46} stroke={TEAL} strokeWidth={2.5} />
        <g fontSize={9} className="text-muted-foreground" fill="currentColor"><text x={12} y={12}>first visit</text><text x={328} y={12} textAnchor="end">birth</text></g>
      </svg>
      <div className="mt-3 space-y-3" aria-live="polite">
        {groups.map((g) => g.items.length > 0 && (
          <div key={g.k}>
            <div className="mb-1 text-sm font-semibold">{STATE_STYLE[g.k].label} ({g.items.length})</div>
            <ul className="space-y-1.5">
              {g.items.map((it) => (
                <li key={it.what} className={cn('rounded-xl border p-2.5 text-sm', STATE_STYLE[g.k].cls)}>
                  <div className="font-medium">{it.what} <span className="text-xs font-normal opacity-70">({it.week[0]} to {it.week[1]} weeks)</span></div>
                  <div className="mt-0.5 text-xs opacity-90">{it.why}</div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">ACOG Clinical Consensus 8 (2025) replaces the fixed 12 to 14 visits with 6 to 10 for average-risk patients, with telehealth and home blood pressure in place of some in-person visits. The tasks above are what has to happen, not how many visits it takes.</p>
    </Frame>
  );
}

/* ───────────── 7. weight-gain ───────────── */

function WeightGain() {
  const [kg, setKg] = useState(62);
  const [cm, setCm] = useState(165);
  const [week, setWeek] = useState(28);
  const [gained, setGained] = useState(18);
  const [twins, setTwins] = useState(false);
  const bmi = bmiOf(kg, cm);
  const out = gainTarget(bmi, week, gained, twins);
  const lows: [number, number][] = Array.from({ length: 41 }, (_, w) => [w, gainTarget(bmi, w, 0, twins).lo]);
  const highs: [number, number][] = Array.from({ length: 41 }, (_, w) => [w, gainTarget(bmi, w, 0, twins).hi]);
  const top = Math.max(45, out.hi + 8, gained + 5);
  return (
    <Frame id="weight-gain" title="Weight gain against the target band" sub="Institute of Medicine 2009 ranges by pre-pregnancy body mass index" src={['pn-iom', 'pn-bodnar26']}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Slider label="Weight before pregnancy" value={kg} min={38} max={160} unit=" kg" accent={TEAL} onChange={setKg} />
        <Slider label="Height" value={cm} min={140} max={195} unit=" cm" accent={TEAL} onChange={setCm} />
        <Slider label="Weeks" value={week} min={0} max={41} unit="" accent={PINK} onChange={setWeek} />
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Weight gained so far" value={gained} min={-10} max={70} unit=" lb" accent={AMBER} onChange={setGained} />
        <Toggle label="Twin pregnancy" hint="Provisional twin ranges; no range exists for underweight" on={twins} onChange={setTwins} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="BMI" value={bmi} />
        <Stat label="Category" value={out.band.band.split(' (')[0]} tone={PINK} />
        <Stat label={`Target at ${week} weeks`} value={`${out.lo} to ${out.hi} lb`} />
        <Stat label="Total for the pregnancy" value={twins && out.band.twinLo ? `${out.band.twinLo} to ${out.band.twinHi} lb` : `${out.band.totalLo} to ${out.band.totalHi} lb`} />
      </div>
      <div className="mt-3">
        <Plot w={360} h={230} x={[0, 41]} y={[-5, top]} xLabel="weeks" yLabel="pounds gained" xTicks={[0, 10, 20, 30, 40]} yTicks={[0, 10, 20, 30, 40]} title="Target weight-gain band with the patient plotted">
          {(sx, sy) => (
            <g>
              <path d={`${pathOf(lows, sx, sy)} L${sx(40)},${sy(highs[40][1])} ${pathOf([...highs].reverse(), sx, sy).slice(1)} Z`} fill={PINK} fillOpacity={0.16} stroke="none" />
              <path d={pathOf(lows, sx, sy)} fill="none" stroke={PINK} strokeWidth={1.6} />
              <path d={pathOf(highs, sx, sy)} fill="none" stroke={PINK} strokeWidth={1.6} />
              <line x1={sx(0)} x2={sx(41)} y1={sy(0)} y2={sy(0)} stroke="currentColor" strokeOpacity={0.3} />
              <circle cx={sx(week)} cy={sy(clamp(gained, -5, top))} r={5.5} fill={out.verdict === 'in' ? TEAL : AMBER} stroke="white" strokeWidth={1.5} />
            </g>
          )}
        </Plot>
      </div>
      <Verdict tone={out.verdict === 'in' ? 'ok' : 'warn'} title={out.verdict === 'in' ? `Inside the band for ${out.band.band}` : out.verdict === 'below' ? `${out.gap} lb below the band` : `${out.gap} lb above the band`}>
        <p>
          The band runs from the 1.1 to 4.4 lb allowed in the first trimester to the total range at 40 weeks; the mean weekly rate after 13 weeks is {out.band.rate} lb.
          {out.verdict === 'above' && ' Gaining above the range raises the chances of a large-for-gestational-age infant, cesarean birth and retained weight after birth.'}
          {out.verdict === 'below' && ' Gaining below the range raises the chances of a small-for-gestational-age infant and preterm birth. Look for hyperemesis, food insecurity and an eating disorder before counselling about diet.'}
        </p>
      </Verdict>
      <p className="mt-2 text-xs text-muted-foreground">These ranges have not been revised since 2009. A 2026 Swedish cohort of 164,772 pregnancies put the lowest-risk total gain at 15.8 kg for underweight, 12.4 kg for normal weight and 9.0 kg for overweight patients, which suggests the lower limits deserve re-examination; no body has changed its guidance yet.</p>
    </Frame>
  );
}

/* ───────────── 8. vaccine-check ───────────── */

const VERDICT_STYLE = {
  give: 'border-emerald-500/50 bg-emerald-500/10',
  wait: 'border-sky-500/40 bg-sky-500/5',
  'not now': 'border-muted bg-muted/40',
  never: 'border-rose-500/50 bg-rose-500/10',
} as const;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function VaccineCheck() {
  const [week, setWeek] = useState(33);
  const [month, setMonth] = useState(10);
  const [tdap, setTdap] = useState(false);
  const [flu, setFlu] = useState(false);
  const [rsv, setRsv] = useState(false);
  const [infantAb, setInfantAb] = useState(false);
  const plan = vaccinePlan({ week, month, tdapThisPregnancy: tdap, fluThisSeason: flu, rsvGiven: rsv, infantAbPlanned: infantAb });
  return (
    <Frame id="vaccine-check" title="Vaccines: which one, when, and what it does for the newborn" sub="By gestation, season and what has already been given" src={['pn-vax', 'pn-acogvax']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Gestational age" value={week} min={4} max={41} unit=" weeks" accent={PINK} onChange={setWeek} />
        <Slider label="Month of the year" value={month} min={1} max={12} accent={TEAL} onChange={setMonth} hint={MONTHS[clamp(month, 1, 12) - 1]} />
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Toggle label="Tdap already given this pregnancy" on={tdap} onChange={setTdap} />
        <Toggle label="Influenza vaccine already given this season" on={flu} onChange={setFlu} />
        <Toggle label="RSV vaccine already given" on={rsv} onChange={setRsv} />
        <Toggle label="Newborn will receive the RSV antibody" hint="Nirsevimab or clesrovimab after birth" on={infantAb} onChange={setInfantAb} />
      </div>
      <ul className="mt-3 space-y-1.5" aria-live="polite">
        {plan.map((v) => (
          <li key={v.id} className={cn('rounded-xl border p-2.5 text-sm', VERDICT_STYLE[v.verdict])}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-semibold">{v.name}</span>
              <span className="rounded-full bg-background/70 px-2 py-0.5 text-xs font-bold uppercase tracking-wide">{v.verdict}</span>
            </div>
            <p className="mt-1">{v.when}</p>
            <p className="mt-1 text-xs opacity-90"><span className="font-semibold">For the newborn: </span>{v.newborn}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">IgG crosses by FcRn transport from about 13 weeks: fetal levels are around 10% of maternal at 17 to 22 weeks, 50% at 28 to 32, and 20 to 30% above maternal at term. That curve is why the Tdap and RSV windows sit where they do. Vaccines given in pregnancy protect an infant who is too young to be vaccinated.</p>
    </Frame>
  );
}

/* ───────────── 9. cfdna-ppv ───────────── */

function IconGrid({ a, b, total }: { a: number; b: number; total: number }) {
  const cells = 100;
  const scale = total / cells;
  const aCells = Math.max(a > 0 ? 1 : 0, Math.round(a / scale));
  const bCells = Math.max(b > 0 ? 1 : 0, Math.round(b / scale));
  return (
    <svg viewBox="0 0 340 150" className="h-auto w-full" role="img" aria-label={`Of ${total} pregnancies, ${a} are affected and screen positive and ${b} are unaffected and screen positive`}>
      <title>{`Icon array of ${total} pregnancies: true positives and false positives`}</title>
      {Array.from({ length: cells }).map((_, i) => {
        const x = 14 + (i % 20) * 16.2;
        const y = 16 + Math.floor(i / 20) * 16.2;
        const kind = i < aCells ? 'a' : i < aCells + bCells ? 'b' : 'n';
        return <rect key={i} x={x} y={y} width={12} height={12} rx={3}
          fill={kind === 'a' ? 'hsl(350 70% 48%)' : kind === 'b' ? AMBER : 'currentColor'}
          fillOpacity={kind === 'n' ? 0.13 : 1} />;
      })}
      <g fontSize={9} fill="currentColor" className="text-muted-foreground">
        <text x={14} y={12}>{`each square = ${Math.round(scale)} pregnancies`}</text>
        <text x={14} y={146}>{`red: affected and positive (${a}). amber: unaffected and positive (${b}).`}</text>
      </g>
    </svg>
  );
}

function CfdnaPpv() {
  const [testId, setTestId] = useState('t21');
  const [age, setAge] = useState(32);
  const [week, setWeek] = useState(12);
  const [ff, setFf] = useState(8.8);
  const [pounds, setPounds] = useState(170);
  const t = CF_TESTS.find((x) => x.id === testId) ?? CF_TESTS[0];
  const which = testId === 't18' ? 't18' : testId === 't13' ? 't13' : 't21';
  const prior = testId === 'x' ? 1 / 2500 : testId === 'q22' ? 1 / 2148 : priorRisk(age, week, which);
  const ppv = ppvOf(prior, t.sens, t.spec) * 100;
  const npv = npvOf(prior, t.sens, t.spec) * 100;
  const arr = iconArray(prior, t.sens, t.spec);
  const ffOut = fetalFraction(ff, pounds);
  return (
    <Frame id="cfdna-ppv" title="What a positive cfDNA result actually means" sub="Age, condition and test performance, drawn as 10,000 pregnancies" src={['pn-acmg22', 'pn-smfm74', 'pn-cuckle20', 'pn-ff21']}>
      <div className="mb-3"><Chips label="Condition" value={testId} items={CF_TESTS.map((x) => ({ v: x.id, l: x.name }))} onChange={setTestId} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Maternal age" value={age} min={15} max={48} unit=" years" accent={PINK} onChange={setAge} hint={testId === 'x' || testId === 'q22' ? 'Age does not change the risk of this condition' : 'Age sets the pre-test risk for the trisomies'} />
        <Slider label="Gestational age at the draw" value={week} min={10} max={36} unit=" weeks" accent={TEAL} onChange={setWeek} hint="More affected fetuses are alive earlier, so the prior falls with gestation" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Pre-test risk" value={`1 in ${Math.round(1 / prior).toLocaleString()}`} />
        <Stat label="Detection rate" value={`${(t.sens * 100).toFixed(1)}%`} />
        <Stat label="If positive" value={`${ppv.toFixed(1)}%`} tone="hsl(350 70% 45%)" />
        <Stat label="If negative" value={`${npv.toFixed(3)}%`} tone={TEAL} />
      </div>
      <div className="mt-3 rounded-xl bg-muted/40 p-2"><IconGrid a={arr.affectedPos} b={arr.unaffectedPos} total={arr.total} /></div>
      <Verdict tone={ppv > 80 ? 'warn' : 'info'} title={`A positive result is a true positive about ${ppv.toFixed(0)} times in 100`}>
        <p>
          Of 10,000 pregnancies at this risk, {arr.affectedPos + arr.unaffectedPos} screen positive: {arr.affectedPos} affected and {arr.unaffectedPos} not.
          {' '}{arr.affectedNeg > 0 ? `${arr.affectedNeg} affected pregnancies screen negative.` : 'Fewer than one affected pregnancy per 10,000 screens negative.'}
          {' '}Published positive predictive value for this condition: {t.ppvQuoted}. {t.note}
        </p>
        <p className="mt-1">No positive cfDNA result is a diagnosis. Confirm with chorionic villus sampling or amniocentesis before any irreversible decision, and never act on the screen alone.</p>
      </Verdict>
      <div className="mt-4 border-t pt-3">
        <div className="mb-2 text-sm font-semibold">Fetal fraction</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Slider label="Fetal fraction reported" value={ff} min={0} max={25} step={0.1} unit="%" accent={AMBER} onChange={setFf} />
          <Slider label="Maternal weight" value={pounds} min={100} max={350} unit=" lb" accent={TEAL} onChange={setPounds} />
        </div>
        <div className="mt-2"><Verdict tone={ffOut.tone} title={ff < 2.5 ? 'Non-reportable, not negative' : ff < 4 ? 'Borderline fetal fraction' : 'Adequate fetal fraction'}>{ffOut.text}</Verdict></div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. carrier-cross ───────────── */

function Punnett({ xLinked }: { xLinked: boolean }) {
  const cells = xLinked
    ? [['XX', 'carrier daughter'], ['XY', 'affected son'], ['XX', 'unaffected daughter'], ['XY', 'unaffected son']]
    : [['AA', 'unaffected'], ['Aa', 'carrier'], ['aA', 'carrier'], ['aa', 'affected']];
  return (
    <svg viewBox="0 0 300 180" className="h-auto w-full max-w-xs" role="img" aria-label={xLinked ? 'Punnett square for an X-linked recessive condition' : 'Punnett square for two carriers of an autosomal recessive condition'}>
      <title>{xLinked ? 'Punnett square: carrier mother, unaffected father' : 'Punnett square: two carriers'}</title>
      <g fontSize={11} fill="currentColor">
        <text x={95} y={18} textAnchor="middle" className="text-muted-foreground">{xLinked ? 'father X' : 'father A'}</text>
        <text x={215} y={18} textAnchor="middle" className="text-muted-foreground">{xLinked ? 'father Y' : 'father a'}</text>
        <text x={30} y={70} textAnchor="middle" className="text-muted-foreground">{xLinked ? 'X*' : 'A'}</text>
        <text x={30} y={140} textAnchor="middle" className="text-muted-foreground">{xLinked ? 'X' : 'a'}</text>
      </g>
      {cells.map(([g, label], i) => {
        const x = 55 + (i % 2) * 120;
        const y = 30 + Math.floor(i / 2) * 70;
        const bad = label.includes('affected') && !label.includes('unaffected');
        const carrier = label.includes('carrier');
        return (
          <g key={`${g}${label}`}>
            <rect x={x} y={y} width={110} height={62} rx={8} fill={bad ? 'hsl(350 70% 48% / .22)' : carrier ? AMBER : 'hsl(160 60% 45% / .15)'} fillOpacity={carrier ? 0.22 : 1} stroke="currentColor" strokeOpacity={0.25} />
            <text x={x + 55} y={y + 26} textAnchor="middle" fontSize={15} fontWeight={700} fill="currentColor">{g}</text>
            <text x={x + 55} y={y + 46} textAnchor="middle" fontSize={9.5} fill="currentColor" className="text-muted-foreground">{label}</text>
          </g>
        );
      })}
    </svg>
  );
}

function CarrierCross() {
  const [condId, setCondId] = useState('cf');
  const [aCarrier, setACarrier] = useState<'yes' | 'no' | 'unknown'>('yes');
  const [bCarrier, setBCarrier] = useState<'yes' | 'no' | 'unknown'>('no');
  const [detect, setDetect] = useState(90);
  const cond = CARRIER_CONDS.find((c) => c.id === condId) ?? CARRIER_CONDS[0];
  const toBool = (v: 'yes' | 'no' | 'unknown') => (v === 'yes' ? true : v === 'no' ? false : null);
  const out = carrierRisk({ freqA: cond.freq, freqB: cond.freq, detectA: detect / 100, detectB: detect / 100, aCarrier: toBool(aCarrier), bCarrier: toBool(bCarrier), xLinked: cond.xLinked });
  const asOneIn = (p: number) => (p <= 0 ? 'not measurable' : `1 in ${Math.round(1 / p).toLocaleString()}`);
  return (
    <Frame id="carrier-cross" title="Carrier screening: residual risk and the square" sub="A negative result lowers risk; it never removes it" src={['pn-acmg21']}>
      <div className="mb-3"><Chips label="Condition" value={condId} items={CARRIER_CONDS.map((c) => ({ v: c.id, l: c.name.split(' (')[0] }))} onChange={(v) => { setCondId(v); setDetect(Math.round((CARRIER_CONDS.find((c) => c.id === v)?.detect ?? 0.9) * 100)); }} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-sm font-medium">{cond.xLinked ? 'Mother' : 'Partner A'}</div>
          <Chips label="Partner A result" value={aCarrier} items={[{ v: 'yes', l: 'Carrier' }, { v: 'no', l: 'Screened negative' }, { v: 'unknown', l: 'Not tested' }]} onChange={setACarrier} />
        </div>
        <div>
          <div className="mb-1 text-sm font-medium">{cond.xLinked ? 'Father (not relevant here)' : 'Partner B'}</div>
          <Chips label="Partner B result" value={bCarrier} items={[{ v: 'yes', l: 'Carrier' }, { v: 'no', l: 'Screened negative' }, { v: 'unknown', l: 'Not tested' }]} onChange={setBCarrier} />
        </div>
      </div>
      <div className="mt-3"><Slider label="Detection rate of the panel used" value={detect} min={50} max={99} unit="%" accent={TEAL} onChange={setDetect} hint="Detection is lower in populations whose variants are under-represented on the panel" /></div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Carrier frequency" value={`1 in ${Math.round(1 / cond.freq)}`} />
        <Stat label={cond.xLinked ? 'Mother, after testing' : 'Partner A, after testing'} value={asOneIn(out.resA)} />
        <Stat label={cond.xLinked ? 'Father' : 'Partner B, after testing'} value={cond.xLinked ? 'not applicable' : asOneIn(out.resB)} />
        <Stat label="Affected child" value={asOneIn(out.affected)} tone="hsl(350 70% 45%)" />
      </div>
      <div className="mt-3 flex justify-center rounded-xl bg-muted/40 p-2"><Punnett xLinked={cond.xLinked} /></div>
      <Verdict tone={out.affected > 1 / 100 ? 'warn' : 'info'} title={`Chance of an affected child: ${asOneIn(out.affected)}`}>
        <p>{out.text}</p>
        <p className="mt-1">Residual risk = carrier frequency x (1 - detection rate). At a detection rate of {detect}% and a frequency of 1 in {Math.round(1 / cond.freq)}, a negative result leaves {asOneIn(cond.freq * (1 - detect / 100))}.</p>
      </Verdict>
      <div className="mt-2 rounded-xl border border-dashed p-3 text-sm"><span className="font-semibold">{cond.name}. </span>{cond.pheno}</div>
      <p className="mt-2 text-xs text-muted-foreground">ACMG (2021) recommends a tier 3 panel, meaning every gene with a carrier frequency of 1 in 200 or more in any well-represented US population: 97 autosomal recessive and 16 X-linked genes, offered to everyone pregnant or planning a pregnancy, preferably before conception. Tier 4 panels of a thousand genes are reserved for consanguinity or a suggestive family history.</p>
    </Frame>
  );
}

/* ───────────── 11. screen-chooser ───────────── */

function ScreenChooser() {
  const [ga, setGa] = useState(77);
  const [certainty, setCertainty] = useState(false);
  const opts = screenOptions(ga, true);
  const all = screenOptions(ga, false);
  const shut = all.filter((o) => !o.open);
  return (
    <Frame id="screen-chooser" title="What can still be offered at this gestation" sub="The window closes on each test in turn" src={['pn-aafp20', 'pn-salomon19', 'pn-isuog22']}>
      <Slider label="Gestational age" value={ga} min={28} max={280} unit=" days" accent={PINK} onChange={setGa} hint={`${gaLabel(ga)} weeks`} />
      <div className="mt-3"><Toggle label="The patient wants a definite answer, not a probability" on={certainty} onChange={setCertainty} /></div>
      <ul className="mt-3 space-y-1.5" aria-live="polite">
        {opts.filter((o) => !certainty || o.id === 'cvs' || o.id === 'amnio').map((o) => (
          <li key={o.id} className="rounded-xl border border-emerald-500/50 bg-emerald-500/10 p-2.5 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-semibold">{o.name}</span><span className="text-xs opacity-80">{o.window}</span></div>
            <div className="mt-0.5">{o.detect}</div>
            <div className="mt-0.5 text-xs opacity-90">{o.note}</div>
          </li>
        ))}
        {opts.filter((o) => !certainty || o.id === 'cvs' || o.id === 'amnio').length === 0 && (
          <li className="rounded-xl border p-2.5 text-sm">Nothing on this list is open at {gaLabel(ga)} weeks. A detailed anatomy scan and, after birth, newborn examination and genetic testing are what remain.</li>
        )}
        {shut.map((o) => (
          <li key={o.id} className="rounded-xl border border-dashed p-2.5 text-sm opacity-60">
            <div className="flex flex-wrap items-baseline justify-between gap-2"><span className="font-semibold line-through">{o.name}</span><span className="text-xs">window closed: {o.window}</span></div>
          </li>
        ))}
      </ul>
      {certainty && <div className="mt-3"><Verdict tone="info" title="Screening or diagnosis is the patient's choice, not a sequence">Anyone may go straight to chorionic villus sampling or amniocentesis without a screen first, whatever their age. The modern loss figures are 0.20% for sampling and 0.30% for amniocentesis overall, and not significantly above the background when compared with similar-risk pregnancies that had no procedure.</Verdict></div>}
    </Frame>
  );
}

/* ───────────── 12. nt-lab ───────────── */

function NtDraw({ nt }: { nt: number }) {
  const h = clamp(nt, 0.5, 12) * 5.5;
  return (
    <svg viewBox="0 0 340 170" className="h-auto w-full" role="img" aria-label={`Mid-sagittal view of the fetal head and neck with a nuchal translucency of ${nt} mm`}>
      <title>{`Schematic mid-sagittal section with the nuchal translucency measured at ${nt} mm`}</title>
      <rect x={0} y={0} width={340} height={170} rx={10} fill="hsl(220 15% 20% / .9)" />
      <g stroke="hsl(210 20% 75%)" fill="none" strokeWidth={2}>
        <path d="M70 118 C60 80 86 46 124 42 C166 38 196 62 200 92 C203 112 196 126 188 134" />
        <path d="M70 118 C84 130 112 138 140 138 C166 138 184 136 188 134" />
        <path d="M98 70 C116 64 140 66 152 76" strokeOpacity={0.7} />
        <path d="M78 104 C96 100 114 102 126 110" strokeOpacity={0.5} />
      </g>
      <g>
        <path d={`M196 ${128} C232 ${124} 262 ${120} 286 ${118}`} stroke="hsl(210 20% 85%)" strokeWidth={2.5} fill="none" />
        <path d={`M196 ${128 - h} C232 ${124 - h} 262 ${120 - h} 286 ${118 - h}`} stroke="hsl(210 20% 85%)" strokeWidth={2.5} fill="none" />
        <rect x={208} y={126 - h} width={62} height={h} fill="hsl(195 80% 60% / .25)" />
        <line x1={239} y1={126 - h} x2={239} y2={126} stroke="hsl(50 100% 60%)" strokeWidth={2} />
        <path d={`M233 ${126 - h} L245 ${126 - h} M233 126 L245 126`} stroke="hsl(50 100% 60%)" strokeWidth={2} />
        <text x={252} y={126 - h / 2} fontSize={12} fontWeight={700} fill="hsl(50 100% 65%)">{nt.toFixed(1)} mm</text>
      </g>
      <g fontSize={10} fill="hsl(210 20% 70%)">
        <text x={14} y={20}>mid-sagittal, neutral neck, image filling the screen</text>
        <text x={14} y={158}>calipers on-to-on, at the widest part of the translucency</text>
      </g>
    </svg>
  );
}

function NtLab() {
  const [nt, setNt] = useState(2.0);
  const [crl, setCrl] = useState(62);
  const out = ntRead(nt, crl);
  return (
    <Frame id="nt-lab" title="Nuchal translucency: measure it, then act on it" sub="Thickness against the chance of a chromosomal condition" src={['pn-nhsnt', 'pn-nt30']}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Nuchal translucency" value={nt} min={0.5} max={10} step={0.1} unit=" mm" accent={AMBER} onChange={setNt} />
        <Slider label="Crown-rump length" value={crl} min={30} max={95} unit=" mm" accent={TEAL} onChange={setCrl} hint="The measurement is only valid at 45 to 84 mm, which is 11+0 to 13+6" />
      </div>
      <div className="mt-3 rounded-xl p-1"><NtDraw nt={nt} /></div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Band" value={out.band} />
        <Stat label="Chromosomal condition" value={out.pct > 0 ? `${out.pct}%` : 'background risk'} tone={out.tone === 'stop' ? 'hsl(350 70% 45%)' : out.tone === 'warn' ? AMBER : TEAL} />
        <Stat label="Measurement valid" value={out.valid ? 'yes' : 'no'} tone={out.valid ? TEAL : 'hsl(350 70% 45%)'} />
      </div>
      <Verdict tone={out.valid ? out.tone : 'warn'} title={out.valid ? `Nuchal translucency ${nt.toFixed(1)} mm: ${out.band}` : `Crown-rump length ${crl} mm is outside 45 to 84 mm`}>
        {out.valid ? <p>{out.next}</p> : <p>A translucency measured outside this window cannot be interpreted against these figures: rebook the scan inside 11+0 to 13+6. After 14 weeks the finding becomes a nuchal fold, measured differently and with its own thresholds.</p>}
      </Verdict>
      <p className="mt-2 text-xs text-muted-foreground">A thick translucency is not only a trisomy marker: congenital heart disease, Noonan syndrome and other RASopathies, skeletal dysplasia, fetal anemia and congenital infection all present this way, and about 3 in 4 fetuses with a 3.5 mm translucency have a normal karyotype. A microarray finds more than a karyotype at any thickness, and cfDNA covers only a handful of conditions.</p>
    </Frame>
  );
}

/* ───────────── 13. teratogen-clock ───────────── */

const ORGAN_WINDOWS: [string, number, number][] = [
  ['Central nervous system', 3, 38],
  ['Heart', 3.5, 8],
  ['Limbs', 4.5, 8],
  ['Eyes', 4.5, 24],
  ['Palate and lip', 6.5, 12],
  ['External genitalia', 7, 38],
  ['Ear', 4, 20],
  ['Teeth', 6.5, 38],
];

function OrganChart({ from, to, window: win }: { from: number; to: number; window: [number, number] }) {
  const sx = (w: number) => 96 + (clamp(w, 0, 40) / 40) * 230;
  return (
    <svg viewBox="0 0 340 215" className="h-auto w-full" role="img" aria-label={`Organ sensitivity chart from 0 to 40 weeks, with the exposure from ${from} to ${to} weeks marked`}>
      <title>{`Critical periods of organ development with this exposure overlaid`}</title>
      <rect x={sx(0)} y={14} width={sx(4) - sx(0)} height={180} fill="currentColor" fillOpacity={0.07} />
      <rect x={sx(4)} y={14} width={sx(10) - sx(4)} height={180} fill={PINK} fillOpacity={0.09} />
      <rect x={sx(Math.min(from, to))} y={14} width={Math.max(3, sx(Math.max(from, to)) - sx(Math.min(from, to)))} height={180} fill={TEAL} fillOpacity={0.25} stroke={TEAL} strokeOpacity={0.6} />
      {ORGAN_WINDOWS.map(([name, a, b], i) => {
        const y = 28 + i * 19;
        const hit = Math.max(from, to) >= a && Math.min(from, to) <= b;
        return (
          <g key={name}>
            <text x={92} y={y + 8} textAnchor="end" fontSize={9} fill="currentColor" className="text-muted-foreground">{name}</text>
            <rect x={sx(a)} y={y} width={Math.max(3, sx(b) - sx(a))} height={10} rx={3} fill={hit ? 'hsl(350 70% 48%)' : 'currentColor'} fillOpacity={hit ? 0.85 : 0.2} />
          </g>
        );
      })}
      <g fontSize={9} fill="currentColor" className="text-muted-foreground">
        <text x={sx(2)} y={206} textAnchor="middle">all or none</text>
        <text x={sx(7)} y={206} textAnchor="middle">organogenesis</text>
        <text x={sx(25)} y={206} textAnchor="middle">fetal period</text>
        <text x={sx(0)} y={12}>0</text><text x={sx(10)} y={12} textAnchor="middle">10</text><text x={sx(20)} y={12} textAnchor="middle">20</text><text x={sx(40)} y={12} textAnchor="end">40 weeks</text>
      </g>
      <rect x={sx(win[0])} y={14} width={Math.max(3, sx(win[1]) - sx(win[0]))} height={180} fill="none" stroke="hsl(350 70% 48%)" strokeWidth={1.5} strokeDasharray="4 3" />
    </svg>
  );
}

function TeratogenClock() {
  const [id, setId] = useState('valproate');
  const [from, setFrom] = useState(5);
  const [to, setTo] = useState(8);
  const t = TERATOGENS.find((x) => x.id === id) ?? TERATOGENS[0];
  const out = exposureClock(t, from, to);
  const swap = drugSwap(id);
  return (
    <Frame id="teratogen-clock" title="Exposure clock: did it hit the window?" sub="The drug, the weeks it was taken, and what that means now" src={t.src}>
      <div className="mb-3"><Chips label="Exposure" value={id} items={TERATOGENS.map((x) => ({ v: x.id, l: x.name }))} onChange={setId} /></div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Slider label="Taken from" value={from} min={0} max={40} unit=" weeks" accent={TEAL} onChange={(v) => { setFrom(v); if (v > to) setTo(v); }} />
        <Slider label="Taken until" value={to} min={0} max={40} unit=" weeks" accent={TEAL} onChange={(v) => { setTo(v); if (v < from) setFrom(v); }} />
      </div>
      <div className="mt-3 rounded-xl bg-muted/30 p-2"><OrganChart from={from} to={to} window={t.window} /></div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Critical window" value={`${t.window[0]} to ${t.window[1]} wk`} tone="hsl(350 70% 45%)" />
        <Stat label="Exposure phase" value={out.phase.replace(/-/g, ' ')} />
        <Stat label="Hit the window" value={out.overlap ? 'yes' : 'no'} tone={out.overlap ? 'hsl(350 70% 45%)' : TEAL} />
      </div>
      <div className="mt-3 space-y-2 text-sm" aria-live="polite">
        <Verdict tone={out.overlap ? 'warn' : 'ok'} title={out.overlap ? 'Exposure overlapped the critical window' : 'Exposure missed the critical window'}>
          <p>{out.advice}</p>
        </Verdict>
        <div className="rounded-xl border p-3"><span className="font-semibold">Risk in numbers. </span>{t.risk}</div>
        <div className="rounded-xl border p-3"><span className="font-semibold">Expected defects. </span>{t.defects}</div>
        <div className="rounded-xl border border-dashed p-3"><span className="font-semibold">{swap.verdict === 'keep' ? 'Keep it. ' : swap.verdict === 'stop' ? 'Stop it. ' : 'Change it. '}</span>{out.phaseText}</div>
      </div>
    </Frame>
  );
}

/* ───────────── 14. dose-lab ───────────── */

function DoseLab() {
  const [picked, setPicked] = useState<string[]>(['ctpa']);
  const [week, setWeek] = useState(12);
  const out = doseRead(picked, week);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const bar = clamp((out.total / 60) * 100, 0, 100);
  return (
    <Frame id="dose-lab" title="Fetal radiation dose against the thresholds" sub="Add the studies a patient actually needs and see where the total lands" src={['pn-lowe19', 'pn-acog723']}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {IMAGING.map((s) => (
          <button key={s.id} type="button" aria-pressed={picked.includes(s.id)} onClick={() => toggle(s.id)}
            className={cn('rounded-full border px-2.5 py-1 text-xs font-medium transition', picked.includes(s.id) ? 'border-primary bg-primary/10 text-primary' : 'hover:bg-muted')}>
            {s.name}
          </button>
        ))}
      </div>
      <Slider label="Gestational age at exposure" value={week} min={1} max={40} unit=" weeks" accent={PINK} onChange={setWeek} />
      <div className="mt-3">
        <svg viewBox="0 0 340 64" className="h-auto w-full" role="img" aria-label={`Total fetal dose ${out.total} mGy against the 50 mGy level`}>
          <title>{`Cumulative fetal dose of ${out.total} mGy against the 50 mGy threshold`}</title>
          <rect x={12} y={24} width={316} height={16} rx={8} fill="currentColor" fillOpacity={0.12} />
          <rect x={12} y={24} width={Math.max(2, (bar / 100) * 316)} height={16} rx={8} fill={out.tone === 'ok' ? TEAL : AMBER} />
          <line x1={12 + (50 / 60) * 316} x2={12 + (50 / 60) * 316} y1={18} y2={46} stroke="hsl(350 70% 48%)" strokeWidth={2} />
          <g fontSize={9} fill="currentColor" className="text-muted-foreground">
            <text x={12} y={18}>0</text>
            <text x={12 + (50 / 60) * 316} y={58} textAnchor="middle" fill="hsl(350 70% 48%)">50 mGy</text>
            <text x={328} y={18} textAnchor="end">60</text>
          </g>
        </svg>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Total fetal dose" value={`${out.total} mGy`} tone={out.tone === 'ok' ? TEAL : AMBER} />
        <Stat label="Of the 50 mGy level" value={`${out.pctOf50}%`} />
        <Stat label="Studies selected" value={picked.length} />
      </div>
      <Verdict tone={out.tone} title={out.total === 0 ? 'No ionizing radiation' : out.total < 50 ? 'Below the level at which risk is considered negligible' : 'Above 50 mGy: involve medical physics'}>
        <p>{out.threshold}</p>
        <p className="mt-1">{out.cancer}</p>
        <p className="mt-1">A necessary diagnostic study is never withheld from a pregnant patient over radiation. The error that harms is the undiagnosed pulmonary embolism, not the 0.3 mGy of the scan that found it.</p>
      </Verdict>
      <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
        {picked.map((id) => {
          const s = IMAGING.find((x) => x.id === id);
          return s ? <li key={id}><b>{s.name}</b> ({s.band}): {s.note}</li> : null;
        })}
      </ul>
    </Frame>
  );
}

/* ───────────── 15. drug-swap ───────────── */

const SWAP_STYLE = { keep: 'border-emerald-500/50 bg-emerald-500/10', change: 'border-amber-500/50 bg-amber-500/10', stop: 'border-rose-500/50 bg-rose-500/10' } as const;

function DrugSwap() {
  const [open, setOpen] = useState<string | null>('valproate');
  return (
    <Frame id="drug-swap" title="Keep it, change it or stop it" sub="The chronic medication list, decided before conception where possible" src={['pn-vpa', 'pn-mtx', 'pn-myco', 'pn-ssri', 'pn-nsaid']}>
      <ul className="space-y-1.5">
        {TERATOGENS.map((t) => {
          const s = drugSwap(t.id);
          const isOpen = open === t.id;
          return (
            <li key={t.id} className={cn('rounded-xl border p-2.5 text-sm', SWAP_STYLE[s.verdict])}>
              <button type="button" onClick={() => setOpen(isOpen ? null : t.id)} aria-expanded={isOpen} className="flex w-full flex-wrap items-baseline justify-between gap-2 text-left">
                <span className="font-semibold">{t.name}</span>
                <span className="rounded-full bg-background/70 px-2 py-0.5 text-xs font-bold uppercase tracking-wide">{s.verdict}</span>
              </button>
              {isOpen && (
                <div className="fade-in mt-2 space-y-1.5">
                  <p>{s.text}</p>
                  <p className="text-xs opacity-90"><span className="font-semibold">Numbers: </span>{t.risk}</p>
                  <p className="text-xs opacity-90"><span className="font-semibold">Window: </span>{t.window[0]} to {t.window[1]} weeks. <span className="font-semibold">Defects: </span>{t.defects}</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">Two errors are equally common: leaving a teratogen in place because nobody asked about pregnancy, and stopping a drug the patient needs because it appears on a list. Epilepsy, bipolar disorder, lupus, transplant and depression all get worse when treatment stops, and the harm from the untreated disease usually exceeds the harm from the drug.</p>
    </Frame>
  );
}

/* MAP */
export const TOOLS_PN: Record<string, () => ReactElement> = {
  'preg-labs': () => <PregLabs />,
  'body-curves': () => <BodyCurves />,
  'placenta-transfer': () => <PlacentaTransfer />,
  'edd-engine': () => <EddEngine />,
  'fetal-timeline': () => <FetalTimeline />,
  'visit-planner': () => <VisitPlanner />,
  'weight-gain': () => <WeightGain />,
  'vaccine-check': () => <VaccineCheck />,
  'cfdna-ppv': () => <CfdnaPpv />,
  'carrier-cross': () => <CarrierCross />,
  'screen-chooser': () => <ScreenChooser />,
  'nt-lab': () => <NtLab />,
  'teratogen-clock': () => <TeratogenClock />,
  'dose-lab': () => <DoseLab />,
  'drug-swap': () => <DrugSwap />,
};
