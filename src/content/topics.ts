import type { Pillar, Topic } from './types';
import { DOMAINS } from './all';

export const PILLARS: Record<Pillar, { name: string; blurb: string; hue: number }> = {
  prenatal: { name: 'Prenatal care', blurb: 'How pregnancy changes the body, dating, the visit schedule, genetic screening, and drugs and exposures', hue: 330 },
  early: { name: 'Early pregnancy', blurb: 'hCG and pregnancy of unknown location, ectopic pregnancy, pregnancy loss, abortion care and molar pregnancy', hue: 355 },
  maternal: { name: 'Maternal disease', blurb: 'Hypertension and preeclampsia, diabetes, cholestasis, clots and hearts, thyroid, seizures, blood and infections', hue: 15 },
  fetal: { name: 'The fetus', blurb: 'Growth and Doppler, nonstress test and biophysical profile, heart rate tracings, twins', hue: 205 },
  late: { name: 'Preterm birth and hemorrhage', blurb: 'Preterm labor, ruptured membranes, steroids and timing, previa and accreta, abruption, postpartum hemorrhage', hue: 275 },
  labor: { name: 'Labor and birth', blurb: 'The mechanism, the curve, induction, operative and cesarean birth, and the emergencies at delivery', hue: 185 },
  postpartum: { name: 'After birth', blurb: 'The puerperium and breastfeeding, mood disorders, and the postpartum patient who is ill', hue: 150 },
  contraception: { name: 'Contraception', blurb: 'Choosing, starting, missing and changing a method, long-acting methods, emergency contraception and sterilization', hue: 125 },
  gyn: { name: 'Bleeding, pain and infection', blurb: 'The menstrual cycle, abnormal bleeding, fibroids, endometriosis, vaginitis, STIs, PID and torsion', hue: 0 },
  hormones: { name: 'Hormones and fertility', blurb: 'Polycystic ovary syndrome, amenorrhea, infertility and menopause', hue: 40 },
  young: { name: 'Children and adolescents', blurb: 'Puberty, uterine and vaginal anomalies, and gynecology from the newborn to the teenager', hue: 255 },
  cancer: { name: 'Screening and cancer', blurb: 'Cervix, uterus, ovary and breast: who to screen, what the result means, how it is staged and treated', hue: 300 },
  surgery: { name: 'Pelvic floor, surgery and well care', blurb: 'Prolapse and incontinence, the operations and their complications, and the well-woman visit', hue: 225 },
};

export const PILLAR_ORDER: Pillar[] = ['prenatal', 'early', 'maternal', 'fetal', 'late', 'labor', 'postpartum', 'contraception', 'gyn', 'hormones', 'young', 'cancer', 'surgery'];

/** Topics in teaching order: grouped by pillar, domain order within a pillar. */
export const TOPICS: Topic[] = PILLAR_ORDER.flatMap((p) => DOMAINS.flatMap((d) => d.topics).filter((t) => t.pillar === p));
export const TOPIC: Record<string, Topic> = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
