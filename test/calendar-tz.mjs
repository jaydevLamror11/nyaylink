/**
 * The calendar must place every booking and event by its Asia/Kolkata date and time, whatever timezone the browser
 * is in. This compiles the calendar date helpers and runs the same checks in several browser timezones
 * (UTC, America/New_York, Pacific/Auckland, Asia/Kolkata), then requires identical, correct answers from all of them.
 *
 *   npm run test:tz
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const TIMEZONES = ['UTC', 'America/New_York', 'Pacific/Auckland', 'Asia/Kolkata'];

if (process.argv[2] === '--run') {
  const dir = process.argv[3];
  const { createRequire } = await import('node:module');
  const require = createRequire(import.meta.url);
  const d = require(join(dir, 'dates.cjs'));
  const b = require(join(dir, 'bookings.cjs'));
  const ev = (start, extra = {}) => ({ id: 'x', type: 'consultation', title: 't', start, durationMin: 30, allDay: false, status: 'scheduled', createdAt: start, ...extra });

  const evening = d.eventStart(ev('2026-03-10T20:30:00+05:30')); // 15:00 UTC: still the 10th in New York, already the 11th in Auckland
  const justAfterMidnight = d.eventStart(ev('2026-03-11T00:30:00+05:30')); // 19:00 UTC on the 10th
  const sundayNight = d.eventStart(ev('2026-03-15T23:30:00+05:30'));
  const mondayEarly = d.eventStart(ev('2026-03-16T00:15:00+05:30'));
  const allDay = d.eventStart(ev(d.fromInputs('2026-03-12', '', true).toISOString(), { allDay: true, durationMin: 0 }));
  const grid = d.monthGrid(d.parseDayKey('2026-03-01')); // spans the US daylight-saving change on 8 March
  const consecutive = grid.every((g, i) => i === 0 || d.dayKey(g) === d.dayKey(d.addDays(grid[i - 1], 1)));
  const booking = b.bookingToItem({ id: 'b1', status: 'confirmed', slotStart: '2026-03-10T20:30:00+05:30', slotEnd: '2026-03-10T21:00:00+05:30', mode: 'video' }, Date.parse('2026-03-10T16:00:00Z'));

  console.log(JSON.stringify({
    eveningDay: d.dayKey(evening), eveningTime: d.toTimeInput(evening), eveningText: d.formatTime(evening, 'en'),
    afterMidnightDay: d.dayKey(justAfterMidnight), afterMidnightTime: d.toTimeInput(justAfterMidnight),
    typedInstant: d.fromInputs('2026-03-10', '20:30', false).toISOString(),
    allDayInstant: d.fromInputs('2026-03-12', '', true).toISOString(), allDayDay: d.dayKey(allDay),
    sundayWeek: b.mondayKey(sundayNight), mondayWeek: b.mondayKey(mondayEarly),
    gridFirst: d.dayKey(grid[0]), gridLength: grid.length, consecutive,
    longDay: d.formatLongDay(evening, 'en'), longDayHi: d.formatLongDay(evening, 'hi'), month: d.formatMonth(evening, 'en'),
    weekdays: d.weekdaysShort('en').join(','),
    wallOfInstant: d.dayKey(d.toWall(new Date('2026-03-10T19:00:00Z'))),
    bookingStartDay: d.dayKey(d.eventStart(booking)), bookingPast: booking.booking.past,
  }));
  process.exit(0);
}

// Parent: compile the helpers once, then run the checks under each timezone.
const dir = mkdtempSync(join(tmpdir(), 'nl-tz-'));
for (const name of ['dates', 'bookings']) {
  const src = readFileSync(join(root, 'src/lib/calendar', `${name}.ts`), 'utf8');
  const out = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  writeFileSync(join(dir, `${name}.cjs`), out.replace(/require\("\.\/dates"\)/g, 'require("./dates.cjs")'));
}

const results = TIMEZONES.map((tz) => ({
  tz,
  out: JSON.parse(execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--run', dir], { env: { ...process.env, TZ: tz }, encoding: 'utf8' })),
}));

const expected = {
  eveningDay: '2026-03-10', eveningTime: '20:30', eveningText: '8:30 pm',
  afterMidnightDay: '2026-03-11', afterMidnightTime: '00:30',
  typedInstant: '2026-03-10T15:00:00.000Z', allDayInstant: '2026-03-11T18:30:00.000Z', allDayDay: '2026-03-12',
  sundayWeek: '2026-03-09', mondayWeek: '2026-03-16',
  gridFirst: '2026-02-23', gridLength: 42, consecutive: true,
  weekdays: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun', wallOfInstant: '2026-03-11',
  bookingStartDay: '2026-03-10', bookingPast: true,
};
let failed = 0;
for (const { tz, out } of results) {
  try {
    assert.deepEqual(Object.fromEntries(Object.keys(expected).map((k) => [k, out[k]])), expected);
    assert.deepEqual(out, results[0].out, 'differs from the first timezone');
    console.log(`PASS  ${tz}`);
  } catch (err) {
    failed++;
    console.log(`FAIL  ${tz}\n${err.message}`);
  }
}
process.exit(failed ? 1 : 0);
