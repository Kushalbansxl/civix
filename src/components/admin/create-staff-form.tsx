"use client";

import { useState, useTransition, type FormEvent } from "react";
import { UserRoundPlus } from "lucide-react";
import { createStaffAction, type NewCredentials } from "@/app/admin/users/actions";
import { CredentialsNotice } from "@/components/admin/credentials-notice";
import { TextField } from "@/components/forms/text-field";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { createStaffSchema } from "@/lib/validations/staff";

type CreateStaffFormProps = {
  departments: { id: string; name: string; jurisdiction: { name: string } }[];
};

const selectClass =
  "h-8 w-full rounded-lg border border-input bg-surface px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

/** "Create account" button that opens into a form, then shows the password once. */
export function CreateStaffForm({ departments }: CreateStaffFormProps) {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<"OFFICIAL" | "ADMIN">("OFFICIAL");
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [credentials, setCredentials] = useState<NewCredentials | null>(null);
  const [isPending, startTransition] = useTransition();

  if (credentials) return <CredentialsNotice credentials={credentials} onDone={() => setCredentials(null)} />;

  if (!open) {
    return (
      <Button type="button" onClick={() => setOpen(true)}>
        <UserRoundPlus aria-hidden /> Create account
      </Button>
    );
  }

  function close() {
    setOpen(false);
    setRole("OFFICIAL");
    setErrors({});
    setFormError(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = createStaffSchema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }

    setErrors({});
    startTransition(async () => {
      const result = await createStaffAction(parsed.data);
      startTransition(() => {
        if (!result.ok) return setFormError(result.error); // keep the form, so nothing typed is lost
        close();
        setCredentials(result.data);
      });
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 rounded-xl border bg-surface p-4">
      <h2 className="font-semibold">Create an account</h2>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="staff-role">Role</FieldLabel>
          <select
            id="staff-role"
            name="role"
            value={role}
            onChange={(event) => setRole(event.target.value as "OFFICIAL" | "ADMIN")}
            disabled={isPending}
            className={selectClass}
          >
            <option value="OFFICIAL">Official: reviews reports in one area</option>
            <option value="ADMIN">Administrator: full access to everything</option>
          </select>
        </Field>
        <TextField
          name="name"
          label="Position name"
          placeholder="Bengaluru Road Infrastructure"
          description="The position, not the person: the account stays when people change."
          error={errors.name}
          disabled={isPending}
        />
        <TextField
          name="email"
          label="Email"
          type="email"
          autoComplete="off"
          placeholder="official.bengaluru@civix.dev"
          error={errors.email}
          disabled={isPending}
        />
        {role === "OFFICIAL" && (
          <Field data-invalid={errors.departmentId ? true : undefined}>
            <FieldLabel htmlFor="staff-department">Department</FieldLabel>
            <select
              id="staff-department"
              name="departmentId"
              defaultValue=""
              disabled={isPending}
              aria-invalid={errors.departmentId ? true : undefined}
              aria-describedby={errors.departmentId ? "staff-department-error" : undefined}
              className={selectClass}
            >
              <option value="" disabled>
                Choose a department…
              </option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.jurisdiction.name}: {department.name}
                </option>
              ))}
            </select>
            {errors.departmentId && <FieldError id="staff-department-error">Choose a department</FieldError>}
          </Field>
        )}
      </FieldGroup>

      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Creating…" : "Create account"}
        </Button>
        <Button type="button" variant="ghost" onClick={close} disabled={isPending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
