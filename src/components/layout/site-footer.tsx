import Link from "next/link";
import { Logo } from "@/components/brand/logo";

const columns = [
  {
    title: "Citizens",
    links: [
      { href: "/report", label: "Report an issue" },
      { href: "/issues", label: "Explore issues" },
      { href: "/map", label: "Issue map" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Create account" },
      { href: "/my-reports", label: "My reports" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-sm text-sm text-muted-foreground">
            A community platform for reporting road damage and following repairs in the open.
          </p>
        </div>
        {columns.map((column) => (
          <div key={column.title} className="space-y-3">
            <h2 className="text-sm font-medium">{column.title}</h2>
            <ul className="space-y-2 text-sm">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-muted-foreground transition-colors hover:text-foreground">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t">
        {/* Business rule 15: never imply an official government filing. */}
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-muted-foreground sm:px-6">
          Civix is an independent civic platform. A report submitted here is not an official complaint to a
          government body unless your local authority has joined Civix and is reviewing reports on it.
        </p>
      </div>
    </footer>
  );
}
