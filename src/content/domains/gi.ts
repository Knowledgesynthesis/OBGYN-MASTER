import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in obgyn-work/verified-gi.md. Guideline rules are restated in our own words and cited. */
const CDC = 'https://www.cdc.gov/std/treatment-guidelines/';
const SOURCES: Source[] = [
  { id: 'gi-cdcbv', label: 'CDC STI Treatment Guidelines, 2021: Bacterial vaginosis', year: 2021, url: `${CDC}bv.htm` },
  { id: 'gi-cdcvvc', label: 'CDC STI Treatment Guidelines, 2021: Vulvovaginal candidiasis', year: 2021, url: `${CDC}candidiasis.htm` },
  { id: 'gi-cdctrich', label: 'CDC STI Treatment Guidelines, 2021: Trichomoniasis', year: 2021, url: `${CDC}trichomoniasis.htm` },
  { id: 'gi-nugenttab', label: 'Nugent scoring table reproduced in an open article (PMC5620762)', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5620762/table/T1', note: 'the original is Nugent 1991, J Clin Microbiol' },
  { id: 'gi-stepup', label: 'Vodstrcil LA and others. Male-partner treatment to prevent recurrence of bacterial vaginosis (StepUp). N Engl J Med 2025', year: 2025, url: 'https://pubmed.ncbi.nlm.nih.gov/40043236/', note: 'abstract' },
  { id: 'gi-cdphbv', label: 'California Department of Public Health: Concurrent partner therapy for bacterial vaginosis, November 2025', year: 2025, url: 'https://www.cdph.ca.gov/Programs/CID/DCDC/CDPH%20Document%20Library/BV-Partner-Tx-DCL.pdf' },
  { id: 'gi-kim25', label: 'Kim ES and others. Advances in treating bacterial vaginosis. Curr Opin Infect Dis 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12839515/', note: 'used for the October 2025 ACOG recommendation, whose own page could not be opened' },
  { id: 'gi-powell26', label: 'Powell AM, Sobel JD, Muzny CA. Management of recurrent vaginitis. Curr Obstet Gynecol Rep 2026', year: 2026, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13669020/' },
  { id: 'gi-kissinger18', label: 'Kissinger P and others. Single-dose versus 7-day-dose metronidazole for trichomoniasis in women. Lancet Infect Dis 2018', year: 2018, url: 'https://pubmed.ncbi.nlm.nih.gov/30297322/', note: 'abstract' },
  { id: 'gi-vag18', label: 'Paladine HL and Desai UA. Vaginitis: diagnosis and treatment. Am Fam Physician 2018', year: 2018, url: 'https://www.aafp.org/pubs/afp/issues/2018/0301/p321.html' },
  { id: 'gi-vag25', label: 'Geer K and Klega A. Vaginitis: diagnosis and treatment. Am Fam Physician 2025', year: 2025, url: 'https://www.aafp.org/link_out?pmid=41252833', note: 'abstract and key recommendations' },
  { id: 'gi-ph21', label: 'Lin YP and others. Vaginal pH value for clinical diagnosis and treatment of common vaginitis. Diagnostics 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8618584' },
  { id: 'gi-phsp', label: 'StatPearls: Vaginal pH evaluation', year: 2023, url: 'https://ncbi.nlm.nih.gov/books/n/statpearls/article-30946/' },
  { id: 'gi-ibrexa', label: 'FDA label: Brexafemme (ibrexafungerp) tablets, July 2026', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/214900s004lbl.pdf' },
  { id: 'gi-otesec', label: 'Drugs.com monograph: Oteseconazole', year: 2025, url: 'https://www.drugs.com/monograph/Oteseconazole.html', note: 'monograph based on the FDA label' },
  { id: 'gi-div', label: 'MSD Manual Professional: Desquamative inflammatory vaginitis', year: 2025, url: 'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/vaginitis-cervicitis-and-pelvic-inflammatory-disease/desquamative-inflammatory-vaginitis' },
  { id: 'gi-vulva20', label: 'AAFP: Common benign chronic vulvar disorders. Am Fam Physician 2020', year: 2020, url: 'https://www.aafp.org/pubs/afp/issues/2020/1101/p550.html' },
  { id: 'gi-vulva08', label: 'AAFP: Non-neoplastic epithelial disorders of the vulva. Am Fam Physician 2008', year: 2008, url: 'https://www.aafp.org/pubs/afp/issues/2008/0201/p321.html' },
  { id: 'gi-ls24', label: 'Kirtschig G and others. EuroGuiderm guideline on lichen sclerosus: treatment. J Eur Acad Dermatol Venereol 2024', year: 2024, url: 'https://pubmed.ncbi.nlm.nih.gov/38822598/', note: 'abstract' },
  { id: 'gi-ls15', label: 'Lee A, Bradford J, Fischer G. Long-term management of adult vulvar lichen sclerosus: 507 women. JAMA Dermatol 2015', year: 2015, url: 'https://pubmed.ncbi.nlm.nih.gov/26070005/', note: 'abstract' },
  { id: 'gi-bart19', label: 'AAFP: Bartholin duct cyst and gland abscess: office management. Am Fam Physician 2019', year: 2019, url: 'https://www.aafp.org/pubs/afp/issues/2019/0615/p760.html' },
  { id: 'gi-cdcscreen', label: 'CDC STI Treatment Guidelines: Screening recommendations', year: 2024, url: `${CDC}screening-recommendations.htm` },
  { id: 'gi-cdcct', label: 'CDC STI Treatment Guidelines, 2021: Chlamydial infections', year: 2021, url: `${CDC}chlamydia.htm` },
  { id: 'gi-cdcgc', label: 'CDC STI Treatment Guidelines, 2021: Gonococcal infections in adults and adolescents', year: 2021, url: `${CDC}gonorrhea-adults.htm` },
  { id: 'gi-fdagc', label: 'FDA: Two oral therapies approved to treat gonorrhea, December 2025', year: 2025, url: 'https://www.fda.gov/news-events/press-announcements/fda-approves-two-oral-therapies-treat-gonorrhea' },
  { id: 'gi-nycgc', label: 'NYC Health: New gonorrhea treatment options, April 2026', year: 2026, url: 'https://www.nyc.gov/assets/doh/downloads/pdf/std/new-gonorrhea-treatment-options.pdf' },
  { id: 'gi-bashhgc25', label: 'BASHH: UK national guideline for infection with Neisseria gonorrhoeae, 2025', year: 2025, url: 'https://www.bashh.org/_userfiles/pages/files/gc_guideline_2025_final.pdf' },
  { id: 'gi-cdcmgen', label: 'CDC STI Treatment Guidelines, 2021: Mycoplasma genitalium', year: 2021, url: `${CDC}mycoplasmagenitalium.htm` },
  { id: 'gi-cdchsv', label: 'CDC STI Treatment Guidelines, 2021: Genital herpes', year: 2021, url: `${CDC}herpes.htm` },
  { id: 'gi-hsv1', label: 'Engelberg R and others. Natural history of genital herpes simplex virus type 1 infection. Sex Transm Dis 2003', year: 2003, url: 'https://pubmed.ncbi.nlm.nih.gov/12567178/', note: 'abstract' },
  { id: 'gi-hsv2', label: 'Benedetti J, Corey L, Ashley R. Recurrence rates in genital herpes after symptomatic first-episode infection. Ann Intern Med 1994', year: 1994, url: 'https://pubmed.ncbi.nlm.nih.gov/7978697/', note: 'abstract' },
  { id: 'gi-cdcsyph', label: 'CDC STI Treatment Guidelines: Syphilis overview', year: 2024, url: `${CDC}syphilis.htm` },
  { id: 'gi-cdcps', label: 'CDC STI Treatment Guidelines, 2021: Primary and secondary syphilis', year: 2021, url: `${CDC}p-and-s-syphilis.htm` },
  { id: 'gi-cdclatent', label: 'CDC STI Treatment Guidelines, 2021: Latent syphilis', year: 2021, url: `${CDC}latent-syphilis.htm` },
  { id: 'gi-cdcneuro', label: 'CDC STI Treatment Guidelines, 2021: Neurosyphilis, ocular syphilis and otosyphilis', year: 2021, url: `${CDC}neurosyphilis.htm` },
  { id: 'gi-syphlab24', label: 'CDC laboratory recommendations for syphilis testing, United States, 2024', year: 2024, url: 'https://www.cdc.gov/mmwr/volumes/73/rr/rr7301a1.htm' },
  { id: 'gi-cdcwarts', label: 'CDC STI Treatment Guidelines, 2021: Anogenital warts', year: 2021, url: `${CDC}anogenital-warts.htm` },
  { id: 'gi-cdcchancroid', label: 'CDC STI Treatment Guidelines, 2021: Chancroid', year: 2021, url: `${CDC}chancroid.htm` },
  { id: 'gi-chmsd', label: 'MSD Manual Professional: Chancroid', year: 2025, url: 'https://www.msdmanuals.com/professional/infectious-diseases/sexually-transmitted-infections-stis/chancroid' },
  { id: 'gi-cdclgv', label: 'CDC STI Treatment Guidelines, 2021: Lymphogranuloma venereum', year: 2021, url: `${CDC}lgv.htm` },
  { id: 'gi-cdcdono', label: 'CDC STI Treatment Guidelines, 2021: Granuloma inguinale (donovanosis)', year: 2021, url: `${CDC}donovanosis.htm` },
  { id: 'gi-ulcer20', label: 'AAFP: Genital ulcers: differential diagnosis and management. Am Fam Physician 2020', year: 2020, url: 'https://www.aafp.org/pubs/afp/issues/2020/0315/p355.html' },
  { id: 'gi-ulcer12', label: 'AAFP: Diagnosis and management of genital ulcers. Am Fam Physician 2012', year: 2012, url: 'https://www.aafp.org/afp/2012/0201/p254.html' },
  { id: 'gi-doxypep', label: 'CDC clinical guidelines on doxycycline postexposure prophylaxis, 2024', year: 2024, url: 'https://www.cdc.gov/mmwr/volumes/73/rr/rr7302a1.htm' },
  { id: 'gi-prep', label: 'CDC HIV Nexus: Clinical guidance for PrEP', year: 2025, url: 'https://www.cdc.gov/hivnexus/hcp/prep/index.html' },
  { id: 'gi-npep25', label: 'CDC guidelines on nonoccupational HIV postexposure prophylaxis, 2025', year: 2025, url: 'https://www.cdc.gov/mmwr/volumes/74/rr/rr7401a1.htm' },
  { id: 'gi-lena25', label: 'CDC clinical recommendation for injectable lenacapavir as HIV PrEP, 2025', year: 2025, url: 'https://www.cdc.gov/mmwr/volumes/74/wr/mm7435a1.htm' },
  { id: 'gi-flstat', label: 'Florida Statutes, chapter 384: Sexually transmissible diseases', year: 2024, url: 'https://flsenate.gov/Laws/Statutes/2024/Chapter384/All' },
  { id: 'gi-flbill', label: 'Florida Senate: HB 173 (2026), parental consent, bill history', year: 2026, url: 'https://m.flsenate.gov/Bill/173/' },
  { id: 'gi-pain23', label: 'AAFP: Evaluation of acute pelvic pain in women. Am Fam Physician 2023', year: 2023, url: 'https://www.aafp.org/afp/2023/0800/acute-pelvic-pain' },
  { id: 'gi-cdcpid', label: 'CDC STI Treatment Guidelines, 2021: Pelvic inflammatory disease', year: 2021, url: `${CDC}pid.htm` },
  { id: 'gi-ace21', label: 'Wiesenfeld HC and others. Ceftriaxone and doxycycline, with or without metronidazole, for acute pelvic inflammatory disease. Clin Infect Dis 2021', year: 2021, url: 'https://pubmed.ncbi.nlm.nih.gov/32052831/', note: 'abstract' },
  { id: 'gi-peach02', label: 'Ness RB and others. Inpatient and outpatient treatment for women with pelvic inflammatory disease (PEACH). Am J Obstet Gynecol 2002', year: 2002, url: 'https://pubmed.ncbi.nlm.nih.gov/12015517/', note: 'abstract' },
  { id: 'gi-peach05', label: 'Ness RB and others. Effectiveness of treatment strategies of some women with pelvic inflammatory disease: a randomized trial. Obstet Gynecol 2005', year: 2005, url: 'https://pubmed.ncbi.nlm.nih.gov/16135590/', note: 'abstract' },
  { id: 'gi-trent11', label: 'Trent M and others. Recurrent PID, subsequent STI, and reproductive health outcomes (PEACH). Sex Transm Dis 2011', year: 2011, url: 'https://pubmed.ncbi.nlm.nih.gov/21844746/', note: 'abstract' },
  { id: 'gi-westrom92', label: 'Westrom L and others. Pelvic inflammatory disease and fertility: 1,844 women with laparoscopically verified disease. Sex Transm Dis 1992', year: 1992, url: 'https://qxmd.com/r/1411832', note: 'abstract' },
  { id: 'gi-pidsp', label: 'StatPearls: Pelvic inflammatory disease', year: 2025, url: 'https://www.ncbi.nlm.nih.gov/books/NBK499959/' },
  { id: 'gi-toa19', label: 'Jiang X and others. Early laparoscopic therapy in tubo-ovarian or pelvic abscess. Exp Ther Med 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6639770' },
  { id: 'gi-toa16', label: 'Habboub AY. Middlemore Hospital experience with tubo-ovarian abscesses. Int J Womens Health 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4965222' },
  { id: 'gi-toa22', label: 'Teh JJ and others. The management of tubo-ovarian abscess: a retrospective analysis. F1000Research 2022', year: 2022, url: 'https://f1000research.com/articles/11-386/v1' },
  { id: 'gi-acog783', label: 'ACOG Committee Opinion 783: Adnexal torsion in adolescents, 2019', year: 2019, url: 'https://pubmed.ncbi.nlm.nih.gov/31348225/', note: 'abstract' },
  { id: 'gi-wattar21', label: 'Wattar B and others. Accuracy of imaging modalities for adnexal torsion: meta-analysis. BJOG 2021', year: 2021, url: 'https://discovery-pp.ucl.ac.uk/10107888/1/1471-0528.16371.pdf' },
  { id: 'gi-bronstein15', label: 'Bronstein ME and others. B-mode ultrasound, Doppler and CT to diagnose pediatric ovarian torsion: meta-analysis. Eur J Pediatr Surg 2015', year: 2015, url: 'https://pubmed.ncbi.nlm.nih.gov/25172980/', note: 'abstract' },
  { id: 'gi-glowm', label: 'GLOWM: Ultrasound diagnosis of adnexal torsion', year: 2023, url: 'https://www.glowm.com/article/heading/vol-10--ultrasound-in-gynecology--ultrasound-diagnosis-of-adnexal-torsion/id/419713' },
  { id: 'gi-huang17', label: 'Huang C, Hong MK, Ding DC. A review of ovary torsion. Tzu Chi Med J 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5615993' },
  { id: 'gi-msdtorsion', label: 'MSD Manual Professional: Adnexal torsion', year: 2025, url: 'https://www.msdmanuals.com/professional/gynecology-and-obstetrics/miscellaneous-gynecologic-disorders/adnexal-torsion' },
  { id: 'gi-gupta20', label: 'Gupta A, Gadipudi A, Nayak D. A five-year review of ovarian torsion cases. J Obstet Gynaecol India 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7239975' },
  { id: 'gi-necro21', label: 'Ovarian torsion: can we save the ovary? Arch Gynecol Obstet 2021', year: 2021, url: 'https://pubmed.ncbi.nlm.nih.gov/33638663/', note: 'abstract' },
  { id: 'gi-byrne26', label: 'Byrne MM and others. Ovarian preservation in pediatric ovarian torsion: a systematic review. Eur J Pediatr Surg 2026', year: 2026, url: 'https://pubmed.ncbi.nlm.nih.gov/43063991/', note: 'abstract' },
  { id: 'gi-pexy26', label: 'Mandarano G and others. Oophoropexy in pediatric primary ovarian torsion: meta-analysis. J Pediatr Surg 2026', year: 2026, url: 'https://pubmed.ncbi.nlm.nih.gov/41580278/', note: 'abstract' },
  { id: 'gi-clc21', label: 'Kim MJ, Kim HM, Seong WJ. Hemoperitoneum caused by corpus luteum cyst rupture: predictors of surgery. Sci Rep 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8446081/' },
];

/* ─────────────────────────── 1. vaginitis and the vulva ─────────────────────────── */
const T1: Topic = {
  id: 'vaginitis', name: 'Vaginal discharge and the vulva', short: 'Vaginitis', pillar: 'gyn', hue: 330, icon: 'Microscope',
  oneLiner: 'Measure the pH, smell it with KOH, look down the microscope, and name the cause before you treat. When the itch is in the skin, look at the skin.',
  bigIdeas: [
    'Estrogen feeds lactobacilli, lactobacilli make lactic acid, and acid keeps everything else out. Each vaginitis is a break somewhere in that chain.',
    'pH splits the field in one second: normal in yeast, above 4.5 in bacterial vaginosis, trichomonas and low-estrogen states.',
    'Three of four Amsel signs make bacterial vaginosis. A swab with Gardnerella on it does not.',
    'Trichomonas is a sexually transmitted infection: treat partners and retest at 3 months. Recurrent bacterial vaginosis now earns partner treatment too.',
    'Itch that never clears with antifungals is skin disease until you have looked. White, thin, scarring skin is lichen sclerosus and carries a cancer risk that steady steroid use lowers.',
  ],
  tools: ['wetmount', 'amsel-nugent', 'vulva-sorter'],
  facts: [
    { title: 'Words to use', body: '- Vaginitis: vaginal inflammation with discharge, itch, burning or odor.\n- Vaginosis: a shift in flora with little inflammation.\n- Clue cell: squamous cell coated with bacteria so its border disappears.\n- Whiff test: fishy amine odor when 10% KOH meets the discharge.\n- Pseudohyphae: elongated budding yeast chains.\n- Parabasal cell: small round immature squamous cell, a sign of low estrogen or severe inflammation.\n- Vulvodynia: vulvar pain for 3 months or more with no identifiable cause.', src: ['gi-cdcbv', 'gi-vulva20', 'gi-div'] },
    { title: 'Flora, pH and the common causes', updated: 'Updated 2025', body: 'Estrogen makes the epithelium thick and rich in glycogen. Lactobacilli ferment it to lactic acid.\n- Newborn: acidic for about 4 weeks on the mother\'s estrogen.\n- Childhood: neutral to alkaline, few lactobacilli, thin epithelium. Yeast is uncommon out of diapers.\n- Reproductive years: 3.8 to 4.5.\n- After menopause: above 4.5 again.\nBlood, semen and cervical mucus raise the reading, so touch the paper to the side wall.\nIdentified causes of vaginitis: bacterial vaginosis 40 to 50%, candida 20 to 25%, trichomonas 15 to 20%, noninfectious 5 to 10%. Self-collected swabs perform like clinician-collected ones for bacterial vaginosis.', src: ['gi-phsp', 'gi-ph21', 'gi-vag18', 'gi-vag25'] },
    { title: 'Bacterial vaginosis: diagnosis', body: 'Lactobacilli give way to a dense anaerobic film led by Gardnerella.\nAmsel needs 3 of 4: thin uniform discharge, clue cells, pH above 4.5, positive whiff. Against Gram stain: sensitivity 70 to 97%, specificity 90 to 94%.\nNugent counts three morphotypes on Gram stain and is the laboratory reference:\n- 0 to 3: lactobacilli dominate\n- 4 to 6: intermediate\n- 7 to 10: bacterial vaginosis', src: ['gi-cdcbv', 'gi-vag18', 'gi-nugenttab'] },
    { title: 'Bacterial vaginosis: treatment', body: 'Treat symptoms.\n- Metronidazole 500 mg by mouth twice daily for 7 days, or\n- metronidazole 0.75% gel 5 g vaginally daily for 5 days, or\n- clindamycin 2% cream 5 g vaginally at bedtime for 7 days.\nAlternatives: secnidazole 2 g once, tinidazole, oral clindamycin 300 mg twice daily for 7 days. Avoiding alcohol with metronidazole is unnecessary. Oil-based clindamycin cream weakens latex condoms.', src: ['gi-cdcbv'] },
    { title: 'Recurrent bacterial vaginosis and the partner', body: 'It returns in 50 to 80%. Three or more episodes a year is recurrent.\n- StepUp trial, monogamous couples: treating the male partner cut recurrence at 12 weeks from 63% (43/68) to 35% (24/69), 2.6 fewer recurrences per person-year (95% CI 1.2 to 4.0).\n- US regimen for him: metronidazole 500 mg twice daily plus clindamycin 2% cream to the penile skin twice daily, both 7 days, at the same time as her course, no sex meanwhile.\n- ACOG endorsed this for recurrent disease in October 2025; the CDC 2021 page still advises against routine partner treatment. Benefit for female partners is unproven.\n- Suppression: metronidazole gel twice weekly for over 3 months.', src: ['gi-stepup', 'gi-cdphbv', 'gi-kim25', 'gi-powell26', 'gi-cdcbv'], varies: true, updated: 'Updated 2025' },
    { title: 'Candida: sort first, then treat', body: '75% of women have at least one episode. The pH stays normal; KOH shows buds and pseudohyphae.\n- Uncomplicated: fluconazole 150 mg once, or a topical azole for 1 to 7 days.\n- Severe: fluconazole 150 mg twice, 72 hours apart, or 7 to 14 days topical.\n- Recurrent (3 or more in a year, under 5% of women): fluconazole on days 1, 4 and 7, then weekly for 6 months.\n- Non-albicans: a non-fluconazole azole 7 to 14 days, then boric acid 600 mg vaginally daily for 3 weeks (about 70% cleared).\nBoric acid is toxic if swallowed. Partners need no treatment.', src: ['gi-cdcvvc'] },
    { title: 'Two newer antifungals', body: '- Ibrexafungerp 300 mg twice, 12 hours apart, for one day; once a month for 6 months to prevent recurrence. Contraindicated in pregnancy: test first, contraception until 4 days after the last dose. A 2026 review reports it is hard to obtain.\n- Oteseconazole: only for women who cannot become pregnant. Its half-life is about 138 days, so exposure lasts nearly 2 years (690 days).', src: ['gi-ibrexa', 'gi-otesec', 'gi-powell26'], updated: 'Updated 2026' },
    { title: 'Trichomonas', body: 'A motile flagellate, sexually transmitted. 70 to 85% have few or no symptoms.\n- Wet mount finds only 44 to 68%, and the yield drops to 20% within 1 hour. NAAT finds 95% or more.\n- Women: metronidazole 500 mg twice daily for 7 days. Against 2 g once, women still positive at 4 weeks fell from 19% to 11% (RR 0.55, 95% CI 0.34 to 0.70).\n- Men: metronidazole 2 g once.\n- Treat partners, retest women at about 3 months. A NAAT before 3 weeks can pick up dead organisms.\n- With HIV, screen every year.\n- True nitroimidazole allergy: desensitize.', src: ['gi-cdctrich', 'gi-kissinger18', 'gi-powell26'] },
    { title: 'Pregnancy and the newborn', body: '- Bacterial vaginosis is linked with preterm birth. Treat symptoms with the usual oral or vaginal regimens; screening everyone without symptoms does not help. Avoid tinidazole and secnidazole.\n- Trichomonas: metronidazole 500 mg twice daily for 7 days at any stage; avoid tinidazole.\n- Candida: a topical azole for 7 days. No oral fluconazole: a single 150 mg dose has been linked with miscarriage.\nInfections that matter to the baby are taught in topic sti-pregnancy.', src: ['gi-cdcbv', 'gi-cdctrich', 'gi-cdcvvc'] },
    { title: 'Low estrogen and desquamative vaginitis', body: '- Atrophic vaginitis: pale thin walls, few rugae, pH above 4.5, parabasal cells, no lactobacilli. Lubricants and moisturizers first, then low-dose vaginal estrogen. A bacterial vaginosis pattern after menopause gets 6 to 8 weeks of vaginal estrogen before antibiotics.\n- Desquamative inflammatory vaginitis: purulent discharge, pH above 6, whiff negative, sheets of white and parabasal cells, no trichomonads. Clindamycin 2% cream 5 g daily, or hydrocortisone 10% cream 3 to 5 g at bedtime, for 4 to 6 weeks.', src: ['gi-vag18', 'gi-vag25', 'gi-div'] },
    { title: 'The vulva: name the skin disease', body: '- Lichen sclerosus: white thin "cigarette paper" skin in a figure of eight, fusion, no vaginal disease. Carcinoma in 4 to 5%.\n- Lichen planus: bright red erosions, lacy white border, vagina often scarred. Vaginal steroid is added.\n- Lichen simplex: thick leathery plaque from the itch-scratch cycle. Break the cycle: triamcinolone 0.1% twice daily or a high-potency steroid for 2 to 4 weeks, and help for night itch.\n- Contact dermatitis: burning red skin where a wipe, pad, soap or cream touches. Remove the agent.', src: ['gi-vulva20', 'gi-vulva08'] },
    { title: 'Lichen sclerosus: treat for life', body: 'Clobetasol 0.05% ointment twice daily until the skin settles, usually 1 to 2 months, then taper to once or twice weekly. Schedules differ: many European clinics start once daily. Laser is not recommended.\nIn 507 women followed for a mean 4.7 years, cancer or precancer arose in 0 of 357 who kept using the steroid and in 7 of 150 (4.7%) who did so only partly; new scarring 3.4% against 40%.', src: ['gi-vulva20', 'gi-ls24', 'gi-ls15'], varies: true, updated: 'Updated 2024' },
    { title: 'Vulvodynia and when to biopsy', body: 'Vulvodynia is localized or generalized, provoked or spontaneous. Map it with a cotton swab after excluding infection, skin disease and neuropathy. Pelvic floor physical therapy and cognitive behavioral therapy come first, then oral antidepressants or anticonvulsants; vestibulectomy for severe localized disease. Topical lidocaine and estrogen did no better than placebo.\nBiopsy a vulvar lesion that is ulcerated, raised, pigmented, bleeding, indurated, uncertain, or not healing on correct treatment.', src: ['gi-vulva20', 'gi-vulva08'] },
    { title: 'Bartholin cyst and abscess', body: 'About 2% of women. The ducts open at 4 and 8 o\'clock.\n- Small painless cyst: leave it.\n- Abscess or painful cyst: Word catheter, 2 to 3 mL saline, 4 to 6 weeks, or marsupialization. One-year recurrence 12% and 10%.\n- Plain incision recurs in 13%, needle aspiration in up to 38%.\n- Antibiotics only for cellulitis or a proven STI or UTI.\n- From age 40, biopsy or excise: Bartholin carcinoma can look like a cyst.', src: ['gi-bart19'] },
  ],
  traps: [
    'Treating every itch as yeast. Culture recurrent "yeast" and look at the skin before the next antifungal.',
    'Treating a Gardnerella culture. It is present in many healthy women; Amsel, Nugent or a molecular panel makes the diagnosis.',
    'Calling a negative wet mount the end of trichomonas. It misses about half; send a NAAT.',
    'Oral fluconazole in pregnancy because it is easier. Seven days of topical azole is the treatment.',
    'Stopping clobetasol when the itch stops. The scarring and cancer risk go on without symptoms.',
    'Draining a Bartholin abscess with a needle and sending the patient home. It refills.',
  ],
};

const Q1: Question[] = [
  { id: 'vaginitis-1', topic: 'vaginitis', stem: 'A 27-year-old has thin gray discharge with a fishy smell. Vaginal pH is 5.0 and the KOH whiff test is positive. No clue cells are seen on the wet mount, and the discharge coats the walls evenly. What is the diagnosis?', choices: ['Bacterial vaginosis', 'Not proven without clue cells', 'Trichomonas until NAAT is back', 'Physiologic discharge', 'Mixed yeast infection'], answer: 0, why: 'Three of the four Amsel criteria are enough: uniform thin discharge, pH above 4.5 and a positive whiff. Clue cells are the most specific sign but are not mandatory. Trichomonas can share the pH and the odor, so testing for it is sensible, but it does not cancel a diagnosis that is already met.', src: ['gi-cdcbv'] },
  { id: 'vaginitis-2', topic: 'vaginitis', stem: 'A 31-year-old in a monogamous relationship with a man has her fourth episode of bacterial vaginosis this year. She was treated correctly each time. Which plan has trial evidence of lowering her recurrence rate?', choices: ['Screen her partner for Gardnerella', 'Extend oral metronidazole to 21 days', 'Treat her partner with a single oral dose of metronidazole 2 g', 'Treat both together, his course oral plus penile cream', 'Oral lactobacillus capsules for 3 months'], answer: 3, why: 'In StepUp, combined oral metronidazole and clindamycin cream for the male partner cut 12-week recurrence from 63% to 35%. Older trials of oral treatment alone for the partner, including single 2 g doses, did not help, which is why the topical part matters. Testing him for Gardnerella changes nothing.', src: ['gi-stepup', 'gi-kim25'] },
  { id: 'vaginitis-3', topic: 'vaginitis', stem: 'At 10 weeks of pregnancy a patient has itching and thick white discharge. pH is 4.0 and KOH shows pseudohyphae. What do you prescribe?', choices: ['Fluconazole 150 mg by mouth once', 'Boric acid 600 mg vaginally for 21 days', 'Ibrexafungerp 300 mg twice in one day', 'No treatment until after delivery', 'Clotrimazole vaginally for 7 days'], answer: 4, why: 'Only topical azoles for 7 days are recommended in pregnancy. A single dose of oral fluconazole has been associated with miscarriage, and ibrexafungerp carries a boxed warning for fetal harm. Boric acid is not a pregnancy drug either, and leaving a symptomatic patient untreated is needless.', src: ['gi-cdcvvc', 'gi-ibrexa'] },
  { id: 'vaginitis-4', topic: 'vaginitis', stem: 'A 24-year-old woman is diagnosed with trichomonas by NAAT. She has no allergies and does not have HIV. Which regimen clears the infection most often?', choices: ['Metronidazole 2 g by mouth in one single dose', 'Metronidazole 500 mg twice daily for 7 days', 'Metronidazole 0.75% gel daily for 5 days', 'Clindamycin 2% cream nightly for 7 days', 'Doxycycline 100 mg twice daily for 7 days'], answer: 1, why: 'In a randomized trial, 11% were still positive at 4 weeks after 7 days of treatment against 19% after the single 2 g dose, so the 7-day course is standard for women. The gel does not reach the urethra and glands where the organism also lives. Clindamycin cream and doxycycline do not treat trichomonas.', src: ['gi-kissinger18', 'gi-cdctrich'] },
  { id: 'vaginitis-5', topic: 'vaginitis', stem: 'A 63-year-old has had vulvar itching for a year. Three antifungal courses failed. The skin around the vulva and anus is white, thin and wrinkled, and the labia minora are partly fused. The vagina is normal. What is the best next step?', choices: ['Vaginal estrogen cream for 12 weeks', 'Weekly fluconazole for 6 months', 'Biopsy, then clobetasol ointment', 'Fractional laser treatment', 'Hydrocortisone 1% as needed'], answer: 2, why: 'White thin skin in a figure-of-eight pattern with fusion and a spared vagina is lichen sclerosus. In an adult a biopsy confirms it and looks for neoplasia, then an ultrapotent steroid is used long term. Estrogen treats atrophy of the vagina, not this disease, laser is not recommended by the 2024 European guideline, and weak steroids do not stop scarring.', src: ['gi-vulva20', 'gi-ls24'] },
  { id: 'vaginitis-6', topic: 'vaginitis', stem: 'A 48-year-old has weeks of heavy yellow discharge and dyspareunia. pH is 6.5, whiff is negative, and the wet mount shows sheets of white cells with many parabasal cells. Trichomonas, gonorrhea and chlamydia NAATs are negative. She still has regular periods. What is the treatment?', choices: ['Oral metronidazole 500 mg twice daily for 14 days', 'Fluconazole on days 1, 4 and 7', 'Moxifloxacin for 7 days', 'Clindamycin 2% cream for 4 to 6 weeks', 'Vaginal estrogen twice weekly'], answer: 3, why: 'A pH above 6, a negative whiff and sheets of white and parabasal cells with no pathogen define desquamative inflammatory vaginitis. It answers to intravaginal clindamycin or hydrocortisone for 4 to 6 weeks. Atrophic vaginitis can look alike under the microscope, but she is still ovulating, and metronidazole fails because this is inflammation, not anaerobic overgrowth.', src: ['gi-div'] },
  { id: 'vaginitis-7', topic: 'vaginitis', stem: 'A 52-year-old has a painless 3 cm lump at the 5 o\'clock position of the vestibule that appeared 2 months ago. It feels firm. What should be done?', choices: ['Observe, since it is painless', 'Biopsy or excise it', 'Aspirate it with a needle', 'Prescribe cephalexin for 7 days', 'Place a Word catheter alone'], answer: 1, why: 'A new Bartholin mass at 40 or older needs tissue, because carcinoma can present as a "cyst". In a younger patient a small painless cyst can be left alone, which is the tempting wrong answer here. Drainage or antibiotics would hide the diagnosis and treat nothing.', src: ['gi-bart19'] },
];

const F1: Flashcard[] = [
  { id: 'fc-vaginitis-1', topic: 'vaginitis', front: 'Amsel criteria', back: '3 of 4: thin uniform discharge, clue cells, pH above 4.5, positive whiff with 10% KOH.' },
  { id: 'fc-vaginitis-2', topic: 'vaginitis', front: 'Nugent score bands', back: '0 to 3 lactobacilli dominate, 4 to 6 intermediate, 7 to 10 bacterial vaginosis.' },
  { id: 'fc-vaginitis-3', topic: 'vaginitis', front: 'Normal vaginal pH in the reproductive years', back: '3.8 to 4.5. Higher before puberty and after menopause.' },
  { id: 'fc-vaginitis-4', topic: 'vaginitis', front: 'Bacterial vaginosis, first-line oral dose', back: 'Metronidazole 500 mg twice daily for 7 days. No alcohol ban needed.' },
  { id: 'fc-vaginitis-5', topic: 'vaginitis', front: 'Male partner regimen for recurrent bacterial vaginosis', back: 'Metronidazole 500 mg twice daily plus clindamycin 2% cream to the penis twice daily, 7 days, at the same time as her course.' },
  { id: 'fc-vaginitis-6', topic: 'vaginitis', front: 'Recurrent candida: definition and regimen', back: '3 or more episodes in a year. Fluconazole days 1, 4, 7, then weekly for 6 months.' },
  { id: 'fc-vaginitis-7', topic: 'vaginitis', front: 'Trichomonas in women', back: 'Metronidazole 500 mg twice daily for 7 days, treat partners, retest at about 3 months.' },
  { id: 'fc-vaginitis-8', topic: 'vaginitis', front: 'Desquamative inflammatory vaginitis on wet mount', back: 'Sheets of white cells and parabasal cells, pH above 6, whiff negative, no trichomonads.' },
  { id: 'fc-vaginitis-9', topic: 'vaginitis', front: 'Lichen sclerosus: drug and cancer risk', back: 'Clobetasol 0.05% ointment, then lifelong maintenance. Squamous carcinoma 4 to 5%.' },
  { id: 'fc-vaginitis-10', topic: 'vaginitis', front: 'Word catheter', back: 'Balloon catheter in a Bartholin abscess: 2 to 3 mL saline, 4 to 6 weeks, so a new duct forms.' },
];

const C1: CaseFile[] = [
  {
    id: 'case-vaginitis-1', topic: 'vaginitis', title: 'The smell that keeps coming back', setting: 'Clinic, 29-year-old, one male partner for 2 years',
    steps: [
      { prompt: 'She has a fishy odor for the fourth time in 10 months. Each time a pharmacy yeast cream did nothing and a clinic gave antibiotics. What do you do first?', choices: [
        { text: 'Prescribe the same antibiotic by phone', feedback: 'Four episodes deserve a confirmed diagnosis. Symptoms alone misname vaginitis too often.' },
        { text: 'Speculum exam, pH, whiff and wet mount', correct: true, feedback: 'Two minutes of bedside testing separate the three common causes.' },
        { text: 'Send a bacterial culture of the discharge', feedback: 'A culture grows Gardnerella in many healthy women and does not make the diagnosis.' },
      ] },
      { prompt: 'Read the results.', data: [{ label: 'pH', value: '5.2', flag: 'high' }, { label: 'Whiff', value: 'positive', flag: 'high' }, { label: 'Wet mount', value: 'clue cells over 20% of epithelial cells, few white cells', flag: 'high' }, { label: 'KOH', value: 'no yeast' }], choices: [
        { text: 'Bacterial vaginosis by Amsel', correct: true, feedback: 'pH, whiff and clue cells: three of four, before you even count the discharge.' },
        { text: 'Trichomonas, since the pH is high', feedback: 'The pH fits, but there are clue cells and few white cells. Send a NAAT anyway: it is easy to miss.' },
        { text: 'Desquamative vaginitis', feedback: 'That needs sheets of white and parabasal cells, and a negative whiff.' },
      ] },
      { prompt: 'STI tests, including trichomonas NAAT, are negative. She asks why it keeps returning. What is the best plan?', choices: [
        { text: 'Metronidazole for her now, and the same again when it recurs', feedback: 'That is what failed four times. Half to four fifths recur after a standard course.' },
        { text: 'Treat both partners in the same 7 days, no sex until done', correct: true, feedback: 'In StepUp this took 12-week recurrence from 63% to 35% in couples like this one.' },
        { text: 'Tell her partner to take metronidazole 2 g once', feedback: 'Oral treatment alone did not prevent recurrence in earlier trials. The cream on the penile skin is part of the working regimen.' },
      ] },
      { prompt: 'What does he take?', choices: [
        { text: 'Metronidazole 500 mg twice daily plus clindamycin 2% cream to the penis twice daily, 7 days', correct: true, feedback: 'The US version of the trial regimen (400 mg tablets are not sold in the US).' },
        { text: 'Doxycycline 100 mg twice daily for 7 days', feedback: 'That treats chlamydia. It does not cover the anaerobes of bacterial vaginosis.' },
        { text: 'Clindamycin 2% cream to the penis once daily for 3 days', feedback: 'Too little, and without the oral drug.' },
      ] },
      { prompt: 'She returns 5 months later: one more recurrence after a new partner. She wants prevention that depends only on her.', choices: [
        { text: 'Weekly fluconazole by mouth for the next 6 months', feedback: 'That suppresses yeast, not bacterial vaginosis.' },
        { text: 'Daily vaginal douching', feedback: 'Douching strips lactobacilli and makes it worse.' },
        { text: 'Metronidazole gel twice weekly for over 3 months', correct: true, feedback: 'Suppression works while it is used; tell her the benefit fades after stopping.' },
      ] },
    ],
    takeaway: 'Confirm with Amsel, treat her with a full course, and for recurrent disease treat the male partner at the same time with tablets and cream.',
    src: ['gi-cdcbv', 'gi-stepup', 'gi-cdphbv', 'gi-powell26'],
  },
  {
    id: 'case-vaginitis-2', topic: 'vaginitis', title: 'Two years of "yeast"', setting: 'Clinic, 61-year-old, itching that wakes her at night',
    steps: [
      { prompt: 'She has bought clotrimazole nine times. What is the most useful move?', choices: [
        { text: 'Stronger antifungal, fluconazole weekly', feedback: 'Nothing so far shows she has yeast, which is uncommon after menopause without estrogen therapy or diabetes.' },
        { text: 'Look at the vulva in good light', correct: true, feedback: 'The itch is in the skin. The skin gives the answer.' },
        { text: 'Refer for allergy patch testing', feedback: 'Useful for contact dermatitis later on, but nobody has examined her yet.' },
      ] },
      { prompt: 'What does this describe?', data: [{ label: 'Skin', value: 'white, thin, crinkled, around vulva and anus' }, { label: 'Architecture', value: 'labia minora resorbed, clitoral hood fused' }, { label: 'Vagina', value: 'pale but no erosions' }, { label: 'Yeast culture', value: 'negative' }], choices: [
        { text: 'Lichen planus', feedback: 'Erosive lichen planus is bright red and usually involves the vagina.' },
        { text: 'Lichen simplex chronicus', feedback: 'That is thick and leathery, not thin and white, and it does not dissolve the labia.' },
        { text: 'Lichen sclerosus', correct: true, feedback: 'White figure-of-eight skin, architectural loss, spared vagina.' },
      ] },
      { prompt: 'There is also a 6 mm raised, rough spot on the left labium. What now?', choices: [
        { text: 'Punch biopsy of the raised spot', correct: true, feedback: 'Carcinoma arises in 4 to 5% of women with lichen sclerosus. A raised or ulcerated spot is sampled before steroids blur it.' },
        { text: 'Treat for 3 months, then biopsy if it stays', feedback: 'A raised lesion in lichen sclerosus should not wait 3 months.' },
        { text: 'Freeze it with liquid nitrogen', feedback: 'You would destroy the tissue that carries the diagnosis.' },
      ] },
      { prompt: 'Biopsy: lichen sclerosus, no neoplasia. What do you prescribe?', choices: [
        { text: 'Hydrocortisone 1% cream when it itches', feedback: 'Too weak, and symptom-guided use lets silent scarring continue.' },
        { text: 'Testosterone ointment twice a day for 6 months in rotation', feedback: 'An old treatment that current guidelines have left behind for potent steroids.' },
        { text: 'Clobetasol 0.05% ointment, daily until the skin settles', correct: true, feedback: 'Ultrapotent steroid is the standard. Show her the site with a mirror; a fingertip unit goes a long way.' },
      ] },
      { prompt: 'Four months later she has no itch and wants to stop. What do you tell her?', choices: [
        { text: 'Stop now, and come back only if the itching returns', feedback: 'Disease can scar without itching.' },
        { text: 'Go on once or twice a week, and come at least yearly', correct: true, feedback: 'In 507 women, neoplasia arose in 0 of 357 who kept to treatment and 7 of 150 who did not. New lumps or ulcers mean an earlier visit.' },
        { text: 'Switch to antifungal prevention', feedback: 'She never had yeast.' },
      ] },
    ],
    takeaway: 'Itch that survives antifungals is skin disease until examined. Lichen sclerosus needs a potent steroid for good and a biopsy of anything raised, ulcerated or slow to heal.',
    src: ['gi-vulva20', 'gi-ls24', 'gi-ls15'],
  },
];

/* ─────────────────────────── 2. sexually transmitted infections ─────────────────────────── */
const T2: Topic = {
  id: 'sti-gyn', name: 'Sexually transmitted infections', short: 'STIs', pillar: 'gyn', hue: 10, icon: 'Bug',
  oneLiner: 'Screen the ones without symptoms, treat with the dose that works, treat the partner, and test again at three months.',
  bigIdeas: [
    'Most chlamydia, gonorrhea and trichomonas in women is silent. Screening finds it, symptoms do not.',
    'Test of cure and retest are different things. Cure is checked at about 4 weeks in pregnancy and at 7 to 14 days for the throat; reinfection is checked at 3 months in everyone.',
    'An ulcer is herpes or syphilis until tests say otherwise. Swab it for HSV PCR and draw syphilis serology on every one.',
    'Syphilis needs two kinds of test: one that says "ever infected" and one with a titer that rises with activity and falls with treatment. Fourfold means two dilutions.',
    'The partner is half the treatment. Expedited partner therapy is legal in most states, Florida included.',
  ],
  tools: ['ulcer-id', 'syphilis-serology', 'sti-rx'],
  facts: [
    { title: 'Words to use', body: '- NAAT: nucleic acid amplification test, the standard for chlamydia, gonorrhea, trichomonas and M. genitalium.\n- Test of cure: did the drug work? Retest: is it back, usually from an untreated partner?\n- Expedited partner therapy (EPT): treating a partner without an exam.\n- Nontreponemal test (RPR, VDRL): antibody to cardiolipin, reported as a titer, falls with treatment.\n- Treponemal test (TP-PA, FTA-ABS, EIA, CIA): antibody to the organism, usually positive for life.\n- Serofast: titer stays low and steady after adequate treatment.\n- Bubo: matted, fluctuant inguinal nodes.', src: ['gi-cdcsyph', 'gi-cdcgc', 'gi-ulcer20'] },
    { title: 'Who to screen, and how often', body: '- Chlamydia and gonorrhea: every sexually active woman under 25, yearly; from 25 with a new partner, several partners or an infected partner. A self-taken vaginal swab is a good sample.\n- HIV: everyone 13 to 64 at least once, and at every STI visit.\n- Syphilis: anyone at raised risk by partner, place or history.\n- Trichomonas: yearly with HIV; consider in high-prevalence clinics.\n- Hepatitis C: every adult once.\n- Herpes: no serology for people without symptoms.\nPregnancy has its own schedule: topic sti-pregnancy.', src: ['gi-cdcscreen', 'gi-cdctrich', 'gi-cdchsv'] },
    { title: 'Chlamydia', body: '- Doxycycline 100 mg twice daily for 7 days. Alternatives: azithromycin 1 g once, levofloxacin 500 mg daily for 7 days. For rectal infection in a trial of men, doxycycline cured 100% and azithromycin 74%.\n- Pregnancy: azithromycin 1 g once, or amoxicillin 500 mg three times daily for 7 days, then a test of cure at about 4 weeks.\n- No sex for 7 days after a single dose or until the course ends, and until partners are treated.\n- Retest at 3 months. A NAAT before 4 weeks can be falsely positive from dead organisms.', src: ['gi-cdcct'] },
    { title: 'Gonorrhea', body: '- Ceftriaxone 500 mg IM once; 1 g at 150 kg or more. Add doxycycline for 7 days if chlamydia has not been excluded.\n- Cephalosporin allergy: gentamicin 240 mg IM plus azithromycin 2 g by mouth. No alternative is reliable in the throat.\n- Throat infection: test of cure at 7 to 14 days.\n- Everyone: retest at 3 months.\n- Suspected failure: culture with susceptibilities and report within 24 hours.\nThe UK uses ceftriaxone 1 g for every adult.', src: ['gi-cdcgc', 'gi-bashhgc25'], varies: true },
    { title: 'Two new oral drugs for gonorrhea', body: 'Approved in December 2025 for uncomplicated urogenital infection from age 12:\n- Zoliflodacin 3 g once as a drink (35 kg or more): cure 91% against 96% with ceftriaxone plus azithromycin. Animal data suggest fetal harm.\n- Gepotidacin 3 g, then 3 g 10 to 12 hours later (45 kg or more): 93% against 91%. Labeled for patients with few or no other options; watch the QT interval and cholinesterase effects.\nCeftriaxone stays first line. Neither is proven for the throat.', src: ['gi-fdagc', 'gi-nycgc'], updated: 'New December 2025' },
    { title: 'Mycoplasma genitalium', body: 'Test women with recurrent cervicitis and consider it in PID. Do not screen people without symptoms. Macrolide resistance markers run from 44 to 90%.\nTwo stages: doxycycline 100 mg twice daily for 7 days to lower the load, then\n- macrolide sensitive: azithromycin 1 g, then 500 mg daily for 3 days\n- resistant or unknown: moxifloxacin 400 mg daily for 7 days\nWith PID: moxifloxacin for 14 days.', src: ['gi-cdcmgen'] },
    { title: 'Genital herpes', body: 'Grouped vesicles break into shallow painful ulcers. Swab for PCR (sensitivity 96 to 100%) and type it: type 1 recurs 1.3 times in the first year and 43% never recur; with type 2, 38% have 6 or more recurrences.\n- First episode, 7 to 10 days: valacyclovir 1 g twice daily, or acyclovir 400 mg three times daily. Do not wait for the result.\n- Recurrence: valacyclovir 500 mg twice daily for 3 days, started at the tingle.\n- Suppression: valacyclovir 500 mg or 1 g daily, or acyclovir 400 mg twice daily. It lowers transmission to a partner.\n- Severe: acyclovir 5 to 10 mg/kg IV every 8 hours.\nSerology with an index of 1.1 to 3.0 is often false: confirm it.', src: ['gi-cdchsv', 'gi-ulcer20', 'gi-hsv1', 'gi-hsv2'] },
    { title: 'Syphilis: the stages', body: '- Primary: painless indurated chancre 10 to 90 days after exposure, about 3 weeks.\n- Secondary: rash that includes palms and soles, mucous patches, flat moist warts (condylomata lata), nodes.\n- Early latent: no signs, acquired within 1 year. Late latent: longer or unknown.\n- Tertiary: gummas, aortitis, late nerve disease.\n- Neurologic, eye and ear syphilis can occur at ANY stage: ask about vision, hearing and headache every time.', src: ['gi-cdcsyph', 'gi-syphlab24'] },
    { title: 'Syphilis: reading the serology', body: '- Traditional: RPR first, then a treponemal test. Reverse: automated treponemal test first, then RPR, then TP-PA if they disagree.\n- RPR misses a third or more of primary syphilis (sensitivity 49 to 76% against darkfield) and finds nearly all secondary disease. Antibodies can lag the chancre by up to 2 weeks: treat a typical chancre anyway.\n- Biologic false positives: autoimmune disease, pregnancy, injection drug use, other infections.\n- Prozone: so much antibody that the undiluted RPR looks negative, 1.8% of secondary syphilis in one study. Ask the laboratory to dilute.\n- RPR and VDRL titers are not interchangeable.', src: ['gi-syphlab24', 'gi-cdcsyph'] },
    { title: 'Syphilis: treatment and follow-up', body: '- Primary, secondary, early latent: benzathine penicillin G 2.4 million units IM once.\n- Late latent or unknown: 2.4 million units weekly for 3 weeks. Aim for 7 to 9 days between doses.\n- Neurologic, eye or ear: aqueous penicillin G 18 to 24 million units a day IV for 10 to 14 days.\n- Allergy, not pregnant: doxycycline 100 mg twice daily for 14 days, 28 if late. Pregnant: desensitize; only penicillin protects the fetus.\n- Fever and aches within 24 hours are the Jarisch-Herxheimer reaction, not allergy.\n- Titers at 6 and 12 months (add 24 for latent). Expect a fourfold fall within 12 months; 10 to 20% do not reach it.\n- Partners within 90 days are treated even if seronegative.', src: ['gi-cdcps', 'gi-cdclatent', 'gi-cdcneuro', 'gi-cdcsyph'] },
    { title: 'Genital warts', body: 'About 90% are HPV 6 or 11, which rarely cause cancer. Some clear within a year untreated, and recurrence is common in the first 3 months.\n- At home: imiquimod 5% three nights a week for up to 16 weeks, podofilox 0.5% twice daily for 3 days then 4 off (up to 4 cycles), or sinecatechins 15% three times daily.\n- In clinic: cryotherapy, trichloroacetic acid 80 to 90%, removal.\n- Pregnancy: cryotherapy, acid or removal only. Warts alone are no reason for cesarean.\n- Biopsy pigmented, hard, bleeding, ulcerated or resistant ones.', src: ['gi-cdcwarts'] },
    { title: 'The rare ulcers', body: '- Chancroid (Haemophilus ducreyi): painful ragged ulcer with a dirty base, tender nodes that suppurate. Azithromycin 1 g or ceftriaxone 250 mg IM once. Partners within 10 days.\n- Lymphogranuloma venereum (chlamydia L1 to L3): small ulcer that vanishes, then one-sided buboes; or bloody proctocolitis that mimics Crohn disease. Doxycycline 100 mg twice daily for 21 days.\n- Donovanosis (Klebsiella granulomatis): painless beefy-red bleeding ulcer, no true nodes, Donovan bodies on smear. Azithromycin 1 g weekly for at least 3 weeks and until healed.', src: ['gi-cdcchancroid', 'gi-chmsd', 'gi-cdclgv', 'gi-cdcdono', 'gi-ulcer12'] },
    { title: 'Preventing the next one', body: '- Doxycycline after sex: 200 mg within 72 hours (best within 24), at most 200 mg a day. CDC advises offering it to men who have sex with men and transgender women with a bacterial STI in the past year. For cisgender women there is no recommendation: the one trial, in Kenya, showed no clear effect (RR 0.88, 95% CI 0.60 to 1.29).\n- HIV PrEP: daily tenofovir disoproxil-emtricitabine, cabotegravir every 2 months, or lenacapavir every 6 months. Tenofovir alafenamide is not for receptive vaginal exposure.\n- HIV exposure within 72 hours: start a 28-day course now.\n- HPV and hepatitis B vaccines.', src: ['gi-doxypep', 'gi-prep', 'gi-lena25', 'gi-npep25'], varies: true, updated: 'Updated 2025' },
    { title: 'Adolescents, consent, partners and reporting', body: 'In Florida a minor can be examined and treated for an STI without parental consent, and the visit is confidential. A 2026 bill to require consent died in March. Laws differ by state: check yours.\n- Any STI in a young child, and any sexual contact that breaks age-of-consent law, triggers a child-protection report.\n- Partners from the past 60 days are treated for chlamydia and gonorrhea. EPT: cefixime 800 mg once for gonorrhea, plus doxycycline if chlamydia is possible.\n- Chlamydia, gonorrhea, syphilis, chancroid and HIV are reportable; Florida allows no more than 2 weeks.', src: ['gi-flstat', 'gi-flbill', 'gi-cdcgc', 'gi-cdcct'], varies: true, updated: 'Checked 2026' },
  ],
  traps: [
    'Using the old ceftriaxone 250 mg for gonorrhea. The dose is 500 mg, and 1 g from 150 kg.',
    'Repeating a chlamydia NAAT at 2 weeks. It can still find dead organisms; wait 4 weeks, and do it only in pregnancy or doubt.',
    'Ruling out syphilis on one negative RPR beside a fresh chancre.',
    'Comparing an RPR of 1:32 with a VDRL of 1:8 and calling it a fourfold fall.',
    'Giving azithromycin alone for Mycoplasma genitalium. Most strains now resist it.',
    'Calling the fever after penicillin an allergy. It is the Jarisch-Herxheimer reaction.',
  ],
};

const Q2: Question[] = [
  { id: 'sti-gyn-1', topic: 'sti-gyn', stem: 'A 23-year-old who weighs 158 kg has cervical gonorrhea. Chlamydia NAAT is negative and she has no allergies. What is the treatment?', choices: ['Ceftriaxone 250 mg IM plus azithromycin 1 g', 'Ceftriaxone 500 mg IM once', 'Ceftriaxone 1 g IM once', 'Cefixime 800 mg by mouth once', 'Gentamicin 240 mg IM plus azithromycin 2 g'], answer: 2, why: 'The US dose is 500 mg IM below 150 kg and 1 g at 150 kg or more. Doxycycline is not needed because chlamydia has been excluded. The 250 mg plus azithromycin combination was retired in 2020, cefixime is a fallback when an injection is impossible, and gentamicin is for cephalosporin allergy.', src: ['gi-cdcgc'] },
  { id: 'sti-gyn-2', topic: 'sti-gyn', stem: 'A 17-year-old is treated for chlamydia with doxycycline and her partner is treated too. She is not pregnant and is well. When should she be tested again?', choices: ['In 3 months, for reinfection', 'In 2 weeks, for cure', 'In 4 weeks, for cure', 'Only if symptoms return', 'At her next yearly visit'], answer: 0, why: 'Reinfection is common, so everyone is retested at about 3 months whether or not partners were treated. A test of cure at 4 weeks is for pregnancy or doubt about treatment. Testing at 2 weeks can find dead organisms and cause needless retreatment, and waiting for symptoms misses a mostly silent infection.', src: ['gi-cdcct'] },
  { id: 'sti-gyn-3', topic: 'sti-gyn', stem: 'A 30-year-old has a single painless, firm ulcer with a clean base on the labium for 5 days. RPR is nonreactive. HSV PCR is pending. What is the best action today?', choices: ['Reassure her, since the RPR excludes syphilis', 'Give valacyclovir and review in 10 days', 'Repeat the RPR in 6 months', 'Give benzathine penicillin 2.4 million units', 'Give azithromycin 1 g for chancroid'], answer: 3, why: 'This is a typical chancre. RPR misses a third or more of primary syphilis and can lag the chancre by up to 2 weeks, so treat now and repeat the serology. Herpes and chancroid ulcers hurt. Waiting months would let her pass the infection on and move into the secondary stage.', src: ['gi-syphlab24', 'gi-cdcps'] },
  { id: 'sti-gyn-4', topic: 'sti-gyn', stem: 'A screening treponemal immunoassay is reactive. The RPR is nonreactive. The patient recalls no prior syphilis and has a normal examination. What comes next?', choices: ['Lumbar puncture', 'A second treponemal test, TP-PA', 'Benzathine penicillin weekly for 3 weeks at once', 'No action, since the RPR is negative', 'Repeat the same immunoassay in a month'], answer: 1, why: 'In the reverse algorithm a discordant pair is settled by a different treponemal test, preferably TP-PA. If TP-PA is reactive and she was never treated, she has late latent or very early disease and is treated; if nonreactive, the screen was probably a false positive. A lumbar puncture needs neurologic signs, and dismissing the result can miss late latent syphilis, where the RPR is often negative.', src: ['gi-cdcsyph', 'gi-syphlab24'] },
  { id: 'sti-gyn-5', topic: 'sti-gyn', stem: 'Secondary syphilis is treated with one dose of benzathine penicillin when the RPR is 1:64. At 12 months the RPR is 1:16 and the patient is well with no new exposure. How do you read this?', choices: ['Treatment failure, since it is still reactive', 'Reinfection within the year', 'An adequate fourfold response', 'Neurosyphilis until excluded', 'A result that cannot be compared'], answer: 2, why: 'From 1:64 to 1:16 is two dilutions, a fourfold fall, which is the expected response within 12 months. The RPR does not have to turn negative; many people stay serofast at a low titer. Failure or reinfection would show as a sustained fourfold rise or new signs.', src: ['gi-cdcps', 'gi-cdcsyph'] },
  { id: 'sti-gyn-6', topic: 'sti-gyn', stem: 'A 25-year-old has cervicitis that returned after doxycycline. Gonorrhea, chlamydia and trichomonas NAATs are negative. Mycoplasma genitalium NAAT is positive and resistance testing is unavailable. What do you give?', choices: ['Azithromycin 1 g once', 'Doxycycline for 14 days', 'Ceftriaxone 500 mg IM once', 'Metronidazole for 7 days', 'Doxycycline 7 days, then moxifloxacin 7 days'], answer: 4, why: 'Doxycycline lowers the organism load, then moxifloxacin 400 mg daily for 7 days clears it. Macrolide resistance markers are found in 44 to 90%, so azithromycin is used only when a test shows sensitivity. Beta-lactams cannot work: the organism has no cell wall.', src: ['gi-cdcmgen'] },
  { id: 'sti-gyn-7', topic: 'sti-gyn', stem: 'A woman has gonorrhea of the cervix and the throat, treated with ceftriaxone 500 mg IM. She feels well. Which follow-up is right?', choices: ['Throat test of cure at 7 to 14 days', 'Cervical test of cure at 48 hours', 'No test if symptoms have gone', 'Blood culture at 1 week', 'A second ceftriaxone dose at 7 days'], answer: 0, why: 'The throat is the hardest site to clear and has no reliable alternative drug, so a test of cure at 7 to 14 days is required there. Uncomplicated cervical infection needs none. Both sites are retested at 3 months for reinfection, and a second dose is given only if treatment failed.', src: ['gi-cdcgc'] },
];

const F2: Flashcard[] = [
  { id: 'fc-sti-gyn-1', topic: 'sti-gyn', front: 'Gonorrhea: US dose', back: 'Ceftriaxone 500 mg IM once; 1 g at 150 kg or more. Add doxycycline if chlamydia is not excluded.' },
  { id: 'fc-sti-gyn-2', topic: 'sti-gyn', front: 'Chlamydia: not pregnant and pregnant', back: 'Doxycycline 100 mg twice daily for 7 days. Pregnant: azithromycin 1 g once, test of cure at about 4 weeks.' },
  { id: 'fc-sti-gyn-3', topic: 'sti-gyn', front: 'Test of cure against retest', back: 'Cure: did treatment work (pregnancy, throat gonorrhea). Retest: 3 months, everyone, for reinfection.' },
  { id: 'fc-sti-gyn-4', topic: 'sti-gyn', front: 'Fourfold titer change', back: 'Two dilutions on the same test: 1:32 to 1:8, or 1:4 to 1:16.' },
  { id: 'fc-sti-gyn-5', topic: 'sti-gyn', front: 'Reverse algorithm: EIA positive, RPR negative', back: 'Do a TP-PA. Reactive: past treated, late latent or very early syphilis. Nonreactive: likely false positive.' },
  { id: 'fc-sti-gyn-6', topic: 'sti-gyn', front: 'Late latent syphilis treatment', back: 'Benzathine penicillin G 2.4 million units IM weekly for 3 doses (7.2 million units in all).' },
  { id: 'fc-sti-gyn-7', topic: 'sti-gyn', front: 'Prozone', back: 'Very high antibody makes an undiluted RPR look negative, mostly in secondary syphilis. Ask for dilution.' },
  { id: 'fc-sti-gyn-8', topic: 'sti-gyn', front: 'First-episode genital herpes', back: 'Valacyclovir 1 g twice daily or acyclovir 400 mg three times daily for 7 to 10 days.' },
  { id: 'fc-sti-gyn-9', topic: 'sti-gyn', front: 'Lymphogranuloma venereum treatment', back: 'Doxycycline 100 mg twice daily for 21 days.' },
  { id: 'fc-sti-gyn-10', topic: 'sti-gyn', front: 'Mycoplasma genitalium, resistance unknown', back: 'Doxycycline 7 days, then moxifloxacin 400 mg daily for 7 days.' },
];

const C2: CaseFile[] = [
  {
    id: 'case-sti-gyn-1', topic: 'sti-gyn', title: 'Sixteen, no symptoms', setting: 'Pediatric clinic in Florida, sports physical',
    steps: [
      { prompt: 'Seen alone, a 16-year-old says she has had sex with two boys her age this year and feels fine. What do you offer?', choices: [
        { text: 'Nothing, since she has no symptoms', feedback: 'Most chlamydia in girls is silent. Yearly screening is for sexually active women under 25.' },
        { text: 'A self-taken vaginal swab for chlamydia and gonorrhea, plus HIV testing', correct: true, feedback: 'No speculum needed. Also check HPV vaccination and contraception.' },
        { text: 'A pelvic examination with speculum, a Pap test and an ultrasound scan', feedback: 'Neither is needed: no symptoms, and cervical screening starts at 21.' },
      ] },
      { prompt: 'Chlamydia is positive, gonorrhea and HIV are negative, pregnancy test negative. She fears her parents will be told. In Florida, what applies?', choices: [
        { text: 'A parent must sign before treatment, and gets the results', feedback: 'Not in Florida. A 2026 bill to require this died in March.' },
        { text: 'She must wait until she is 18', feedback: 'Delay means PID risk and spread.' },
        { text: 'She can consent herself, and the visit is confidential', correct: true, feedback: 'Statute 384.30. Billing is covered too, so talk about the insurance statement.' },
      ] },
      { prompt: 'Which treatment?', choices: [
        { text: 'Doxycycline 100 mg twice daily for 7 days', correct: true, feedback: 'First line outside pregnancy, for adolescents too.' },
        { text: 'Azithromycin 1 g once, then 500 mg daily for 3 days', feedback: 'That is the Mycoplasma schedule. A single 1 g dose is the alternative for chlamydia, and the pregnancy choice. Useful if she cannot hide or finish a week of pills.' },
        { text: 'Ceftriaxone 500 mg IM', feedback: 'That treats gonorrhea, which was negative.' },
      ] },
      { prompt: 'One partner will not come to a clinic. What can you do?', choices: [
        { text: 'Leave it to her to persuade him, and retest her in a year', feedback: 'He is the likeliest source of her next infection.' },
        { text: 'Provide expedited partner therapy after asking about allergy', correct: true, feedback: 'Legal in Florida. No sex until 7 days after both are treated.' },
        { text: 'Report him to the police', feedback: 'They are both 16. Chlamydia is reported to the health department, not the police.' },
      ] },
      { prompt: 'When do you want her back?', choices: [
        { text: 'In 2 weeks for a repeat NAAT', feedback: 'Too soon: dead organisms can turn it positive.' },
        { text: 'In a year', feedback: 'Reinfection happens within months.' },
        { text: 'In 3 months for a retest', correct: true, feedback: 'Everyone is retested at 3 months, whatever the partner did.' },
      ] },
    ],
    takeaway: 'Screen without symptoms, know the consent law of your state, treat the partner, and retest at 3 months.',
    src: ['gi-cdcscreen', 'gi-cdcct', 'gi-flstat', 'gi-flbill'],
  },
  {
    id: 'case-sti-gyn-2', topic: 'sti-gyn', title: 'A rash on the palms', setting: 'Urgent care, 28-year-old, not pregnant',
    steps: [
      { prompt: 'Three weeks of a faint nonitchy rash on trunk, palms and soles, sore throat, patchy hair loss. She remembers a painless sore 2 months ago. Which tests?', choices: [
        { text: 'Skin biopsy first', feedback: 'It can show spirochetes, but blood tests answer faster.' },
        { text: 'RPR with treponemal test, HIV test, pregnancy test', correct: true, feedback: 'Add gonorrhea and chlamydia NAAT. Pregnancy changes everything about treatment and urgency.' },
        { text: 'Monospot, throat culture and a complete blood count', feedback: 'Neither explains palms and soles.' },
      ] },
      { prompt: 'The laboratory phones: treponemal immunoassay strongly reactive, RPR nonreactive. She is covered in rash. What is the likeliest explanation?', data: [{ label: 'Treponemal CIA', value: 'reactive, high signal', flag: 'high' }, { label: 'RPR, undiluted', value: 'nonreactive' }, { label: 'HIV antigen/antibody', value: 'negative' }], choices: [
        { text: 'Prozone: ask them to dilute the RPR', correct: true, feedback: 'Antibody excess blocks clumping. Rare overall, 1.8% of secondary syphilis in one study.' },
        { text: 'A false-positive immunoassay', feedback: 'With this rash and history that is hard to believe.' },
        { text: 'Old treated syphilis', feedback: 'She has never been treated, and she has active signs.' },
      ] },
      { prompt: 'Diluted RPR is 1:128. She has no headache, visual or hearing symptoms and a normal neurologic examination. Treatment?', data: [{ label: 'RPR, diluted', value: '1:128', flag: 'high' }], choices: [
        { text: 'Benzathine penicillin 2.4 million units IM weekly for 3 weeks', feedback: 'That is for late latent or unknown duration. Extra doses do not improve secondary syphilis.' },
        { text: 'IV penicillin for 14 days', feedback: 'For neurologic, eye or ear disease. She has none.' },
        { text: 'Benzathine penicillin 2.4 million units IM once', correct: true, feedback: 'One dose, given as two injections. Check it is Bicillin L-A, not C-R.' },
      ] },
      { prompt: 'Eight hours later she has fever, chills and aches, and the rash is brighter. She calls you.', choices: [
        { text: 'Tell her to go to the emergency room for penicillin allergy', feedback: 'Allergy brings hives, wheeze or swelling, usually within an hour.' },
        { text: 'Jarisch-Herxheimer reaction: antipyretics, gone within a day', correct: true, feedback: 'Warn patients before the shot.' },
        { text: 'Add doxycycline for treatment failure', feedback: 'Eight hours is far too early to judge treatment.' },
      ] },
      { prompt: 'At 12 months the RPR is 1:16. She is well. What does this mean?', data: [{ label: 'RPR at treatment', value: '1:128' }, { label: 'RPR at 12 months', value: '1:16' }], choices: [
        { text: 'An eightfold fall: adequate response', correct: true, feedback: 'Three dilutions: 128, 64, 32, 16. At least two were needed. A later sustained fourfold rise would mean reinfection or failure.' },
        { text: 'Failure, because it is not negative', feedback: 'Titers may stay low and reactive for years.' },
        { text: 'It cannot be read without a repeat treponemal test', feedback: 'Treponemal tests stay positive and do not track treatment.' },
      ] },
      { prompt: 'Her regular partner from the past 2 months has a negative RPR and no signs.', choices: [
        { text: 'Retest him in 3 months only', feedback: 'He may be incubating: the first sign can take 90 days.' },
        { text: 'No action, since his test is negative', feedback: 'Exposure to secondary syphilis within 90 days calls for treatment.' },
        { text: 'Treat him now with 2.4 million units IM', correct: true, feedback: 'Partners exposed within 90 days are treated even when seronegative. Offer HIV PrEP to both.' },
      ] },
    ],
    takeaway: 'Palms and soles mean syphilis serology. If the RPR does not fit the patient, ask for dilution. One dose treats early disease; count dilutions afterwards.',
    src: ['gi-cdcsyph', 'gi-cdcps', 'gi-syphlab24'],
  },
];

/* ─────────────────────────── 3. acute pelvic pain ─────────────────────────── */
const T3: Topic = {
  id: 'acute-pelvis', name: 'Acute pelvic pain: PID, abscess, torsion and cysts', short: 'Acute pelvis', pillar: 'gyn', hue: 0, icon: 'Zap',
  oneLiner: 'Pregnancy test first. Then ask which organ is dying, bleeding or infected, and who needs the operating room tonight.',
  bigIdeas: [
    'The pregnancy test comes before everything. A positive test with an empty uterus is ectopic until proven otherwise.',
    'PID is treated on suspicion: pain plus ONE of three tender places on examination. Waiting for proof costs tubes.',
    'Torsion is a clinical diagnosis that ends in the operating room. Normal Doppler flow does not exclude it.',
    'A black ovary is a congested ovary. Untwist it and leave it in: most recover.',
    'Metronidazole now belongs in every standard PID regimen, for 14 days.',
  ],
  tools: ['pelvic-pain-engine', 'pid-regimen', 'torsion-lab'],
  facts: [
    { title: 'Words to use', body: '- PID: infection of the uterus, tubes, ovaries or pelvic peritoneum that climbed from the cervix or vagina.\n- Tubo-ovarian abscess (TOA): pus walled off by tube and ovary.\n- Pyosalpinx and hydrosalpinx: tube full of pus, tube full of clear fluid.\n- Fitz-Hugh-Curtis syndrome: inflamed liver capsule with PID, sharp right upper quadrant pain on breathing, liver enzymes usually normal.\n- Adnexal torsion: ovary, tube or both twisted on the ligaments that carry their vessels.\n- Oophoropexy: stitching the ovary in place.', src: ['gi-cdcpid', 'gi-pidsp', 'gi-huang17'] },
    { title: 'The first ten minutes', body: '- Vital signs, then urine hCG. Then ask onset, side, vomiting, fever, last period, sex, prior surgery.\n- Sudden, with vomiting: torsion, stone, rupture. Gradual, with fever: PID, appendicitis.\n- Transvaginal ultrasound first for a gynecologic cause. For suspected appendicitis, ultrasound first in the young or pregnant; CT finds 86 to 100% with specificity 95 to 100%.\n- Before a first period think of torsion and of imperforate hymen (topic anomalies). After menopause think of cancer.\n- After fertility drugs with swollen ovaries and ascites: ovarian hyperstimulation, see topic infertility.', src: ['gi-pain23'] },
    { title: 'PID: when to treat', body: 'Treat a sexually active patient at STI risk with pelvic or lower abdominal pain, no other cause found, and at least ONE of:\n- cervical motion tenderness\n- uterine tenderness\n- adnexal tenderness\nRequiring all three misses cases. A clinical diagnosis is right in 65 to 90% against laparoscopy. Support comes from oral temperature above 38.3 °C (101 °F), mucopurulent discharge or a friable cervix, many white cells on wet mount, raised ESR or CRP, or proven gonorrhea or chlamydia. No white cells and a normal cervix make PID unlikely.', src: ['gi-cdcpid'] },
    { title: 'PID: proof, when you need it', body: 'The most specific findings are endometritis on biopsy, thick fluid-filled tubes or a tubo-ovarian complex on ultrasound or MRI, and laparoscopy showing PID. They settle doubt; they are not needed to start treatment. Test for gonorrhea, chlamydia, HIV and syphilis, and consider Mycoplasma genitalium. Negative tests do not exclude PID, since the upper tract grows vaginal anaerobes and enteric bacteria too.', src: ['gi-cdcpid'] },
    { title: 'PID: outpatient regimen', body: '- Ceftriaxone 500 mg IM once (1 g at 150 kg or more), plus\n- doxycycline 100 mg twice daily for 14 days, plus\n- metronidazole 500 mg twice daily for 14 days.\nMetronidazole became routine after a trial in 233 women: at 30 days endometrial anaerobes were 8% against 21% and pelvic tenderness 9% against 20%.\nSerious cephalosporin allergy with low gonorrhea risk: levofloxacin 500 mg daily or moxifloxacin 400 mg daily with metronidazole for 14 days, after a gonorrhea test.', src: ['gi-cdcpid', 'gi-ace21'], updated: 'Changed 2021' },
    { title: 'PID: who is admitted', body: '- A surgical emergency such as appendicitis cannot be excluded\n- Tubo-ovarian abscess\n- Pregnancy\n- Severe illness, vomiting, or oral temperature above 38.5 °C (101 °F)\n- Cannot take or follow oral treatment\n- No response to oral treatment\nAge is not on the list: teenagers do as well at home. HIV is not on the list either; it raises the chance of an abscess, not the need for a bed.\nInpatient: ceftriaxone 1 g IV daily plus doxycycline 100 mg and metronidazole 500 mg every 12 hours. Doxycycline is as good by mouth and spares the vein.', src: ['gi-cdcpid', 'gi-peach05'] },
    { title: 'PID: the 72-hour rule, IUD and partners', body: '- Improvement is due within 3 days. If not: check the diagnosis, scan for an abscess, admit for IV treatment.\n- An IUD stays in. Think again about removing it if there is no improvement at 48 to 72 hours. The extra PID risk sits in the first 3 weeks after insertion.\n- Treat partners from the 60 days before symptoms for gonorrhea and chlamydia, whatever the tests show.\n- Retest at 3 months if gonorrhea or chlamydia was found.', src: ['gi-cdcpid'] },
    { title: 'What PID leaves behind', body: '- After laparoscopy-proven PID, tubal infertility developed in 10.8% against none of the controls, and 9.1% of first pregnancies were ectopic against 1.4%. More episodes and worse episodes raised the risk.\n- In PEACH, a recurrence nearly doubled infertility and quadrupled chronic pelvic pain.\n- PEACH (831 women, mild to moderate disease): inpatient and outpatient treatment gave the same pregnancy rate (41.7% and 42.0% at 35 months), and no difference at 84 months, teenagers included.', src: ['gi-westrom92', 'gi-trent11', 'gi-peach02', 'gi-peach05'] },
    { title: 'Tubo-ovarian abscess', body: 'Only 48% of 174 admissions had a fever, so a normal temperature does not clear a tender mass.\n- Admit, IV antibiotics, watch at least 24 hours, then doxycycline plus metronidazole by mouth to complete 14 days or more.\n- Size predicts failure: 5.5 cm or more in one series (sensitivity 81%, specificity 85%), 6 cm in another. Offer image-guided drainage early for large ones, and to anyone not better at 48 to 72 hours.\n- Rupture (peritonitis, shock) is surgery now.\n- After menopause, look for cancer.', src: ['gi-cdcpid', 'gi-toa16', 'gi-toa19', 'gi-toa22'], varies: true },
    { title: 'Torsion: what twists and what fails', body: 'The ovary hangs from two ligaments: the infundibulopelvic (ovarian vessels) and the utero-ovarian (uterine artery branch). A twist shuts the soft vessels first, lymphatics and veins, while arteries go on pumping. The ovary swells and bleeds into itself; arterial flow stops last. This is why flow can still be seen in a torsed ovary, helped by the second supply.\nIt is commoner on the right: the sigmoid leaves less room on the left. Ovaries stuck down by endometriosis twist less.', src: ['gi-huang17', 'gi-glowm'] },
    { title: 'Torsion: who gets it', body: '- An ovary above 4 cm. Over 80% of cases have a mass of 5 cm or more, most often a benign cyst or dermoid; no size is safe.\n- Pregnancy: 10 to 22% of cases, mostly 10 to 17 weeks. Ovulation induction. A previous torsion.\n- Under age 15, more than half have a normal ovary.\n- Pain with nausea or vomiting in about 60%. Pain that came and went for days is common.\n- Cancer in under 3%, but 3 to 20% after menopause.', src: ['gi-msdtorsion', 'gi-huang17', 'gi-gupta20', 'gi-glowm'] },
    { title: 'Torsion: what ultrasound can and cannot do', body: 'Signs in proven cases: whirlpool of twisted vessels 91%, swollen stroma 79%, absent flow 52%, follicles pushed to the rim 49%.\nPooled accuracy in adults: sensitivity 79% (95% CI 63 to 92), specificity 76% (54 to 93). With Doppler 80% and 88%. In children B-mode gave 92% and 96%; Doppler missed many. CT is not a torsion test.\nSo a negative scan lowers the odds and does not end the question: LR- 0.29. With a convincing story, look with a laparoscope. About half will not have torsion, and most of those have another treatable finding.', src: ['gi-glowm', 'gi-wattar21', 'gi-bronstein15', 'gi-acog783'] },
    { title: 'Torsion: untwist and keep the ovary', body: '- Laparoscopy as soon as possible. Untwist, drain or remove a cyst (cystectomy can wait until swelling settles), and leave the ovary whatever its color.\n- Of 31 ovaries judged dead by eye, 5 (16%) were dead under the microscope, all after more than 24 hours of pain.\n- Children, 250 ovaries: 94% kept, 86% of those scanned later were viable, and neither delay nor a dark look predicted loss. Rescan within 3 months.\n- Remove only when it falls apart or cancer is likely.\n- Oophoropexy after a first torsion of a normal ovary in a girl: recurrence 4.9% against 17.3%, not significant when pooled (OR 0.54, 95% CI 0.17 to 1.72). Consider it for a repeat or a lone ovary.', src: ['gi-acog783', 'gi-necro21', 'gi-byrne26', 'gi-pexy26'], varies: true, updated: 'Updated 2026' },
    { title: 'Ruptured cyst and hemoperitoneum', body: 'Sudden one-sided pain, often in the second half of the cycle and after sex, then a sore belly with free fluid. A corpus luteum bleeds most.\n- Stable: pain relief, hemoglobin now and again in 4 to 6 hours, home when steady.\n- Of 92 women with a bleeding corpus luteum, 79% needed no surgery.\n- Surgery was likelier with fluid deeper than 5.7 cm behind the uterus, fluid up to the liver, or brisk contrast leak on CT.\n- Unstable, or falling hemoglobin: laparoscopy.\n- Ask about anticoagulants and bleeding disorders, above all in a teenager with a repeat bleed.', src: ['gi-clc21'] },
  ],
  traps: [
    'Asking for all three signs before treating PID. One is enough.',
    'Believing a normal Doppler. In proven torsion flow was still present in about half.',
    'Removing an ovary because it is black. Color reflects congestion, not death.',
    'Pulling an IUD at the first sign of PID.',
    'Leaving metronidazole out of the outpatient PID regimen.',
    'Sending home a girl with vomiting and sudden one-sided pain as "gastroenteritis".',
  ],
};

const Q3: Question[] = [
  { id: 'acute-pelvis-1', topic: 'acute-pelvis', stem: 'A 21-year-old with a new partner has 4 days of dull lower abdominal pain. hCG is negative, temperature 37.4 °C. The uterus is tender; there is no cervical motion or adnexal tenderness. No other cause is found. What should you do?', choices: ['Wait for the NAAT results before treating', 'Send her for diagnostic laparoscopy', 'Exclude PID, as two criteria are missing', 'Start outpatient treatment for PID', 'Treat for a urinary infection'], answer: 3, why: 'Pelvic or lower abdominal pain in an at-risk patient plus any ONE of uterine, adnexal or cervical motion tenderness is enough for presumptive treatment. Demanding all three lowers sensitivity, and fever is only a supporting sign. Tests are sent, but treatment does not wait for them because tubal damage follows delay.', src: ['gi-cdcpid'] },
  { id: 'acute-pelvis-2', topic: 'acute-pelvis', stem: 'Which regimen is the current US standard for outpatient treatment of mild PID in a 70 kg patient?', choices: ['Ceftriaxone, doxycycline and metronidazole', 'Ceftriaxone 250 mg IM and doxycycline', 'Azithromycin 1 g and cefixime 800 mg', 'Ciprofloxacin and metronidazole', 'Doxycycline for 14 days without an injection'], answer: 0, why: 'Ceftriaxone 500 mg IM once with 14 days of both doxycycline and metronidazole. Leaving metronidazole out was accepted before 2021, but a trial showed fewer residual anaerobes (8% against 21%) and less tenderness with it. Ciprofloxacin fails against resistant gonorrhea.', src: ['gi-cdcpid', 'gi-ace21'] },
  { id: 'acute-pelvis-3', topic: 'acute-pelvis', stem: 'A 26-year-old with a levonorgestrel IUD placed 2 years ago has mild PID and can take oral medication. What do you do about the IUD?', choices: ['Remove it before the first dose', 'Remove it after 24 hours of antibiotics', 'Leave it and review in 72 hours', 'Replace it with a copper device', 'Leave it and admit her for IV drugs'], answer: 2, why: 'The device does not need to come out; outcomes are similar with it left in, and she keeps her contraception. If she is no better at 48 to 72 hours, consider removal then. An IUD alone is no reason for admission.', src: ['gi-cdcpid'] },
  { id: 'acute-pelvis-4', topic: 'acute-pelvis', stem: 'A 14-year-old has sudden right pelvic pain for 9 hours and has vomited five times. hCG is negative. Ultrasound shows a right ovary three times the size of the left with follicles at the rim. Doppler shows arterial flow. What is the best plan?', choices: ['Observe, since arterial flow is present', 'Laparoscopy now', 'CT to exclude appendicitis first', 'Antibiotics for PID and review tomorrow', 'Repeat the Doppler in 6 hours'], answer: 1, why: 'Sudden pain, vomiting and a swollen ovary with peripheral follicles is torsion until seen otherwise. Flow persists in about half of proven cases because veins close first and the ovary has two supplies, so Doppler must not delay surgery. CT is not a torsion test and adds time.', src: ['gi-acog783', 'gi-glowm'] },
  { id: 'acute-pelvis-5', topic: 'acute-pelvis', stem: 'At laparoscopy a torsed ovary is blue-black. After untwisting, the color has not changed at 10 minutes. The patient is 19. What do you do?', choices: ['Remove the ovary to prevent sepsis', 'Remove the ovary and the tube', 'Biopsy it and wait for frozen section', 'Convert to laparotomy to assess it', 'Leave the ovary in place'], answer: 4, why: 'Color is a poor guide: of 31 ovaries judged necrotic by eye only 5 were necrotic on histology. ACOG advises preserving the ovary whatever its appearance, and follow-up scans show most recover. Biopsy of a swollen ovary causes bleeding and does not change the plan.', src: ['gi-necro21', 'gi-acog783', 'gi-byrne26'] },
  { id: 'acute-pelvis-6', topic: 'acute-pelvis', stem: 'A 33-year-old has pelvic pain, no fever, and a 7 cm complex right adnexal mass with thick walls and debris. WBC is 17,000/µL and the cervix is purulent. What is the initial management?', choices: ['Outpatient oral treatment, review in 72 hours', 'Admission, IV antibiotics, plan for drainage', 'Immediate hysterectomy', 'Repeat scan in 6 weeks for resolution', 'Laparoscopic removal of the ovary'], answer: 1, why: 'This is a tubo-ovarian abscess, an admission criterion on its own. Half of patients have no fever. At 7 cm antibiotics alone often fail (cutoffs of 5.5 to 6 cm in two series), so drainage is planned early. Removing organs is for rupture or failure, not for the first day.', src: ['gi-cdcpid', 'gi-toa16', 'gi-toa19'] },
  { id: 'acute-pelvis-7', topic: 'acute-pelvis', stem: 'A 24-year-old has sudden left pelvic pain during sex on cycle day 22. hCG is negative, BP 118/72, pulse 84. Ultrasound shows a collapsed left cyst and 3 cm of free fluid. Hemoglobin is 12.6 g/dL. What next?', choices: ['Laparoscopy to wash out the blood', 'Urgent CT angiography and arterial embolization', 'Pain relief and a repeat hemoglobin in hours', 'Transfuse one unit and observe', 'Discharge without further checks'], answer: 2, why: 'She is stable with a modest hemoperitoneum from a ruptured corpus luteum, and 79% of such women need no surgery. A second hemoglobin after 4 to 6 hours shows whether bleeding goes on. Sending her home at once misses the few who continue to bleed, and surgery is for instability, a falling count or a large collection.', src: ['gi-clc21'] },
];

const F3: Flashcard[] = [
  { id: 'fc-acute-pelvis-1', topic: 'acute-pelvis', front: 'Minimum criteria for treating PID', back: 'At-risk patient, pelvic pain, no other cause, plus ONE of cervical motion, uterine or adnexal tenderness.' },
  { id: 'fc-acute-pelvis-2', topic: 'acute-pelvis', front: 'Outpatient PID regimen', back: 'Ceftriaxone 500 mg IM once, doxycycline 100 mg twice daily and metronidazole 500 mg twice daily, both for 14 days.' },
  { id: 'fc-acute-pelvis-3', topic: 'acute-pelvis', front: 'Six reasons to admit for PID', back: 'Surgical emergency not excluded, abscess, pregnancy, severe illness or fever above 38.5 °C, cannot take oral drugs, no response.' },
  { id: 'fc-acute-pelvis-4', topic: 'acute-pelvis', front: 'Fitz-Hugh-Curtis syndrome', back: 'Liver capsule inflammation with PID: sharp right upper quadrant pain on breathing, liver enzymes usually normal.' },
  { id: 'fc-acute-pelvis-5', topic: 'acute-pelvis', front: 'Order of vessel failure in torsion', back: 'Lymphatics and veins first, arteries last. Swelling comes before ischemia.' },
  { id: 'fc-acute-pelvis-6', topic: 'acute-pelvis', front: 'Normal Doppler flow in suspected torsion', back: 'Does not exclude it. Absent flow is seen in only about half of proven cases.' },
  { id: 'fc-acute-pelvis-7', topic: 'acute-pelvis', front: 'Black ovary after detorsion', back: 'Leave it. Only 16% of ovaries that looked necrotic were necrotic on histology.' },
  { id: 'fc-acute-pelvis-8', topic: 'acute-pelvis', front: 'Abscess size that predicts antibiotic failure', back: 'About 5.5 to 6 cm or more: plan drainage early.' },
  { id: 'fc-acute-pelvis-9', topic: 'acute-pelvis', front: 'PEACH trial', back: '831 women with mild to moderate PID: outpatient and inpatient care gave the same pregnancy rate, 42.0% and 41.7%.' },
  { id: 'fc-acute-pelvis-10', topic: 'acute-pelvis', front: 'Whirlpool sign', back: 'Spiral of twisted vessels in the pedicle on ultrasound. Seen in 91% of torsions in an expert center.' },
];

const C3: CaseFile[] = [
  {
    id: 'case-acute-pelvis-1', topic: 'acute-pelvis', title: 'Pain at a sleepover', setting: 'Emergency department, 13-year-old, 2 am',
    steps: [
      { prompt: 'Sudden right lower pain woke her 6 hours ago. She has vomited four times. A similar pain last week lasted an hour. First test?', data: [{ label: 'Temperature', value: '37.2 °C (99.0 °F)' }, { label: 'Pulse', value: '112', flag: 'high' }, { label: 'BP', value: '112/70' }], choices: [
        { text: 'CT of the abdomen with contrast', feedback: 'Radiation, delay, and it is a poor test for torsion.' },
        { text: 'Urine hCG, asked about privately', correct: true, feedback: 'Every patient who could be pregnant, before imaging. See her alone for the history.' },
        { text: 'Stool culture', feedback: 'Vomiting without diarrhea and with one-sided pain is not gastroenteritis.' },
      ] },
      { prompt: 'hCG is negative. Which image?', choices: [
        { text: 'Transabdominal pelvic ultrasound with a full bladder', correct: true, feedback: 'Right for a girl who has not had sex. It can look at the appendix as well.' },
        { text: 'MRI in the morning', feedback: 'Accurate, but hours too late.' },
        { text: 'No imaging: admit for fluids and observation overnight', feedback: 'Time is what the ovary lacks.' },
      ] },
      { prompt: 'Read it.', data: [{ label: 'Right ovary', value: '62 mL, follicles at the rim', flag: 'high' }, { label: 'Left ovary', value: '7 mL' }, { label: 'Doppler right', value: 'arterial flow present, venous absent' }, { label: 'Appendix', value: 'not seen' }], choices: [
        { text: 'Torsion excluded by arterial flow', feedback: 'Veins shut first. Flow remained in about half of proven cases.' },
        { text: 'Polycystic ovary', feedback: 'One ovary nine times the size of the other, with acute pain, is not PCOS.' },
        { text: 'Torsion likely: call the surgeon', correct: true, feedback: 'Size difference, swollen stroma, peripheral follicles, venous loss, and intermittent pain last week.' },
      ] },
      { prompt: 'Laparoscopy: right ovary twisted 720 degrees, blue-black, no cyst. After untwisting it stays dark.', choices: [
        { text: 'Remove it', feedback: 'She would lose half her ovarian tissue for a color.' },
        { text: 'Leave it in', correct: true, feedback: 'In a 2026 review 94% of 250 ovaries in children were kept and 86% of those scanned later were viable.' },
        { text: 'Wedge biopsy to check viability', feedback: 'It bleeds and changes nothing.' },
      ] },
      { prompt: 'Her parents ask what comes next.', choices: [
        { text: 'Ultrasound within 3 months, return at once for the same pain', correct: true, feedback: 'More than half of torsions under 15 are in a normal ovary, and this kind recurs more. Discuss oophoropexy; the pooled benefit was not significant (OR 0.54, 0.17 to 1.72).' },
        { text: 'No follow-up is needed', feedback: 'Recurrence after detorsion alone was 17.3% in girls with a normal ovary.' },
        { text: 'Lifelong hormone treatment', feedback: 'Two ovaries are still there.' },
      ] },
    ],
    takeaway: 'Sudden pain, vomiting, one big ovary: operate. Doppler does not get a vote against it, and neither does the color of the ovary.',
    src: ['gi-acog783', 'gi-byrne26', 'gi-pexy26', 'gi-glowm'],
  },
  {
    id: 'case-acute-pelvis-2', topic: 'acute-pelvis', title: 'Three days later, no better', setting: 'Emergency department, 25-year-old',
    steps: [
      { prompt: 'Five days of bilateral pelvic pain and discharge. hCG negative. What makes you treat for PID?', data: [{ label: 'Temperature', value: '38.1 °C (100.6 °F)', flag: 'high' }, { label: 'Cervix', value: 'mucopurulent, tender on motion', flag: 'high' }, { label: 'Adnexa', value: 'tender on both sides', flag: 'high' }, { label: 'Vomiting', value: 'none' }], choices: [
        { text: 'A positive NAAT, when it returns', feedback: 'Treatment does not wait. Negative tests would not exclude PID either.' },
        { text: 'Fever above 38 °C together with the discharge', feedback: 'Fever supports the diagnosis but is not one of the minimum signs.' },
        { text: 'Pain plus tenderness, with no other cause', correct: true, feedback: 'She has two of the three signs; one would do.' },
      ] },
      { prompt: 'She keeps fluids down and lives close by. Where do you treat her?', choices: [
        { text: 'At home, with review within 72 hours', correct: true, feedback: 'None of the six admission criteria. PEACH found equal fertility either way.' },
        { text: 'In hospital on IV drugs, to protect fertility', feedback: 'PEACH: 42.0% against 41.7% became pregnant.' },
        { text: 'In hospital, because she is under 26', feedback: 'Age is not a criterion.' },
      ] },
      { prompt: 'Which prescription?', choices: [
        { text: 'Ceftriaxone 500 mg IM and azithromycin 1 g', feedback: 'That does not cover PID: no 14-day course, no anaerobes.' },
        { text: 'Doxycycline and metronidazole for 7 days', feedback: 'No gonorrhea cover, and half the duration.' },
        { text: 'Ceftriaxone 500 mg IM, doxycycline and metronidazole for 14 days', correct: true, feedback: 'All three, for every standard case.' },
      ] },
      { prompt: 'On day 3 she is worse. What now?', data: [{ label: 'Temperature', value: '38.9 °C (102.0 °F)', flag: 'high' }, { label: 'WBC', value: '18,400/µL', flag: 'high' }, { label: 'Ultrasound', value: 'left thick-walled 6.8 cm mass with debris', flag: 'high' }], choices: [
        { text: 'Change to oral moxifloxacin', feedback: 'She has failed oral treatment and has an abscess.' },
        { text: 'Admit: IV antibiotics and image-guided drainage', correct: true, feedback: 'Abscess and failed oral treatment are both admission criteria. Above 5.5 to 6 cm antibiotics alone often fail.' },
        { text: 'Continue the same drugs and repeat the scan in a week', feedback: 'A growing abscess can rupture.' },
      ] },
      { prompt: 'She recovers. NAAT showed gonorrhea and chlamydia. What finishes the job?', choices: [
        { text: 'Treat partners of the past 60 days, retest at 3 months', correct: true, feedback: 'A second episode nearly doubles infertility and quadruples chronic pain.' },
        { text: 'Hysterosalpingogram before discharge to check both tubes', feedback: 'Not in acute infection, and only if she has trouble conceiving.' },
        { text: 'Monthly doxycycline for a year', feedback: 'No evidence supports it.' },
      ] },
    ],
    takeaway: 'Treat on one sign, look again at 72 hours, scan the ones who are not better, and drain a large abscess.',
    src: ['gi-cdcpid', 'gi-peach02', 'gi-toa19', 'gi-trent11'],
  },
];


export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [T1, T2, T3],
  questions: [...Q1, ...Q2, ...Q3],
  flashcards: [...F1, ...F2, ...F3],
  cases: [...C1, ...C2, ...C3],
  notConfirmed: [
    'The ACOG October 2025 update on partner treatment for bacterial vaginosis would not open; its content is taken from a 2025 review and a California health department letter.',
    'The lifelong use of clobetasol follows the 2024 European guideline abstract and a 2015 cohort; no randomized trial has tested it against stopping.',
    'Reuse from sister apps, checked there against the CDC pages: neurosyphilis dose, lenacapavir approval and the 72-hour, 28-day rule for HIV exposure.',
    'CDC pages on STI treatment still carry the 2021 text; no CDC statement placing gepotidacin or zoliflodacin was found by December 2026.',
    'That vulvar contact dermatitis clears when the agent is removed, the herpes incubation of 2 to 12 days and the pH range of trichomonas are standard teaching that was not re-read in a primary text.',
    'The ACOG torsion opinion was read as an abstract; its advice is confirmed from two pediatric reviews of 2026 and the MSD Manual.',
    'The Westrom cohort was read as an abstract, which gives no figures by number of episodes.',
    'The repeat hemoglobin at 4 to 6 hours after cyst rupture and the choice to delay cystectomy in a swollen ovary are common practice, not a tested rule.',
    'Abscess size cutoffs come from two single-center retrospective series; many units use larger ones.',
    'The pain ranking, the ulcer ranking and the torsion curves in the tools use teaching weights, not validated prediction models.',
  ],
};
