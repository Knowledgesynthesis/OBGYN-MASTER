# OB/GYN Master

Obstetrics and gynecology from the first positive test to menopause, built for residents, students, midwives, nurses, and family, emergency and pediatric physicians. Every threshold, dose, criterion and rate was checked in December 2026 against the guideline, label, regulation or trial it comes from, and every fact on the site links to its source.

Live: https://obgyn-master.vercel.app

## What is in it

62 topics in 13 groups, 198 interactive tools, 430 board-style questions, 124 branching cases and 615 flashcards, over 1,065 sources.

- **Prenatal care**: normal laboratory ranges by week, a dating engine that decides which date wins, visits and vaccines, cell-free DNA with its real predictive value, and an exposure clock against organ windows.
- **Early pregnancy**: hCG trends against the lowest normal rise, a schematic early scan, methotrexate planning, pregnancy loss, abortion care, and molar pregnancy with the FIGO score.
- **Maternal disease**: a hypertension diagnosis engine, a severe-pressure drill, magnesium, diabetes, cholestasis, heart disease, clots, thyroid, epilepsy, and infections from mother to newborn.
- **The fetus**: a fetal heart rate tracing generator with live NICHD categories and endless practice strips, a Doppler generator, growth, biophysical profile and twins.
- **Preterm birth and hemorrhage**: the cervix by ultrasound, ruptured membranes, steroids, a delivery-timing engine, previa and accreta, abruption, and a minute-by-minute hemorrhage simulator.
- **Labor and birth**: the cardinal movements, the labor curve, induction, operative and cesarean birth, shoulder dystocia and tears.
- **After birth**: breastfeeding, mood disorders, fever and sepsis.
- **Contraception**: eligibility by condition, missed pills, emergency contraception and long-acting methods.
- **Bleeding, pain and infection**: the cycle, PALM-COEIN, fibroids, endometriosis, a wet mount bench, STIs, PID and torsion.
- **Hormones and fertility**: amenorrhea, infertility and IVF, menopause with absolute risks.
- **Children and adolescents**: puberty, duct anomalies, sex development and teenage bleeding.
- **Screening and cancer**: cervix, uterus, ovary and breast.
- **Pelvic floor, surgery and well care**: POP-Q, bladder simulation, the ureter, complications by day, and the well-woman visit.

## Running it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type check, content check, then build
```

`npm run check` runs the content integrity check on its own: every fact, question and case carries a known source, no answer index is out of range, every tool key is placed on a topic, and every clinical formula reproduces its hand-worked value. The build fails if any of that is wrong.

## How the content is organised

```
src/content/domains/*.ts    facts, questions, flashcards, cases and sources, by subject
src/components/tools/*.tsx  the interactive tools, keyed by the ids topics refer to
src/lib/clinical/*.ts       the pure functions behind them, each with self-tests
scripts/check-content.ts    the integrity check run before every build
```

Progress is kept in the browser only. The site works offline after the first visit.

## What is not here

An automatic safety check stopped three tools for polycystic ovary syndrome and three source look-ups while the site was being built; the Sources page names them. Items that could not be confirmed in full primary text are listed there too.
