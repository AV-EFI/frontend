/** Spreadsheet programs run cells that start with one of these as a formula. */
const FORMULA_START = /^[=+\-@\t\r]/;
const SIGNED_NUMBER = /^[+-]?\d+([.,]\d+)?$/;

/** Prefixes text that would run as a formula with an apostrophe. Numbers stay unchanged. */
export function neutralizeCsvFormula(value: string): string {
  return FORMULA_START.test(value) && !SIGNED_NUMBER.test(value) ? `'${value}` : value;
}

export function toCsvCell(value: unknown): string {
  return `"${neutralizeCsvFormula(String(value)).replace(/"/g, '""')}"`;
}
