import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in obgyn-work/verified-ag.md. Rules from copyrighted opinions are restated in our own words and cited. */
const SOURCES: Source[] = [
  { id: 'ag-es26', label: 'Latronico AC and others. Central precocious puberty: an Endocrine Society clinical practice guideline. J Clin Endocrinol Metab 2026', year: 2026, url: 'https://www.endocrine.org/clinical-practice-guidelines/central-precocious-puberty', note: 'recommendations read on the society page' },
  { id: 'ag-aafp25', label: 'Disorders of puberty: common questions and answers. Am Fam Physician 2025', year: 2025, url: 'https://www.aafp.org/afp/2025/1100/puberty-disorders', note: 'abstract and key recommendations' },
  { id: 'ag-female', label: 'Physiology of pubertal development in females. Pediatric Medicine', year: 2019, url: 'https://pm.amegroups.org/article/view/4978/html' },
  { id: 'ag-msd', label: 'MSD Manual Professional: Physical growth and sexual maturation of adolescents', year: 2025, url: 'https://www.msdmanuals.com/professional/pediatrics/growth-and-development/physical-growth-and-sexual-maturation-of-adolescents' },
  { id: 'ag-acog651', label: 'ACOG Committee Opinion 651: Menstruation in girls and adolescents: using the menstrual cycle as a vital sign, 2015', year: 2015, url: 'https://pubmed.ncbi.nlm.nih.gov/26595586/', note: 'abstract; numbers read in Contemporary Pediatrics' },
  { id: 'ag-vital', label: 'Contemporary Pediatrics: Menstruation, the sixth vital sign', year: 2019, url: 'https://www.contemporarypediatrics.com/view/menstruation-sixth-vital-sign' },
  { id: 'ag-aap16', label: 'AAP clinical report on children with signs of early puberty, summary in Contemporary Pediatrics 2016', year: 2016, url: 'https://www.contemporarypediatrics.com/view/aap-offers-guidance-evaluating-early-puberty', note: 'summary of the report' },
  { id: 'ag-gnrh23', label: 'Diagnostic cut-offs of the GnRH stimulation test in central precocious puberty', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10818694' },
  { id: 'ag-cppview24', label: 'Perspective on hormone tests for precocious puberty. Front Pediatr 2024', year: 2024, url: 'https://www.frontiersin.org/articles/10.3389/fped.2024.1504874/full' },
  { id: 'ag-fensolvi', label: 'FDA label: Fensolvi (leuprolide acetate) for injectable suspension, 2024', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/213150s004lbl.pdf' },
  { id: 'ag-pubmeds20', label: 'Review of puberty and its disorders, with tables of GnRH agonists and estradiol doses. PMC7705597', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7705597' },
  { id: 'ag-carel09', label: 'Carel JC and others. Consensus statement on the use of gonadotropin-releasing hormone analogs in children. Pediatrics 2009', year: 2009, url: 'https://doi.org/10.1542/peds.2008-1783', note: 'abstract' },
  { id: 'ag-cppreview19', label: 'Review of central precocious puberty: diagnosis and treatment. PMC6486823', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6486823' },
  { id: 'ag-afterstop', label: 'Growth and menarche after GnRH agonist treatment in girls with central precocious puberty. PMC11657130', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11657130' },
  { id: 'ag-harrington22', label: 'Harrington J and Palmert MR. An approach to the patient with delayed puberty. J Clin Endocrinol Metab 2022', year: 2022, url: 'https://academic.oup.com/jcem/article/107/6/1739/6518217' },
  { id: 'ag-turner24', label: 'Gravholt CH and others. Clinical practice guidelines for the care of girls and women with Turner syndrome. Eur J Endocrinol 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11759048/' },
  { id: 'ag-asrm21', label: 'Pfeifer SM and others. ASRM müllerian anomalies classification 2021. Fertil Steril 2021', year: 2021, url: 'https://www.asrm.org/globalassets/_asrm/practice-guidance/practice-guidelines/pdf/mac2021_manuscript.pdf' },
  { id: 'ag-septum24', label: 'ASRM. Evidence-based diagnosis and treatment for uterine septum: a guideline, 2024', year: 2024, url: 'https://asrm.org/globalassets/_asrm/practice-guidance/practice-guidelines/pdf/evidence-based-diagnosis-treatment-uterine-septum.pdf' },
  { id: 'ag-chanprev', label: 'Chan YY and others. The prevalence of congenital uterine anomalies in unselected and high-risk populations. Hum Reprod Update 2011', year: 2011, url: 'https://pmc.ncbi.nlm.nih.gov/articles/3191936' },
  { id: 'ag-chanout', label: 'Chan YY and others. Reproductive outcomes in women with congenital uterine anomalies. Ultrasound Obstet Gynecol 2011', year: 2011, url: 'https://pubmed.ncbi.nlm.nih.gov/21830244/', note: 'abstract' },
  { id: 'ag-acog728', label: 'ACOG Committee Opinion 728: Müllerian agenesis: diagnosis, management, and treatment, 2018', year: 2018, url: 'https://pubmed.ncbi.nlm.nih.gov/29266078/', note: 'abstract' },
  { id: 'ag-acog779', label: 'ACOG Committee Opinion 779: Management of acute obstructive uterovaginal anomalies, 2019', year: 2019, url: 'https://www.qxmd.com/r/31135762', note: 'abstract' },
  { id: 'ag-acog780', label: 'ACOG Committee Opinion 780: Diagnosis and management of hymenal variants, 2019', year: 2019, url: 'https://read.qxmd.com/read/31135763/diagnosis-and-management-of-hymenal-variants-acog-committee-opinion-number-780', note: 'abstract' },
  { id: 'ag-hymenop', label: "OBG Management: Imperforate hymen in your adolescent patient: don't miss the diagnosis", year: 2013, url: 'https://www.mdedge.com/obgyn/article/76306/imperforate-hymen-your-adolescent-patient-dont-miss-diagnosis/page/0/1' },
  { id: 'ag-egbe19', label: 'Egbe TO and others. Management of hematocolpos with imperforate hymen: case report and literature review. SAGE Open Med Case Rep 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6501474' },
  { id: 'ag-hwws21', label: 'Herlyn-Werner-Wunderlich syndrome: case and literature review. Rev Colomb Obstet Ginecol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8833243' },
  { id: 'ag-endotext', label: 'Endotext: Sexual differentiation', year: 2020, url: 'https://www.endotext.org/wp-content/uploads/pdfs/sexual-differentiation.pdf' },
  { id: 'ag-sfe15', label: 'Ahmed SF and others. Society for Endocrinology UK guidance on the initial evaluation of an infant or an adolescent with a suspected disorder of sex development (revised 2015). Clin Endocrinol 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4855619' },
  { id: 'ag-cah18', label: 'Speiser PW and others. Congenital adrenal hyperplasia due to steroid 21-hydroxylase deficiency: Endocrine Society guideline. J Clin Endocrinol Metab 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6456929' },
  { id: 'ag-crenessity', label: 'FDA Drug Trials Snapshot: Crenessity (crinecerfont), approved 13 December 2024', year: 2024, url: 'https://www.fda.gov/drugs/drug-approvals-and-databases/drug-trials-snapshots-crenessity' },
  { id: 'ag-cais21', label: 'Complete androgen insensitivity syndrome and risk of gonadal malignancy: systematic review. Ann Pediatr Endocrinol Metab 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8026333' },
  { id: 'ag-rch', label: "Royal Children's Hospital Melbourne clinical practice guideline: Vulval and vaginal conditions", year: 2025, url: 'https://www.rch.org.au/clinicalguide/guideline_index/Vulval_and_vaginal_conditions/' },
  { id: 'ag-glowm', label: 'GLOWM: Prepubertal genital bleeding, Continuous Textbook of Women’s Medicine', year: 2023, url: 'https://www.glowm.com/article/heading/vol-2--adolescent-gynecology--prepubertal-genital-bleeding/id/421013' },
  { id: 'ag-aap13', label: 'AAP report on the evaluation of children when sexual abuse is suspected (2013), summary in Am Fam Physician 2014', year: 2014, url: 'https://www.aafp.org/afp/2014/0515/p830', note: 'summary of the report' },
  { id: 'ag-cdcchild', label: 'CDC STI treatment guidelines: Sexual assault or abuse of children', year: 2021, url: 'https://www.cdc.gov/std/treatment-guidelines/sexual-assault-children.htm' },
  { id: 'ag-visit10', label: 'ACOG opinion on the initial reproductive health visit, summary in Contemporary Pediatrics', year: 2010, url: 'https://contemporarypediatrics.com/view/opinion-first-reproductive-healthcare-visit-issued', note: 'summary of the opinion' },
  { id: 'ag-hmb20', label: 'Heavy menstrual bleeding in adolescents: ACOG management recommendations. Am Fam Physician 2020', year: 2020, url: 'https://www.aafp.org/pubs/afp/issues/2020/0515/p633.html', note: 'open summary of ACOG Committee Opinion 785' },
  { id: 'ag-phx26', label: "Phoenix Children's: Heavy menstrual bleeding clinical pathway, June 2026", year: 2026, url: 'https://phoenixchildrens.org/sites/default/files/2026-06/heavy-menstrual-bleeding-clinical-pathway.pdf' },
  { id: 'ag-cmn', label: "Children's Minnesota: Adolescent symptomatic acute menstrual bleeding guideline", year: 2024, url: 'https://www.childrensmn.org/references/CDS/adolescent-symptomatic-acute-menstrual-bleeding.pdf', note: 'date not shown on the text read' },
  { id: 'ag-vwd21', label: 'James PD and others. ASH ISTH NHF WFH 2021 guidelines on the diagnosis of von Willebrand disease. Blood Adv 2021', year: 2021, url: 'https://doi.org/10.1182/bloodadvances.2020003265' },
  { id: 'ag-pbac', label: 'Higham JM and others. Assessment of menstrual blood loss using a pictorial chart. Br J Obstet Gynaecol 1990', year: 1990, url: 'https://pubmed.ncbi.nlm.nih.gov/2400752/', note: 'abstract' },
  { id: 'ag-dysm21', label: 'Dysmenorrhea. Am Fam Physician 2021', year: 2021, url: 'https://www.aafp.org/pubs/afp/issues/2021/0800/p164.html' },
  { id: 'ag-cmaj21', label: 'Dysmenorrhea in adolescents. CMAJ 2021', year: 2021, url: 'https://www.cmaj.ca/content/193/16/E560' },
  { id: 'ag-pcos23', label: 'Teede HJ and others. International evidence-based guideline for polycystic ovary syndrome 2023, recommendation table', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10505534/table/dgad463-T4' },
  { id: 'ag-pmos26', label: 'Consensus on the new name polyendocrine metabolic ovarian syndrome, 2026', year: 2026, url: 'https://orca.cardiff.ac.uk/id/eprint/187050/', note: 'title only' },
  { id: 'ag-suppress', label: 'StatPearls: Menstrual suppression', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/books/NBK592411/' },
  { id: 'ag-fha17', label: 'Gordon CM and others. Functional hypothalamic amenorrhea: an Endocrine Society guideline. J Clin Endocrinol Metab 2017', year: 2017, url: 'https://academic.oup.com/jcem/article/102/5/1413/3090207' },
  { id: 'ag-cogmass23', label: 'Imaging of pediatric ovarian tumors: a COG Diagnostic Imaging Committee and SPR Oncology Committee white paper. Pediatr Blood Cancer 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10642215' },
  { id: 'ag-choa25', label: "Children's Healthcare of Atlanta: Ovarian mass pathway, May 2025", year: 2025, url: 'https://www.choa.org/-/media/Files/Childrens/medical-professionals/clinical-practice-guidelines/ovarian-mass-gyn-pediatric-surgery-pathway.pdf', note: 'marked as a draft' },
  { id: 'ag-minneci23', label: 'Minneci PC and others. Reducing unnecessary oophorectomies for benign ovarian neoplasms in pediatric patients. JAMA 2023', year: 2023, url: 'https://scienceblog.cincinnatichildrens.org/shared-algorithm-supports-ovary-sparing-surgery/', note: 'summary by one of the study hospitals' },
  { id: 'ag-neocyst25', label: 'Management of neonatal ovarian cysts: a 10-year single-center experience. Pediatr Surg Int 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/12081592' },
  { id: 'ag-acog783', label: 'ACOG Committee Opinion 783: Adnexal torsion in adolescents, 2019', year: 2019, url: 'https://pubmed.ncbi.nlm.nih.gov/31348225/', note: 'abstract' },
  { id: 'ag-breast12', label: 'Breast masses in adolescents: clinical pearls in the diagnostic evaluation. Am Fam Physician 2012', year: 2012, url: 'https://www.aafp.org/afp/2012/0815/p325.html' },
  { id: 'ag-aap25', label: 'AAP policy and clinical report on contraception for adolescents, July 2025, summary in Contemporary OB/GYN', year: 2025, url: 'https://www.contemporaryobgyn.net/view/aap-issues-updated-guidance-on-contraception-for-adolescents', note: 'summary of the report' },
  { id: 'ag-cdcvax', label: 'CDC child and adolescent immunization schedule notes', year: 2025, url: 'https://www.cdc.gov/vaccines/hcp/imz-schedules/child-adolescent-notes.html' },
  { id: 'ag-stay26', label: 'AAP v. Kennedy, US District Court, Massachusetts: order staying the January 2026 vaccine schedule, 16 March 2026', year: 2026, url: 'https://www.courthousenews.com/wp-content/uploads/2026/03/Murphy-vaccine-ruling.pdf' },
  { id: 'ag-aapvax26', label: 'AAP News: 2026 immunization schedule keeps routine recommendations, January 2026', year: 2026, url: 'https://publications.aap.org/aapnews/news/34141', note: 'read in a reprint' },
  { id: 'ag-uspstfct', label: 'USPSTF: Chlamydia and gonorrhea screening, 2021', year: 2021, url: 'https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/chlamydia-and-gonorrhea-screening' },
  { id: 'ag-fl384', label: 'Florida Statutes 384.30: Minors, consent to treatment (2025)', year: 2025, url: 'https://flsenate.gov/Laws/Statutes/2025/Chapter384/All' },
  { id: 'ag-fl1014', label: 'Florida Statutes 1014.06: Parental consent for health care services (2022)', year: 2022, url: 'https://www.flsenate.gov/Laws/Statutes/2022/1014.06' },
  { id: 'ag-fl381', label: 'Florida Statutes 381.0051: Family planning (2022)', year: 2022, url: 'https://www.flsenate.gov/Laws/Statutes/2022/381.0051' },
];

/* ─────────────────────────── 1. puberty ─────────────────────────── */
const PUBERTY: Topic = {
  id: 'puberty', name: 'Puberty on time, early and late', short: 'Puberty', pillar: 'young', hue: 255, icon: 'Activity',
  oneLiner: 'Know the order and the action ages, read tempo from the growth chart, and let LH and FSH say where the problem sits.',
  bigIdeas: [
    'Order matters as much as age: breast, pubic hair, growth peak, first period. Bleeding before breast tissue is never the start of puberty until proven.',
    'Three action ages: breast before 8 is early, no breast by 13 is late, no period by 15 or 3 years after breast onset is late.',
    'Tempo decides who needs tests. A girl of 7½ with slow breast growth needs a ruler and a return visit, not a needle.',
    'LH sorts early puberty: awake pituitary means central, silent pituitary with high estradiol means a source outside the brain.',
    'FSH sorts late puberty: high means the ovary failed, low or normal means the signal is late or missing.',
    'Estrogen makes a girl tall early and short for life, because it closes the growth plates.',
  ],
  tools: ['puberty-timeline', 'gnrh-test', 'growth-puberty'],
  facts: [
    { title: 'Words to know', body: '- Thelarche: onset of breast tissue. Pubarche: onset of pubic hair. Menarche: first period.\n- Gonadarche: the ovary switched on by LH and FSH. Adrenarche: the adrenal starting to make androgens, a separate clock.\n- Premature thelarche or adrenarche: one sign alone, not progressing.\n- Central precocious puberty: early activation of the whole axis. Peripheral: sex steroid from elsewhere.\n- Bone age: skeletal maturity read on a film of the left hand.', src: ['ag-female', 'ag-es26'] },
    { title: 'The axis from birth to puberty', body: 'LH and FSH rise in the first week of life (minipuberty) and fall to childhood levels by about 4 months. The hypothalamus then stays quiet until GnRH pulses return, first at night. Through childhood FSH runs above LH; in puberty LH overtakes it. Adrenal androgens rise on their own from about 6 to 7 years.', src: ['ag-female'] },
    { title: 'Normal order and mean ages in US girls', body: '- Breast onset: 10.2 years (earliest 5%: 8.25).\n- Peak growth: 11.5 years, 8.3 cm a year, at breast stage 2 to 3.\n- Pubic hair: 11.6 years (earliest 5%: 9.25).\n- First period: 12.6 years, about 2 years after breast onset.\nPubic hair before breast tissue is a normal variant when both come after 8.', src: ['ag-female', 'ag-msd'] },
    { title: 'Breast stages in words', body: '- Stage 1: no glandular tissue.\n- Stage 2: a firm bud under a wider areola.\n- Stage 3: tissue beyond the areola, one smooth contour.\n- Stage 4: areola forms a second mound.\n- Stage 5: adult contour, areola flat again.\nFeel, do not only look: fat is soft with no disc under the areola.', src: ['ag-female', 'ag-es26'] },
    { title: 'The first periods', body: '- Median menarche 12 to 13 years; 98% have started by 15.\n- Early on, 90% of cycles last 21 to 45 days and flow lasts 2 to 7 days.\n- By year 3, 60 to 80% are 21 to 34 days.\n- Look further when a gap passes 90 days, flow passes 7 days, or she changes a product every 1 to 2 hours.', src: ['ag-acog651', 'ag-vital'] },
    { title: 'Early breast development: who to test', body: '- Age 7 to 8, slow: examine every 4 to 6 months; no tests or films yet.\n- Under 7, slow: observe 4 to 6 months, then test if it continues.\n- Any age under 8 with stage 3 within 6 months, growth over 6 cm a year or neurologic signs: test now.\n- Race-based cut-offs are no longer valid.', updated: 'Updated 2026', src: ['ag-es26', 'ag-aafp25'], varies: true },
    { title: 'Tests for early puberty', body: '- First: basal LH by an ultrasensitive assay. 0.3 IU/L or more suggests central activation; a low value does not exclude it.\n- Then, if still suspected: GnRH or agonist stimulation. Peak LH of 5 IU/L or more is the traditional cut-off, but assays differ.\n- Estradiol, TSH, bone age. Low LH with high estradiol: pelvic ultrasound.', src: ['ag-es26', 'ag-cppview24', 'ag-gnrh23'], varies: true },
    { title: 'Brain MRI', body: 'Central precocious puberty before 6 years, or any age with headache, visual loss, seizures or other neurologic signs: image. For girls of 6 to 8 without signs, the 2026 guideline advises against routine MRI. Pooled series found brain lesions in 9% of central cases, 7% when only related lesions counted.', updated: 'Updated 2026', src: ['ag-es26', 'ag-cppreview19', 'ag-aafp25'] },
    { title: 'Peripheral causes', body: '- Ovarian follicle cyst or juvenile granulosa cell tumor.\n- McCune-Albright syndrome: cysts, irregular brown patches, fibrous bone.\n- Estrogen creams or other products in the home.\n- Severe untreated hypothyroidism.\n- Virilizing: nonclassic or classic CAH, adrenal or ovarian tumor.\nTreat the source; a GnRH agonist does nothing while the axis is asleep.', src: ['ag-glowm', 'ag-pubmeds20'] },
    { title: 'GnRH agonist treatment', body: '- Goal: hold puberty and protect height. The height gain is agreed only for onset before 6; slow girls of 7 to 8 gain little.\n- Long-acting first: leuprolide 45 mg every 6 months, triptorelin 22.5 mg every 6 months, histrelin 50 mg implant yearly, or leuprolide 11.25 or 30 mg every 3 months.\n- Expect a brief flare, sometimes with bleeding, in the first 2 months.\n- Stop at 10 to 11 years or a bone age of 11 to 12. Periods start about 14 months later.', updated: 'Updated 2026', src: ['ag-es26', 'ag-carel09', 'ag-pubmeds20', 'ag-fensolvi', 'ag-afterstop'] },
    { title: 'Harmless look-alikes', body: '- Premature thelarche: breast tissue under 2 years, static, normal growth. Of 450 such girls, 2% had central puberty.\n- Premature adrenarche: hair or odor before 8, DHEA-S 30 to 150 mcg/dL, no virilization.\n- One or two brief bleeds without breast tissue are usually benign, but repeated bleeding needs a source.', src: ['ag-aap16', 'ag-glowm'] },
    { title: 'Late puberty', body: '- No breast tissue by 13. Causes in girls: constitutional delay 30 to 55%, ovarian failure 15 to 25%, functional hypothalamic delay 20 to 30%, permanent GnRH deficiency 10 to 20%.\n- Test LH, FSH, estradiol, TSH and bone age; look for celiac disease, bowel disease and undernutrition.\n- High FSH: karyotype. Low FSH: ask about smell (Kallmann syndrome) and image the pituitary if signs exist or nothing has started after 14.', src: ['ag-harrington22', 'ag-aafp25'] },
    { title: 'Starting estrogen', body: '- Constitutional delay: optional 3 to 6 months of estradiol 0.25 to 0.5 mg by mouth daily, or 3.1 to 6.2 mcg/24 h by patch.\n- Permanent failure: same low start, raised about every 6 months over 2 to 3 years.\n- Add a progestin after 2 years or at the first bleed.\n- Never start with a birth control pill: the dose is adult and breast shape suffers.', src: ['ag-harrington22', 'ag-pubmeds20'] },
    { title: 'Turner syndrome', body: '- 25 to 50 per 100,000 girls. Suspect it in any short girl; count at least 30 cells on the karyotype.\n- Up to 30% start puberty themselves, so do not wait for amenorrhea.\n- Growth hormone 45 to 50 mcg/kg/day, offered early.\n- FSH yearly from 8 to 9; if raised twice, low-dose estradiol at 11 to 12, transdermal first.\n- Echocardiogram at diagnosis: aortic coarctation, bicuspid valve and later dissection.\n- Y material: discuss removing the gonads case by case.', updated: 'Updated 2024', src: ['ag-turner24', 'ag-harrington22'] },
  ],
  traps: [
    'Ordering a GnRH stimulation test and MRI for a 7½-year-old with a slow breast bud and steady growth.',
    'Calling fat tissue thelarche without palpating for a disc under the areola.',
    'Reading a single low LH as proof that puberty is not central.',
    'Treating a flat-LH, high-estradiol girl with a GnRH agonist and missing the ovarian tumor.',
    'Waiting for 15 or 16 to work up a short 13-year-old with no breast tissue: that is Turner syndrome until the karyotype is back.',
    'Starting a girl with ovarian failure on a combined pill as her first estrogen.',
  ],
};
const Q1: Question[] = [
  { id: 'puberty-1', topic: 'puberty', stem: 'A 7-year-6-month-old girl has had breast buds for 4 months. Tissue is stage 2, she grew 5.5 cm in the past year, and her neurologic examination is normal. What is the best next step?', choices: ['Leuprolide stimulation test this week', 'Brain MRI with contrast', 'Examine her again in 4 to 6 months', 'Pelvic ultrasound and tumor markers', 'Start a GnRH agonist'], answer: 2, why: 'The 2026 Endocrine Society guideline suggests watchful waiting with examination every 4 to 6 months for girls whose breast tissue starts at 7 to 8 and progresses slowly. Tests are for stage 3 within 6 months, growth over 6 cm a year or neurologic signs. MRI is not routine from 6 to 8 years, and treatment adds little height in this group.', src: ['ag-es26'] },
  { id: 'puberty-2', topic: 'puberty', stem: 'A 5-year-old has stage 3 breast tissue and grew 9 cm this year. Basal LH is 1.8 IU/L and estradiol is raised. What comes next?', choices: ['Pelvic ultrasound only', 'Brain MRI', 'Observation for 6 months', 'Karyotype'], answer: 1, why: 'An LH well above 0.3 IU/L means the hypothalamus is driving the ovary: central precocious puberty. Under 6 years a brain lesion must be excluded, so MRI comes before a GnRH agonist. Observation is wrong with fast tempo, and a pelvic mass would suppress LH, not raise it.', src: ['ag-es26', 'ag-aafp25', 'ag-cppview24'] },
  { id: 'puberty-3', topic: 'puberty', stem: 'A 6-year-old has rapid breast growth and one week of bleeding. Estradiol is 140 pg/mL. LH stays at 0.1 IU/L before and after leuprolide. What explains this?', choices: ['Hypothalamic hamartoma', 'Premature thelarche', 'Constitutional early puberty in a tall family', 'An ovarian estrogen source'], answer: 3, why: 'High estradiol with a silent pituitary means estrogen made outside the axis, such as a follicle cyst or juvenile granulosa cell tumor, so pelvic ultrasound is next. A hamartoma raises LH. Premature thelarche does not give an estradiol of 140 pg/mL.', src: ['ag-cppview24', 'ag-glowm'] },
  { id: 'puberty-4', topic: 'puberty', stem: 'A 13-year-old has no breast tissue. Height is below the 1st percentile and FSH is 78 IU/L. Which test gives the diagnosis?', choices: ['Karyotype', 'Pituitary MRI', 'Smell testing', '17-hydroxyprogesterone'], answer: 0, why: 'High FSH means the ovary is not answering, and with short stature Turner syndrome is most likely; the karyotype should count at least 30 cells. MRI and smell testing belong to low-FSH delay. 17-hydroxyprogesterone looks for CAH, which gives early hair, not absent breasts.', src: ['ag-harrington22', 'ag-turner24'] },
  { id: 'puberty-5', topic: 'puberty', stem: 'A 14-month-old girl has soft bilateral breast buds since birth, unchanged for 6 months, with normal growth. What should the family hear?', choices: ['She needs a bone age and LH today', 'She needs an MRI because she is under 6', 'This is usually benign; growth and tissue are rechecked in 4 to 6 months', 'One 6-monthly GnRH agonist injection will settle it, with a bone age film before and after'], answer: 2, why: 'Static breast tissue under 2 years with normal growth is premature thelarche. In 450 girls referred for it, 2% had central precocious puberty. The MRI rule for girls under 6 applies after central puberty is confirmed, not to every breast bud.', src: ['ag-aap16'] },
  { id: 'puberty-6', topic: 'puberty', stem: 'A girl started breast development at 10.0 years. She is now 13.4, stage 4, and has not had a period. Which statement is right?', choices: ['Normal: wait until 16', 'Normal: wait until 15', 'Late only if FSH is raised or bone age is over 13', 'Late: 3 years have passed since breast onset'], answer: 3, why: 'Primary amenorrhea means no period by 15, or by 3 years after breast onset, whichever comes first. She is at 3.4 years, so test for pregnancy, look for a uterus and an outlet by ultrasound, and check FSH, TSH and prolactin. Waiting until 15 can leave an outlet obstruction to fill for months.', src: ['ag-vital', 'ag-aafp25'] },
  { id: 'puberty-7', topic: 'puberty', stem: 'A girl treated with a 6-monthly GnRH agonist since age 5 is now 10 years 8 months with a bone age of 11.8. Parents ask what happens next. What do you advise?', choices: ['Continue until 13, since each extra year adds height', 'Stop; expect menarche in roughly a year', 'Add growth hormone and continue', 'Stop only after LH rises above 4 IU/L'], answer: 1, why: 'Treatment is not routinely continued past 10 to 11 years or a bone age of 11 to 12. In one cohort the first period came a mean of 14 months after stopping, with about 12 cm of growth still to come. Routine growth hormone is not advised, and an LH above 4 on treatment means failed suppression, not readiness.', src: ['ag-es26', 'ag-afterstop'] },
];
const F1: Flashcard[] = [
  { id: 'fc-puberty-1', topic: 'puberty', front: 'Thelarche, pubarche, menarche', back: 'Onset of breast tissue, of pubic hair, and the first period. US means: 10.2, 11.6 and 12.6 years.' },
  { id: 'fc-puberty-2', topic: 'puberty', front: 'Adrenarche versus gonadarche', back: 'Adrenal androgens rising from 6 to 7 years, versus the ovary activated by LH and FSH. Independent clocks.' },
  { id: 'fc-puberty-3', topic: 'puberty', front: 'Three action ages in girls', back: 'Breast before 8: early. No breast by 13: late. No period by 15 or 3 years after breast onset: late.' },
  { id: 'fc-puberty-4', topic: 'puberty', front: 'Minipuberty', back: 'LH and FSH rise in the first week of life and fall to childhood levels by about 4 months.' },
  { id: 'fc-puberty-5', topic: 'puberty', front: 'When does an early breast bud need tests at once?', back: 'Stage 3 within 6 months, growth over 6 cm a year, or neurologic signs.' },
  { id: 'fc-puberty-6', topic: 'puberty', front: 'Low LH, high estradiol in a 5-year-old', back: 'Peripheral estrogen: ovarian cyst, granulosa cell tumor, McCune-Albright, estrogen product. Pelvic ultrasound.' },
  { id: 'fc-puberty-7', topic: 'puberty', front: 'MRI in central precocious puberty', back: 'Under 6 years, or any neurologic sign. Not routine at 6 to 8 (Endocrine Society 2026).' },
  { id: 'fc-puberty-8', topic: 'puberty', front: 'Delayed puberty: what does FSH tell you?', back: 'High: the ovary failed, send a karyotype. Low or normal: constitutional, functional or permanent GnRH deficiency.' },
  { id: 'fc-puberty-9', topic: 'puberty', front: 'Turner syndrome: estrogen start', back: 'Low-dose estradiol at 11 to 12 when FSH is raised twice, patch first, up to the adult dose over 2 to 4 years.' },
  { id: 'fc-puberty-10', topic: 'puberty', front: 'Peak growth in girls', back: 'About 8.3 cm a year at 11.5 years, breast stage 2 to 3, before menarche.' },
];
const C1: CaseFile[] = [
  { id: 'case-puberty-1', topic: 'puberty', title: 'Breast growth at five', setting: 'Pediatric clinic. Ana, 5 years 9 months.', src: ['ag-es26', 'ag-cppview24', 'ag-pubmeds20', 'ag-fensolvi'], takeaway: 'Fast tempo under 6 earns LH, bone age and MRI in that order, then a long-acting GnRH agonist and clinical follow-up.', steps: [
    { prompt: 'Her mother noticed breast growth 5 months ago. What decides how fast you move?', data: [{ label: 'Breast stage', value: '3', flag: 'high' }, { label: 'Growth, past year', value: '9.4 cm', flag: 'high' }, { label: 'Pubic hair', value: 'none' }], choices: [
      { text: 'Her age alone: every girl under 8 gets the full panel', feedback: 'Age opens the question, but slow girls are observed first. Tempo decides.' },
      { text: 'Stage 3 within 6 months and growth over 6 cm a year', correct: true, feedback: 'Right. Either one ends the observation period.' },
      { text: 'Whether her mother had early periods', feedback: 'Family history helps later. It does not make a fast girl safe to watch.' } ] },
    { prompt: 'Which first blood test?', choices: [
      { text: 'Basal LH by ultrasensitive assay', correct: true, feedback: 'Yes. Any time of day works; 8 to 10 a.m. is ideal for a repeat.' },
      { text: 'GnRH stimulation test for everyone', feedback: 'The 2026 guideline keeps this for a low basal LH with strong suspicion.' },
      { text: 'DHEA-S and testosterone', feedback: 'These answer hair, odor and virilization. She has none.' } ] },
    { prompt: 'Results are back. What do they mean?', data: [{ label: 'LH', value: '1.6 IU/L', flag: 'high' }, { label: 'Estradiol', value: '38 pg/mL', flag: 'high' }, { label: 'Bone age', value: '8.0 years', flag: 'high' }, { label: 'TSH', value: 'normal' }], choices: [
      { text: 'Peripheral puberty: image the ovaries first', feedback: 'With an ovarian source LH would be suppressed.' },
      { text: 'Premature thelarche with a fast grower', feedback: 'Bone age is 2.3 years ahead and LH is active. This is real puberty.' },
      { text: 'Central precocious puberty', correct: true, feedback: 'LH above 0.3 IU/L with estradiol and an advanced bone age: the axis is awake.' } ] },
    { prompt: 'Next step?', choices: [
      { text: 'Start treatment today and skip imaging', feedback: 'She is under 6. A hypothalamic lesion has to be excluded.' },
      { text: 'Brain MRI, then treatment', correct: true, feedback: 'Right. Her scan is normal.' },
      { text: 'Genetic panel before anything else', feedback: 'Routine targeted gene tests are not advised without a family history.' } ] },
    { prompt: 'Leuprolide 45 mg is given. Ten days later she has light bleeding. What do you say?', choices: [
      { text: 'Expected flare: it should stop within about 2 months', correct: true, feedback: 'Agonists stimulate before they suppress. Bleeding beyond the second month needs a review.' },
      { text: 'Treatment failed: switch to another product and recheck LH now', feedback: 'Too early to judge.' },
      { text: 'Allergic reaction: never repeat it', feedback: 'Bleeding is a hormonal flare, not an allergy.' } ] },
  ] },
  { id: 'case-puberty-2', topic: 'puberty', title: 'The small girl with no breasts', setting: 'Adolescent clinic. Maya, 13 years 5 months.', src: ['ag-harrington22', 'ag-turner24', 'ag-pubmeds20'], takeaway: 'Late puberty plus short stature plus high FSH is Turner syndrome until a 30-cell karyotype says otherwise. The heart comes before the hormones.', steps: [
    { prompt: 'Which finding makes constitutional delay unlikely?', data: [{ label: 'Height', value: 'below 1st percentile', flag: 'low' }, { label: 'Breast stage', value: '1', flag: 'low' }, { label: 'Pubic hair', value: 'stage 3' }, { label: 'Ear infections', value: 'frequent' }], choices: [
      { text: 'Pubic hair without breasts', feedback: 'Adrenal hair comes on its own clock in both.' },
      { text: 'Height far below the parents’ range', correct: true, feedback: 'Constitutional delay follows the family pattern. A height that does not fit asks for a karyotype.' },
      { text: 'Her age of 13', feedback: 'That is the cut-off for both.' } ] },
    { prompt: 'Labs return. Interpretation?', data: [{ label: 'FSH', value: '86 IU/L', flag: 'high' }, { label: 'LH', value: '24 IU/L', flag: 'high' }, { label: 'Estradiol', value: '<10 pg/mL', flag: 'low' }], choices: [
      { text: 'The signal is loud and the ovary is silent', correct: true, feedback: 'Hypergonadotropic hypogonadism. Karyotype next.' },
      { text: 'The pituitary has failed to send a signal', feedback: 'A failed pituitary gives low FSH.' },
      { text: 'She is about to start puberty', feedback: 'Normal early puberty never gives an FSH this high.' } ] },
    { prompt: 'Karyotype is 45,X in 30 of 30 cells. What must be done before anything else?', choices: [
      { text: 'Ovary biopsy', feedback: 'It changes nothing. AMH can guide fertility talks.' },
      { text: 'Echocardiogram', correct: true, feedback: 'At diagnosis for every patient. Coarctation and aortic disease are the lethal parts.' },
      { text: 'Bone density scan', feedback: 'Useful later.' } ] },
    { prompt: 'How do you start puberty?', choices: [
      { text: 'Combined pill with 30 mcg ethinyl estradiol, no placebo', feedback: 'An adult dose with a progestin from day one harms breast development.' },
      { text: 'Estradiol patch 25 mcg/24 h, full size', feedback: 'That is several times the starting dose.' },
      { text: 'Estradiol patch 3.1 to 6.2 mcg/24 h, raised slowly', correct: true, feedback: 'Cut patches work. Raise about every 6 months over 2 to 4 years, and talk about growth hormone at the same visit because she has growth time left.' } ] },
    { prompt: 'After 22 months she has her first bleed. What do you add?', choices: [
      { text: 'Cyclic progesterone', correct: true, feedback: 'At the first breakthrough bleed or after about 18 to 24 months of estrogen.' },
      { text: 'Tranexamic acid', feedback: 'The bleed is expected.' },
      { text: 'Nothing until she is 18', feedback: 'Estrogen alone would overgrow the lining.' } ] },
  ] },
];

/* ─────────────────────────── 2. anomalies ─────────────────────────── */
const ANOM: Topic = {
  id: 'anomalies', name: 'Uterine and vaginal anomalies and sex development', short: 'Anomalies', pillar: 'young', hue: 235, icon: 'GitBranch',
  oneLiner: 'Two ducts grow, fuse and lose their shared wall. Name the step that failed and you know the shape, the symptoms, the kidney and the pregnancy.',
  bigIdeas: [
    'Every uterine anomaly is one failed step: growth (absent, unicornuate), fusion (didelphys, bicornuate) or resorption (septate).',
    'The outside of the fundus separates septate from bicornuate. A scope inside the cavity cannot.',
    'The ovary comes from another tissue, so breasts and hair are normal when the uterus is missing.',
    'Kidney and duct grow together. A missing kidney in a girl with pain is a clue, and an anomaly is a reason to scan the kidneys.',
    'No period plus monthly pain is a blocked way out. No period without pain is a missing uterus or a missing signal.',
    'A newborn with atypical genitalia and no palpable gonads has CAH until 17-hydroxyprogesterone and electrolytes say otherwise.',
  ],
  tools: ['duct-builder', 'obstruction-lab', 'sex-development'],
  facts: [
    { title: 'Words to know', body: '- Müllerian (paramesonephric) ducts: become tubes, uterus and upper vagina.\n- Wolffian (mesonephric) ducts: become epididymis, vas deferens and seminal vesicles.\n- AMH: testis hormone that removes the Müllerian ducts. SRY: the gene that starts a testis.\n- Hematocolpos, hematometra: blood trapped in the vagina, in the uterus.\n- DSD: differences of sex development, when chromosomes, gonads or anatomy do not follow the typical pattern.', src: ['ag-endotext', 'ag-asrm21', 'ag-sfe15'] },
    { title: 'The three steps', body: '- Growth: each duct runs down to the urogenital sinus.\n- Fusion: the ducts meet in the midline at weeks 8 to 10.\n- Resorption: the wall between them disappears from below upward.\nThe lower vagina opens last, when the plate from the sinus canalizes. The hymen is its final membrane.', src: ['ag-endotext', 'ag-egbe19'] },
    { title: 'Without a testis', body: 'SRY turns on at day 41 to 44. Sertoli cells then make AMH, and the Müllerian ducts are gone by week 10. Leydig cells make testosterone from weeks 7 to 9, which keeps the Wolffian ducts. With no AMH the Müllerian ducts stay; with no testosterone the Wolffian ducts fade from week 10. The female duct pattern needs no ovary.', src: ['ag-endotext'] },
    { title: 'ASRM 2021 classes', body: 'Nine groups: müllerian agenesis, cervical agenesis, unicornuate, didelphys, bicornuate, septate, longitudinal vaginal septum, transverse vaginal septum, and complex.\nThe European ESHRE/ESGE system defines a septum by wall thickness instead and labels more women septate.', updated: 'Updated 2021', src: ['ag-asrm21'], varies: true },
    { title: 'Three numbers that name the shape', body: '- Septate: inner wall over 1 cm deep with a tip angle under 90°, outer fundus smooth.\n- Normal or arcuate: dent under 1 cm with an angle over 90°.\n- Bicornuate: outer cleft over 1 cm.\nMeasure on 3D transvaginal ultrasound, with saline if needed. MRI for complex or blocked anatomy.', src: ['ag-septum24', 'ag-asrm21'] },
    { title: 'How common', body: '- Any anomaly: 5.5% of unselected women, 8.0% with infertility, 13.3% after miscarriage, 24.5% with both.\n- Arcuate 3.9%, septate 2.3%, bicornuate 0.4%, didelphys 0.3%, unicornuate 0.1%.', src: ['ag-chanprev'] },
    { title: 'What they do to pregnancy', body: 'Meta-analysis, 3,805 women, against a normal uterus:\n- Septate: first-trimester loss RR 2.89 (2.02 to 4.14), preterm birth 2.14 (1.48 to 3.11), malpresentation 6.24 (4.05 to 9.62).\n- Fusion defects: preterm birth 2.97 (2.08 to 4.23), malpresentation 3.87 (2.42 to 6.18).\nPlan a presentation scan near term and tell the newborn team if birth comes early.', src: ['ag-chanout'] },
    { title: 'Cut the septum?', body: '- Offer incision after recurrent miscarriage, as a shared decision.\n- Infertility: may or may not help.\n- One randomized trial, 80 women: live birth 31% after incision, 35% without (RR 0.88, 0.47 to 1.65). It stopped early and was small.\n- Not enough evidence before any attempt to conceive.\n- Never cut a bicornuate uterus.', updated: 'Updated 2024', src: ['ag-septum24'], varies: true },
    { title: 'Müllerian agenesis (MRKH)', body: '- 1 in 4,500 to 5,000 females. 46,XX, working ovaries, no uterus, short vagina.\n- Presents as amenorrhea at 15 with normal breasts and pubic hair.\n- Renal anomaly in up to about 40%: scan the kidneys and ask about the spine and hearing.\n- Dilators first, when she chooses: 90 to 96% success. Surgery is the backup.\n- Offer counseling and peer support. Genetic children are possible with a gestational carrier.', src: ['ag-acog728', 'ag-asrm21'] },
    { title: 'Complete androgen insensitivity', body: '- 46,XY, about 1 in 20,000 XY births. Testes make testosterone; the receptor cannot read it.\n- Breasts grow, pubic hair is sparse, no uterus. An inguinal hernia holding a gonad in a girl is the early clue.\n- Gonadal cancer 1.3% of 456 operated patients, none under 12. Removal can wait until puberty is complete, then watch or remove by shared decision.\n- After removal she needs estrogen, not a progestin.', src: ['ag-cais21'] },
    { title: 'Imperforate hymen', body: '- 1 to 5 in 10,000 newborns, the commonest obstruction.\n- 13 to 15 years, normal breasts, no period, monthly pain, constipation or urinary retention, bulging membrane.\n- One planned opening in the operating room. Found early, wait for estrogen but act before pain starts.\n- Never aspirate with a needle: bacteria turn old blood into pus.', src: ['ag-egbe19', 'ag-hymenop', 'ag-acog780'] },
    { title: 'Septum and OHVIRA', body: '- Transverse septum: normal opening, blind vagina, no bulge. MRI measures it; refer.\n- OHVIRA: two uteri, one blocked hemivagina, kidney absent or abnormal on that side in up to 95%. Right side in 60%.\n- Periods look regular, so pain that climbs after menarche gets called ordinary cramps.\n- These are not surgical emergencies in general: stop menses, treat pain, image, operate once.', src: ['ag-acog779', 'ag-asrm21', 'ag-hwws21'] },
    { title: 'Atypical genitalia at birth: day 1 list', body: '- Look for palpable gonads. None palpable, whatever the look: think CAH.\n- X and Y probe by PCR or FISH (one working day), then full karyotype.\n- 17-hydroxyprogesterone after 36 hours of age; glucose; electrolytes daily, since salt loss usually shows from day 4.\n- Pelvic ultrasound for a uterus.\n- Do not assign sex in the delivery room. Say "your baby", not "it". Offer psychology to every family.', src: ['ag-sfe15'] },
    { title: 'CAH from 21-hydroxylase deficiency', body: '- 1 in 14,000 to 18,000 births; 75% waste salt. Boys look typical at birth, so newborn screening saves them.\n- Shock: hydrocortisone 25 mg IV for an infant (50 mg school age, 100 mg adult), then a quarter of that every 6 hours, with saline and glucose.\n- Daily: hydrocortisone 10 to 15 mg/m² in three doses, fludrocortisone 0.05 to 0.2 mg, sodium chloride 1 to 2 g in infancy.\n- Genital surgery can be delayed or declined. Dexamethasone before birth stays experimental.', src: ['ag-cah18'] },
    { title: 'Crinecerfont', body: 'First CRF1 blocker, approved 13 December 2024 for classic CAH from age 4, with glucocorticoid. Dose 50 mg twice daily at 20 to under 55 kg, 100 mg from 55 kg. Adults cut their steroid dose by 27% against 10% on placebo (difference 17.0 points, 95% CI 10.2 to 23.8). Children cut theirs by 18% while placebo rose 6%. Stress doses are still needed.', updated: 'Approved Dec 2024', src: ['ag-crenessity'] },
  ],
  traps: [
    'Calling a uterus septate or bicornuate from hysteroscopy alone.',
    'Hearing "regular periods" and ruling out obstruction in a girl with one kidney.',
    'Putting a needle through a bulging hymen in the emergency department.',
    'Telling a family that a baby with impalpable gonads is a boy before the 17-hydroxyprogesterone is back.',
    'Removing the testes of a girl with complete androgen insensitivity in childhood out of cancer fear.',
    'Offering surgery first in müllerian agenesis when dilators work in 90 to 96%.',
  ],
};
const Q2: Question[] = [
  { id: 'anomalies-1', topic: 'anomalies', stem: 'A 14-year-old has had monthly pelvic pain for 9 months and no period. Breasts are stage 4. Today she cannot pass urine. A tense bluish membrane bulges at the vaginal opening. What is the definitive plan?', choices: ['Needle aspiration in the emergency department', 'Antibiotics now, then elective surgery in about 3 months', 'Planned opening of the membrane in the operating room', 'MRI before draining the bladder', 'Combined pill and reassurance'], answer: 2, why: 'This is an imperforate hymen with hematocolpos pressing on the urethra. Drain the bladder, confirm with ultrasound and open the membrane once, fully. Needle aspiration leaves a small track that lets bacteria into old blood. MRI is for a septum or complex anatomy and must not delay bladder relief.', src: ['ag-hymenop', 'ag-egbe19'] },
  { id: 'anomalies-2', topic: 'anomalies', stem: 'A 13-year-old has regular periods and worsening one-sided cramps since menarche 10 months ago. She was born with a single left kidney. Where is the problem?', choices: ['Blocked right hemivagina', 'Blocked left hemivagina', 'Imperforate hymen', 'Left ovary, twisting on and off'], answer: 0, why: 'Obstructed hemivagina sits on the side of the missing kidney, here the right, and the open left side gives normal periods. An imperforate hymen blocks all flow. Torsion is sudden, not cyclic over 10 months.', src: ['ag-hwws21', 'ag-asrm21'] },
  { id: 'anomalies-3', topic: 'anomalies', stem: 'A 16-year-old has never had a period and has no pain. Breasts are stage 5, pubic hair is absent, and ultrasound shows no uterus. Testosterone is in the male range. What is her karyotype most likely to be?', choices: ['46,XX', '45,X', '47,XXX', '46,XY'], answer: 3, why: 'No uterus means AMH acted, so there are testes; absent hair with high testosterone means the receptor fails: complete androgen insensitivity, 46,XY. Müllerian agenesis is 46,XX with normal pubic hair and female testosterone. 45,X gives streak ovaries and a small uterus, not stage 5 breasts.', src: ['ag-cais21', 'ag-endotext'] },
  { id: 'anomalies-4', topic: 'anomalies', stem: 'A woman has had three first-trimester losses. 3D ultrasound shows a smooth outer fundus and an inner indentation of 2.4 cm with an angle of 55°. What should she be told?', choices: ['She has a bicornuate uterus and needs a joining operation before another pregnancy', 'She has an arcuate uterus and needs nothing', 'Incision will double her live birth rate', 'She has a septate uterus; incision can be offered, with limited trial evidence'], answer: 3, why: 'Over 1 cm deep with an angle under 90° and a smooth outer fundus is septate. ASRM 2024 supports offering incision after recurrent miscarriage by shared decision. The one randomized trial found 31% against 35% live births, so no one can promise doubling. A bicornuate uterus needs an outer cleft over 1 cm.', src: ['ag-septum24'] },
  { id: 'anomalies-5', topic: 'anomalies', stem: 'A term newborn has atypical genitalia and no palpable gonads. On day 6 the baby vomits. Sodium 119, potassium 7.8 mEq/L, glucose 41 mg/dL. After blood is saved, what is given first?', choices: ['Hydrocortisone 25 mg IV with saline and glucose', 'Fludrocortisone 0.1 mg by mouth alone', 'Dexamethasone 0.1 mg/kg', 'Potassium-binding resin, formula with extra salt, and observation'], answer: 0, why: 'This is a salt-wasting adrenal crisis from CAH. Hydrocortisone 25 mg is the infant dose and at this dose also covers mineralocorticoid action. Fludrocortisone by mouth is maintenance and too slow in shock. Dexamethasone has no salt-retaining effect.', src: ['ag-cah18', 'ag-sfe15'] },
  { id: 'anomalies-6', topic: 'anomalies', stem: 'A 17-year-old with müllerian agenesis asks how she can have a vagina that works for sex. What is first line?', choices: ['Bowel vaginoplasty scheduled before she starts college', 'Self-directed dilators when she feels ready', 'Laparoscopic traction surgery', 'Estrogen for 6 months'], answer: 1, why: 'Dilation succeeds in 90 to 96% of well-counseled patients and avoids surgical scars. Surgery is for those who cannot or prefer not to dilate, and most procedures still need dilation afterward. Her ovaries work, so estrogen adds nothing.', src: ['ag-acog728'] },
  { id: 'anomalies-7', topic: 'anomalies', stem: 'Parents of an 8-year-old girl with complete androgen insensitivity ask whether her intra-abdominal gonads should come out now. What does the evidence support?', choices: ['Remove now: cancer risk peaks before puberty', 'Remove now: they cannot make any useful hormone', 'Wait until puberty is complete, then decide together', 'Never remove: the cancer risk is zero'], answer: 2, why: 'In 456 patients with surgery or biopsy, 1.3% had cancer and none were under 12. The testes make testosterone, which becomes estrogen and gives her own breast development and bone. Risk climbs later in life in older estimates, so it is low, not zero.', src: ['ag-cais21'] },
];
const F2: Flashcard[] = [
  { id: 'fc-anomalies-1', topic: 'anomalies', front: 'What do the Müllerian ducts become?', back: 'Tubes, uterus and upper vagina. AMH removes them; without AMH they stay.' },
  { id: 'fc-anomalies-2', topic: 'anomalies', front: 'Three steps and their failures', back: 'Growth: agenesis, unicornuate. Fusion: didelphys, bicornuate. Resorption: septate.' },
  { id: 'fc-anomalies-3', topic: 'anomalies', front: 'Septate uterus (ASRM)', back: 'Inner wall over 1 cm with an angle under 90° and a smooth outer fundus.' },
  { id: 'fc-anomalies-4', topic: 'anomalies', front: 'Bicornuate uterus', back: 'Outer fundal cleft over 1 cm. No septum incision.' },
  { id: 'fc-anomalies-5', topic: 'anomalies', front: 'OHVIRA', back: 'Obstructed hemivagina with ipsilateral renal anomaly: didelphys, regular periods, rising pain, missing kidney on the blocked side.' },
  { id: 'fc-anomalies-6', topic: 'anomalies', front: 'MRKH versus CAIS', back: 'Both: breasts, no uterus. MRKH: 46,XX, normal hair, female testosterone. CAIS: 46,XY, sparse hair, male-range testosterone.' },
  { id: 'fc-anomalies-7', topic: 'anomalies', front: 'Why no needle in an imperforate hymen?', back: 'It drains poorly and lets bacteria climb into old blood (pyocolpos).' },
  { id: 'fc-anomalies-8', topic: 'anomalies', front: 'When is 17-hydroxyprogesterone reliable in a newborn?', back: 'After 36 hours of age. Electrolytes usually turn abnormal from day 4.' },
  { id: 'fc-anomalies-9', topic: 'anomalies', front: 'Hydrocortisone in adrenal crisis by age', back: '25 mg infant and preschool, 50 mg school age, 100 mg adult; then a quarter of it every 6 hours.' },
  { id: 'fc-anomalies-10', topic: 'anomalies', front: 'Crinecerfont', back: 'CRF1 blocker for classic CAH from age 4, added to glucocorticoid so the steroid dose can fall. Approved December 2024.' },
];
const C2: CaseFile[] = [
  { id: 'case-anomalies-1', topic: 'anomalies', title: 'Cramps that keep climbing', setting: 'Emergency department. Lia, 12 years, first period 8 months ago.', src: ['ag-hwws21', 'ag-asrm21', 'ag-acog779', 'ag-hymenop'], takeaway: 'Regular periods do not exclude obstruction. Pain that rises month by month after menarche plus a missing kidney is OHVIRA until imaged.', steps: [
    { prompt: 'She has had three visits for cramps. What in the record changes your plan?', data: [{ label: 'Cycle', value: '30 days, 5 days of flow' }, { label: 'Pain', value: 'worse each month, right side', flag: 'high' }, { label: 'Prenatal scan', value: 'right kidney not seen', flag: 'low' }, { label: 'hCG', value: 'negative' }], choices: [
      { text: 'Regular flow, so nothing is blocked', feedback: 'One side drains. The other may not.' },
      { text: 'The missing right kidney', correct: true, feedback: 'Kidney and duct develop together. Look at the right side of the vagina.' },
      { text: 'Her age: primary dysmenorrhea is typical at once', feedback: 'It usually starts 6 to 12 months after menarche and does not climb steadily to one side.' } ] },
    { prompt: 'First imaging?', choices: [
      { text: 'Transabdominal pelvic and renal ultrasound', correct: true, feedback: 'Shows two uterine bodies, a 7 cm echo-filled mass beside the vagina, and one kidney.' },
      { text: 'CT of the abdomen and pelvis with IV and oral contrast', feedback: 'Radiation, and poor detail of the ducts.' },
      { text: 'Diagnostic laparoscopy tonight', feedback: 'The block is in the vagina. You would see blood in the pelvis and not the cause.' } ] },
    { prompt: 'She is afebrile and the pain is 7 of 10. The surgeon on call offers a needle to relieve it. Your answer?', data: [{ label: 'Temperature', value: '36.9 °C' }, { label: 'WBC', value: '8.4 ×10⁹/L' }], choices: [
      { text: 'Agree: quick relief, surgery later', feedback: 'It will refill and can become infected.' },
      { text: 'Agree, if antibiotics cover it and she is seen next week', feedback: 'Antibiotics do not make the drainage adequate.' },
      { text: 'Decline: treat pain, stop menses, get an MRI', correct: true, feedback: 'No fever, no emergency. One full operation with a map is the goal.' } ] },
    { prompt: 'MRI confirms a blocked right hemivagina with a thick wall. Which operation?', choices: [
      { text: 'Remove the right uterus and tube with the blocked side', feedback: 'It is healthy and can carry a pregnancy: in one series 37% of pregnancies were on that side.' },
      { text: 'Resect the wall of the right hemivagina', correct: true, feedback: 'Wide resection drains it and keeps it open.' },
      { text: 'Join the two uteri', feedback: 'No benefit in didelphys.' } ] },
    { prompt: 'She asks about babies one day. What is accurate?', choices: [
      { text: 'Pregnancy is possible, with more preterm birth and breech', correct: true, feedback: 'Fusion defects: preterm birth RR 2.97, malpresentation RR 3.87. Tell her future obstetric team, and the newborn team when birth is near.' },
      { text: 'Pregnancy is unlikely', feedback: 'Most conceive.' },
      { text: 'She needs a cesarean every time', feedback: 'Only for the usual reasons.' } ] },
  ] },
  { id: 'case-anomalies-2', topic: 'anomalies', title: 'The first two weeks', setting: 'Newborn nursery. Term baby, 3.3 kg, atypical genitalia, no palpable gonads.', src: ['ag-sfe15', 'ag-cah18', 'ag-crenessity'], takeaway: 'No palpable gonads means CAH until tested. The words you use on day 1 and the electrolytes you check from day 4 both last a lifetime.', steps: [
    { prompt: 'The parents ask: boy or girl?', choices: [
      { text: '"Most likely a boy, from what I see. We will confirm it with a blood test."', feedback: 'A guess that may be reversed harms trust.' },
      { text: '"Your baby is well. We need a few days of tests to answer that."', correct: true, feedback: 'True, calm and leaves the door open. Offer psychology support now.' },
      { text: '"It is too early to say what it is."', feedback: 'Say "your baby". Never "it".' } ] },
    { prompt: 'Which set of first tests?', choices: [
      { text: 'X and Y probe, pelvic ultrasound, 17-hydroxyprogesterone after 36 h, glucose, electrolytes', correct: true, feedback: 'The first tier. The rapid chromosome probe takes one working day.' },
      { text: 'Gene panel and genital MRI', feedback: 'Slow and not first line.' },
      { text: 'hCG stimulation on day 1', feedback: 'A second-line test for selected 46,XY infants.' } ] },
    { prompt: 'Results. What is the diagnosis?', data: [{ label: 'Probe', value: 'XX, no Y' }, { label: 'Ultrasound', value: 'uterus present' }, { label: '17-OHP', value: 'very high', flag: 'high' }], choices: [
      { text: 'Complete androgen insensitivity syndrome, 46,XY', feedback: 'That is 46,XY without a uterus and with typical female genitalia.' },
      { text: 'Müllerian agenesis', feedback: 'The uterus is there, and genitalia are typical in MRKH.' },
      { text: '46,XX congenital adrenal hyperplasia', correct: true, feedback: 'Adrenal androgens virilized the outside; ducts followed the usual female path.' } ] },
    { prompt: 'Day 6: poor feeding, weight down 11%.', data: [{ label: 'Sodium', value: '124 mEq/L', flag: 'low' }, { label: 'Potassium', value: '7.1 mEq/L', flag: 'high' }, { label: 'Glucose', value: '48 mg/dL', flag: 'low' }], choices: [
      { text: 'Fortify feeds, repeat tomorrow', feedback: 'She could die overnight.' },
      { text: 'Hydrocortisone 25 mg IV, saline, glucose', correct: true, feedback: 'Then a quarter of that dose every 6 hours until stable.' },
      { text: 'Calcium, insulin and a potassium binder only', feedback: 'Useful for ECG changes, but the missing hormone is the cause.' } ] },
    { prompt: 'Going home. Parents ask about surgery and new drugs.', choices: [
      { text: 'Surgery should be done before 6 months', feedback: 'Families should hear every option, delay and no surgery included.' },
      { text: 'Crinecerfont can replace hydrocortisone now', feedback: 'It is approved from age 4 and added to steroid, never instead of it.' },
      { text: 'Surgery can wait or be declined; learn sick-day doses first', correct: true, feedback: 'Injection training and a medical alert tag save more lives than any operation.' } ] },
  ] },
];

/* ─────────────────────────── 3. teen-gyn ─────────────────────────── */
const TEEN: Topic = {
  id: 'teen-gyn', name: 'Gynecology from newborn to teenager', short: 'Child and teen', pillar: 'young', hue: 285, icon: 'Stethoscope',
  oneLiner: 'Estrogen explains most of it: the newborn bleed, the sore skin of a five-year-old, and the heavy first periods of a teenager with a bleeding disorder.',
  bigIdeas: [
    'Skin without estrogen is thin and close to the anus. Most childhood vulvovaginitis is irritation, treated with habits and water.',
    'Bleeding before puberty always gets a source. Blood with foul discharge is a foreign body until you have looked.',
    'A normal examination never rules out abuse, and reasonable suspicion is enough to report.',
    'One in five teenagers with heavy periods has a bleeding disorder, one in three of those admitted. Test before you treat.',
    'Every adolescent visit has time alone, and she hears the limits of privacy before she talks.',
    'In ovaries under 20, keep the ovary: most masses are benign and torsion is untwisted, not removed.',
  ],
  tools: ['teen-bleed', 'prepub-sorter', 'peds-mass', 'teen-visit'],
  facts: [
    { title: 'Words to know', body: '- Vulvovaginitis: inflamed vulva and vagina.\n- Labial adhesion: the inner labia joined by thin tissue from friction.\n- Lichen sclerosus: chronic skin inflammation, white and thin.\n- PBAC: pictorial chart that scores a period from pads and clots.\n- LARC: long-acting reversible contraception, implant or IUD.\n- REDs: relative energy deficiency in sport, when intake does not cover training and body functions slow down.', src: ['ag-rch', 'ag-pbac', 'ag-aap25', 'ag-fha17'] },
    { title: 'The newborn girl', body: 'Maternal estrogen leaves a white discharge and sometimes breast tissue. When it falls, light vaginal bleeding can appear within the first 8 days and last 3 to 4. No tests. Newborn ovarian cysts come from the same hormones: 74% regress within 18 months. Ask a surgeon about those over 4 cm or with debris.', src: ['ag-rch', 'ag-glowm', 'ag-neocyst25'] },
    { title: 'Vulvovaginitis before puberty', body: '- First: front-to-back wiping, cotton underwear, no soap or bubble bath, warm soaks.\n- Swab the outer opening only when discharge is heavy or foul. No internal swab in clinic.\n- Night itch: pinworm. Mebendazole 100 mg, again in 2 weeks, whole household.\n- Yeast is rare in healthy girls out of diapers.', src: ['ag-rch'] },
    { title: 'Bleeding before puberty', body: '- Foreign body (often toilet paper), injury, urethral prolapse, lichen sclerosus, infection, early puberty, tumor, abuse.\n- Foul bloody discharge: saline washout or vaginoscopy.\n- Unexplained bleeding: vaginoscopy.\n- A grape-like mass: rhabdomyosarcoma, the commonest vaginal cancer of childhood. MRI and biopsy that week.', src: ['ag-glowm', 'ag-rch'] },
    { title: 'Adhesions, lichen, prolapse', body: '- Adhesion: leave it alone if she voids well; most open by 6 to 8 years. Short topical estrogen only for blocked urine. Never pull apart.\n- Lichen sclerosus: usually starts at 5 to 7. Clobetasol ointment up to twice daily, then taper to low-dose maintenance.\n- Urethral prolapse: swollen ring around the urethra. Sitz baths, topical estrogen, treat constipation and cough.', src: ['ag-rch', 'ag-glowm'] },
    { title: 'Injury', body: 'Straddle falls bruise the front and sides over bone. Use ice, check that she can pass urine, and re-examine for a growing hematoma. Examine under anesthesia when bleeding is heavy, the source is hidden or she cannot tolerate the look. Injury to the hymen or behind it, or a story that does not fit, needs a child-protection team.', src: ['ag-glowm', 'ag-aap13'] },
    { title: 'When to suspect abuse, and what to do', body: '- A child tells you; the story changes or does not fit; an STI. Gonorrhea, chlamydia, syphilis and trichomonas after the newborn period point to abuse. Warts and herpes raise the question.\n- Ask open questions, no leading ones, and write her words exactly.\n- A normal examination does not exclude it.\n- Report on reasonable suspicion: law in every state. Then check that home is safe tonight.\n- Confirm any positive test before treating. HIV prophylaxis must start within 72 hours.', src: ['ag-aap13', 'ag-cdcchild'] },
    { title: 'The first visit', body: 'Between 13 and 15, to talk. No internal exam without a symptom. See her with the parent, then alone, and state what stays private and what does not: danger, and abuse. Consent law differs by state. In Florida a minor can consent to STI care, and to contraception in listed situations; other care needs written parental consent.', src: ['ag-visit10', 'ag-fl384', 'ag-fl1014', 'ag-fl381'], varies: true },
    { title: 'Heavy bleeding: who has a bleeding disorder', body: 'Test if any one is true: 7 days or more with flooding or a change every 2 hours; past treatment for anemia; a family bleeding disorder; heavy bleeding after a tooth, surgery or birth. The screen catches 89%.\nSend CBC, ferritin, PT, aPTT, fibrinogen, VWF antigen and activity, factor VIII, and a pregnancy test. VWF under 0.30 IU/mL is VWD; under 0.50 counts when bleeding is abnormal.', src: ['ag-hmb20', 'ag-phx26', 'ag-vwd21'] },
    { title: 'Acute heavy bleeding: doses', body: '- Unstable or hemoglobin under 7: IV conjugated estrogen 25 mg every 4 to 6 hours, transfuse, then a pill.\n- Hemoglobin 7 to 10: 30 mcg pill three times daily for 3 days, twice for 2, then daily.\n- No estrogen allowed: medroxyprogesterone 10 to 20 mg every 6 to 12 hours, or norethindrone acetate 5 to 10 mg every 6 hours.\n- Tranexamic acid 1,300 mg three times daily for up to 5 days (650 mg under 40 kg).\n- Iron 60 to 120 mg elemental daily, or every other day.', src: ['ag-hmb20', 'ag-phx26', 'ag-cmn'], varies: true },
    { title: 'Painful periods', body: '- 50 to 90% of teenagers. No pelvic exam needed for a typical story.\n- Ibuprofen 800 mg, then 400 to 800 mg every 8 hours, or naproxen 500 mg, then 250 to 500 mg every 12 hours. Start 1 to 2 days before flow.\n- Add or switch to a hormonal method.\n- Pain beyond 3 months of treatment: look for endometriosis, found in up to 70% at laparoscopy, or an obstruction.', src: ['ag-dysm21', 'ag-cmaj21'] },
    { title: 'PCOS: slow to label', body: 'PCOS (renamed PMOS in 2026) in a teenager needs both irregular cycles and androgen signs. Irregular means over 45 days in years 1 to 3 after menarche, over 35 days after that, or any gap over 90 days after year 1. No ultrasound and no AMH for diagnosis. With one feature only, write "at increased risk", treat the symptom and look again. Taught in full under [[pcos]].', updated: 'Name changed 2026', src: ['ag-pcos23', 'ag-pmos26'] },
    { title: 'Contraception, STIs, vaccines', body: '- Offer the full range; implant and IUD are suitable at any age (AAP 2025).\n- Chlamydia and gonorrhea screen yearly while sexually active under 25. No cervical screening before 21.\n- HPV vaccine from 9: two doses if started before 15, three from 15 or if immunocompromised. The CDC one-dose schedule of January 2026 is stayed by a court since 16 March 2026, and AAP kept two.', updated: 'Updated 2026', src: ['ag-aap25', 'ag-uspstfct', 'ag-cdcvax', 'ag-stay26', 'ag-aapvax26'], varies: true },
    { title: 'Ovarian cysts, tumors and torsion', body: '- Simple or hemorrhagic cyst of 5 to 8 cm: ultrasound again in 6 to 8 weeks.\n- Worry: solid part, over 8 cm, raised marker.\n- Markers: AFP yolk sac; LDH dysgerminoma; hCG choriocarcinoma (and pregnancy); inhibin granulosa cell; testosterone Sertoli-Leydig.\n- Torsion: as many as 46% have no mass, and Doppler flow can be normal. Untwist and keep the ovary whatever its color.', src: ['ag-choa25', 'ag-cogmass23', 'ag-acog783'] },
    { title: 'Breast lumps', body: 'Up to 95% are fibroadenomas. Observe 2 to 4 months across cycles, then ultrasound if it stays; mammography has no place. Remove when over 5 cm, growing fast or distorting. Cancer was 0.02% of removed adolescent masses. In a young girl never biopsy the disc under the areola: it is the breast bud, and it does not grow back.', src: ['ag-breast12'] },
    { title: 'Stopping periods on purpose', body: 'Reasons: disability, pain, seizures around menses, heavy flow, sport, preference. Start after menarche, not before, and no pelvic exam is needed.\n- Amenorrhea at 1 year: continuous pill 88%, LNG IUD 50%. DMPA up to 71% by 2 years; implant 13 to 22%.\n- DMPA lowers bone density while used, mostly recovered later: weigh this in non-walking girls and athletes.\nAsk who wants it. The patient takes part in the choice as far as she can.', src: ['ag-suppress'] },
    { title: 'Missing periods in athletes and restrictive eating', body: 'Cycles beyond 45 days or 3 months without a period can mean the body is short of energy. Exclude pregnancy, thyroid, prolactin and ovarian causes. Treatment is restoring energy balance with nutrition and mental health support. The pill gives a withdrawal bleed that hides the problem and does not protect bone. If periods stay away after a fair trial, short-term estradiol by patch with a cyclic progestin is an option. Slow pulse, faintness or abnormal electrolytes: admit.', src: ['ag-fha17'] },
  ],
  traps: [
    'Treating a five-year-old for yeast again and again when the answer is soap, pinworm or a piece of paper.',
    'Pulling a labial adhesion apart in clinic.',
    'Waiting for proof before reporting suspected abuse.',
    'Drawing VWF after the first bag of blood or the first dose of estrogen, then calling the result normal.',
    'Removing a black, twisted ovary in a 12-year-old.',
    'Giving an underfuelled athlete the pill to "bring her period back".',
  ],
};
const Q3: Question[] = [
  { id: 'teen-gyn-1', topic: 'teen-gyn', stem: 'A 13-year-old has soaked a pad every hour since yesterday. Pulse 128, BP 86/50, hemoglobin 6.1 g/dL. Pregnancy test is negative. She has no contraindication to estrogen. After fluids and red cells are started and blood is drawn, which drug?', choices: ['Norethindrone acetate 5 mg daily', 'Conjugated estrogen 25 mg IV every 4 to 6 hours', 'Depot medroxyprogesterone 150 mg IM as a single dose', 'Ibuprofen 800 mg'], answer: 1, why: 'She is unstable with severe anemia, so IV conjugated estrogen is used until bleeding slows, followed by a pill. Norethindrone 5 mg daily is a dose for mild bleeding. Depot medroxyprogesterone cannot be titrated and is not first line. An NSAID adds bleeding risk before a platelet or VWF defect is excluded.', src: ['ag-hmb20', 'ag-phx26'] },
  { id: 'teen-gyn-2', topic: 'teen-gyn', stem: 'A 5-year-old has had foul, blood-stained discharge for 3 weeks. Two courses of antifungal cream did nothing. The vulva is mildly red. What is most useful now?', choices: ['A third antifungal course, by mouth this time', 'Topical estrogen for 4 weeks', 'LH and estradiol', 'Saline washout or vaginoscopy'], answer: 3, why: 'Foul discharge with blood is a vaginal foreign body until excluded, most often toilet paper. Washout or vaginoscopy finds and removes it. Yeast is rare before puberty. Hormone tests fit breast development, which she lacks, and estrogen cream treats prolapse or adhesion with blocked urine.', src: ['ag-glowm', 'ag-rch'] },
  { id: 'teen-gyn-3', topic: 'teen-gyn', stem: 'A 4-year-old’s vaginal NAAT is positive for gonorrhea. Her examination is normal and the family denies any concern. What must you do?', choices: ['Confirm the test, report to child protection, then treat', 'Treat and see her in 2 weeks', 'Repeat the test in 6 months', 'Reassure them: a normal examination makes abuse very unlikely'], answer: 0, why: 'Gonorrhea after the newborn period indicates sexual contact, and every state requires a report on reasonable suspicion. A positive result in a child is confirmed before treatment because it has legal weight. Most abused children have normal examinations, so that finding reassures no one.', src: ['ag-cdcchild', 'ag-aap13'] },
  { id: 'teen-gyn-4', topic: 'teen-gyn', stem: 'An 11-year-old has sudden right pelvic pain and vomiting. Ultrasound: right ovary 7 cm with a 4 cm cyst, Doppler flow present. At laparoscopy the ovary is blue-black and twisted twice. What should be done?', choices: ['Oophorectomy', 'Salpingo-oophorectomy with staging', 'Untwist it and leave it in place', 'Close and give heparin'], answer: 2, why: 'Detorsion with preservation is advised whatever the ovary looks like, since color does not predict recovery. Present Doppler flow did not exclude torsion and should not have delayed surgery. Removal is for the rare case where it cannot be avoided.', src: ['ag-acog783'] },
  { id: 'teen-gyn-5', topic: 'teen-gyn', stem: 'A 15-year-old has a 12 cm mostly solid ovarian mass. LDH is 6 times normal, AFP and hCG are normal. Which tumor, and what surgery?', choices: ['Yolk sac tumor; remove both ovaries', 'Dysgerminoma; remove that ovary and stage', 'Mature teratoma; cystectomy', 'Granulosa cell tumor; hysterectomy and chemotherapy'], answer: 1, why: 'LDH marks dysgerminoma. One-sided removal with staging keeps fertility and still allows cure. AFP would be raised in a yolk sac tumor, inhibin in a granulosa cell tumor, and a mature teratoma shows fat or calcium with normal markers.', src: ['ag-cogmass23', 'ag-choa25'] },
  { id: 'teen-gyn-6', topic: 'teen-gyn', stem: 'A 15-year-old who started menstruating 18 months ago has cycles of 38 to 44 days, mild acne and no hirsutism. Her mother asks for a PCOS scan. What do you say?', choices: ['Order an ultrasound to count follicles', 'Measure AMH; it replaces the scan', 'Her cycles are normal for this stage; no scan', 'Start metformin 2 g daily now', 'Diagnose PCOS on the cycles and acne together'], answer: 2, why: 'From 1 to 3 years after menarche, cycles are irregular only below 21 or above 45 days. Ultrasound and AMH are not used for diagnosis in adolescents because many normal girls would be labeled. Mild acne alone is not clinical hyperandrogenism.', src: ['ag-pcos23'] },
  { id: 'teen-gyn-7', topic: 'teen-gyn', stem: 'A 16-year-old runner has had no period for 5 months. She skips meals, feels cold, and her pregnancy test, TSH and prolactin are normal. FSH and estradiol are low. What is the first treatment?', choices: ['A combined pill to bring back periods and protect her bones while she trains', 'Depot medroxyprogesterone', 'Clomiphene for ovulation', 'Restoring energy intake with a nutrition and mental health team'], answer: 3, why: 'This is functional hypothalamic amenorrhea from low energy availability, and the guideline puts correction of the energy deficit first. The pill produces bleeding without recovery and does not protect bone. Depot medroxyprogesterone lowers bone density further.', src: ['ag-fha17'] },
];
const F3: Flashcard[] = [
  { id: 'fc-teen-gyn-1', topic: 'teen-gyn', front: 'Vaginal bleeding on day 5 of life', back: 'Maternal estrogen withdrawal. Lasts 3 to 4 days. No tests.' },
  { id: 'fc-teen-gyn-2', topic: 'teen-gyn', front: 'Foul bloody discharge before puberty', back: 'Foreign body until looked for: saline washout or vaginoscopy.' },
  { id: 'fc-teen-gyn-3', topic: 'teen-gyn', front: 'STIs that indicate abuse in a young child', back: 'Gonorrhea, chlamydia, syphilis, trichomonas and HIV not acquired at birth. Report; confirm before treating.' },
  { id: 'fc-teen-gyn-4', topic: 'teen-gyn', front: 'Bleeding-disorder screen in a teenager: four questions', back: '7 days or more with flooding; treated anemia; family bleeding disorder; bleeding after tooth, surgery or birth. One yes: test.' },
  { id: 'fc-teen-gyn-5', topic: 'teen-gyn', front: 'IV estrogen dose for acute bleeding', back: 'Conjugated estrogen 25 mg every 4 to 6 hours until bleeding slows, then a pill.' },
  { id: 'fc-teen-gyn-6', topic: 'teen-gyn', front: 'VWF level that makes VWD', back: 'Under 0.30 IU/mL regardless of bleeding, or under 0.50 with abnormal bleeding.' },
  { id: 'fc-teen-gyn-7', topic: 'teen-gyn', front: 'Tumor markers: AFP, LDH, hCG, inhibin', back: 'Yolk sac; dysgerminoma; choriocarcinoma or pregnancy; granulosa cell tumor.' },
  { id: 'fc-teen-gyn-8', topic: 'teen-gyn', front: 'Black twisted ovary at laparoscopy', back: 'Untwist and keep it. Color does not predict function.' },
  { id: 'fc-teen-gyn-9', topic: 'teen-gyn', front: 'HPV vaccine doses by age at start', back: 'Before 15: two (0, 6 to 12 months). From 15 or immunocompromised: three (0, 1 to 2, 6 months).' },
  { id: 'fc-teen-gyn-10', topic: 'teen-gyn', front: 'Lichen sclerosus in a girl', back: 'White thin itchy vulvar skin from about 5 to 7 years. Clobetasol ointment, then maintenance. Can look like abuse.' },
];
const C3: CaseFile[] = [
  { id: 'case-teen-gyn-1', topic: 'teen-gyn', title: 'Third period, third emergency visit', setting: 'Emergency department. Noor, 12 years 8 months, 46 kg.', src: ['ag-hmb20', 'ag-phx26', 'ag-cmn', 'ag-vwd21'], takeaway: 'Draw the clotting tests before estrogen and blood, taper hormones instead of stopping them, and send her home with iron and a plan for the next period.', steps: [
    { prompt: 'Bleeding for 11 days, a pad every 90 minutes. What do you need first?', data: [{ label: 'Pulse', value: '112/min', flag: 'high' }, { label: 'BP', value: '104/62 mmHg' }, { label: 'Hemoglobin', value: '7.6 g/dL', flag: 'low' }, { label: 'Dizzy on standing', value: 'yes', flag: 'high' }], choices: [
      { text: 'Pelvic exam with a speculum and a cervical swab under light sedation', feedback: 'Not needed at 12 without a specific reason.' },
      { text: 'Pregnancy test, type and screen, and the four screening questions', correct: true, feedback: 'Pregnancy is excluded in everyone. Her father bleeds after dental work.' },
      { text: 'Pelvic MRI', feedback: 'Early heavy bleeding is rarely structural.' } ] },
    { prompt: 'Which bloods, and when?', choices: [
      { text: 'VWF panel at follow-up in a month, once bleeding stops', feedback: 'She may be on estrogen by then, which can raise VWF.' },
      { text: 'PT and aPTT only', feedback: 'Both can be normal in VWD.' },
      { text: 'PT, aPTT, fibrinogen, ferritin, VWF panel now', correct: true, feedback: 'Before estrogen and transfusion. A normal VWF today is repeated when she is well.' } ] },
    { prompt: 'Does she need red cells?', choices: [
      { text: 'Yes: under 8 with symptoms', correct: true, feedback: 'Under 7, under 8 with symptoms, or unstable. Aim above 8 after transfusion.' },
      { text: 'No: transfuse only under 6', feedback: 'She is dizzy and still bleeding.' },
      { text: 'Yes, to reach 11', feedback: 'Iron does the rest. More units add risk.' } ] },
    { prompt: 'She keeps tablets down. Which regimen?', choices: [
      { text: 'One pill daily from tonight, keeping the usual placebo week', feedback: 'Too little now, and the placebo week restarts the bleed.' },
      { text: 'Pill three times daily for 3 days, twice for 2, then daily', correct: true, feedback: 'With ondansetron and no placebo week. IV estrogen is the step up if this fails.' },
      { text: 'Depot medroxyprogesterone tonight', feedback: 'Cannot be adjusted or stopped.' } ] },
    { prompt: 'VWF activity 0.27 IU/mL, antigen 0.29. Ferritin 4. What goes in the discharge plan?', data: [{ label: 'VWF activity', value: '0.27 IU/mL', flag: 'low' }, { label: 'Ferritin', value: '4 ng/mL', flag: 'low' }], choices: [
      { text: 'Avoid all hormones because of VWD', feedback: 'Hormones are the main treatment for periods in VWD.' },
      { text: 'Ibuprofen for cramps', feedback: 'NSAIDs impair platelets. Avoid them here.' },
      { text: 'Hematology, iron, continued pill or IUD, tranexamic acid plan', correct: true, feedback: 'Under 0.30 IU/mL is VWD. Give a written plan for the next period and test the family.' } ] },
  ] },
  { id: 'case-teen-gyn-2', topic: 'teen-gyn', title: 'A lump, a secret and a spike in AFP', setting: 'Clinic, then hospital. Jade, 15 years, belly swelling for 5 weeks.', src: ['ag-visit10', 'ag-choa25', 'ag-cogmass23', 'ag-minneci23', 'ag-fl384'], takeaway: 'Time alone and a pregnancy test come first. Markers and a joint plan before the knife save an ovary or cure a cancer.', steps: [
    { prompt: 'Her mother answers every question. What next?', choices: [
      { text: 'Go on; the mother knows the history best', feedback: 'You will miss what Jade cannot say in front of her.' },
      { text: 'Ask the mother to step out, and explain privacy and its limits first', correct: true, feedback: 'Said as routine for every patient her age. Jade then tells you she has a partner.' },
      { text: 'Ask about sex and partners with the mother present, so that nothing is hidden from her', feedback: 'This invites a false no.' } ] },
    { prompt: 'She wants an STI test but fears the bill going home. You practice in Florida.', choices: [
      { text: 'Allowed without parental consent, and it stays confidential, billing included', correct: true, feedback: 'Section 384.30. Know your own state’s rule.' },
      { text: 'Written consent from a parent is required before any test in a minor', feedback: 'That is the general rule for care of minors, but STI care is an exception.' },
      { text: 'Only from age 16', feedback: 'The statute names no such age.' } ] },
    { prompt: 'Pregnancy test negative. Ultrasound shows a mass. How worried are you?', data: [{ label: 'Size', value: '14 cm', flag: 'high' }, { label: 'Inside', value: 'mostly solid, no fat', flag: 'high' }, { label: 'Free fluid', value: 'moderate', flag: 'high' }], choices: [
      { text: 'Not very: repeat ultrasound in 6 to 8 weeks', feedback: 'That is for simple or hemorrhagic cysts of 5 to 8 cm.' },
      { text: 'Very: solid and over 8 cm', correct: true, feedback: 'Either feature alone is enough for the high-risk pathway.' },
      { text: 'Operate tonight without markers', feedback: 'No torsion pain. Markers take hours and change the surgery.' } ] },
    { prompt: 'Markers return.', data: [{ label: 'AFP', value: '4,800 ng/mL', flag: 'high' }, { label: 'LDH', value: 'slightly raised', flag: 'high' }, { label: 'hCG', value: 'negative' }, { label: 'Inhibin', value: 'normal' }], choices: [
      { text: 'Dysgerminoma', feedback: 'LDH dominates there and AFP is normal.' },
      { text: 'Juvenile granulosa cell tumor', feedback: 'Inhibin would be raised.' },
      { text: 'Yolk sac tumor', correct: true, feedback: 'AFP is its marker, and it will track the response to chemotherapy.' } ] },
    { prompt: 'Who operates, and how?', choices: [
      { text: 'Surgeon and gynecologist together: remove that ovary intact and stage', correct: true, feedback: 'The other ovary and uterus stay. Discuss fertility before chemotherapy.' },
      { text: 'Laparoscopic cystectomy to save the ovary, tumor drained in the pelvis', feedback: 'Ovary-sparing surgery fits benign masses. Opening this tumor spreads it.' },
      { text: 'Both ovaries and uterus out', feedback: 'Overtreatment: germ cell tumors respond to chemotherapy.' } ] },
  ] },
];
const NOT_CONFIRMED: string[] = [
  'ACOG Committee Opinions 651, 728, 779, 780, 783 and 785 were read as abstracts or open summaries (AAFP, Contemporary Pediatrics), not in full text.',
  'The 2026 Endocrine Society guideline on central precocious puberty was read on the society page; the journal article itself was not opened.',
  'The AAP reports on early puberty, sexual abuse evaluation and contraception (2025) were read in summary.',
  'LH cut-offs for the stimulation test depend on the assay. The 5 IU/L line is the traditional value; published alternatives run from 3.3 to 9.6 IU/L.',
  'Growth, bone age, hormone and trapped-blood curves in the tools are models shaped from published milestones, not patient data.',
  'The Minneci JAMA 2023 numbers were read in a summary from a study hospital.',
  'These points are standard teaching and were not checked at a primary source: night-time onset of GnRH pulses, McCune-Albright and Kallmann features, spine and hearing problems in müllerian agenesis, hernia as an early sign of androgen insensitivity, stress and estrogen raising von Willebrand factor, and the aortic lesions of Turner syndrome.',
  'ESHRE/ESGE classification is named only for contrast; its thresholds were not opened.',
  'Florida sections 1014.06 and 381.0051 were read in the 2022 edition; check for later amendments.',
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [PUBERTY, ANOM, TEEN],
  questions: [...Q1, ...Q2, ...Q3],
  flashcards: [...F1, ...F2, ...F3],
  cases: [...C1, ...C2, ...C3],
  notConfirmed: NOT_CONFIRMED,
};
