import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in obgyn-work/verified-pl.md. Rules from copyrighted bulletins are restated in our own words and cited. */
const SOURCES: Source[] = [
  { id: 'pl-silver06', label: 'Silver RM and others. Maternal morbidity associated with multiple repeat cesarean deliveries. Obstet Gynecol 2006', year: 2006, url: 'https://pubmed.ncbi.nlm.nih.gov/16738145/', note: 'abstract' },
  { id: 'pl-figopas19', label: 'Jauniaux E and others. FIGO classification for the clinical diagnosis of placenta accreta spectrum disorders. Int J Gynaecol Obstet 2019', year: 2019, url: 'https://pubmed.ncbi.nlm.nih.gov/31173360/', note: 'abstract; grades read in Einerson 2023' },
  { id: 'pl-bcmpas25', label: 'Baylor College of Medicine guideline: Placenta accreta spectrum, October 2025', year: 2025, url: 'https://www.bcm.edu/sites/default/files/placenta-accreta-spectrum.pdf' },
  { id: 'pl-bcmprevia25', label: 'Baylor College of Medicine guideline: Placenta previa and vasa previa, September 2025', year: 2025, url: 'https://www.bcm.edu/sites/default/files/placenta-previa-and-vasa-previa.pdf' },
  { id: 'pl-acog831', label: 'ACOG Committee Opinion 831: Medically indicated late-preterm and early-term deliveries, 2021', year: 2021, url: 'https://www.acog.org/clinical/clinical-guidance/committee-opinion/articles/2021/07/medically-indicated-late-preterm-and-early-term-deliveries', note: 'its timing table was not in the page served; weeks confirmed from SMFM, Baylor and Einerson 2023' },
  { id: 'pl-smfm37', label: 'SMFM Consult Series 37: Diagnosis and management of vasa previa, 2015', year: 2015, url: 'https://publications.smfm.org/publications/215-society-for-maternal-fetal-medicine-consult-series-37' },
  { id: 'pl-oyelese23', label: 'Oyelese Y and others. Vasa previa. Obstet Gynecol 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10424826/' },
  { id: 'pl-vasa24', label: 'Oyelese Y and others. Vasa previa in singleton pregnancies: international expert consensus. Am J Obstet Gynecol 2024', year: 2024, url: 'https://discovery.ucl.ac.uk/10190067/1/1-s2.0-S0002937824004423-main.pdf' },
  { id: 'pl-rcog27a', label: 'RCOG Green-top Guideline 27a: Placenta praevia and placenta accreta, 2018', year: 2018, url: 'https://openaccess.sgul.ac.uk/112723/1/PlacentaPraeviaandAccreta%2BGTG27A%2BAccepted%2Bversion.pdf' },
  { id: 'pl-einerson23', label: 'Einerson BD and others. Placenta accreta spectrum. Obstet Gynecol 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10491415' },
  { id: 'pl-paccreta22', label: 'Sentilhes L and others. Conservative management or cesarean hysterectomy for placenta accreta spectrum (PACCRETA). Am J Obstet Gynecol 2022', year: 2022, url: 'https://pubmed.ncbi.nlm.nih.gov/34914894/', note: 'abstract' },
  { id: 'pl-maged23', label: 'Maged AM and others. Diagnostic accuracy of ultrasound in placenta accreta spectrum: meta-analysis. BMC Pregnancy Childbirth 2023', year: 2023, url: 'https://bmcpregnancychildbirth.biomedcentral.com/articles/10.1186/s12884-023-05675-6' },
  { id: 'pl-jansen19', label: 'Jansen C and others. Vaginal delivery in women with a low-lying placenta: meta-analysis. BJOG 2019', year: 2019, url: 'https://research.monash.edu/en/publications/vaginal-delivery-in-women-with-a-low-lying-placenta-a-systematic-/', note: 'abstract' },
  { id: 'pl-bonanni25', label: 'Bonanni G and others. Postpartum hemorrhage in patients with a low-lying placenta: meta-analysis. Obstet Gynecol 2025', year: 2025, url: 'https://www.binasss.sa.cr/dic25/43.pdf' },
  { id: 'pl-vahanian15', label: 'Vahanian SA and others. Placental implantation abnormalities and risk of preterm delivery: meta-analysis. Am J Obstet Gynecol 2015', year: 2015, url: 'https://pubmed.ncbi.nlm.nih.gov/26428506/', note: 'abstract' },
  { id: 'pl-cresswell13', label: 'Cresswell JA and others. Prevalence of placenta praevia by world region: meta-analysis. Trop Med Int Health 2013', year: 2013, url: 'https://pubmed.ncbi.nlm.nih.gov/23551357/', note: 'abstract' },
  { id: 'pl-merckprevia', label: 'MSD Manual Professional: Placenta previa', year: 2025, url: 'https://www.merckmanuals.com/professional/gynecology-and-obstetrics/abnormalities-of-pregnancy/placenta-previa' },
  { id: 'pl-fmh11', label: 'Solomonia N and others. Fetal-maternal hemorrhage: a case and literature review. AJP Rep 2011', year: 2011, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3653511' },
  { id: 'pl-hadlock91', label: 'Hadlock FP and others. In utero analysis of fetal growth: a sonographic weight standard. Radiology 1991', year: 1991, url: 'https://obgyn.utoronto.ca/sites/default/files/Hadlock%20Growth%20Chart-Radiology-1991.pdf' },
  { id: 'pl-fpv', label: 'Perinatology.com: Fetoplacental blood volume formula (Mandelbrot 1988)', year: 2024, url: 'https://www.perinatology.com/protocols/rhc.htm', note: 'secondary page quoting the 1988 paper' },
  { id: 'pl-apt', label: 'Family Practice Notebook: Modified Apt test', year: 2024, url: 'https://fpnotebook.com/OB/Lab/MdfdAptTst.htm', note: 'secondary source for the method' },
  { id: 'pl-nrpvol', label: 'Sankaran D and others. Role of volume replacement during neonatal resuscitation in the delivery room. Children 2022', year: 2022, url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9601259/' },
  { id: 'pl-aha25neo', label: 'American Heart Association and American Academy of Pediatrics 2025 guidelines, Part 5: Neonatal resuscitation', year: 2025, url: 'https://cpr.heart.org/en/resuscitation-science/cpr-and-ecc-guidelines/neonatal-resuscitation', note: 'summary recommendations read' },
  { id: 'pl-brandt23', label: 'Brandt JS and Ananth CV. Placental abruption at near-term and term gestations. Am J Obstet Gynecol 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10176440/' },
  { id: 'pl-chen25', label: 'Chen D and others. Independent risk factors for placental abruption: meta-analysis. BMC Pregnancy Childbirth 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11938633/' },
  { id: 'pl-msdabruption', label: 'MSD Manual Professional: Placental abruption', year: 2025, url: 'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/antenatal-complications/placental-abruption-abruptio-placentae' },
  { id: 'pl-trauma14', label: 'Murphy NJ and Quinlan JD. Trauma in pregnancy: assessment, management, and prevention. Am Fam Physician 2014', year: 2014, url: 'https://www.aafp.org/pubs/afp/issues/2014/1115/p717.html' },
  { id: 'pl-who25', label: 'WHO, FIGO and ICM: Consolidated guidelines for the prevention, diagnosis and treatment of postpartum haemorrhage, 2025', year: 2025, url: 'https://www.ncbi.nlm.nih.gov/books/NBK619233/', note: 'recommendations 1 to 29 read in full; the rest was not in the page served' },
  { id: 'pl-aafp17', label: 'Evensen A and others. Postpartum hemorrhage: prevention and treatment. Am Fam Physician 2017', year: 2017, url: 'https://www.aafp.org/pubs/afp/issues/2017/0401/p442.html' },
  { id: 'pl-acog183', label: 'ACOG Practice Bulletin 183: Postpartum hemorrhage, 2017', year: 2017, url: 'https://pubmed.ncbi.nlm.nih.gov/28937571/', note: 'copyrighted; definition confirmed from AAFP 2017 and a 2026 UT Southwestern lecture' },
  { id: 'pl-utsw26', label: 'UT Southwestern: Postpartum hemorrhage lecture, April 2026', year: 2026, url: 'https://cme.utsouthwestern.edu/sites/default/files/course/2026-04/830am_Final_Postpartum%20Hemorrhage_Morgan.Thompson.pdf' },
  { id: 'pl-emotive23', label: 'Gallos I and others. Randomized trial of early detection and treatment of postpartum hemorrhage (E-MOTIVE). N Engl J Med 2023', year: 2023, url: 'https://pubmed.ncbi.nlm.nih.gov/37158447/', note: 'abstract' },
  { id: 'pl-woman17', label: 'Shakur H and others. Effect of early tranexamic acid administration in women with post-partum haemorrhage (WOMAN). Lancet 2017', year: 2017, url: 'https://pubmed.ncbi.nlm.nih.gov/28456509/' },
  { id: 'pl-womantwo24', label: 'WOMAN-2 Trial Collaborators. Tranexamic acid on postpartum bleeding in women with anaemia (WOMAN-2). Lancet 2024', year: 2024, url: 'https://pubmed.ncbi.nlm.nih.gov/39461792/', note: 'abstract' },
  { id: 'pl-traap21', label: 'Sentilhes L and others. Tranexamic acid for the prevention of blood loss after cesarean delivery (TRAAP2). N Engl J Med 2021', year: 2021, url: 'https://pubmed.ncbi.nlm.nih.gov/33913639/', note: 'abstract' },
  { id: 'pl-mfmu23', label: 'Pacheco LD and others. Tranexamic acid to prevent obstetrical hemorrhage after cesarean delivery. N Engl J Med 2023', year: 2023, url: 'https://pubmed.ncbi.nlm.nih.gov/37043652/', note: 'abstract' },
  { id: 'pl-champion18', label: 'Widmer M and others. Heat-stable carbetocin versus oxytocin to prevent hemorrhage after vaginal birth (CHAMPION). N Engl J Med 2018', year: 2018, url: 'https://pubmed.ncbi.nlm.nih.gov/29949473/', note: 'abstract' },
  { id: 'pl-fpin23', label: 'AAFP Clinical Inquiries: Drugs to prevent postpartum hemorrhage. Am Fam Physician 2023', year: 2023, url: 'https://www.aafp.org/afp/2023/0500/fpin-ci-postpartum-hemorrhage' },
  { id: 'pl-figo23', label: 'AAFP practice guideline summary: Management of postpartum hemorrhage, recommendations from FIGO, 2023', year: 2023, url: 'https://www.aafp.org/pubs/afp/issues/2023/0400/practice-guidelines-postpartum-hemorrhage.pdf' },
  { id: 'pl-causes25', label: 'Yunas I and others. Causes of and risk factors for postpartum haemorrhage: meta-analysis. Lancet 2025', year: 2025, url: 'https://pubmed.ncbi.nlm.nih.gov/40188841/', note: 'abstract' },
  { id: 'pl-nathan15', label: 'Nathan HL and others. Shock index: an effective predictor of outcome in postpartum haemorrhage? BJOG 2015', year: 2015, url: 'https://pubmed.ncbi.nlm.nih.gov/25546050/', note: 'abstract' },
  { id: 'pl-charbit07', label: 'Charbit B and others. The decrease of fibrinogen is an early predictor of the severity of postpartum hemorrhage. J Thromb Haemost 2007', year: 2007, url: 'https://pubmed.ncbi.nlm.nih.gov/17087729/', note: 'abstract' },
  { id: 'pl-collins19', label: 'Collins PW and others. Management of postpartum haemorrhage: from research into practice. Int J Obstet Anesth 2019', year: 2019, url: 'https://orca.cardiff.ac.uk/115011/1/Management%20of%20PPH.pdf' },
  { id: 'pl-qbl', label: 'AWHONN Practice Brief: Quantification of blood loss', year: 2015, url: 'https://mihp.utah.gov/wp-content/uploads/Association-of-Womens-Health-Obstetric-and-Neonatal-Nurses-AWHONN-Quantification-of-Blood-Loss-Practice-Brief.pdf' },
  { id: 'pl-volume', label: 'Maternal body weight and estimated circulating blood volume: a non-linear approach. Lancaster University accepted manuscript', year: 2022, url: 'https://eprints.lancs.ac.uk/191237/1/Maternal_body_weight_and_estimated_circulating_blood_volume_A_non_linear_approach_Accepted_Version.pdf' },
  { id: 'pl-stages', label: 'CMQCC Obstetric hemorrhage emergency management plan, version 2.0 (Indiana copy)', year: 2014, url: 'https://secure.in.gov/health/mch/files/ipqic/Emergency-Management-Plan.pdf', note: 'version 3.0 (2022) exists but its text was not readable' },
  { id: 'pl-tch24', label: "Texas Children's Hospital obstetric hemorrhage checklist, October 2024", year: 2024, url: 'https://www.texaschildrens.org/sites/tc/files/uploads/documents/OB%20Hemorrhage%20%20Checklist%2010_01_2024.pdf' },
  { id: 'pl-methergine', label: 'Methylergonovine maleate injection prescribing information, June 2025', year: 2025, url: 'https://drugs.com/pro/methylergonovine-maleate-injection.html' },
  { id: 'pl-hemabate', label: 'DailyMed: Hemabate (carboprost tromethamine) prescribing information', year: 2024, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3d282998-ff0c-480a-bd80-155606ef0a65' },
  { id: 'pl-pearle20', label: "D'Alton ME and others. Intrauterine vacuum-induced hemorrhage-control device (PEARLE). Obstet Gynecol 2020", year: 2020, url: 'https://pubmed.ncbi.nlm.nih.gov/32909970/' },
  { id: 'pl-jadaifu', label: 'Organon: JADA System instructions for use', year: 2025, url: 'https://www.organon.com/product/usa/pi_circulars/j/jada/jada_system_ifu_blue_seal.pdf' },
  { id: 'pl-jadafda26', label: 'FDA 510(k) K253642: JADA System, cleared 15 May 2026', year: 2026, url: 'https://www.accessdata.fda.gov/cdrh_docs/pdf25/K253642.pdf' },
  { id: 'pl-balloon20', label: 'Suarez S and others. Uterine balloon tamponade for postpartum hemorrhage: meta-analysis. Am J Obstet Gynecol 2020', year: 2020, url: 'https://pubmed.ncbi.nlm.nih.gov/31917139/', note: 'abstract' },
  { id: 'pl-inversion24', label: 'Pararajasingam SS and others. Uterine inversion. BJA Education 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10928309' },
  { id: 'pl-secondary22', label: 'Chainarong N and others. Secondary postpartum hemorrhage: incidence, etiologies, and clinical courses. PLoS One 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8887715' },
  { id: 'pl-smfm9', label: 'SMFM Clinical Guideline 9: Amniotic fluid embolism, diagnosis and management, 2016', year: 2016, url: 'https://assets.noviams.com/novi-file-uploads/smfm/Publications_and_Guidelines/Clinical_Guidelines/CG_9_amniotic_fluid_embolism.pdf' },
  { id: 'pl-clark16', label: 'Clark SL and others. Proposed diagnostic criteria for the case definition of amniotic fluid embolism in research studies. Am J Obstet Gynecol 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5072279' },
  { id: 'pl-aok22', label: 'Combs CA and others. Amniotic fluid embolism: management using a checklist. OBG Management 2022', year: 2022, url: 'https://www.mdedge.com/obgyn/article/256247/obstetrics/amniotic-fluid-embolism-management-using-checklist/page/0/2' },
  { id: 'pl-calcium', label: 'Rossaint R and others. European guideline on management of major bleeding and coagulopathy following trauma, sixth edition. Crit Care 2023', year: 2023, url: 'https://doi.org/10.1186/s13054-023-04327-7', note: 'trauma guideline; its calcium target is borrowed for obstetric bleeding' },
];

/* ─────────────────────────── 1. previa, vasa previa, accreta ─────────────────────────── */
const PREVIA: Topic = {
  id: 'previa-pas', name: 'Previa, vasa previa and accreta', short: 'Previa', pillar: 'late', hue: 275, icon: 'Layers',
  oneLiner: 'Measure the placental edge in millimeters, look for vessels over the os, count the cesareans, then set the date and the place of birth.',
  bigIdeas: [
    'Two words are enough: previa covers the internal os, low-lying ends within 20 mm of it. Everything else is a distance in millimeters.',
    'Most low placentas found at 20 weeks clear by 32 weeks because the lower segment grows and the edge is carried up.',
    'Previa bleeds from the mother. Vasa previa bleeds from the fetus, who has about 300 mL to lose at term.',
    'Previa plus one or more cesarean scars means accreta until imaging says otherwise. The number of scars sets the risk.',
    'Accreta kills by surprise. Planned birth at 34+0 to 35+6 with the placenta left alone is the safest version.',
  ],
  tools: ['placenta-map', 'pas-risk', 'apt-lab'],
  facts: [
    { title: 'Words to use', body: '- Placenta previa: the placenta covers the internal cervical os.\n- Low-lying placenta: the edge ends less than 20 mm from the os without covering it.\n- Internal os distance: edge to os in millimeters on transvaginal scan.\n- "Partial" and "marginal" previa are retired terms: report the distance.', src: ['pl-bcmprevia25', 'pl-rcog27a'] },
    { title: 'How common, and in whom', body: 'About 5 in 1,000 pregnancies (5.2, 95% CI 4.5 to 5.9). Prior cesarean, curettage or myomectomy, multiparity, older age, smoking and twins raise the risk. After one cesarean previa occurs in about 10 in 1,000 births, after three or more in 28 in 1,000.', src: ['pl-cresswell13', 'pl-rcog27a', 'pl-merckprevia'] },
    { title: 'Why a low placenta moves', body: 'The placenta does not walk. The lower uterine segment lengthens in the third trimester and carries the edge away from the os, while villi over the poorly supplied cervix wither. A previa found before 24 weeks clears by delivery in up to 88%, a low-lying placenta in about 90%.\n- Rescan at 32 weeks, then at 36 weeks if still low.\n- After it clears, look once for vessels left behind over the os.', src: ['pl-bcmprevia25', 'pl-rcog27a'] },
    { title: 'Bleeding course and the exam rule', body: 'Sudden, painless bleeding is typical, but contractions can come with it and some patients never bleed. After 20 weeks nobody puts a finger in the cervix until a scan has excluded previa. A speculum and a transvaginal probe are safe, because neither enters the cervical canal.', src: ['pl-merckprevia'] },
    { title: 'Bleeding risk by week, hospital or home', body: 'Risk of an emergency bleed by the end of each week with previa:\n- 35 weeks: 4.7%\n- 36 weeks: 15%\n- 37 weeks: 30%\n- 38 weeks: 59%\nA cervix of 31 mm or less before 34 weeks marks those most likely to need an early emergency cesarean. Admit for a bleed. Once a first bleed settles many go home, if they can return at once; those who never bled do as well at home. A repeat bleed usually means staying until birth.', src: ['pl-rcog27a', 'pl-merckprevia'], varies: true },
    { title: 'Birth with previa or a low-lying placenta', body: '- Previa, no bleeding: cesarean at 36+0 to 37+6 (UK: 36+0 to 37+0).\n- Heavy bleeding, shock or a failing fetus: cesarean now, at any gestation.\n- Edge 11 to 20 mm: labor is reasonable, 85% gave birth vaginally.\n- Edge 1 to 10 mm: 43% did, so decide together.\n- Expect more bleeding after birth: 16.0% with a low-lying placenta against 5.8%, and 29% if it never cleared.', src: ['pl-bcmprevia25', 'pl-acog831', 'pl-rcog27a', 'pl-jansen19', 'pl-bonanni25'], varies: true, updated: 'Updated 2025' },
    { title: 'Vasa previa: definition and types', body: 'Fetal vessels cross the membranes over or near the os with no cord jelly or placenta around them. About 1 in 1,200 to 1 in 2,500 births.\n- Type 1: the cord inserts into the membranes (velamentous).\n- Type 2: vessels link the main placenta to an extra lobe.\n- Type 3: a vessel leaves the edge, loops through the membranes and returns.\nIVF, a low placenta at 20 weeks, extra lobes and twins raise the risk. The old 2 cm limit is not proven safe: the 2024 consensus set no fixed distance.', src: ['pl-oyelese23', 'pl-vasa24', 'pl-smfm37'], updated: 'Updated 2024' },
    { title: 'Vasa previa: diagnosis decides survival', body: 'Found before labor, 97% of babies survive. Missed, about 56% die. Look with transvaginal color Doppler when the cord insertion is low or velamentous.\n- Recheck at about 32 weeks: 15 to 40% of second-trimester cases resolve.\n- Steroids at 28 to 32 weeks and admission at 30 to 34 weeks are individual choices.\n- Cesarean before labor or rupture of membranes: 34+0 to 37+0 (SMFM), 35 to 37 weeks (2024 consensus).', src: ['pl-oyelese23', 'pl-smfm37', 'pl-vasa24'], varies: true },
    { title: 'Accreta: what goes wrong', body: 'Placenta accreta spectrum means villi attach to or grow through muscle because the decidua, the layer that lets the placenta peel off, is missing over a scar. FIGO grades what the surgeon sees:\n- Grade 1: will not separate cleanly.\n- Grade 2: bulge, dense surface vessels, dimpling on traction.\n- Grade 3a: placenta through the serosa; 3b: into the bladder; 3c: into other pelvic organs.\nA cesarean scar pregnancy is the first-trimester form of the same disease: see topic ectopic.', src: ['pl-einerson23', 'pl-figopas19'] },
    { title: 'Accreta: the number that sets the risk', body: 'Risk at the 1st, 2nd, 3rd, 4th and 5th or later cesarean:\n- With previa: 3, 11, 40, 61 and 67%.\n- Without previa: 0.03, 0.2, 0.1, 0.8 and 0.8% (4.7% at the 6th).\nHysterectomy was needed at 0.65% of first and 8.99% of sixth or later cesareans.', src: ['pl-silver06', 'pl-bcmpas25'] },
    { title: 'Accreta on ultrasound', body: 'Pooled sensitivity 87% and specificity 86%. Lacunae 79 and 81%, lost clear zone 78 and 88%, thin myometrium 76 and 89%, bridging vessels 66 and 93%, broken bladder line 46 and 98%. No single sign is enough, and a clean scan does not cancel a previa over three scars. MRI is worth doing only when it will add something ultrasound could not show.', src: ['pl-maged23', 'pl-einerson23'] },
    { title: 'Accreta: the birth plan', body: '- Accreta center, multidisciplinary team, hemoglobin optimized, blood ready.\n- 34+0 to 35+6 if stable (UK 35+0 to 36+6), after steroids.\n- Uterine incision away from the placenta, baby out, placenta left alone, hysterectomy.\n- Leaving the placenta to keep the uterus: over 4 units of red cells in 16.3% against 59.0% after hysterectomy (RR 0.29, 0.19 to 0.45, observational), with more infection, embolization and readmission.', src: ['pl-einerson23', 'pl-rcog27a', 'pl-paccreta22'], varies: true },
    { title: 'What it means for the newborn', body: 'Prematurity is the main harm. Preterm birth: 27% with a low-lying placenta, 44% with previa, 58% with accreta, 82% with vasa previa. With previa, NICU admission is about 4 times and neonatal death about 5 times as frequent (RR 5.44, 3.03 to 9.78). After a bleed ask for the baby\'s hemoglobin at birth and again within hours: the first value can look normal before fluid shifts.', src: ['pl-vahanian15'] },
  ],
  traps: [
    'Calling a placenta 25 mm from the os "low-lying". At 20 mm or more the placenta is clear.',
    'Refusing a transvaginal scan for fear of bleeding. It is the test of choice; the finger is the danger.',
    'Stopping the search when a low placenta clears. Vessels can stay behind over the os.',
    'Pulling on a placenta that does not separate. In accreta that starts the hemorrhage.',
    'Waiting for an Apt or Kleihauer test while the tracing turns sinusoidal.',
    'Booking an accreta at 37 weeks as if it were a plain previa.',
  ],
};

const Q1: Question[] = [
  { id: 'previa-pas-1', topic: 'previa-pas', stem: 'At 20 weeks a transvaginal scan shows the posterior placental edge 12 mm from the internal os without covering it. There is no bleeding and no prior surgery. What is the next step?', choices: ['Pelvic rest and admission at 28 weeks', 'Repeat transvaginal scan at 32 weeks', 'MRI to exclude accreta at 24 weeks', 'Schedule cesarean at 36 to 37 weeks', 'No further imaging of the placenta'], answer: 1, why: 'This is a low-lying placenta (edge under 20 mm), and about 9 in 10 clear before term, so the position is checked again at 32 weeks. Booking a cesarean or admission now treats a problem that will probably vanish. Dropping it is wrong too: the edge still has to be shown clear, and vessels left over the os excluded.', src: ['pl-rcog27a', 'pl-bcmprevia25'] },
  { id: 'previa-pas-2', topic: 'previa-pas', stem: 'A 33-year-old with two prior cesareans has an anterior placenta previa at 28 weeks. What is her approximate risk of placenta accreta spectrum at the coming cesarean?', choices: ['3%', '11%', '25%', '40%', '67%'], answer: 3, why: 'The coming birth would be her third cesarean, and in the 723 women with previa in Silver\'s cohort the risk at the third was 40%. The tempting 11% belongs to the second cesarean, that is one prior scar. The figures count the cesarean being done, not the scars already there.', src: ['pl-silver06'] },
  { id: 'previa-pas-3', topic: 'previa-pas', stem: 'At 38 weeks membranes rupture with a gush of dark red fluid. Minutes later the tracing, normal until then, turns sinusoidal and then falls to 70 beats per minute. The mother feels well: BP 122/76, pulse 84. What should happen now?', choices: ['Send an Apt test and await the result', 'Start oxytocin and place a scalp electrode', 'Immediate cesarean with the neonatal team', 'Give tranexamic acid and repeat the tracing', 'Biophysical profile within the next hour'], answer: 2, why: 'Bleeding at membrane rupture with a stable mother and a failing fetus is ruptured vasa previa until proven otherwise. The whole term fetal blood volume is about 300 mL, so minutes count. An Apt test is slow and insensitive and must not delay birth; tranexamic acid treats maternal bleeding.', src: ['pl-oyelese23'] },
  { id: 'previa-pas-4', topic: 'previa-pas', stem: 'Placenta previa persists at 36+0 weeks in a 30-year-old with no bleeding and no uterine scar. Which plan fits current US guidance?', choices: ['Cesarean between 36+0 and 37+6', 'Cesarean at 34 weeks after steroids', 'Induction at 39 weeks if no bleeding', 'Cesarean at 39 weeks after a lung test', 'Labor if the head reaches the brim'], answer: 0, why: 'Uncomplicated previa is delivered by cesarean at 36+0 to 37+6. The risk of an emergency bleed climbs from 15% by 36 weeks to 59% by 38 weeks, so 39 weeks is too late. Delivery at 34 weeks is for suspected accreta or for bleeding, and lung-maturity testing no longer guides timing.', src: ['pl-acog831', 'pl-bcmprevia25', 'pl-rcog27a'] },
  { id: 'previa-pas-5', topic: 'previa-pas', stem: 'During a planned repeat cesarean for previa the surgeon sees a bulging, purple lower segment with dense surface vessels before opening the uterus. The patient is stable. What is the safest next move?', choices: ['Cut through the placenta to deliver quickly', 'Deliver the baby, then peel the placenta off by hand', 'Give oxytocin and wait for separation', 'Incise away from the placenta, leave it alone', 'Close at once and give methotrexate'], answer: 3, why: 'The findings are FIGO grade 2 accreta. Entering away from the placenta and leaving it attached avoids the torrent that follows partial separation; hysterectomy or, with consent and expertise, conservative care comes next. Peeling, or waiting for a placenta that cannot separate, starts the hemorrhage. If the baby is not compromised and the unit lacks an accreta team, pausing to bring help or transfer is reasonable.', src: ['pl-einerson23', 'pl-rcog27a'] },
  { id: 'previa-pas-6', topic: 'previa-pas', stem: 'Which finding on a 32-week scan has the highest specificity for placenta accreta spectrum?', choices: ['Placental lacunae with fast flow', 'Loss of the retroplacental clear zone', 'Myometrium under 1 mm thick', 'Interruption of the bladder wall line', 'An anterior rather than posterior placenta'], answer: 3, why: 'A broken bladder line had a pooled specificity of 98%, but a sensitivity of only 46%: it rules in, it never rules out. Lacunae are found more often (79%) but are less specific (81%). An anterior site is a setting for risk, not a sign.', src: ['pl-maged23'] },
  { id: 'previa-pas-7', topic: 'previa-pas', stem: 'At 37 weeks a placental edge lies 14 mm from the os. The patient has never bled and hopes for a vaginal birth. What do you tell her?', choices: ['Cesarean is required below 20 mm', 'Labor is reasonable: about 85% succeed', 'Labor is safe only after 39 weeks', 'Her chance of vaginal birth is about 43%', 'A digital exam will settle the question'], answer: 1, why: 'With an edge 11 to 20 mm away, 85% of those who tried labor gave birth vaginally. The figure of 43% belongs to edges within 10 mm. She still needs a unit with blood and an operating room at hand, since hemorrhage after birth is more frequent (16.0% against 5.8%).', src: ['pl-jansen19', 'pl-bonanni25'] },
];

const F1: Flashcard[] = [
  { id: 'fc-previa-pas-1', topic: 'previa-pas', front: 'Placenta previa and low-lying placenta: definitions', back: 'Previa covers the internal os. Low-lying: edge under 20 mm from the os, not covering it.' },
  { id: 'fc-previa-pas-2', topic: 'previa-pas', front: 'Rescan weeks for a low placenta found at 20 weeks', back: '32 weeks, then 36 weeks if still low.' },
  { id: 'fc-previa-pas-3', topic: 'previa-pas', front: 'Date and route of birth for uncomplicated previa', back: 'Cesarean at 36+0 to 37+6 (UK 36+0 to 37+0).' },
  { id: 'fc-previa-pas-4', topic: 'previa-pas', front: 'Accreta risk with previa at the 1st to 5th cesarean', back: '3, 11, 40, 61, 67%.' },
  { id: 'fc-previa-pas-5', topic: 'previa-pas', front: 'Vasa previa: three types', back: '1 velamentous cord; 2 vessels between lobes; 3 vessel that leaves the edge and returns to it.' },
  { id: 'fc-previa-pas-6', topic: 'previa-pas', front: 'Vasa previa: survival with and without prenatal diagnosis', back: '97% survive when known; about 56% die when missed.' },
  { id: 'fc-previa-pas-7', topic: 'previa-pas', front: 'Delivery window for suspected accreta', back: '34+0 to 35+6 if stable (UK 35+0 to 36+6), at an accreta center.' },
  { id: 'fc-previa-pas-8', topic: 'previa-pas', front: 'FIGO accreta grades', back: '1 adherent; 2 bulge and vessels; 3a serosa, 3b bladder, 3c other pelvic organs.' },
  { id: 'fc-previa-pas-9', topic: 'previa-pas', front: 'Which exam is forbidden in late bleeding before a scan?', back: 'The digital cervical exam. Speculum and transvaginal ultrasound are safe.' },
  { id: 'fc-previa-pas-10', topic: 'previa-pas', front: 'Risk of an emergency bleed with previa by 36 and by 38 weeks', back: '15% by 36 weeks, 59% by 38 weeks.' },
];

const C1: CaseFile[] = [
  {
    id: 'case-previa-pas-1', topic: 'previa-pas', title: 'Three scars and a previa', setting: 'Prenatal clinic to operating room, 28 to 35 weeks',
    steps: [
      { prompt: 'A 36-year-old, three prior cesareans, now 28+2 weeks. The 20-week scan reported "low placenta". Today she is well.', data: [{ label: 'Placenta', value: 'anterior, covers the internal os' }, { label: 'Bleeding', value: 'none' }, { label: 'Hemoglobin', value: '9.8 g/dL', flag: 'low' }],
        choices: [
          { text: 'Targeted accreta ultrasound now', correct: true, feedback: 'This is the setting with a 61% risk (previa at the fourth cesarean). Look for lacunae, the clear zone and the bladder line, and start iron for the anemia.' },
          { text: 'Rescan for position at 32 weeks only', feedback: 'Position matters, but four weeks of planning would be lost. The accreta risk is already 61%.' },
          { text: 'Book cesarean at 37 weeks in this hospital', feedback: 'That is the plan for a plain previa without scars. It is too late, and possibly the wrong hospital, for accreta.' },
          { text: 'Admit her until birth', feedback: 'She has not bled. Home care is acceptable; the urgent matter is imaging and referral.' },
        ] },
      { prompt: 'Ultrasound: large lacunae with turbulent flow, no clear zone, bridging vessels. The bladder line is intact.', choices: [
        { text: 'Bladder line intact, so accreta is excluded', feedback: 'That sign misses over half of cases (sensitivity 46%). Three other signs are present on top of a high prior risk.' },
        { text: 'Repeat the scan in six weeks', feedback: 'The diagnosis is already likely enough to act on. Delay removes planning time.' },
        { text: 'Refer to an accreta center this week', correct: true, feedback: 'Right. Team, blood bank, urology and NICU need weeks to prepare.' },
        { text: 'Amniocentesis for lung maturity at 34 weeks', feedback: 'Lung-maturity testing no longer guides timing.' },
      ] },
      { prompt: 'She is stable at the center, now 33 weeks. Which delivery plan?', choices: [
        { text: '37+0, elective list, steroids not needed', feedback: 'By 37 weeks 30% of previas have had an emergency bleed. An unplanned accreta birth is what the plan has to prevent.' },
        { text: '34+0 to 35+6, after steroids', correct: true, feedback: 'This is the ACOG and SMFM window for a stable patient. It trades modest prematurity for a daytime operation with the full team.' },
        { text: 'Deliver today at 33 weeks', feedback: 'There is no bleeding or labor. The baby gains from the extra days.' },
        { text: 'Induce at 36 weeks', feedback: 'The placenta covers the os: labor would cause hemorrhage.' },
      ] },
      { prompt: 'At 34+5 the abdomen is opened. The lower segment bulges and is covered in vessels.', choices: [
        { text: 'Low transverse incision straight through the placental bed', feedback: 'Cutting through the bed opens it before the baby is out.' },
        { text: 'Deliver, then try gentle cord traction', feedback: 'Traction on an accreta is how blood losses of several liters start.' },
        { text: 'Fundal incision, baby out, placenta left, hysterectomy', correct: true, feedback: 'The placenta stays attached and unhurt while the uterus is removed. She had agreed to hysterectomy beforehand.' },
        { text: 'Close and wait for labor', feedback: 'Labor over a previa and accreta is lethal.' },
      ] },
      { prompt: 'The baby, 2,350 g at 34+5, is vigorous. What should the neonatal team expect?', data: [{ label: 'Apgar', value: '8 and 9' }, { label: 'Mother received', value: 'betamethasone, complete course' }], choices: [
        { text: 'A term-like course: rooming-in without checks', feedback: 'At 34 weeks feeding, temperature, glucose and breathing all need watching.' },
        { text: 'Late-preterm care with glucose and breathing checks', correct: true, feedback: 'Prematurity is the main cost of accreta to the child: about 58% are born preterm, most by plan.' },
        { text: 'Transfusion on arrival as a routine, whatever the hemoglobin', feedback: 'Bleeding in accreta is maternal. Transfuse on the baby\'s own hemoglobin and signs.' },
      ] },
    ],
    takeaway: 'Count the scars, scan early, refer early, deliver at 34+0 to 35+6, and do not touch the placenta.', src: ['pl-silver06', 'pl-maged23', 'pl-einerson23', 'pl-vahanian15'],
  },
  {
    id: 'case-previa-pas-2', topic: 'previa-pas', title: 'The vessel over the os', setting: 'IVF pregnancy, 20 weeks to the delivery room',
    steps: [
      { prompt: 'A 38-year-old after IVF. At 20 weeks the placenta is low and posterior with an extra anterior lobe. At 32 weeks the edge is 28 mm from the os.', choices: [
        { text: 'Placenta clear: discharge to routine care', feedback: 'The placenta has cleared, but vessels between two lobes may still cross the os.' },
        { text: 'Transvaginal color Doppler over the os', correct: true, feedback: 'IVF, a second lobe and a former low placenta are three risk factors for type 2 vasa previa.' },
        { text: 'MRI of the pelvis for accreta', feedback: 'There is no scar and no previa. MRI is not the test for membrane vessels.' },
        { text: 'Digital exam to feel for pulsation', feedback: 'A finger can tear the vessel. The question is answered by Doppler.' },
      ] },
      { prompt: 'Doppler shows a vessel crossing the os with a pulse of 148 per minute.', data: [{ label: 'Maternal pulse', value: '82 per min' }, { label: 'Vessel pulse', value: '148 per min', flag: 'high' }], choices: [
        { text: 'A maternal cervical vein: ignore it', feedback: 'The rate is the fetal heart rate, not the mother\'s.' },
        { text: 'Cord loop: repeat at 39 weeks', feedback: 'A cord loop moves when the patient changes position. This vessel is fixed, and 39 weeks is too late.' },
        { text: 'Fetal vessel: type 2 vasa previa', correct: true, feedback: 'Yes. Known before labor, 97% of these babies survive.' },
      ] },
      { prompt: 'She is 32 weeks, has no contractions, a long cervix, and lives 10 minutes from the hospital. Plan?', choices: [
        { text: 'Discuss admission; cesarean at 35 to 36', correct: true, feedback: 'Admission at 30 to 34 weeks is optional and has not been shown to improve outcome. The date sits inside both the SMFM (34 to 37) and the 2024 consensus (35 to 37) windows.' },
        { text: 'Cesarean today after one dose of steroid', feedback: 'With no labor and closed membranes, waiting spares the baby real prematurity.' },
        { text: 'Induce at 37 weeks with a plan for early amniotomy', feedback: 'Amniotomy over a vasa previa can empty the fetus of blood.' },
        { text: 'Weekly cervical exams from 34 weeks', feedback: 'Cervical length by ultrasound can help. Digital exams put the vessel at risk.' },
      ] },
      { prompt: 'At 34+3 her membranes break at home. She arrives in 12 minutes with red fluid. Fetal heart rate 65.', data: [{ label: 'Mother', value: 'BP 118/70, pulse 96' }, { label: 'Fetal heart', value: '65 per min', flag: 'low' }], choices: [
        { text: 'Kleihauer-Betke test, then decide', feedback: 'It takes far longer than this fetus has.' },
        { text: 'Maternal transfusion before anesthesia', feedback: 'The mother is stable. The blood on the sheet is the baby\'s.' },
        { text: 'Cesarean now; call NICU and O-negative blood', correct: true, feedback: 'Right. At 34 weeks the fetus and placenta hold roughly 330 mL together, and a cup of loss is most of it.' },
        { text: 'Oxygen and a left tilt, then reassess in 20 minutes', feedback: 'Position does not replace lost blood.' },
      ] },
      { prompt: 'The baby is white, limp, heart rate 50, and does not respond to ventilation. Birth weight 2,300 g.', data: [{ label: 'Heart rate', value: '50 per min', flag: 'low' }, { label: 'Color', value: 'white, poor pulses', flag: 'low' }], choices: [
        { text: 'O-negative blood by umbilical vein', correct: true, feedback: '10 mL/kg, about 23 mL, over 5 to 10 minutes, repeated on response, together with ventilation, compressions and epinephrine. Saline serves until blood arrives.' },
        { text: 'Phototherapy and a blood culture', feedback: 'A white baby after a vasa previa bleed is in hemorrhagic shock.' },
        { text: 'Naloxone', feedback: 'Nothing suggests opioid effect.' },
        { text: 'Wait for the first hemoglobin result, then decide', feedback: 'The first hemoglobin can be near normal after an acute bleed. Treat the signs.' },
      ] },
    ],
    takeaway: 'A cleared placenta can leave a vessel behind. Find it with Doppler, deliver before labor, and have blood ready for the baby.', src: ['pl-oyelese23', 'pl-smfm37', 'pl-vasa24', 'pl-nrpvol', 'pl-aha25neo'],
  },
];

/* ─────────────────────────── 2. abruption and late bleeding ─────────────────────────── */
const ABRUPTION: Topic = {
  id: 'abruption', name: 'Abruption and bleeding in late pregnancy', short: 'Abruption', pillar: 'late', hue: 290, icon: 'Flame',
  oneLiner: 'Pain, tone, tracing and fibrinogen make the diagnosis. The scan excludes previa; it does not exclude abruption.',
  bigIdeas: [
    'Abruption is a clinical diagnosis. Ultrasound sees about 1 in 4, so a normal scan changes nothing.',
    'The blood on the pad can be a fraction of the blood behind the placenta. Trust the pulse, the uterus and the fibrinogen.',
    'Four questions sort any late bleed: where is the placenta, does the uterus relax, whose blood is it, is the scar intact?',
    'With a live, viable and compromised fetus, minutes matter. With a dead fetus, aim for vaginal birth and correct clotting.',
    'After trauma beyond 20 weeks, monitor for at least 4 hours, and for 24 if any warning sign appears.',
  ],
  tools: ['bleed-late', 'trauma-clock'],
  facts: [
    { title: 'Definitions', body: '- Placental abruption: a normally sited placenta separates before birth, usually after 20 weeks.\n- Revealed: blood tracks down behind the membranes and out.\n- Concealed: blood stays behind the placenta, so pain and shock exceed the visible loss.\n- Chronic abruption: repeated small bleeds, with growth restriction and low fluid.\n- Couvelaire uterus: blood forced into the muscle, purple at cesarean. By itself no reason for hysterectomy.\n- Antepartum hemorrhage: genital tract bleeding in the second half of pregnancy, before birth.', src: ['pl-msdabruption', 'pl-brandt23'] },
    { title: 'Mechanism', body: 'A decidual artery tears, blood dissects the placenta off the wall and thrombin forms. Thrombin makes the uterus contract, so it feels hard and does not relax, and it uses up platelets and fibrinogen. Each part of the picture (pain, tone, fetal hypoxia, failure to clot) comes from that one event.', src: ['pl-brandt23'] },
    { title: 'How common, how dangerous', body: '0.6 to 1.2% of pregnancies, nearly half at term. Perinatal mortality is about 120 per 1,000 births with abruption against 8 per 1,000 without. Survivors have a 6 to 10 times higher risk of cerebral palsy. It is the most common cause of disseminated intravascular coagulation in pregnancy.', src: ['pl-brandt23'] },
    { title: 'Risk factors by size', body: 'Relative risks from a 2023 review:\n- Previous abruption 6 to 12; after two, about 25.\n- Cocaine and other drug use 4 to 8; partner violence 5 to 6.\n- Chronic hypertension 1.8 to 5.1; preeclampsia 2.0 to 4.5.\n- Smoking 1.7 to 2.0.\nA 2025 meta-analysis with adjusted data puts previous abruption lower, at 2.7 (2.2 to 3.4), and placenta previa at 7.3 (4.8 to 11.2).', src: ['pl-brandt23', 'pl-chen25'], updated: 'Updated 2025' },
    { title: 'Diagnosis at the bedside', body: 'Bleeding, constant abdominal or back pain, a tender uterus that does not relax, and an abnormal tracing. Any one can be missing. Contractions are often frequent and low. Ask about blood pressure, trauma, cocaine and violence, in private.', src: ['pl-msdabruption', 'pl-brandt23'] },
    { title: 'What the scan can and cannot do', body: 'Its first job is to exclude previa. For abruption: sensitivity 24%, specificity 96%, positive predictive value 88%, negative predictive value 53%. Newer small series report 57 to 80%. Fresh clot has the same gray as placenta, which is why it is missed.', src: ['pl-trauma14', 'pl-brandt23'] },
    { title: 'The tracing', body: 'Late or prolonged decelerations, lost variability and bradycardia reflect lost exchange surface. A sinusoidal tracing means fetal anemia: large fetomaternal bleeding or a torn fetal vessel. A tracing can go from normal to terminal in minutes, so monitoring is continuous until the diagnosis is settled.', src: ['pl-brandt23', 'pl-fmh11'] },
    { title: 'Coagulopathy and fibrinogen', body: 'Late-pregnancy fibrinogen is 400 to 600 mg/dL (4 to 6 g/L). A "normal" 250 is a warning, and 200 or less predicted severe hemorrhage in every case in the study that set the number. Repeat clotting tests while bleeding goes on. No clot in a plain tube after some minutes is a bedside clue. Replace fibrinogen with cryoprecipitate or concentrate, because plasma holds little.', src: ['pl-collins19', 'pl-charbit07', 'pl-utsw26'] },
    { title: 'Management by fetus and mother', body: '- Mother unstable or live fetus failing: resuscitate and deliver by the fastest route, usually cesarean.\n- 34 weeks or more, stable: deliver. Labor is fine if mother and tracing allow.\n- Under 34 weeks, stable, small bleed: admit, steroids, watch closely.\n- Fetal death: vaginal birth, with blood and factors running. It succeeded in 14 of 15 in one series and avoids cutting a patient who cannot clot.\nExpect postpartum hemorrhage in all of them.', src: ['pl-brandt23', 'pl-msdabruption'] },
    { title: 'The first look at any late bleed', body: 'Two IV lines, blood count, type and crossmatch, clotting and fibrinogen, continuous tracing, then a scan for the placental site. No digital exam before that scan. Causes: previa (painless), abruption (painful, hard), vasa previa (bleeding with rupture of membranes, fetus failing, mother well), uterine rupture (see topic birth-emergencies), labor show, cervical disease. In many small bleeds no cause is found.', src: ['pl-msdabruption', 'pl-merckprevia', 'pl-oyelese23'] },
    { title: 'Trauma after 20 weeks', body: 'Stabilize the mother first. Then at least 4 hours of contraction and heart rate monitoring.\n- Extend to 24 hours for 6 or more contractions in the first 4 hours, bleeding, uterine tenderness, a nonreassuring tracing, serious injury or a positive Kleihauer-Betke test.\n- Kleihauer-Betke after major trauma for everyone, whatever the Rh type.\n- 60 to 70% of fetal losses follow injuries that looked minor, because minor injuries are 9 in 10.\n- Rh negative: Rh immune globulin after any late bleed or abdominal trauma. One vial covers about 30 mL of fetal whole blood; the Kleihauer-Betke test shows if more is needed. Full dosing: https://transfusion-master.vercel.app', src: ['pl-trauma14', 'pl-fmh11'] },
    { title: 'Cardiac arrest in the second half of pregnancy', body: 'Uterus at or above the navel: push it off the great vessels by hand while compressions continue. If there is no pulse by 4 minutes, open the uterus where she lies and have the baby out by 5. From 20 to 23 weeks this is done for the mother, after 23 weeks for both.', src: ['pl-trauma14'] },
    { title: 'Next pregnancy', body: 'Recurrence is several times the background risk. Change what can be changed: smoking, cocaine, blood pressure, violence. No drug has been shown to prevent recurrence. Chronic abruption with a stable fetus is usually delivered at 36 to 37 weeks.', src: ['pl-brandt23', 'pl-chen25'] },
  ],
  traps: [
    'Ruling out abruption on a normal ultrasound.',
    'Reading a fibrinogen of 220 mg/dL as normal because the lab range starts at 200.',
    'Judging the loss by the pad while the pulse climbs.',
    'Sending a trauma patient home after 60 minutes with a contraction every 8 minutes.',
    'Rushing to cesarean for a dead fetus in a patient who is not clotting.',
    'Assuming bright blood means previa and dark blood means abruption. Color does not sort them.',
  ],
};

const Q2: Question[] = [
  { id: 'abruption-1', topic: 'abruption', stem: 'A 29-year-old at 35 weeks has constant pain and a rigid uterus after 50 mL of bleeding. BP 92/58, pulse 126. Ultrasound shows a fundal placenta and no clot. Fetal heart rate is 90. What is the best next step?', choices: ['Repeat the ultrasound in 30 minutes to look for a clot', 'Resuscitate and do an emergency cesarean', 'Start magnesium and a course of steroids', 'Observe, since the scan excludes abruption', 'Induce labor with vaginal prostaglandin'], answer: 1, why: 'Pain, a rigid uterus, shock beyond the visible blood and fetal bradycardia are an abruption with most blood concealed. Ultrasound detects only about 24%, so a clear scan does not weaken the diagnosis. Waiting for steroids or a cervix to ripen costs the fetus and lets clotting fail.', src: ['pl-trauma14', 'pl-brandt23'] },
  { id: 'abruption-2', topic: 'abruption', stem: 'At 33 weeks a patient with an abruption and fetal death is contracting, 5 cm dilated, BP 108/66. Fibrinogen is 110 mg/dL and platelets 78,000/mm3. How should she deliver?', choices: ['Cesarean now to remove the source', 'Cesarean once fibrinogen is above 400', 'Vaginally, with fibrinogen replacement', 'Expectantly, until her clotting recovers', 'Hysterectomy with the fetus in place'], answer: 2, why: 'With fetal death, vaginal birth is preferred: it succeeded in 14 of 15 in one series and spares her an incision while she cannot clot. Factors are replaced during labor. Clotting will not recover while the placenta stays in, so waiting makes it worse.', src: ['pl-brandt23'] },
  { id: 'abruption-3', topic: 'abruption', stem: 'A 24-year-old at 30 weeks was the belted driver in a 25 mph collision. She has no pain or bleeding. In the first 4 hours the monitor shows 7 contractions and a normal tracing. What do you advise?', choices: ['Home now with bleeding precautions', 'Home after a normal ultrasound', 'Cesarean for presumed abruption', 'Monitoring continued to 24 hours', 'Tocolysis and then discharge'], answer: 3, why: 'Four hours is the minimum, and 6 or more contractions in that time extends it to 24 hours, since abruption has been reported up to a day after injury. An ultrasound cannot replace the monitor (sensitivity 24%). Nothing calls for delivery while mother and tracing are normal.', src: ['pl-trauma14'] },
  { id: 'abruption-4', topic: 'abruption', stem: 'A patient at 36 weeks with bleeding and tenderness has these results: hemoglobin 11.2 g/dL, platelets 164,000/mm3, INR 1.0, fibrinogen 240 mg/dL (lab range 200 to 400). How do you read them?', choices: ['Normal clotting: no action needed', 'Low for late pregnancy: early consumption', 'Laboratory error, because the INR is still normal', 'Low because of iron deficiency', 'The expected effect of plasma expansion'], answer: 1, why: 'In late pregnancy fibrinogen should be 400 to 600 mg/dL, so 240 is about half of what it should be, and fibrinogen falls before the INR moves. The printed range is for people who are not pregnant. Plasma expansion does not lower fibrinogen: production rises more.', src: ['pl-collins19', 'pl-charbit07'] },
  { id: 'abruption-5', topic: 'abruption', stem: 'Which history raises the risk of placental abruption the most?', choices: ['Two previous abruptions', 'Smoking ten cigarettes a day', 'Preeclampsia in this pregnancy', 'Chronic hypertension on treatment', 'Maternal age of 41 years'], answer: 0, why: 'After two abruptions the risk in a third pregnancy is about 25 times higher. Hypertension and preeclampsia raise it roughly 2 to 5 times and smoking about 2 times: these matter more for prevention, because they are common and can be treated or stopped.', src: ['pl-brandt23'] },
  { id: 'abruption-6', topic: 'abruption', stem: 'A 31-year-old at 32 weeks collapses in the emergency department. Compressions start at once, and at 4 minutes there is no pulse. What should happen next?', choices: ['Move to the operating room for cesarean', 'Confirm a fetal heartbeat by ultrasound', 'Hysterotomy where she lies, without delay', 'Tilt the bed to the left and continue', 'Give a second dose of epinephrine and reassess'], answer: 2, why: 'The aim is a baby out by 5 minutes, so the incision starts at 4 minutes at the site of the arrest. It frees the great vessels, which can restore the mother\'s circulation. Transport and a fetal scan both use up the minutes. Tilting weakens compressions: displace the uterus by hand instead.', src: ['pl-trauma14'] },
  { id: 'abruption-7', topic: 'abruption', stem: 'A 27-year-old at 31 weeks has light bleeding and mild cramps. The placenta is fundal, the uterus relaxes between contractions, the tracing is normal, fibrinogen is 480 mg/dL. Which plan fits best?', choices: ['Immediate cesarean delivery', 'Discharge with bleeding precautions and a visit in two weeks', 'Induction of labor today', 'Digital exam to look for the source', 'Admission, steroids and close monitoring'], answer: 4, why: 'A small abruption is possible, and mother and fetus are stable before 34 weeks, so she is observed in hospital and given steroids. Delivery now adds prematurity without a reason. Sending her home ignores that abruption can worsen quickly.', src: ['pl-msdabruption', 'pl-brandt23'] },
];

const F2: Flashcard[] = [
  { id: 'fc-abruption-1', topic: 'abruption', front: 'Placental abruption', back: 'Separation of a normally sited placenta before birth, usually after 20 weeks. 0.6 to 1.2% of pregnancies.' },
  { id: 'fc-abruption-2', topic: 'abruption', front: 'Ultrasound for abruption: sensitivity and specificity', back: '24% and 96%. It rules in, never out.' },
  { id: 'fc-abruption-3', topic: 'abruption', front: 'Normal fibrinogen in late pregnancy, and the danger line', back: '400 to 600 mg/dL. At 200 or less, severe hemorrhage is very likely.' },
  { id: 'fc-abruption-4', topic: 'abruption', front: 'Concealed abruption', back: 'Blood trapped behind the placenta: pain, hard uterus and shock out of proportion to visible blood.' },
  { id: 'fc-abruption-5', topic: 'abruption', front: 'Route of birth: abruption with fetal death', back: 'Vaginal, with blood and fibrinogen replacement.' },
  { id: 'fc-abruption-6', topic: 'abruption', front: 'Minimum monitoring after trauma beyond 20 weeks', back: '4 hours; 24 hours for 6 or more contractions in 4 h, bleeding, tenderness, bad tracing, serious injury or positive Kleihauer.' },
  { id: 'fc-abruption-7', topic: 'abruption', front: 'Perimortem cesarean: timing', back: 'Start at 4 minutes without a pulse, baby out by 5, where she lies.' },
  { id: 'fc-abruption-8', topic: 'abruption', front: 'Couvelaire uterus', back: 'Purple uterus from blood in the muscle after abruption. Not by itself a reason for hysterectomy.' },
  { id: 'fc-abruption-9', topic: 'abruption', front: 'Perinatal mortality with and without abruption', back: 'About 120 against 8 per 1,000 births.' },
];

const C2: CaseFile[] = [
  {
    id: 'case-abruption-1', topic: 'abruption', title: 'Hard uterus, small bleed', setting: 'Labor and delivery, 34 weeks',
    steps: [
      { prompt: 'A 32-year-old with chronic hypertension at 34+1 weeks. Sudden constant abdominal pain for an hour, one spot of blood.', data: [{ label: 'BP', value: '104/62 (usual 145/90)', flag: 'low' }, { label: 'Pulse', value: '118 per min', flag: 'high' }, { label: 'Uterus', value: 'hard, tender' }, { label: 'Fetal heart', value: '150, minimal variability, late decelerations' }], choices: [
        { text: 'Preterm labor: start tocolysis', feedback: 'Labor pain comes and goes. This uterus does not relax, and tocolysis would delay the birth she needs.' },
        { text: 'Concealed abruption: team, IV lines, bloods', correct: true, feedback: 'A pressure of 104/62 is shock for a patient who runs 145/90. The blood is behind the placenta.' },
        { text: 'Blood pressure is better than usual: reassure and observe', feedback: 'A normal reading in a hypertensive patient with a pulse of 118 is a fall of 40 mm Hg.' },
        { text: 'Urinary infection: urine culture and fluids', feedback: 'It would not explain a rigid uterus with late decelerations.' },
      ] },
      { prompt: 'Bedside scan: fundal placenta, no clot seen, fetal heartbeat present.', choices: [
        { text: 'No clot, so look for another cause of the pain', feedback: 'Three in four abruptions show nothing on the scan.' },
        { text: 'Order an MRI', feedback: 'It takes time she and the fetus do not have.' },
        { text: 'No previa; the diagnosis stands', correct: true, feedback: 'That is the scan\'s job here. The clinical picture carries the diagnosis.' },
      ] },
      { prompt: 'Results at 12 minutes. The tracing shows repeated late decelerations with absent variability.', data: [{ label: 'Hemoglobin', value: '10.4 g/dL', flag: 'low' }, { label: 'Fibrinogen', value: '190 mg/dL', flag: 'low' }, { label: 'Platelets', value: '118,000/mm3', flag: 'low' }], choices: [
        { text: 'Cesarean now, factors running', correct: true, feedback: 'The fetus is alive and failing. Correct clotting on the way: waiting for a number to normalize would cost the baby.' },
        { text: 'Correct fibrinogen first, then operate', feedback: 'Replacement runs alongside the operation. Consumption goes on until the placenta is out.' },
        { text: 'Steroids, magnesium, deliver in 48 hours', feedback: 'With an absent-variability tracing there are no 48 hours.' },
        { text: 'Amniotomy and wait for vaginal birth', feedback: 'That is the plan when the fetus has died or birth is minutes away.' },
      ] },
      { prompt: 'Baby out in 9 minutes. The uterus is purple but firm. 400 mL of clot follow the placenta.', choices: [
        { text: 'Hysterectomy, because the uterus is discolored', feedback: 'A Couvelaire uterus that contracts keeps its place.' },
        { text: 'Uterotonics, tranexamic acid, recheck fibrinogen', correct: true, feedback: 'She is at high risk of hemorrhage. Keep fibrinogen above 200 mg/dL.' },
        { text: 'Close, then routine postpartum checks', feedback: 'Coagulopathy can peak after birth.' },
      ] },
      { prompt: 'The baby weighs 2,300 g, Apgar 3 at 1 minute and 6 at 5, cord pH 6.98, pale.', data: [{ label: 'Cord pH', value: '6.98', flag: 'low' }, { label: 'Base deficit', value: '17 mmol/L', flag: 'high' }, { label: 'Hemoglobin', value: '13.0 g/dL', flag: 'low' }], choices: [
        { text: 'NICU, serial neurologic exams', correct: true, feedback: 'Acidosis at pH 7.0 or less calls for repeated encephalopathy checks in the first 6 hours. Hemoglobin can drop as fluid shifts, and abruption raises the risk of cerebral palsy 6 to 10 times.' },
        { text: 'Rooming-in with a full examination at 24 hours', feedback: 'The window for treating encephalopathy closes at 6 hours.' },
        { text: 'Immediate exchange transfusion', feedback: 'Hemoglobin 13 needs watching, not an exchange.' },
      ] },
    ],
    takeaway: 'Pain, tone, pulse and fibrinogen make the diagnosis. Deliver a failing fetus while the factors run.', src: ['pl-brandt23', 'pl-trauma14', 'pl-charbit07', 'pl-msdabruption'],
  },
  {
    id: 'case-abruption-2', topic: 'abruption', title: 'The fall that looked minor', setting: 'Emergency department, 27 weeks',
    steps: [
      { prompt: 'A 19-year-old at 27 weeks fell down four steps and landed on her side two hours ago. She feels well. Blood type A negative.', data: [{ label: 'BP', value: '112/70' }, { label: 'Pulse', value: '92 per min' }, { label: 'Fetal heart', value: '145, moderate variability' }], choices: [
        { text: 'Discharge: minor injury, normal vitals', feedback: 'Most fetal losses after trauma follow injuries that looked minor.' },
        { text: 'Monitor for at least 4 hours', correct: true, feedback: 'Every trauma after 20 weeks gets at least 4 hours, starting when the mother is stable.' },
        { text: 'Admit for a full 24 hours of monitoring now', feedback: 'So far nothing asks for more than 4 hours.' },
        { text: 'Order abdominal CT first', feedback: 'She has no sign of internal injury. If one appears, imaging the mother is never withheld for pregnancy.' },
      ] },
      { prompt: 'Hour 3: eight contractions so far. No bleeding. She winces when the fundus is pressed.', choices: [
        { text: 'Give fluids and discharge at 4 hours', feedback: 'Two triggers are present: 6 or more contractions, and tenderness.' },
        { text: 'Terbutaline to stop the contractions, then discharge', feedback: 'It hides the sign you are watching and raises the pulse.' },
        { text: 'Extend to 24 hours; blood count and fibrinogen', correct: true, feedback: 'Both signs point to a possible abruption. Send a Kleihauer-Betke test too.' },
      ] },
      { prompt: 'Kleihauer-Betke estimates 12 mL of fetal whole blood. She is Rh negative with no antibodies.', choices: [
        { text: 'One vial of Rh immune globulin', correct: true, feedback: 'One 300 microgram vial covers about 30 mL of fetal whole blood. Give it within 72 hours.' },
        { text: 'No treatment: she will get it at 28 weeks', feedback: 'The routine dose does not replace treatment for a proven bleed.' },
        { text: 'Five vials, to be safe', feedback: 'Twelve milliliters fit within one vial. The dose follows the measured bleed.' },
        { text: 'Intrauterine transfusion for the fetus', feedback: 'At 27 weeks 12 mL is about 11 mL/kg, under the 20 mL/kg linked to harm. The tracing is normal.' },
      ] },
      { prompt: 'Alone with you she says she did not fall: her boyfriend pushed her.', choices: [
        { text: 'Record a fall as first reported', feedback: 'The chart has to carry what she says, in her words.' },
        { text: 'Call the boyfriend for his account', feedback: 'That puts her in danger.' },
        { text: 'Safety plan, social work, documentation', correct: true, feedback: 'Partner violence raises the abruption risk 5 to 6 times. At 19 she is an adult; reporting duties differ by state.' },
        { text: 'Tell her that she must leave him before discharge', feedback: 'Leaving is a dangerous moment. She decides when, with help and a plan.' },
      ] },
    ],
    takeaway: 'Minor trauma still gets 4 hours on the monitor, and one private question about violence.', src: ['pl-trauma14', 'pl-fmh11', 'pl-brandt23'],
  },
];

/* ─────────────────────────── 3. postpartum hemorrhage ─────────────────────────── */
const PPH: Topic = {
  id: 'pph', name: 'Postpartum hemorrhage', short: 'PPH', pillar: 'late', hue: 345, icon: 'Droplets',
  oneLiner: 'Measure the loss, act at 300 mL with an abnormal sign or at 500 mL, start all of the bundle within 15 minutes, and move up a step before the pressure falls.',
  bigIdeas: [
    'Healthy patients keep a normal blood pressure through the first 1,000 mL. The measured loss speaks before the vital signs do.',
    'The first response is a bundle, given together and not one drug at a time: massage, oxytocin, tranexamic acid, fluids, examination, escalation.',
    'If the uterus is firm and blood keeps coming, stop giving uterotonics and look for a tear, a retained lobe or blood that does not clot.',
    'Tranexamic acid treats bleeding within 3 hours of birth. It does not prevent it.',
    'Keep fibrinogen above 200 mg/dL, the patient warm and ionized calcium normal while you fix the cause.',
  ],
  tools: ['pph-sim', 'ebl-lab', 'uterotonic-picker', 'afe-check'],
  facts: [
    { title: 'Definitions, old and new', body: '- US (ACOG 2017): 1,000 mL or more in total, or any loss with signs of hypovolemia, within 24 hours, whatever the route.\n- WHO, FIGO and ICM 2025, trigger for treatment: 300 mL or more with an abnormal sign, or 500 mL or more, whichever comes first.\n- Abnormal sign: pulse over 100, shock index over 1, systolic under 100 or diastolic under 60 mm Hg.\n- Primary: first 24 hours. Secondary: later, up to 6 or 12 weeks by source.\nThe older split of 500 mL vaginal and 1,000 mL cesarean lives on in studies and in US stage 1 alerts.', src: ['pl-who25', 'pl-aafp17', 'pl-acog183', 'pl-utsw26', 'pl-secondary22'], varies: true, updated: 'Updated 2025' },
    { title: 'Why vital signs lag', body: 'Late-pregnancy blood volume is about 95 mL per kg at a healthy weight (75 in obesity), so a 70 kg patient carries some 6.6 L. Losing 500 to 1,000 mL often shows nothing. Pulse moves first, pressure late.\n- Shock index = pulse / systolic pressure.\n- Under 0.9 reassures; 0.9 or more caught every ICU admission in one cohort, with many false alarms (specificity 43%); 1.7 or more is an emergency (specificity 98%).', src: ['pl-volume', 'pl-aafp17', 'pl-nathan15', 'pl-figo23'] },
    { title: 'Measure the loss', body: 'Visual estimates run 33 to 50% low. Weigh everything: 1 g = 1 mL, wet weight minus dry weight. Note the drape volume when the placenta comes and subtract it, because that part is mostly amniotic fluid. At cesarean, suction the amniotic fluid before the placenta is out. Say the running total aloud every 5 to 10 minutes during a bleed.', src: ['pl-qbl', 'pl-stages'] },
    { title: 'Prevention that works', body: '- Oxytocin 10 IU IM or IV for every birth. With a line in place, IV, diluted, over 1 to 2 minutes.\n- Controlled cord traction by skilled hands: about 11 mL less loss, third stage 6 minutes shorter.\n- Clamp the cord after 1 to 3 minutes: it does not raise maternal bleeding.\n- Not recommended for prevention: sustained massage after oxytocin, ergometrine, carboprost, tranexamic acid.\n- Carbetocin 100 mcg equals oxytocin for loss of 500 mL or more (14.5 against 14.4%). It is not available in the US.', src: ['pl-who25', 'pl-champion18', 'pl-fpin23'], varies: true, updated: 'Updated 2025' },
    { title: 'Causes (the four Ts) and risk factors', body: 'Pooled causes: tone (atony) 70.6%, trauma 16.9%, tissue (retained placenta) 16.4%, abnormal placentation 3.9%, thrombin (coagulopathy) 2.7%. The sum passes 100 because 7.8% have more than one cause. Look for the second cause when the first treatment fails.\n- Strong risk factors (odds over 2): anemia, previous hemorrhage, cesarean, previa, twins, sepsis, birthweight above 4,500 g, shoulder dystocia.\n- Limit of any risk score: about 20% of hemorrhages have no risk factor, so prepare for everyone.', src: ['pl-causes25', 'pl-aafp17'], updated: 'Updated 2025' },
    { title: 'E-MOTIVE: early detection plus a bundle', body: 'Drape with a calibrated bag, then massage, oxytocic, tranexamic acid, IV fluids, examination and escalation, all started within 15 minutes. In 80 hospitals with 210,132 vaginal births, severe hemorrhage, laparotomy or death from bleeding fell from 4.3 to 1.6% (RR 0.40, 0.32 to 0.50). Detection rose from 51 to 93%.', src: ['pl-emotive23', 'pl-who25'] },
    { title: 'Uterotonics for treatment', body: '- Oxytocin 10 IU IV over 1 to 2 minutes, then 10 to 20 IU over 4 hours. A fast push drops the pressure. US bags hold 20 to 40 IU per liter.\n- Methylergonovine 0.2 mg IM every 2 to 4 hours, acts in 2 to 5 minutes. Never in hypertension.\n- Carboprost 250 mcg IM every 15 to 90 minutes, 8 doses (2 mg) at most. Not with active heart, lung, kidney or liver disease; avoid in asthma.\n- Misoprostol 800 mcg sublingual when there is no IV oxytocin. It adds nothing on top of oxytocin.', src: ['pl-who25', 'pl-aafp17', 'pl-methergine', 'pl-hemabate', 'pl-tch24'], varies: true },
    { title: 'Tranexamic acid', body: '1 g IV over 10 minutes, within 3 hours of birth, together with the first uterotonic. Second gram if bleeding goes on after 30 minutes or restarts within 24 hours.\n- WOMAN (20,060 women): death from bleeding within the 3-hour window 1.2 against 1.7%, RR 0.69 (0.52 to 0.91).\n- Prevention trials: no fewer transfusions at cesarean (3.6 against 4.3%, RR 0.89, 0.74 to 1.07), and no fewer hemorrhages in anemia (7.0 against 6.6%).\n- An intramuscular dose is still under trial (I\'M WOMAN, completion is planned for October 2027).', src: ['pl-woman17', 'pl-who25', 'pl-mfmu23', 'pl-womantwo24', 'pl-traap21'], updated: 'Updated 2025' },
    { title: 'Devices and surgery', body: '- Vacuum device: 80 mm Hg pulls the walls together. Control in 94%, median 3 minutes, in a single-arm study. Hold for at least 1 hour after control, then 30 minutes with suction off. After cesarean the cervix must be 3 cm open. Since May 2026 the label covers births from 28 weeks.\n- Balloon: 85.9% success overall, 87.1% in atony, 66.7% in accreta.\n- Then compression sutures, artery ligation or embolization. Hysterectomy when these fail or the patient is dying: do not leave it too late.', src: ['pl-pearle20', 'pl-jadaifu', 'pl-jadafda26', 'pl-balloon20', 'pl-stages'], updated: 'Updated 2026' },
    { title: 'Massive transfusion', body: 'Start when loss passes 1,500 mL, more than 2 units are in, vital signs are unstable or clotting fails. Red cells and plasma near 1:1, one apheresis platelet dose per 4 to 6 red cells, platelets above 75,000/mm3.\n- Fibrinogen above 200 mg/dL (2 g/L): cryoprecipitate or concentrate, because plasma holds only about 2 g/L.\n- Ionized calcium 1.1 to 1.3 mmol/L. Citrate binds it: 1 g calcium chloride carries about the same calcium as 3 g gluconate.\n- Warm the patient and the blood.', src: ['pl-stages', 'pl-utsw26', 'pl-collins19', 'pl-calcium'] },
    { title: 'Retained placenta and inversion', body: '- Placenta not out by 30 minutes: remove it by hand under analgesia. No plane between placenta and wall: stop, it may be accreta.\n- Inversion: 1 in 3,500 to 1 in 20,000 vaginal births. Shock beyond the visible loss, a mass in the vagina, no fundus above. Stop uterotonics, leave the placenta on, push the fundus back along the vaginal axis toward the navel. If the ring is tight, relax it (nitroglycerin, terbutaline or general anesthesia). Uterotonic only once it is back. Hand replacement fails in about a third: then warm saline pressure or laparotomy.', src: ['pl-aafp17', 'pl-inversion24'] },
    { title: 'Secondary hemorrhage', body: 'About 0.2 to 0.8% of births, usually in the second week (median day 12 in one cohort). Causes: endometritis, retained tissue, slow healing of the placental bed. Stabilize, give a uterotonic and antibiotics, scan, and evacuate if tissue is likely. In that cohort 29% needed evacuation. Fever with hemorrhage: see the postpartum domain.', src: ['pl-secondary22'] },
    { title: 'Amniotic fluid embolism', body: 'Sudden hypoxia, hypotension or arrest in labor or within 30 minutes of the placenta, then coagulopathy, without fever. A clinical diagnosis: no test confirms it. The right heart fails first, the left later.\n- CPR; deliver at once if arrest at 23 weeks or more.\n- Norepinephrine 0.05 to 3.3 mcg/kg/min; dobutamine or milrinone for the right heart; saturation 94 to 98%; mean pressure 65 mm Hg.\n- Spare the fluids: the right ventricle is already overfull. Start massive transfusion early.\n- Atropine, ondansetron and ketorolac ("A-OK") rest on case reports only.', src: ['pl-smfm9', 'pl-clark16', 'pl-aok22'] },
  ],
  traps: [
    'Waiting for a low blood pressure before saying "hemorrhage".',
    'Giving a third uterotonic to a uterus that is already firm.',
    'Methylergonovine in preeclampsia, carboprost in asthma.',
    'Starting tranexamic acid more than 3 hours after birth.',
    'Pulling the placenta off an inverted uterus before it is replaced.',
    'Pouring in liters of crystalloid and diluting the last fibrinogen.',
  ],
};

const Q3: Question[] = [
  { id: 'pph-1', topic: 'pph', stem: 'Forty minutes after a vaginal birth the drape and pads hold 380 mL and blood still trickles. Pulse 108, BP 112/70. By the 2025 WHO, FIGO and ICM guideline, what applies?', choices: ['Observe until the loss reaches 500 mL', 'Observe until the loss reaches 1,000 mL', 'Start the treatment bundle now', 'Give misoprostol by mouth and recheck', 'Treat once the systolic falls below 90'], answer: 2, why: 'The trigger is 300 mL with any abnormal sign, and a pulse over 100 is one. Waiting for 500 mL applies only when every sign is normal, and 1,000 mL is the US definition of hemorrhage, not a signal to begin. Blood pressure falls late, so it is a poor alarm.', src: ['pl-who25'] },
  { id: 'pph-2', topic: 'pph', stem: 'A 34-year-old with preeclampsia and severe asthma bleeds 1,100 mL after birth. The uterus stays soft despite massage and oxytocin. Tranexamic acid is running. What is the best next step?', choices: ['Vacuum device or balloon in the uterus', 'Methylergonovine 0.2 mg IM', 'Carboprost 250 mcg IM', 'A second bolus of oxytocin', 'Misoprostol 800 mcg, then wait 30 minutes'], answer: 0, why: 'Hypertension rules out methylergonovine and asthma rules out carboprost, so the next effective step is mechanical. The vacuum device controlled bleeding in 94% at a median of 3 minutes. Misoprostol beside oxytocin adds no benefit and acts slowly.', src: ['pl-methergine', 'pl-hemabate', 'pl-pearle20', 'pl-who25'] },
  { id: 'pph-3', topic: 'pph', stem: 'After a forceps birth 900 mL are lost in 15 minutes. The fundus is firm at the navel, the placenta is complete, and blood clots in the tube. What do you do next?', choices: ['Start a second uterotonic', 'Insert an intrauterine balloon', 'Give 10 units of cryoprecipitate', 'Inspect the cervix and vagina', 'Explore the uterus for a lobe'], answer: 3, why: 'A firm uterus, a complete placenta and normal clotting leave trauma, which causes about 17% of hemorrhages and is likely after forceps. Uterotonics and balloons treat tone. A device in a firm uterus hides the bleeding while the tear goes on.', src: ['pl-causes25', 'pl-aafp17'] },
  { id: 'pph-4', topic: 'pph', stem: 'A patient is transferred 4 hours after a home birth with ongoing atony and 1,600 mL lost. She has had no tranexamic acid. What about the drug now?', choices: ['Give 1 g IV, since bleeding continues', 'Give 2 g IV to make up for the lost hours', 'Do not give it: past 3 hours', 'Give 1 g IM, which acts for longer', 'Give it only if fibrinogen is above 200'], answer: 2, why: 'WHO does not support a first dose more than 3 hours after birth. The WOMAN benefit was seen in patients treated within 3 hours (RR 0.69). The IM route is still being tested. Treat tone with uterotonics and a device, replace blood and fibrinogen.', src: ['pl-who25', 'pl-woman17'] },
  { id: 'pph-5', topic: 'pph', stem: 'During cord traction a mass appears at the introitus with the placenta attached. The fundus cannot be felt. BP falls to 70/40, pulse 52. What is the first step?', choices: ['Remove the placenta, then replace the uterus by hand', 'Push the uterus back, placenta attached', 'Give oxytocin 10 IU IV to reduce bleeding', 'Go to laparotomy for the Huntington procedure', 'Repair the presumed prolapsed fibroid'], answer: 1, why: 'This is uterine inversion with vagal shock. Immediate manual replacement treats both, and the placenta stays on because its bed bleeds heavily once open. Oxytocin tightens the ring and traps the fundus: it is given only after replacement. Surgery is for failure of manual and hydrostatic methods.', src: ['pl-inversion24', 'pl-aafp17'] },
  { id: 'pph-6', topic: 'pph', stem: 'Ten minutes after a normal birth a 36-year-old says she cannot breathe, turns blue and arrests. After return of circulation she bleeds from the IV site. Echo shows a dilated right ventricle. She had no fever. Which statement is right?', choices: ['Fetal cells in maternal blood would confirm it', 'Two liters of crystalloid should be given first', 'Avoid vasopressors until the bleeding is controlled', 'CT angiography must come before any treatment', 'Limit fluids and support the right heart'], answer: 4, why: 'Collapse within 30 minutes of the placenta, coagulopathy and no fever fit amniotic fluid embolism, a clinical diagnosis. The first phase is right heart failure, so excess fluid harms while norepinephrine, inotropes and early massive transfusion help. Fetal cells occur in healthy mothers too.', src: ['pl-smfm9', 'pl-clark16'] },
  { id: 'pph-7', topic: 'pph', stem: 'During a hemorrhage of 2,200 mL six units of red cells and four of plasma have been given. Bleeding is an ooze from everywhere. Fibrinogen 130 mg/dL, platelets 88,000/mm3, ionized calcium 0.92 mmol/L. What is the priority?', choices: ['Two more units of plasma', 'A unit of apheresis platelets', 'Fibrinogen source and IV calcium', 'Recombinant factor VIIa', 'One liter of lactated Ringer solution'], answer: 2, why: 'Fibrinogen is far below the 200 mg/dL target and ionized calcium is low from citrate. Plasma carries only about 2 g/L of fibrinogen, so it cannot lift the level: cryoprecipitate or concentrate does. Platelets are still above 75,000, and crystalloid would dilute further.', src: ['pl-collins19', 'pl-utsw26', 'pl-calcium'] },
];

const F3: Flashcard[] = [
  { id: 'fc-pph-1', topic: 'pph', front: 'Postpartum hemorrhage, US definition', back: '1,000 mL or more, or loss with signs of hypovolemia, within 24 hours, any route.' },
  { id: 'fc-pph-2', topic: 'pph', front: 'WHO 2025 trigger for treatment', back: '300 mL with an abnormal sign (pulse >100, shock index >1, systolic <100, diastolic <60), or 500 mL.' },
  { id: 'fc-pph-3', topic: 'pph', front: 'Shock index', back: 'Pulse divided by systolic pressure. Under 0.9 reassures; over 1 act; 1.7 or more is an emergency.' },
  { id: 'fc-pph-4', topic: 'pph', front: 'The E-MOTIVE bundle', back: 'Early detection, Massage, Oxytocic, Tranexamic acid, IV fluids, Examination and escalation, within 15 minutes.' },
  { id: 'fc-pph-5', topic: 'pph', front: 'Methylergonovine: dose and contraindication', back: '0.2 mg IM every 2 to 4 h. Never in hypertension.' },
  { id: 'fc-pph-6', topic: 'pph', front: 'Carboprost: dose, maximum, avoid in', back: '250 mcg IM every 15 to 90 min, 8 doses (2 mg). Avoid in asthma and active heart, lung, kidney or liver disease.' },
  { id: 'fc-pph-7', topic: 'pph', front: 'Tranexamic acid: dose and window', back: '1 g IV over 10 min within 3 h of birth; second gram after 30 min if still bleeding.' },
  { id: 'fc-pph-8', topic: 'pph', front: 'Fibrinogen target in obstetric hemorrhage', back: 'Above 200 mg/dL (2 g/L), with cryoprecipitate or concentrate.' },
  { id: 'fc-pph-9', topic: 'pph', front: 'Uterine inversion: order of steps', back: 'Stop uterotonics, leave the placenta on, push the fundus back, relax if tight, then uterotonic.' },
  { id: 'fc-pph-10', topic: 'pph', front: 'Amniotic fluid embolism: research criteria', back: 'Sudden arrest, or hypotension plus respiratory compromise; overt DIC (score 3 or more); in labor or within 30 min of the placenta; no fever.' },
];

const C3: CaseFile[] = [
  {
    id: 'case-pph-1', topic: 'pph', title: 'Soft uterus, asthma', setting: 'Delivery room, minute by minute',
    steps: [
      { prompt: 'A 28-year-old, 70 kg, with asthma gave birth to a 4.3 kg baby 20 minutes ago after a long induction. The drape shows 350 mL after subtraction.', data: [{ label: 'Pulse', value: '104 per min', flag: 'high' }, { label: 'BP', value: '118/72' }, { label: 'Uterus', value: 'soft, above the navel' }], choices: [
        { text: 'Recheck in 15 minutes: loss is under 500', feedback: 'The pulse is over 100, so 300 mL is enough to act.' },
        { text: 'Start the whole bundle now', correct: true, feedback: 'Massage, oxytocin, tranexamic acid, fluids and examination start together, within 15 minutes.' },
        { text: 'Massage alone and see whether the uterus firms', feedback: 'Massage belongs in the bundle. Alone it wastes the window.' },
        { text: 'Send bloods and wait for hemoglobin', feedback: 'Hemoglobin lags behind acute loss.' },
      ] },
      { prompt: 'Minute 8. Bundle given. No tears, placenta complete. The uterus firms and softens again. Total 850 mL.', choices: [
        { text: 'Carboprost 250 mcg IM', feedback: 'She has asthma: it can close her airways.' },
        { text: 'A second gram of tranexamic acid', feedback: 'That is due only if bleeding goes on 30 minutes after the first.' },
        { text: 'Methylergonovine 0.2 mg IM', correct: true, feedback: 'No hypertension, so this is the right second drug. It works in 2 to 5 minutes.' },
        { text: 'Oxytocin bolus, 10 IU pushed fast', feedback: 'A fast push drops the pressure, and the receptors are already occupied.' },
      ] },
      { prompt: 'Minute 15. Total 1,250 mL.', data: [{ label: 'Pulse', value: '122 per min', flag: 'high' }, { label: 'BP', value: '102/58', flag: 'low' }, { label: 'Shock index', value: '1.20', flag: 'high' }, { label: 'Fibrinogen', value: '290 mg/dL', flag: 'low' }], choices: [
        { text: 'Vacuum device now, blood to the bedside', correct: true, feedback: 'Drugs have had their chance. In one US series, placing a device at 1,000 to 1,499 mL went with half the massive transfusions of placing it later.' },
        { text: 'Wait for the methylergonovine to work', feedback: 'It works within 5 minutes. It has failed.' },
        { text: 'Misoprostol 800 mcg, reassess in 30 minutes', feedback: 'At 80 mL a minute, half an hour costs over 2 liters.' },
        { text: 'Two more liters of crystalloid', feedback: 'It dilutes fibrinogen, which has already dropped below 300.' },
      ] },
      { prompt: 'Bleeding stops 4 minutes after suction starts. Final loss 1,420 mL. When does the device come out?', choices: [
        { text: 'As soon as the bleeding stops', feedback: 'The uterus has not yet shown it can hold on its own.' },
        { text: 'At 48 hours, when the clotting has settled', feedback: 'The limit is 24 hours.' },
        { text: '1 hour of control, 30 min off suction', correct: true, feedback: 'That is the label: at least an hour of control, a firm uterus, a stable patient, then 30 minutes of watching with suction off.' },
      ] },
      { prompt: 'Next morning: hemoglobin 7.4 g/dL, she feels weak but walks. She breastfeeds. Which advice is right?', data: [{ label: 'Hemoglobin', value: '7.4 g/dL', flag: 'low' }], choices: [
        { text: 'Transfuse two units, because hemoglobin is under 8 g/dL', feedback: 'She is stable and has stopped bleeding. The decision rests on symptoms.' },
        { text: 'IV iron; feed 12 h after methylergonovine', correct: true, feedback: 'The label asks for 12 hours after the last dose, with milk discarded meanwhile. The interval should have passed by now: help her restart and watch the baby\'s intake, since large hemorrhage can delay milk.' },
        { text: 'Stop breastfeeding for a week', feedback: 'Nothing here needs a week.' },
      ] },
    ],
    takeaway: 'Act at 300 mL with a fast pulse, match the drug to the patient, and place the device before 1,500 mL.', src: ['pl-who25', 'pl-hemabate', 'pl-methergine', 'pl-jadaifu', 'pl-pearle20', 'pl-utsw26'],
  },
  {
    id: 'case-pph-2', topic: 'pph', title: 'Collapse at the end of labor', setting: 'Labor room, 39 weeks',
    steps: [
      { prompt: 'A 35-year-old at 39 weeks, 8 cm, afebrile. She gasps, turns gray and loses consciousness. The fetal heart rate falls to 60.', data: [{ label: 'BP', value: '64/30', flag: 'low' }, { label: 'SpO2', value: '71%', flag: 'low' }, { label: 'Temperature', value: '36.9 C' }], choices: [
        { text: 'Epidural spread too high: give atropine and wait for recovery', feedback: 'A high block weakens breathing over minutes. This was abrupt hypoxia. Never wait.' },
        { text: 'Eclampsia: magnesium 4 g', feedback: 'There was no seizure and she is hypotensive.' },
        { text: 'Amniotic fluid embolism: code team', correct: true, feedback: 'Sudden hypoxia with hypotension in labor. Treat on suspicion: no test confirms it.' },
      ] },
      { prompt: 'She loses her pulse. Compressions start.', choices: [
        { text: 'Displace the uterus by hand; hysterotomy at 4 minutes', correct: true, feedback: 'At 39 weeks delivery helps mother and baby. It is done where she lies.' },
        { text: 'Transfer to the operating room first', feedback: 'Compressions during transport are poor and the minutes are gone.' },
        { text: 'Wait for a vaginal birth, because she is already 8 cm dilated', feedback: 'She has no circulation. If she were fully dilated with a low head, an assisted birth within the minute would be an option.' },
        { text: 'Give 2 L of saline before anything', feedback: 'The right heart is failing and overfull. Fluid makes it worse.' },
      ] },
      { prompt: 'Baby out at 5 minutes. Pulse returns. The right ventricle is dilated on echo. BP 72/38.', choices: [
        { text: 'Fluid boluses to a central venous pressure of 15', feedback: 'It stretches the right ventricle further and empties the left.' },
        { text: 'Norepinephrine, then an inotrope if needed', correct: true, feedback: 'Aim for a mean pressure of 65 mm Hg and saturation of 94 to 98%. Dobutamine, milrinone or inhaled nitric oxide help the right heart.' },
        { text: 'Heparin for pulmonary embolism', feedback: 'Coagulopathy is about to appear. Heparin now could be fatal.' },
      ] },
      { prompt: 'Minute 20: bleeding from the incision and IV sites.', data: [{ label: 'Platelets', value: '46,000/mm3', flag: 'low' }, { label: 'INR rise', value: '70% above normal', flag: 'high' }, { label: 'Fibrinogen', value: '80 mg/dL', flag: 'low' }], choices: [
        { text: 'Score 5: transfuse with fibrinogen', correct: true, feedback: '2 points for platelets under 50,000, 2 for the INR, 1 for fibrinogen. Three or more is overt DIC in pregnancy.' },
        { text: 'Score 2: repeat the tests in 2 hours', feedback: 'Add again: 2 + 2 + 1 = 5.' },
        { text: 'Give uterotonics alone until the ooze stops', feedback: 'Atony is likely too, but no uterus stops this without fibrinogen.' },
      ] },
      { prompt: 'The baby, 3,400 g, needed ventilation and compressions for 2 minutes. Cord pH 6.85. What next?', data: [{ label: 'Cord pH', value: '6.85', flag: 'low' }, { label: 'Apgar', value: '2, 4 and 6', flag: 'low' }], choices: [
        { text: 'Give phenobarbital to prevent seizures', feedback: 'Treat seizures if they occur.' },
        { text: 'Cooling decision within 6 hours', correct: true, feedback: 'Severe acidosis plus a need for resuscitation is the entry point for therapeutic hypothermia, if the examination shows moderate or severe encephalopathy.' },
        { text: 'Warm to 38 C and return to the family', feedback: 'Avoid fever in an asphyxiated newborn.' },
      ] },
    ],
    takeaway: 'Sudden collapse, then failure to clot: deliver by 5 minutes, spare fluids, support the right heart, transfuse early.', src: ['pl-smfm9', 'pl-clark16', 'pl-trauma14'],
  },
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [PREVIA, ABRUPTION, PPH],
  questions: [...Q1, ...Q2, ...Q3],
  flashcards: [...F1, ...F2, ...F3],
  cases: [...C1, ...C2, ...C3],
  notConfirmed: [
    'ACOG Committee Opinion 831, Practice Bulletin 183 and Obstetric Care Consensus 7 (accreta) could not be read in full; their weeks and definitions were confirmed from SMFM, AAFP, Baylor and Einerson 2023.',
    'Accreta risk without previa by number of cesareans was read in the Baylor 2025 guideline, not in the full text of Silver 2006.',
    'WHO 2025 recommendations 30 to 51 (devices, surgery, transfusion, retained placenta) were not in the page served; those steps rest on other sources here.',
    'The ultrasound figures for abruption (sensitivity 24%, specificity 96%) come from one older series quoted by AAFP; newer small series report 57 to 80%.',
    'The amniotic fluid embolism paper prints its fibrinogen cutoff as 200 mg/L; this site reads it as 200 mg/dL (2 g/L).',
    'The newborn volume dose of 10 mL/kg, the 6-hour limit for deciding on cooling, the 72-hour limit for Rh immune globulin and the lag of a first newborn hemoglobin are standard teaching that was not re-read in a primary text for this domain.',
    'The calcium target of 1.1 to 1.3 mmol/L comes from a trauma guideline; no obstetric trial sets one.',
    'The hemorrhage simulator and the late-bleeding ranking use teaching weights, not a validated prediction model.',
  ],
};
