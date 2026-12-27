import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* ───────────────────────────── sources ─────────────────────────────
   Every number a fact or a tool in this domain shows is checked in
   obgyn-work/verified-ht.md. ACOG bulletins are copyrighted: the rules are
   restated in our own words and cited, with no table or guideline text copied. */
const SOURCES: Source[] = [
  { id: 'ht-pb222', label: 'Committee on Practice Bulletins. Practice Bulletin No. 222: Gestational Hypertension and Preeclampsia. Obstet Gynecol 2020;135:e237-60', year: 2020, url: 'https://pubmed.ncbi.nlm.nih.gov/32443079/', note: 'copyrighted bulletin; its criteria, doses and surveillance intervals were read in a PDF copy hosted by the Kansas Perinatal Quality Collaborative and are restated here in our own words' },
  { id: 'ht-cpu24', label: 'American College of Obstetricians and Gynecologists. Clinical Practice Update: Biomarker Prediction of Preeclampsia With Severe Features. Obstet Gynecol 2024;143:e153-4', year: 2024, url: 'https://doi.org/10.1097/AOG.0000000000005576', note: 'abstract read in full; it updates Practice Bulletin 222, which otherwise still stands' },
  { id: 'ht-aafp24', label: 'Hypertensive Disorders of Pregnancy. Am Fam Physician 2024 (open summary of the ACOG criteria, doses and delivery timing)', year: 2024, url: 'https://www.aafp.org/afp/2024/0300/hypertensive-disorders-of-pregnancy.pdf' },
  { id: 'ht-pb203', label: 'Managing Chronic Hypertension in Pregnant Women: ACOG Releases Updated Practice Bulletin (No. 203). Am Fam Physician 2019;100:782-3', year: 2019, url: 'https://www.aafp.org/pubs/afp/issues/2019/1215/p782.html', note: 'open summary used because Practice Bulletin 203 itself is copyrighted; its pre-CHAP treatment threshold is superseded by CHAP' },
  { id: 'ht-isshp', label: 'Magee LA and others. The 2021 International Society for the Study of Hypertension in Pregnancy classification, diagnosis and management recommendations for international practice. Pregnancy Hypertens 2022;27:148-69', year: 2022, url: 'https://doi.org/10.1016/j.preghy.2021.09.008', note: 'abstract only; the numeric thresholds quoted here come from the 2026 review below' },
  { id: 'ht-jcm26', label: 'Witkowski P and others. Preeclampsia: contemporary concepts in pathophysiology, risk stratification, prevention and monitoring. J Clin Med 2026;15:1944', year: 2026, url: 'https://www.mdpi.com/2077-0383/15/5/1944', note: 'secondary: used for the ISSHP 2021 thresholds and the ISSHP against ACOG comparison' },
  { id: 'ht-nice', label: 'NICE guideline NG133: Hypertension in pregnancy, diagnosis and management (recommendations)', year: 2023, url: 'https://www.nice.org.uk/guidance/NG133/chapter/Recommendations' },
  { id: 'ht-nice-cc', label: 'NICE NG133 visual summary: severe hypertension, severe pre-eclampsia and eclampsia in critical care', year: 2023, url: 'https://www.nice.org.uk/guidance/ng133/resources/severe-hypertension-severe-preeclampsia-and-eclampsia-in-critical-care-pdf-8720711396' },
  { id: 'ht-ahaacc25', label: '2025 AHA/ACC high blood pressure guideline, pregnancy recommendations as tabulated in Protecting Maternal Heart Health (National Academies, 2026)', year: 2026, url: 'https://www.nationalacademies.org/read/29425/chapter/11', note: 'secondary: the guideline text itself is not open, so the recommendations and their classes are taken from this tabulation' },
  { id: 'ht-acc26', label: 'Antihypertensive Medications in Pregnancy and Lactation: A Practical Approach. American College of Cardiology, Latest in Cardiology, 2 July 2026', year: 2026, url: 'https://www.acc.org/Latest-in-Cardiology/Articles/2026/07/02/15/04/Antihypertensive-Medications-in-Pregnancy-and-Lactation' },
  { id: 'ht-chap', label: 'Tita AT and others. Treatment for mild chronic hypertension during pregnancy (CHAP). N Engl J Med 2022;386:1781-92', year: 2022, url: 'https://doi.org/10.1056/NEJMoa2201295' },
  { id: 'ht-magpie', label: 'The Magpie Trial Collaborative Group. Do women with pre-eclampsia, and their babies, benefit from magnesium sulphate? Lancet 2002;359:1877-90', year: 2002, url: 'https://doi.org/10.1016/S0140-6736(02)08778-0' },
  { id: 'ht-eclampsia95', label: 'The Eclampsia Trial Collaborative Group. Which anticonvulsant for women with eclampsia? Lancet 1995;345:1455-63', year: 1995, url: 'https://pubmed.ncbi.nlm.nih.gov/7769899/', note: 'abstract read in full on PubMed' },
  { id: 'ht-aspre', label: 'Rolnik DL and others. Aspirin versus placebo in pregnancies at high risk for preterm preeclampsia (ASPRE). N Engl J Med 2017;377:613-22', year: 2017, url: 'https://doi.org/10.1056/NEJMoa1704559' },
  { id: 'ht-uspstf21', label: 'US Preventive Services Task Force. Aspirin use to prevent preeclampsia and related morbidity and mortality: recommendation statement, 28 September 2021', year: 2021, url: 'https://uspstf.ahrq.gov/uspstf/recommendation/low-dose-aspirin-use-for-the-prevention-of-morbidity-and-mortality-from-preeclampsia-preventive-medication' },
  { id: 'ht-hypitat', label: 'Koopmans CM and others. Induction of labour versus expectant monitoring for gestational hypertension or mild pre-eclampsia after 36 weeks (HYPITAT). Lancet 2009;374:979-88', year: 2009, url: 'https://doi.org/10.1016/S0140-6736(09)60736-4' },
  { id: 'ht-hypitat2', label: 'Broekhuijsen K and others. Immediate delivery versus expectant monitoring for hypertensive disorders of pregnancy between 34 and 37 weeks (HYPITAT-II). Lancet 2015;385:2492-501', year: 2015, url: 'https://doi.org/10.1016/S0140-6736(14)61998-X' },
  { id: 'ht-phoenix', label: 'Chappell LC and others. Planned early delivery or expectant management for late preterm pre-eclampsia (PHOENIX). Lancet 2019;394:1181-90', year: 2019, url: 'https://doi.org/10.1016/S0140-6736(19)31963-4' },
  { id: 'ht-will', label: 'Magee LA and others. Determining optimal timing of birth for women with chronic or gestational hypertension at term (WILL). PLoS Med 2024;21:e1004481', year: 2024, url: 'https://doi.org/10.1371/journal.pmed.1004481' },
  { id: 'ht-prognosis', label: 'Zeisler H and others. Predictive value of the sFlt-1:PlGF ratio in women with suspected preeclampsia (PROGNOSIS). N Engl J Med 2016;374:13-22', year: 2016, url: 'https://doi.org/10.1056/NEJMoa1414838' },
  { id: 'ht-praecis', label: 'Thadhani R and others. Circulating angiogenic factor levels in hypertensive disorders of pregnancy (PRAECIS). NEJM Evid 2022;1:EVIDoa2200161', year: 2022, url: 'https://doi.org/10.1056/EVIDoa2200161' },
  { id: 'ht-elecsys25', label: 'US multicentre validation of the Elecsys sFlt-1/PlGF ratio in hospitalised patients with hypertensive disorders of pregnancy. Am J Obstet Gynecol 2025', year: 2025, url: 'https://doi.org/10.1016/j.ajog.2025.11.006', note: 'abstract read in full' },
  { id: 'ht-stoppre', label: 'Mendoza M and others. Aspirin discontinuation at 24 to 28 weeks in pregnancies at high risk of preterm preeclampsia (StopPRE). JAMA 2023;329:542-50', year: 2023, url: 'https://doi.org/10.1001/jama.2023.0691' },
  { id: 'ht-pophht', label: 'Kitt J and others. Long-term blood pressure control after hypertensive pregnancy following physician-optimized self-management (POP-HT). JAMA 2023;330:1991-9', year: 2023, url: 'https://doi.org/10.1001/jama.2023.21523' },
  { id: 'ht-furosemide', label: 'Lopes Perdigao J and others. Furosemide for accelerated recovery of blood pressure postpartum in women with a hypertensive disorder of pregnancy. Hypertension 2021;77:1517-24', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8099047' },
  { id: 'ht-easterling19', label: 'Easterling T and others. Oral antihypertensive regimens (nifedipine retard, labetalol and methyldopa) for management of severe hypertension in pregnancy. Lancet 2019;394:1011-21', year: 2019, url: 'https://doi.org/10.1016/S0140-6736(19)31282-6' },
  { id: 'ht-recurrence', label: 'van Oostwaard MF and others. Recurrence of hypertensive disorders of pregnancy: an individual patient data meta-analysis. Am J Obstet Gynecol 2015;212:624.e1-17', year: 2015, url: 'https://doi.org/10.1016/j.ajog.2015.01.009' },
  { id: 'ht-hellp09', label: 'Haram K, Svendsen E, Abildgaard U. The HELLP syndrome: clinical issues and management. BMC Pregnancy Childbirth 2009;9:8', year: 2009, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2654858' },
  { id: 'ht-tma21', label: 'Severe thrombocytopenia and microangiopathic hemolytic anemia in pregnancy: a guide for the consulting hematologist. Am J Hematol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8616841' },
  { id: 'ht-swansea', label: 'Swansea criteria for acute fatty liver of pregnancy (Ch\u2019ng CL and others, Gut 2002), tabulated with US units', year: 2002, url: 'https://perinatology.com/Reference/Swansea%20Criteria%20for%20Acute%20Fatty%20Liver%20of%20Pregnancy%20(AFLP).htm', note: 'secondary tabulation of the criteria and their thresholds' },
  { id: 'ht-burton09', label: 'Burton GJ, Woods AW, Jauniaux E, Kingdom JCP. Rheological and physiological consequences of conversion of the maternal spiral arteries for uteroplacental blood flow during human pregnancy. Placenta 2009;30:473-82', year: 2009, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2697319' },
  { id: 'ht-mglabel', label: 'FDA package insert: Magnesium Sulfate in Water for Injection (DailyMed)', year: 2024, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=752f55bb-c4ca-4545-94b3-3deea66888d4' },
  { id: 'ht-magnif', label: 'Magee LA and others. Therapy with both magnesium sulfate and nifedipine does not increase the risk of serious magnesium-related maternal side effects. Am J Obstet Gynecol 2005;193:153-63', year: 2005, url: 'https://doi.org/10.1016/j.ajog.2004.11.059', note: 'abstract read in full on PubMed' },
  { id: 'ht-ppcare', label: 'Postpartum hypertension: current approaches to monitoring and treatment (review with the ACOG monitoring intervals and home-monitoring results)', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10407242/' },
  { id: 'ht-mgneo', label: 'Neonatal effects of maternal magnesium sulphate in late preterm and term pregnancies', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6361188' },
  { id: 'ht-mgnicu', label: 'Antenatal magnesium sulfate exposure and neonatal intensive care admission in term neonates. PubMed 22836873', year: 2012, url: 'https://pubmed.ncbi.nlm.nih.gov/22836873/', note: 'abstract read in full' },
  { id: 'ht-platelets', label: 'Does maternal hypertension lower newborn platelet counts? J Perinatol 2022', year: 2022, url: 'https://www.nature.com/articles/s41372-021-01278-1' },
  { id: 'ht-calcium', label: 'Dwarkanath P and others. Two randomized trials of low-dose calcium supplementation in pregnancy. N Engl J Med 2024;390:143-53', year: 2024, url: 'https://doi.org/10.1056/NEJMoa2307212' },
  { id: 'ht-apo21', label: 'Parikh NI and others. Adverse pregnancy outcomes and cardiovascular disease risk: a scientific statement from the American Heart Association. Circulation 2021;143:e902-16', year: 2021, url: 'https://doi.org/10.1161/CIR.0000000000000961' },
];

/* ───────────────────────── topic 1: the diagnoses ───────────────────────── */
const BP: Topic = {
  id: 'bp-pregnancy',
  name: 'Hypertension in pregnancy: the diagnoses',
  short: 'Diagnoses',
  pillar: 'maternal',
  hue: 15,
  icon: 'Gauge',
  oneLiner: 'Five diagnoses hang on two numbers, a date and a urine sample. Get the measurement right and most of the work is done.',
  bigIdeas: [
    'Every hypertensive disorder of pregnancy starts with 140/90. Without that number there is no diagnosis, however bad the headache or the platelet count.',
    'The date splits the diagnoses: hypertension before 20 weeks is chronic, after 20 weeks it is gestational until an organ or the urine says preeclampsia.',
    'Proteinuria is one route in, not the definition. Since 2013 a severe feature in a newly hypertensive patient makes the diagnosis with no protein at all.',
    'The placenta is the lesion and the mother is the organ failing: shallow spiral artery remodelling, a jet of blood into the villi, an angiogenic imbalance, then endothelial disease in every maternal organ.',
    'The angiogenic ratio tells you who will NOT get severe disease in the next fortnight. It is a rule-out test with a 95 to 99% negative predictive value, not a diagnosis.',
    'Gestational hypertension is not benign: up to half go on to proteinuria or organ dysfunction, and the earlier it starts the likelier that is.',
  ],
  tools: ['htn-engine', 'protein-lab', 'spiral-artery'],
  facts: [
    {
      title: 'Terms: the five diagnoses',
      body: '- Hypertension in pregnancy: systolic 140 mm Hg or more, or diastolic 90 mm Hg or more, on two readings at least 4 hours apart. A severe-range value (160 or 110) is confirmed after 15 minutes instead, so that treatment is not delayed.\n- Chronic hypertension: hypertension before 20+0 weeks, before pregnancy, or persisting beyond 12 weeks after birth.\n- Gestational hypertension: new hypertension after 20+0 weeks with no proteinuria and no severe feature.\n- Preeclampsia: new hypertension after 20+0 weeks with proteinuria, or with a severe feature in place of proteinuria.\n- Superimposed preeclampsia: chronic hypertension that acquires new or worsening proteinuria, a severe feature, or a sudden need for more drug.\n- Eclampsia: a tonic-clonic, focal or multifocal seizure in a patient with preeclampsia, with no other cause.',
      src: ['ht-pb222', 'ht-aafp24'],
    },
    {
      title: 'Measure it properly or diagnose nothing',
      body: 'The cuff bladder should wrap at least 80% of the arm (length about 1.5 times the arm circumference); a cuff that is too small reads high. Sit the patient up, rest her 10 minutes, arm at heart level, no tobacco or caffeine for 30 minutes. In hospital, sitting or left lateral with the arm at heart level is acceptable.\nA single high reading is a trigger to repeat, not a diagnosis.',
      src: ['ht-pb222'],
    },
    {
      title: 'Proteinuria: three tests, three thresholds',
      body: '- 300 mg or more in a 24 hour collection: the reference, and slow.\n- Protein/creatinine ratio 0.3 mg/mg or more on a spot sample (about 30 mg/mmol, the NICE threshold): this is what is used in practice.\n- Dipstick 2+ only when no quantitative method is available. 1+ means quantify, not diagnose.\nThe amount of protein does not grade severity. Massive proteinuria has not been a severe feature since 2013, and no protein at all does not exclude preeclampsia.',
      src: ['ht-pb222', 'ht-nice'],
    },
    {
      title: 'The severe features, exactly',
      body: '- Systolic 160 or more, or diastolic 110 or more.\n- Platelets under 100 x10\u2079/L.\n- Creatinine over 1.1 mg/dL (97 micromol/L) or double the baseline with no renal disease.\n- Transaminases over twice the upper limit of normal.\n- Pulmonary edema.\n- New headache unresponsive to acetaminophen and not explained by another diagnosis.\n- Visual symptoms.\nPersistent right upper quadrant or epigastric pain not relieved by analgesics belongs with impaired liver function. Note what is absent: oliguria, fetal growth restriction and the degree of proteinuria are not severe features in the US definition.',
      src: ['ht-pb222'],
    },
    {
      title: 'Why a fixed transaminase number is wrong',
      body: 'The criterion is a multiple of the laboratory\u2019s own upper limit, not a figure such as 70 U/L. If a laboratory\u2019s upper limit is 33 U/L, then 70 U/L is already twice normal; if its limit is 40 U/L, 70 is not. Pregnancy itself does not raise transaminases, so any rise above the local normal is abnormal and twice that limit is a severe feature.',
      src: ['ht-pb222'],
      updated: 'Updated 2025',
    },
    {
      title: 'Mechanism: the two stages',
      body: 'In a normal pregnancy, extravillous trophoblast remodels the spiral arteries as far as the inner third of the myometrium: the mouth widens from about 0.4 to 0.5 mm to roughly 2.5 mm, so blood enters the intervillous space at about 10 cm/s instead of 1 to 2 m/s. Total flow rises only modestly; what changes is the pressure and the velocity.\nWhen remodelling is shallow, a high-velocity jet damages the villi and the placenta oscillates between ischemia and reperfusion. The stressed syncytiotrophoblast releases soluble fms-like tyrosine kinase 1, which mops up vascular endothelial growth factor and placental growth factor. The result is systemic endothelial dysfunction: hypertension, proteinuria, hemolysis, hepatic and cerebral injury.',
      src: ['ht-burton09', 'ht-jcm26'],
    },
    {
      title: 'The angiogenic ratio: what it answers',
      body: 'sFlt-1 rises and placental growth factor falls weeks before the syndrome declares itself, and the ratio is the clinical read-out.\n- PROGNOSIS (outpatients with suspected preeclampsia): a ratio of 38 or less gave a negative predictive value of 99.3% for preeclampsia in the next week; above 38, the positive predictive value at 4 weeks was only 36.7%.\n- PRAECIS (hospitalised, 23 to 35 weeks): a ratio of 40 or more gave a positive predictive value of 65% and a negative predictive value of 96% for severe features within 2 weeks, with an area under the curve of 0.92 against under 0.75 for platelets, creatinine and transaminases. Adverse maternal outcomes were 16.1% against 2.8%.\n- A 2025 US multicentre validation of the Elecsys ratio at 23 to 34 weeks found a positive predictive value of 67% and a negative predictive value of 95% at 2 weeks (78% and 100% under 30 weeks).',
      src: ['ht-prognosis', 'ht-praecis', 'ht-elecsys25'],
      updated: 'Updated 2025',
    },
    {
      title: 'Where the biomarker sits in US practice',
      body: 'ACOG\u2019s Clinical Practice Update of June 2024 is the first US document to place the sFlt-1/PlGF immunoassay in care: risk assessment in selected patients already hospitalised with a hypertensive disorder, for progression to preeclampsia with severe features. It updates Practice Bulletin 222, which otherwise still stands. The test does not diagnose preeclampsia, does not replace the criteria, and is not a screening test for a well outpatient.',
      src: ['ht-cpu24', 'ht-pb222'],
      updated: 'Updated 2024',
      varies: true,
    },
    {
      title: 'ACOG against ISSHP',
      body: 'Both start at 140/90 and neither requires proteinuria. They differ in how low an organ has to go:\n- Platelets: ACOG under 100, ISSHP under 150.\n- Creatinine: ACOG over 1.1 mg/dL, ISSHP 90 micromol/L or more (about 1.0 mg/dL).\n- Liver: ACOG over twice the upper limit, ISSHP transaminases over 40 IU/L.\n- ISSHP counts uteroplacental dysfunction as a diagnostic criterion: fetal growth restriction, abnormal umbilical artery Doppler, abruption, stillbirth or an angiogenic imbalance. ACOG does not.\n- ISSHP does not divide preeclampsia into severe and non-severe, because it can deteriorate abruptly. The same patient can therefore be gestational hypertension in Florida and preeclampsia in London.',
      src: ['ht-isshp', 'ht-jcm26'],
      varies: true,
    },
    {
      title: 'White-coat and masked hypertension',
      body: 'White-coat hypertension is a high office pressure with normal readings at home or on ambulatory monitoring; masked hypertension is the reverse. White coat matters because it is common early in pregnancy and leads to drugs and labels that are not needed, yet a substantial minority still develop gestational hypertension or preeclampsia, so these patients are followed rather than discharged. Confirm with out-of-office readings before treating a borderline office pressure found before 20 weeks.',
      src: ['ht-isshp', 'ht-nice'],
    },
    {
      title: 'Surveillance without severe features',
      body: 'Gestational hypertension or preeclampsia without severe features can be managed as an outpatient:\n- Mother: pressure and symptom review at least weekly with one clinic visit a week; platelets, creatinine and transaminases weekly; for gestational hypertension, protein weekly too.\n- Fetus: growth scan every 3 to 4 weeks, amniotic fluid at least weekly, antenatal testing once or twice a week.\nNICE is tighter for preeclampsia: pressure at least every 48 hours and bloods twice a week, with admission for any clinical concern.',
      src: ['ht-pb222', 'ht-nice'],
      varies: true,
    },
    {
      title: 'When to deliver, by diagnosis',
      body: '- Gestational hypertension or preeclampsia without severe features: 37+0.\n- Preeclampsia with severe features: 34+0 after stabilisation; before that, expectant management only in hospital, with steroids and a stable mother and fetus.\n- Chronic hypertension: 38+0 to 39+6 without medication, 37+0 to 39+6 on medication.\n- HELLP or eclampsia: deliver once the mother is stable, whatever the gestation.\nThe trials behind these weeks: HYPITAT (induction after 36 weeks cut poor maternal outcome from 44% to 31%, RR 0.71), HYPITAT-II (immediate delivery at 34 to 37 weeks tripled respiratory distress syndrome, 5.7% against 1.7%) and PHOENIX (planned delivery at 34 to 37 weeks cut maternal morbidity, 65% against 75%, at the cost of more neonatal unit admissions for prematurity, 42% against 34%).',
      src: ['ht-pb222', 'ht-hypitat', 'ht-hypitat2', 'ht-phoenix'],
    },
    {
      title: 'What gestational hypertension becomes',
      body: 'Up to half of patients with gestational hypertension develop proteinuria or other organ dysfunction, and progression is likelier the earlier it appears, particularly before 32 weeks. Severe-range gestational hypertension with no proteinuria and no other feature is managed as preeclampsia with severe features, because the outcomes match.',
      src: ['ht-pb222'],
    },
  ],
  traps: [
    'Calling a normotensive patient with a headache and low platelets "preeclampsia without severe features". Without 140/90 there is no hypertensive disorder: look for migraine, gastritis, immune thrombocytopenia or a thrombotic microangiopathy.',
    'Using a fixed transaminase cut-off instead of twice the laboratory upper limit.',
    'Treating a dipstick of 1+ as proteinuria, or waiting for a 24 hour collection when a spot ratio answers the question the same day.',
    'Diagnosing preeclampsia before 20 weeks without thinking of molar pregnancy or antiphospholipid syndrome.',
    'Reading a high angiogenic ratio as a diagnosis of preeclampsia, or ordering it in a well outpatient.',
    'Discharging gestational hypertension as "not preeclampsia" with no surveillance plan.',
  ],
};

const Q_BP: Question[] = [
  {
    id: 'bp-pregnancy-1', topic: 'bp-pregnancy',
    stem: 'A 29-year-old at 33+2 weeks reports a headache for two days that ibuprofen did not touch. In triage her pressure is 128/82 and repeats at 124/78 four hours later. Platelets are 96 x10\u2079/L, creatinine 0.7 mg/dL, AST 1.3 times the upper limit of normal, urine protein/creatinine 0.12 mg/mg. What is the diagnosis?',
    choices: [
      'Preeclampsia with severe features',
      'Preeclampsia without severe features',
      'No hypertensive disorder',
      'Gestational hypertension',
      'HELLP syndrome',
    ],
    answer: 2,
    why: 'Every hypertensive disorder of pregnancy requires 140/90 or more; her highest reading is 128/82, so none of the hypertensive diagnoses can be made no matter how the headache and platelets look. The thrombocytopenia needs its own work-up (gestational thrombocytopenia, immune thrombocytopenia, a thrombotic microangiopathy), and HELLP additionally requires LDH 600 or more and transaminases over twice normal, which she does not have. Choices A, B and D all presuppose hypertension that is not present.',
    src: ['ht-pb222'],
  },
  {
    id: 'bp-pregnancy-2', topic: 'bp-pregnancy',
    stem: 'A 24-year-old primigravida at 36+0 weeks has pressures of 148/94 and 152/96 five hours apart. Urine protein/creatinine is 0.14 mg/mg. Platelets 210 x10\u2079/L, creatinine 0.6 mg/dL, transaminases normal, no symptoms. What should she be told about her diagnosis?',
    choices: [
      'Gestational hypertension; deliver at 37+0',
      'Preeclampsia without severe features, with delivery at 37+0',
      'Chronic hypertension unmasked by pregnancy',
      'White-coat hypertension, no follow-up needed',
      'Gestational hypertension, deliver immediately',
    ],
    answer: 0,
    why: 'New hypertension after 20 weeks with no proteinuria and no severe feature is gestational hypertension, and up to half of such patients later develop proteinuria or organ dysfunction, so she needs weekly labs and surveillance with delivery planned at 37+0. It is not preeclampsia because the ratio is below 0.3 and no severe feature is present; chronic hypertension requires hypertension before 20 weeks; white-coat hypertension is defined by normal out-of-office readings and still warrants follow-up; and immediate delivery at 36+0 adds newborn respiratory morbidity without maternal benefit.',
    src: ['ht-pb222', 'ht-hypitat2'],
  },
  {
    id: 'bp-pregnancy-3', topic: 'bp-pregnancy',
    stem: 'A patient at 31 weeks with gestational hypertension is admitted for observation. Her sFlt-1/PlGF ratio returns at 12. How should this be used?',
    choices: [
      'It confirms preeclampsia and mandates delivery',
      'It excludes preeclampsia for the rest of the pregnancy',
      'Severe features in the next two weeks are unlikely',
      'It replaces the platelet count, creatinine and transaminases in surveillance',
      'It should not have been ordered because the test is not available in the US',
    ],
    answer: 2,
    why: 'A low ratio is a rule-out: the negative predictive value for severe features within two weeks was 96% in PRAECIS and 99.3% within one week in PROGNOSIS, which supports continued expectant management with the usual surveillance. It does not confirm anything (a high ratio has a positive predictive value of only about two thirds), it does not cover the remaining weeks of pregnancy, and ACOG places it alongside, not instead of, the standard labs. The assay has been in US use since the 2023 clearance and the 2024 ACOG update.',
    src: ['ht-praecis', 'ht-prognosis', 'ht-cpu24'],
  },
  {
    id: 'bp-pregnancy-4', topic: 'bp-pregnancy',
    stem: 'Which finding counts as a severe feature of preeclampsia under the current US definition?',
    choices: [
      'Proteinuria of 6 g in 24 hours',
      'Fetal growth below the 5th percentile',
      'Urine output of 25 mL/h for 3 hours',
      'Platelets of 88 x10\u2079/L',
      'Diastolic pressure of 95 mm Hg on two readings',
    ],
    answer: 3,
    why: 'Thrombocytopenia under 100 x10\u2079/L is a severe feature. Massive proteinuria and oliguria were both dropped from the US criteria in 2013 because they do not track outcome, growth restriction is a reason for fetal surveillance and timing rather than a severe feature in the ACOG definition (ISSHP does count uteroplacental dysfunction), and a diastolic of 95 is hypertension in the non-severe range.',
    src: ['ht-pb222', 'ht-isshp'],
  },
  {
    id: 'bp-pregnancy-5', topic: 'bp-pregnancy',
    stem: 'A patient whose booking pressure at 9 weeks was 146/92, repeated at 144/90, is now 28 weeks with a pressure of 150/96 and a new protein/creatinine ratio of 0.42 mg/mg. Platelets, creatinine and transaminases are normal. What is the diagnosis?',
    choices: [
      'Gestational hypertension',
      'Preeclampsia without severe features',
      'Superimposed preeclampsia',
      'Chronic hypertension alone',
      'White-coat hypertension',
    ],
    answer: 2,
    why: 'Hypertension documented before 20 weeks makes this chronic hypertension, and new proteinuria after 20 weeks on that background is superimposed preeclampsia, which happens in 20 to 50% of chronic hypertension. It cannot be gestational hypertension or plain preeclampsia, which both require a normal pressure before 20 weeks, and it is not chronic hypertension alone because the urine has changed. White-coat hypertension would require normal out-of-office readings.',
    src: ['ht-pb222', 'ht-pb203'],
  },
  {
    id: 'bp-pregnancy-6', topic: 'bp-pregnancy',
    stem: 'In normal placentation, what happens to the spiral arteries?',
    choices: [
      'They constrict so that the villi are protected from high pressure',
      'The mouths widen and inflow velocity falls to about 10 cm/s',
      'They double total uteroplacental flow without changing velocity',
      'They are replaced by new vessels grown from the fetal circulation',
      'They remain muscular so that flow can be adjusted minute to minute',
    ],
    answer: 1,
    why: 'Extravillous trophoblast converts the spiral arteries into wide, flaccid conduits as far as the inner third of the myometrium: the mouth widens from about 0.4 to 0.5 mm to roughly 2.5 mm and blood enters at about 10 cm/s instead of 1 to 2 m/s, which protects the villi from a damaging jet. Total flow changes surprisingly little in the published model, which is why the answer about doubling flow is wrong; the vessels lose rather than keep their muscle and vasoreactivity, and no fetal vessels replace them.',
    src: ['ht-burton09'],
  },
  {
    id: 'bp-pregnancy-7', topic: 'bp-pregnancy',
    stem: 'A patient at 24 weeks has a pressure of 164/112 on arrival, repeated at 168/110 fifteen minutes later. Urine protein/creatinine is 0.08 mg/mg, platelets 180 x10\u2079/L, creatinine 0.6 mg/dL, transaminases normal, and she feels well. Which statement is correct?',
    choices: [
      'She has gestational hypertension and needs no acute treatment',
      'The diagnosis cannot be made until two readings 4 hours apart',
      'Treatment should wait until proteinuria is confirmed',
      'Severe range: manage as severe preeclampsia',
      'She needs delivery today because of the pressure alone',
    ],
    answer: 3,
    why: 'Severe-range hypertension is confirmed after 15 minutes rather than 4 hours precisely so that treatment is not delayed, and severe-range gestational hypertension with no other feature is managed as preeclampsia with severe features because the outcomes are the same, which includes antihypertensive treatment within 30 to 60 minutes and magnesium. Waiting for a 4 hour interval or for proteinuria is the classic delay. Delivery at 24 weeks is not driven by one pressure reading: expectant management in hospital is the plan while the mother and fetus remain stable.',
    src: ['ht-pb222', 'ht-aafp24'],
  },
];

const F_BP: Flashcard[] = [
  { id: 'fc-bp-pregnancy-1', topic: 'bp-pregnancy', front: 'Threshold and confirmation for hypertension in pregnancy', back: '140/90 or more on two readings at least 4 hours apart; 160/110 or more is confirmed after 15 minutes so treatment is not delayed.' },
  { id: 'fc-bp-pregnancy-2', topic: 'bp-pregnancy', front: 'Three accepted proteinuria thresholds', back: '300 mg or more per 24 h; protein/creatinine 0.3 mg/mg or more (about 30 mg/mmol); dipstick 2+ only when no quantitative test is available.' },
  { id: 'fc-bp-pregnancy-3', topic: 'bp-pregnancy', front: 'Severe features (US definition)', back: '160/110; platelets under 100; creatinine over 1.1 mg/dL or doubled; transaminases over twice the upper limit; pulmonary edema; new headache unresponsive to acetaminophen; visual symptoms.' },
  { id: 'fc-bp-pregnancy-4', topic: 'bp-pregnancy', front: 'Which old criteria are no longer severe features', back: 'The amount of proteinuria, oliguria and fetal growth restriction. They were dropped in 2013 because they do not track outcome.' },
  { id: 'fc-bp-pregnancy-5', topic: 'bp-pregnancy', front: 'Date that splits chronic from gestational hypertension', back: '20+0 weeks. Before that (or before pregnancy, or beyond 12 weeks postpartum) it is chronic.' },
  { id: 'fc-bp-pregnancy-6', topic: 'bp-pregnancy', front: 'What sFlt-1 does', back: 'Soluble fms-like tyrosine kinase 1 is shed by stressed syncytiotrophoblast and binds vascular endothelial growth factor and placental growth factor, producing systemic endothelial dysfunction.' },
  { id: 'fc-bp-pregnancy-7', topic: 'bp-pregnancy', front: 'sFlt-1/PlGF ratio cut-offs and what they mean', back: '38 or less: preeclampsia within a week very unlikely (negative predictive value 99.3%, PROGNOSIS). 40 or more in a hospitalised patient at 23 to 35 weeks: 65% positive predictive value for severe features within 2 weeks (PRAECIS).' },
  { id: 'fc-bp-pregnancy-8', topic: 'bp-pregnancy', front: 'Spiral artery conversion in numbers', back: 'Mouth 0.4 to 0.5 mm widens to about 2.5 mm; inflow velocity falls from 1 to 2 m/s to about 10 cm/s; conversion reaches the inner third of the myometrium; total flow rises only modestly.' },
  { id: 'fc-bp-pregnancy-9', topic: 'bp-pregnancy', front: 'Delivery weeks by diagnosis', back: 'No severe features 37+0; severe features 34+0 after stabilisation; chronic hypertension 38+0 to 39+6 off drugs, 37+0 to 39+6 on drugs; HELLP or eclampsia once stable.' },
  { id: 'fc-bp-pregnancy-10', topic: 'bp-pregnancy', front: 'Two ways ISSHP is broader than ACOG', back: 'Lower organ thresholds (platelets under 150, creatinine 90 micromol/L, transaminases over 40 IU/L) and uteroplacental dysfunction, including growth restriction and an angiogenic imbalance, counts as a diagnostic criterion.' },
];

const C_BP: CaseFile[] = [
  {
    id: 'case-bp-pregnancy-1', topic: 'bp-pregnancy',
    title: 'The headache that is not a severe feature',
    setting: 'Obstetric triage, 2 am. A 27-year-old at 34+4 weeks, first pregnancy, with a two-day frontal headache.',
    steps: [
      {
        prompt: 'Her first pressure is 152/98. What do you do before anything else?',
        data: [
          { label: 'Pressure, arrival', value: '152/98 mm Hg', flag: 'high' },
          { label: 'Cuff used', value: 'small adult on a 38 cm arm' },
          { label: 'Position', value: 'supine, just walked in' },
        ],
        choices: [
          { text: 'Repeat it properly: right cuff, sitting, rested', correct: true, feedback: 'Right. A cuff whose bladder does not wrap 80% of the arm reads high, and a reading taken on arrival is not a diagnosis. The repeat is part of the criterion, not politeness.' },
          { text: 'Start labetalol now for severe-range hypertension', feedback: '152/98 is not severe range. Acute treatment starts at 160 or 110.' },
          { text: 'Send a 24 hour urine collection and wait', feedback: 'A spot protein/creatinine ratio answers the same question tonight.' },
          { text: 'Discharge with a headache diary', feedback: 'Not before the pressure is measured properly and the labs are back.' },
        ],
      },
      {
        prompt: 'The repeat, with the right cuff and after rest, is 146/92, and again 148/94 five hours later. Labs are back. How do you classify her?',
        data: [
          { label: 'Protein/creatinine', value: '0.11 mg/mg' },
          { label: 'Platelets', value: '232 x10\u2079/L' },
          { label: 'Creatinine', value: '0.6 mg/dL' },
          { label: 'AST', value: '1.1 x upper limit' },
          { label: 'Headache', value: 'gone after acetaminophen' },
        ],
        choices: [
          { text: 'Gestational hypertension', correct: true, feedback: 'Correct. New hypertension after 20 weeks, no proteinuria, no severe feature. The headache cleared with acetaminophen, so it is not the criterion.' },
          { text: 'Preeclampsia with severe features because of the headache', feedback: 'The criterion is a new headache unresponsive to acetaminophen and not explained otherwise. Hers responded.' },
          { text: 'Preeclampsia without severe features', feedback: 'That needs proteinuria at 0.3 mg/mg or more, or a severe feature.' },
          { text: 'Chronic hypertension', feedback: 'Her pressures before 20 weeks were normal.' },
        ],
      },
      {
        prompt: 'What is the plan for the next three weeks?',
        choices: [
          { text: 'Weekly checks; deliver at 37+0', correct: true, feedback: 'Yes. Up to half of gestational hypertension progresses, so surveillance is the point, and 37+0 is the delivery week from HYPITAT.' },
          { text: 'Return only if symptoms develop', feedback: 'Progression is often silent: it shows first in the platelets, creatinine or urine.' },
          { text: 'Admit until delivery', feedback: 'Reserved for severe features or when frequent monitoring cannot be arranged.' },
          { text: 'Start magnesium for prophylaxis', feedback: 'Magnesium is for severe features or eclampsia, not for non-severe disease.' },
        ],
      },
      {
        prompt: 'At 36+1 she returns with a pressure of 158/104, protein/creatinine of 0.52 mg/mg, platelets 142 x10\u2079/L and a headache that paracetamol did not help. What now?',
        data: [
          { label: 'Pressure', value: '158/104 mm Hg', flag: 'high' },
          { label: 'Protein/creatinine', value: '0.52 mg/mg', flag: 'high' },
          { label: 'Platelets', value: '142 x10\u2079/L' },
        ],
        choices: [
          { text: 'Severe features: admit, magnesium, deliver', correct: true, feedback: 'Right. The headache now meets the criterion, which makes it severe disease at 36+1, past 34+0, so delivery follows stabilisation. Platelets of 142 are not the reason.' },
          { text: 'Preeclampsia without severe features: deliver at 37+0 as planned', feedback: 'The refractory headache is itself a severe feature.' },
          { text: 'Severe-range hypertension: treat and discharge once under 160', feedback: 'Severe features at 36 weeks are managed by delivery, not discharge.' },
          { text: 'HELLP syndrome', feedback: 'HELLP needs platelets under 100, transaminases over twice normal and LDH 600 or more.' },
        ],
      },
    ],
    takeaway: 'A headache counts only when it is new, unresponsive to acetaminophen and unexplained. Measurement technique and the repeat interval are part of the diagnosis, and gestational hypertension is a diagnosis that is watched, because up to half of it becomes preeclampsia.',
    src: ['ht-pb222', 'ht-hypitat'],
  },
  {
    id: 'case-bp-pregnancy-2', topic: 'bp-pregnancy',
    title: 'Early severe disease and the newborn that follows',
    setting: 'Maternal-fetal medicine clinic. A 36-year-old at 27+3 weeks, chronic hypertension on labetalol, referred for a pressure of 158/100 and a fetus at the 4th percentile.',
    steps: [
      {
        prompt: 'Which test answers the question "will she progress to severe features in the next fortnight" best?',
        data: [
          { label: 'Pressure', value: '158/100 mm Hg', flag: 'high' },
          { label: 'Estimated fetal weight', value: '4th percentile', flag: 'low' },
          { label: 'Platelets', value: '186 x10\u2079/L' },
          { label: 'Protein/creatinine', value: '0.34 mg/mg', flag: 'high' },
        ],
        choices: [
          { text: 'sFlt-1/PlGF ratio', correct: true, feedback: 'Correct for this setting: in hospitalised patients at 23 to 35 weeks the ratio outperformed platelets, creatinine and transaminases (area under the curve 0.92 against under 0.75) for severe features within 2 weeks.' },
          { text: 'A 24 hour urine collection', feedback: 'Her spot ratio has already answered the proteinuria question.' },
          { text: 'Serum uric acid', feedback: 'Uric acid does not predict outcome well enough to guide management.' },
          { text: 'Repeat transaminases daily', feedback: 'Useful surveillance, but a poorer predictor than the angiogenic ratio in this population.' },
        ],
      },
      {
        prompt: 'The ratio is 210. What does that mean and what follows?',
        choices: [
          { text: 'High risk: admit, steroids, plan preterm birth', correct: true, feedback: 'Yes. A ratio at or above 40 carried a 65% positive predictive value for severe features within 2 weeks and a sixfold higher rate of adverse maternal outcomes.' },
          { text: 'Preeclampsia with severe features is now diagnosed', feedback: 'The ratio is not a diagnostic criterion. She already has superimposed preeclampsia from the proteinuria, but not severe features.' },
          { text: 'Deliver today', feedback: 'At 27 weeks with a stable mother and fetus, expectant management with steroids is standard.' },
          { text: 'Discharge with weekly ratios', feedback: 'A high ratio is the opposite of a reason to go home.' },
        ],
      },
      {
        prompt: 'At 29+0 her platelets fall to 74 x10\u2079/L and transaminases reach 3 times normal. She is delivered by cesarean. What should the neonatal team expect?',
        data: [
          { label: 'Platelets', value: '74 x10\u2079/L', flag: 'low' },
          { label: 'AST', value: '3 x upper limit', flag: 'high' },
          { label: 'Birth weight', value: '820 g, 3rd percentile', flag: 'low' },
          { label: 'Magnesium', value: 'running at 2 g/h for 14 h' },
        ],
        choices: [
          { text: 'Prematurity, growth restriction, magnesium', correct: true, feedback: 'Right. Severe preeclampsia itself does not independently lower newborn platelets (adjusted odds ratio 1.19), while being small for gestational age does (2.24). Magnesium-exposed newborns had more hypotonia (11.7% against 1.7%) and more unit admissions.' },
          { text: 'Newborn platelets that mirror the mother\u2019s count', feedback: 'They do not: this is the finding that surprises people.' },
          { text: 'Nothing beyond routine care for a 29 week infant', feedback: 'Growth restriction and magnesium exposure both change the first hours.' },
          { text: 'Exchange transfusion for hemolysis', feedback: 'Maternal hemolysis in HELLP is not transmitted to the fetus.' },
        ],
      },
      {
        prompt: 'The newborn is hypotonic with a poor suck at 2 hours. What is the next step?',
        choices: [
          { text: 'Supportive care while the magnesium clears', correct: true, feedback: 'Correct. Neonatal magnesium falls with renal clearance; care is supportive. Prolonged maternal infusion beyond 5 to 7 days is the exposure linked to fetal hypocalcemia and bone changes, not a day of treatment.' },
          { text: 'Give calcium gluconate to the newborn to reverse magnesium', feedback: 'Calcium is the antidote for maternal toxicity, not routine newborn care; check the level first.' },
          { text: 'Start phenobarbital for presumed seizures', feedback: 'Hypotonia is the opposite of a seizure and the history explains it.' },
          { text: 'Transfuse platelets', feedback: 'Platelets are transfused for bleeding or a very low count, not for hypotonia.' },
        ],
      },
    ],
    takeaway: 'Early-onset disease is where the angiogenic ratio earns its place, and where the pediatric consequences are decided: prematurity, growth restriction, and a floppy magnesium-exposed newborn whose platelet count follows its growth, not its mother\u2019s.',
    src: ['ht-praecis', 'ht-platelets', 'ht-mgneo', 'ht-mglabel'],
  },
];

/* ───────────────────── topic 2: severe disease ───────────────────── */
const SEV: Topic = {
  id: 'severe-htn',
  name: 'Severe preeclampsia, eclampsia and HELLP',
  short: 'Severe',
  pillar: 'maternal',
  hue: 0,
  icon: 'Zap',
  oneLiner: 'Two clocks run at once: 15 minutes to confirm a severe pressure, 30 to 60 minutes to bring it down.',
  bigIdeas: [
    'Antihypertensive treatment prevents maternal stroke; magnesium prevents seizures. They are different drugs for different deaths, and neither treats the disease.',
    'Magnesium is monitored at the bedside, not in the laboratory: reflexes, respiratory rate and urine output. Levels are for renal impairment and for doubt.',
    'Eclampsia is not announced by proteinuria. Up to 38% of cases had no recorded hypertension or proteinuria beforehand, so the seizure can be the presentation.',
    'HELLP is a laboratory diagnosis with three numbers, and about 30% of it appears or worsens after birth, which is why delivery is not the end of the illness.',
    'The look-alikes matter because the treatments differ: plasma exchange for thrombotic thrombocytopenic purpura, delivery and glucose for acute fatty liver, complement blockade for atypical hemolytic uremic syndrome. Delivering a patient with TTP does not treat her.',
    'Before 34 weeks, expectant management buys lung maturity, and the stop list is what makes it safe.',
  ],
  tools: ['bp-emergency', 'mag-lab', 'hellp-lookalikes'],
  facts: [
    {
      title: 'Terms: what the words mean here',
      body: '- Acute severe hypertension: systolic 160 or more, or diastolic 110 or more, persisting 15 minutes. Treat within 30 to 60 minutes.\n- Eclampsia: a tonic-clonic, focal or multifocal seizure in preeclampsia with no other cause.\n- HELLP: hemolysis, elevated liver enzymes, low platelets, as a laboratory triad.\n- Posterior reversible encephalopathy syndrome (PRES): vasogenic edema, usually posterior, on magnetic resonance imaging, presenting with seizure, headache, visual loss or altered consciousness.\n- Expectant management: continuing a pregnancy with severe features before 34+0 in hospital, with steroids, while both mother and fetus stay stable.',
      src: ['ht-pb222', 'ht-aafp24'],
    },
    {
      title: 'The three acute drugs and their doses',
      body: '- Labetalol: 10 to 20 mg IV, then 20, 40 and 80 mg every 10 to 30 minutes to a cumulative 300 mg, or 1 to 2 mg/min by infusion. Avoid in asthma, preexisting myocardial disease, decompensated heart failure, heart block or bradycardia.\n- Hydralazine: 5 mg IV or IM, then 5 to 10 mg every 20 to 40 minutes to a cumulative 20 mg, or 0.5 to 10 mg/h. Causes more maternal tachycardia and a larger fall; NICE allows up to 500 mL of crystalloid with the first dose.\n- Nifedipine, immediate release, by mouth: 10 mg, then 20 mg at 20 minutes, then 20 mg at 20 minutes, then 10 to 20 mg every 2 to 6 hours, maximum 180 mg a day.\nAll three are first line; the oral option matters when there is no line yet. In a head-to-head trial of 894 patients, control within 6 hours was reached by 84% on nifedipine retard, 77% on labetalol and 76% on methyldopa.',
      src: ['ht-pb222', 'ht-aafp24', 'ht-easterling19', 'ht-nice'],
    },
    {
      title: 'Magnesium: who, and what it is worth',
      body: 'Magnesium sulfate is given for preeclampsia with severe features and for eclampsia, and continued for 24 hours after delivery.\n- MAGPIE, 10,141 patients: eclampsia 0.8% against 1.9%, a 58% reduction (95% CI 40 to 71), which is 11 fewer per 1000 treated, so about 91 treated to prevent one seizure. Placental abruption also fell (RR 0.67). A quarter reported side effects against 5% on placebo.\n- ACOG\u2019s own figures: without magnesium, seizures occur in about 4 in 200 with severe features and 1 in 200 without; the number needed to treat is 129 in asymptomatic patients and 36 in symptomatic ones.\n- In established eclampsia, magnesium beat diazepam (recurrent seizures 13.2% against 27.9%) and phenytoin (5.7% against 17.1%).\nFor non-severe preeclampsia there is no consensus: the trials are too small to settle it.',
      src: ['ht-magpie', 'ht-pb222', 'ht-eclampsia95'],
      varies: true,
    },
    {
      title: 'Magnesium: the regimens',
      body: '- Intravenous: 4 to 6 g over 20 to 30 minutes, then 1 to 2 g/h.\n- Intramuscular, when there is no pump: 10 g to start, 5 g in each buttock, then 5 g every 4 hours. Onset about an hour, lasting 3 to 4 hours.\n- Eclampsia on magnesium already: another 2 to 4 g over 5 to 15 minutes.\n- Renal impairment (creatinine 1.0 to 1.5 mg/dL, or urine under 30 mL/h for more than 4 hours): load normally, then 1 g/h only, with a level every 4 hours; stop and recheck every 2 hours if the level exceeds 9.6 mg/dL (8 mEq/L). In severe renal insufficiency the label caps the total at 20 g in 48 hours.\nThe load is the same whatever the kidney does, because it fills a volume; only the infusion depends on clearance. NICE uses a single regimen, 4 g then 1 g/h for 24 hours.',
      src: ['ht-pb222', 'ht-mglabel', 'ht-nice'],
      varies: true,
    },
    {
      title: 'Magnesium: levels, reflexes and the antidote',
      body: 'The quoted therapeutic range is 4.8 to 9.6 mg/dL (4 to 8 mEq/L), and the bulletin itself calls its evidence questionable. The sequence of toxicity: deep tendon reflexes are lost from about 9 mg/dL (7 mEq/L), respiratory depression at 12 mg/dL (10 mEq/L), cardiac arrest at 30 mg/dL (25 mEq/L).\nSo reflexes are the monitor, checked hourly with respiratory rate and urine output. The antidote is intravenous calcium, 10 to 20 mL of a 5% solution on the label (most US units stock 1 g in 10 mL of 10% calcium gluconate), with ventilation if breathing is depressed. Magnesium is contraindicated in myasthenia gravis. Giving nifedipine at the same time does not increase serious magnesium effects.',
      src: ['ht-pb222', 'ht-mglabel', 'ht-magnif'],
    },
    {
      title: 'Units: 1 gram is 4.06 millimoles',
      body: 'Magnesium sulfate heptahydrate: 1 g = 98.6 mg of elemental magnesium = 4.06 mmol = 8.12 mEq. A 4 g load is therefore 16.2 mmol, and a 6 g load 24.4 mmol. Serum levels are reported in mg/dL in the US and in mmol/L elsewhere: divide mg/dL by 2.43 to get mmol/L, so the 4.8 to 9.6 mg/dL range is about 2.0 to 4.0 mmol/L.',
      src: ['ht-mglabel'],
    },
    {
      title: 'The eclamptic seizure, minute by minute',
      body: 'Most seizures last 60 to 90 seconds and stop on their own. Turn the patient to the left, protect the airway, give oxygen, put nothing in the mouth, and do not try to stop the convulsion with a benzodiazepine first: magnesium is the anticonvulsant. Treat severe-range pressure within 30 to 60 minutes. The fetal heart rate usually shows a prolonged deceleration with compensatory tachycardia and reduced variability for several minutes: resuscitate the mother and the tracing recovers. A cesarean started during a seizure is a cesarean done for the wrong reason.\nPremonitory symptoms precede 78 to 83% of cases, but 20 to 38% have none of the classic signs, and in one UK analysis 38% had no documented hypertension or proteinuria in hospital beforehand.',
      src: ['ht-pb222'],
    },
    {
      title: 'When to image the head',
      body: 'Imaging is not needed for a typical eclamptic seizure. Image when the seizure is focal, when there are lateralising signs, when seizures recur despite magnesium, when consciousness does not return, or when the first seizure begins more than 48 to 72 hours after delivery, which suggests another cause. Most refractory cases have abnormal findings, often PRES; up to a quarter of patients show white matter loss on later magnetic resonance imaging without neurologic deficit.',
      src: ['ht-pb222'],
    },
    {
      title: 'HELLP: the numbers and the course',
      body: 'Tennessee criteria for complete HELLP: platelets 100 x10\u2079/L or less, AST 70 IU/L or more, LDH 600 IU/L or more. The Mississippi system grades by the platelet nadir: class 1 at 50 or less, class 2 above 50 to 100, class 3 above 100 to 150 (with AST or ALT 40 or more), all with LDH 600 or more.\nIt complicates 0.5 to 0.9% of pregnancies and 10 to 20% of severe preeclampsia; about 70% appears before delivery and 30% after. Up to 15% have neither hypertension nor proteinuria. Right upper quadrant pain or malaise is present in up to 90% and vomiting in half. While it is worsening the platelet count falls about 40% a day, and the nadir comes a mean of about 23 hours after delivery. Corticosteroids raise the platelet count but changed no maternal or perinatal outcome across 11 trials of 550 patients.',
      src: ['ht-hellp09', 'ht-pb222'],
    },
    {
      title: 'The look-alikes, and what separates them',
      body: '- Acquired thrombotic thrombocytopenic purpura: platelets below 30 in 96% of cases and below 10 in 45%, ADAMTS13 activity under 10% with an inhibitor. Severe kidney injury argues against it. Treatment is plasma exchange and steroids, started before the assay returns. Delivery does not treat it.\n- Complement-mediated thrombotic microangiopathy (atypical hemolytic uremic syndrome): mostly postpartum, with progressive kidney injury that does not recover 48 to 72 hours after birth.\n- Acute fatty liver of pregnancy: hypoglycemia, high ammonia, coagulopathy and a rising creatinine, often without hypertension. Swansea criteria: 6 or more of 14 features with no other explanation, including glucose under 72 mg/dL, ammonia over 47 micromol/L, creatinine over 1.7 mg/dL, transaminases over 42 IU/L and prothrombin time over 14 seconds.\n- Gestational or immune thrombocytopenia: a low platelet count with a normal liver, normal LDH and no hypertension.\nHELLP almost never occurs before 20 weeks, so microangiopathy in the first half of pregnancy is somebody else\u2019s diagnosis.',
      src: ['ht-tma21', 'ht-swansea', 'ht-hellp09'],
    },
    {
      title: 'Fluids, lungs and kidneys',
      body: 'Pulmonary edema in preeclampsia comes from low oncotic pressure, a leaky endothelium and iatrogenic fluid, not from a failing heart in most patients. NICE caps maintenance fluid at 80 mL/h unless there are other losses, and advises against volume expansion except up to 500 mL of crystalloid with a first dose of hydralazine. Oliguria for a few hours after delivery is usual and is not treated with boluses: it is why oliguria was removed from the severe features. Furosemide is for pulmonary edema, and postpartum it also shortens the hypertensive course.',
      src: ['ht-nice-cc', 'ht-pb222', 'ht-furosemide'],
      varies: true,
    },
    {
      title: 'Expectant management before 34 weeks, and when to stop',
      body: 'In hospital, with steroids, continuous access to both mother and fetus and serial platelets, creatinine and transaminases. Deliver, whatever the gestational age, for any of: uncontrolled severe-range pressure, refractory headache, right upper quadrant or epigastric pain unresponsive to analgesics, visual or motor deficit or altered sensorium, stroke, myocardial infarction, HELLP, new or worsening renal dysfunction, pulmonary edema, eclampsia, or suspected abruption with bleeding; and on the fetal side for abnormal testing, fetal death, a fetus with no expectation of survival, or persistent reversed end-diastolic flow in the umbilical artery.',
      src: ['ht-pb222'],
    },
    {
      title: 'Delivery, platelets and the epidural',
      body: 'Vaginal birth is preferred when the mother is stable, and severe features alone are not an indication for cesarean, nor is eclampsia. Success falls with gestational age: cesarean reaches about 97% below 28 weeks and 65% at 28 to 32 weeks. Neuraxial anesthesia is considered acceptable at a platelet count of 70 x10\u2079/L or more when the count is stable, there is no other coagulopathy, platelet function is normal and there is no antiplatelet or anticoagulant drug. Magnesium runs through delivery, including cesarean, because stopping it raises seizure risk; its half-life is about 5 hours.',
      src: ['ht-pb222'],
    },
  ],
  traps: [
    'Waiting for a second severe reading 4 hours later. In the severe range the confirmation interval is 15 minutes and the treatment window is 30 to 60 minutes.',
    'Giving magnesium and thinking the pressure is treated, or giving labetalol and thinking the seizure risk is covered.',
    'Halving the magnesium loading dose for a high creatinine. The load fills a volume; only the infusion follows clearance.',
    'Reaching for diazepam or phenytoin in eclampsia when magnesium is available.',
    'Diagnosing HELLP in a patient with platelets of 25, severe kidney injury and a near normal liver, and delivering her instead of starting plasma exchange.',
    'Loading a hypertensive patient with fluid for oliguria after delivery, then treating the pulmonary edema that follows.',
  ],
};

const Q_SEV: Question[] = [
  {
    id: 'severe-htn-1', topic: 'severe-htn',
    stem: 'A patient at 31 weeks with preeclampsia has a pressure of 168/112, unchanged on a repeat 15 minutes later. She has moderate persistent asthma. Which is the best first drug?',
    choices: [
      'Oral immediate-release nifedipine 10 mg',
      'Labetalol 20 mg IV',
      'Oral methyldopa 500 mg',
      'Intravenous magnesium sulfate as the only agent',
      'Sublingual nifedipine 10 mg',
    ],
    answer: 0,
    why: 'Labetalol is avoided in asthma because of its beta blockade, so the alternatives are hydralazine or immediate-release oral nifedipine, and the oral route also works before a line is in. Methyldopa is a maintenance drug with too slow an onset for the 30 to 60 minute window, magnesium is an anticonvulsant and does not treat the pressure, and sublingual nifedipine is not used because of uncontrolled falls in pressure.',
    src: ['ht-pb222', 'ht-aafp24'],
  },
  {
    id: 'severe-htn-2', topic: 'severe-htn',
    stem: 'A patient receiving magnesium at 2 g/h after a 4 g load has absent patellar reflexes and a respiratory rate of 10. What is the immediate action?',
    choices: [
      'Send a magnesium level and continue the infusion while awaiting the result',
      'Halve the infusion rate and reassess in an hour',
      'Stop the infusion and give intravenous calcium gluconate',
      'Give furosemide to increase magnesium excretion',
      'Switch to intramuscular dosing',
    ],
    answer: 2,
    why: 'Absent reflexes with respiratory depression is magnesium toxicity: reflexes disappear from about 9 mg/dL and respiration is depressed from 12 mg/dL, so the infusion stops and calcium is given, with ventilatory support if needed. Waiting for a level or halving the rate leaves a toxic level in place, furosemide is not the treatment for hypermagnesemia in this setting, and intramuscular dosing would add more magnesium.',
    src: ['ht-pb222', 'ht-mglabel'],
  },
  {
    id: 'severe-htn-3', topic: 'severe-htn',
    stem: 'A 23-year-old is 3 days postpartum after an uncomplicated term birth and has a generalised seizure at home. Pressure on arrival is 172/108, platelets 94 x10\u2079/L, AST 3 times normal. Her antenatal records show no hypertension and no proteinuria. Which statement is correct?',
    choices: [
      'Eclampsia is excluded because she was never hypertensive or proteinuric',
      'Eclampsia is likely even with no prior hypertension',
      'Magnesium is contraindicated because she has delivered',
      'A normal head computed tomography would rule out eclampsia',
      'This must be a cerebral venous thrombosis',
    ],
    answer: 1,
    why: 'Eclampsia can be the presentation: premonitory signs are absent in 20 to 38% of cases and one UK analysis found 38% with no documented hypertension or proteinuria before the seizure, and postpartum eclampsia is well described. Magnesium is exactly what she needs, for 24 hours after the last seizure. Imaging is normal in many eclamptic patients, so it cannot exclude the diagnosis, and while venous thrombosis is on the differential, nothing here makes it more likely than eclampsia.',
    src: ['ht-pb222'],
  },
  {
    id: 'severe-htn-4', topic: 'severe-htn',
    stem: 'A patient at 33 weeks has platelets of 18 x10\u2079/L, LDH 1900 IU/L, AST 1.4 times normal, creatinine 0.8 mg/dL and a pressure of 150/96 with schistocytes on the film. What should be done first?',
    choices: [
      'Deliver by cesarean for HELLP syndrome',
      'Transfuse platelets and deliver vaginally',
      'Give dexamethasone to raise the platelet count',
      'Start plasma exchange and send ADAMTS13',
      'Start magnesium and observe for 24 hours',
    ],
    answer: 3,
    why: 'Platelets of 18 with a nearly normal liver and preserved kidney function point to acquired thrombotic thrombocytopenic purpura rather than HELLP, since 96% of acquired TTP presents below 30 and 45% below 10, while HELLP requires transaminases over twice normal; plasma exchange starts before the ADAMTS13 result returns. Delivering a patient with TTP does not treat her, platelet transfusion is avoided in TTP unless there is life-threatening bleeding, and steroids alone or magnesium alone leave the underlying disease untreated.',
    src: ['ht-tma21', 'ht-hellp09'],
  },
  {
    id: 'severe-htn-5', topic: 'severe-htn',
    stem: 'Which patient with preeclampsia and severe features at 30 weeks can continue expectant management?',
    choices: [
      'Pressure controlled, platelets stable, testing normal',
      'Persistent epigastric pain despite analgesia',
      'Reversed end-diastolic flow in the umbilical artery on two days',
      'New creatinine of 1.6 mg/dL, up from 0.7 mg/dL',
      'Pulmonary edema requiring oxygen',
    ],
    answer: 0,
    why: 'Expectant management requires a stable mother and fetus with the pressure controlled, which is the first option; each of the others is on the list of reasons to deliver whatever the gestational age. Persistent epigastric pain unresponsive to analgesics, persistent reversed end-diastolic flow, new or worsening renal dysfunction and pulmonary edema all end expectant care.',
    src: ['ht-pb222'],
  },
  {
    id: 'severe-htn-6', topic: 'severe-htn',
    stem: 'A patient with HELLP is delivered at 34 weeks. Platelets at delivery are 88 x10\u2079/L. When should the lowest platelet count be expected?',
    choices: [
      'At the moment of delivery',
      'About 23 hours after delivery',
      'On the fifth postpartum day',
      'Only if corticosteroids are withheld',
      'Two weeks later, as the liver recovers',
    ],
    answer: 1,
    why: 'The platelet nadir in HELLP comes a mean of about 23 hours after delivery, which is why patients are watched overnight rather than discharged on the figure taken in the delivery room; while the disease is worsening the count falls about 40% a day. Corticosteroids raise the count but do not change maternal or perinatal outcome, so they do not determine whether a nadir happens, and recovery is usually well under way by day five.',
    src: ['ht-hellp09', 'ht-pb222'],
  },
  {
    id: 'severe-htn-7', topic: 'severe-htn',
    stem: 'A patient with severe preeclampsia has passed 90 mL of urine in 4 hours after a cesarean. She is on magnesium at 2 g/h, creatinine is 1.0 mg/dL. What is the right response?',
    choices: [
      'Give a 1 litre crystalloid bolus to restore output',
      'Stop the magnesium entirely',
      'Reduce the magnesium to 1 g/h and check a level',
      'Start dopamine for renal perfusion',
      'Order urgent renal ultrasound',
    ],
    answer: 2,
    why: 'Urine under 30 mL/h for more than 4 hours with a creatinine of 1.0 mg/dL is the stated trigger for cutting the maintenance infusion to 1 g/h and checking a level every 4 hours, while fluid stays restricted because preeclamptic pulmonary edema is largely iatrogenic. A litre bolus risks exactly that, stopping magnesium altogether loses seizure prophylaxis in the highest-risk 24 hours, low-dose dopamine has no role, and imaging answers nothing here.',
    src: ['ht-pb222', 'ht-nice-cc'],
  },
];

const F_SEV: Flashcard[] = [
  { id: 'fc-severe-htn-1', topic: 'severe-htn', front: 'The two clocks in severe-range hypertension', back: 'Persisting 15 minutes confirms it; treat within 30 to 60 minutes.' },
  { id: 'fc-severe-htn-2', topic: 'severe-htn', front: 'Labetalol acute regimen and ceiling', back: '10 to 20 mg IV, then 20, 40, 80 mg every 10 to 30 minutes, cumulative maximum 300 mg, or 1 to 2 mg/min by infusion.' },
  { id: 'fc-severe-htn-3', topic: 'severe-htn', front: 'Hydralazine and oral nifedipine acute regimens', back: 'Hydralazine 5 mg IV or IM, then 5 to 10 mg every 20 to 40 minutes, maximum 20 mg. Nifedipine immediate release 10 mg orally, then 20 mg at 20 minutes, then 20 mg, then 10 to 20 mg every 2 to 6 hours, maximum 180 mg a day.' },
  { id: 'fc-severe-htn-4', topic: 'severe-htn', front: 'Magnesium regimen, intravenous and intramuscular', back: '4 to 6 g IV over 20 to 30 minutes then 1 to 2 g/h; or 10 g IM (5 g each buttock) then 5 g every 4 hours. Continue 24 hours after delivery or after the last seizure.' },
  { id: 'fc-severe-htn-5', topic: 'severe-htn', front: 'Magnesium toxicity sequence', back: 'Therapeutic 4.8 to 9.6 mg/dL; reflexes lost from about 9 mg/dL (7 mEq/L); respiratory depression at 12 mg/dL (10 mEq/L); cardiac arrest at 30 mg/dL (25 mEq/L). Antidote: intravenous calcium.' },
  { id: 'fc-severe-htn-6', topic: 'severe-htn', front: 'Magnesium in renal impairment', back: 'Same load, maintenance 1 g/h only when creatinine is 1.0 to 1.5 mg/dL or urine is under 30 mL/h for over 4 hours; level every 4 hours; stop above 9.6 mg/dL. Severe renal insufficiency: maximum 20 g in 48 hours.' },
  { id: 'fc-severe-htn-7', topic: 'severe-htn', front: 'What MAGPIE showed', back: '10,141 patients: eclampsia 0.8% against 1.9%, 58% reduction, 11 fewer per 1000 (about 91 treated to prevent one seizure); abruption also lower; side effects in 24%.' },
  { id: 'fc-severe-htn-8', topic: 'severe-htn', front: 'Tennessee criteria for HELLP', back: 'Platelets 100 x10\u2079/L or less, AST 70 IU/L or more, LDH 600 IU/L or more, all three.' },
  { id: 'fc-severe-htn-9', topic: 'severe-htn', front: 'Platelet count that allows neuraxial anesthesia', back: '70 x10\u2079/L or more, if stable, with no other coagulopathy, normal platelet function and no antiplatelet or anticoagulant drug.' },
  { id: 'fc-severe-htn-10', topic: 'severe-htn', front: 'When to image the head after an eclamptic seizure', back: 'Focal seizure, lateralising signs, seizures refractory to magnesium, persistent altered consciousness, or onset more than 48 to 72 hours after delivery.' },
];

const C_SEV: CaseFile[] = [
  {
    id: 'case-severe-htn-1', topic: 'severe-htn',
    title: 'A severe pressure at 2 am',
    setting: 'Labor and delivery. A 32-year-old at 32+5 weeks with preeclampsia, admitted yesterday, calls for a headache. She has asthma treated with inhaled steroids.',
    steps: [
      {
        prompt: 'Her pressure is 176/114. The repeat 15 minutes later is 172/110. What is the first drug, and when?',
        data: [
          { label: 'Pressure', value: '176/114 then 172/110 mm Hg', flag: 'high' },
          { label: 'Access', value: 'no intravenous line yet' },
          { label: 'History', value: 'moderate persistent asthma' },
        ],
        choices: [
          { text: 'Nifedipine 10 mg by mouth now', correct: true, feedback: 'Right on both counts: labetalol is avoided in asthma, and the oral route does not wait for access. The window is 30 to 60 minutes from the confirmed severe reading.' },
          { text: 'Labetalol 20 mg IV once a line is in', feedback: 'Her asthma makes labetalol the wrong first choice.' },
          { text: 'Wait for a third reading 4 hours later', feedback: 'That interval applies to non-severe hypertension. This clock is already running.' },
          { text: 'Magnesium 4 g load, then reassess the pressure', feedback: 'Magnesium is needed, but it is not an antihypertensive. Give both, and do not let magnesium delay the pressure.' },
        ],
      },
      {
        prompt: 'Thirty minutes later the pressure is 158/98 and she is on magnesium 4 g then 2 g/h. Her creatinine is 1.2 mg/dL and she has passed 100 mL in 4 hours. What changes?',
        data: [
          { label: 'Creatinine', value: '1.2 mg/dL', flag: 'high' },
          { label: 'Urine', value: '25 mL/h over 4 h', flag: 'low' },
          { label: 'Reflexes', value: 'present, 2+' },
        ],
        choices: [
          { text: 'Cut the magnesium to 1 g/h', correct: true, feedback: 'Correct. A creatinine of 1.0 to 1.5 mg/dL, or urine under 30 mL/h for more than 4 hours, is the trigger. The load was right; only the infusion follows clearance.' },
          { text: 'Stop magnesium and restart when the urine picks up', feedback: 'That removes prophylaxis during the period of highest risk.' },
          { text: 'Give 1 litre of crystalloid for the oliguria', feedback: 'This is how preeclamptic patients end up with pulmonary edema.' },
          { text: 'Keep 2 g/h because her reflexes are present', feedback: 'Reflexes are reassuring now, but at 2 g/h with this clearance the level will keep climbing.' },
        ],
      },
      {
        prompt: 'Overnight her platelets fall from 141 to 82 x10\u2079/L, AST rises to 3.5 times normal, LDH is 740 IU/L. She is 33+0 weeks. What is the plan?',
        data: [
          { label: 'Platelets', value: '82 x10\u2079/L', flag: 'low' },
          { label: 'AST', value: '3.5 x upper limit', flag: 'high' },
          { label: 'LDH', value: '740 IU/L', flag: 'high' },
        ],
        choices: [
          { text: 'HELLP: deliver after stabilisation', correct: true, feedback: 'Yes. HELLP is on the list of reasons to stop expectant management at any gestation. Steroids for lung maturity are reasonable but delivery is not delayed for them.' },
          { text: 'Continue expectant management to 34+0, now four days away', feedback: 'HELLP ends expectant management.' },
          { text: 'Give dexamethasone for HELLP and continue the pregnancy', feedback: 'Steroids raise the platelet count without changing outcomes, across 11 trials.' },
          { text: 'Transfuse platelets then continue expectant management', feedback: 'Transfusion is for bleeding or for surgery at a very low count, not a way to prolong the pregnancy.' },
        ],
      },
      {
        prompt: 'She is for cesarean. Platelets are 82 x10\u2079/L and stable, no anticoagulant, normal coagulation studies. Anesthesia asks about neuraxial block.',
        choices: [
          { text: 'Neuraxial is acceptable above 70', correct: true, feedback: 'Right. 70 x10\u2079/L is the threshold quoted, when the count is stable and platelet function and coagulation are normal.' },
          { text: 'General anesthesia is required below 100 x10\u2079/L', feedback: 'That threshold is higher than the evidence supports and brings airway risk in a swollen preeclamptic patient.' },
          { text: 'Wait for a platelet transfusion to reach 100', feedback: 'Not needed at a stable count above 70.' },
          { text: 'Stop the magnesium before the block', feedback: 'Magnesium continues through delivery, because stopping it raises seizure risk.' },
        ],
      },
      {
        prompt: 'The newborn is 1900 g at 33+0 and is floppy with a weak suck. What do you tell the pediatric team?',
        data: [
          { label: 'Magnesium exposure', value: '4 g then 1 to 2 g/h for 19 h' },
          { label: 'Maternal platelets at birth', value: '82 x10\u2079/L', flag: 'low' },
        ],
        choices: [
          { text: 'Transient hypotonia and more unit admissions', correct: true, feedback: 'Correct. Magnesium-exposed newborns had hypotonia in 11.7% against 1.7% and a higher admission rate, while maternal severe preeclampsia did not independently lower the newborn platelet count.' },
          { text: 'Expect severe neonatal thrombocytopenia matching the mother', feedback: 'It does not transfer; being small for gestational age is the predictor.' },
          { text: 'Expect neonatal hypermagnesemia to need dialysis', feedback: 'It clears renally over a day or two with supportive care.' },
          { text: 'Expect nothing: magnesium does not cross the placenta', feedback: 'It crosses freely, which is the whole basis of neuroprotection.' },
        ],
      },
    ],
    takeaway: 'Two drugs, two jobs, two clocks. The magnesium load never changes for the kidney, only the infusion. HELLP ends expectant management, 70 x10\u2079/L opens the epidural, and the newborn arrives floppy rather than thrombocytopenic.',
    src: ['ht-pb222', 'ht-hellp09', 'ht-mgneo', 'ht-platelets'],
  },
  {
    id: 'case-severe-htn-2', topic: 'severe-htn',
    title: 'Low platelets that are not HELLP',
    setting: 'A 29-year-old at 27 weeks, admitted with fatigue, bruising and confusion. Pressure 148/92.',
    steps: [
      {
        prompt: 'Which pattern in the first labs would move you away from HELLP?',
        data: [
          { label: 'Platelets', value: '14 x10\u2079/L', flag: 'low' },
          { label: 'LDH', value: '2200 IU/L', flag: 'high' },
          { label: 'AST', value: '1.2 x upper limit' },
          { label: 'Creatinine', value: '1.0 mg/dL' },
          { label: 'Blood film', value: 'schistocytes' },
        ],
        choices: [
          { text: 'Platelets of 14', correct: true, feedback: 'Right. HELLP needs transaminases over twice normal, and counts this low are the signature of acquired thrombotic thrombocytopenic purpura: 45% present below 10.' },
          { text: 'The presence of schistocytes', feedback: 'Both diseases shear red cells; the film does not separate them.' },
          { text: 'An LDH of 2200 IU/L', feedback: 'High LDH fits either, and HELLP needs only 600 or more.' },
          { text: 'A pressure of 148/92', feedback: 'Hypertension occurs in both and does not settle it.' },
        ],
      },
      {
        prompt: 'What do you do while the ADAMTS13 assay is pending?',
        choices: [
          { text: 'Start plasma exchange and corticosteroids now', correct: true, feedback: 'Correct. Treatment is started on clinical grounds: waiting for the assay costs lives, and activity under 10% with an inhibitor confirms it afterwards.' },
          { text: 'Deliver by cesarean today', feedback: 'Delivery treats HELLP, not TTP, and a 27 week birth adds harm with no benefit here.' },
          { text: 'Transfuse platelets to 50 before any procedure', feedback: 'Platelet transfusion is avoided in TTP unless there is life-threatening bleeding.' },
          { text: 'Give magnesium and reassess in 24 hours', feedback: 'There is no seizure risk to cover here, and 24 hours is too long to wait.' },
        ],
      },
      {
        prompt: 'ADAMTS13 activity returns at 4% with an inhibitor. Her counts recover with exchange. She asks what this means for the pregnancy.',
        choices: [
          { text: 'Continue the pregnancy with haematology input', correct: true, feedback: 'Right. With the disease treated, the pregnancy is managed for its own indications, not ended because of the diagnosis.' },
          { text: 'Delivery is now required to cure the disease', feedback: 'That is HELLP thinking. Exchange is the treatment.' },
          { text: 'Magnesium should be started for seizure prophylaxis', feedback: 'She does not have preeclampsia with severe features.' },
          { text: 'She should be told the fetus is also affected', feedback: 'ADAMTS13 autoantibody disease is maternal; the fetus is not the target.' },
        ],
      },
      {
        prompt: 'A second patient on the same unit is 3 days after birth with platelets of 70 x10\u2079/L, creatinine rising from 0.9 to 2.6 mg/dL, normal transaminases and ADAMTS13 of 65%. What fits best?',
        data: [
          { label: 'Day after birth', value: '3' },
          { label: 'Creatinine', value: '2.6 mg/dL', flag: 'high' },
          { label: 'ADAMTS13', value: '65%' },
        ],
        choices: [
          { text: 'Complement-mediated thrombotic microangiopathy', correct: true, feedback: 'Yes. Normal ADAMTS13 excludes acquired TTP, and progressive kidney injury persisting past the first days postpartum is the pattern that prompts nephrology and complement blockade.' },
          { text: 'Resolving HELLP after delivery with a normal liver', feedback: 'HELLP recovers after delivery and does not drive a creatinine to 2.6 with a normal liver.' },
          { text: 'Acute fatty liver of pregnancy, presenting late', feedback: 'That comes with hypoglycaemia, high ammonia and coagulopathy, with abnormal liver tests.' },
          { text: 'Immune thrombocytopenia with incidental kidney injury', feedback: 'It does not injure the kidney.' },
        ],
      },
    ],
    takeaway: 'Platelets far below 100 with a near-normal liver mean TTP until ADAMTS13 says otherwise, and kidney injury that persists after birth means complement disease. Each has a treatment that delivery does not provide.',
    src: ['ht-tma21', 'ht-hellp09'],
  },
];

/* ───────────────── topic 3: prevention, chronic, postpartum ───────────────── */
const PREV: Topic = {
  id: 'pe-prevention',
  name: 'Prevention, chronic hypertension and after birth',
  short: 'Prevent',
  pillar: 'maternal',
  hue: 30,
  icon: 'Shield',
  oneLiner: 'Aspirin before 16 weeks, a target of 140/90 in chronic hypertension, and a pressure check on day 3 to 6 when everyone has gone home.',
  bigIdeas: [
    'Aspirin is cheap, safe and underused: one high-risk factor or two moderate ones is the whole rule.',
    'CHAP settled a 40-year argument. Treating mild chronic hypertension to below 140/90 improved outcomes without shrinking the fetus.',
    'Pressure peaks on days 3 to 6, after discharge. Postpartum hypertension is the leading cause of readmission after birth in the United States.',
    'Delivery is not a cure. Eclampsia, HELLP and pulmonary edema all occur after birth, and about 30% of HELLP first appears then.',
    'A hypertensive pregnancy is a cardiovascular risk factor for life: roughly double the cardiovascular disease and about five times the hypertension, diagnosed about a decade earlier.',
    'For the newborn, the exposures that matter are prematurity, growth restriction and magnesium, in that order.',
  ],
  tools: ['aspirin-check', 'chap-lab', 'postpartum-bp'],
  facts: [
    {
      title: 'Aspirin: who, how much, when',
      body: 'One or more high-risk factors, or two or more moderate ones:\n- High: preeclampsia in a previous pregnancy, twins or more, chronic hypertension, type 1 or 2 diabetes before pregnancy, kidney disease, lupus or antiphospholipid syndrome.\n- Moderate: first pregnancy, body mass index over 30, preeclampsia in a mother or sister, age 35 or older, Black race or lower income as markers of social risk, previous low birth weight or small-for-gestational-age infant or other adverse outcome, an interval over 10 years, in vitro conception.\nDose 81 mg daily in the US, started after 12 weeks and ideally before 16, continued until delivery (NICE: 75 to 150 mg from 12 weeks). One moderate factor alone may be considered rather than recommended.',
      src: ['ht-uspstf21', 'ht-pb222', 'ht-nice'],
      varies: true,
    },
    {
      title: 'What aspirin actually buys',
      body: 'Pooled across trials in at-risk populations: preeclampsia risk ratio 0.85 (0.75 to 0.95), preterm birth 0.80 (0.67 to 0.95), small for gestational age 0.82 (0.68 to 0.99), perinatal death 0.79 (0.66 to 0.96). Bleeding harms were not increased: abruption 1.15 (0.76 to 1.72), postpartum hemorrhage 1.03 (0.94 to 1.12).\nASPRE, which used 150 mg at night from 11 to 14 weeks in women selected by first-trimester screening, cut preterm preeclampsia from 4.3% to 1.6% (odds ratio 0.38, 0.20 to 0.74) with no effect on term preeclampsia. The gap between a 15% and a 62% reduction is dose, timing and who was selected.',
      src: ['ht-uspstf21', 'ht-aspre'],
    },
    {
      title: 'Stopping aspirin early',
      body: 'StopPRE randomised 936 high-risk patients with an sFlt-1/PlGF ratio of 38 or less at 24 to 28 weeks to stop or continue aspirin: preterm preeclampsia was 1.48% against 1.73%, meeting noninferiority. This is the first evidence that a normal angiogenic ratio in the late second trimester can be used to stop prophylaxis, and it is not yet US practice.',
      src: ['ht-stoppre'],
      updated: 'Updated 2023',
      varies: true,
    },
    {
      title: 'Calcium, and what does not work',
      body: 'Calcium supplementation reduces preeclampsia where dietary intake is low, and two 2024 trials of 11,000 nulliparous women each showed 500 mg daily to be noninferior to 1500 mg (preeclampsia 3.0% against 3.6% in India, 3.0% against 2.7% in Tanzania), so the lower dose is enough where supplementation is indicated. In a well-nourished US population it is not routine.\nNot effective: bed rest, salt restriction, vitamins C and E, fish oil, and treating non-severe hypertension to prevent preeclampsia in a patient who does not have chronic hypertension.',
      src: ['ht-calcium', 'ht-pb222'],
      varies: true,
    },
    {
      title: 'Chronic hypertension: the CHAP answer',
      body: 'CHAP randomised 2408 pregnant patients with mild chronic hypertension (under 160/100) to treatment targeting below 140/90 or to no treatment until 160/105. The composite of severe preeclampsia, indicated birth before 35 weeks, abruption or fetal or neonatal death fell from 37.0% to 30.2% (adjusted risk ratio 0.82, 0.74 to 0.92), which is about 15 treated to prevent one event. Birth weight below the 10th percentile, the safety outcome that had held practice back for decades, was 11.2% against 10.4% (1.04, 0.82 to 1.31). Any preeclampsia fell from 31.1% to 24.4% and preterm birth from 31.4% to 27.5%.\nFirst-line drugs in the trial were labetalol and extended-release nifedipine. US practice now starts or titrates treatment at 140/90.',
      src: ['ht-chap', 'ht-ahaacc25'],
      updated: 'Updated 2025',
    },
    {
      title: 'The drugs, and the ones to avoid',
      body: '- Labetalol: start 200 mg twice daily, up to 800 mg three times daily.\n- Nifedipine extended release: start 30 mg daily, up to 120 mg daily.\n- Methyldopa and hydrochlorothiazide (12.5 to 25 mg) are second line.\n- Avoid in pregnancy: angiotensin converting enzyme inhibitors, angiotensin receptor blockers and direct renin inhibitors (class III, harm), atenolol, nitroprusside and mineralocorticoid receptor antagonists.\n- After birth and while breastfeeding: labetalol, extended-release nifedipine, amlodipine and enalapril are all compatible; captopril and benazepril are the other preferred angiotensin converting enzyme inhibitors; atenolol is avoided.\nNICE orders them labetalol, then nifedipine, then methyldopa, and uses enalapril first after birth, with nifedipine or amlodipine for patients of Black African or Caribbean family origin.',
      src: ['ht-acc26', 'ht-ahaacc25', 'ht-nice'],
      varies: true,
    },
    {
      title: 'Chronic hypertension: the rest of the care',
      body: 'Hypertension before 20 weeks is chronic hypertension, and 20 to 50% of these pregnancies develop superimposed preeclampsia, with up to a 50% risk of fetal growth restriction. Baseline tests at booking: complete blood count, transaminases, creatinine, electrolytes and a spot urine protein/creatinine ratio, so that a later change can be interpreted. Add aspirin 81 mg, growth scans in the third trimester, and antenatal testing where medication, comorbidity, growth restriction or superimposed preeclampsia is present. Plan birth at 38+0 to 39+6 without medication and 37+0 to 39+6 on medication.',
      src: ['ht-pb203', 'ht-aafp24'],
    },
    {
      title: 'Timing at term: what WILL added',
      body: 'WILL randomised 403 patients with chronic or gestational hypertension at 36 to 37 weeks to planned birth at 38+0 to 38+3 or usual care. Birth came a median of 0.9 weeks earlier. Poor maternal outcome was 13% against 12% (adjusted risk ratio 1.16, 0.72 to 1.87) and neonatal unit admission for 4 hours or more was 7% in both groups, meeting the noninferiority margin; cesarean was 29% against 36%. The trial stopped early at 37% of its target, so it reassures rather than mandates: planned birth at 38 weeks is a reasonable option in treated, well patients.',
      src: ['ht-will'],
      updated: 'Updated 2024',
    },
    {
      title: 'The postpartum pressure curve',
      body: 'Pressure typically peaks on days 3 to 6, after most patients have gone home, driven by mobilisation of the extracellular fluid loaded during pregnancy and labor. ACOG asks for monitoring in the first 72 hours and again at 7 to 10 days; the usual treatment threshold is 150/100. Nonsteroidal drugs are preferred to opioids for pain, and a randomised trial found ibuprofen did not prolong severe-range pressure, although patients with chronic hypertension deserve closer watching on them.\nHome or remote monitoring raises the share of patients with a pressure recorded in the first 10 days from about half to over 90%, finds severe hypertension in 13 to 26%, and leads to medication changes in 42 to 65%. Postpartum hypertension is the leading cause of readmission after birth in the United States.',
      src: ['ht-ppcare', 'ht-pb222'],
    },
    {
      title: 'Two postpartum trials worth knowing',
      body: '- Furosemide: 20 mg a day for 5 days, started 6 to 24 hours after birth in 384 patients with a hypertensive disorder, cut persistent hypertension at 7 days from 14% to 6% (adjusted risk ratio 0.40, 0.20 to 0.81), with the clearest effect in non-severe disease.\n- POP-HT: 220 patients taught to self-monitor with physician-guided titration had a 24 hour diastolic pressure 5.8 mm Hg lower (95% CI 4.2 to 7.4) and systolic 6.5 mm Hg lower at 9 months than usual care. The postpartum weeks are a window in which pressure control seems to reset for years.',
      src: ['ht-furosemide', 'ht-pophht'],
      updated: 'Updated 2023',
    },
    {
      title: 'Recurrence, and what to say before the next pregnancy',
      body: 'From an individual patient data meta-analysis of 99,415 patients: any hypertensive disorder recurs in 20.7%, as preeclampsia in 13.8%, as gestational hypertension in 8.6% and as HELLP in 0.2%. Recurrence rises the earlier the index birth and is usually milder than the first episode. NICE quotes recurrence of about 1 in 3 when the index birth was at 28 to 34 weeks and about 1 in 4 at 34 to 37 weeks. The next pregnancy gets aspirin from 12 weeks and early, frequent pressure checks.',
      src: ['ht-recurrence', 'ht-nice'],
    },
    {
      title: 'The lifelong cardiovascular consequence',
      body: 'Preeclampsia roughly doubles later cardiovascular disease, graded by severity (relative risk about 2.0 for mild, 3.0 for moderate, 5.4 for severe), and recurrent or early-onset preeclampsia carries 4 to 8 times the risk. Any hypertensive disorder of pregnancy is followed by about double the cardiovascular disease rate and about five times the rate of hypertension, diagnosed roughly 10 years earlier. The American Heart Association treats adverse pregnancy outcomes as a reason for more vigorous risk-factor prevention from the postpartum visit onward, and lactation may lower later cardiometabolic risk. The practical step is a documented handover to primary care with the diagnosis named, not "pregnancy-induced hypertension, resolved".',
      src: ['ht-apo21', 'ht-aafp24', 'ht-pb222'],
    },
    {
      title: 'The newborn of a preeclamptic mother',
      body: 'What the pediatric team inherits, in order of importance: prematurity from indicated birth, growth restriction from the same placental disease, and magnesium. Term newborns exposed to magnesium had more unit admissions (14.7% against 5.4%, adjusted odds ratio 3.69, number needed to harm 11); in late preterm and term infants, hypotonia was 11.7% against 1.7%. Maternal preeclampsia with severe features did not independently lower the newborn platelet count (adjusted odds ratio 1.19, 0.68 to 2.08); being small for gestational age did (2.24, 1.13 to 4.30). Continuous maternal magnesium beyond 5 to 7 days is the exposure linked to fetal hypocalcemia, skeletal demineralisation and neonatal fracture, which is why tocolytic-length courses were abandoned and 24 hour courses were not.',
      src: ['ht-mgnicu', 'ht-mgneo', 'ht-platelets', 'ht-mglabel'],
    },
  ],
  traps: [
    'Starting aspirin at 20 weeks "to be safe" and expecting the ASPRE effect. Before 16 weeks is where the benefit sits.',
    'Withholding treatment for mild chronic hypertension to protect fetal growth. CHAP tested exactly that fear and found no growth penalty.',
    'Continuing an angiotensin converting enzyme inhibitor into pregnancy, or stopping one that is compatible with breastfeeding after birth.',
    'Discharging on day 2 with a normal pressure and no plan, then meeting the day-5 peak in the emergency department.',
    'Treating a postpartum pressure of 155/98 as normal because the patient feels well: 150/100 is the usual threshold.',
    'Calling it "pregnancy-induced hypertension, resolved" in the discharge letter, so nobody counts it as a lifelong cardiovascular risk factor.',
  ],
};

const Q_PREV: Question[] = [
  {
    id: 'pe-prevention-1', topic: 'pe-prevention',
    stem: 'A 34-year-old in her first pregnancy has a body mass index of 33 and conceived by in vitro fertilisation. She is 13 weeks. What do you advise about aspirin?',
    choices: [
      'No aspirin: she has no high-risk factor',
      'Aspirin 81 mg daily now, for three moderate factors',
      'Aspirin 150 mg daily only if first-trimester screening is abnormal',
      'Aspirin from 20 weeks',
      'Aspirin 325 mg daily now',
    ],
    answer: 1,
    why: 'Two or more moderate-risk factors is an indication, and she has three: first pregnancy, body mass index over 30, and in vitro conception; at 13 weeks she is inside the ideal window before 16 weeks. No high-risk factor is needed. The 150 mg dose belongs to ASPRE and European practice rather than US recommendations, starting at 20 weeks loses most of the benefit, and 325 mg is not the studied dose.',
    src: ['ht-uspstf21', 'ht-pb222'],
  },
  {
    id: 'pe-prevention-2', topic: 'pe-prevention',
    stem: 'A patient with chronic hypertension at 14 weeks has pressures around 146/92 on no medication. What does CHAP support?',
    choices: [
      'No treatment unless the pressure reaches 160/105',
      'Methyldopa, because it is the only drug with long-term child follow-up',
      'Treat to below 140/90 with labetalol or extended-release nifedipine',
      'Treat only if proteinuria develops',
      'Treat, but accept fetal growth restriction as the price',
    ],
    answer: 2,
    why: 'CHAP compared exactly these two strategies and found the primary composite fell from 37.0% to 30.2% with a target below 140/90, using labetalol or extended-release nifedipine, so the old 160/105 threshold has been abandoned. The safety outcome, birth weight below the 10th percentile, was 11.2% against 10.4%, so growth restriction is not the price. Methyldopa is now a second-line drug, and waiting for proteinuria wastes the benefit.',
    src: ['ht-chap'],
  },
  {
    id: 'pe-prevention-3', topic: 'pe-prevention',
    stem: 'A patient is discharged on day 2 after a term birth complicated by preeclampsia without severe features. Her pressure at discharge is 138/86. What is the most important part of the plan?',
    choices: [
      'A six-week postpartum visit',
      'Starting an angiotensin converting enzyme inhibitor prophylactically',
      'No further checks if she feels well',
      'A repeat 24 hour urine collection in two weeks',
      'Pressure checks at 72 hours and at 7 to 10 days',
    ],
    answer: 4,
    why: 'Pressure peaks on days 3 to 6 as the extracellular fluid is mobilised, which is after most patients go home, so the checks at 72 hours and 7 to 10 days are the plan that catches it; postpartum hypertension is the leading cause of readmission after birth in the United States. A six-week visit is far too late to catch the peak, urine protein does not guide postpartum care, and drugs are started for a measured pressure of 150/100 or more, not prophylactically.',
    src: ['ht-ppcare', 'ht-pb222'],
  },
  {
    id: 'pe-prevention-4', topic: 'pe-prevention',
    stem: 'A breastfeeding patient needs an antihypertensive 5 days after birth; her pressure is 156/102. Which choice is unsuitable?',
    choices: [
      'Labetalol',
      'Extended-release nifedipine',
      'Enalapril',
      'Atenolol',
      'Amlodipine',
    ],
    answer: 3,
    why: 'Atenolol is contraindicated in lactation and avoided in pregnancy, where it is associated with fetal bradycardia, hypoglycaemia and growth restriction. Labetalol, extended-release nifedipine, amlodipine and enalapril are all compatible with breastfeeding, and enalapril is NICE\u2019s first choice after birth, so each of the others is a reasonable option at this pressure, which is above the usual 150/100 treatment threshold.',
    src: ['ht-acc26', 'ht-nice'],
  },
  {
    id: 'pe-prevention-5', topic: 'pe-prevention',
    stem: 'A patient whose first pregnancy ended with preeclampsia and birth at 31 weeks asks about her chance of recurrence.',
    choices: [
      'Under 5%',
      'About 1 in 3',
      'About 70%',
      'No different from a first pregnancy',
      'Impossible to estimate from her history',
    ],
    answer: 1,
    why: 'Recurrence rises as the gestational age of the index birth falls, and NICE quotes about 1 in 3 when that birth was at 28 to 34 weeks, against about 20.7% for any hypertensive disorder overall in the individual patient data meta-analysis. Under 5% understates it badly, 70% overstates it, and her history clearly raises her risk above that of a first pregnancy. Recurrent disease is usually milder than the first episode, which is worth saying in the same breath.',
    src: ['ht-nice', 'ht-recurrence'],
  },
  {
    id: 'pe-prevention-6', topic: 'pe-prevention',
    stem: 'Which statement about the long-term consequences of a hypertensive pregnancy is correct?',
    choices: [
      'Cardiovascular disease about doubles; hypertension about five times',
      'Risk returns to baseline once the pressure normalises',
      'Only preeclampsia with severe features carries later risk',
      'The risk applies to the child, not the mother',
      'Statins should be started at the postpartum visit for all such patients',
    ],
    answer: 0,
    why: 'Any hypertensive disorder of pregnancy is followed by about double the rate of cardiovascular disease and roughly five times the rate of hypertension, diagnosed about a decade earlier, and in preeclampsia the risk is graded by severity, reaching 4 to 8 times with recurrent or early-onset disease. Normalised pressure does not reset that risk, gestational hypertension counts too, and the AHA position is vigorous risk-factor prevention and follow-up rather than a drug started for everyone at the postpartum visit.',
    src: ['ht-apo21', 'ht-aafp24', 'ht-pb222'],
  },
  {
    id: 'pe-prevention-7', topic: 'pe-prevention',
    stem: 'A term newborn whose mother received magnesium for 16 hours is floppy with a weak suck at 3 hours of age. Which statement fits the evidence?',
    choices: [
      'This is unrelated to magnesium, which does not cross the placenta',
      'Calcium gluconate should be given routinely to all exposed newborns',
      'Skeletal demineralisation should be expected from a 16 hour course',
      'The newborn needs a platelet count because maternal preeclampsia lowers newborn platelets',
      'Hypotonia and unit admission are commoner; care is supportive',
    ],
    answer: 4,
    why: 'Magnesium crosses the placenta freely, and exposed term newborns had unit admission in 14.7% against 5.4% and hypotonia in 11.7% against 1.7%, managed with supportive feeding and breathing while it clears renally. Skeletal demineralisation and fracture are linked to continuous maternal use beyond 5 to 7 days, not a 16 hour course; severe preeclampsia itself did not independently lower newborn platelets; and calcium is the antidote for maternal toxicity, not routine newborn care.',
    src: ['ht-mgnicu', 'ht-mgneo', 'ht-mglabel', 'ht-platelets'],
  },
];

const F_PREV: Flashcard[] = [
  { id: 'fc-pe-prevention-1', topic: 'pe-prevention', front: 'Aspirin rule in one line', back: 'One or more high-risk factors, or two or more moderate ones: 81 mg daily after 12 weeks, best before 16, until delivery.' },
  { id: 'fc-pe-prevention-2', topic: 'pe-prevention', front: 'High-risk factors for preeclampsia', back: 'Previous preeclampsia, multifetal gestation, chronic hypertension, pregestational diabetes, kidney disease, lupus or antiphospholipid syndrome.' },
  { id: 'fc-pe-prevention-3', topic: 'pe-prevention', front: 'What aspirin does to the numbers', back: 'Preeclampsia risk ratio 0.85, preterm birth 0.80, small for gestational age 0.82, perinatal death 0.79; no increase in abruption or postpartum hemorrhage. ASPRE, with 150 mg from 11 to 14 weeks in screened patients, cut preterm preeclampsia from 4.3% to 1.6%.' },
  { id: 'fc-pe-prevention-4', topic: 'pe-prevention', front: 'CHAP in one line', back: '2408 patients with mild chronic hypertension: treating to below 140/90 cut the primary composite from 37.0% to 30.2% (adjusted risk ratio 0.82) with no excess of birth weight below the 10th percentile.' },
  { id: 'fc-pe-prevention-5', topic: 'pe-prevention', front: 'First-line drugs in pregnancy and the ones to avoid', back: 'Labetalol 200 mg twice daily up to 800 mg three times daily, or extended-release nifedipine 30 to 120 mg daily. Avoid ACE inhibitors, angiotensin receptor blockers, renin inhibitors, atenolol, nitroprusside and mineralocorticoid receptor antagonists.' },
  { id: 'fc-pe-prevention-6', topic: 'pe-prevention', front: 'Delivery timing in chronic hypertension', back: '38+0 to 39+6 without medication, 37+0 to 39+6 on medication. WILL showed planned birth at 38+0 to 38+3 is a reasonable option in treated, well patients.' },
  { id: 'fc-pe-prevention-7', topic: 'pe-prevention', front: 'Postpartum pressure peak and monitoring', back: 'Peak on days 3 to 6; check in the first 72 hours and again at 7 to 10 days; treat at 150/100 or more.' },
  { id: 'fc-pe-prevention-8', topic: 'pe-prevention', front: 'Postpartum furosemide trial', back: '20 mg daily for 5 days in 384 patients cut persistent hypertension at day 7 from 14% to 6% (adjusted risk ratio 0.40), with the clearest effect in non-severe disease.' },
  { id: 'fc-pe-prevention-9', topic: 'pe-prevention', front: 'Recurrence after a hypertensive pregnancy', back: 'Any hypertensive disorder 20.7%, preeclampsia 13.8%, gestational hypertension 8.6%, HELLP 0.2%; about 1 in 3 when the index birth was at 28 to 34 weeks.' },
  { id: 'fc-pe-prevention-10', topic: 'pe-prevention', front: 'What the newborn inherits', back: 'Prematurity, growth restriction, and magnesium: unit admission 14.7% against 5.4%, hypotonia 11.7% against 1.7%. Newborn platelets track growth restriction, not maternal preeclampsia.' },
];

const C_PREV: CaseFile[] = [
  {
    id: 'case-pe-prevention-1', topic: 'pe-prevention',
    title: 'The visit that prevents the disease',
    setting: 'First prenatal visit at 9 weeks. A 38-year-old with chronic hypertension on lisinopril, body mass index 34, and preeclampsia with birth at 33 weeks in her last pregnancy.',
    steps: [
      {
        prompt: 'Her pressure today is 144/90 on lisinopril 20 mg. What do you change first?',
        data: [
          { label: 'Pressure', value: '144/90 mm Hg', flag: 'high' },
          { label: 'Current drug', value: 'lisinopril 20 mg daily' },
          { label: 'Gestation', value: '9 weeks' },
        ],
        choices: [
          { text: 'Stop lisinopril, start labetalol, target below 140/90', correct: true, feedback: 'Right on both counts: angiotensin converting enzyme inhibitors are class III harm in pregnancy, and CHAP sets the target at below 140/90 rather than waiting for severe range.' },
          { text: 'Continue lisinopril until the second trimester', feedback: 'The fetal injury is not limited to late pregnancy; swap it now.' },
          { text: 'Stop all antihypertensives since her pressure is only mildly raised', feedback: 'That is the pre-CHAP approach, and it led to more severe preeclampsia and more indicated preterm birth.' },
          { text: 'Add hydrochlorothiazide to the lisinopril', feedback: 'It leaves the contraindicated drug in place.' },
        ],
      },
      {
        prompt: 'What else does she need at this visit?',
        choices: [
          { text: 'Aspirin from 12 weeks and baseline labs', correct: true, feedback: 'Yes. She has three high-risk factors, and baseline labs make a later change interpretable when superimposed preeclampsia is suspected.' },
          { text: 'Aspirin 81 mg only if first-trimester screening is abnormal', feedback: 'US practice uses the clinical risk list, and she already qualifies several times over.' },
          { text: 'A 24 hour urine collection every trimester', feedback: 'A spot ratio at booking is the practical baseline.' },
          { text: 'Calcium 1500 mg daily', feedback: 'Supplementation helps where dietary intake is low, and 500 mg is as good as 1500 mg where it is used.' },
        ],
      },
      {
        prompt: 'At 29 weeks her pressure is 150/96 on labetalol, protein/creatinine has risen from 0.11 to 0.48 mg/mg, platelets and transaminases are normal and the fetus is at the 22nd percentile. What is the diagnosis and plan?',
        data: [
          { label: 'Protein/creatinine', value: '0.48 mg/mg, was 0.11', flag: 'high' },
          { label: 'Platelets', value: '198 x10\u2079/L' },
          { label: 'Fetal growth', value: '22nd percentile' },
        ],
        choices: [
          { text: 'Superimposed preeclampsia, no severe features', correct: true, feedback: 'Correct. New proteinuria on chronic hypertension is superimposed preeclampsia; with no severe feature, surveillance continues toward 37+0.' },
          { text: 'Superimposed preeclampsia with severe features: deliver now', feedback: 'No severe feature is present; the proteinuria itself is not one.' },
          { text: 'Worsening chronic hypertension only', feedback: 'The urine has changed, which is the definition of superimposed disease.' },
          { text: 'Fetal growth restriction alone', feedback: 'The 22nd percentile is not growth restriction, and it would not explain the proteinuria.' },
        ],
      },
      {
        prompt: 'She is delivered at 37+0 and discharged on day 2 at 142/88 on labetalol, breastfeeding. What goes in the plan?',
        choices: [
          { text: 'Pressure checks, a 150/100 threshold, a safe drug, a clear letter', correct: true, feedback: 'All four. The day 3 to 6 peak, the threshold, a compatible drug, and a handover that lets primary care act on roughly double the lifetime cardiovascular risk.' },
          { text: 'Stop all antihypertensives at discharge and review at six weeks', feedback: 'That abandons her exactly at the peak.' },
          { text: 'Switch to atenolol for once-daily dosing', feedback: 'Atenolol is contraindicated in lactation.' },
          { text: 'Advise against nonsteroidal analgesics in all patients after preeclampsia', feedback: 'They are preferred to opioids, and ibuprofen did not prolong severe-range pressure in a randomised trial.' },
        ],
      },
    ],
    takeaway: 'The high-value visit is the first one: swap the ACE inhibitor, treat to below 140/90, start aspirin before 16 weeks, take baseline labs, and write the discharge letter that keeps the cardiovascular risk visible for the next 30 years.',
    src: ['ht-chap', 'ht-uspstf21', 'ht-pb203', 'ht-apo21'],
  },
  {
    id: 'case-pe-prevention-2', topic: 'pe-prevention',
    title: 'Day five at home',
    setting: 'A phone call to the postpartum line. A 31-year-old, 5 days after a term birth with gestational hypertension, discharged on day 2 at 134/84 on no medication.',
    steps: [
      {
        prompt: 'She reports a home reading of 158/104 and a headache. What do you do?',
        data: [
          { label: 'Day after birth', value: '5' },
          { label: 'Home pressure', value: '158/104 mm Hg', flag: 'high' },
          { label: 'Symptoms', value: 'headache, no visual change' },
        ],
        choices: [
          { text: 'Have her come in now for assessment and treatment', correct: true, feedback: 'Right. A pressure this high with a headache after birth needs assessment: postpartum eclampsia, HELLP and pulmonary edema all occur in this window, and this is the leading cause of readmission after birth.' },
          { text: 'Reassure her that pressure always rises on day 5 and recheck in a week', feedback: 'The peak is expected, but 158/104 with a headache is not reassurance territory.' },
          { text: 'Start labetalol by telephone and review in two weeks', feedback: 'Treatment is right, but she needs to be seen and examined first at this pressure with symptoms.' },
          { text: 'Advise her to stop ibuprofen and recheck in 48 hours', feedback: 'Nonsteroidal drugs are preferred to opioids and did not prolong severe-range pressure in a randomised trial; this delay is the risk.' },
        ],
      },
      {
        prompt: 'In triage her pressure is 166/110, repeated at 164/108 after 15 minutes. Platelets 158 x10\u2079/L, creatinine 0.8 mg/dL, transaminases normal. What is given?',
        choices: [
          { text: 'An antihypertensive within the hour, plus magnesium', correct: true, feedback: 'Correct. The severe-range rules do not change after birth, and a refractory headache with severe-range pressure is the reason magnesium is given postpartum.' },
          { text: 'An acute antihypertensive only; magnesium is not used after delivery', feedback: 'Postpartum eclampsia is exactly why magnesium is used here.' },
          { text: 'Magnesium only', feedback: 'It is not an antihypertensive, and the stroke risk comes from the pressure.' },
          { text: 'Observation for 4 hours before treating', feedback: 'The severe-range window is 30 to 60 minutes.' },
        ],
      },
      {
        prompt: 'She settles on oral labetalol. What about discharge?',
        choices: [
          { text: 'Home with a cuff and a self-monitoring plan', correct: true, feedback: 'Yes. POP-HT showed self-monitoring with physician-guided titration left patients 5.8 mm Hg lower in 24 hour diastolic pressure at 9 months, and home monitoring raises the proportion with any recorded pressure from about half to over 90%.' },
          { text: 'Home with no cuff and a six-week visit', feedback: 'That is how the day-5 peak was missed in the first place.' },
          { text: 'Keep her in until the pressure is below 130/80', feedback: 'An unnecessary admission; the target after birth is not that low.' },
          { text: 'Home on no treatment once the pressure is under 150/100 in triage', feedback: 'She has needed treatment for severe-range pressure; it is not stopped on the day it works.' },
        ],
      },
      {
        prompt: 'At her 6 week visit the pressure is 128/80 off labetalol. What is the last thing to do?',
        choices: [
          { text: 'Hand the diagnosis over to primary care', correct: true, feedback: 'Right. About double the cardiovascular disease and five times the hypertension, diagnosed about 10 years earlier, and none of that happens if the letter says "resolved".' },
          { text: 'Reassure her that the risk ended with the pregnancy', feedback: 'A normal pressure does not reset the lifetime risk.' },
          { text: 'Start a statin', feedback: 'Not the AHA position; risk-factor prevention and follow-up are.' },
          { text: 'Recommend against future pregnancy', feedback: 'Recurrence is about 1 in 11 to 1 in 5 and usually milder; the advice is aspirin and early surveillance next time.' },
        ],
      },
    ],
    takeaway: 'The disease outlives the delivery. Day 3 to 6 is when the pressure peaks, 150/100 is the threshold, severe-range rules are unchanged after birth, and a cuff at home beats a six-week appointment.',
    src: ['ht-ppcare', 'ht-pophht', 'ht-pb222', 'ht-apo21'],
  },
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [BP, SEV, PREV],
  questions: [...Q_BP, ...Q_SEV, ...Q_PREV],
  flashcards: [...F_BP, ...F_SEV, ...F_PREV],
  cases: [...C_BP, ...C_SEV, ...C_PREV],
  notConfirmed: [
    'ACOG Practice Bulletin 222 is copyrighted and was not read on an ACOG page. Its criteria, severe features, doses, magnesium levels, surveillance intervals and stop-list were read in a PDF copy hosted by a state perinatal quality collaborative and are restated here in our own words; the open 2024 Am Fam Physician review agrees with every number used.',
    'The ISSHP 2021 numeric thresholds (platelets under 150, creatinine 90 micromol/L, transaminases over 40 IU/L) come from a 2026 review that tabulates them; only the ISSHP abstract itself could be read.',
    'The 2025 AHA/ACC high blood pressure guideline was not open. Its pregnancy recommendations and their classes are taken from the 2026 National Academies tabulation.',
    'The magnesium level curve in the magnesium tool is a labelled one-compartment model, anchored on the therapeutic and toxic levels in the package insert and the bulletin, not a published population pharmacokinetic model: the two papers giving those parameters could not be opened.',
    'The sFlt-1 and placental growth factor values that move with remodelling depth in the spiral artery tool are schematic, to show direction and scale. The ratio thresholds they are read against (38 and 40) and the trial performance figures are sourced.',
    'The pressure trace in the emergency drill and the postpartum curve are deterministic models of the described behaviour, not patient data. The thresholds, drug doses, time windows and the day 3 to 6 peak they illustrate are sourced.',
    'The Swansea criteria thresholds are taken from a secondary tabulation with US units, not from the 2002 paper itself.',
  ],
};
