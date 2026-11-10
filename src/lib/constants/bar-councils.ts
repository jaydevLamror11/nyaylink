export interface BarCouncil {
  code: string;
  name: string;
}

/** State Bar Councils constituted under the Advocates Act, 1961. */
export const BAR_COUNCILS: BarCouncil[] = [
  { code: 'AP', name: 'Bar Council of Andhra Pradesh' },
  { code: 'AS', name: 'Bar Council of Assam, Nagaland, Meghalaya, Manipur, Tripura, Mizoram & Arunachal Pradesh' },
  { code: 'BR', name: 'Bar Council of Bihar' },
  { code: 'CG', name: 'Bar Council of Chhattisgarh' },
  { code: 'DL', name: 'Bar Council of Delhi' },
  { code: 'GJ', name: 'Bar Council of Gujarat' },
  { code: 'HP', name: 'Bar Council of Himachal Pradesh' },
  { code: 'JK', name: 'Bar Council of Jammu & Kashmir and Ladakh' },
  { code: 'JH', name: 'Bar Council of Jharkhand' },
  { code: 'KA', name: 'Karnataka State Bar Council' },
  { code: 'KL', name: 'Bar Council of Kerala' },
  { code: 'MP', name: 'State Bar Council of Madhya Pradesh' },
  { code: 'MH', name: 'Bar Council of Maharashtra & Goa' },
  { code: 'OR', name: 'Odisha State Bar Council' },
  { code: 'PH', name: 'Bar Council of Punjab & Haryana' },
  { code: 'RJ', name: 'Bar Council of Rajasthan' },
  { code: 'TN', name: 'Bar Council of Tamil Nadu & Puducherry' },
  { code: 'TS', name: 'Bar Council of Telangana' },
  { code: 'UP', name: 'Bar Council of Uttar Pradesh' },
  { code: 'UK', name: 'Bar Council of Uttarakhand' },
  { code: 'WB', name: 'Bar Council of West Bengal' },
];

export function barCouncilName(code: string): string {
  return BAR_COUNCILS.find((b) => b.code === code)?.name ?? code;
}
