const DATE_LOCALES: Record<string, string> = { de: 'de-DE', en: 'en-US' };

/** Formats a record timestamp in the page language, always in German local time. */
export function formatTimestamp(timestamp: string | number | null | undefined, locale = 'de'): string {
  if (timestamp === null || timestamp === undefined || timestamp === '') return '';

  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleString(DATE_LOCALES[locale] ?? 'de-DE', { timeZone: 'Europe/Berlin' });
}
