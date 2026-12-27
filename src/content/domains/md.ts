import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in obgyn-work/verified-md.md. ACOG bulletins are closed:
   their rules are restated in our own words from open documents that report them. */
const SOURCES: Source[] = [
  { id: 'md-ada26', label: 'American Diabetes Association. 15. Management of diabetes in pregnancy: Standards of Care in Diabetes 2026. Diabetes Care 2026', year: 2026, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12690181' },
  { id: 'md-acog24', label: 'ACOG Clinical Practice Update: Screening for gestational and pregestational diabetes in pregnancy and postpartum. Obstet Gynecol 2024', year: 2024, url: 'https://opqic.org/acog-clinical-practice-update-screening-for-gestational-and-pregestational-diabetes-in-pregnancy-and-postpartum/', note: 'early-screening section only, on the Oklahoma Perinatal Quality Improvement Collaborative page' },
  { id: 'md-cgm26', label: 'ACOG Clinical Practice Update: Continuous glucose monitoring in pregnancy. Obstet Gynecol, December 2026', year: 2026, url: 'https://www.epocrates.com/online/article/acog-updates-glucose-monitoring-guidance-in-pregnancy-who-should-get-a-cgm', note: 'summary by epocrates' },
  { id: 'md-aafp23', label: 'Gestational diabetes mellitus: update on screening, diagnosis, and management. Am Fam Physician 2023;108:249-258', year: 2023, url: 'https://www.aafp.org/pubs/afp/issues/2023/0900/gestational-diabetes.html', note: 'open review restating ACOG Practice Bulletin 190' },
  { id: 'md-co831', label: 'ACOG and SMFM. Committee Opinion 831: Medically indicated late-preterm and early-term deliveries. Obstet Gynecol 2021', year: 2021, url: 'https://s3.amazonaws.com/cdn.smfm.org/attachments/929/8f65197f5c6fe9ae2033887de90df218.pdf' },
  { id: 'md-insulin', label: 'Review of insulin dosing for gestational and type 2 diabetes in pregnancy (trimester-based total daily dose and split)', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4865394' },
  { id: 'md-hapo', label: 'HAPO Study Cooperative Research Group. Hyperglycemia and adverse pregnancy outcomes. N Engl J Med 2008;358:1991-2002', year: 2008, url: 'https://doi.org/10.1056/NEJMoa0707943', note: 'abstract' },
  { id: 'md-hillier', label: 'Hillier TA and others. A pragmatic, randomized clinical trial of gestational diabetes screening. N Engl J Med 2021;384:895-904', year: 2021, url: 'https://doi.org/10.1056/NEJMoa2026028', note: 'abstract' },
  { id: 'md-gems', label: 'Crowther CA and others. Lower versus higher glycemic criteria for diagnosis of gestational diabetes (GEMS). N Engl J Med 2022;387:587-598', year: 2022, url: 'https://doi.org/10.1056/NEJMoa2204091', note: 'abstract' },
  { id: 'md-tobogm', label: 'Simmons D and others. Treatment of gestational diabetes mellitus diagnosed early in pregnancy (TOBOGM). N Engl J Med 2023;388:2132-2144', year: 2023, url: 'https://doi.org/10.1056/NEJMoa2214956', note: 'abstract' },
  { id: 'md-landon', label: 'Landon MB and others. A multicenter, randomized trial of treatment for mild gestational diabetes. N Engl J Med 2009;361:1339-1348', year: 2009, url: 'https://doi.org/10.1056/NEJMoa0902430', note: 'abstract' },
  { id: 'md-mig', label: 'Rowan JA and others. Metformin versus insulin for the treatment of gestational diabetes (MiG). N Engl J Med 2008;358:2003-2015', year: 2008, url: 'https://doi.org/10.1056/NEJMoa0707193', note: 'abstract' },
  { id: 'md-sugardip', label: 'Rademaker D and others. Oral glucose-lowering agents vs insulin for gestational diabetes (SUGAR-DIP). JAMA 2025;333:470-478', year: 2025, url: 'https://doi.org/10.1001/jama.2024.23410', note: 'abstract' },
  { id: 'md-senat', label: 'Senat MV and others. Effect of glyburide vs subcutaneous insulin on perinatal complications among women with gestational diabetes. JAMA 2018;319:1773-1780', year: 2018, url: 'https://doi.org/10.1001/jama.2018.4072', note: 'abstract' },
  { id: 'md-mity', label: 'Feig DS and others. Metformin in women with type 2 diabetes in pregnancy (MiTy). Lancet Diabetes Endocrinol 2020;8:834-844', year: 2020, url: 'https://doi.org/10.1016/S2213-8587(20)30310-7', note: 'abstract' },
  { id: 'md-conceptt', label: 'Feig DS and others. Continuous glucose monitoring in pregnant women with type 1 diabetes (CONCEPTT). Lancet 2017;390:2347-2359', year: 2017, url: 'https://doi.org/10.1016/S0140-6736(17)32400-5', note: 'abstract' },
  { id: 'md-circuit', label: 'Donovan LE and others. Closed-loop insulin delivery in type 1 diabetes in pregnancy (CIRCUIT). JAMA 2025;334:2176-2185', year: 2025, url: 'https://doi.org/10.1001/jama.2025.19578', note: 'abstract' },
  { id: 'md-ludv', label: 'Ludvigsson JF and others. Periconception glycaemic control in women with type 1 diabetes and risk of major birth defects: population based cohort study in Sweden. BMJ 2018;362:k2638', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6031927' },
  { id: 'md-dka', label: 'Diabetic ketoacidosis in pregnancy: Mayo Clinic cohort, triggers and fetal outcomes', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9681617' },
  { id: 'md-idm', label: 'Case Based Pediatrics (University of Hawaii). Chapter III.10: Infants of diabetic mothers', year: 2002, url: 'https://www.hawaii.edu/medicine/pediatrics/pedtext/s03c16.html', note: 'textbook chapter; older frequency ranges' },
  { id: 'md-idmglu', label: 'Cohort of 83 infants of diabetic mothers: neonatal hypoglycemia, timing and septal thickness', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7888149' },
  { id: 'md-nglu', label: 'Stanford Medicine Newborn Nursery. Neonatal hypoglycemia guideline (AAP-based thresholds)', year: 2026, url: 'https://med.stanford.edu/newborns/clinical-guidelines/hypoglycemia.html' },
  { id: 'md-smfm53', label: 'Society for Maternal-Fetal Medicine Consult Series 53: Intrahepatic cholestasis of pregnancy. Am J Obstet Gynecol 2021', year: 2021, url: 'https://publications.smfm.org/publications/374-society-for-maternal-fetal-medicine-consult-series-53/' },
  { id: 'md-bcmicp', label: 'Baylor College of Medicine perinatal guideline: Intrahepatic cholestasis of pregnancy', year: 2025, url: 'https://www.bcm.edu/sites/default/files/intrahepatic-cholestasis-of-pregnancy.pdf' },
  { id: 'md-ovadia', label: 'Ovadia C and others. Association of adverse perinatal outcomes of intrahepatic cholestasis of pregnancy with biochemical markers. Lancet 2019;393:899-909', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6396441' },
  { id: 'md-pitches', label: 'Chappell LC and others. Ursodeoxycholic acid versus placebo in women with intrahepatic cholestasis of pregnancy (PITCHES). Lancet 2019;394:849-860', year: 2019, url: 'https://doi.org/10.1016/S0140-6736(19)31270-X', note: 'abstract' },
  { id: 'md-rcog43', label: 'NHS Scotland guideline on intrahepatic cholestasis (2024), restating RCOG Green-top Guideline 43 (2022)', year: 2024, url: 'https://rightdecisions.scot.nhs.uk/media/0r0b5jpx/id1037-intrahepatic-cholestasis-24.pdf', note: 'secondary for the RCOG bands and birth timing' },
  { id: 'md-swansea', label: 'Swansea criteria for acute fatty liver of pregnancy, table in an open case review', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8279907/table/TAB3' },
  { id: 'md-swansea26', label: 'Metabolic and synthetic dysfunction in acute fatty liver of pregnancy: reappraising the Swansea criteria. Metabolites 2026;16:799', year: 2026, url: 'https://doi.org/10.3390/metabo16100799', note: 'abstract' },
  { id: 'md-aflp', label: 'Acute fatty liver of pregnancy: open review of presentation, HELLP comparison and outcomes', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10939648' },
  { id: 'md-rcog69', label: 'RCOG Green-top Guideline 69: The management of nausea and vomiting in pregnancy and hyperemesis gravidarum. BJOG 2024', year: 2024, url: 'https://pubmed.ncbi.nlm.nih.gov/38311315/', note: 'abstract with the graded recommendations' },
  { id: 'md-puqe', label: 'NHS Borders guideline: nausea and vomiting in pregnancy, PUQE-24 score and antiemetic ladder', year: 2024, url: 'https://www.rightdecisions.scot.nhs.uk/nhs-borders-clinical-guidelines/obstetrics-gynaecology/maternity/early-pregnancy/nausea-and-vomiting-in-pregnancy-and-hyperemesis-gravidarum/' },
  { id: 'md-hg', label: 'Diagnosis and treatment of hyperemesis gravidarum. CMAJ 2024;196:E477', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11019608/' },
  { id: 'md-cleft', label: 'MHRA Drug Safety Update: Ondansetron and oral clefts after use in the first 12 weeks of pregnancy', year: 2020, url: 'https://www.gov.uk/drug-safety-update/ondansetron-small-increased-risk-of-oral-clefts-following-use-in-the-first-12-weeks-of-pregnancy' },
  { id: 'md-derm', label: 'Pregnancy-specific dermatoses: open review of polymorphic eruption, pemphigoid gestationis, atopic eruption and cholestasis', year: 2015, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4644842' },
  { id: 'md-ih', label: 'Namazi N, Dadkhahfar S. Impetigo herpetiformis: review of pathogenesis, complication, and treatment. Dermatol Res Pract 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5904797' },
  { id: 'md-bcmvte', label: 'Baylor College of Medicine perinatal guideline: Venous thromboembolism in pregnancy and postpartum', year: 2025, url: 'https://www.bcm.edu/sites/default/files/venous-thromboembolism-in-pregnancy-and-postpartum.pdf', note: 'open hospital guideline restating ACOG Practice Bulletin 196' },
  { id: 'md-highlow', label: 'Bistervels IM and others. Intermediate-dose versus low-dose low-molecular-weight heparin in pregnant and post-partum women with a history of venous thromboembolism (Highlow). Lancet 2022;400:1777-1787', year: 2022, url: 'https://doi.org/10.1016/S0140-6736(22)02128-6', note: 'abstract' },
  { id: 'md-vte', label: 'Venous thromboembolism in pregnancy and postpartum: open review of epidemiology, imaging and radiation dose', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10042329/' },
  { id: 'md-years', label: 'van der Pol LM and others. Pregnancy-adapted YEARS algorithm for diagnosis of suspected pulmonary embolism (Artemis). N Engl J Med 2019;380:1139-1149', year: 2019, url: 'https://doi.org/10.1056/NEJMoa1813865', note: 'abstract' },
  { id: 'md-yearsalg', label: 'Open review describing the steps and D-dimer thresholds of the pregnancy-adapted YEARS algorithm', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7543164' },
  { id: 'md-rcog37', label: 'NHS Greater Glasgow and Clyde: Thromboprophylaxis during pregnancy and the puerperium, restating RCOG Green-top Guideline 37a', year: 2024, url: 'https://www.rightdecisions.scot.nhs.uk/maternity-gynaecology-guidelines/maternity/antenatal-general/thromboprophylaxis-during-pregnancy-and-the-puerperium-580/', note: 'secondary for the RCOG weight bands and score thresholds' },
  { id: 'md-esc25', label: 'European Society of Cardiology. 2025 Guidelines for cardiovascular disease and pregnancy: guidance for patients', year: 2025, url: 'https://dam-assets.escardio.org/download/6a7a809c122611f1a8a4324297eeeb8c', note: 'official patient version; the full guideline (Eur Heart J, ehaf193) was not opened' },
  { id: 'md-esc25k', label: 'ESC 2025 guidelines on heart disease in pregnancy: ten key takeaways', year: 2025, url: 'https://medicaldialogues.in/amp/cardiology-ctvs/guidelines/esc-releases-2025-guidelines-on-heart-disease-in-pregnancy-10-key-takeaways-154559', note: 'secondary summary' },
  { id: 'md-esc25r', label: 'Insights into the 2025 ESC guidelines for the management of cardiovascular disease and pregnancy. Rev Esp Cardiol 2025', year: 2025, url: 'https://www.revespcardiol.org/index.php/en-insights-into-the-2025-esc-guidelines-fo-articulo-S1885585725003202', note: 'editorial comment on the guideline' },
  { id: 'md-esc25l', label: '2025 ESC guideline condition list by mWHO 2.0 class (University of Cape Town copy)', year: 2025, url: 'https://health.uct.ac.za/sites/default/files/media/documents/health_uct_ac_za/1548/cvd.pdf', note: 'cardiomyopathy rows read; table layout partly lost' },
  { id: 'md-mwho', label: 'Modified WHO classes with maternal cardiac event rates, table in an open review', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8452224/table/t7' },
  { id: 'md-mwho2', label: 'Lesion and physiology against mWHO class, table in an open review of heart disease in pregnancy', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10941697/table/T2' },
  { id: 'md-carpreg', label: 'Silversides CK and others. Pregnancy outcomes in women with heart disease: the CARPREG II study. J Am Coll Cardiol 2018;71:2419-2430', year: 2018, url: 'https://doi.org/10.1016/j.jacc.2018.02.076', note: 'abstract; points from an open review table' },
  { id: 'md-valve', label: 'Valvular heart disease in pregnancy: open review with CARPREG II event rates and stenosis care', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10941694' },
  { id: 'md-hemo', label: 'Physiological changes in pregnancy. Cardiovasc J Afr 2016;27:89-94', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4928162' },
  { id: 'md-ppcm', label: 'Peripartum cardiomyopathy: open review of definition, course, treatment and natriuretic peptides', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11455798' },
  { id: 'md-bromo', label: 'Hilfiker-Kleiner D and others. Bromocriptine for the treatment of peripartum cardiomyopathy: a multicentre randomized study. Eur Heart J 2017;38:2671-2679', year: 2017, url: 'https://doi.org/10.1093/eurheartj/ehx355', note: 'abstract' },
  { id: 'md-ppcmnext', label: 'Maternal and fetal outcomes in subsequent pregnancies after peripartum cardiomyopathy: systematic review and meta-analysis', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12087507/' },
  { id: 'md-warf', label: 'Mechanical heart valves in pregnancy: single-center series of 72 pregnancies with review of warfarin embryopathy by dose', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7018124' },
  { id: 'md-ata26', label: 'Korevaar TIM and others. American Thyroid Association 2026 guidelines for thyroid disease in preconception, pregnancy, and postpartum. Thyroid 2026', year: 2026, url: 'https://escholarship.org/uc/item/0pw091c0', note: 'sections on testing, hypothyroidism and autoimmunity read; the hyperthyroidism section was beyond the readable part' },
  { id: 'md-ata26s', label: 'Summary of the ATA 2026 guidelines for thyroid disease in preconception, pregnancy, and postpartum (epocrates)', year: 2026, url: 'https://www.epocrates.com/online/article/new-guidance-reshapes-thyroid-care-before-during-and-after-pregnancy', note: 'secondary summary' },
  { id: 'md-graves', label: 'Endotext: Graves disease and the manifestations of thyrotoxicosis, pregnancy section', year: 2025, url: 'https://www.ncbi.nlm.nih.gov/books/NBK279107/' },
  { id: 'md-gravesrev', label: 'Graves hyperthyroidism in pregnancy: a clinical review. Clin Diabetes Endocrinol 2018;4:4', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5831855' },
  { id: 'md-lt4', label: 'Alexander EK and others. Timing and magnitude of increases in levothyroxine requirements during pregnancy. N Engl J Med 2004;351:241-249', year: 2004, url: 'https://doi.org/10.1056/NEJMoa040079', note: 'abstract' },
  { id: 'md-tablet', label: 'Dhillon-Smith RK and others. Levothyroxine in women with thyroid peroxidase antibodies before conception (TABLET). N Engl J Med 2019;380:1316-1325', year: 2019, url: 'https://doi.org/10.1056/NEJMoa1812537', note: 'abstract' },
  { id: 'md-aan24', label: 'Pack AM and others. Teratogenesis, perinatal, and neurodevelopmental outcomes after in utero exposure to antiseizure medication: AAN, AES, and SMFM practice guideline. Neurology 2024;102:e209279', year: 2024, url: 'https://assets.noviams.com/novi-file-uploads/smfm/Publications_and_Guidelines/Joint_Documents/Epilepsy_Final_to_Post.pdf' },
  { id: 'md-eurap', label: 'Tomson T and others. Comparative risk of major congenital malformations with eight different antiepileptic drugs: EURAP registry. Lancet Neurol 2018;17:530-538', year: 2018, url: 'https://doi.org/10.1016/S1474-4422(18)30107-8' },
  { id: 'md-moneadsz', label: 'Pennell PB and others. Changes in seizure frequency and antiepileptic therapy during pregnancy (MONEAD). N Engl J Med 2020;383:2547-2556', year: 2020, url: 'https://doi.org/10.1056/NEJMoa2008663', note: 'abstract' },
  { id: 'md-moneadlev', label: 'Pennell PB and others. Antiseizure medication concentrations during pregnancy: results from MONEAD. JAMA Neurol 2022;79:370-379', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8845026' },
  { id: 'md-asthma', label: 'Bravo-Solarte DC and others. Asthma in pregnancy. Allergy Asthma Proc 2023;44:24-34', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9809179/' },
  { id: 'md-msdasthma', label: 'MSD Manual Professional: Asthma in pregnancy', year: 2025, url: 'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/pregnancy-complicated-by-disease/asthma-in-pregnancy', note: 'secondary' },
  { id: 'md-plt207', label: 'ACOG Practice Bulletin 207: Thrombocytopenia in pregnancy. Obstet Gynecol 2019;133:e181-193', year: 2019, url: 'https://www.soap.org/assets/docs/Webinars/ACOG%20Thrombocytopenia%202019.pdf', note: 'read in the copy posted by the Society for Obstetric Anesthesia and Perinatology; restated in our words' },
  { id: 'md-bcmanemia', label: 'Baylor College of Medicine perinatal guideline: Anemia in pregnancy', year: 2025, url: 'https://www.bcm.edu/sites/default/files/anemia-in-pregnancy.pdf', note: 'open hospital guideline restating ACOG Practice Bulletin 233' },
  { id: 'md-ironrev', label: 'Iron deficiency anemia in pregnancy: open review of screening, oral and intravenous iron', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9669178/' },
  { id: 'md-rapidiron', label: 'Society for Maternal-Fetal Medicine: Large study finds IV iron treatment during pregnancy safe and effective for anemia (RAPIDIRON)', year: 2025, url: 'https://www.smfm.org/news/large-study-finds-iv-iron-treatment-during-pregnancy-safe-and-effective-for-anemia', note: 'meeting announcement without effect sizes' },
  { id: 'md-ganzoni', label: 'South Eastern Sydney Local Health District: Management of iron deficiency in maternity, gynaecology and neonatal care (cumulative iron dose formula)', year: 2020, url: 'https://www.seslhd.health.nsw.gov.au/sites/default/files/documents/irondefmatgynonc2020.pdf' },
  { id: 'md-smfm64', label: 'Society for Maternal-Fetal Medicine Consult Series 64: Systemic lupus erythematosus in pregnancy. Am J Obstet Gynecol 2023', year: 2023, url: 'https://publications.smfm.org/publications/462-society-for-maternal-fetal-medicine-consult-series-64/' },
  { id: 'md-ro', label: 'Akron Children\u2019s maternal-fetal medicine practice guideline: SSA and SSB antibodies, May 2024', year: 2024, url: 'https://www.akronchildrens.org/files/2015580/file/ssa_ssb_antibodies_cpg_akron_childrens_mfm_practice_guideline_may_2024.pdf', note: 'hospital guideline' },
  { id: 'md-patch', label: 'Izmirly P and others. Hydroxychloroquine to prevent recurrent congenital heart block in fetuses of anti-SSA/Ro-positive mothers (PATCH). J Am Coll Cardiol 2020;76:292-302', year: 2020, url: 'https://doi.org/10.1016/j.jacc.2020.05.045', note: 'abstract' },
  { id: 'md-eular', label: 'EULAR recommendations for the management of antiphospholipid syndrome in adults. Ann Rheum Dis 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11034817' },
];

/* ───────────── topic 1: diabetes ───────────── */
const GDM: Topic = {
  id: 'gdm',
  name: 'Diabetes in pregnancy',
  short: 'Diabetes',
  pillar: 'maternal',
  hue: 25,
  icon: 'Droplets',
  oneLiner: 'Glucose crosses the placenta, insulin does not: every rule from the A1c before conception to the heel stick after birth follows from that.',
  bigIdeas: [
    'Glucose crosses to the fetus freely; maternal insulin does not. The fetus answers with its own insulin, and that insulin drives the fat, the thick septum, the late surfactant and the low glucose after birth.',
    'High glucose in the first 10 weeks causes malformations. High glucose after 24 weeks causes growth and metabolic problems. Gestational diabetes belongs to the second group.',
    'Risk rises in a straight line with glucose. Every diagnostic cutoff is a chosen point on that line, which is why two valid tests can disagree about the same woman.',
    'Fasting glucose is a basal insulin problem. A high value after a meal is a problem of that meal and its rapid insulin. Change the dose that acts at the time of the abnormal number.',
    'Insulin is first line when diet fails. Metformin and glyburide cross the placenta and did not meet noninferiority in the newest large trials.',
    'Diagnosis does not end at delivery: a 75 g test at 4 to 12 weeks, then testing every 1 to 3 years for life.',
  ],
  tools: ['ogtt-lab', 'insulin-lab', 'idm-newborn'],
  facts: [
    {
      title: 'Terms',
      body: '- Gestational diabetes (GDM): diabetes first diagnosed in the second or third trimester that was not clearly present before.\n- A1GDM: controlled with diet and activity. A2GDM: needs medication. The "A1" is a class, not the A1C blood test.\n- Pregestational diabetes: type 1 or type 2 present before conception, including type 2 first found at an early visit.\n- OGTT: oral glucose tolerance test. One-step uses 75 g fasting; two-step uses a nonfasting 50 g screen, then 100 g fasting.\n- LGA: birth weight above the 90th percentile for gestation. Macrosomia: an absolute weight, usually above 4,000 g.\n- Time in range: percent of continuous glucose monitor (CGM) readings between 63 and 140 mg/dL (3.5 to 7.8 mmol/L).',
      src: ['md-ada26', 'md-aafp23'],
    },
    {
      title: 'Why pregnancy resists insulin',
      body: 'Placental lactogen, placental growth hormone, progesterone, cortisol and inflammatory signals from the placenta and fat reduce the insulin response of muscle and fat from mid pregnancy on. It keeps glucose in the blood longer after a meal, for the fetus. A pancreas that cannot raise its output enough shows GDM. In type 1 diabetes the same change appears as a dose: total insulin rises about 5% a week to week 36, roughly doubling, and falls within hours of placental delivery to about 34% below the prepregnancy dose. A large unexplained fall late in pregnancy can mean a failing placenta.',
      src: ['md-ada26'],
    },
    {
      title: 'Screening at 24 to 28 weeks: two valid routes',
      body: '- One-step, 75 g fasting: GDM if any ONE value reaches fasting 92, 1 h 180 or 2 h 153 mg/dL (5.1, 10.0, 8.5 mmol/L).\n- Two-step, 50 g nonfasting: go on if the 1 h value reaches the local cutoff, 130, 135 or 140 mg/dL. Then 100 g fasting: GDM if TWO values reach the thresholds.\n- Carpenter-Coustan: 95, 180, 155, 140 mg/dL at 0, 1, 2 and 3 h. NDDG: 105, 190, 165, 145.\n- A 50 g value of 200 mg/dL or more is treated as GDM by many services without the 100 g test.\nACOG favors two-step, the ADA accepts either.',
      src: ['md-aafp23', 'md-ada26'],
      varies: true,
    },
    {
      title: 'One abnormal value on the 100 g test',
      body: 'It does not meet the two-step definition of GDM and it is not called "impaired glucose tolerance", a term for nonpregnant adults. It is not nothing either: risk is continuous, so the woman sits between normal and GDM. Practice differs: some services treat after one value, others give diet advice, check a week of glucose or repeat the test about 4 weeks later. Say what your service does and write it in the chart.',
      src: ['md-aafp23', 'md-hapo'],
      varies: true,
    },
    {
      title: 'Where the cutoffs come from, and what trials say',
      body: '- HAPO (23,316 women, blinded 75 g test): each 1 SD of fasting, 1 h or 2 h glucose raised the odds of birth weight above the 90th percentile by 1.38, 1.46 and 1.38. No threshold appeared.\n- Hillier 2021 (23,792 women, one-step against two-step): GDM 16.5% against 8.5%, yet LGA 8.9% against 9.2% (relative risk 0.95, 97.5% CI 0.87 to 1.05) and no difference in cesarean or hypertension.\n- GEMS 2022 (4,061 women, lower against higher 75 g cutoffs): GDM 15.3% against 6.1%, LGA 8.8% against 8.9%. Women who fell between the two sets did benefit from treatment.\n- Landon 2009 (958 women with mild GDM): treatment cut LGA from 14.5% to 7.1% and shoulder dystocia from 4.0% to 1.5%.',
      src: ['md-hapo', 'md-hillier', 'md-gems', 'md-landon'],
    },
    {
      title: 'Before 24 weeks: look for diabetes, not for GDM',
      body: 'At the first visit, test women with risk factors for pregestational diabetes with ordinary criteria (A1C 6.5% or higher, fasting glucose 126 mg/dL or higher). ACOG in 2024 stopped short of routine GDM screening before 24 weeks because benefit is inconsistent. The trial behind the debate is TOBOGM: 802 women with risk factors and GDM found at a mean of 15.6 weeks. Immediate treatment lowered a neonatal composite from 30.5% to 24.9% (adjusted difference 5.6 points, 95% CI 1.2 to 10.1) with no change in hypertension. A woman with a normal early test still needs the 24 to 28 week test.',
      src: ['md-acog24', 'md-tobogm', 'md-ada26'],
      varies: true,
      updated: 'Updated 2024',
    },
    {
      title: 'Targets, diet and monitoring',
      body: '- Targets: fasting below 95, 1 h below 140, or 2 h below 120 mg/dL (5.3, 7.8, 6.7 mmol/L). On insulin keep a floor: fasting 70 to 95, 1 h 110 to 140, 2 h 100 to 120.\n- Check fasting and after each meal: four values a day.\n- Diet: at least 175 g of carbohydrate a day, spread over three meals and snacks, mostly high fiber. Below that ketosis rises.\n- Start medication when a fifth or more of a week of values are high. A repeated high fasting value rarely yields to diet.\n- A1C goal in pregestational diabetes: below 6% if reached without hypoglycemia, otherwise below 7%. A1C reads low in pregnancy because red cells turn over faster, so it never replaces the log.',
      src: ['md-ada26', 'md-aafp23'],
    },
    {
      title: 'Insulin: how much and where',
      body: '- Starting total: 0.7 units/kg/day in the first trimester, 0.8 in the second, 0.9 to 1.0 in the third, on current weight.\n- A classic split: two thirds in the morning (one third rapid, two thirds NPH), one third in the evening (half rapid with dinner, half NPH at bedtime).\n- If only the fasting value is high, bedtime basal alone is enough. If only one meal is high, give rapid insulin with that meal.\n- Change one dose at a time by about 10% (2 to 4 units) every 2 to 3 days.\n- Betamethasone for lung maturity raises glucose for days: plan for more insulin and check often.',
      src: ['md-insulin', 'md-aafp23', 'md-dka'],
    },
    {
      title: 'Metformin and glyburide: second choice, with reasons',
      body: 'Both cross the placenta. The ADA says neither should be first line; offer metformin when a woman cannot or will not use insulin, and tell her that long-term child data are limited.\n- MiG 2008: composite 32.0% with metformin, 32.2% with insulin, but 46.3% on metformin needed insulin too.\n- SUGAR-DIP 2025 (820 women, metformin then glyburide): LGA 23.9% against 19.9% with insulin (difference 4.0 points, 95% CI -1.7 to 9.8). The upper limit crossed the 8-point margin, so noninferiority was not shown; maternal hypoglycemia doubled, 20.9% against 10.9%.\n- Senat 2018: glyburide also failed noninferiority, 27.6% against 23.4%.\n- MiTy 2020 in type 2 diabetes: metformin added to insulin left the neonatal composite at 40% in both arms, with less insulin and less weight gain.',
      src: ['md-ada26', 'md-mig', 'md-sugardip', 'md-senat', 'md-mity'],
      updated: 'Updated 2025',
    },
    {
      title: 'CGM and closed loop',
      body: 'Offer CGM to every pregnant woman with type 1 diabetes: goals are above 70% of time at 63 to 140 mg/dL, below 4% under 63, below 1% under 54 and below 25% above 140. In CONCEPTT (type 1) CGM halved LGA (odds ratio 0.51, 95% CI 0.28 to 0.90) and neonatal hypoglycemia (0.45, 0.22 to 0.89). In CIRCUIT 2025 a closed-loop system raised time in range from 50.3% to 65.4%. ACOG in December 2026 recommends routine CGM in type 1 only; for type 2 and GDM it is an individual choice because trials are mixed.',
      src: ['md-ada26', 'md-conceptt', 'md-circuit', 'md-cgm26'],
      updated: 'Updated December 2026',
    },
    {
      title: 'Surveillance, delivery date and birth',
      body: '- A1GDM: no extra antenatal testing is needed for glucose alone. Deliver 39+0 to 40+6.\n- A2GDM in control: test once or twice a week from 32 weeks. Deliver 39+0 to 39+6.\n- Poorly controlled GDM: individual timing.\n- Pregestational in control: 39+0 to 39+6. With vascular disease, poor control or prior stillbirth: 36+0 to 38+6.\n- Discuss cesarean when estimated weight is 4,500 g or more. Ultrasound finds only about 56% of macrosomia, so it is a conversation, not a rule.\n- In labor aim for 70 to 110 mg/dL. After the placenta is out, stop GDM insulin; in type 1 cut the dose at once.',
      src: ['md-co831', 'md-aafp23', 'md-ada26'],
    },
    {
      title: 'Pregestational diabetes: the preconception visit and DKA',
      body: '- Aim for A1C below 6.5% before conception. Major heart defects in Sweden: 1.5% without diabetes, 3.3% at A1C below 6.5, 4.9% at 6.5 to 7.7, 10.1% at 9.1 or more.\n- Stop ACE inhibitors, statins without a strong reason, and GLP-1 drugs (semaglutide at least 2 months before).\n- Eye exam before pregnancy or in the first trimester, then as findings demand to 1 year postpartum. Check urine protein, creatinine and TSH.\n- Aspirin from 12 to 16 weeks: ADA 100 to 150 mg; in the US 81 mg is the usual tablet.\n- DKA comes faster and at lower glucose: 21% of episodes in one series had glucose under 250 mg/dL, and 17% of the pregnancies were lost. Vomiting plus type 1 diabetes means ketones now. Treat the mother; the fetal tracing usually recovers with the acidosis.',
      src: ['md-ada26', 'md-ludv', 'md-dka'],
      varies: true,
    },
    {
      title: 'The infant of a diabetic mother, and the mother afterwards',
      body: '- Hypoglycemia: 25 to 50% (15 to 25% after GDM), most in the first 3 hours, usually without signs. Feed within the first hour, then screen. Act below 25 to 35 mg/dL in the first 4 hours and below 45 from 4 to 24 hours.\n- Low calcium in about half within 3 days, low magnesium in a third, hematocrit above 65% in 20 to 40%, septal thickening in 30% (gone by 6 to 12 months), late surfactant, small left colon in 5%.\n- Malformations (heart, neural tube, caudal regression) come from pregestational diabetes.\n- Mother: 75 g test at 4 to 12 weeks (or before discharge), then every 1 to 3 years. Only about 35% complete it, so book it before she goes home.',
      src: ['md-idm', 'md-idmglu', 'md-nglu', 'md-ada26', 'md-aafp23'],
    },
  ],
  traps: [
    'Reading the 100 g test with 75 g thresholds. One value diagnoses on the 75 g test; the 100 g test needs two.',
    'Raising the breakfast insulin for a high fasting value. Fasting glucose answers to bedtime basal insulin.',
    'Offering metformin or glyburide as equal to insulin. Both cross the placenta and both missed noninferiority in recent trials.',
    'Waiting for a glucose of 250 mg/dL before thinking of ketoacidosis in a vomiting woman with type 1 diabetes.',
    'Continuing the third-trimester insulin dose after the placenta is delivered.',
    'Sending every diet-controlled patient for weekly nonstress tests and delivery at 37 to 38 weeks. Diet-controlled GDM can wait to 40+6.',
  ],
};

const Q_GDM: Question[] = [
  { id: 'gdm-1', topic: 'gdm', stem: 'At 26 weeks a 31-year-old has a 100 g glucose tolerance test after a 50 g value of 148 mg/dL. Results: fasting 93, 1 h 188, 2 h 149, 3 h 121 mg/dL. Which statement is right under Carpenter-Coustan criteria?', choices: ['She has GDM because the 1 h value is high', 'She has GDM because the fasting value is above 92', 'One value is abnormal, so GDM is not diagnosed', 'She has overt type 2 diabetes'], answer: 2, why: 'Carpenter-Coustan thresholds are 95, 180, 155 and 140 mg/dL and two must be reached; only the 1 h value is. The fasting cutoff of 92 and the one-value rule belong to the 75 g one-step test, which is the classic mix-up. Overt diabetes needs a fasting value of 126 mg/dL or more.', src: ['md-aafp23'] },
  { id: 'gdm-2', topic: 'gdm', stem: 'A woman with GDM at 30 weeks has one week of values on diet: fasting 102 to 110 mg/dL every day, all 1 h values 118 to 134 mg/dL. What is the best next step?', choices: ['Bedtime basal insulin', 'Rapid insulin before each meal', 'Glyburide with dinner', 'Cut carbohydrate to 100 g a day'], answer: 0, why: 'Only the fasting values exceed the target of 95 mg/dL, and fasting glucose depends on basal insulin overnight. Mealtime rapid insulin treats a problem she does not have and risks hypoglycemia. Glyburide crosses the placenta and failed noninferiority, and carbohydrate below 175 g a day promotes ketosis.', src: ['md-ada26', 'md-insulin', 'md-senat'] },
  { id: 'gdm-3', topic: 'gdm', stem: 'A trial randomized 23,792 women to one-step or two-step screening. What did one-step screening change?', choices: ['It halved large-for-gestational-age births', 'It lowered primary cesarean delivery and shoulder dystocia', 'It lowered preeclampsia', 'It doubled GDM diagnoses without better outcomes'], answer: 3, why: 'GDM was found in 16.5% against 8.5%, but LGA was 8.9% against 9.2% and cesarean and hypertensive disorders did not differ. The other choices describe benefits seen when mild GDM was treated against no treatment (Landon 2009), a different question from which test to use.', src: ['md-hillier', 'md-landon'] },
  { id: 'gdm-4', topic: 'gdm', stem: 'A 34-year-old with GDM on insulin has values in range, normal growth and weekly reactive nonstress tests. When should she deliver?', choices: ['37+0 to 37+6', '39+0 to 39+6', '40+0 to 40+6', 'At spontaneous labor, up to 42+0'], answer: 1, why: 'GDM controlled on medication has a window of 39+0 to 39+6. Delivery at 37 weeks adds neonatal respiratory and glucose problems without a reason, and waiting to 40+6 is the window for diet-controlled GDM only.', src: ['md-co831'] },
  { id: 'gdm-5', topic: 'gdm', stem: 'A 24-year-old with type 1 diabetes at 29 weeks has vomited since last night. Glucose 196 mg/dL, bicarbonate 12 mEq/L, anion gap 20, large ketones. The fetal tracing shows minimal variability with late decelerations. What comes first?', choices: ['Emergency cesarean delivery for the fetal tracing', 'Hold insulin because glucose is under 200', 'Fluids, IV insulin with dextrose, potassium', 'Ondansetron and discharge if she drinks'], answer: 2, why: 'This is ketoacidosis at a glucose that would mislead outside pregnancy; about one in five episodes run below 250 mg/dL. The tracing reflects maternal acidosis and usually improves as she does, so operating on an acidotic mother adds danger. Insulin is needed to stop ketone production, with dextrose to allow it.', src: ['md-dka'] },
  { id: 'gdm-6', topic: 'gdm', stem: 'A 4,150 g boy is born at 38 weeks to a mother with poorly controlled type 2 diabetes. He is asymptomatic. Which plan fits his risk?', choices: ['Feed within an hour and check glucose from the first hours', 'Check glucose only if he is jittery', 'One glucose at 24 hours', 'Start IV dextrose at birth regardless of the first glucose value'], answer: 0, why: 'Fetal insulin stays high after the cord is clamped, so glucose falls within the first 3 hours, and most affected infants show no signs. Waiting for jitteriness or for 24 hours misses the nadir. IV dextrose is for symptomatic or persistent low values, not for every infant.', src: ['md-idmglu', 'md-nglu'] },
  { id: 'gdm-7', topic: 'gdm', stem: 'A woman planning pregnancy has type 1 diabetes and an A1C of 9.4%. Her partner asks how much this matters for the baby\u2019s heart. Which answer matches Swedish population data?', choices: ['Risk is the same as without diabetes once she takes folate', 'About 3 in 100, twice the background', 'About 1 in 2', 'About 10 in 100, against 1.5 in 100 without diabetes'], answer: 3, why: 'At A1C of 9.1% or more, major cardiac defects occurred in 10.1% (adjusted risk ratio 6.23). About 3 in 100 is the figure for A1C below 6.5%, which shows both that better control helps and that risk does not return to 1.5%. Folate does not remove the glucose effect.', src: ['md-ludv'] },
];

const F_GDM: Flashcard[] = [
  { id: 'fc-gdm-1', topic: 'gdm', front: '75 g one-step thresholds and how many must be abnormal', back: 'Fasting 92, 1 h 180, 2 h 153 mg/dL. One is enough.' },
  { id: 'fc-gdm-2', topic: 'gdm', front: 'Carpenter-Coustan 100 g thresholds and how many must be abnormal', back: '95, 180, 155, 140 mg/dL at 0, 1, 2, 3 h. Two.' },
  { id: 'fc-gdm-3', topic: 'gdm', front: 'Glucose targets in GDM', back: 'Fasting below 95, 1 h below 140, 2 h below 120 mg/dL.' },
  { id: 'fc-gdm-4', topic: 'gdm', front: 'A1GDM against A2GDM: delivery windows', back: 'A1 (diet): 39+0 to 40+6. A2 (medication, controlled): 39+0 to 39+6.' },
  { id: 'fc-gdm-5', topic: 'gdm', front: 'Starting insulin total by trimester', back: '0.7, 0.8, then 0.9 to 1.0 units/kg/day.' },
  { id: 'fc-gdm-6', topic: 'gdm', front: 'CGM goal in type 1 diabetes in pregnancy', back: 'More than 70% of time at 63 to 140 mg/dL, less than 4% below 63.' },
  { id: 'fc-gdm-7', topic: 'gdm', front: 'Why the infant of a diabetic mother becomes hypoglycemic', back: 'Maternal glucose stops at cord clamping while high fetal insulin continues. Lowest in the first 3 hours.' },
  { id: 'fc-gdm-8', topic: 'gdm', front: 'Postpartum test after GDM', back: '75 g 2 h test at 4 to 12 weeks (or before discharge), then every 1 to 3 years for life.' },
  { id: 'fc-gdm-9', topic: 'gdm', front: 'What happens to insulin need after the placenta delivers', back: 'It falls at once, to about a third below the prepregnancy dose in type 1. Stop it in GDM.' },
  { id: 'fc-gdm-10', topic: 'gdm', front: 'Delivery in pregestational diabetes with vascular disease or poor control', back: '36+0 to 38+6. If well controlled, 39+0 to 39+6.' },
];

const C_GDM: CaseFile[] = [
  {
    id: 'case-gdm-1', topic: 'gdm', title: 'From the 50 g drink to the heel stick', setting: 'Clinic in Palm Beach County, 27+2 weeks, second pregnancy, 82 kg',
    steps: [
      { prompt: 'Rosa, 33, had a 50 g screen of 156 mg/dL. Her fasting 100 g test is back. How do you read it (Carpenter-Coustan)?', data: [{ label: 'Fasting', value: '98 mg/dL', flag: 'high' }, { label: '1 h', value: '191 mg/dL', flag: 'high' }, { label: '2 h', value: '150 mg/dL' }, { label: '3 h', value: '118 mg/dL' }], choices: [
        { text: 'GDM: two values reach the threshold', correct: true, feedback: 'Fasting 95 and 1 h 180 are both reached. Two of four make the diagnosis.' },
        { text: 'Borderline: repeat in 4 weeks', feedback: 'Repeating is an option after ONE abnormal value. She has two, and four weeks is lost treatment time.' },
        { text: 'Type 2 diabetes diagnosed in pregnancy', feedback: 'That needs a fasting value of 126 mg/dL or an A1C of 6.5% or more.' },
      ] },
      { prompt: 'She starts diet with 180 g carbohydrate a day and checks four times daily. Ten days later you see this pattern.', data: [{ label: 'Fasting', value: '101 to 108 mg/dL', flag: 'high' }, { label: '1 h after breakfast', value: '128 to 138 mg/dL' }, { label: '1 h after lunch', value: '119 to 133 mg/dL' }, { label: '1 h after dinner', value: '125 to 136 mg/dL' }], choices: [
        { text: 'Cut dinner carbohydrate to near zero and wait two more weeks', feedback: 'Fasting values this constant rarely respond to diet, and low carbohydrate brings ketosis.' },
        { text: 'Rapid insulin before breakfast', feedback: 'Breakfast values are in target. The insulin would act at the wrong time.' },
        { text: 'Bedtime basal insulin', correct: true, feedback: 'The only abnormal number is the fasting one, set overnight by liver glucose output and basal insulin.' },
        { text: 'Glyburide at bedtime', feedback: 'It crosses the placenta and did not meet noninferiority against insulin.' },
      ] },
      { prompt: 'At 36 weeks she is in control on bedtime insulin. Estimated fetal weight is at the 78th percentile. She asks about induction next week.', choices: [
        { text: 'Induce at 37+0 because she takes insulin every night', feedback: 'Early term birth raises respiratory and glucose problems. Controlled A2GDM has no indication before 39 weeks.' },
        { text: 'Continue weekly testing, deliver 39+0 to 39+6', correct: true, feedback: 'That is the window for GDM controlled on medication.' },
        { text: 'Cesarean at 39 weeks for size', feedback: 'The conversation about cesarean starts at an estimated 4,500 g.' },
      ] },
      { prompt: 'She delivers vaginally at 39+3: a girl, 3,890 g, vigorous. At 2 hours of age, after one feed, this result arrives.', data: [{ label: 'Infant glucose, 2 h', value: '31 mg/dL', flag: 'low' }, { label: 'Signs', value: 'none' }], choices: [
        { text: 'Normal transition, no action', feedback: 'Below 35 mg/dL in the first 4 hours in an at-risk infant needs action even without signs.' },
        { text: 'Dextrose gel, feed again, recheck in 1 hour', correct: true, feedback: 'She is well, so gel and feeding come first; IV dextrose follows for signs or persistent low values.' },
        { text: 'NICU, nothing by mouth and an umbilical line at once', feedback: 'IV dextrose is for symptomatic infants or values that stay low.' },
      ] },
      { prompt: 'Rosa goes home tomorrow. What do you arrange?', choices: [
        { text: 'Continue half her insulin for 6 weeks and stop glucose checks', feedback: 'GDM insulin stops when the placenta is out.' },
        { text: 'A1C at 2 weeks postpartum', feedback: 'A1C soon after birth reflects pregnancy, blood loss and fast red cell turnover.' },
        { text: '75 g test at 4 to 12 weeks, then every 1 to 3 years', correct: true, feedback: 'Only about 35% of women complete it. Book the date before discharge.' },
      ] },
    ],
    takeaway: 'Read the right thresholds, treat the time of day that is abnormal, wait for 39 weeks when control is good, and hand the risk on to the newborn team and the primary care clinic.',
    src: ['md-aafp23', 'md-ada26', 'md-co831', 'md-nglu', 'md-insulin'],
  },
  {
    id: 'case-gdm-2', topic: 'gdm', title: 'Type 1 diabetes from planning to 30 weeks', setting: 'Preconception clinic, then labor unit',
    steps: [
      { prompt: 'Maya, 27, has had type 1 diabetes for 15 years and wants to conceive. What do you change first?', data: [{ label: 'A1C', value: '8.6%', flag: 'high' }, { label: 'Medication', value: 'Insulin pump, lisinopril, copper IUD' }, { label: 'Last eye exam', value: '3 years ago' }], choices: [
        { text: 'Remove the IUD today so the clock starts', feedback: 'Conceiving at 8.6% carries a clearly higher rate of heart defects. Contraception buys the time to lower it.' },
        { text: 'Keep the IUD until A1C is below 6.5%, replace lisinopril, book the eye exam', correct: true, feedback: 'Glucose, fetotoxic drugs and retina are the three things that cannot wait for a positive test.' },
        { text: 'Add metformin and stop the pump', feedback: 'Type 1 diabetes needs insulin; the pump is an asset.' },
      ] },
      { prompt: 'She conceives with an A1C of 6.4%. At 12 weeks, what do you add?', choices: [
        { text: 'Low-dose aspirin and CGM', correct: true, feedback: 'Pregestational diabetes is a high-risk factor for preeclampsia, and CGM halved LGA in type 1 diabetes.' },
        { text: 'Weekly fetal echocardiography', feedback: 'One fetal echocardiogram at 18 to 22 weeks is the usual plan.' },
        { text: 'A 50 g glucose screen at 26 weeks', feedback: 'She already has diabetes. Screening adds nothing.' },
      ] },
      { prompt: 'At 30+1 she comes in with vomiting for 14 hours. Her pump site leaked.', data: [{ label: 'Glucose', value: '214 mg/dL', flag: 'high' }, { label: 'Bicarbonate', value: '11 mEq/L', flag: 'low' }, { label: 'Beta-hydroxybutyrate', value: '4.8 mmol/L', flag: 'high' }, { label: 'Potassium', value: '4.1 mEq/L' }], choices: [
        { text: 'Gastroenteritis: antiemetic, oral fluids, home with a ketone meter', feedback: 'Ketones and bicarbonate make the diagnosis. Glucose of 214 does not exclude it.' },
        { text: 'IV fluids, insulin infusion, potassium, add dextrose early', correct: true, feedback: 'Insulin stops ketone production. Dextrose lets you keep it running when glucose is only modestly high.' },
        { text: 'Bolus insulin through the same pump site', feedback: 'The site failed. That is why she is here.' },
      ] },
      { prompt: 'While fluids run, the tracing shows minimal variability and shallow late decelerations.', choices: [
        { text: 'Crash cesarean', feedback: 'Surgery during uncorrected acidosis endangers her, and the tracing usually improves with treatment.' },
        { text: 'Stop monitoring, it cannot be interpreted', feedback: 'Keep watching: failure to improve after correction changes the plan.' },
        { text: 'Lateral position, oxygen if hypoxic, correct the acidosis, reassess', correct: true, feedback: 'The fetus mirrors her acid-base state. Correct it first.' },
        { text: 'Give betamethasone immediately in case she has to be delivered tonight', feedback: 'Steroids worsen ketoacidosis. Give them only if delivery is truly expected, with more insulin.' },
      ] },
    ],
    takeaway: 'In type 1 diabetes the best fetal treatment happens before conception, and vomiting is ketoacidosis until ketones say otherwise.',
    src: ['md-ludv', 'md-ada26', 'md-conceptt', 'md-dka'],
  },
];

/* ───────────── topic 2: cholestasis, liver, vomiting, skin ───────────── */
const ICP: Topic = {
  id: 'icp-liver-skin',
  name: 'Cholestasis, liver and skin of pregnancy',
  short: 'Liver, skin',
  pillar: 'maternal',
  hue: 45,
  icon: 'Sun',
  oneLiner: 'Itch, vomiting, a rash or a raised transaminase: gestation, one blood test and one look at the umbilicus sort nearly all of them.',
  bigIdeas: [
    'In cholestasis the danger is to the fetus and it is concentrated at bile acids of 100 \u00b5mol/L or more. Below that, stillbirth is close to background.',
    'Itch without a rash gets bile acids. Itch with a rash gets a careful look at the umbilicus, the striae and the blisters.',
    'Ursodeoxycholic acid is for the mother\u2019s itch. The large placebo trial showed no benefit for the baby.',
    'Cholestasis itches, HELLP hemolyzes and drops platelets, acute fatty liver loses glucose, clotting and kidneys. Test what the liver makes, not only what it leaks.',
    'Thiamine goes in before glucose in any woman who has vomited for weeks.',
    'Only two dermatoses of pregnancy threaten the fetus: pemphigoid gestationis and pustular psoriasis of pregnancy (impetigo herpetiformis).',
  ],
  tools: ['icp-planner', 'liver-sorter', 'puqe', 'rash-finder'],
  facts: [
    {
      title: 'Terms',
      body: '- Intrahepatic cholestasis of pregnancy (ICP): itch without a primary rash plus raised total serum bile acids, usually after 28 weeks, clearing after birth.\n- Total bile acids (TBA): measured in \u00b5mol/L. The peak value, not the first, sets the risk.\n- Acute fatty liver of pregnancy (AFLP): microvesicular fat in liver cells with loss of liver function, near term.\n- Swansea criteria: 14 features; 6 or more support AFLP when nothing else explains them.\n- Hyperemesis gravidarum: nausea and vomiting starting before 16 weeks, at least one of them severe, that prevents normal eating and drinking and limits daily life.\n- PUQE-24: a 3 to 15 point score of nausea, vomiting and retching over 24 hours.\n- Pemphigoid gestationis: autoimmune blistering disease of pregnancy, unrelated to herpes virus.',
      src: ['md-smfm53', 'md-swansea26', 'md-hg', 'md-puqe', 'md-derm'],
    },
    {
      title: 'ICP: making the diagnosis',
      body: 'Itch starts on palms and soles, is worse at night, and leaves only scratch marks. Send total bile acids and transaminases together. US: above the laboratory upper limit, or above 10 \u00b5mol/L, confirms it. UK: 19 \u00b5mol/L or more on a nonfasting sample. Eating raises bile acids, so the fasting state must match the reference range; do not make her fast to find a lower number, since the risk data come mostly from nonfasting samples. If itch comes first and the test is normal, repeat it in 1 to 2 weeks. Jaundice is uncommon: look for stones or hepatitis when bilirubin is high.',
      src: ['md-smfm53', 'md-bcmicp', 'md-rcog43', 'md-ovadia'],
      varies: true,
    },
    {
      title: 'Bile acids and stillbirth: the numbers that set the plan',
      body: 'Individual data from singleton pregnancies (Ovadia 2019), by peak bile acids:\n- Below 40 \u00b5mol/L: 0.13% (3 of 2,310)\n- 40 to 99: 0.28% (4 of 1,412), hazard ratio 2.35 (95% CI 0.52 to 10.50), not significant\n- 100 or more: 3.44% (18 of 524), hazard ratio 30.5 (8.8 to 105)\nNational background was 0.3 to 0.4%. Before 35 weeks the rate stayed under 1% in every band. Bile acids are thought to disturb fetal heart rhythm and constrict placental vessels, which explains sudden death after a normal nonstress test. Transaminases did not predict stillbirth.',
      src: ['md-ovadia'],
    },
    {
      title: 'ICP: when to deliver',
      body: '- SMFM: 100 \u00b5mol/L or more, offer delivery at 36+0. Below 100, any time from 36+0 to 39+0; most aim for 37 to 39 weeks when below 40.\n- Consider earlier than 36 weeks at 100 or more with unbearable itch, a prior ICP stillbirth or failing liver tests.\n- No raised bile acids: do not deliver preterm for itch alone.\n- UK (RCOG): 19 to 39, by 40 weeks. 40 to 99, at 38 to 39 weeks. 100 or more, at 35 to 36 weeks.\nThe old "mild 37 to 38, moderate 36 to 37" scheme is not in either guideline.',
      src: ['md-smfm53', 'md-co831', 'md-rcog43'],
      varies: true,
    },
    {
      title: 'ICP: treatment, testing and next time',
      body: '- Ursodeoxycholic acid 10 to 15 mg/kg/day in 2 or 3 doses, up to 21 mg/kg/day, is first line for itch. In PITCHES (605 women, placebo controlled) the perinatal composite was 23% against 27% (adjusted risk ratio 0.85, 95% CI 0.62 to 1.15): no proven fetal benefit.\n- Repeat bile acids when symptoms worsen or when the result would move the delivery date. Routine weekly testing is not advised in the US; the UK repeats weekly near the decision point.\n- Start fetal testing at a gestation when you would act on it. It does not predict these deaths.\n- Vitamin K only if the prothrombin time is long.\n- Itch gone and tests normal by 4 to 6 weeks, or refer. Recurrence is up to 90%.',
      src: ['md-smfm53', 'md-bcmicp', 'md-pitches', 'md-rcog43'],
      varies: true,
    },
    {
      title: 'Acute fatty liver: recognize it by lost function',
      body: 'One in 4,000 to 20,000 pregnancies, median 35 to 37 weeks. A few days of nausea, vomiting, malaise and thirst, then jaundice. Look for low glucose, long prothrombin time, low fibrinogen, raised creatinine (early in nearly all) and high white count, with transaminases often only a few hundred. The cause is failed fat oxidation in the placenta and fetus, often long-chain 3-hydroxyacyl-CoA dehydrogenase (LCHAD) deficiency.\n- Deliver after stabilization, whatever the gestation. Vaginal birth is acceptable if labor is quick.\n- Dextrose infusion with hourly glucose, correct clotting, ICU.\n- Fetal or newborn mortality runs 20 to 25%. Every newborn is tested for LCHAD deficiency and must not fast.',
      src: ['md-aflp'],
    },
    {
      title: 'Swansea criteria: 14 items, 6 needed',
      body: '- Symptoms: vomiting, abdominal pain, thirst or polyuria, encephalopathy.\n- Blood: bilirubin above 14 \u00b5mol/L (0.8 mg/dL), glucose below 4 mmol/L (72 mg/dL), urate above 340 \u00b5mol/L (5.7 mg/dL), white cells above 11, AST or ALT above 42, ammonia above 47 \u00b5mol/L, creatinine above 150 \u00b5mol/L (1.7 mg/dL), PT above 14 s or aPTT above 34 s.\n- Other: ascites or bright liver on ultrasound, microvesicular fat on biopsy.\nSevere HELLP can reach 6 as well, and early AFLP can fall short, so a count of 4 with low glucose still means act.',
      src: ['md-swansea', 'md-swansea26'],
    },
    {
      title: 'HELLP, viral hepatitis, gallstones',
      body: '- HELLP: hemolysis, platelets below 100, transaminases at least twice normal, mostly with hypertension; clotting stays normal until late. Taught in full under severe hypertension (topic severe-htn).\n- Viral hepatitis: any gestation, transaminases often above 500 to 1,000 U/L, exposure or travel. Send hepatitis A, B, C and E serology and think of herpes simplex when there is fever and no jaundice.\n- Gallstones: right upper quadrant pain after meals with a direct bilirubin rise; ultrasound settles it, and cholecystectomy is safe in any trimester when needed.\nHyperemesis can raise transaminases to a few hundred, always before 20 weeks.',
      src: ['md-aflp', 'md-hg'],
    },
    {
      title: 'Hyperemesis: assess it',
      body: 'Vomiting that starts after 16 weeks is something else until shown otherwise.\n- Score it: PUQE-24 up to 6 mild, 7 to 12 moderate, 13 to 15 severe.\n- Weigh her and compare with the booking weight; look for ketoacidosis if she has diabetes.\n- Send sodium, potassium, magnesium, creatinine; add liver tests and ultrasound (twins, molar pregnancy).\n- Ketonuria does not measure dehydration or severity and no longer decides treatment.\n- TSH is often low from hCG. Test only with signs of thyroid disease; do not give antithyroid drugs for it.',
      src: ['md-hg', 'md-rcog69', 'md-puqe', 'md-ata26s'],
      updated: 'Updated 2024',
    },
    {
      title: 'Hyperemesis: the drug ladder',
      body: '- Step 1: doxylamine 10 mg with pyridoxine 10 mg, up to every 6 h (US delayed-release tablets start with two at bedtime), or an antihistamine or phenothiazine.\n- Step 2: metoclopramide 10 mg every 8 h (IV over at least 3 minutes), or ondansetron 4 mg every 8 h with a laxative.\n- Step 3: combine classes. Last: hydrocortisone 100 mg IV twice daily, then prednisolone 40 to 50 mg tapered.\nOndansetron in the first trimester: oral clefts 14 against 11 per 10,000, about 3 extra. Correct potassium and magnesium first; it prolongs the QT interval. The 2024 RCOG guideline says not to withhold it when first-line drugs fail.',
      src: ['md-hg', 'md-rcog69', 'md-puqe', 'md-cleft'],
      varies: true,
      updated: 'Updated 2024',
    },
    {
      title: 'Fluids, thiamine and Wernicke encephalopathy',
      body: '- Use 0.9% saline with potassium chloride, guided by daily electrolytes. Correct sodium slowly.\n- Give thiamine 100 mg IV (or 100 mg by mouth three times daily) BEFORE any dextrose or parenteral feeding. Glucose burns the last of the thiamine.\n- Wernicke encephalopathy: confusion, eye movement signs, ataxia. The full triad is present in only 60%. In 177 published pregnancy cases half the fetuses and 5% of the mothers died, and none had received thiamine.\n- Suspected Wernicke needs treatment doses (commonly 500 mg IV three times daily), not the preventive dose.\n- Admitted women need clot prophylaxis unless there is a reason against it.',
      src: ['md-hg', 'md-rcog69'],
    },
    {
      title: 'The four rashes',
      body: '- Atopic eruption (5 to 20% of pregnancies): eczema of face, neck and flexures, starts in the first or second trimester. Harmless to the fetus.\n- Polymorphic eruption (PEP, once PUPPP; 1 in 160): last weeks of a first or twin pregnancy, urticarial papules starting IN the striae and SPARING the umbilicus. Harmless, rarely recurs.\n- Pemphigoid gestationis (about 1 in 60,000): starts AROUND the umbilicus, then tense blisters. Linear C3 on immunofluorescence of skin beside a lesion. Preterm birth and small babies; about 10% of newborns blister briefly. Recurs, often earlier.\n- Impetigo herpetiformis (pustular psoriasis of pregnancy): sterile pustules at the edge of red flexural plaques, fever, low calcium. Growth restriction and stillbirth.',
      src: ['md-derm', 'md-ih'],
    },
    {
      title: 'Treating the skin',
      body: '- Atopic and polymorphic eruption: emollients, moderate to potent topical steroid, a sedating antihistamine at night.\n- Pemphigoid: potent topical steroid if limited, otherwise prednisolone about 0.5 mg/kg/day, tapered; expect a flare at delivery. Serial growth scans. Warn the newborn team.\n- Pustular psoriasis: admit, correct calcium, systemic steroid, cyclosporine if that fails, fetal monitoring, delivery when disease or fetus demands it.\n- Any itch late in pregnancy without a clear rash still gets bile acids.',
      src: ['md-derm', 'md-ih'],
    },
  ],
  traps: [
    'Calling 40 to 99 \u00b5mol/L "increased stillbirth risk". The data show 0.28%, not different from the lower band or the background.',
    'Promising that ursodeoxycholic acid protects the baby. PITCHES showed no significant difference.',
    'Delivering for itch at 35 or 36 weeks without a raised bile acid result.',
    'Reassurance from a transaminase of 250 U/L in a vomiting woman at 36 weeks. In fatty liver the glucose, clotting and creatinine tell the story.',
    'Hanging dextrose for hyperemesis before giving thiamine.',
    'Biopsying or treating as herpes a periumbilical blistering rash. Pemphigoid gestationis is autoimmune; ask for direct immunofluorescence.',
  ],
};

const Q_ICP: Question[] = [
  { id: 'icp-liver-skin-1', topic: 'icp-liver-skin', stem: 'At 34+2 weeks a woman with intense itch of palms and soles has total bile acids of 118 \u00b5mol/L, ALT 160 U/L and normal bilirubin. When should delivery be offered under SMFM guidance?', choices: ['At once, by cesarean', 'At 39+0', 'At 37+0 to 38+0', 'At 36+0'], answer: 3, why: 'Bile acids of 100 \u00b5mol/L or more carry a stillbirth rate of 3.44%, and SMFM offers delivery at 36+0. The window to 39+0 belongs to values below 100. Immediate delivery at 34 weeks is not routine, because the rate before 35 weeks stays under 1%.', src: ['md-smfm53', 'md-ovadia'] },
  { id: 'icp-liver-skin-2', topic: 'icp-liver-skin', stem: 'What did the PITCHES trial of ursodeoxycholic acid against placebo show for the baby?', choices: ['No significant fall in the perinatal composite', 'Fewer stillbirths', 'More preterm births', 'Benefit only above 40 \u00b5mol/L'], answer: 0, why: 'The composite of perinatal death, preterm birth and neonatal unit stay was 23% against 27%, adjusted risk ratio 0.85 with a 95% CI of 0.62 to 1.15. The trial was not large enough to show a fall in stillbirth, and it found no harm. The drug stays first line for the mother\u2019s itch.', src: ['md-pitches', 'md-smfm53'] },
  { id: 'icp-liver-skin-3', topic: 'icp-liver-skin', stem: 'A primigravida at 36 weeks has 3 days of vomiting, thirst and malaise. BP 132/84. AST 280 U/L, bilirubin 5.1 mg/dL, glucose 54 mg/dL, creatinine 1.9 mg/dL, INR 2.1, platelets 118, white cells 17. What is the diagnosis?', choices: ['HELLP syndrome', 'Acute fatty liver of pregnancy', 'Intrahepatic cholestasis of pregnancy', 'Hyperemesis gravidarum'], answer: 1, why: 'Low glucose, a long INR and early kidney injury show a liver that has stopped working, and she meets well over six Swansea items. HELLP is the close rival, but hypoglycemia and an INR of 2.1 are unusual in it. Cholestasis itches and keeps liver function; hyperemesis does not begin at 36 weeks.', src: ['md-aflp', 'md-swansea'] },
  { id: 'icp-liver-skin-4', topic: 'icp-liver-skin', stem: 'Her baby (acute fatty liver, delivered at 36 weeks) looks well. What must the newborn team arrange?', choices: ['Hepatitis B immune globulin', 'Phototherapy from birth to prevent kernicterus', 'Testing for LCHAD deficiency and no fasting', 'Ursodeoxycholic acid'], answer: 2, why: 'Fatty liver is linked to fetal long-chain 3-hydroxyacyl-CoA dehydrogenase deficiency. An affected infant can present with hypoglycemia, cardiomyopathy or sudden collapse during a fast, so every such newborn is tested and fed regularly. The other options treat conditions this history does not suggest.', src: ['md-aflp'] },
  { id: 'icp-liver-skin-5', topic: 'icp-liver-skin', stem: 'A woman at 11 weeks has vomited for 5 weeks and lost 8 kg. She is confused and has nystagmus. What do you give first?', choices: ['IV thiamine', 'Dextrose 5% in saline', 'Ondansetron 8 mg', 'Hydrocortisone 100 mg'], answer: 0, why: 'Confusion with eye signs after weeks of vomiting is Wernicke encephalopathy; the full triad is present in only 60%. Dextrose before thiamine can precipitate or worsen it. Antiemetics and steroids treat the vomiting, not the brain injury in progress.', src: ['md-hg', 'md-rcog69'] },
  { id: 'icp-liver-skin-6', topic: 'icp-liver-skin', stem: 'At 29 weeks an itchy urticarial rash began around the umbilicus and now has tense blisters on abdomen and arms. Which test confirms the diagnosis?', choices: ['Viral PCR of blister fluid for herpes simplex and zoster', 'Total bile acids', 'Direct immunofluorescence of skin beside a lesion', 'Skin scraping with KOH'], answer: 2, why: 'Umbilical onset and tense blisters mean pemphigoid gestationis, and linear C3 at the basement membrane is found in nearly all cases. "Herpes gestationis" is an old name; no virus is involved. Bile acids explain itch without a primary rash.', src: ['md-derm'] },
  { id: 'icp-liver-skin-7', topic: 'icp-liver-skin', stem: 'A first-time mother of twins at 37 weeks has itchy papules within her abdominal striae; the umbilicus is clear and there are no blisters. Bile acids are normal. What do you tell her?', choices: ['Deliver now because of the raised risk of stillbirth', 'It is harmless to the babies; topical steroid helps', 'She will need steroids by mouth until birth', 'It will return earlier in the next pregnancy'], answer: 1, why: 'Striae involved and umbilicus spared is polymorphic eruption of pregnancy, which carries no fetal risk and rarely recurs. Fetal risk and earlier recurrence belong to pemphigoid gestationis. Normal bile acids remove the reason to deliver.', src: ['md-derm'] },
];

const F_ICP: Flashcard[] = [
  { id: 'fc-icp-liver-skin-1', topic: 'icp-liver-skin', front: 'ICP: definition', back: 'Itch without a primary rash plus raised total bile acids (US above 10 \u00b5mol/L or lab limit; UK 19 or more, nonfasting).' },
  { id: 'fc-icp-liver-skin-2', topic: 'icp-liver-skin', front: 'Stillbirth by peak bile acids: below 40, 40 to 99, 100 or more', back: '0.13%, 0.28%, 3.44%.' },
  { id: 'fc-icp-liver-skin-3', topic: 'icp-liver-skin', front: 'SMFM delivery timing in ICP', back: '100 \u00b5mol/L or more: 36+0. Below 100: 36+0 to 39+0.' },
  { id: 'fc-icp-liver-skin-4', topic: 'icp-liver-skin', front: 'Ursodeoxycholic acid dose, and what it does', back: '10 to 15 mg/kg/day (maximum 21). Helps itch a little; no proven fetal benefit.' },
  { id: 'fc-icp-liver-skin-5', topic: 'icp-liver-skin', front: 'Three results that separate AFLP from HELLP', back: 'Low glucose, long PT/low fibrinogen, early raised creatinine.' },
  { id: 'fc-icp-liver-skin-6', topic: 'icp-liver-skin', front: 'Swansea criteria: how many of how many', back: '6 or more of 14, with no other explanation.' },
  { id: 'fc-icp-liver-skin-7', topic: 'icp-liver-skin', front: 'PUQE-24 bands', back: 'Up to 6 mild, 7 to 12 moderate, 13 to 15 severe.' },
  { id: 'fc-icp-liver-skin-8', topic: 'icp-liver-skin', front: 'Before dextrose in hyperemesis', back: 'Thiamine 100 mg IV.' },
  { id: 'fc-icp-liver-skin-9', topic: 'icp-liver-skin', front: 'Umbilicus in polymorphic eruption against pemphigoid', back: 'Spared in polymorphic eruption (starts in striae). Involved first in pemphigoid gestationis.' },
  { id: 'fc-icp-liver-skin-10', topic: 'icp-liver-skin', front: 'Which pregnancy rashes harm the fetus', back: 'Pemphigoid gestationis (preterm, small, 10% transient blisters) and impetigo herpetiformis (growth restriction, stillbirth).' },
];

const C_ICP: CaseFile[] = [
  {
    id: 'case-icp-liver-skin-1', topic: 'icp-liver-skin', title: 'The itch that keeps her awake', setting: 'Triage, 33+5 weeks',
    steps: [
      { prompt: 'Daniela, 29, has itched for a week, worst on her palms at night. You see scratch marks, no papules. What do you send?', choices: [
        { text: 'Total bile acids with transaminases', correct: true, feedback: 'Both are recommended. Bile acids make the diagnosis and set the risk.' },
        { text: 'Skin biopsy', feedback: 'There is no primary lesion to sample.' },
        { text: 'Nothing; give loratadine and see her in 4 weeks', feedback: 'Itch of palms and soles in the third trimester is cholestasis until tested.' },
      ] },
      { prompt: 'Results return the next day.', data: [{ label: 'Total bile acids', value: '46 \u00b5mol/L', flag: 'high' }, { label: 'ALT', value: '92 U/L', flag: 'high' }, { label: 'Bilirubin', value: '0.6 mg/dL' }, { label: 'INR', value: '1.0' }], choices: [
        { text: 'Tell her the stillbirth risk is about 3 in 100 and admit her', feedback: 'That is the figure at 100 \u00b5mol/L or more.' },
        { text: 'Ursodeoxycholic acid for itch; risk is near background now', correct: true, feedback: 'At 40 to 99 the rate was 0.28%. The peak value can still climb, so the plan stays open.' },
        { text: 'Deliver at 34 weeks', feedback: 'No guideline supports that at 46 \u00b5mol/L.' },
      ] },
      { prompt: 'At 35+4 the itch is much worse despite treatment. What now?', choices: [
        { text: 'Repeat bile acids', correct: true, feedback: 'Worsening symptoms are the reason to repeat, and the result could move the delivery date.' },
        { text: 'Double the antihistamine', feedback: 'It sedates but does not change bile acids or risk.' },
        { text: 'Daily nonstress tests until 39 weeks', feedback: 'Death in ICP is sudden and follows normal tests. Testing cannot replace the bile acid level.' },
      ] },
      { prompt: 'The repeat arrives at 35+6.', data: [{ label: 'Total bile acids', value: '134 \u00b5mol/L', flag: 'high' }, { label: 'ALT', value: '210 U/L', flag: 'high' }], choices: [
        { text: 'Continue to 38 weeks because she was below 100 at the first test', feedback: 'The peak counts, whatever came earlier.' },
        { text: 'Offer delivery at 36+0, vaginal route if possible', correct: true, feedback: 'She has passed 100 \u00b5mol/L. ICP is not a reason for cesarean. Discuss late preterm steroids under your local rule.' },
        { text: 'Cholestyramine for a week, then test again', feedback: 'It delays the step that prevents stillbirth and binds vitamin K.' },
      ] },
      { prompt: 'She has a healthy boy, 2,700 g. What do you tell her about the future?', choices: [
        { text: 'It will not return', feedback: 'Recurrence is common, up to 90% in some series.' },
        { text: 'Avoid all hormonal contraception for life', feedback: 'Too strong. Estrogen pills can bring the itch back; progestin-only and intrauterine methods are open.' },
        { text: 'Itch should stop within days; test the liver if it lasts past 4 to 6 weeks, and tell the next team early', correct: true, feedback: 'Persistent abnormal tests mean another liver disease. Next time, test at the first itch.' },
      ] },
    ],
    takeaway: 'Treat the itch, follow the peak bile acid level, and let 100 \u00b5mol/L move the date.',
    src: ['md-smfm53', 'md-ovadia', 'md-pitches', 'md-bcmicp'],
  },
  {
    id: 'case-icp-liver-skin-2', topic: 'icp-liver-skin', title: 'Vomiting at the wrong end of pregnancy', setting: 'Emergency department, 35+3 weeks',
    steps: [
      { prompt: 'Kim, 26, first pregnancy, small build, male fetus, has vomited for 4 days and drinks constantly. The triage note says "gastroenteritis". What do you ask for?', choices: [
        { text: 'Antiemetic, oral fluids and discharge with a review in 48 hours', feedback: 'New vomiting in the third trimester is liver disease or preeclampsia until tested.' },
        { text: 'Glucose now, then liver tests, INR, creatinine, platelets', correct: true, feedback: 'Glucose takes a minute and is the most dangerous abnormality.' },
        { text: 'Bile acids only', feedback: 'She does not itch, and this delays the tests that matter.' },
      ] },
      { prompt: 'Results.', data: [{ label: 'Glucose', value: '48 mg/dL', flag: 'low' }, { label: 'AST', value: '310 U/L', flag: 'high' }, { label: 'Bilirubin', value: '6.2 mg/dL', flag: 'high' }, { label: 'Creatinine', value: '2.0 mg/dL', flag: 'high' }, { label: 'INR', value: '2.3', flag: 'high' }, { label: 'Fibrinogen', value: '130 mg/dL', flag: 'low' }, { label: 'Platelets', value: '122', flag: 'low' }], choices: [
        { text: 'HELLP: give magnesium and wait 48 h for betamethasone to work', feedback: 'Low glucose, INR 2.3 and kidney injury this early point to fatty liver, and neither disease allows a 48 h wait here.' },
        { text: 'Viral hepatitis: serology and observation', feedback: 'An AST of 310 with failing synthesis does not fit, and observation is dangerous.' },
        { text: 'Acute fatty liver: dextrose, clotting factors, ICU, deliver', correct: true, feedback: 'Seven Swansea items are present. Only delivery stops the process.' },
      ] },
      { prompt: 'She is stable on dextrose. The cervix is 4 cm, contracting. The fetal tracing is category I. How do you deliver?', choices: [
        { text: 'Augment labor with clotting corrected, cesarean only for the usual reasons', correct: true, feedback: 'Fatty liver alone is not an indication for cesarean, and avoiding a wound helps when clotting fails.' },
        { text: 'Epidural first, then decide', feedback: 'Not with an INR of 2.3.' },
        { text: 'Wait for the INR to normalize before any delivery', feedback: 'It will not normalize until after delivery. Correct it with plasma and cryoprecipitate as you go.' },
      ] },
      { prompt: 'A 2,450 g boy is born with Apgar scores 7 and 8. What does the pediatric team need to know?', choices: [
        { text: 'Nothing special, routine care', feedback: 'This is the step most often missed.' },
        { text: 'He needs a bile acid level', feedback: 'That has no role here.' },
        { text: 'He may have a fat oxidation defect: glucose checks, regular feeds, acylcarnitine and LCHAD testing', correct: true, feedback: 'An affected infant can collapse during a fast, before the newborn screen returns.' },
      ] },
    ],
    takeaway: 'Low glucose plus failed clotting near term is fatty liver. Deliver the mother, feed and test the baby.',
    src: ['md-aflp', 'md-swansea'],
  },
];

/* ───────────── topic 3: clots and hearts ───────────── */
const VTE: Topic = {
  id: 'vte-heart',
  name: 'Clots and hearts',
  short: 'VTE, heart',
  pillar: 'maternal',
  hue: 5,
  icon: 'Heart',
  oneLiner: 'Pregnancy thickens the blood and makes the heart pump 40% more; both reach their worst moment in the hours and weeks after birth.',
  bigIdeas: [
    'Clot risk rises from the first trimester and peaks in the first 2 weeks after birth, so protection that stops at delivery stops too early.',
    'Test for a clot as you would outside pregnancy. The fetal dose of a CT pulmonary angiogram or a lung scan is under 1 mGy; an untreated embolus kills.',
    'Heparin does not cross the placenta. Warfarin does. Direct oral anticoagulants are not used in pregnancy or breastfeeding.',
    'The time from the last heparin dose to the epidural needle is planned weeks ahead: 12 hours for a prophylactic dose, 24 for anything higher.',
    'A fixed obstruction cannot raise its output. Stenotic lesions decompensate; leaking valves are usually tolerated.',
    'The danger points for a sick heart are week 28 to 32, the second stage, and the first hours after the placenta comes out.',
  ],
  tools: ['hemodynamic-curve', 'heart-risk', 'lmwh-planner'],
  facts: [
    {
      title: 'Terms',
      body: '- VTE: venous thromboembolism, deep vein thrombosis (DVT) plus pulmonary embolism (PE).\n- LMWH and UFH: low-molecular-weight and unfractionated heparin. Prophylactic dose prevents, therapeutic dose treats, intermediate sits between.\n- Provoked VTE: had a passing trigger such as surgery. A clot on estrogen or in pregnancy counts with the unprovoked group here.\n- High-risk thrombophilia: antithrombin deficiency, homozygous factor V Leiden or prothrombin variant, both heterozygous together, antiphospholipid syndrome. Low-risk: a single heterozygous variant, protein C or S deficiency.\n- mWHO class: modified World Health Organization class I to IV of maternal cardiac risk by lesion.\n- CARPREG II: a points score of 10 predictors for maternal cardiac events.\n- PPCM: peripartum cardiomyopathy.',
      src: ['md-bcmvte', 'md-esc25', 'md-valve', 'md-ppcm'],
    },
    {
      title: 'VTE: how much and when',
      body: '10 to 14 events per 10,000 deliveries. Compared with nonpregnant women the daily risk is 3 to 10 times higher before birth and 12 to 35 times higher after it, highest in the first 2 weeks and still raised to 12 weeks. About half of events come postpartum. Clotting factors rise, protein S falls, the uterus and the right iliac artery compress the left iliac vein: 88% of DVT is in the left leg, often iliofemoral, so back, buttock or whole-leg swelling counts as a sign.',
      src: ['md-vte'],
    },
    {
      title: 'Diagnosing DVT and PE',
      body: '- Suspected DVT: compression ultrasound of the whole proximal leg. Negative with a high suspicion: repeat on day 3 and day 7, or image the iliac veins (Doppler, MR venography). Start heparin while you wait.\n- Suspected PE, unstable: treat first. Stable with leg signs: ultrasound first; a clot settles it.\n- Chest X-ray normal: perfusion scan or CT angiogram, whichever is faster. Abnormal: CT.\n- Fetal dose: CT 0.05 to 0.3 mGy, ventilation-perfusion 0.17 to 0.4 mGy. Harm is not seen below 50 mGy. Breast dose with modern CT: 3 to 10 mGy.\n- A normal D-dimer alone, outside an algorithm, does not exclude PE.',
      src: ['md-vte'],
    },
    {
      title: 'The pregnancy-adapted YEARS rule',
      body: 'Three questions: signs of DVT, hemoptysis, is PE the most likely diagnosis? Then D-dimer:\n- No criterion: PE excluded below 1,000 ng/mL.\n- One or more: excluded below 500 ng/mL.\n- Leg signs: ultrasound first; DVT found means treat, no chest imaging.\n- Otherwise CT angiogram.\nIn Artemis (498 women) CT was avoided in 39%: 65% of those in the first trimester, 32% in the third. One DVT and no PE appeared in 3 months of follow-up. US bulletins have not adopted D-dimer rules; the European guideline allows them.',
      src: ['md-years', 'md-yearsalg', 'md-vte'],
      varies: true,
    },
    {
      title: 'Heparin doses',
      body: '- Prophylactic: enoxaparin 40 mg once a day, or UFH 5,000 units every 12 h in the first, 7,500 in the second, 10,000 in the third trimester.\n- Intermediate: enoxaparin 40 mg every 12 h.\n- Therapeutic: enoxaparin 1 mg/kg every 12 h; peak anti-Xa 0.6 to 1.2 units/mL at 4 to 6 hours where it is checked. UFH infusion when birth or surgery is near.\n- Treat a clot for the rest of pregnancy and at least 6 weeks after, 3 months in total at least.\n- UK doses go by weight: 20 mg below 50 kg, 40 mg to 90 kg, 60 mg to 130 kg, 80 mg to 170 kg.\nHighlow (1,110 women with a prior clot): recurrence 2% on weight-adjusted intermediate dose, 3% on fixed low dose (relative risk 0.69, 95% CI 0.32 to 1.47), same bleeding. Low dose is enough for prevention.',
      src: ['md-bcmvte', 'md-highlow', 'md-rcog37'],
      varies: true,
    },
    {
      title: 'Who gets prophylaxis',
      body: '- One provoked clot, no hormones involved: none antepartum; postpartum if other risk factors.\n- One unprovoked, estrogen-related or pregnancy clot: prophylactic antepartum and for 6 weeks after.\n- Low-risk thrombophilia, no clot: watch; add postpartum doses with a first-degree relative who clotted or other factors.\n- High-risk thrombophilia, no clot: prophylactic antepartum and postpartum.\n- Two or more clots: intermediate; lifelong anticoagulation: therapeutic.\n- After cesarean: compression devices for all until walking, heparin when risk factors add up (body mass index above 40, hemorrhage, preeclampsia, immobility).\nThe UK scores risk factors: 4 points start heparin in the first trimester, 3 from 28 weeks, 2 for 10 days after birth.',
      src: ['md-bcmvte', 'md-rcog37'],
      varies: true,
    },
    {
      title: 'Heparin around birth',
      body: '- Plan induction at 39 weeks for women on therapeutic doses, so the last dose has a time.\n- Needle in the back: at least 12 h after a prophylactic dose, 24 h after an intermediate or therapeutic dose. After UFH 5,000 units, 4 to 6 h.\n- Restart prophylactic LMWH 12 h or more after the block and 4 h or more after the catheter comes out; therapeutic at 24 h.\n- Not earlier than 4 to 6 h after vaginal birth or 6 to 12 h after cesarean.\n- Breastfeeding: heparin and warfarin are fine. Direct oral anticoagulants are not.',
      src: ['md-bcmvte', 'md-vte'],
    },
    {
      title: 'What the circulation does',
      body: '- Vascular resistance falls first, by 25 to 30%, starting around week 6.\n- Cardiac output is up 20% by week 8 and about 40% by weeks 20 to 28, first by stroke volume, later by heart rate (up 10 to 20 beats).\n- Plasma volume is up about 50% by week 34, red cells less, hence dilution anemia.\n- Labor: output up a further 15% in the first stage and 50% in the second; each contraction returns 300 to 500 mL.\n- Minutes after birth: up 60 to 80% as the vena cava opens and the uterus empties into the circulation; back within about an hour, near baseline by 2 weeks.\nThat last surge is why pulmonary edema strikes after a delivery that seemed to go well.',
      src: ['md-hemo'],
    },
    {
      title: 'mWHO classes with examples',
      body: '- I (event rate 2.5 to 5%): small duct or septal defect, repaired simple lesion, mitral prolapse.\n- II (5.7 to 10.5%): hypertrophic cardiomyopathy without complications, ejection fraction above 45%.\n- II-III (10 to 19%): ejection fraction 30 to 45%, mild re-coarctation.\n- III (19 to 27%): mechanical valve, asymptomatic severe aortic stenosis, uncomplicated Fontan, Marfan aorta 40 to 45 mm.\n- IV (40 to 100%): pulmonary arterial hypertension, ejection fraction below 30%, severe mitral stenosis, symptomatic severe aortic stenosis, Marfan aorta above 45 mm, previous PPCM that has not recovered.\nmWHO 2.0 (ESC 2025) adds CARPREG II modifiers and puts class II-III and above under a pregnancy heart team.',
      src: ['md-mwho', 'md-mwho2', 'md-esc25', 'md-esc25l', 'md-esc25r'],
      updated: 'Updated 2025',
    },
    {
      title: 'CARPREG II',
      body: 'Points: 3 each for a prior cardiac event or arrhythmia, NYHA III to IV or cyanosis, mechanical valve; 2 each for ventricular dysfunction, high-risk left-sided valve or outflow obstruction, pulmonary hypertension, coronary disease, high-risk aorta; 1 each for no earlier intervention and a late first visit.\nEvent rate: 0 to 1 point 5%, 2 points 10%, 3 points 15%, 4 points 22%, more than 4 points 41%. In the 1,938 pregnancies of the study 16% had an event, mostly arrhythmia and heart failure.',
      src: ['md-carpreg', 'md-valve'],
    },
    {
      title: 'Valves and anticoagulation',
      body: '- Mitral stenosis: tachycardia shortens filling. Slow the rate (metoprolol), diuretic for congestion, anticoagulate for atrial fibrillation.\n- Aortic stenosis: output depends on preload. Avoid hypotension and heavy diuresis.\n- Echo each trimester. Early epidural with slow dosing, assisted second stage, no fluid bolus by habit.\n- Mechanical valve: every option has a price. Warfarin protects the valve best but crosses the placenta: embryopathy above 8% at more than 5 mg a day, under 3% at 5 mg or less. LMWH spares the fetus but needs twice-daily dosing with anti-Xa checks, and the best range is not settled.\n- Vaginal birth on warfarin, or within 2 weeks of the last dose, is avoided: the fetus is anticoagulated too.',
      src: ['md-valve', 'md-warf', 'md-esc25', 'md-esc25r'],
      varies: true,
    },
    {
      title: 'Peripartum cardiomyopathy',
      body: '- Heart failure with ejection fraction below 45% toward the end of pregnancy or in the months after, no other cause. About three quarters present in the first month after birth, 1 in 2,000 worldwide.\n- Orthopnea, cough at night or a resting pulse above 110 needs a natriuretic peptide: BNP below 100 pg/mL or NT-proBNP below 300 makes heart failure unlikely. Pregnancy alone does not push BNP above 100.\n- Treat as heart failure; hydralazine and nitrate replace ACE inhibitors until birth. Anticoagulate at a low ejection fraction.\n- Bromocriptine (2.5 mg/day for a week, or 8 weeks) with heparin is used in Europe; US guidance calls it unproven, and it stops lactation. About half recover.\n- Next pregnancy: heart failure returns in 24% (95% CI 16 to 35) after recovery and 36% (24 to 50) without it.',
      src: ['md-ppcm', 'md-bromo', 'md-ppcmnext', 'md-esc25r'],
      varies: true,
    },
    {
      title: 'Birth with heart disease, drugs, and the newborn',
      body: '- Vaginal birth is first choice for most. Cesarean for obstetric reasons, warfarin within 2 weeks, severe heart failure, high-risk aorta, severe outflow obstruction.\n- No induction before 39 weeks for stable disease.\n- Stop ACE inhibitors, ARBs, neprilysin inhibitors and SGLT2 inhibitors at conception. Metoprolol, labetalol, digoxin, furosemide are used. Unstable tachycardia: cardiovert, as outside pregnancy.\n- Oxytocin by slow infusion. Avoid methylergonovine with coronary disease or hypertension, and carboprost with pulmonary hypertension.\n- Cardiac arrest from 20 weeks: push the uterus to the left, no drug withheld, deliver if there is no pulse at 4 minutes.\n- Fetus: a parent with congenital heart disease earns a fetal echo at 18 to 22 weeks. Maternal beta blocker: check the newborn\u2019s heart rate and glucose. Cyanosis and low output mean small babies.',
      src: ['md-esc25', 'md-esc25k', 'md-valve'],
      updated: 'Updated 2025',
    },
  ],
  traps: [
    'Refusing CT or a lung scan "because of the baby". The dose is a hundredth of the level at which harm is seen.',
    'Stopping heparin at delivery. The first 2 weeks after birth carry the highest risk.',
    'Blaming orthopnea at 1 week postpartum on fatigue or anemia without a BNP and an echocardiogram.',
    'A 1 liter fluid bolus before the epidural in a woman with mitral stenosis.',
    'Placing an epidural 14 hours after 1 mg/kg of enoxaparin. Therapeutic doses need 24 hours.',
    'Choosing cesarean for every woman with heart disease. Vaginal birth with an assisted second stage costs less blood and less fluid shift.',
  ],
};

const Q_VTE: Question[] = [
  { id: 'vte-heart-1', topic: 'vte-heart', stem: 'At 31 weeks a woman has sudden pleuritic pain and saturation of 93%. The left calf and thigh are swollen. Which test comes first?', choices: ['CT pulmonary angiogram with abdominal shielding', 'Compression ultrasound of the left leg', 'D-dimer alone', 'Echocardiogram'], answer: 1, why: 'She has leg signs, and a proximal clot on ultrasound settles the diagnosis and the treatment without radiation. CT is correct if the ultrasound is negative, and its fetal dose would be acceptable. A D-dimer cannot rule out PE by itself at 31 weeks with a swollen leg, and heparin should start while tests are arranged.', src: ['md-yearsalg', 'md-vte'] },
  { id: 'vte-heart-2', topic: 'vte-heart', stem: 'A woman had an unprovoked DVT four years ago and is not anticoagulated. She is 8 weeks pregnant, 74 kg. Which plan has trial support?', choices: ['No heparin until delivery, then aspirin 81 mg for 6 weeks', 'Enoxaparin 1 mg/kg twice a day', 'Apixaban 2.5 mg twice a day', 'Enoxaparin 40 mg a day, continued 6 weeks postpartum'], answer: 3, why: 'An unprovoked clot earns antepartum and postpartum prophylaxis, and Highlow found fixed low dose as good as intermediate (3% against 2%, relative risk 0.69, 95% CI 0.32 to 1.47). Therapeutic dosing is for a current clot or lifelong anticoagulation. Apixaban is not used in pregnancy.', src: ['md-bcmvte', 'md-highlow'] },
  { id: 'vte-heart-3', topic: 'vte-heart', stem: 'A woman on enoxaparin 80 mg every 12 h took her last dose 15 hours ago and now wants an epidural at 5 cm. What is right?', choices: ['Not yet; 24 h are needed, offer IV opioid', 'Place it, 12 hours have passed', 'Give protamine and place it now', 'Place it if platelets exceed 100'], answer: 0, why: 'Eighty milligrams twice a day is a therapeutic dose and needs 24 hours; 12 hours applies to 40 mg once a day. Protamine reverses LMWH only in part. The platelet count says nothing about anti-Xa effect.', src: ['md-bcmvte'] },
  { id: 'vte-heart-4', topic: 'vte-heart', stem: 'A 24-year-old with undiagnosed rheumatic disease delivers vaginally after a normal labor. Twenty minutes later she coughs pink sputum, pulse 130. An echo shows a mitral valve area of 1.2 cm\u00b2. Why now?', choices: ['Amniotic fluid embolism is always the cause', 'Blood loss lowered her preload', 'Output surges after birth and tachycardia shortens filling', 'Vascular resistance falls further as the placenta separates'], answer: 2, why: 'Cardiac output jumps 60 to 80% as the uterus empties into the circulation and the vena cava opens, while tachycardia cuts the time blood has to cross the narrow valve, so left atrial pressure soars. Blood loss would lower that pressure. Amniotic fluid embolism brings collapse and bleeding, and the echo has shown the cause.', src: ['md-hemo', 'md-valve'] },
  { id: 'vte-heart-5', topic: 'vte-heart', stem: 'A woman has a mechanical mitral valve, ejection fraction 50% and a stroke 3 years ago. What is her CARPREG II score and expected event rate?', choices: ['3 points, 15%', '5 points, 22%', '4 points, 22%', '8 points, 41%'], answer: 3, why: 'Mechanical valve 3, prior cardiac event (a stroke counts) 3, ventricular dysfunction with ejection fraction below 55% 2: total 8. Any total above 4 predicts 41%. Counting the valve alone would give 3 points and 15%.', src: ['md-carpreg', 'md-valve'] },
  { id: 'vte-heart-6', topic: 'vte-heart', stem: 'Ten days after birth a woman sleeps in a chair because she cannot lie flat. Pulse 118, saturation 94%, NT-proBNP 2,400 pg/mL. What is the next step?', choices: ['Iron studies and follow-up in 2 weeks', 'Echocardiogram today', 'Albuterol and prednisone', 'Reassure, normal after birth'], answer: 1, why: 'Orthopnea with NT-proBNP far above 300 pg/mL is heart failure until an echo says otherwise, and most peripartum cardiomyopathy presents in the first month after birth. Anemia and asthma do not raise the peptide this far. Delay costs recovery.', src: ['md-ppcm'] },
  { id: 'vte-heart-7', topic: 'vte-heart', stem: 'In which of these women is pregnancy advised against (mWHO class IV)?', choices: ['Pulmonary arterial hypertension, no symptoms', 'Bioprosthetic valve with normal function', 'Repaired septal defect', 'Marfan syndrome, aorta 38 mm, no family dissection'], answer: 0, why: 'Pulmonary arterial hypertension is class IV whatever the symptoms, because the right heart cannot meet the rise in output. In Marfan syndrome class IV begins above 45 mm. A repaired simple lesion is class I.', src: ['md-mwho2', 'md-esc25k'] },
];

const F_VTE: Flashcard[] = [
  { id: 'fc-vte-heart-1', topic: 'vte-heart', front: 'When is VTE risk highest?', back: 'First 2 weeks after birth: 12 to 35 times nonpregnant daily risk. Raised to 12 weeks.' },
  { id: 'fc-vte-heart-2', topic: 'vte-heart', front: 'Fetal dose of CT pulmonary angiogram and V/Q scan', back: 'CT 0.05 to 0.3 mGy, V/Q 0.17 to 0.4 mGy. Harm is not seen below 50 mGy.' },
  { id: 'fc-vte-heart-3', topic: 'vte-heart', front: 'YEARS D-dimer limits in pregnancy', back: 'No criterion: 1,000 ng/mL. One or more: 500 ng/mL.' },
  { id: 'fc-vte-heart-4', topic: 'vte-heart', front: 'Enoxaparin: prophylactic, intermediate, therapeutic', back: '40 mg daily; 40 mg every 12 h; 1 mg/kg every 12 h.' },
  { id: 'fc-vte-heart-5', topic: 'vte-heart', front: 'Hours between last enoxaparin and epidural', back: '12 after a prophylactic dose, 24 after anything higher.' },
  { id: 'fc-vte-heart-6', topic: 'vte-heart', front: 'High-risk thrombophilias', back: 'Antithrombin deficiency, homozygous factor V Leiden or prothrombin variant, the two combined, antiphospholipid syndrome.' },
  { id: 'fc-vte-heart-7', topic: 'vte-heart', front: 'Cardiac output: mid pregnancy, second stage, minutes after birth', back: 'Up 40%; a further 50%; a 60 to 80% surge.' },
  { id: 'fc-vte-heart-8', topic: 'vte-heart', front: 'CARPREG II event rates', back: '0 to 1: 5%. 2: 10%. 3: 15%. 4: 22%. More than 4: 41%.' },
  { id: 'fc-vte-heart-9', topic: 'vte-heart', front: 'Peripartum cardiomyopathy: definition', back: 'Heart failure, ejection fraction below 45%, end of pregnancy or months after, no other cause.' },
  { id: 'fc-vte-heart-10', topic: 'vte-heart', front: 'Recurrence of heart failure in a pregnancy after PPCM', back: '24% if function recovered, 36% if not.' },
];

const C_VTE: CaseFile[] = [
  {
    id: 'case-vte-heart-1', topic: 'vte-heart', title: 'A swollen left leg at 30 weeks', setting: 'Emergency department, 30+0 weeks, 82 kg',
    steps: [
      { prompt: 'Lena, 32, has 2 days of swelling from left buttock to ankle. No chest symptoms. What do you do first?', choices: [
        { text: 'D-dimer; go home if it is under 500', feedback: 'Pretest probability is high. A blood test should not decide this.' },
        { text: 'Compression ultrasound today, heparin if there is any delay', correct: true, feedback: 'Left-sided whole-leg swelling suggests an iliofemoral clot.' },
        { text: 'Leg elevation, review in a week', feedback: 'Edema of pregnancy is on both sides.' },
      ] },
      { prompt: 'The femoral and popliteal veins compress fully. Doppler flow in the left common femoral vein is flat and does not change with breathing.', choices: [
        { text: 'DVT is excluded', feedback: 'Compression only sees below the groin. The flow pattern points to a block above.' },
        { text: 'Repeat the same scan in 7 days, without treatment until then', feedback: 'Too long with this suspicion.' },
        { text: 'Start heparin and image the iliac veins by MR venography', correct: true, feedback: 'Isolated iliac clots are common in pregnancy and missed by proximal compression alone.' },
      ] },
      { prompt: 'MR shows a clot in the left common iliac vein. Which treatment?', data: [{ label: 'Weight', value: '82 kg' }, { label: 'Creatinine', value: '0.6 mg/dL' }, { label: 'Platelets', value: '210' }], choices: [
        { text: 'Enoxaparin 80 mg every 12 h until birth and 6 weeks after', correct: true, feedback: '1 mg/kg every 12 h, and at least 3 months in total.' },
        { text: 'Enoxaparin 40 mg daily', feedback: 'That dose prevents; it does not treat.' },
        { text: 'Rivaroxaban', feedback: 'It crosses the placenta and is not used in pregnancy or lactation.' },
        { text: 'Warfarin with an INR of 2 to 3, stopped at 36 weeks for birth', feedback: 'It crosses the placenta and leaves the fetus anticoagulated at birth.' },
      ] },
      { prompt: 'You plan the birth. She wants an epidural.', choices: [
        { text: 'Wait for labor and hope for time', feedback: 'She may arrive 6 hours after a full dose, with no epidural and a bleeding risk.' },
        { text: 'Induce near 39 weeks, last dose 24 h before', correct: true, feedback: 'A known time makes the block safe. In high-risk recent clots an IV heparin infusion bridges the gap.' },
        { text: 'Cesarean at 37 weeks', feedback: 'Surgery adds clot risk and prematurity without a reason.' },
      ] },
      { prompt: 'She delivers a healthy girl. The catheter came out at 14:00. When does treatment-dose enoxaparin restart?', choices: [
        { text: '15:00 today', feedback: 'Too soon after catheter removal and birth.' },
        { text: 'After the 6-week visit', feedback: 'She would pass the highest-risk weeks unprotected.' },
        { text: 'About 24 h after the block was placed, and at least 4 h after removal', correct: true, feedback: 'Then to 6 weeks at least; she can change to warfarin and breastfeed.' },
      ] },
    ],
    takeaway: 'Suspect the iliac vein, treat by weight, give the last dose a time, and carry on for 6 weeks after birth.',
    src: ['md-vte', 'md-bcmvte'],
  },
  {
    id: 'case-vte-heart-2', topic: 'vte-heart', title: 'Breathless at 28 weeks', setting: 'Family medicine clinic, 28+3 weeks, moved to Florida last year',
    steps: [
      { prompt: 'Marie, 25, cannot climb one flight of stairs. She sleeps on three pillows.', data: [{ label: 'Pulse', value: '112/min', flag: 'high' }, { label: 'Saturation', value: '95%' }, { label: 'NT-proBNP', value: '860 pg/mL', flag: 'high' }, { label: 'Hemoglobin', value: '10.8 g/dL' }], choices: [
        { text: 'Echocardiogram now', correct: true, feedback: 'Orthopnea, tachycardia and a raised peptide are not normal pregnancy.' },
        { text: 'Oral iron, recheck in a month', feedback: 'Her hemoglobin is normal for the second trimester and near normal now.' },
        { text: 'Inhaler trial', feedback: 'Nothing points to asthma, and beta agonists raise the heart rate.' },
      ] },
      { prompt: 'Echo: mitral valve area 1.1 cm\u00b2, mean gradient 14 mm Hg, ejection fraction 60%, sinus rhythm, pulmonary pressure 48 mm Hg. Which drug helps most?', choices: [
        { text: 'Nifedipine to lower resistance and unload the heart', feedback: 'It adds reflex tachycardia, which raises the gradient.' },
        { text: 'Metoprolol, with furosemide for congestion', correct: true, feedback: 'A slower rate lengthens diastole, so blood crosses the valve at a lower gradient.' },
        { text: 'Digoxin alone', feedback: 'It does little for rate in sinus rhythm.' },
      ] },
      { prompt: 'She settles: pulse 76, sleeps flat. Where should she be cared for?', choices: [
        { text: 'Back to her local clinic, next visit at 36 weeks', feedback: 'Severe mitral stenosis is class IV in recent tables; output is still at its peak.' },
        { text: 'Pregnancy heart team at an expert center, with balloon valvotomy as a fallback', correct: true, feedback: 'ESC 2025 puts class II-III and above under a heart team.' },
        { text: 'Immediate cesarean at 28 weeks', feedback: 'She responds to treatment. Prematurity would harm the baby for no maternal gain.' },
      ] },
      { prompt: 'At 38 weeks she labors. Which plan fits?', choices: [
        { text: '1 L crystalloid, a fast epidural bolus, then push when complete', feedback: 'Volume raises left atrial pressure and a fast block causes tachycardia.' },
        { text: 'No analgesia, so that she can push well', feedback: 'Pain means tachycardia, and long pushing raises output by half.' },
        { text: 'Early slow epidural, rate control, assisted second stage', correct: true, feedback: 'Every element protects filling time.' },
      ] },
      { prompt: 'A girl, 2,650 g, is born by vacuum. Marie feels well. What now?', choices: [
        { text: 'Monitor closely for 24 to 72 h, diuretic ready; check the baby\u2019s glucose and heart rate', correct: true, feedback: 'Output surges in the first hour and fluid returns for days. Beta blocker exposure can slow the newborn\u2019s heart and lower glucose.' },
        { text: 'Move to the postpartum ward after 1 hour as usual', feedback: 'Pulmonary edema strikes after birth, not only before it.' },
        { text: 'Rapid oxytocin 10 unit IV push', feedback: 'A push drops blood pressure and drives tachycardia. Use a slow infusion.' },
      ] },
    ],
    takeaway: 'In mitral stenosis heart rate is the lever. The most dangerous hour is the one after birth.',
    src: ['md-valve', 'md-hemo', 'md-ppcm', 'md-esc25'],
  },
];

/* ───────────── topic 4: thyroid, seizures, asthma, blood ───────────── */
const NEU: Topic = {
  id: 'thyroid-neuro-blood',
  name: 'Thyroid, seizures, asthma and blood',
  short: 'Medical',
  pillar: 'maternal',
  hue: 60,
  icon: 'Brain',
  oneLiner: 'Four problems with one rule: pregnancy changes the normal range and the drug level, and the untreated disease usually harms the baby more than the treatment.',
  bigIdeas: [
    'hCG looks like TSH to the thyroid. A low TSH at 10 weeks is usually physiology; a high one never is.',
    'A woman on levothyroxine needs more within weeks of conception. She should raise the dose at the positive test, before the first visit.',
    'Maternal antibodies cross the placenta: thyroid-stimulating antibodies, anti-Ro and platelet antibodies all make a disease in the newborn that fades as they clear.',
    'Valproate is the one antiseizure drug to avoid. The others are chosen by seizure type, then followed by level, because pregnancy clears them.',
    'Undertreated asthma is the risk in asthma. Inhaled steroids are the treatment, not the threat.',
    'A platelet count of 110 in the third trimester is nearly always gestational; one of 60 is not, and one with hypertension is preeclampsia until excluded.',
  ],
  tools: ['tsh-trimester', 'asm-risk', 'platelet-path'],
  facts: [
    {
      title: 'Terms',
      body: '- Overt hypothyroidism: high TSH with low free T4. Subclinical: high TSH, normal free T4. TPOAb: thyroid peroxidase antibodies.\n- TRAb: TSH receptor antibody, the cause of Graves disease.\n- Gestational transient thyrotoxicosis: hCG-driven low TSH and high T4 in the first trimester, no antibodies.\n- ASM: antiseizure medication. MCM: major congenital malformation.\n- Gestational thrombocytopenia: mild, late, harmless fall in platelets. ITP: immune thrombocytopenia.\n- Obstetric antiphospholipid syndrome (APS): persistent antiphospholipid antibodies, two tests at least 12 weeks apart, with typical pregnancy loss or placental disease.\n- Neonatal lupus: rash, low counts or heart block in an infant exposed to anti-Ro or anti-La.',
      src: ['md-ata26', 'md-graves', 'md-aan24', 'md-plt207', 'md-eular', 'md-ro'],
    },
    {
      title: 'TSH by trimester',
      body: 'hCG peaks near week 10 and stimulates the thyroid, so TSH falls and free T4 rises a little, more with twins. Use your laboratory\u2019s trimester range; without one, the 2026 guideline uses 0.1 to 4.0 mU/L in the first and second trimesters and the nonpregnant range in the third. The old limit of 2.5 is a treatment target, not a diagnosis. Test women with risk factors (thyroid disease, goiter, type 1 diabetes, other autoimmune disease, earlier neck radiation, infertility, recurrent loss), not everyone. Free T4 assays read low late in pregnancy. Iodine: 250 mcg a day in total, from a supplement with 150 mcg.',
      src: ['md-ata26', 'md-ata26s'],
      updated: 'Updated 2026',
    },
    {
      title: 'Hypothyroidism',
      body: '- Already treated: raise levothyroxine by about 30% at the positive test (two extra tablets a week). Need rose 47% on average by 16 weeks, starting as early as week 5. Target TSH 0.5 to 2.5. After birth, back to the old dose, test at 6 weeks.\n- Overt, new: treat at once.\n- First trimester TSH 6 or more: treat. Between 4 and 6: repeat within 3 weeks, treat only if it persists.\n- Found after the first trimester and subclinical: no treatment; trials showed no gain for pregnancy or child IQ.\n- Positive TPO antibodies with normal TSH: no levothyroxine. In TABLET live birth was 37.4% against 37.9%.\nUse levothyroxine alone, taken 4 hours from iron and calcium.',
      src: ['md-ata26', 'md-ata26s', 'md-lt4', 'md-tablet'],
      varies: true,
      updated: 'Updated 2026',
    },
    {
      title: 'Graves disease, and what is not Graves',
      body: '- Vomiting, no goiter, no eye signs, TRAb negative: hCG effect, 1 to 3% of pregnancies. No antithyroid drug.\n- Graves: propylthiouracil until about 16 weeks (50 to 150 mg every 8 h), then methimazole (5 to 20 mg a day; 1 mg equals about 20 mg propylthiouracil) or stay on what works.\n- Methimazole defects (scalp aplasia, choanal or esophageal atresia, omphalocele) arise in weeks 6 to 10: 2 to 4% of exposed. Propylthiouracil 2 to 3%, milder, but rare liver failure.\n- Low dose, long remission: consider stopping at the positive test with TSH and T4 every 1 to 2 weeks.\n- Aim for free T4 at or just above the upper limit. A normal maternal T4 means the fetus is overtreated.\n- No radioactive iodine. Propranolol for symptoms, briefly.',
      src: ['md-gravesrev', 'md-graves', 'md-ata26s'],
      varies: true,
      updated: 'Updated 2026',
    },
    {
      title: 'The fetus and newborn of a mother with Graves disease',
      body: 'TRAb crosses the placenta, also in a woman cured by surgery or radioiodine years ago. Measure it at the first visit and, if positive, at 18 to 22 and 30 to 34 weeks. Above 5 IU/L or 3 times the upper limit, scan the fetus: heart rate above 160, goiter, poor growth, early bone age, hydrops. Neonatal thyrotoxicosis affects 1 to 5%. It may wait until the maternal drug has cleared, so test free T4 and TSH on days 3 to 5 and again at 10 to 14: irritability, fast pulse, poor weight gain, wide eyes. It ends in weeks to months. Breastfeeding is safe up to methimazole 20 mg or propylthiouracil 300 mg a day.',
      src: ['md-graves', 'md-gravesrev'],
    },
    {
      title: 'Antiseizure drugs: malformation rates',
      body: 'Background 2.4 to 2.9%. EURAP registry (7,355 exposed pregnancies), by dose at conception:\n- Lamotrigine 2.5% up to 325 mg, 4.3% above. Levetiracetam 2.8%. Oxcarbazepine 3.0%. Topiramate 3.9%.\n- Carbamazepine 4.5% up to 700 mg, 7.2% above. Phenytoin 6.4%. Phenobarbital 6.5%.\n- Valproate 6.3% up to 650 mg, 11.3% to 1,450 mg, 25.2% above.\nPatterns: valproate, neural tube and urogenital defects; topiramate and phenobarbital, oral clefts; phenobarbital, heart defects. The 2024 US guideline says valproate must be avoided when possible.',
      src: ['md-eurap', 'md-aan24'],
      updated: 'Updated 2024',
    },
    {
      title: 'Antiseizure drugs: the child\u2019s brain, and folate',
      body: '- IQ at 6 years: valproate 93.9, carbamazepine 100.4, lamotrigine 105.8.\n- Autism per 1,000 children: valproate 41.9, carbamazepine 17.1, lamotrigine 14.5, levetiracetam 11.3.\n- Topiramate and valproate also give smaller babies.\n- Folic acid: at least 0.4 mg a day before and through pregnancy. The guideline found no proof that a higher dose is better, and above 1 mg a day was linked to childhood cancer in one cohort (hazard ratio 2.7, 95% CI 1.2 to 6.3). Many services still give 1 to 4 mg.\n- Detailed anomaly scan at 18 to 22 weeks for all exposed.',
      src: ['md-aan24'],
      varies: true,
    },
    {
      title: 'Seizure control through pregnancy, labor and the first weeks',
      body: 'Pregnancy itself does not worsen epilepsy when doses are managed: seizures rose in 23% of pregnant women and 25% of controls (MONEAD), with dose changes in 74% against 31%. Levels for a given dose fall by 56% with lamotrigine, 37% with levetiracetam, 33% with oxcarbazepine, 17% with carbamazepine (its unbound level does not change). Take a level before pregnancy, then monthly, and raise to match.\n- Do not stop a drug at the positive test: the organs form before she calls.\n- Seizure in labor: benzodiazepine. After 20 weeks with hypertension or no history, treat as eclampsia with magnesium.\n- After birth taper raised doses over about 3 weeks. Protect sleep, bathe and change the baby on the floor, breastfeed.',
      src: ['md-moneadsz', 'md-moneadlev'],
    },
    {
      title: 'Asthma',
      body: '- 3 to 6% of pregnancies. A third worsen, a quarter improve, the rest stay the same; half of flares come before 20 weeks.\n- Continue or start inhaled steroid (budesonide has the most data), add a long-acting beta agonist if needed. Never step down during pregnancy when well controlled.\n- Flare: salbutamol, ipratropium, systemic steroid as outside pregnancy. Saturation above 95%, fetal monitoring once viable.\n- PaCO2 is normally 28 to 32 mm Hg. A value of 40 is respiratory failure.\n- Labor: keep the inhaler. No carboprost. Stress-dose steroid if she had recent long oral courses.\nPoor control raises preterm birth, small babies and preeclampsia.',
      src: ['md-asthma', 'md-msdasthma'],
    },
    {
      title: 'Anemia and iron',
      body: '- Anemia: hemoglobin below 11 g/dL in the first and third trimesters, 10.5 in the second. Ferritin below 30 ng/mL means iron deficiency, even before anemia.\n- Pregnancy needs about 1,000 mg of iron in total.\n- Oral: ferrous sulfate 325 mg (65 mg iron) once a day or on alternate days. More often adds side effects, not iron. Recheck in 3 to 4 weeks.\n- IV from the second trimester: no response, intolerance, malabsorption, or hemoglobin below 9 before 28 weeks or below 10 after. Deficit in mg = prepregnancy kg x (target - actual hemoglobin) x 2.4 + stores (500 to 1,000).\n- RAPIDIRON (4,368 women in India): similar anemia rates at delivery, fewer low birth weight babies with ferric carboxymaltose than with tablets.\n- Every woman gets one hemoglobin electrophoresis. It misses alpha thalassemia: a low MCV with normal ferritin needs DNA testing.',
      src: ['md-bcmanemia', 'md-ironrev', 'md-ganzoni', 'md-rapidiron'],
      varies: true,
    },
    {
      title: 'Low platelets',
      body: '- Gestational: usually above 75, second half of pregnancy, no earlier low count, back to normal in 1 to 2 months. No treatment.\n- ITP: low before or early in pregnancy, or below 70. Treat for bleeding, below 30, or to reach a safe level for birth: prednisone 10 to 20 mg a day to start, or IV immune globulin 1 g/kg.\n- Preeclampsia or HELLP: hypertension, liver enzymes, smear. Think of TTP when hemolysis is severe and platelets are below 20 to 30.\n- Neuraxial block: acceptable at a stable 70 or more with normal clotting. Major surgery: above 50.\n- Drug causes include heparin: look for a fall of half on days 5 to 10.',
      src: ['md-plt207'],
    },
    {
      title: 'The newborn of a mother with ITP',
      body: 'About a quarter have platelets below 150, 8 to 15% need treatment, and brain hemorrhage is under 1%. The maternal count does not predict the baby\u2019s. Mode of birth follows obstetric reasons; avoid scalp electrodes, vacuum and fetal blood sampling. Take a cord count, repeat daily while it falls (lowest on days 2 to 5), hold intramuscular injections until it is known. A newborn count below 50 with a healthy mother suggests alloimmune thrombocytopenia instead, taught in full at transfusion-master.vercel.app.',
      src: ['md-plt207'],
    },
    {
      title: 'Lupus, anti-Ro and antiphospholipid syndrome',
      body: '- Conceive after 6 quiet months. Hydroxychloroquine throughout; aspirin from 12 weeks. Stop mycophenolate at least 6 weeks and methotrexate 1 to 3 months before.\n- Flare or preeclampsia? Low complement, red cell casts and rising anti-DNA point to lupus nephritis.\n- Anti-Ro: heart block in about 2%, 15 to 20% after an affected child, mostly at 16 to 26 weeks. Hydroxychloroquine cut recurrence to 7.4% in PATCH. SMFM advises against routine serial PR-interval scans and routine steroids; many units still listen to the heart rate every 1 to 2 weeks. The rash fades by 6 to 8 months; heart block is permanent.\n- Obstetric APS: aspirin plus prophylactic heparin, 6 weeks after birth too. With a past clot: therapeutic heparin. Antibodies without clinical events: aspirin.',
      src: ['md-smfm64', 'md-ro', 'md-patch', 'md-eular'],
      varies: true,
    },
  ],
  traps: [
    'Methimazole for a low TSH at 9 weeks in a woman with hyperemesis. Test TRAb and wait.',
    'Treating a TSH of 3.2 mU/L because it is above 2.5. That figure is the target on treatment, not the upper limit.',
    'Stopping all antiseizure drugs at the positive test. Seizures can kill, and the first organs have formed already.',
    'Raising carbamazepine or phenytoin on a low TOTAL level. Check the unbound level.',
    'Calling a PaCO2 of 40 mm Hg normal in a pregnant woman with an asthma attack.',
    'Cesarean for maternal ITP to protect the baby\u2019s brain. It does not, and the mother bleeds more.',
  ],
};

const Q_NEU: Question[] = [
  { id: 'thyroid-neuro-blood-1', topic: 'thyroid-neuro-blood', stem: 'At 10 weeks with twins, a woman with hyperemesis has TSH below 0.01 mU/L and free T4 slightly high. No goiter, eyes normal, TRAb negative. What do you do?', choices: ['Propylthiouracil 100 mg every 8 h until the second trimester', 'Fluids, antiemetics and repeat tests in 3 to 4 weeks', 'Methimazole 10 mg a day', 'Radioiodine uptake scan'], answer: 1, why: 'High hCG in a twin pregnancy stimulates the thyroid directly; without TRAb, goiter or eye disease this is gestational transient thyrotoxicosis and fades by mid pregnancy. Antithyroid drugs give no benefit and carry fetal risk. Radioiodine is contraindicated.', src: ['md-ata26s', 'md-graves'] },
  { id: 'thyroid-neuro-blood-2', topic: 'thyroid-neuro-blood', stem: 'A woman takes levothyroxine 100 mcg a day and has a positive test at 5 weeks. Her first visit is in 4 weeks. What should she do today?', choices: ['Raise it by about 30% now and check TSH', 'Keep the dose, wait for the visit and test then', 'Stop until TSH is known', 'Add liothyronine'], answer: 0, why: 'Need rises from as early as week 5 and by 47% on average in the first half, while the fetal brain depends on maternal T4. Two extra tablets a week give about 30%. Waiting costs a month of hypothyroidism, and liothyronine does not supply the fetus.', src: ['md-lt4', 'md-ata26s'] },
  { id: 'thyroid-neuro-blood-3', topic: 'thyroid-neuro-blood', stem: 'A 23-year-old with generalized epilepsy takes valproate 1,000 mg a day and wants to conceive next year. Which figure is right for her current dose?', choices: ['About 3% malformations, near background', 'About 5%, and none with folate', 'About 11%, with lower child IQ on average', 'About 40%'], answer: 2, why: 'In EURAP 651 to 1,450 mg a day carried 11.3%, and valproate also lowers IQ and raises autism. Folate does not remove the risk. Change to lamotrigine or levetiracetam before conception where seizure type allows; 3% is the figure for those two.', src: ['md-eurap', 'md-aan24'] },
  { id: 'thyroid-neuro-blood-4', topic: 'thyroid-neuro-blood', stem: 'A woman seizure-free on lamotrigine 300 mg a day has two seizures at 24 weeks. She takes every tablet. What is the most likely reason?', choices: ['The placenta blocks absorption', 'Pregnancy itself makes epilepsy worse in most women', 'Folic acid cancels lamotrigine', 'Estrogen speeds its clearance, so the level fell'], answer: 3, why: 'The dose-normalized lamotrigine concentration falls by about 56% in pregnancy. MONEAD showed that with dose changes seizure frequency rises no more than in nonpregnant women, so the disease did not worsen, the exposure did. Check the level against her prepregnancy value and raise the dose.', src: ['md-moneadlev', 'md-moneadsz'] },
  { id: 'thyroid-neuro-blood-5', topic: 'thyroid-neuro-blood', stem: 'At 36 weeks a healthy woman has platelets of 98. The first-trimester count was 212. BP and liver tests are normal. She asks for an epidural in labor. What do you say?', choices: ['Fine; repeat the count at admission', 'Not possible below 100', 'Only after IV immune globulin', 'Only with a platelet transfusion'], answer: 0, why: 'A mild late fall from a normal early count is gestational thrombocytopenia. Neuraxial block is acceptable at a stable 70 or more with normal clotting. Immune globulin and transfusion treat ITP with bleeding or very low counts, not this.', src: ['md-plt207'] },
  { id: 'thyroid-neuro-blood-6', topic: 'thyroid-neuro-blood', stem: 'A pregnant woman with an asthma attack is tiring at 29 weeks. Blood gas: pH 7.37, PaCO2 40 mm Hg, PaO2 72. How do you read it?', choices: ['Normal gas, discharge after nebulizers', 'Metabolic acidosis', 'Impending respiratory failure', 'Normal compensation for pregnancy'], answer: 2, why: 'Pregnancy lowers PaCO2 to about 28 to 32 mm Hg, and an attack should lower it further. A value of 40 means she can no longer ventilate enough. Call intensive care, give oxygen to keep saturation above 95%, steroid and magnesium, and monitor the fetus.', src: ['md-asthma'] },
  { id: 'thyroid-neuro-blood-7', topic: 'thyroid-neuro-blood', stem: 'A woman with anti-Ro antibodies had a child with complete heart block. She is 7 weeks pregnant. What lowers the chance of recurrence?', choices: ['Dexamethasone from 12 weeks', 'Hydroxychloroquine, started now', 'Weekly plasma exchange', 'Low-dose aspirin alone'], answer: 1, why: 'Recurrence is 15 to 20% untreated and was 7.4% in the PATCH study of hydroxychloroquine started before 10 weeks. Fluorinated steroids are not routine, because benefit is unproven and harm is real. Aspirin lowers preeclampsia risk, not heart block.', src: ['md-patch', 'md-ro', 'md-smfm64'] },
];

const F_NEU: Flashcard[] = [
  { id: 'fc-thyroid-neuro-blood-1', topic: 'thyroid-neuro-blood', front: 'TSH range in the first two trimesters without a local range', back: '0.1 to 4.0 mU/L (ATA 2026).' },
  { id: 'fc-thyroid-neuro-blood-2', topic: 'thyroid-neuro-blood', front: 'Levothyroxine at the positive pregnancy test', back: 'Raise by about 30% (two extra tablets a week). Target TSH 0.5 to 2.5.' },
  { id: 'fc-thyroid-neuro-blood-3', topic: 'thyroid-neuro-blood', front: 'Graves disease: drug before and after 16 weeks', back: 'Propylthiouracil first, then methimazole. 1 mg methimazole = about 20 mg propylthiouracil.' },
  { id: 'fc-thyroid-neuro-blood-4', topic: 'thyroid-neuro-blood', front: 'TRAb level that calls for fetal surveillance', back: 'Above 5 IU/L or more than 3 times the upper limit. Test at the start, 18 to 22 and 30 to 34 weeks.' },
  { id: 'fc-thyroid-neuro-blood-5', topic: 'thyroid-neuro-blood', front: 'Malformations: valproate, lamotrigine, levetiracetam, background', back: '10.3%, 2.9%, 2.8%, about 2.6%.' },
  { id: 'fc-thyroid-neuro-blood-6', topic: 'thyroid-neuro-blood', front: 'Fall in lamotrigine concentration in pregnancy', back: 'About 56% for the same dose. Check monthly, taper after birth.' },
  { id: 'fc-thyroid-neuro-blood-7', topic: 'thyroid-neuro-blood', front: 'Anemia cutoffs by trimester, and ferritin', back: '11, 10.5, 11 g/dL. Ferritin below 30 ng/mL.' },
  { id: 'fc-thyroid-neuro-blood-8', topic: 'thyroid-neuro-blood', front: 'Platelets needed: epidural, major surgery, ITP treatment', back: '70 for neuraxial, 50 for surgery, treat ITP below 30 or with bleeding.' },
  { id: 'fc-thyroid-neuro-blood-9', topic: 'thyroid-neuro-blood', front: 'When a newborn exposed to maternal ITP has the lowest count', back: 'Days 2 to 5.' },
  { id: 'fc-thyroid-neuro-blood-10', topic: 'thyroid-neuro-blood', front: 'Obstetric antiphospholipid syndrome: treatment', back: 'Low-dose aspirin plus prophylactic heparin, continued 6 weeks after birth. Past clot: therapeutic heparin.' },
];

const C_NEU: CaseFile[] = [
  {
    id: 'case-thyroid-neuro-blood-1', topic: 'thyroid-neuro-blood', title: 'Graves disease in mother, then baby', setting: 'High-risk clinic, 7 weeks',
    steps: [
      { prompt: 'Aisha, 30, takes methimazole 15 mg a day for Graves disease. Pregnancy test positive today.', data: [{ label: 'TSH', value: '0.02 mU/L', flag: 'low' }, { label: 'Free T4', value: 'at the upper limit' }, { label: 'TRAb', value: '12 IU/L', flag: 'high' }], choices: [
        { text: 'Stop all drugs until 16 weeks', feedback: 'Stopping suits low doses in long remission. TRAb of 12 IU/L means active disease.' },
        { text: 'Change to propylthiouracil 100 mg every 8 h today', correct: true, feedback: 'Weeks 6 to 10 are the window for methimazole defects. 15 mg x 20 = 300 mg a day.' },
        { text: 'Keep methimazole and add levothyroxine to protect the fetal thyroid', feedback: 'Block-and-replace doses cross the placenta and make the fetus hypothyroid.' },
      ] },
      { prompt: 'At 17 weeks she is on methimazole 5 mg. Free T4 is in the middle of the range. What do you do?', choices: [
        { text: 'Lower or stop the drug', correct: true, feedback: 'A mid-range maternal T4 means the fetus is overtreated. Aim at or just above the upper limit.' },
        { text: 'Raise it to normalize TSH', feedback: 'TSH stays low for months. It is not the target.' },
        { text: 'No change, results are perfect', feedback: 'Perfect for her, too much for the fetus.' },
      ] },
      { prompt: 'She is off the drug. At 30 weeks TRAb is 9 IU/L. The scan shows this.', data: [{ label: 'Fetal heart rate', value: '178/min', flag: 'high' }, { label: 'Abdominal circumference', value: '6th percentile', flag: 'low' }, { label: 'Fetal neck', value: 'enlarged thyroid', flag: 'high' }], choices: [
        { text: 'Fetal hypothyroidism: give levothyroxine into the amniotic fluid', feedback: 'She takes no drug that would cause it, and a fast heart rate points the other way.' },
        { text: 'Chorioamnionitis: deliver', feedback: 'No fever, and the goiter explains the heart rate.' },
        { text: 'Fetal thyrotoxicosis: methimazole through the mother', correct: true, feedback: 'Her antibodies drive the fetal gland. The drug crosses; she may need levothyroxine for herself.' },
      ] },
      { prompt: 'A boy is born at 37 weeks, 2,500 g. On day 1 he looks well. TSH and T4 are normal. What next?', choices: [
        { text: 'Discharge, thyroid issue closed', feedback: 'Methimazole from his mother still protects him for a few days.' },
        { text: 'Repeat free T4 and TSH on days 3 to 5 and at 10 to 14, teach the warning signs', correct: true, feedback: 'Antibodies outlast the drug. Fast pulse, irritability and poor weight gain appear in the first 2 weeks.' },
        { text: 'Start methimazole at once', feedback: 'Treat proven disease, not risk.' },
      ] },
      { prompt: 'On day 6 his free T4 is twice the upper limit, pulse 190. Aisha asks how long this lasts and whether she may breastfeed on methimazole 10 mg.', choices: [
        { text: 'Lifelong; formula only', feedback: 'It ends as the antibodies clear, and 10 mg is a safe dose in lactation.' },
        { text: 'Weeks to a few months; breastfeeding is fine', correct: true, feedback: 'He needs methimazole and propranolol for now. Up to 20 mg a day in the mother is compatible.' },
        { text: 'It ends within 48 hours; no treatment', feedback: 'Untreated neonatal thyrotoxicosis can cause heart failure and early skull fusion.' },
      ] },
    ],
    takeaway: 'Two patients share one antibody. Treat the mother lightly, follow TRAb, and test the baby after the maternal drug has worn off.',
    src: ['md-gravesrev', 'md-graves', 'md-ata26s'],
  },
  {
    id: 'case-thyroid-neuro-blood-2', topic: 'thyroid-neuro-blood', title: 'Epilepsy: from the pharmacy to the changing table', setting: 'Preconception, then antenatal clinic',
    steps: [
      { prompt: 'Nora, 19, has focal epilepsy, seizure-free on lamotrigine 300 mg. She also takes a combined pill and plans to stop it to conceive. What do you do first?', choices: [
        { text: 'Change to valproate, which covers everything', feedback: 'It carries the highest malformation rate and lowers IQ.' },
        { text: 'Take a lamotrigine level after the pill is stopped, and start folic acid', correct: true, feedback: 'Estrogen in the pill lowers lamotrigine, so the level rises when she stops. That new level is her pregnancy target.' },
        { text: 'Stop lamotrigine 3 months before conception', feedback: 'Seizures would return, and lamotrigine at this dose is near background risk.' },
      ] },
      { prompt: 'She conceives. At 14 weeks:', data: [{ label: 'Lamotrigine before pregnancy', value: '6.2 mg/L' }, { label: 'Lamotrigine now', value: '3.4 mg/L', flag: 'low' }, { label: 'Seizures', value: 'none' }], choices: [
        { text: 'Raise the dose toward 6 mg/L, repeat monthly', correct: true, feedback: 'Acting on the level prevents the seizure. In MONEAD 74% needed a dose change.' },
        { text: 'Wait for a seizure', feedback: 'A tonic-clonic seizure risks injury, hypoxia and sudden death.' },
        { text: 'Add phenobarbital', feedback: 'It adds heart defects and sedation; the first drug is simply underdosed.' },
      ] },
      { prompt: 'In labor at 39 weeks she has a 90-second generalized seizure. BP 118/72, no proteinuria.', choices: [
        { text: 'Magnesium only; it must be eclampsia', feedback: 'Known epilepsy, normal pressure. If in doubt give both, but do not leave her without a benzodiazepine.' },
        { text: 'Emergency cesarean during the seizure', feedback: 'Stabilize first. The fetal heart usually recovers within minutes.' },
        { text: 'Lorazepam IV, left side, oxygen, then her missed lamotrigine', correct: true, feedback: 'Missed doses, pain and lack of sleep are the usual triggers.' },
      ] },
      { prompt: 'A healthy girl is born. Nora leaves on lamotrigine 600 mg a day. What is the plan?', choices: [
        { text: 'Keep 600 mg, because she had a seizure', feedback: 'Clearance falls within days of birth, and toxicity (double vision, ataxia) follows.' },
        { text: 'Taper toward the prepregnancy dose over about 3 weeks, breastfeed, change the baby on the floor', correct: true, feedback: 'A small margin above the old dose helps while sleep is broken.' },
        { text: 'Stop breastfeeding because of the drug', feedback: 'Breastfeeding is supported. Watch the baby for sleepiness and poor feeding.' },
      ] },
    ],
    takeaway: 'Know the level before pregnancy, chase it during pregnancy, and undo the changes after birth.',
    src: ['md-aan24', 'md-moneadlev', 'md-moneadsz', 'md-eurap'],
  },
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [GDM, ICP, VTE, NEU],
  questions: [...Q_GDM, ...Q_ICP, ...Q_VTE, ...Q_NEU],
  flashcards: [...F_GDM, ...F_ICP, ...F_VTE, ...F_NEU],
  cases: [...C_GDM, ...C_ICP, ...C_VTE, ...C_NEU],
  notConfirmed: [
    'ACOG Practice Bulletins 190 (gestational diabetes), 201 (pregestational diabetes), 196 (thromboembolism), 207 (thrombocytopenia), 212 (heart disease), 223 (thyroid), 233 (anemia) and 132 (antiphospholipid syndrome) are closed or were not read at acog.org. Their rules come from open documents that restate them: AAFP 2023, the ACOG/SMFM delivery timing table, Baylor College of Medicine perinatal guidelines and a copy of Bulletin 207 posted by the Society for Obstetric Anesthesia and Perinatology.',
    'That some services treat after a single abnormal 100 g value, or repeat the test about 4 weeks later, is common practice and was not checked in the bulletin text. The 81 mg US aspirin tablet and the overt diabetes criteria (A1C 6.5%, fasting 126 mg/dL) are standard and were not re-read for this build.',
    'The ACOG December 2026 update on continuous glucose monitoring was read in a summary, not in the journal.',
    'Several trial results (HAPO, Hillier, GEMS, TOBOGM, Landon, MiG, SUGAR-DIP, Senat, MiTy, CONCEPTT, CIRCUIT) were read in the PubMed abstract only. The DECIDE trial of metformin against insulin is still running and has no results.',
    'Frequencies for the infant of a diabetic mother come from an older university textbook chapter; rates are lower with modern control.',
    'Practical details of cholestasis care that are standard but were not found in the opened text: repeating a normal bile acid test after 1 to 2 weeks, and the reasons SMFM lists for delivery before 36 weeks. The RCOG bands were read in an NHS Scotland guideline that restates Green-top Guideline 43.',
    'Hepatitis serology, herpes simplex hepatitis, gallstone care, the transaminase ranges for viral hepatitis, and the treatment dose of thiamine for Wernicke encephalopathy (500 mg IV three times daily) are standard teaching, not re-read at a primary source.',
    'Pemphigoid gestationis incidence varies widely between reviews (1 in 50,000 to 60,000); one review is cited.',
    'The full 2025 ESC guideline text was not opened. Its class changes come from the official patient version, a partly readable copy of the condition table and two commentaries. Event rates by mWHO class come from an open review of the earlier version.',
    'CARPREG II points and event rates were read in open reviews that reproduce them, not in the paper itself (abstract only). Counting a stroke as a prior cardiac event follows the published definition from memory.',
    'Not re-read at a primary source: the 50 mGy fetal harm level, the 4 to 6 hour interval after 5,000 units of unfractionated heparin, avoidance of methylergonovine and carboprost by heart lesion, fetal echocardiography at 18 to 22 weeks and newborn checks after maternal beta blockers. They are standard teaching.',
    'Warfarin embryopathy by dose (above 8% and under 3%) is quoted from literature cited in a single-center series.',
    'The hyperthyroidism chapter of the ATA 2026 guideline could not be read. Graves disease is taught from a summary of that guideline, Endotext and a 2018 review. The recheck intervals for TSH (about every 4 weeks to mid pregnancy, then near 30 weeks), the switch near 16 weeks and newborn testing at 10 to 14 days follow the earlier 2017 guideline from memory.',
    'Standard teaching not re-read at a source for this build: PaCO2 of 28 to 32 mm Hg in pregnancy, taper of raised antiseizure doses over about 3 weeks, heparin-induced thrombocytopenia timing, the platelet range in TTP, the 6-month quiet period before conception in lupus, how long neonatal lupus rash lasts, and spacing levothyroxine 4 hours from iron.',
    'RAPIDIRON was read in a meeting announcement that gives no percentages. The 500 mg allowance for iron stores is the usual figure; the source opened prints 1,000 mg, so the tool offers both.',
    'Teaching models, not patient data: the insulin action curves, the newborn glucose curve and fetal insulin index, the week-by-week points between the published hemodynamic anchors, and the valve gradient, which uses the Gorlin relation with an assumed resting output of 5 L/min. In the liver tool the ranking points are ours; the thresholds are sourced.',
    'The bedtime basal starting dose of about 0.2 units/kg, the 10 mg a day of iron absorbed from tablets, the origin of the 75 g cutoffs at an odds ratio of 1.75 and the reason the two 100 g sets differ are general knowledge, not re-read here.',
   
  ],
};
