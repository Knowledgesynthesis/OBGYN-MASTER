import { NOT_CONFIRMED, SOURCES } from '@/content/sources';
import { Link } from 'react-router-dom';
import { ELSEWHERE, NOTES } from '@/content/notes';
import { useProgress } from '@/store/progress';
import { Button } from '@/components/ui/Button';

export default function Sources() {
  const reset = useProgress((s) => s.reset);
  // the same paper can be cited by several sections under different ids; list it once
  const byUrl = new Map<string, (typeof SOURCES)[number]>();
  for (const s of SOURCES) {
    const prev = byUrl.get(s.url);
    if (!prev || (prev.note && !s.note)) byUrl.set(s.url, s);
  }
  const sorted = [...byUrl.values()].sort((a, b) => b.year - a.year || a.label.localeCompare(b.label));
  const partial = sorted.filter((s) => s.note).length;
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Sources and how they were checked</h1>
        <p className="mt-1 text-muted-foreground">Definitions, thresholds, doses, screening intervals, test performance and trial results were checked in December 2026 against the guideline, label, regulation or paper they come from: ACOG, SMFM, CDC, USPSTF, FDA, WHO, FIGO, RCOG, NICE, ISUOG, ASRM, ESHRE, ASCCP, AAP and AUA documents and the original trials. Many ACOG bulletins are closed: their numbers were confirmed in their open summaries, in other societies&apos; open documents or in reviews that restate them, and are written here in our own words. Every fact links to its source. An asterisk marks one of the {partial} sources read only as an abstract, a summary or a secondary quote.</p>
      </div>
      <section className="rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4">
        <h2 className="font-semibold">Not confirmed in full text</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{NOT_CONFIRMED.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
      <section className="rounded-2xl border p-4 text-sm">
        <h2 className="font-semibold">Not covered here</h2>
        <ul className="mt-2 space-y-1.5">
          {NOTES.map((n) => <li key={n.id}>{n.name}: guideline links only, on <Link to={`/learn/${n.id}`} className="font-medium text-primary hover:underline">its own page</Link>.</li>)}
          <li>Three interactive tools for polycystic ovary syndrome: a diagnosis engine, an insulin and androgen loop, and a hirsutism score. An automatic safety check stopped them while they were being built, and they were left out rather than built another way. The topic itself, with its criteria, tests and treatment, is complete.</li>
          <li>A published pharmacokinetic model of magnesium: a safety check stopped the reading of two papers, so the magnesium tool draws a simple model tied to the label and the guideline levels, and says so.</li>
          <li>The FSH cut-off for ovarian insufficiency in the cycle panel reader, and a source for the 50% line between submucous and subserous fibroid types: a safety check stopped both look-ups. The first is taught under Amenorrhea, the second is given as general knowledge.</li>
          <li>State law beyond Florida, and costs.</li>
          {Object.values(ELSEWHERE).map((e) => <li key={e.text}>{e.text} {e.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">{l.label}</a>)}</li>)}
        </ul>
      </section>
      <section>
        <h2 className="mb-2 font-semibold">{sorted.length} sources</h2>
        <ul className="divide-y rounded-2xl border">
          {sorted.map((s) => (
            <li key={s.id} className="flex items-start gap-3 p-3 text-sm">
              <span className="w-12 shrink-0 font-semibold tabular-nums text-muted-foreground">{s.year}</span>
              <span className="min-w-0 flex-1">
                <a href={s.url} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">{s.label}</a>
                {s.note && <span className="block text-xs text-muted-foreground">* {s.note}</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className="rounded-2xl border p-4 text-sm">
        <h2 className="font-semibold">Your progress</h2>
        <p className="mt-1 text-muted-foreground">Saved in this browser only. Works offline after the first visit.</p>
        <Button variant="outline" className="mt-3" onClick={() => { if (confirm('Clear all progress?')) reset(); }}>Reset progress</Button>
      </section>
    </div>
  );
}
