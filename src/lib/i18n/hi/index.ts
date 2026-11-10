import { HOME } from './home';
import { APP } from './app';
import { MISC } from './misc';
import { NAMES } from './names';

/** English text → Hindi. English is the lookup key, so missing entries fall back to English. */
export const HI: Record<string, string> = { ...HOME, ...APP, ...MISC, ...NAMES };
