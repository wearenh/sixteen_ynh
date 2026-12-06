import type { EmbedOptions } from "./media.ts";

export const PLAYER_FRAME = "iframe[data-sixteen-player]";
export const PLAYER_VIDEO = "video[data-sixteen-player]";

export type PlaybackPolicy = {
  /** Browsers only autoplay when the player starts muted. */
  startMuted: true;
  autoplay: true;
  /** YouTube's own control bar, on every video. */
  controls: true;
  /** So the remote can mute and pause every player. */
  jsapi: true;
};

export function playbackPolicy(): PlaybackPolicy {
  return { startMuted: true, autoplay: true, controls: true, jsapi: true };
}

export function embedOptionsForCell(
  cell: { loop?: boolean },
  origin?: string,
): EmbedOptions {
  const policy = playbackPolicy();
  return {
    muted: policy.startMuted,
    autoplay: policy.autoplay,
    loop: cell.loop,
    controls: policy.controls,
    jsapi: policy.jsapi,
    origin,
  };
}

export type PlayerCommand = "mute" | "unMute" | "playVideo" | "pauseVideo";

export function youtubeCommand(func: PlayerCommand) {
  return JSON.stringify({ event: "command", func, args: [] });
}

type PlayerMessage = { event?: string; info?: number | { playerState?: number } };

function playerState(data: PlayerMessage | null): number | undefined {
  const info = data?.info;
  if (typeof info === "number") return info;
  return info?.playerState;
}

/**
 * Ask a YouTube iframe to start muted, and mark `data-autoplay` when it
 * reports playback or when it never does. Returns a cleanup.
 */
export function watchAutoplay(iframe: HTMLIFrameElement, title: string) {
  let sawPlaying = false;
  const kick = () => {
    const target = iframe.contentWindow;
    if (!target) return;
    target.postMessage(JSON.stringify({ event: "listening", id: title }), "*");
    target.postMessage(youtubeCommand("mute"), "*");
    target.postMessage(youtubeCommand("playVideo"), "*");
  };
  const onMessage = (event: MessageEvent) => {
    if (event.source !== iframe.contentWindow) return;
    let data: PlayerMessage | null = null;
    if (typeof event.data === "string") {
      try {
        data = JSON.parse(event.data) as PlayerMessage;
      } catch {
        return;
      }
    } else if (event.data && typeof event.data === "object") {
      data = event.data as PlayerMessage;
    }
    if (playerState(data) === 1) {
      sawPlaying = true;
      iframe.dataset.autoplay = "playing";
    }
  };
  const onReady = (event: MessageEvent) => {
    onMessage(event);
    if (event.source !== iframe.contentWindow) return;
    let eventName = "";
    if (typeof event.data === "string") {
      try {
        eventName = String((JSON.parse(event.data) as PlayerMessage).event ?? "");
      } catch {
        eventName = "";
      }
    } else if (event.data && typeof event.data === "object") {
      eventName = String((event.data as PlayerMessage).event ?? "");
    }
    if (eventName === "onReady") kick();
  };
  window.addEventListener("message", onReady);
  const report = window.setTimeout(() => {
    if (!sawPlaying) iframe.dataset.autoplay = "failed";
  }, 8000);
  return () => {
    window.removeEventListener("message", onReady);
    window.clearTimeout(report);
  };
}

/** Tell every player on the page. Called from a click, so the browser treats it as a user gesture. */
export function commandPlayers(func: PlayerCommand) {
  const message = youtubeCommand(func);
  for (const iframe of document.querySelectorAll<HTMLIFrameElement>(PLAYER_FRAME)) {
    iframe.contentWindow?.postMessage(message, "*");
  }
  for (const video of document.querySelectorAll<HTMLVideoElement>(PLAYER_VIDEO)) {
    if (func === "mute") video.muted = true;
    if (func === "unMute") video.muted = false;
    if (func === "pauseVideo") video.pause();
    if (func === "playVideo") void video.play().catch(() => undefined);
  }
}
