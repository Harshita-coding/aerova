// Date helpers that work in the *user's local calendar*, not UTC.
// (toISOString() returns the UTC date, which is the wrong "day" for e.g. IST users
// between 00:00 and 05:30.)

/** Returns YYYY-MM-DD for the given instant in the local timezone. */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Whole calendar days from `fromKey` to `toKey` (both YYYY-MM-DD). NaN if either is malformed. */
export function daysBetweenKeys(fromKey: string, toKey: string): number {
  const parse = (key: string): number => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!match) return NaN;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  };
  return Math.round((parse(toKey) - parse(fromKey)) / 86_400_000);
}
