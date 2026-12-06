import { isReservedSlug, normalizeSlug } from "./slug.ts";

export const PERMANENT_REDIRECT = 301;

export type NetworkRouteIndex = {
  stations: readonly string[];
  /** alias slug → canonical station slug */
  aliases: Record<string, string>;
  /** station slug → channel slugs published on that station */
  channels: Record<string, readonly string[]>;
};

export type RouteDecision =
  | { type: "redirect"; to: string; status: typeof PERMANENT_REDIRECT }
  | { type: "station"; slug: string }
  | { type: "channel"; station: string; channel: string }
  | { type: "not-found" };

export function stationPath(slug: string): string {
  return `/${slug}`;
}

export function channelPath(station: string, channel: string): string {
  return `/${station}/${channel}`;
}

/**
 * Trailing slashes are not canonical. `/1980/` → `/1980`.
 * The path is expected to be pathname only, no query or hash.
 */
export function redirectForTrailingSlash(pathname: string): string | null {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    const trimmed = pathname.replace(/\/+$/, "");
    return trimmed || "/";
  }
  return null;
}

function redirect(to: string): RouteDecision {
  return { type: "redirect", to, status: PERMANENT_REDIRECT };
}

/**
 * Decide what `/<station>` or `/<station>/<channel>` should do.
 * Upper case and aliases permanently redirect to the canonical path.
 * Unknown slugs are not found. Reserved segments are not stations.
 */
export function resolveStationRoute(
  stationParam: string,
  channelParam: string | undefined,
  network: NetworkRouteIndex,
): RouteDecision {
  const stationRaw = stationParam.trim();
  const station = normalizeSlug(stationRaw);
  if (!station || isReservedSlug(station)) return { type: "not-found" };

  const aliasTarget = network.aliases[station];
  if (aliasTarget && normalizeSlug(aliasTarget) && network.stations.includes(aliasTarget)) {
    const channel = channelParam === undefined ? undefined : normalizeSlug(channelParam);
    if (channelParam !== undefined && !channel) return { type: "not-found" };
    return redirect(channel ? channelPath(aliasTarget, channel) : stationPath(aliasTarget));
  }

  if (!network.stations.includes(station)) return { type: "not-found" };

  if (stationRaw !== station) {
    const channel = channelParam === undefined ? undefined : normalizeSlug(channelParam);
    if (channelParam !== undefined && !channel) return { type: "not-found" };
    return redirect(channel ? channelPath(station, channel) : stationPath(station));
  }

  if (channelParam === undefined) return { type: "station", slug: station };

  const channelRaw = channelParam.trim();
  const channel = normalizeSlug(channelRaw);
  if (!channel || isReservedSlug(channel)) return { type: "not-found" };

  const published = network.channels[station] ?? [];
  if (!published.includes(channel)) return { type: "not-found" };

  if (channelRaw !== channel) return redirect(channelPath(station, channel));
  return { type: "channel", station, channel };
}
