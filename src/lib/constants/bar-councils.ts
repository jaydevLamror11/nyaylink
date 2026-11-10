import { N } from '@/lib/i18n/translate';

export interface BarCouncil {
  code: string;
  name: string;
}

/** State Bar Councils constituted under the Advocates Act, 1961. */
export const BAR_COUNCILS: BarCouncil[] = [
  { code: 'AP', name: N('Bar Council of Andhra Pradesh') },
  { code: 'AS', name: N('Bar Council of Assam, Nagaland, Meghalaya, Manipur, Tripura, Mizoram & Arunachal Pradesh') },
  { code: 'BR', name: N('Bar Council of Bihar') },
  { code: 'CG', name: N('Bar Council of Chhattisgarh') },
  { code: 'DL', name: N('Bar Council of Delhi') },
  { code: 'GJ', name: N('Bar Council of Gujarat') },
  { code: 'HP', name: N('Bar Council of Himachal Pradesh') },
  { code: 'JK', name: N('Bar Council of Jammu & Kashmir and Ladakh') },
  { code: 'JH', name: N('Bar Council of Jharkhand') },
  { code: 'KA', name: N('Karnataka State Bar Council') },
  { code: 'KL', name: N('Bar Council of Kerala') },
  { code: 'MP', name: N('State Bar Council of Madhya Pradesh') },
  { code: 'MH', name: N('Bar Council of Maharashtra & Goa') },
  { code: 'OR', name: N('Odisha State Bar Council') },
  { code: 'PH', name: N('Bar Council of Punjab & Haryana') },
  { code: 'RJ', name: N('Bar Council of Rajasthan') },
  { code: 'TN', name: N('Bar Council of Tamil Nadu & Puducherry') },
  { code: 'TS', name: N('Bar Council of Telangana') },
  { code: 'UP', name: N('Bar Council of Uttar Pradesh') },
  { code: 'UK', name: N('Bar Council of Uttarakhand') },
  { code: 'WB', name: N('Bar Council of West Bengal') },
];

export function barCouncilName(code: string): string {
  return BAR_COUNCILS.find((b) => b.code === code)?.name ?? code;
}
