/** Path segments that already belong to the app. A station slug cannot use them. */
export const RESERVED_SLUGS = new Set([
  "tv",
  "admin",
  "api",
  "assets",
  "fonts",
  "__grok",
  "favicon.ico",
]);

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizeSlug(raw: string): string | null {
  let value = raw.trim().toLowerCase();
  try {
    value = decodeURIComponent(value);
  } catch {
    return null;
  }
  value = value.trim().toLowerCase();
  if (!value || value.length > 64) return null;
  if (!SLUG.test(value)) return null;
  return value;
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug);
}

/** "Retro Flashback" → "retro-flashback". Returns null when the result is not a slug. */
export function slugifyName(name: string): string | null {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return normalizeSlug(slug);
}
