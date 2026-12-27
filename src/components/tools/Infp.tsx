/* eslint-disable react-refresh/only-export-components */
import { useState, type ReactElement, type ReactNode } from 'react';
import { Segmented, Slider, Toggle, Verdict } from '@/components/ui/Controls';
import { rangeFill } from '@/lib/range';
import { Plot } from '@/components/ui/Plot';
import { pathOf } from '@/lib/plot';
import { cn } from '@/lib/utils';
import { Frame, Stat } from './Frame';
import { Tree, type TreeNode } from './Kit';
import {
  CMV_SEV, CMV_TX, RANGE, RUB_SEV, RUB_TX, SIGN_INF, TITERS,
  adequate, benzathineInfant, cToF, clamp, colonized, dilutions, dosesBy, gbsDecision, gbsDrug, gbsNewborn, hbvPlan, hivPlan, hsvPlan, iaiClass, iaiDrugs,
  outOf1000, pvstRead, rankSigns, readSero, severity, stageOf, STAGE_NAME, syphDoses, syphScenario, tenofovirNeeded, transmission,
  type CurveInf, type GbsIn, type HbvIn, type HsvIn, type IaiIn, type MatTx, type Pt, type SeroIn, type Sign, type SignInf,
} from '@/lib/clinical/infp';

const RED = 'hsl(350 72% 50%)';
const BLUE = 'hsl(215 70% 52%)';
const AMBER = 'hsl(35 85% 48%)';
const GREEN = 'hsl(150 55% 42%)';
const VIOLET = 'hsl(265 55% 58%)';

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
/** Range input for a named scale: shows the name of the step, not its index. */
function Step({ label, shown, value, min, max, onChange, hint }: { label: string; shown: string; value: number; min: number; max: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2 text-sm"><span className="font-medium">{label}</span><span className="text-base font-semibold tabular-nums">{shown}</span></span>
      <input type="range" style={rangeFill(value, min, max)} min={min} max={max} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} className="mt-1 w-full" aria-label={label} aria-valuetext={shown} />
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </label>
  );
}
function Bullets({ items }: { items: string[] }) {
  return <ul className="list-disc space-y-0.5 pl-5 text-sm">{items.map((t) => <li key={t}>{t}</li>)}</ul>;
}

/* ───────────── 1. torch-serology ───────────── */
const SERO_PRESETS: { l: string; v: SeroIn }[] = [
  { l: 'CMV, low avidity at 10 weeks', v: { inf: 'cmv', igg: true, igm: true, avidity: 'low', weeks: 10, earlier: 'none', earlierWeek: 5 } },
  { l: 'CMV IgM, high avidity', v: { inf: 'cmv', igg: true, igm: true, avidity: 'high', weeks: 11, earlier: 'none', earlierWeek: 5 } },
  { l: 'Toxoplasma seroconversion', v: { inf: 'toxo', igg: true, igm: true, avidity: 'low', weeks: 24, earlier: 'neg', earlierWeek: 20 } },
  { l: 'Teacher, parvovirus', v: { inf: 'parvo', igg: true, igm: true, avidity: 'none', weeks: 16, earlier: 'neg', earlierWeek: 13 } },
];
const igmCurve = (t: number) => (t < 1 ? 0 : 95 * Math.exp(-((t - 4) ** 2) / (t < 4 ? 5 : 110)));
const iggCurve = (t: number) => (t < 1.5 ? 0 : 88 * (1 - Math.exp(-(t - 1.5) / 2.2)));
const avCurve = (t: number) => (t < 1.5 ? 0 : 10 + 80 / (1 + Math.exp(-(t - 13) / 2.6)));
const curvePts = (f: (t: number) => number): Pt[] => Array.from({ length: 61 }, (_, k) => [k / 2, f(k / 2)]);

function TorchSerology() {
  const [s, setS] = useState<SeroIn>(SERO_PRESETS[0].v);
  const set = (p: Partial<SeroIn>) => setS((o) => { const n = { ...o, ...p }; return { ...n, earlierWeek: clamp(n.earlierWeek, 0, n.weeks) }; });
  const r = readSero(s);
  const X = (w: number) => 16 + ((clamp(w, -8, 40) + 8) / 48) * 328;
  const ago = r.window ? clamp(s.weeks - (Math.max(-8, r.window[0]) + r.window[1]) / 2, 0, 30) : null;
  const span = r.window ? `${r.window[0] < 0 ? `${Math.abs(r.window[0])} weeks before the last period` : `${r.window[0]} weeks`} to ${r.window[1]} weeks` : '';
  return (
    <Frame id="torch-serology" title="Read the serology, date the infection" sub="Set the results. The reading, the risk by timing and the next test follow." src={['ip-ecci24', 'ip-chatzakis20', 'ip-dunn99', 'ip-miller82', 'ip-parvo24']}>
      <Presets items={SERO_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Infection" value={s.inf} onChange={(v) => set({ inf: v })} options={[{ v: 'cmv', l: 'CMV' }, { v: 'toxo', l: 'Toxo' }, { v: 'rubella', l: 'Rubella' }, { v: 'parvo', l: 'Parvo' }]} />
          <div className="grid grid-cols-2 gap-2">
            <Toggle label={`IgG ${s.igg ? 'positive' : 'negative'}`} on={s.igg} onChange={(v) => set({ igg: v })} />
            <Toggle label={`IgM ${s.igm ? 'positive' : 'negative'}`} on={s.igm} onChange={(v) => set({ igm: v })} />
          </div>
          {s.inf !== 'parvo' && s.igg && (
            <Segmented label="IgG avidity" value={s.avidity} onChange={(v) => set({ avidity: v })} options={[{ v: 'none', l: 'Not done' }, { v: 'low', l: 'Low' }, { v: 'mid', l: 'Middle' }, { v: 'high', l: 'High' }]} />
          )}
          <Slider label="Weeks today" value={s.weeks} min={5} max={38} unit=" wk" onChange={(v) => set({ weeks: v })} />
          <Segmented label="Stored earlier sample, IgG" value={s.earlier} onChange={(v) => set({ earlier: v })} options={[{ v: 'none', l: 'None' }, { v: 'neg', l: 'Negative' }, { v: 'pos', l: 'Positive' }]} />
          {s.earlier !== 'none' && <Slider label="That sample was taken at" value={s.earlierWeek} min={0} max={s.weeks} unit=" wk" onChange={(v) => set({ earlierWeek: v })} />}
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.tone} title={r.title}>{r.why}</Verdict>
          <svg viewBox="0 0 360 92" className="h-auto w-full" role="img" aria-label="When the infection could have happened">
            <title>{r.window ? `Possible infection: ${span}` : 'No infection window in this pregnancy'}</title>
            {([[-8, 0, 'before'], [0, 14, '1st'], [14, 28, '2nd'], [28, 40, '3rd']] as [number, number, string][]).map(([a, b, l], k) => (
              <g key={l}>
                <rect x={X(a)} y={34} width={X(b) - X(a)} height={18} fill={`hsl(${[210, 20, 35, 150][k]} 45% 50% / .22)`} />
                <text x={(X(a) + X(b)) / 2} y={66} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">{l}</text>
              </g>
            ))}
            {r.window && <rect x={X(r.window[0])} y={30} width={Math.max(4, X(r.window[1]) - X(r.window[0]))} height={26} rx={5} fill={RED} fillOpacity={0.45} stroke={RED} />}
            <line x1={X(s.weeks)} x2={X(s.weeks)} y1={22} y2={60} stroke="currentColor" strokeWidth={2} />
            <text x={clamp(X(s.weeks), 24, 336)} y={16} fontSize={11} textAnchor="middle" fill="currentColor">{`today ${s.weeks}`}</text>
            <text x={16} y={86} fontSize={11} fill="currentColor" className="text-muted-foreground">{r.window ? 'Red: when the infection could have happened' : 'No window to draw for this pattern'}</text>
          </svg>
          <div className="rounded-xl border p-3">
            <Row k="Transmission">{r.tx}</Row>
            <Row k="Harm">{r.harm}</Row>
            <Row k="Next test"><b>{r.next}</b></Row>
          </div>
          <Bullets items={r.plan} />
        </div>
      </div>
      <div className="mt-4 min-w-0">
        <div className="mb-1 text-sm font-medium">How the antibodies move after infection (schematic)</div>
        <Plot x={[0, 30]} y={[0, 100]} h={190} xTicks={[0, 5, 10, 15, 20, 25, 30]} xLabel="weeks since infection" yLabel="relative level" title="IgM, IgG and avidity after a primary infection">
          {(sx, sy) => (
            <g>
              <path d={pathOf(curvePts(igmCurve), sx, sy)} fill="none" stroke={RED} strokeWidth={2.2} />
              <path d={pathOf(curvePts(iggCurve), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.2} />
              <path d={pathOf(curvePts(avCurve), sx, sy)} fill="none" stroke={GREEN} strokeWidth={2.2} strokeDasharray="6 4" />
              <text x={sx(17)} y={sy(28)} fontSize={11} fill={RED}>IgM</text>
              <text x={sx(24)} y={sy(93)} fontSize={11} fill={BLUE}>IgG</text>
              <text x={sx(16.5)} y={sy(66)} fontSize={11} fill={GREEN}>avidity</text>
              {ago !== null && <line x1={sx(ago)} x2={sx(ago)} y1={sy(0)} y2={sy(100)} stroke="currentColor" strokeDasharray="3 3" />}
              {ago !== null && <text x={sx(clamp(ago, 3, 26))} y={sy(3)} fontSize={10} textAnchor="middle" fill="currentColor">she is about here</text>}
            </g>
          )}
        </Plot>
      </div>
    </Frame>
  );
}

/* ───────────── 2. transmission-curves ───────────── */
const TOXO_PTS: Pt[] = [[13, 6], [36, 72]];
const CURVES: Record<CurveInf, { l: string; tx: Pt[]; sev: Pt[]; src: string; note: string }> = {
  cmv: { l: 'CMV', tx: CMV_TX, sev: CMV_SEV, src: 'Chatzakis 2020: 2,942 fetuses for transmission, 796 for harm', note: 'Transmission climbs, serious harm collapses after the first trimester. That is why valacyclovir trials enrolled only early infections.' },
  toxo: { l: 'Toxoplasma', tx: TOXO_PTS, sev: [], src: 'Dunn 1999: 603 maternal infections', note: 'Late infection crosses often and shows little at birth. The combined risk of a child infected with early signs peaked at about 10% with infection at 24 to 30 weeks.' },
  rubella: { l: 'Rubella', tx: RUB_TX, sev: RUB_SEV, src: 'Miller 1982: more than 1,000 women', note: 'Before 11 weeks, almost every exposed fetus is infected and every infected one was harmed. After 16 weeks none was. Transmission climbs again near term (no figure in the abstract, so the line stops).' },
};
function TransmissionCurves() {
  const [inf, setInf] = useState<CurveInf>('cmv');
  const [wk, setWk] = useState(9);
  const [lo, hi] = RANGE[inf];
  const w = clamp(wk, lo, hi);
  const c = CURVES[inf];
  const tx = transmission(inf, w); const sev = severity(inf, w);
  const n = 80;
  const line = (f: (v: number) => number): Pt[] => Array.from({ length: n + 1 }, (_, k) => { const v = lo + ((hi - lo) * k) / n; return [v, f(v)]; });
  return (
    <Frame id="transmission-curves" title="Crossing against harm" sub="Move the week of maternal infection. Dots are published values; lines join them." src={['ip-chatzakis20', 'ip-dunn99', 'ip-miller82']}>
      <Segmented value={inf} onChange={(v) => setInf(v)} label="Infection" options={[{ v: 'cmv', l: 'CMV' }, { v: 'toxo', l: 'Toxoplasma' }, { v: 'rubella', l: 'Rubella' }]} />
      <div className="mt-3 min-w-0">
        <Plot x={[-8, 40]} y={[0, 100]} h={250} xTicks={[-8, 0, 10, 20, 30, 40]} yTicks={[0, 25, 50, 75, 100]} xLabel="week of maternal infection (0 = last period)" yLabel="percent" title={`${c.l}: transmission and severity by week of infection`}>
          {(sx, sy) => (
            <g>
              <path d={pathOf(line((v) => transmission(inf, v)), sx, sy)} fill="none" stroke={BLUE} strokeWidth={2.5} />
              {c.sev.length > 0 && <path d={pathOf(line((v) => severity(inf, v) ?? -1).filter((p) => p[1] >= 0), sx, sy)} fill="none" stroke={RED} strokeWidth={2.5} strokeDasharray="6 4" />}
              {c.tx.map((p) => <circle key={`t${p[0]}`} cx={sx(p[0])} cy={sy(p[1])} r={3.6} fill={BLUE} />)}
              {c.sev.map((p) => <circle key={`s${p[0]}`} cx={sx(p[0])} cy={sy(p[1])} r={3.6} fill={RED} />)}
              <line x1={sx(w)} x2={sx(w)} y1={sy(0)} y2={sy(100)} stroke="currentColor" strokeDasharray="3 3" />
              <circle cx={sx(w)} cy={sy(tx)} r={5.5} fill="none" stroke={BLUE} strokeWidth={2} />
              {sev !== null && <circle cx={sx(w)} cy={sy(sev)} r={5.5} fill="none" stroke={RED} strokeWidth={2} />}
            </g>
          )}
        </Plot>
      </div>
      <div className="mb-2 flex flex-wrap gap-4 text-xs"><span style={{ color: BLUE }}>solid: crosses to the fetus</span><span style={{ color: RED }}>{c.sev.length ? 'dashed: harm if infected' : 'harm: no percentage by week published in the abstract'}</span></div>
      <Slider label="Maternal infection at" value={w} min={lo} max={hi} unit=" wk" onChange={setWk} hint={STAGE_NAME[stageOf(w)]} />
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat label="Fetus infected" value={`${Math.round(tx)}%`} tone={BLUE} />
        <Stat label="Harmed if infected" value={sev === null ? 'not stated' : `${sev < 1 ? sev.toFixed(1) : Math.round(sev)}%`} tone={RED} />
        <Stat label="Harmed per 1,000 maternal infections" value={sev === null ? 'not stated' : outOf1000(tx, sev)} />
      </div>
      <p className="mt-3 text-sm">{c.note}</p>
      <p className="mt-1 text-xs text-muted-foreground">{c.src}. Values between the dots are drawn, not measured.</p>
    </Frame>
  );
}

/* ───────────── 3. fetal-signs ───────────── */
const SIGNS: { id: Sign; l: string; where: 'fetus' | 'newborn' | 'both' }[] = [
  { id: 'periv', l: 'Calcifications around the ventricles', where: 'both' }, { id: 'diffuse', l: 'Scattered brain calcifications', where: 'both' },
  { id: 'ventric', l: 'Large ventricles, hydrocephalus', where: 'both' }, { id: 'micro', l: 'Small head', where: 'both' },
  { id: 'bowel', l: 'Echogenic bowel', where: 'fetus' }, { id: 'liver', l: 'Big liver or spleen', where: 'both' },
  { id: 'hydrops', l: 'Ascites, hydrops', where: 'both' }, { id: 'mca', l: 'Fast MCA flow (anemia)', where: 'fetus' }, { id: 'placenta', l: 'Thick placenta', where: 'fetus' },
  { id: 'limb', l: 'Short limb, contracture, skin scar', where: 'both' }, { id: 'heart', l: 'Heart defect (duct, pulmonary artery)', where: 'both' }, { id: 'growth', l: 'Growth restriction', where: 'both' },
  { id: 'cataract', l: 'Cataract', where: 'newborn' }, { id: 'eye', l: 'Chorioretinitis or retinal scar', where: 'newborn' }, { id: 'hearing', l: 'Failed hearing screen', where: 'newborn' },
  { id: 'rash', l: 'Rash or petechiae', where: 'newborn' }, { id: 'platelets', l: 'Low platelets', where: 'newborn' }, { id: 'bone', l: 'Long-bone changes on X-ray', where: 'newborn' }, { id: 'snuffles', l: 'Bloody snuffles', where: 'newborn' },
];
function FetalScan({ on, hue }: { on: Set<Sign>; hue: number }) {
  const has = (k: Sign) => on.has(k);
  const mark = `hsl(${hue} 90% 60%)`;
  const ring = (cx: number, cy: number, r: number, k: string) => <circle key={k} cx={cx} cy={cy} r={r} fill="none" stroke={mark} strokeWidth={2} strokeDasharray="4 3" />;
  const hr = has('micro') ? 33 : 43;
  return (
    <svg viewBox="0 0 360 250" className="h-auto w-full rounded-xl" role="img" aria-label="Schematic fetal ultrasound with the chosen findings marked">
      <title>{`Schematic fetal ultrasound, ${on.size} findings chosen`}</title>
      <rect width={360} height={250} fill="hsl(220 15% 6%)" />
      <path d="M150 6 H210 L352 214 Q180 262 8 214 Z" fill="hsl(220 8% 13%)" />
      <path d={`M60 62 Q180 ${has('placenta') ? 14 : 26} 300 62 Q180 ${has('placenta') ? 78 : 56} 60 62 Z`} fill="hsl(30 8% 52%)" opacity={0.8} />
      <text x={180} y={has('placenta') ? 58 : 55} fontSize={10} textAnchor="middle" fill="hsl(0 0% 12%)">placenta</text>
      <circle cx={104} cy={140} r={hr} fill="hsl(220 6% 22%)" stroke="hsl(0 0% 88%)" strokeWidth={3} />
      <line x1={104 - hr + 6} x2={104 + hr - 6} y1={140} y2={140} stroke="hsl(0 0% 55%)" strokeWidth={1.2} />
      {[-1, 1].map((k) => <ellipse key={k} cx={104} cy={140 + k * (has('ventric') ? 15 : 12)} rx={has('ventric') ? 24 : 14} ry={has('ventric') ? 10 : 4} fill="hsl(220 20% 5%)" stroke="hsl(0 0% 60%)" strokeWidth={1} />)}
      {has('periv') && [0, 1, 2, 3, 4, 5].map((k) => <circle key={k} cx={84 + k * 8} cy={k % 2 ? 128 : 152} r={2.2} fill="white" />)}
      {has('diffuse') && [[82, 118], [122, 116], [130, 146], [78, 158], [112, 166], [96, 112], [128, 160]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={2.2} fill="white" />)}
      <ellipse cx={222} cy={150} rx={has('growth') ? 58 : 70} ry={has('growth') ? 34 : 42} fill="hsl(220 6% 26%)" stroke="hsl(0 0% 72%)" strokeWidth={2} />
      {has('hydrops') && <ellipse cx={236} cy={150} rx={48} ry={31} fill="hsl(220 25% 5%)" />}
      <g transform="translate(180 148)">
        <circle r={14} fill="hsl(220 10% 12%)" stroke="hsl(0 0% 70%)" />
        <path d={has('heart') ? 'M-10 0 H-3 M4 0 H10 M0 -10 V10' : 'M-10 0 H10 M0 -10 V10'} stroke="hsl(0 0% 75%)" strokeWidth={1.4} />
      </g>
      <path d={has('liver') ? 'M204 126 Q250 112 268 142 Q246 166 206 158 Z' : 'M208 132 Q236 124 246 140 Q232 152 210 150 Z'} fill="hsl(30 7% 46%)" />
      <ellipse cx={258} cy={160} rx={14} ry={9} fill={has('bowel') ? 'hsl(0 0% 92%)' : 'hsl(220 5% 38%)'} />
      <path d={has('limb') ? 'M232 190 q10 10 22 6' : 'M232 190 q14 24 44 18 q14 -4 26 6'} stroke="hsl(0 0% 78%)" strokeWidth={6} strokeLinecap="round" fill="none" />
      {has('micro') && ring(104, 140, 43, 'a')}{(has('ventric') || has('periv') || has('diffuse')) && ring(104, 140, 30, 'b')}
      {has('hydrops') && ring(236, 150, 50, 'c')}{has('liver') && ring(236, 140, 34, 'd')}{has('bowel') && ring(258, 160, 18, 'e')}{has('heart') && ring(180, 148, 19, 'f')}{has('limb') && ring(248, 196, 20, 'g')}
      {has('mca') && <g><path d="M104 140 Q118 126 134 124" stroke={mark} strokeWidth={3} fill="none" /><path d="M20 236 l6 0 l4 -22 l8 18 l8 4 l4 -22 l8 18 l8 4 l4 -22 l8 18 l8 4" stroke={mark} strokeWidth={1.6} fill="none" /></g>}
      <text x={104} y={196} fontSize={10} textAnchor="middle" fill="hsl(0 0% 75%)">head</text><text x={222} y={228} fontSize={10} textAnchor="middle" fill="hsl(0 0% 75%)">chest, abdomen, limb</text>
      <text x={340} y={242} fontSize={9} textAnchor="end" fill="hsl(0 0% 55%)">drawing, not a scan</text>
    </svg>
  );
}
function FetalSigns() {
  const [view, setView] = useState<'fetus' | 'newborn'>('fetus');
  const [picked, setPicked] = useState<Sign[]>(['periv', 'bowel', 'growth']);
  const flip = (k: Sign) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const ranked = rankSigns(picked);
  const top = ranked[0];
  const any = picked.length > 0 && top.score > 0;
  const list = SIGNS.filter((x) => x.where === 'both' || x.where === view);
  return (
    <Frame id="fetal-signs" title="Findings that name the infection" sub="Tap what the scan or the newborn exam shows, or light up a pattern." src={['ip-smfm39', 'ip-msdtoxo', 'ip-cdccrs', 'ip-cdcvzv', 'ip-parvo24', 'ip-yellowzika', 'ip-msdsyph']}>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(Object.keys(SIGN_INF) as SignInf[]).map((k) => (
          <button key={k} type="button" onClick={() => setPicked((Object.keys(SIGN_INF[k].w) as Sign[]).filter((x) => (SIGN_INF[k].w[x] ?? 0) >= 2))} className="rounded-full border px-2.5 py-1 text-xs font-medium" style={{ borderColor: `hsl(${SIGN_INF[k].hue} 60% 50%)`, background: `hsl(${SIGN_INF[k].hue} 70% 50% / .12)` }}>{SIGN_INF[k].name}</button>
        ))}
        <button type="button" onClick={() => setPicked([])} className="rounded-full border px-2.5 py-1 text-xs">Clear</button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <FetalScan on={new Set(picked)} hue={any ? SIGN_INF[top.k].hue : 200} />
          <Segmented value={view} onChange={(v) => setView(v)} label="Findings from" options={[{ v: 'fetus', l: 'Ultrasound' }, { v: 'newborn', l: 'Newborn exam' }]} />
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {list.map((x) => (
              <button key={x.id} type="button" aria-pressed={picked.includes(x.id)} onClick={() => flip(x.id)} className={cn('rounded-lg border px-2.5 py-1.5 text-left text-sm transition', picked.includes(x.id) ? 'border-primary bg-primary/10 font-medium' : 'hover:bg-muted')}>{picked.includes(x.id) ? '✓ ' : ''}{x.l}</button>
            ))}
          </div>
        </div>
        <div className="min-w-0 space-y-3" aria-live="polite">
          {any ? <Verdict tone="info" title={`Best fit: ${SIGN_INF[top.k].name}`}>Prove it with: {SIGN_INF[top.k].test}.</Verdict> : <Verdict tone="info" title="Pick a finding">Nothing chosen yet, or nothing that points to these infections.</Verdict>}
          <div className="space-y-2">
            {ranked.map((o) => (
              <div key={o.k} className="text-sm">
                <div className="flex justify-between gap-2"><span className="font-medium">{SIGN_INF[o.k].name}</span><span className="text-xs text-muted-foreground">{o.hits.length} of {picked.length} fit</span></div>
                <div className="h-2.5 rounded-full bg-muted"><div className="h-2.5 rounded-full transition-all" style={{ width: `${any ? o.rel : 0}%`, background: `hsl(${SIGN_INF[o.k].hue} 65% 50%)` }} /></div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">The bars use teaching weights, not a validated score. Findings overlap, and ultrasound misses more than half of infected CMV fetuses. Genetic disease can copy any of these patterns.</p>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 4. syphilis-newborn ───────────── */
interface SyphState { exam: boolean; organism: boolean; mother: number; infant: number; tx: MatTx; days: number; relapse: boolean; workup: 'normal' | 'abnormal' | 'incomplete'; follow: boolean; kg: number }
const SY_PRESETS: { l: string; v: SyphState }[] = [
  { l: 'Treated 12 days before birth', v: { exam: false, organism: false, mother: 4, infant: 3, tx: 'preg', days: 12, relapse: false, workup: 'incomplete', follow: true, kg: 3.2 } },
  { l: 'Snuffles, no prenatal care', v: { exam: true, organism: false, mother: 7, infant: 8, tx: 'none', days: 0, relapse: false, workup: 'abnormal', follow: true, kg: 2.6 } },
  { l: 'Treated at 16 weeks', v: { exam: false, organism: false, mother: 3, infant: 2, tx: 'preg', days: 160, relapse: false, workup: 'incomplete', follow: true, kg: 3.4 } },
  { l: 'Treated years ago', v: { exam: false, organism: false, mother: 2, infant: 1, tx: 'before', days: 0, relapse: false, workup: 'incomplete', follow: true, kg: 3.1 } },
];
function TiterLadder({ mother, infant }: { mother: number; infant: number }) {
  const y = (k: number) => 212 - k * 20;
  const line = mother + 2;
  return (
    <svg viewBox="0 0 300 240" className="h-auto w-full" role="img" aria-label={`Mother ${TITERS[mother]}, infant ${TITERS[infant]}`}>
      <title>{`Titer ladder: mother ${TITERS[mother]}, infant ${TITERS[infant]}`}</title>
      {TITERS.map((t, k) => (
        <g key={t}>
          <line x1={78} x2={286} y1={y(k)} y2={y(k)} stroke="currentColor" strokeOpacity={0.13} />
          <text x={72} y={y(k) + 4} fontSize={11} textAnchor="end" fill="currentColor" className="text-muted-foreground">{t}</text>
        </g>
      ))}
      <rect x={104} y={y(mother)} width={52} height={Math.max(3, 214 - y(mother))} rx={4} fill={VIOLET} fillOpacity={0.7} />
      <rect x={196} y={y(infant)} width={52} height={Math.max(3, 214 - y(infant))} rx={4} fill={infant >= line && infant > 0 ? RED : BLUE} fillOpacity={0.75} />
      {line < TITERS.length ? <g><line x1={84} x2={286} y1={y(line)} y2={y(line)} stroke={RED} strokeWidth={2} strokeDasharray="6 4" /><text x={286} y={y(line) - 4} fontSize={10} textAnchor="end" fill={RED}>fourfold above the mother</text></g> : <text x={286} y={14} fontSize={10} textAnchor="end" fill={RED}>fourfold line is off the scale</text>}
      <text x={130} y={232} fontSize={11} textAnchor="middle" fill="currentColor">mother</text><text x={222} y={232} fontSize={11} textAnchor="middle" fill="currentColor">infant serum</text>
    </svg>
  );
}
function SyphilisNewborn() {
  const [s, setS] = useState<SyphState>(SY_PRESETS[0].v);
  const set = (p: Partial<SyphState>) => setS((o) => ({ ...o, ...p }));
  const r = syphScenario(s);
  const d = syphDoses(s.kg);
  const dil = dilutions(s.infant, s.mother);
  return (
    <Frame id="syphilis-newborn" title="Newborn of a mother with syphilis" sub="Mother's treatment, two titers and the exam give the CDC scenario, the work-up and the dose." src={['ip-cdccs', 'ip-cdcsyphpreg']}>
      <Presets items={SY_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Mother's treatment" value={s.tx} onChange={(v) => set({ tx: v })} options={[{ v: 'none', l: 'None or unknown' }, { v: 'nonpen', l: 'Not penicillin' }, { v: 'preg', l: 'Right course, in pregnancy' }, { v: 'before', l: 'Before pregnancy' }]} />
          {s.tx === 'preg' && <Slider label="First dose before birth" value={s.days} min={0} max={240} unit=" days" onChange={(v) => set({ days: v })} hint="30 days is the line" />}
          <Step label="Mother's RPR at birth" shown={TITERS[s.mother]} value={s.mother} min={1} max={9} onChange={(v) => set({ mother: v })} hint="Each step is one dilution" />
          <Step label="Infant serum RPR" shown={TITERS[s.infant]} value={s.infant} min={0} max={9} onChange={(v) => set({ infant: v })} hint={dil === 0 ? 'Same as the mother' : `${Math.abs(dil)} dilution${Math.abs(dil) === 1 ? '' : 's'} ${dil > 0 ? 'above' : 'below'} the mother`} />
          <Toggle label="Exam abnormal" hint="Snuffles, rash on palms or soles, big liver or spleen, edema, limb that will not move" on={s.exam} onChange={(v) => set({ exam: v })} />
          <Toggle label="Organism found in placenta, cord or lesion" on={s.organism} onChange={(v) => set({ organism: v })} />
          <Toggle label="Mother reinfected or titer rising" on={s.relapse} onChange={(v) => set({ relapse: v })} />
          <Slider label="Birth weight" value={s.kg} min={1} max={5} step={0.1} unit=" kg" onChange={(v) => set({ kg: v })} />
        </div>
        <div className="min-w-0 space-y-3">
          <TiterLadder mother={s.mother} infant={s.infant} />
          <Verdict tone={r.tone} title={r.title}><Bullets items={r.why} /></Verdict>
          {r.sc === 2 && (
            <div className="space-y-2">
              <Segmented label="Work-up result" value={s.workup} onChange={(v) => set({ workup: v })} options={[{ v: 'normal', l: 'All normal' }, { v: 'abnormal', l: 'Abnormal' }, { v: 'incomplete', l: 'Missing or unreadable' }]} />
              <Toggle label="Follow-up is certain" on={s.follow} onChange={(v) => set({ follow: v })} />
            </div>
          )}
          {r.sc === 4 && <Toggle label="Follow-up is certain" on={s.follow} onChange={(v) => set({ follow: v })} />}
          <div className="rounded-xl border p-3">
            <Row k="Work-up">{r.workup}</Row>
            <Row k="Treatment"><b>{r.drug}</b></Row>
            {r.course === 'ten' && <Row k="Dose">Aqueous penicillin G 50,000 units/kg × {s.kg} kg = <b>{d.per.toLocaleString('en-US')} units IV</b> every 12 hours for 7 days, then every 8 hours for 3 days: {d.n} doses if started at birth. Or procaine penicillin G, the same number of units IM once a day for 10 days.</Row>}
            {r.course === 'single' && <Row k="Dose">Benzathine penicillin G 50,000 units/kg × {s.kg} kg = <b>{benzathineInfant(s.kg).toLocaleString('en-US')} units IM</b> once.</Row>}
            <Row k="Follow-up">{r.follow}</Row>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 5. hiv-birth ───────────── */
const VLS = [20, 40, 50, 120, 400, 1000, 1500, 6400, 50000, 300000];
interface HivState { k: number; unknown: boolean; weeks: number; since20: boolean; state: 'planned' | 'labor' | 'ruptured'; kg: number }
const HIV_PRESETS: { l: string; v: HivState }[] = [
  { l: 'Suppressed all pregnancy', v: { k: 0, unknown: false, weeks: 39, since20: true, state: 'labor', kg: 3.4 } },
  { l: '400 copies at 36 weeks', v: { k: 4, unknown: false, weeks: 37, since20: false, state: 'planned', kg: 3 } },
  { l: '6,400 copies', v: { k: 7, unknown: false, weeks: 38, since20: false, state: 'planned', kg: 3.1 } },
  { l: 'No care, in labor', v: { k: 8, unknown: true, weeks: 35, since20: false, state: 'labor', kg: 2.4 } },
];
function HivBirth() {
  const [s, setS] = useState<HivState>(HIV_PRESETS[2].v);
  const set = (p: Partial<HivState>) => setS((o) => ({ ...o, ...p }));
  const vl = s.unknown ? null : VLS[s.k];
  const r = hivPlan({ vl, weeks: s.weeks, since20: s.since20, state: s.state, kg: s.kg });
  const X = (v: number) => 20 + ((Math.log10(v) - 1) / 5) * 320;
  return (
    <Frame id="hiv-birth" title="HIV: from viral load to birth plan and infant drugs" sub="Two lines matter: 50 and 1,000 copies/mL." src={['ip-hhsintra', 'ip-hhsinfant', 'ip-hhsnews']}>
      <Presets items={HIV_PRESETS} onPick={setS} />
      <svg viewBox="0 0 360 74" className="h-auto w-full" role="img" aria-label="Viral load scale">
        <title>{vl === null ? 'Viral load unknown: treat as above 1,000' : `Viral load ${vl} copies per mL`}</title>
        <rect x={X(10)} y={26} width={X(50) - X(10)} height={16} fill={GREEN} fillOpacity={0.5} /><rect x={X(50)} y={26} width={X(1000) - X(50)} height={16} fill={AMBER} fillOpacity={0.5} /><rect x={X(1000)} y={26} width={X(1000000) - X(1000)} height={16} fill={RED} fillOpacity={0.5} />
        {[50, 1000, 100000].map((v) => <text key={v} x={X(v)} y={58} fontSize={11} textAnchor="middle" fill="currentColor">{v.toLocaleString('en-US')}</text>)}
        <text x={X(20)} y={72} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">ordinary</text><text x={X(224)} y={72} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">drug optional</text><text x={X(30000)} y={72} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">cesarean, zidovudine</text>
        {vl !== null ? <path d={`M${X(vl)} 25 l-6 -12 h12 Z`} fill="currentColor" /> : <text x={X(30000)} y={18} fontSize={12} textAnchor="middle" fill="currentColor">unknown counts here</text>}
      </svg>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Toggle label="Viral load unknown" on={s.unknown} onChange={(v) => set({ unknown: v })} />
          {!s.unknown && <Step label="Viral load near birth" shown={`${VLS[s.k].toLocaleString('en-US')} copies/mL`} value={s.k} min={0} max={VLS.length - 1} onChange={(v) => set({ k: clamp(v, 0, VLS.length - 1) })} hint="Step through typical values" />}
          {!s.unknown && VLS[s.k] < 50 && <Toggle label="Below 50 since 20 weeks" hint="Every test from 20 weeks to birth" on={s.since20} onChange={(v) => set({ since20: v })} />}
          <Segmented label="Now" value={s.state} onChange={(v) => set({ state: v })} options={[{ v: 'planned', l: 'Not in labor' }, { v: 'labor', l: 'In labor' }, { v: 'ruptured', l: 'Membranes ruptured' }]} />
          <Slider label="Weeks at birth" value={s.weeks} min={30} max={41} unit=" wk" onChange={(v) => set({ weeks: v })} />
          <Slider label="Infant weight" value={s.kg} min={1} max={4.6} step={0.1} unit=" kg" onChange={(v) => set({ kg: v })} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.b === 'low' ? 'ok' : r.b === 'mid' ? 'warn' : 'stop'} title={r.cs}>{r.arom}</Verdict>
          <div className="rounded-xl border p-3">
            <Row k="In labor"><b>{r.zdv}</b>{r.b !== 'low' && <> (2 mg/kg over 1 hour, then 1 mg/kg/hour, begun at least 3 hours before a planned cesarean)</>}</Row>
            <Row k="Infant risk">{r.risk === 'high' ? 'High' : r.risk === 'low' ? 'Low' : 'Between'}</Row>
            <Row k="Infant drugs"><b>{r.infant}</b>, first dose within 6 hours</Row>
            <Row k="Zidovudine">{r.per} mg/kg × {s.kg} kg = <b>{r.dose} mg by mouth twice a day</b>{s.weeks < 35 ? ' (3 mg/kg from 2 weeks of age)' : ''}</Row>
            <Row k="Tests">{r.risk === 'low' ? 'HIV nucleic acid test later in the first months; a birth test is optional if not breastfed' : 'HIV nucleic acid test at birth, before or just after the first dose'}</Row>
            <Row k="Feeding">{r.feed}</Row>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 6. hepb-newborn ───────────── */
const HB_PRESETS: { l: string; v: HbvIn & { dna: number } }[] = [
  { l: 'Positive mother, term, 2 hours', v: { mother: 'pos', g: 3300, hours: 2, dna: 7 } },
  { l: 'Unknown, 1,700 g', v: { mother: 'unk', g: 1700, hours: 5, dna: 3 } },
  { l: 'Unknown, term', v: { mother: 'unk', g: 3200, hours: 6, dna: 3 } },
  { l: 'Positive, found on day 2', v: { mother: 'pos', g: 3000, hours: 40, dna: 6 } },
];
function HepbNewborn() {
  const [s, setS] = useState(HB_PRESETS[0].v);
  const [ag, setAg] = useState(false);
  const [ab, setAb] = useState(120);
  const set = (p: Partial<typeof s>) => setS((o) => ({ ...o, ...p }));
  const r = hbvPlan(s);
  const dna = 10 ** s.dna;
  const X = (h: number) => 16 + (h <= 12 ? (h / 12) * 160 : h <= 168 ? 160 + ((h - 12) / 156) * 130 : 290 + ((Math.min(h, 200) - 168) / 32) * 38);
  return (
    <Frame id="hepb-newborn" title="Hepatitis B: the first 12 hours" sub="Mother's HBsAg, birth weight and the hours since birth decide vaccine and immune globulin." src={['ip-hbvmmwr18', 'ip-hbvcdc', 'ip-hbvnj', 'ip-hbvuic26']}>
      <Presets items={HB_PRESETS} onPick={setS} />
      <svg viewBox="0 0 360 72" className="h-auto w-full" role="img" aria-label="Clock since birth">
        <title>{`${s.hours} hours since birth, ${r.left} hours left in the 12-hour window`}</title>
        <rect x={16} y={26} width={160} height={16} fill={GREEN} fillOpacity={0.5} /><rect x={176} y={26} width={130} height={16} fill={AMBER} fillOpacity={0.5} /><rect x={306} y={26} width={38} height={16} fill={RED} fillOpacity={0.5} />
        <text x={16} y={57} fontSize={10.5} fill="currentColor">birth</text><text x={176} y={57} fontSize={10.5} textAnchor="middle" fill="currentColor">12 h</text><text x={306} y={57} fontSize={10.5} textAnchor="middle" fill="currentColor">day 7</text>
        <text x={96} y={70} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">best window</text><text x={241} y={70} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">late, still give</text>
        <path d={`M${X(s.hours)} 25 l-6 -12 h12 Z`} fill="currentColor" />
      </svg>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Mother's HBsAg" value={s.mother} onChange={(v) => set({ mother: v })} options={[{ v: 'pos', l: 'Positive' }, { v: 'unk', l: 'Unknown' }, { v: 'neg', l: 'Negative' }]} />
          <Slider label="Birth weight" value={s.g} min={800} max={4500} step={50} unit=" g" onChange={(v) => set({ g: v })} hint="2,000 g is the line" />
          <Slider label="Hours since birth" value={s.hours} min={0} max={192} unit=" h" onChange={(v) => set({ hours: v })} />
          {s.mother === 'pos' && <Step label="Mother's HBV DNA in pregnancy" shown={`${dna.toLocaleString('en-US')} IU/mL`} value={s.dna} min={2} max={9} onChange={(v) => set({ dna: v })} hint={tenofovirNeeded(dna) ? 'Above 200,000: tenofovir from about 28 weeks' : 'At or below 200,000: no antiviral just for the infant'} />}
          <div className="rounded-xl bg-muted/50 p-3">
            <div className="mb-2 text-sm font-medium">Read the 9 to 12 month test</div>
            <Toggle label={`HBsAg ${ag ? 'positive' : 'negative'}`} on={ag} onChange={setAg} />
            <div className="mt-2"><Slider label="Anti-HBs" value={ab} min={0} max={200} step={2} unit=" mIU/mL" onChange={setAb} /></div>
            <p className="mt-2 text-sm font-medium" aria-live="polite">{pvstRead(ag, ab)}.</p>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.tone} title={s.mother === 'pos' ? 'Vaccine and immune globulin' : s.mother === 'unk' ? (r.small ? 'Vaccine and immune globulin if the result is not back' : 'Vaccine now, test the mother now') : 'Vaccine only'}>
            {s.mother === 'neg' ? 'The 2025 federal vote for a case-by-case birth dose was stayed by a court in March 2026. AAP advises the birth dose for all.' : r.left > 0 ? `${r.left} hour${r.left === 1 ? '' : 's'} left in the 12-hour window.` : 'The 12-hour window has passed.'}
          </Verdict>
          <div className="rounded-xl border p-3">
            <Row k="Vaccine">{r.vac}</Row>
            <Row k="Immune globulin">{r.ig}</Row>
            <Row k="Series">{r.doses}. {s.mother !== 'neg' && 'Last dose not before 24 weeks of age.'}</Row>
            <Row k="Blood test">{r.pvst}</Row>
            <Row k="Breastfeeding">Yes, no need to wait for the injections.</Row>
          </div>
          <div className="grid grid-cols-2 gap-2"><Stat label="Infected without protection, HBeAg+" value="about 85%" tone={RED} /><Stat label="With vaccine and globulin" value="about 1%" tone={GREEN} /></div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 7. hsv-birth ───────────── */
const HSV_PRESETS: { l: string; v: HsvIn }[] = [
  { l: 'Recurrent, no lesions', v: { hist: 'recurrent', lesion: 'none' } },
  { l: 'First sores ever, at 38 weeks', v: { hist: 'first3', lesion: 'genital' } },
  { l: 'Tingling vulva in labor', v: { hist: 'recurrent', lesion: 'prodrome' } },
  { l: 'Blister on the thigh', v: { hist: 'recurrent', lesion: 'away' } },
];
function HsvBirth() {
  const [s, setS] = useState<HsvIn>(HSV_PRESETS[1].v);
  const r = hsvPlan(s);
  const bars = [{ l: 'Acquired near birth', lo: 30, hi: 50, on: r.risk === '30 to 50%' }, { l: 'Recurrent or first half', lo: 0, hi: 1, on: r.risk === 'Under 1%' }];
  return (
    <Frame id="hsv-birth" title="Herpes at the onset of labor" sub="History sets the risk to the newborn; what you see today sets the route." src={['ip-cdcherpes', 'ip-acogherpes']}>
      <Presets items={HSV_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="History" value={s.hist} onChange={(v) => setS({ ...s, hist: v })} options={[{ v: 'none', l: 'Never' }, { v: 'recurrent', l: 'Recurrent' }, { v: 'first12', l: 'First, early in pregnancy' }, { v: 'first3', l: 'First, 3rd trimester' }]} />
          <Segmented label="Today in labor" value={s.lesion} onChange={(v) => setS({ ...s, lesion: v })} options={[{ v: 'none', l: 'No lesions' }, { v: 'genital', l: 'Genital lesion' }, { v: 'prodrome', l: 'Prodrome' }, { v: 'away', l: 'Thigh, buttock' }]} />
          <svg viewBox="0 0 340 100" className="h-auto w-full" role="img" aria-label="Neonatal transmission by timing of maternal infection">
            <title>Neonatal transmission: 30 to 50 percent if acquired near birth, under 1 percent if recurrent</title>
            {bars.map((b, k) => (
              <g key={b.l} opacity={b.on ? 1 : 0.45}>
                <text x={6} y={24 + k * 40} fontSize={11.5} fill="currentColor" fontWeight={b.on ? 700 : 400}>{b.l}</text>
                <rect x={6} y={30 + k * 40} width={300} height={12} rx={4} fill="currentColor" fillOpacity={0.1} />
                <rect x={6} y={30 + k * 40} width={b.hi * 5} height={12} rx={4} fill={RED} fillOpacity={0.35} />
                <rect x={6} y={30 + k * 40} width={Math.max(2, b.lo * 5)} height={12} rx={4} fill={RED} fillOpacity={0.8} />
                <text x={Math.max(20, b.hi * 5 + 12)} y={40 + k * 40} fontSize={11} fill="currentColor">{k === 0 ? '30 to 50%' : 'under 1%'}</text>
              </g>
            ))}
          </svg>
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.tone} title={r.mode}>{r.why}</Verdict>
          <div className="rounded-xl border p-3">
            <Row k="Newborn risk">{r.risk}</Row>
            <Row k="Newborn">{r.newborn}</Row>
            <Row k="Suppression">{r.supp}</Row>
            <Row k="If disease">Acyclovir 20 mg/kg IV every 8 hours: 14 days for skin, eye and mouth, 21 days for brain or disseminated.</Row>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 8. gbs-engine ───────────── */
interface GbsState extends GbsIn { hours: number; ill: boolean; lowRisk: boolean }
const G0: GbsState = { cult: 'pos', age: 3, urine: false, prior: false, priorCol: false, weeks: 39, rom: 2, temp: 37, planned: false, allergy: 'none', clinda: 'U', iai: false, kg: 78, hours: 3, ill: false, lowRisk: false };
const GBS_PRESETS: { l: string; v: GbsState }[] = [
  { l: 'Positive, no allergy', v: G0 },
  { l: 'Old negative, long rupture', v: { ...G0, cult: 'neg', age: 6, weeks: 40, rom: 20 } },
  { l: 'Anaphylaxis, resistant', v: { ...G0, allergy: 'high', clinda: 'R', hours: 6 } },
  { l: 'Preterm labor, unknown', v: { ...G0, cult: 'none', weeks: 33, hours: 5 } },
  { l: 'Planned cesarean', v: { ...G0, planned: true, rom: 0 } },
];
function GbsEngine() {
  const [s, setS] = useState<GbsState>(G0);
  const set = (p: Partial<GbsState>) => setS((o) => ({ ...o, ...p }));
  const d = gbsDecision(s);
  const rx = gbsDrug(s);
  const giving = d.give === 'yes' || d.give === 'offer';
  const ok = giving && adequate(rx.d, s.hours);
  const nb = gbsNewborn({ weeks: s.weeks, ill: s.ill, temp: s.temp, indicated: d.give === 'yes', ok, lowRiskPreterm: s.lowRisk && s.weeks < 35 && s.rom === 0 });
  const broad = d.give === 'broad';
  return (
    <Frame id="gbs-engine" title="Group B strep: from swab to nursery" sub="Three answers: antibiotic or not, which one, and what the newborn needs." src={['ip-gbscrico', 'ip-gbsduff', 'ip-gbsnews', 'ip-aapgbs20']}>
      <Presets items={GBS_PRESETS} onPick={setS} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Segmented label="Culture this pregnancy" value={s.cult} onChange={(v) => set({ cult: v })} options={[{ v: 'pos', l: 'Positive' }, { v: 'neg', l: 'Negative' }, { v: 'none', l: 'Not done' }]} />
          {s.cult === 'neg' && <Slider label="Age of the culture" value={s.age} min={0} max={9} unit=" wk" onChange={(v) => set({ age: v })} hint="Valid for 5 weeks" />}
          <div className="grid gap-2 sm:grid-cols-2">
            <Toggle label="GBS in urine this pregnancy" on={s.urine} onChange={(v) => set({ urine: v })} />
            <Toggle label="Previous infant had GBS disease" on={s.prior} onChange={(v) => set({ prior: v })} />
            <Toggle label="Carrier in a past pregnancy" on={s.priorCol} onChange={(v) => set({ priorCol: v })} />
            <Toggle label="Planned cesarean, no labor" on={s.planned} onChange={(v) => set({ planned: v })} />
          </div>
          <Slider label="Weeks" value={s.weeks} min={24} max={42} unit=" wk" onChange={(v) => set({ weeks: v })} />
          <Slider label="Membranes ruptured" value={s.rom} min={0} max={48} unit=" h" onChange={(v) => set({ rom: v })} hint="0 = intact. 18 hours is the line." />
          <Slider label={`Temperature (${cToF(s.temp).toFixed(1)} F)`} value={s.temp} min={36.5} max={40} step={0.1} unit=" C" onChange={(v) => set({ temp: v })} />
          <Toggle label="Suspected intraamniotic infection" on={s.iai} onChange={(v) => set({ iai: v })} />
          <Segmented label="Penicillin allergy" value={s.allergy} onChange={(v) => set({ allergy: v })} options={[{ v: 'none', l: 'None' }, { v: 'low', l: 'Low risk' }, { v: 'high', l: 'High risk' }]} />
          {s.allergy === 'high' && <Segmented label="Isolate and clindamycin" value={s.clinda} onChange={(v) => set({ clinda: v })} options={[{ v: 'S', l: 'Susceptible' }, { v: 'R', l: 'Resistant' }, { v: 'U', l: 'Not known' }]} />}
          {s.allergy === 'high' && s.clinda !== 'S' && <Slider label="Mother's weight" value={s.kg} min={40} max={160} unit=" kg" onChange={(v) => set({ kg: v })} />}
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={d.give === 'yes' ? 'warn' : d.give === 'no' ? 'ok' : d.give === 'offer' ? 'info' : 'stop'} title={d.give === 'yes' ? 'Give the antibiotic in labor' : d.give === 'no' ? 'No GBS prophylaxis' : d.give === 'offer' ? 'Offer it, decide together' : 'Treat the infection instead'}>
            <b>{d.status}.</b> {d.why}
          </Verdict>
          {broad && <div className="rounded-xl border p-3 text-sm">{iaiDrugs(s.allergy, 'undelivered').base}.</div>}
          {giving && (
            <div className="rounded-xl border p-3">
              <Row k="Drug"><b>{rx.name}</b></Row>
              <Row k="Dose">{rx.first}, then {rx.then} until birth</Row>
              <Row k="Why">{rx.why}</Row>
            </div>
          )}
          {giving && (
            <>
              <Slider label="First dose to birth" value={s.hours} min={0} max={12} step={0.5} unit=" h" onChange={(v) => set({ hours: v })} />
              <svg viewBox="0 0 360 150" className="h-auto w-full" role="img" aria-label="Newborn colonization by hours of antibiotic before birth">
                <title>{`${s.hours} hours before birth: about ${colonized(s.hours)} percent of newborns colonized in the published series`}</title>
                {([[0, 1, 46], [1, 2, 29], [2, 4, 2.9], [4, 12, 1.2]] as [number, number, number][]).map(([a, b, v]) => {
                  const x = 34 + a * 26; const hh = v * 2; const here = (s.hours >= a && s.hours < b) || (a === 2 && s.hours === 4) || (a === 4 && s.hours > 4);
                  const on = here && !(a === 4 && s.hours === 4);
                  return <g key={a}><rect x={x + 1} y={118 - hh} width={(b - a) * 26 - 2} height={hh} fill={on ? RED : BLUE} fillOpacity={on ? 0.85 : 0.45} /><text x={x + ((b - a) * 26) / 2} y={112 - hh} fontSize={10.5} textAnchor="middle" fill="currentColor">{v}%</text></g>;
                })}
                <line x1={34} x2={346} y1={118} y2={118} stroke="currentColor" />
                <line x1={34 + 4 * 26} x2={34 + 4 * 26} y1={40} y2={118} stroke={GREEN} strokeWidth={2} strokeDasharray="5 3" /><text x={38 + 4 * 26} y={50} fontSize={10.5} fill={GREEN}>4 h: adequate</text>
                {[0, 2, 4, 8, 12].map((h) => <text key={h} x={34 + h * 26} y={131} fontSize={10} textAnchor="middle" fill="currentColor">{h}</text>)}
                {Array.from({ length: dosesBy(s.hours, rx.q) }, (_, k) => <circle key={k} cx={34 + k * rx.q * 26} cy={118} r={4} fill={AMBER} />)}
                <path d={`M${34 + s.hours * 26} 118 l-5 -10 h10 Z`} fill="currentColor" />
                <text x={190} y={146} fontSize={10} textAnchor="middle" fill="currentColor" className="text-muted-foreground">hours from first dose to birth (amber: doses given)</text>
              </svg>
              <p className="text-sm">{ok ? `Adequate: ${rx.name} for ${s.hours} hours.` : rx.d === 'clinda' || rx.d === 'vanc' ? `${rx.name} never counts as adequate for the nursery, at any number of hours.` : `Not yet adequate: ${Math.max(0, 4 - s.hours)} hours short. Do not hold back a needed birth for this.`} {dosesBy(s.hours, rx.q)} dose{dosesBy(s.hours, rx.q) === 1 ? '' : 's'} by then. The bars come from penicillin and ampicillin.</p>
            </>
          )}
          <div className="space-y-2 rounded-xl bg-muted/50 p-3">
            <div className="text-sm font-medium">In the nursery</div>
            <Toggle label="Newborn looks ill" hint="Fast or labored breathing, unstable temperature, poor tone, low pressure" on={s.ill} onChange={(v) => set({ ill: v })} />
            {s.weeks < 35 && s.rom === 0 && <Toggle label="Born for the mother or growth, by cesarean, no labor" on={s.lowRisk} onChange={(v) => set({ lowRisk: v })} />}
            <Verdict tone={broad && !s.ill && s.weeks >= 35 ? 'warn' : nb.tone} title={broad && !s.ill && s.weeks >= 35 ? 'Mother treated for infection: use your hospital method' : nb.title}>{broad && !s.ill && s.weeks >= 35 ? 'Calculator with her highest temperature and first dose time, or serial exams for 36 to 48 hours; the categorical method treats.' : nb.body}</Verdict>
          </div>
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 9. iai-check ───────────── */
const IAI_PRESETS: { l: string; v: IaiIn }[] = [
  { l: 'Epidural fever', v: { temp: 38.3, persists: true, wbc: 13, fhr: 148, purulent: false, fluid: 'none', route: 'undelivered', allergy: 'none' } },
  { l: 'Fever and fast fetal heart', v: { temp: 38.5, persists: true, wbc: 19, fhr: 175, purulent: false, fluid: 'none', route: 'undelivered', allergy: 'none' } },
  { l: '39.2 C once', v: { temp: 39.2, persists: false, wbc: 12, fhr: 150, purulent: false, fluid: 'none', route: 'cesarean', allergy: 'low' } },
  { l: 'Preterm rupture, no fever', v: { temp: 37.4, persists: false, wbc: 18, fhr: 172, purulent: true, fluid: 'none', route: 'undelivered', allergy: 'none' } },
];
const IAI_LABEL = { none: 'No intraamniotic infection by these signs', recheck: 'Repeat the temperature in 30 minutes', isolated: 'Isolated maternal fever', suspected: 'Suspected intraamniotic infection', confirmed: 'Confirmed intraamniotic infection', possible: 'Suspected infection without fever' };
function IaiCheck() {
  const [s, setS] = useState<IaiIn>(IAI_PRESETS[1].v);
  const set = (p: Partial<IaiIn>) => setS((o) => ({ ...o, ...p }));
  const r = iaiClass(s);
  const rx = iaiDrugs(s.allergy, s.route);
  const treat = r.c === 'suspected' || r.c === 'confirmed' || r.c === 'possible';
  const X = (t: number) => 20 + ((t - 36.5) / 4) * 320;
  return (
    <Frame id="iai-check" title="Name the fever in labor" sub="Temperature first, then look for a second sign." src={['ip-iai24', 'ip-iaibcm', 'ip-aapgbs20']}>
      <Presets items={IAI_PRESETS} onPick={setS} />
      <svg viewBox="0 0 360 76" className="h-auto w-full" role="img" aria-label="Temperature zones">
        <title>{`Temperature ${s.temp} C: ${IAI_LABEL[r.c]}`}</title>
        <rect x={X(36.5)} y={26} width={X(38) - X(36.5)} height={16} fill={GREEN} fillOpacity={0.45} /><rect x={X(38)} y={26} width={X(39) - X(38)} height={16} fill={AMBER} fillOpacity={0.55} /><rect x={X(39)} y={26} width={X(40.5) - X(39)} height={16} fill={RED} fillOpacity={0.55} />
        <text x={X(38)} y={56} fontSize={10.5} textAnchor="middle" fill="currentColor">38.0 C</text><text x={X(39)} y={56} fontSize={10.5} textAnchor="middle" fill="currentColor">39.0 C</text>
        <text x={X(37.2)} y={71} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">no fever</text><text x={X(38.5)} y={71} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">needs 1 sign</text><text x={X(39.8)} y={71} fontSize={9.5} textAnchor="middle" fill="currentColor" className="text-muted-foreground">enough alone</text>
        <path d={`M${X(s.temp)} 25 l-6 -12 h12 Z`} fill="currentColor" />
      </svg>
      <div className="mt-3 grid gap-4 lg:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <Slider label={`Highest temperature (${cToF(s.temp).toFixed(1)} F)`} value={s.temp} min={36.5} max={40.5} step={0.1} unit=" C" onChange={(v) => set({ temp: v })} />
          {s.temp >= 38 && s.temp < 39 && <Toggle label="Still there after 30 minutes" on={s.persists} onChange={(v) => set({ persists: v })} />}
          <Slider label="White cells" value={s.wbc} min={6} max={30} unit=" ×1,000/mm3" onChange={(v) => set({ wbc: v })} hint="Sign if above 15" />
          <Slider label="Fetal heart rate baseline" value={s.fhr} min={110} max={200} unit="/min" onChange={(v) => set({ fhr: v })} hint="Sign if above 160" />
          <Toggle label="Purulent fluid from the cervix" on={s.purulent} onChange={(v) => set({ purulent: v })} />
          <Segmented label="Amniotic fluid test" value={s.fluid} onChange={(v) => set({ fluid: v })} options={[{ v: 'none', l: 'Not done' }, { v: 'normal', l: 'Normal' }, { v: 'positive', l: 'Infected' }]} />
        </div>
        <div className="min-w-0 space-y-3">
          <Verdict tone={r.c === 'none' ? 'ok' : r.c === 'recheck' ? 'info' : r.c === 'isolated' ? 'warn' : 'stop'} title={IAI_LABEL[r.c]}>{r.why}</Verdict>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {[['WBC > 15', s.wbc > 15], ['FHR > 160', s.fhr > 160], ['Purulent', s.purulent]].map(([l, on]) => <span key={String(l)} className={cn('rounded-full border px-2 py-0.5', on ? 'border-rose-500 bg-rose-500/15 font-semibold' : 'opacity-60')}>{on ? '✓ ' : '– '}{l}</span>)}
          </div>
          {treat && (
            <>
              <Segmented label="Penicillin allergy" value={s.allergy} onChange={(v) => set({ allergy: v })} options={[{ v: 'none', l: 'None' }, { v: 'low', l: 'Mild' }, { v: 'high', l: 'Severe' }]} />
              <Segmented label="Birth" value={s.route} onChange={(v) => set({ route: v })} options={[{ v: 'undelivered', l: 'Not yet' }, { v: 'vaginal', l: 'Vaginal' }, { v: 'cesarean', l: 'Cesarean' }]} />
              <div className="rounded-xl border p-3"><Row k="Start"><b>{rx.base}</b></Row><Row k="Then">{rx.after}</Row><Row k="Also">Antipyretic, fluids, placenta to pathology</Row></div>
            </>
          )}
          {r.c === 'isolated' && <p className="text-sm">Look for another source (urine, lungs, epidural, prostaglandin). Give an antipyretic. Whether to give antibiotics is decided case by case; keep checking for a second sign.</p>}
          {(treat || r.c === 'isolated') && <p className="rounded-xl bg-muted/60 p-3 text-sm"><b>Tell the nursery:</b> highest temperature {s.temp} C, hours of rupture, drug and time of the first dose. {s.temp >= 38 ? 'A maternal temperature of 38.0 C or more triggers one of the three newborn methods.' : 'Report the diagnosis even without fever.'}</p>}
        </div>
      </div>
    </Frame>
  );
}

/* ───────────── 10. uti-pregnancy ───────────── */
const ASB_TAIL = ' Treat 5 to 7 days (fosfomycin: one dose). If this is her second infection in the pregnancy, suppress nightly.';
const UTI_NODES: Record<string, TreeNode> = {
  start: { q: 'What does she have?', help: 'Midstream culture in every case.', options: [
    { label: 'No symptoms, culture back', next: 'count' }, { label: 'Burning or frequency, no fever', next: 'tri' }, { label: 'Fever, flank pain or vomiting', next: 'pyelo' }, { label: 'Already treated: preventing the next one', next: 'prevent' }] },
  count: { q: 'What grew?', options: [
    { label: '100,000 CFU/mL or more of one uropathogen', next: 'tri' },
    { label: 'GBS, under 100,000 CFU/mL', result: { tone: 'info', title: 'No treatment now, antibiotics in labor', body: 'Note it in the chart. Any GBS in the urine this pregnancy is an indication in labor, and the 36-week swab is skipped.', src: ['ip-utiuthsc', 'ip-gbscrico'] } },
    { label: 'GBS, 100,000 CFU/mL or more', result: { tone: 'warn', title: 'Treat now and again in labor', body: 'A beta-lactam such as cephalexin for 5 to 7 days, then IV prophylaxis in labor whatever later cultures show.', src: ['ip-utiuthsc', 'ip-gbscrico'] } },
    { label: 'Mixed flora or lactobacilli', result: { tone: 'ok', title: 'Contamination', body: 'No antibiotic. Repeat with a careful midstream sample only if the first was unusable.', src: ['ip-utiuthsc'] } }] },
  tri: { q: 'How far along is she?', help: 'The bladder drugs change with the trimester.', options: [
    { label: 'First trimester', result: { tone: 'info', title: 'Cephalexin 500 mg every 6 hours', body: `Fosfomycin 3 g once is an alternative if susceptible. Keep nitrofurantoin and trimethoprim-sulfamethoxazole for when nothing else fits.${ASB_TAIL}`, src: ['ip-utimsd', 'ip-utitable17', 'ip-utiuthsc', 'ip-utidoses'] } },
    { label: 'Second trimester to about 36 weeks', result: { tone: 'info', title: 'Nitrofurantoin 100 mg every 12 hours, or cephalexin 500 mg every 6 hours', body: `Check for G6PD deficiency before nitrofurantoin. Trimethoprim-sulfamethoxazole is acceptable if susceptible.${ASB_TAIL}`, src: ['ip-utimsd', 'ip-utitable17', 'ip-utiuthsc'] } },
    { label: 'Near term or in labor', result: { tone: 'warn', title: 'Cephalexin 500 mg every 6 hours', body: `Avoid nitrofurantoin (hemolysis in the newborn) and sulfonamides (kernicterus).${ASB_TAIL}`, src: ['ip-utimsd', 'ip-utitable17'] } }] },
  pyelo: { q: 'Any severe beta-lactam allergy?', help: 'Admit first: IV fluids, culture, oxygen saturation, contractions.', options: [
    { label: 'No', next: 'resp' }, { label: 'Yes, anaphylaxis', result: { tone: 'stop', title: 'Aztreonam 1 g IV every 8 hours', body: 'Call infectious disease. Switch to a susceptible oral drug once afebrile, 14 days in all, then nightly suppression.', src: ['ip-utiuthsc', 'ip-utitable17'] } }] },
  resp: { q: 'Ceftriaxone 1 g IV every 24 hours (or ampicillin with gentamicin). Afebrile by 72 hours?', options: [
    { label: 'Yes', result: { tone: 'ok', title: 'Oral drug to 14 days, then suppression', body: 'Cephalexin or another susceptible drug that reaches the kidney. Never nitrofurantoin or fosfomycin for this. Then nightly suppression until 4 to 6 weeks after birth.', src: ['ip-utiuthsc', 'ip-utimsd'] } },
    { label: 'No', result: { tone: 'stop', title: 'Resistance, stone or abscess', body: 'Read the susceptibilities, change the drug, and get a kidney ultrasound. Short breath or low saturation: think lung injury from sepsis.', src: ['ip-utiuthsc'] } }] },
  prevent: { q: 'What did she have?', options: [
    { label: 'One bacteriuria or one cystitis', result: { tone: 'ok', title: 'No suppression', body: 'Test of cure 1 to 2 weeks later is optional. Culture again if symptoms return.', src: ['ip-utiuthsc', 'ip-utimsd'] } },
    { label: 'Two or more, or any pyelonephritis', result: { tone: 'warn', title: 'Nightly suppression to 4 to 6 weeks after birth', body: 'Nitrofurantoin 100 mg (change near term) or cephalexin 250 to 500 mg. Consider monthly cultures after pyelonephritis: it recurs in up to 25% before birth.', src: ['ip-utiuthsc', 'ip-utimsd'] } }] },
};
const UtiPregnancy = () => <Tree id="uti-pregnancy" title="Urine infection by site and trimester" sub="Bladder or kidney, and how many weeks? That picks the drug." src={['ip-utiuthsc', 'ip-utimsd', 'ip-utitable17']} start="start" nodes={UTI_NODES} />;

export const TOOLS_INFP: Record<string, () => ReactElement> = {
  'torch-serology': () => <TorchSerology />,
  'transmission-curves': () => <TransmissionCurves />,
  'fetal-signs': () => <FetalSigns />,
  'syphilis-newborn': () => <SyphilisNewborn />,
  'hiv-birth': () => <HivBirth />,
  'hepb-newborn': () => <HepbNewborn />,
  'hsv-birth': () => <HsvBirth />,
  'gbs-engine': () => <GbsEngine />,
  'iai-check': () => <IaiCheck />,
  'uti-pregnancy': () => <UtiPregnancy />,
};
