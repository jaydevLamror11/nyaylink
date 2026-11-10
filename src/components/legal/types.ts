export type LegalBlock = { p: string } | { ul: string[] } | { grievance: true };

export interface LegalSection {
  id: string;
  title: string;
  blocks: LegalBlock[];
}
