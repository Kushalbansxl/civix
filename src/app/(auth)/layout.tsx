import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/components/brand/logo";

const highlights = [
  "Report road damage with photos and an exact map location",
  "See what's already been reported near you, and upvote it",
  "Follow every report from submission to repair",
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-svh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden bg-primary p-10 text-primary-foreground lg:flex lg:flex-col">
        {/* Subtle road-grid texture */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(white_1px,transparent_1px),linear-gradient(90deg,white_1px,transparent_1px)] [background-size:48px_48px]"
        />
        <Logo inverted className="relative" />
        <div className="relative mt-auto max-w-md space-y-6">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Safer roads start with the people who drive, ride and walk them.
          </h2>
          <ul className="space-y-3 text-sm text-primary-foreground/80">
            {highlights.map((item) => (
              <li key={item} className="flex gap-3">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sky-300" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <main className="flex flex-col px-4 py-8 sm:px-8">
        <Logo className="lg:hidden" />
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
