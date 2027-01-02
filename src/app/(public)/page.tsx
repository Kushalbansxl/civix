import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  Camera,
  ChevronUp,
  ClipboardCheck,
  History,
  MapPin,
  MapPinned,
  MessageSquare,
  ShieldCheck,
  Wrench,
} from "lucide-react";
import { TryDemoButton } from "@/components/auth/try-demo-button";
import { PriorityBadge } from "@/components/issues/priority-badge";
import { StatusBadge } from "@/components/issues/status-badge";
import { Button } from "@/components/ui/button";
import { PRIORITY_META, PRIORITY_ORDER, STATUS_LIFECYCLE, STATUS_META } from "@/lib/issues/display";
import { cn } from "@/lib/utils";

const steps = [
  {
    icon: Camera,
    title: "Report it",
    description: "Take photos, pick a category and drop a pin. GPS fills in the location, and you can fine-tune it on the map.",
  },
  {
    icon: ClipboardCheck,
    title: "Officials review it",
    description: "Authorities verify the report, set a priority and assign it to the department responsible.",
  },
  {
    icon: Wrench,
    title: "Track the repair",
    description: "Follow every status change, with official remarks and photos of the completed repair.",
  },
];

const authorityFeatures = [
  { icon: MapPinned, title: "Issues on a map", description: "See every report in your jurisdiction, filtered by priority and status." },
  { icon: ClipboardCheck, title: "Verify & assign", description: "Confirm or reject reports with a reason, then route them to a department." },
  { icon: History, title: "Full audit trail", description: "Every status change and administrative action is recorded with who and when." },
  { icon: BellRing, title: "Citizens kept informed", description: "Reporters and followers are notified as their issue moves forward." },
];

export default function HomePage() {
  return (
    <main>
      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative overflow-hidden border-b bg-surface">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background-image:radial-gradient(color-mix(in_oklch,var(--brand)_10%,transparent)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-7">
            <span className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <span className="size-1.5 rounded-full bg-highlight" aria-hidden />
              Community road reporting
            </span>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
              Report road damage. Track it until it&apos;s fixed.
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground text-pretty">
              Civix lets you report potholes and road hazards with photos and an exact location, see
              what others have reported nearby, and follow each repair from first report to resolution.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" className="h-11 px-5">
                <Link href="/report">
                  <Camera aria-hidden /> Report an issue
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-11 bg-background px-5">
                <Link href="/issues">
                  Explore reports <ArrowRight aria-hidden />
                </Link>
              </Button>
              <TryDemoButton size="lg" variant="ghost" className="h-11 px-5">
                Try the demo
              </TryDemoButton>
            </div>
          </div>

          <ExampleReportCard />
        </div>
      </section>

      {/* ── How it works ──────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHeading
          eyebrow="How it works"
          title="From a photo to a fixed road"
          description="Three steps, and you can follow the whole way through."
        />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <li key={title} className="relative rounded-xl border bg-surface p-6">
              <div className="flex items-center justify-between">
                <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="font-mono text-sm text-muted-foreground/70">0{index + 1}</span>
              </div>
              <h3 className="mt-5 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{description}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Priority alerts ───────────────────────────────── */}
      <section className="border-y bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <SectionHeading
            eyebrow="Priority alerts"
            title="The most dangerous roads get attention first"
            description="Officials classify each verified location so repairs can be planned by urgency. Priority is separate from status: a verified issue can still be a red alert."
          />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PRIORITY_ORDER.map((priority) => {
              const meta = PRIORITY_META[priority];
              return (
                <div key={priority} className="overflow-hidden rounded-xl border bg-background">
                  <div className={cn("h-1", meta.dotClassName)} aria-hidden />
                  <div className="space-y-4 p-6">
                    <PriorityBadge priority={priority} />
                    <p className="font-medium">{meta.description}</p>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      {meta.examples.map((example) => (
                        <li key={example} className="flex gap-2">
                          <span className={cn("mt-2 size-1 shrink-0 rounded-full", meta.dotClassName)} aria-hidden />
                          {example}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Lifecycle / transparency ──────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHeading
          eyebrow="Transparent by design"
          title="Every step is on the record"
          description="Status changes are never overwritten. Each one records who made it, when, and why, and anyone can read the full timeline."
        />
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STATUS_LIFECYCLE.map((status, index) => (
            <li key={status} className="relative rounded-xl border bg-surface p-5">
              {index < STATUS_LIFECYCLE.length - 1 && (
                <ArrowRight
                  className="absolute top-1/2 -right-3.5 z-10 hidden size-5 -translate-y-1/2 rounded-full border bg-background p-0.5 text-muted-foreground lg:block"
                  aria-hidden
                />
              )}
              <StatusBadge status={status} size="sm" />
              <p className="mt-3 text-sm text-muted-foreground">{STATUS_META[status].description}</p>
            </li>
          ))}
        </ol>
        <p className="mt-6 text-sm text-muted-foreground">
          Reports can also be <StatusBadge status="REJECTED" size="sm" className="mx-1 align-middle" /> with a
          stated reason, or <StatusBadge status="REOPENED" size="sm" className="mx-1 align-middle" /> if a repair
          didn&apos;t hold.
        </p>
      </section>

      {/* ── For authorities ───────────────────────────────── */}
      <section className="bg-brand text-brand-foreground">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
          <div className="space-y-4">
            <p className="text-sm font-medium text-highlight">For local authorities</p>
            <h2 className="text-3xl font-semibold tracking-tight text-balance">
              A shared view of road damage across your jurisdiction
            </h2>
            <p className="text-brand-foreground/75">
              A dedicated dashboard for verifying reports, prioritising dangerous locations and managing repairs
              through to resolution.
            </p>
            <p className="flex items-start gap-2 text-sm text-brand-foreground/60">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              Official accounts are created by platform administrators, never by self sign-up.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {authorityFeatures.map(({ icon: Icon, title, description }) => (
              <div key={title} className="rounded-xl border border-white/10 bg-white/5 p-5">
                <Icon className="size-5 text-highlight" aria-hidden />
                <h3 className="mt-4 font-medium">{title}</h3>
                <p className="mt-1.5 text-sm text-brand-foreground/70">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ─────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border bg-surface p-8 sm:p-10 md:flex-row md:items-center">
          <div className="space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight">Seen a damaged road today?</h2>
            <p className="text-muted-foreground">It takes about a minute to report, and your report helps everyone who uses that road.</p>
          </div>
          <Button asChild size="lg" className="h-11 px-5">
            <Link href="/report">
              Report an issue <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="max-w-2xl space-y-3">
      <p className="text-sm font-medium text-primary">{eyebrow}</p>
      <h2 className="text-3xl font-semibold tracking-tight text-balance">{title}</h2>
      <p className="text-muted-foreground text-pretty">{description}</p>
    </div>
  );
}

/** Illustrative card in the hero. Clearly labelled as an example, not real data. */
function ExampleReportCard() {
  const timeline = [
    { status: "WORK_IN_PROGRESS" as const, note: "Repair crew on site", when: "Today" },
    { status: "VERIFIED" as const, note: "Confirmed by Road Department", when: "2 days ago" },
    { status: "PENDING_VERIFICATION" as const, note: "Reported with 3 photos", when: "4 days ago" },
  ];

  return (
    <figure className="relative mx-auto w-full max-w-md" aria-label="Example of a road damage report">
      <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-primary/10 via-highlight/10 to-transparent blur-2xl" aria-hidden />
      <div className="overflow-hidden rounded-2xl border bg-background shadow-xl shadow-primary/5">
        {/* Stylised road "photo" drawn with CSS: no stock imagery */}
        <div className="relative h-44 bg-[linear-gradient(160deg,oklch(0.42_0.01_260),oklch(0.3_0.01_260))]" aria-hidden>
          <div className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 [background-image:linear-gradient(90deg,oklch(0.9_0.12_90)_50%,transparent_50%)] [background-size:40px_4px] opacity-70" />
          <div className="absolute top-[58%] left-[30%] h-10 w-24 rounded-[50%] bg-[radial-gradient(ellipse_at_center,oklch(0.18_0.01_260)_40%,oklch(0.26_0.01_260)_75%,transparent_76%)]" />
          <div className="absolute top-[22%] left-[62%] h-6 w-12 rounded-[50%] bg-[radial-gradient(ellipse_at_center,oklch(0.2_0.01_260)_40%,transparent_72%)]" />
          <span className="absolute top-3 left-3 rounded-md bg-black/45 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
            Example
          </span>
        </div>
        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status="WORK_IN_PROGRESS" size="sm" />
            <PriorityBadge priority="RED" size="sm" />
          </div>
          <div className="space-y-1">
            <p className="font-semibold">Deep potholes near the school bus stop</p>
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="size-3.5" aria-hidden /> Sample Road, Ward 12
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <ChevronUp className="size-4" aria-hidden /> 48 upvotes
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="size-3.5" aria-hidden /> 9 comments
            </span>
          </div>
          <ol className="space-y-3 border-t pt-4">
            {timeline.map(({ status, note, when }, index) => {
              const Icon = STATUS_META[status].icon;
              return (
                <li key={status} className="flex gap-3 text-sm">
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full border",
                      index === 0 ? STATUS_META[status].className : "bg-muted text-muted-foreground",
                    )}
                  >
                    <Icon className="size-3" aria-hidden />
                  </span>
                  <div className="flex min-w-0 flex-1 justify-between gap-2">
                    <span className={cn("truncate", index > 0 && "text-muted-foreground")}>{note}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{when}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
      <figcaption className="sr-only">An example report showing photos, status, priority and a status timeline.</figcaption>
    </figure>
  );
}
