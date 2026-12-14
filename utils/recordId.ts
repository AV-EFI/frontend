/** A handle as `<prefix>/<suffix>`, e.g. `21.11155/A37FAC2F-2527-4DFE-94FB-5C18D2569406`. */
const HANDLE_PATTERN = /^\d+(\.[A-Za-z0-9]+)*\/[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/;

/** Route parameters end up in a backend URL, so anything that could change its path is rejected. */
export function isValidHandle(value: string): boolean {
  return HANDLE_PATTERN.test(value);
}
