// Dates are YYYY-MM-DD strings, times are HH:mm strings, all in clinic local time.
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function getDateParts(dateStr) {
  const arr = dateStr.split('-');
  const y = Number(arr[0]);
  const m = Number(arr[1]);
  const d = Number(arr[2]);
  return [y, m, d];
}

function timeToMinutes(timeStr) {
  const arr = timeStr.split(':');
  const h = Number(arr[0]);
  const m = Number(arr[1]);
  return h * 60 + m;
}

function minutesToTime(totalMinutes) {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  return hh + ':' + mm;
}

export function isValidDateString(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) {
    return false;
  }
  const parts = getDateParts(value);
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  const date = new Date(y, m - 1, d);

  if (date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d) {
    return true;
  }
  return false;
}

export function isValidTimeString(value) {
  return typeof value === 'string' && TIME_RE.test(value);
}

export function dayOfWeekIndex(dateStr) {
  const parts = getDateParts(dateStr);
  return new Date(parts[0], parts[1] - 1, parts[2]).getDay();
}

export function compareTimes(a, b) {
  return timeToMinutes(a) - timeToMinutes(b);
}

export function addMinutes(timeStr, amount) {
  return minutesToTime(timeToMinutes(timeStr) + amount);
}

// Create slots like 09:00-09:30, 09:30-10:00 until endTime.
export function buildSlots(startTime, endTime, durationMinutes) {
  const slots = [];
  let cursor = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);

  while (cursor + durationMinutes <= end) {
    const start = minutesToTime(cursor);
    cursor = cursor + durationMinutes;
    const finish = minutesToTime(cursor);
    slots.push({ startTime: start, endTime: finish });
  }
  return slots;
}

export function isPastSlot(dateStr, timeStr, now = new Date()) {
  const parts = getDateParts(dateStr);
  const clock = timeStr.split(':');
  const hh = Number(clock[0]);
  const mm = Number(clock[1]);
  const slotDate = new Date(parts[0], parts[1] - 1, parts[2], hh, mm);
  return slotDate.getTime() <= now.getTime();
}

export function isWithinBookingWindow(dateStr, now = new Date(), days = 30) {
  const parts = getDateParts(dateStr);
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lastDay = new Date(today);
  lastDay.setDate(lastDay.getDate() + days);
  return target >= today && target <= lastDay;
}

export function isSameOrAfterDate(dateStr, now = new Date()) {
  const parts = getDateParts(dateStr);
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return target >= today;
}

export function todayISOString(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

export function firstOfMonthISOString(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return y + '-' + m + '-01';
}

export function datePlusDaysISO(offsetDays = 0, now = new Date()) {
  const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  date.setDate(date.getDate() + Number(offsetDays || 0));
  return todayISOString(date);
}
