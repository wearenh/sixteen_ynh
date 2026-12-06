import type { EmbedOptions } from "./media.ts";

/** The program window. The only cell that may play sound. */
export const CENTER_CELL_ID = 6;

export const CENTER_SOUND_KEY = "sixteen-center-sound";

export type PlaybackPolicy = {
  /** Every player starts muted, including the center. */
  startMuted: true;
  /** YouTube/Vimeo control bar. Off everywhere except the center, so side cells cannot be unmuted. */
  controls: boolean;
  /** Our unmute button. Only the center program cell. */
  unmuteControl: boolean;
  jsapi: boolean;
};

export function playbackPolicy(cellId: number): PlaybackPolicy {
  const center = cellId === CENTER_CELL_ID;
  return {
    startMuted: true,
    controls: center,
    unmuteControl: center,
    jsapi: center,
  };
}

export function embedOptionsForCell(
  cellId: number,
  cell: { loop?: boolean; autoplay?: boolean },
  origin?: string,
): EmbedOptions {
  const policy = playbackPolicy(cellId);
  return {
    muted: true,
    loop: cell.loop,
    autoplay: cell.autoplay,
    controls: policy.controls,
    jsapi: policy.jsapi,
    origin: policy.jsapi ? origin : undefined,
  };
}

export function readCenterSound(): boolean {
  try {
    return sessionStorage.getItem(CENTER_SOUND_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeCenterSound(on: boolean) {
  try {
    sessionStorage.setItem(CENTER_SOUND_KEY, on ? "1" : "0");
  } catch {
    /* private mode */
  }
}

export function youtubeCommand(func: "unMute" | "mute" | "playVideo") {
  return JSON.stringify({ event: "command", func, args: [] });
}
