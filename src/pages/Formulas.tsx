import { useEffect } from 'react';
import { Cite } from '@/components/ui/Cite';
import { TOOLS } from '@/components/tools';
import { useProgress } from '@/store/progress';

interface F { name: string; formula: string; example: string; note?: string }
const GROUPS: { title: string; src: string[]; items: F[] }[] = [
  { title: 'Dating and early pregnancy', src: ['pn-acog700', 'pn-robinson', 'ea-barnhart16', 'ea-pb193'], items: [
    { name: 'Due date from the last period', formula: 'first day of the last period + 280 days + (cycle length - 28)', example: 'LMP January 1, 2026, 28-day cycle: October 8, 2026. With a 32-day cycle: October 12', note: 'A first-trimester scan replaces it when the two differ by more than the limit for that week.' },
    { name: 'Due date after IVF', formula: 'transfer date + 266 days - age of the embryo in days', example: 'Day-5 embryo transferred on March 1, 2026: + 261 days = November 17, 2026' },
    { name: 'Gestational age from the crown-rump length', formula: 'days = 8.052 x square root of CRL (mm) + 23.73', example: '45 mm: 77.7 days, which is 11 weeks 1 day', note: 'Robinson and Fleming. Other published curves differ by a few days.' },
    { name: 'hCG doubling time', formula: 'hours x 0.693 / ln(second / first)', example: '500 to 900 in 48 hours: 56.6 hours, a rise of 80%', note: 'The lowest normal 48-hour rise is 49% when the first value is under 1,500, 40% from 1,500 to 3,000 and 33% above 3,000.' },
    { name: 'Methotrexate dose', formula: '50 mg/m2, with body surface area = square root of (cm x kg / 3,600)', example: '165 cm and 70 kg: 1.79 m2, 90 mg', note: 'A fall under 15% from day 4 to day 7 calls for a second dose or surgery.' },
  ] },
  { title: 'Screening and genetics', src: ['pn-acmg22', 'pn-acmg21'], items: [
    { name: 'Positive predictive value', formula: 'PPV = sensitivity x prior / (sensitivity x prior + (1 - specificity) x (1 - prior))', example: 'Prior 1 in 1,000, sensitivity 99%, specificity 99.9%: about 50%', note: 'The same test at a prior of 1 in 100 gives about 91%. The prior does the work.' },
    { name: 'Residual carrier risk after a negative test', formula: '(prior x (1 - detection)) / (prior x (1 - detection) + 1 - prior)', example: 'Prior 1 in 25, detection 90%: 1 in 241' },
    { name: 'Number needed to treat', formula: '100 / (percent with placebo - percent with treatment)', example: 'Magnesium in BEAM, 3.5% to 1.9%: 63' },
  ] },
  { title: 'Pressure, magnesium, iron', src: ['ht-pb222', 'ht-mglabel', 'md-ganzoni'], items: [
    { name: 'Mean arterial pressure', formula: '(systolic + 2 x diastolic) / 3', example: '160/110: 127 mm Hg' },
    { name: 'Protein to creatinine ratio', formula: 'urine protein (mg/dL) / urine creatinine (mg/dL)', example: '45 / 100 = 0.45', note: '0.3 or more counts as proteinuria.' },
    { name: 'Magnesium sulfate in other units', formula: '1 g = 4.06 mmol = 8.12 mEq', example: 'A 4 g load: 16.2 mmol' },
    { name: 'Iron deficit', formula: 'weight (kg) x (target - current hemoglobin, g/dL) x 2.4 + stores (mg)', example: '60 kg, 8 to 13 g/dL, 500 mg of stores: 1,220 mg' },
  ] },
  { title: 'The fetus', src: ['fe-hadlock85', 'fe-fmf19', 'fe-armstrong07', 'fe-safe16'], items: [
    { name: 'Estimated weight (Hadlock, four measurements in cm)', formula: 'log10 weight (g) = 1.3596 - 0.00386 AC x FL + 0.0064 HC + 0.00061 BPD x AC + 0.0424 AC + 0.174 FL', example: 'BPD 8.4, HC 32, AC 30, FL 6.8: 2,431 g' },
    { name: 'Pulsatility index and S/D', formula: 'PI = (peak systolic - end diastolic) / mean; S/D = systolic / diastolic', example: '45, 18 and a mean of 27 cm/s: PI 1.0, S/D 2.5', note: 'With absent end-diastolic flow the S/D cannot be calculated; use the PI.' },
    { name: 'Cerebroplacental ratio', formula: 'middle cerebral PI / umbilical PI', example: '1.8 / 1.0 = 1.8', note: 'A low ratio means blood is being sent to the brain.' },
    { name: 'Amniotic fluid index', formula: 'sum of the deepest pocket in each of four quadrants (cm)', example: '4 + 3 + 5 + 2 = 14 cm', note: 'The single deepest pocket leads to fewer needless inductions.' },
  ] },
  { title: 'Labor and bleeding', src: ['lb-hauth86', 'lb-iol22', 'pl-qbl', 'pl-who25'], items: [
    { name: 'Montevideo units', formula: 'sum over 10 minutes of (peak - resting pressure) for each contraction', example: 'Four contractions of 65 over a rest of 10 mm Hg: 220', note: '200 or more is adequate.' },
    { name: 'Weighed blood loss', formula: 'weight of soaked items (g) - dry weight (g); 1 g = 1 mL', example: '850 - 250 g: 600 mL', note: 'Take amniotic fluid and irrigation off.' },
    { name: 'Shock index', formula: 'heart rate / systolic pressure', example: '110 / 90 = 1.2', note: 'Above 1 is one of the 2025 WHO warning signs.' },
  ] },
  { title: 'After birth and contraception', src: ['pp-ridlam', 'cn-cdcfail', 'cn-trussell'], items: [
    { name: 'Relative infant dose', formula: '(milk level in mg/L x 0.15 L/kg/day) / (mother\'s dose in mg/kg/day) x 100', example: '0.1 mg/L with 100 mg a day at 60 kg: 0.9%', note: 'Under 10% is usually acceptable.' },
    { name: 'Newborn weight loss', formula: '(birth weight - today) / birth weight x 100', example: '3,400 g to 3,130 g: 7.9%' },
    { name: 'Cumulative failure of a method', formula: '1 - (1 - yearly failure)^years', example: '7% a year for 5 years: 30%', note: 'Assumes the same risk each year, which overstates it a little: users who fail early leave.' },
  ] },
  { title: 'Gynecology', src: ['en-semen', 'on-rmi90', 'ur-fluid16'], items: [
    { name: 'Total motile count', formula: 'volume (mL) x concentration (million/mL) x motile fraction', example: '3 x 20 x 0.40 = 24 million' },
    { name: 'Free androgen index', formula: '100 x total testosterone (nmol/L) / SHBG (nmol/L); ng/dL x 0.0347 = nmol/L', example: '60 ng/dL with SHBG 30: 6.9' },
    { name: 'Risk of malignancy index (RMI I)', formula: 'ultrasound score (0, 1 or 3) x menopausal score (1 or 3) x CA-125', example: '3 x 3 x 85 = 765', note: 'Above 200 goes to a gynecologic oncologist.' },
    { name: 'Hysteroscopy fluid deficit', formula: 'fluid in - fluid out', example: '6,200 - 4,900 = 1,300 mL', note: 'Stop at 2,500 mL of saline or 1,000 mL of an electrolyte-free fluid in a healthy patient, earlier in a frail one.' },
  ] },
];

const CALCS: string[] = ['edd-engine', 'weight-gain', 'hcg-lab', 'mtx-planner', 'gtn-score', 'cfdna-ppv', 'carrier-cross', 'dose-lab', 'mag-lab', 'insulin-lab', 'heart-risk', 'growth-chart', 'fluid-lab', 'cord-gas', 'mvu-lab', 'bishop-lab', 'tolac-lab', 'ebl-lab', 'steroid-clock', 'drug-in-milk', 'failure-lab', 'pictorial-loss', 'semen-reader', 'rmi-calc', 'popq-lab', 'hysteroscopy-fluid', 'vte-antibiotic'];

export default function Formulas() {
  const visit = useProgress((s) => s.visit);
  useEffect(() => visit('formulas'), [visit]);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Formulas</h1>
        <p className="mt-1 text-muted-foreground">The arithmetic of the clinic, the labor ward and the operating room, each with a worked example. The calculators from across the site are collected at the bottom.</p>
      </div>
      {GROUPS.map((g) => (
        <section key={g.title}>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">{g.title}</h2><Cite ids={g.src} /></div>
          <div className="overflow-hidden rounded-2xl border">
            {g.items.map((f) => (
              <div key={f.name} className="grid gap-1 border-b p-3 last:border-b-0 sm:grid-cols-[11rem_1fr]">
                <div className="text-sm font-semibold">{f.name}</div>
                <div className="space-y-0.5 text-sm">
                  <code className="block rounded bg-muted px-2 py-1 font-mono text-[13px]">{f.formula}</code>
                  <div className="text-muted-foreground">e.g. {f.example}</div>
                  {f.note && <div className="text-xs text-muted-foreground">{f.note}</div>}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Calculators</h2>
        {CALCS.map((k) => <div key={k}>{TOOLS[k]?.()}</div>)}
      </section>
    </div>
  );
}
