/**
 * What every server action returns. Expected failures come back as data
 * (not thrown), so forms can show field errors and messages inline.
 */
export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[] | undefined> };
