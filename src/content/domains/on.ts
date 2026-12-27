import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in obgyn-work/verified-on.md. Guideline rules are restated in our own words and cited. */
const PM = 'https://pubmed.ncbi.nlm.nih.gov/';
const PMC = 'https://pmc.ncbi.nlm.nih.gov/articles/';
const TF = 'https://uspstf.ahrq.gov/uspstf/';
const SOURCES: Source[] = [
  { id: 'on-asccp19', label: 'Perkins RB and others. 2019 ASCCP risk-based management consensus guidelines. J Low Genit Tract Dis 2020', year: 2020, url: `${PMC}PMC7147428` },
  { id: 'on-risk20', label: 'Egemen D and others. Risk estimates supporting the 2019 ASCCP guidelines. J Low Genit Tract Dis 2020', year: 2020, url: `${PMC}PMC7147417`, note: 'numbers from the text; the tables are images' },
  { id: 'on-geno24', label: 'ASCCP Enduring Guidelines: extended genotyping summary with risk data, March 2024', year: 2024, url: 'https://portal.asccp.org/Assets/80742b9b-2b64-4140-a81c-981eaab5ee26/638467215678330000/enduring-guidelines-extended-genotyping-summary-032224-pdf' },
  { id: 'on-demarco', label: 'Demarco M and others. Partial HPV genotyping in support of the 2019 ASCCP guidelines. J Low Genit Tract Dis 2020', year: 2020, url: `${PMC}PMC7141756` },
  { id: 'on-ccjm', label: 'Cleveland Clinic Journal of Medicine: Updated cervical screening management, 2021', year: 2021, url: 'https://www.ccjm.org/node/11126' },
  { id: 'on-pregcx', label: 'ASCCP practice pearl: abnormal screening tests in pregnancy', year: 2021, url: 'https://asccp.org/practice-pearls/management-during-pregnancy' },
  { id: 'on-self25', label: 'ASCCP practice advisory: self-collection for cervical cancer screening, October 2025', year: 2025, url: 'https://asccp.org/wp-content/uploads/2025/11/ASCCP-Practice-Advisory-Self-Collection-for-Cervical-Cancer-Screening-final-updated-10-2-25.pdf' },
  { id: 'on-uspstfcx', label: 'USPSTF: Cervical cancer screening, draft recommendation of December 2024 (2018 statement still in force)', year: 2024, url: `${TF}draft-recommendation/cervical-cancer-screening-adults-adolescents` },
  { id: 'on-hrsa', label: 'HRSA Women\'s Preventive Services Guidelines update, Federal Register, January 5, 2026', year: 2026, url: 'https://www.govinfo.gov/content/pkg/FR-2026-01-05/html/2025-24235.htm' },
  { id: 'on-acs25', label: 'American Cancer Society: updated cervical cancer screening guideline, December 2025', year: 2025, url: 'https://pressroom.cancer.org/updated-cervical-cancer-screening-guidelines-2025', note: 'society press release' },
  { id: 'on-acogcx26', label: 'ACOG consensus statement: Screening for cervical cancer, April 2026', year: 2026, url: 'https://www.healio.com/news/womens-health-ob-gyn/20260424/acog-updates-cervical-cancer-screening-guidance-to-include-selfcollection-option', note: 'read through the Healio summary; the statement itself is closed' },
  { id: 'on-hivoi', label: 'NIH, CDC and IDSA: cervical screening in people with HIV, ages 21 to 29', year: 2024, url: 'https://clinicalinfo.hiv.gov/sites/default/files/guidelines/documents/adult-adolescent-oi/cervical-cancer-screening-21-29-adult-adolescent-oi.pdf' },
  { id: 'on-hivny', label: 'New York State AIDS Institute: cervical screening in adults with HIV', year: 2023, url: 'https://www.hivguidelines.org/snippet/hiv-care-cervical-screening-for-cervical-abnormalities-recs/' },
  { id: 'on-cdcvax', label: 'CDC: HPV vaccination considerations for clinicians', year: 2026, url: 'https://cdc.gov/hpv/hcp/vaccination-considerations/index.html' },
  { id: 'on-afpvax26', label: 'AAFP practice alert: child and adolescent immunization schedule. Am Fam Physician, August 2026', year: 2026, url: 'https://www.aafp.org/afp/2026/0800/editorials-practice-alert-child-adolescent-immunization-schedule' },
  { id: 'on-who', label: 'WHO: Global strategy to accelerate the elimination of cervical cancer', year: 2020, url: 'https://who.int/publications/i/item/9789240014107' },
  { id: 'on-nci', label: 'National Cancer Institute: Cervical cancer causes, risk factors and prevention', year: 2024, url: 'https://cancer.gov/types/cervical/causes-risk-prevention' },
  { id: 'on-ifcpc', label: 'IFCPC 2011 colposcopic terms, table in an open article (PMC9345135)', year: 2022, url: `${PMC}PMC9345135/table/T1` },
  { id: 'on-mccredie', label: 'McCredie MR and others. Natural history of CIN 3. Lancet Oncol 2008', year: 2008, url: `${PM}18407790/`, note: 'abstract' },
  { id: 'on-kyrgiou', label: 'Kyrgiou M and others. Adverse obstetric outcomes after treatment of cervical disease by cone depth. BMJ 2016', year: 2016, url: `${PMC}PMC4964801` },
  { id: 'on-figocx', label: 'FIGO 2018 staging of cervical cancer, table', year: 2021, url: `${PMC}PMC9298213/table/ijgo13865-tbl-0001` },
  { id: 'on-figocxrx', label: 'Bhatla N and others. FIGO report: Cancer of the cervix uteri, 2021 update', year: 2021, url: `${PMC}PMC9298213` },
  { id: 'on-shape', label: 'Plante M and others. Simple versus radical hysterectomy in low-risk cervical cancer (SHAPE). N Engl J Med 2024', year: 2024, url: `${PM}38416430/`, note: 'abstract' },
  { id: 'on-lacc', label: 'Ramirez PT and others. Minimally invasive versus abdominal radical hysterectomy (LACC). N Engl J Med 2018', year: 2018, url: `${PM}30380365/`, note: 'abstract' },
  { id: 'on-interlace', label: 'McCormack M and others. Induction chemotherapy before chemoradiation (INTERLACE). Lancet 2024', year: 2024, url: `${PM}39419054/`, note: 'abstract' },
  { id: 'on-a18', label: 'Lorusso D and others. Pembrolizumab with chemoradiotherapy (KEYNOTE-A18), overall survival. Lancet 2024', year: 2024, url: `${PM}39288779/`, note: 'abstract' },
  { id: 'on-acscxsurv', label: 'American Cancer Society: Cervical cancer survival rates', year: 2026, url: 'https://www.cancer.org/cancer/types/cervical-cancer/detection-diagnosis-staging/survival.html' },
  { id: 'on-figovu', label: 'Olawaiye AB and others. FIGO staging for carcinoma of the vulva: 2021 revision', year: 2021, url: `${PMC}PMC9290586` },
  { id: 'on-vin', label: 'Thuijs NB and others. Vulvar intraepithelial neoplasia and risk of cancer. Int J Cancer 2021', year: 2021, url: `${PM}32638382/`, note: 'abstract' },
  { id: 'on-imiq', label: 'Trutnovsky G and others. Topical imiquimod versus surgery for vulvar HSIL. Lancet 2022', year: 2022, url: `${PM}35483400/`, note: 'abstract' },

  { id: 'on-seercorp', label: 'SEER Cancer Stat Facts: Uterine cancer', year: 2026, url: 'https://seer.cancer.gov/statfacts/html/corp.html' },
  { id: 'on-clarke', label: 'Clarke MA and others. Postmenopausal bleeding and endometrial cancer risk. JAMA Intern Med 2018', year: 2018, url: `${PM}30083701/`, note: 'abstract' },
  { id: 'on-ccpmb', label: 'Cleveland Clinic Consult QD: 2026 ACOG guidance on postmenopausal bleeding', year: 2026, url: 'https://consultqd.clevelandclinic.org/new-guidance-supports-dual-assessment-methods-for-postmenopausal-bleeding', note: 'secondary source; the ACOG text is closed' },
  { id: 'on-cogpmb', label: 'Contemporary OB/GYN: ACOG updates guidance for evaluating postmenopausal bleeding, April 2026', year: 2026, url: 'https://www.contemporaryobgyn.net/view/acog-updates-guidance-for-evaluating-postmenopausal-bleeding', note: 'secondary source' },
  { id: 'on-doll24', label: 'Doll KM and others. Endometrial thickness as triage among Black individuals. JAMA Oncol 2024', year: 2024, url: `${PMC}PMC11211989/` },
  { id: 'on-sb98', label: 'Smith-Bindman R and others. Endovaginal ultrasound to exclude endometrial cancer. JAMA 1998', year: 1998, url: `${PM}9809732/`, note: 'abstract; the 39% false-positive rate is from PMC9356352' },
  { id: 'on-sb04', label: 'Smith-Bindman R and others. How thick is too thick? Ultrasound Obstet Gynecol 2004', year: 2004, url: `${PM}15386607/`, note: 'abstract' },
  { id: 'on-lacey', label: 'Lacey JV and others. Absolute risk of carcinoma after endometrial hyperplasia. J Clin Oncol 2010', year: 2010, url: `${PM}20065186/`, note: 'abstract' },
  { id: 'on-trimble', label: 'Trimble CL and others. Concurrent carcinoma with atypical hyperplasia (GOG). Cancer 2006', year: 2006, url: `${PM}16400639/`, note: 'abstract' },
  { id: 'on-acogein', label: 'ACOG Clinical Consensus 5: Endometrial intraepithelial neoplasia or atypical hyperplasia, 2023', year: 2023, url: 'https://guidelinecentral.com/guideline/3193776', note: 'summary of recommendations' },
  { id: 'on-rcog67', label: 'RCOG and BSGE Green-top Guideline 67: Endometrial hyperplasia', year: 2016, url: 'https://www.bsge.org.uk/wp-content/uploads/2016/03/gtg_67_endometrial_hyperplasia.pdf' },
  { id: 'on-femme', label: 'Janda M and others. LNG IUD for early endometrial cancer and atypical hyperplasia (feMMe). Gynecol Oncol 2021', year: 2021, url: `${PM}33762086/`, note: 'abstract' },
  { id: 'on-portec3', label: 'Leon-Castillo A and others. Molecular classification of the PORTEC-3 trial. J Clin Oncol 2020', year: 2020, url: `${PM}32749941/`, note: 'abstract' },
  { id: 'on-figo23', label: 'FIGO staging of endometrial cancer 2023, open article (PMC10482588)', year: 2023, url: `${PMC}PMC10482588` },
  { id: 'on-figo23tab', label: 'FIGO 2023 endometrial staging table', year: 2024, url: `${PMC}PMC10972650/table/TB2382906-1` },
  { id: 'on-fires', label: 'Rossi EC and others. Sentinel node biopsy in endometrial cancer (FIRES). Lancet Oncol 2017', year: 2017, url: `${PM}28159465/`, note: 'abstract' },
  { id: 'on-seom25', label: 'SEOM-GEICO clinical guideline on endometrial cancer, 2025', year: 2025, url: 'https://link.springer.com/article/10.1007/s12094-025-04046-1', note: 'Spanish society guideline' },
  { id: 'on-gy018', label: 'Eskander RN and others. Pembrolizumab plus chemotherapy in endometrial cancer (NRG-GY018). N Engl J Med 2023', year: 2023, url: `${PM}36972022/`, note: 'abstract' },
  { id: 'on-ruby', label: 'Mirza MR and others. Dostarlimab in endometrial cancer (RUBY). N Engl J Med 2023', year: 2023, url: `${PM}36972026/`, note: 'abstract' },
  { id: 'on-mmr', label: 'Molecular classification of endometrial cancer, open review (PMC8366203)', year: 2021, url: `${PMC}PMC8366203` },
  { id: 'on-plsd', label: 'Dominguez-Valentin M and others. Cancer risks in 6350 Lynch carriers. Genet Med 2020', year: 2020, url: `${PMC}PMC7371626` },
  { id: 'on-morc', label: 'FDA: Perform only contained morcellation when laparoscopic power morcellation is appropriate', year: 2020, url: 'https://www.fda.gov/medical-devices/safety-communications/update-perform-only-contained-morcellation-when-laparoscopic-power-morcellation-appropriate-fda' },

  { id: 'on-seerov', label: 'SEER Cancer Stat Facts: Ovarian cancer', year: 2026, url: 'https://seer.cancer.gov/statfacts/html/ovary.html' },
  { id: 'on-afpmass', label: 'AAFP: Adnexal masses: diagnosis and management. Am Fam Physician 2023', year: 2023, url: 'https://www.aafp.org/pubs/afp/issues/2023/1200/adnexal-masses.html' },
  { id: 'on-iota08', label: 'Timmerman D and others. Simple ultrasound-based rules for ovarian cancer. Ultrasound Obstet Gynecol 2008', year: 2008, url: `${PM}18504770/`, note: 'abstract' },
  { id: 'on-orads', label: 'Strachowski LM and others. O-RADS US v2022 update. Radiology 2023', year: 2023, url: `${PM}37698472/`, note: 'abstract' },
  { id: 'on-oradstab', label: 'Cancer Care Ontario: RADS quick reference with the O-RADS US v2022 descriptors', year: 2024, url: 'https://www.cancercareontario.ca/sites/ccocancercare/files/assets/rads-risk-categorization-and-anagement-quick-reference.pdf', note: 'Ontario adaptation; the ACR table needs a login' },
  { id: 'on-simple', label: 'Smith-Bindman R and others. Ovarian cancer risk by ultrasound findings. JAMA Intern Med 2019', year: 2019, url: `${PM}30419104/`, note: 'abstract' },
  { id: 'on-rmi90', label: 'Jacobs I and others. A risk of malignancy index. Br J Obstet Gynaecol 1990', year: 1990, url: `${PM}2223684/`, note: 'abstract' },
  { id: 'on-rmiuk', label: 'NHS Greater Glasgow and Clyde: Ovarian cysts in postmenopausal women (RMI scoring)', year: 2024, url: 'https://rightdecisions.scot.nhs.uk/shared-content/ggc-clinical-guidelines/gynaecology/ovarian-cysts-in-post-menopausal-women-549' },
  { id: 'on-roma', label: 'FDA 510(k) summary K103358: ROMA (HE4 EIA and ARCHITECT CA 125 II)', year: 2011, url: 'https://www.accessdata.fda.gov/cdrh_docs/pdf10/k103358.pdf' },
  { id: 'on-ukctocs', label: 'Menon U and others. Ovarian cancer screening and mortality (UKCTOCS). Lancet 2021', year: 2021, url: `${PM}33991479/`, note: 'abstract' },
  { id: 'on-uspstfov', label: 'USPSTF: Ovarian cancer screening, 2018', year: 2018, url: `${TF}recommendation/ovarian-cancer-screening` },
  { id: 'on-figoov', label: 'Berek JS and others. FIGO report: Cancer of the ovary, fallopian tube and peritoneum, 2021 update', year: 2021, url: `${PMC}PMC9298325` },
  { id: 'on-figoovtab', label: 'Merck Manual Professional: FIGO staging of ovarian, tubal and peritoneal cancer', year: 2025, url: 'https://www.merckmanuals.com/professional/multimedia/table/figo-surgical-staging-of-ovarian-fallopian-tube-and-peritoneal-cancer' },
  { id: 'on-germ', label: 'Tumor markers of ovarian neoplasms in the young, table (PMC10642215)', year: 2023, url: `${PMC}PMC10642215/table/T1` },
  { id: 'on-pregmass', label: 'Cavaco-Gomes J and others. Adnexal masses in pregnancy. 2016', year: 2016, url: `${PMC}PMC4826943` },
  { id: 'on-kuchen', label: 'Kuchenbaecker KB and others. Cancer risks for BRCA1 and BRCA2 carriers. JAMA 2017', year: 2017, url: `${PM}28632866/`, note: 'abstract' },
  { id: 'on-hbocsurg', label: 'Risk-reducing surgery by ovarian cancer gene. Fam Cancer 2024', year: 2024, url: 'https://link.springer.com/article/10.1007/s10689-024-00412-0', note: 'review; states the ages that NCCN uses' },
  { id: 'on-rrso', label: 'Risk-reducing salpingo-oophorectomy: meta-analysis on ovarian cancer and death (PMC4271468)', year: 2014, url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4271468/' },
  { id: 'on-hrtrrso', label: 'Hormone therapy after risk-reducing salpingo-oophorectomy (PMC7614764)', year: 2021, url: `${PMC}PMC7614764/` },
  { id: 'on-hanley', label: 'Hanley GE and others. Outcomes from opportunistic salpingectomy. JAMA Netw Open 2022', year: 2022, url: `${PM}35138400/`, note: 'abstract' },
  { id: 'on-solo1', label: 'DiSilvestro P and others. Olaparib maintenance, 7-year survival (SOLO1). J Clin Oncol 2023', year: 2023, url: `${PM}36082969/`, note: 'abstract' },
  { id: 'on-prima', label: 'ASCO Post: final overall survival with niraparib maintenance (PRIMA), 2024', year: 2024, url: 'https://ascopost.com/articles/2024/12-december/overall-survival-not-improved-with-maintenance-niraparib-in-advanced-ovarian-cancer/', note: 'news report of the trial' },
  { id: 'on-mirasol', label: 'Moore KN and others. Mirvetuximab soravtansine (MIRASOL). N Engl J Med 2023', year: 2023, url: `${PM}38055253/`, note: 'abstract' },
  { id: 'on-b96', label: 'FDA: pembrolizumab with paclitaxel for platinum-resistant ovarian cancer, February 2026', year: 2026, url: 'https://www.fda.gov/drugs/resources-information-approved-drugs/fda-approves-pembrolizumab-paclitaxel-platinum-resistant-epithelial-ovarian-fallopian-tube-or' },

  { id: 'on-afpbreast', label: 'AAFP: Common breast problems. Am Fam Physician 2019', year: 2019, url: 'https://www.aafp.org/pubs/afp/issues/2019/0415/p505.html' },
  { id: 'on-afpbreast12', label: 'AAFP: Common breast problems. Am Fam Physician 2012', year: 2012, url: 'https://www.aafp.org/pubs/afp/issues/2012/0815/p343.html' },
  { id: 'on-afpteen', label: 'AAFP: Breast masses in adolescents. Am Fam Physician 2012', year: 2012, url: 'https://www.aafp.org/pubs/afp/issues/2012/0815/p325.html' },
  { id: 'on-birads', label: 'StatPearls: BI-RADS', year: 2023, url: 'https://www.ncbi.nlm.nih.gov/books/NBK459169/' },
  { id: 'on-birads25', label: 'American College of Radiology: What is new in BI-RADS v2025', year: 2025, url: 'https://edge.sitecorecloud.io/americancoldf5f-acrorgf92a-productioncb02-3650/media/ACR/Files/RADS/BI-RADS/BIRADS-v2025-Whats-New.pdf' },
  { id: 'on-stavros', label: 'Stavros AT and others. Solid breast nodules: sonography. Radiology 1995', year: 1995, url: `${PM}7784555/`, note: 'abstract' },
  { id: 'on-hartmann05', label: 'Hartmann LC and others. Benign breast disease and the risk of breast cancer. N Engl J Med 2005', year: 2005, url: `${PM}16034008/`, note: 'abstract' },
  { id: 'on-hartmann15', label: 'Hartmann LC and others. Atypical hyperplasia of the breast. N Engl J Med 2015', year: 2015, url: `${PMC}PMC4347900` },
  { id: 'on-uspstfbr', label: 'USPSTF: Breast cancer screening, 2024', year: 2024, url: `${TF}recommendation/breast-cancer-screening` },
  { id: 'on-cisnet', label: 'Trentham-Dietz A and others. Modeling of breast screening strategies for the USPSTF. JAMA 2024', year: 2024, url: `${PMC}PMC11995725` },
  { id: 'on-acsbr', label: 'American Cancer Society: recommendations for the early detection of breast cancer', year: 2025, url: 'https://www.cancer.org/cancer/types/breast-cancer/screening-tests-and-early-detection/american-cancer-society-recommendations-for-the-early-detection-of-breast-cancer.html' },
  { id: 'on-fdadens', label: 'FDA: Understanding breast density', year: 2024, url: 'https://www.fda.gov/consumers/womens-health-topics/understanding-breast-density' },
  { id: 'on-chemoprev', label: 'USPSTF evidence summary: medications to reduce breast cancer risk, 2019', year: 2019, url: `${TF}document/evidence-summary/breast-cancer-medications-for-risk-reduction` },
  { id: 'on-pdqpreg', label: 'NCI PDQ: Breast cancer treatment during pregnancy', year: 2025, url: 'https://www.cancer.gov/types/breast/hp/pregnancy-breast-treatment-pdq' },
  { id: 'on-pabc', label: 'Imaging of pregnancy-associated breast cancer: meta-analysis (PMC12130698)', year: 2025, url: `${PMC}PMC12130698/` },
  { id: 'on-subtype', label: 'SEER Cancer Stat Facts: Breast cancer subtypes', year: 2026, url: 'https://seer.cancer.gov/statfacts/html/breast-subtypes.html' },
];

/* ─────────────────────────── 1. cervix, vulva and vagina ─────────────────────────── */
const T1: Topic = {
  id: 'cervix-screen', name: 'Cervical screening, precancer and cancer', short: 'Cervix', pillar: 'cancer', hue: 300, icon: 'Microscope',
  oneLiner: 'HPV that stays for years is the whole disease. Find it, sort it by type and cytology, and act on the risk of CIN 3 or worse, not on the name of the smear.',
  bigIdeas: [
    'Nearly everyone gets HPV and most clear it in 1 to 2 years. Persistence, not infection, makes cancer.',
    'One number drives the plan: the immediate risk of CIN 3 or worse. At 4% she gets a colposcopy; at 60% she can go straight to excision.',
    'History changes the same result. HPV-positive ASC-US carries 4.4% in a new patient and about 2% after a recent negative HPV test.',
    'CIN 3 is a silent decade or more. Left alone, 31% became cancer in 30 years; treated well, 0.7%.',
    'Excision protects the woman and costs the next baby some weeks: remove enough and no deeper.',
    'Stage and nodes choose between a knife and a beam. The aim is one definitive treatment, not both.',
  ],
  tools: ['hpv-story', 'ccs-engine', 'colpo-lab', 'cx-stage'],
  facts: [
    { title: 'Words to use', body: '- Transformation zone: the ring where glandular cells turn into squamous cells. HPV enters here.\n- Squamocolumnar junction: the inner edge of that ring; colposcopy is only as good as the view of it.\n- NILM, ASC-US, LSIL, ASC-H, HSIL, AGC: cytology results, from normal to high grade and glandular.\n- CIN 1, 2, 3: histology, by how much of the thickness is abnormal. CIN 3 is the true precancer.\n- AIS: adenocarcinoma in situ, the glandular precancer.\n- LEEP: excision with a wire loop. Cotest: cytology plus HPV on one visit. Dual stain: p16 and Ki-67 in the same cell.', src: ['on-asccp19', 'on-geno24', 'on-ifcpc'] },
    { title: 'From virus to cancer', body: 'Types 16 and 18 cause about 70% of cervical cancers. HPV infects basal cells at the transformation zone. Viral E6 removes p53 and E7 disables Rb, so damaged cells keep dividing.\n- Most infections go within 1 to 2 years.\n- Persistence for years leads to CIN 3.\n- Untreated CIN 3: 31.3% cancer at 30 years (95% CI 22.7 to 42.3). Adequately treated: 0.7%.\nSmoking, HIV, other immune suppression and exposure to DES in the womb raise the risk.', src: ['on-nci', 'on-mccredie'] },
    { title: 'Who gets screened, and how', varies: true, updated: 'Updated 2026', body: '- 21 to 29: cytology every 3 years (USPSTF, HRSA, ACOG).\n- 30 to 65: primary HPV every 5 years preferred. Cotest every 5 years or cytology every 3 years are alternatives.\n- American Cancer Society: start at 25 with primary HPV every 5 years.\n- Under 21: nobody at average risk.\nHRSA put this into insurance rules on January 5, 2026; most plans must cover it, with follow-up tests, from 2027. The USPSTF text of December 2024 was still a draft at the end of 2026.', src: ['on-uspstfcx', 'on-hrsa', 'on-acogcx26', 'on-acs25'] },
    { title: 'Self-collected HPV tests', updated: 'Updated 2026', body: 'A vaginal swab taken by the patient is an accepted primary HPV test at average risk, in the clinic or at home with an approved kit.\n- Negative: repeat in 3 years, not 5.\n- HPV 16 or 18: colposcopy. Other types: a clinician sample for cytology or dual stain.\n- Not for HIV, DES exposure, ages 21 to 24, symptoms such as bleeding, or follow-up of an abnormal result or treatment.', src: ['on-self25', 'on-acs25', 'on-acogcx26'] },
    { title: 'When to stop, and who never stops', varies: true, body: '- After 65: stop with 2 negative cotests or HPV tests, or 3 negative cytologies, in the past 10 years. The American Cancer Society wants negative HPV tests at 60 and 65.\n- After hysterectomy with the cervix out and no CIN 2 or worse ever: stop at any age.\n- After treated CIN 2, CIN 3 or AIS: every 3 years for at least 25 years, past 65 if needed.\n- HIV: cytology from diagnosis, yearly, then every 3 years after 3 normals; no stop at 65.', src: ['on-acogcx26', 'on-acs25', 'on-uspstfcx', 'on-asccp19', 'on-hivoi', 'on-hivny'] },
    { title: 'The risk ladder', body: 'Immediate risk of CIN 3 or worse:\n- 60% or more: excision without prior biopsy preferred.\n- 25 to under 60%: excision or colposcopy.\n- 4 to under 25%: colposcopy.\nUnder 4%, the 5-year risk sets the return:\n- 0.55% or more: 1 year.\n- 0.15 to under 0.55%: 3 years.\n- Under 0.15%: 5 years.\nExcision without biopsy applies only from age 25 and outside pregnancy.', src: ['on-asccp19'] },
    { title: 'The risks behind the ladder', body: 'Immediate CIN 3+ risk, HPV positive, type unknown: NILM 2.1%, ASC-US 4.4%, ASC-H 26%, HSIL 49%. HPV negative with HSIL still 25%.\nBy type with normal cytology: HPV 16 7.8%, HPV 18 4.3%, types 45, 31, 33/58, 52 and others 1.9%, types 56/59/66 0.5%. HPV 16 with HSIL is near 60%.\nTwo HPV-positive tests in a row go to colposcopy whatever the cytology.', src: ['on-risk20', 'on-geno24', 'on-demarco'] },
    { title: 'Results with their own rules', body: '- HPV 16 or 18: colposcopy even with normal cytology.\n- ASC-H: colposcopy even if HPV negative.\n- AGC: colposcopy and endocervical sampling, plus endometrial biopsy from 35.\n- Unsatisfactory: repeat in 2 to 4 months.\n- Under 25 with ASC-US or LSIL: cytology at 1 and 2 years; colposcopy if high grade or if it persists at 2 years.\n- Types 56/59/66 with low-grade cytology: 1 year.', src: ['on-asccp19', 'on-geno24', 'on-ccjm'] },
    { title: 'Reading the colposcope', body: 'Acetic acid turns crowded nuclei white. Iodine stains glycogen brown, so precancer stays yellow.\n- Minor: thin white, map-like border, fine mosaic and dots.\n- Major: dense and fast white, sharp border, coarse mosaic and dots, cuffed glands, ridge or inner border sign.\n- Invasion: atypical vessels, ulcer, irregular surface, bleeding.\nBiopsy 2 to 4 white areas. Sample the canal when the junction is hidden and she is not pregnant.', src: ['on-ifcpc', 'on-asccp19'] },
    { title: 'Treating precancer', body: '- CIN 1: watch.\n- CIN 2: treat, or colposcopy and HPV testing every 6 months for up to 2 years if a future pregnancy worries her more.\n- CIN 3: treat at any age outside pregnancy. Excision preferred, ablation acceptable.\n- AIS: cone, then hysterectomy; keep the uterus only with clear margins and strict follow-up.\nAfterwards: HPV test at 6 months, yearly for 3 years, then every 3 years for at least 25 years.', src: ['on-asccp19', 'on-ccjm'] },
    { title: 'What excision does to the next pregnancy', body: 'Birth before 37 weeks: 10.7% after treatment against 5.4% (RR 1.78, 95% CI 1.60 to 1.98). Loop excision 1.56, cold knife cone 2.70.\nBy depth: up to 10 to 12 mm 7.1%, from 15 to 17 mm 10.1%, against 3.4% untreated. Low birth weight and neonatal intensive care admission rise too. Women with untreated CIN already carry a small excess.\nPregnant now: same threshold for colposcopy, biopsy is safe, no curettage of the canal, no treatment unless cancer is suspected. Look again at 4 weeks or more after birth.', src: ['on-kyrgiou', 'on-pregcx', 'on-asccp19'] },
    { title: 'Cancer: stage and treat', updated: 'Updated 2024', body: 'FIGO 2018: IA under the microscope (to 5 mm), IB1 to 2 cm, IB2 to 4 cm, IB3 above, II upper vagina or parametrium, III lower vagina, side wall, kidney or nodes (IIIC), IV bladder, rectum or distant.\n- IA1: cone.\n- Up to 2 cm, low risk: simple hysterectomy with nodes. SHAPE, 700 women: pelvic recurrence 2.52 against 2.17% at 3 years, far less retention.\n- Radical hysterectomy is done open: LACC disease-free survival 96.5 against 86.0% by keyhole at 4.5 years.\n- IB3 to IVA: cisplatin chemoradiation. Induction chemotherapy raised 5-year survival from 72 to 80%; pembrolizumab raised 3-year survival from 74.8 to 82.6%.\n5-year survival: localized 91%, regional 62%, distant 20%.', src: ['on-figocx', 'on-figocxrx', 'on-shape', 'on-lacc', 'on-interlace', 'on-a18', 'on-acscxsurv'] },
    { title: 'Vulva and vagina', body: '- Vulvar HSIL: HPV driven, younger, often several spots. Cancer in 9.7% at 10 years. Excision, laser or imiquimod; cleared 80% with imiquimod against 79% with surgery. Rule out invasion by biopsy first.\n- Differentiated VIN: no HPV, older, in lichen sclerosus. Cancer in 50% at 10 years: excise.\n- Vulvar cancer stage: IA 2 cm or less and 1 mm deep or less; IB more; II lower urethra, vagina or anus; III nodes or upper extension; IV fixed or distant. More than 1 mm deep means groin nodes are assessed.\n- Vaginal precancer follows cervical disease and needs a full look at the vault.', src: ['on-vin', 'on-imiq', 'on-figovu'] },
    { title: 'The vaccine, and the wrangle over doses', varies: true, updated: 'Updated 2026', body: '- 9 to 14: two doses 6 to 12 months apart.\n- 15 to 26: three doses at 0, 1 to 2 and 6 months. Immunocompromised: three at any age.\n- 27 to 45: shared decision. Not started in pregnancy; no pregnancy test needed.\nA federal schedule of January 2026 cut this to one dose; a court stayed it and CDC took it down on March 16, 2026. AAP and AAFP kept the older schedule, and the FDA label has no one-dose schedule.\nWHO goal for 2030: 90% of girls vaccinated, 70% of women screened, 90% treated, to reach under 4 cases per 100,000.', src: ['on-cdcvax', 'on-afpvax26', 'on-who'] },
  ],
  traps: [
    'Calling a cervix you can see "abnormal" and sending cytology only. A visible lesion gets a biopsy, whatever the smear says.',
    'Letting a negative HPV test cancel ASC-H, AGC or HSIL. HPV-negative HSIL still carries 25%.',
    'Repeating a self-collected negative at 5 years. The interval is 3.',
    'Treating CIN 2 in a 22-year-old by reflex. Most regress, and depth of excision counts against her future preterm risk.',
    'Stopping at 65 after treated CIN 3. She needs 25 years of testing from the treatment.',
    'Hysterectomy for a "bulky cervix" with bleeding and no biopsy. A simple hysterectomy through a cancer spoils both surgery and radiation.',
  ],
};
const Q1: Question[] = [
  { id: 'cervix-screen-1', topic: 'cervix-screen', stem: 'A 38-year-old has her first primary HPV test. It is positive for HPV 18. Reflex cytology is normal. What is the next step?', choices: ['Repeat HPV test in 1 year', 'Colposcopy with endocervical sampling', 'Dual stain on the residual sample, then decide', 'Return to 5-year screening', 'Loop excision'], answer: 1, why: 'HPV 16 and 18 go to colposcopy whatever the cytology. HPV 18 favors the glandular cells of the canal, which cytology samples badly, so the canal is sampled too. A 1-year repeat or dual stain fits the other types. Excision needs a much higher risk than about 4%.', src: ['on-asccp19', 'on-geno24'] },
  { id: 'cervix-screen-2', topic: 'cervix-screen', stem: 'A 33-year-old has ASC-US with a positive HPV test (type not reported). Her HPV test 4 years ago was negative. What do you advise?', choices: ['HPV-based test in 1 year', 'Immediate colposcopy with biopsies', 'Loop excision', 'Cytology in 3 years', 'Return in 5 years'], answer: 0, why: 'Her last negative test halves the immediate CIN 3+ risk from 4.4% to about 2.0%, under the 4% line for colposcopy. This infection is new. Colposcopy would be right with no history on record. Three or 5 years is too long with a current infection.', src: ['on-risk20', 'on-asccp19'] },
  { id: 'cervix-screen-3', topic: 'cervix-screen', stem: 'A 22-year-old has LSIL on her first smear. She feels well. What is the best plan?', choices: ['Colposcopy within 4 weeks', 'HPV genotyping on the sample', 'Ablation of the transformation zone', 'Repeat cytology in 1 year', 'No further testing until 30'], answer: 3, why: 'Under 25, low-grade cytology is repeated at 1 and 2 years, and only high-grade or persistent change goes to colposcopy. Most infections clear at this age. HPV typing would not change the plan, and treatment would add preterm birth risk for no gain.', src: ['on-asccp19', 'on-kyrgiou'] },
  { id: 'cervix-screen-4', topic: 'cervix-screen', stem: 'A 41-year-old with completed childbearing has HSIL cytology and HPV 16. She is not pregnant. Which statement is right?', choices: ['Repeat cytology in 6 months', 'Colposcopy is required before any treatment', 'Excision without prior biopsy is preferred', 'Hysterectomy is the first treatment', 'HPV vaccination replaces treatment'], answer: 2, why: 'HPV 16 with HSIL carries about a 60% immediate risk of CIN 3 or worse, the level at which going straight to excision is preferred from age 25 outside pregnancy. Colposcopy first is allowed but adds a visit where patients get lost. Hysterectomy without a cone could cut through a hidden cancer.', src: ['on-asccp19', 'on-demarco'] },
  { id: 'cervix-screen-5', topic: 'cervix-screen', stem: 'At 14 weeks of pregnancy, a 30-year-old has HSIL. Colposcopy shows a dense white lesion and biopsy reads CIN 3. No sign of invasion. What now?', choices: ['Loop excision at 16 weeks', 'Endocervical curettage', 'Cesarean birth at 37 weeks', 'Cryotherapy, provided it is done before 20 full weeks', 'Repeat colposcopy in 12 to 24 weeks'], answer: 4, why: 'CIN 3 is not treated in pregnancy unless cancer is suspected. Look again in 12 to 24 weeks, or defer to 4 weeks or more after birth, then treat. Excision and curettage in pregnancy risk bleeding and loss. CIN does not change the route of birth.', src: ['on-pregcx', 'on-asccp19'] },
  { id: 'cervix-screen-6', topic: 'cervix-screen', stem: 'MRI and examination show a 5 cm cervical squamous cancer with parametrial spread, no nodes, normal kidneys. What is the stage and the backbone of treatment?', choices: ['IB3, radical hysterectomy', 'IIB, cisplatin chemoradiation with brachytherapy', 'IIIB, carboplatin and paclitaxel until progression', 'IIA2, simple hysterectomy', 'IIB, open radical hysterectomy'], answer: 1, why: 'Parametrium without the pelvic wall is IIB. From IB3 to IVA the backbone is cisplatin chemoradiation with brachytherapy, now with induction chemotherapy or pembrolizumab in many patients. Surgery first would leave positive margins and add radiation. IIIB needs the side wall or a blocked kidney.', src: ['on-figocx', 'on-figocxrx', 'on-a18'] },
  { id: 'cervix-screen-7', topic: 'cervix-screen', stem: 'A 28-year-old who wants children has CIN 3. She asks what a loop excision does to a later pregnancy. Which answer fits the evidence?', choices: ['It has no effect on pregnancy', 'It raises preterm birth, more with greater depth', 'It makes vaginal birth impossible', 'It causes miscarriage in most first pregnancies after it', 'It should wait until her family is complete'], answer: 1, why: 'Preterm birth before 37 weeks was 7.1% with shallow excision and about 10% at 15 mm or more, against 3.4% untreated. The answer is a shallow, complete excision, not delay: untreated CIN 3 became cancer in 31% over 30 years. Vaginal birth remains normal.', src: ['on-kyrgiou', 'on-mccredie'] },
];
const F1: Flashcard[] = [
  ['Transformation zone', 'The ring where columnar cells become squamous. HPV enters here and nearly all precancer starts here.'],
  ['Immediate CIN 3+ risk that sends her to colposcopy', '4% or more.'],
  ['When may excision skip the biopsy?', 'Risk 60% or more (preferred) or 25 to under 60% (acceptable), age 25 or older, not pregnant.'],
  ['5-year return needs what 5-year risk?', 'Under 0.15%. A negative HPV test gives 0.14%.'],
  ['Self-collected HPV negative: next test', '3 years. Clinician-collected: 5 years.'],
  ['HPV 16 or 18 with normal cytology', 'Colposcopy.'],
  ['Untreated CIN 3 at 30 years', '31.3% invasive cancer. Treated: 0.7%.'],
  ['Colposcopic signs of invasion', 'Atypical vessels, ulcer, irregular surface, contact bleeding.'],
  ['FIGO IB1, IB2, IB3', 'Confined to cervix, deeper than 5 mm: up to 2 cm, over 2 to 4 cm, over 4 cm.'],
  ['HPV testing after treatment of CIN 2 or worse', '6 months, yearly for 3 years, then every 3 years for at least 25 years.'],
].map(([front, back], i) => ({ id: `fc-cervix-screen-${i + 1}`, topic: 'cervix-screen', front, back }));
const C1: CaseFile[] = [
  { id: 'case-cervix-screen-1', topic: 'cervix-screen', title: 'The swab from home', setting: 'Family medicine clinic, 36-year-old, last smear 9 years ago', src: ['on-self25', 'on-geno24', 'on-asccp19', 'on-kyrgiou', 'on-ccjm'], takeaway: 'Self-collection finds women that clinics miss, but the positive ones must come in. Type and cytology set the risk, histology sets the treatment, and depth of excision matters for the next pregnancy.',
    steps: [
      { prompt: 'She dislikes speculum exams and asks for the home kit. Which question decides if it suits her?', choices: [
        { text: 'Has she any bleeding after sex or between periods?', correct: true, feedback: 'Symptoms need a speculum and maybe a biopsy. Self-collection is for screening only.' },
        { text: 'Has she had more than five partners in her lifetime so far?', feedback: 'Partner number does not change the screening test.' },
        { text: 'Has she been vaccinated against HPV?', feedback: 'Vaccinated women are screened the same way.' } ] },
      { prompt: 'No symptoms. The swab comes back positive.', data: [{ label: 'HPV', value: 'positive, type 31', flag: 'high' }, { label: 'Prior tests', value: 'none in 9 years' }], choices: [
        { text: 'Repeat the home swab in 3 years', feedback: 'That is the interval for a negative swab.' },
        { text: 'Clinician sample for cytology or dual stain', correct: true, feedback: 'A type other than 16 or 18 needs triage, and a vaginal swab holds no cervical cells.' },
        { text: 'Loop excision at the next visit, without a biopsy', feedback: 'HPV alone never justifies excision.' } ] },
      { prompt: 'She comes. The cervix looks normal.', data: [{ label: 'Cytology', value: 'ASC-H', flag: 'high' }], choices: [
        { text: 'Cytology again in 6 months', feedback: 'ASC-H goes to colposcopy at every age and HPV status.' },
        { text: 'Colposcopy', correct: true, feedback: 'HPV-positive ASC-H carries about a 26% risk of CIN 3 or worse.' },
        { text: 'HPV test in 1 year', feedback: 'Right for normal cytology, not for ASC-H.' } ] },
      { prompt: 'Colposcopy: dense white patch with a sharp border at 1 o\'clock, junction fully seen. How do you biopsy?', choices: [
        { text: 'One biopsy from the center', feedback: 'Single biopsies miss disease.' },
        { text: 'Four-quadrant random biopsies, skipping the white area', feedback: 'Aim at what you see.' },
        { text: 'Two to four biopsies from the white area', correct: true, feedback: 'Two to four targeted samples give the best yield.' } ] },
      { prompt: 'Histology: CIN 3. She wants another child next year.', choices: [
        { text: 'Loop excision, as shallow as clears the lesion', correct: true, feedback: 'CIN 3 is treated. Keeping depth low keeps the preterm risk closer to baseline.' },
        { text: 'Observe every 6 months until after the pregnancy', feedback: 'Observation is an option for CIN 2, not CIN 3.' },
        { text: 'Hysterectomy after her next birth', feedback: 'It is overtreatment, and it delays care for a lesion with 31% cancer risk.' } ] },
      { prompt: 'Margins are clear. When is the first test of cure?', choices: [
        { text: 'Cytology at 3 years', feedback: 'Too late and the wrong test.' },
        { text: 'HPV-based test at 6 months', correct: true, feedback: 'Then yearly for 3 years, then every 3 years for at least 25 years.' },
        { text: 'No test, because the margins are clear', feedback: 'Clear margins lower the risk but do not end it.' } ] },
    ] },
  { id: 'case-cervix-screen-2', topic: 'cervix-screen', title: 'Bleeding at 22 weeks', setting: 'Antenatal clinic, 34-year-old, second pregnancy, bleeding after sex', src: ['on-figocx', 'on-figocxrx', 'on-pregcx', 'on-acscxsurv'], takeaway: 'Look at the cervix of every pregnant woman who bleeds. A visible lesion is biopsied, staged and discussed with oncology, neonatology and the family together.',
    steps: [
      { prompt: 'The placenta is fundal on ultrasound. What next?', choices: [
        { text: 'Reassure: spotting is common', feedback: 'Bleeding needs a cause.' },
        { text: 'Speculum examination', correct: true, feedback: 'With previa excluded it is safe, and it takes one minute.' },
        { text: 'Cytology at the postpartum visit', feedback: 'That could cost 5 months.' } ] },
      { prompt: 'There is a 2.5 cm friable mass on the anterior lip. Her smear 3 years ago was normal.', choices: [
        { text: 'Repeat cytology and wait', feedback: 'Smears of a tumor can read as blood and debris.' },
        { text: 'Treat as cervicitis', feedback: 'A mass is not cervicitis.' },
        { text: 'Biopsy the mass now', correct: true, feedback: 'Biopsy is safe in pregnancy. Have pressure and silver nitrate ready.' } ] },
      { prompt: 'Squamous carcinoma. MRI without contrast: 2.5 cm, confined to the cervix, no enlarged nodes. FIGO stage?', data: [{ label: 'Largest size', value: '25 mm', flag: 'high' }, { label: 'Parametrium', value: 'free' }], choices: [
        { text: 'IB1', feedback: 'IB1 stops at 2 cm.' },
        { text: 'IB2', correct: true, feedback: 'Over 2 cm and up to 4 cm, confined to the cervix.' },
        { text: 'IIA1', feedback: 'That needs the upper vagina.' } ] },
      { prompt: 'She wants to keep the pregnancy. What can the team offer after 20 weeks?', choices: [
        { text: 'Delay with close watch or chemotherapy, then birth and surgery', correct: true, feedback: 'After 20 weeks delay has shown no clear harm in IA2 to IB2. Platinum chemotherapy can bridge if needed.' },
        { text: 'Pelvic radiation now, with a lead shield over the uterus and fetus', feedback: 'Pelvic radiation ends the pregnancy.' },
        { text: 'Vaginal birth at term', feedback: 'Birth through a tumor risks bleeding and spread to the tear.' } ] },
      { prompt: 'Birth is planned. What do you prepare?', choices: [
        { text: 'Induction at 39 weeks', feedback: 'Too late and the wrong route.' },
        { text: 'Low transverse cesarean at 37 weeks, hysterectomy 6 weeks later', feedback: 'The lower segment is next to the tumor.' },
        { text: 'Classical cesarean with radical hysterectomy by about 34 weeks', correct: true, feedback: 'Give steroids for the lungs first. A 34-week baby still needs a neonatal team for breathing, feeding and temperature.' } ] },
    ] },
];

/* ─────────────────────────── 2. uterus ─────────────────────────── */
const T2: Topic = {
  id: 'uterine-cancer', name: 'Endometrial hyperplasia and cancer', short: 'Uterus', pillar: 'cancer', hue: 315, icon: 'Layers',
  oneLiner: 'Bleeding after menopause is cancer in about 1 in 11 until tissue says otherwise. The tissue then gives two names, the shape and the molecule, and both steer the treatment.',
  bigIdeas: [
    'Estrogen without progesterone makes the lining grow. Obesity, anovulation, tamoxifen and unopposed estrogen all work through that door.',
    'Nine of ten endometrial cancers bleed, so most are found early, if someone samples the first bleed.',
    'A thin lining on ultrasound no longer ends the work-up alone. Since 2026 most women get a scan and a biopsy.',
    'Atypia changes everything: without it 4.6% progress in 19 years; with it 4 in 10 uteri already hold cancer.',
    'Four molecular classes outrank grade. POLE tumors hardly ever return; p53-abnormal tumors need chemotherapy.',
    'Every endometrial cancer gets mismatch-repair testing. It finds Lynch families and picks patients for immunotherapy.',
  ],
  tools: ['pmb-engine', 'ec-molecular', 'ec-stage'],
  facts: [
    { title: 'Words to use', body: '- Endometrial thickness: both layers together, measured at the thickest point in the midline.\n- Hyperplasia without atypia: crowded glands, normal cells; a reaction to estrogen.\n- EIN or atypical hyperplasia: a clonal precancer.\n- LVSI: tumor in lymph or blood vessels; substantial means 5 or more vessels.\n- MMR: mismatch-repair proteins MLH1, PMS2, MSH2, MSH6. Loss makes the tumor MMR deficient.\n- NSMP: no specific molecular profile.\n- Sentinel node: the first node to drain the tumor, found with dye.\n- Carcinosarcoma: a carcinoma that has changed shape, treated as high-grade carcinoma.', src: ['on-figo23', 'on-acogein', 'on-fires', 'on-mmr'] },
    { title: 'How common, how deadly', body: 'United States 2026: about 68,270 new uterine cancers and 14,450 deaths. Median age 64, lifetime risk 3.1%.\n5-year survival: localized 94.9% (67% of cases), regional 70.1%, distant 19.9%, all 80.9%.\nIt is the most common gynecologic cancer, and cases are still rising.', src: ['on-seercorp', 'on-cogpmb'] },
    { title: 'Bleeding after menopause: the chance', body: 'Pooled over 129 studies, 9% (95% CI 8 to 11) of women who bleed after menopause have endometrial cancer; in North American studies 5% (3 to 11). Of women with the cancer, 91% had bled.\nMost others have atrophy, a polyp or hormone effect. One drop of blood 12 months after the last period counts.', src: ['on-clarke'] },
    { title: 'The work-up since April 2026', updated: 'Updated 2026', varies: true, body: 'ACOG: transvaginal ultrasound and endometrial biopsy together for most women.\nBiopsy may be left out only if ALL hold:\n- a single episode\n- a lining seen in full, 4 mm or less\n- no strong risk factor (hormone therapy, tamoxifen, BMI above 30, no births, genetic risk, race, diabetes)\n- quick access back to care.\nThe older rule let 4 mm or less stand alone. Many countries still triage by thickness first.', src: ['on-ccpmb', 'on-cogpmb'] },
    { title: 'What thickness can and cannot do', body: 'At 5 mm the scan finds 96% of cancers but flags 39% of women without cancer. A 10% starting risk falls to about 1% after a thin scan.\nIt fails when the lining is not fully seen, and it was tuned in mostly White women. Among 210 Black women with cancer, 9.5% lay under 4 mm and 11.4% under 5 mm; with a partly seen lining the misses reached 26.1%.\nHigh-grade cancers can grow in a thin, atrophic lining.', src: ['on-sb98', 'on-doll24', 'on-ccpmb'] },
    { title: 'Thick lining without bleeding', body: 'In a decision model, a lining above 11 mm without bleeding carried a 6.7% risk; 11 mm or less, 0.002%. So an incidental 6 mm needs no biopsy, and any bleeding later does.\nTamoxifen thickens the tissue under the lining. In users without bleeding, routine scans create work and find little; in users who bleed, sample. Tamoxifen doubles endometrial cancer (RR 2.25).', src: ['on-sb04', 'on-chemoprev'] },
    { title: 'A biopsy that says "insufficient"', body: 'It is an answer only with a thin, fully seen lining, one bleed and no risk factor. Otherwise go to hysteroscopy with directed sampling. The same holds for a normal biopsy when bleeding returns: office samplers take a strip and miss polyps and focal tumors.', src: ['on-ccpmb', 'on-doll24'] },
    { title: 'Hyperplasia without atypia', varies: true, body: 'Progression to cancer: 1.2% at 4 years, 1.9% at 9, 4.6% at 19.\n- Remove the estrogen source: weight, anovulation, unopposed estrogen, an ovarian tumor.\n- LNG IUD first, or continuous oral progestin, for at least 6 months. Cyclic progestin is not enough.\n- Biopsy every 6 months until 2 in a row are clear; then yearly if BMI is 35 or more or oral drugs were used.\n- Hysterectomy for atypia, no response at 12 months, relapse or persistent bleeding.', src: ['on-lacey', 'on-rcog67'] },
    { title: 'Atypical hyperplasia (EIN)', body: 'At hysterectomy 42.6% (123 of 289) already had carcinoma, a third of those into muscle. Left alone, 27.5% progress by 19 years.\n- Exclude cancer: hysteroscopy with sampling is the most accurate way.\n- Treatment: total hysterectomy. Not supracervical, and no ablation, which scars the cavity and hides recurrence.\n- To keep fertility or avoid surgery: LNG IUD or oral progestin, biopsy every 3 months until 2 are clear, hysterectomy after childbearing.\nThe LNG IUD cleared 82% of atypical hyperplasia at 6 months in women with obesity.', src: ['on-trimble', 'on-lacey', 'on-acogein', 'on-rcog67', 'on-femme'] },
    { title: 'Molecular classes', updated: 'Updated 2023', body: 'Read them in this order: POLE, then MMR, then p53. The first positive wins.\n5-year freedom from recurrence in high-risk disease (PORTEC-3): POLE 98%, NSMP 74%, MMR deficient 72%, p53 abnormal 48%.\nChemoradiation beat radiation alone only clearly in p53 abnormal: 59 against 36%.\nThe order matters: a POLE tumor with odd p53 staining still behaves as POLE.', src: ['on-portec3', 'on-figo23'] },
    { title: 'Stage, 2023 version', varies: true, updated: 'Updated 2023', body: 'Non-aggressive means endometrioid grade 1 or 2.\n- IA1 endometrium or polyp, IA2 under half the wall, IA3 plus one intact ovary; IB half or more; IC aggressive without invasion.\n- IIA cervix stroma, IIB substantial LVSI, IIC aggressive with invasion.\n- IIIA serosa or adnexa, IIIB vagina or pelvic peritoneum, IIIC nodes. IVA bladder or bowel, IVB abdomen, IVC distant.\nMolecular overrides in early disease: POLE becomes IAmPOLEmut, p53 abnormal with invasion becomes IICmp53abn. Many US units still record the 2009 stage; write which one you used.', src: ['on-figo23tab', 'on-figo23'] },
    { title: 'Surgery and what follows', body: 'Hysterectomy, both tubes and ovaries, minimally invasive, uterus out whole. Sentinel nodes found 97.2% of node-positive disease (95% CI 85 to 100) and replace full dissection when mapping works.\nAfter surgery, by risk:\n- low, and early POLE: nothing\n- intermediate: vaginal brachytherapy\n- substantial LVSI or cervix stroma: pelvic radiation\n- p53 abnormal, serous or stage III: chemotherapy with radiation.\nAdvanced: carboplatin, paclitaxel and pembrolizumab or dostarlimab. In MMR-deficient disease 74 against 38% were progression free at 12 months, and 61.4 against 15.7% at 24 months with dostarlimab.', src: ['on-fires', 'on-seom25', 'on-gy018', 'on-ruby'] },
    { title: 'Lynch syndrome', body: 'About 25 to 30% of endometrial cancers lose MMR, and about 3% of all are Lynch. Loss of MLH1 and PMS2 is silencing by methylation in some 90%: test methylation first. Loss of MSH2 or MSH6, or MLH1 without methylation, goes to germline testing.\nEndometrial cancer by 75: MSH2 48.9%, MSH6 41.1%, MLH1 37.0%, PMS2 12.8%. Ovarian: 17.4, 10.8, 11.0 and 3.0%.', src: ['on-mmr', 'on-plsd'] },
    { title: 'Keeping the uterus; sarcoma', body: 'A wish for pregnancy with grade 1 endometrioid cancer and no muscle invasion on MRI: hysteroscopic removal plus progestin or LNG IUD, then hysterectomy after childbearing. The LNG IUD cleared 43% of such cancers at 6 months.\nSarcoma starts in muscle or stroma and imitates a fibroid. Suspect growth or new bleeding after menopause. No test rules it out before surgery, so the FDA bars power morcellation after menopause, over 50, or with suspected cancer, and elsewhere only inside a containment bag.', src: ['on-seom25', 'on-femme', 'on-morc'] },
  ],
  traps: [
    'Stopping at "4 mm, atrophy" in a woman who has bled twice. Thickness does not cover repeat bleeding.',
    'Reading insufficient tissue as negative with a 9 mm lining.',
    'Offering ablation for heavy bleeding before the lining has been sampled, or for EIN.',
    'Supracervical hysterectomy for EIN: 4 in 10 have cancer, and the cervix stays behind.',
    'Giving chemotherapy to an early POLE tumor because it is grade 3.',
    'Sending every MLH1 loss to genetics without a methylation test, and forgetting to send MSH6 loss.',
  ],
};
const Q2: Question[] = [
  { id: 'uterine-cancer-1', topic: 'uterine-cancer', stem: 'A 63-year-old with BMI 34 bled once last week. Ultrasound: lining 3.5 mm, fully seen. What does current US guidance advise?', choices: ['No further test unless she bleeds again', 'Repeat ultrasound in 3 months', 'Endometrial biopsy as well', 'Vaginal estrogen and review in a year', 'Hysterectomy'], answer: 2, why: 'Since April 2026 ACOG pairs ultrasound with tissue sampling for most women. Biopsy may be skipped only with one episode, a fully seen lining of 4 mm or less and no strong risk factor; a BMI above 30 is one. Waiting for a second bleed is the older rule, and it misses aggressive cancers in thin linings.', src: ['on-ccpmb', 'on-cogpmb'] },
  { id: 'uterine-cancer-2', topic: 'uterine-cancer', stem: 'A 48-year-old has atypical endometrial hyperplasia on office biopsy and has finished childbearing. She is fit. Best treatment?', choices: ['Endometrial ablation', 'Total hysterectomy', 'Supracervical hysterectomy', 'Cyclic progestin for 12 days a month', 'Repeat biopsy in 1 year'], answer: 1, why: 'Carcinoma was already present in 42.6% of uteri removed for this biopsy diagnosis, so total hysterectomy is definitive. Ablation scars over residual disease, and a supracervical operation can leave tumor in the cervix. Cyclic progestin is too weak even for hyperplasia without atypia.', src: ['on-trimble', 'on-acogein'] },
  { id: 'uterine-cancer-3', topic: 'uterine-cancer', stem: 'A grade 3 endometrioid cancer has 60% muscle invasion and no spread. Testing: POLE mutation present, p53 staining abnormal. How is it classed?', choices: ['p53 abnormal, IICmp53abn', 'NSMP, IB', 'Unclassifiable', 'MMR deficient, stage IIC by histology', 'POLE mutated, IAmPOLEmut'], answer: 4, why: 'The order is POLE, MMR, p53: a pathogenic POLE mutation wins, and late p53 changes in such tumors are passengers. FIGO 2023 moves it to IAmPOLEmut, with 98% free of recurrence at 5 years, and no adjuvant treatment is advised. Calling it p53 abnormal would add needless chemotherapy.', src: ['on-figo23', 'on-portec3', 'on-seom25'] },
  { id: 'uterine-cancer-4', topic: 'uterine-cancer', stem: 'Immunostaining of an endometrial cancer in a 51-year-old shows loss of MSH2 and MSH6. What is next?', choices: ['Germline testing and genetic counseling', 'MLH1 methylation test', 'No action, because this loss is always sporadic', 'POLE sequencing only', 'Repeat staining in a year'], answer: 0, why: 'MSH2 loss is seldom sporadic and points to Lynch syndrome, with a 48.9% endometrial and 17.4% ovarian risk by 75, and a high colon cancer risk for her and her family. Methylation testing belongs to loss of MLH1 and PMS2, where about 90% is silencing.', src: ['on-mmr', 'on-plsd'] },
  { id: 'uterine-cancer-5', topic: 'uterine-cancer', stem: 'An ultrasound for bloating in a 67-year-old who has never bled shows a lining of 7 mm. What do you advise?', choices: ['Hysteroscopy', 'Office biopsy', 'Progestin for 3 months, then rescan', 'No biopsy; return if she bleeds', 'Pelvic MRI'], answer: 3, why: 'Without bleeding the modeled cut-off is 11 mm: at or under it the risk was 0.002%. The 4 mm rule was built for women who bleed. Biopsy or hysteroscopy here adds pain and false alarms; bleeding at any later time restarts the work-up.', src: ['on-sb04'] },
  { id: 'uterine-cancer-6', topic: 'uterine-cancer', stem: 'A 29-year-old with PCOS (renamed PMOS in 2026) has hyperplasia without atypia and wants a pregnancy later. Best first treatment?', choices: ['Total hysterectomy', 'Combined pill for 1 month, then stop and rescan', 'LNG IUD with biopsies every 6 months', 'Hysteroscopic ablation', 'Letrozole at once'], answer: 2, why: 'The LNG IUD gives the highest regression with the fewest side effects; treat at least 6 months and repeat biopsy until two are clear. Progression without atypia is 1.2% at 4 years, so hysterectomy is far too much. Ablation would end her fertility, and ovulation induction waits for a normal lining.', src: ['on-rcog67', 'on-lacey'] },
  { id: 'uterine-cancer-7', topic: 'uterine-cancer', stem: 'Stage III endometrial cancer, MMR deficient, measurable disease. Which first-line plan has the strongest support?', choices: ['Megestrol alone', 'Carboplatin, paclitaxel and pembrolizumab', 'Vaginal brachytherapy alone after hysterectomy', 'Doxorubicin alone', 'Olaparib alone'], answer: 1, why: 'In NRG-GY018 pembrolizumab with chemotherapy kept 74% of MMR-deficient patients progression free at 12 months against 38% (HR 0.30, 95% CI 0.19 to 0.48). Dostarlimab gave a similar gain in RUBY. Brachytherapy treats the vaginal cuff in earlier disease, and hormones suit low-grade, receptor-positive relapse.', src: ['on-gy018', 'on-ruby'] },
];
const F2: Flashcard[] = [
  ['Chance of endometrial cancer when a woman bleeds after menopause', '9% pooled; about 5% in North American studies.'],
  ['When may the biopsy be skipped (ACOG 2026)?', 'One bleed, lining fully seen and 4 mm or less, no strong risk factor, quick access back.'],
  ['Biopsy threshold without bleeding', 'Above 11 mm.'],
  ['Cancer already present with atypical hyperplasia', '42.6%.'],
  ['Progression of hyperplasia without atypia', '1.2% at 4 years, 4.6% at 19 years.'],
  ['Order for molecular class', 'POLE, then MMR, then p53, else NSMP.'],
  ['5-year freedom from recurrence by class', 'POLE 98, NSMP 74, MMR deficient 72, p53 abnormal 48%.'],
  ['Substantial LVSI', '5 or more vessels involved. FIGO 2023: IIB.'],
  ['MLH1 and PMS2 loss: next test', 'MLH1 methylation. About 90% are sporadic.'],
  ['Highest endometrial risk among Lynch genes', 'MSH2: 48.9% by 75.'],
].map(([front, back], i) => ({ id: `fc-uterine-cancer-${i + 1}`, topic: 'uterine-cancer', front, back }));
const C2: CaseFile[] = [
  { id: 'case-uterine-cancer-1', topic: 'uterine-cancer', title: 'Two spots and a thin lining', setting: 'Gynecology office, 66-year-old Black woman, diabetes, spotting twice in a month', src: ['on-ccpmb', 'on-doll24', 'on-portec3', 'on-figo23', 'on-seom25', 'on-fires'], takeaway: 'Thin is not safe when bleeding repeats or the lining is hard to see. Tissue, then the molecule, then the stage.',
    steps: [
      { prompt: 'Her examination is normal. What do you order?', data: [{ label: 'BMI', value: '32', flag: 'high' }, { label: 'HbA1c', value: '7.9%', flag: 'high' }], choices: [
        { text: 'Ultrasound, and biopsy only if over 4 mm', feedback: 'That was the old rule. She has bled twice and has risk factors.' },
        { text: 'Ultrasound and endometrial biopsy', correct: true, feedback: 'Both, as ACOG has advised for most women since 2026.' },
        { text: 'Vaginal estrogen, then review', feedback: 'Atrophy is a diagnosis made after tissue.' } ] },
      { prompt: 'The scan shows 3.8 mm, partly hidden by a fibroid. The biopsy is "insufficient".', choices: [
        { text: 'Reassure: under 4 mm is atrophy', feedback: 'Among Black women with cancer, up to 26% were missed when the lining was only partly seen.' },
        { text: 'Repeat the scan in 6 months, or sooner if she bleeds', feedback: 'Another scan has the same blind spot.' },
        { text: 'Hysteroscopy with directed biopsy', correct: true, feedback: 'An unseen lining and no tissue mean she has not been tested yet.' } ] },
      { prompt: 'Hysteroscopy finds a small ragged area. Pathology: serous carcinoma, p53 abnormal, POLE wild type, MMR intact.', choices: [
        { text: 'Oncology referral, imaging, hysterectomy with sentinel nodes', correct: true, feedback: 'Serous cancer spreads early, so also sample the omentum and image the chest and abdomen.' },
        { text: 'LNG IUD for 6 months', feedback: 'Progestin fits grade 1 endometrioid tumors only.' },
        { text: 'Hysterectomy by the local team, then nodes later if needed', feedback: 'She needs staging in one operation.' } ] },
      { prompt: 'Final pathology: 20% muscle invasion, nodes negative, no other spread. FIGO 2023 stage?', choices: [
        { text: 'IA2', feedback: 'That needs non-aggressive histology.' },
        { text: 'IB', feedback: 'IB is half the wall or more in low-grade tumors.' },
        { text: 'IICmp53abn', correct: true, feedback: 'Abnormal p53 with any muscle invasion. The 2009 stage would have been IA.' } ] },
      { prompt: 'What follows surgery?', choices: [
        { text: 'Nothing: the nodes are clear', feedback: 'Half of p53-abnormal high-risk cancers recur within 5 years.' },
        { text: 'Chemotherapy with radiation', correct: true, feedback: 'In PORTEC-3, 59 against 36% stayed free of recurrence at 5 years in this class.' },
        { text: 'Vaginal brachytherapy only', feedback: 'It fits intermediate-risk disease.' } ] },
    ] },
  { id: 'case-uterine-cancer-2', topic: 'uterine-cancer', title: 'A pregnancy after EIN', setting: 'Fertility clinic, 32-year-old, periods every 3 to 5 months for years', src: ['on-acogein', 'on-rcog67', 'on-femme', 'on-trimble', 'on-mmr', 'on-plsd'], takeaway: 'Fertility-sparing care is a time-limited loan: prove there is no invasion, treat with progestin, sample every 3 months, use the window for pregnancy, then remove the uterus.',
    steps: [
      { prompt: 'Heavy bleeding for 3 weeks after 4 months without a period. Pregnancy test negative.', data: [{ label: 'BMI', value: '41', flag: 'high' }, { label: 'Hemoglobin', value: '9.2 g/dL (92 g/L)', flag: 'low' }], choices: [
        { text: 'Endometrial biopsy', correct: true, feedback: 'Years of estrogen without progesterone justify sampling long before 45.' },
        { text: 'Clomiphene to induce ovulation', feedback: 'Not onto an unsampled lining.' },
        { text: 'Ablation to stop the bleeding', feedback: 'It would end fertility and hide disease.' } ] },
      { prompt: 'Biopsy: atypical hyperplasia. She wants children. First step before drugs?', choices: [
        { text: 'Start progestin today, since the biopsy has given the diagnosis', feedback: 'Four in ten with this biopsy have cancer already.' },
        { text: 'Hysteroscopy with sampling, and imaging of uterus and ovaries', correct: true, feedback: 'It is the most accurate way to find cancer and invasion.' },
        { text: 'Total hysterectomy next week', feedback: 'Standard if she had finished childbearing. She has not.' } ] },
      { prompt: 'No cancer found. Which treatment?', choices: [
        { text: 'Oral progesterone for 10 days each month', feedback: 'Cyclic treatment is not enough.' },
        { text: 'Combined pill', feedback: 'The dose reaching the lining is far lower than with an LNG IUD.' },
        { text: 'LNG IUD, with weight and glucose care', correct: true, feedback: '82% of atypical hyperplasia cleared at 6 months in women with obesity.' } ] },
      { prompt: 'How do you follow her?', choices: [
        { text: 'Biopsy every 3 months until two in a row are clear', correct: true, feedback: 'No clearance by 12 months, or cancer at any time: hysterectomy.' },
        { text: 'Ultrasound every 6 months, biopsy if over 4 mm', feedback: 'Thickness cannot show atypia, least of all under a progestin.' },
        { text: 'Biopsy only if she bleeds', feedback: 'Progestin stops the bleeding even when disease stays.' } ] },
      { prompt: 'Two biopsies are clear. Her mother had colon cancer at 44 and an aunt had endometrial cancer at 47.', choices: [
        { text: 'No bearing on her care', feedback: 'It could change everything for her and her future children.' },
        { text: 'Offer genetic counseling for Lynch syndrome', correct: true, feedback: 'A carrier faces up to 48.9% endometrial risk by 75 and needs early colonoscopy.' },
        { text: 'CA-125 and ultrasound every 6 months', feedback: 'It does not screen for Lynch cancers.' } ] },
      { prompt: 'She has twins after fertility treatment. What do you advise when her family is complete?', choices: [
        { text: 'Stop all follow-up', feedback: 'Relapse after progestin is common.' },
        { text: 'Hysterectomy', correct: true, feedback: 'The cause, her estrogen exposure, is still there.' },
        { text: 'Endometrial ablation', feedback: 'Not after EIN.' } ] },
    ] },
];

/* ─────────────────────────── 3. adnexal mass ─────────────────────────── */
const T3: Topic = {
  id: 'adnexal-mass', name: 'Ovarian masses and cancer', short: 'Ovary', pillar: 'cancer', hue: 280, icon: 'ScanSearch',
  oneLiner: 'Most cysts are harmless and most ovarian cancers are found late. The scan separates them better than any blood test, and the right surgeon matters more than the fast one.',
  bigIdeas: [
    'Age and picture first, blood second. A simple cyst carried a 3-year cancer risk of 0 to 0.5 per 1000 at any age.',
    'Fluid is friendly; solid tissue with blood flow, papillae and ascites are not.',
    'CA-125 is normal in half of stage I cancers and high in endometriosis, infection, menses and pregnancy.',
    'Most high-grade serous cancer starts in the end of the tube, so removing tubes at another operation prevents some of it.',
    'No screening test saves lives at average risk. Genes do: find BRCA before the cancer.',
    'In the young think germ cell: AFP, hCG and LDH, and keep the uterus and the other ovary.',
  ],
  tools: ['iota-lab', 'rmi-calc', 'ovary-markers', 'brca-planner'],
  facts: [
    { title: 'Words to use', body: '- Unilocular: one chamber. Multilocular: three or more.\n- Septum: a thin wall across a cyst.\n- Papillary projection: solid tissue of 3 mm or more growing from the wall into the cyst.\n- Color score: blood flow in the mass, 1 none to 4 very strong.\n- Borderline tumor: atypical growth without invasion.\n- Debulking: removing all visible tumor.\n- HRD: homologous recombination deficiency, a repair defect that includes BRCA loss.\n- Platinum resistant: relapse within 6 months of platinum.', src: ['on-oradstab', 'on-figoov', 'on-prima'] },
    { title: 'What it is, by age', body: '- Before puberty: a dermoid in about half, but up to a quarter are malignant, mostly germ cell. \n- 20s to 40s: functional cysts, endometrioma, dermoid. Simple cysts under 5 cm usually go in 6 to 12 weeks.\n- After menopause: cystadenoma and cancer. Median age at cancer 63.\nUnited States 2026: 21,010 new ovarian cancers and 12,450 deaths; lifetime risk 1.1%.', src: ['on-afpmass', 'on-seerov'] },
    { title: 'Functional and classic benign cysts', body: '- Follicle: simple, thin, 3 cm or less.\n- Corpus luteum: thick wall, ring of flow.\n- Hemorrhagic cyst: lace-like strands, clot with a concave edge, no flow inside.\n- Endometrioma: even ground-glass echoes.\n- Dermoid: bright fat, lines and dots of hair, shadow.\nA classic lesion under 10 cm carries under 1% risk. Sudden pain with any of them: torsion or rupture, see [[acute-pelvis]].', src: ['on-oradstab', 'on-orads'] },
    { title: 'IOTA simple rules', body: 'Malignant signs: M1 irregular solid, M2 ascites, M3 four or more papillae, M4 irregular multilocular-solid of 10 cm or more, M5 very strong flow.\nBenign signs: B1 unilocular, B2 largest solid part under 7 mm, B3 shadows, B4 smooth multilocular under 10 cm, B5 no flow.\nOnly M signs: malignant. Only B: benign. Both or neither: no answer, ask an expert.\nThey gave an answer in 76%, with sensitivity 95% and specificity 91% in prospective testing.', src: ['on-iota08'] },
    { title: 'O-RADS ultrasound', updated: 'Updated 2022', body: '- 1 normal\n- 2 almost surely benign, under 1%\n- 3 low, 1 to under 10%\n- 4 intermediate, 10 to under 50%\n- 5 high, 50% or more\nVersion 2022 moved smooth two-chamber cysts down to 2, credited shadowing in smooth solid masses, and advised ultrasound follow-up for category 3 that is not removed. MRI helps most for masses with solid tissue.', src: ['on-orads', 'on-oradstab'] },
    { title: 'Simple cysts: leave them', varies: true, body: 'Simple cysts were found in 24% of women under 50 and 13% of older women, with no rise in cancer.\nO-RADS follow-up: none up to 5 cm before menopause or 3 cm after it; one scan at 12 months for larger ones under 10 cm.\nA British pathway repeats scan and CA-125 every 6 months for a year from 3 to 5 cm after menopause, and refers above 5 cm.', src: ['on-simple', 'on-oradstab', 'on-rmiuk'] },
    { title: 'Markers and scores', body: '- CA-125 above 35 U/mL: malignant in about 40% after menopause, 13% before. Normal in half of stage I.\n- RMI = ultrasound points (0, 1, 3) x menopause (1 or 3) x CA-125. At 200: sensitivity 85%, specificity 97%.\n- ROMA adds HE4: high from 1.31 before and 2.77 after menopause on the 0 to 10 scale of the FDA summary. Only for women over 18 already heading for surgery, never for screening.\nMarkers never overrule a frightening scan.', src: ['on-afpmass', 'on-rmi90', 'on-roma'] },
    { title: 'Operate, watch or refer', body: '- Refer to gynecologic oncology: O-RADS 5, ascites, nodules, fixed mass, raised CA-125 after menopause or a very high value before it.\n- Operate locally: symptoms, growth, large benign lesions, fertility plans.\n- Watch: O-RADS 2, and 3 with follow-up.\nRemove a suspicious mass whole, in a bag. Rupture turns stage IA into IC1. Never aspirate a suspicious cyst.', src: ['on-afpmass', 'on-oradstab', 'on-figoovtab'] },
    { title: 'In pregnancy', body: 'Found in up to 2.4% of pregnancies; up to 71% resolve, up to 5% are malignant, often borderline.\n- Ultrasound first, then MRI without contrast.\n- CA-125 can exceed 1000 U/mL in the first trimester. Do not order it then.\n- Persistent large or suspicious masses: laparoscopy early in the second trimester, when the placenta makes the progesterone and the uterus is still small.\n- Torsion can happen at any time, most in the first trimester, and is an emergency.\nSurgery at that point rarely harms the fetus; delay of a torsion or cancer can.', src: ['on-afpmass', 'on-pregmass'] },
    { title: 'Cancer types and where they start', body: '- High-grade serous: up to 80% begin in the fimbria. Advanced at diagnosis, p53 mutated.\n- Endometrioid and clear cell: linked with endometriosis and Lynch.\n- Mucinous: check bowel, appendix, stomach and pancreas for the true source.\n- Low-grade serous: slow, less chemosensitive.\n- Borderline: about 95% alive at 10 years; one ovary can stay.\nAbout 20% are hereditary, so every epithelial cancer gets germline and tumor BRCA testing.', src: ['on-figoov', 'on-hbocsurg'] },
    { title: 'Stage and survival', body: 'I ovaries or tubes (IC1 spill, IC2 rupture before surgery or surface tumor, IC3 cells in fluid). II pelvis. IIIA1 nodes only, IIIA2 microscopic, IIIB to 2 cm, IIIC over 2 cm outside the pelvis. IVA pleural fluid with cells, IVB liver or spleen tissue or beyond.\n5-year survival: localized 91.9% (22% of cases), regional 70.1%, distant 31.5% (54% of cases), all 52.0%.\nBloating, early fullness, pelvic pain or urgency on 12 or more days a month, new within a year: scan her.', src: ['on-figoovtab', 'on-seerov', 'on-afpmass'] },
    { title: 'Treatment of epithelial cancer', updated: 'Updated 2026', body: '- Surgery to no visible disease, before or after 3 to 4 cycles. Carboplatin AUC 5 to 6 and paclitaxel 175 mg/m², 6 cycles.\n- BRCA: olaparib for 2 years; 67.0 against 46.5% alive at 7 years (HR 0.55).\n- HRD without BRCA: a PARP inhibitor doubled 5-year freedom from progression (35 against 16%) but not survival. Repair proficient: little gain.\n- Platinum resistant: mirvetuximab if folate receptor alpha is high (median 16.5 against 12.8 months). Since February 2026 pembrolizumab with paclitaxel if PD-L1 CPS is 1 or more (18.2 against 14.0 months).', src: ['on-figoov', 'on-solo1', 'on-prima', 'on-mirasol', 'on-b96'] },
    { title: 'Germ cell and sex cord tumors', body: '- Yolk sac: AFP. Dysgerminoma: LDH. Choriocarcinoma: hCG. Immature teratoma: AFP sometimes.\n- Remove one ovary, keep the uterus and the other ovary at every stage. Then bleomycin, etoposide and cisplatin when needed; cure is usual.\n- Granulosa cell: inhibin B and AMH. Early puberty in a girl, bleeding after menopause in a woman. Sample the endometrium. Relapses come late.\n- Sertoli-Leydig: androgens, deep voice, hair.', src: ['on-germ', 'on-figoov'] },
    { title: 'Screening, genes and prevention', body: '- Average risk: USPSTF grade D. UKCTOCS, 202,562 women: 0.6% died of it in every arm. Surgery for false alarms had up to 15% major complications.\n- To age 80: BRCA1 ovary 44%, breast 72%; BRCA2 17% and 69%.\n- Tubes and ovaries out: BRCA1 at 35 to 40, BRCA2 40 to 45, RAD51C/D and BRIP1 45 to 50. Ovarian cancer HR 0.19, death HR 0.32.\n- Hormone therapy until about 51 is offered if she has had no breast cancer.\n- Removing tubes at hysterectomy or sterilization: 0 serous cancers in 25,889 women against 5.3 expected.', src: ['on-uspstfov', 'on-ukctocs', 'on-kuchen', 'on-hbocsurg', 'on-rrso', 'on-hrtrrso', 'on-hanley'] },
  ],
  traps: [
    'Ordering CA-125 in a 25-year-old with a cyst and cramps. Endometriosis, menses and PID raise it.',
    'Trusting a normal CA-125 against a solid mass with flow.',
    'Following a simple 4 cm cyst every 3 months for years.',
    'Draining a suspicious cyst "to see what it is". It spreads cells and tells you little.',
    'Removing the uterus and both ovaries from a teenager with a dysgerminoma.',
    'Calling a mucinous tumor ovarian before anyone has looked at the appendix and bowel.',
  ],
};
const Q3: Question[] = [
  { id: 'adnexal-mass-1', topic: 'adnexal-mass', stem: 'A 58-year-old has a 2.6 cm thin-walled cyst with clear fluid, no septa and no flow, found on a scan for hip pain. What do you do?', choices: ['CA-125 now', 'Repeat scan in 6 weeks', 'Laparoscopic removal', 'No follow-up', 'MRI with contrast'], answer: 3, why: 'A simple cyst of 3 cm or less after menopause is O-RADS 2 and needs no follow-up. Simple cysts had a 3-year cancer risk of 0 to 0.5 per 1000. CA-125 would add false alarms, and surgery harms more than the cyst.', src: ['on-oradstab', 'on-simple'] },
  { id: 'adnexal-mass-2', topic: 'adnexal-mass', stem: 'A 64-year-old has an 11 cm multilocular mass with solid parts, irregular walls, strong flow and ascites. CA-125 is 24 U/mL. What is the best next step?', choices: ['Refer to gynecologic oncology', 'Repeat CA-125 in 3 months', 'Drain the ascites and the cyst', 'Local laparoscopic cystectomy', 'Reassure: the marker is normal'], answer: 0, why: 'Ascites, solid tissue with flow and irregular walls put this at O-RADS 5, a risk of 50% or more. CA-125 is normal in about half of stage I cancers and in many mucinous and clear cell tumors, so it cannot cancel the scan. Draining or cutting into the mass can spread disease and upstage her.', src: ['on-oradstab', 'on-iota08', 'on-afpmass'] },
  { id: 'adnexal-mass-3', topic: 'adnexal-mass', stem: 'A 61-year-old has a mass with solid areas and is bilateral on ultrasound. CA-125 is 60 U/mL. What is her risk of malignancy index?', choices: ['60', '180', '360', '540', '120'], answer: 3, why: 'Two ultrasound features give U = 3 and menopause gives M = 3, so 3 x 3 x 60 = 540, well over the cut-off of 200. An answer of 180 forgets one of the two factors of 3; 60 uses CA-125 alone.', src: ['on-rmi90', 'on-rmiuk'] },
  { id: 'adnexal-mass-4', topic: 'adnexal-mass', stem: 'A 15-year-old has a fast-growing 14 cm solid ovarian mass. AFP is 4,200 ng/mL; hCG is negative. What is the likely tumor and the right operation?', choices: ['Dysgerminoma; both ovaries removed', 'Yolk sac tumor; one ovary removed', 'Granulosa tumor; total hysterectomy', 'Dermoid; aspiration', 'Serous carcinoma; full debulking with hysterectomy'], answer: 1, why: 'A high AFP in a teenager with a fast solid mass means yolk sac tumor. Fertility-sparing surgery is standard at every stage because platinum chemotherapy cures most. Dysgerminoma raises LDH, not AFP, and still keeps the other ovary. Serous carcinoma is a disease of older women.', src: ['on-germ', 'on-figoov'] },
  { id: 'adnexal-mass-5', topic: 'adnexal-mass', stem: 'A 36-year-old BRCA1 carrier has two children and wants no more. What do you recommend to lower her ovarian cancer risk?', choices: ['CA-125 and ultrasound every 6 months until 50', 'Removal of tubes and ovaries now', 'Tubal ligation with clips', 'Removal of tubes and ovaries at 50', 'Combined pill until menopause as the only step'], answer: 1, why: 'Surgery at 35 to 40, once childbearing is done, cut ovarian cancer by about 80% (HR 0.19) and all-cause death too. Screening has not lowered deaths. Waiting to 50 suits BRIP1 or RAD51C/D, whose cancers come later. Hormone therapy until about 51 protects bone and heart if she has had no breast cancer.', src: ['on-hbocsurg', 'on-rrso', 'on-hrtrrso'] },
  { id: 'adnexal-mass-6', topic: 'adnexal-mass', stem: 'At 9 weeks of pregnancy a scan shows a 5 cm smooth thin-walled cyst with a ring of flow. She has no pain. Best plan?', choices: ['CA-125 today', 'Laparoscopic cystectomy this week', 'Repeat scan at 18 to 20 weeks', 'Methotrexate', 'Progesterone injections'], answer: 2, why: 'This is a corpus luteum, and up to 71% of masses resolve; the anatomy scan is the time to look again. CA-125 is high in normal early pregnancy. Removing the corpus luteum before the placenta takes over risks losing the pregnancy. Pain would change the plan: torsion peaks in the first trimester.', src: ['on-afpmass', 'on-pregmass'] },
  { id: 'adnexal-mass-7', topic: 'adnexal-mass', stem: 'A 45-year-old at average risk asks for yearly CA-125 and ultrasound because a friend died of ovarian cancer. What does the evidence say?', choices: ['It lowers deaths by 20%', 'It helps only after menopause', 'It finds more early cancer and lowers deaths', 'It lowers deaths only if both tests are done every year', 'It does not lower deaths'], answer: 4, why: 'In UKCTOCS 0.6% of women died of ovarian cancer in the screened and unscreened arms alike, though more stage I disease was found. False positives led to surgery with major complications in up to 15%. The useful step is a family history, and genetic testing if it is positive.', src: ['on-ukctocs', 'on-uspstfov'] },
];
const F3: Flashcard[] = [
  ['IOTA malignant signs', 'Irregular solid, ascites, 4 or more papillae, irregular multilocular-solid of 10 cm or more, very strong flow.'],
  ['IOTA benign signs', 'Unilocular, solid part under 7 mm, shadows, smooth multilocular under 10 cm, no flow.'],
  ['O-RADS risk bands 2 to 5', 'Under 1%, 1 to under 10%, 10 to under 50%, 50% or more.'],
  ['RMI', 'U (0, 1, 3) x M (1, 3) x CA-125. Cut-off 200.'],
  ['CA-125 in stage I cancer', 'Normal in about half.'],
  ['AFP, LDH, hCG, inhibin', 'Yolk sac, dysgerminoma, choriocarcinoma, granulosa cell.'],
  ['BRCA1 and BRCA2 ovarian risk to 80', '44% and 17%.'],
  ['Surgery age BRCA1, BRCA2, BRIP1 or RAD51C/D', '35 to 40, 40 to 45, 45 to 50.'],
  ['Origin of high-grade serous cancer', 'The fimbrial end of the tube in up to 80%.'],
  ['Stage IC1', 'Tumor confined to the ovary or tube, spilled at surgery.'],
].map(([front, back], i) => ({ id: `fc-adnexal-mass-${i + 1}`, topic: 'adnexal-mass', front, back }));
const C3: CaseFile[] = [
  { id: 'case-adnexal-mass-1', topic: 'adnexal-mass', title: 'Tight jeans', setting: 'Primary care, 62-year-old, 4 months of bloating and early fullness', src: ['on-afpmass', 'on-oradstab', 'on-rmi90', 'on-figoovtab', 'on-solo1', 'on-kuchen'], takeaway: 'New bloating most days after 50 earns a pelvic scan. Picture first, the right surgeon next, genes for the family, then the drug that fits the repair defect.',
    steps: [
      { prompt: 'She was given fiber and a proton pump inhibitor. The symptoms come nearly every day. Next?', choices: [
        { text: 'A stronger laxative', feedback: 'Twelve or more days a month within the past year is a positive symptom index.' },
        { text: 'Pelvic examination, CA-125 and ultrasound', correct: true, feedback: 'Ovarian cancer whispers through the gut and bladder.' },
        { text: 'Colonoscopy alone, then review in 3 months', feedback: 'It may be needed, but it does not see the ovary.' } ] },
      { prompt: 'Results are back. What is the RMI?', data: [{ label: 'Ultrasound', value: 'bilateral masses with solid areas, ascites', flag: 'high' }, { label: 'CA-125', value: '480 U/mL', flag: 'high' }], choices: [
        { text: '480', feedback: 'You left out both multipliers.' },
        { text: '1,440', feedback: 'One factor of 3 is missing.' },
        { text: '4,320', correct: true, feedback: '3 x 3 x 480. O-RADS 5 as well.' } ] },
      { prompt: 'Who should operate?', choices: [
        { text: 'A gynecologic oncologist in a cancer center', correct: true, feedback: 'Residual tumor is the strongest prognostic factor under a surgeon\'s control.' },
        { text: 'The first general surgeon with a free slot', feedback: 'She would need a second operation.' },
        { text: 'Nobody until the ascites has been drained twice', feedback: 'Drain for comfort, not as a plan.' } ] },
      { prompt: 'At surgery there are 4 cm omental deposits; no liver tissue disease, pleura clear. Stage?', choices: [
        { text: 'IIIB', feedback: 'That is up to 2 cm.' },
        { text: 'IIIC', correct: true, feedback: 'Deposits over 2 cm beyond the pelvis.' },
        { text: 'IVB', feedback: 'It needs disease inside liver or spleen, or outside the abdomen.' } ] },
      { prompt: 'High-grade serous. No visible disease remains. She responds to carboplatin and paclitaxel. Germline BRCA1 mutation. What next?', choices: [
        { text: 'Olaparib maintenance for 2 years', correct: true, feedback: '67.0 against 46.5% alive at 7 years in SOLO1.' },
        { text: 'Observation until CA-125 rises above 35 U/mL', feedback: 'She would lose the largest gain on offer.' },
        { text: 'Second-look laparotomy', feedback: 'It does not improve survival and is no longer routine.' } ] },
      { prompt: 'Her 33-year-old daughter comes along.', choices: [
        { text: 'Yearly CA-125 and ultrasound for the daughter', feedback: 'Screening does not save lives.' },
        { text: 'Counseling and a test for the family mutation', correct: true, feedback: 'She has a 50% chance. A carrier starts breast MRI and plans surgery at 35 to 40.' },
        { text: 'Remove the daughter\'s ovaries now', feedback: 'Half the daughters of carriers do not have the gene. Test first.' } ] },
    ] },
  { id: 'case-adnexal-mass-2', topic: 'adnexal-mass', title: 'The gymnast', setting: 'Pediatric emergency department, 13-year-old, lower belly swelling for 5 weeks', src: ['on-afpmass', 'on-germ', 'on-figoov'], takeaway: 'A solid mass in a girl is a germ cell tumor until markers and pathology speak. Take the markers first, spare the uterus and the other ovary, and send her where children with cancer are treated.',
    steps: [
      { prompt: 'Periods began a year ago. She is well, with a firm mass to the navel. What is the first test after a urine pregnancy test?', choices: [
        { text: 'CT of the abdomen', feedback: 'Radiation first is the wrong order in a child.' },
        { text: 'Pelvic ultrasound through the abdomen', correct: true, feedback: 'No radiation, no vaginal probe needed.' },
        { text: 'Laxatives, a diary and review in a month', feedback: 'A mass to the navel is not constipation.' } ] },
      { prompt: 'Ultrasound: 15 cm solid lobulated ovarian mass with flow, normal other ovary.', choices: [
        { text: 'CA-125 only', feedback: 'It adds little at 13.' },
        { text: 'AFP, hCG, LDH and inhibin', correct: true, feedback: 'Draw them before surgery: they name the tumor and follow it later.' },
        { text: 'Needle biopsy through the abdominal wall', feedback: 'It risks spill and upstaging.' } ] },
      { prompt: 'What do these results suggest?', data: [{ label: 'LDH', value: '1,900 U/L', flag: 'high' }, { label: 'AFP', value: '3 ng/mL' }, { label: 'hCG', value: '18 IU/L', flag: 'high' }], choices: [
        { text: 'Yolk sac tumor', feedback: 'AFP would be high.' },
        { text: 'Dysgerminoma', correct: true, feedback: 'LDH with a small hCG from giant cells and a normal AFP.' },
        { text: 'Granulosa cell tumor', feedback: 'Inhibin and early puberty would be the clues.' } ] },
      { prompt: 'Which operation?', choices: [
        { text: 'Remove the uterus and both ovaries', feedback: 'It gains nothing and costs her fertility and hormones.' },
        { text: 'Remove the affected ovary and tube intact, inspect the rest', correct: true, feedback: 'Take washings and look at the nodes, omentum and other ovary. Do not wedge a normal ovary.' },
        { text: 'Aspirate it and shell it out through small laparoscopy ports', feedback: 'Rupture upstages the tumor.' } ] },
      { prompt: 'Stage IA dysgerminoma. The parents ask about periods and children.', choices: [
        { text: 'She will need hormone replacement', feedback: 'One ovary is enough for puberty, periods and pregnancy.' },
        { text: 'Both are expected to be normal; follow with LDH and scans', correct: true, feedback: 'Surveillance after surgery is standard in many centers for stage IA. Late relapse is usually cured by platinum drugs.' },
        { text: 'Chemotherapy has to start this week to protect the other ovary', feedback: 'Not for a completely removed stage IA dysgerminoma.' } ] },
    ] },
];

/* ─────────────────────────── 4. breast ─────────────────────────── */
const T4: Topic = {
  id: 'breast', name: 'Breast: lumps, screening and risk', short: 'Breast', pillar: 'cancer', hue: 335, icon: 'Shield',
  oneLiner: 'A lump gets examination, imaging and tissue until all three agree. Screening is a trade: a few deaths averted for many recalls, and the numbers can be shown to her.',
  bigIdeas: [
    'Triple assessment works only when the three parts agree. If one disagrees, you are not finished.',
    'Under 30 start with ultrasound, from 40 with mammography. A normal image does not close the case of a lump you can feel.',
    'BI-RADS turns a picture into a probability, and the probability into an action.',
    'Biennial screening from 40 to 74 averts about 8 breast cancer deaths per 1000 women and costs about 1376 false alarms.',
    'Atypia on a biopsy is a risk marker for both breasts: about 1% a year.',
    'A lump in pregnancy or lactation is scanned within days, not blamed on milk.',
  ],
  tools: ['breast-lump', 'nipple-discharge', 'screening-tradeoff'],
  facts: [
    { title: 'Words to use', body: '- Triple assessment: examination, imaging and biopsy.\n- BI-RADS: the 0 to 6 scale for reports.\n- Concordant: pathology explains the picture.\n- Spiculated: spikes radiating from a mass.\n- Overdiagnosis: a cancer found by screening that would never have troubled her.\n- False-positive recall: called back, no cancer.\n- Density: share of gland and fiber on a mammogram.\n- HR and HER2: hormone receptors and the growth receptor that define subtype.', src: ['on-birads', 'on-cisnet', 'on-afpbreast12', 'on-subtype'] },
    { title: 'Which picture first', body: '- Under 30: ultrasound.\n- 30 to 39: either; many units do both.\n- 40 or over: diagnostic mammography plus ultrasound.\n- Pregnant: ultrasound, then mammography with shielding if needed. Lactating: ultrasound first under 30.\nMammography misses 10 to 15% of cancers that can be felt. With both tests negative the negative predictive value is 97 to 100%, and a lump that still worries you is biopsied anyway.', src: ['on-afpbreast', 'on-afpbreast12', 'on-pabc'] },
    { title: 'BI-RADS, the numbers', updated: 'Updated 2025', body: '0 incomplete. 1 negative. 2 benign. 3 probably benign, under 2%: image at 6 months. 4A 2 to 10%, 4B 10 to 50%, 4C 50 to 95%: biopsy. 5 95% or more: biopsy, urgent. 6 proven cancer.\nThe 2025 edition added the nonmass lesion on ultrasound, split category 0 by what is missing, and dropped "microlobulated" and "developing asymmetry".', src: ['on-birads', 'on-afpbreast12', 'on-birads25'] },
    { title: 'Ultrasound signs', body: 'Benign: oval, wider than tall, smooth edge, thin capsule, bright behind.\nSuspicious: irregular, taller than wide, spiky, angular or blurred edge, shadow behind, calcifications.\nWith strict criteria, a solid lump called benign was benign in 99.5% (750 nodules, 2 missed cancers). One suspicious sign is enough to leave category 3.', src: ['on-stavros', 'on-birads'] },
    { title: 'Cysts and fibroadenomas', body: '- Simple cyst: benign. Aspirate for pain; clear fluid and a vanished lump end it. Bloody fluid or a residual lump: biopsy.\n- Complicated cyst (debris): BI-RADS 3. Solid and cystic: 4.\n- Fibroadenoma: rubbery and mobile. Leave it if the picture is typical or a core proves it. Biopsy or excise if it grows or is large.\n- Phyllodes: fast growth, leaf-like clefts. Excise with a margin.', src: ['on-afpbreast', 'on-afpbreast12', 'on-afpteen'] },
    { title: 'Adolescents', body: 'Up to 95% of breast masses are fibroadenomas, and 0.02% of masses removed are malignant. A disc under the nipple at the start of puberty is a normal breast bud: never biopsy it.\n- Watch 2 to 4 months.\n- Ultrasound, no mammogram.\n- Biopsy above 2 cm or growth over 1 cm.\n- Excise above 5 cm, fast growth, skin change or distortion, planned to spare the developing breast.', src: ['on-afpteen'] },
    { title: 'Benign biopsy, later risk', body: 'Relative risk of cancer over a median 15 years:\n- Nonproliferative (cysts, plain change): 1.27, and none without family history.\n- Proliferative without atypia (papilloma, sclerosing adenosis): 1.88.\n- Atypical ductal or lobular hyperplasia: 4.24, about 30% at 25 years, either breast.\nAtypical ductal hyperplasia on a core is excised, because 15 to 30% turn out to be cancer.', src: ['on-hartmann05', 'on-hartmann15'] },
    { title: 'Nipple discharge', body: '- Physiologic: both sides, many ducts, green, gray or milky, only when squeezed. No imaging.\n- Galactorrhea: pregnancy test, prolactin, TSH, drug list.\n- Pathologic: spontaneous, one duct, one side, bloody, clear or serous, or with a lump. Image; if normal, duct excision or follow-up at 6 months and imaging for 1 to 2 years.\nPapilloma is the usual cause; up to 21% of those biopsied have cancer. Cytology misses too much to help.', src: ['on-afpbreast', 'on-afpbreast12'] },
    { title: 'Breast pain and infection', body: 'Pain with a normal examination and mammogram means cancer in about 0.5%. Cyclic pain needs no image if screening is current; focal pain does.\nFitted bra, then topical diclofenac. Tamoxifen or danazol only for severe, lasting pain. Vitamin E, evening primrose and cutting caffeine do not work.\nMastitis and abscess are in puerperium. Redness that fails antibiotics needs a skin biopsy: inflammatory cancer.', src: ['on-afpbreast'] },
    { title: 'Screening at average risk', varies: true, updated: 'Updated 2024', body: '- USPSTF 2024: every 2 years, 40 to 74 (grade B). From 75, not enough evidence.\n- American Cancer Society: optional from 40, yearly 45 to 54, then every 1 or 2 years while life expectancy is 10 years or more.\n- ACOG: from 40, yearly or every 2 years.\n- Routine examination by hand is not advised by the Cancer Society.\nBlack women die of it about 40% more often; starting at 40 rather than 50 averts about 1.8 more deaths per 1000.', src: ['on-uspstfbr', 'on-acsbr'] },
    { title: 'What 1000 women get', body: 'Models, tomosynthesis against no screening, per 1000 women over life:\n- every 2 years, 50 to 74: 6.7 deaths averted, 873 false alarms, 136 benign biopsies, 12 overdiagnosed\n- every 2 years, 40 to 74: 8.2, 1376, 201, 14\n- yearly, 40 to 74: 10.3, 2096, 288, 21\nStarting at 40 adds about 1.5 lives and 500 false alarms.', src: ['on-cisnet'] },
    { title: 'Density and high risk', updated: 'Updated 2024', body: 'Since September 2024 every US mammogram letter says dense or not dense. About half of women over 40 are dense. Density hides cancer; extra ultrasound or MRI for density alone has no proven gain (USPSTF grade I).\nYearly MRI plus mammogram from about 30: lifetime risk of 20 to 25% or more, BRCA carrier or untested first-degree relative of one, chest radiation before 30, Li-Fraumeni, Cowden.\nEstimate risk by age 30 with a family-history model such as Tyrer-Cuzick. The Gail model ignores second-degree and paternal relatives.', src: ['on-fdadens', 'on-uspstfbr', 'on-acsbr'] },
    { title: 'Drugs that lower risk', body: 'Per 1000 women over 5 years, fewer invasive cancers:\n- tamoxifen 7 (RR 0.69); any age from 35\n- raloxifene 9 (RR 0.44); after menopause\n- exemestane or anastrozole 16 (RR 0.45); after menopause\nCosts: tamoxifen endometrial cancer RR 2.25 and clots 1.93; raloxifene clots 1.56, no endometrial rise. No drug has been shown to lower breast cancer deaths in healthy women. Not in pregnancy, nor with a history of clots.', src: ['on-chemoprev'] },
    { title: 'Cancer in brief, and in pregnancy', body: 'Subtypes: HR+/HER2- 70% (5-year survival 95.8%), triple negative 11% (78.7%), HR+/HER2+ 9% (92.2%), HR-/HER2+ 4% (87.0%).\nPregnancy: about 1 in 3000, often found 5 to 15 months late. Core biopsy at once.\n- Surgery: any trimester. Chemotherapy: after the first trimester.\n- After birth only: radiation, tamoxifen, trastuzumab, which causes oligohydramnios.\n- Ending the pregnancy does not improve survival. No breastfeeding during chemotherapy.\nThe tumor does not harm the fetus; early birth does. Plan for term where treatment allows.', src: ['on-subtype', 'on-pdqpreg'] },
  ],
  traps: [
    'Sending a woman with a lump for a screening mammogram. Order diagnostic imaging and write where the lump is.',
    'Stopping at a normal mammogram with a palpable mass.',
    'Accepting a benign core from a BI-RADS 5 lesion. That is discordant: repeat or excise.',
    'Blaming a lump in lactation on a blocked duct for weeks.',
    'Biopsy of a breast bud in a 9-year-old. It can stop the breast from growing.',
    'Sending bloody nipple fluid for cytology and stopping when it is negative.',
  ],
};
const Q4: Question[] = [
  { id: 'breast-1', topic: 'breast', stem: 'A 26-year-old has a 2 cm smooth, mobile lump. What is the first imaging test?', choices: ['Ultrasound', 'Screening mammogram', 'Breast MRI', 'No imaging, recheck in a year', 'Diagnostic mammogram'], answer: 0, why: 'Under 30 ultrasound comes first: dense tissue hides masses on mammography and cancer is rare. A typical oval, smooth, wide lesion is BI-RADS 3 with under 2% risk. MRI is not a test for a palpable lump, and a year without a diagnosis is too long.', src: ['on-afpbreast', 'on-birads'] },
  { id: 'breast-2', topic: 'breast', stem: 'A 52-year-old has a hard lump. Imaging is BI-RADS 5. The core biopsy reads "benign fibrosis". What next?', choices: ['Return to routine screening', 'Imaging in 6 months', 'Antibiotics', 'Repeat biopsy or excision', 'Tamoxifen for prevention'], answer: 3, why: 'BI-RADS 5 means a cancer risk of 95% or more, so benign fibrosis does not explain it: the result is discordant and the needle probably missed. Six-month imaging belongs to category 3. Prevention drugs are for women without cancer.', src: ['on-birads', 'on-afpbreast12'] },
  { id: 'breast-3', topic: 'breast', stem: 'Per 1000 women, starting biennial tomosynthesis at 40 instead of 50 (to 74) changes outcomes by about how much?', choices: ['10 more deaths averted, no more recalls', '1.5 more deaths averted, about 500 more false alarms', 'No change in deaths averted', '0.1 more deaths averted, 50 more false alarms', '5 more deaths averted, about 2000 more false alarms'], answer: 1, why: 'The models give 8.2 against 6.7 deaths averted and 1376 against 873 false-positive recalls. The gain is real and small, the recalls are many, and overdiagnosis rises from 12 to 14. That is why the message is an offer with numbers, not an order.', src: ['on-cisnet', 'on-uspstfbr'] },
  { id: 'breast-4', topic: 'breast', stem: 'A 47-year-old has clear fluid from one duct of the left nipple that stains her bra. Mammogram and ultrasound are normal. What now?', choices: ['Send the fluid for cytology and stop if negative', 'Prolactin level only', 'Surgical referral for duct excision', 'Reassure: normal imaging rules out cancer', 'Stop caffeine'], answer: 2, why: 'Spontaneous, single-duct, clear discharge is pathologic: up to 21% of those biopsied have cancer, and imaging can miss it inside a duct. Cytology has a high false-negative rate. Prolactin belongs to milky discharge from both sides.', src: ['on-afpbreast', 'on-afpbreast12'] },
  { id: 'breast-5', topic: 'breast', stem: 'At 24 weeks of pregnancy a 35-year-old has HER2-positive breast cancer. Which treatment can start now?', choices: ['Trastuzumab', 'Tamoxifen', 'Chest wall radiation', 'Doxorubicin-based chemotherapy', 'None: wait with everything until birth'], answer: 3, why: 'Anthracycline chemotherapy can be given after the first trimester, and surgery at any time. Trastuzumab causes oligohydramnios, tamoxifen is linked to malformation and loss, and radiation scatters to the fetus: all wait for birth. Waiting with everything costs the mother survival, and ending the pregnancy does not improve it.', src: ['on-pdqpreg'] },
  { id: 'breast-6', topic: 'breast', stem: 'A 41-year-old has a core biopsy for calcifications: atypical ductal hyperplasia. What is the right plan?', choices: ['Nothing, it is benign', 'Excise the area, then discuss risk-lowering drugs', 'Bilateral mastectomy, because both breasts are at risk', 'Radiation to the breast', 'Yearly CA 15-3'], answer: 1, why: 'Excision shows cancer in 15 to 30%. If only atypia is found, her risk is about 1% a year in either breast, some 30% at 25 years, and drugs cut it by 41 to 79% in trial subgroups. Mastectomy is out of proportion for atypia alone, and tumor markers do not screen.', src: ['on-hartmann15', 'on-hartmann05'] },
  { id: 'breast-7', topic: 'breast', stem: 'A 29-year-old had chest radiation for Hodgkin lymphoma at 16. How should she be screened?', choices: ['Mammogram every 2 years from 40', 'Ultrasound only', 'Self-examination until 40', 'Yearly mammogram from 45, then every 2 years from 55', 'Yearly MRI and mammogram from about 30'], answer: 4, why: 'Chest radiation before 30 puts her in the high-risk group: yearly MRI plus mammogram, typically from 30. The USPSTF advice of every 2 years from 40 does not apply to women with prior chest radiation or a gene mutation. Ultrasound alone misses calcifications.', src: ['on-acsbr', 'on-uspstfbr'] },
];
const F4: Flashcard[] = [
  ['First imaging by age', 'Under 30 ultrasound, 30 to 39 either, 40 and over mammography plus ultrasound.'],
  ['BI-RADS 3', 'Probably benign, under 2%. Image at 6 months.'],
  ['BI-RADS 4A, 4B, 4C, 5', '2 to 10, 10 to 50, 50 to 95, 95% or more.'],
  ['Discordant biopsy', 'Benign pathology that does not explain a suspicious picture. Repeat or excise.'],
  ['Relative risk with atypical hyperplasia', '4.24, about 30% at 25 years.'],
  ['USPSTF breast screening 2024', 'Every 2 years from 40 to 74, grade B.'],
  ['Deaths averted per 1000, biennial 40 to 74', '8.2, with 1376 false-positive recalls and 14 overdiagnosed.'],
  ['Who gets yearly breast MRI?', 'Lifetime risk 20 to 25% or more, BRCA, chest radiation before 30, Li-Fraumeni, Cowden.'],
  ['Pathologic nipple discharge', 'Spontaneous, one duct, one side, clear or bloody, or with a lump.'],
  ['Breast cancer drugs barred in pregnancy', 'Trastuzumab and tamoxifen; radiation waits too.'],
].map(([front, back], i) => ({ id: `fc-breast-${i + 1}`, topic: 'breast', front, back }));
const C4: CaseFile[] = [
  { id: 'case-breast-1', topic: 'breast', title: 'The blocked duct', setting: 'Postpartum clinic, 34-year-old, 5 months after birth, nursing', src: ['on-pabc', 'on-pdqpreg', 'on-birads', 'on-subtype'], takeaway: 'A lump that outlasts two weeks of nursing care is imaged and sampled. Treatment is the same as outside pregnancy, with a plan for the baby\'s milk.',
    steps: [
      { prompt: 'A firm lump has been there for 5 weeks. No fever or redness. She has massaged it as advised.', choices: [
        { text: 'More massage, warm packs and review in a month', feedback: 'Blocked ducts settle in days. Delay is the classic harm here.' },
        { text: 'Ultrasound and diagnostic mammogram this week', correct: true, feedback: 'At 30 or over and lactating both are used. Nurse or pump just before to lower density.' },
        { text: 'Antibiotics for 10 days', feedback: 'There is no sign of infection.' } ] },
      { prompt: 'What category is this?', data: [{ label: 'Ultrasound', value: '2.3 cm, irregular, taller than wide, angular edge, shadow', flag: 'high' }], choices: [
        { text: 'BI-RADS 3', feedback: 'One suspicious sign is enough to leave category 3; she has four.' },
        { text: 'BI-RADS 4C', correct: true, feedback: 'Several signs together: 50 to 95%.' },
        { text: 'BI-RADS 2', feedback: 'That is for simple cysts and other certain benign findings.' } ] },
      { prompt: 'She worries that a biopsy will ruin nursing.', choices: [
        { text: 'Core biopsy now, she can go on nursing', correct: true, feedback: 'A milk fistula is uncommon. Tell the pathologist that she is lactating.' },
        { text: 'Wean first, then biopsy in about 6 weeks', feedback: 'Weaning is not needed and costs time.' },
        { text: 'Fine-needle cytology only', feedback: 'It cannot show invasion, and lactating cells look alarming.' } ] },
      { prompt: 'Invasive ductal carcinoma, triple negative. Chemotherapy is planned. The baby takes only breast milk.', choices: [
        { text: 'Nurse between cycles', feedback: 'The drugs pass into milk and can lower the baby\'s blood counts.' },
        { text: 'Stop nursing before the first dose, plan formula or donor milk', correct: true, feedback: 'Do it with a lactation consultant to avoid mastitis, and check the baby\'s weight at the change.' },
        { text: 'Delay chemotherapy until the baby is one year old and weaned', feedback: 'That would risk her life.' } ] },
      { prompt: 'She is 34 with triple-negative disease. What else is due before treatment?', choices: [
        { text: 'Germline genetic testing and a fertility talk', correct: true, feedback: 'A BRCA result changes surgery and drugs. Egg storage has to happen before chemotherapy.' },
        { text: 'Only a repeat mammogram after the third cycle', feedback: 'It would miss both open questions.' },
        { text: 'Tamoxifen', feedback: 'It has no target in receptor-negative cancer.' } ] },
    ] },
  { id: 'case-breast-2', topic: 'breast', title: 'Fifteen and frightened', setting: 'Pediatric clinic, 15-year-old with her father, lump found in the shower', src: ['on-afpteen', 'on-acsbr', 'on-kuchen'], takeaway: 'In teenagers the lump is nearly always a fibroadenoma. Watch, measure, scan, and use the visit to take the family history that matters at 25.',
    steps: [
      { prompt: 'The lump is 1.8 cm, rubbery and slips under the finger. Skin and nipple are normal. What first?', choices: [
        { text: 'Mammogram', feedback: 'Dense tissue makes it useless at 15.' },
        { text: 'Excision under general anesthesia this month', feedback: 'It scars a developing breast for a harmless lump.' },
        { text: 'Re-examine after 2 to 4 months, across a cycle', correct: true, feedback: 'Ultrasound is reasonable now if it calms the family or the lump is atypical.' } ] },
      { prompt: 'At 3 months it is 3 cm.', choices: [
        { text: 'Ultrasound with core biopsy', correct: true, feedback: 'Growth over 1 cm or size over 2 cm calls for both.' },
        { text: 'Wait another year', feedback: 'It has grown past the limit for watching.' },
        { text: 'Breast MRI', feedback: 'Reserved for proven or strongly suspected cancer.' } ] },
      { prompt: 'Core: fibroadenoma. Her father asks for the chance of cancer.', choices: [
        { text: 'About 1 in 10', feedback: 'That is the adult figure: 11% of masses.' },
        { text: 'About 2 in 10,000 of the masses removed at her age', correct: true, feedback: '0.02%.' },
        { text: 'Zero with this result, so there is no need to follow her', feedback: 'Very low, but growth still has to be watched.' } ] },
      { prompt: 'At 9 months it is 6 cm and pulls the breast out of shape.', choices: [
        { text: 'Tamoxifen', feedback: 'Not for this.' },
        { text: 'Leave it, because the core biopsy was already benign', feedback: 'Over 5 cm it comes out even with a benign core: phyllodes can mimic it.' },
        { text: 'Refer for excision that spares the breast tissue', correct: true, feedback: 'Size over 5 cm, fast growth and distortion are each a reason.' } ] },
      { prompt: 'Her mother died of breast cancer at 36 and had a BRCA1 mutation. What does the girl need now?', choices: [
        { text: 'Yearly mammograms from 15 on, with ultrasound', feedback: 'Radiation at this age adds risk and finds nothing.' },
        { text: 'Counseling, with testing offered as a young adult', correct: true, feedback: 'No action would change before the mid-20s. Carriers start imaging then or by 30.' },
        { text: 'Testing now, on her father\'s signature alone', feedback: 'She should decide when she can weigh it.' } ] },
    ] },
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [T1, T2, T3, T4],
  questions: [...Q1, ...Q2, ...Q3, ...Q4],
  flashcards: [...F1, ...F2, ...F3, ...F4],
  cases: [...C1, ...C2, ...C3, ...C4],
  notConfirmed: [
    'The ACOG statements of April 2026 on cervical screening and on postmenopausal bleeding are closed; their rules come from Healio, Cleveland Clinic and Contemporary OB/GYN summaries.',
    'The USPSTF cervical screening update was still marked in progress when checked on December 27, 2026.',
    'ASCCP risk tables no longer open at their old address. The risks shown come from the open genotyping summary of 2024 and the text of the 2019 risk papers; intervals for HPV-negative ASC-US and LSIL follow the guideline from general knowledge of its tables.',
    'O-RADS descriptors come from an Ontario table based on version 2022, because the American College of Radiology file redirects to a login.',
    'Surgery ages for BRCA and related genes are those of NCCN as restated in a 2024 review; the NCCN text needs an account. The age of about 40 for hysterectomy in Lynch syndrome is common practice, not read in a primary text.',
    'The specificity of 61% at a 5 mm lining was read in a review that quotes the 1998 meta-analysis.',
    'The ACOG position on breast screening from 40 is the October 2024 update and was not opened; the USPSTF page still lists the older shared-decision wording.',
    'The FIGO 2009 endometrial stage shown beside the 2023 stage is standard teaching and was not re-read.',
    'Teaching points taken from general knowledge: the limits of the Gail model, the age limits for prevention drugs, which lesions count as proliferative, the DICER1 link of Sertoli-Leydig tumors, a karyotype check with dysgerminoma before menarche, bloody discharge in late pregnancy, surveillance after stage IA dysgerminoma, the 6-month definition of platinum resistance, the warning about breast buds, HE4 in kidney failure, the effect of the pill on ovarian risk, and nursing after a core biopsy.',
    'The tumor ranking, the breast ultrasound scoring and the straight recurrence curves in the tools are teaching models, not validated prediction tools.',
  ],
};
