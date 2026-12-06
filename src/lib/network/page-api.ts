import { createServerFn } from "@tanstack/react-start";
import type { ActiveCellId, CellConfig } from "@/lib/wall-config";
import type { ThemeId } from "@/lib/network/themes";

export type ChannelSummary = {
  slug: string;
  title: string;
  description: string;
  featured: ActiveCellId;
  featuredLabel: string;
  poster: string;
  preview: "poster" | "live";
};

export type StationPageData = {
  ok: true;
  redirect?: string;
  notFound?: boolean;
  networkName?: string;
  station?: {
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    theme: ThemeId;
    channels: string[];
  };
  channels?: ChannelSummary[];
};

export type ChannelPageData = {
  ok: true;
  redirect?: string;
  notFound?: boolean;
  station?: {
    slug: string;
    title: string;
    subtitle: string;
    theme: ThemeId;
  };
  channel?: {
    slug: string;
    title: string;
    description: string;
    theme: ThemeId;
    featured: ActiveCellId;
    cells: Record<ActiveCellId, CellConfig>;
  };
};

export type PageFailure = { ok: false; error: string };

export const getStationPage = createServerFn({ method: "GET" })
  .validator((data: { station: string }) => data)
  .handler(async ({ data }): Promise<StationPageData | PageFailure> => {
    const { ensureNetworkReady, loadNetwork, loadStation, loadChannel, routeIndex } = await import(
      "@/lib/network/config"
    );
    const { resolveStationRoute } = await import("@/lib/network/routes");
    const dataDir = ensureNetworkReady();
    const network = loadNetwork(dataDir);
    if (!network.ok) return { ok: false, error: network.error };
    const index = routeIndex(network.value, dataDir);
    if (!index.ok) return { ok: false, error: index.error };
    const decision = resolveStationRoute(data.station, undefined, index.value);
    if (decision.type === "redirect") return { ok: true, redirect: decision.to };
    if (decision.type !== "station") return { ok: true, notFound: true };
    const station = loadStation(dataDir, decision.slug);
    if (!station.ok) return { ok: false, error: station.error };
    const channels: ChannelSummary[] = [];
    for (const slug of station.value.channels) {
      const channel = loadChannel(dataDir, slug);
      if (!channel.ok) return { ok: false, error: channel.error };
      const featuredCell = channel.value.cells[channel.value.featured];
      channels.push({
        slug: channel.value.slug,
        title: channel.value.title,
        description: channel.value.description,
        featured: channel.value.featured,
        featuredLabel: featuredCell?.label ?? "",
        poster: channel.value.poster,
        preview: channel.value.preview,
      });
    }
    return {
      ok: true,
      networkName: network.value.name,
      station: {
        slug: station.value.slug,
        title: station.value.title,
        subtitle: station.value.subtitle,
        description: station.value.description,
        theme: station.value.theme,
        channels: station.value.channels,
      },
      channels,
    };
  });

export const getChannelPage = createServerFn({ method: "GET" })
  .validator((data: { station: string; channel: string }) => data)
  .handler(async ({ data }): Promise<ChannelPageData | PageFailure> => {
    const { ensureNetworkReady, loadNetwork, loadStation, loadChannel, routeIndex } = await import(
      "@/lib/network/config"
    );
    const { resolveStationRoute } = await import("@/lib/network/routes");
    const dataDir = ensureNetworkReady();
    const network = loadNetwork(dataDir);
    if (!network.ok) return { ok: false, error: network.error };
    const index = routeIndex(network.value, dataDir);
    if (!index.ok) return { ok: false, error: index.error };
    const decision = resolveStationRoute(data.station, data.channel, index.value);
    if (decision.type === "redirect") return { ok: true, redirect: decision.to };
    if (decision.type !== "channel") return { ok: true, notFound: true };
    const station = loadStation(dataDir, decision.station);
    if (!station.ok) return { ok: false, error: station.error };
    const channel = loadChannel(dataDir, decision.channel);
    if (!channel.ok) return { ok: false, error: channel.error };
    const theme = channel.value.theme === "default" ? station.value.theme : channel.value.theme;
    return {
      ok: true,
      station: {
        slug: station.value.slug,
        title: station.value.title,
        subtitle: station.value.subtitle,
        theme: station.value.theme,
      },
      channel: {
        slug: channel.value.slug,
        title: channel.value.title,
        description: channel.value.description,
        theme,
        featured: channel.value.featured,
        cells: channel.value.cells,
      },
    };
  });
