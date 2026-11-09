import Link from "next/link";
import { MapPinned } from "lucide-react";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  /** Use on dark (navy) surfaces. */
  inverted?: boolean;
  href?: string;
};

export function Logo({ className, inverted = false, href = "/" }: LogoProps) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2 font-semibold tracking-tight", className)}
    >
      <span
        className={cn(
          "grid size-8 place-items-center rounded-lg",
          inverted ? "bg-white/10 text-white ring-1 ring-white/20" : "bg-primary text-primary-foreground",
        )}
      >
        <MapPinned className="size-4" aria-hidden />
      </span>
      <span className={cn("text-lg", inverted && "text-white")}>Roadeport</span>
    </Link>
  );
}
