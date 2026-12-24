export const SLOTS = ['Morning (fasting)', 'After breakfast', 'After lunch', 'After dinner'];

export class InputError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

// Calendar dates are UTC throughout the demo; no local DST conversion is involved.
export function todayUTC(now = new Date()) { return now.toISOString().slice(0, 10); }

export function validateDate(value, today = todayUTC()) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      value < '1900-01-01' || !Number.isFinite(Date.parse(value)) ||
      new Date(value).toISOString().slice(0, 10) !== value) {
    throw new InputError('Please enter a valid date (1900 or later).');
  }
  if (value > today) throw new InputError('Date cannot be in the future.');
  return value;
}

export function validateReading(body, today = todayUTC()) {
  const date = validateDate(body?.date, today);
  if (!SLOTS.includes(body?.slot)) throw new InputError('Please choose one of the four time slots.');
  if (body?.value === undefined || body.value === null || body.value === '') {
    throw new InputError('Please enter a glucose value.');
  }
  if (!Number.isInteger(body.value) || body.value < 40 || body.value > 600) {
    throw new InputError('Value must be a whole number between 40 and 600 mg/dL.');
  }
  return { date, slot: body.slot, value: body.value };
}

export function reportRange(type, date, today = todayUTC()) {
  validateDate(date, today);
  const first = date.slice(0, 7) + '-01';
  if (type === 'daily') return { start: date, end: date };
  if (type === 'month-to-date') return { start: first, end: date };
  if (type === 'monthly') {
    const previousEnd = new Date(Date.parse(first) - 86400000).toISOString().slice(0, 10);
    return { start: previousEnd.slice(0, 7) + '-01', end: previousEnd };
  }
  throw new InputError('Please choose a valid report type.');
}
