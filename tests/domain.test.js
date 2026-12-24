import test from 'node:test';
import assert from 'node:assert/strict';
import { validateReading, validateDate, reportRange, SLOTS, todayUTC } from '../server/domain.js';
const today = '2026-12-24';
const reading = { date: today, slot: SLOTS[0], value: 100 };

test('accepts both inclusive glucose bounds and all four slots', () => {
  for (const value of [40, 600]) for (const slot of SLOTS)
    assert.equal(validateReading({ ...reading, slot, value }, today).value, value);
});
test('rejects missing, fractional, coercible and out-of-range values', () => {
  for (const value of [undefined, null, '', '100', true, 39, 601, 40.5, NaN, Infinity])
    assert.throws(() => validateReading({ ...reading, value }, today));
});
test('rejects future, impossible, malformed and ancient dates', () => {
  for (const date of ['2026-12-25', '2026-02-29', '2026-02-30', '2026-13-01', '12/24/2026', '', null, '1899-12-31'])
    assert.throws(() => validateDate(date, today));
  assert.equal(validateDate('2024-02-29', today), '2024-02-29');
});
test('requires an allowed slot', () => {
  assert.throws(() => validateReading({ ...reading, slot: 'Midnight' }, today));
});
test('daily and month-to-date are inclusive of selected date', () => {
  assert.deepEqual(reportRange('daily', '2026-10-15', today), { start:'2026-10-15', end:'2026-10-15' });
  assert.deepEqual(reportRange('month-to-date', '2026-10-15', today), { start:'2026-10-01', end:'2026-10-15' });
});
test('monthly is previous calendar month, including leap year and January rollover', () => {
  for (const [date, start, end] of [
    ['2026-10-15','2026-09-01','2026-09-30'],
    ['2026-01-01','2025-12-01','2025-12-31'],
    ['2024-03-31','2024-02-01','2024-02-29'],
    ['2025-03-01','2025-02-01','2025-02-28']
  ]) assert.deepEqual(reportRange('monthly', date, today), { start, end });
});
test('rejects unknown report and future selected date', () => {
  assert.throws(() => reportRange('weekly', today, today));
  assert.throws(() => reportRange('daily', '2026-12-25', today));
});
test('today is explicitly UTC', () => {
  assert.equal(todayUTC(new Date('2026-01-01T00:30:00+05:30')), '2025-12-31');
});
