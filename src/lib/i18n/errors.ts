import { ApiError } from '@/lib/api/types';
import { HI } from './hi';
import { N, translate, type Locale } from './translate';

/**
 * What a visitor reads for the common server error codes. English is the key into the Hindi table. An unknown code
 * falls back to the server's own message (Hindi when we happen to have it), and anything else to `fallback`.
 * `validation_error` is deliberately absent: the server message names the fields to fix.
 */
const MESSAGES: Record<string, string> = {
  unauthenticated: N('Please sign in to continue.'),
  forbidden: N("This account can't do that."),
  not_found: N('We could not find that.'),
  rate_limited: N('Too many attempts. Please wait a little and try again.'),
  network_error: N('Could not reach NyayLink. Check your connection and try again.'),
  timeout: N('The server is taking too long to respond. It may be waking up. Please try again in a moment.'),
  not_configured: N('NyayLink cannot reach its server: the API address is not configured for this site.'),
  request_failed: N('Something went wrong. Please try again.'),
  internal_error: N('Something went wrong. Please try again.'),
  conflict: N('Please try again.'),
  invalid_credentials: N('Invalid email or password.'),
  invalid_token: N('This reset link is invalid or has expired. Please request a new one.'),
  email_taken: N('An advocate account already exists for this email. Please sign in.'),
  phone_taken: N('This number belongs to an advocate account. Please sign in as an advocate.'),
  phone_unverified: N('Please verify your mobile number first.'),
  otp_invalid: N('That code is not correct. Please check and try again.'),
  otp_not_requested: N('Please request a new code.'),
  otp_attempts_exceeded: N('Too many incorrect attempts. Please request a new code.'),
  sms_unavailable: N('SMS sign-in is not available yet.'),
  email_unavailable: N("Password reset by email isn't available yet. Sign in with Google or contact support."),
  account_not_found: N('No account found. Please sign up first.'),
  advocate_not_found: N('No advocate account found for this number.'),
  advocate_signup_required: N('No advocate account found for this Google account. Advocates must first sign up with their enrollment details.'),
  invalid_google_token: N('Google sign-in could not be verified. If this email is already linked to another account, please sign in with that account first.'),
  onboarding_expired: N('Your Google sign-up session has expired. Please continue with Google again.'),
  google_unavailable: N('Could not reach Google. Please try again.'),
  google_not_configured: N('Google sign-in is not available yet.'),
  not_verified: N('Your enrollment must be verified before you can accept bookings.'),
  slot_taken: N('That slot is no longer available. Please choose another.'),
  slot_unavailable: N('That is not a bookable time for this advocate.'),
  slot_not_passed: N('This consultation has not taken place yet.'),
  date_out_of_range: N('Choose a date from today up to 30 days ahead.'),
  mode_not_offered: N('This advocate does not offer that consultation mode.'),
  invalid_state: N('Only confirmed bookings can be completed.'),
  lead_not_found: N('We could not find that request.'),
  document_not_found: N('Document not found.'),
  event_not_found: N('This event no longer exists.'),
  file_type: N('Only PDF, JPG, PNG and DOCX files can be added.'),
  file_too_large: N('Files can be up to 10 MB.'),
  vault_full: N('Your vault is full. Delete something to add more.'),
  size_mismatch: N('The uploaded file does not match its declared size.'),
  upload_missing: N('The file was not received. Please add it again.'),
  storage_unavailable: N('File storage is temporarily unavailable. Please try again.'),
  ai_unavailable: N('AI guidance is temporarily unavailable. Please try again or find an advocate.'),
  conversation_busy: N('Please wait for the current reply.'),
  invalid_audio: N('Please record again or type your question.'),
  audio_too_large: N('Record at most 60 seconds.'),
};

export const hasErrorMessage = (code: string) => code in MESSAGES;

/** The message for an error, in the visitor's language. `fallback` (already translated) is used for errors that are not ApiErrors. */
export function errorMessage(locale: Locale, err: unknown, fallback: string): string {
  if (!(err instanceof ApiError)) return fallback;
  const known = MESSAGES[err.code];
  if (known) return translate(locale, known);
  return locale === 'hi' && HI[err.message] ? HI[err.message] : err.message;
}
