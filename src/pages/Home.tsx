import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useProgress } from '@/store/progress';
import { topicMastery } from '@/lib/mastery';
import { PILLARS, PILLAR_ORDER as ORDER, TOPICS } from '@/content/topics';
import { QUESTIONS } from '@/content/questions';
import { CASES } from '@/content/cases';
import { NOTES } from '@/content/notes';
import { Card } from '@/components/ui/Card';
import { Ring } from '@/components/ui/Ring';
import { TopicIcon } from '@/components/ui/TopicIcon';

const CHANGED: string[] = [
  'Pelvic inflammatory disease needs one sign, not three: uterine, adnexal or cervical motion tenderness in a patient at risk is enough to treat, and metronidazole is now part of the usual regimen. The old app asked for all three.',
  'No sac on the scan is not an ectopic by itself. A normal pregnancy can stay invisible up to an hCG of about 3,500, and the smallest normal rise in 48 hours is 49, 40 or 33% depending on where the hCG starts.',
  'Postpartum hemorrhage has new triggers. The US definition is 1,000 mL by any route or signs of hypovolemia; WHO, FIGO and ICM (2025) start treatment at 300 mL with an abnormal sign or at 500 mL.',
  'The second stage is prolonged after more than 3 hours of pushing in a first birth and more than 2 in later ones. ACOG (2024) no longer adds an hour for an epidural, and arrest of dilation needs ruptured membranes.',
  'Rh immune globulin is no longer routine before 12 weeks for bleeding, loss or abortion (ACOG 2024, ASRM 2026). From 12 weeks the usual rule stands.',
  'Endometriosis can be treated on a clinical diagnosis: the 2026 ACOG guideline no longer waits for laparoscopy.',
  'Bleeding after menopause: since April 2026 ACOG pairs ultrasound with biopsy for most women. A lining of 4 mm or less no longer settles it alone.',
  'Fetal fibronectin left the market in September 2024 and injected 17-OHPC lost its approval in 2023. The short cervix is now found by ultrasound and treated with vaginal progesterone.',
  'The FDA asked for the boxed warnings on heart disease, breast cancer and dementia to come off menopausal hormone therapy in November 2025. The evidence did not change, the wording did.',
  'Contraception in 2025 and 2026: the etonogestrel implant is labeled for 5 years, a second copper IUD for 3, and the injection carries a meningioma warning.',
];

export default function Home() {
  const p = useProgress();
  const ms = TOPICS.map((t) => ({ t, v: topicMastery(t.id, p) }));
  const overall = ms.reduce((a, m) => a + m.v, 0) / ms.length;
  const right = Object.entries(p.answers).filter(([, v]) => v).length;
  const next = ms.find((m) => m.v < 0.7)?.t ?? TOPICS[0];

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden p-5 sm:p-7">
        <div className="absolute -right-12 -top-12 h-52 w-52 rounded-full bg-primary/10" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <h1 className="text-3xl font-bold tracking-tight">OB/GYN Master</h1>
            <p className="mt-2 max-w-xl text-muted-foreground">Obstetrics and gynecology from the first positive test to menopause: date a pregnancy, plot two hCGs against the normal rise, generate a fetal heart rate tracing and name its category, turn a fetal head through the pelvis, run a hemorrhage minute by minute, close a placenta and watch the Dopplers change, stage a prolapse, read a wet mount, build an ovarian mass and score it, and match a contraceptive to the person in front of you. Every fact links to its source.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link to={`/learn/${next.id}`} className="inline-flex items-center gap-1 rounded-xl bg-primary px-4 py-2 font-medium text-primary-foreground">{overall > 0 ? 'Continue' : 'Start'}: {next.name} <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/practice" className="inline-flex items-center gap-1 rounded-xl border px-4 py-2 font-medium">Quiz me</Link>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Ring value={overall} size={96} stroke={9} label={`Mastery ${Math.round(overall * 100)}%`} />
            <div className="text-sm text-muted-foreground"><div className="font-semibold text-foreground">Mastery</div>{right}/{QUESTIONS.length} questions<br />{Object.values(p.cases).filter(Boolean).length}/{CASES.length} cases</div>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {ORDER.map((pid) => {
          const pl = PILLARS[pid];
          return (
            <Card key={pid} className="min-w-0 p-4">
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <h2 className="shrink-0 font-semibold" style={{ color: `hsl(${pl.hue} 60% 42%)` }}>{pl.name}</h2>
                <span className="text-right text-xs text-muted-foreground">{pl.blurb}</span>
              </div>
              <div className="grid grid-cols-1 gap-1">
                {ms.filter((m) => m.t.pillar === pid).map(({ t, v }) => (
                  <Link key={t.id} to={`/learn/${t.id}`} className="flex min-w-0 items-center gap-3 rounded-xl p-1.5 hover:bg-muted">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `hsl(${t.hue} 70% 50% / .15)` }}><TopicIcon name={t.icon} className="h-5 w-5" style={{ color: `hsl(${t.hue} 65% 40%)` }} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{t.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{t.oneLiner}</span>
                    </span>
                    <Ring value={v} size={34} stroke={4} color={`hsl(${t.hue} 65% 45%)`} label={`${t.name} ${Math.round(v * 100)}%`} />
                  </Link>
                ))}
                {pid === 'prenatal' && NOTES.map((n) => (
                  <Link key={n.id} to={`/learn/${n.id}`} className="flex min-w-0 items-center gap-3 rounded-xl p-1.5 hover:bg-muted">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{ background: `hsl(${n.hue} 70% 50% / .15)` }}><TopicIcon name={n.icon} className="h-5 w-5" style={{ color: `hsl(${n.hue} 65% 40%)` }} /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{n.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">Guideline links and the author's notes</span>
                    </span>
                  </Link>
                ))}
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4">
        <h2 className="mb-3 font-semibold">What changed lately</h2>
        <ul className="grid gap-2 text-sm md:grid-cols-2">{CHANGED.map((c) => <li key={c} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />{c}</li>)}</ul>
        <Link to="/sources" className="mt-3 inline-flex items-center gap-1 text-sm text-primary">Sources and what was checked <ArrowRight className="h-3 w-3" /></Link>
      </Card>
    </div>
  );
}
