import type { ActiveCellId } from "../wall-config.ts";

/**
 * Where channel tiles sit on a station wall.
 * The first channel is the center program (cell 6). Later channels fill the
 * top row, then the bottom row, then the two side frames.
 * A station can list more than 11 channels; extras are `overflow` and are
 * not given a tile (the guide can still name them). Live previews are not
 * a slot property — tiles are posters until a later release.
 */
export const STATION_SLOT_ORDER: readonly ActiveCellId[] = [6, 1, 2, 3, 4, 13, 14, 15, 16, 5, 8];

export type SlotAssignment = {
  slots: Partial<Record<ActiveCellId, string>>;
  overflow: string[];
};

export function assignStationSlots(channels: readonly string[]): SlotAssignment {
  const slots: Partial<Record<ActiveCellId, string>> = {};
  const overflow: string[] = [];
  channels.forEach((slug, index) => {
    const cell = STATION_SLOT_ORDER[index];
    if (!cell) overflow.push(slug);
    else slots[cell] = slug;
  });
  return { slots, overflow };
}
