import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in obgyn-work/verified-cn.md. */
const SOURCES: Source[] = [
  { id: 'cn-mec', label: 'CDC. U.S. Medical Eligibility Criteria for Contraceptive Use, 2024: summary chart', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usmec/summary-contraceptive.html' },
  { id: 'cn-mecnew', label: 'CDC. U.S. Medical Eligibility Criteria 2024: changes from 2016', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usmec/changes-from-2016.html' },
  { id: 'cn-spr', label: 'CDC. U.S. Selected Practice Recommendations for Contraceptive Use, 2024. MMWR Recomm Rep 2024', year: 2024, url: 'https://www.cdc.gov/mmwr/volumes/73/rr/rr7303a1.htm', note: 'IUD and implant sections read here; other chapters on the CDC pages listed separately' },
  { id: 'cn-sprpreg', label: 'CDC SPR 2024: How to be reasonably certain that a patient is not pregnant', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/not-pregnant.html' },
  { id: 'cn-sprchc', label: 'CDC SPR 2024: Combined hormonal contraceptives', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/combined-hormonal-contraceptives.html' },
  { id: 'cn-sprpop', label: 'CDC SPR 2024: Progestin-only pills', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/progestin-only-pills.html' },
  { id: 'cn-sprdmpa', label: 'CDC SPR 2024: Injectables', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/injectables.html' },
  { id: 'cn-sprec', label: 'CDC SPR 2024: Emergency contraception', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/emergency-contraception.html' },
  { id: 'cn-sprperm', label: 'CDC SPR 2024: Permanent contraception', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/permanent-contraception.html' },
  { id: 'cn-sprexam', label: 'CDC SPR 2024: Examinations and tests needed before initiation', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/tests-before-contraception.html' },
  { id: 'cn-sprbleed', label: 'CDC SPR 2024: Management of bleeding irregularities', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/bleeding-irregularities-contraception.html' },
  { id: 'cn-sprstop', label: 'CDC SPR 2024: When contraception is no longer needed', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/contraception-not-needed.html' },
  { id: 'cn-sprsdm', label: 'CDC SPR 2024: Standard Days Method', year: 2024, url: 'https://www.cdc.gov/contraception/hcp/usspr/standard-days-method.html' },
  { id: 'cn-cdcfail', label: 'CDC. Contraception and birth control methods: typical-use failure rates from Contraceptive Technology, 22nd edition, 2023', year: 2024, url: 'https://www.cdc.gov/contraception/about/index.html' },
  { id: 'cn-trussell', label: 'Trussell J. Contraceptive failure in the United States. Contraception 2011', year: 2011, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3638209/', note: 'used for perfect use, withdrawal, no method and continuation' },
  { id: 'cn-choice', label: 'Winner B and others. Effectiveness of long-acting reversible contraception (CHOICE). N Engl J Med 2012', year: 2012, url: 'https://doi.org/10.1056/NEJMoa1110855', note: 'abstract' },
  { id: 'cn-lidegaard', label: 'Lidegaard O and others. Risk of venous thromboembolism from use of oral contraceptives: Danish cohort study. BMJ 2011', year: 2011, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3202015' },
  { id: 'cn-ema', label: 'European Medicines Agency. Benefits of combined hormonal contraceptives continue to outweigh risks, 2014', year: 2014, url: 'https://www.ema.europa.eu/en/news/benefits-combined-hormonal-contraceptives-chcs-continue-outweigh-risks-chmp-endorses-prac-recommendation' },
  { id: 'cn-asrmvte', label: 'ASRM Practice Committee. Combined hormonal contraception and the risk of venous thromboembolism, 2016', year: 2016, url: 'https://www.asrm.org/practice-guidance/practice-committee-documents/combined-hormonal-contraception-and-the-risk-of-venous-thromboembolism-a-guideline-2016/' },
  { id: 'cn-morch', label: 'Morch LS and others. Contemporary hormonal contraception and the risk of breast cancer. N Engl J Med 2017', year: 2017, url: 'https://doi.org/10.1056/NEJMoa1700732', note: 'abstract' },
  { id: 'cn-rcgp', label: 'NEJM Journal Watch summary of the Royal College of General Practitioners oral contraception study (Iversen 2017)', year: 2017, url: 'https://clinician.nejm.org/nejm-jw.NA43813', note: 'summary, without confidence intervals' },
  { id: 'cn-stroke', label: 'Sacco S and others. Hormonal contraceptives and risk of ischemic stroke in women with migraine: European consensus. J Headache Pain 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5662520/' },
  { id: 'cn-newmeth', label: 'Review of newer contraceptives: Slynd, Annovera, Twirla and Phexxi. Curr Obstet Gynecol Rep 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9255890' },
  { id: 'cn-twirla', label: 'FDA label: Twirla (levonorgestrel and ethinyl estradiol patch), June 2026', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/204017s009lbl.pdf' },
  { id: 'cn-zafemy', label: 'FDA label: Zafemy (norelgestromin and ethinyl estradiol patch), read on Drugs.com', year: 2025, url: 'https://www.drugs.com/pro/zafemy.html' },
  { id: 'cn-annovera', label: 'FDA label: Annovera (segesterone acetate and ethinyl estradiol ring), September 2026', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=eb18194f-2021-41fa-8bdf-31e0c0eb646b' },
  { id: 'cn-nextstellis', label: 'FDA label: Nextstellis (drospirenone and estetrol)', year: 2023, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c5270073-d083-4109-ae4b-156986175e0a' },
  { id: 'cn-opill', label: 'Over-the-counter contraceptives: spotlight on daily oral norgestrel. Cleve Clin J Med 2025', year: 2025, url: 'https://www.ccjm.org/content/92/9/572' },
  { id: 'cn-depo', label: 'FDA label: Depo-Provera CI, December 2025', year: 2025, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/020246s074lbl021583s045lbl.pdf' },
  { id: 'cn-roland', label: 'Roland N and others. Use of progestogens and the risk of intracranial meningioma. BMJ 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10966896' },
  { id: 'cn-tirz', label: 'Eli Lilly medical information: Zepbound and oral contraceptives, quoting the 2026 label', year: 2026, url: 'https://www.lilly.com/hcp/medical-information/answers/can-zepbound-tirzepatide-be-used-with-oral-contraceptives-or-hormone-replacement-therapy-211019' },
  { id: 'cn-aap25', label: 'American Academy of Pediatrics: updated guidance on contraception for adolescents, June 2025', year: 2025, url: 'https://www.healthychildren.org/English/news/Pages/AAP-offers-updated-guidance-on-contraception-counseling-and-care.aspx', note: 'news release; the policy statement was not read in full' },
  { id: 'cn-kff', label: 'KFF. Minors\' ability to consent to contraception and abortion services, August 2025', year: 2025, url: 'https://www.kff.org/womens-health-policy/issue-brief/minors-ability-to-consent-to-contraception-and-abortion-services/' },
  { id: 'cn-nexplanon', label: 'FDA label: Nexplanon (etonogestrel implant), May 2026', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=487f8a62-e142-457c-97cc-2e398fde7594' },
  { id: 'cn-miudella', label: 'FDA label: Miudella (copper intrauterine system), May 2026', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=4a75ebac-a765-460d-bb6a-9fbabb0b927d' },
  { id: 'cn-paragard', label: 'FDA label: Paragard (copper T 380A), June 2024', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/018680s074lbl.pdf' },
  { id: 'cn-mirena', label: 'FDA label: Mirena (levonorgestrel 52 mg), read on Drugs.com', year: 2022, url: 'https://www.drugs.com/pro/mirena.html' },
  { id: 'cn-duration', label: 'Bedsider Providers. How long are IUDs and implants effective? November 2026', year: 2026, url: 'https://providers.bedsider.org/clinical-scenarios/clinical-scenarios-how-long-are-iuds-and-implants-effective/' },
  { id: 'cn-acogpain', label: 'ACOG Clinical Consensus on pain management for in-office uterine and cervical procedures, May 2025', year: 2025, url: 'https://www.contemporaryobgyn.net/view/pain-management-guidance-for-in-office-uterine-cervical-procedures-updated-by-acog', note: 'read in a news summary; the consensus itself was not opened' },
  { id: 'cn-euras', label: 'Heinemann K and others. Risk of uterine perforation with intrauterine devices (EURAS-IUD). Contraception 2015', year: 2015, url: 'https://doi.org/10.1016/j.contraception.2015.01.007', note: 'abstract' },
  { id: 'cn-averbach', label: 'Averbach SH and others. Expulsion of intrauterine devices after postpartum placement: meta-analysis. Am J Obstet Gynecol 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7395881' },
  { id: 'cn-strings', label: 'Overcoming LARC complications: 7 case challenges. OBG Management', year: 2017, url: 'https://www.mdedge.com/content/overcoming-larc-complications-7-case-challenges/page/0/2', note: 'expert review' },
  { id: 'cn-deep', label: 'Society of Family Planning. Management and removal of deep and nonpalpable contraceptive implants, August 2026', year: 2026, url: 'https://societyfp.org/wp-content/uploads/2026/08/SFP-Committee-Statement_Management-and-removal-of-deep-and-nonpalpable-contraceptive-implants_2026.pdf' },
  { id: 'cn-turok', label: 'Turok DK and others. Levonorgestrel versus copper intrauterine devices for emergency contraception. N Engl J Med 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7983017' },
  { id: 'cn-glasier', label: 'Glasier AF and others. Ulipristal acetate versus levonorgestrel for emergency contraception. Lancet 2010', year: 2010, url: 'https://doi.org/10.1016/S0140-6736(10)60101-8', note: 'abstract' },
  { id: 'cn-brache', label: 'Brache V and others. Ulipristal acetate prevents ovulation more effectively than levonorgestrel. Contraception 2013', year: 2013, url: 'https://doi.org/10.1016/j.contraception.2013.05.010', note: 'abstract' },
  { id: 'cn-ecreview', label: 'Review of how emergency contraceptive pills act, with conception by day of the cycle', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4447791' },
  { id: 'cn-wilcox95', label: 'Wilcox AJ and others. Timing of sexual intercourse in relation to ovulation. N Engl J Med 1995', year: 1995, url: 'https://doi.org/10.1056/NEJM199512073332301', note: 'abstract' },
  { id: 'cn-wilcox00', label: 'Wilcox AJ and others. The timing of the fertile window in the menstrual cycle. BMJ 2000', year: 2000, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC27529' },
  { id: 'cn-ella', label: 'FDA label: ella (ulipristal acetate)', year: 2021, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=c775958f-9ea3-4a5c-9915-794d844e4024' },
  { id: 'cn-edelman', label: 'Edelman AB and others. Double dosing levonorgestrel emergency contraception for individuals with obesity. Obstet Gynecol 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9205298' },
  { id: 'cn-fsrhec', label: 'FSRH Guideline: Emergency contraception, 2017, amended 2023', year: 2023, url: 'https://cosrh.org/Common/Uploaded%20files/documents/fsrh-guideline-emergency-contraception03dec2020-amendedjuly2023-11jul.pdf' },
  { id: 'cn-crest', label: 'Peterson HB and others. The risk of pregnancy after tubal sterilization (CREST). Am J Obstet Gynecol 1996', year: 1996, url: 'https://doi.org/10.1016/s0002-9378(96)70658-0', note: 'abstract' },
  { id: 'cn-crestect', label: 'Peterson HB and others. The risk of ectopic pregnancy after tubal sterilization (CREST). N Engl J Med 1997', year: 1997, url: 'https://pubmed.ncbi.nlm.nih.gov/9052660/', note: 'summary of the paper' },
  { id: 'cn-schwarz', label: 'Schwarz EB and others. Pregnancy after tubal sterilization in the United States, 2002 to 2015. NEJM Evid 2024', year: 2024, url: 'https://doi.org/10.1056/EVIDoa2400023', note: 'abstract' },
  { id: 'cn-regret', label: 'Hillis SD and others. Poststerilization regret (CREST). Obstet Gynecol 1999', year: 1999, url: 'https://doi.org/10.1016/s0029-7844(98)00539-0', note: 'abstract' },
  { id: 'cn-salster', label: 'Salpingectomy versus tubal occlusion in laparoscopic sterilisation (SALSTER). Lancet Reg Health Eur 2024', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11838100/' },
  { id: 'cn-cfr', label: '42 CFR 441.253: Sterilization of a mentally competent individual aged 21 or older', year: 2026, url: 'https://www.law.cornell.edu/cfr/text/42/441.253' },
  { id: 'cn-aua26', label: 'Vasectomy: guidelines from the American Urological Association. Am Fam Physician 2026', year: 2026, url: 'https://www.aafp.org/pubs/afp/issues/2026/0900/practice-guidelines-vasectomy.html', note: 'summary, partly behind a paywall' },
];

const methods: Topic = {
  id: 'contra-methods', name: 'Choosing a method', short: 'Choosing', pillar: 'contraception', hue: 125, icon: 'Shield',
  oneLiner: 'Match the method to her health, her priorities and how much remembering she wants to do.',
  bigIdeas: [
    'Failure is mostly about remembering. The less a method asks of the user, the closer typical use comes to perfect use.',
    'Estrogen carries nearly all the serious risk: clots, stroke and infarction. Take the estrogen out and most women can use the method.',
    'The CDC categories run 1 to 4. The worst category among her conditions sets the method\'s category.',
    'Pregnancy and the weeks after birth together carry more clot risk than any contraceptive.',
    'Her priorities choose among the safe methods. Effectiveness is one of them, not the only one.',
  ],
  tools: ['mec-engine', 'failure-lab', 'clot-risk'],
  facts: [
    { title: 'Words to know', body: '- Typical use: failure in ordinary life, with missed pills and skipped condoms\n- Perfect use: failure when every instruction is followed\n- CHC: combined hormonal contraception (pill, patch, ring), an estrogen plus a progestin\n- POP: progestin-only pill\n- DMPA: depot medroxyprogesterone acetate, the injection\n- LARC: long-acting reversible contraception, meaning IUDs and the implant\n- MEC: medical eligibility criteria, the CDC safety chart', src: ['cn-trussell', 'cn-mec'] },
    { title: 'How each method works', body: '- Combined methods and DMPA stop ovulation\n- The implant stops ovulation and thickens cervical mucus\n- Hormonal IUDs thicken mucus and thin the lining. Many users still ovulate\n- Norethindrone and norgestrel pills rely mainly on mucus, which is why 3 hours matters\n- Drospirenone-only pills stop ovulation, which gives a 24-hour window\n- Copper is toxic to sperm\n- Condoms, diaphragms and gels stop sperm reaching the cervix', src: ['cn-sprpop', 'cn-spr'] },
    { title: 'First-year failure, typical use', body: '- Implant 0.1%, hormonal IUD 0.1 to 0.4%, copper IUD 0.8%\n- Vasectomy 0.15%, tubal surgery 0.5%\n- DMPA 4%\n- Pill, patch, ring 7%\n- External condom 13%, internal condom 21%\n- Diaphragm 17%, sponge 17%, cap 22%, spermicide 21%\n- Fertility awareness 2 to 23%\n- No method 85%', src: ['cn-cdcfail', 'cn-trussell'] },
    { title: 'What the CHOICE cohort showed', body: 'In 7,486 St. Louis women given any method free, unintended pregnancy ran at 4.55 per 100 participant-years with pill, patch or ring and 0.27 with an IUD or implant (adjusted hazard ratio 21.8, 95% CI 13.7 to 34.9). Pill, patch and ring users under 21 had almost twice the risk of older users. Age made no difference with an IUD, implant or DMPA.', src: ['cn-choice'] },
    { title: 'The four CDC categories', body: '- 1: no restriction\n- 2: benefits generally outweigh the risks. Use it\n- 3: risks usually outweigh the benefits. Only if nothing else is acceptable or available, with close follow-up\n- 4: unacceptable health risk. Do not use\nSome conditions carry two numbers, one for starting and one for continuing. With several conditions, begin from the worst category.', src: ['cn-mec', 'cn-mecnew'] },
    { title: 'Estrogen category 4: learn this list', body: '- Migraine with aura\n- BP 160/100 or higher, vascular disease, ischemic heart disease, stroke\n- Age 35 or more and 15 or more cigarettes a day (fewer than 15 is category 3)\n- Under 21 days after birth\n- Thrombophilia, or past clot with high recurrence risk\n- Lupus with positive or unknown antiphospholipid antibodies\n- Current breast cancer, decompensated cirrhosis, hepatocellular adenoma\n- Sickle cell disease, nephrotic syndrome, dialysis\n- Major surgery with prolonged immobilization', src: ['cn-mec'] },
    { title: 'What changed in the 2024 chart', body: '- Sickle cell disease: combined methods moved to 4, DMPA to 2 or 3\n- DMPA moved to 3 with thrombophilia or a high-risk past clot\n- Chronic kidney disease was added. Drospirenone pills are 4 with known hyperkalemia\n- Hormonal IUD, implant and progestin pills moved to 2 with hepatocellular adenoma and decompensated cirrhosis', src: ['cn-mecnew', 'cn-mec'], updated: 'Updated 2024' },
    { title: 'Clot risk in absolute numbers', body: 'Venous clots per 10,000 women in a year:\n- No hormones, not pregnant: 1 to 5\n- Combined pill with levonorgestrel or norethindrone: 5 to 7\n- Ring or norelgestromin patch: 6 to 12\n- Combined pill with drospirenone or desogestrel: 9 to 12\n- Pregnancy: 5 to 20\n- First 12 weeks after birth: 40 to 65\nRisk is highest in the first year of use. The hormonal IUD and progestin-only pill showed no rise.', src: ['cn-ema', 'cn-asrmvte', 'cn-lidegaard'], varies: true },
    { title: 'Migraine and stroke', body: 'Modeled ischemic strokes per 100,000 women aged 20 to 44 in a year: 2.5 with no migraine and no hormones, 5.9 with aura, and 36.9 with aura plus hormonal contraception. The evidence is graded low, but the direction is consistent. Ask what happens before the headache: zigzag lines, a spreading blind spot, numbness or trouble finding words lasting minutes is aura.', src: ['cn-stroke', 'cn-mec'] },
    { title: 'Cancer: both directions', body: '- Breast: relative risk 1.20 (95% CI 1.14 to 1.26) in current and recent users in Denmark, about 1 extra case for every 7,690 users in a year. The hormonal IUD gave 1.21\n- Endometrium and ovary: about one third less among women who ever used the combined pill (rate ratios 0.66 and 0.67)\n- Colorectal: rate ratio 0.81', src: ['cn-morch', 'cn-rcgp'] },
    { title: 'Benefits beyond contraception', body: '- Heavy bleeding: the 52 mg hormonal IUD is labeled for it, up to 5 years\n- Painful periods and endometriosis: hormonal methods are category 1, the copper IUD is 2\n- Iron deficiency: hormonal methods are category 1, the copper IUD is 2\n- Condoms are the only method that also blocks infection. Offer them with any other method', src: ['cn-mirena', 'cn-mec'] },
    { title: 'Patch, ring, gel and the newer pills', body: '- Both patches are contraindicated at BMI 30 or above. Twirla failed at 8.6 per 100 woman-years in that group against 3.5 at a normal BMI\n- Annovera: one ring for 13 cycles, 21 days in and 7 out. Over 2 hours out in total needs 7 days of backup\n- Nextstellis pairs estetrol with drospirenone. Avoid it in kidney disease\n- Phexxi gel goes in up to 1 hour before each act: 13.7% conceived over 7 cycles, and 20% had burning\n- Opill (norgestrel 0.075 mg) is sold without a prescription in the US', src: ['cn-twirla', 'cn-zafemy', 'cn-annovera', 'cn-nextstellis', 'cn-newmeth', 'cn-opill'], updated: 'Updated 2026' },
    { title: 'Fertility awareness', body: 'The fertile window is six days: the five before ovulation and ovulation day itself. Only about 30% of women have the whole window inside days 10 to 17. The Standard Days Method avoids unprotected sex on days 8 to 19 and fits cycles of 26 to 32 days. Two cycles outside that range in a year mean another method suits better.', src: ['cn-wilcox00', 'cn-sprsdm'] },
  ],
  traps: [
    'Calling every headache with nausea "migraine with aura" and refusing the pill. Aura is a specific, spreading neurologic symptom before the pain.',
    'Refusing all hormones after a clot. An implant, hormonal IUD or progestin pill is category 2.',
    'Assuming the patch or ring avoids clots because it skips the gut.',
    'Treating hypertension that is now controlled as solved. Combined methods stay category 3.',
    'Holding back an IUD because she is 16 or has never been pregnant.',
    'Steering every teenager to a long-acting method instead of asking what she wants.',
  ],
};
const qMethods: Question[] = [
  { id: 'contra-methods-1', topic: 'contra-methods', stem: 'A 24-year-old asks for the vaginal ring. She has monthly headaches preceded by 20 minutes of shimmering zigzag lines that spread across her vision. Blood pressure is 112/70 mm Hg and she does not smoke. Which statement is right?', choices: ['The ring is fine, because the estrogen skips the liver', 'The ring is fine if she stays under 35', 'The ring is category 4, and an implant is category 1', 'The ring is category 3, and DMPA is category 4', 'Every hormonal method is category 4'], answer: 2, why: 'Spreading visual symptoms before the headache are aura, and combined methods are category 4 with aura at any age. Progestin-only methods, including the implant and DMPA, are category 1. The vaginal route does not avoid the systemic estrogen effect.', src: ['cn-mec', 'cn-stroke'] },
  { id: 'contra-methods-2', topic: 'contra-methods', stem: 'A 37-year-old smokes 8 cigarettes a day and wants the combined pill. She has no other medical problems. What CDC category applies?', choices: ['Category 1', 'Category 3', 'Category 2', 'Category 4'], answer: 1, why: 'At 35 or older, fewer than 15 cigarettes a day is category 3 and 15 or more is category 4. Category 2 applies to smokers under 35. Progestin-only methods and IUDs are category 1 for smokers at any age.', src: ['cn-mec'] },
  { id: 'contra-methods-3', topic: 'contra-methods', stem: 'Which group has the highest yearly rate of venous thromboembolism?', choices: ['Users of a levonorgestrel combined pill', 'Women in the third trimester', 'Users of a drospirenone combined pill', 'Users of the etonogestrel ring', 'Women in the first 6 weeks after birth'], answer: 4, why: 'The postpartum rate is 40 to 65 per 10,000 woman-years, highest in the first 6 weeks. Pregnancy runs at 5 to 20 and combined methods at about 5 to 12. That is why estrogen waits after birth.', src: ['cn-asrmvte', 'cn-ema'] },
  { id: 'contra-methods-4', topic: 'contra-methods', stem: 'A 22-year-old with sickle cell disease uses a combined pill. She has 2 painful crises a year and wants reliable contraception. Under the 2024 CDC chart, what is the best advice?', choices: ['Switch: the combined pill is now category 4 and the implant is category 1', 'Continue: the combined pill is category 2', 'Switch to the patch, which is category 2', 'Switch to a copper IUD, the only category 1 method'], answer: 0, why: 'The 2024 chart moved combined methods from 2 to 4 in sickle cell disease because of clot and stroke risk. The implant, hormonal IUD and progestin-only pill are category 1. The patch also contains estrogen, and copper is category 2 because it can increase blood loss.', src: ['cn-mec', 'cn-mecnew'] },
  { id: 'contra-methods-5', topic: 'contra-methods', stem: 'In 1,000 typical users of the pill, about how many will have conceived after 5 years if the first-year risk of 7% stayed constant?', choices: ['70', '150', '300', '600'], answer: 2, why: 'The cumulative chance is 1 minus 0.93 to the fifth power, which is 0.304, or about 300 in 1,000. Taking 70 counts one year only. Real risk falls somewhat with time, as the women most likely to miss pills leave the group, so this is an upper estimate.', src: ['cn-cdcfail'] },
  { id: 'contra-methods-6', topic: 'contra-methods', stem: 'A 31-year-old has lupus. Her antiphospholipid antibodies have never been measured. She wants DMPA or a combined pill today. How do the CDC criteria treat her?', choices: ['As antibody negative until proven otherwise', 'As positive: combined 4, DMPA 3', 'As positive: combined 3, DMPA 1', 'All hormonal methods are category 4', 'The chart gives no category until she is tested'], answer: 1, why: 'Unknown antibody status is grouped with positive. Combined methods are category 4 and DMPA is 3, while the hormonal IUD, implant and progestin pill are 2 and copper is 1. If testing is negative, combined methods and DMPA become category 2.', src: ['cn-mec'] },
  { id: 'contra-methods-7', topic: 'contra-methods', stem: 'A 29-year-old reads that hormonal contraception causes breast cancer. She has used a combined pill for 3 years and has no personal history of cancer. Which summary is most accurate?', choices: ['Risk doubles after 1 year of use', 'There is no measurable association', 'Only pills with estrogen show an association', 'Risk is about 20% higher, roughly 1 extra case per 7,690 users a year'], answer: 3, why: 'The Danish cohort of 1.8 million women found a relative risk of 1.20 in current and recent users, about 13 extra cases per 100,000 person-years. The hormonal IUD showed a similar relative risk of 1.21, so estrogen is not the only signal. Endometrial and ovarian cancer are about one third less frequent in women who ever used the pill.', src: ['cn-morch', 'cn-rcgp'] },
];
const fMethods: Flashcard[] = [
  { id: 'fc-contra-methods-1', topic: 'contra-methods', front: 'Typical-use failure in the first year: implant, copper IUD, DMPA, pill, condom', back: '0.1%, 0.8%, 4%, 7%, 13%.' },
  { id: 'fc-contra-methods-2', topic: 'contra-methods', front: 'CDC category 3', back: 'Risks usually outweigh the benefits. Use only if nothing else is acceptable or available.' },
  { id: 'fc-contra-methods-3', topic: 'contra-methods', front: 'Migraine with aura: which methods are category 4 and which are 1?', back: 'Combined pill, patch and ring are 4. Both IUDs, implant, DMPA and progestin pills are 1.' },
  { id: 'fc-contra-methods-4', topic: 'contra-methods', front: 'Smoking at 35 or older and combined methods', back: 'Under 15 a day: 3. 15 or more a day: 4.' },
  { id: 'fc-contra-methods-5', topic: 'contra-methods', front: 'Combined methods in the first 21 days after birth', back: 'Category 4, breastfeeding or not.' },
  { id: 'fc-contra-methods-6', topic: 'contra-methods', front: 'Current breast cancer', back: 'All hormonal methods 4. Copper IUD 1. After 5 years free of disease, hormonal methods are 3.' },
  { id: 'fc-contra-methods-7', topic: 'contra-methods', front: 'Clots per 10,000 women-years: baseline, levonorgestrel pill, pregnancy, postpartum', back: '1 to 5, 5 to 7, 5 to 20, 40 to 65.' },
  { id: 'fc-contra-methods-8', topic: 'contra-methods', front: 'Fertile window', back: 'Six days: the five before ovulation and the day of ovulation.' },
  { id: 'fc-contra-methods-9', topic: 'contra-methods', front: 'BMI limit for contraceptive patches', back: 'Contraindicated at BMI 30 or above (both Twirla and norelgestromin patches).' },
  { id: 'fc-contra-methods-10', topic: 'contra-methods', front: 'Standard Days Method', back: 'Cycles of 26 to 32 days. No unprotected sex on days 8 to 19.' },
];
const cMethods: CaseFile[] = [
  { id: 'case-contra-methods-1', topic: 'contra-methods', title: 'Three weeks after birth, wanting the pill back', setting: 'Office visit, 24 days after birth', steps: [
    { prompt: 'Nadia, 33, had a cesarean 24 days ago. She is mostly breastfeeding and wants the combined pill she used before. What decides the answer first?', data: [{ label: 'BMI', value: '36', flag: 'high' }, { label: 'Blood pressure', value: '122/78 mm Hg' }, { label: 'Feeding', value: 'Breast, one bottle a day' }], choices: [
      { text: 'Clot risk by days since birth', correct: true, feedback: 'At 21 to under 30 days with breastfeeding, combined methods are category 3. Her cesarean and BMI of 36 are further clot risk factors.' },
      { text: 'Whether her periods have returned', feedback: 'That affects backup, not safety. The clot risk after birth sets the category.' },
      { text: 'Whether the baby is gaining weight', feedback: 'Growth matters for feeding advice. The reason to hold estrogen now is clot risk in the mother.' } ] },
    { prompt: 'She asks when the combined pill becomes category 2 for her.', choices: [
      { text: 'At 30 days, because she is breastfeeding', feedback: 'From 30 to 42 days it is 2 only without other clot risk factors. She has two.' },
      { text: 'After 42 days', correct: true, feedback: 'With other risk factors it stays 3 until day 42. After that it is 2 while breastfeeding.' },
      { text: 'At 21 days', feedback: 'Day 21 only moves it from 4 to 3.' },
      { text: 'Only after weaning', feedback: 'Breastfeeding alone after 42 days is category 2, which means usable.' } ] },
    { prompt: 'She wants protection today without a procedure. Which option fits best?', choices: [
      { text: 'Condoms until 6 weeks, nothing else is allowed', feedback: 'Condoms work, but several hormonal methods are open to her now.' },
      { text: 'The vaginal ring', feedback: 'The ring contains estrogen and has the same category as the pill.' },
      { text: 'A progestin-only pill', correct: true, feedback: 'It is category 2 before 30 days and 1 afterwards while breastfeeding. It can start today.' } ] },
    { prompt: 'She worries that the hormone will reach her daughter and reduce her milk. What do you tell her?', choices: [
      { text: 'Pump and discard for a day after each dose', feedback: 'There is no reason to discard milk with progestin-only methods.' },
      { text: 'Stop breastfeeding while she takes any hormone, and restart formula until the method is changed', feedback: 'That gives up a benefit for the baby without a reason.' },
      { text: 'Progestin-only methods are generally usable while breastfeeding, and her daughter\'s weight checks go on as usual', correct: true, feedback: 'The CDC lists them as 2 in the first month and 1 later. Routine weight checks will show any feeding problem from any cause.' } ] },
    { prompt: 'At 8 weeks she says she keeps forgetting the pill. Which question comes first?', choices: [
      { text: 'What matters most to you in a method now?', correct: true, feedback: 'Her priorities may have changed. She might want something she can forget about, or a method she can stop alone.' },
      { text: 'Would you like the most effective method we have?', feedback: 'That assumes effectiveness is her first concern. Ask before steering.' },
      { text: 'Why did you miss them?', feedback: 'It sounds like blame and tells you little about what would work.' } ] },
  ], takeaway: 'After birth, count days, then clot risk factors, then feeding. Progestin-only methods bridge the gap until estrogen is safe.', src: ['cn-mec', 'cn-sprpop'] },
  { id: 'case-contra-methods-2', topic: 'contra-methods', title: 'A 16-year-old with heavy periods', setting: 'Pediatric clinic', steps: [
    { prompt: 'Ella, 16, has soaked through school clothes twice this year. Her mother is in the room. How do you open the contraception conversation?', data: [{ label: 'Hemoglobin', value: '10.4 g/dL', flag: 'low' }, { label: 'Ferritin', value: '7 ng/mL', flag: 'low' }, { label: 'Blood pressure', value: '108/66 mm Hg' }], choices: [
      { text: 'See Ella alone for part of the visit, as with every teenager', correct: true, feedback: 'The AAP asks for one-on-one time even when a parent is present and supportive. Making it routine removes the suspicion.' },
      { text: 'Ask Ella about sex while her mother listens, so nothing is hidden', feedback: 'She is unlikely to answer honestly, and it can break trust at home.' },
      { text: 'Avoid the subject because she came for bleeding', feedback: 'Several treatments for heavy bleeding are also contraceptives, so the subject is already on the table.' } ] },
    { prompt: 'Alone, she says she has a partner, uses condoms sometimes, and wants lighter periods. She has zigzag vision before headaches. What does this rule out?', choices: [
      { text: 'Every hormonal method', feedback: 'Progestin-only methods are category 1 with aura.' },
      { text: 'The combined pill, patch and ring', correct: true, feedback: 'Aura makes combined methods category 4 at any age.' },
      { text: 'An IUD, because she is 16', feedback: 'Under 20 an IUD is category 2, which means usable.' } ] },
    { prompt: 'She asks which options would make her periods lighter.', choices: [
      { text: 'A copper IUD', feedback: 'Copper can make periods heavier, and with iron deficiency it is category 2.' },
      { text: 'Norgestrel over the counter', feedback: 'Bleeding on progestin pills is unpredictable. It is not a treatment for heavy periods.' },
      { text: 'The 52 mg hormonal IUD', correct: true, feedback: 'It is labeled for heavy menstrual bleeding, and about 20% have no periods at 1 year. DMPA is a second option: 55% have none at 12 months.' } ] },
    { prompt: 'She likes the IUD but is afraid of pain. What is the best reply?', choices: [
      { text: 'It pinches for a second, most teenagers are fine, and medicine is rarely needed', feedback: 'Minimizing pain is the complaint patients raise most. Offer relief and a plan.' },
      { text: 'We can numb the cervix with lidocaine, and you can stop at any point', correct: true, feedback: 'CDC and ACOG both say topical lidocaine or a paracervical block may reduce pain. Knowing she can stop matters too.' },
      { text: 'Misoprostol the night before will prevent it', feedback: 'Misoprostol is not recommended for routine placement and causes cramps.' } ] },
    { prompt: 'She asks whether her mother has to know. What do you say?', choices: [
      { text: 'Your mother has to give consent for this in every state, so we should call her in now', feedback: 'Not so: 24 states and D.C. let all minors consent to contraception, and others allow it in some situations.' },
      { text: 'Nobody will ever find out', feedback: 'You cannot promise that. Insurance statements and portals can disclose the visit.' },
      { text: 'Our state\'s law decides, and I will tell you what it says and what the bill may show', correct: true, feedback: 'Know your state\'s rule and check billing and portal settings before you promise privacy.' } ] },
  ], takeaway: 'Time alone, aura first, then what she wants from the method. Age and nulliparity do not bar an IUD.', src: ['cn-aap25', 'cn-mec', 'cn-kff', 'cn-spr', 'cn-mirena'] },
];

const start: Topic = {
  id: 'contra-start', name: 'Starting, missing and switching', short: 'Starting', pillar: 'contraception', hue: 140, icon: 'Pill',
  oneLiner: 'Start today, know the backup days, and fix a missed dose in one minute.',
  bigIdeas: [
    'Almost every method can start on the day she asks. Waiting for the next period creates pregnancies.',
    'One of six answers makes you reasonably certain she is not pregnant. A urine test alone does not.',
    'Backup is 7 days for most hormonal methods, 2 for norethindrone and norgestrel pills, and none for copper.',
    'Two missed combined pills is the line: 48 hours. The most dangerous pills to miss are the ones beside the hormone-free week.',
    'After a missed hormonal dose, use levonorgestrel or a copper IUD for emergency contraception, not ulipristal.',
  ],
  tools: ['missed-pill', 'start-switch', 'bleeding-on-method'],
  facts: [
    { title: 'Words to know', body: '- Quick start: beginning on the day of the visit, whatever the cycle day\n- Backup: condoms or no sex until the new method works\n- Hormone-free interval: the placebo or no-pill days\n- Late pill: under 24 hours past due. Missed pill: 24 hours or more (3 hours for norethindrone and norgestrel)\n- Extended use: skipping hormone-free weeks for months\n- Breakthrough bleeding: bleeding while taking active hormone', src: ['cn-sprchc', 'cn-sprpop'] },
    { title: 'Reasonably certain she is not pregnant', body: 'No symptoms or signs of pregnancy and any one of these:\n- Within 7 days of the start of a normal period\n- No sex since the start of the last normal period\n- Using a reliable method correctly\n- Within 7 days of a miscarriage or abortion\n- Within 4 weeks after birth\n- Fully or nearly fully breastfeeding, no periods, under 6 months\nMeeting one rules out pregnancy with 99 to 100% negative predictive value.', src: ['cn-sprpreg'] },
    { title: 'When she meets none of them', body: 'A negative urine test does not settle it. Tests may miss a pregnancy until up to 11 days after the expected period. Start any method except an IUD today and repeat the test in 2 to 4 weeks. For an IUD, give a bridging method first. If there was sex in the past 5 days, offer emergency contraception.', src: ['cn-sprpreg'] },
    { title: 'Days without backup', body: 'Counted from the first day of bleeding:\n- Combined pill, patch, ring: start by day 5, else 7 days of backup\n- Implant: day 5, else 7\n- DMPA and hormonal IUD: day 7, else 7\n- Norethindrone or norgestrel pill: day 5, else 2\n- Drospirenone-only pill: day 1, else 7\n- Copper IUD: any day, none', src: ['cn-sprchc', 'cn-sprpop', 'cn-sprdmpa', 'cn-spr'] },
    { title: 'Tests that are needed, and the many that are not', body: '- Combined methods: blood pressure. A reading taken elsewhere will do\n- IUD and cervical cap: bimanual exam and a look at the cervix\n- Diaphragm: bimanual exam\n- Implant, DMPA, progestin pills, condoms: nothing\nPap test, breast exam, lipids, glucose and thrombophilia screening are not required for any method. Do not hold a prescription for them.', src: ['cn-sprexam'] },
    { title: 'Missed combined pill', body: '- Under 48 hours (one pill): take it, carry on, no backup\n- 48 hours or more (two or more): take the most recent missed pill, discard the other missed ones, carry on, and use backup until 7 active pills in a row\n- Missed in the last active week: skip the hormone-free days and start a new pack\n- Missed in the first week with sex in the past 5 days: consider emergency contraception, not ulipristal', src: ['cn-sprchc'] },
    { title: 'Missed progestin-only pill', body: '- Norethindrone or norgestrel: over 3 hours late counts as missed. Take it, then 2 days of backup\n- Drospirenone: under 48 hours, no backup. 48 hours or more, backup until 7 active pills in a row\n- Vomiting within 3 hours of either pill: take another\n- Reminder pills in the drospirenone pack do not count', src: ['cn-sprpop'] },
    { title: 'Patch, ring and injection', body: '- Patch off or ring out under 48 hours: replace it, same change day, no backup\n- 48 hours or more, or unknown time: replace and use 7 days of backup. In week 3, skip the free week\n- The one-year ring (Annovera) has its own rule: over 2 hours out in total needs 7 days of backup\n- DMPA is due every 13 weeks, with no backup needed up to 15 weeks. Later than that: check for pregnancy, inject, 7 days of backup', src: ['cn-sprchc', 'cn-annovera', 'cn-sprdmpa'] },
    { title: 'Vomiting and diarrhea on the combined pill', body: 'Under 48 hours: carry on, take no extra pill, no backup. At 48 hours or more, keep taking pills if she can and use backup until 7 days of pills after it stops. In the last active week, skip the hormone-free days.', src: ['cn-sprchc'] },
    { title: 'Drug interactions that matter', body: '- Phenytoin, carbamazepine, oxcarbazepine, barbiturates, primidone, topiramate, rifampin, rifabutin: pills, patch and ring are category 3, implant 2, DMPA and IUDs 1\n- Lamotrigine: estrogen lowers its level. Combined methods are 3\n- Ordinary antibiotics, antifungals and SSRIs: category 1\n- Tirzepatide slows the stomach. Add a barrier or use a non-oral method for 4 weeks after starting and after each dose increase', src: ['cn-mec', 'cn-tirz'], updated: 'Updated 2026' },
    { title: 'Bleeding on hormones', body: 'Irregular bleeding is common in the first 3 to 6 months and usually settles. First ask about missed pills, drugs, smoking, infection and pregnancy. If she wants treatment:\n- Copper IUD: an NSAID for 5 to 7 days\n- Implant: a combined pill or estrogen, tranexamic acid 5 days, an NSAID 5 to 7 days, or tamoxifen 7 to 10 days\n- DMPA: an NSAID 5 to 7 days. If heavy, a combined pill or estrogen for 10 to 20 days\n- Continuous combined method: 3 to 4 days without hormone, not in the first 21 days and at most once a month\n- Hormonal IUD: no treatment has been shown to work', src: ['cn-sprbleed', 'cn-sprchc'] },
    { title: 'After birth and after abortion', body: '- Under 21 days after birth, no backup is needed for pills. Estrogen still waits\n- Implant, DMPA and progestin pills can start before she leaves the hospital\n- After an abortion or miscarriage, start any method at once. Pills, patch and ring need no backup if begun that day\n- An IUD waits if there is infection of the uterus', src: ['cn-sprpop', 'cn-sprchc', 'cn-mec'] },
    { title: 'Switching and stopping', body: '- Start the new method today. Do not wait for a period\n- Leaving an IUD after sex this cycle: keep the IUD for 7 days after the new method starts, or give a levonorgestrel dose at removal\n- After DMPA, conception takes a median of 10 months from the last injection (range 4 to 31)\n- Near menopause: continue to menopause or age 50 to 55. An FSH level does not settle it', src: ['cn-spr', 'cn-sprchc', 'cn-depo', 'cn-sprstop'] },
  ],
  traps: [
    'Telling her to wait for the next period, or refusing a refill until a Pap test is done.',
    'Applying the 3-hour rule to every pill. It belongs to norethindrone and norgestrel only.',
    'Letting her take the free week after missing pills 20 and 21.',
    'Giving ulipristal to someone who just missed combined pills. The hormone blocks it and it blocks the hormone.',
    'Blaming amoxicillin for a pill failure. Rifampin is the antibiotic that matters.',
    'Placing an IUD on the strength of one negative urine test after sex last week.',
  ],
};
const qStart: Question[] = [
  { id: 'contra-start-1', topic: 'contra-start', stem: 'A 21-year-old taking a 21-active-pill combined pack calls. She forgot pills 18 and 19 and is due to take pill 20 now. She last had sex 3 days ago. What should she do?', choices: ['Take pills 18, 19 and 20 now and take the free week as usual', 'Stop the pack, wait for a bleed and start again', 'Take one missed pill, carry on, skip the free week and use condoms for 7 days', 'Carry on with no backup, because the pack is nearly finished'], answer: 2, why: 'Two missed pills means 48 hours, so she needs backup until 7 active pills in a row. Because the misses fall in the last active week, the free week would stretch the gap, so she goes straight to a new pack. She takes only the most recent missed pill and discards the other.', src: ['cn-sprchc'] },
  { id: 'contra-start-2', topic: 'contra-start', stem: 'A 26-year-old on norethindrone 0.35 mg takes today\'s pill 5 hours late. What is the advice?', choices: ['Condoms for 2 days', 'No backup is needed', 'Condoms for 7 days', 'Condoms until the next period', 'Restart on day 1 of the next period'], answer: 0, why: 'Norethindrone counts as missed once it is more than 3 hours late, and the mucus effect returns after 2 days of pills on time. Seven days applies to drospirenone-only and combined pills after 48 hours. Waiting for a period leaves her unprotected.', src: ['cn-sprpop'] },
  { id: 'contra-start-3', topic: 'contra-start', stem: 'A 19-year-old asks for an implant on day 16 of her cycle. She has had sex twice this cycle with condoms every time, and a urine test is negative. What is the best plan?', choices: ['Ask her to return on day 1 of her next period', 'Repeat the test in 48 hours, then place it', 'Place it now, with no further steps', 'Place it now, use condoms for 7 days'], answer: 3, why: 'Consistent, correct condom use is a reliable method, which meets one criterion for being reasonably certain she is not pregnant. After day 5 the implant needs 7 days of backup. Sending her away until her period risks pregnancy and a missed visit.', src: ['cn-sprpreg', 'cn-spr'] },
  { id: 'contra-start-4', topic: 'contra-start', stem: 'A 32-year-old using DMPA comes 14 weeks after her last injection. What is needed?', choices: ['Pregnancy test, then inject', 'Inject now, no backup', 'Inject now, condoms for 7 days', 'Wait for a period, then inject'], answer: 1, why: 'The interval is 13 weeks, and injections up to 15 weeks need no test and no backup. After 15 weeks she needs reasonable certainty that she is not pregnant plus 7 days of backup.', src: ['cn-sprdmpa'] },
  { id: 'contra-start-5', topic: 'contra-start', stem: 'A 27-year-old with epilepsy controlled on carbamazepine wants the most dependable method. Which pair is category 1 for her?', choices: ['Combined pill and implant', 'Progestin-only pill and ring', 'Implant and patch', 'DMPA and an IUD'], answer: 3, why: 'Carbamazepine speeds the clearance of contraceptive steroids. Pills, patch and ring are category 3 and the implant is 2. DMPA and both IUDs are category 1, because DMPA levels are high and IUDs act inside the uterus.', src: ['cn-mec'] },
  { id: 'contra-start-6', topic: 'contra-start', stem: 'A 23-year-old has had an implant for 5 months and has spotted for 4 weeks. Chlamydia and pregnancy tests are negative. She likes the method but wants the bleeding to stop. Which option has guideline support?', choices: ['A second implant in the other arm', 'Doxycycline for 7 days', 'Naproxen or another NSAID for 5 to 7 days', 'Removal is the only choice', 'Vaginal progesterone for 10 days'], answer: 2, why: 'The CDC lists NSAIDs for 5 to 7 days, a combined pill or estrogen, tranexamic acid for 5 days, and tamoxifen for 7 to 10 days. Doxycycline treats infection, which her tests did not show. Removal is hers to choose, but it is not the only option.', src: ['cn-sprbleed'] },
  { id: 'contra-start-7', topic: 'contra-start', stem: 'A 34-year-old on a combined pill starts tirzepatide for weight management today. What should she hear?', choices: ['Add a barrier or use a non-oral method for 4 weeks, and again after each dose increase', 'Take two combined pills a day for as long as the tirzepatide dose is rising', 'Stop the combined pill for good, because the interaction lasts as long as the treatment', 'Nothing changes, since tirzepatide is injected'], answer: 0, why: 'Tirzepatide slows stomach emptying, most strongly after the first dose and after increases, which can lower pill absorption. The label advises a non-oral method or a barrier for those 4-week windows. Doubling pills is untested and raises estrogen exposure.', src: ['cn-tirz'] },
];
const fStart: Flashcard[] = [
  { id: 'fc-contra-start-1', topic: 'contra-start', front: 'Six ways to be reasonably certain she is not pregnant', back: 'Period began within 7 days. No sex since the last period. Correct reliable method. Within 7 days of abortion or miscarriage. Within 4 weeks after birth. Nearly full breastfeeding, no periods, under 6 months.' },
  { id: 'fc-contra-start-2', topic: 'contra-start', front: 'Backup days for a combined method started on day 9', back: '7 days. None if started by day 5.' },
  { id: 'fc-contra-start-3', topic: 'contra-start', front: 'Combined pill: when does backup become necessary?', back: 'At 48 hours or more, which means two or more missed pills. Backup lasts until 7 active pills in a row.' },
  { id: 'fc-contra-start-4', topic: 'contra-start', front: 'Norethindrone or norgestrel: missed-pill limit and backup', back: 'More than 3 hours late. Backup for 2 days.' },
  { id: 'fc-contra-start-5', topic: 'contra-start', front: 'Pills missed in the last active week', back: 'Skip the hormone-free days and start the next pack straight away.' },
  { id: 'fc-contra-start-6', topic: 'contra-start', front: 'DMPA: interval and grace', back: 'Every 13 weeks. Up to 15 weeks without backup.' },
  { id: 'fc-contra-start-7', topic: 'contra-start', front: 'The only exam needed before a combined method', back: 'Blood pressure.' },
  { id: 'fc-contra-start-8', topic: 'contra-start', front: 'Enzyme inducers: which methods stay category 1?', back: 'DMPA and both kinds of IUD.' },
  { id: 'fc-contra-start-9', topic: 'contra-start', front: 'Bleeding on a continuous combined method', back: 'Stop hormone for 3 to 4 days. Not in the first 21 days, at most once a month.' },
  { id: 'fc-contra-start-10', topic: 'contra-start', front: 'Lamotrigine and the combined pill', back: 'Category 3: estrogen lowers lamotrigine, and seizures can return.' },
];
const cStart: CaseFile[] = [
  { id: 'case-contra-start-1', topic: 'contra-start', title: 'The first week of a new pack', setting: 'Telephone visit', steps: [
    { prompt: 'Priya, 20, uses a 24-active-pill combined pack. She took pill 1, then missed pills 2 and 3 while travelling. It is now time for pill 4. How do you classify this?', data: [{ label: 'Pills missed', value: '2 in a row', flag: 'high' }, { label: 'Sex', value: 'Yesterday, no condom' }], choices: [
      { text: 'Late pills, no action', feedback: 'Late means under 24 hours. She is at 48 hours.' },
      { text: 'Two missed pills, 48 hours or more', correct: true, feedback: 'This is the group that needs backup, and it sits in the first week.' },
      { text: 'One missed pill', feedback: 'Two consecutive pills were missed.' } ] },
    { prompt: 'What makes the first week the riskiest time to miss?', choices: [
      { text: 'The first pills hold a higher dose', feedback: 'In a one-phase pack each active pill is the same.' },
      { text: 'Early pills cause vomiting', feedback: 'Nausea can happen, but it does not explain the risk.' },
      { text: 'It lengthens the hormone-free gap', correct: true, feedback: 'She has just had 4 hormone-free days. One pill and two misses give a follicle more time to grow.' } ] },
    { prompt: 'What does she take today?', choices: [
      { text: 'Pill 3 now, pill 4 at the usual time, discard pill 2', correct: true, feedback: 'The most recent missed pill goes in, the rest are thrown away, and the day\'s pill stays on schedule.' },
      { text: 'Pills 2, 3 and 4 together now, then carry on as usual', feedback: 'Extra pills add nausea and no protection.' },
      { text: 'Nothing until she bleeds', feedback: 'That would leave her with no hormone at all.' } ] },
    { prompt: 'She had sex yesterday. Which emergency contraception fits, if she wants a pill?', choices: [
      { text: 'Ulipristal 30 mg', feedback: 'She is restarting a progestin today, and each drug can block the other.' },
      { text: 'Levonorgestrel 1.5 mg', correct: true, feedback: 'It does not interfere with her pack, which she can continue at once. A copper IUD would be more effective still.' },
      { text: 'Four extra combined pills', feedback: 'Combined regimens work less well and cause more vomiting.' } ] },
    { prompt: 'How long does she need condoms?', choices: [
      { text: 'Until the end of this pack and its free week', feedback: 'Longer than needed. Seven active pills restore protection.' },
      { text: '2 days', feedback: 'That is the norethindrone rule.' },
      { text: 'Until 7 active pills in a row', correct: true, feedback: 'She should also test if no bleed has come in 3 weeks.' } ] },
  ], takeaway: 'Two pills, 48 hours, 7 days of backup. First week plus recent sex means emergency contraception, and not ulipristal.', src: ['cn-sprchc', 'cn-sprec'] },
  { id: 'case-contra-start-2', topic: 'contra-start', title: 'From copper IUD to pill', setting: 'Office visit, cycle day 13', steps: [
    { prompt: 'Lena, 29, wants her copper IUD out because of heavy bleeding, and wants a combined pill. She had sex 2 days ago. She has no other illness. What do you check before prescribing the pill?', data: [{ label: 'Blood pressure', value: '118/74 mm Hg' }, { label: 'Hemoglobin', value: '10.9 g/dL', flag: 'low' }, { label: 'Smoking', value: 'No' }], choices: [
      { text: 'Blood pressure and her history', correct: true, feedback: 'Blood pressure is the one required measurement. Ask about aura, clots and smoking.' },
      { text: 'Lipids, liver enzymes and a Pap test', feedback: 'None of these is needed for safe use.' },
      { text: 'A thrombophilia panel', feedback: 'Routine testing is not recommended.' } ] },
    { prompt: 'You could pull the IUD now. What is the danger?', choices: [
      { text: 'Heavy bleeding from the cervix after the strings are pulled near ovulation', feedback: 'Removal rarely bleeds. The issue is timing.' },
      { text: 'Loss of the copper effect with sperm still present near ovulation', correct: true, feedback: 'She is on day 13 with sex 2 days ago, and the pill will take 7 days to work.' },
      { text: 'The pill failing for good', feedback: 'It works normally after 7 days.' } ] },
    { prompt: 'She can come back next week. What is the simplest safe plan?', choices: [
      { text: 'Remove it today and use condoms', feedback: 'Condoms from now on do not deal with the sperm already there.' },
      { text: 'Wait for her period, then switch', feedback: 'Safe, but it costs weeks and a heavy period.' },
      { text: 'Start the pill today and remove the IUD in 7 days', correct: true, feedback: 'The IUD covers the gap until the pill works.' } ] },
    { prompt: 'She cannot return and wants it out today. What do you add?', choices: [
      { text: 'Levonorgestrel at removal, pill today, condoms 7 days', correct: true, feedback: 'The CDC allows an emergency pill at removal. Levonorgestrel lets the new pill start the same day.' },
      { text: 'Ulipristal at removal, pill today, condoms for 7 days', feedback: 'After ulipristal the new hormone must wait 5 days.' },
      { text: 'Nothing: day 13 is safe', feedback: 'Day 13 is among the most fertile days: 54% of women are in the fertile window.' } ] },
    { prompt: 'Two months later she has spotting on the pill, with none missed. A pregnancy test is negative. What now?', choices: [
      { text: 'Stop the pill', feedback: 'Bleeding in the first months usually settles.' },
      { text: 'Order a pelvic ultrasound, a thyroid test and an endometrial biopsy at this visit', feedback: 'Look for a structural cause if it persists or she has other symptoms.' },
      { text: 'Check drugs, smoking and infection risk, and explain that 3 to 6 months is common', correct: true, feedback: 'Naming the time course early keeps people on a method they like.' } ] },
  ], takeaway: 'Never pull an IUD into an unprotected week. Overlap by 7 days, or cover the removal with levonorgestrel.', src: ['cn-spr', 'cn-sprchc', 'cn-sprexam', 'cn-wilcox00'] },
];

const larc: Topic = {
  id: 'contra-larc', name: 'Long-acting, emergency and permanent', short: 'LARC and EC', pillar: 'contraception', hue: 105, icon: 'Hand',
  oneLiner: 'Place it well, find it when it hides, rescue the unprotected night, and get consent right before surgery.',
  bigIdeas: [
    'An IUD belongs at the fundus. Nearly every problem is the device sitting somewhere else.',
    'IUDs lower the chance of ectopic pregnancy, but a pregnancy with an IUD in place is ectopic until shown otherwise.',
    'Emergency pills delay ovulation. After the LH peak they do nothing. A copper IUD works at any point.',
    'Never cut for an implant you cannot feel. Find it with imaging first.',
    'Sterilization is permanent and still fails. The younger she is, the more often she regrets it.',
  ],
  tools: ['ec-chooser', 'iud-lab', 'iud-duration', 'sterilization-compare'],
  facts: [
    { title: 'Words to know', body: '- Sounding: measuring the uterus from cervix to fundus\n- Expulsion: the IUD leaves the cavity, partly or fully\n- Embedment: part of it lies in the muscle. Perforation: it passes through\n- UPA: ulipristal acetate. LNG: levonorgestrel\n- Salpingectomy: removal of the tubes. Occlusion: closing them with clip, ring or cautery\n- Azoospermia: no sperm seen in the semen', src: ['cn-paragard', 'cn-sprperm', 'cn-sprec'] },
    { title: 'Devices and how long they last', body: '- Nexplanon implant: 5 years, extended from 3 in January 2026\n- Mirena, Liletta (levonorgestrel 52 mg): 8 years. For heavy bleeding, Mirena is labeled for 5\n- Kyleena (19.5 mg): 5 years. Skyla (13.5 mg): 3 years\n- Paragard (copper 380 mm2): 10 years, with evidence to 12\n- Miudella (copper 175 mm2, nitinol): 3 years\nNexplanon and Miudella both need a clinic and pharmacy enrolled in the FDA safety program (REMS).', src: ['cn-duration', 'cn-nexplanon', 'cn-miudella', 'cn-mirena'], updated: 'Updated 2026' },
    { title: 'Placing an IUD, with pain control', body: '1. Reasonably certain she is not pregnant. Bimanual exam for size and tilt\n2. Look at the cervix. Pus means treat first\n3. Clean, numb, grasp with a tenaculum and pull to straighten the canal\n4. Sound: 6 to 9 cm for Paragard, 6 to 10 cm for Mirena\n5. Place at the fundus with the device\'s own steps\n6. Trim strings to about 3 cm\nNo routine antibiotic. Swab for chlamydia and gonorrhea at the same visit if due.\nPain: offer a paracervical lidocaine block or topical lidocaine to everyone, and stop if she asks. NSAIDs help the cramps afterwards, not the placement. Misoprostol is not routine. It may help after a failed first attempt.', src: ['cn-spr', 'cn-paragard', 'cn-mirena', 'cn-acogpain'], updated: 'Updated 2025' },
    { title: 'Perforation and expulsion', body: '- Perforation: 1.4 per 1,000 with hormonal and 1.1 per 1,000 with copper IUDs. Breastfeeding at placement raised it sixfold (RR 6.1, 95% CI 3.9 to 9.6)\n- Expulsion of an interval IUD: about 2 to 4.5% depending on the study\n- Placed within 10 minutes of the placenta: 14.8% after vaginal birth, 3.8% at cesarean, against 1.8% at 4 weeks or later\nThese are reasons to check, not to refuse. For many women the birth is the only visit.', src: ['cn-euras', 'cn-averbach', 'cn-mirena', 'cn-paragard'] },
    { title: 'Missing strings', body: '1. Pregnancy test and backup contraception\n2. Sweep the canal with a cytology brush. Strings often come down\n3. Ultrasound\n4. If the uterus is empty, an x-ray of the whole abdomen and pelvis\n5. Not on the x-ray: it was expelled\n6. Outside the uterus: remove it, usually by laparoscopy', src: ['cn-strings'] },
    { title: 'Pregnancy or infection with an IUD in place', body: '- Pregnant: find the pregnancy first. About half of pregnancies with Mirena in place are ectopic. If it is in the uterus and the strings show, or the device can be reached safely, remove it as soon as possible. Leaving it raises miscarriage, septic abortion and preterm birth\n- Pelvic inflammatory disease: treat, leave the IUD in, and review in 48 to 72 hours. Consider removal if she is not better\n- Actinomyces-like organisms on a Pap test without symptoms: the IUD may stay. With pain, fever or a mass, remove it and give an antibiotic', src: ['cn-mirena', 'cn-spr', 'cn-paragard'] },
    { title: 'The implant: placement and the one you cannot feel', body: 'Insert just under the skin of the inner upper arm, 8 to 10 cm from the medial epicondyle and 3 to 5 cm behind the groove between biceps and triceps. Both of you should feel it afterwards.\nIf neither end can be felt: ultrasound above 10 MHz, then an arm x-ray, then a chest x-ray, then an etonogestrel level through the manufacturer. Do not cut until it is found. It should still work meanwhile.', src: ['cn-nexplanon', 'cn-deep'], updated: 'Updated 2026' },
    { title: 'DMPA: bone, weight and the new warning', body: '- Bone: spine density falls 2.9% in year 1 and 5.4% by year 5, with partial recovery. The boxed warning advises against more than 2 years unless other methods are inadequate\n- Weight: average gain 5.4 lb in year 1 and 8.1 lb by year 2\n- No periods: 55% at 12 months, 68% at 24\n- Meningioma was added to the label in December 2025. A French study gave an odds ratio of 5.6 with a year or more of use, from 8 cases. The hormonal IUD showed no rise (0.94)', src: ['cn-depo', 'cn-roland'], updated: 'Updated December 2025' },
    { title: 'Emergency contraception: how the pills work', body: 'Conception follows sex only in the six days that end with ovulation, from 10% five days before to 33% on the day. Both pills hold back ovulation. In ultrasound studies of the follicle:\n- Before the LH surge: ulipristal delayed every cycle, and levonorgestrel 96% when the follicle was 12 to 17 mm\n- After the surge begins but before its peak: ulipristal 79%, levonorgestrel 14%, placebo 10%\n- On the day of the LH peak: neither works', src: ['cn-brache', 'cn-ecreview', 'cn-wilcox95'] },
    { title: 'Emergency contraception: choosing', body: '- Copper IUD within 5 days: fewer than 1 in 1,000 conceive, at any weight\n- Hormonal IUD 52 mg within 5 days: 1 pregnancy in 317 against 0 in 321 with copper\n- Ulipristal 30 mg to 120 hours: 1.4% against 2.2% with levonorgestrel in the first 72 hours (odds ratio 0.58, 95% CI 0.33 to 0.99)\n- Levonorgestrel 1.5 mg: labeled to 72 hours, best early. Weaker above BMI 26, and doubling the dose gave no significant gain at BMI over 30\n- After ulipristal, wait 5 days before any hormone, then 7 days of backup', src: ['cn-fsrhec', 'cn-turok', 'cn-glasier', 'cn-sprec', 'cn-edelman', 'cn-ella'], varies: true },
    { title: 'Tubal surgery', body: '- Failure in 10 years (CREST): 7.5 per 1,000 after postpartum partial salpingectomy, 36.5 after clips\n- A national survey found more: 2.9% at 1 year and 8.4% at 10 years\n- Ectopic pregnancy: 7.3 per 1,000 procedures over 10 years, about a third of failures\n- Salpingectomy took 45 minutes against 29 for occlusion, with complications of 8.1% and 6.2% (difference not significant). It may lower ovarian cancer risk, but no trial has shown how much', src: ['cn-crest', 'cn-schwarz', 'cn-crestect', 'cn-salster'], updated: 'Updated 2024' },
    { title: 'Consent and regret', body: 'Within 14 years, 20.3% of women sterilized at 30 or younger expressed regret, against 5.9% of older women. Offer the reversible methods that work as well.\nFederal Medicaid rules: age 21 or older at signing, mentally competent, and 30 to 180 days between signing and surgery. Premature delivery or emergency abdominal surgery needs 72 hours, and for early birth the signature must be at least 30 days before the due date.', src: ['cn-regret', 'cn-cfr'] },
    { title: 'Vasectomy', body: 'Not sterile on the day. Use condoms until a semen test 8 to 16 weeks later shows no sperm, or 100,000 or fewer non-moving sperm per mL. After that about 1 in 2,000 partners conceive. Up to 1% need it repeated and up to 2% have lasting scrotal pain.', src: ['cn-sprperm', 'cn-aua26'], updated: 'Updated 2026' },
  ],
  traps: [
    'Cutting the arm to look for an implant that cannot be felt.',
    'Assuming missing strings mean perforation. Look in the canal first.',
    'Pulling an IUD as the first move in pelvic infection.',
    'Offering only a pill for emergency contraception and never mentioning the IUD.',
    'Starting the pill the day after ulipristal.',
    'Signing a Medicaid consent form at 38 weeks for a birth at 39.',
  ],
};
const qLarc: Question[] = [
  { id: 'contra-larc-1', topic: 'contra-larc', stem: 'A 25-year-old, BMI 34, had unprotected sex 4 days ago. Her cycles are 28 days and today is day 12. She wants the most effective emergency contraception and is open to a procedure. What do you offer first?', choices: ['Levonorgestrel 1.5 mg', 'Copper IUD today', 'Ulipristal with levonorgestrel', 'Nothing, because 4 days is too late'], answer: 1, why: 'A copper IUD within 5 days has a pregnancy rate below 0.1% and weight does not change it. Levonorgestrel is weak at 4 days and above BMI 26. Ulipristal and levonorgestrel block each other, and the window for an IUD or ulipristal runs to 5 days.', src: ['cn-fsrhec', 'cn-sprec'] },
  { id: 'contra-larc-2', topic: 'contra-larc', stem: 'A 30-year-old with a 2-year-old copper IUD cannot feel the strings, and none are visible on speculum exam. A pregnancy test is negative. What is the next step?', choices: ['Pelvic x-ray', 'Laparoscopy', 'Reassure and see her next year', 'A cytology brush through the canal, then ultrasound'], answer: 3, why: 'Strings often sit in the canal and a brush brings them down. If not, ultrasound looks for the device in the uterus. The x-ray follows only when the uterus is empty, and laparoscopy only when the device is shown to be outside it.', src: ['cn-strings'] },
  { id: 'contra-larc-3', topic: 'contra-larc', stem: 'A clinician cannot feel an implant placed 3 years ago. An ultrasound with a 12 MHz probe does not find it in either arm, and arm x-rays are clear. What comes next?', choices: ['Chest x-ray', 'Exploration under local anesthesia', 'MRI of the pelvis', 'Assume it was expelled'], answer: 0, why: 'After both arms are cleared, a chest x-ray looks for migration to the pulmonary arteries, which happens in about 1 in 100,000 placements. An etonogestrel level follows if the chest is clear. Exploring without localization risks nerve and vessel injury.', src: ['cn-deep'] },
  { id: 'contra-larc-4', topic: 'contra-larc', stem: 'A 28-year-old with a hormonal IUD has a positive pregnancy test and no pain. What is the first question to answer?', choices: ['Whether the strings can be seen', 'Whether the device has expired', 'Where the pregnancy is', 'Whether the serum progesterone is low'], answer: 2, why: 'About half of pregnancies with a 52 mg hormonal IUD are ectopic, so location comes first. If the pregnancy is in the uterus, a device with visible strings should be removed as soon as possible to lower the risk of miscarriage, sepsis and preterm birth.', src: ['cn-mirena', 'cn-spr'] },
  { id: 'contra-larc-5', topic: 'contra-larc', stem: 'A 24-year-old took ulipristal this morning and wants to begin a combined pill. When should she start?', choices: ['Today, with condoms for 7 days', 'Tomorrow, with no backup', 'In 5 days, with condoms until 7 days of pills', 'After her next period, with no condoms until then'], answer: 2, why: 'A progestin taken within 5 days can reverse the delay in ovulation that ulipristal produces. She waits 5 days, starts, and uses condoms for the next 7 days or until her period. Starting at once is right after levonorgestrel, not after ulipristal.', src: ['cn-sprec', 'cn-fsrhec'] },
  { id: 'contra-larc-6', topic: 'contra-larc', stem: 'A 29-year-old on Medicaid signed a federal sterilization consent at 32 weeks 0 days. She goes into labor at 35 weeks 0 days and still wants her tubes removed. Does the consent count?', choices: ['No, because 30 days have not passed', 'Yes, because it was signed more than 72 hours ago and more than 30 days before her due date', 'Yes, because a signed consent has no waiting period of any kind once labor has started', 'No, because federal rules require that consent be repeated and witnessed after labor has started'], answer: 1, why: 'Only 21 days have passed, so the 30-day rule is not met. The premature delivery exception applies: at least 72 hours since signing, and signed at least 30 days before the expected date (she had 56 days left). The wait is shortened, not removed.', src: ['cn-cfr'] },
  { id: 'contra-larc-7', topic: 'contra-larc', stem: 'A 26-year-old with a copper IUD has pelvic pain, cervical motion tenderness and a temperature of 101.1 F (38.4 C). She wants to keep the IUD. What is the plan?', choices: ['Remove the IUD, then start antibiotics', 'Antibiotics now, IUD stays, and a routine review in 2 weeks', 'Wait for culture results before treating', 'Antibiotics now, IUD stays, review in 48 to 72 hours'], answer: 3, why: 'Treat pelvic inflammatory disease at once and leave the IUD in. Consider removal only if she is no better at 48 to 72 hours. Two weeks is too long to wait for a review, and waiting for cultures risks tubal damage.', src: ['cn-spr'] },
];
const fLarc: Flashcard[] = [
  { id: 'fc-contra-larc-1', topic: 'contra-larc', front: 'Labeled duration: Nexplanon, Mirena, Kyleena, Paragard, Miudella', back: '5, 8, 5, 10 and 3 years.' },
  { id: 'fc-contra-larc-2', topic: 'contra-larc', front: 'Perforation risk per 1,000 IUD placements', back: '1.4 hormonal, 1.1 copper. About 6 times higher while breastfeeding.' },
  { id: 'fc-contra-larc-3', topic: 'contra-larc', front: 'Missing strings, in order', back: 'Pregnancy test, brush, ultrasound, then x-ray of abdomen and pelvis.' },
  { id: 'fc-contra-larc-4', topic: 'contra-larc', front: 'Implant site', back: 'Inner upper arm, 8 to 10 cm from the medial epicondyle, 3 to 5 cm behind the biceps-triceps groove, just under the skin.' },
  { id: 'fc-contra-larc-5', topic: 'contra-larc', front: 'Most effective emergency contraception', back: 'Copper IUD within 5 days: under 0.1% conceive.' },
  { id: 'fc-contra-larc-6', topic: 'contra-larc', front: 'Ulipristal or levonorgestrel once the LH surge has begun', back: 'Ulipristal still delays 79%. Levonorgestrel 14%, no better than placebo.' },
  { id: 'fc-contra-larc-7', topic: 'contra-larc', front: 'Hormonal contraception after ulipristal', back: 'Wait 5 days, then 7 days of backup.' },
  { id: 'fc-contra-larc-8', topic: 'contra-larc', front: 'Regret after tubal surgery within 14 years', back: '20.3% if 30 or younger at surgery, 5.9% if older.' },
  { id: 'fc-contra-larc-9', topic: 'contra-larc', front: 'Federal Medicaid sterilization consent', back: 'Age 21, competent, 30 to 180 days. Early birth: 72 hours, and signed at least 30 days before the due date.' },
  { id: 'fc-contra-larc-10', topic: 'contra-larc', front: 'When can a couple rely on a vasectomy?', back: 'After a semen test at 8 to 16 weeks with no sperm or 100,000 or fewer non-moving sperm per mL.' },
];
const cLarc: CaseFile[] = [
  { id: 'case-contra-larc-1', topic: 'contra-larc', title: 'A broken condom at 17', setting: 'Adolescent clinic, seen alone', steps: [
    { prompt: 'Maya, 17, says a condom broke 60 hours ago. It was with her boyfriend, who is 17, and she wanted it to happen. Her cycles run 28 days and today is day 13. What do you work out first?', data: [{ label: 'BMI', value: '31', flag: 'high' }, { label: 'Pregnancy test', value: 'Negative' }, { label: 'Regular drugs', value: 'None' }], choices: [
      { text: 'Hours since sex and where she is in her cycle', correct: true, feedback: 'Sixty hours is inside every window. Ovulation is expected about tomorrow, so the choice of method matters.' },
      { text: 'Whether her parents know', feedback: 'It matters for confidentiality, but the clock is running.' },
      { text: 'Whether she has had a Pap test and an HPV vaccine series', feedback: 'She does not need one, and it changes nothing here.' } ] },
    { prompt: 'Which option is most effective for her?', choices: [
      { text: 'Levonorgestrel 1.5 mg', feedback: 'Once the LH surge has begun it delays few cycles, and it is weaker above BMI 26.' },
      { text: 'Copper IUD', correct: true, feedback: 'It works around ovulation, at any weight, and can stay for years. Age 17 is category 2.' },
      { text: 'Two doses of ulipristal', feedback: 'Doubling ulipristal is not recommended.' } ] },
    { prompt: 'She does not want an IUD. Which pill?', choices: [
      { text: 'Ulipristal 30 mg', correct: true, feedback: 'It still delays 79% of cycles after the surge has started, and she has taken no progestin this week.' },
      { text: 'Levonorgestrel 1.5 mg', feedback: 'Second choice here: near ovulation and BMI 31.' },
      { text: 'No pill, day 13 is too late', feedback: 'Dates are often wrong, and ulipristal can work up to the LH peak.' } ] },
    { prompt: 'She wants the patch as ongoing contraception. Any concern?', choices: [
      { text: 'It can start today', feedback: 'Any hormone waits 5 days after ulipristal.' },
      { text: 'It is contraindicated at her BMI', correct: true, feedback: 'Both patches are contraindicated at BMI 30 or above. A pill, implant or DMPA can start in 5 days.' },
      { text: 'She is too young to use a patch', feedback: 'Age is not the barrier. Her BMI is.' } ] },
    { prompt: 'What follow-up do you give?', choices: [
      { text: 'Return only if she has pain', feedback: 'She may miss a pregnancy.' },
      { text: 'A scan in 3 days', feedback: 'Too early to show anything.' },
      { text: 'Pregnancy test if no period in 3 weeks, and offer chlamydia and gonorrhea tests', correct: true, feedback: 'The broken condom also ended her protection from infection.' } ] },
  ], takeaway: 'Offer the IUD first. Near ovulation or above BMI 26, ulipristal beats levonorgestrel. Then wait 5 days for hormones.', src: ['cn-sprec', 'cn-fsrhec', 'cn-brache', 'cn-twirla', 'cn-mec'] },
  { id: 'case-contra-larc-2', topic: 'contra-larc', title: 'Strings gone, 9 weeks after birth', setting: 'Office visit', steps: [
    { prompt: 'Sara, 31, had a hormonal IUD placed 3 weeks ago, 6 weeks after a vaginal birth. She breastfeeds her son, who is gaining well. She had sharp pain at placement and now cannot feel the strings. What raises your concern?', data: [{ label: 'Pain at placement', value: 'Severe', flag: 'high' }, { label: 'Pregnancy test', value: 'Negative' }, { label: 'Temperature', value: '98.4 F (36.9 C)' }], choices: [
      { text: 'Expired device', feedback: 'It is 3 weeks old.' },
      { text: 'Perforation, given breastfeeding and recent birth', correct: true, feedback: 'Breastfeeding at placement raised perforation about sixfold in 61,448 women, from a base near 1 in 1,000.' },
      { text: 'Hormone passing into the milk and tightening the uterus', feedback: 'It does not explain missing strings, and her son is growing well.' } ] },
    { prompt: 'The speculum shows no strings. A brush brings nothing down. What does she need today besides a scan?', choices: [
      { text: 'Backup contraception', correct: true, feedback: 'If the device is out of the uterus it cannot be relied on. Offer condoms or a progestin pill until you know.' },
      { text: 'A course of doxycycline', feedback: 'She has no sign of infection.' },
      { text: 'To stop breastfeeding', feedback: 'There is no reason to stop.' } ] },
    { prompt: 'Ultrasound shows an empty uterus. Next?', choices: [
      { text: 'Tell her it fell out, and stop there', feedback: 'Possible, but unproven. A device in the abdomen must be ruled out.' },
      { text: 'X-ray of the abdomen and pelvis', correct: true, feedback: 'All US devices show on x-ray. The film must include the whole abdomen, because a device can migrate upward.' },
      { text: 'Another IUD today', feedback: 'Find the first one before placing a second.' } ] },
    { prompt: 'The x-ray shows the IUD in the right lower abdomen. She has no symptoms. What do you advise?', choices: [
      { text: 'Leave it: a hormonal device is harmless there', feedback: 'It gives no reliable protection, and adhesions can form.' },
      { text: 'Pull on it through the cervix', feedback: 'It is outside the uterus and cannot be reached that way.' },
      { text: 'Laparoscopic removal', correct: true, feedback: 'Remove once found. Laparoscopy is usual, with open surgery if bowel injury or infection is suspected.' } ] },
    { prompt: 'She asks whether she can ever have an IUD again.', choices: [
      { text: 'Yes, once healed, with an experienced clinician', correct: true, feedback: 'One perforation is not a listed contraindication. Ultrasound guidance is sensible. Meanwhile an implant or progestin pill is category 1 while breastfeeding.' },
      { text: 'No, never', feedback: 'The criteria do not list past perforation as a reason to refuse.' },
      { text: 'Only a copper one', feedback: 'Perforation rates are similar for both types.' } ] },
  ], takeaway: 'Test, brush, ultrasound, x-ray. Give backup until the device is found. An IUD in the abdomen comes out.', src: ['cn-strings', 'cn-euras', 'cn-mec'] },
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [methods, start, larc],
  questions: [...qMethods, ...qStart, ...qLarc],
  flashcards: [...fMethods, ...fStart, ...fLarc],
  cases: [...cMethods, ...cStart, ...cLarc],
  notConfirmed: [
    'Contraception: perfect-use failure rates, the 85% figure for no method and the 22% figure for withdrawal come from Trussell 2011, because the 2023 textbook chapter behind the CDC table is closed. Typical-use rates are the CDC\'s 2024 table.',
    'Contraception: the ACOG 2025 guidance on pain with IUD placement was read in a news summary, and the AUA 2026 vasectomy guideline in an AAFP summary. The numbers agree with the CDC pages where both speak.',
    'Contraception: the cumulative-failure tool assumes the first-year risk stays constant. Real risk tends to fall with years of use, so its long-term figures are upper estimates.',
    'Contraception: short reasons given for a CDC category (such as estrogen making adenomas bleed, or DMPA and lipids) are standard teaching and were not each traced to a trial.',
    'Contraception: that salpingectomy lowers ovarian cancer risk rests on observational data. No trial has measured the size of the effect.',
    'Contraception: state law on minors\' consent changes often. Florida\'s statute was not opened. Check the current text before relying on it.',
  ],
};
