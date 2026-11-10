/** Sample advocates and their cities in Devanagari. Demo sign-ups keep whatever the advocate typed. */
export const NAMES: Record<string, string> = {
  'Ananya Sharma': 'अनन्या शर्मा',
  'Rajeshwar Rao': 'राजेश्वर राव',
  'Meenakshi Sundaram': 'मीनाक्षी सुंदरम',
  'Vikramjit Singh Bhasin': 'विक्रमजीत सिंह भसीन',
  'Farzana Begum': 'फ़रज़ाना बेगम',
  'New Delhi': 'नई दिल्ली',
  Hyderabad: 'हैदराबाद',
  Chennai: 'चेन्नई',
  Chandigarh: 'चंडीगढ़',
  Kolkata: 'कोलकाता',
};

/** A search typed in Devanagari (e.g. "चेन्नई") is matched against the English names the directory stores. */
export function englishFromHindi(query: string): string {
  const q = query.trim();
  if (!q || !/[\u0900-\u097F]/.test(q)) return query;
  const hit = Object.entries(NAMES).find(([, hi]) => hi.includes(q));
  return hit ? hit[0] : query;
}
