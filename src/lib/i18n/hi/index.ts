import { NAVIGATION_HI } from './navigation';
import { DESIGN_HI } from './design';
import { HOME } from './home';
import { APP } from './app';
import { MISC } from './misc';
import { NAMES } from './names';
import { LEGAL_HI } from './legal';
import { VAULT_HI } from './vault';
import { LEADS_HI } from './leads';
import { BOOKING_HI } from './booking';
import { ERRORS_HI } from './errors';

/** English text → Hindi. English is the lookup key, so missing entries fall back to English. */
export const HI: Record<string, string> = { ...HOME, ...APP, ...MISC, ...NAMES, ...LEGAL_HI, ...VAULT_HI, ...LEADS_HI, ...BOOKING_HI, ...ERRORS_HI, ...DESIGN_HI, ...NAVIGATION_HI };
