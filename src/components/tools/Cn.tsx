/* eslint-disable react-refresh/only-export-components */
import { useMemo, useState, type ReactElement, type ReactNode } from 'react';
import { Heart, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import {
  CAT_TEXT, CLOTS, CONCEIVE, CONDS, DELAY, DEVICES, FAIL, PACKS, STARTS,
  backupDays, clamp, consentOk, cumulative, dmpaLate, ec, lasts, mec, oneExtra, patchRing, perThousand, pillRule, regret,
  type Cat, type EcIn, type Feeding, type MecIn, type Pack, type StartMethod,
} from '@/lib/clinical/cn';

const CAT_HUE: Record<Cat, number> = { 1: 150, 2: 85, 3: 35, 4: 350 };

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
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn('rounded-full border px-2.5 py-1 text-left text-xs transition', on ? 'border-primary bg-primary/15 font-semibold' : 'hover:bg-muted')}>{on ? '✓ ' : ''}{children}</button>
  );
}

/* ───────────── 1. mec-engine ───────────── */

const MEC0: MecIn = { age: 28, cigs: 0, feeding: 'none', days: 24, vteRisk: false, conds: ['aura'], using: false, nullip: false };
const MEC_PRESETS: { l: string; v: MecIn }[] = [
  { l: 'Migraine with aura', v: MEC0 },
  { l: '36, smokes 20 a day, BP 148/92', v: { ...MEC0, age: 36, cigs: 20, conds: ['htn1'] } },
  { l: '24 days after cesarean, breastfeeding', v: { ...MEC0, age: 33, feeding: 'breast', vteRisk: true, conds: ['obese'] } },
  { l: '16, sickle cell', v: { ...MEC0, age: 16, nullip: true, conds: ['sickle', 'heavy'] } },
  { l: 'Lupus with antibodies', v: { ...MEC0, age: 30, conds: ['apla'] } },
];
const GROUPS = [...new Set(CONDS.map((c) => c.group))];

function MecEngine() {
  const [s, setS] = useState<MecIn>(MEC0);
  const [grp, setGrp] = useState(GROUPS[0]);
  const [open, setOpen] = useState<string>('chc');
  const rows = mec(s);
  const flip = (id: string) => setS((p) => ({ ...p, conds: p.conds.includes(id) ? p.conds.filter((x) => x !== id) : [...p.conds, id] }));
  const sel = rows.find((r) => r.id === open) ?? rows[0];
  const best = rows.filter((r) => r.cat <= 2);
  return (
    <Frame id="mec-engine" title="Eligibility engine" sub="Describe her. Every method gets its CDC category and the condition that set it." src={['cn-mec', 'cn-mecnew', 'cn-cdcfail']}>
      <Presets items={MEC_PRESETS} onPick={(v) => { setS(v); setOpen('chc'); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Age" value={s.age} min={12} max={54} unit=" years" onChange={(age) => setS({ ...s, age })} />
          <Segmented label="Cigarettes a day" value={String(s.cigs)} options={[{ v: '0', l: 'None' }, { v: '10', l: 'Under 15' }, { v: '20', l: '15 or more' }]} onChange={(v) => setS({ ...s, cigs: Number(v) as MecIn['cigs'] })} />
          <Segmented<Feeding> label="Recent birth" value={s.feeding} options={[{ v: 'none', l: 'No' }, { v: 'breast', l: 'Breastfeeding' }, { v: 'formula', l: 'Formula' }]} onChange={(feeding) => setS({ ...s, feeding })} />
          {s.feeding !== 'none' && (
            <>
              <Slider label="Days since birth" value={s.days} min={0} max={90} onChange={(days) => setS({ ...s, days })} hint="Steps at 21, 28, 30 and 42 days" />
              <Toggle label="Other clot risk factors" on={s.vteRisk} onChange={(vteRisk) => setS({ ...s, vteRisk })} hint="Age 35+, past clot, transfusion, BMI 30+, hemorrhage, cesarean, preeclampsia, smoking, immobility" />
            </>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Never given birth" on={s.nullip} onChange={(nullip) => setS({ ...s, nullip })} />
            <Toggle label="Already using it" on={s.using} onChange={(using) => setS({ ...s, using })} hint="Shows the continuation category" />
          </div>
          <div>
            <div className="mb-1 text-sm font-medium">Conditions</div>
            <div className="mb-2 flex flex-wrap gap-1">
              {GROUPS.map((g) => { const n = CONDS.filter((c) => c.group === g && s.conds.includes(c.id)).length; return (
                <button key={g} type="button" onClick={() => setGrp(g)} aria-pressed={grp === g} className={cn('rounded-lg px-2 py-1 text-xs font-medium', grp === g ? 'bg-foreground text-background' : 'bg-muted text-muted-foreground')}>{g}{n ? ` (${n})` : ''}</button>
              ); })}
            </div>
            <div className="flex flex-wrap gap-1.5">{CONDS.filter((c) => c.group === grp).map((c) => <Chip key={c.id} on={s.conds.includes(c.id)} onClick={() => flip(c.id)}>{c.label}</Chip>)}</div>
            {s.conds.length > 0 && <button type="button" className="mt-2 text-xs underline" onClick={() => setS({ ...s, conds: [] })}>Clear conditions</button>}
          </div>
        </div>
        <div className="min-w-0 space-y-2" aria-live="polite">
          {rows.map((r) => (
            <button key={r.id} type="button" onClick={() => setOpen(r.id)} aria-pressed={sel.id === r.id} className={cn('flex w-full items-center gap-3 rounded-xl border p-2 text-left transition', sel.id === r.id && 'ring-2 ring-primary')} style={{ background: `hsl(${CAT_HUE[r.cat]} 70% 50% / .12)` }}>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-lg font-bold text-white" style={{ background: `hsl(${CAT_HUE[r.cat]} 65% 36%)` }}>{r.cat}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{r.name}</span>
                <span className="block text-xs text-muted-foreground">{r.setBy.length ? `Set by: ${r.setBy.map((x) => x.label).join('; ')}` : 'Nothing on her list restricts it'}</span>
              </span>
              <span className="shrink-0 text-right text-xs"><b className="block tabular-nums">{r.typical}</b><span className="text-muted-foreground">fail, year 1</span></span>
            </button>
          ))}
          <Verdict tone={sel.cat <= 2 ? 'ok' : sel.cat === 3 ? 'warn' : 'stop'} title={`${sel.name}: category ${sel.cat}, ${CAT_TEXT[sel.cat].toLowerCase()}`}>
            {sel.setBy.length ? <ul className="space-y-1">{sel.setBy.map((x) => <li key={x.label}><b>{x.label}.</b> {x.why}</li>)}</ul> : 'No restriction from anything entered. Her preference decides.'}
          </Verdict>
          <p className="text-sm">{best.length} of 6 method groups are category 1 or 2 for her. Condoms and vaginal gel are not restricted by the conditions here and can be added to any method. The worst single category is the starting point when she has several conditions. Two 3s together can deserve more caution than one.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 2. failure-lab ───────────── */

/** 1,000 dots in a 50 x 20 grid, drawn as three paths. */
function Dots({ perfect, typical }: { perfect: number; typical: number }) {
  const p = Math.round(clamp(perfect, 0, 1000)); const t = Math.max(p, Math.round(clamp(typical, 0, 1000)));
  const seg = (a: number, b: number) => { let d = ''; for (let i = a; i < b; i++) d += `M${(i % 50) * 7 + 5} ${Math.floor(i / 50) * 7 + 5}h.01`; return d; };
  return (
    <svg viewBox="0 0 353 143" className="h-auto w-full" role="img" aria-label={`Of 1,000 users, ${t} conceive with typical use and ${p} with perfect use`}>
      <title>{`Of 1,000 users, ${t} conceive with typical use and ${p} with perfect use`}</title>
      <path d={seg(t, 1000)} stroke="currentColor" strokeOpacity={0.18} strokeWidth={5} strokeLinecap="round" />
      <path d={seg(p, t)} stroke="hsl(35 85% 52%)" strokeWidth={5} strokeLinecap="round" />
      <path d={seg(0, p)} stroke="hsl(350 75% 48%)" strokeWidth={5} strokeLinecap="round" />
    </svg>
  );
}
function FailureLab() {
  const [a, setA] = useState('pill'); const [b, setB] = useState('lng'); const [yrs, setYrs] = useState(5);
  const A = FAIL.find((f) => f.id === a) ?? FAIL[0]; const B = FAIL.find((f) => f.id === b) ?? FAIL[0];
  const top = Math.max(cumulative(A.typical, 15), cumulative(B.typical, 15)) * 1000;
  const yMax = top > 500 ? 1000 : top > 200 ? 500 : top > 100 ? 200 : top > 40 ? 100 : 40;
  const line = (p: number): [number, number][] => Array.from({ length: 16 }, (_, i) => [i, perThousand(p, i)]);
  return (
    <Frame id="failure-lab" title="Failure over the years" sub="One year looks small. Follow 1,000 users for as long as they need the method." src={['cn-cdcfail', 'cn-trussell', 'cn-schwarz']}>
      <div className="grid gap-3 sm:grid-cols-2">
        {([[a, setA, 'Method A'], [b, setB, 'Method B']] as const).map(([v, set, l]) => (
          <label key={l} className="block text-sm"><span className="font-medium">{l}</span>
            <select value={v} onChange={(e) => set(e.target.value)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2">{FAIL.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
          </label>
        ))}
      </div>
      <div className="mt-3"><Slider label="Years of use" value={yrs} min={1} max={15} onChange={setYrs} /></div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {[A, B].map((m, k) => (
          <div key={k} className="min-w-0 rounded-xl border p-3">
            <div className="flex items-baseline justify-between gap-2"><b className="text-sm">{m.name}</b><span className="text-xs text-muted-foreground">after {yrs} year{yrs > 1 ? 's' : ''}</span></div>
            <Dots perfect={perThousand(m.perfect, yrs)} typical={perThousand(m.typical, yrs)} />
            <div className="mt-1 grid grid-cols-2 gap-2"><Stat label="Typical use" value={`${Math.round(perThousand(m.typical, yrs))}`} tone="hsl(35 85% 42%)" /><Stat label="Perfect use" value={`${Math.round(perThousand(m.perfect, yrs))}`} tone="hsl(350 75% 48%)" /></div>
            <p className="mt-2 text-xs text-muted-foreground">{m.note}</p>
          </div>
        ))}
      </div>
      <Plot h={210} x={[0, 15]} y={[0, yMax]} xTicks={[0, 5, 10, 15]} yTicks={[0, yMax / 2, yMax]} xLabel="Years" yLabel="Pregnant per 1,000" title={`Cumulative pregnancies per 1,000 users of ${A.name} and ${B.name}`}>
        {(sx, sy) => (
          <g fill="none" strokeWidth={2.2}>
            {[{ m: A, h: 215 }, { m: B, h: 125 }].map(({ m, h }, k) => (
              <g key={k} stroke={`hsl(${h} 65% 45%)`}><path d={pathOf(line(m.typical), sx, sy)} /><path d={pathOf(line(m.perfect), sx, sy)} strokeDasharray="4 4" /></g>
            ))}
            <line x1={sx(yrs)} x2={sx(yrs)} y1={sy(0)} y2={sy(yMax)} stroke="currentColor" strokeOpacity={0.4} />
          </g>
        )}
      </Plot>
      <p className="text-xs"><b style={{ color: 'hsl(215 65% 45%)' }}>Blue: {A.name}.</b> <b style={{ color: 'hsl(125 65% 35%)' }}>Green: {B.name}.</b> Solid is typical use, dashed is perfect use.</p>
      <Verdict tone="info" title={`${A.name}, typical use: 1 - (1 - ${A.typical}/100)^${yrs} = ${(cumulative(A.typical, yrs) * 100).toFixed(1)}%`}>The formula keeps the first-year risk constant. Real risk falls as the users most likely to slip leave the group, so read long spans as an upper estimate. The gap between solid and dashed is the part that depends on remembering.</Verdict>
    </Frame>
  );
}

/* ───────────── 3. clot-risk ───────────── */

function Grid10k({ lo, hi, name }: { lo: number; hi: number; name: string }) {
  const id = `cn-g-${name.replace(/[^a-z]/gi, '')}`;
  const sq = (a: number, b: number) => { let d = ''; for (let i = a; i < b; i++) d += `M${(i % 100) * 3} ${Math.floor(i / 100) * 3}h2.6v2.6h-2.6z`; return d; };
  return (
    <svg viewBox="0 0 300 300" className="h-auto w-full" role="img" aria-label={`${name}: ${lo} to ${hi} of 10,000 women have a clot in a year`}>
      <title>{`${name}: ${lo} to ${hi} of 10,000 women have a clot in a year`}</title>
      <defs><pattern id={id} width={3} height={3} patternUnits="userSpaceOnUse"><rect width={2} height={2} fill="currentColor" fillOpacity={0.14} /></pattern></defs>
      <rect width={300} height={300} fill={`url(#${id})`} />
      <path d={sq(lo, hi)} fill="hsl(35 90% 52%)" /><path d={sq(0, lo)} fill="hsl(350 78% 46%)" />
    </svg>
  );
}
function ClotRisk() {
  const [l, setL] = useState('lngpill'); const [r, setR] = useState('pp');
  const pick = (id: string) => CLOTS.find((c) => c.id === id) ?? CLOTS[0];
  return (
    <Frame id="clot-risk" title="Clots in 10,000 women" sub="Each square is one woman followed for a year. Red is the low end of the range, amber the rest." src={['cn-ema', 'cn-asrmvte', 'cn-lidegaard']}>
      <Presets items={[{ l: 'Pill against pregnancy', v: ['lngpill', 'preg'] }, { l: 'No hormones against pill', v: ['base', 'lngpill'] }, { l: 'Two kinds of pill', v: ['lngpill', 'drsp'] }, { l: 'Pill against after birth', v: ['drsp', 'pp'] }]} onPick={([x, y]) => { setL(x); setR(y); }} />
      <div className="grid gap-4 sm:grid-cols-2">
        {([[l, setL, 'Left group'], [r, setR, 'Right group']] as const).map(([v, set, lab]) => { const g = pick(v); return (
          <div key={lab} className="min-w-0 space-y-2">
            <select aria-label={lab} value={v} onChange={(e) => set(e.target.value)} className="w-full rounded-xl border bg-background px-3 py-2 text-sm">{CLOTS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <Grid10k lo={g.lo} hi={g.hi} name={g.name} />
            <Stat label="Clots per 10,000 women a year" value={`${g.lo} to ${g.hi}`} tone="hsl(350 70% 46%)" />
            <p className="text-sm">{g.note}</p>
          </div>
        ); })}
      </div>
      <h4 className="mt-4 text-sm font-semibold">All groups on one scale</h4>
      <div className="mt-1 space-y-1">
        {CLOTS.map((c) => (
          <div key={c.id} className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)_3.6rem] items-center gap-2 text-xs">
            <span>{c.name}</span>
            <span className="relative h-3 rounded-full bg-muted"><span className="absolute h-3 rounded-full" style={{ left: `${(c.lo / 65) * 100}%`, width: `${Math.max(2, ((c.hi - c.lo) / 65) * 100)}%`, background: c.id === l || c.id === r ? 'hsl(350 75% 48%)' : 'hsl(350 40% 62%)' }} /></span>
            <span className="text-right tabular-nums">{c.lo} to {c.hi}</span>
          </div>
        ))}
      </div>
      <div className="mt-3">
        <Verdict tone="info" title={pick(l).hi > 5 ? `${pick(l).name}: one extra clot for every ${oneExtra(pick(l).hi).toLocaleString('en-US')} to ${oneExtra(pick(l).lo).toLocaleString('en-US')} women a year` : `${pick(l).name}: no added clots to count`}>
          Extra clots = group rate minus the baseline of about 2 per 10,000. The first year of use carries the most risk. Factor V Leiden, a past clot, surgery with immobility and the weeks after birth raise it further, which is why the CDC gives those conditions a 3 or 4 for estrogen.
        </Verdict>
      </div>
    </Frame>
  );
}

/* ───────────── 4. missed-pill ───────────── */

interface PillState { pack: Pack; today: number; late: number; missed: number[]; sex: number[] }
const PILL_PRESETS: { l: string; v: PillState }[] = [
  { l: 'Two missed in week 1', v: { pack: 'coc24', today: 4, late: 0, missed: [2, 3], sex: [3] } },
  { l: 'One missed', v: { pack: 'coc21', today: 11, late: 0, missed: [10], sex: [9] } },
  { l: 'Pills 18 and 19 missed', v: { pack: 'coc21', today: 20, late: 0, missed: [18, 19], sex: [17] } },
  { l: 'Norethindrone 5 h late', v: { pack: 'neta', today: 12, late: 5, missed: [], sex: [11] } },
  { l: 'Drospirenone 5 h late', v: { pack: 'drsp', today: 12, late: 5, missed: [], sex: [11] } },
];
function MissedPill() {
  const [s, setS] = useState<PillState>(PILL_PRESETS[0].v);
  const [mode, setMode] = useState<'pill' | 'sex'>('pill');
  const P = PACKS[s.pack];
  const r = pillRule(s);
  const tap = (d: number) => setS((p) => {
    if (mode === 'sex') return d > p.today ? p : { ...p, sex: p.sex.includes(d) ? p.sex.filter((x) => x !== d) : [...p.sex, d] };
    if (d >= p.today || d > PACKS[p.pack].active) return p;
    return { ...p, missed: p.missed.includes(d) ? p.missed.filter((x) => x !== d) : [...p.missed, d] };
  });
  const setToday = (today: number) => setS((p) => ({ ...p, today, missed: p.missed.filter((d) => d < today), sex: p.sex.filter((d) => d <= today) }));
  const setPack = (pack: Pack) => setS((p) => ({ ...p, pack, missed: p.missed.filter((d) => d <= PACKS[pack].active) }));
  const strip = Array.from({ length: 10 }, (_, i) => i);
  return (
    <Frame id="missed-pill" title="Missed-pill desk" sub="Tap the pills she missed and the days she had sex. The pack tells you what to say." src={['cn-sprchc', 'cn-sprpop']}>
      <Presets items={PILL_PRESETS} onPick={(v) => { setS(v); setMode('pill'); }} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <label className="block text-sm"><span className="font-medium">Pack</span>
            <select value={s.pack} onChange={(e) => setPack(e.target.value as Pack)} className="mt-1 w-full rounded-xl border bg-background px-3 py-2">{(Object.keys(PACKS) as Pack[]).map((k) => <option key={k} value={k}>{PACKS[k].name}</option>)}</select>
          </label>
          <Segmented label="Tapping marks" value={mode} options={[{ v: 'pill', l: 'Missed pills' }, { v: 'sex', l: 'Sex without a condom' }]} onChange={setMode} />
          <div className="rounded-2xl border-2 p-2" style={{ background: 'linear-gradient(135deg, hsl(210 12% 70% / .25), hsl(210 12% 60% / .08))' }}>
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => {
                const placebo = d > P.active; const miss = s.missed.includes(d); const now = d === s.today; const past = d < s.today; const sex = s.sex.includes(d);
                const word = placebo ? 'reminder pill' : miss ? 'missed' : past ? 'taken' : now ? 'due now' : 'to come';
                return (
                  <button key={d} type="button" onClick={() => tap(d)} aria-label={`Pill ${d}, ${word}${sex ? ', sex' : ''}`} aria-pressed={mode === 'pill' ? miss : sex} className={cn('relative flex aspect-square min-w-0 flex-col items-center justify-center rounded-lg text-[10px] transition', now && 'ring-2 ring-primary')}>
                    <svg viewBox="0 0 40 40" className="h-auto w-full" aria-hidden="true">
                      <circle cx={20} cy={20} r={16} fill={placebo ? 'hsl(210 10% 75%)' : miss ? 'hsl(350 75% 50% / .15)' : past ? 'hsl(210 10% 50% / .12)' : 'hsl(140 55% 45%)'} stroke={miss ? 'hsl(350 75% 48%)' : 'currentColor'} strokeOpacity={miss ? 1 : 0.35} strokeWidth={miss ? 2.5 : 1} strokeDasharray={past && !miss ? '3 3' : undefined} />
                      {miss && <path d="M12 12 L28 28 M28 12 L12 28" stroke="hsl(350 75% 48%)" strokeWidth={2.5} />}
                      <text x={20} y={24} textAnchor="middle" fontSize={11} fontWeight={700} fill={!placebo && !miss && !past ? 'white' : 'currentColor'}>{d}</text>
                    </svg>
                    {sex && <Heart className="absolute right-0 top-0 h-3.5 w-3.5 fill-current" style={{ color: 'hsl(330 80% 50%)' }} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">Dashed: taken. Crossed: missed. Green: to come. Gray: no hormone. Ring: due now. Heart: sex.</p>
          </div>
          <Slider label="Pill due now" value={s.today} min={1} max={28} onChange={setToday} />
          <Slider label="Hours past today's usual time" value={s.late} min={0} max={23} unit=" h" onChange={(late) => setS({ ...s, late })} />
          <Button variant="outline" onClick={() => setS({ ...s, missed: [], sex: [], late: 0 })}><RotateCcw className="h-4 w-4" /> Clear the pack</Button>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 gap-2"><Stat label="Hours since a pill was due" value={`${r.gap} h`} /><Stat label="Limit for this pill" value={P.window} /></div>
          <Verdict tone={r.tone} title={r.title}><ol className="list-decimal space-y-1 pl-4">{r.steps.map((x) => <li key={x}>{x}</li>)}</ol></Verdict>
          <div>
            <div className="text-sm font-medium">Next 10 days</div>
            <div className="mt-1 grid grid-cols-10 gap-0.5">
              {strip.map((d) => <div key={d} className="rounded py-1.5 text-center text-[10px] font-semibold text-white" style={{ background: d < r.backup ? 'hsl(35 85% 38%)' : 'hsl(150 60% 30%)' }}>{d < r.backup ? 'C' : 'P'}</div>)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{r.backup ? `C: condoms for ${r.backup} days while she takes a pill every day. P: the pill protects alone.` : 'P: the pill protects her every day. No condoms needed for contraception.'}{r.skipFree ? ' No hormone-free days this cycle.' : ''}</p>
          </div>
          <Verdict tone={r.ec === 'consider' ? 'stop' : r.ec === 'maybe' ? 'warn' : 'info'} title={r.ec === 'consider' ? 'Emergency contraception: consider it' : r.ec === 'maybe' ? 'Emergency contraception: can be considered' : 'Emergency contraception: not indicated'}>{r.ecWhy}</Verdict>
          <p className="text-sm"><b>Why:</b> {r.why}</p>
        </div>
      </div>
      <OtherLate />
    </Frame>
  );
}
function OtherLate() {
  const [h, setH] = useState(30); const [w3, setW3] = useState(false); const [wk, setWk] = useState(14);
  const p = patchRing(h, w3); const d = dmpaLate(wk);
  return (
    <div className="mt-5 grid gap-4 border-t pt-4 sm:grid-cols-2">
      <div className="space-y-2"><h4 className="text-sm font-semibold">Patch off, or monthly ring out</h4>
        <Slider label="Hours without it" value={h} min={1} max={96} unit=" h" onChange={setH} />
        <Toggle label="It is week 3" on={w3} onChange={setW3} />
        <Verdict tone={p.tone} title={p.title}>{p.body}</Verdict>
        <p className="text-xs text-muted-foreground">If she does not know when it came off, treat it as 48 hours or more. The one-year ring allows 2 hours out in total.</p></div>
      <div className="space-y-2"><h4 className="text-sm font-semibold">Late DMPA injection</h4>
        <Slider label="Weeks since the last injection" value={wk} min={10} max={24} onChange={setWk} />
        <Verdict tone={d.tone} title={d.title}>{d.body}</Verdict></div>
    </div>
  );
}

/* ───────────── 5. start-switch ───────────── */

const NOTPREG = [
  { id: 'menses', l: 'Period began within the last 7 days' },
  { id: 'nosex', l: 'No sex since the last normal period' },
  { id: 'method', l: 'Reliable method, used correctly' },
  { id: 'abort', l: 'Miscarriage or abortion within 7 days' },
  { id: 'pp', l: 'Gave birth within 4 weeks' },
  { id: 'lam', l: 'Nearly full breastfeeding, no periods, under 6 months' },
];
interface StartState { to: StartMethod; day: number; amen: boolean; ticks: string[]; sex5: boolean; iud: boolean }
const START0: StartState = { to: 'implant', day: 16, amen: false, ticks: ['method'], sex5: false, iud: false };
function StartSwitch() {
  const [s, setS] = useState<StartState>(START0);
  const auto = !s.amen && s.day <= 7;
  const sure = auto || s.ticks.some((t) => t !== 'menses');
  const M = STARTS[s.to];
  const isIud = s.to === 'lng' || s.to === 'cu';
  const recent = s.ticks.includes('abort'); const lact = s.ticks.includes('lam'); const birth = s.ticks.includes('pp');
  const pill = ['chc', 'neta', 'drsp'].includes(s.to);
  const waived = pill && lact;
  const days = waived ? 0 : backupDays(s.to, s.amen ? 0 : s.day);
  const wait = isIud && !sure;
  const flip = (id: string) => setS({ ...s, ticks: s.ticks.includes(id) ? s.ticks.filter((x) => x !== id) : [...s.ticks, id] });
  return (
    <Frame id="start-switch" title="Start today" sub="Pick the new method and where she is in her cycle. See if it can start now and how many days need condoms." src={['cn-sprpreg', 'cn-sprchc', 'cn-sprpop', 'cn-sprdmpa', 'cn-spr']}>
      <Presets items={[
        { l: 'Implant on day 16', v: START0 },
        { l: 'Pill on day 3', v: { ...START0, to: 'chc' as StartMethod, day: 3, ticks: [] } },
        { l: 'IUD, sex last week, no method', v: { ...START0, to: 'lng' as StartMethod, day: 20, ticks: [] } },
        { l: 'Copper IUD out, pill in', v: { ...START0, to: 'chc' as StartMethod, day: 13, iud: true, sex5: true } },
        { l: 'Breastfeeding, 10 weeks', v: { ...START0, to: 'drsp' as StartMethod, amen: true, ticks: ['lam'] } },
      ]} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <label className="block text-sm"><span className="font-medium">New method</span>
            <select value={s.to} onChange={(e) => setS({ ...s, to: e.target.value as StartMethod })} className="mt-1 w-full rounded-xl border bg-background px-3 py-2">{(Object.keys(STARTS) as StartMethod[]).map((k) => <option key={k} value={k}>{STARTS[k].name}</option>)}</select>
          </label>
          <Toggle label="No periods at present" on={s.amen} onChange={(amen) => setS({ ...s, amen })} />
          {!s.amen && <Slider label="Cycle day (day 1 = first day of bleeding)" value={s.day} min={1} max={35} onChange={(day) => setS({ ...s, day })} />}
          <div><div className="mb-1 text-sm font-medium">Reasonably certain she is not pregnant? Tick what is true</div>
            <div className="flex flex-wrap gap-1.5">{NOTPREG.map((n) => n.id === 'menses' ? <span key={n.id} className={cn('rounded-full border px-2.5 py-1 text-xs', auto ? 'border-primary bg-primary/15 font-semibold' : 'opacity-60')}>{auto ? '✓ ' : ''}{n.l} (from the cycle day)</span> : <Chip key={n.id} on={s.ticks.includes(n.id)} onClick={() => flip(n.id)}>{n.l}</Chip>)}</div></div>
          <Toggle label="Unprotected sex in the past 5 days" on={s.sex5} onChange={(sex5) => setS({ ...s, sex5 })} />
          <Toggle label="She is leaving an IUD today" on={s.iud} onChange={(iud) => setS({ ...s, iud })} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={wait ? 'stop' : sure ? 'ok' : 'warn'} title={wait ? 'Do not place the IUD yet' : `Start ${M.name.toLowerCase()} today`}>
            {wait ? 'She meets none of the six criteria. A negative urine test cannot clear recent sex. Give another method as a bridge and place the IUD once pregnancy is excluded.' : sure ? 'At least one criterion is met, so pregnancy is ruled out with 99 to 100% certainty. No need to wait for a period.' : 'Pregnancy is not excluded, but starting does no harm. Begin now and repeat a pregnancy test in 2 to 4 weeks.'}
          </Verdict>
          {!wait && (
            <div>
              <div className="flex items-baseline justify-between text-sm"><b>{days ? `${days} day${days === 1 ? '' : 's'} of condoms` : 'No backup needed'}</b><span className="text-xs text-muted-foreground">today is day 1</span></div>
              <div className="mt-1 grid grid-cols-10 gap-0.5">{Array.from({ length: 10 }, (_, i) => <div key={i} className="rounded py-2 text-center text-[11px] font-semibold text-white" style={{ background: i < days ? 'hsl(35 85% 38%)' : 'hsl(150 60% 30%)' }}>{i + 1}</div>)}</div>
              <p className="mt-1 text-xs text-muted-foreground">{waived ? 'With nearly full breastfeeding and no periods, pills need no backup.' : s.to === 'cu' ? 'Copper works from the moment it is in.' : `Rule for this method: no backup if started by day ${M.free}, otherwise ${M.backup} days.`}{birth && pill && !waived ? ' Under 21 days after birth, no backup.' : ''}{recent && pill ? ' If the pill starts on the day of the abortion itself, skip the backup.' : ''}</p>
            </div>
          )}
          {s.to === 'chc' && birth && <Verdict tone="stop" title="Hold estrogen">Under 21 days after birth a combined method is category 4, and 3 to 4 weeks is still 3 while breastfeeding. Choose a progestin-only method.</Verdict>}
          {s.iud && <Verdict tone="warn" title="Do not leave a gap at the IUD">{s.to === 'cu' || s.to === 'lng' ? 'Swap one IUD for the next at the same visit. If the new one is hormonal and she had sex this cycle, an emergency pill at placement can be considered.' : 'If she had sex this cycle and is past day 5, keep the IUD for 7 days after the new method starts. If it must come out now, give levonorgestrel, not ulipristal, at removal.'}</Verdict>}
          {s.sex5 && !s.iud && !sure && <Verdict tone="warn" title="Offer emergency contraception">A copper IUD would do both jobs. With levonorgestrel the new method can start today. After ulipristal, hormones wait 5 days.</Verdict>}
          <p className="text-sm"><b>Before you prescribe:</b> {s.to === 'chc' ? 'blood pressure. Nothing else.' : isIud ? 'bimanual exam and a look at the cervix.' : 'no exam or test is required.'}</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. bleeding-on-method ───────────── */

type BM = 'cu' | 'lng' | 'implant' | 'dmpa' | 'chc';
type Pat = 'spot' | 'heavy' | 'none';
const BLEED: Record<BM, { name: string; settle: number; usual: Record<Pat, string>; rx: Record<Pat, string[]>; none: string }> = {
  cu: { name: 'Copper IUD', settle: 6, usual: { spot: 'Spotting between periods is common in the first months.', heavy: 'Heavier, longer and more painful periods are the main reason for removal.', none: 'Copper does not stop periods.' }, rx: { spot: ['NSAID for 5 to 7 days during bleeding'], heavy: ['NSAID for 5 to 7 days during bleeding', 'Check that the IUD has not slipped', 'Offer a change to the 52 mg hormonal IUD'], none: [] }, none: 'No period with a copper IUD is a pregnancy until a test says otherwise.' },
  lng: { name: 'Hormonal IUD', settle: 6, usual: { spot: 'Irregular spotting for some months, then lighter periods.', heavy: 'Unusual after the first months. Suspect expulsion, fibroids or a polyp.', none: 'About 20% of 52 mg users have no periods at 1 year.' }, rx: { spot: ['No treatment has been shown to work', 'Explain the time course'], heavy: ['Check position by exam or ultrasound', 'Look for a cause in the uterus'], none: ['No treatment needed'] }, none: 'The lining is thin, not blocked. No periods is an expected effect.' },
  implant: { name: 'Implant', settle: 6, usual: { spot: 'Unpredictable for as long as it is in place.', heavy: 'Prolonged bleeding was the main reason for early removal: 11% in the 3-year trials, 4% in the 5-year trial.', none: 'No bleeding in about 1 in 5 reference periods of 90 days.' }, rx: { spot: ['NSAID for 5 to 7 days', 'Tamoxifen for 7 to 10 days', 'Combined pill or estrogen, if estrogen is safe', 'Tranexamic acid for 5 days'], heavy: ['Combined pill (20 to 30 mcg) or estrogen, if safe', 'Tranexamic acid for 5 days', 'NSAID for 5 to 7 days', 'Tamoxifen for 7 to 10 days'], none: ['No treatment needed'] }, none: 'An expected effect.' },
  dmpa: { name: 'DMPA injection', settle: 6, usual: { spot: 'Common in the first injections.', heavy: 'Can happen early. It becomes rare as periods stop.', none: '55% have no periods at 12 months and 68% at 24.' }, rx: { spot: ['NSAID for 5 to 7 days'], heavy: ['NSAID for 5 to 7 days', 'Combined pill or estrogen for 10 to 20 days, if safe'], none: ['No treatment needed'] }, none: 'An expected effect.' },
  chc: { name: 'Continuous pill or ring', settle: 6, usual: { spot: 'Common in the first 3 to 6 months of extended use.', heavy: 'Uncommon. Ask about missed pills first.', none: 'The point of continuous use.' }, rx: { spot: ['3 to 4 days without hormone, not in the first 21 days', 'At most once a month'], heavy: ['3 to 4 days without hormone, not in the first 21 days', 'Look for a cause if it returns'], none: ['No treatment needed'] }, none: 'An expected effect. Test if pills were missed.' },
};
/** Deterministic 90-day bleeding diary for a method: 0 none, 1 spotting, 2 bleeding. */
function diary(m: BM, months: number): number[] {
  const out: number[] = []; let seed = 17 + months * 7 + m.length * 31 + m.charCodeAt(0);
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  const early = Math.max(0, 1 - months / 8);
  for (let d = 0; d < 90; d++) {
    const c = d % 28;
    if (m === 'cu') out.push(c < 6 ? 2 : c < 7 ? 1 : rnd() < 0.18 * early ? 1 : 0);
    else if (m === 'lng') out.push(c < 3 ? (rnd() < 0.35 + 0.5 * early ? (rnd() < 0.6 * early ? 2 : 1) : 0) : rnd() < 0.4 * early ? 1 : 0);
    else if (m === 'implant') { const wave = Math.sin((d + 9) / 7.3) + Math.sin(d / 3.1) * 0.6; out.push(wave > 0.9 ? 2 : wave > 0.35 ? 1 : 0); }
    else if (m === 'dmpa') out.push(rnd() < 0.42 * early + 0.03 ? (rnd() < 0.4 ? 2 : 1) : 0);
    else out.push(rnd() < 0.3 * early + 0.02 ? 1 : 0);
  }
  return out;
}
function BleedingOnMethod() {
  const [m, setM] = useState<BM>('implant'); const [p, setP] = useState<Pat>('spot'); const [mo, setMo] = useState(4);
  const B = BLEED[m]; const days = diary(m, mo);
  const early = mo <= B.settle && m !== 'implant';
  const rx = B.rx[p];
  return (
    <Frame id="bleeding-on-method" title="Bleeding on a method" sub="Expected, needs a test, or needs a drug?" src={['cn-sprbleed', 'cn-sprchc', 'cn-nexplanon', 'cn-depo', 'cn-mirena']}>
      <Segmented<BM> value={m} label="Method" options={(Object.keys(BLEED) as BM[]).map((k) => ({ v: k, l: BLEED[k].name }))} onChange={setM} />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Segmented<Pat> value={p} label="Pattern" options={[{ v: 'spot', l: 'Spotting' }, { v: 'heavy', l: 'Heavy or long' }, { v: 'none', l: 'No periods' }]} onChange={setP} />
        <Slider label="Months of use" value={mo} min={1} max={36} onChange={setMo} />
      </div>
      <svg viewBox="0 0 368 74" className="mt-3 h-auto w-full" role="img" aria-label={`Example 90-day bleeding diary on ${B.name} after ${mo} months`}>
        <title>{`Example 90-day bleeding diary on ${B.name} after ${mo} months`}</title>
        {days.map((v, i) => <rect key={i} x={4 + i * 4} y={v === 2 ? 8 : v === 1 ? 30 : 47} width={3.2} height={v === 2 ? 42 : v === 1 ? 20 : 3} rx={1} fill={v === 2 ? 'hsl(350 72% 46%)' : v === 1 ? 'hsl(350 60% 70%)' : 'currentColor'} fillOpacity={v ? 1 : 0.2} />)}
        <g fontSize={9.5} fill="currentColor" className="text-muted-foreground"><text x={4} y={66}>day 1</text><text x={184} y={66} textAnchor="middle">day 45</text><text x={364} y={66} textAnchor="end">day 90</text></g>
      </svg>
      <p className="text-xs text-muted-foreground">Illustration of a typical diary. Tall red: bleeding. Short pink: spotting. {days.filter((x) => x === 2).length} bleeding and {days.filter((x) => x === 1).length} spotting days here.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Verdict tone={p === 'none' && m === 'cu' ? 'stop' : p === 'heavy' && !early ? 'warn' : 'ok'} title={p === 'none' && m === 'cu' ? 'Not expected' : early || p === 'none' ? 'Expected' : m === 'implant' ? 'Common at any time' : 'Look further'}>{p === 'none' ? B.none : ''} {B.usual[p]}</Verdict>
        <Verdict tone="info" title="Ask and test">{p === 'none' ? (m === 'cu' ? 'Pregnancy test today.' : 'Pregnancy test if she has symptoms, missed doses or missing strings.') : `Pregnancy test, chlamydia and gonorrhea if at risk, missed doses, enzyme-inducing drugs, smoking.${early ? '' : ' If it is new or persistent, consider thyroid disease, polyps and fibroids.'}`}</Verdict>
        <Verdict tone={rx.length ? 'ok' : 'warn'} title={p === 'none' ? 'Treatment' : 'If she wants treatment'}>{rx.length ? <ul className="list-disc pl-4">{rx.map((x) => <li key={x}>{x}</li>)}</ul> : 'Nothing until you have the pregnancy test.'}</Verdict>
      </div>
      <p className="mt-2 text-sm">If she wants the method out at any point, take it out and offer the next one the same day.</p>
    </Frame>
  );
}

/* ───────────── 7. ec-chooser ───────────── */

const EC0: EcIn = { hours: 60, cycleDay: 13, cycleLen: 28, bmi: 31, inducer: false, progestin: false, steroid: false, iudOk: false };
const EC_PRESETS: { l: string; v: EcIn }[] = [
  { l: 'Broken condom, day 13', v: EC0 },
  { l: 'Day 9, 20 hours ago', v: { ...EC0, hours: 20, cycleDay: 9, bmi: 23 } },
  { l: 'Missed pills last week', v: { ...EC0, hours: 36, cycleDay: 10, bmi: 24, progestin: true } },
  { l: 'On carbamazepine', v: { ...EC0, hours: 48, cycleDay: 11, bmi: 27, inducer: true, iudOk: true } },
  { l: '6 days ago, ovulated 3 days ago', v: { ...EC0, hours: 144, cycleDay: 17, bmi: 25, iudOk: true } },
];
const PHASE_TEXT = { before: 'before the LH surge', surge: 'LH surge begun, before its peak', peak: 'LH peak and ovulation', after: 'after ovulation' };
const lhAt = (x: number) => 3 + 34 * Math.exp(-Math.pow((x + 0.8) / 0.62, 2));
function EcChooser() {
  const [s, setS] = useState<EcIn>(EC0);
  const r = ec(s);
  const set = (p: Partial<EcIn>) => setS((q) => { const n = { ...q, ...p }; return { ...n, cycleDay: Math.min(n.cycleDay, n.cycleLen) }; });
  const lh = useMemo<[number, number][]>(() => Array.from({ length: 141 }, (_, i) => { const x = -8 + i * 0.1; return [x, lhAt(x)]; }), []);
  const xc = (v: number) => clamp(v, -8, 6);
  const day = (rel: number) => (Math.abs(rel) < 0.5 ? 'the day of ovulation' : `${Math.abs(Math.round(rel))} day${Math.abs(Math.round(rel)) === 1 ? '' : 's'} ${rel < 0 ? 'before' : 'after'} ovulation`);
  return (
    <Frame id="ec-chooser" title="Emergency contraception against the clock" sub="Set the hours since sex and where she is in her cycle. The chart shows what is still possible." src={['cn-sprec', 'cn-brache', 'cn-ecreview', 'cn-fsrhec', 'cn-turok', 'cn-ella']}>
      <Presets items={EC_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label="Hours since unprotected sex" value={s.hours} min={1} max={168} unit=" h" onChange={(hours) => set({ hours })} hint={`${(s.hours / 24).toFixed(1)} days. Pills and IUDs: 120 hours`} />
          <Slider label="Cycle day today" value={s.cycleDay} min={1} max={s.cycleLen} onChange={(cycleDay) => set({ cycleDay })} />
          <Slider label="Usual cycle length" value={s.cycleLen} min={22} max={38} unit=" days" onChange={(cycleLen) => set({ cycleLen })} hint={`Calculated ovulation: day ${r.ov} (length minus 14). Real cycles vary`} />
          <Slider label="Body mass index" value={s.bmi} min={17} max={50} onChange={(bmi) => set({ bmi })} />
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="Would accept an IUD" on={s.iudOk} onChange={(iudOk) => set({ iudOk })} />
            <Toggle label="Enzyme inducer" on={s.inducer} onChange={(inducer) => set({ inducer })} hint="Now or in the past 28 days" />
            <Toggle label="Progestin in the past 7 days" on={s.progestin} onChange={(progestin) => set({ progestin })} hint="Pill, ring, patch, earlier levonorgestrel" />
            <Toggle label="Severe asthma, oral steroids" on={s.steroid} onChange={(steroid) => set({ steroid })} />
          </div>
        </div>
        <div className="min-w-0">
          <Plot h={270} x={[-8, 6]} y={[-10, 46]} xTicks={[-8, -6, -4, -2, 0, 2, 4, 6]} yTicks={[0, 10, 20, 30, 40]} xLabel="Days from ovulation" yLabel="Conceive, % per act" title={`Sex ${day(r.sexRel)}, today ${day(r.todayRel)}`}>
            {(sx, sy) => (
              <g>
                {Object.entries(CONCEIVE).map(([d, v]) => { const x = Number(d); return <g key={d}><rect x={sx(x) - 8} width={16} y={sy(v)} height={sy(0) - sy(v)} rx={2} fill="hsl(330 60% 55%)" fillOpacity={0.55} /><text x={sx(x)} y={sy(v) - 3} textAnchor="middle" fontSize={9} fill="currentColor">{v}</text></g>; })}
                <path d={pathOf(lh, sx, sy)} fill="none" stroke="hsl(215 75% 52%)" strokeWidth={2} />
                <text x={sx(0.75)} y={sy(20)} fontSize={9} fill="hsl(215 75% 52%)">LH surge</text>
                {[-7, -5, -3, -1.4].map((x, i) => <circle key={x} cx={sx(x)} cy={sy(-1) + 0} r={2.5 + i * 1.6} fill="hsl(45 80% 60% / .55)" stroke="hsl(40 70% 40%)" />)}
                <circle cx={sx(1.4)} cy={sy(-1)} r={6} fill="hsl(40 85% 50%)" />
                {[{ a: -8, b: -2.5, t: 'both pills', c: 'hsl(150 55% 36%)' }, { a: -2.5, b: -0.5, t: 'UPA', c: 'hsl(35 85% 40%)' }, { a: -0.5, b: 6, t: 'no pill works', c: 'hsl(350 55% 45%)' }].map((z) => (
                  <g key={z.t}><rect x={sx(z.a)} width={sx(z.b) - sx(z.a)} y={sy(-5)} height={13} fill={z.c} /><text x={(sx(z.a) + sx(z.b)) / 2} y={sy(-5) + 9.5} fontSize={8.5} fontWeight={700} textAnchor="middle" fill="white">{z.t}</text></g>
                ))}
                <line x1={sx(xc(r.sexRel))} x2={sx(xc(r.sexRel))} y1={sy(45)} y2={sy(-4)} stroke="hsl(330 80% 45%)" strokeWidth={2} strokeDasharray="4 3" />
                <text x={sx(xc(r.sexRel)) + (r.sexRel < -6.5 ? 3 : -3)} y={sy(43.5)} fontSize={10} fontWeight={700} textAnchor={r.sexRel < -6.5 ? 'start' : 'end'} fill="hsl(330 80% 45%)">sex</text>
                <line x1={sx(xc(r.todayRel))} x2={sx(xc(r.todayRel))} y1={sy(45)} y2={sy(-4)} stroke="currentColor" strokeWidth={2} />
                <text x={sx(xc(r.todayRel)) + (r.todayRel > 4 ? -3 : 3)} y={sy(40.5)} fontSize={10} fontWeight={700} textAnchor={r.todayRel > 4 ? 'end' : 'start'} fill="currentColor">today</text>
              </g>
            )}
          </Plot>
          <p className="text-xs text-muted-foreground">Pink bars: chance of conception by day of sex. Yellow circles: the follicle grows, then ruptures. The strip shows when each pill can still delay ovulation. LH curve is a drawing, not her level.</p>
          <div className="mt-2 grid grid-cols-2 gap-2"><Stat label="Untreated risk from this act" value={r.risk ? `${r.risk}%` : 'near 0%'} tone="hsl(330 70% 46%)" /><Stat label="Today is" value={<span className="text-sm">{PHASE_TEXT[r.phase]}</span>} /></div>
        </div>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2" aria-live="polite">
        {r.rows.map((x) => (
          <div key={x.id} className={cn('rounded-xl border p-3 text-sm', r.best === x.id && 'ring-2 ring-primary')} style={{ background: `hsl(${x.ok === 'yes' ? 150 : x.ok === 'weak' ? 35 : 350} 70% 50% / .1)` }}>
            <div className="flex flex-wrap items-center justify-between gap-1"><b>{x.name}</b><span className="text-xs font-semibold">{x.ok === 'yes' ? 'Suitable' : x.ok === 'weak' ? 'Weakened' : 'Not suitable'}{r.best === x.id ? ' · first choice' : ''}</span></div>
            {x.delay >= 0 && <div className="mt-1.5"><div className="flex justify-between text-xs"><span>Delays ovulation at this point</span><span className="tabular-nums">{x.delay}% of cycles</span></div><div className="h-2 rounded-full bg-muted"><div className="h-2 rounded-full" style={{ width: `${x.delay}%`, background: 'hsl(150 55% 40%)' }} /></div></div>}
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs">{x.notes.map((n) => <li key={n}>{n}</li>)}</ul>
          </div>
        ))}
      </div>
      <div className="mt-3"><Verdict tone={r.best === 'none' ? 'stop' : 'ok'} title={r.best === 'none' ? 'Nothing left in the window' : `Offer first: ${r.rows.find((x) => x.id === r.best)?.name ?? ''}`}>{r.why}</Verdict></div>
      <p className="mt-2 text-sm"><b>Then:</b> {r.best === 'upa' ? 'no hormones for 5 days, then start her method with 7 days of condoms.' : r.best === 'lng' ? 'start or resume her method today, with 7 days of condoms.' : r.best === 'none' ? 'start a regular method and test in 3 weeks.' : 'nothing more: the IUD is her contraception.'} Repeat a pill if she vomits within 3 hours. Test if no period comes in 3 weeks. Breastfeeding goes on without a break. Before the surge, the figures are {DELAY.before.upa}% for ulipristal and {DELAY.before.lng}% for levonorgestrel.</p>
    </Frame>
  );
}

/* ───────────── 8. iud-lab ───────────── */

type Pos = 'fundus' | 'low' | 'partial' | 'embedded' | 'outside' | 'gone';
interface Scene { id: string; l: string; pos: Pos; strings: 'seen' | 'curled' | 'long' | 'none'; story: string; acts: { t: string; ok?: boolean; why: string }[] }
const SCENES: Scene[] = [
  { id: 'good', l: 'Routine check', pos: 'fundus', strings: 'seen', story: 'Six weeks after placement. Strings 3 cm long. No pain.', acts: [{ t: 'Nothing. See her when she wants', ok: true, why: 'No routine visit is needed for a well-placed IUD. Tell her to come back with pain, a missed period, or a wish to change.' }, { t: 'Yearly ultrasound', why: 'No routine imaging is recommended for a woman without symptoms.' }] },
  { id: 'partial', l: 'Hard tip at the cervix', pos: 'partial', strings: 'long', story: 'She feels something hard, and the strings seem longer. The stem shows at the os.', acts: [{ t: 'Push it back up', why: 'That carries bacteria upward, and it will not stay.' }, { t: 'Remove it, test for pregnancy, offer a new method today', ok: true, why: 'A partly expelled IUD does not protect. A new IUD can go in once she is reasonably certain not pregnant.' }] },
  { id: 'curled', l: 'Strings not seen', pos: 'fundus', strings: 'curled', story: 'No strings on speculum. Pregnancy test negative.', acts: [{ t: 'X-ray first', why: 'Start in the canal. A film comes only when ultrasound shows an empty uterus.' }, { t: 'Sweep the canal with a cytology brush, then ultrasound', ok: true, why: 'Strings often curl in the canal. If the scan shows the IUD at the fundus, she can keep it.' }] },
  { id: 'embedded', l: 'Pain, IUD tilted on scan', pos: 'embedded', strings: 'seen', story: 'Cramping for 2 months. Ultrasound shows one arm in the muscle.', acts: [{ t: 'Pull hard on the strings', why: 'Embedded copper devices have broken during removal. Stop at resistance.' }, { t: 'Gentle removal, hysteroscopy if it resists', ok: true, why: 'Most come out with steady traction. The Paragard label warns of breakage and of surgical removal when embedded.' }] },
  { id: 'outside', l: 'Empty uterus, IUD on x-ray', pos: 'outside', strings: 'none', story: 'Placed 6 weeks after birth while breastfeeding. Scan shows an empty uterus. The film shows the T beside it.', acts: [{ t: 'Laparoscopic removal, with backup contraception now', ok: true, why: 'It has perforated. It offers no dependable protection there, and copper is the more inflammatory of the two.' }, { t: 'Leave it if she feels well', why: 'The advice is to remove it once found, even without symptoms.' }] },
  { id: 'gone', l: 'Empty uterus, clear x-ray', pos: 'gone', strings: 'none', story: 'Scan and film of the whole abdomen show no device.', acts: [{ t: 'It was expelled: test for pregnancy and offer another method', ok: true, why: 'All US devices show on x-ray, so a clear film means it is out. She may choose another IUD.' }, { t: 'CT to be sure', why: 'It adds radiation. A complete abdominal and pelvic film is enough.' }] },
];
function Tee({ x, y, rot, copper, folded }: { x: number; y: number; rot: number; copper: boolean; folded: boolean }) {
  const c = copper ? 'hsl(22 75% 48%)' : 'hsl(200 45% 55%)';
  const arms = folded ? 'M-5 -30 L0 0 L5 -30' : 'M-30 4 C-24 -3 -10 -2 0 -2 C10 -2 24 -3 30 4';
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d={arms} fill="none" stroke="hsl(0 0% 96%)" strokeWidth={6} strokeLinecap="round" />
      <path d={arms} fill="none" stroke="currentColor" strokeWidth={1} strokeOpacity={0.5} />
      <rect x={-3} y={-2} width={6} height={64} rx={3} fill="hsl(0 0% 96%)" stroke="currentColor" strokeOpacity={0.5} />
      {copper ? <>{Array.from({ length: 11 }, (_, i) => <line key={i} x1={-4.5} x2={4.5} y1={12 + i * 4} y2={14 + i * 4} stroke={c} strokeWidth={2.4} />)}{!folded && <path d="M-22 0 L-12 -2 M12 -2 L22 0" stroke={c} strokeWidth={7} />}</> : <rect x={-5.5} y={12} width={11} height={38} rx={4} fill={c} fillOpacity={0.85} />}
    </g>
  );
}
function IudLab() {
  const [k, setK] = useState(0); const [act, setAct] = useState<number | null>(null);
  const [cm, setCm] = useState(7.5); const [dev, setDev] = useState<'paragard' | 'mirena'>('mirena');
  const [tilt, setTilt] = useState(45); const [pull, setPull] = useState(false);
  const S = SCENES[k]; const copper = dev === 'paragard';
  const range = DEVICES.find((d) => d.id === dev)?.sound ?? [6, 10];
  const fit = cm < range[0] ? 'short' : cm > range[1] ? 'long' : 'ok';
  const top = 262 - cm * 20; const half = 34 + cm * 2.2;
  const pos: Record<Pos, { x: number; y: number; rot: number }> = { fundus: { x: 150, y: top + 6, rot: 0 }, low: { x: 150, y: top + 40, rot: 0 }, partial: { x: 150, y: 210, rot: 0 }, embedded: { x: 160, y: top + 12, rot: 24 }, outside: { x: 296, y: 104, rot: -20 }, gone: { x: 0, y: 0, rot: 0 } };
  const T = pos[S.pos];
  const stemEnd: [number, number] = [T.x - Math.sin((T.rot * Math.PI) / 180) * 62, T.y + Math.cos((T.rot * Math.PI) / 180) * 62];
  const eff = Math.round(pull ? tilt * 0.25 : tilt); const risky = Math.abs(eff) > 30;
  const next = (i: number) => { setK(i); setAct(null); };
  return (
    <Frame id="iud-lab" title="IUD lab" sub="Sound it, straighten it, then work through what can go wrong." src={['cn-spr', 'cn-paragard', 'cn-mirena', 'cn-strings', 'cn-euras']}>
      <div className="flex flex-wrap gap-1.5">{SCENES.map((x, i) => <Chip key={x.id} on={i === k} onClick={() => next(i)}>{x.l}</Chip>)}</div>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0">
          <svg viewBox="0 0 360 320" className="h-auto w-full" role="img" aria-label={`Uterus in coronal section, sound depth ${cm} cm. ${S.l}`}>
            <title>{`Uterus in coronal section, sound depth ${cm} cm. ${S.l}`}</title>
            <path d={`M150 ${top - 26} C${150 + half + 46} ${top - 30} ${150 + half + 34} ${top + 52} 196 196 C186 220 184 244 184 264 L116 264 C116 244 114 220 104 196 C${150 - half - 34} ${top + 52} ${150 - half - 46} ${top - 30} 150 ${top - 26} Z`} fill="hsl(8 50% 62% / .5)" stroke="currentColor" strokeOpacity={0.45} />
            <path d={`M${150 - half} ${top + 2} Q150 ${top + 8} ${150 + half} ${top + 2} C${150 + half * 0.5} ${top + 30} 158 180 156 204 L154 264 L146 264 L144 204 C142 180 ${150 - half * 0.5} ${top + 30} ${150 - half} ${top + 2} Z`} fill="hsl(350 60% 84% / .85)" stroke="hsl(350 45% 50%)" />
            <path d="M40 268 C80 262 100 264 112 268 M260 268 C220 262 200 264 188 268 M40 268 L40 314 M260 268 L260 314" fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={1.5} />
            <g stroke="currentColor" strokeOpacity={0.55}><line x1={20} x2={20} y1={262} y2={top} /><line x1={15} x2={25} y1={262} y2={262} /><line x1={15} x2={25} y1={top} y2={top} />{Array.from({ length: Math.floor(cm) }, (_, i) => <line key={i} x1={17} x2={23} y1={262 - (i + 1) * 20} y2={262 - (i + 1) * 20} />)}</g>
            <text x={28} y={(262 + top) / 2 + 4} fontSize={12} fontWeight={700} fill="currentColor">{cm} cm</text>
            {S.pos !== 'gone' && <Tee x={T.x} y={T.y} rot={T.rot} copper={copper} folded={S.pos === 'partial'} />}
            {S.strings === 'seen' && <path d={`M${stemEnd[0]} ${stemEnd[1]} C150 ${stemEnd[1] + 20} 150 240 148 264 C147 280 142 296 138 306 M${stemEnd[0]} ${stemEnd[1]} C152 ${stemEnd[1] + 20} 152 240 152 264 C153 282 158 296 160 306`} fill="none" stroke="hsl(215 80% 50%)" strokeWidth={1.6} />}
            {S.strings === 'long' && <path d={`M150 ${stemEnd[1]} C146 290 140 304 134 316 M150 ${stemEnd[1]} C154 292 162 304 168 316`} fill="none" stroke="hsl(215 80% 50%)" strokeWidth={1.6} />}
            {S.strings === 'curled' && <path d={`M150 ${stemEnd[1]} C146 218 156 226 149 234 C143 242 156 246 150 238 M150 ${stemEnd[1]} C155 214 145 224 151 230`} fill="none" stroke="hsl(215 80% 50%)" strokeWidth={1.6} />}
            <g fontSize={11} fill="currentColor" className="text-muted-foreground"><text x={208} y={236}>cervix</text><text x={206} y={308}>vagina</text>{S.pos === 'outside' && <text x={244} y={186}>outside the uterus</text>}{S.pos === 'gone' && <text x={150} y={top + 40} textAnchor="middle">empty</text>}</g>
          </svg>
          <Slider label="Sound depth" value={cm} min={5} max={11.5} step={0.5} unit=" cm" onChange={setCm} />
          <div className="mt-2"><Segmented value={dev} label="Device" options={[{ v: 'mirena', l: 'Hormonal 52 mg' }, { v: 'paragard', l: 'Copper 380' }]} onChange={setDev} /></div>
          <p className="mt-2 text-sm" aria-live="polite"><b>{fit === 'ok' ? 'Fits the label range' : fit === 'short' ? 'Too shallow' : 'Deeper than the label range'}</b> ({range[0]} to {range[1]} cm). {fit === 'ok' ? 'Set the flange to this depth.' : fit === 'short' ? 'Below 6 cm the labels warn of expulsion, pain, bleeding and perforation. Check that the sound passed the inner os.' : 'Recheck for a perforation, a large uterus or fibroids before placing.'}</p>
        </div>
        <div className="min-w-0 space-y-3">
          <div className="rounded-xl border-2 border-dashed p-3 text-sm"><b>{S.l}.</b> {S.story}</div>
          <div className="grid gap-2">{S.acts.map((a, i) => <button key={a.t} type="button" disabled={act !== null} onClick={() => setAct(i)} className={cn('rounded-xl border p-2.5 text-left text-sm transition hover:border-primary', act !== null && a.ok && 'ring-2 ring-emerald-500', act === i && !a.ok && 'ring-2 ring-rose-500')}>{a.t}</button>)}</div>
          {act !== null && <Verdict tone={S.acts[act]?.ok ? 'ok' : 'stop'} title={S.acts[act]?.ok ? 'Right' : 'Not this'}>{S.acts[act]?.why} {!S.acts[act]?.ok && S.acts.find((a) => a.ok)?.why}</Verdict>}
          {act !== null && <Button onClick={() => next((k + 1) % SCENES.length)}>Next problem</Button>}
        </div>
      </div>
      <div className="mt-5 grid gap-4 border-t pt-4 md:grid-cols-2">
        <svg viewBox="0 0 360 230" className="h-auto w-full" role="img" aria-label={`Side view: uterus bent ${eff} degrees ${eff >= 0 ? 'forward' : 'backward'}`}>
          <title>{`Side view: uterus bent ${eff} degrees ${eff >= 0 ? 'forward' : 'backward'}`}</title>
          <text x={14} y={18} fontSize={11} fill="currentColor" className="text-muted-foreground">front (bladder)</text><text x={346} y={18} fontSize={11} textAnchor="end" fill="currentColor" className="text-muted-foreground">back (rectum)</text>
          <ellipse cx={92} cy={150} rx={40} ry={24} fill="hsl(50 80% 65% / .35)" stroke="currentColor" strokeOpacity={0.3} />
          <path d="M306 60 C330 110 320 170 300 220" fill="none" stroke="hsl(25 40% 50% / .5)" strokeWidth={16} strokeLinecap="round" />
          <path d="M160 224 L164 168 M216 224 L212 168" stroke="currentColor" strokeOpacity={0.35} strokeWidth={2} />
          <g transform={`rotate(${-eff} 188 146)`}><path d="M188 28 C232 28 236 96 204 148 L172 148 C140 96 144 28 188 28 Z" fill="hsl(8 50% 62% / .55)" stroke="currentColor" strokeOpacity={0.45} /><path d="M188 48 L188 146" stroke="hsl(350 45% 50%)" strokeWidth={4} strokeLinecap="round" /></g>
          <rect x={172} y={140} width={32} height={42} rx={9} fill="hsl(8 50% 62% / .8)" stroke="currentColor" strokeOpacity={0.45} />
          <line x1={188} x2={188} y1={222} y2={risky ? 74 : 92} stroke={risky ? 'hsl(350 80% 48%)' : 'hsl(150 60% 38%)'} strokeWidth={3} strokeDasharray={risky ? '6 4' : undefined} strokeLinecap="round" />
          {pull && <path d="M206 176 L246 208 M246 208 l-4 -10 M246 208 l-11 -2" stroke="currentColor" strokeWidth={2} fill="none" />}
          <text x={14} y={36} fontSize={11} fontWeight={700} fill="currentColor">{risky ? 'a straight sound meets the wall' : 'a straight sound follows the cavity'}</text>
        </svg>
        <div className="space-y-2">
          <h4 className="text-sm font-semibold">Why the tenaculum matters</h4>
          <Slider label="Bend of the uterus" value={tilt} min={-70} max={70} step={5} unit="°" onChange={setTilt} hint="Positive: bent forward. Negative: bent backward" />
          <Toggle label="Steady traction with the tenaculum" on={pull} onChange={setPull} hint="Straightens the angle between cervix and body" />
          <Verdict tone={risky ? 'stop' : 'ok'} title={risky ? 'Wall ahead' : 'Path is clear'}>{risky ? `The sound would press on the ${eff > 0 ? 'back' : 'front'} wall at the bend, where perforation starts. Feel the direction first, apply traction, and bend the sound to match.` : 'The canal and cavity line up. Advance gently until the fundus stops you.'}</Verdict>
          <p className="text-xs text-muted-foreground">Perforation is about 1 in 1,000 placements and about 6 times higher while breastfeeding. The degree of straightening here is a drawing.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. iud-duration ───────────── */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function IudDuration() {
  const [now] = useState(() => { const d = new Date(); return { y: clamp(d.getFullYear(), 2026, 2060), m: d.getMonth() }; });
  const [id, setId] = useState('paragard'); const [y, setY] = useState(now.y - 11); const [m, setM] = useState(5); const [age, setAge] = useState(34);
  const d = DEVICES.find((x) => x.id === id) ?? DEVICES[0];
  const r = lasts(d, y, m, now.y, now.m);
  const future = y * 12 + m > now.y * 12 + now.m;
  const keep = d.id === 'paragard' && age >= 30;
  return (
    <Frame id="iud-duration" title="Is it still good?" sub="Device and date of placement. Label limit, evidence limit, and what to tell her." src={['cn-duration', 'cn-nexplanon', 'cn-miudella', 'cn-paragard', 'cn-mirena']}>
      <div className="flex flex-wrap gap-1.5">{DEVICES.map((x) => <Chip key={x.id} on={x.id === id} onClick={() => setId(x.id)}>{x.name}</Chip>)}</div>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <Slider label="Year placed" value={y} min={now.y - 16} max={now.y} onChange={setY} />
        <Slider label="Month placed" value={m + 1} min={1} max={12} onChange={(v) => setM(v - 1)} hint={MONTHS[m]} />
        <Slider label="Age at placement" value={age} min={14} max={50} onChange={setAge} />
      </div>
      <svg viewBox="0 0 360 172" className="mt-3 h-auto w-full" role="img" aria-label={`Device durations in years. ${d.name} has been in for ${r.used} years`}>
        <title>{`Device durations in years. ${d.name} has been in for ${r.used} years`}</title>
        {DEVICES.map((x, i) => { const X = (v: number) => 88 + (Math.min(v, 16) / 16) * 262; const on = x.id === id; return (
          <g key={x.id} opacity={on ? 1 : 0.5}>
            <text x={82} y={i * 21 + 17} textAnchor="end" fontSize={11} fontWeight={on ? 700 : 400} fill="currentColor">{x.name.split(' ')[0]}</text>
            <rect x={88} y={i * 21 + 6} width={X(x.label) - 88} height={14} rx={3} fill="hsl(150 55% 40%)" />
            {x.evidence > x.label && <rect x={X(x.label)} y={i * 21 + 6} width={X(x.evidence) - X(x.label)} height={14} fill="hsl(85 55% 48%)" />}
            <text x={94} y={i * 21 + 17} fontSize={10} fontWeight={700} fill="white">{x.label} y{x.evidence > x.label ? ` label, ${x.evidence} y evidence` : ''}</text>
            {on && !future && <><line x1={X(r.used)} x2={X(r.used)} y1={i * 21 + 2} y2={i * 21 + 24} stroke="hsl(350 80% 48%)" strokeWidth={3} /><text x={Math.min(X(r.used) + 4, 316)} y={i * 21 + 18} fontSize={10} fontWeight={700} fill="hsl(350 80% 48%)">{r.used} y</text></>}
          </g>); })}
        <g fontSize={9.5} fill="currentColor" className="text-muted-foreground">{[0, 4, 8, 12, 16].map((v) => <text key={v} x={88 + (v / 16) * 262} y={166} textAnchor="middle">{v}</text>)}</g>
      </svg>
      <div className="mt-3 grid gap-2 sm:grid-cols-3"><Stat label="In place" value={future ? 'not yet' : `${r.used} years`} /><Stat label="Label limit" value={<span className="text-base">{MONTHS[m]} {r.labelYear}</span>} /><Stat label="Evidence limit" value={<span className="text-base">{MONTHS[m]} {r.evidenceYear}</span>} /></div>
      <div className="mt-3"><Verdict tone={future ? 'info' : r.state === 'label' ? 'ok' : r.state === 'evidence' || keep ? 'warn' : 'stop'} title={future ? 'That date is still ahead' : r.state === 'label' ? 'Within the label' : r.state === 'evidence' ? 'Past the label, within the evidence' : keep ? 'Past 12 years, placed after 30' : 'Past its working life'}>
        {future ? 'Choose a placement date in the past.' : r.state === 'label' ? `No action before ${MONTHS[m]} ${r.labelYear}.` : r.state === 'evidence' ? 'She can keep it if she wants to. Tell her this is off label and note the discussion.' : keep ? 'The Society of Family Planning says staying with it until menopause can be considered when it was placed after age 30. Explain that this is off label.' : 'Replace it. If she had sex in the past 5 days, a new IUD at the same visit covers her. Otherwise test for pregnancy and add backup by the start rules.'} {d.note}
      </Verdict></div>
    </Frame>
  );
}

/* ───────────── 10. sterilization-compare ───────────── */

const STER = [
  { n: 'Vasectomy, after a clear semen test', v: 0.5, t: '0.5', s: 'about 1 in 2,000. No 10-year table' },
  { n: 'Partial salpingectomy after birth', v: 7.5, t: '7.5', s: 'CREST, 10 years' },
  { n: 'Unipolar cautery', v: 7.5, t: '7.5', s: 'CREST, 10 years' },
  { n: 'Clips', v: 36.5, t: '36.5', s: 'CREST, 10 years' },
  { n: 'Bipolar cautery, done at a young age', v: 54.3, t: '54.3', s: 'CREST, 10 years' },
  { n: 'Any tubal method, national survey', v: 84, t: '84', s: 'NSFG 2013 to 2015, 10 years, self-reported' },
  { n: 'Implant, for comparison', v: 10, t: '10', s: '0.1% a year for 10 years, calculated' },
];
function SterilizationCompare() {
  const [age, setAge] = useState(27); const [day, setDay] = useState(21); const [due, setDue] = useState(56); const [pre, setPre] = useState(true); const [swim, setSwim] = useState(0); const [wk, setWk] = useState(12); const [move, setMove] = useState(false);
  const c = consentOk(age, day, due, pre);
  const clear = wk >= 8 && !move && swim <= 100;
  return (
    <Frame id="sterilization-compare" title="Permanent methods compared" sub="Failure, regret, consent and the semen test." src={['cn-crest', 'cn-schwarz', 'cn-regret', 'cn-cfr', 'cn-aua26', 'cn-sprperm', 'cn-salster']}>
      <h4 className="text-sm font-semibold">Pregnancies per 1,000 procedures</h4>
      <div className="mt-1 space-y-1.5">{STER.map((x) => (
        <div key={x.n} className="text-xs"><div className="flex justify-between gap-2"><span>{x.n}</span><b className="tabular-nums">{x.t}</b></div><div className="h-2.5 rounded-full bg-muted"><div className="h-2.5 rounded-full" style={{ width: `${Math.max(1, (x.v / 84) * 100)}%`, background: 'hsl(105 45% 42%)' }} /></div><div className="text-muted-foreground">{x.s}</div></div>
      ))}</div>
      <p className="mt-2 text-sm">CREST followed 10,685 women after surgery from 1978 on. The survey relied on memory and found far more. Removing the whole tube has no 10-year figure yet. In the SALSTER trial it took 45 minutes against 29 for occlusion, with complications in 8.1% and 6.2% (difference 1.9 points, 95% CI -1.4 to 5.3).</p>
      <div className="mt-4 grid gap-4 border-t pt-4 md:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <h4 className="text-sm font-semibold">Consent and regret</h4>
          <Slider label="Age at signing" value={age} min={18} max={44} onChange={setAge} />
          <svg viewBox="0 0 330 44" className="h-auto w-full" role="img" aria-label={`${regret(age)} percent regret within 14 years`}><title>{`${regret(age)} percent regret within 14 years`}</title>{Array.from({ length: 50 }, (_, i) => <circle key={i} cx={8 + (i % 25) * 13} cy={i < 25 ? 12 : 32} r={5} fill={i < Math.round(regret(age) / 2) ? 'hsl(350 70% 50%)' : 'currentColor'} fillOpacity={i < Math.round(regret(age) / 2) ? 1 : 0.18} />)}</svg>
          <p className="text-sm"><b>{regret(age)}%</b> of women sterilized {age <= 30 ? 'at 30 or younger' : 'after 30'} said they regretted it within 14 years. Each dot is 2 women in 100.</p>
          <Slider label="Days from signing to surgery" value={day} min={0} max={220} onChange={setDay} />
          <Slider label="Due date, days from signing" value={due} min={0} max={200} onChange={setDue} />
          <Toggle label="Premature delivery" on={pre} onChange={setPre} />
          <Verdict tone={c.ok ? 'ok' : 'stop'} title={c.ok ? 'Federal consent is valid' : 'Federal consent is not valid'}>{c.why} This applies to federally funded care. Other insurers and states have their own rules.</Verdict>
        </div>
        <div className="min-w-0 space-y-3">
          <h4 className="text-sm font-semibold">Can they rely on the vasectomy?</h4>
          <Slider label="Weeks since surgery" value={wk} min={1} max={24} onChange={setWk} />
          <Slider label="Sperm, thousand per mL" value={swim} min={0} max={400} step={10} onChange={setSwim} />
          <Toggle label="Some sperm are moving" on={move} onChange={setMove} />
          <Verdict tone={clear ? 'ok' : 'warn'} title={clear ? 'Yes: stop other contraception' : 'Not yet: keep using condoms'}>{clear ? (swim === 0 ? 'No sperm seen. ' : 'Rare sperm, none moving, 100,000 or fewer per mL. ') + 'About 1 in 2,000 partners still conceive later.' : wk < 8 ? 'Test at 8 to 16 weeks. Counting ejaculations does not predict clearance.' : move && swim > 0 ? 'Moving sperm mean the vas may still be open. Repeat the test. Up to 1% need a second procedure.' : move ? 'Moving sperm and a count of 0 do not fit together. Check the sample.' : 'More than 100,000 per mL. Repeat the test.'}</Verdict>
        </div>
      </div>
    </Frame>
  );
}

export const TOOLS_CN: Record<string, () => ReactElement> = {
  'mec-engine': () => <MecEngine />,
  'failure-lab': () => <FailureLab />,
  'clot-risk': () => <ClotRisk />,
  'missed-pill': () => <MissedPill />,
  'start-switch': () => <StartSwitch />,
  'bleeding-on-method': () => <BleedingOnMethod />,
  'ec-chooser': () => <EcChooser />,
  'iud-lab': () => <IudLab />,
  'iud-duration': () => <IudDuration />,
  'sterilization-compare': () => <SterilizationCompare />,
};
