import type { Lawyer } from './types';

/** Illustrative sample profiles for the mock API only (never real advocates). The real backend seeds its own in development. */
export const SEED_LAWYERS: Lawyer[] = [
  {
    id: 'sample_1', name: 'Ananya Sharma', city: 'New Delhi', barCouncil: 'DL',
    enrollmentNumber: 'D/1482/2010', enrollmentYear: 2010,
    practiceAreas: ['property', 'tenancy', 'business'], languages: ['hi-IN', 'en-IN', 'pa-IN'],
    feeInr: 2500, modes: ['video', 'in_person'], verificationStatus: 'verified', createdAt: '2024-01-04T00:00:00Z',
  },
  {
    id: 'sample_2', name: 'Rajeshwar Rao', city: 'Hyderabad', barCouncil: 'TS',
    enrollmentNumber: 'TS/891/2006', enrollmentYear: 2006,
    practiceAreas: ['business', 'consumer'], languages: ['te-IN', 'hi-IN', 'en-IN'],
    feeInr: 1800, modes: ['phone', 'in_person'], verificationStatus: 'verified', createdAt: '2024-01-04T00:00:00Z',
  },
  {
    id: 'sample_3', name: 'Meenakshi Sundaram', city: 'Chennai', barCouncil: 'TN',
    enrollmentNumber: 'MS/2041/2013', enrollmentYear: 2013,
    practiceAreas: ['family', 'labour', 'consumer'], languages: ['ta-IN', 'en-IN', 'hi-IN'],
    feeInr: 1500, modes: ['video', 'in_person'], verificationStatus: 'verified', createdAt: '2024-01-04T00:00:00Z',
  },
  {
    id: 'sample_4', name: 'Vikramjit Singh Bhasin', city: 'Chandigarh', barCouncil: 'PH',
    enrollmentNumber: 'PH/1129/2008', enrollmentYear: 2008,
    practiceAreas: ['criminal', 'cyber'], languages: ['pa-IN', 'hi-IN', 'en-IN', 'ur-IN'],
    feeInr: 3000, modes: ['video', 'in_person'], verificationStatus: 'verified', createdAt: '2024-01-04T00:00:00Z',
  },
  {
    id: 'sample_5', name: 'Farzana Begum', city: 'Kolkata', barCouncil: 'WB',
    enrollmentNumber: 'WB/655/2016', enrollmentYear: 2016,
    practiceAreas: ['family', 'documents', 'tenancy'], languages: ['bn-IN', 'ur-IN', 'en-IN'],
    feeInr: 900, modes: ['phone', 'video'], verificationStatus: 'verified', createdAt: '2024-01-04T00:00:00Z',
  },
  {
    id: 'sample_6', name: 'Kavya Belavadi', city: 'Bengaluru', barCouncil: 'KA',
    enrollmentNumber: 'KA/MOCK-006/2017', enrollmentYear: 2017,
    practiceAreas: ['criminal', 'labour', 'cyber', 'other'], languages: ['kn-IN', 'en-IN', 'hi-IN'],
    feeInr: 1200, modes: ['video', 'phone'], verificationStatus: 'verified', createdAt: '2024-01-04T00:00:00Z',
  },
  {
    id: 'sample_7', name: 'Devika Vellora', city: 'Kochi', barCouncil: 'KL',
    enrollmentNumber: 'KL/MOCK-007/2012', enrollmentYear: 2012,
    practiceAreas: ['property', 'documents', 'other'], languages: ['ml-IN', 'en-IN', 'ta-IN'],
    feeInr: 2200, modes: ['in_person'], verificationStatus: 'verified', createdAt: '2024-01-04T00:00:00Z',
  },
];
