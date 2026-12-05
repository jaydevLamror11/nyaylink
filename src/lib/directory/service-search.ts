import type { PracticeAreaId } from '@/lib/constants/practice-areas';

export const ASK_DRAFT_STORAGE_KEY = 'nyaylink:ask:draft';

export interface ServiceIssue {
  id: string;
  label: string;
  categoryId: PracticeAreaId;
  aliases: string[];
}

export const SERVICE_ISSUES: ServiceIssue[] = [
  {
    id: 'rent-deposit',
    label: 'Rent deposit',
    categoryId: 'tenancy',
    aliases: [
      'rent deposit',
      'security deposit',
      'rent',
      'rental',
      'tenant',
      'landlord',
      'eviction',
      'lease',
      'tenancy',
      'किराये की जमा राशि',
      'किराया जमा',
      'किराया',
      'किरायेदार',
      'मकान मालिक',
      'जमा राशि',
    ],
  },
  {
    id: 'unpaid-salary',
    label: 'Unpaid salary',
    categoryId: 'labour',
    aliases: [
      'unpaid salary',
      'salary',
      'wages',
      'provident fund',
      'pf',
      'termination',
      'firing',
      'employment',
      'workplace',
      'labour',
      'labor',
      'बकाया वेतन',
      'वेतन',
      'तनख्वाह',
      'सैलरी',
      'नौकरी',
      'मज़दूरी',
    ],
  },
  {
    id: 'divorce-custody',
    label: 'Divorce or child custody',
    categoryId: 'family',
    aliases: [
      'divorce or child custody',
      'divorce',
      'child custody',
      'custody',
      'alimony',
      'maintenance',
      'marriage',
      'domestic violence',
      'family',
      'तलाक',
      'बच्चे की कस्टडी',
      'कस्टडी',
      'गुजारा भत्ता',
      'विवाह',
      'शादी',
      'पारिवारिक',
    ],
  },
  {
    id: 'online-fraud',
    label: 'Online fraud',
    categoryId: 'cyber',
    aliases: [
      'online fraud',
      'cyber fraud',
      'upi fraud',
      'phishing',
      'scam',
      'hacked',
      'cyber',
      'ऑनलाइन धोखाधड़ी',
      'साइबर धोखाधड़ी',
      'ऑनलाइन फ्रॉड',
      'यूपीआई धोखाधड़ी',
      'धोखाधड़ी',
    ],
  },
  {
    id: 'consumer-refund',
    label: 'Consumer refund dispute',
    categoryId: 'consumer',
    aliases: [
      'consumer refund dispute',
      'consumer refund',
      'refund',
      'defective product',
      'consumer complaint',
      'consumer',
      'रिफंड',
      'उपभोक्ता शिकायत',
      'उपभोक्ता',
      'खराब सामान',
      'वापसी',
    ],
  },
  {
    id: 'property-land',
    label: 'Property or land dispute',
    categoryId: 'property',
    aliases: [
      'property dispute',
      'land dispute',
      'property',
      'land',
      'mutation',
      'registry',
      'encroachment',
      'संपत्ति विवाद',
      'ज़मीन विवाद',
      'ज़मीन',
      'संपत्ति',
      'प्रॉपर्टी',
      'रजिस्ट्री',
    ],
  },
  {
    id: 'police-fir',
    label: 'Police complaint or FIR',
    categoryId: 'criminal',
    aliases: [
      'police complaint',
      'fir',
      'bail',
      'arrest',
      'criminal',
      'एफआईआर',
      'पुलिस शिकायत',
      'पुलिस',
      'ज़मानत',
    ],
  },
  {
    id: 'cheque-business',
    label: 'Cheque bounce or contract',
    categoryId: 'business',
    aliases: [
      'cheque bounce',
      'contract',
      'invoice',
      'business',
      'चेक बाउंस',
      'अनुबंध',
    ],
  },
  {
    id: 'documents-affidavit',
    label: 'Affidavit or document check',
    categoryId: 'documents',
    aliases: [
      'affidavit',
      'notary',
      'will',
      'power of attorney',
      'हलफ़नामा',
      'दस्तावेज़',
    ],
  },
];

export type ServiceSearchMatch =
  | { kind: 'empty' }
  | { kind: 'match'; query: string; issue: ServiceIssue }
  | { kind: 'ambiguous'; query: string };

function normalizeQuery(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function aliasMatchesQuery(normalizedQuery: string, alias: string): boolean {
  const normAlias = normalizeQuery(alias);
  if (normalizedQuery === normAlias) return true;
  if (normAlias.length >= 3 && normalizedQuery.includes(normAlias)) return true;
  if (normalizedQuery.length >= 4 && normAlias.includes(normalizedQuery)) return true;
  return false;
}

export function matchServiceIssue(rawQuery: string): ServiceSearchMatch {
  const query = rawQuery.trim();
  if (!query) return { kind: 'empty' };

  const normalized = normalizeQuery(query);

  // 1. Exact alias match wins immediately if unique
  const exactHits = SERVICE_ISSUES.filter((issue) =>
    issue.aliases.some((alias) => normalizeQuery(alias) === normalized),
  );
  if (exactHits.length === 1) {
    return { kind: 'match', query, issue: exactHits[0] };
  }
  if (exactHits.length > 1) {
    return { kind: 'ambiguous', query };
  }

  // 2. Substring/phrase match across aliases
  const hits = SERVICE_ISSUES.filter((issue) =>
    issue.aliases.some((alias) => aliasMatchesQuery(normalized, alias)),
  );
  const distinctCategories = new Set(hits.map((h) => h.categoryId));
  if (distinctCategories.size === 1 && hits.length >= 1) {
    return { kind: 'match', query, issue: hits[0] };
  }

  return { kind: 'ambiguous', query };
}
