import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* Every number in this domain is checked in obgyn-work/verified-ea.md. Copyrighted bulletins are restated in our own words. */
const SOURCES: Source[] = [
  { id: 'ea-pb193', label: 'ACOG Practice Bulletin No. 193: Tubal ectopic pregnancy. Obstet Gynecol 2018', year: 2018, url: 'https://pubmed.ncbi.nlm.nih.gov/29470343/', note: 'copyrighted; numbers read in a hosted copy of the February 2018 printing (No. 191) and restated in our own words' },
  { id: 'ea-barnhart16', label: 'Barnhart KT and others. Differences in serum hCG rise in early pregnancy by race and value at presentation. Obstet Gynecol 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4993627/' },
  { id: 'ea-butts', label: 'Butts SF and others. Predicting the decline in human chorionic gonadotropin in a resolving pregnancy of unknown location. Obstet Gynecol 2013', year: 2013, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3752097' },
  { id: 'ea-barnhart04', label: 'Barnhart K and others. Decline of serum hCG and spontaneous complete abortion: defining the normal curve. Obstet Gynecol 2004', year: 2004, url: 'https://pubmed.ncbi.nlm.nih.gov/15516387/', note: 'abstract only' },
  { id: 'ea-connolly', label: 'Connolly A and others. Reevaluation of discriminatory and threshold levels for serum β-hCG in early pregnancy. Obstet Gynecol 2013', year: 2013, url: 'https://pubmed.ncbi.nlm.nih.gov/23262929/', note: 'abstract only' },
  { id: 'ea-doubilet', label: 'Doubilet PM and others. Diagnostic criteria for nonviable pregnancy early in the first trimester. N Engl J Med 2013', year: 2013, url: 'https://doi.org/10.1056/NEJMra1302417', note: 'criteria read as restated by the AAFP review and the 2024 lexicon' },
  { id: 'ea-lexicon', label: 'Rodgers SK and others. A lexicon for first-trimester US: Society of Radiologists in Ultrasound consensus. Radiology 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11366677/' },
  { id: 'ea-aafp19', label: 'First trimester bleeding: evaluation and management. Am Fam Physician 2019;99:166-74', year: 2019, url: 'https://www.aafp.org/pubs/afp/issues/2019/0201/p166.html' },
  { id: 'ea-aafp20', label: 'Ectopic pregnancy: diagnosis and management. Am Fam Physician 2020;101:599-606', year: 2020, url: 'https://www.aafp.org/pubs/afp/issues/2020/0515/p599.html' },
  { id: 'ea-nice126', label: 'NICE guideline NG126. Ectopic pregnancy and miscarriage: diagnosis and initial management (updated 2023)', year: 2023, url: 'https://www.nice.org.uk/guidance/ng126/chapter/Recommendations' },
  { id: 'ea-actnot', label: 'Barnhart KT and others. Active vs expectant management of persisting pregnancy of unknown location (ACT or NOT). JAMA 2021', year: 2021, url: 'https://doi.org/10.1001/jama.2021.10767' },
  { id: 'ea-crl', label: 'Robinson HP, Fleming JE. A critical evaluation of sonar crown-rump length measurements. Br J Obstet Gynaecol 1975', year: 1975, url: 'https://pubmed.ncbi.nlm.nih.gov/1182090/', note: 'formula read on a calculator page that quotes the paper' },
  { id: 'ea-msd', label: 'Radiogyan gestational age calculator: crown-rump length and mean sac diameter formulas', year: 2026, url: 'https://radiogyan.com/gestational-age-calculator/', note: 'secondary: source of the sac + 30 days rule of thumb' },
  { id: 'ea-acepnow', label: 'How to handle possible ectopic pregnancies in the emergency department (on the ACEP 2017 clinical policy). ACEP Now', year: 2017, url: 'https://www.acepnow.com/article/handle-possible-ectopic-pregnancies-emergency-department/', note: 'the policy itself needs a sign-in' },
  { id: 'ea-sites', label: 'Bouyer J and others. Sites of ectopic pregnancy: a 10 year population-based study of 1800 cases. Hum Reprod 2002', year: 2002, url: 'https://doi.org/10.1093/humrep/17.12.3224', note: 'abstract only' },
  { id: 'ea-risk', label: 'Bouyer J and others. Risk factors for ectopic pregnancy: a case-control, population-based study in France. Am J Epidemiol 2003', year: 2003, url: 'https://doi.org/10.1093/aje/kwf190', note: 'abstract only' },
  { id: 'ea-farren', label: 'Farren J, Al Wattar BH, Jurkovic D. The diagnosis and management of extrauterine and uterine ectopic pregnancy. Hum Reprod Update 2025', year: 2025, url: 'https://doi.org/10.1093/humupd/dmaf024' },
  { id: 'ea-lipscomb', label: 'Lipscomb GH and others. Predictors of success of methotrexate treatment in women with tubal ectopic pregnancies. N Engl J Med 1999', year: 1999, url: 'https://doi.org/10.1056/NEJM199912233412604', note: 'abstract only' },
  { id: 'ea-esep', label: 'Mol F and others. Salpingotomy versus salpingectomy in women with tubal pregnancy (ESEP). Lancet 2014', year: 2014, url: 'https://doi.org/10.1016/S0140-6736(14)60123-9', note: 'abstract only' },
  { id: 'ea-demeter', label: 'Fernandez H and others. Fertility after ectopic pregnancy: the DEMETER randomized trial. Hum Reprod 2013', year: 2013, url: 'https://doi.org/10.1093/humrep/det037', note: 'abstract only' },
  { id: 'ea-gem3', label: 'Horne AW and others. Gefitinib and methotrexate to treat tubal ectopic pregnancy (GEM3). Lancet 2023', year: 2023, url: 'https://doi.org/10.1016/S0140-6736(22)02478-3', note: 'abstract only' },
  { id: 'ea-smfm63', label: 'SMFM Consult Series #63: Cesarean scar ectopic pregnancy. Am J Obstet Gynecol 2022', year: 2022, url: 'https://doi.org/10.1016/j.ajog.2022.06.024' },
  { id: 'ea-interst', label: 'Durand YG and others. Diagnostic dilemma between angular and interstitial ectopic pregnancy: 3D ultrasound features. J Ultrasound 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9705613' },
  { id: 'ea-prefair', label: 'Schreiber CA and others. Mifepristone pretreatment for the medical management of early pregnancy loss. N Engl J Med 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6437668/' },
  { id: 'ea-mifemiso', label: 'Chu JJ and others. Mifepristone and misoprostol versus misoprostol alone for missed miscarriage (MifeMiso). Lancet 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7493715/' },
  { id: 'ea-mist', label: 'Trinder J and others. Management of miscarriage: expectant, medical, or surgical? (MIST). BMJ 2006', year: 2006, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC1471967' },
  { id: 'ea-zhang', label: 'Zhang J and others. Misoprostol against surgical management for early pregnancy failure. N Engl J Med 2005', year: 2005, url: 'https://doi.org/10.1056/NEJMoa044064', note: 'abstract only' },
  { id: 'ea-prism', label: 'Coomarasamy A and others. Progesterone in women with bleeding in early pregnancy (PRISM). N Engl J Med 2019', year: 2019, url: 'https://doi.org/10.1056/NEJMoa1813730', note: 'abstract only' },
  { id: 'ea-quenby', label: 'Quenby S and others. Miscarriage matters: the epidemiological, physical, psychological and economic costs. Lancet 2021', year: 2021, url: 'https://doi.org/10.1016/S0140-6736(21)00682-6', note: 'abstract only' },
  { id: 'ea-magnus', label: 'Magnus MC and others. Role of maternal age and pregnancy history in risk of miscarriage. BMJ 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6425455/' },
  { id: 'ea-rhacog', label: 'ACOG Clinical Practice Update: Rh D immune globulin after abortion or pregnancy loss at less than 12 weeks. Obstet Gynecol 2024', year: 2024, url: 'https://doi.org/10.1097/AOG.0000000000005733', note: 'abstract; content read through the ASRM 2026 statement that adopts it' },
  { id: 'ea-rhasrm', label: 'ASRM position statement on Rho(D) immune globulin administration in the first trimester', year: 2026, url: 'https://www.asrm.org/practice-guidance/practice-committee-documents/position-statement-on-rhod-immune-globulin-administration-in-the-first-trimester-2026/' },
  { id: 'ea-asrm26', label: 'ASRM. Recurrent pregnancy loss: a committee opinion', year: 2026, url: 'https://www.asrm.org/practice-guidance/practice-committee-documents/recurrent-pregnancy-loss-a-committee-opinion-2026/' },
  { id: 'ea-eshre', label: 'ESHRE guideline: recurrent pregnancy loss: an update in 2022. Hum Reprod Open 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9982362' },
  { id: 'ea-rcog17', label: 'Regan L and others. Recurrent miscarriage. RCOG Green-top Guideline No. 17. BJOG 2023', year: 2023, url: 'https://doi.org/10.1111/1471-0528.17515', note: 'abstract, which lists the recommendations' },
  { id: 'ea-promise', label: 'Coomarasamy A and others. Progesterone in women with recurrent miscarriages (PROMISE). N Engl J Med 2015', year: 2015, url: 'https://doi.org/10.1056/NEJMoa1504927', note: 'abstract only' },
  { id: 'ea-alife2', label: 'Quenby S and others. Heparin for recurrent miscarriage and inherited thrombophilia (ALIFE2). Lancet 2023', year: 2023, url: 'https://doi.org/10.1016/S0140-6736(23)00693-1', note: 'abstract only' },
  { id: 'ea-tablet', label: 'Dhillon-Smith RK and others. Levothyroxine in women with thyroid peroxidase antibodies before conception (TABLET). N Engl J Med 2019', year: 2019, url: 'https://doi.org/10.1056/NEJMoa1812537', note: 'abstract only' },
  { id: 'ea-aps23', label: 'Barbhaiya M and others. 2023 ACR/EULAR antiphospholipid syndrome classification criteria', year: 2023, url: 'https://doi.org/10.1002/art.42624' },
  { id: 'ea-label', label: 'FDA label: Mifeprex (mifepristone) tablets 200 mg, revised 2023', year: 2023, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2023/020687s025lbl.pdf' },
  { id: 'ea-rems', label: 'UCLA Center on Reproductive Health, Law, and Policy: mifepristone litigation and federal action tracker, August 2026', year: 2026, url: 'https://law.ucla.edu/sites/default/files/PDFs/Center_on_Reproductive_Health/Updated%20Mifepristone%20Tracker%20%2833%29.pdf', note: 'secondary; status to August 2026' },
  { id: 'ea-who', label: 'WHO Abortion care guideline, second edition', year: 2025, url: 'https://www.who.int/publications/i/item/9789240104204', note: 'recommendations read in the 2022 summary; the second edition changed only the remarks to recommendation 22' },
  { id: 'ea-upadhyay15', label: 'Upadhyay UD and others. Incidence of emergency department visits and complications after abortion. Obstet Gynecol 2015', year: 2015, url: 'https://pubmed.ncbi.nlm.nih.gov/25560122/', note: 'abstract only' },
  { id: 'ea-telehealth', label: 'Upadhyay UD and others. Effectiveness and safety of telehealth medication abortion in the USA. Nat Med 2024', year: 2024, url: 'https://doi.org/10.1038/s41591-024-02834-w' },
  { id: 'ea-aiken', label: 'Aiken ARA and others. No-test medical abortion provided via telemedicine: a national cohort study. BJOG 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8360126' },
  { id: 'ea-bryant', label: 'Bryant AG and others. Second-trimester abortion for fetal anomalies or fetal death: labor induction compared with dilation and evacuation. Obstet Gynecol 2011', year: 2011, url: 'https://doi.org/10.1097/AOG.0b013e31820c3d26', note: 'abstract only' },
  { id: 'ea-zane', label: 'Zane S and others. Abortion-related mortality in the United States: 1998-2010. Obstet Gynecol 2015', year: 2015, url: 'https://pubmed.ncbi.nlm.nih.gov/26241413/', note: 'abstract only' },
  { id: 'ea-nasem', label: 'National Academies. The safety and quality of abortion care in the United States', year: 2018, url: 'https://www.nationalacademies.org/news/the-quality-of-abortion-care-depends-on-where-a-woman-lives-says-one-of-most-comprehensive-reviews-of-research-on-safety-and-quality-of-abortion-care-in-the-us', note: 'conclusions read in the Academies’ own summary' },
  { id: 'ea-aafp21', label: 'Mifepristone and misoprostol for early pregnancy loss and medication abortion. Am Fam Physician 2021;103:473-80', year: 2021, url: 'https://www.aafp.org/afp/2021/0415/p473' },
  { id: 'ea-turnaway', label: 'Biggs MA and others. Women’s mental health and well-being 5 years after receiving or being denied an abortion. JAMA Psychiatry 2017', year: 2017, url: 'https://doi.org/10.1001/jamapsychiatry.2016.3478', note: 'abstract only' },
  { id: 'ea-florida', label: 'Florida Statutes 390.0111: Termination of pregnancies', year: 2025, url: 'https://flsenate.gov/Laws/Statutes/2025/0390.0111' },
  { id: 'ea-figo25', label: 'FIGO. Diagnosis and management of gestational trophoblastic disease: 2025 update. Int J Gynaecol Obstet 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12411817' },
  { id: 'ea-jco25', label: 'Lok C and others. Practical guidelines for the treatment of gestational trophoblastic disease (EOTTD, ESGO, GCIG, ISSTD). J Clin Oncol 2025', year: 2025, url: 'https://doi.org/10.1200/JCO-24-02326' },
  { id: 'ea-albright', label: 'Albright BB and others. Trophoblastic neoplasia after hCG normalization following molar pregnancy: meta-analysis. Obstet Gynecol 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10122913/' },
  { id: 'ea-joyce', label: 'Joyce CM and others. Advances in the diagnosis and early management of gestational trophoblastic disease. BMJ Med 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9978730' },
];

const topics: Topic[] = [];
const questions: Question[] = [];
const flashcards: Flashcard[] = [];
const cases: CaseFile[] = [];
const cards = (topic: string, list: [string, string][]) => list.forEach(([front, back], i) => flashcards.push({ id: `fc-${topic}-${i + 1}`, topic, front, back }));

/* ─────────────────────────── topic 1: hCG and pregnancy of unknown location ─────────────────────────── */
topics.push({
  id: 'pul', name: 'hCG and pregnancy of unknown location', short: 'hCG and PUL', pillar: 'early', hue: 350, icon: 'Activity',
  oneLiner: 'Two hCG values and one scan: what they prove, what they only suggest, and when to look again.',
  bigIdeas: [
    'hCG tells you whether a pregnancy is growing. It never tells you where it is.',
    'The slowest acceptable rise depends on the starting level: 49%, 40% or 33% in 48 hours, not "doubling" and not one figure for everyone.',
    'An empty uterus above 1,500 to 2,000 mIU/mL is not yet a diagnosis. If you use a cut-off, set it as high as 3,500.',
    'Loss is diagnosed by hard ultrasound limits set wide on purpose, so that a wanted pregnancy is never ended by a millimeter of measurement error.',
    'Pregnancy of unknown location is a temporary label. It ends only when the location is seen or hCG is back to nonpregnant.',
  ],
  tools: ['hcg-lab', 'early-us', 'pul-sorter'],
  facts: [
    { title: 'Definitions: where is the pregnancy?', body: '- Definite intrauterine pregnancy (IUP): a yolk sac or embryo seen in the normal place inside the uterus.\n- Probable IUP: a sac in the normal place, still empty. This is not a pregnancy of unknown location.\n- Ectopic pregnancy: implanted anywhere abnormal, inside the uterus (cesarean scar, cervix, interstitial tube) or outside it.\n- Pregnancy of unknown location (PUL): positive hCG and a transvaginal scan that shows neither a definite nor a probable IUP or ectopic.', src: ['ea-lexicon'], updated: 'Updated 2024' },
    { title: 'Definitions: the measurements', body: '- Mean sac diameter (MSD): the average of the three inner diameters of the gestational sac.\n- Crown-rump length (CRL): the longest straight length of the embryo.\n- Embryo through 10+6 weeks, fetus from 11+0.\n- Threshold level: the lowest hCG at which a structure can be seen.\n- Discriminatory level: the hCG above which it should be seen in nearly every ongoing pregnancy.', src: ['ea-lexicon', 'ea-connolly'] },
    { title: 'hCG over the first ten weeks', body: 'Trophoblast makes hCG, which keeps the corpus luteum producing progesterone. It becomes measurable about 8 days after ovulation, climbs steeply, and levels off near 100,000 mIU/mL at about 10 weeks (1 mIU/mL = 1 IU/L). The rise slows as the level climbs, so a "slow" rise at 5,000 can be normal when the same rise at 500 is not.', src: ['ea-aafp20', 'ea-barnhart16'] },
    { title: 'Minimum rise in 48 hours', body: 'The slowest 1% of pregnancies that proved to be ongoing rose by:\n- 49% when the first value was under 1,500 mIU/mL\n- 40% from 1,500 to 3,000\n- 33% above 3,000\nA slower rise makes loss or ectopic likely. A faster rise does not exclude ectopic. The older single figure of 53% would mislabel some wanted pregnancies.', src: ['ea-barnhart16', 'ea-pb193'], varies: true },
    { title: 'How fast hCG should fall', body: 'In pregnancies of unknown location that resolved alone, the slowest 5% still fell by 35% in 2 days from 250 mIU/mL, 42% from 1,000 and 50% from 5,000. At 7 days the matching figures were 66%, 79% and 87%. An older curve put the slowest acceptable fall at 21% in 2 days. A slower fall means tissue is still active: think of ectopic or retained tissue.', src: ['ea-butts', 'ea-barnhart04'] },
    { title: 'What appears when on transvaginal ultrasound', body: 'Counted from the last period in a 28-day cycle:\n- Gestational sac: 4 to 5 weeks\n- Yolk sac: about 5.5 weeks\n- Embryo: about 6 weeks\n- Cardiac activity: about 6.5 weeks\nCRL gives the best date once an embryo is visible. Sac diameter in mm plus 30 gives rough days before that and is not used to set a due date.', src: ['ea-aafp19', 'ea-msd'] },
    { title: 'The discriminatory level is higher than taught', body: 'In 366 ongoing pregnancies, the hCG at which a sac was seen 99% of the time was 3,510 mIU/mL; for a yolk sac it was 17,716 and for an embryo 47,685. The first sac could be seen from 390. ACOG advises a cut-off as high as 3,500 if one is used at all.', src: ['ea-connolly', 'ea-pb193'], updated: 'Newer than the 1,500 to 2,000 rule' },
    { title: 'Scan at any hCG when there are symptoms', body: 'A level below the cut-off is no reason to skip the scan. Ectopic pregnancies are found, and rupture, at low levels. In emergency patients with first-trimester pain or bleeding, up to 18% have an ectopic pregnancy.', src: ['ea-acepnow', 'ea-pb193'] },
    { title: 'Loss: diagnostic findings', body: 'Any one is enough on transvaginal scan:\n- CRL 7 mm or more with no cardiac activity\n- MSD 25 mm or more with no embryo\n- No embryo with cardiac activity 14 days or more after a sac without a yolk sac\n- No embryo with cardiac activity 11 days or more after a sac with a yolk sac', src: ['ea-doubilet', 'ea-aafp19', 'ea-lexicon'] },
    { title: 'Loss: findings that are only concerning', body: 'Rescan in 7 to 10 days:\n- CRL under 7 mm with no cardiac activity\n- MSD 16 to 24 mm with no embryo\n- No embryo 6 weeks or more after the last period\n- Yolk sac over 7 mm, or an empty amnion\n- Sac less than 5 mm larger than the embryo\n- Cardiac activity at 85 beats per minute or slower\nIn the UK a second opinion or a repeat after at least 7 days is advised even at the diagnostic limits.', src: ['ea-aafp19', 'ea-nice126'], varies: true },
    { title: 'Progesterone', body: 'A level under 6 ng/mL (19 nmol/L) in a pregnancy of uncertain outcome excludes an ongoing pregnancy with a negative predictive value of 99%. It cannot tell a failing IUP from an ectopic. UK units use 10 nmol/L or less to pick out women at very low risk of needing treatment.', src: ['ea-aafp19', 'ea-farren'], varies: true },
    { title: 'Following a pregnancy of unknown location', body: 'Repeat hCG after 48 hours, then every 2 to 7 days by the trend. NICE sorts by the 48-hour change:\n- Rise over 63%: IUP likely; scan in 7 to 14 days, sooner if hCG reaches 1,500\n- Fall over 50%: loss likely; urine test 14 days later\n- Anything between: clinical review within 24 hours', src: ['ea-pb193', 'ea-nice126'], varies: true },
    { title: 'When hCG shows it cannot survive but the place is unknown', body: 'Uterine aspiration can settle it: chorionic villi, or an hCG fall of more than 15% at 12 to 24 hours, points to a failed IUP; a plateau or rise points to ectopic. In ACT or NOT (255 women with a persisting PUL), active treatment resolved more pregnancies without a change of plan than waiting: 51.5% against 36.0% (rate ratio 1.43, 95% CI 1.04 to 1.96).', src: ['ea-pb193', 'ea-actnot'] },
  ],
  traps: [
    'Giving methotrexate because hCG is 2,500 and the uterus looks empty. That level is under the 99% limit for seeing a sac, and the pregnancy may be wanted and normal.',
    'Calling a completed loss when no intrauterine pregnancy was ever seen. The correct label is pregnancy of unknown location.',
    'Reading a normal rise as proof that the pregnancy is in the uterus.',
    'Diagnosing loss from an embryo of 5 mm without cardiac activity on one scan.',
    'Stopping hCG tests because the value is falling. An ectopic can rupture while hCG falls.',
  ],
});
questions.push(
  { id: 'pul-1', topic: 'pul', stem: 'A 29-year-old with a wanted pregnancy has spotting at an uncertain date. She is stable. hCG is 2,600 mIU/mL. Transvaginal scan shows no sac, no adnexal mass and no free fluid. What is the best next step?', choices: ['Methotrexate 50 mg/m² today', 'Diagnostic laparoscopy today', 'Uterine aspiration to look for villi', 'Repeat hCG in 48 hours and rescan', 'Reassure and book prenatal care'], answer: 3, why: 'This is a pregnancy of unknown location. The hCG at which a sac is seen 99% of the time is about 3,500, so a normal pregnancy is still possible and nothing should harm it. Methotrexate or aspiration would end a wanted pregnancy on incomplete evidence, laparoscopy has no target, and reassurance ignores a possible ectopic.', src: ['ea-connolly', 'ea-pb193'] },
  { id: 'pul-2', topic: 'pul', stem: 'hCG is 4,200 mIU/mL, then 5,900 exactly 48 hours later (a 40% rise). How should you read it?', choices: ['Too slow: it should have doubled in 48 hours', 'Within the range of an ongoing pregnancy', 'Too slow: the minimum is 53%', 'Proof of an intrauterine pregnancy'], answer: 1, why: 'Above 3,000 the slowest acceptable 48-hour rise is 33%, so 40% fits an ongoing pregnancy. Doubling and the 53% figure do not account for the starting level. The trend still says nothing about location, so it cannot prove the pregnancy is in the uterus.', src: ['ea-barnhart16'] },
  { id: 'pul-3', topic: 'pul', stem: 'A transvaginal scan shows an intrauterine sac with a yolk sac and a 5 mm embryo without cardiac activity. The patient hopes to continue. What do you tell her?', choices: ['The pregnancy has ended; choose a treatment', 'The pregnancy is normal for 6 weeks', 'The scan is concerning; repeat it in 7 to 10 days', 'A single hCG today will show whether it has ended or not'], answer: 2, why: 'Under 7 mm, absent cardiac activity is concerning, not diagnostic, so a repeat scan decides. Treating now risks ending an ongoing pregnancy. Calling it normal is also wrong, and a single hCG cannot replace the scan once an embryo is visible.', src: ['ea-aafp19', 'ea-lexicon'] },
  { id: 'pul-4', topic: 'pul', stem: 'Which transvaginal finding is diagnostic of early pregnancy loss by itself?', choices: ['Mean sac diameter 26 mm with no embryo', 'Yolk sac of 8 mm', 'Mean sac diameter 20 mm with no embryo', 'No embryo 6 weeks after the last period', 'Embryonic cardiac activity at 80 per minute'], answer: 0, why: 'An empty sac of 25 mm or more meets a diagnostic criterion. A large yolk sac, a 16 to 24 mm empty sac, a missing embryo at 6 weeks and slow cardiac activity are all only concerning and need a rescan.', src: ['ea-doubilet', 'ea-aafp19'] },
  { id: 'pul-5', topic: 'pul', stem: 'A woman bled heavily at home. No earlier scan exists. Today the uterus is empty and hCG is 900 mIU/mL. What is the correct label?', choices: ['Complete early pregnancy loss', 'Pregnancy of unknown location', 'Probable intrauterine pregnancy', 'Anembryonic pregnancy'], answer: 1, why: 'Without an earlier scan showing an intrauterine pregnancy, an empty uterus with a positive hCG is a pregnancy of unknown location and may be an ectopic. Complete loss requires a documented IUP that has passed. Probable IUP and anembryonic pregnancy both need a sac in the uterus.', src: ['ea-lexicon'] },
  { id: 'pul-6', topic: 'pul', stem: 'A stable woman with a pregnancy of unknown location has hCG 1,000, then 820 at 48 hours (an 18% fall). What does this mean?', choices: ['A resolving loss that needs no more tests', 'An ongoing pregnancy with a dip', 'A laboratory error; ignore the second value', 'Too slow a fall: ectopic is not excluded'], answer: 3, why: 'From 1,000, even the slowest 5% of resolving pregnancies fell 42% in 2 days, and the older curve allowed no less than 21%. An 18% fall means active trophoblast, so ectopic or retained tissue must be pursued. A falling hCG excludes an ongoing pregnancy in practice but never excludes ectopic.', src: ['ea-butts', 'ea-barnhart04'] },
  { id: 'pul-7', topic: 'pul', stem: 'hCG has plateaued at 1,400 for a week, no pregnancy is seen, and aspiration returns no villi. hCG the next day is 1,450. What is the most likely diagnosis?', choices: ['Ectopic pregnancy', 'Completed intrauterine loss', 'Early normal pregnancy', 'Partial mole'], answer: 0, why: 'After aspiration of a failed intrauterine pregnancy hCG drops by more than 15% within 12 to 24 hours. A flat or rising level with no villi means the trophoblast was not in the cavity, which is an ectopic until proved otherwise. A normal pregnancy was already excluded by the plateau.', src: ['ea-pb193'] },
);
cards('pul', [
  ['Pregnancy of unknown location', 'Positive hCG with no definite or probable intrauterine or ectopic pregnancy on transvaginal scan. A temporary label.'],
  ['Definite intrauterine pregnancy', 'A yolk sac or embryo seen in the normal place in the uterus.'],
  ['Minimum 48-hour hCG rise in an ongoing pregnancy', '49% if the first value is under 1,500, 40% from 1,500 to 3,000, 33% above 3,000 mIU/mL.'],
  ['hCG at which a sac is seen 99% of the time', 'About 3,500 mIU/mL (3,510).'],
  ['Four diagnostic findings of early loss', 'CRL 7 mm or more without cardiac activity; MSD 25 mm or more without embryo; no cardiac activity 14 days after an empty sac or 11 days after a sac with yolk sac.'],
  ['MSD 16 to 24 mm, no embryo', 'Concerning, not diagnostic. Rescan in 7 to 10 days.'],
  ['Order of appearance on scan', 'Sac 4 to 5 weeks, yolk sac 5.5, embryo 6, cardiac activity 6.5.'],
  ['Progesterone under 6 ng/mL', 'Excludes an ongoing pregnancy (NPV 99%). Does not locate it.'],
  ['Slowest 48-hour fall of a resolving pregnancy from hCG 1,000', '42%. Slower: suspect ectopic or retained tissue.'],
]);
cases.push(
  { id: 'case-pul-1', topic: 'pul', title: 'Spotting and an empty uterus', setting: 'Emergency department, evening', steps: [
    { prompt: 'A 27-year-old with a positive home test and light spotting. The pregnancy is wanted.', data: [{ label: 'BP', value: '118/72 mmHg' }, { label: 'Pulse', value: '78/min' }, { label: 'hCG', value: '1,150 mIU/mL' }, { label: 'Pain', value: 'mild, central' }], choices: [
      { text: 'Skip the scan: hCG is too low to see anything', feedback: 'The scan is done for symptoms, not for a level. An ectopic can be visible, or bleeding, at any hCG.' },
      { text: 'Transvaginal scan now', correct: true, feedback: 'Right. A sac can be seen from about 390 mIU/mL, and an adnexal mass or free fluid changes everything.' },
      { text: 'Laparoscopy now, before the bleeding gets worse', feedback: 'She is stable and nothing has been located.' },
    ] },
    { prompt: 'The scan: thin fluid stripe in the cavity, no sac, both ovaries normal, no adnexal mass, no free fluid. What do you write?', choices: [
      { text: 'Pseudosac, therefore ectopic', feedback: 'The 2024 lexicon drops "pseudosac". Fluid in the cavity is neither proof of ectopic nor of IUP.' },
      { text: 'Complete miscarriage', feedback: 'No intrauterine pregnancy has ever been documented.' },
      { text: 'Pregnancy of unknown location', correct: true, feedback: 'Right. Positive hCG, and no definite or probable pregnancy in any location.' },
    ] },
    { prompt: 'She goes home with return precautions. At 48 hours:', data: [{ label: 'First hCG', value: '1,150 mIU/mL' }, { label: '48 h hCG', value: '1,750 mIU/mL (+52%)' }, { label: 'Pain', value: 'none' }], choices: [
      { text: 'Abnormal: it did not double in 48 hours', feedback: 'Doubling is not the test. From under 1,500 the minimum is 49%.' },
      { text: 'Acceptable rise; location still unknown', correct: true, feedback: 'Right. 52% is above the 49% floor. Ectopic pregnancies can rise this way too, so she needs a scan.' },
      { text: 'Intrauterine pregnancy confirmed', feedback: 'hCG never locates a pregnancy.' },
    ] },
    { prompt: 'When is the most useful next scan?', choices: [
      { text: 'In about a week', correct: true, feedback: 'Right. By then hCG should be past 3,500 and a sac visible if it is in the uterus. Any pain or fainting brings her back at once.' },
      { text: 'At the 12-week visit', feedback: 'A pregnancy of unknown location cannot wait five weeks.' },
      { text: 'Tomorrow, then daily until seen', feedback: 'hCG and the sac change too slowly for daily scans to help a stable patient.' },
    ] },
    { prompt: 'One week later: a sac in the upper cavity, mean diameter 9 mm, with a yolk sac.', choices: [
      { text: 'Probable IUP; keep testing hCG', feedback: 'The yolk sac upgrades it to definite.' },
      { text: 'Still unknown until cardiac activity is seen', feedback: 'Location is settled by the yolk sac. Cardiac activity answers a different question.' },
      { text: 'Definite IUP; stop hCG testing', correct: true, feedback: 'Right. Location is settled; the next question is progress, and ultrasound answers it.' },
    ] },
  ], takeaway: 'Scan at any level, name the uncertainty honestly, judge the rise by its starting level, and let the yolk sac end the search.', src: ['ea-lexicon', 'ea-barnhart16', 'ea-connolly'] },
  { id: 'case-pul-2', topic: 'pul', title: 'Is it over?', setting: 'Early pregnancy clinic', steps: [
    { prompt: 'A 35-year-old, 7+2 weeks by dates, has brown discharge. The scan shows an intrauterine sac.', data: [{ label: 'Mean sac diameter', value: '18 mm' }, { label: 'Yolk sac', value: 'present, 4 mm' }, { label: 'Embryo', value: 'not seen', flag: 'low' }], choices: [
      { text: 'Diagnose loss today', feedback: 'An empty sac must reach 25 mm, or time must pass, before loss is diagnosed.' },
      { text: 'Concerning: rescan in 7 to 10 days', correct: true, feedback: 'Right. 16 to 24 mm without an embryo is in the concerning band.' },
      { text: 'Date it as 6 weeks and book routine care', feedback: 'She may have ovulated late, but the finding still needs a planned repeat.' },
    ] },
    { prompt: 'She asks whether a blood test would answer it sooner.', choices: [
      { text: 'Yes: one hCG will tell us', feedback: 'A single value overlaps widely between ongoing and failing pregnancies.' },
      { text: 'Yes: two hCGs 48 hours apart replace the scan', feedback: 'Once a sac with a yolk sac is visible, ultrasound is the better test.' },
      { text: 'No: the repeat scan is the test that decides', correct: true, feedback: 'Right. The criteria are built on ultrasound and time.' },
    ] },
    { prompt: 'Nine days later: MSD 22 mm, yolk sac 7 mm, no embryo, no cardiac activity.', choices: [
      { text: 'Still concerning; the limit is 11 days', correct: true, feedback: 'Right. After a sac with a yolk sac, the diagnostic interval is 11 days. Two more days settle it.' },
      { text: 'Diagnostic: 9 days without change is enough', feedback: '7 to 10 days is the concerning band; 11 days or more is diagnostic.' },
      { text: 'Reassuring: the sac grew 4 mm', feedback: 'Growth without an embryo is not reassuring.' },
    ] },
    { prompt: 'She returns on day 12. No embryo, no cardiac activity.', choices: [
      { text: 'Wait until the sac is 25 mm', feedback: 'Only one criterion is needed, and the time criterion is met.' },
      { text: 'Early pregnancy loss is diagnosed; discuss options', correct: true, feedback: 'Right. Offer waiting, tablets or aspiration, and give her time.' },
      { text: 'Call it a pregnancy of unknown location again', feedback: 'The pregnancy has been in the uterus from the first scan.' },
    ] },
  ], takeaway: 'Size or time can make the diagnosis. Until one limit is crossed, "concerning" is the honest word.', src: ['ea-doubilet', 'ea-aafp19', 'ea-lexicon'] },
);

/* ─────────────────────────── topic 2: ectopic pregnancy ─────────────────────────── */
topics.push({
  id: 'ectopic', name: 'Ectopic pregnancy', short: 'Ectopic', pillar: 'early', hue: 0, icon: 'Zap',
  oneLiner: 'Find it before it ruptures, then match the treatment to the patient, the hCG and the site.',
  bigIdeas: [
    'About 2% of pregnancies are ectopic, and half of these patients have no risk factor. Suspicion comes from pregnancy plus pain or bleeding, not from the history.',
    'Instability ends the discussion: resuscitate and operate. hCG does not matter.',
    'Before methotrexate, answer three questions: is the pregnancy certainly not a wanted intrauterine one, is she safe to receive it, and will she come back on days 4 and 7?',
    'The day 4 level is the baseline. It often rises above day 1. The test is a fall of at least 15% from day 4 to day 7.',
    'With a healthy opposite tube, removing the tube costs little fertility and leaves almost no trophoblast behind.',
    'Site changes everything: interstitial, cervical and cesarean scar ectopics bleed more and need their own plan.',
  ],
  tools: ['ectopic-map', 'ectopic-triage', 'mtx-planner'],
  facts: [
    { title: 'Definitions', body: '- Ectopic pregnancy: implantation anywhere outside the normal uterine cavity site.\n- Heterotopic pregnancy: an intrauterine and an ectopic pregnancy together.\n- Salpingectomy: removal of the tube. Salpingostomy (salpingotomy): opening the tube, removing the pregnancy and leaving the tube.\n- Persistent trophoblast: living tissue left after tube-sparing surgery, shown by an hCG that plateaus or rises.\n- Definite ectopic on scan: yolk sac or embryo outside the cavity. Probable: a mass without either.', src: ['ea-lexicon', 'ea-pb193'] },
    { title: 'Where it implants', body: 'In 1,800 surgically treated cases: ampulla 70.0%, isthmus 12.0%, fimbria 11.1%, ovary 3.2%, interstitial tube 2.4%, abdomen 1.3%. Series that count other treatments put cervix at about 1% and cesarean scar at 1 to 3%. Heterotopic pregnancy is found in about 1 in 4,000 to 1 in 30,000 natural conceptions and up to 1 in 100 after IVF.', src: ['ea-sites', 'ea-pb193'] },
    { title: 'Risk factors with their size', body: '- One earlier ectopic: about 10% recurrence (OR 3.0, 95% CI 2.1 to 4.4)\n- Two or more: over 25% (OR 11.2, 4.0 to 29.5)\n- Earlier pelvic infection: OR 3.4 (2.4 to 5.0)\n- More than 20 cigarettes a day: OR 3.9 (2.6 to 5.9)\n- Also tubal surgery, infertility, age over 35\nSurgical abortion, cesarean delivery and oral contraceptives do not raise the risk.', src: ['ea-pb193', 'ea-risk'] },
    { title: 'The IUD paradox', body: 'An IUD lowers the chance of any pregnancy, ectopic included, because pregnancy is so rare with one. But if a woman with an IUD does conceive, up to 53% of those pregnancies are ectopic. Test, then scan early. The copper and hormonal devices do not differ here.', src: ['ea-pb193', 'ea-aafp20'] },
    { title: 'Presentation and rupture', body: 'Usual picture: a missed period, one-sided pain, light bleeding. Rupture turns it into spreading pain, shoulder-tip pain, fainting, tachycardia, hypotension and a rigid abdomen. Rectal pressure or diarrhea can be blood in the pelvis. A normal pulse does not exclude bleeding in a young patient. Ruptured ectopic caused 2.7% of pregnancy-related deaths in the US in 2011 to 2013.', src: ['ea-aafp20', 'ea-pb193'] },
    { title: 'Ultrasound signs', body: '- Yolk sac or embryo outside the uterus: diagnostic\n- Adnexal mass with a hypoechoic center, separate from the ovary: about 80% predictive\n- Echogenic free fluid: blood\n- Interstitial: empty cavity, sac more than 1 cm from its lateral edge, myometrium under 5 mm around it\nWatch whether the mass moves apart from the ovary with gentle probe pressure; a corpus luteum moves with the ovary.', src: ['ea-pb193', 'ea-interst'] },
    { title: 'Waiting (expectant care)', body: 'For a stable, well-informed patient with a low and falling hCG. Below 200 mIU/mL about 88% resolve alone. NICE offers it when the patient is clinically stable, the mass is under 35 mm with no cardiac activity and hCG is 1,000 or less, and allows it from 1,000 to 1,500. Check hCG every 48 hours at first, and treat if it stalls, rises or pain starts.', src: ['ea-pb193', 'ea-farren', 'ea-aafp20'], varies: true },
    { title: 'Methotrexate: who can have it', body: 'It blocks dihydrofolate reductase in dividing trophoblast. Do not give it with:\n- rupture or instability, or an intrauterine pregnancy\n- immunodeficiency, moderate to severe anemia, leukopenia or thrombocytopenia\n- important liver or kidney disease, active lung disease, active peptic ulcer\n- breastfeeding, methotrexate allergy, no way to follow up\nCaution (higher failure): cardiac activity, high hCG, mass over 4 cm, refusal of transfusion.', src: ['ea-pb193'] },
    { title: 'Methotrexate regimens', body: 'All intramuscular:\n- Single dose: 50 mg/m² on day 1; repeat if day 4 to 7 fall is under 15%\n- Two dose: 50 mg/m² on days 1 and 4; more on days 7 and 11 if needed. Considered for higher hCG\n- Multiple dose: 1 mg/kg on days 1, 3, 5 and 7 with folinic acid 0.1 mg/kg on days 2, 4, 6 and 8, stopping when hCG falls 15%\nBody surface area = √(height cm × weight kg ÷ 3,600).', src: ['ea-pb193', 'ea-aafp20'] },
    { title: 'How well one dose works', body: 'Success by starting hCG: under 1,000, 98%; 1,000 to 1,999, 94%; 2,000 to 4,999, 96%; 5,000 to 9,999, 85%; 10,000 or more, 81%. In a trial of 350 women hCG was the only independent predictor of failure; size and free fluid were not. In the UK GEM3 trial 29% on methotrexate and placebo needed surgery, and adding gefitinib did not help (30%; adjusted RR 1.15, 95% CI 0.85 to 1.58).', src: ['ea-aafp20', 'ea-lipscomb', 'ea-gem3'], updated: 'Updated 2023' },
    { title: 'After the injection', body: 'Cramping on days 2 to 3 is common; severe pain, fainting or shoulder pain needs an examination and scan at once. Until hCG is gone (2 to 4 weeks, up to 8) avoid folic acid, NSAIDs, alcohol, sun, sex and hard exercise. Wait at least one ovulatory cycle before trying again; some experts advise 3 months. Future fertility is not reduced.', src: ['ea-pb193'], varies: true },
    { title: 'Tube out or tube open?', body: 'ESEP randomized 446 women with a healthy opposite tube. Ongoing natural pregnancy by 3 years: 60.7% after salpingotomy and 56.2% after salpingectomy (rate ratio 1.06, 95% CI 0.81 to 1.38). Persistent trophoblast: 7% against under 1%. One in five salpingotomies ended as salpingectomy for bleeding. DEMETER found 2-year pregnancy rates of 64 to 71% in every arm, methotrexate included. Tube-sparing surgery makes sense when the other tube is damaged or absent.', src: ['ea-esep', 'ea-demeter'] },
    { title: 'Cesarean scar, cervical and interstitial', body: '- Cesarean scar (about 1 in 1,800 to 1 in 2,650 pregnancies): SMFM advises against waiting and against systemic methotrexate alone; choose resection or ultrasound-guided aspiration, or methotrexate into the sac, never sharp curettage alone. If she continues, repeat cesarean at 34+0 to 35+6, usually for accreta spectrum (topic `pl`).\n- Cervical: evacuation with embolization works better than methotrexate (about 87% against 58%).\n- Interstitial: surgical removal through the cornu.', src: ['ea-smfm63', 'ea-farren'] },
  ],
  traps: [
    'Reading the day 4 rise as failure. Day 4 is the baseline, and the decision is on day 7.',
    'Giving methotrexate on hCG alone before an intrauterine pregnancy is excluded. It is a teratogen.',
    'Treating hCG 5,000 as a wall. It is a relative contraindication: success falls but does not vanish.',
    'Prescribing ibuprofen for the cramps, or leaving the prenatal vitamin on. Both work against methotrexate.',
    'Stopping the search because an intrauterine pregnancy was seen after IVF. Heterotopic pregnancy reaches about 1 in 100.',
    'Curetting a low sac with cardiac activity as a "miscarriage in progress" when it sits in a cesarean scar.',
  ],
});
questions.push(
  { id: 'ectopic-1', topic: 'ectopic', stem: 'A 31-year-old, 7 weeks from her last period, faints at work. BP 84/50 mmHg, pulse 128/min, abdomen rigid. Bedside scan: empty uterus, fluid to the liver edge. hCG is pending. What next?', choices: ['Wait for the hCG result before deciding', 'Methotrexate 50 mg/m²', 'Resuscitate and go to surgery', 'Formal radiology scan first', 'Repeat hemoglobin in 2 hours'], answer: 2, why: 'Shock with free fluid and a positive pregnancy test is a ruptured ectopic until the operation shows otherwise. hCG, a formal scan or a repeat hemoglobin only add delay, and methotrexate is contraindicated in rupture.', src: ['ea-pb193', 'ea-aafp20'] },
  { id: 'ectopic-2', topic: 'ectopic', stem: 'After single-dose methotrexate, hCG is 2,000 on day 1, 2,600 on day 4 and 2,300 on day 7. She feels well. What is the best plan?', choices: ['Weekly hCG: day 7 is below day 4', 'A second dose of 50 mg/m²', 'Immediate salpingectomy for a rising hCG', 'Stop testing', 'Folinic acid rescue'], answer: 1, why: 'The fall from day 4 to day 7 is 300 of 2,600, or 11.5%, under the 15% needed, so repeat the dose. The rise from day 1 to day 4 is expected and is not failure. A stable patient does not need surgery after one dose, and weekly tests are for those who passed the 15% test.', src: ['ea-pb193'] },
  { id: 'ectopic-3', topic: 'ectopic', stem: 'Which patient with a confirmed unruptured tubal ectopic is the best candidate for methotrexate?', choices: ['hCG 1,800, breastfeeding a 4-month-old', 'hCG 2,100, platelets 45,000', 'hCG 900, leaving tomorrow for 3 weeks abroad', 'hCG 3,100, healthy, lives nearby', 'hCG 14,000 with cardiac activity'], answer: 3, why: 'She has no contraindication, a level with about 96% single-dose success, and can return for tests. Breastfeeding, marked thrombocytopenia and no follow-up are absolute contraindications. Cardiac activity and hCG over 5,000 are relative ones that raise the failure rate.', src: ['ea-pb193', 'ea-aafp20'] },
  { id: 'ectopic-4', topic: 'ectopic', stem: 'At laparoscopy a right ampullary ectopic is found. The left tube looks normal. She wants more children. What does the best trial evidence support?', choices: ['Salpingectomy: similar fertility, less persistent tissue', 'Salpingotomy: it doubles later natural pregnancy', 'Bilateral salpingectomy and IVF', 'Salpingotomy: fewer repeat operations and no hCG follow-up'], answer: 0, why: 'In ESEP ongoing pregnancy was 56.2% after salpingectomy and 60.7% after salpingotomy, not significantly different, while persistent trophoblast was under 1% against 7%. Salpingotomy therefore needs more follow-up, not less, and removing a healthy tube has no reason.', src: ['ea-esep'] },
  { id: 'ectopic-5', topic: 'ectopic', stem: 'A woman with a levonorgestrel IUD has a positive pregnancy test. What is the right message?', choices: ['The IUD caused an ectopic', 'Ectopic is excluded by hormonal IUDs', 'The test is probably a false positive', 'Pregnancy is rare with an IUD, but up to half are ectopic', 'Only copper IUDs carry this risk'], answer: 3, why: 'Up to 53% of pregnancies with an IUD in place are ectopic, so she needs an early scan. Her overall risk was still lower than without contraception, because so few users conceive. The two device types do not differ.', src: ['ea-pb193', 'ea-aafp20'] },
  { id: 'ectopic-6', topic: 'ectopic', stem: 'At 6+4 weeks after two cesareans, a sac with cardiac activity sits low and anterior in the scar with 2 mm of muscle toward the bladder. Which plan does SMFM advise against?', choices: ['Ultrasound-guided vacuum aspiration', 'Systemic methotrexate as the only treatment', 'Laparoscopic resection', 'Methotrexate injected into the sac'], answer: 1, why: 'SMFM recommends against systemic methotrexate alone (GRADE 1C) and against expectant care. Guided aspiration, operative resection and intragestational methotrexate are the options it suggests, and sharp curettage alone should also be avoided.', src: ['ea-smfm63'] },
  { id: 'ectopic-7', topic: 'ectopic', stem: 'Two days after methotrexate a patient has moderate cramps. She is not dizzy, BP 116/70 mmHg, pulse 76/min, abdomen soft. What do you do?', choices: ['Ibuprofen and routine review on day 7', 'Emergency salpingectomy', 'Examine, scan, avoid NSAIDs, keep day 4 test', 'Second dose of methotrexate today, before day 4'], answer: 2, why: 'Pain on days 2 to 3 is common as the tissue separates, but it needs a check that she is stable and has no new free fluid. NSAIDs are avoided with methotrexate, surgery is not needed in a stable patient, and a second dose is decided from the day 4 to day 7 fall.', src: ['ea-pb193', 'ea-aafp20'] },
);
cards('ectopic', [
  ['Most common site of ectopic pregnancy', 'Ampulla of the tube, 70%. Then isthmus 12%, fimbria 11%.'],
  ['Heterotopic pregnancy', 'Intrauterine and ectopic together. 1 in 4,000 to 30,000 naturally, up to 1 in 100 after IVF.'],
  ['Recurrence after one ectopic; after two', 'About 10%; over 25%.'],
  ['Pregnancy with an IUD in place', 'Up to 53% are ectopic.'],
  ['Single-dose methotrexate', '50 mg/m² IM on day 1, hCG on days 4 and 7.'],
  ['Day 4 to 7 rule', 'A fall of at least 15% means weekly hCG. Less means another dose or surgery.'],
  ['Relative contraindications to methotrexate', 'Cardiac activity, high hCG (over 5,000), mass over 4 cm, refusal of transfusion.'],
  ['Avoid after methotrexate', 'Folic acid, NSAIDs, alcohol, sun, sex, hard exercise.'],
  ['Persistent trophoblast after salpingotomy', '7% in ESEP, against under 1% after salpingectomy. Follow hCG to nonpregnant.'],
  ['Cesarean scar ectopic: two things not to do', 'Do not wait, and do not use systemic methotrexate alone (SMFM). Avoid sharp curettage alone too.'],
]);
cases.push(
  { id: 'case-ectopic-1', topic: 'ectopic', title: 'Methotrexate, day by day', setting: 'Outpatient gynecology', steps: [
    { prompt: 'A 30-year-old at 6+3 weeks. Transvaginal scan: empty uterus and a 2.4 cm left tubal ring with a yolk sac, no cardiac activity, no free fluid.', data: [{ label: 'hCG', value: '3,200 mIU/mL' }, { label: 'BP', value: '114/70 mmHg' }, { label: 'Height, weight', value: '165 cm, 70 kg' }], choices: [
      { text: 'Pregnancy of unknown location; repeat hCG', feedback: 'A yolk sac outside the uterus locates it: definite tubal ectopic.' },
      { text: 'Definite ectopic; methotrexate or surgery are both open', correct: true, feedback: 'Right. She is stable, the mass is small and hCG is under 5,000.' },
      { text: 'Definite ectopic; a yolk sac leaves only surgery', feedback: 'A yolk sac is not a contraindication. Cardiac activity would be a relative one.' },
    ] },
    { prompt: 'She prefers to avoid surgery. Which result must you see before the injection?', choices: [
      { text: 'Blood count, liver and kidney tests', correct: true, feedback: 'Right. Cytopenia, liver disease and kidney disease are absolute contraindications.' },
      { text: 'Serum folate and vitamin B12', feedback: 'It does not change the decision.' },
      { text: 'Progesterone', feedback: 'The diagnosis is already made.' },
    ] },
    { prompt: 'All normal. What is the dose?', data: [{ label: 'Body surface area', value: '√(165 × 70 ÷ 3,600) = 1.79 m²' }], choices: [
      { text: '70 mg (1 mg/kg)', feedback: 'That is the multiple-dose regimen.' },
      { text: '50 mg flat', feedback: 'The dose is per square meter.' },
      { text: '90 mg (50 mg/m²)', correct: true, feedback: 'Right. 50 × 1.79 = 89.6 mg.' },
    ] },
    { prompt: 'Day 4: hCG 3,900. She is worried because it rose.', choices: [
      { text: 'Give the second dose now for treatment failure', feedback: 'Day 4 is not a decision point in the single-dose plan.' },
      { text: 'Expected; day 4 is the baseline', correct: true, feedback: 'Right. Dying trophoblast still releases hCG.' },
      { text: 'Laparoscopy today', feedback: 'She has no pain and is stable.' },
    ] },
    { prompt: 'Day 7: hCG 3,000.', data: [{ label: 'Fall day 4 to 7', value: '(3,900 − 3,000) ÷ 3,900 = 23%' }], choices: [
      { text: 'Weekly hCG until nonpregnant', correct: true, feedback: 'Right. 23% passes the 15% test. Clearance usually takes 2 to 4 weeks, up to 8.' },
      { text: 'Another dose', feedback: 'Only if the fall is under 15%.' },
      { text: 'Discharge with no more tests; she is cured', feedback: 'Rupture can still happen until hCG is gone.' },
    ] },
    { prompt: 'She asks when she can try again.', choices: [
      { text: 'As soon as bleeding stops', feedback: 'Methotrexate is a teratogen; wait at least one ovulatory cycle after hCG has cleared.' },
      { text: 'After at least one cycle; some advise 3 months', correct: true, feedback: 'Right. Restart folic acid once treatment is finished, and scan early next time: recurrence is about 10%.' },
      { text: 'She should go straight to IVF, whatever her age', feedback: 'Two-year pregnancy rates after methotrexate were 67% in DEMETER.' },
    ] },
  ], takeaway: 'Confirm, screen, dose by surface area, ignore the day 4 rise, judge day 4 to 7, and follow to zero.', src: ['ea-pb193', 'ea-demeter', 'ea-aafp20'] },
  { id: 'case-ectopic-2', topic: 'ectopic', title: 'Two pregnancies at once', setting: 'Emergency department', steps: [
    { prompt: 'A 36-year-old, 6+5 weeks after IVF with two embryos transferred, has right-sided pain. The scan shows an intrauterine sac with cardiac activity.', data: [{ label: 'BP', value: '102/64 mmHg' }, { label: 'Pulse', value: '104/min', flag: 'high' }], choices: [
      { text: 'Ectopic is excluded; send her home', feedback: 'After IVF up to 1 in 100 pregnancies is heterotopic.' },
      { text: 'Check hCG in 48 hours', feedback: 'With an intrauterine pregnancy the hCG trend cannot reveal a second one.' },
      { text: 'Look at both adnexa and for free fluid', correct: true, feedback: 'Right. The intrauterine pregnancy does not explain pain and tachycardia.' },
    ] },
    { prompt: 'Right adnexa: 3 cm ring with an embryo, echogenic fluid in the pelvis. She wants to keep the intrauterine pregnancy.', data: [{ label: 'Hemoglobin', value: '9.4 g/dL', flag: 'low' }], choices: [
      { text: 'Methotrexate 50 mg/m² today', feedback: 'It would harm the intrauterine pregnancy, and she is bleeding.' },
      { text: 'Laparoscopic salpingectomy', correct: true, feedback: 'Right. It removes the bleeding tube and leaves the uterus alone.' },
      { text: 'Observation until hCG falls', feedback: 'hCG will not fall, and she is already bleeding.' },
    ] },
    { prompt: 'Her blood group is O RhD negative, antibody screen negative, at 6+5 weeks.', choices: [
      { text: 'No RhIG is ever needed in the first trimester of pregnancy', feedback: 'The 2024 change covers loss and abortion before 12 weeks. A ruptured ectopic with surgery is a different event, and US and UK guidance still give it.' },
      { text: 'Follow local policy: most give RhIG after surgery for ectopic', correct: true, feedback: 'Right. NICE offers anti-D after surgical management of ectopic, and AAFP lists ectopic as an indication. Full teaching: transfusion-master.vercel.app.' },
      { text: 'Give it only if the newborn is RhD positive', feedback: 'That is the postpartum rule.' },
    ] },
    { prompt: 'She recovers, and the scan next day shows cardiac activity in the uterus. What do you tell her?', choices: [
      { text: 'The pregnancy continues with usual care and an early follow-up scan', correct: true, feedback: 'Right. The fetus was never exposed to methotrexate.' },
      { text: 'She should end the pregnancy because of the anesthetic exposure', feedback: 'There is no reason: she had surgery, not methotrexate.' },
      { text: 'She needs weekly hCG', feedback: 'hCG is dominated by the intrauterine pregnancy and cannot detect retained tubal tissue.' },
    ] },
  ], takeaway: 'An intrauterine pregnancy explains hCG, not pain. After IVF, scan both sides every time.', src: ['ea-pb193', 'ea-nice126', 'ea-aafp19'] },
);

/* ─────────────────────────── topic 3: early and recurrent loss ─────────────────────────── */
topics.push({
  id: 'preg-loss', name: 'Early and recurrent loss', short: 'Early loss', pillar: 'early', hue: 340, icon: 'HeartPulse',
  oneLiner: 'Name the state, let the patient choose the route, and test only for what you can treat.',
  bigIdeas: [
    'About 15% of recognized pregnancies end in miscarriage, and half or more of the first-trimester ones have the wrong number of chromosomes. Nothing the patient did caused that.',
    'Bleeding with a closed cervix and cardiac activity usually ends well: about 3 in 4 women with early bleeding in PRISM had a live birth.',
    'Waiting, tablets and aspiration are equally safe from infection. They differ in speed, bleeding and the chance of an unplanned procedure.',
    'If tablets are chosen, mifepristone first cuts the need for aspiration by more than half.',
    'Before 12 weeks, routine Rh testing and immune globulin are no longer needed for loss (ACOG 2024, ASRM 2026).',
    'After two losses, test the tissue, the uterus, the thyroid and, when the history fits, antiphospholipid antibodies. Skip inherited thrombophilia.',
  ],
  tools: ['loss-classifier', 'loss-options', 'rpl-workup'],
  facts: [
    { title: 'Definitions, with the old names', body: '- Early pregnancy loss (EPL): loss in the first trimester. Also miscarriage; older notes say spontaneous abortion.\n- Bleeding with an ongoing pregnancy: "threatened abortion".\n- EPL in progress: os open or sac passing, "inevitable abortion".\n- Incomplete EPL: tissue remains.\n- Completed EPL: a documented uterine pregnancy has passed.\n- EPL not yet passed: "missed abortion"; "blighted ovum" is now anembryonic EPL.', src: ['ea-lexicon', 'ea-aafp19'], updated: 'Updated 2024' },
    { title: 'How common', body: 'Pooled risk is 15.3% of recognized pregnancies (95% CI 12.5 to 18.7%). One miscarriage has happened to 10.8% of women, two to 1.9%, and three or more to 0.7%. In Norway (421,201 pregnancies) risk was lowest at 25 to 29 years, 10%, and reached 53% at 45 and over.', src: ['ea-quenby', 'ea-magnus'] },
    { title: 'Why it happens', body: 'The main cause is a chromosome error in the embryo, 50 to 60% of first-trimester losses. It explains about half of tested losses under age 35 and about three quarters over 40. Other contributors: uterine anomalies, antiphospholipid syndrome, uncontrolled diabetes or thyroid disease, smoking, alcohol, and very low or high body mass index.', src: ['ea-asrm26', 'ea-quenby'] },
    { title: 'Risk after earlier losses', body: 'Adjusted odds ratios for the next pregnancy: 1.54 after one miscarriage, 2.21 after two, 3.97 after three in a row (Norway). Even so, 50 to 80% of patients with recurrent loss have a later success without a specific treatment.', src: ['ea-magnus', 'ea-asrm26'] },
    { title: 'Bleeding with cardiac activity', body: 'PRISM gave vaginal progesterone 400 mg twice daily or placebo to 4,153 women with early bleeding: live birth 75% against 72% (RR 1.03, 95% CI 1.00 to 1.07, not significant). NICE offers progesterone when there is bleeding, a confirmed uterine pregnancy and an earlier miscarriage, to 16 weeks if cardiac activity is confirmed. Bed rest is not a treatment.', src: ['ea-prism', 'ea-nice126'], varies: true },
    { title: 'Route 1: waiting', body: 'Complete within about 4 weeks: over 90% of incomplete losses, 76% after embryonic death, 66% of anembryonic losses. In MIST, 50% of women with an unpassed loss and 25% with an incomplete one had an unplanned curettage. Median bleeding 12 days. Suitable when stable, not infected, and able to return for heavy bleeding.', src: ['ea-aafp19', 'ea-mist'] },
    { title: 'Route 2: tablets', body: 'Mifepristone 200 mg by mouth, then misoprostol 800 mcg vaginally. Interval: about 24 hours in the US trial, 48 hours in NICE.\n- PreFaiR (300 women): complete after one dose 83.8% against 67.1% with misoprostol alone (RR 1.25, 95% CI 1.09 to 1.43); aspiration 8.8% against 23.5%\n- MifeMiso (711 women): surgery 17% against 25%\nIncomplete loss needs misoprostol only: 600 mcg once. Mifepristone adds nothing there.', src: ['ea-prefair', 'ea-mifemiso', 'ea-nice126'], varies: true },
    { title: 'Route 3: aspiration', body: 'Suction, by hand-held syringe or electric pump, in clinic or theatre. In a 652-woman trial 3% needed another procedure within 30 days, against 16% after misoprostol. It is the route for heavy bleeding, instability and infection. Sharp curettage is not needed. Give a preoperative antibiotic. By any route infection is as rare: in MIST (1,200 women) confirmed infection within 14 days was 3% with waiting, 2% with tablets and 3% with surgery. Transfusion: 2%, 1% and 0%. Unplanned admission: 49%, 18% and 8%.', src: ['ea-zhang', 'ea-mist', 'ea-who'] },
    { title: 'Infected loss', body: 'Fever, uterine tenderness, foul discharge or sepsis with a loss or retained tissue. Take cultures, start broad-spectrum antibiotics, and empty the uterus promptly. Fever can be absent in clostridial infection, so tachycardia and a high white count with little fever still count.', src: ['ea-label', 'ea-aafp19'] },
    { title: 'Rh immune globulin', body: 'Before 12+0 weeks routine Rh testing and immune globulin are not recommended for bleeding, loss or abortion (ACOG 2024, ASRM 2026); it can be offered on request. From 12+0 the usual rule stands. NICE gives 50 mcg after surgery for miscarriage at any early gestation. Full teaching: transfusion-master.vercel.app.', src: ['ea-rhacog', 'ea-rhasrm', 'ea-nice126'], varies: true, updated: 'Updated 2026' },
    { title: 'Recurrent loss: three definitions', body: '- ASRM 2026: two or more before 22 weeks; losses known only from hCG count, and they need not be in a row\n- ESHRE 2022: two or more, excluding ectopic and molar\n- RCOG 2023: three or more in the first trimester, with judgment after two', src: ['ea-asrm26', 'ea-eshre', 'ea-rcog17'], varies: true, updated: 'Updated 2026' },
    { title: 'Recurrent loss: what to test, what works', body: '- Test: array on the tissue from the second loss; uterine cavity; TSH; antiphospholipid antibodies after three consecutive losses, a clot, a loss at 10 weeks or later, or severe placental disease; parents’ karyotypes if the tissue shows an unbalanced translocation or was not tested\n- Works: heparin plus low-dose aspirin for antiphospholipid syndrome\n- Does not: progesterone without bleeding (65.8% against 63.3%), heparin for inherited thrombophilia (72% against 71%), levothyroxine for thyroid antibodies alone (37.4% against 37.9%), immune treatments', src: ['ea-asrm26', 'ea-promise', 'ea-alife2', 'ea-tablet'], updated: 'Updated 2026' },
    { title: 'Antiphospholipid syndrome: two rule books', body: 'The 2006 criteria accept three early losses, or one loss of a normal fetus at 10 weeks or later, plus antibodies positive twice 12 weeks apart. The 2023 ACR/EULAR criteria need 3 clinical and 3 laboratory points. Three early losses alone now score 1, a fetal death at 16 to 34 weeks alone 1, severe preeclampsia or severe placental insufficiency before 34 weeks 3, both 4. They are built for research (specificity 99%, sensitivity 84%), so treat by the clinical picture.', src: ['ea-aps23'], varies: true, updated: 'Updated 2023' },
  ],
  traps: [
    'Telling a woman with bleeding and cardiac activity that it is a coin toss. Most of these pregnancies continue.',
    'Giving misoprostol alone when mifepristone is available: about 1 in 4 then need aspiration, against 1 in 11.',
    'Ordering Factor V Leiden and MTHFR after two losses. No result changes treatment.',
    'Calling the loss complete because bleeding stopped, with no earlier scan of a pregnancy in the uterus.',
    'Treating an infected loss with antibiotics alone.',
    'Skipping the emotional follow-up. Anxiety, depression and post-traumatic stress all rise after a loss; ask at the visit.',
  ],
});
questions.push(
  { id: 'preg-loss-1', topic: 'preg-loss', stem: 'At 8 weeks an embryo of 14 mm has no cardiac activity. The cervix is closed. She wants to avoid a procedure and finish within days. Which regimen gives the best chance?', choices: ['Misoprostol 800 mcg vaginally alone', 'Mifepristone 200 mg, then misoprostol 800 mcg', 'Expectant care for two weeks, then a repeat scan', 'Methotrexate 50 mg/m²', 'Oral progesterone withdrawal'], answer: 1, why: 'In PreFaiR complete expulsion after one misoprostol dose rose from 67.1% to 83.8% with mifepristone first, and aspiration fell from 23.5% to 8.8%. Waiting is safe but slower, with unplanned curettage in about half in MIST. Methotrexate and progesterone have no role here.', src: ['ea-prefair', 'ea-mist'] },
  { id: 'preg-loss-2', topic: 'preg-loss', stem: 'A 26-year-old at 8+1 weeks has bright red spotting. The os is closed and the embryo has cardiac activity at 160 per minute. This is her first pregnancy. What do you say?', choices: ['The chance of loss is about 50%', 'Strict bed rest improves the outcome', 'You need misoprostol', 'Most such pregnancies continue; return if bleeding is heavy', 'Rh immune globulin is needed whatever her type'], answer: 3, why: 'In PRISM 72 to 75% of women with early bleeding had a live birth, and with cardiac activity seen the loss rate is lower still, about 11%. Bed rest does not help. Misoprostol would end an ongoing pregnancy, and immune globulin is not routine before 12 weeks.', src: ['ea-prism', 'ea-aafp19', 'ea-rhasrm'] },
  { id: 'preg-loss-3', topic: 'preg-loss', stem: 'A 33-year-old has had two losses at 7 and 8 weeks, not in a row, with one healthy child between. Under the 2026 ASRM definition, what applies?', choices: ['Recurrent loss: evaluation can start now', 'Not recurrent: losses must be consecutive', 'Not recurrent: three are needed', 'Not recurrent: she has a live child', 'Recurrent only if both were seen on scan'], answer: 0, why: 'ASRM counts two or more losses before 22 weeks, in a row or not, and accepts losses known only from hCG. Three is the RCOG definition. A live birth between does not remove the diagnosis.', src: ['ea-asrm26', 'ea-rcog17'] },
  { id: 'preg-loss-4', topic: 'preg-loss', stem: 'After two euploid losses at 6 and 7 weeks, a couple asks for "every test". Which one has the best reason?', choices: ['Factor V Leiden and prothrombin mutation', 'Natural killer cell activity', 'Saline sonography of the uterine cavity', 'Thyroid peroxidase antibodies', 'MTHFR genotype'], answer: 2, why: 'Uterine anomalies are found in 13.3% of women with recurrent loss against 5.5% of others, and polyps, fibroids and adhesions can be treated. Heparin did not help carriers of thrombophilia in ALIFE2, levothyroxine did not help antibody carriers in TABLET, and NK cell and MTHFR results change nothing.', src: ['ea-asrm26', 'ea-alife2', 'ea-tablet'] },
  { id: 'preg-loss-5', topic: 'preg-loss', stem: 'A woman with an incomplete loss at 9 weeks is stable with light bleeding. Which statement about her options is right?', choices: ['Waiting has more infection than surgery', 'Mifepristone must come before misoprostol', 'Aspiration is mandatory within 24 hours', 'Waiting completes more than 90% within weeks'], answer: 3, why: 'Over 90% of incomplete losses pass without treatment within about 4 weeks. Infection was the same, 2 to 3%, by all three routes in MIST. Mifepristone adds nothing once part has passed, and aspiration is urgent only for heavy bleeding or infection.', src: ['ea-aafp19', 'ea-mist', 'ea-nice126'] },
  { id: 'preg-loss-6', topic: 'preg-loss', stem: 'An RhD-negative woman passes an early loss at 8+4 weeks without surgery. What does current US guidance advise?', choices: ['No routine Rh immune globulin', '300 mcg within 72 hours', '50 mcg within 72 hours', 'A Kleihauer-Betke test first', '120 mcg only if bleeding lasted a week'], answer: 0, why: 'ACOG (2024) and ASRM (2026) no longer recommend routine Rh testing or immune globulin before 12+0 weeks; it can be offered on request. The 50 and 300 mcg doses come from earlier advice, and a Kleihauer-Betke test measures hemorrhage much later in pregnancy.', src: ['ea-rhacog', 'ea-rhasrm'] },
  { id: 'preg-loss-7', topic: 'preg-loss', stem: 'A woman with three consecutive losses at 6 to 8 weeks has lupus anticoagulant positive twice, 14 weeks apart, and no clots. Which treatment improves the next pregnancy?', choices: ['Prednisone 40 mg daily', 'Low-dose aspirin plus heparin', 'Intravenous immunoglobulin', 'Aspirin alone from 20 weeks', 'No treatment: she scores 1 clinical point'], answer: 1, why: 'She meets the 2006 obstetric criteria, and heparin plus low-dose aspirin is the recommended treatment. The 2023 score gives three early losses only 1 clinical point, but it was made to select people for studies, not to withhold care. Steroids and immunoglobulin are not standard.', src: ['ea-aps23', 'ea-asrm26', 'ea-rcog17'] },
);
cards('preg-loss', [
  ['Threatened abortion: current name', 'Bleeding with an ongoing pregnancy: closed os, cardiac activity present.'],
  ['Missed abortion: current name', 'Early pregnancy loss not yet passed: diagnostic scan, closed os.'],
  ['Inevitable abortion: current name', 'Early pregnancy loss in progress: internal os open or sac passing.'],
  ['Chromosome errors in first-trimester loss', '50 to 60%. About half under age 35, about three quarters over 40.'],
  ['Mifepristone before misoprostol', 'Complete expulsion 84% against 67%; aspiration 9% against 24%.'],
  ['Unplanned curettage in unpassed loss (MIST)', 'Waiting 50%, tablets 15%, surgery 6%.'],
  ['Infection by route (MIST)', '3% waiting, 2% tablets, 3% surgery: no difference.'],
  ['Rh immune globulin before 12+0 weeks', 'Not routine in the US since 2024. Offer on request.'],
  ['Recurrent loss: ASRM, ESHRE, RCOG', 'Two; two; three (judgment after two).'],
  ['Three early losses in the 2023 antiphospholipid criteria', '1 clinical point of the 3 needed. Use the criteria for research, not to refuse treatment.'],
]);
cases.push(
  { id: 'case-preg-loss-1', topic: 'preg-loss', title: 'Choosing the route', setting: 'Office visit', steps: [
    { prompt: 'A 31-year-old at 9+0 weeks by dates. The scan shows an embryo of 11 mm with no cardiac activity. Os closed, no fever.', data: [{ label: 'Hemoglobin', value: '12.6 g/dL' }, { label: 'Blood group', value: 'A RhD negative' }], choices: [
      { text: 'Concerning; rescan in 10 days', feedback: 'At 7 mm or more without cardiac activity the finding is diagnostic.' },
      { text: 'Early pregnancy loss, not yet passed', correct: true, feedback: 'Right. CRL is over 7 mm. The old name is missed abortion.' },
      { text: 'Incomplete loss', feedback: 'Nothing has passed yet.' },
    ] },
    { prompt: 'She lives two hours from a hospital and fears a sudden bleed at home. She has to travel in ten days. Which fact helps her most?', choices: [
      { text: 'Aspiration has the least unplanned care', correct: true, feedback: 'Right. Unplanned admission in MIST was 8% with surgery, 18% with tablets, 49% with waiting.' },
      { text: 'Waiting has the least infection', feedback: 'Infection was 2 to 3% by every route.' },
      { text: 'Tablets avoid bleeding', feedback: 'Median bleeding was 11 days with tablets against 8 after surgery.' },
    ] },
    { prompt: 'She still prefers tablets, near her sister’s home close to the hospital.', choices: [
      { text: 'Misoprostol 600 mcg once', feedback: 'That dose is for incomplete loss.' },
      { text: 'Refuse, and insist on aspiration at the hospital', feedback: 'She is stable and informed. The choice is hers.' },
      { text: 'Mifepristone 200 mg, then misoprostol 800 mcg', correct: true, feedback: 'Right. One extra tablet lowers aspiration from about 24% to 9%.' },
    ] },
    { prompt: 'Which instruction makes her call at once?', choices: [
      { text: 'Two thick full pads an hour for two hours', correct: true, feedback: 'Right. Also fainting, fever of 100.4 °F (38 °C) or higher, or severe pain that tablets do not touch.' },
      { text: 'Clots with cramps in the hours after the misoprostol', feedback: 'Expected.' },
      { text: 'Spotting in week two', feedback: 'Expected: median bleeding is 11 days.' },
    ] },
    { prompt: 'She is RhD negative at 9 weeks.', choices: [
      { text: 'Immune globulin 300 mcg today', feedback: 'That was the older advice.' },
      { text: 'Explain it is not routine before 12 weeks', correct: true, feedback: 'Right (ACOG 2024, ASRM 2026). If she asks for it after a discussion, it can be given.' },
      { text: 'Measure fetal cells in her blood first', feedback: 'Not useful at this gestation.' },
    ] },
  ], takeaway: 'All three routes are safe. The patient’s own constraints decide, and mifepristone makes the tablet route work.', src: ['ea-mist', 'ea-prefair', 'ea-rhasrm', 'ea-label'] },
  { id: 'case-preg-loss-2', topic: 'preg-loss', title: 'The third loss, then a baby', setting: 'Recurrent loss clinic', steps: [
    { prompt: 'A 34-year-old has lost three pregnancies in a row at 6, 8 and 11+4 weeks. The last tissue array was normal female, maternal cells excluded.', choices: [
      { text: 'Bad luck; no tests', feedback: 'A euploid third loss at 11 weeks needs an explanation.' },
      { text: 'Inherited thrombophilia panel with MTHFR genotype', feedback: 'ALIFE2: heparin gave 72% live births against 71% without it.' },
      { text: 'Antiphospholipid antibodies, cavity imaging, TSH', correct: true, feedback: 'Right. Three in a row and one past 10 weeks, with normal chromosomes, are the reasons to test.' },
    ] },
    { prompt: 'Results come back.', data: [{ label: 'Lupus anticoagulant', value: 'positive', flag: 'high' }, { label: 'Anticardiolipin IgG', value: '62 GPL', flag: 'high' }, { label: 'TSH', value: '2.1 mIU/L' }, { label: 'Cavity', value: 'normal' }], choices: [
      { text: 'Repeat the antibodies at 12 weeks', correct: true, feedback: 'Right. Infection can cause a passing positive. Persistence makes the diagnosis.' },
      { text: 'Diagnose the syndrome from today’s results', feedback: 'One positive test is not enough.' },
      { text: 'Start warfarin for life', feedback: 'She has had no clot, and warfarin is teratogenic.' },
    ] },
    { prompt: 'Both stay positive. She is pregnant again at 5 weeks.', choices: [
      { text: 'Prednisone', feedback: 'No benefit shown, and real harm to mother and pregnancy.' },
      { text: 'Vaginal progesterone alone to 16 weeks', feedback: 'It does not treat this cause.' },
      { text: 'Low-dose aspirin plus prophylactic heparin', correct: true, feedback: 'Right. RCOG continues both to at least 34 weeks.' },
    ] },
    { prompt: 'At 31 weeks the fetus is on the 2nd centile with absent end-diastolic umbilical flow. How does this change her classification?', choices: [
      { text: 'Not at all', feedback: 'Severe placental insufficiency before 34 weeks scores 3 clinical points in 2023.' },
      { text: 'She now meets the 2023 clinical threshold', correct: true, feedback: 'Right. Early losses alone gave 1 point; severe placental insufficiency before 34 weeks gives 3.' },
      { text: 'It proves an inherited thrombophilia instead', feedback: 'It is a feature of antiphospholipid disease.' },
    ] },
    { prompt: 'Steroids are given and a girl is born by cesarean at 32 weeks. What should the pediatric team expect?', choices: [
      { text: 'Low glucose, low temperature and feeding problems', correct: true, feedback: 'Right. The danger to the newborn comes from prematurity and poor growth, so watch for hypoglycemia, cold stress and feeding problems.' },
      { text: 'Neonatal stroke in most exposed newborns', feedback: 'Antibodies cross the placenta, but neonatal clots are rare.' },
      { text: 'Lifelong antibodies', feedback: 'Maternal IgG fades over months.' },
    ] },
  ], takeaway: 'Test after losses that chromosomes do not explain, confirm at 12 weeks, treat with aspirin and heparin, and watch the placenta.', src: ['ea-asrm26', 'ea-aps23', 'ea-rcog17', 'ea-alife2'] },
);

/* ─────────────────────────── topic 4: induced abortion care ─────────────────────────── */
topics.push({
  id: 'abortion-care', name: 'Induced abortion care', short: 'Abortion care', pillar: 'early', hue: 320, icon: 'Pill',
  oneLiner: 'Date it, exclude ectopic, know the method and its numbers, and recognize the rare complication early.',
  bigIdeas: [
    'Gestational age decides the method: tablets on the US label to 70 days, aspiration to about 14 weeks, dilation and evacuation or induction after that.',
    'The labeled tablet regimen completes 98% at 7 weeks or less and 93% at 10 weeks.',
    'Major complications are rare by every method, 0.23% overall in 54,911 abortions, and rise with gestation.',
    'Tablets do not treat ectopic pregnancy. No bleeding after misoprostol, or pain that grows, means look for one.',
    'An emergency clinician meets the complication, not the abortion. Bleeding, sepsis and ectopic are treated the same way whatever the cause.',
  ],
  tools: ['abortion-methods', 'after-warning'],
  facts: [
    { title: 'Definitions', body: '- Induced abortion: a pregnancy ended on purpose, by medicines or a procedure.\n- Medication abortion: mifepristone then misoprostol, or misoprostol alone.\n- Aspiration: the cervix is opened slightly and the uterus emptied by suction.\n- Dilation and evacuation (D&E): wider dilation, then suction and forceps, from about 14 weeks.\n- Induction abortion: medicines start labor.\n- REMS: an FDA safety program that limits how a drug is prescribed and dispensed.', src: ['ea-label', 'ea-who'] },
    { title: 'How the two drugs work', body: 'Mifepristone blocks the progesterone receptor: the decidua breaks down, the cervix softens, and the uterus becomes more sensitive to prostaglandin. Misoprostol, a prostaglandin E1 analog, then makes the uterus contract and the cervix open. That is why the order and the gap of a day matter.', src: ['ea-label', 'ea-aafp21'] },
    { title: 'Dating before treatment', body: 'A reliable last period, or ultrasound. Scan when the date is unsure, the last period was over 10 weeks ago, an IUD is in place, hormonal contraception was recent, or ectopic is possible (pain, bleeding, earlier ectopic or tubal surgery). WHO does not require a scan for everyone.', src: ['ea-aafp21', 'ea-who'], varies: true },
    { title: 'Tablets: the FDA-labeled regimen', body: 'Through 70 days from the last period:\n- Day 1: mifepristone 200 mg by mouth\n- 24 to 48 hours later: misoprostol 800 mcg in the cheeks for 30 minutes, then swallow the remains\n- Confirm completion 7 to 14 days later\nWHO supports the same drugs to 12 weeks, vaginally, under the tongue or in the cheek, and misoprostol 800 mcg alone when mifepristone cannot be had.', src: ['ea-label', 'ea-who'], varies: true },
    { title: 'Effectiveness by gestation (label)', body: 'Complete without a procedure:\n- To 49 days: 98.1%\n- 50 to 56 days: 96.8%\n- 57 to 63 days: 94.7%\n- 64 to 70 days: 92.7%\nContinuing pregnancy was under 1% overall. A second misoprostol dose raised success at 64 to 70 days to 99.6% in one series.', src: ['ea-label', 'ea-aafp21'] },
    { title: 'Who should not have tablets', body: '- Confirmed or suspected ectopic, or an undiagnosed adnexal mass\n- IUD in place (remove it first)\n- Chronic adrenal failure or long-term systemic corticosteroids\n- Bleeding disorder or anticoagulants\n- Inherited porphyria, or allergy to either drug\nHemoglobin under 10 g/dL, or no way to reach emergency care, points toward aspiration.', src: ['ea-label', 'ea-aafp21'] },
    { title: 'Aspiration, D&E and induction', body: 'WHO recommends suction below 14 weeks and advises against sharp curettage. From 14 weeks the options are D&E after cervical preparation, or mifepristone followed 1 to 2 days later by misoprostol 400 mcg every 3 hours. Osmotic dilators plus medicine are used from 19 weeks. In a US cohort at 13 to 24 weeks for fetal anomaly or death, complications followed 3% of D&E and 24% of inductions (adjusted RR 8.5, 95% CI 3.7 to 19.8). Induction gives an intact fetus to hold and examine, which some families want.', src: ['ea-who', 'ea-bryant'] },
    { title: 'Antibiotics and pain', body: 'Give a preoperative antibiotic for any uterine procedure. Do not give one for tablets. For pain, an NSAID is first choice (it does not weaken misoprostol), with a heating pad; WHO advises offering pain relief to everyone. A cervical block helps during aspiration.', src: ['ea-who', 'ea-aafp21'] },
    { title: 'After tablets: expected course and warning signs', body: 'Cramps and heavy bleeding, often with clots, start within hours of misoprostol and last about 3 to 5 hours. Lighter bleeding averages 9 to 16 days; up to 8% bleed for 30 days or more. Nausea, chills and a short low fever on the misoprostol day are common.\nGet help for:\n- Soaking two thick full-size pads an hour for two hours in a row\n- Fever of 100.4 °F (38 °C) or higher for more than 4 hours\n- Weakness, vomiting, diarrhea or belly pain more than 24 hours after misoprostol, even without fever: rare clostridial sepsis\n- Fainting, or severe or one-sided pain\n- No bleeding at all: ectopic or failed treatment', src: ['ea-label', 'ea-aafp21'] },
    { title: 'Complication rates', body: 'In 54,911 California abortions with 6 weeks of claims, major complications (admission, transfusion, surgery) followed 0.31% of medication, 0.16% of first-trimester aspiration and 0.41% of later procedures. All complications: 5.2%, 1.3% and 1.5%. US deaths from 1998 to 2010 were 0.7 per 100,000 procedures, 0.3 at 8 weeks or less and 6.7 at 18 weeks or more.', src: ['ea-upadhyay15', 'ea-zane'] },
    { title: 'Telehealth and no-test care', body: '- US clinics, 6,034 abortions: 97.7% complete (95% CI 97.2 to 98.1%), serious events 0.25%\n- England and Wales, 52,142: 98.8% with the telemedicine model against 98.2% in person; ectopic 0.2% in both\nThe 2023 FDA program has no in-person dispensing rule. An appeals court order to restore it was put on hold by the Supreme Court on May 14, 2026, and an FDA review was still open in August 2026.', src: ['ea-telehealth', 'ea-aiken', 'ea-rems'], updated: 'Updated 2026' },
    { title: 'Afterward: Rh, contraception, long-term health', body: 'Before 12 weeks no routine Rh testing or immune globulin. Pills, patch, ring or implant can start at once; an IUD can be placed at the end of aspiration, or once tablets are complete. The National Academies found no increase in breast cancer, later infertility, depression or anxiety; very preterm first birth was associated with the number of earlier abortions. In the Turnaway study women denied an abortion had more anxiety at one week, and both groups were alike by five years.', src: ['ea-rhasrm', 'ea-who', 'ea-aafp21', 'ea-nasem', 'ea-turnaway'] },
    { title: 'Law', body: 'Law differs by state and changes. Florida (section 390.0111, 2025 statutes): not after 6 weeks, except to save life or prevent serious irreversible physical harm (two physicians, or one in an emergency), for a fatal fetal abnormality before the third trimester, or to 15 weeks for documented rape, incest or trafficking. Medicines must be dispensed in person by a physician, with a 24-hour wait after in-person counseling. Treating ectopic pregnancy or a completed fetal death is a different act; document the diagnosis.', src: ['ea-florida'], varies: true, updated: 'Checked December 2026' },
  ],
  traps: [
    'Assuming that bleeding after tablets proves the pregnancy was in the uterus.',
    'Waiting for fever before treating sepsis. Clostridial infection can present with weakness, tachycardia and a very high white count and no fever.',
    'Curetting for a thick endometrial stripe on scan. Without heavy bleeding or a sac it is normal after a completed abortion.',
    'Leaving an IUD in place when tablets are taken.',
  ],
});
questions.push(
  { id: 'abortion-care-1', topic: 'abortion-care', stem: 'A woman at 66 days asks how likely the FDA-labeled tablet regimen is to work without a procedure. Which figure is right?', choices: ['About 99.9%', 'About 93%', 'About 80%', 'About 67%'], answer: 1, why: 'The label gives 92.7% complete at 64 to 70 days and 98.1% at 49 days or less. 67% is the figure for one dose of misoprostol alone in early pregnancy loss, a different setting.', src: ['ea-label', 'ea-prefair'] },
  { id: 'abortion-care-2', topic: 'abortion-care', stem: 'Three days after misoprostol a 24-year-old has weakness, vomiting and diarrhea. Temperature 37.1 °C, pulse 132/min, BP 88/50 mmHg, white cells 38,000. What is the priority?', choices: ['Reassure: misoprostol side effects', 'Oral antibiotics at home and review tomorrow', 'Serial hCG', 'Treat as sepsis and empty the uterus', 'Stool culture and fluids'], answer: 3, why: 'Symptoms beyond 24 hours with tachycardia, hypotension and extreme leukocytosis suggest toxic clostridial sepsis, which often lacks fever. Misoprostol effects fade within a day. Outpatient antibiotics and stool tests cost time she does not have.', src: ['ea-label'] },
  { id: 'abortion-care-3', topic: 'abortion-care', stem: 'Seven days after mifepristone and misoprostol at 7 weeks a woman has had no bleeding and has left-sided pain. What is the best next step?', choices: ['Transvaginal scan and serum hCG', 'A second misoprostol dose by phone', 'Reassure: bleeding can start late', 'Methotrexate for retained tissue'], answer: 0, why: 'No bleeding means failure or an ectopic, and one-sided pain points to ectopic, which these drugs do not treat. More misoprostol without locating the pregnancy is unsafe, and methotrexate needs a diagnosis first.', src: ['ea-label', 'ea-aafp21'] },
  { id: 'abortion-care-4', topic: 'abortion-care', stem: 'Which patient has a labeled contraindication to mifepristone with misoprostol at 6 weeks?', choices: ['Mild asthma on inhaled budesonide', 'Two earlier cesareans', 'Age 16', 'Prednisone 20 mg daily for lupus', 'BMI 41'], answer: 3, why: 'Mifepristone blocks the glucocorticoid receptor, so long-term systemic corticosteroid therapy and adrenal failure are contraindications. Inhaled steroid, a uterine scar at 6 weeks, age and body size are not on the list.', src: ['ea-label', 'ea-aafp21'] },
  { id: 'abortion-care-5', topic: 'abortion-care', stem: 'Two weeks after a medication abortion a woman feels well with light spotting. A scan done elsewhere reports a 14 mm mixed endometrium with some flow and no sac. What do you advise?', choices: ['Urgent aspiration for retained tissue', 'Antibiotics for endometritis', 'No treatment: this is a normal finding', 'Methotrexate', 'Hysteroscopy this week'], answer: 2, why: 'A thick, mixed stripe or Doppler flow alone does not mean an incomplete abortion; symptoms decide. Aspiration is for heavy bleeding, infection or a remaining sac, and she has no sign of infection.', src: ['ea-aafp21'] },
  { id: 'abortion-care-6', topic: 'abortion-care', stem: 'A patient asks whether an earlier abortion raises her risk of breast cancer or infertility. What does the evidence say?', choices: ['Both rise after two abortions', 'Breast cancer rises, fertility does not', 'Neither rises', 'It has not been studied'], answer: 2, why: 'The National Academies review (2018) found no increase in breast cancer, secondary infertility, depression or anxiety. The one association it noted was very preterm first birth, related to the number of earlier abortions.', src: ['ea-nasem'] },
);
cards('abortion-care', [
  ['FDA-labeled regimen', 'Mifepristone 200 mg by mouth, then misoprostol 800 mcg buccally 24 to 48 hours later, through 70 days.'],
  ['Mifepristone mechanism', 'Blocks the progesterone receptor (and the glucocorticoid receptor).'],
  ['Misoprostol mechanism', 'Prostaglandin E1 analog: contracts the uterus and opens the cervix.'],
  ['Success at 49 days or less; at 64 to 70 days', '98.1%; 92.7%.'],
  ['Heavy bleeding that needs care', 'Two thick full-size pads an hour for two hours in a row.'],
  ['Major complications overall', '0.23%: tablets 0.31%, first-trimester aspiration 0.16%, later 0.41%.'],
  ['WHO: suction until; D&E from', 'Below 14 weeks; 14 weeks and later.'],
  ['Sepsis without fever after abortion', 'Clostridial toxic shock: weakness, tachycardia, very high white count, hypotension.'],
  ['Antibiotic prophylaxis', 'Yes for aspiration and D&E. No for tablets.'],
]);
cases.push(
  { id: 'case-abortion-care-1', topic: 'abortion-care', title: 'The bleed at midnight', setting: 'Emergency department', steps: [
    { prompt: 'A 22-year-old says she took mifepristone two days ago and misoprostol at 6 pm. She has passed clots and is frightened.', data: [{ label: 'BP', value: '116/74 mmHg' }, { label: 'Pulse', value: '92/min' }, { label: 'Pads', value: '4 in 6 hours' }, { label: 'Temp', value: '37.9 °C' }], choices: [
      { text: 'Emergency aspiration for heavy bleeding', feedback: 'She is stable and below the bleeding limit.' },
      { text: 'Expected course: observe, treat pain, recheck', correct: true, feedback: 'Right. Heavy bleeding peaks in the first 3 to 5 hours, and a brief low fever is a misoprostol effect.' },
      { text: 'Broad-spectrum antibiotics', feedback: 'A few hours of low fever on the misoprostol day is not infection.' },
    ] },
    { prompt: 'Which question matters most now?', choices: [
      { text: 'Was the pregnancy seen in the uterus?', correct: true, feedback: 'Right. If not, ectopic remains open.' },
      { text: 'Who prescribed the tablets?', feedback: 'It does not change medical care.' },
      { text: 'Has she had an abortion before this one?', feedback: 'Not relevant to tonight.' },
    ] },
    { prompt: 'She had a scan at 6 weeks with a yolk sac in the uterus. Two hours later:', data: [{ label: 'BP', value: '92/54 mmHg', flag: 'low' }, { label: 'Pulse', value: '124/min', flag: 'high' }, { label: 'Pads', value: '3 in the last hour', flag: 'high' }, { label: 'Hemoglobin', value: '8.1 g/dL', flag: 'low' }], choices: [
      { text: 'A second misoprostol dose and home rest', feedback: 'She is in hemorrhagic shock.' },
      { text: 'Methotrexate', feedback: 'No role in uterine bleeding.' },
      { text: 'Fluids, blood on hand, uterine aspiration', correct: true, feedback: 'Right. This is the 1% who need emptying of the uterus for bleeding. The care equals that of a heavy miscarriage.' },
    ] },
    { prompt: 'Aspiration stops the bleeding. She asks about contraception.', choices: [
      { text: 'Wait six weeks for any method', feedback: 'Ovulation can return within weeks.' },
      { text: 'Any method can start today, IUD included', correct: true, feedback: 'Right. An IUD can go in at the end of an aspiration when there is no infection.' },
      { text: 'Only condoms until her next normal period', feedback: 'There is no medical reason.' },
    ] },
  ], takeaway: 'Count pads and vital signs, not fear. Ask where the pregnancy was. Treat hemorrhage as hemorrhage.', src: ['ea-label', 'ea-aafp21', 'ea-who'] },
  { id: 'case-abortion-care-2', topic: 'abortion-care', title: 'An adolescent, and a date that does not fit', setting: 'Family planning visit', steps: [
    { prompt: 'A 16-year-old requests a medication abortion. Her last period was "about two months ago" and she stopped pills in that month. She has an ache on the right.', choices: [
      { text: 'Prescribe by her dates', feedback: 'Recent hormones, an unsure date and pain each call for a scan.' },
      { text: 'Ultrasound first', correct: true, feedback: 'Right. Date and location are both uncertain.' },
      { text: 'Serum hCG, and prescribe if it is under 100,000', feedback: 'hCG dates poorly and never locates.' },
    ] },
    { prompt: 'Scan: 3.0 cm crown-rump length in the uterus with cardiac activity, no adnexal mass.', data: [{ label: 'Gestation by CRL', value: 'about 9+6 weeks (69 days)' }, { label: 'Hemoglobin', value: '9.2 g/dL', flag: 'low' }], choices: [
      { text: 'Tablets are no longer on label', feedback: 'The label runs through 70 days.' },
      { text: 'Only an induction abortion is possible at this stage', feedback: 'That is for later gestation.' },
      { text: 'Tablets or aspiration; anemia favors aspiration', correct: true, feedback: 'Right. A hemoglobin under 10 g/dL is a relative reason to avoid tablets.' },
    ] },
    { prompt: 'Which step about the setting is correct?', choices: [
      { text: 'Check state law on gestation, minors and waiting time', correct: true, feedback: 'Right. In Florida, for example, the limit is 6 weeks with listed exceptions. Refer promptly if the service is not available where she is.' },
      { text: 'Law is the same in every state', feedback: 'It differs widely and changes.' },
      { text: 'Law matters only for procedures, so tablets are exempt', feedback: 'It covers tablets too.' },
    ] },
    { prompt: 'She has aspiration in a state where it is available. What prophylaxis?', choices: [
      { text: 'Rh immune globulin whatever the type', feedback: 'Not routine before 12 weeks.' },
      { text: 'Preoperative antibiotic', correct: true, feedback: 'Right. It is recommended for every uterine procedure.' },
      { text: 'Antibiotics for ten days after', feedback: 'Prophylaxis is given before or during the procedure.' },
    ] },
    { prompt: 'Before she leaves, what else belongs in the visit?', choices: [
      { text: 'A psychiatric referral for everyone', feedback: 'Abortion does not raise the risk of depression or anxiety.' },
      { text: 'Nothing: follow-up is always required in person', feedback: 'WHO sees no medical need for a routine visit after an uncomplicated abortion.' },
      { text: 'A private talk on safety, coercion and contraception', correct: true, feedback: 'Right. She is 16: see her alone, and know the reporting rules where you work.' },
    ] },
  ], takeaway: 'Date it, locate it, check the hemoglobin and the law, and use the visit to protect a young patient.', src: ['ea-aafp21', 'ea-label', 'ea-florida', 'ea-who', 'ea-nasem'] },
);

/* ─────────────────────────── topic 5: trophoblastic disease ─────────────────────────── */
topics.push({
  id: 'gtd', name: 'Molar pregnancy and trophoblastic neoplasia', short: 'Molar', pillar: 'early', hue: 280, icon: 'Dna',
  oneLiner: 'Too much father, not enough mother: a placenta that overgrows, a hormone that tracks it, and a cancer that is nearly always cured.',
  bigIdeas: [
    'Complete mole: all chromosomes from the father, no fetus. Partial mole: one maternal and two paternal sets, sometimes with a fetus.',
    'hCG is the tumor marker. After evacuation the curve decides everything; you rarely need tissue to diagnose neoplasia.',
    'Neoplasia follows about 16% of complete and 4% of partial moles. After hCG is normal the risk drops to 0.35% and 0.03%.',
    'A complete mole needs six monthly normal tests; a partial mole needs one more.',
    'The FIGO score, not the stage alone, chooses between one drug and several. Low-risk disease is cured in nearly every patient.',
    'Any woman with metastases, unexplained bleeding or strange neurology after a pregnancy deserves one hCG test.',
  ],
  tools: ['mole-genetics', 'mole-followup', 'gtn-score'],
  facts: [
    { title: 'Definitions', body: '- Gestational trophoblastic disease (GTD): every abnormal growth of placental trophoblast.\n- Hydatidiform mole: the premalignant form, complete or partial.\n- Gestational trophoblastic neoplasia (GTN): the malignant forms, which are invasive mole, choriocarcinoma, placental site and epithelioid trophoblastic tumors.\n- p57: a protein made only from the maternal gene copy, so its absence marks a complete mole.\n- Theca lutein cysts: ovarian cysts driven by very high hCG.', src: ['ea-figo25', 'ea-joyce'] },
    { title: 'Complete mole: how it forms', body: 'An egg without working nuclear DNA is fertilized. In 80 to 90% one sperm duplicates (46,XX); in 10 to 20% two sperm enter (46,XX or 46,XY). All nuclear DNA is paternal. Paternal imprinting drives the placenta, so villi swell everywhere and no fetus forms.', src: ['ea-joyce'] },
    { title: 'Partial mole: how it forms', body: 'A normal egg is fertilized by two sperm in more than 95% of cases, giving 69 chromosomes (XXX, XXY or XYY). Maternal genes are present, so a fetus can start and p57 stains normally. Some villi swell, others look normal. The triploid fetus has multiple anomalies and growth restriction and does not survive.', src: ['ea-joyce', 'ea-figo25'] },
    { title: 'How common', body: 'Under 1 in 1,000 deliveries in the US, and about 11.5 in 1,000 in Indonesian series. Teenagers and women over 35 have twice the risk, and over 40 it is higher still. After one mole the chance of another is about 1%; repeated moles suggest an inherited NLRP7 or KHDC3L variant.', src: ['ea-figo25', 'ea-jco25'] },
    { title: 'Presentation, then and now', body: 'Now: first-trimester bleeding or a chance finding on scan. Mean age at diagnosis of complete mole fell from 12 to 9 weeks, so the classic picture (large uterus, hyperemesis, anemia, preeclampsia before 20 weeks, thyrotoxicosis) is rare. Preeclampsia before 20 weeks should still make you think of a mole.', src: ['ea-joyce'] },
    { title: 'Ultrasound and hCG', body: '- Complete: cystic, "snowstorm" cavity, no fetal parts; hCG often over 100,000 mIU/mL; ultrasound finds about 88%\n- Partial: thick placenta with scattered cysts, sometimes a fetus; hCG usually under 100,000; ultrasound finds about 56%\nHistology of the tissue makes the diagnosis, so send tissue from every aspiration for loss that looks unusual.', src: ['ea-joyce', 'ea-figo25'] },
    { title: 'Evacuation', body: 'Suction under ultrasound guidance, with oxytocin running and blood available. Check blood count, type, hCG, and thyroid function when hCG is very high. Avoid medical induction and hysterotomy. Hysterectomy with the ovaries left is an option when childbearing is complete, but hCG must still be followed. Rh immune globulin is given to RhD-negative patients.', src: ['ea-figo25'] },
    { title: 'hCG follow-up after a mole', body: 'Test every 1 to 2 weeks until normal. Then:\n- Complete mole: monthly for 6 months\n- Partial mole: one confirming test 1 month later\nUse reliable contraception during follow-up; hormonal methods are safe. Risk of neoplasia after normal hCG: 0.35% (64 of 18,357) after complete and 0.03% (5 of 14,864) after partial mole.', src: ['ea-figo25', 'ea-albright'], varies: true, updated: 'Updated 2025' },
    { title: 'When follow-up becomes neoplasia (FIGO)', body: 'Any one:\n- hCG plateau: four values over at least 3 weeks (days 1, 7, 14, 21)\n- hCG rise: three weekly values in a row (days 1, 7, 14)\n- Choriocarcinoma on histology\nThen stage: pelvic exam, chest X-ray, pelvic Doppler ultrasound, and wider imaging if the chest film is abnormal. First repeat the pregnancy test logic: exclude a new pregnancy.', src: ['ea-figo25', 'ea-jco25'] },
    { title: 'FIGO stage and score', body: 'Stage I uterus only; II adnexa or vagina; III lungs; IV any other site. The score adds eight factors (age, last pregnancy, interval, hCG, tumor size, site and number of metastases, earlier chemotherapy).\n- 0 to 6: low risk\n- 7 or more: high risk\n- 13 or more: ultra-high risk\nWrite it as stage and score, for example III:9.', src: ['ea-figo25'] },
    { title: 'Low-risk treatment', body: 'One drug: methotrexate with folinic acid, or dactinomycin. In a phase III trial with full methotrexate dosing, complete response was 88% with methotrexate and 79% with dactinomycin (not significantly different). About 30% need a second drug. After normal hCG give 2 to 3 more cycles. Overall cure is close to 100%. For scores of 5 or 6 with metastases, choriocarcinoma or very high hCG, consider several drugs from the start.', src: ['ea-figo25', 'ea-jco25'], updated: 'Updated 2025' },
    { title: 'High-risk treatment', body: 'EMA-CO: etoposide, methotrexate, dactinomycin, then cyclophosphamide and vincristine (Oncovin). Survival is over 90%. With a score of 13 or more, start with 1 to 3 weekly low-dose courses of etoposide and cisplatin: full treatment at once can cause fatal bleeding from metastases. After several-drug failure, PD-1 blockade (pembrolizumab) gives responses in about 70%. Avelumab after one failed drug reached 53%.', src: ['ea-figo25', 'ea-jco25'], updated: 'Updated 2025' },
    { title: 'After treatment, and the next baby', body: 'hCG monthly for at least 12 months, with contraception for that year. Fertility and later children are usually unaffected. In a new pregnancy scan at 6 to 7 weeks and check hCG about 6 weeks after it ends. A mole beside a normal twin: 40 to 60% of continued pregnancies end in a live birth, and the neoplasia risk is higher (27 to 46%).', src: ['ea-figo25', 'ea-jco25'] },
  ],
  traps: [
    'Biopsying a metastasis in suspected neoplasia. These lesions bleed, and hCG already makes the diagnosis.',
    'Stopping hCG tests after hysterectomy for a mole. Metastatic disease can still appear.',
    'Expecting a "snowstorm" at 8 weeks. Early moles often look like an ordinary loss; histology finds them.',
    'Letting her conceive during follow-up: the new hCG hides a relapse.',
    'Forgetting that choriocarcinoma can follow a normal birth. Ask when the last pregnancy ended, however it ended.',
    'Reading p57-negative as partial mole. p57 is lost in the complete mole.',
  ],
});
questions.push(
  { id: 'gtd-1', topic: 'gtd', stem: 'Tissue from a 10-week aspiration shows swollen villi. p57 staining is absent in villous stroma and cytotrophoblast. What is the most likely karyotype and origin?', choices: ['69,XXY, two sperm and one egg', '46,XX, all paternal', '45,X, maternal', '46,XX, one set from each parent'], answer: 1, why: 'p57 is made from the maternal copy only, so its absence means no maternal genome: a complete mole, most often one duplicated sperm giving 46,XX. A partial mole is triploid and keeps p57. Turner and normal conceptions both carry maternal DNA.', src: ['ea-joyce'] },
  { id: 'gtd-2', topic: 'gtd', stem: 'After evacuation of a complete mole hCG is 4,100, 4,000, 4,200 and 4,050 mIU/mL on days 1, 7, 14 and 21. A new pregnancy is excluded. What is the diagnosis?', choices: ['Normal regression', 'Laboratory interference', 'Trophoblastic neoplasia by plateau', 'Partial mole', 'Retained tissue; repeat in a month'], answer: 2, why: 'Four values over three weeks without a fall meet the FIGO plateau criterion, so she is staged and scored now. Regression would show a steady fall. Waiting a month delays treatment, and no biopsy is required.', src: ['ea-figo25'] },
  { id: 'gtd-3', topic: 'gtd', stem: 'A 26-year-old had a partial mole evacuated. hCG became normal at 7 weeks. What follow-up does FIGO (2025) advise now?', choices: ['One more hCG at 1 month', 'Monthly hCG for 6 months', 'Monthly hCG for 12 months', 'Weekly hCG for 3 months'], answer: 0, why: 'After a partial mole one confirming normal value a month later is enough, because neoplasia then follows in only 0.03%. Six months is the rule for a complete mole, and twelve months is for treated neoplasia.', src: ['ea-figo25', 'ea-albright'] },
  { id: 'gtd-4', topic: 'gtd', stem: 'A 42-year-old has neoplasia 8 months after a term birth. hCG is 45,000, the uterine tumor is 5 cm, and there are 3 lung metastases. No earlier chemotherapy. What are her FIGO score and treatment?', choices: ['6: methotrexate alone', '8: hysterectomy alone', '14: supportive care', '4: dactinomycin alone', '10: EMA-CO'], answer: 4, why: 'Age 1, term pregnancy 2, interval 2, hCG 2, size 2, lung 0, one to four metastases 1: total 10, which is high risk and needs several drugs. Single-agent treatment is for scores up to 6, and even a score over 13 is treated for cure.', src: ['ea-figo25'] },
  { id: 'gtd-5', topic: 'gtd', stem: 'During follow-up after a complete mole, which contraceptive advice is right?', choices: ['Avoid all hormones until hCG is normal', 'Hormonal methods are safe and useful', 'None is needed for 3 months', 'Only condoms can be used'], answer: 1, why: 'FIGO considers hormonal contraception safe during molar follow-up. Reliable contraception matters because a new pregnancy would hide a relapse. Barrier methods alone fail more often.', src: ['ea-figo25'] },
  { id: 'gtd-6', topic: 'gtd', stem: 'Five months after a normal birth a woman has cough with blood, several round lung nodules and irregular vaginal bleeding. Which test comes first?', choices: ['Bronchoscopy with biopsy', 'CA-125', 'Sputum culture for tuberculosis', 'Serum hCG'], answer: 3, why: 'Choriocarcinoma can follow a term birth and spreads early to the lungs. A high hCG with this picture makes the diagnosis without a biopsy, which risks heavy bleeding. CA-125 and cultures would delay a curable cancer.', src: ['ea-figo25', 'ea-jco25'] },
);
cards('gtd', [
  ['Complete mole genetics', 'Diploid, all paternal: 46,XX from one duplicated sperm in 80 to 90%, or two sperm.'],
  ['Partial mole genetics', 'Triploid (69), one maternal and two paternal sets; two sperm in more than 95%.'],
  ['p57 staining', 'Absent in complete mole, present in partial mole and in non-molar loss.'],
  ['Neoplasia after a mole', 'Complete 15.7%, partial 4%.'],
  ['hCG plateau (FIGO)', 'Four values over at least 3 weeks: days 1, 7, 14, 21.'],
  ['hCG rise (FIGO)', 'Three weekly values in a row: days 1, 7, 14.'],
  ['Follow-up once hCG is normal', 'Complete: monthly for 6 months. Partial: one more at 1 month. Treated neoplasia: 12 months.'],
  ['FIGO score cut-offs', '0 to 6 low, 7 or more high, 13 or more ultra-high risk.'],
  ['EMA-CO', 'Etoposide, methotrexate, dactinomycin; cyclophosphamide, vincristine. For high-risk disease.'],
  ['Chance of another mole', 'About 1% after one. Scan the next pregnancy at 6 to 7 weeks.'],
]);
cases.push(
  { id: 'case-gtd-1', topic: 'gtd', title: 'A loss that was not ordinary', setting: 'Early pregnancy unit', steps: [
    { prompt: 'A 17-year-old, 9 weeks by dates, has bleeding and severe nausea. The scan shows a cystic, echogenic cavity without an embryo.', data: [{ label: 'hCG', value: '210,000 mIU/mL', flag: 'high' }, { label: 'BP', value: '118/70 mmHg' }], choices: [
      { text: 'Mifepristone and misoprostol', feedback: 'Medical induction is not advised for a mole.' },
      { text: 'Suction evacuation with tissue to pathology', correct: true, feedback: 'Right. Suction under ultrasound, oxytocin, and histology with p57.' },
      { text: 'Rescan in 10 days to look for an embryo', feedback: 'The picture and hCG already point to a mole.' },
    ] },
    { prompt: 'What do you check before anesthesia?', choices: [
      { text: 'Thyroid function, blood count, type and screen', correct: true, feedback: 'Right. Very high hCG stimulates the TSH receptor, and evacuation can bleed.' },
      { text: 'Brain MRI', feedback: 'No neurological sign, and neoplasia has not been diagnosed.' },
      { text: 'Karyotype of both parents and of the tissue', feedback: 'It does not change today’s care.' },
    ] },
    { prompt: 'Pathology: complete mole, p57 absent. Which plan?', choices: [
      { text: 'One hCG in a month', feedback: 'That is the partial mole rule, and only after normalization.' },
      { text: 'Single-agent chemotherapy now, before hCG has fallen', feedback: 'About 84% of complete moles need none.' },
      { text: 'hCG every 1 to 2 weeks to normal, then monthly for 6', correct: true, feedback: 'Right, with reliable contraception.' },
    ] },
    { prompt: 'Weekly values:', data: [{ label: 'Week 1 to 4', value: '32,000, 6,100, 1,900, 700' }, { label: 'Week 5 to 7', value: '1,150, 1,900, 3,300', flag: 'high' }], choices: [
      { text: 'Normal variation', feedback: 'hCG should fall steadily.' },
      { text: 'Trophoblastic neoplasia by a sustained rise', correct: true, feedback: 'Right. The values rise over three weekly tests in a row. Exclude a new pregnancy by scan, then stage.' },
      { text: 'Residual tissue; repeat the curettage first', feedback: 'FIGO advises against routine second curettage: results are uncertain.' },
    ] },
    { prompt: 'Score: age 0, mole 0, interval 0, hCG 1, no mass 3 cm or over, no metastases. Total 1.', choices: [
      { text: 'EMA-CO', feedback: 'For a score of 7 or more.' },
      { text: 'Hysterectomy with the ovaries left', feedback: 'She is 17, and one drug cures almost everyone.' },
      { text: 'Methotrexate with folinic acid', correct: true, feedback: 'Right. Cure approaches 100%, and later pregnancies are usually normal.' },
    ] },
  ], takeaway: 'Evacuate by suction, read the curve, call a sustained rise what it is, and one drug saves both her life and her fertility.', src: ['ea-figo25', 'ea-joyce', 'ea-albright'] },
  { id: 'case-gtd-2', topic: 'gtd', title: 'Seizure after a birth', setting: 'Emergency department', steps: [
    { prompt: 'A 33-year-old had a normal birth 14 months ago. She has headaches, a first seizure and irregular bleeding. CT shows a hemorrhagic brain mass.', choices: [
      { text: 'Brain biopsy today for histology', feedback: 'Trophoblastic metastases bleed. Do the blood test first.' },
      { text: 'Serum hCG', correct: true, feedback: 'Right. One cheap test separates a curable cancer from the rest.' },
      { text: 'Lumbar puncture', feedback: 'Dangerous with a mass, and not the key test.' },
    ] },
    { prompt: 'hCG is 380,000. Imaging: 6 cm uterine mass, 9 lung nodules, one brain lesion.', data: [{ label: 'Age', value: '33' }, { label: 'Last pregnancy', value: 'term, 14 months ago' }, { label: 'hCG', value: '380,000 mIU/mL', flag: 'high' }], choices: [
      { text: 'Score 10, stage III', feedback: 'Brain metastasis makes it stage IV, and the points are higher.' },
      { text: 'Score 6, stage IV', feedback: 'That undercounts interval, hCG and metastases.' },
      { text: 'Score 20, stage IV', correct: true, feedback: 'Right. Term 2, interval over 12 months 4, hCG over 100,000 4, size 2, brain 4, more than 8 metastases 4: total 20.' },
    ] },
    { prompt: 'How do you start treatment?', choices: [
      { text: 'Low-dose etoposide and cisplatin induction', correct: true, feedback: 'Right. At 13 or more, gentle weekly induction lowers the risk of fatal bleeding before EMA-CO or EP/EMA.' },
      { text: 'Methotrexate alone, adding drugs if it fails', feedback: 'One drug fails here.' },
      { text: 'Palliative care', feedback: 'Survival of 80 to 85% is reported even in this group.' },
    ] },
    { prompt: 'She reaches normal hCG and finishes consolidation. Her toddler is well. What next?', choices: [
      { text: 'No more tests', feedback: 'Most relapses happen in the first year.' },
      { text: 'Monthly hCG for 12 months with contraception', correct: true, feedback: 'Right. Then an early scan in any new pregnancy, and hCG after it.' },
      { text: 'Yearly brain MRI only, as the brain was involved', feedback: 'hCG is the more sensitive marker.' },
    ] },
  ], takeaway: 'Metastases plus a past pregnancy means hCG first, needle never. Even a score of 20 is treated to cure.', src: ['ea-figo25', 'ea-jco25'] },
);

/* ─────────────────────────── export ─────────────────────────── */
export const DOMAIN: Domain = {
  sources: SOURCES, topics, questions, flashcards, cases,
  notConfirmed: [
    'Ectopic pregnancy: contraindications, regimens, implantation sites other than the French register, and expectant-care success come from a hosted copy of the ACOG tubal ectopic bulletin (February 2018 printing); the current printing is No. 193 and the text is copyrighted.',
    'Early loss: the 2013 diagnostic criteria were read as restated by the AAFP review and the 2024 radiology lexicon, not in the original journal text.',
    'Early dating: the crown-rump formula and the sac plus 30 days rule were read on a calculator page that quotes the 1975 paper; the sac rule has no primary source there and is only an estimate.',
    'Molar follow-up tool: FIGO defines a plateau by four values over three weeks without giving a percentage; the tool uses a band of 10% around the first value as its own working definition.',
    'Rh immune globulin before 12 weeks: the ACOG 2024 update was read as abstract and through the 2026 ASRM statement that adopts it. Neither states a rule for ectopic pregnancy before 12 weeks, so local policy applies.',
    'Mifepristone program: status is confirmed to August 2026 from a university litigation tracker; court or FDA action after that date was not found.',
    'WHO abortion recommendations were read in the 2022 summary; the August 2025 second edition states that only the remarks to recommendation 22 changed.',
  ],
};
