"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useRef,
  useState,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { AlertCircle, Send, Sparkles } from "lucide-react";
import { z } from "zod";
import { submitReport } from "@/app/(citizen)/report/actions";
import { TextField } from "@/components/forms/text-field";
import { LocationPicker } from "@/components/map/location-picker";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { AddressDetails, LatLng } from "@/lib/geo";
import { formatReference } from "@/lib/issues/format";
import {
  createIssueSchema,
  DESCRIPTION_MAX,
  TITLE_MAX,
  type CreateIssueInput,
} from "@/lib/validations/issue";
import { cn } from "@/lib/utils";
import { CategoryPicker, type CategoryOption } from "./category-picker";
import { PhotoUploader, type PhotoUploaderState } from "./photo-uploader";

type TextValues = {
  title: string;
  description: string;
  categoryId: string;
  remarks: string;
  address: string;
  landmark: string;
  locality: string;
  city: string;
};

type AddressField = "address" | "locality" | "city";
type Errors = Partial<Record<keyof TextValues | "location" | "photos", string>>;

const EMPTY: TextValues = {
  title: "",
  description: "",
  categoryId: "",
  remarks: "",
  address: "",
  landmark: "",
  locality: "",
  city: "",
};

/** Maps schema/field-error keys to the form section that shows them. */
function toFormErrors(
  fieldErrors: Record<string, string[] | undefined>,
): Errors {
  const errors: Errors = {};
  for (const [key, messages] of Object.entries(fieldErrors)) {
    const message = messages?.[0];
    if (!message) continue;
    const target =
      key === "latitude" || key === "longitude"
        ? "location"
        : key === "imageTokens"
          ? "photos"
          : key;
    errors[target as keyof Errors] ??= message;
  }
  return errors;
}

export function ReportForm({ categories }: { categories: CategoryOption[] }) {
  const router = useRouter();
  const [values, setValues] = useState<TextValues>(EMPTY);
  const [location, setLocation] = useState<LatLng | null>(null);
  const [photos, setPhotos] = useState<PhotoUploaderState>({
    tokens: [],
    busy: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [lookingUpAddress, setLookingUpAddress] = useState(false);
  const [addressSuggested, setAddressSuggested] = useState(false);
  const [pending, startTransition] = useTransition();

  // Address fields the user has typed in themselves; we never overwrite those.
  const editedByUser = useRef(new Set<AddressField>());
  const lookupTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lookupAbort = useRef<AbortController | null>(null);

  const set = (field: keyof TextValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    if (errors[field])
      setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const onPhotosChange = useCallback((state: PhotoUploaderState) => {
    setPhotos(state);
    if (state.tokens.length)
      setErrors((current) =>
        current.photos ? { ...current, photos: undefined } : current,
      );
  }, []);

  /** Suggest address details for the pin (debounced while the user drags it). */
  function lookUpAddress(position: LatLng) {
    if (lookupTimer.current) clearTimeout(lookupTimer.current);
    lookupTimer.current = setTimeout(async () => {
      lookupAbort.current?.abort();
      const controller = new AbortController();
      lookupAbort.current = controller;
      setLookingUpAddress(true);
      try {
        const response = await fetch(
          `/api/geocode/reverse?lat=${position.latitude}&lng=${position.longitude}`,
          { signal: controller.signal },
        );
        if (!response.ok) return; // address fields stay editable; nothing else to do
        const { address } = (await response.json()) as {
          address: AddressDetails | null;
        };
        if (!address) return;
        setValues((current) => {
          const next = { ...current };
          for (const field of ["address", "locality", "city"] as const) {
            if (!editedByUser.current.has(field) && address[field])
              next[field] = address[field]!;
          }
          return next;
        });
        setErrors((current) => ({
          ...current,
          city: undefined,
          address: undefined,
          locality: undefined,
        }));
        setAddressSuggested(true);
      } catch {
        // Aborted or offline: the user can type the address.
      } finally {
        if (!controller.signal.aborted) setLookingUpAddress(false);
      }
    }, 600);
  }

  function onLocationChange(position: LatLng) {
    setLocation(position);
    setErrors((current) => ({ ...current, location: undefined }));
    lookUpAddress(position);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);

    if (photos.busy) {
      setFormError("Please wait for your photos to finish uploading.");
      return;
    }

    const input: CreateIssueInput = {
      ...values,
      latitude: location?.latitude ?? Number.NaN,
      longitude: location?.longitude ?? Number.NaN,
      imageTokens: photos.tokens,
    };

    const parsed = createIssueSchema.safeParse(input);
    if (!parsed.success) {
      const flat = z.flattenError(parsed.error).fieldErrors as Record<
        string,
        string[] | undefined
      >;
      const nextErrors = toFormErrors(flat);
      if (!location)
        nextErrors.location = "Set the location of the problem on the map";
      setErrors(nextErrors);
      setFormError("Some details are missing. Check the highlighted fields.");
      document
        .querySelector("[data-invalid=true], [aria-invalid=true]")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    startTransition(async () => {
      const result = await submitReport(input);
      if (!result.ok) {
        setFormError(result.error);
        if (result.fieldErrors) setErrors(toFormErrors(result.fieldErrors));
        return;
      }
      router.push(
        `/my-reports?submitted=${encodeURIComponent(formatReference(result.data.referenceNumber))}`,
      );
    });
  }

  const busy = pending;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Section
        number={1}
        title="Photos"
        description="Clear photos help officials judge how serious the damage is."
      >
        <PhotoUploader
          onChange={onPhotosChange}
          invalid={Boolean(errors.photos)}
          disabled={busy}
        />
        {errors.photos && (
          <FieldError className="mt-2">{errors.photos}</FieldError>
        )}
      </Section>

      <Section number={2} title="What's the problem?">
        <FieldGroup>
          <Field data-invalid={errors.categoryId ? true : undefined}>
            <FieldLabel asChild>
              <span>Category</span>
            </FieldLabel>
            <CategoryPicker
              categories={categories}
              value={values.categoryId}
              onChange={(id) => set("categoryId", id)}
              invalid={Boolean(errors.categoryId)}
              disabled={busy}
            />
            {errors.categoryId && <FieldError>{errors.categoryId}</FieldError>}
          </Field>

          <TextField
            name="title"
            label="Title"
            value={values.title}
            onChange={(event) => set("title", event.target.value)}
            placeholder="e.g. Deep pothole outside the bus stop on MG Road"
            maxLength={TITLE_MAX}
            error={errors.title}
            disabled={busy}
          />

          <Field data-invalid={errors.description ? true : undefined}>
            <FieldLabel htmlFor="field-description">Description</FieldLabel>
            <Textarea
              id="field-description"
              name="description"
              value={values.description}
              onChange={(event) => set("description", event.target.value)}
              placeholder="How big is it, how long has it been there, and why is it dangerous?"
              rows={4}
              maxLength={DESCRIPTION_MAX}
              aria-invalid={errors.description ? true : undefined}
              disabled={busy}
            />
            {errors.description ? (
              <FieldError>{errors.description}</FieldError>
            ) : (
              <FieldDescription className="flex justify-between gap-4">
                <span>
                  Stick to what you can see. Please don&apos;t include
                  anyone&apos;s personal details.
                </span>
                <span className="shrink-0 tabular-nums">
                  {values.description.length}/{DESCRIPTION_MAX}
                </span>
              </FieldDescription>
            )}
          </Field>
        </FieldGroup>
      </Section>

      <Section
        number={3}
        title="Where is it?"
        description="Use GPS, search, or tap the map. Drag the pin to fine-tune."
      >
        <FieldGroup>
          <div data-invalid={errors.location ? true : undefined}>
            <LocationPicker
              value={location}
              onChange={onLocationChange}
              invalid={Boolean(errors.location)}
            />
            {errors.location && (
              <FieldError className="mt-2">{errors.location}</FieldError>
            )}
          </div>

          {(lookingUpAddress || addressSuggested) && (
            <p
              className="flex items-center gap-2 text-xs text-muted-foreground"
              role="status"
            >
              {lookingUpAddress ? (
                <Spinner className="size-3.5" />
              ) : (
                <Sparkles className="size-3.5" aria-hidden />
              )}
              {lookingUpAddress
                ? "Looking up the address…"
                : "Address suggested from the map. Correct it if needed."}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              name="address"
              label="Street / address"
              value={values.address}
              onChange={(event) => {
                editedByUser.current.add("address");
                set("address", event.target.value);
              }}
              error={errors.address}
              disabled={busy}
            />
            <TextField
              name="landmark"
              label="Nearby landmark (optional)"
              value={values.landmark}
              onChange={(event) => set("landmark", event.target.value)}
              placeholder="e.g. Opposite City Hospital"
              error={errors.landmark}
              disabled={busy}
            />
            <TextField
              name="locality"
              label="Area / locality"
              value={values.locality}
              onChange={(event) => {
                editedByUser.current.add("locality");
                set("locality", event.target.value);
              }}
              error={errors.locality}
              disabled={busy}
            />
            <TextField
              name="city"
              label="City / town"
              value={values.city}
              onChange={(event) => {
                editedByUser.current.add("city");
                set("city", event.target.value);
              }}
              error={errors.city}
              disabled={busy}
            />
          </div>
        </FieldGroup>
      </Section>

      <Section number={4} title="Anything else?" optional>
        <Field data-invalid={errors.remarks ? true : undefined}>
          <FieldLabel htmlFor="field-remarks" className="sr-only">
            Additional remarks
          </FieldLabel>
          <Textarea
            id="field-remarks"
            name="remarks"
            value={values.remarks}
            onChange={(event) => set("remarks", event.target.value)}
            placeholder="e.g. Gets much worse when it rains; used by school buses every morning."
            rows={3}
            maxLength={1000}
            disabled={busy}
          />
          {errors.remarks && <FieldError>{errors.remarks}</FieldError>}
        </Field>
      </Section>

      {formError && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col-reverse gap-4 rounded-xl border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <p className="text-xs text-muted-foreground sm:max-w-md">
          Your report, photos and pin will be public. Your name is shown, never
          your email. This is not an official government complaint unless your
          local authority reviews reports on Roadeport.
        </p>
        <Button
          type="submit"
          size="lg"
          className="h-11 px-6"
          disabled={busy || photos.busy}
        >
          {busy ? <Spinner /> : <Send aria-hidden />}
          {busy
            ? "Submitting…"
            : photos.busy
              ? "Uploading photos…"
              : "Submit report"}
        </Button>
      </div>
    </form>
  );
}

function Section({
  number,
  title,
  description,
  optional,
  children,
}: {
  number: number;
  title: string;
  description?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className="rounded-xl border bg-surface p-4 sm:p-6"
      aria-labelledby={`section-${number}`}
    >
      <div className="mb-5 flex gap-3">
        <span
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
            "bg-primary text-primary-foreground",
          )}
          aria-hidden
        >
          {number}
        </span>
        <div className="space-y-0.5">
          <h2 id={`section-${number}`} className="font-semibold">
            {title}{" "}
            {optional && (
              <span className="text-sm font-normal text-muted-foreground">
                (optional)
              </span>
            )}
          </h2>
          {description && (
            <p className="text-sm text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {children}
    </section>
  );
}
