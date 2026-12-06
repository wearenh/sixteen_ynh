import {
  type ActiveCellId,
  type CellConfig,
  type CellType,
  cloneDefaults,
  isActiveCellId,
} from "./wall-config.ts";

const CELL_TYPES = new Set<CellType>(["video", "iframe", "image", "html", "clock", "board", "prices"]);

export function normalizeCells(input: unknown): Record<ActiveCellId, CellConfig> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("A wall needs its cells.");
  }
  const cells = cloneDefaults();
  for (const [key, value] of Object.entries(input as Record<string, CellConfig>)) {
    const id = Number(key);
    if (!isActiveCellId(id) || !value || typeof value !== "object") continue;
    const type = CELL_TYPES.has(value.type) ? value.type : cells[id].type;
    cells[id] = {
      ...cells[id],
      ...value,
      id,
      type,
      label: String(value.label ?? cells[id].label).slice(0, 48),
      src: value.src ? String(value.src).slice(0, 4000) : value.src,
      html: value.html ? String(value.html).slice(0, 100_000) : value.html,
      symbols: value.symbols ? String(value.symbols).slice(0, 240) : value.symbols,
    };
  }
  if (JSON.stringify(cells).length > 500_000) throw new Error("That wall is too large to save.");
  return cells;
}
