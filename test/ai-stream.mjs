import assert from 'node:assert/strict';
import { readSSE } from '../src/lib/api/sse.ts';
import { IntakeSchema } from '../src/lib/ai/prompts.ts';
import { replyBlocks, replySpans } from '../src/components/ask/assistant-reply-format.ts';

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

const reply = `First, put the details in order.

What this means:
Keep your **original** receipts.

## What to keep ready
- Agreement
- Payment records

**Possible next steps:**
2. Ask for a written reply.
3. Keep a copy.

This is general information.`;
const blocks = replyBlocks(reply, false);
assert.deepEqual(blocks.map(({ kind }) => kind), [
  'paragraph', 'heading', 'paragraph', 'heading', 'unordered', 'heading', 'ordered', 'paragraph',
]);
assert.deepEqual(blocks[6].items.map(({ number, text }) => [number, text]), [[2, 'Ask for a written reply.'], [3, 'Keep a copy.']]);
assert.deepEqual(replySpans(blocks[2].text, false).filter(({ bold }) => bold).map(({ text }) => text), ['original']);
assert.deepEqual(replyBlocks('Keep a copy.', false), [{ kind: 'paragraph', text: 'Keep a copy.' }]);
assert.deepEqual(replyBlocks('## क्या तैयार रखें\n- कागज़\n##', true).map(({ kind }) => kind), ['heading', 'unordered']);
assert.deepEqual(replySpans('रसीद की **ता', true).filter(({ bold }) => bold).map(({ text }) => text), ['ता']);
assert.deepEqual(replySpans('रसीद की **तारीख** लिखें।', false).filter(({ bold }) => bold).map(({ text }) => text), ['तारीख']);
assert.deepEqual(replyBlocks('Amount < 500. <em>Keep it.</em> <di', true), [
  { kind: 'paragraph', text: 'Amount < 500. Keep it.' },
]);
console.log('Assistant reply checks passed: paragraphs, headings, lists, emphasis, partial Indic Markdown, and plain-text rendering of HTML content.');
