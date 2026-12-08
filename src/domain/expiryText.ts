import { daysBetween, parseLocalDate, type LocalDate } from './dates';
import { foldForSearch } from './search';

/**
 * Finds best-before dates in text read off a package by OCR.
 *
 * Labels print dates in many shapes ("12.05.2027", "05/2027", "12 MAY 2027", "2027-05-12") and
 * often carry a production date or a batch code next to the expiry date. The parser collects
 * every plausible date, prefers the ones after an expiry keyword, drops production dates when
 * something better exists, and returns the most likely few for the user to confirm.
 */

export interface DateCandidate {
  date: LocalDate;
  /** The text the date was read from, for showing next to the choice. */
  source: string;
  /** Only month and year were printed; the date is the last day of that month. */
  monthOnly: boolean;
}

export interface FindDatesOptions {
  /** Put month first when a numeric date could be read either way (03/04/2027). */
  monthFirst?: boolean;
  /** At most this many candidates. */
  limit?: number;
}

/** Dates earlier than this many days ago are production dates or misreads. */
const MAX_DAYS_PAST = 365;
/** Nothing on a supermarket shelf keeps longer than this. */
const MAX_DAYS_AHEAD = 365 * 10;
/** A date this close after an expiry keyword belongs to it. */
const KEYWORD_REACH = 25;

/** Folded (lower case, no accents) words that come before an expiry date. */
const EXPIRY_KEYWORDS = [
  'exp',
  'expiry',
  'expires',
  'best before',
  'best by',
  'bb',
  'bbe',
  'use by',
  'mhd',
  'mindestens haltbar',
  'haltbar bis',
  'verbrauchen bis',
  'skt',
  'son kullanma',
  'son tuketim',
  'tett',
  'a consommer',
  'dlc',
  'ddm',
];

/** Folded words that come before a production date or a batch code. */
const PRODUCTION_KEYWORDS = [
  'prod',
  'production',
  'produced',
  'mfg',
  'mfd',
  'manufactured',
  'packed',
  'pkd',
  'hergestellt',
  'herstellung',
  'abgepackt',
  'uretim',
  'ut',
  'lot',
  'charge',
  'batch',
];

/** Month names and label abbreviations in English, German and Turkish, folded. */
const MONTH_NAMES = [
  'jan january januar ocak oca',
  'feb february februar subat sub',
  'mar march marz mart',
  'apr april nisan nis',
  'may mai mayis',
  'jun june juni haziran haz',
  'jul july juli temmuz tem',
  'aug august agustos agu',
  'sep sept september eylul eyl',
  'oct october okt oktober ekim eki',
  'nov november kasim kas',
  'dec december dez dezember aralik ara',
];

const MONTHS = new Map<string, number>(
  MONTH_NAMES.flatMap((names, index) => names.split(' ').map((name) => [name, index + 1] as const)),
);

const MONTH_PATTERN = [...MONTHS.keys()].sort((a, b) => b.length - a.length).join('|');

const SEP = String.raw`[./\-\s]`;

/** Day, month, year; or month, day, year. Two- or four-digit year. */
const DMY = new RegExp(String.raw`(?<!\d)(\d{1,2})${SEP}{1,2}(\d{1,2})${SEP}{1,2}(\d{4}|\d{2})(?!\d)`, 'g');
/** Year first, as in ISO dates. */
const YMD = new RegExp(String.raw`(?<!\d)(\d{4})${SEP}(\d{1,2})${SEP}(\d{1,2})(?!\d)`, 'g');
/** Month and year only: 05/2027, 05.27. */
const MY = new RegExp(String.raw`(?<![\d./-])(\d{2})[./-](\d{4}|\d{2})(?![\d./-])`, 'g');
/** Day, month name, optional year: 12 MAY 2027, 12MAI27. */
const D_MON_Y = new RegExp(
  String.raw`(?<!\d)(\d{1,2})\s*\.?\s*(${MONTH_PATTERN})(?![a-z])\.?\s*(\d{4}|\d{2})?(?!\d)`,
  'g',
);
/** Month name and year: MAY 2027, DEZ 27. */
const MON_Y = new RegExp(String.raw`(?<![a-z])(${MONTH_PATTERN})(?![a-z])\.?\s*(\d{4}|\d{2})(?!\d)`, 'g');

interface Found extends DateCandidate {
  index: number;
  score: number;
  /** Could just as well be a price or a code; kept only right after an expiry keyword. */
  weak: boolean;
}

function fullYear(text: string): number {
  const year = Number(text);
  return text.length === 2 ? 2000 + year : year;
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function toDate(year: number, month: number, day: number): LocalDate | null {
  const pad = (value: number) => value.toString().padStart(2, '0');
  return parseLocalDate(`${year}-${pad(month)}-${pad(day)}`);
}

/**
 * OCR often reads 0 as O and 1 as l or I inside numbers. Fix those only where they touch a
 * digit and a digit or separator, so words stay intact.
 */
function repairDigits(text: string): string {
  return text
    .replace(/(?<=\d)o(?=[\d./-])|(?<=[\s\d./-])o(?=\d)/g, '0')
    .replace(/(?<=\d)[li|](?=[\d./-])|(?<=[\s\d./-])[li|](?=\d)/g, '1');
}

function keywordPattern(keyword: string): RegExp {
  return new RegExp(String.raw`(?<![a-z])${keyword.replace(/\s+/g, String.raw`\s*`)}(?![a-z])`, 'g');
}

const EXPIRY_PATTERNS = EXPIRY_KEYWORDS.map(keywordPattern);
const PRODUCTION_PATTERNS = PRODUCTION_KEYWORDS.map(keywordPattern);

/** Characters from the end of the closest keyword before `index` to `index`. */
function distanceFromKeyword(text: string, index: number, patterns: readonly RegExp[]): number {
  let best = Infinity;
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      // Only keywords before the date count: labels read "EXP 12.05.27".
      const distance = index - (match.index + match[0].length);
      if (distance >= 0 && distance < best) best = distance;
    }
  }
  return best;
}

function collect(text: string, today: LocalDate, monthFirst: boolean): Found[] {
  const found: Found[] = [];
  const taken: [number, number][] = [];
  const overlaps = (start: number, end: number) => taken.some(([s, e]) => start < e && end > s);

  const add = (
    match: RegExpExecArray,
    date: LocalDate | null,
    { monthOnly = false, order = 0, weak = false } = {},
  ) => {
    if (!date) return;
    const offset = daysBetween(today, date);
    if (offset < -MAX_DAYS_PAST || offset > MAX_DAYS_AHEAD) return;
    found.push({ date, source: match[0].trim(), monthOnly, index: match.index, score: -order, weak });
  };

  const scan = (pattern: RegExp, handle: (match: RegExpExecArray) => void) => {
    for (const match of text.matchAll(pattern)) {
      const end = match.index + match[0].length;
      if (overlaps(match.index, end)) continue;
      const before = found.length;
      handle(match);
      if (found.length > before) taken.push([match.index, end]);
    }
  };

  scan(YMD, (m) => add(m, toDate(Number(m[1]), Number(m[2]), Number(m[3]))));
  scan(DMY, (m) => {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const year = fullYear(m[3] ?? '');
    const dayFirst = toDate(year, b, a);
    const monthFirstDate = toDate(year, a, b);
    // Numbers split only by spaces are as likely to be a code as a date.
    const weak = !/[./-]/.test(m[0]);
    // Month-first dates are written with slashes (04/25/2027); dots and dashes mean day first.
    if (!m[0].includes('/')) {
      add(m, dayFirst, { weak });
      return;
    }
    const [first, second] = monthFirst ? [monthFirstDate, dayFirst] : [dayFirst, monthFirstDate];
    add(m, first ?? second, { weak });
    // Both readings are real dates: offer the other one too, ranked just below.
    if (first && second && first !== second) add(m, second, { order: 1, weak });
  });
  scan(D_MON_Y, (m) => {
    const month = MONTHS.get(m[2] ?? '');
    if (!month) return;
    const day = Number(m[1]);
    if (m[3]) {
      add(m, toDate(fullYear(m[3]), month, day));
      return;
    }
    // No year printed: the next time that day comes round.
    const thisYear = Number(today.slice(0, 4));
    const date = toDate(thisYear, month, day);
    if (date) add(m, daysBetween(today, date) < -30 ? toDate(thisYear + 1, month, day) : date);
  });
  scan(MON_Y, (m) => {
    const month = MONTHS.get(m[1] ?? '');
    if (!month) return;
    const year = fullYear(m[2] ?? '');
    add(m, toDate(year, month, lastDayOfMonth(year, month)), { monthOnly: true });
  });
  scan(MY, (m) => {
    const month = Number(m[1]);
    if (month < 1 || month > 12) return;
    const year = fullYear(m[2] ?? '');
    // "10.30" is as likely a price as October 2030.
    const weak = (m[2] ?? '').length === 2;
    add(m, toDate(year, month, lastDayOfMonth(year, month)), { monthOnly: true, order: 2, weak });
  });
  return found;
}

/** Likely best-before dates in OCR text, best first. */
export function findExpiryDates(
  lines: readonly string[],
  today: LocalDate,
  { monthFirst = false, limit = 3 }: FindDatesOptions = {},
): DateCandidate[] {
  const expiryDates: Found[] = [];
  const productionDates: Found[] = [];
  for (const line of lines) {
    const text = repairDigits(foldForSearch(line).replace(/\s+/g, ' '));
    for (const candidate of collect(text, today, monthFirst)) {
      const expiry = distanceFromKeyword(text, candidate.index, EXPIRY_PATTERNS);
      const production = distanceFromKeyword(text, candidate.index, PRODUCTION_PATTERNS);
      // The closer keyword decides what a date is.
      if (production < expiry) {
        productionDates.push(candidate);
        continue;
      }
      const afterKeyword = expiry < KEYWORD_REACH;
      if (candidate.weak && !afterKeyword) continue;
      if (afterKeyword) candidate.score += 10;
      if (!candidate.monthOnly) candidate.score += 1;
      expiryDates.push(candidate);
    }
  }

  // A production date is only worth offering when nothing else was found.
  const useful = expiryDates.length > 0 ? expiryDates : productionDates.filter((c) => !c.weak);
  // Ties go to the later date: an expiry date comes after a production date on the same label.
  useful.sort((a, b) => b.score - a.score || b.date.localeCompare(a.date));

  const seen = new Set<string>();
  const result: DateCandidate[] = [];
  for (const { date, source, monthOnly } of useful) {
    if (seen.has(date)) continue;
    seen.add(date);
    result.push({ date, source, monthOnly });
    if (result.length === limit) break;
  }
  return result;
}

/** Whether a locale writes numeric dates month first, like en-US. */
export function prefersMonthFirst(locale: string): boolean {
  const parts = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'numeric' }).formatToParts(
    new Date(Date.UTC(2020, 0, 2, 12)),
  );
  return parts.findIndex((p) => p.type === 'month') < parts.findIndex((p) => p.type === 'day');
}
