/**
 * PII Redaction for Indian Legal Intake
 *
 * Replaces Indian phone numbers, emails, Aadhaar numbers, PAN cards,
 * vehicle registration numbers, PIN codes and addresses with privacy placeholders
 * before dispatching text to providers where trainsOnData === true.
 */

// 1. Email addresses
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

// 2. Indian Phone Numbers (e.g. +91 98765 43210, 9876543210, +91-88888-99999)
const PHONE_REGEX = /(?:\+?91[\s\-]?)?(?:\b[6789]\d{9}\b|\b[6789]\d{4}[\s\-]\d{5}\b|\b[6789]\d{2}[\s\-]\d{3}[\s\-]\d{4}\b)/g;

// 3. Aadhaar-like 12-digit identification numbers (e.g. 2345 6789 0123 or 234567890123)
const AADHAAR_REGEX = /\b[2-9]\d{3}[\s\-]?\d{4}[\s\-]?\d{4}\b/g;

// 4. Indian PAN card numbers: 5 alphabets + 4 digits + 1 alphabet (e.g. ABCDE1234F)
const PAN_REGEX = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/gi;

// 5. Indian Vehicle Registration plates (e.g. MH 12 AB 1234, DL-01-C-9876, KA05MB9999)
const VEHICLE_REGEX = /\b[A-Z]{2}[-\s]?[0-9]{1,2}[-\s]?(?:[A-Z]{1,3}[-\s]?)?[0-9]{4}\b/gi;

// 6. Indian PIN codes (6-digit numbers often prefixed with PIN / Pin code / Pin)
const PINCODE_PREFIX_REGEX = /\b(?:pin(?:\s*code)?|postal\s*code)[\s:]*([1-9][0-9]{5})\b/gi;

// 7. Common address lines (e.g. Flat No 402, Sector 14, MG Road, etc.)
const ADDRESS_PATTERN = /\b(?:flat|h\.?\s*no|house\s*no|plot\s*no|bldg|building|apartment|apt|sector|phase|block|ward|gali|mohalla|colony|nagar|marg|road|street|tehsil|dist(?:rict)?)\s+[A-Za-z0-9\-,\s/]{4,35}(?=,|\.|\n|$)/gi;

export function redactSensitiveData(text: string): string {
  if (!text || typeof text !== 'string') return text;

  let redacted = text;

  // Redact Emails
  redacted = redacted.replace(EMAIL_REGEX, '[EMAIL]');

  // Redact PAN (before vehicle to prevent overlapping alphanumeric confusion)
  redacted = redacted.replace(PAN_REGEX, '[PAN]');

  // Redact Aadhaar
  redacted = redacted.replace(AADHAAR_REGEX, '[AADHAAR]');

  // Redact Phone numbers
  redacted = redacted.replace(PHONE_REGEX, '[PHONE]');

  // Redact Vehicle plates
  redacted = redacted.replace(VEHICLE_REGEX, '[VEHICLE]');

  // Redact Pin codes
  redacted = redacted.replace(PINCODE_PREFIX_REGEX, 'PIN [PINCODE]');

  // Redact Addresses
  redacted = redacted.replace(ADDRESS_PATTERN, '[ADDRESS]');

  return redacted;
}

export function redactMessages<T extends { role: string; content: string }>(messages: T[]): T[] {
  return messages.map((m) => ({
    ...m,
    content: redactSensitiveData(m.content),
  }));
}
