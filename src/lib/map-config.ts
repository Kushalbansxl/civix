/**
 * Map tiles. Defaults to OpenStreetMap's public tiles, which are fine for
 * development and low traffic (attribution required). For production
 * traffic, point these at a tile provider via env vars — no code change.
 */
export const MAP_TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL ?? "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

export const MAP_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ??
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
