import { TextField } from "@/components/forms/text-field";
import { CODE_MINUTES } from "@/lib/validations/auth";

export function CodeField({ error, disabled }: { error?: string; disabled: boolean }) {
  return (
    <TextField
      name="code"
      label="6-digit code"
      inputMode="numeric" // number keys on a phone
      autoComplete="one-time-code" // phones can suggest the code from the message
      description={`It works for ${CODE_MINUTES} minutes.`}
      error={error}
      disabled={disabled}
      autoFocus
    />
  );
}
