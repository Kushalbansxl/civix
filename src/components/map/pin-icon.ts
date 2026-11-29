import L from "leaflet";

/**
 * Our map pin, shared by every Leaflet map. A custom HTML pin avoids
 * Leaflet's default marker images, which break under bundlers.
 * Browser-only (Leaflet needs `window`): import it only from Leaflet files.
 */
export const pinIcon = L.divIcon({
  className: "",
  iconSize: [32, 42],
  iconAnchor: [16, 40],
  html: `<svg width="32" height="42" viewBox="0 0 32 42" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 3px 4px rgb(0 0 0 / .3))">
    <path d="M16 1C8.3 1 2 7.2 2 14.9 2 25.3 16 41 16 41s14-15.7 14-26.1C30 7.2 23.7 1 16 1Z" fill="oklch(0.32 0.09 262)" stroke="white" stroke-width="2"/>
    <circle cx="16" cy="15" r="5.5" fill="white"/></svg>`,
});
