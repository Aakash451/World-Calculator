import { DetailedCalculationResult, ToolInputs, ValidationResult } from '../types';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, monthIndex0: number): number {
  return new Date(Date.UTC(year, monthIndex0 + 1, 0)).getUTCDate();
}

export function parseIsoDateUTC(str: string): { year: number; month: number; day: number; date: Date } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]); // 1..12
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month - 1)) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  return { year, month, day, date };
}

export function formatIsoDateUTC(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function exactCalendarDiff(start: Date, end: Date): { years: number; months: number; days: number } {
  let y1 = start.getUTCFullYear();
  let m1 = start.getUTCMonth();
  let d1 = start.getUTCDate();

  let y2 = end.getUTCFullYear();
  let m2 = end.getUTCMonth();
  let d2 = end.getUTCDate();

  let years = y2 - y1;
  let months = m2 - m1;
  let days = d2 - d1;

  if (days < 0) {
    // Borrow days from the month immediately preceding end date
    const prevMonthIndex = m2 === 0 ? 11 : m2 - 1;
    const prevMonthYear = m2 === 0 ? y2 - 1 : y2;
    const dim = daysInMonth(prevMonthYear, prevMonthIndex);
    days += dim;
    months -= 1;
  }

  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return { years, months, days };
}

function countLeapYearsBetween(startYear: number, endYear: number): number {
  let count = 0;
  for (let y = startYear; y <= endYear; y++) {
    if (isLeapYear(y)) count++;
  }
  return count;
}

// 4. Age Calculator
export function validateAgeCalc(inputs: ToolInputs): ValidationResult {
  const dobStr = String(inputs.birthDate ?? '');
  const targetStr = String(inputs.targetDate ?? '');
  const errors: Record<string, string> = {};
  const dob = parseIsoDateUTC(dobStr);
  const target = parseIsoDateUTC(targetStr);
  if (!dob) errors.birthDate = 'Enter a valid date of birth (YYYY-MM-DD).';
  if (!target) errors.targetDate = 'Enter a valid target date (YYYY-MM-DD).';
  if (dob && target && dob.date.getTime() > target.date.getTime()) {
    errors.targetDate = 'Target date must be on or after the date of birth.';
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateAgeCalc(inputs: ToolInputs): DetailedCalculationResult {
  const dob = parseIsoDateUTC(String(inputs.birthDate ?? '1996-02-29'))!;
  const target = parseIsoDateUTC(String(inputs.targetDate ?? '2026-11-25'))!;

  const { years, months, days } = exactCalendarDiff(dob.date, target.date);
  const totalDays = Math.round((target.date.getTime() - dob.date.getTime()) / 86400000);
  const totalWeeks = Math.floor(totalDays / 7);
  const remWeekDays = totalDays % 7;
  const totalMonths = years * 12 + months;
  const totalHours = totalDays * 24;
  const totalMinutes = totalHours * 60;
  const totalSeconds = totalMinutes * 60;

  const birthWeekday = WEEKDAYS[dob.date.getUTCDay()];
  const isLeapBirthday = dob.month === 2 && dob.day === 29;

  // Next birthday calculation (respecting Feb 29 leap-year birthdays)
  let nextBdayYear = target.year;
  const getBirthdayInYear = (yr: number): Date => {
    if (isLeapBirthday && !isLeapYear(yr)) {
      return new Date(Date.UTC(yr, 1, 28)); // Feb 28 in non-leap years (or Mar 1; noted explicitly)
    }
    return new Date(Date.UTC(yr, dob.month - 1, dob.day));
  };

  let nextBday = getBirthdayInYear(nextBdayYear);
  if (nextBday.getTime() <= target.date.getTime()) {
    nextBdayYear += 1;
    nextBday = getBirthdayInYear(nextBdayYear);
  }
  const daysUntilNextBday = Math.round((nextBday.getTime() - target.date.getTime()) / 86400000);
  const nextBdayWeekday = WEEKDAYS[nextBday.getUTCDay()];
  const leapYearsLived = countLeapYearsBetween(dob.year, target.year);

  return {
    layoutCategory: 'date-time',
    primary: {
      label: 'Exact Calendar Age',
      value: `${years}y ${months}m ${days}d`,
      subtitle: `${years} years, ${months} months, ${days} days`,
    },
    secondaryMetrics: [
      { label: 'Total Months', value: `${totalMonths.toLocaleString()} months (${days}d rem.)` },
      { label: 'Total Weeks', value: `${totalWeeks.toLocaleString()} weeks (${remWeekDays}d rem.)` },
      { label: 'Total Days', value: totalDays.toLocaleString(), highlight: true },
      { label: 'Total Hours', value: totalHours.toLocaleString() },
      { label: 'Total Minutes', value: totalMinutes.toLocaleString() },
      { label: 'Total Seconds', value: totalSeconds.toLocaleString() },
      { label: 'Next Birthday', value: `${formatIsoDateUTC(nextBday)} (${nextBdayWeekday})` },
      { label: 'Days Until Next Birthday', value: `${daysUntilNextBday} days` },
      { label: 'Birth Weekday', value: birthWeekday },
      { label: 'Leap-Year Handling', value: isLeapBirthday ? 'Feb 29 birthday (observes Feb 28 in non-leap years)' : `${leapYearsLived} leap years spanned` },
    ],
    formula: 'Exact Gregorian calendar subtraction borrowing actual days of preceding month (28/29/30/31)',
    substitutedFormula: `${formatIsoDateUTC(target.date)} − ${formatIsoDateUTC(dob.date)}`,
    steps: [
      { step: 1, title: 'Compare years, months, and days', expression: `(${target.year}-${target.month}-${target.day}) − (${dob.year}-${dob.month}-${dob.day})`, result: `Initial calendar deltas` },
      { step: 2, title: 'Borrow actual prior-month days if needed', expression: 'Month-length lookup (28/29/30/31)', result: `${years} years, ${months} months, ${days} days` },
      { step: 3, title: 'Compute elapsed UTC days', expression: `(Target UTC − Birth UTC) ÷ 86,400,000 ms`, result: `${totalDays.toLocaleString()} days` },
      { step: 4, title: 'Compute next birthday countdown', expression: `${formatIsoDateUTC(nextBday)} − ${formatIsoDateUTC(target.date)}`, result: `${daysUntilNextBday} days remaining` },
    ],
    intermediateValues: [
      { label: 'Birth Date', value: `${MONTH_NAMES[dob.month - 1]} ${dob.day}, ${dob.year} (${birthWeekday})` },
      { label: 'Target Date', value: `${MONTH_NAMES[target.month - 1]} ${target.day}, ${target.year}` },
      { label: 'Born in Leap Year', value: isLeapYear(dob.year) ? 'Yes' : 'No' },
    ],
    interpretation: `As of ${formatIsoDateUTC(target.date)}, the exact calendar age is ${years} years, ${months} months, and ${days} days (${totalDays.toLocaleString()} total days). You were born on a ${birthWeekday}, and your next birthday is in ${daysUntilNextBday} days on ${formatIsoDateUTC(nextBday)}.`,
    roundingNote: 'Exact integer day, week, hour, minute, and second counts are derived from UTC calendar dates to avoid DST shifts.',
    assumptions: [
      'Uses the proleptic Gregorian calendar in UTC midnight.',
      'For February 29 birthdays, non-leap years map the anniversary to February 28.',
    ],
    limitations: ['Does not include birth hour/minute time-of-day offsets or local timezone DST changes.'],
  };
}

// 5. Date Difference Calculator
export function validateDateDiff(inputs: ToolInputs): ValidationResult {
  const s = parseIsoDateUTC(String(inputs.startDate ?? ''));
  const e = parseIsoDateUTC(String(inputs.endDate ?? ''));
  const errors: Record<string, string> = {};
  if (!s) errors.startDate = 'Enter a valid start date (YYYY-MM-DD).';
  if (!e) errors.endDate = 'Enter a valid end date (YYYY-MM-DD).';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateDateDiff(inputs: ToolInputs): DetailedCalculationResult {
  const s = parseIsoDateUTC(String(inputs.startDate ?? '2026-01-01'))!;
  const e = parseIsoDateUTC(String(inputs.endDate ?? '2026-11-25'))!;
  const includeEnd = Boolean(inputs.includeEndDay);

  const swapped = s.date.getTime() > e.date.getTime();
  const earlier = swapped ? e.date : s.date;
  const laterBase = swapped ? s.date : e.date;
  const later = includeEnd ? new Date(laterBase.getTime() + 86400000) : laterBase;

  const { years, months, days } = exactCalendarDiff(earlier, later);
  const totalDays = Math.round((later.getTime() - earlier.getTime()) / 86400000);
  const weeks = Math.floor(totalDays / 7);
  const remDays = totalDays % 7;

  // Exact weekday/weekend count
  let weekdays = 0;
  let weekends = 0;
  for (let i = 0; i < totalDays; i++) {
    const d = new Date(earlier.getTime() + i * 86400000);
    const wd = d.getUTCDay();
    if (wd === 0 || wd === 6) weekends++;
    else weekdays++;
  }

  return {
    layoutCategory: 'date-time',
    primary: {
      label: 'Exact Date Duration',
      value: `${totalDays.toLocaleString()} days`,
      subtitle: `${years} years, ${months} months, ${days} days`,
    },
    secondaryMetrics: [
      { label: 'Calendar Breakdown', value: `${years}y ${months}m ${days}d` },
      { label: 'Weeks & Days', value: `${weeks} weeks, ${remDays} days` },
      { label: 'Business Weekdays (Mon–Fri)', value: weekdays.toLocaleString(), highlight: true },
      { label: 'Weekend Days (Sat–Sun)', value: weekends.toLocaleString() },
      { label: 'Total Hours', value: (totalDays * 24).toLocaleString() },
      { label: 'End Day Included', value: includeEnd ? 'Yes (+1 day)' : 'No (exclusive)' },
    ],
    formula: 'Calendar subtraction + UTC millisecond day difference (Δms / 86,400,000)',
    substitutedFormula: `${formatIsoDateUTC(laterBase)} − ${formatIsoDateUTC(earlier)}${includeEnd ? ' + 1 day' : ''}`,
    steps: [
      { step: 1, title: 'Order dates chronologically', expression: `${formatIsoDateUTC(earlier)} to ${formatIsoDateUTC(laterBase)}`, result: swapped ? 'Reversed order normalized' : 'Chronological' },
      { step: 2, title: 'Apply inclusive/exclusive end-day option', expression: includeEnd ? 'Add 1 day' : 'Standard exclusive span', result: `${totalDays} days` },
      { step: 3, title: 'Compute calendar Y/M/D & weekdays', expression: 'Iterate UTC calendar days', result: `${weekdays} weekdays, ${weekends} weekend days` },
    ],
    intermediateValues: [
      { label: 'Start Weekday', value: WEEKDAYS[earlier.getUTCDay()] },
      { label: 'End Weekday', value: WEEKDAYS[laterBase.getUTCDay()] },
    ],
    interpretation: `Between ${formatIsoDateUTC(earlier)} and ${formatIsoDateUTC(laterBase)}${includeEnd ? ' (inclusive)' : ''}, there are ${totalDays.toLocaleString()} calendar days (${years}y ${months}m ${days}d), comprising ${weekdays.toLocaleString()} weekdays and ${weekends.toLocaleString()} weekend days.`,
    roundingNote: 'Exact integer calendar arithmetic without fractional day approximations.',
    assumptions: ['Calculated in UTC to guarantee uniform 24-hour calendar days.'],
    limitations: ['Public holidays are not subtracted from weekday counts.'],
  };
}

// 6. Date Add/Subtract Calculator
export function validateDateAddSub(inputs: ToolInputs): ValidationResult {
  const base = parseIsoDateUTC(String(inputs.baseDate ?? ''));
  const years = Number(inputs.years ?? 0);
  const months = Number(inputs.months ?? 0);
  const weeks = Number(inputs.weeks ?? 0);
  const days = Number(inputs.days ?? 0);
  const errors: Record<string, string> = {};
  if (!base) errors.baseDate = 'Enter a valid start date (YYYY-MM-DD).';
  if (!Number.isInteger(years) || years < 0 || years > 500) errors.years = 'Years must be a whole number (0–500).';
  if (!Number.isInteger(months) || months < 0 || months > 6000) errors.months = 'Months must be a whole number (0–6000).';
  if (!Number.isInteger(weeks) || weeks < 0 || weeks > 20000) errors.weeks = 'Weeks must be a whole number (0–20000).';
  if (!Number.isInteger(days) || days < 0 || days > 100000) errors.days = 'Days must be a whole number (0–100000).';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function calculateDateAddSub(inputs: ToolInputs): DetailedCalculationResult {
  const base = parseIsoDateUTC(String(inputs.baseDate ?? '2026-11-25'))!;
  const op = String(inputs.operation ?? 'add') === 'subtract' ? -1 : 1;
  const years = Math.round(Number(inputs.years ?? 0)) * op;
  const months = Math.round(Number(inputs.months ?? 0)) * op;
  const weeks = Math.round(Number(inputs.weeks ?? 0)) * op;
  const days = Math.round(Number(inputs.days ?? 0)) * op;

  // Step 1: add/subtract years & months with end-of-month clamping
  const targetMonthTotal = base.year * 12 + (base.month - 1) + years * 12 + months;
  const newYear = Math.floor(targetMonthTotal / 12);
  const newMonth0 = ((targetMonthTotal % 12) + 12) % 12;
  const maxDayInTargetMonth = daysInMonth(newYear, newMonth0);
  const clampedDay = Math.min(base.day, maxDayInTargetMonth);

  const afterYM = new Date(Date.UTC(newYear, newMonth0, clampedDay));
  // Step 2: add/subtract weeks & days
  const totalOffsetDays = weeks * 7 + days;
  const finalDate = new Date(afterYM.getTime() + totalOffsetDays * 86400000);
  const finalIso = formatIsoDateUTC(finalDate);
  const netCalendarDays = Math.round((finalDate.getTime() - base.date.getTime()) / 86400000);

  return {
    layoutCategory: 'date-time',
    primary: {
      label: 'Resulting Calendar Date',
      value: finalIso,
      subtitle: `${WEEKDAYS[finalDate.getUTCDay()]}, ${MONTH_NAMES[finalDate.getUTCMonth()]} ${finalDate.getUTCDate()}, ${finalDate.getUTCFullYear()}`,
    },
    secondaryMetrics: [
      { label: 'Result Weekday', value: WEEKDAYS[finalDate.getUTCDay()] },
      { label: 'Total Days Shifted', value: `${netCalendarDays >= 0 ? '+' : ''}${netCalendarDays.toLocaleString()} days`, highlight: true },
      { label: 'Start Date', value: `${formatIsoDateUTC(base.date)} (${WEEKDAYS[base.date.getUTCDay()]})` },
      { label: 'Is Result Leap Year?', value: isLeapYear(finalDate.getUTCFullYear()) ? 'Yes' : 'No' },
    ],
    formula: 'Target = clampDay(Start + ΔYears + ΔMonths) + (ΔWeeks × 7 + ΔDays)',
    substitutedFormula: `${formatIsoDateUTC(base.date)} ${op > 0 ? '+' : '−'} (${Math.abs(years)}y, ${Math.abs(months)}m, ${Math.abs(weeks)}w, ${Math.abs(days)}d)`,
    steps: [
      { step: 1, title: 'Shift years and months (with month-end clamping)', expression: `${formatIsoDateUTC(base.date)} → ${formatIsoDateUTC(afterYM)}`, result: formatIsoDateUTC(afterYM) },
      { step: 2, title: 'Convert weeks & days to day offset', expression: `(${weeks} × 7) + ${days}`, result: `${totalOffsetDays} days` },
      { step: 3, title: 'Apply day offset to shifted date', expression: `${formatIsoDateUTC(afterYM)} + ${totalOffsetDays}d`, result: finalIso },
    ],
    intermediateValues: [
      { label: 'Intermediate Y/M date', value: formatIsoDateUTC(afterYM) },
      { label: 'End-of-month clamping applied?', value: clampedDay !== base.day ? `Yes (${base.day} → ${clampedDay})` : 'No' },
    ],
    interpretation: `${op > 0 ? 'Adding' : 'Subtracting'} ${Math.abs(years)} year(s), ${Math.abs(months)} month(s), ${Math.abs(weeks)} week(s), and ${Math.abs(days)} day(s) from ${formatIsoDateUTC(base.date)} lands on ${WEEKDAYS[finalDate.getUTCDay()]}, ${finalIso} (a net shift of ${Math.abs(netCalendarDays).toLocaleString()} days).`,
    roundingNote: 'All shifts use exact Gregorian calendar rules.',
    assumptions: ['Years and months are applied before weeks/days with month-end clamping (e.g., Jan 31 + 1 month = Feb 28/29).'],
    limitations: ['Calendar-day arithmetic does not skip weekends or holidays.'],
  };
}
