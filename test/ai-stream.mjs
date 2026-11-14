import assert from 'node:assert/strict';
import { readSSE } from '../src/lib/api/sse.ts';
import { IntakeSchema } from '../src/lib/ai/prompts.ts';

const input = 'event: token\r\ndata: {"text":"नमस्ते தமிழில்"}\r\n\r\nevent: done\ndata: {"saved":false}\n\n';
const bytes = new TextEncoder().encode(input);
for (let split = 1; split < bytes.length; split++) {
  const output = [];
  const stream = new ReadableStream({ start(controller) {
    controller.enqueue(bytes.slice(0, split)); controller.enqueue(bytes.slice(split)); controller.close();
  } });
  await readSSE(stream, (event, data) => output.push({ event, data }));
  assert.deepEqual(output, [{ event: 'token', data: { text: 'नमस्ते தமிழில்' } }, { event: 'done', data: { saved: false } }]);
}
const truncated = new ReadableStream({ start(controller) { controller.enqueue(bytes.slice(0, -2)); controller.close(); } });
await assert.rejects(readSSE(truncated, () => {}), /Incomplete/);
const invalid = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode('data: invalid\n\n')); controller.close(); } });
await assert.rejects(readSSE(invalid, () => {}), SyntaxError);
let cancelled = false;
const hanging = new ReadableStream({ cancel() { cancelled = true; } });
const abort = new AbortController();
const reading = readSSE(hanging, () => {}, abort.signal);
abort.abort();
await reading;
assert.equal(cancelled, true);
assert.equal(IntakeSchema.safeParse({ category: 'bogus' }).success, false);
console.log('AI client checks passed: every split boundary, Indic UTF-8, CRLF, truncation, malformed JSON, cancellation, and intake validation.');
