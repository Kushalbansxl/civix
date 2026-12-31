import L from "leaflet";
import type { Priority } from "@/generated/prisma/enums";

/** Colour AND symbol (Decision M2), so nobody has to tell red from green. */
export const PRIORITY_PIN: Record<Priority | "NONE", { color: string; symbol: string }> = {
  RED: { color: "var(--priority-red)", symbol: "!!" },
  YELLOW: { color: "var(--priority-yellow)", symbol: "!" },
  GREEN: { color: "var(--priority-green)", symbol: "•" },
  NONE: { color: "var(--muted-foreground)", symbol: "?" },
};

/** Browser-only, like pin-icon.ts. The text is fixed here, never user input. */
export function priorityPinIcon(priority: Priority | null): L.DivIcon {
  const { color, symbol } = PRIORITY_PIN[priority ?? "NONE"];
  return L.divIcon({
    className: "",
    iconSize: [28, 36],
    iconAnchor: [14, 34],
    html: `<svg width="28" height="36" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 2px 3px rgb(0 0 0 / .35))">
      <path d="M16 1C8.3 1 2 7.2 2 14.9 2 25.3 16 41 16 41s14-15.7 14-26.1C30 7.2 23.7 1 16 1Z" style="fill:${color}" stroke="white" stroke-width="2"/>
      <text x="16" y="20.5" text-anchor="middle" font-size="15" font-weight="700" fill="white">${symbol}</text></svg>`,
  });
}
