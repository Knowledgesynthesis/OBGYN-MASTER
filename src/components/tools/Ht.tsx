/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  ASPIRIN_RISK, CHAP, DEFAULT_INPUT, DEFAULT_TMA, DRUGS, MAG_BANDS, aspirinVerdict, bpTrace, chapNnt, clamp,
  diagnose, drillScore, magAdvice, magCurve, magnesiumUnits, map, mississippiClass, nnt,
  ppAction, ppCurve, proteinRatio, rankTma, ratioVerdict, spiral, tennesseeHellp,
  type Dose, type DrugKey, type HtnInput, type ProteinTest, type TmaLabs,
} from '@/lib/clinical/ht';

const HUE = { dx: 15, severe: 0, prevent: 30, mg: 190, placenta: 330 } as const;

function Presets<T>({ items, onPick }: { items: { l: string; v: T }[]; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="text-muted-foreground">Presets:</span>
      {items.map((p) => (
        <button key={p.l} type="button" onClick={() => onPick(p.v)} className="rounded-full border px-2.5 py-1 font-medium transition hover:border-primary hover:bg-primary/5">{p.l}</button>
      ))}
    </div>
  );
}

function Row({ k, children }: { k: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2 border-b py-1.5 text-sm last:border-0">
      <span className="text-muted-foreground">{k}</span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}

function Chip({ children, hue = 15 }: { children: ReactNode; hue?: number }) {
  return <span className="inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold" style={{ background: `hsl(${hue} 70% 50% / .15)`, color: `hsl(${hue} 70% 35%)` }}>{children}</span>;
}

/* ───────────────────────── 1. htn-engine ───────────────────────── */

const PRESETS: { l: string; v: Partial<HtnInput> }[] = [
  { l: 'Severe features at 34 weeks', v: {} },
  { l: 'Normal pressure, bad headache', v: { sbp: 126, dbp: 80, headache: true, platelets: 96, astUln: 1.4, protein: 'dip1', weeks: 33 } },
  { l: 'Gestational hypertension 36 wk', v: { sbp: 148, dbp: 94, weeks: 36, protein: 'ratio', pcr: 0.14, platelets: 210, creatinine: 0.6, astUln: 0.9, headache: false } },
  { l: 'Superimposed, 28 weeks', v: { sbp: 150, dbp: 96, weeks: 28, knownBefore20: true, protein: 'ratio', pcr: 0.42, platelets: 190, creatinine: 0.8, astUln: 1, headache: false } },
  { l: 'Postpartum day 5 seizure', v: { postpartum: true, weeks: 44, sbp: 172, dbp: 108, platelets: 94, astUln: 3, ldh: 700, seizure: true, protein: 'none', headache: true } },
  { l: 'ISSHP would differ', v: { sbp: 146, dbp: 92, weeks: 32, protein: 'ratio', pcr: 0.1, platelets: 132, creatinine: 1.0, astUln: 1.6, headache: false } },
];

function HtnEngine() {
  const [i, setI] = useState<HtnInput>(DEFAULT_INPUT);
  const set = <K extends keyof HtnInput>(k: K, v: HtnInput[K]) => setI((p) => ({ ...p, [k]: v }));
  const v = useMemo(() => diagnose(i), [i]);
  const toneHue = v.tone === 'stop' ? 0 : v.tone === 'warn' ? 35 : v.tone === 'info' ? 205 : 150;
  return (
    <Frame id="htn-engine" title="Diagnosis engine" sub="Enter the visit. It names the diagnosis, shows which criterion fired, says what ISSHP would call it, and gives the delivery week." src={['ht-pb222', 'ht-isshp', 'ht-aafp24']}>
      <Presets items={PRESETS} onPick={(p) => setI({ ...DEFAULT_INPUT, ...p })} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Gestational age" value={i.weeks} min={6} max={44} unit={i.weeks >= 44 ? ' wk (postpartum)' : ' wk'} onChange={(x) => set('weeks', x)} accent={`hsl(${HUE.dx} 70% 50%)`} />
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Systolic" value={i.sbp} min={90} max={220} unit=" mm Hg" onChange={(x) => set('sbp', x)} accent={`hsl(${HUE.dx} 70% 50%)`} />
            <Slider label="Diastolic" value={i.dbp} min={50} max={140} unit=" mm Hg" onChange={(x) => set('dbp', x)} accent={`hsl(${HUE.dx} 70% 50%)`} />
          </div>
          <Segmented label="Readings" value={i.readings === 2 ? 'two' : 'one'} options={[{ v: 'one', l: 'One reading' }, { v: 'two', l: 'Two readings' }]} onChange={(x) => set('readings', x === 'two' ? 2 : 1)} />
          {i.readings === 2 && <Slider label="Hours between them" value={i.hoursApart} min={0} max={12} unit=" h" onChange={(x) => set('hoursApart', x)} />}
          <Segmented label="Urine protein" value={i.protein} options={[{ v: 'none' as ProteinTest, l: 'Not done' }, { v: 'dip1' as ProteinTest, l: 'Dip 1+' }, { v: 'dip2' as ProteinTest, l: 'Dip 2+' }, { v: 'ratio' as ProteinTest, l: 'Ratio' }, { v: 'collection' as ProteinTest, l: '24 h' }]} onChange={(x) => set('protein', x)} />
          {i.protein === 'ratio' && <Slider label="Protein/creatinine" value={i.pcr} min={0} max={3} step={0.02} unit=" mg/mg" onChange={(x) => set('pcr', x)} />}
          {i.protein === 'collection' && <Slider label="24 hour protein" value={i.collection} min={0} max={5000} step={50} unit=" mg" onChange={(x) => set('collection', x)} />}
          <div className="grid grid-cols-2 gap-3">
            <Slider label="Platelets" value={i.platelets} min={10} max={400} unit={" x10\u2079/L"} onChange={(x) => set('platelets', x)} />
            <Slider label="Creatinine" value={i.creatinine} min={0.3} max={4} step={0.1} unit=" mg/dL" onChange={(x) => set('creatinine', x)} />
            <Slider label="Transaminases" value={i.astUln} min={0.4} max={8} step={0.1} unit=" x ULN" onChange={(x) => set('astUln', x)} hint="multiples of your laboratory's upper limit" />
            <Slider label="LDH" value={i.ldh} min={120} max={2500} step={10} unit=" IU/L" onChange={(x) => set('ldh', x)} />
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
            <Toggle label="Hypertension before 20 weeks" on={i.knownBefore20} onChange={(x) => set('knownBefore20', x)} />
            <Toggle label="Already on an antihypertensive" on={i.onDrugBefore20} onChange={(x) => set('onDrugBefore20', x)} />
            <Toggle label="Headache, no response to acetaminophen" on={i.headache} onChange={(x) => set('headache', x)} />
            <Toggle label="Visual symptoms" on={i.visual} onChange={(x) => set('visual', x)} />
            <Toggle label="Right upper quadrant pain" on={i.ruq} onChange={(x) => set('ruq', x)} />
            <Toggle label="Pulmonary edema" on={i.pulmonaryEdema} onChange={(x) => set('pulmonaryEdema', x)} />
            <Toggle label="Seizure" on={i.seizure} onChange={(x) => set('seizure', x)} />
            <Toggle label="Normal pressures at home" on={i.homeNormal} onChange={(x) => set('homeNormal', x)} />
            <Toggle label="After delivery" on={i.postpartum} onChange={(x) => set('postpartum', x)} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Mean arterial pressure" value={`${map(i.sbp, i.dbp)} mm Hg`} />
            <Stat label="Hypertension" value={v.hypertension === 'severe' ? 'Severe range' : v.hypertension === 'range' ? '140/90 or more' : 'Not met'} tone={`hsl(${v.hypertension === 'severe' ? 0 : v.hypertension === 'range' ? 35 : 150} 70% 42%)`} />
          </div>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        <Verdict tone={v.tone} title={v.dx}>
          <div className="mt-1 space-y-2">
            {v.fired.length > 0 && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide opacity-70">Criteria that fired</div>
                <ul className="mt-1 space-y-1">{v.fired.map((c) => <li key={c.label}><b>{c.label}:</b> {c.detail}</li>)}</ul>
              </div>
            )}
            {v.severe.length > 0 && (
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide opacity-70">Severe features present</div>
                <div className="mt-1 flex flex-wrap gap-1">{v.severe.map((s) => <Chip key={s.label} hue={0}>{s.label}</Chip>)}</div>
                <ul className="mt-1 space-y-0.5 text-xs opacity-80">{v.severe.map((s) => <li key={`d${s.label}`}>{s.label}: {s.detail}</li>)}</ul>
              </div>
            )}
            <div><b>Urine:</b> {v.proteinText}</div>
          </div>
        </Verdict>
        <div className="rounded-xl border p-3 text-sm" style={{ borderColor: `hsl(${toneHue} 60% 50% / .35)` }}>
          <Row k="Delivery">{v.delivery}</Row>
          <Row k="Next steps">
            <ul className="space-y-1">{v.next.map((n) => <li key={n} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current opacity-60" />{n}</li>)}</ul>
          </Row>
          <Row k="ISSHP 2021">{v.isshp}</Row>
          <Row k="Magnesium">{v.magnesium ? 'Yes: severe features or eclampsia.' : 'No indication from this picture.'}</Row>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 2. protein-lab ───────────────────────── */

function ProteinLab() {
  const [protein, setProtein] = useState(60);
  const [creat, setCreat] = useState(80);
  const [dip, setDip] = useState<'neg' | 'trace' | 'one' | 'two' | 'three'>('two');
  const [collection, setCollection] = useState(380);
  const ratio = proteinRatio(protein, creat);
  const pos = ratio.mgMg >= 0.3;
  const dipText: Record<typeof dip, string> = {
    neg: 'Negative: no further test needed unless the clinical picture says otherwise.',
    trace: 'Trace: quantify if hypertension is present. It means nothing on its own.',
    one: '1+ is a reason to quantify, not a diagnosis. NICE uses 1+ as its trigger for a ratio.',
    two: '2+ counts as proteinuria only when no quantitative method is available.',
    three: '3+ still gets quantified when a laboratory is available: the amount does not grade severity.',
  };
  const bar = (label: string, value: number, threshold: number, unit: string) => {
    const w = clamp((value / (threshold * 3)) * 100, 0, 100);
    const t = clamp((threshold / (threshold * 3)) * 100, 0, 100);
    const over = value >= threshold;
    return (
      <div>
        <div className="flex items-baseline justify-between text-sm"><span>{label}</span><span className="tabular-nums font-semibold">{value}{unit}</span></div>
        <div className="relative mt-1 h-3 w-full rounded-full bg-muted">
          <div className="absolute inset-y-0 left-0 rounded-full transition-all" style={{ width: `${w}%`, background: `hsl(${over ? 0 : 150} 70% 45%)` }} />
          <div className="absolute inset-y-[-3px] w-0.5 bg-foreground/70" style={{ left: `${t}%` }} />
        </div>
        <div className="mt-0.5 text-xs text-muted-foreground">Threshold {threshold}{unit} {over ? '(reached)' : '(not reached)'}</div>
      </div>
    );
  };
  return (
    <Frame id="protein-lab" title="Which protein test counts" sub="Spot ratio, 24 hour collection and the dipstick, against their thresholds." src={['ht-pb222', 'ht-nice']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Spot urine protein" value={protein} min={0} max={600} step={5} unit=" mg/dL" onChange={setProtein} />
          <Slider label="Spot urine creatinine" value={creat} min={10} max={300} step={5} unit=" mg/dL" onChange={setCreat} />
          <Slider label="24 hour collection" value={collection} min={0} max={5000} step={20} unit=" mg" onChange={setCollection} />
          <Segmented label="Dipstick" value={dip} options={[{ v: 'neg' as const, l: 'Neg' }, { v: 'trace' as const, l: 'Trace' }, { v: 'one' as const, l: '1+' }, { v: 'two' as const, l: '2+' }, { v: 'three' as const, l: '3+' }]} onChange={setDip} />
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Protein/creatinine" value={`${ratio.mgMg} mg/mg`} tone={`hsl(${pos ? 0 : 150} 70% 42%)`} />
            <Stat label="Same ratio, UK units" value={`${ratio.mgMmol} mg/mmol`} />
          </div>
          {bar('Spot ratio', ratio.mgMg, 0.3, ' mg/mg')}
          {bar('24 hour protein', collection, 300, ' mg')}
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={pos || collection >= 300 ? 'warn' : 'ok'} title={pos || collection >= 300 ? 'Proteinuria present' : 'No proteinuria by these tests'}>
          {`${protein} mg/dL divided by ${creat} mg/dL is ${ratio.mgMg} mg/mg, ${pos ? 'at or above' : 'below'} the 0.3 threshold; multiply by 113 for the UK figure of ${ratio.mgMmol} mg/mmol against a threshold of 30. The 24 hour collection is ${collection} mg against 300 mg.`}
        </Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Dipstick:</b> {dipText[dip]}</div>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">Proteinuria is one route into the diagnosis. A severe feature makes preeclampsia with no protein at all, and the amount of protein has not graded severity since 2013.</div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 3. spiral-artery ───────────────────────── */

function SpiralDrawing({ depth }: { depth: number }) {
  const s = spiral(depth);
  const mouthW = 4 + s.depth * 26;                 // drawn width of the vessel mouth
  const jet = 1 - s.depth;                          // 1 = damaging jet, 0 = gentle flow
  const villi = [70, 110, 150, 190, 230, 270];
  return (
    <svg viewBox="0 0 360 230" className="h-auto w-full" role="img" aria-label="Spiral artery conversion and its effect on the intervillous space">
      <title>{`Remodelling ${Math.round(s.depth * 100)}% of the way into the inner third of the myometrium: mouth ${s.mouth} mm, inflow ${s.velocity} cm/s`}</title>
      {/* intervillous space */}
      <rect x={0} y={0} width={360} height={118} rx={8} fill={`hsl(${HUE.placenta} 70% 50% / .10)`} stroke="currentColor" strokeOpacity={0.2} />
      <text x={8} y={14} fontSize={9} fill="currentColor" fontWeight={700}>Intervillous space</text>
      {/* villous trees */}
      {villi.map((x) => {
        const damaged = jet > 0.55 && Math.abs(x - 180) < 70;
        return (
          <g key={`v${x}`} transform={`translate(${x} 20)`} className="transition-all duration-500">
            <path d={`M0 0 L0 ${damaged ? 44 : 62}`} stroke="currentColor" strokeOpacity={damaged ? 0.35 : 0.7} strokeWidth={3} strokeLinecap="round" />
            {[12, 26, 40].map((y, j) => (
              <g key={`b${y}`}>
                <path d={`M0 ${y} L${j % 2 ? -14 : 14} ${y + 10}`} stroke="currentColor" strokeOpacity={damaged ? 0.3 : 0.6} strokeWidth={2} strokeLinecap="round" />
                <circle cx={j % 2 ? -14 : 14} cy={y + 10} r={damaged ? 2 : 3.4} fill={`hsl(200 70% 50% / ${damaged ? 0.4 : 0.85})`} />
              </g>
            ))}
            {damaged && <text x={0} y={-4} fontSize={8} textAnchor="middle" fill="hsl(0 70% 45%)" fontWeight={700}>damaged</text>}
          </g>
        );
      })}
      {/* decidua and myometrium */}
      <rect x={0} y={118} width={360} height={22} fill="hsl(var(--muted))" stroke="currentColor" strokeOpacity={0.3} />
      <text x={8} y={133} fontSize={9} fill="currentColor">Decidua</text>
      <rect x={0} y={140} width={360} height={30} fill={`hsl(${HUE.dx} 40% 50% / .18)`} stroke="currentColor" strokeOpacity={0.25} />
      <text x={8} y={159} fontSize={9} fill="currentColor">Inner third of myometrium</text>
      <rect x={0} y={170} width={360} height={46} fill={`hsl(${HUE.dx} 25% 40% / .22)`} stroke="currentColor" strokeOpacity={0.25} />
      <text x={8} y={192} fontSize={9} fill="currentColor">Outer myometrium</text>
      {/* the artery: funnel at the top, coiled below */}
      <path
        d={`M${180 - mouthW / 2} 118 L${180 - 4} ${140 + (1 - s.depth) * 28} L${180 - 4} 216 L${180 + 4} 216 L${180 + 4} ${140 + (1 - s.depth) * 28} L${180 + mouthW / 2} 118 Z`}
        fill={`hsl(${HUE.severe} 72% 50% / .55)`} stroke={`hsl(${HUE.severe} 72% 42%)`} strokeWidth={1.2} className="transition-all duration-500"
      />
      {/* trophoblast plugs marking how deep conversion reached */}
      {[0.2, 0.5, 0.8].map((f) => {
        const y = 140 + 28 * (1 - f);
        const reached = s.depth >= f;
        return <circle key={`t${f}`} cx={180} cy={y} r={3} fill={reached ? 'hsl(150 60% 42%)' : 'hsl(0 0% 60%)'} />;
      })}
      {/* inflow arrow: long and sharp when unremodelled */}
      <g className="transition-all duration-500">
        <path d={`M180 118 L180 ${118 - 12 - jet * 56}`} stroke={`hsl(${jet > 0.55 ? 0 : 150} 72% 45%)`} strokeWidth={2 + jet * 2} markerEnd="" />
        <path d={`M${175 - jet * 3} ${118 - 10 - jet * 50} L180 ${118 - 16 - jet * 58} L${185 + jet * 3} ${118 - 10 - jet * 50} Z`} fill={`hsl(${jet > 0.55 ? 0 : 150} 72% 45%)`} />
        <text x={190} y={118 - 12 - jet * 50} fontSize={9} fill="currentColor" fontWeight={700}>{s.velocity} cm/s</text>
      </g>
      <text x={352} y={133} fontSize={9} textAnchor="end" fill="currentColor">mouth {s.mouth} mm</text>
    </svg>
  );
}

function SpiralArtery() {
  const [depth, setDepth] = useState(1);
  const s = spiral(depth);
  const rv = ratioVerdict(s.ratio);
  return (
    <Frame id="spiral-artery" title="Spiral artery remodelling" sub="Slide the depth of trophoblast invasion and watch the flow, the markers, the mother's pressure and the fetus respond." src={['ht-burton09', 'ht-jcm26', 'ht-praecis']}>
      <SpiralDrawing depth={depth} />
      <div className="mt-3">
        <Slider label="Depth of remodelling" value={Math.round(depth * 100)} min={0} max={100} unit="%" onChange={(x) => setDepth(x / 100)} hint="100% = conversion into the inner third of the myometrium" accent={`hsl(${HUE.placenta} 70% 50%)`} />
        <Presets items={[{ l: 'Normal pregnancy', v: 1 }, { l: 'Partial', v: 0.45 }, { l: 'Early-onset preeclampsia', v: 0.12 }]} onPick={setDepth} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Vessel mouth" value={`${s.mouth} mm`} />
        <Stat label="Inflow velocity" value={`${s.velocity} cm/s`} tone={`hsl(${s.velocity > 100 ? 0 : 150} 70% 42%)`} />
        <Stat label="Flow per artery" value={`${s.flow} mL/s`} />
        <Stat label="PlGF" value={`${s.plgf} pg/mL`} />
        <Stat label="sFlt-1" value={`${s.sflt} pg/mL`} />
        <Stat label="sFlt-1/PlGF" value={s.ratio} tone={`hsl(${s.ratio >= 40 ? 0 : 150} 70% 42%)`} />
        <Stat label="Maternal systolic" value={`${s.sbp} mm Hg`} tone={`hsl(${s.sbp >= 160 ? 0 : s.sbp >= 140 ? 35 : 150} 70% 42%)`} />
        <Stat label="Fetal weight centile" value={`${s.growth}th`} tone={`hsl(${s.growth < 10 ? 0 : 150} 70% 42%)`} />
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={s.depth < 0.25 ? 'stop' : s.depth < 0.6 ? 'warn' : 'ok'} title={s.label}>
          {s.depth < 0.6
            ? 'A narrow mouth keeps the high-velocity jet, which shears the villi and drives cycles of ischemia and reperfusion. The stressed syncytiotrophoblast sheds sFlt-1, which binds placental growth factor and vascular endothelial growth factor, and the maternal endothelium does the rest.'
            : 'A wide, flaccid mouth turns a high-pressure artery into a low-velocity lake. Total flow changes only modestly in the published model, from about 0.27 to 0.37 mL/s per artery: what changes is the velocity and the pressure the villi see.'}
        </Verdict>
        <Verdict tone={rv.tone} title={`Ratio ${s.ratio}`}>{rv.text}</Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">The anatomy and velocities are measured values from the published model; the marker values move with depth to show direction and scale rather than to report measurements.</div>
      </div>
    </Frame>
  );
}


/* ───────────────────────── 4. bp-emergency ───────────────────────── */

type Scenario = 'plain' | 'asthma' | 'noline';
const SCENARIOS: Record<Scenario, { label: string; blurb: string; block: DrugKey | null; start: [number, number] }> = {
  plain: { label: 'No contraindication', blurb: '31 weeks, preeclampsia, no asthma, intravenous line running.', block: null, start: [176, 114] },
  asthma: { label: 'Moderate asthma', blurb: '32 weeks, preeclampsia, moderate persistent asthma on inhaled steroids.', block: 'labetalol', start: [178, 112] },
  noline: { label: 'No line yet', blurb: '29 weeks, triage, two failed cannulation attempts.', block: 'labetalol', start: [172, 116] },
};

function BpEmergency() {
  const [scn, setScn] = useState<Scenario>('plain');
  const [minute, setMinute] = useState(0);
  const [doses, setDoses] = useState<Dose[]>([]);
  const [playing, setPlaying] = useState(false);
  const sc = SCENARIOS[scn];
  const trace = useMemo(() => bpTrace(scn === 'plain' ? 11 : scn === 'asthma' ? 23 : 37, sc.start[0], sc.start[1], doses, 120), [scn, doses, sc.start]);
  const now = trace[clamp(minute, 0, trace.length - 1)];
  const score = drillScore(doses, sc.block);
  const reset = (next?: Scenario) => { setDoses([]); setMinute(0); setPlaying(false); if (next) setScn(next); };

  useEffect(() => {
    if (!playing) return;
    const t = window.setTimeout(() => {
      if (document.hidden) { setPlaying(false); return; }
      if (minute >= 120) { setPlaying(false); return; }
      setMinute((m) => Math.min(120, m + 1));
    }, 220);
    return () => window.clearTimeout(t);
  }, [playing, minute]);

  const give = (drug: DrugKey) => {
    if (doses.length >= 6) return;
    setDoses([...doses, { minute, drug }]);
  };
  const seen = new Set(doses.map((d) => d.drug));
  const cumulative = (k: DrugKey) => doses.filter((d) => d.drug === k).length;

  return (
    <Frame id="bp-emergency" title="Severe-range drill" sub="The clock starts when the pressure has been severe for 15 minutes. Choose a drug, choose a moment, and watch the trace." src={['ht-pb222', 'ht-aafp24', 'ht-easterling19']}>
      <Segmented label="Patient" value={scn} options={[{ v: 'plain' as Scenario, l: 'No contraindication' }, { v: 'asthma' as Scenario, l: 'Asthma' }, { v: 'noline' as Scenario, l: 'No line' }]} onChange={(x) => reset(x)} />
      <p className="mt-2 text-sm text-muted-foreground">{sc.blurb}</p>
      <div className="mt-3">
        <Plot w={360} h={210} x={[0, 120]} y={[70, 200]} xLabel="minutes since the pressure was confirmed severe" yLabel="mm Hg" xTicks={[0, 30, 60, 90, 120]} yTicks={[80, 100, 120, 140, 160, 180, 200]} title={`Pressure trace, now ${now.sbp}/${now.dbp} at minute ${minute}`}>
          {(sx, sy) => (
            <g>
              <line x1={sx(0)} x2={sx(120)} y1={sy(160)} y2={sy(160)} stroke="hsl(0 72% 50%)" strokeDasharray="4 3" strokeOpacity={0.8} />
              <line x1={sx(0)} x2={sx(120)} y1={sy(140)} y2={sy(140)} stroke="hsl(35 80% 50%)" strokeDasharray="4 3" strokeOpacity={0.8} />
              <rect x={sx(0)} y={sy(200)} width={sx(60) - sx(0)} height={sy(70) - sy(200)} fill="hsl(150 60% 45% / .08)" />
              <text x={sx(2)} y={sy(196)} fontSize={9} fill="currentColor" className="text-muted-foreground">treatment window, 60 min</text>
              <path d={pathOf(trace.slice(0, minute + 1).map((p) => [p.t, p.sbp]), sx, sy)} fill="none" stroke={`hsl(${HUE.severe} 72% 48%)`} strokeWidth={2} />
              <path d={pathOf(trace.slice(0, minute + 1).map((p) => [p.t, p.dbp]), sx, sy)} fill="none" stroke={`hsl(${HUE.dx} 72% 45%)`} strokeWidth={2} strokeDasharray="5 3" />
              {doses.map((d, k) => (
                <g key={`${d.minute}-${d.drug}-${k}`}>
                  <line x1={sx(d.minute)} x2={sx(d.minute)} y1={sy(70)} y2={sy(200)} stroke="currentColor" strokeOpacity={0.35} />
                  <text x={sx(d.minute) + 2} y={sy(76)} fontSize={8} fill="currentColor">{d.drug === 'nifedipine' ? 'nifed' : d.drug.slice(0, 5)}</text>
                </g>
              ))}
              <circle cx={sx(now.t)} cy={sy(now.sbp)} r={3.5} fill={`hsl(${HUE.severe} 72% 48%)`} />
            </g>
          )}
        </Plot>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => { if (minute >= 120) { setMinute(0); } setPlaying(!playing); }} aria-label={playing ? 'Pause the clock' : 'Run the clock'}>
          {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />} {playing ? 'Pause' : 'Run clock'}
        </Button>
        <Button variant="soft" onClick={() => setMinute((m) => Math.min(120, m + 5))}>+5 min</Button>
        <Button variant="soft" onClick={() => setMinute((m) => Math.min(120, m + 15))}>+15 min</Button>
        <Button variant="ghost" onClick={() => reset()}><RotateCcw className="h-4 w-4" /> Reset</Button>
        <span className="ml-auto text-sm tabular-nums"><b>minute {minute}</b> &middot; {now.sbp}/{now.dbp} mm Hg</span>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {DRUGS.map((d) => {
          const blocked = sc.block === d.key;
          const n = cumulative(d.key);
          return (
            <button key={d.key} type="button" onClick={() => give(d.key)}
              className={cn('rounded-xl border p-2.5 text-left text-sm transition hover:border-primary hover:bg-primary/5', blocked && 'border-rose-500/60')}>
              <span className="font-semibold">{d.name}</span>
              <span className="block text-xs text-muted-foreground">{d.route} &middot; {n === 0 ? d.first : d.repeat}</span>
              {blocked && <span className="mt-1 block text-xs font-semibold text-rose-600">Contraindicated here</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone={score.wrongDrug ? 'stop' : score.inWindow ? (now.sbp < 160 && now.dbp < 110 ? 'ok' : 'warn') : minute > 60 ? 'stop' : 'info'}
          title={doses.length === 0 ? `No drug given yet, minute ${minute}` : `${doses.length} dose${doses.length === 1 ? '' : 's'} given, first at minute ${score.first}`}>
          {doses.length === 0
            ? minute > 60 ? 'The window has passed. A severe-range pressure that persists 15 minutes is treated within 30 to 60 minutes: this is the step that prevents maternal stroke.' : 'Choose a drug. Magnesium is not one of them: it prevents seizures, not strokes.'
            : `${score.comment} ${now.sbp < 160 && now.dbp < 110 ? `Pressure is now ${now.sbp}/${now.dbp}, out of the severe range; aim to keep it there rather than drive it low.` : `Pressure is still ${now.sbp}/${now.dbp}: give the next dose at the stated interval.`}`}
        </Verdict>
        {[...seen].map((k) => {
          const d = DRUGS.find((x) => x.key === k);
          if (!d) return null;
          return (
            <div key={`info-${k}`} className="rounded-xl bg-muted/60 p-3 text-sm">
              <b>{d.name}</b> ({d.route}): {d.first}, then {d.repeat}. Maximum {d.max}. Avoid in {d.avoid}.
            </div>
          );
        })}
        <div className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">Trace generated from the chosen doses and their onset times, deterministic for each patient. Give magnesium alongside: in 894 patients, control within 6 hours was reached by 84% on nifedipine retard, 77% on labetalol and 76% on methyldopa, so the drug matters less than the delay.</div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 5. mag-lab ───────────────────────── */

function MagLab() {
  const [weight, setWeight] = useState(72);
  const [creatinine, setCreatinine] = useState(0.8);
  const [loadG, setLoadG] = useState(4);
  const [maintG, setMaintG] = useState(2);
  const [imRoute, setImRoute] = useState(false);
  const [urineLow, setUrineLow] = useState(false);
  const plan = { weight, creatinine, loadG, maintG, imRoute, urineLow };
  const curve = useMemo(() => magCurve(plan, 26), [weight, creatinine, loadG, maintG, imRoute, urineLow]); // eslint-disable-line react-hooks/exhaustive-deps
  const advice = magAdvice(plan);
  const peak = curve.reduce((m, p) => Math.max(m, p.level), 0);
  const units = magnesiumUnits(loadG);
  const tone = advice.css >= 9.6 ? 'stop' : advice.css >= 8.5 ? 'warn' : advice.css >= 4.8 ? 'ok' : 'info';
  return (
    <Frame id="mag-lab" title="Magnesium: dose, level, toxicity" sub="Weight, kidney and regimen in; a level curve with the toxicity bands out." src={['ht-pb222', 'ht-mglabel', 'ht-nice']}>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Weight" value={weight} min={40} max={180} unit=" kg" onChange={setWeight} accent={`hsl(${HUE.mg} 70% 45%)`} />
          <Slider label="Creatinine" value={creatinine} min={0.3} max={3} step={0.1} unit=" mg/dL" onChange={setCreatinine} accent={`hsl(${HUE.mg} 70% 45%)`} />
          <Slider label="Loading dose" value={loadG} min={0} max={10} step={0.5} unit=" g" onChange={setLoadG} hint="4 to 6 g intravenously over 20 to 30 minutes" />
          <Slider label="Maintenance" value={maintG} min={0} max={3} step={0.5} unit=" g/h" onChange={setMaintG} hint="1 to 2 g/h; 1 g/h when the kidney is impaired" />
          <Toggle label="Intramuscular route" on={imRoute} onChange={setImRoute} hint="10 g to start, 5 g in each buttock, then 5 g every 4 h" />
          <Toggle label="Urine under 30 mL/h for over 4 h" on={urineLow} onChange={setUrineLow} />
          <Presets items={[{ l: 'Standard 4 g then 2 g/h', v: { l: 4, m: 2, c: 0.8, i: false } }, { l: 'Renal impairment', v: { l: 4, m: 1, c: 1.4, i: false } }, { l: 'Intramuscular', v: { l: 10, m: 0, c: 0.8, i: true } }, { l: 'Overdose', v: { l: 6, m: 3, c: 1.6, i: false } }]}
            onPick={(v) => { setLoadG(v.l); setMaintG(v.m); setCreatinine(v.c); setImRoute(v.i); }} />
        </div>
        <div className="min-w-0">
          <Plot w={360} h={220} x={[0, 26]} y={[0, 14]} xLabel="hours" yLabel="serum magnesium (mg/dL)" xTicks={[0, 4, 8, 12, 16, 20, 24]} yTicks={[0, 2, 4.8, 9.6, 12, 14]} title={`Projected level: peak ${peak} mg/dL, steady state ${advice.css} mg/dL`}>
            {(sx, sy) => (
              <g>
                {MAG_BANDS.map((b) => (
                  <rect key={b.label} x={sx(0)} y={sy(Math.min(14, b.to))} width={sx(26) - sx(0)} height={Math.max(0, sy(b.from) - sy(Math.min(14, b.to)))} fill={`hsl(${b.hue} 70% 50% / .13)`} />
                ))}
                <text x={sx(0.4)} y={sy(7)} fontSize={9} fill="currentColor" className="text-muted-foreground">therapeutic 4.8 to 9.6</text>
                <text x={sx(0.4)} y={sy(10.6)} fontSize={9} fill="hsl(35 80% 40%)">reflexes lost about 9</text>
                <text x={sx(0.4)} y={sy(13)} fontSize={9} fill="hsl(10 72% 45%)">respiratory depression 12</text>
                <path d={pathOf(curve.map((p) => [p.t, p.level]), sx, sy)} fill="none" stroke={`hsl(${HUE.mg} 72% 40%)`} strokeWidth={2.4} />
              </g>
            )}
          </Plot>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Stat label="Steady state" value={`${advice.css} mg/dL`} tone={`hsl(${advice.css >= 9.6 ? 0 : advice.css >= 4.8 ? 150 : 205} 70% 42%)`} />
            <Stat label="Peak after the load" value={`${peak} mg/dL`} />
            <Stat label={`Load, ${loadG} g`} value={`${units.mmol} mmol`} />
            <Stat label="Same load" value={`${units.mEq} mEq`} />
          </div>
        </div>
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={tone} title={`Projected steady state ${advice.css} mg/dL${advice.renal ? ', with renal impairment' : ''}`}>
          <ul className="space-y-1">{advice.notes.map((n) => <li key={n} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-current opacity-60" />{n}</li>)}</ul>
        </Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">1 g of magnesium sulfate = 98.6 mg of elemental magnesium = 4.06 mmol = 8.12 mEq. Divide mg/dL by 2.43 for mmol/L, so 4.8 to 9.6 mg/dL is about 2.0 to 4.0 mmol/L.</div>
        <div className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">The curve is a one-compartment model scaled to weight and creatinine, anchored on the levels in the package insert and the bulletin. Use it to see the shape of the problem, not to dose a patient: reflexes, respiratory rate and urine output are the monitor.</div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 6. hellp-lookalikes ───────────────────────── */

function HellpLookalikes() {
  const [l, setL] = useState<TmaLabs>(DEFAULT_TMA);
  const set = <K extends keyof TmaLabs>(k: K, v: TmaLabs[K]) => setL((p) => ({ ...p, [k]: v }));
  const ranked = rankTma(l);
  const top = ranked[0];
  const tenn = tennesseeHellp(l.platelets, Math.round(l.astUln * 35), l.ldh);
  const miss = mississippiClass(l.platelets, Math.round(l.astUln * 35), l.ldh);
  const maxScore = Math.max(1, ...ranked.map((r) => r.score));
  return (
    <Frame id="hellp-lookalikes" title="HELLP and its look-alikes" sub="Eight numbers decide between HELLP, TTP, complement disease, acute fatty liver and a benign low count." src={['ht-hellp09', 'ht-tma21', 'ht-swansea']}>
      <Presets items={[
        { l: 'Classic HELLP', v: DEFAULT_TMA },
        { l: 'Acquired TTP', v: { ...DEFAULT_TMA, platelets: 14, ldh: 2200, astUln: 1.2, adamts13: 4, hypertension: true } },
        { l: 'Complement TMA', v: { ...DEFAULT_TMA, platelets: 70, creatinine: 2.6, astUln: 1.1, adamts13: 65, postpartumDays: 3 } },
        { l: 'Acute fatty liver', v: { ...DEFAULT_TMA, platelets: 90, glucose: 54, ammonia: 70, inr: 1.9, creatinine: 2.0, hypertension: false, astUln: 6 } },
        { l: 'Gestational thrombocytopenia', v: { ...DEFAULT_TMA, platelets: 105, ldh: 300, astUln: 1, hypertension: false } },
      ]} onPick={setL} />
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Platelets" value={l.platelets} min={5} max={250} unit={" x10\u2079/L"} onChange={(x) => set('platelets', x)} />
          <Slider label="LDH" value={l.ldh} min={150} max={3000} step={10} unit=" IU/L" onChange={(x) => set('ldh', x)} />
          <Slider label="Transaminases" value={l.astUln} min={0.5} max={10} step={0.1} unit=" x ULN" onChange={(x) => set('astUln', x)} />
          <Slider label="Creatinine" value={l.creatinine} min={0.4} max={5} step={0.1} unit=" mg/dL" onChange={(x) => set('creatinine', x)} />
          <Slider label="Glucose" value={l.glucose} min={30} max={160} unit=" mg/dL" onChange={(x) => set('glucose', x)} />
        </div>
        <div className="min-w-0 space-y-3">
          <Slider label="Ammonia" value={l.ammonia} min={10} max={160} unit={" \u00b5mol/L"} onChange={(x) => set('ammonia', x)} />
          <Slider label="ADAMTS13 activity" value={l.adamts13} min={0} max={120} unit="%" onChange={(x) => set('adamts13', x)} />
          <Slider label="INR" value={l.inr} min={0.8} max={3} step={0.1} unit="" onChange={(x) => set('inr', x)} />
          <Slider label="Days after birth" value={l.postpartumDays} min={0} max={10} unit={l.postpartumDays === 0 ? ' (undelivered)' : ' d'} onChange={(x) => set('postpartumDays', x)} />
          <Toggle label="Hypertension present" on={l.hypertension} onChange={(x) => set('hypertension', x)} />
        </div>
      </div>
      <div className="mt-4 space-y-2" aria-live="polite">
        <Verdict tone={top.score <= 1 ? 'info' : 'warn'} title={top.score <= 1 ? 'No pattern stands out: widen the differential' : `Most consistent: ${top.name}`}>
          {top.score <= 1 ? 'None of these fits well. Check the film, the antiglobulin test, fibrinogen, antiphospholipid antibodies and the drug chart before settling on a diagnosis.' : top.action}
        </Verdict>
        <div className="space-y-1.5">
          {ranked.map((r) => (
            <div key={r.name} className="rounded-xl border p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{r.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">fit {Math.max(0, r.score)}</span>
              </div>
              <div className="mt-1 h-2 w-full rounded-full bg-muted">
                <div className="h-2 rounded-full transition-all" style={{ width: `${clamp((Math.max(0, r.score) / maxScore) * 100, 2, 100)}%`, background: `hsl(${r.name.startsWith('HELLP') ? 0 : r.name.includes('TTP') ? 280 : r.name.includes('Complement') ? 205 : r.name.includes('fatty') ? 40 : 150} 70% 48%)` }} />
              </div>
              {r.why.length > 0 && <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">{r.why.map((w) => <li key={w}>{w}</li>)}</ul>}
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          <b>Tennessee criteria:</b> {tenn.met} of 3 met ({tenn.items.map((x) => `${x.label.split(' ')[0]} ${x.ok ? 'yes' : 'no'}`).join(', ')}). <b>Mississippi:</b> {miss === 0 ? 'no class met' : `class ${miss}`}.
        </div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 7. aspirin-check ───────────────────────── */

function AspirinCheck() {
  const [sel, setSel] = useState<string[]>(['nullip', 'bmi']);
  const [weeks, setWeeks] = useState(13);
  const v = aspirinVerdict(sel, weeks);
  const toggle = (id: string) => setSel((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <Frame id="aspirin-check" title="Does she need aspirin" sub="Tick the history. One high-risk factor, or two moderate, is the whole rule." src={['ht-uspstf21', 'ht-pb222', 'ht-aspre']}>
      <div className="grid gap-3 sm:grid-cols-2">
        {(['high', 'moderate'] as const).map((tier) => (
          <div key={tier}>
            <div className="mb-1 text-sm font-semibold">{tier === 'high' ? 'High risk (one is enough)' : 'Moderate risk (two or more)'}</div>
            <div className="space-y-1.5">
              {ASPIRIN_RISK.filter((r) => r.tier === tier).map((r) => (
                <button key={r.id} type="button" role="checkbox" aria-checked={sel.includes(r.id)} onClick={() => toggle(r.id)}
                  className={cn('flex w-full items-start gap-2 rounded-xl border p-2 text-left text-sm transition', sel.includes(r.id) ? 'border-primary bg-primary/10' : 'hover:bg-muted')}>
                  <span className={cn('mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold', sel.includes(r.id) && 'bg-primary text-primary-foreground')}>{sel.includes(r.id) ? '\u2713' : ''}</span>
                  <span>{r.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3"><Slider label="Gestational age today" value={weeks} min={5} max={36} unit=" wk" onChange={setWeeks} accent={`hsl(${HUE.prevent} 70% 45%)`} /></div>
      <div className="mt-3 space-y-2">
        <Verdict tone={v.give ? 'ok' : sel.length ? 'info' : 'info'} title={v.give ? 'Aspirin indicated' : 'Aspirin not indicated'}>
          <div className="space-y-1">
            <div>{v.rule}</div>
            <div><b>Dose:</b> {v.dose}</div>
            <div><b>Timing:</b> {v.timing}</div>
          </div>
        </Verdict>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="High-risk factors" value={v.high} />
          <Stat label="Moderate factors" value={v.mod} />
          <Stat label="Preeclampsia" value="RR 0.85" />
          <Stat label="Perinatal death" value="RR 0.79" />
        </div>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">Pooled effect in at-risk populations: preeclampsia 0.85 (0.75 to 0.95), preterm birth 0.80 (0.67 to 0.95), small for gestational age 0.82 (0.68 to 0.99), perinatal death 0.79 (0.66 to 0.96), with no increase in abruption or postpartum hemorrhage. ASPRE, using 150 mg at night from 11 to 14 weeks in patients chosen by first-trimester screening, cut preterm preeclampsia from 4.3% to 1.6%.</div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 8. chap-lab ───────────────────────── */

function ChapLab() {
  const [idx, setIdx] = useState(0);
  const cell = CHAP[clamp(idx, 0, CHAP.length - 1)];
  const dots = (pct: number, hue: number) => (
    <div className="grid grid-cols-10 gap-1" aria-hidden>
      {Array.from({ length: 100 }, (_, k) => (
        <span key={k} className="aspect-square rounded-[2px]" style={{ background: k < Math.round(pct) ? `hsl(${hue} 70% 48%)` : 'hsl(var(--muted))' }} />
      ))}
    </div>
  );
  const n = chapNnt(cell);
  const harm = cell.treated > cell.control;
  return (
    <Frame id="chap-lab" title="CHAP, one hundred patients at a time" sub="Treating mild chronic hypertension to below 140/90: each square is one patient in 100." src={['ht-chap']}>
      <Segmented label="Outcome" value={String(idx)} options={CHAP.map((c, k) => ({ v: String(k), l: c.outcome.split(' ')[0] + (k === 3 ? ' weight' : k === 4 ? ' maternal' : k === 5 ? ' neonatal' : '') }))} onChange={(x) => setIdx(Number(x))} />
      <p className="mt-2 text-sm font-medium">{cell.outcome}</p>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-1 flex items-baseline justify-between text-sm"><span className="font-semibold">No treatment until 160/105</span><span className="tabular-nums">{cell.control}%</span></div>
          {dots(cell.control, 0)}
        </div>
        <div className="min-w-0">
          <div className="mb-1 flex items-baseline justify-between text-sm"><span className="font-semibold">Target below 140/90</span><span className="tabular-nums">{cell.treated}%</span></div>
          {dots(cell.treated, 150)}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Absolute difference" value={`${Math.abs(Math.round((cell.control - cell.treated) * 10) / 10)} per 100`} tone={`hsl(${harm ? 35 : 150} 70% 42%)`} />
        <Stat label={harm ? 'Number needed to harm' : 'Number needed to treat'} value={Number.isFinite(n) ? n : `${nnt(cell.treated / 100, cell.control / 100)}`} />
        <Stat label="Effect" value={cell.rr.replace('adjusted risk ratio ', 'aRR ').replace('risk ratio ', 'RR ')} />
      </div>
      <div className="mt-3 space-y-2">
        <Verdict tone={harm ? 'info' : 'ok'} title={harm ? 'The safety outcome' : 'Benefit of treating'}>
          {harm
            ? 'Birth weight below the 10th percentile was the fear that kept mild chronic hypertension untreated for decades: 11.2% against 10.4%, adjusted risk ratio 1.04 (0.82 to 1.31). The confidence interval crosses 1, and this is the result that changed practice.'
            : `In 2408 patients, ${cell.control}% of untreated patients had this outcome against ${cell.treated}% treated to below 140/90. First-line drugs were labetalol and extended-release nifedipine.`}
        </Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">The control group was not untreated throughout: treatment started if the pressure reached 160 systolic or 105 diastolic. The trial compares two thresholds, not treatment against nothing.</div>
      </div>
    </Frame>
  );
}

/* ───────────────────────── 9. postpartum-bp ───────────────────────── */

function PostpartumBp() {
  const [peak, setPeak] = useState(162);
  const [treatDay, setTreatDay] = useState(0);
  const [day, setDay] = useState(5);
  const treated = treatDay > 0 ? treatDay : null;
  const curve = useMemo(() => ppCurve(peak, treated, 14), [peak, treated]);
  const here = curve[clamp(day, 0, curve.length - 1)];
  const act = ppAction(here.sbp, here.dbp, here.day);
  const firstOver = curve.find((p) => p.sbp >= 150 || p.dbp >= 100);
  return (
    <Frame id="postpartum-bp" title="The postpartum pressure curve" sub="Pressure peaks on days 3 to 6, when the patient is at home. Tap a day to see what to do." src={['ht-ppcare', 'ht-pb222', 'ht-furosemide', 'ht-pophht']}>
      <Plot w={360} h={210} x={[0, 14]} y={[90, 190]} xLabel="days after birth" yLabel="mm Hg" xTicks={[0, 2, 4, 6, 8, 10, 12, 14]} yTicks={[100, 120, 140, 150, 160, 180]} title={`Day ${here.day}: ${here.sbp}/${here.dbp} mm Hg`}>
        {(sx, sy) => (
          <g>
            <rect x={sx(3)} y={sy(190)} width={sx(6) - sx(3)} height={sy(90) - sy(190)} fill={`hsl(${HUE.prevent} 70% 50% / .12)`} />
            <text x={sx(3.1)} y={sy(186)} fontSize={9} fill="currentColor" className="text-muted-foreground">days 3 to 6</text>
            <line x1={sx(0)} x2={sx(14)} y1={sy(150)} y2={sy(150)} stroke="hsl(35 80% 50%)" strokeDasharray="4 3" />
            <line x1={sx(0)} x2={sx(14)} y1={sy(160)} y2={sy(160)} stroke="hsl(0 72% 50%)" strokeDasharray="4 3" />
            <text x={sx(10.4)} y={sy(151)} fontSize={9} fill="hsl(35 80% 40%)">treat at 150</text>
            <text x={sx(10.4)} y={sy(162)} fontSize={9} fill="hsl(0 72% 45%)">severe 160</text>
            <path d={pathOf(curve.map((p) => [p.day, p.sbp]), sx, sy)} fill="none" stroke={`hsl(${HUE.severe} 72% 48%)`} strokeWidth={2.4} />
            <path d={pathOf(curve.map((p) => [p.day, p.dbp]), sx, sy)} fill="none" stroke={`hsl(${HUE.dx} 72% 45%)`} strokeWidth={2} strokeDasharray="5 3" />
            {treated !== null && <line x1={sx(treated)} x2={sx(treated)} y1={sy(90)} y2={sy(190)} stroke="hsl(150 60% 40%)" strokeWidth={1.5} />}
            <circle cx={sx(here.day)} cy={sy(here.sbp)} r={4} fill={`hsl(${HUE.severe} 72% 48%)`} />
          </g>
        )}
      </Plot>
      <div className="mt-2 flex flex-wrap gap-1">
        {curve.map((p) => (
          <button key={p.day} type="button" onClick={() => setDay(p.day)} aria-label={`Day ${p.day}, ${p.sbp} over ${p.dbp}`}
            className={cn('rounded-lg border px-2 py-1 text-xs tabular-nums transition', p.day === day ? 'border-primary bg-primary/10 font-semibold' : 'hover:bg-muted')}>
            d{p.day}<span className="block text-[10px] text-muted-foreground">{p.sbp}</span>
          </button>
        ))}
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Slider label="Peak systolic reached" value={peak} min={130} max={190} unit=" mm Hg" onChange={setPeak} accent={`hsl(${HUE.severe} 70% 48%)`} />
        <Slider label="Day treatment started" value={treatDay} min={0} max={10} unit={treatDay === 0 ? ' (untreated)' : ''} onChange={setTreatDay} accent="hsl(150 60% 40%)" />
      </div>
      <div className="mt-3 space-y-2" aria-live="polite">
        <Verdict tone={act.tone} title={`Day ${here.day}: ${here.sbp}/${here.dbp} mm Hg`}>{act.text}</Verdict>
        <div className="rounded-xl bg-muted/60 p-3 text-sm">
          {firstOver
            ? `On this curve the pressure first reaches the treatment threshold on day ${firstOver.day}. A patient discharged on day 2 with a normal reading needs the 72 hour and 7 to 10 day checks to catch it.`
            : 'This curve stays below 150/100 throughout, which is the reassuring version. The checks at 72 hours and 7 to 10 days are still what prove it.'}
        </div>
        <div className="rounded-xl bg-muted/60 p-3 text-sm"><b>Two trials to quote:</b> furosemide 20 mg daily for 5 days cut persistent hypertension at day 7 from 14% to 6% (adjusted risk ratio 0.40, 0.20 to 0.81); self-monitoring with physician-guided titration (POP-HT) left 24 hour diastolic pressure 5.8 mm Hg lower at 9 months.</div>
      </div>
    </Frame>
  );
}

export const TOOLS_HT: Record<string, () => ReactElement> = {
  'htn-engine': () => <HtnEngine />,
  'protein-lab': () => <ProteinLab />,
  'spiral-artery': () => <SpiralArtery />,
  'bp-emergency': () => <BpEmergency />,
  'mag-lab': () => <MagLab />,
  'hellp-lookalikes': () => <HellpLookalikes />,
  'aspirin-check': () => <AspirinCheck />,
  'chap-lab': () => <ChapLab />,
  'postpartum-bp': () => <PostpartumBp />,
};
