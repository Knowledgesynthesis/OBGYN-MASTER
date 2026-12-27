import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in obgyn-work/verified-pn.md. Rules from copyrighted guidelines are
   restated in our own words and cited to the official page or to an open document that states them. */

const SOURCES: Source[] = [
  { id: 'pn-markanovic', label: 'Markanović Mišan M, Zoričić D, Honović L. Normal reference ranges for laboratory tests in pregnancy. Medicina Fluminensis 2014', year: 2014, url: 'https://hrcak.srce.hr/file/175148' },
  { id: 'pn-somapillay', label: 'Soma-Pillay P and others. Physiological changes in pregnancy. Cardiovascular Journal of Africa 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4928162' },
  { id: 'pn-transfer', label: 'Balhara A, Kumar AR, Unadkat JD. Predicting human fetal drug exposure through maternal-fetal PBPK modeling and in vitro or ex vivo studies. J Clin Pharmacol 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9494623' },
  { id: 'pn-igg', label: 'Wilcox CR, Holder B, Jones CE. Factors affecting the FcRn-mediated transplacental transfer of antibodies and implications for vaccination in pregnancy. Front Immunol 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5671757/' },
  { id: 'pn-acog700', label: 'ACOG Committee Opinion 700: Methods for estimating the due date, 2017', year: 2017, url: 'https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2017/05/methods-for-estimating-the-due-date', note: 'the ACOG page refused the fetch; the redating thresholds and term definitions were confirmed from the MSD Manual professional page that restates them' },
  { id: 'pn-msdga', label: 'MSD Manual Professional: Gestational age (restating the ACOG redating thresholds and term definitions)', year: 2025, url: 'https://msdmanuals.com/professional/pediatrics/perinatal-problems/gestational-age' },
  { id: 'pn-robinson', label: 'Robinson HP, Fleming JE. A critical evaluation of sonar crown-rump length measurements. Br J Obstet Gynaecol 1975', year: 1975, url: 'https://arxiv.org/pdf/1110.6631', note: 'the 1975 equation as quoted in a 2011 methods paper; the original was not open' },
  { id: 'pn-ig21', label: 'Papageorghiou AT and others. International standards for early fetal size and pregnancy dating based on ultrasound measurement of crown-rump length (INTERGROWTH-21st). Ultrasound Obstet Gynecol 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4286014' },
  { id: 'pn-naegele', label: 'American Pregnancy Association: due date calculation from the last menstrual period', year: 2026, url: 'https://americanpregnancy.org/resources/due-date-calculator/', note: 'secondary source for the 280-day rule and its 28-day cycle assumption' },
  { id: 'pn-perinatology', label: 'Perinatology.com: fetal development by gestational week (length, weight and milestones)', year: 2024, url: 'https://perinatology.com/Reference/Fetal%20development.htm', note: 'compiled reference table' },
  { id: 'pn-medline', label: 'MedlinePlus: fetal development', year: 2026, url: 'https://medlineplus.gov/ency/article/002398.htm' },
  { id: 'pn-bell22', label: 'Bell EF and others. Mortality, in-hospital morbidity, care practices, and 2-year outcomes for extremely preterm infants in the US, 2013-2018. JAMA 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8767441' },
  { id: 'pn-acog8', label: 'ACOG Clinical Consensus 8: Tailored prenatal care delivery for pregnant individuals. Obstet Gynecol 2025;145(5):565-577', year: 2025, url: 'https://www.contemporaryobgyn.net/view/faq-acog-tailored-prenatal-care-delivery-visit-schedule', note: 'the ACOG document is not open; visit numbers and timing read in a published summary of it' },
  { id: 'pn-mipath', label: 'Peahl AF and others. The Michigan Plan for Appropriate Tailored Healthcare in Pregnancy (MiPATH) prenatal care recommendations. Obstet Gynecol 2021', year: 2021, url: 'https://stacks.cdc.gov/view/cdc/264091/cdc_264091_DS1.pdf' },
  { id: 'pn-uspstfasb', label: 'USPSTF: Screening for asymptomatic bacteriuria in adults, grade B, 2019 (clinician summary)', year: 2020, url: 'https://www.aafp.org/pubs/afp/issues/2020/0415/p489.html' },
  { id: 'pn-uspstffolic', label: 'USPSTF: Folic acid supplementation to prevent neural tube defects, grade A, 2023', year: 2023, url: 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/folic-acid-for-the-prevention-of-neural-tube-defects-preventive-medication' },
  { id: 'pn-cdcfolic', label: 'CDC: Folic acid clinical overview', year: 2026, url: 'https://www.cdc.gov/folic-acid/hcp/clinical-overview/index.html' },
  { id: 'pn-uspstfipv', label: 'USPSTF: Screening for intimate partner violence and abuse of older or vulnerable adults, grade B, final 24 June 2025', year: 2025, url: 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/intimate-partner-violence-and-abuse-of-elderly-and-vulnerable-adults-screening' },
  { id: 'pn-uspstfgdm', label: 'USPSTF: Screening for gestational diabetes, grade B, 2021', year: 2021, url: 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/gestational-diabetes-screening' },
  { id: 'pn-uspstfasa', label: 'USPSTF: Low-dose aspirin to prevent morbidity and mortality from preeclampsia, grade A, 2021', year: 2021, url: 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/low-dose-aspirin-use-for-the-prevention-of-morbidity-and-mortality-from-preeclampsia-preventive-medication' },
  { id: 'pn-vax', label: 'CDC adult immunization schedule notes, 2026 (pregnancy entries)', year: 2026, url: 'https://www.cdc.gov/vaccines/hcp/imz-schedules/adult-notes.html' },
  { id: 'pn-acogvax', label: 'ACOG maternal immunization schedule, 2026 (addendum of 2 September 2026)', year: 2026, url: 'https://dam.acog.org/download/assets/maternal-immunization-schedule.pdf/3937a78064d811f1a3716ea82fd3e91e' },
  { id: 'pn-cdcrsv', label: 'CDC: RSV vaccination in pregnancy and RSV immunization for infants', year: 2026, url: 'https://www.cdc.gov/vaccines/hcp/by-disease/rsv.html' },
  { id: 'pn-iom', label: 'Institute of Medicine and National Research Council. Weight gain during pregnancy: reexamining the guidelines, 2009, with ACOG Committee Opinion 548 (reaffirmed 2023)', year: 2009, url: 'https://www.merckmanuals.com/professional/multimedia/table/guidelines-for-weight-gain-during-pregnancy', note: 'ranges read in the MSD Manual table that reproduces the IOM report and the ACOG opinion' },
  { id: 'pn-bodnar26', label: 'Bodnar LM and others. Optimal gestational weight gain by prepregnancy BMI: a Swedish cohort of 164,772 pregnancies. Am J Clin Nutr 2026', year: 2026, url: 'https://www.ajmc.com/view/pregnancy-weight-gain-guidelines-may-be-too-strict-for-many-patients', note: 'results read in a published summary; the journal article was not open' },
  { id: 'pn-lpi', label: 'Linus Pauling Institute Micronutrient Information Center: nutrient requirements in pregnancy (Dietary Reference Intakes)', year: 2026, url: 'https://lpi.oregonstate.edu/mic/health-disease/pregnancy-in-brief' },
  { id: 'pn-fdafish', label: 'FDA and EPA: Advice about eating fish, revised October 2021', year: 2021, url: 'https://www.fda.gov/food/consumers/advice-about-eating-fish' },
  { id: 'pn-fdafood', label: 'FDA: Food safety for moms to be, fast facts for medical professionals', year: 2026, url: 'https://www.fda.gov/food/people-risk-foodborne-illness/medical-professionals-fast-facts-food-safety-moms-be' },
  { id: 'pn-cdcpa', label: 'CDC: Physical activity for pregnant or postpartum women (Physical Activity Guidelines for Americans, 2nd edition)', year: 2026, url: 'https://www.cdc.gov/physical-activity-basics/guidelines/healthy-pregnant-or-postpartum-women.html' },
  { id: 'pn-aafpmyths', label: 'Pregnancy myths and practical tips. Am Fam Physician 2020', year: 2020, url: 'https://www.aafp.org/pubs/afp/issues/2020/1001/p420.html' },
  { id: 'pn-cdcmm', label: 'NCHS: Maternal mortality rates in the United States, 2024 (final data, March 2026)', year: 2026, url: 'https://www.cdc.gov/nchs/data/hestat/hestat113.htm' },
  { id: 'pn-cdcsyph', label: 'CDC STI treatment guidelines: syphilis during pregnancy', year: 2026, url: 'https://www.cdc.gov/std/treatment-guidelines/syphilis-pregnancy.htm' },
  { id: 'pn-gbs', label: 'ACOG Committee Opinion 797: Prevention of early-onset group B streptococcal disease in newborns, 2020', year: 2020, url: 'https://publications.smfm.org/publications/596-acog-committee-opinion-797-prevention-of-group-b/' },
  { id: 'pn-rhig', label: 'ACOG Practice Bulletin 181: Prevention of Rh D alloimmunization, 2017', year: 2017, url: 'https://pubmed.ncbi.nlm.nih.gov/28742673/', note: 'abstract only; dosing reused from the verified file of the transfusion app' },
  { id: 'pn-acmg22', label: 'Dungan JS and others. Noninvasive prenatal screening for fetal aneuploidy: ACMG evidence-based clinical practice guideline, 2022', year: 2022, url: 'https://acmg.net/ACMG/UploadedPDFS/PDFDocuments/EBG-Noninvasive-Prenatal-Screening.aspx' },
  { id: 'pn-smfm74', label: 'SMFM Consult Series 74: Cell-free DNA screening for aneuploidies, updated guidance, 18 November 2025', year: 2025, url: 'https://www.smfm.org/professionals/publications-clinical-guidelines/2025/society-maternal-fetal-medicine-consult-series-74cell-free-dna-screening-aneuploidies-updated' },
  { id: 'pn-smfmnews', label: 'SMFM: A brief guide to the updated prenatal genetic screening recommendations, 1 December 2025', year: 2025, url: 'https://www.smfm.org/news/a-brief-guide-to-smfms-updated-prenatal-genetic-screening-recommendations' },
  { id: 'pn-cuckle20', label: 'Cuckle H, Morris J. Maternal age in the epidemiology of common autosomal trisomies. Prenat Diagn 2020', year: 2020, url: 'https://openaccess.sgul.ac.uk/112460/6/pd.5840.pdf' },
  { id: 'pn-cdph', label: 'California Department of Public Health prenatal screening provider handbook, appendix D: midtrimester risk of trisomy 21, 18 and 13 by maternal age', year: 2024, url: 'https://www.cdph.ca.gov/Programs/CFH/DGDS/CDPH%20Document%20Library/PNS%20Documents/Provider_Handbook_Appendix_D.pdf' },
  { id: 'pn-ff21', label: 'Caldwell S and others. Not all low fetal fraction cell-free DNA screening failures are at increased risk for aneuploidy. Prenat Diagn 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8596865' },
  { id: 'pn-acmg21', label: 'Gregg AR and others. Screening for autosomal recessive and X-linked conditions during pregnancy and preconception: ACMG practice resource, 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8488021' },
  { id: 'pn-aafp20', label: 'Fetal aneuploidy: screening and diagnostic testing. Am Fam Physician 2020', year: 2020, url: 'https://www.aafp.org/pubs/afp/issues/2020/0415/p481.html' },
  { id: 'pn-salomon19', label: 'Salomon LJ and others. Risk of miscarriage following amniocentesis or chorionic villus sampling: systematic review and meta-analysis. Ultrasound Obstet Gynecol 2019', year: 2019, url: 'https://www.ultraheli.ee/bw_client_files/ultraheli/public/img/File/Risk_of_miscarriage_following_amniocentesis_or_chorionic_villus_sampling.pdf' },
  { id: 'pn-isuog22', label: 'ISUOG practice guidelines (updated): performance of the routine mid-trimester fetal ultrasound scan. Ultrasound Obstet Gynecol 2022', year: 2022, url: 'https://isuog.org/asset/4E2ED89E-FA8A-42C2-9C0929CD89CB58FF' },
  { id: 'pn-nhsnt', label: 'NHS Genomics Education Programme: nuchal translucency', year: 2026, url: 'https://www.genomicseducation.hee.nhs.uk/genotes/knowledge-hub/nuchal-translucency/' },
  { id: 'pn-nt30', label: 'Nuchal translucency of 3.0 to 3.4 mm: an indication for NIPT or microarray? Cohort analysis and literature review. Acta Obstet Gynecol Scand 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7318216' },
  { id: 'pn-smfm57', label: 'SMFM Consult Series 57: Evaluation and management of isolated soft ultrasound markers for aneuploidy in the second trimester, 2021', year: 2021, url: 'https://publications.smfm.org/publications/394-society-for-maternal-fetal-medicine-consult-series-57/' },
  { id: 'pn-pllr', label: 'FDA: Pregnancy and Lactation Labeling Rule, final rule, in force 30 June 2015', year: 2015, url: 'https://www.fda.gov/drugs/labeling-information-drug-products/pregnancy-and-lactation-labeling-drugs-final-rule' },
  { id: 'pn-vpa', label: 'FDA label: valproate sodium and divalproex, sections 5.3, 5.4 and 8.1', year: 2021, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2021/018723s065lbl.pdf' },
  { id: 'pn-eurap', label: 'Tomson T and others. Comparative risk of major congenital malformations with eight different antiepileptic drugs (EURAP). Lancet Neurol 2018', year: 2018, url: 'https://doi.org/10.1016/S1474-4422(18)30107-8' },
  { id: 'pn-eurapdose', label: 'EURAP dose-dependent malformation rates (Tomson 2018, table 3)', year: 2018, url: 'https://air.unimi.it/retrieve/dfa8b99b-4689-748b-e053-3a05fe0a3a96/ComparativeRiskMajorCongenital_2018.pdf' },
  { id: 'pn-isotret', label: 'FDA label: isotretinoin, boxed warning and sections 8.1 and 8.3, 2026', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/021951s029lbl.pdf' },
  { id: 'pn-ipledge', label: 'FDA: iPLEDGE Risk Evaluation and Mitigation Strategy, modifications in force 15 November 2026', year: 2026, url: 'https://www.fda.gov/drugs/postmarket-drug-safety-information-patients-and-providers/ipledge-risk-evaluation-and-mitigation-strategy-rems' },
  { id: 'pn-warf', label: 'Anticoagulation in pregnancy with mechanical heart valves: single-centre cohort, 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7018124', note: 'dose-dependent warfarin embryopathy figures quoted there; row reused from verified-md.md' },
  { id: 'pn-terato', label: 'Abadie D and others. Teratogenic effects of leflunomide, isotretinoin, thalidomide, warfarin, tetracycline and ACE inhibitors. Cureus 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10786328' },
  { id: 'pn-mtx', label: 'FDA label: methotrexate tablets, sections 4, 5.1, 8.1 and 8.3, 2026', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/008085s072lbl.pdf' },
  { id: 'pn-myco', label: 'FDA: Mycophenolate Risk Evaluation and Mitigation Strategy, August 2024', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/rems/Mycophenolate_2024_08_13_REMS_Full.pdf' },
  { id: 'pn-lithium', label: 'Patorno E and others. Lithium use in pregnancy and the risk of cardiac malformations. N Engl J Med 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5667676' },
  { id: 'pn-nsaid', label: 'FDA drug safety communication: avoid NSAIDs in pregnancy at 20 weeks or later, 2020', year: 2020, url: 'https://www.fda.gov/drugs/drug-safety-and-availability/fda-recommends-avoiding-use-nsaids-pregnancy-20-weeks-or-later-because-they-can-result-low-amniotic' },
  { id: 'pn-ssri', label: 'SMFM: Getting the facts straight on pregnancy, depression and SSRIs, 3 September 2025', year: 2025, url: 'https://www.smfm.org/news/getting-the-facts-straight--pregnancy-depression-and-ssris' },
  { id: 'pn-fasd', label: 'CDC: Data and statistics on fetal alcohol spectrum disorders', year: 2026, url: 'https://cdc.gov/fasd/data/index.html' },
  { id: 'pn-oud', label: 'Suarez EA and others. Buprenorphine versus methadone for opioid use disorder in pregnancy. N Engl J Med 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9873239' },
  { id: 'pn-apap', label: 'D\'Antonio F and others. Prenatal paracetamol exposure and child neurodevelopment: systematic review and meta-analysis, 2026 (AFP POEM summary)', year: 2026, url: 'https://www.aafp.org/afp/2026/1000/poems-prenatal-acetaminophen-child-neurodevelopmental-disorders' },
  { id: 'pn-acogapap', label: 'ACOG statement on acetaminophen in pregnancy, 22 September 2025', year: 2025, url: 'https://nola.gov/next/health-department/news/2025-09-22-acog-affirms-safety-and-benefits-of-acetaminophen-during-pregnancy/', note: 'ACOG press statement reproduced on a public health department page' },
  { id: 'pn-fdaapap', label: 'FDA begins a label change for acetaminophen in pregnancy, 22 September 2025', year: 2025, url: 'https://contemporaryobgyn.net/view/fda-pushes-label-change-for-acetaminophen-in-pregnancy-approves-leucovorin-calcium-for-cfd', note: 'news report; the FDA notice itself was not opened' },
  { id: 'pn-cannabis', label: 'ACOG Clinical Consensus 10: Cannabis use during pregnancy and lactation, October 2025', year: 2025, url: 'https://www.contemporaryobgyn.net/view/faq-acog-cannabis-use-pregnancy-lactation-screening', note: 'the ACOG document is not open; recommendations read in a published summary' },
  { id: 'pn-cdcsmoke', label: 'CDC Tips From Former Smokers: smoking during pregnancy', year: 2026, url: 'https://www.cdc.gov/tobacco/campaign/tips/diseases/pregnancy.html' },
  { id: 'pn-lowe19', label: 'Lowe SA. Diagnostic imaging in pregnancy: making informed decisions. Obstet Med 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6734637' },
  { id: 'pn-acog723', label: 'ACOG Committee Opinion 723: Guidelines for diagnostic imaging during pregnancy and lactation, 2017', year: 2017, url: 'https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2017/10/guidelines-for-diagnostic-imaging-during-pregnancy-and-lactation', note: 'page not opened; the 50 mGy level and the study doses were confirmed from Lowe 2019' },
];

/* ───────────────────────── 1. preg-physiology ───────────────────────── */

const T_PHYS: Topic = {
  id: 'preg-physiology',
  name: 'How pregnancy changes the body',
  short: 'Physiology',
  pillar: 'prenatal',
  hue: 330,
  icon: 'Activity',
  oneLiner: 'Every number moves, and the direction is predictable: more volume, less resistance, faster filtration, faster clotting.',
  bigIdeas: [
    'Plasma volume rises faster than red cell mass, so the hemoglobin concentration falls while total oxygen-carrying capacity rises.',
    'Resistance falls before output peaks, so blood pressure is lowest in mid-pregnancy and 120/80 mm Hg at 20 weeks is relatively high.',
    'Filtration rises by about half, so a creatinine that reads normal on a non-pregnant report can mean kidney injury.',
    'Ventilation rises through tidal volume, so a pCO2 of 40 mm Hg means respiratory failure, and a pregnant patient desaturates within seconds of apnea.',
    'Clotting factors rise and protein S falls: the system is primed to survive placental separation, and to throw clots.',
    'The placenta is both a low-resistance shunt and a selective barrier: size, charge, lipid solubility and efflux pumps decide what reaches the fetus.',
  ],
  tools: ['preg-labs', 'body-curves', 'placenta-transfer'],
  facts: [
    {
      title: 'The words on every chart',
      body: '- **Gravidity**: number of pregnancies, this one included. **Parity**: births after 20 weeks. Written as G3P2, or in four parts (term, preterm, abortions, living), so G4 P2-1-0-3 means two term births, one preterm, no losses and three living children.\n- **Gestational age** is counted from the first day of the last menstrual period; **conceptional age** is 2 weeks less. A "6-week pregnancy" holds a 4-week embryo.\n- Trimesters: first to 13+6, second 14+0 to 27+6, third from 28+0.\n- Birth is **preterm** before 37+0, **late preterm** 34+0 to 36+6, **early term** 37+0 to 38+6, **full term** 39+0 to 40+6, **late term** 41+0 to 41+6 and **post term** from 42+0.',
      src: ['pn-msdga', 'pn-acog700'],
      varies: true,
    },
    {
      title: 'Blood volume: the planned dilution',
      body: 'Plasma volume rises about 50% by 34 weeks and red cell mass by less, so the hemoglobin concentration falls. Iron requirement doubles to triples.\n- Hemoglobin runs 11.6 to 13.9 g/dL in the first trimester and 9.5 to 15.0 g/dL in the third (95 to 150 g/L).\n- The extra 1,100 to 1,600 mL is the reserve that lets a woman lose 500 mL at birth with no change in pulse, and the reason the signs of hemorrhage appear late.\n- Dilution never excuses a low ferritin: the anemia cut-offs of 11, 10.5 and 11 g/dL by trimester and iron treatment are taught with maternal disease.',
      src: ['pn-somapillay', 'pn-markanovic'],
    },
    {
      title: 'The heart: output up, resistance down',
      body: '- Cardiac output rises 20% by 8 weeks and about 40% in all, peaking at 20 to 28 weeks: stroke volume first, then heart rate, up 10 to 20 beats/min.\n- Systemic vascular resistance falls 25 to 30%, so blood pressure drops through the first and second trimesters and returns to baseline in the third.\n- Labor adds 15% in the first stage and 50% in the second. The hour after birth is the peak of the whole pregnancy, 60 to 80% above baseline, as the contracting uterus returns its blood to the circulation.\n- A soft systolic flow murmur, a third heart sound and a displaced apex are normal. A diastolic murmur, a loud or radiating systolic murmur, orthopnea or exertional syncope are not.',
      src: ['pn-somapillay'],
    },
    {
      title: 'Aortocaval compression',
      body: 'From about 20 weeks the uterus compresses the inferior vena cava in the supine position, cutting venous return and cardiac output by up to a third. Supine hypotensive syndrome is pallor, nausea, sweating and hypotension that resolves on turning.\n- Nurse and resuscitate in left lateral tilt, or displace the uterus manually during chest compressions.\n- It also explains why neuraxial anesthesia, which removes the sympathetic compensation, drops the pressure so quickly.',
      src: ['pn-somapillay'],
    },
    {
      title: 'Lungs: more air, less reserve',
      body: '- Minute ventilation rises 40 to 50%, almost entirely through tidal volume; the respiratory rate hardly changes.\n- The result is a compensated respiratory alkalosis: pCO2 falls to 28 to 32 mm Hg, bicarbonate to 18 to 22 mEq/L, pH runs 7.40 to 7.47 and pO2 rises to 100 to 104 mm Hg.\n- Oxygen consumption rises 20% while functional residual capacity falls, so apnea causes desaturation within seconds. Preoxygenate before intubation and expect a difficult airway.\n- Breathlessness of pregnancy is present at rest, comes on gradually and does not stop the patient talking or walking. Sudden breathlessness, chest pain, hypoxia or a cough are something else.',
      src: ['pn-somapillay', 'pn-markanovic'],
    },
    {
      title: 'Kidneys: a new baseline',
      body: '- Renal plasma flow rises 50 to 85% and glomerular filtration 40 to 65%; creatinine falls to a mean near 0.5 mg/dL (44 umol/L), and urea falls with it.\n- About 90% of women with normal blood glucose excrete 1 to 10 g of glucose a day, so glycosuria does not diagnose diabetes.\n- Protein excretion rises but stays under 300 mg/day. From 300 mg/day, or a protein to creatinine ratio of 0.3, it is proteinuria.\n- Progesterone and mechanical compression dilate the collecting systems, right more than left: physiological hydronephrosis, which raises the risk of pyelonephritis and makes imaging for stones harder to read.',
      src: ['pn-somapillay', 'pn-markanovic'],
    },
    {
      title: 'Clotting: primed to stop bleeding, primed to clot',
      body: '- Fibrinogen rises up to 50%, to 301 to 696 mg/dL in the third trimester, and factors VII, VIII, IX, X and XII rise with it.\n- Free protein S falls steeply, to 16 to 42% by the third trimester, so testing for protein S deficiency during pregnancy or on estrogen gives a false answer.\n- D-dimer rises through pregnancy, so the usual exclusion threshold does not apply: image rather than reassure.\n- Platelets drift down, and 5 to 10% of women reach 100 to 150 x10^9/L at term. Below 100 x10^9/L, look for another cause.\n- In a bleeding patient a fibrinogen of 250 mg/dL is relative hypofibrinogenemia and predicts severe hemorrhage.',
      src: ['pn-somapillay', 'pn-markanovic'],
    },
    {
      title: 'Liver, gut and the rest',
      body: '- Alkaline phosphatase doubles or triples, to as much as 229 U/L, because the placenta makes its own heat-stable isoenzyme. Transaminases do not rise at all, so any raised ALT or AST is pathological.\n- Albumin falls to 2.3 to 4.2 g/dL by dilution, which lowers oncotic pressure, explains dependent edema and makes pulmonary edema easy to provoke with fluids.\n- Progesterone relaxes the lower esophageal sphincter and slows the gut: reflux and constipation are near universal, and biliary stasis raises the risk of gallstones.\n- Bile acids and itch belong to cholestasis, not to normal pregnancy.',
      src: ['pn-markanovic', 'pn-somapillay'],
    },
    {
      title: 'Fuel: insulin resistance by design',
      body: '- Placental hormones produce insulin resistance that begins in the second trimester and peaks in the third, pushing glucose across to the fetus after meals. Fasting glucose falls while post-meal glucose rises.\n- Total cholesterol and triglycerides rise, LDL by about 50% at term. This is physiological and is not treated in pregnancy.\n- Fasting is poorly tolerated: ketosis appears quickly, and with a bicarbonate of 18 to 22 mEq/L there is little buffer, so diabetic ketoacidosis arrives faster and at lower glucose levels than outside pregnancy.',
      src: ['pn-somapillay'],
    },
    {
      title: 'Thyroid and calcium',
      body: '- hCG weakly stimulates the TSH receptor, so TSH dips in the first trimester; thyroxine-binding globulin rises, so total T4 rises while free T4 stays near normal. Published pregnancy ranges differ (about 0 to 5.5 mU/L in the first trimester and 0.5 to 3.5 later in one cohort), so use the assay-specific or local range rather than one number.\n- Iodine requirement rises to 220 mcg a day.\n- The fetus needs about 30 g of calcium. Intestinal absorption doubles from 12 weeks, total serum calcium falls with albumin and ionized calcium does not change, so correct for albumin before calling a pregnant patient hypocalcemic.',
      src: ['pn-somapillay', 'pn-lpi', 'pn-markanovic'],
    },
    {
      title: 'The placenta: shunt, barrier and endocrine organ',
      body: 'Trophoblast invades the spiral arteries and converts them into wide, low-resistance channels, which is why uterine blood flow reaches several hundred millilitres a minute at term and why the whole maternal circulation is vasodilated.\n- Transfer is mostly passive diffusion. A drug under 500 Da, lipid soluble, un-ionized and poorly protein bound crosses freely; above 1,000 Da it essentially does not, which is why heparin (about 15,000 Da) and insulin (5,808 Da) stay maternal.\n- The syncytiotrophoblast has no gaps between its cells, so there is no paracellular route, and P-glycoprotein and BCRP actively pump some small molecules back toward the mother.\n- Placental 11-beta-hydroxysteroid dehydrogenase 2 inactivates prednisolone but not betamethasone or dexamethasone: that one enzyme is why the first treats the mother and the second treats the fetal lung.',
      src: ['pn-transfer', 'pn-somapillay'],
    },
    {
      title: 'Antibody transfer, and why vaccine timing matters',
      body: 'IgG is far too large to diffuse, yet it crosses in bulk because the FcRn receptor carries it actively.\n- Transfer starts at about 13 weeks and rises exponentially: fetal IgG is around 10% of the maternal level at 17 to 22 weeks, 50% at 28 to 32, and 20 to 30% **above** maternal at term.\n- IgG1 transfers best and IgG2 worst.\n- This single curve explains why Tdap is given at 27 to 36 weeks and the RSV vaccine at 32 to 36, why a preterm newborn starts life with less antibody, and why maternal red cell antibodies cause hemolytic disease of the fetus and newborn.',
      src: ['pn-igg'],
      updated: 'Updated 2025',
    },
    {
      title: 'Normal symptom or warning sign',
      body: '- **Normal**: nausea in the first trimester, breathlessness at rest, palpitations, dependent edema, reflux, constipation, backache, Braxton Hicks contractions, nasal congestion, carpal tunnel symptoms.\n- **Not normal, and worth a same-day assessment**: headache with visual change, epigastric or right upper quadrant pain, sudden or severe swelling of the face and hands, vaginal bleeding, leaking fluid, regular painful contractions before 37 weeks, reduced fetal movement, fever, dysuria with flank pain, calf swelling, chest pain, syncope.\n- The overlap is the hazard: both lists contain breathlessness, swelling and abdominal discomfort, so the questions that separate them are about speed of onset, severity and what came with them.',
      src: ['pn-somapillay', 'pn-aafpmyths'],
    },
  ],
  traps: [
    'Calling a creatinine of 1.0 mg/dL normal at 32 weeks: it is nearly double the pregnant baseline and meets the preeclampsia severe-feature threshold at 1.1.',
    'Taking reassurance from a pCO2 of 40 mm Hg in a breathless patient. That is a failing respiratory system, not a normal gas.',
    'Treating a white cell count of 15 x10^9/L at term as infection.',
    'Testing protein S, or using the standard D-dimer cut-off, during pregnancy.',
    'Calling a raised ALT physiological because the alkaline phosphatase is up too: only the alkaline phosphatase is placental.',
    'Laying a 30-week patient flat for a procedure and then being surprised by the hypotension.',
  ],
};

const Q_PHYS: Question[] = [
  {
    id: 'preg-physiology-1', topic: 'preg-physiology',
    stem: 'A woman at 32 weeks has a creatinine of 1.0 mg/dL. Her value at 9 weeks was 0.55 mg/dL. She feels well and her blood pressure is 118/72 mm Hg.',
    choices: ['Normal as long as proteinuria is absent', 'Normal for the third trimester, repeat at term', 'Nearly double her baseline: investigate today', 'Expected because muscle mass rises in pregnancy'],
    answer: 2,
    why: 'Glomerular filtration rises 40 to 65%, so the third-trimester range is about 0.62 to 0.83 mg/dL and the mean is near 0.5. A value of 1.0 mg/dL reads normal on a non-pregnant report, which is exactly why it gets missed; against her own first-trimester value it is nearly a doubling and needs assessment now. Muscle mass does not drive creatinine up in pregnancy, and the absence of proteinuria does not make a rising creatinine benign.',
    src: ['pn-somapillay', 'pn-markanovic'],
  },
  {
    id: 'preg-physiology-2', topic: 'preg-physiology',
    stem: 'Which single change best explains why a pregnant patient desaturates within seconds of apnea during intubation?',
    choices: ['Lower hemoglobin concentration from dilution', 'A compensated respiratory alkalosis', 'Raised cardiac output and heart rate', 'Higher minute ventilation with a lower pCO2', 'Lower functional residual capacity'],
    answer: 4,
    why: 'The diaphragm is displaced upward so functional residual capacity falls, while oxygen consumption rises about 20%: a smaller oxygen store is emptied faster. Higher minute ventilation and the resulting alkalosis raise the arterial pO2 rather than shortening the safe apnea time, the hemoglobin fall is dilutional and modest, and a higher cardiac output improves delivery.',
    src: ['pn-somapillay'],
  },
  {
    id: 'preg-physiology-3', topic: 'preg-physiology',
    stem: 'A patient at 36 weeks has platelets of 118 x10^9/L with normal blood pressure, no proteinuria and a normal blood film. Earlier counts were 190 and 150 x10^9/L.',
    choices: ['Thrombotic thrombocytopenic purpura', 'Immune thrombocytopenia until proven otherwise', 'Gestational thrombocytopenia', 'Preeclampsia with severe features'],
    answer: 2,
    why: 'Platelets fall progressively in normal pregnancy and 5 to 10% of women reach 100 to 150 x10^9/L by term with nothing else abnormal, which is gestational thrombocytopenia. Immune thrombocytopenia usually appears earlier or in a prior history and often runs lower, preeclampsia requires hypertension, and a thrombotic microangiopathy would show hemolysis on the film. A count below 100 x10^9/L would take this out of the gestational category.',
    src: ['pn-markanovic', 'pn-somapillay'],
  },
  {
    id: 'preg-physiology-4', topic: 'preg-physiology',
    stem: 'Why is betamethasone, rather than prednisolone, used for fetal lung maturity?',
    choices: ['It is less protein bound in maternal plasma', 'It is not a P-glycoprotein substrate', 'It is smaller and therefore crosses more readily', 'It escapes placental inactivation', 'It is actively transported by FcRn'],
    answer: 3,
    why: 'Both steroids are small and lipid soluble enough to diffuse across, but placental 11-beta-hydroxysteroid dehydrogenase 2 inactivates prednisolone so that only about a tenth reaches the fetus, while betamethasone and dexamethasone escape the enzyme and reach the fetal lung. FcRn carries IgG rather than steroids, and the differences in size, binding and efflux between these two drugs are too small to explain the clinical split.',
    src: ['pn-transfer'],
  },
  {
    id: 'preg-physiology-5', topic: 'preg-physiology',
    stem: 'A woman asks why her anticoagulant has to be injected instead of taken by mouth like warfarin. The most accurate single answer is that heparin:',
    choices: ['is cleared by the placenta before it reaches the fetus', 'is about 15,000 Da and does not cross the placenta', 'is pumped back by P-glycoprotein in the trophoblast', 'is too protein bound to leave the maternal circulation'],
    answer: 1,
    why: 'Molecular weight is the decisive property: drugs under 500 Da diffuse freely, those over 1,000 Da essentially do not, and heparins sit at about 15,000 Da. Placental metabolism and efflux pumps act on small molecules rather than on a large polysaccharide, and protein binding changes the free fraction rather than the ability to cross.',
    src: ['pn-transfer'],
  },
  {
    id: 'preg-physiology-6', topic: 'preg-physiology',
    stem: 'When is cardiac output highest in pregnancy and the puerperium?',
    choices: ['20 to 28 weeks', 'At 36 weeks, when plasma volume peaks', 'During the first stage of labor', 'During the second stage of labor', 'Within about an hour of delivery'],
    answer: 4,
    why: 'Output rises about 40% by 20 to 28 weeks, climbs a further 15% in the first stage and 50% in the second, and reaches its maximum of 60 to 80% above baseline in the hour after birth as the contracted uterus returns its blood to the circulation. That autotransfusion is when a woman with mitral stenosis or a cardiomyopathy decompensates, which is why monitoring continues past delivery.',
    src: ['pn-somapillay'],
  },
  {
    id: 'preg-physiology-7', topic: 'preg-physiology',
    stem: 'Which result at 30 weeks is physiological rather than pathological?',
    choices: ['Urine protein 420 mg in 24 hours', 'Platelets 86 x10^9/L', 'Fibrinogen 180 mg/dL', 'ALT 60 U/L', 'Alkaline phosphatase 190 U/L'],
    answer: 4,
    why: 'The placenta makes a heat-stable alkaline phosphatase isoenzyme, so the total doubles or triples and 190 U/L is expected in the third trimester. Transaminases do not rise in normal pregnancy, protein above 300 mg/day is proteinuria, a platelet count under 100 x10^9/L is not gestational thrombocytopenia, and fibrinogen rises rather than falls, so 180 mg/dL against a range of 301 to 696 mg/dL is frankly low.',
    src: ['pn-markanovic'],
  },
];

const F_PHYS: Flashcard[] = [
  { id: 'fc-preg-physiology-1', topic: 'preg-physiology', front: 'Plasma volume change in pregnancy, and by when', back: 'Up about 50%, most of it by 34 weeks. Red cell mass rises less, so the hemoglobin concentration falls.' },
  { id: 'fc-preg-physiology-2', topic: 'preg-physiology', front: 'Cardiac output: how much, when, and by what mechanism', back: 'Up 20% by 8 weeks and about 40% overall, peaking at 20 to 28 weeks; stroke volume first, then heart rate up 10 to 20 beats/min.' },
  { id: 'fc-preg-physiology-3', topic: 'preg-physiology', front: 'Systemic vascular resistance in pregnancy', back: 'Falls 25 to 30%, which is why blood pressure dips in the first and second trimesters and returns to baseline in the third.' },
  { id: 'fc-preg-physiology-4', topic: 'preg-physiology', front: 'Normal arterial blood gas at 30 weeks', back: 'pH 7.40 to 7.47, pCO2 28 to 32 mm Hg, pO2 100 to 104 mm Hg, bicarbonate 18 to 22 mEq/L: a compensated respiratory alkalosis.' },
  { id: 'fc-preg-physiology-5', topic: 'preg-physiology', front: 'Mean creatinine in pregnancy', back: 'About 0.5 mg/dL (44 umol/L); the third-trimester range is 0.62 to 0.83 mg/dL. Filtration rises 40 to 65%.' },
  { id: 'fc-preg-physiology-6', topic: 'preg-physiology', front: 'Which clotting tests are uninterpretable in pregnancy, and why', back: 'Protein S activity, because free protein S falls to 16 to 42% by the third trimester, and D-dimer, because it rises with gestation so the exclusion cut-off fails.' },
  { id: 'fc-preg-physiology-7', topic: 'preg-physiology', front: 'Which liver test rises physiologically, and which never does', back: 'Alkaline phosphatase rises two to three times from the placental isoenzyme. ALT and AST do not rise: any elevation is pathological.' },
  { id: 'fc-preg-physiology-8', topic: 'preg-physiology', front: 'Four properties that let a drug cross the placenta', back: 'Under 500 Da, lipid soluble, un-ionized at pH 7.4 and poorly protein bound. Above 1,000 Da it essentially does not cross, and P-glycoprotein or BCRP can pump small molecules back.' },
  { id: 'fc-preg-physiology-9', topic: 'preg-physiology', front: 'Timing of placental IgG transfer', back: 'Starts about 13 weeks and rises exponentially: about 10% of the maternal level at 17 to 22 weeks, 50% at 28 to 32, and 20 to 30% above maternal at term.' },
  { id: 'fc-preg-physiology-10', topic: 'preg-physiology', front: 'Supine hypotensive syndrome', back: 'From about 20 weeks the uterus compresses the vena cava when supine, cutting venous return and output by up to a third. Manage with left lateral tilt or manual uterine displacement.' },
];

const C_PHYS: CaseFile[] = [
  {
    id: 'case-preg-physiology-1', topic: 'preg-physiology',
    title: 'Breathless at 31 weeks',
    setting: 'Emergency department, a first pregnancy at 31+2',
    steps: [
      {
        prompt: 'She has felt breathless for three weeks, worse lying down, with no chest pain or cough, and she walked in from the car park. Observations and a blood gas are back. What do you make of the numbers?',
        data: [
          { label: 'Respiratory rate', value: '18/min' },
          { label: 'Oxygen saturation', value: '98% on air' },
          { label: 'pH', value: '7.45' },
          { label: 'pCO2', value: '29 mm Hg', flag: 'low' },
          { label: 'Bicarbonate', value: '19 mEq/L', flag: 'low' },
          { label: 'Hemoglobin', value: '10.4 g/dL', flag: 'low' },
        ],
        choices: [
          { text: 'Acute hyperventilation from anxiety, needing reassurance only', feedback: 'The gas is normal for pregnancy rather than evidence of acute hyperventilation, and that label closes the assessment before the hemoglobin has been dealt with.' },
          { text: 'Early respiratory failure', feedback: 'Failure would show a pCO2 rising toward 40 mm Hg, which in pregnancy is the dangerous value.' },
          { text: 'The expected compensated respiratory alkalosis of pregnancy', correct: true, feedback: 'Right. pCO2 28 to 32 mm Hg with a bicarbonate of 18 to 22 mEq/L and a pH up to 7.47 is the normal pregnant gas, driven by a 40 to 50% rise in minute ventilation.' },
          { text: 'Metabolic acidosis with respiratory compensation', feedback: 'The pH is alkalotic, so the primary problem is not acidosis. The low bicarbonate is renal compensation for the chronically low pCO2.' },
        ],
      },
      {
        prompt: 'Her hemoglobin is 10.4 g/dL. How do you read it at 31 weeks?',
        data: [{ label: 'Hemoglobin', value: '10.4 g/dL', flag: 'low' }, { label: 'MCV', value: '76 fL', flag: 'low' }, { label: 'Ferritin', value: '7 ng/mL', flag: 'low' }],
        choices: [
          { text: 'Iron deficiency anemia: treat it', correct: true, feedback: 'Correct. Hemodilution and iron deficiency coexist constantly in pregnancy, and the MCV and ferritin separate them. Iron requirement doubles to triples, and treatment builds her reserve before delivery.' },
          { text: 'Thalassemia trait, so no iron', feedback: 'Trait would not empty the ferritin. A ferritin of 7 ng/mL means absent stores whatever else coexists.' },
          { text: 'Transfuse two units of red cells', feedback: 'She is well and ambulant with a hemoglobin above 10 g/dL: iron, not blood.' },
          { text: 'Physiological dilution, no action needed', feedback: 'Dilution explains part of the fall, but it does not make the cells small or empty the ferritin.' },
        ],
      },
      {
        prompt: 'While you take the history she becomes pale and nauseated lying flat on the trolley, with a blood pressure of 86/48 mm Hg. What now?',
        data: [{ label: 'Blood pressure, supine', value: '86/48 mm Hg', flag: 'low' }, { label: 'Heart rate', value: '104/min', flag: 'high' }],
        choices: [
          { text: 'Turn her onto her left side', correct: true, feedback: 'Yes. From about 20 weeks the uterus compresses the vena cava when supine, and output can fall by a third. The pressure recovers within a minute of turning.' },
          { text: 'Give a one litre fluid bolus', feedback: 'Volume does not relieve mechanical obstruction of the vena cava, and with a low albumin and oncotic pressure aggressive fluids invite pulmonary edema.' },
          { text: 'Start a vasopressor', feedback: 'A posture-related fall that reverses on turning needs a change of position, not a pressor.' },
          { text: 'Arrange an urgent echocardiogram', feedback: 'Reasonable later if symptoms persist, but it does not address what is happening on the trolley now.' },
        ],
      },
      {
        prompt: 'She asks whether the breathlessness means something is wrong with the baby. What do you tell her, and what do you do about the symptom?',
        choices: [
          { text: 'Advise bed rest until delivery', feedback: 'Bed rest is not recommended for any indication in pregnancy, and it adds thrombotic risk to an already prothrombotic state.' },
          { text: 'Explain the physiology and treat the iron', correct: true, feedback: 'Right. Maternal pO2 is higher than usual rather than lower, and the rise in ventilation is progesterone-driven. The iron deficiency is the finding that affects both of them.' },
          { text: 'Order serial growth scans for the breathlessness', feedback: 'Normal breathlessness of pregnancy carries no fetal implication and is not an indication for growth surveillance.' },
          { text: 'Start supplemental oxygen at home', feedback: 'Her saturation is 98% and her pO2 is higher than it would be outside pregnancy, so oxygen adds nothing.' },
        ],
      },
    ],
    takeaway: 'The pregnant normal range is a different range. A pCO2 of 29 mm Hg and a hemoglobin of 10.4 g/dL both look abnormal and only one of them is: read every value against the pregnancy range, then look for what dilution cannot explain.',
    src: ['pn-somapillay', 'pn-markanovic'],
  },
  {
    id: 'case-preg-physiology-2', topic: 'preg-physiology',
    title: 'Two steroids, two jobs',
    setting: 'Labor and delivery, 29+4, lupus on prednisolone, threatened preterm birth',
    steps: [
      {
        prompt: 'She takes prednisolone 15 mg daily for lupus, and the team plans antenatal corticosteroids for fetal lung maturity. Does her prednisolone count toward that?',
        choices: [
          { text: 'Yes, because all glucocorticoids cross freely', feedback: 'They all diffuse across, but only some survive the trip. The enzyme, not the membrane, is the barrier here.' },
          { text: 'Only if she has taken it for more than 48 hours', feedback: 'Duration does not change which molecule the enzyme recognises.' },
          { text: 'No: the placenta inactivates prednisolone', correct: true, feedback: 'Correct. Roughly a tenth of a prednisolone dose reaches the fetus, so it treats the mother and does nothing for the fetal lung.' },
          { text: 'Yes, at an equivalent dose the effect is the same', feedback: 'Dose equivalence is a maternal pharmacology idea; the placental enzyme destroys prednisolone selectively.' },
        ],
      },
      {
        prompt: 'Which agent would you give for fetal benefit at 29+4?',
        choices: [
          { text: 'Intravenous hydrocortisone', feedback: 'Hydrocortisone is extensively inactivated by the same enzyme and is used for maternal adrenal cover, not fetal maturity.' },
          { text: 'Double the prednisolone', feedback: 'More substrate for an enzyme that destroys it delivers no active drug to the fetus, and it worsens maternal glucose and infection risk.' },
          { text: 'Prednisolone with a single dose of betamethasone', feedback: 'The prednisolone adds nothing fetal, and the betamethasone course should be completed rather than truncated.' },
          { text: 'Betamethasone, two doses 24 hours apart', correct: true, feedback: 'Betamethasone and dexamethasone escape the placental enzyme and reach the fetal lung. The timing and the rules on repeat courses are taught with preterm birth.' },
        ],
      },
      {
        prompt: 'She also takes hydroxychloroquine and asks whether that reaches the baby.',
        choices: [
          { text: 'It crosses, and it is continued anyway', correct: true, feedback: 'Right. Crossing the placenta is not the same as being harmful: hydroxychloroquine crosses and is one of the drugs that should be continued through pregnancy.' },
          { text: 'It does not cross, so it is safe', feedback: 'It does cross. The reason to continue it is the balance of benefit and harm, not an absence of transfer.' },
          { text: 'Stop it for the first trimester and restart later', feedback: 'Interrupting it causes flares, and a flare is worse for the pregnancy than the drug.' },
          { text: 'Switch to methotrexate for better control', feedback: 'Methotrexate is contraindicated in pregnancy for non-cancer indications: miscarriage in 42% of exposed pregnancies at low dose, and major defects in 2.9% of live births.' },
        ],
      },
      {
        prompt: 'The newborn arrives at 30+1 and the neonatal team asks which maternal factors matter for its first days.',
        data: [{ label: 'Birth weight', value: '1,320 g' }, { label: 'Gestation', value: '30+1' }, { label: 'Maternal anti-Ro antibody', value: 'positive', flag: 'high' }],
        choices: [
          { text: 'The prednisolone will have suppressed the newborn adrenal axis', feedback: 'Little prednisolone reaches the fetus because of the placental enzyme, which is the point of this case.' },
          { text: 'The steroid course and the anti-Ro antibody', correct: true, feedback: 'Yes. Maternal IgG, anti-Ro included, crosses by FcRn transport, so the newborn\'s risk list is partly a copy of the mother\'s antibody profile. A 30-week infant also starts with less transferred antibody than a term infant.' },
          { text: 'Nothing: at 30 weeks the placenta has not transferred maternal antibody', feedback: 'Transfer starts around 13 weeks and reaches about half the maternal level by 28 to 32 weeks, so a 30-week newborn carries substantial maternal IgG.' },
          { text: 'Only the birth weight matters', feedback: 'Weight drives much of the care, but maternal antibody and drug exposure change what the team looks for.' },
        ],
      },
    ],
    takeaway: 'Placental pharmacology is practical: which steroid, which antibody and which drug reaches the fetus decides both the obstetric plan and the newborn problem list.',
    src: ['pn-transfer', 'pn-igg', 'pn-mtx'],
  },
];

/* ───────────────────────── 2. dating ───────────────────────── */

const T_DATE: Topic = {
  id: 'dating',
  name: 'Dating a pregnancy',
  short: 'Dating',
  pillar: 'prenatal',
  hue: 345,
  icon: 'Timer',
  oneLiner: 'One date, set once, as early as possible: every threshold in obstetrics is a function of gestational age.',
  bigIdeas: [
    'Gestational age runs from the last menstrual period, two weeks before conception, so the embryo is always two weeks younger than the pregnancy.',
    'The earliest accurate measurement wins, and once the due date is agreed it does not move.',
    'How far a scan must differ from the menstrual date before it overrides it depends on how early the scan was: 5 days at 8 weeks, 21 days at 28.',
    'Assisted reproduction gives an exact date, which no scan overrides.',
    'A pregnancy with no scan before 22+0 is suboptimally dated, and every later judgement about growth, induction and timing carries that uncertainty.',
    'Term is not a single day: outcomes differ between 37+0 and 39+0, which is why early, full, late and post term exist as separate words.',
  ],
  tools: ['edd-engine', 'fetal-timeline'],
  facts: [
    {
      title: 'Naegele\'s rule and what it assumes',
      body: 'Estimated due date = first day of the last menstrual period + 280 days (9 months and 7 days).\n- It assumes a 28-day cycle with ovulation on day 14, so each day of cycle length beyond 28 moves the date a day later and each day short moves it earlier.\n- Recall of the last period is often wrong, and bleeding in early pregnancy is easily mistaken for a period, which is why the rule is a starting point and not the answer.',
      src: ['pn-naegele', 'pn-acog700'],
    },
    {
      title: 'Crown-rump length: the most accurate measurement in obstetrics',
      body: 'Between 7 and 13+6 weeks a crown-rump length dates the pregnancy to within about 5 to 7 days.\n- Robinson and Fleming: gestational age in days = 8.052 x square root of (CRL in mm) + 23.73. A 30 mm length gives 67.8 days, that is 9+5.\n- INTERGROWTH-21st: 40.9041 + 3.21585 x square root of CRL + 0.348956 x CRL, valid for 15 to 95 mm and within a day of Robinson up to 80 mm.\n- Above 84 mm the measurement is no longer reliable: switch to head circumference and other biometry, which date to about 7 to 10 days in the second trimester and worse later.',
      src: ['pn-robinson', 'pn-ig21', 'pn-acog700'],
    },
    {
      title: 'When the scan overrides the period',
      body: 'Compare the scan date with the menstrual date and redate only if the difference exceeds the limit for the gestation at that scan.\n- Up to 8+6: more than 5 days\n- 9+0 to 15+6: more than 7 days\n- 16+0 to 21+6: more than 10 days\n- 22+0 to 27+6: more than 14 days\n- 28+0 and later: more than 21 days\nOnly the first scan of the pregnancy is used this way. Later scans measure growth, not age, and must not move the date.',
      src: ['pn-msdga', 'pn-acog700'],
    },
    {
      title: 'Assisted reproduction dates exactly',
      body: 'When the day of conception is known, the due date is conception + 266 days.\n- Day-5 blastocyst transfer: transfer date + 261 days. Day-3 transfer: + 263 days. Oocyte retrieval: + 266 days.\n- No ultrasound measurement overrides an IVF date, however different it looks. A scan that reads small is growth information, not dating information.',
      src: ['pn-msdga', 'pn-acog700'],
    },
    {
      title: 'Suboptimally dated pregnancy',
      body: 'A pregnancy with no ultrasound before 22+0 is suboptimally dated. Record it, because:\n- growth percentiles, the diagnosis of growth restriction and amniotic fluid thresholds all depend on the date;\n- so do the 39-week rule for elective birth, the thresholds for antenatal steroids and magnesium, and the definition of post term;\n- after a redate the old date keeps reappearing in referrals, so write the agreed date and the method beside it.',
      src: ['pn-acog700', 'pn-msdga'],
      varies: true,
    },
    {
      title: 'The vocabulary of term',
      body: '- **Preterm**: before 37+0. Extremely preterm before 28+0, very preterm 28+0 to 31+6, moderate 32+0 to 33+6, late preterm 34+0 to 36+6.\n- **Early term** 37+0 to 38+6, **full term** 39+0 to 40+6, **late term** 41+0 to 41+6, **post term** 42+0 and beyond.\n- These are not labels for their own sake: respiratory morbidity, feeding problems and neonatal unit admission all fall measurably between 37 and 39 weeks, which is why elective birth before 39+0 needs an indication.',
      src: ['pn-msdga'],
    },
    {
      title: 'The first trimester, week by week',
      body: '- 4 weeks: implantation complete, hCG detectable in blood.\n- 5 weeks: neural tube and heart tube form; gestational sac visible on transvaginal scan.\n- 6 weeks: cardiac activity about 110 beats/min and limb buds appear. The neural tube closes by day 28 after conception, which is 6 menstrual weeks.\n- 8 weeks: fingers and toes separate; the midgut herniates into the cord, which is normal until 12 weeks.\n- 10 weeks: the embryo becomes a fetus at 3.1 cm and about 35 g; chorionic villus sampling and cfDNA become possible.\n- 12 weeks: the kidneys make urine, the bladder is visible and major organogenesis is over.',
      src: ['pn-perinatology', 'pn-medline'],
    },
    {
      title: 'The second and third trimesters by the numbers',
      body: 'Average weight by menstrual week: 331 g at 20 weeks, 670 g at 24, 1,210 g at 28, 1,953 g at 32, 2,813 g at 36 and 3,435 g at 39.\n- Quickening is felt at about 18 to 20 weeks in a first pregnancy and earlier in later ones.\n- Meconium forms in the intestine by 22 weeks, and surfactant production becomes established between 27 and 30 weeks.\n- From 36 weeks the fetus gains 200 to 250 g a week, which is why a week either side of the due date changes the birth weight noticeably.',
      src: ['pn-perinatology', 'pn-medline'],
    },
    {
      title: 'Viability is a range, not a line',
      body: 'Survival to discharge in the US neonatal research network, 2013 to 2018, among all infants and among those actively treated at birth:\n- 22 weeks: 10.9% of all, 30.0% of those actively treated\n- 23 weeks: 49.4% and 55.8%\n- 24 weeks: 69.9% and 71.4%\n- 25 weeks: 79.2% and 79.9%\n- 26, 27 and 28 weeks: 87.6%, 90.3% and 94.0%\nThe gap at 22 weeks is a decision rather than a biological fact: it reflects how often active treatment was given. Counselling at the edge of viability uses local figures and the family\'s goals, and it depends entirely on the date being right.',
      src: ['pn-bell22'],
    },
    {
      title: 'What a dating scan also answers',
      body: 'The first scan is not only about the date:\n- viability and heart rate;\n- the number of fetuses and, in twins, chorionicity, which is far easier to establish before 14 weeks than after;\n- location, which separates an intrauterine pregnancy from an ectopic;\n- adnexal findings and uterine anomalies.\nChorionicity determines surveillance and risk in a twin pregnancy for the next six months, and the window to establish it reliably closes early.',
      src: ['pn-acog700', 'pn-isuog22'],
    },
    {
      title: 'Common dating errors',
      body: '- Redating off a third-trimester scan because the fetus measures small: that is growth restriction hidden by arithmetic.\n- Averaging the menstrual and scan dates. The rule is a choice between them, not a compromise.\n- Using the 28-day assumption in someone with 35-day cycles, which puts the pregnancy a week ahead of where it is.\n- Taking the date from an outside scan report without the measurement: a report stating "11 weeks" with no crown-rump length cannot be checked.\n- Changing the date at a later visit because a new calculation disagrees. Once it is set from the earliest adequate measurement, it stays.',
      src: ['pn-acog700', 'pn-msdga'],
    },
  ],
  traps: [
    'Redating at 32 weeks because the biometry is small: at that gestation the limit is 21 days, and the finding is growth, not age.',
    'Moving an IVF due date to match a scan.',
    'Measuring a crown-rump length above 84 mm and still using the CRL formula.',
    'Letting two due dates circulate in the chart after a redate.',
    'Forgetting that gestational age is two weeks ahead of conceptional age when discussing an exposure with a patient who counts from conception.',
  ],
};

const Q_DATE: Question[] = [
  {
    id: 'dating-1', topic: 'dating',
    stem: 'A patient is certain of her last period, which was 9 weeks and 2 days ago, and her cycles are 28 days. A scan today measures a crown-rump length consistent with 8+2.',
    choices: ['Keep the menstrual date', 'Average the two dates', 'Repeat the scan in two weeks before deciding', 'Redate to the scan, since ultrasound is more accurate'],
    answer: 0,
    why: 'At 9+0 to 15+6 the scan must differ from the menstrual date by more than 7 days before it takes over, and here the difference is exactly 7 days. Averaging is not part of the rule, and delaying the decision leaves two competing dates in the chart when the point is to settle the date at the first adequate measurement.',
    src: ['pn-msdga', 'pn-acog700'],
  },
  {
    id: 'dating-2', topic: 'dating',
    stem: 'A pregnancy follows a day-5 blastocyst transfer on 1 March. What is the estimated due date?',
    choices: ['Transfer plus 261 days', 'Transfer plus 266 days, as from retrieval', 'Transfer plus 275 days', 'Transfer plus 280 days'],
    answer: 0,
    why: 'The due date is conception plus 266 days, and a day-5 blastocyst has already used 5 of those days, so it is transfer plus 261. Adding 266 would be right from the day of oocyte retrieval, and 280 days belongs to the last menstrual period, which in a transfer cycle is not the relevant starting point.',
    src: ['pn-msdga', 'pn-acog700'],
  },
  {
    id: 'dating-3', topic: 'dating',
    stem: 'A crown-rump length of 30 mm corresponds to which gestational age by the Robinson and Fleming equation?',
    choices: ['7+6', '8+1', '9+5', '10+4', '11+2'],
    answer: 2,
    why: 'Gestational age in days = 8.052 x square root of CRL + 23.73; the square root of 30 is 5.48, giving 44.1 + 23.7 = 67.8 days, which is 9 weeks and 5 days. The INTERGROWTH equation gives 69.0 days for the same measurement, about a day apart, which is the agreement expected between published charts.',
    src: ['pn-robinson', 'pn-ig21'],
  },
  {
    id: 'dating-4', topic: 'dating',
    stem: 'Which birth is described as early term?',
    choices: ['36+4', '37+5', '39+2', '41+3'],
    answer: 1,
    why: 'Early term is 37+0 to 38+6, full term 39+0 to 40+6, late term 41+0 to 41+6 and post term 42+0 or later, while 36+4 is late preterm. The categories exist because respiratory morbidity, feeding problems and neonatal unit admission all fall between 37 and 39 weeks, which is the basis for requiring an indication before elective birth at 37 or 38 weeks.',
    src: ['pn-msdga'],
  },
  {
    id: 'dating-5', topic: 'dating',
    stem: 'A woman books at 26 weeks with no earlier scan and an uncertain last period. Biometry today suggests 26+3. How should the pregnancy be dated and labelled?',
    choices: ['Dated by today\'s biometry and recorded as suboptimally dated', 'Dated by the uncertain last period', 'Left undated until a repeat scan in 4 weeks shows a growth trajectory', 'Dated by fundal height'],
    answer: 0,
    why: 'With no reliable menstrual date the earliest available scan sets the date, even when that scan is late, and because nothing was measured before 22+0 the pregnancy is suboptimally dated and must be flagged. Waiting adds nothing because later measurements are less accurate, and fundal height is a screening tool for growth rather than a dating method.',
    src: ['pn-acog700', 'pn-msdga'],
  },
  {
    id: 'dating-6', topic: 'dating',
    stem: 'Parents are counselled before an anticipated birth at 22 weeks. Which figure best describes survival to discharge among infants actively treated at birth in the 2013 to 2018 US network data?',
    choices: ['Under 5%', 'About 10%', 'About 30%', 'About 50%', 'About 70%'],
    answer: 2,
    why: 'Survival was 10.9% of all infants born at 22 weeks but 30.0% of those who received active treatment, and the difference reflects how often treatment was offered rather than a difference in biology. The figures near 50% and 70% belong to 23 and 24 weeks, and quoting them at 22 weeks would overstate the outlook.',
    src: ['pn-bell22'],
  },
  {
    id: 'dating-7', topic: 'dating',
    stem: 'A patient taking an antiseizure drug asks whether "the first month" of her pregnancy was affected. She counts from conception, and her gestational age today is 7+0.',
    choices: ['The two ways of counting give the same answer', 'Conception was about 5 weeks ago: weeks 2 to 6', 'Conception was 7 weeks ago, so her first month is gestational weeks 0 to 4', 'Conception was 3 weeks ago'],
    answer: 1,
    why: 'Gestational age runs from the last menstrual period, about two weeks before conception, so at 7+0 the embryo is 5 weeks old and her first month after conception corresponds to gestational weeks 2 to 6. Getting this wrong shifts the whole exposure discussion by two weeks, which matters when the neural tube closes at 6 gestational weeks.',
    src: ['pn-msdga', 'pn-perinatology'],
  },
];

const F_DATE: Flashcard[] = [
  { id: 'fc-dating-1', topic: 'dating', front: 'Naegele\'s rule', back: 'Due date = first day of the last period + 280 days, assuming a 28-day cycle; adjust by the difference between the actual cycle length and 28 days.' },
  { id: 'fc-dating-2', topic: 'dating', front: 'Robinson and Fleming equation', back: 'Gestational age in days = 8.052 x square root of (crown-rump length in mm) + 23.73, valid to a CRL of 84 mm.' },
  { id: 'fc-dating-3', topic: 'dating', front: 'Redating thresholds by gestation at the first scan', back: 'More than 5 days up to 8+6; 7 days to 15+6; 10 days to 21+6; 14 days to 27+6; 21 days from 28+0.' },
  { id: 'fc-dating-4', topic: 'dating', front: 'Due date after a day-5 embryo transfer', back: 'Transfer date + 261 days (conception + 266). No scan overrides an IVF date.' },
  { id: 'fc-dating-5', topic: 'dating', front: 'Suboptimally dated pregnancy', back: 'No ultrasound before 22+0. Record the label, because growth percentiles, timing of birth and the definition of post term all rest on the date.' },
  { id: 'fc-dating-6', topic: 'dating', front: 'Early, full, late and post term', back: '37+0 to 38+6, 39+0 to 40+6, 41+0 to 41+6, and 42+0 or later.' },
  { id: 'fc-dating-7', topic: 'dating', front: 'When does the neural tube close?', back: 'By day 28 after conception, which is 6 menstrual weeks: before many people know they are pregnant.' },
  { id: 'fc-dating-8', topic: 'dating', front: 'Accuracy of dating by trimester', back: 'First-trimester crown-rump length about 5 to 7 days, second trimester about 7 to 10 days, third trimester worse, so it should not be used to set a date.' },
  { id: 'fc-dating-9', topic: 'dating', front: 'Survival to discharge at 22, 24 and 28 weeks (US network, 2013 to 2018)', back: '10.9% of all infants and 30.0% of those actively treated at 22 weeks, 69.9% at 24 weeks, 94.0% at 28 weeks.' },
  { id: 'fc-dating-10', topic: 'dating', front: 'What else the first-trimester scan settles', back: 'Viability, the number of fetuses and chorionicity, and the location of the pregnancy. Chorionicity is much harder to establish after 14 weeks.' },
];

const C_DATE: CaseFile[] = [
  {
    id: 'case-dating-1', topic: 'dating',
    title: 'Two dates, one chart',
    setting: 'Prenatal clinic, first visit at 11 weeks by dates',
    steps: [
      {
        prompt: 'Her last period was 11 weeks and 1 day ago, her cycles are 34 days, and she stopped a combined pill two months before conceiving. A scan today gives a crown-rump length of 38 mm.',
        data: [{ label: 'By last period', value: '11+1' }, { label: 'Crown-rump length', value: '38 mm' }, { label: 'Scan gestational age', value: '10+1' }, { label: 'Cycle length', value: '34 days' }],
        choices: [
          { text: 'Keep 11+1 because she is certain of her dates', feedback: 'Certainty about the date of bleeding does not fix the 28-day cycle assumption built into the 280-day rule.' },
          { text: 'Average the two to give 10+4', feedback: 'Averaging is not part of the rule; the date comes from one method or the other.' },
          { text: 'Correct for the 34-day cycle, then apply the rule', correct: true, feedback: 'Right. A 34-day cycle puts ovulation about 6 days late, so the corrected menstrual date is 10+2, within a day of the scan. The discrepancy was arithmetic, not biological.' },
          { text: 'Redate to the scan immediately, since the difference is 7 days', feedback: 'The uncorrected difference is 7 days, which is not more than the 7-day limit at this gestation, and once the cycle length is taken into account the dates agree.' },
        ],
      },
      {
        prompt: 'With dating agreed at 10+2 today, what can be offered now and what has to wait?',
        choices: [
          { text: 'Both can be done at this visit', feedback: 'The translucency cannot be measured at a crown-rump length of 38 mm: the figures relating thickness to risk come from 45 to 84 mm.' },
          { text: 'Neither of them until 15 weeks', feedback: 'That wastes the first-trimester window entirely.' },
          { text: 'A quad screen instead, today', feedback: 'The quad screen runs from 15+0 to 22+6.' },
          { text: 'cfDNA now, translucency later', correct: true, feedback: 'Correct. cfDNA is reliable from 10+0, and the translucency has a measurement window this fetus will enter in about a week.' },
        ],
      },
      {
        prompt: 'At 33 weeks a growth scan estimates the fetus at the equivalent of 31+2. The sonographer asks whether to change the due date.',
        data: [{ label: 'Gestational age by agreed date', value: '33+0' }, { label: 'Biometry', value: '31+2 equivalent' }, { label: 'Estimated fetal weight', value: '5th centile', flag: 'low' }],
        choices: [
          { text: 'No: a small measurement here means growth restriction', correct: true, feedback: 'Exactly. Redating here would erase the diagnosis. The finding triggers growth surveillance, Doppler studies and a plan for timing of birth.' },
          { text: 'Yes, redate to the biometry', feedback: 'This is the classic error: it converts a growth-restricted fetus into a normally grown younger one and removes the reason to watch it.' },
          { text: 'Yes, but only if she is uncertain of her last period', feedback: 'Her dating was settled by a first-trimester measurement, and nothing about late biometry reopens it.' },
          { text: 'Repeat the scan in a week and redate if it is still small', feedback: 'Repeating is right for growth assessment; redating is wrong whatever the repeat shows.' },
        ],
      },
      {
        prompt: 'She asks for induction at 38+2 because she is tired and the baby is "already due by my first dates".',
        choices: [
          { text: 'Use her original dates for the induction decision', feedback: 'Two circulating dates is the hazard this case is about.' },
          { text: 'Explain that 38+2 needs an indication', correct: true, feedback: 'Right on both counts. Early-term birth carries measurable neonatal morbidity, but a growth-restricted fetus may have its own indication for birth before 39 weeks, judged on Doppler and surveillance.' },
          { text: 'Agree to induction at 38+2 on request', feedback: 'Asking for an earlier date based on a superseded calculation is precisely why the single agreed date exists.' },
          { text: 'Refuse to discuss timing before 41 weeks', feedback: 'Timing is exactly what should be discussed, especially with a fetus on the 5th centile.' },
        ],
      },
    ],
    takeaway: 'Correct the menstrual date for cycle length before applying the redating rule, set the date once, and never let late biometry rewrite it.',
    src: ['pn-acog700', 'pn-msdga', 'pn-robinson'],
  },
  {
    id: 'case-dating-2', topic: 'dating',
    title: 'At the edge of viability',
    setting: 'Labor and delivery, transferred at 22+3 with ruptured membranes and contractions',
    steps: [
      {
        prompt: 'Dating rests on a 12-week scan, so it is reliable. The family asks what survival means at this gestation.',
        data: [{ label: 'Gestational age', value: '22+3' }, { label: 'Dating', value: 'crown-rump length at 12 weeks' }, { label: 'Estimated fetal weight', value: '480 g' }],
        choices: [
          { text: 'Say survival is about 50%', feedback: 'That figure belongs to 23 weeks.' },
          { text: 'Decline to give numbers until after delivery', feedback: 'The decision about active treatment has to be made before birth, so the numbers are needed now.' },
          { text: 'Give both figures: 10.9% of all, 30.0% if treated', correct: true, feedback: 'Correct. Quoting only the lower number hides that it reflects how often treatment was given, and quoting only the higher one overstates the outlook for an unselected birth.' },
          { text: 'Say survival is under 5% and recommend comfort care', feedback: 'That understates the published figures and forecloses a decision that belongs to the family with the neonatal team.' },
        ],
      },
      {
        prompt: 'What does the exact gestational age change in the next few hours?',
        choices: [
          { text: 'Nothing: management at 22 weeks is the same whatever the date', feedback: 'A difference of a few days changes the offer of steroids, magnesium and resuscitation.' },
          { text: 'Only the choice of antibiotic', feedback: 'Latency antibiotics are part of the plan, but they are not what the date decides.' },
          { text: 'Only the documentation', feedback: 'The date drives the interventions, not just the record.' },
          { text: 'Whether steroids, magnesium and resuscitation are offered', correct: true, feedback: 'Yes. Every intervention at the edge of viability is indexed to the date, which is why a reliable first-trimester measurement matters most at exactly this moment.' },
        ],
      },
      {
        prompt: 'The family asks what would have been different if dating had rested on a 30-week scan instead.',
        choices: [
          { text: 'The age could be wrong by up to about 3 weeks', correct: true, feedback: 'Right. The 21-day limit at 28 weeks exists because late biometry is that imprecise, and at 22 weeks a 3-week error is the difference between comfort care and intensive care.' },
          { text: 'Nothing, because ultrasound is accurate at any gestation', feedback: 'Accuracy falls steadily with gestation: 5 to 7 days in the first trimester and considerably worse in the third.' },
          { text: 'It would be more accurate, because the fetus is larger', feedback: 'Larger means more biological variation in size, not more precision about age.' },
          { text: 'Only the growth percentile would change', feedback: 'The age itself would be uncertain, and with it every threshold.' },
        ],
      },
      {
        prompt: 'A live infant is born at 22+5 weighing 490 g and the parents choose active treatment. What should the counselling before birth have included about the newborn course?',
        data: [{ label: 'Birth weight', value: '490 g' }, { label: 'Gestation at birth', value: '22+5' }, { label: 'Antenatal steroids', value: 'complete course' }],
        choices: [
          { text: 'A recommendation to withdraw care if ventilation is needed', feedback: 'Needing ventilation is expected at this gestation and is not in itself a reason to stop.' },
          { text: 'Survival figures with the burden of morbidity', correct: true, feedback: 'Yes. At this gestation survival and intact survival are different questions, and families need both, with the local unit\'s own outcomes.' },
          { text: 'Survival figures alone', feedback: 'Survival without the morbidity picture is not informed counselling at 22 weeks.' },
          { text: 'An assurance that a complete steroid course normalises the outlook', feedback: 'Steroids improve outcomes measurably; they do not move a 22-week infant to a term risk profile.' },
        ],
      },
    ],
    takeaway: 'At the edge of viability the date is the intervention: it decides what is offered, and only an early measurement makes it trustworthy.',
    src: ['pn-bell22', 'pn-acog700'],
  },
];

/* ───────────────────────── 3. prenatal-visits ───────────────────────── */

const T_VISIT: Topic = {
  id: 'prenatal-visits',
  name: 'Prenatal care and vaccines',
  short: 'Visits',
  pillar: 'prenatal',
  hue: 315,
  icon: 'BookOpenCheck',
  oneLiner: 'A finite list of things that must happen at the right gestation, delivered in as many or as few visits as the patient needs.',
  bigIdeas: [
    'Prenatal care is a set of timed tasks, not a fixed number of appointments: ACOG now supports 6 to 10 visits for average-risk patients instead of the traditional 12 to 14.',
    'The highest-value work happens before conception and before 10 weeks: folic acid, chronic disease control, medication review and dating.',
    'Each test has a window, and missing it costs more than the test: cfDNA from 10+0, nuchal translucency 11+0 to 13+6, anatomy 18 to 22, glucose 24 to 28, group B streptococcus 36+0 to 37+6.',
    'Vaccines given in pregnancy protect an infant who cannot be vaccinated, through the same FcRn transport that causes alloimmune disease.',
    'US maternal deaths were 17.9 per 100,000 live births in 2024, and the rate for Black women was 44.8: the gap is the main quality problem in American obstetrics.',
    'Screening for depression and for intimate partner violence belongs in prenatal care as firmly as a blood pressure.',
  ],
  tools: ['visit-planner', 'weight-gain', 'vaccine-check'],
  facts: [
    {
      title: 'Before conception is where the leverage is',
      body: '- Folic acid 0.4 to 0.8 mg daily from at least a month before conception through the first 2 to 3 months (USPSTF grade A, 2023), and 4 mg after a previous pregnancy affected by a neural tube defect. The tube closes at 6 weeks, so starting at the first visit is already late.\n- Review every medication now, when a switch is still easy: valproate, isotretinoin, methotrexate, mycophenolate, warfarin, ACE inhibitors and ARBs.\n- Optimise diabetes, hypertension, thyroid disease, epilepsy and mental health before rather than during.\n- Update immunity: rubella and varicella vaccines are live and cannot be given once pregnant.',
      src: ['pn-uspstffolic', 'pn-cdcfolic', 'pn-vax'],
    },
    {
      title: 'The first visit: what is drawn and why',
      body: 'Blood group, Rh D type and antibody screen; complete blood count; HIV (opt-out); syphilis serology; hepatitis B surface antigen; hepatitis C (every pregnancy); rubella and varicella immunity; urine culture for asymptomatic bacteriuria at the first visit or 12 to 16 weeks, whichever comes first; chlamydia and gonorrhea by age and risk; urine protein; and dating by crown-rump length.\n- ACOG Clinical Consensus 8 (2025) puts the first needs assessment, medical and social, before 10 weeks.\n- Asymptomatic bacteriuria is treated in pregnancy, unlike outside it, because it progresses to pyelonephritis.',
      src: ['pn-acog8', 'pn-uspstfasb', 'pn-rhig', 'pn-cdcsyph'],
      updated: 'Updated 2025',
    },
    {
      title: 'How many visits, and what moved',
      body: 'The traditional schedule is every 4 weeks to 28, every 2 weeks to 36, then weekly: 12 to 14 visits regardless of risk, a pattern inherited from the 1930s.\n- ACOG Clinical Consensus 8 (2025): 6 to 10 visits for an average-risk patient with no medical or pregnancy complication, with telehealth where no examination, test, imaging or vaccine is needed.\n- The MiPATH panel keeps four in-person anchors: the first visit at 6 to 10 weeks, 28 weeks (third-trimester labs, Tdap, anti-D), 36 weeks (group B streptococcus and presentation) and 39 weeks (delivery planning).\n- Home blood pressure monitoring is reasonable for a patient who wants it, is trained, has a reliable device and knows which readings to report. Chronic hypertension needs more frequent checks, not fewer.',
      src: ['pn-acog8', 'pn-mipath'],
      updated: 'Updated 2025',
      varies: true,
    },
    {
      title: 'The second and third trimester list',
      body: '- 10+0 onward: cfDNA if chosen. 11+0 to 13+6: nuchal translucency and combined screen.\n- 15+0 to 22+6: quad screen or serum AFP for open neural tube defects, which cfDNA does not cover.\n- 18 to 22 weeks (ISUOG: 18 to 24): anatomy scan, which also sites the placenta and measures the cervix.\n- 24 to 28 weeks: glucose screening (USPSTF grade B), repeat blood count, and anti-D immune globulin 300 mcg at 28 weeks for Rh D-negative unsensitized patients.\n- 27 to 36 weeks: Tdap. 32 to 36 weeks in season: RSV vaccine.\n- Third trimester: repeat syphilis serology, and again at birth (ACOG Clinical Practice Advisory, April 2024). CDC repeats at 28 weeks and at delivery for those at increased risk or living in high-prevalence communities, so local policy differs.\n- 36+0 to 37+6: vaginal and rectal culture for group B streptococcus, valid for 5 weeks, with intrapartum penicillin for carriers.',
      src: ['pn-uspstfgdm', 'pn-isuog22', 'pn-gbs', 'pn-rhig', 'pn-cdcsyph', 'pn-vax'],
    },
    {
      title: 'Rh D: the one-paragraph version',
      body: 'Type and antibody screen at the first visit. An unsensitized Rh D-negative patient gets 300 mcg of anti-D immune globulin at about 28 weeks, and again within 72 hours of birth if the newborn is Rh D positive, plus a dose after any sensitizing event.\n- The full treatment of alloimmunization, Kleihauer-Betke and fetal anemia surveillance is taught at transfusion-master.vercel.app.',
      src: ['pn-rhig'],
    },
    {
      title: 'Aspirin to prevent preeclampsia',
      body: '81 mg daily starting after 12 weeks for anyone with one high-risk factor (previous preeclampsia, multifetal pregnancy, chronic hypertension, pregestational diabetes, kidney disease, autoimmune disease) or two moderate ones (first pregnancy, body mass index above 30, age 35 or more, family history, sociodemographic risk, previous adverse outcome). USPSTF grade A.\n- It is the single most under-prescribed preventive drug in prenatal care; the hypertension domain covers dose, mechanism and the trials.',
      src: ['pn-uspstfasa'],
    },
    {
      title: 'Weight gain by pre-pregnancy body mass index',
      body: 'Institute of Medicine 2009 totals: underweight 28 to 40 lb, normal weight 25 to 35 lb, overweight 15 to 25 lb, obesity 11 to 20 lb. The first trimester accounts for 1.1 to 4.4 lb; the mean weekly rate afterwards is 1, 1, 0.6 and 0.5 lb respectively.\n- Twins (provisional): 37 to 54 lb at normal weight, 31 to 50 overweight, 25 to 42 with obesity; no range exists for underweight.\n- These figures have not been revised since 2009. A 2026 Swedish cohort of 164,772 pregnancies put the lowest-risk total at 15.8 kg for underweight, 12.4 kg for normal weight and 9.0 kg for overweight patients, suggesting the lower limits are set too high; no body has changed its guidance.',
      src: ['pn-iom', 'pn-bodnar26'],
      updated: 'Updated 2026',
      varies: true,
    },
    {
      title: 'What to take, and how much',
      body: 'Daily requirements in pregnancy: folate 600 mcg dietary folate equivalents (upper limit 1,000 mcg of folic acid), iron 27 mg, iodine 220 mcg, choline 450 mg, calcium 1,000 mg, vitamin D 600 IU.\n- Preformed vitamin A has an upper limit of 3,000 mcg (10,000 IU): high-dose supplements and liver are the hazard, and beta-carotene is not.\n- Caffeine 200 mg a day or less, about two small cups of coffee; intake above 350 mg a day is associated with early loss, preterm birth and low birth weight.\n- A standard prenatal vitamin does not contain enough iron to treat deficiency, and many contain no iodine: check the label rather than assume.',
      src: ['pn-lpi', 'pn-aafpmyths'],
    },
    {
      title: 'Food, fish and listeria',
      body: '- Fish: 2 to 3 servings of 4 oz a week from the Best Choices list (8 to 12 oz in total). Avoid king mackerel, marlin, orange roughy, shark, swordfish, Gulf tilefish and bigeye tuna; albacore is a Good Choice, so one serving a week.\n- Listeria is acquired from unpasteurized milk and soft cheese and from refrigerated ready-to-eat meats and seafood, and causes miscarriage, preterm birth and neonatal death. Heat deli meats until steaming.\n- Toxoplasma comes from undercooked meat, unwashed produce and cat litter, and first infection in pregnancy can cause deafness, blindness and intellectual disability.',
      src: ['pn-fdafish', 'pn-fdafood'],
    },
    {
      title: 'Activity, work, sex and travel',
      body: '- At least 150 minutes a week of moderate aerobic activity in pregnancy and the postpartum period, avoiding positions flat on the back after the first trimester. Someone who already runs can usually continue. Bed rest is not recommended for any indication.\n- Sex can continue through an uncomplicated pregnancy; frequency and timing had no effect on outcomes in cohort data.\n- Heat exposure in early pregnancy, such as hot tubs, has been linked to neural tube defects, esophageal atresia and omphalocele.\n- Hair dye data are inconclusive; the evidence does not support a recommendation either way.',
      src: ['pn-cdcpa', 'pn-aafpmyths'],
    },
    {
      title: 'Vaccines in pregnancy',
      body: '- **Tdap**: one dose every pregnancy, early in 27 to 36 weeks, whatever the prior history, so antibody crosses before birth.\n- **Influenza**: inactivated or recombinant vaccine in any trimester during the season; live attenuated vaccine is not used in pregnancy.\n- **RSV (Abrysvo)**: one dose at 32+0 to 36+6, September to January in most of the continental US (CDC), with ACOG extending the window to 1 March in its 2026 schedule addendum. Either the maternal vaccine or the infant monoclonal antibody, not both: vaccination 14 or more days before birth makes the infant dose unnecessary.\n- **COVID-19**: ACOG recommends it in any trimester (reaffirmed March 2026). CDC has listed no recommendation for pregnancy since the federal directive of 27 May 2025, so the two now differ and the conversation belongs in the visit.\n- **Contraindicated**: MMR and varicella (live). HPV is deferred until after pregnancy.',
      src: ['pn-vax', 'pn-acogvax', 'pn-cdcrsv'],
      updated: 'Updated 2026',
      varies: true,
    },
    {
      title: 'Asking the questions that are not laboratory tests',
      body: '- Depression: screen in pregnancy and postpartum (USPSTF grade B), and have a referral route before you screen.\n- Intimate partner violence: screen women of reproductive age, including pregnancy and the postpartum year, and refer to support services (USPSTF grade B, final 24 June 2025).\n- Ask in private, without a partner present, and not over a shared telehealth connection.\n- Ask about substance use, food insecurity, housing and immigration-related fear of care, because each one changes whether the plan is achievable.',
      src: ['pn-uspstfipv', 'pn-acog8'],
      updated: 'Updated 2025',
    },
    {
      title: 'Maternal mortality in the United States',
      body: '649 maternal deaths in 2024, a rate of 17.9 per 100,000 live births, against 18.6 in 2023 (not a significant fall).\n- By race: Black 44.8, Asian 18.1, White 14.2, Hispanic 12.1 per 100,000. The Black rate is significantly higher than every other group.\n- By age: 13.7 under 25 years, 16.5 at 25 to 39, and 62.3 at 40 or over, five times the youngest group.\n- The US rate remains several times that of comparable high-income countries, and a large share of these deaths is judged preventable, which is what makes the warning-sign conversation at every visit worth the time.',
      src: ['pn-cdcmm'],
      updated: 'Updated 2026',
    },
  ],
  traps: [
    'Starting folic acid at the first prenatal visit: the neural tube closed at 6 weeks.',
    'Counting visits instead of tasks, so a patient attends ten times and still misses the anatomy scan window.',
    'Treating the group B streptococcus result from 33 weeks as valid at 39: the culture holds for 5 weeks.',
    'Giving both the maternal RSV vaccine and the infant antibody, or neither because each team assumed the other would.',
    'Screening for intimate partner violence with the partner in the room or on the video call.',
    'Advising a patient with obesity to "not gain weight", when the range is 11 to 20 lb rather than zero.',
  ],
};

const Q_VISIT: Question[] = [
  {
    id: 'prenatal-visits-1', topic: 'prenatal-visits',
    stem: 'A 29-year-old at 8 weeks in her second pregnancy had a first child with spina bifida. She takes a prenatal vitamin containing 0.8 mg of folic acid.',
    choices: ['Change to a prenatal vitamin with 1 mg of folic acid', 'Continue the prenatal vitamin alone', 'Add folic acid to reach 4 mg daily', 'Stop folic acid, since the neural tube has closed'],
    answer: 2,
    why: 'After a pregnancy affected by a neural tube defect the recommended dose is 4 mg daily, ten times the usual 0.4 to 0.8 mg, started before conception and continued through the first trimester. Stopping is wrong because the dose also covers the remainder of early development, and 1 mg is the maximum in a standard supplement rather than the high-risk dose.',
    src: ['pn-cdcfolic', 'pn-uspstffolic'],
  },
  {
    id: 'prenatal-visits-2', topic: 'prenatal-visits',
    stem: 'An average-risk patient with no medical or pregnancy complications asks why she is being offered seven visits rather than the fourteen her sister had.',
    choices: ['Research has shown that prenatal care does not change outcomes', 'Because she is multiparous', 'Staffing shortages', 'ACOG now supports 6 to 10 visits at average risk'],
    answer: 3,
    why: 'The 2025 consensus replaced the fixed schedule inherited from the 1930s with a tailored one: 6 to 10 visits for average-risk patients, keeping the in-person anchors where an examination, test, vaccine or imaging is actually needed and using telehealth for the rest. It is not about staffing or parity, and prenatal care itself is not in question, only the number of appointments used to deliver it.',
    src: ['pn-acog8', 'pn-mipath'],
  },
  {
    id: 'prenatal-visits-3', topic: 'prenatal-visits',
    stem: 'A patient at 33 weeks in mid-November has had no vaccines this pregnancy. She plans to breastfeed and the newborn will not receive nirsevimab. Which should be given today?',
    choices: ['Tdap, influenza and the RSV vaccine', 'RSV vaccine only, with Tdap after birth', 'Influenza only, with the rest deferred to 37 weeks', 'Tdap only'],
    answer: 0,
    why: 'At 33 weeks she is inside the Tdap window of 27 to 36 weeks and the RSV window of 32+0 to 36+6, and November is within the influenza and RSV seasons, so all three are due now. Deferring Tdap to after birth loses the transplacental antibody that protects the newborn, and waiting until 37 weeks would close the RSV window.',
    src: ['pn-vax', 'pn-acogvax', 'pn-cdcrsv'],
  },
  {
    id: 'prenatal-visits-4', topic: 'prenatal-visits',
    stem: 'A woman with a pre-pregnancy body mass index of 33 kg/m2 has gained 24 lb at 32 weeks. What is the appropriate advice?',
    choices: ['She should aim for no further gain and lose weight before delivery', 'Weight gain targets do not apply above a body mass index of 30', 'She is above her category range of 11 to 20 lb', 'She is within the range, which is 25 to 35 lb'],
    answer: 2,
    why: 'The 2009 ranges are 11 to 20 lb in total for a body mass index of 30 or more, so 24 lb at 32 weeks is already above the whole-pregnancy target. The 25 to 35 lb range belongs to normal weight, deliberate weight loss is not advised in pregnancy, and the ranges do apply across all categories of obesity.',
    src: ['pn-iom'],
  },
  {
    id: 'prenatal-visits-5', topic: 'prenatal-visits',
    stem: 'Which statement about the US maternal mortality figures for 2024 is correct?',
    choices: ['The rate for Asian women was the lowest of all groups', '17.9 per 100,000, and 44.8 for Black women', 'The overall rate fell significantly from 2023', 'Rates are highest in women under 25'],
    answer: 1,
    why: 'There were 649 maternal deaths in 2024, a rate of 17.9 per 100,000 live births, with 44.8 among Black women, significantly higher than every other group. The fall from 18.6 in 2023 was not statistically significant, mortality rises steeply with age to 62.3 per 100,000 at 40 and over, and the lowest rate was among Hispanic women at 12.1.',
    src: ['pn-cdcmm'],
  },
  {
    id: 'prenatal-visits-6', topic: 'prenatal-visits',
    stem: 'A patient asks about fish. Which advice matches the current FDA and EPA guidance?',
    choices: ['Shellfish should be avoided entirely in pregnancy', 'Avoid all fish and shellfish in pregnancy', 'Two to three servings a week of low-mercury fish', 'Only canned light tuna is considered safe'],
    answer: 2,
    why: 'The advice is to eat 2 to 3 servings of 4 oz a week from the Best Choices list, 8 to 12 oz in total, while avoiding the seven high-mercury species; shrimp, scallops, clams and crab are all Best Choices. Avoiding fish altogether removes a source of omega-3 fats and iodine, and albacore tuna is a Good Choice limited to one serving a week rather than the only safe option.',
    src: ['pn-fdafish'],
  },
  {
    id: 'prenatal-visits-7', topic: 'prenatal-visits',
    stem: 'A group B streptococcus culture taken at 35+2 is positive. The patient presents in labor at 40+4. What follows?',
    choices: ['No treatment, because the culture is more than 5 weeks old', 'Treat only if membranes have been ruptured for 18 hours', 'Repeat the culture on admission and treat if it is positive', 'Give intrapartum penicillin'],
    answer: 3,
    why: 'A positive culture is acted on whenever it was taken, so she gets intrapartum penicillin; the 5-week validity rule and the 36+0 to 37+6 window matter for negative results, which lose their value with time. Cultures take 24 to 48 hours and cannot guide care in labor, and prolonged rupture is an additional risk factor rather than a condition for treating a known carrier.',
    src: ['pn-gbs'],
  },
];

const F_VISIT: Flashcard[] = [
  { id: 'fc-prenatal-visits-1', topic: 'prenatal-visits', front: 'Folic acid dose and timing', back: '0.4 to 0.8 mg daily from at least a month before conception through the first 2 to 3 months; 4 mg after a previous neural tube defect. USPSTF grade A.' },
  { id: 'fc-prenatal-visits-2', topic: 'prenatal-visits', front: 'How many prenatal visits for an average-risk patient (ACOG 2025)', back: '6 to 10, rather than the traditional 12 to 14, with telehealth where no test, examination, imaging or vaccine is needed.' },
  { id: 'fc-prenatal-visits-3', topic: 'prenatal-visits', front: 'The four in-person anchor visits (MiPATH)', back: '6 to 10 weeks (first visit and labs), 28 weeks (labs, Tdap, anti-D), 36 weeks (group B streptococcus and presentation), 39 weeks (delivery planning).' },
  { id: 'fc-prenatal-visits-4', topic: 'prenatal-visits', front: 'Timing of group B streptococcus screening', back: 'Vaginal and rectal culture at 36+0 to 37+6; a negative result holds for 5 weeks. A positive result is treated whenever it was taken.' },
  { id: 'fc-prenatal-visits-5', topic: 'prenatal-visits', front: 'Weight gain ranges by pre-pregnancy BMI (IOM 2009)', back: 'Underweight 28 to 40 lb, normal 25 to 35, overweight 15 to 25, obesity 11 to 20. First trimester 1.1 to 4.4 lb.' },
  { id: 'fc-prenatal-visits-6', topic: 'prenatal-visits', front: 'Tdap in pregnancy', back: 'One dose every pregnancy, early in 27 to 36 weeks, whatever the prior history, so antibody crosses to the newborn.' },
  { id: 'fc-prenatal-visits-7', topic: 'prenatal-visits', front: 'RSV vaccine in pregnancy', back: 'Abrysvo, one dose at 32+0 to 36+6 in season (CDC: September to January; ACOG to 1 March). If given 14 or more days before birth, the infant antibody is not needed.' },
  { id: 'fc-prenatal-visits-8', topic: 'prenatal-visits', front: 'Daily nutrient targets in pregnancy', back: 'Folate 600 mcg DFE, iron 27 mg, iodine 220 mcg, choline 450 mg, calcium 1,000 mg, vitamin D 600 IU; preformed vitamin A limit 3,000 mcg; caffeine 200 mg or less.' },
  { id: 'fc-prenatal-visits-9', topic: 'prenatal-visits', front: 'US maternal mortality, 2024', back: '17.9 per 100,000 live births overall (649 deaths); Black 44.8, Asian 18.1, White 14.2, Hispanic 12.1; 62.3 at age 40 or more.' },
  { id: 'fc-prenatal-visits-10', topic: 'prenatal-visits', front: 'When is asymptomatic bacteriuria screened, and why treat it', back: 'Urine culture at the first visit or 12 to 16 weeks, whichever is earlier (USPSTF grade B). Untreated, it progresses to pyelonephritis in pregnancy.' },
];

const C_VISIT: CaseFile[] = [
  {
    id: 'case-prenatal-visits-1', topic: 'prenatal-visits',
    title: 'Late to care at 30 weeks',
    setting: 'Community clinic, first contact at 30+1, no prior prenatal care',
    steps: [
      {
        prompt: 'A 24-year-old books at 30+1 having had no care. She has no medical history and takes no medication. What goes on today\'s list?',
        choices: [
          { text: 'Glucose screening only', feedback: 'That leaves HIV, syphilis, hepatitis, blood group and antibody screen undone at 30 weeks.' },
          { text: 'Refer to maternal-fetal medicine and wait for that appointment', feedback: 'Referral may follow, but the booking tests cannot wait for it.' },
          { text: 'Everything from the first visit, plus what is due now', correct: true, feedback: 'Right. Late booking means collapsing the whole schedule into one visit and then catching up, rather than running the standard sequence from the beginning.' },
          { text: 'Booking bloods only, with everything else at the next visit', feedback: 'At 30 weeks there is no room to spread the tasks: the glucose window is closing and Tdap is already due.' },
        ],
      },
      {
        prompt: 'The scan dates her at 30+5 and shows a singleton. Her blood group is O negative with a negative antibody screen. What does that change?',
        data: [{ label: 'Blood group', value: 'O Rh D negative' }, { label: 'Antibody screen', value: 'negative' }, { label: 'Gestational age', value: '30+5' }],
        choices: [
          { text: 'Nothing: the window for anti-D has passed', feedback: 'There is no cut-off that makes prophylaxis pointless at 30 weeks; the remaining pregnancy still carries the risk of fetomaternal hemorrhage.' },
          { text: 'Give anti-D only if she bleeds', feedback: 'Silent fetomaternal hemorrhage is exactly what routine antenatal prophylaxis is for.' },
          { text: 'Repeat the antibody screen monthly instead of giving anti-D', feedback: 'Monitoring detects sensitisation after it has happened; prophylaxis prevents it.' },
          { text: 'Give anti-D 300 mcg now, and again after birth', correct: true, feedback: 'Correct. The antenatal dose is given as soon as the omission is recognised, and a postpartum dose follows within 72 hours if the newborn is Rh D positive.' },
        ],
      },
      {
        prompt: 'Her syphilis serology is reactive, with a confirmatory treponemal test also positive and an RPR titre of 1:32. She has no symptoms.',
        data: [{ label: 'RPR', value: '1:32', flag: 'high' }, { label: 'Treponemal test', value: 'positive', flag: 'high' }, { label: 'Gestational age', value: '30+5' }],
        choices: [
          { text: 'Treat now with benzathine penicillin G', correct: true, feedback: 'Yes. Treatment begun at least 30 days before birth gives the best chance of preventing congenital syphilis, so the delay of a referral is itself a harm. ACOG repeats serology in the third trimester and at birth for exactly this reason.' },
          { text: 'Repeat the test in two weeks to confirm', feedback: 'The confirmatory test is already positive, and two weeks of delay at 30 weeks works against the newborn.' },
          { text: 'Start doxycycline because of a reported penicillin allergy', feedback: 'Doxycycline does not treat the fetus and is avoided in pregnancy; a penicillin allergy is an indication for desensitisation, not a substitute drug.' },
          { text: 'Defer treatment until after delivery', feedback: 'That guarantees congenital infection in a treatable case.' },
        ],
      },
      {
        prompt: 'She asks what else she needs before delivery, and how often she will be seen.',
        choices: [
          { text: 'Nothing more is needed now that the bloods are done', feedback: 'The vaccines and the 36-week culture are still ahead of her.' },
          { text: 'Tdap, seasonal vaccines, glucose and the 36-week swab', correct: true, feedback: 'Right. Late booking changes the number of visits but not the list of things that must happen before birth.' },
          { text: 'Weekly visits from now, with no particular tasks attached', feedback: 'Frequency without content is the error the tailored schedule was designed to correct.' },
          { text: 'One more visit at 39 weeks', feedback: 'That misses group B streptococcus screening and the vaccines.' },
        ],
      },
      {
        prompt: 'She delivers at 38+6. What does the newborn team need to know from this pregnancy?',
        data: [{ label: 'Maternal treatment', value: 'penicillin completed at 31+4' }, { label: 'RPR at delivery', value: '1:4 (falling)' }, { label: 'Rh D', value: 'mother negative, newborn positive', flag: 'high' }],
        choices: [
          { text: 'Only the maternal Rh D status', feedback: 'The syphilis history drives the newborn work-up.' },
          { text: 'Only the maternal syphilis history', feedback: 'Missing the postpartum anti-D sensitises her for the next pregnancy.' },
          { text: 'Treated syphilis, and an Rh D-positive newborn', correct: true, feedback: 'Exactly. The newborn still needs examination, its own non-treponemal titre compared with the mother\'s, and follow-up, while the mother needs her anti-D dose within 72 hours.' },
          { text: 'Nothing further, because she was treated in pregnancy', feedback: 'Treatment changes the newborn evaluation but does not remove it.' },
        ],
      },
    ],
    takeaway: 'Late booking does not shorten the list. Collapse the schedule into the visits you have, and hand the newborn team the two or three facts from the pregnancy that change their first day.',
    src: ['pn-acog8', 'pn-rhig', 'pn-cdcsyph', 'pn-vax'],
  },
  {
    id: 'case-prenatal-visits-2', topic: 'prenatal-visits',
    title: 'The preconception visit that pays for itself',
    setting: 'Family medicine, a 34-year-old planning pregnancy in six months',
    steps: [
      {
        prompt: 'She has epilepsy on valproate 1,000 mg daily, a body mass index of 31 kg/m2, and takes no folic acid. Where do you start?',
        choices: [
          { text: 'Keep valproate and add 4 mg of folic acid, which removes the risk', feedback: 'Folic acid is recommended with valproate but there is no evidence it removes the drug\'s neural tube or cognitive risk.' },
          { text: 'Stop valproate today', feedback: 'Abrupt withdrawal of an antiseizure drug risks status epilepticus. The change is planned and supervised.' },
          { text: 'Wait until she is pregnant and then switch', feedback: 'By the time the test is positive the neural tube is days from closing.' },
          { text: 'Switch off valproate before conception; start folic acid', correct: true, feedback: 'Right. At about 1,000 mg a day valproate carries a 9 to 11% rate of major malformations and a 1 to 2% rate of neural tube defects, and the switch has to be made and stabilised before conception, not after a positive test.' },
        ],
      },
      {
        prompt: 'Her neurologist changes her to lamotrigine and she is seizure-free for four months. What else belongs in the preconception plan?',
        choices: [
          { text: 'Folic acid, live vaccines, aspirin plan', correct: true, feedback: 'Yes. Live vaccines can only be given now, and two moderate risk factors for preeclampsia make aspirin the plan from 12 weeks.' },
          { text: 'Folic acid supplementation alone', feedback: 'It is the headline item but not the whole visit.' },
          { text: 'Nothing further until she conceives naturally', feedback: 'The live vaccines and the weight conversation both become harder or impossible after conception.' },
          { text: 'Start low-dose aspirin now, before conception', feedback: 'Aspirin for preeclampsia prevention starts after 12 weeks of pregnancy, not before conception.' },
        ],
      },
      {
        prompt: 'She conceives and books at 7 weeks. Lamotrigine levels fall through pregnancy. What does the prenatal plan include?',
        choices: [
          { text: 'Nothing special: treat as an average-risk pregnancy', feedback: 'Falling drug levels and preeclampsia risk both need a plan.' },
          { text: 'Levels with dose adjustment, plus aspirin', correct: true, feedback: 'Correct. Lamotrigine clearance rises in pregnancy so levels fall and seizures can return; the rest of the plan is standard care with the anatomy scan given particular attention.' },
          { text: 'Stop the lamotrigine for the first trimester', feedback: 'Stopping risks seizures, which are worse for the pregnancy than the drug.' },
          { text: 'Add valproate back for better control', feedback: 'That reverses the whole point of the preconception switch.' },
        ],
      },
      {
        prompt: 'The newborn is well at term. What does the pediatric team want from this history?',
        data: [{ label: 'Antiseizure drug', value: 'lamotrigine monotherapy' }, { label: 'Exposure to valproate', value: 'none in this pregnancy' }, { label: 'Breastfeeding', value: 'planned' }],
        choices: [
          { text: 'That breastfeeding is contraindicated on lamotrigine', feedback: 'It is not; the infant is watched for sedation and rash, which is a different matter from contraindication.' },
          { text: 'Nothing, since the newborn is well', feedback: 'The drug history belongs in the record whatever the examination shows.' },
          { text: 'Lamotrigine monotherapy, compatible with breastfeeding', correct: true, feedback: 'Right. The drug name and the timing of the switch are what change the newborn examination and the follow-up conversation.' },
          { text: 'That any antiseizure drug means the infant needs a developmental referral', feedback: 'Lamotrigine carries a malformation rate of 2.9%, close to background, and does not by itself generate a referral.' },
        ],
      },
    ],
    takeaway: 'The preconception visit is where a teratogen gets changed, a live vaccine gets given and aspirin gets planned. None of those three can be done as well once the pregnancy test is positive.',
    src: ['pn-vpa', 'pn-eurap', 'pn-uspstffolic', 'pn-uspstfasa', 'pn-vax'],
  },
];

/* ───────────────────────── 4. aneuploidy ───────────────────────── */

const T_GEN: Topic = {
  id: 'aneuploidy',
  name: 'Genetic screening and diagnosis',
  short: 'Genetics',
  pillar: 'prenatal',
  hue: 290,
  icon: 'Dna',
  oneLiner: 'Screening changes a probability, diagnosis gives an answer, and the difference between them is where most of the harm in this field happens.',
  bigIdeas: [
    'A screening test is judged by its positive predictive value in the patient in front of you, not by its detection rate in the brochure.',
    'cfDNA is the most sensitive screen for trisomy 21, 18 and 13, and is now offered to everyone, but it is still a screen.',
    'Rarity destroys predictive value: the same test that is 92% predictive for trisomy 21 is about 37% predictive for trisomy 13 and under a third for monosomy X.',
    'A non-reportable result is not a negative result.',
    'Anyone may choose diagnostic testing first, and the modern procedure-related loss figures are 0.2 to 0.3%, not the 1 in 200 that is still quoted.',
    'Carrier screening is a different question from aneuploidy screening, and a negative result leaves a residual risk that can be calculated.',
  ],
  tools: ['cfdna-ppv', 'nt-lab', 'carrier-cross', 'screen-chooser'],
  facts: [
    {
      title: 'Screening, diagnosis and the words in between',
      body: '- A **screening test** returns a probability (1 in 50, or "high risk"). A **diagnostic test** returns a karyotype or a microarray result from fetal cells.\n- **Detection rate** (sensitivity) is the proportion of affected pregnancies the test calls positive. **False-positive rate** is the proportion of unaffected pregnancies it calls positive. **Positive predictive value** is the chance that a positive result is true, and it depends on how common the condition is in that patient.\n- A "positive" cfDNA result for a rare condition in a young patient is more often wrong than right. Nothing about the laboratory changes this: it is arithmetic.',
      src: ['pn-aafp20', 'pn-acmg22'],
    },
    {
      title: 'Risk by maternal age',
      body: 'Birth prevalence per 1,000 at ages 20, 30, 35, 40 and 45:\n- Trisomy 21: 0.68, 1.06, 2.83, 11.6, 27.8\n- Trisomy 18: 0.11, 0.14, 0.28, 1.36, 4.68\n- Trisomy 13: 0.07, 0.09, 0.20, 0.70, 1.46\nMore affected fetuses are alive earlier in pregnancy, so the risk at the time of testing is higher than the birth prevalence: about 1.57 times at 9 to 10 weeks, 1.35 at 11 to 14 and 1.29 at 15 to 16. Midtrimester risk for trisomy 21 is about 1 in 272 at 35 years and 1 in 65 at 40.',
      src: ['pn-cuckle20', 'pn-cdph'],
    },
    {
      title: 'The serum screens, and what each still offers',
      body: '- First-trimester combined (nuchal translucency, PAPP-A, free beta-hCG) at 11+0 to 13+6: detects 82 to 87% of trisomy 21 at about a 5% screen-positive rate.\n- Quad screen (AFP, hCG, estriol, inhibin A) at 15+0 to 22+6: 81%, and the only serum screen that also detects open neural tube defects.\n- Integrated 96%, serum integrated 88%, stepwise sequential 95%, contingent sequential 85 to 88%.\n- Serum screening is not obsolete: it is cheaper, it needs no fetal fraction, and the nuchal translucency inside the combined test detects heart defects and syndromes that no cfDNA panel covers.',
      src: ['pn-aafp20'],
    },
    {
      title: 'cfDNA: how good it actually is',
      body: 'Cell-free DNA in maternal plasma is placental, not fetal, and can be drawn from 10+0.\n- Trisomy 21: detection 98.8%, false positives 0.04%, pooled positive predictive value 91.8% (88.4 to 94.2).\n- Trisomy 18: detection 98.8%, false positives 0.07%, predictive value 65.8% (45.3 to 81.7).\n- Trisomy 13: detection 92.9%, false positives 0.04%, predictive value 37.2% (26.1 to 50.0).\n- Sex chromosome aneuploidy: predictive value 29.5% for 45,X, 54% for XXX, 74% for XXY and 74.5% for XYY.\n- The commonest cause of a false positive is confined placental mosaicism; others are a vanishing twin, maternal mosaicism and, rarely, maternal malignancy.',
      src: ['pn-acmg22'],
    },
    {
      title: 'What changed in 2025',
      body: 'SMFM Consult Series 74 (18 November 2025) replaced the 2020 guidance:\n- cfDNA for trisomy 21, 18 and 13 should be routinely available to every obstetric patient, and it is the most sensitive and specific screen in any population (grade 1B).\n- Sex chromosome screening becomes an opt-in choice after pretest counseling (1C).\n- Routine screening for microdeletions, including 22q11.2, and for genome-wide copy number variants is not recommended; anyone who wants copy number information should be offered diagnostic testing instead (1C).\n- cfDNA is a first-line option in twins for trisomy 21, 18 and 13, but not for sex chromosomes and not in triplets or more.\n- A non-reportable result is managed with ultrasound, genetic counseling and the offer of diagnostic testing.',
      src: ['pn-smfm74', 'pn-smfmnews'],
      updated: 'Updated 2025',
    },
    {
      title: 'Fetal fraction and the no-call result',
      body: 'Fetal fraction is the share of cell-free DNA that comes from the placenta; the mean in euploid pregnancies is about 8.8%, and about 10.2% in twins.\n- Laboratories need roughly 2.5 to 4% to report. Below that the result is non-reportable, which is not a negative.\n- Fetal fraction falls as maternal weight rises: patients with a failed test averaged 215 lb against 166 lb overall. It is also lower early in gestation, in trisomy 13 and 18, and on low molecular weight heparin.\n- In one large series 0.6% of tests failed for low fetal fraction, 84.2% of redraws produced a result, and the aneuploidy rate after a redraw was 1.5% against 1.1% overall, not a significant difference. Repeating is reasonable; so is going straight to diagnostic testing.',
      src: ['pn-ff21', 'pn-smfmnews'],
    },
    {
      title: 'Nuchal translucency',
      body: 'Measured at 11+0 to 13+6 with a crown-rump length of 45 to 84 mm, in a mid-sagittal view with the neck neutral.\n- 3.0 to 3.4 mm: chromosomal aberrations in 13.5% (8.2 to 21.5) of invasively tested fetuses, an upper bound.\n- 3.5 to 4.4 mm: 21.1%. 4.5 to 5.4 mm: 33.3%. 5.5 to 6.4 mm: 50.5%. 6.5 mm or more: 64.5%.\n- A thick translucency is not only an aneuploidy marker: congenital heart disease, Noonan syndrome and other RASopathies, skeletal dysplasia, fetal anemia and congenital infection all present this way.\n- From 3.5 mm, offer diagnostic testing with microarray rather than cfDNA, plus fetal echocardiography and detailed anatomy. After 14 weeks the finding becomes a nuchal fold, with its own thresholds.',
      src: ['pn-nhsnt', 'pn-nt30'],
    },
    {
      title: 'AFP, neural tube defects and soft markers',
      body: '- Maternal serum AFP at 15+0 to 22+6 detects most open spina bifida and nearly all anencephaly. cfDNA says nothing about neural tube defects, so after a negative cfDNA result either AFP or a detailed anatomy scan still has to cover them.\n- Soft markers (echogenic intracardiac focus, choroid plexus cyst, urinary tract dilation, echogenic bowel, short femur or humerus): after a negative cfDNA or serum screen, an isolated marker does not justify diagnostic testing (SMFM Consult 57).\n- Echogenic bowel still prompts testing for cystic fibrosis and cytomegalovirus and a third-trimester growth scan. A single umbilical artery needs a growth scan and no aneuploidy work-up.\n- A thickened nuchal fold or an absent nasal bone is a different matter: after a negative serum screen, counsel and discuss cfDNA or amniocentesis.',
      src: ['pn-smfm57', 'pn-aafp20'],
    },
    {
      title: 'Chorionic villus sampling and amniocentesis',
      body: '- Chorionic villus sampling at 10 to 13 weeks, transabdominal or transcervical. Confined placental mosaicism in 1 to 2% may need a follow-up amniocentesis.\n- Amniocentesis from 15+0; earlier amniocentesis is not done because of limb reduction defects and fluid leakage.\n- Procedure-related loss in the 2019 meta-analysis: 0.30% (0.11 to 0.49) for amniocentesis and 0.20% (-0.13 to 0.52) for sampling; against similar-risk controls the excess was 0.12% and -0.11%, both including zero. The old quoted figure of 1 in 200 overstates modern risk.\n- Give anti-D immune globulin to Rh D-negative unsensitized patients after either procedure.',
      src: ['pn-salomon19', 'pn-aafp20', 'pn-rhig'],
    },
    {
      title: 'Karyotype, microarray and exome',
      body: '- **Karyotype** counts chromosomes and finds large rearrangements; it diagnoses the trisomies and monosomy X.\n- **Chromosomal microarray** detects copy number variants far below the resolution of a karyotype and is the first-line test on a fetal sample, particularly with a structural anomaly. It finds a pathogenic variant in roughly 1 in 70 structurally normal fetuses beyond what a karyotype shows.\n- **Exome sequencing** is reserved for a structurally abnormal fetus with a normal microarray, and it needs formal genetic counseling: it returns variants of uncertain significance and incidental findings.\n- Microarray cannot see balanced translocations or triploidy reliably, which is why the laboratory is told the clinical question.',
      src: ['pn-salomon19', 'pn-acmg22', 'pn-nhsnt'],
    },
    {
      title: 'Carrier screening',
      body: 'ACMG (2021) recommends a tier 3 panel for everyone pregnant or planning pregnancy, preferably before conception: every gene with a carrier frequency of 1 in 200 or more in any well-represented US population, which is 97 autosomal recessive genes and 16 X-linked ones.\n- Ethnicity-based panels are no longer adequate, because reported ancestry predicts carrier status poorly.\n- Residual risk = carrier frequency x (1 - detection rate). With a cystic fibrosis frequency of 1 in 28 and 90% detection, a negative result leaves about 1 in 280.\n- Carrier frequencies: cystic fibrosis 1 in 28 (White), 1 in 105 (African American), 1 in 261 (Asian); spinal muscular atrophy about 1 in 60; sickle cell 1 in 13 in African American patients; Tay-Sachs 1 in 30 in Ashkenazi Jewish patients.\n- Tier 4 panels of a thousand genes are reserved for consanguinity or a family history that suggests benefit.',
      src: ['pn-acmg21'],
    },
    {
      title: 'The four conditions, and what the newborn looks like',
      body: '- **Trisomy 21**: hypotonia, single palmar crease, upslanting palpebral fissures, flat nasal bridge; atrioventricular septal defect in about half, duodenal atresia, Hirschsprung disease, congenital hypothyroidism, transient abnormal myelopoiesis and later leukemia risk. Most survive into adulthood.\n- **Trisomy 18**: growth restriction, clenched hands with overlapping fingers, rocker-bottom feet, small jaw, major heart defects; most die in the first year.\n- **Trisomy 13**: holoprosencephaly, midline facial clefts, polydactyly, scalp defects, severe heart disease; survival beyond infancy is rare.\n- **Monosomy X (45,X)**: cystic hygroma and hydrops in utero, coarctation and bicuspid valve, lymphedema of the hands and feet in the newborn, later short stature and ovarian insufficiency. Normal intelligence is the rule.\nWhat the newborn needs at birth, from echocardiography to feeding support, follows from which of these it is, which is why a diagnosis rather than a screen matters before delivery.',
      src: ['pn-acmg22', 'pn-nhsnt'],
    },
    {
      title: 'Counseling: before the test, not after the result',
      body: '- Pretest counseling covers what the test can and cannot find, what a positive, negative and non-reportable result would mean, cost, and the option of no testing at all.\n- Testing is a choice, including the choice to decline. A patient may also go straight to diagnostic testing without a screen.\n- After a high-risk result: confirm with chorionic villus sampling or amniocentesis before any irreversible decision, refer to genetic counseling, and lay out the options, which include continuing the pregnancy with planning for the newborn, and abortion care where it is available.\n- Give results as natural frequencies ("about 9 in 10 women with this result have an affected pregnancy"), which patients understand far better than percentages or odds.',
      src: ['pn-smfm74', 'pn-acmg22'],
    },
  ],
  traps: [
    'Calling a cfDNA result "positive for Down syndrome" rather than high risk, and acting on it without a diagnostic test.',
    'Reporting a non-reportable result as negative.',
    'Using cfDNA to decide about a nuchal translucency of 4 mm: the chance of a condition the panel does not cover is too high, so this needs a microarray.',
    'Forgetting that cfDNA covers no neural tube defect, so a patient with a negative result still needs AFP or a detailed anatomy scan.',
    'Quoting a 1 in 200 loss rate for amniocentesis: the modern figure is 0.30% overall and not significantly above background against similar-risk controls.',
    'Ordering a microdeletion panel routinely, against the 2025 SMFM recommendation, and then managing the false positives it produces.',
  ],
};

const Q_GEN: Question[] = [
  {
    id: 'aneuploidy-1', topic: 'aneuploidy',
    stem: 'A 24-year-old at 11 weeks has a cfDNA result reported as high risk for trisomy 13. Her pre-test risk was about 1 in 9,000.',
    choices: ['Repeat the cfDNA on a second sample to confirm', 'Terminate on the basis of this result if she wishes', 'The fetus almost certainly has trisomy 13', 'Offer diagnostic testing: most are false positives'],
    answer: 3,
    why: 'Trisomy 13 is rare and the detection rate is only 92.9%, so even a specificity of 99.96% leaves most positive results false: the pooled positive predictive value is 37.2% in general-risk populations and far lower in a young patient. Repeating the same screen does not resolve it because the false positive usually comes from confined placental mosaicism, which will be present again, and no irreversible decision should follow a screening result.',
    src: ['pn-acmg22', 'pn-smfm74'],
  },
  {
    id: 'aneuploidy-2', topic: 'aneuploidy',
    stem: 'A cfDNA sample is reported as non-reportable for low fetal fraction at 11 weeks in a patient weighing 240 lb. What is the correct next step?',
    choices: ['Repeat draw, ultrasound and counseling', 'Proceed straight to amniocentesis for everyone', 'Ignore it and repeat at 20 weeks', 'Record it as a negative screen'],
    answer: 0,
    why: 'A non-reportable result is an absence of information, not reassurance, and SMFM advises ultrasound, counseling and the option of diagnostic testing. About 84% of redraws succeed, so a repeat is reasonable, while mandatory amniocentesis for everyone overtreats a group whose aneuploidy risk after a redraw was 1.5% against 1.1% overall; waiting until 20 weeks wastes the window for both screening and chorionic villus sampling.',
    src: ['pn-ff21', 'pn-smfmnews'],
  },
  {
    id: 'aneuploidy-3', topic: 'aneuploidy',
    stem: 'A nuchal translucency measures 4.1 mm at a crown-rump length of 62 mm. cfDNA drawn the same day is low risk for trisomy 21, 18 and 13.',
    choices: ['Offer a quad screen at 16 weeks', 'No further testing: the cfDNA is reassuring', 'Diagnostic testing with microarray', 'Repeat the measurement in two weeks'],
    answer: 2,
    why: 'At 3.5 to 4.4 mm about 21% of fetuses have a chromosomal condition, and many of those are copy number variants or single-gene disorders such as Noonan syndrome that cfDNA does not examine, so a low-risk cfDNA result does not close the question. Repeating the measurement adds nothing because the risk is tied to the thickness already seen, and a quad screen is a lower-resolution test for the same three trisomies.',
    src: ['pn-nhsnt', 'pn-nt30', 'pn-smfm74'],
  },
  {
    id: 'aneuploidy-4', topic: 'aneuploidy',
    stem: 'Both partners screen as carriers of cystic fibrosis. What is the chance that this pregnancy is affected, and what is offered?',
    choices: ['1 in 2, with diagnostic testing offered', '1 in 4, and offer amniocentesis or CVS', '1 in 8, with cfDNA offered', '1 in 4, with a repeat carrier panel offered'],
    answer: 1,
    why: 'Two carriers of an autosomal recessive condition have a 1 in 4 chance of an affected child, 1 in 2 of a carrier and 1 in 4 of a child who is neither, and the way to answer the question for this pregnancy is a diagnostic test on fetal cells. cfDNA screens for aneuploidy and does not test single-gene recessive conditions on a routine panel, and repeating the parental screen tells you nothing new about the fetus.',
    src: ['pn-acmg21'],
  },
  {
    id: 'aneuploidy-5', topic: 'aneuploidy',
    stem: 'A patient of 41 wants certainty at 12 weeks rather than a probability, and asks about the risk of the procedure.',
    choices: ['Amniocentesis today, with a loss rate of 1 in 200', 'cfDNA first: diagnostic testing is only offered after a positive screen', 'Nothing can be done until 15 weeks', 'Chorionic villus sampling, loss about 0.2%'],
    answer: 3,
    why: 'At 12 weeks the diagnostic option is chorionic villus sampling, and the 2019 meta-analysis put procedure-related loss at 0.20% overall with no significant excess compared with similar-risk pregnancies. Amniocentesis is not performed before 15 weeks, the old 1 in 200 figure is out of date, and no one is obliged to have a screening test before a diagnostic one.',
    src: ['pn-salomon19', 'pn-aafp20'],
  },
  {
    id: 'aneuploidy-6', topic: 'aneuploidy',
    stem: 'Which statement reflects the 2025 SMFM guidance on cfDNA?',
    choices: ['cfDNA is an acceptable first-line screen in triplets', 'Microdeletion screening should be added routinely for everyone', 'Sex chromosome screening is an opt-in choice', 'cfDNA should be reserved for patients aged 35 and over'],
    answer: 2,
    why: 'Consult Series 74 makes cfDNA routinely available to all obstetric patients regardless of age, keeps sex chromosome screening as an opt-in option after counseling, recommends against routine microdeletion and genome-wide copy number screening, and does not recommend cfDNA in higher-order multiples. Restricting it by age belongs to the pre-2020 era.',
    src: ['pn-smfm74', 'pn-smfmnews'],
  },
  {
    id: 'aneuploidy-7', topic: 'aneuploidy',
    stem: 'A patient had a negative cfDNA result at 11 weeks. At 19 weeks the anatomy scan is normal apart from an isolated echogenic intracardiac focus.',
    choices: ['No further aneuploidy evaluation is needed', 'Offer a quad screen', 'Arrange fetal echocardiography and postnatal cardiology review', 'Offer amniocentesis'],
    answer: 0,
    why: 'SMFM Consult 57 is explicit that an isolated soft marker after a negative cfDNA or serum screen does not warrant diagnostic testing, and that an echogenic intracardiac focus needs no echocardiography, follow-up scan or postnatal evaluation. Adding a quad screen after cfDNA for the same trisomies lowers specificity without adding useful information, though AFP for neural tube defects is a separate question.',
    src: ['pn-smfm57'],
  },
];

const F_GEN: Flashcard[] = [
  { id: 'fc-aneuploidy-1', topic: 'aneuploidy', front: 'Detection rate, false-positive rate and positive predictive value', back: 'Detection is the share of affected pregnancies called positive; the false-positive rate is the share of unaffected ones called positive; predictive value is the chance a positive result is true, and it falls as the condition gets rarer.' },
  { id: 'fc-aneuploidy-2', topic: 'aneuploidy', front: 'cfDNA performance for trisomy 21', back: 'Detection 98.8%, false positives 0.04%, pooled positive predictive value 91.8% (88.4 to 94.2) in general-risk singletons.' },
  { id: 'fc-aneuploidy-3', topic: 'aneuploidy', front: 'cfDNA predictive value for trisomy 13 and monosomy X', back: '37.2% for trisomy 13 and 29.5% for 45,X: most positive results are false because the conditions are rare.' },
  { id: 'fc-aneuploidy-4', topic: 'aneuploidy', front: 'Commonest cause of a false-positive cfDNA result', back: 'Confined placental mosaicism, because the DNA tested is placental. Others are a vanishing twin, maternal mosaicism and maternal malignancy.' },
  { id: 'fc-aneuploidy-5', topic: 'aneuploidy', front: 'What SMFM changed in November 2025', back: 'cfDNA routinely available to all; sex chromosome screening opt-in; no routine microdeletion or genome-wide copy number screening; cfDNA acceptable in twins, not in triplets.' },
  { id: 'fc-aneuploidy-6', topic: 'aneuploidy', front: 'Fetal fraction: normal, minimum and what lowers it', back: 'Mean about 8.8% (10.2% in twins); laboratories need roughly 2.5 to 4%. Higher maternal weight, early gestation, trisomy 13 or 18 and low molecular weight heparin lower it.' },
  { id: 'fc-aneuploidy-7', topic: 'aneuploidy', front: 'Chromosomal risk by nuchal translucency thickness', back: '13.5% at 3.0 to 3.4 mm, 21.1% at 3.5 to 4.4, 33.3% at 4.5 to 5.4, 50.5% at 5.5 to 6.4 and 64.5% at 6.5 mm or more.' },
  { id: 'fc-aneuploidy-8', topic: 'aneuploidy', front: 'Procedure-related loss after amniocentesis and chorionic villus sampling', back: '0.30% (0.11 to 0.49) and 0.20% (-0.13 to 0.52); against similar-risk controls 0.12% and -0.11%, both confidence intervals including zero.' },
  { id: 'fc-aneuploidy-9', topic: 'aneuploidy', front: 'Residual risk formula in carrier screening', back: 'Carrier frequency x (1 - detection rate). Cystic fibrosis at 1 in 28 with 90% detection leaves about 1 in 280 after a negative result.' },
  { id: 'fc-aneuploidy-10', topic: 'aneuploidy', front: 'What cfDNA cannot tell you', back: 'Nothing about open neural tube defects, structural anomalies or single-gene disorders, and it is a screen rather than a diagnosis for everything it does cover.' },
];

const C_GEN: CaseFile[] = [
  {
    id: 'case-aneuploidy-1', topic: 'aneuploidy',
    title: 'A high-risk result at 26',
    setting: 'Prenatal clinic, 11+4, first pregnancy',
    steps: [
      {
        prompt: 'Her cfDNA report reads "high risk, trisomy 18". She arrives distressed, having read that the test is 99% accurate. What do you say first?',
        data: [{ label: 'Maternal age', value: '26 years' }, { label: 'Gestational age', value: '11+4' }, { label: 'Fetal fraction', value: '9.4%' }],
        choices: [
          { text: 'That the result is 99% likely to be correct', feedback: 'That confuses detection rate with predictive value, which is the single commonest error in counselling about this test.' },
          { text: 'That trisomy 18 is incompatible with life and she should consider termination', feedback: 'Nothing has been diagnosed yet, and the prognosis conversation comes after a diagnosis.' },
          { text: 'That the laboratory must have made a mistake', feedback: 'False positives are usually biological, from confined placental mosaicism, rather than laboratory error.' },
          { text: 'That detection and predictive value are different numbers', correct: true, feedback: 'Right. Detection and predictive value are different numbers, and the "99% accurate" claim conflates them. The pooled predictive value for trisomy 18 is 65.8%.' },
        ],
      },
      {
        prompt: 'She wants to know what would settle it, today if possible.',
        choices: [
          { text: 'Chorionic villus sampling with microarray', correct: true, feedback: 'Correct. At 11+4 sampling is available; the loss figure is 0.20% overall, and microarray adds resolution beyond a karyotype.' },
          { text: 'A repeat cfDNA sample from a new draw', feedback: 'If the source is confined placental mosaicism, the repeat will be positive again and nothing is resolved.' },
          { text: 'A detailed anatomy scan at 20 weeks instead', feedback: 'Most trisomy 18 fetuses have anomalies, but waiting nine weeks for an indirect answer is not what she asked for.' },
          { text: 'Nothing further until after birth', feedback: 'That removes every option the pregnancy still has.' },
        ],
      },
      {
        prompt: 'Chorionic villus sampling shows a normal 46,XX karyotype and microarray. How do you explain the discrepancy?',
        choices: [
          { text: 'The fetal fraction was too low', feedback: 'At 9.4% the fraction was comfortably adequate.' },
          { text: 'Confined placental mosaicism', correct: true, feedback: 'Yes, and this is the honest explanation for most false positives. Confined placental mosaicism is also found in 1 to 2% of sampling results in the other direction, which is why an amniocentesis occasionally follows.' },
          { text: 'The sampling was wrong and the cfDNA was right', feedback: 'A diagnostic result on fetal tissue outranks a screen, and the known biology runs the other way.' },
          { text: 'Maternal malignancy', feedback: 'It is a recognised but rare cause, considered when multiple chromosomes are abnormal, which is not the case here.' },
        ],
      },
      {
        prompt: 'She asks whether anything else should be watched in the rest of the pregnancy.',
        choices: [
          { text: 'Monthly cfDNA sampling through the pregnancy', feedback: 'There is no role for serial screening after a diagnostic answer.' },
          { text: 'Amniocentesis as well, as a routine', feedback: 'It is considered when sampling shows mosaicism, not after a normal result.' },
          { text: 'Anatomy scan and third-trimester growth', correct: true, feedback: 'Right. Placental mosaicism is not purely a laboratory curiosity: it is associated with impaired placental function and growth restriction.' },
          { text: 'Nothing further, since the karyotype is normal', feedback: 'The karyotype answers the aneuploidy question but not the placental one.' },
        ],
      },
    ],
    takeaway: 'Detection rate is about the test; predictive value is about the patient. A high-risk cfDNA result for a rare trisomy in a young woman is a reason for a diagnostic test, not a diagnosis.',
    src: ['pn-acmg22', 'pn-smfm74', 'pn-salomon19'],
  },
  {
    id: 'case-aneuploidy-2', topic: 'aneuploidy',
    title: 'Carrier results that arrive in the wrong order',
    setting: 'Preconception clinic, a couple planning a first pregnancy',
    steps: [
      {
        prompt: 'She is a carrier of a cystic fibrosis variant on a tier 3 panel. Her partner has not been tested and has no family history. What do you tell her about the risk now?',
        data: [{ label: 'Her result', value: 'CFTR carrier', flag: 'high' }, { label: 'Partner', value: 'untested' }, { label: 'Panel detection rate', value: '90%' }],
        choices: [
          { text: 'The risk is 1 in 4', feedback: 'That applies only if both are carriers.' },
          { text: 'There is no risk unless he has a family history', feedback: 'Most carriers have no family history, which is why population screening exists.' },
          { text: 'The pregnancy should be tested rather than the partner', feedback: 'Testing the partner first is quicker, cheaper and avoids an invasive procedure.' },
          { text: 'About 1 in 112 until her partner is tested', correct: true, feedback: 'Right: one quarter of the partner\'s carrier probability. Giving the number, rather than "we need to test him", is what lets the couple decide how urgently.' },
        ],
      },
      {
        prompt: 'The partner screens negative on the same panel. What is the residual risk?',
        choices: [
          { text: 'About 1 in 1,120', correct: true, feedback: 'Correct: residual risk is carrier frequency times one minus the detection rate, 1/28 x 0.10, then a quarter of that for the pregnancy. A negative screen lowers risk and never removes it.' },
          { text: 'Zero, because he screened negative', feedback: 'No panel detects every variant, which is exactly what residual risk means.' },
          { text: 'Unchanged at about 1 in 112', feedback: 'A negative result does change the number; it just does not reduce it to zero.' },
          { text: '1 in 4, as for two carriers', feedback: 'That is the two-carrier figure, which does not apply once he has screened negative.' },
        ],
      },
      {
        prompt: 'They ask whether the panel result would have been the same had his ancestry been different.',
        choices: [
          { text: 'Only carrier frequency varies, not detection', feedback: 'Both vary, and together they set the residual risk.' },
          { text: 'Detection differs by population, so residual risk does', correct: true, feedback: 'Yes. Panels built around variants common in one population detect less in others, and reported ancestry predicts carrier status poorly in any case.' },
          { text: 'The panel performs identically in every population', feedback: 'That is the assumption the 2021 guidance was written to correct.' },
          { text: 'Ancestry determines whether screening should be offered at all', feedback: 'Tier 3 screening is offered to everyone, regardless of reported ancestry.' },
        ],
      },
      {
        prompt: 'A year later she is pregnant and asks what testing the pregnancy would involve if they had both been carriers.',
        choices: [
          { text: 'An anatomy scan, since echogenic bowel would show it', feedback: 'Echogenic bowel is a reason to test for cystic fibrosis, not a test for it.' },
          { text: 'Newborn screening alone', feedback: 'That is the safety net after birth, not an answer during the pregnancy.' },
          { text: 'Targeted testing for the two known variants', correct: true, feedback: 'Right. When the parental variants are known the fetal test is targeted, fast and definitive; preimplantation genetic testing is the alternative for a future pregnancy.' },
          { text: 'cfDNA, which would detect cystic fibrosis in the fetus', feedback: 'Routine cfDNA screens for aneuploidy, not for single-gene recessive conditions.' },
        ],
      },
    ],
    takeaway: 'Carrier screening is arithmetic the couple can follow: frequency, detection, residual risk, then a quarter. Do that arithmetic out loud before ordering anything invasive.',
    src: ['pn-acmg21', 'pn-salomon19'],
  },
];

/* ───────────────────────── 5. exposures ───────────────────────── */

const T_EXP: Topic = {
  id: 'exposures',
  name: 'Drugs, exposures and birth defects',
  short: 'Exposures',
  pillar: 'prenatal',
  hue: 270,
  icon: 'Pill',
  oneLiner: 'Timing decides what an exposure can do, absolute risk decides what to say about it, and untreated disease is the risk nobody counts.',
  bigIdeas: [
    '2 to 4% of all babies have a major birth defect and 15 to 20% of recognised pregnancies miscarry: every risk figure has to be quoted against that background.',
    'Before 4 weeks an insult is all or none; 4 to 10 weeks is organogenesis, when malformation is possible; after that the damage is growth and function.',
    'Each organ has its own window, so the question is never "is this drug teratogenic" but "was it present during the days that organ was forming".',
    'The commonest harm in this field is stopping a drug the patient needs: epilepsy, bipolar disorder, lupus, transplant and depression all deteriorate without treatment.',
    'Letter categories (A, B, C, D, X) were removed from US labels in 2015 and replaced by narrative sections 8.1, 8.2 and 8.3.',
    'A necessary diagnostic image is never withheld for radiation: fetal dose from a CT of the abdomen and pelvis is about 25 mGy against a 50 mGy threshold for negligible risk.',
  ],
  tools: ['teratogen-clock', 'drug-swap', 'dose-lab'],
  facts: [
    {
      title: 'The background, and the three windows',
      body: '- Background risk in every pregnancy: 2 to 4% major birth defects, 15 to 20% miscarriage in recognised pregnancies. Quote these first, or any other number sounds enormous.\n- **All or none**, up to about 4 weeks: the embryo either dies or repairs completely, because the cells are not yet specialised.\n- **Organogenesis**, about 4 to 10 weeks: the window for structural malformation. Neural tube closes by 6 weeks, the heart forms from 4 to 8, the limbs 5 to 8 and the palate 7 to 12.\n- **Fetal period**, from 10 weeks: growth restriction and functional damage, chiefly to the brain, rather than malformation. Late exposures act on the ductus, the kidney and the newborn.',
      src: ['pn-mtx', 'pn-terato', 'pn-perinatology'],
    },
    {
      title: 'How to read a modern drug label',
      body: 'The Pregnancy and Lactation Labeling Rule took effect on 30 June 2015 and removed the letter categories, which had been read as a risk ranking that they never were.\n- **8.1 Pregnancy**: a risk summary, clinical considerations, the data behind them, and any pregnancy exposure registry.\n- **8.2 Lactation**: amount in milk and the expected effect on the breastfed infant.\n- **8.3 Females and males of reproductive potential**: pregnancy testing, contraception and effects on fertility.\n- A label is the starting point, not the last word: it reflects what the manufacturer submitted, so compare it with a current registry or cohort.',
      src: ['pn-pllr'],
    },
    {
      title: 'Antiseizure drugs: the clearest dose-response in teratology',
      body: 'Major congenital malformation rates in the EURAP registry: valproate 10.3%, phenobarbital 6.5%, phenytoin 6.4%, carbamazepine 5.5%, topiramate 3.9%, oxcarbazepine 3.0%, lamotrigine 2.9%, levetiracetam 2.8%.\n- Dose matters as much as drug: valproate 6.3% up to 650 mg/day, 11.3% from 650 to 1,450, and 25.2% above 1,450; lamotrigine 2.5% up to 325 mg/day and 4.3% above.\n- The valproate label adds spina bifida in 1 to 2% against a background of 0.06 to 0.07%, and a mean IQ of 97 at 6 years against 105 to 108 for other agents.\n- Switch before conception, never abruptly, and never leave a woman of reproductive age on valproate for migraine, where it is contraindicated in pregnancy.',
      src: ['pn-eurap', 'pn-eurapdose', 'pn-vpa'],
    },
    {
      title: 'The drugs that have to be stopped or swapped',
      body: '- **Isotretinoin**: risk described as extremely high; microtia or anotia, cleft palate, conotruncal heart defects, thymic aplasia, hydrocephalus. Clears within about a month, so pregnancy can be planned a month after the last dose.\n- **Methotrexate**: contraindicated for non-cancer indications. At 30 mg/week or less after conception, miscarriage 42% against 22% in unexposed autoimmune disease, and major defects in 2.9% of live births. Contraception for 6 months after the last dose, or 3 months for a male patient.\n- **Mycophenolate**: first-trimester loss about 45%, malformations in about 20% of exposed live births, typically ear atresia and cleft lip and palate. Switch to azathioprine or tacrolimus before conception.\n- **Warfarin**: embryopathy above 8% at more than 5 mg/day and under 3% at 5 mg or less, with the window at 6 to 9 weeks; low molecular weight heparin replaces it except in some mechanical valves.\n- **ACE inhibitors and ARBs**: the damage is second and third trimester renal failure, oligohydramnios and skull hypoplasia, so stopping at the positive test is early enough.',
      src: ['pn-isotret', 'pn-ipledge', 'pn-mtx', 'pn-myco', 'pn-warf', 'pn-terato'],
    },
    {
      title: 'The drugs that should usually be kept',
      body: '- **SSRIs**: no consistent malformation signal; poor neonatal adaptation in a minority, settling within about 2 weeks, and persistent pulmonary hypertension at an absolute risk under 1 to 2 per 1,000. Untreated perinatal depression carries preterm birth, low birth weight and suicide risk, and mental health conditions were the leading cause of pregnancy-related death in 2020.\n- **Lithium**: cardiac malformations 2.41 per 100 against 1.15 per 100 unexposed, adjusted risk ratio 1.65 (1.02 to 2.68), driven by dose (3.22 above 900 mg/day, no signal at 600 mg or less). Use the lowest effective dose, split it, check levels every 4 weeks and weekly near term, and get a fetal echocardiogram.\n- **Levothyroxine, insulin, inhaled asthma therapy, hydroxychloroquine, most antibiotics**: continue.\n- **Acetaminophen**: still the analgesic and antipyretic of pregnancy.',
      src: ['pn-ssri', 'pn-lithium', 'pn-acogapap'],
    },
    {
      title: 'Acetaminophen: what the evidence says',
      body: 'On 22 September 2025 the FDA began a label change citing a possible association between prenatal acetaminophen and neurodevelopmental disorders, while stating that causation was not established.\n- ACOG responded the same day that no reputable study has shown that acetaminophen in any trimester causes neurodevelopmental disorders, and pointed to the harm of untreated fever and pain, headache being an early sign of preeclampsia.\n- A 2026 meta-analysis of 43 studies, pooling 17, found no association in sibling comparisons: autism odds ratio 0.98 (0.93 to 1.03), attention deficit disorder 0.95 (0.86 to 1.05), intellectual disability 0.93 (0.69 to 1.24).\n- Sibling comparison matters because it removes the shared family confounding that makes unadjusted studies look positive. Use the lowest effective dose for the shortest time, as with any drug, and treat fever.',
      src: ['pn-apap', 'pn-acogapap', 'pn-fdaapap'],
      updated: 'Updated 2026',
    },
    {
      title: 'NSAIDs after 20 weeks',
      body: 'The FDA advised in 2020 against NSAIDs from 20 weeks because of fetal renal effects and low amniotic fluid, and from about 30 weeks because of premature constriction of the ductus arteriosus.\n- Between 20 and 30 weeks, if an NSAID is necessary, use the lowest dose for the shortest time, and scan the amniotic fluid if treatment runs beyond 48 hours.\n- Oligohydramnios has appeared as early as 48 hours of treatment and reverses within 72 hours to 6 days in most cases after stopping.\n- Low-dose aspirin 81 mg is exempt and is used at any gestation. Indomethacin is still given deliberately and briefly as a tocolytic before 32 weeks, with the same fluid and ductal caveats.',
      src: ['pn-nsaid'],
    },
    {
      title: 'Alcohol',
      body: 'Fetal alcohol spectrum disorders affect 1 to 5% of US school-aged children; fetal alcohol syndrome was found in 6 to 9 per 1,000 when children were examined in person rather than counted from records.\n- The features are short palpebral fissures, a smooth philtrum and a thin vermilion border, with growth restriction, microcephaly and lifelong cognitive and behavioral impairment.\n- No amount and no trimester has been shown to be safe, because the brain is vulnerable throughout pregnancy, not only during organogenesis.\n- Ask without judgement at every pregnancy, treat dependence as a medical problem, and refer to treatment rather than only advising abstinence. Withdrawal from alcohol in pregnancy is itself dangerous and is managed, not left.',
      src: ['pn-fasd'],
    },
    {
      title: 'Opioids, and the treatment of opioid use disorder',
      body: 'Opioid use disorder in pregnancy is treated with buprenorphine or methadone, not with withdrawal management, which carries relapse, overdose and fetal death.\n- In 2.5 million Medicaid pregnancies, buprenorphine compared with methadone gave an adjusted relative risk of 0.73 (0.71 to 0.75) for neonatal abstinence syndrome, 0.58 (0.53 to 0.62) for preterm birth, 0.72 (0.66 to 0.80) for small for gestational age and 0.56 (0.50 to 0.63) for low birth weight. The study is observational, so these are associations.\n- Plan the newborn course before birth: withdrawal appears 1 to 5 days after delivery, and rooming-in, skin-to-skin contact and breastfeeding reduce the need for pharmacological treatment.\n- Neither drug is a reason to separate mother and infant, and both are compatible with breastfeeding.',
      src: ['pn-oud'],
    },
    {
      title: 'Tobacco and cannabis',
      body: '- **Tobacco**: preterm birth, fetal growth restriction, orofacial clefts, sudden infant death, and double the risk of abnormal bleeding in pregnancy and at delivery. Quitting at any point helps, and the fetus gets more oxygen within a day. Offer behavioral support and discuss pharmacotherapy.\n- **Cannabis**: ACOG Clinical Consensus 10 (October 2025) asks every patient about use before, during and after pregnancy, by asking rather than by urine testing, and states there is no medical indication for cannabis in pregnancy or the postpartum period. Fetal THC concentration is about 10% of the maternal level.\n- Nausea is a common reason given for use: in 9,250 first pregnancies each 500 ng/mg creatinine increment of THC metabolite was associated with higher odds of moderate to severe nausea (adjusted odds ratio 1.6, 1.1 to 2.2).\n- Do not discourage breastfeeding, while discouraging use during lactation. Consent and the implications of drug testing, including reporting, are discussed before any test.',
      src: ['pn-cdcsmoke', 'pn-cannabis'],
      updated: 'Updated 2025',
    },
    {
      title: 'Radiation and imaging',
      body: 'Fetal dose by study: chest radiograph, CT of the head or chest, CT pulmonary angiogram and ventilation-perfusion scan are all under 1 mGy; lumbar spine radiograph and CT abdomen 1 to 10 mGy; CT of the abdomen and pelvis and whole-body PET/CT 11 to 50 mGy.\n- Thresholds for deterministic harm: above 50 to 100 mGy at 2 to 4 weeks, about 200 mGy at 4 to 10 weeks and 10 to 17 weeks, above 250 mGy after 18 weeks. Below 50 mGy the risk is considered negligible.\n- Childhood cancer: an added risk of roughly 1 in 1,700 to 1 in 4,500 at 10 mGy and 1 in 334 to 1 in 909 at 50 mGy, against a background near 1 in 500.\n- MRI without contrast is used at any gestation. Gadolinium is avoided: one first-trimester cohort found an adjusted relative risk of 3.70 (1.55 to 8.85) for stillbirth or neonatal death, probably confounded by the indication.\n- For suspected pulmonary embolism the fetal dose is under 1 mGy either way; the maternal breast dose differs, 10 to 70 mGy for CT pulmonary angiography against under 1.5 mGy for a ventilation-perfusion scan.',
      src: ['pn-lowe19', 'pn-acog723'],
    },
    {
      title: 'Counseling after an exposure',
      body: '- Establish the dates first, in gestational weeks, and convert if the patient counts from conception.\n- Ask what, how much and exactly when, then compare that with the window for the organ in question.\n- Give absolute risk against the 2 to 4% background, not relative risk alone: "the chance rises from about 3 in 100 to about 4 in 100" lands differently from "a 30% increase".\n- Offer a detailed anatomy scan at 18 to 22 weeks, with fetal echocardiography where the expected defects are cardiac.\n- Say plainly when an exposure missed its window, and resist the urge to add caveats: an unnecessarily frightened patient may end a wanted pregnancy over a risk that was never there.',
      src: ['pn-terato', 'pn-isuog22'],
    },
    {
      title: 'Lactation: a separate question',
      body: 'Crossing the placenta and entering milk are different processes, so a drug stopped in pregnancy is not automatically stopped afterwards. Section 8.2 of the label gives the milk data.\n- Most antiseizure drugs, SSRIs, methadone, buprenorphine, heparins, warfarin and hydroxychloroquine are compatible with breastfeeding.\n- The drugs taught with the puerperium are the ones that are not, along with the handling of maternal infection and of substances.',
      src: ['pn-pllr', 'pn-oud'],
    },
  ],
  traps: [
    'Quoting relative risk without the background rate, which turns a small absolute change into a reason to end a pregnancy.',
    'Stopping an antiseizure drug, lithium or an SSRI abruptly on a positive test: the relapse is usually the bigger danger, and the organ in question has often already formed.',
    'Telling a patient her first-trimester ACE inhibitor has harmed the fetus: the damage from this class is a second and third trimester renal effect.',
    'Withholding a CT for pulmonary embolism over 0.3 mGy of fetal radiation.',
    'Treating the letter categories as a ranking. They were removed from US labels in 2015.',
    'Testing for cannabis without consent, or assuming a urine test is a screening tool rather than a question.',
  ],
};

const Q_EXP: Question[] = [
  {
    id: 'exposures-1', topic: 'exposures',
    stem: 'A woman took her usual lisinopril until her pregnancy test at 5+2, then stopped. She is distraught, having read that it causes birth defects.',
    choices: ['The harm is a later-pregnancy renal effect', 'She should have an amniocentesis', 'The first-trimester risk is above 25%', 'Her exposure was in the window for renal damage'],
    answer: 0,
    why: 'ACE inhibitors and ARBs cause fetal renal tubular dysgenesis, anuria, oligohydramnios, skull hypoplasia and pulmonary hypoplasia through action on the fetal kidney in the second and third trimesters, so an exposure stopped at 5 weeks is outside the damaging window. The apparent first-trimester signal (5.9% against 3.3%) comes largely from the underlying hypertension rather than the drug, and nothing here warrants an invasive test.',
    src: ['pn-terato'],
  },
  {
    id: 'exposures-2', topic: 'exposures',
    stem: 'Which exposure is matched to the correct critical window?',
    choices: ['Isotretinoin and craniofacial defects at 20 to 24 weeks', 'Valproate and neural tube defects at 14 to 18 weeks', 'Warfarin embryopathy at about 6 to 9 weeks', 'NSAIDs and ductal constriction at 8 to 12 weeks'],
    answer: 2,
    why: 'Warfarin embryopathy, with nasal hypoplasia and stippled epiphyses, follows exposure at about 6 to 9 weeks. The neural tube closes by 6 weeks, so valproate acts well before 14 weeks; NSAIDs constrict the ductus from about 30 weeks; and isotretinoin damages the branchial structures during organogenesis at 4 to 10 weeks, not in the second trimester.',
    src: ['pn-terato', 'pn-vpa', 'pn-nsaid', 'pn-isotret'],
  },
  {
    id: 'exposures-3', topic: 'exposures',
    stem: 'A patient with epilepsy on valproate 1,500 mg daily presents at 6 weeks, unplanned pregnancy. What is the best action?',
    choices: ['Continue it, involve neurology and plan surveillance', 'Switch to lamotrigine this week at an equivalent dose', 'Add carbamazepine and taper valproate over a week', 'Stop valproate today'],
    answer: 0,
    why: 'At 6 weeks the neural tube has closed, so the exposure that mattered most has already happened, and abrupt withdrawal risks status epilepticus with maternal and fetal hypoxia; the label itself warns against stopping. An unsupervised rapid switch risks the same, and adding carbamazepine makes it polytherapy, which raises malformation risk further. The honest conversation uses the dose-specific figure, 25.2% above 1,450 mg/day in EURAP, alongside a plan for surveillance.',
    src: ['pn-vpa', 'pn-eurapdose'],
  },
  {
    id: 'exposures-4', topic: 'exposures',
    stem: 'A pregnant patient at 24 weeks needs a CT of the abdomen and pelvis for suspected appendicitis after an inconclusive ultrasound and no available MRI.',
    choices: ['Proceed: fetal dose about 25 mGy, below 50 mGy', 'Refuse the CT and observe clinically', 'Proceed only with lead shielding of the uterus, which reduces fetal dose to zero', 'Wait until after delivery'],
    answer: 0,
    why: 'A CT of the abdomen and pelvis delivers about 25 mGy to the fetus, under the 50 mGy level below which deterministic risk is considered negligible, and far below the roughly 200 mGy threshold for malformation or intellectual impairment. Observing a possible appendicitis risks perforation and preterm birth, shielding does not eliminate internal scatter, and waiting until delivery is not an option in an acute abdomen.',
    src: ['pn-lowe19', 'pn-acog723'],
  },
  {
    id: 'exposures-5', topic: 'exposures',
    stem: 'A patient taking sertraline for recurrent major depression asks whether to stop now that she is pregnant.',
    choices: ['Switch to paroxetine', 'Halve the dose for the first trimester', 'Stop: SSRIs cause major malformations', 'Continue: relapse is the bigger risk'],
    answer: 3,
    why: 'SSRIs show no consistent malformation signal at a population level; the recognised effects are poor neonatal adaptation in a minority, settling within about two weeks, and persistent pulmonary hypertension with an absolute risk under 1 to 2 per 1,000. Abrupt discontinuation markedly raises relapse, untreated perinatal depression carries preterm birth, low birth weight and suicide risk, and an arbitrary dose reduction gives the side effects without the benefit.',
    src: ['pn-ssri'],
  },
  {
    id: 'exposures-6', topic: 'exposures',
    stem: 'A patient at 23 weeks has taken ibuprofen three times a day for a week for back pain.',
    choices: ['Stop the NSAID and arrange an ultrasound of amniotic fluid', 'Continue: NSAIDs are safe until 30 weeks', 'Stop the NSAID and arrange fetal echocardiography for ductal closure', 'No action: the risk starts only after 32 weeks'],
    answer: 0,
    why: 'FDA advises avoiding NSAIDs from 20 weeks because of fetal renal effects and oligohydramnios, which has been reported as early as 48 hours of treatment, so the right steps are to stop the drug and look at the fluid; it reverses within 72 hours to 6 days in most cases. Ductal constriction becomes the dominant concern from about 30 weeks, so echocardiography is not what this gestation calls for.',
    src: ['pn-nsaid'],
  },
  {
    id: 'exposures-7', topic: 'exposures',
    stem: 'A patient with opioid use disorder at 16 weeks asks to be tapered off buprenorphine before delivery so that her baby is not affected.',
    choices: ['Stop buprenorphine at 36 weeks', 'Agree and taper over 4 weeks', 'Continue the medication and plan the newborn course', 'Switch to methadone, which does not cause neonatal withdrawal'],
    answer: 2,
    why: 'Treatment of opioid use disorder in pregnancy is maintenance with buprenorphine or methadone, because tapering is followed by high rates of relapse, overdose and fetal death, while neonatal withdrawal is a manageable, time-limited condition. Methadone also causes neonatal withdrawal, more often than buprenorphine in a cohort of 2.5 million pregnancies (adjusted relative risk 0.73 favouring buprenorphine), and stopping at 36 weeks exposes her to relapse at the most dangerous moment.',
    src: ['pn-oud'],
  },
];

const F_EXP: Flashcard[] = [
  { id: 'fc-exposures-1', topic: 'exposures', front: 'Background risks that every counselling conversation starts with', back: '2 to 4% major birth defects and 15 to 20% miscarriage in recognised pregnancies.' },
  { id: 'fc-exposures-2', topic: 'exposures', front: 'The three exposure windows', back: 'All or none to about 4 weeks; organogenesis 4 to 10 weeks (malformation); fetal period from 10 weeks (growth and function).' },
  { id: 'fc-exposures-3', topic: 'exposures', front: 'EURAP malformation rates by antiseizure drug', back: 'Valproate 10.3%, phenobarbital 6.5%, phenytoin 6.4%, carbamazepine 5.5%, topiramate 3.9%, oxcarbazepine 3.0%, lamotrigine 2.9%, levetiracetam 2.8%.' },
  { id: 'fc-exposures-4', topic: 'exposures', front: 'Valproate: the three numbers', back: 'Spina bifida 1 to 2% against 0.06 to 0.07% background; major malformations 9 to 11% at about 1,000 mg/day; mean IQ 97 at 6 years against 105 to 108.' },
  { id: 'fc-exposures-5', topic: 'exposures', front: 'Methotrexate and mycophenolate in numbers', back: 'Methotrexate at 30 mg/week or less: miscarriage 42%, major defects 2.9% of live births. Mycophenolate: first-trimester loss about 45%, malformations about 20%.' },
  { id: 'fc-exposures-6', topic: 'exposures', front: 'NSAIDs in pregnancy: the two gestational limits', back: 'Avoid from 20 weeks (fetal kidney, oligohydramnios) and absolutely from about 30 weeks (ductal constriction). Aspirin 81 mg is exempt.' },
  { id: 'fc-exposures-7', topic: 'exposures', front: 'Lithium and cardiac malformations', back: '2.41 per 100 exposed against 1.15 per 100 unexposed, adjusted risk ratio 1.65 (1.02 to 2.68); 3.22 above 900 mg/day and no signal at 600 mg or less.' },
  { id: 'fc-exposures-8', topic: 'exposures', front: 'Acetaminophen and neurodevelopment, 2026 evidence', back: 'Sibling comparisons found no association: autism 0.98 (0.93 to 1.03), attention deficit disorder 0.95 (0.86 to 1.05), intellectual disability 0.93 (0.69 to 1.24).' },
  { id: 'fc-exposures-9', topic: 'exposures', front: 'Fetal radiation dose landmarks', back: 'Under 1 mGy for chest radiograph, CT pulmonary angiogram and ventilation-perfusion scan; about 25 mGy for CT of the abdomen and pelvis; 50 mGy is the level below which risk is considered negligible.' },
  { id: 'fc-exposures-10', topic: 'exposures', front: 'What replaced the pregnancy letter categories', back: 'The Pregnancy and Lactation Labeling Rule, in force 30 June 2015: narrative sections 8.1 Pregnancy, 8.2 Lactation and 8.3 Females and males of reproductive potential.' },
];

const C_EXP: CaseFile[] = [
  {
    id: 'case-exposures-1', topic: 'exposures',
    title: 'Isotretinoin and a positive test',
    setting: 'Dermatology clinic telephone call, a 22-year-old on isotretinoin',
    steps: [
      {
        prompt: 'She has taken isotretinoin for 7 weeks and a home pregnancy test today is positive. Her last period was 6 weeks ago. What happens first?',
        data: [{ label: 'Gestational age by dates', value: '6+0' }, { label: 'Isotretinoin', value: 'taken daily, last dose yesterday', flag: 'high' }],
        choices: [
          { text: 'Finish the course, since the damage is done', feedback: 'Exposure continues to matter through organogenesis, which runs to about 10 weeks.' },
          { text: 'Repeat the pregnancy test in a week before acting', feedback: 'A week of further exposure in the middle of organogenesis is exactly what must not happen.' },
          { text: 'Reduce the dose by half', feedback: 'There is no safe dose of isotretinoin in pregnancy.' },
          { text: 'Stop the drug today and confirm dating by scan', correct: true, feedback: 'Right. Stopping is immediate, and the dating scan matters because the whole conversation depends on which weeks were exposed.' },
        ],
      },
      {
        prompt: 'She asks what the risk actually is.',
        choices: [
          { text: 'Extremely high, about a quarter affected', correct: true, feedback: 'Yes: name the background, name the absolute risk and name the organs, because this is one of the few exposures where the risk genuinely is large.' },
          { text: 'About the same as the background rate of 2 to 4%', feedback: 'That is false reassurance for one of the strongest known human teratogens.' },
          { text: 'Close to 100% of exposed pregnancies', feedback: 'Overstating the risk is its own harm; most exposed pregnancies do not produce the full phenotype.' },
          { text: 'Unknown, since no human data exist', feedback: 'Extensive data exist, which is why the iPLEDGE program exists.' },
        ],
      },
      {
        prompt: 'She asks how this happened despite the program, and what happens now with iPLEDGE.',
        choices: [
          { text: 'A single method of contraception is sufficient under the current program', feedback: 'Two methods are required unless she commits to continuous abstinence or has had sterilisation.' },
          { text: 'Report the pregnancy, stop dispensing, review contraception', correct: true, feedback: 'Correct. The 2026 modifications let monthly tests be done at home if the prescriber permits, but the pretreatment test must be in a medical setting and the two-method rule is unchanged.' },
          { text: 'Nothing further: the prescription has stopped', feedback: 'Pregnancy reporting is part of the program and feeds the registry.' },
          { text: 'She should restart isotretinoin after delivery immediately regardless of breastfeeding', feedback: 'That is a decision for after birth, with lactation data considered.' },
        ],
      },
      {
        prompt: 'She continues the pregnancy. What surveillance follows, and what should the newborn team be told?',
        data: [{ label: 'Exposure window', value: '4+0 to 6+0 weeks', flag: 'high' }, { label: 'Anatomy scan', value: 'planned 18 to 20 weeks' }],
        choices: [
          { text: 'Amniocentesis for karyotype', feedback: 'Isotretinoin causes malformations, not aneuploidy; a karyotype answers the wrong question.' },
          { text: 'Serial growth scans alone', feedback: 'Growth is not the main concern with this exposure.' },
          { text: 'Detailed anatomy with fetal echocardiography', correct: true, feedback: 'Yes. The exposure sat squarely in organogenesis, so the surveillance and the newborn examination both follow the known phenotype.' },
          { text: 'Routine care, since nothing can be changed now', feedback: 'Surveillance changes where the birth happens and who attends it.' },
        ],
      },
    ],
    takeaway: 'With a true major teratogen the job is to stop the drug, fix the dates, give the absolute risk honestly, and direct both the anatomy scan and the newborn examination at the organs that drug is known to damage.',
    src: ['pn-isotret', 'pn-ipledge', 'pn-terato'],
  },
  {
    id: 'case-exposures-2', topic: 'exposures',
    title: 'The patient who stopped everything',
    setting: 'Prenatal clinic, 9 weeks, bipolar disorder and hypothyroidism',
    steps: [
      {
        prompt: 'On seeing a positive test she stopped lithium 900 mg daily and levothyroxine 100 mcg, and has taken nothing for 3 weeks. She is sleeping 4 hours a night and feels "fast".',
        data: [{ label: 'Gestational age', value: '9+0' }, { label: 'TSH', value: '8.4 mU/L', flag: 'high' }, { label: 'Sleep', value: '4 hours a night', flag: 'low' }],
        choices: [
          { text: 'Keep both stopped until the second trimester', feedback: 'Three more months of untreated hypothyroidism and an evolving manic episode is a far larger risk than either drug.' },
          { text: 'Restart lithium at her previous dose without levels', feedback: 'Lithium is restarted with psychiatry involved and levels followed, because clearance changes in pregnancy.' },
          { text: 'Start valproate instead, which is better tolerated', feedback: 'Valproate carries a 10.3% malformation rate and the lowest IQ outcomes of the antiseizure drugs; it is the wrong substitute in a pregnancy.' },
          { text: 'Restart levothyroxine; urgent psychiatric review', correct: true, feedback: 'Right. Both stops are now causing harm: untreated maternal hypothyroidism affects fetal neurodevelopment, and the sleep change signals relapse.' },
        ],
      },
      {
        prompt: 'She asks about the cardiac risk from lithium that she read about.',
        choices: [
          { text: '2.41 per 100 against 1.15 per 100, dose-dependent', correct: true, feedback: 'Correct, and the absolute difference of about 1 in 100 is what she needs, alongside the fact that the exposure window for the heart is 4 to 10 weeks.' },
          { text: 'Ebstein anomaly occurs in about 1 in 20 exposed pregnancies', feedback: 'That figure comes from early case-control reports and is far too high; right ventricular outflow lesions were 0.60 per 100 exposed.' },
          { text: 'There is no increased risk', feedback: 'There is: adjusted risk ratio 1.65 (1.02 to 2.68), driven by dose.' },
          { text: 'The risk applies to any trimester equally', feedback: 'The cardiac window is 4 to 10 weeks; later lithium exposure raises different issues, around the newborn and maternal levels near term.' },
        ],
      },
      {
        prompt: 'Lithium is restarted at a lower split dose with level monitoring. What else belongs in the plan?',
        choices: [
          { text: 'No monitoring is needed if she feels well', feedback: 'Feeling well is not a level, and in pregnancy the level moves whatever the dose.' },
          { text: 'Fetal echocardiogram and level monitoring', correct: true, feedback: 'Yes. Lithium clearance rises in pregnancy and falls abruptly after delivery, so the plan has to extend through labor and the puerperium.' },
          { text: 'Lithium levels at delivery only', feedback: 'That misses the rise in clearance during pregnancy, which can leave her subtherapeutic for months.' },
          { text: 'Stop lithium at 36 weeks to protect the newborn', feedback: 'Stopping before birth is the period of highest relapse risk, and the puerperium is when bipolar disorder most often relapses.' },
        ],
      },
      {
        prompt: 'The newborn is delivered at 39 weeks. What does the newborn team need from this history?',
        data: [{ label: 'Maternal lithium at delivery', value: 'therapeutic' }, { label: 'Fetal echocardiogram', value: 'normal' }, { label: 'Feeding plan', value: 'breastfeeding intended' }],
        choices: [
          { text: 'That breastfeeding is absolutely contraindicated', feedback: 'It is a shared decision with infant monitoring, not an absolute bar.' },
          { text: 'That the infant needs lithium levels for a month', feedback: 'Monitoring is clinical with selective testing, not a fixed month of levels.' },
          { text: 'Lithium exposure, and a breastfeeding plan', correct: true, feedback: 'Right. The newborn effects are transient and manageable, and breastfeeding decisions are made with the infant monitored rather than by reflex.' },
          { text: 'Nothing: the echocardiogram was normal', feedback: 'The newborn effects of late exposure are separate from the malformation question.' },
        ],
      },
    ],
    takeaway: 'Stopping everything is a decision with its own risks. Put the absolute numbers beside the risk of the untreated illness, restart what is needed, and carry the plan through labor and into the newborn period.',
    src: ['pn-lithium', 'pn-ssri', 'pn-vpa'],
  },
];

/* DOMAIN */
export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [T_PHYS, T_DATE, T_VISIT, T_GEN, T_EXP],
  questions: [...Q_PHYS, ...Q_DATE, ...Q_VISIT, ...Q_GEN, ...Q_EXP],
  flashcards: [...F_PHYS, ...F_DATE, ...F_VISIT, ...F_GEN, ...F_EXP],
  cases: [...C_PHYS, ...C_DATE, ...C_VISIT, ...C_GEN, ...C_EXP],
  notConfirmed: [
    'The GTPAL convention (term, preterm, abortions, living) and the 20-week cut-off for parity are standard US usage and were not re-checked against a primary source.',
    'ACOG Committee Opinion 700 and Committee Opinion 723 are not open; the redating thresholds, term definitions and the 50 mGy level were taken from open documents that restate them (the MSD Manual professional page and Lowe 2019).',
    'ACOG Clinical Consensus 8 (tailored prenatal care), Clinical Consensus 10 (cannabis) and the 2026 gestational weight gain cohort were read in published summaries rather than in the original articles.',
    'Fetal weights and milestones by week come from a compiled reference table rather than from a single primary growth study; they are teaching averages.',
    'The statement that uterine blood flow reaches several hundred millilitres a minute at term is a general teaching point and was not re-checked in a primary source.',
    'Trimester-specific TSH ranges differ between sources and assays; the ranges shown come from one review table, and the commonly quoted 4.0 mU/L pregnancy upper limit was not re-checked against the thyroid guideline that sets it.',
    'Isotretinoin: the FDA label states the risk is extremely high without a percentage; the "about a quarter of exposed pregnancies" figure comes from a 2023 review of published series.',
    'The warfarin dose thresholds (above 8% embryopathy over 5 mg/day, under 3% at 5 mg/day or less) were reused from the verified file of the maternal disease domain, where they were taken from a single-centre cohort.',
  ],
};
