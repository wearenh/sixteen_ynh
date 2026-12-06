export const THEMES = ["default", "retro-1980s"] as const;
export type ThemeId = (typeof THEMES)[number];

export function parseTheme(value: unknown): ThemeId {
  return value === "retro-1980s" ? "retro-1980s" : "default";
}

export function isThemeId(value: unknown): value is ThemeId {
  return value === "default" || value === "retro-1980s";
}
