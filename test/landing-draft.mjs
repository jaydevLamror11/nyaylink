import assert from 'node:assert/strict';
import { putLandingDraft, peekLandingDraft, clearLandingDraft } from '../src/lib/ai/landing-draft.ts';
import { landingTopic, LANDING_TOPICS } from '../src/lib/ai/landing-topics.ts';
clearLandingDraft();
assert.equal(putLandingDraft('   ', 'hi-IN'), false);
assert.equal(peekLandingDraft(), null);
assert.equal(putLandingDraft('  Fictional question  ', 'hi-IN', 100), true);
const draft = peekLandingDraft(101);
assert.equal(draft.text, 'Fictional question');
assert.equal(draft.language, 'hi-IN');
assert.equal(putLandingDraft('A newer draft', 'en-IN', 200), true);
clearLandingDraft(draft.id); // a late consumer must never discard a newer question
assert.equal(peekLandingDraft(201).text, 'A newer draft');
assert.equal(peekLandingDraft(600_200), null); // expiration does not persist or submit anything
putLandingDraft('a'.repeat(4500), 'en-IN', 100);
assert.equal(peekLandingDraft(101).text.length, 4000);
clearLandingDraft();
assert.equal(peekLandingDraft(), null);
assert.equal(landingTopic('invalid'), undefined);
assert.equal(new Set(LANDING_TOPICS.map(t=>t.id)).size, LANDING_TOPICS.length);
for (const topic of LANDING_TOPICS) assert.ok(topic.en && topic.hi);
console.log('Landing handoff: empty/length bounds, one-use cleanup, replacement races, TTL and bilingual topics passed.');
