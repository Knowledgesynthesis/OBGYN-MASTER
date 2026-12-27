// Cross-links to the sister sites, shown on the topic they belong to and on the Sources page.

export interface NoteLink { label: string; url: string }
export interface Note { id: string; name: string; icon: string; hue: number; text: string; links: NoteLink[]; more?: NoteLink[] }

/** Pages carrying guideline links and the author's own text. None in this app. */
export const NOTES: Note[] = [];

/** Where a subject this site leaves out is covered. */
export const ELSEWHERE: Record<string, { text: string; links: NoteLink[] }> = {
  'preg-loss': { text: 'Rh and other red cell antibodies, immune globulin arithmetic and hemolytic disease are taught in full on the transfusion site.', links: [{ label: 'See Transfusion Master', url: 'https://transfusion-master.vercel.app/learn/hdfn' }] },
  pph: { text: 'The full massive transfusion simulator and viscoelastic tracings are on the transfusion site.', links: [{ label: 'See Transfusion Master', url: 'https://transfusion-master.vercel.app/learn/mtp' }] },
  'vte-heart': { text: 'Anticoagulant pharmacology and thrombophilia testing are taught in full elsewhere.', links: [{ label: 'See Coagulation Master', url: 'https://coagulation-master.vercel.app' }, { label: 'and Cardio Master', url: 'https://cardio-master.vercel.app' }] },
  'sti-gyn': { text: 'Culture, stains, molecular tests and resistance in the laboratory are taught elsewhere.', links: [{ label: 'See MicroPath Master', url: 'https://micropath-master.vercel.app' }] },
  'well-woman': { text: 'Screening and vaccines outside gynecology are taught elsewhere.', links: [{ label: 'See Prevention Pro', url: 'https://prevention-pro-mocha.vercel.app' }] },
};
