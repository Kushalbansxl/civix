import type { z } from "zod";

export type FieldErrors<T> = Partial<Record<keyof T, string>>;

/** First error message per field, for showing under each input. */
export function fieldErrorsFrom<T>(error: z.ZodError<T>): FieldErrors<T> {
  const result: FieldErrors<T> = {};
  for (const issue of error.issues) {
    const key = issue.path[0] as keyof T | undefined;
    if (key !== undefined && !result[key]) result[key] = issue.message;
  }
  return result;
}
