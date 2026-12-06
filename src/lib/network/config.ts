import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { ActiveCellId, CellConfig } from "../wall-config.ts";
import { isActiveCellId } from "../wall-config.ts";
import { normalizeCells } from "../wall-normalize.ts";
import type { NetworkRouteIndex } from "./routes.ts";
import { isReservedSlug, normalizeSlug } from "./slug.ts";
import { parseTheme, type ThemeId } from "./themes.ts";

const MAX_FILE = 1_500_000;

export type NetworkConfig = {
  version: 1;
  name: string;
  defaultStation: string;
  stations: string[];
  aliases: Record<string, string>;
};

export type StationConfig = {
  version: 1;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  theme: ThemeId;
  channels: string[];
};

export type ChannelConfig = {
  version: 1;
  slug: string;
  title: string;
  description: string;
  theme: ThemeId;
  featured: ActiveCellId;
  /** Optional still image for the station tile. Empty means a drawn poster. */
  poster: string;
  /**
   * Station tiles are posters in this release.
   * `live` is reserved for a later preview and is stored, not played.
   */
  preview: "poster" | "live";
  cells: Record<ActiveCellId, CellConfig>;
};

export type ConfigFailure = { ok: false; error: string };
export type ConfigSuccess<T> = { ok: true; value: T };
export type ConfigResult<T> = ConfigSuccess<T> | ConfigFailure;

export function resolveDataDir(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd()): string {
  if (env.SIXTEEN_DATA_DIR) return env.SIXTEEN_DATA_DIR;
  if (env.VERCEL || env.AWS_LAMBDA_FUNCTION_NAME) return join(tmpdir(), "sixteen");
  return join(cwd, "data", "sixteen");
}

export function resolveSeedDir(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd()): string {
  return env.SIXTEEN_SEED_DIR || join(cwd, "config", "seed");
}

function fail(error: string): ConfigFailure {
  return { ok: false, error };
}

function readText(path: string, label: string): ConfigResult<string> {
  try {
    if (!existsSync(path)) return fail(`${label} is missing (${path}).`);
    const text = readFileSync(path, "utf8");
    if (text.length > MAX_FILE) return fail(`${label} is too large to load.`);
    return { ok: true, value: text };
  } catch (error) {
    const message = error instanceof Error ? error.message : "unreadable";
    return fail(`${label} could not be read (${message}).`);
  }
}

function parseJson(text: string, label: string): ConfigResult<unknown> {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch (error) {
    const message = error instanceof Error ? error.message : "invalid JSON";
    return fail(`${label} is not valid JSON (${message}). Fix the file and reload. The process is still running.`);
  }
}

function asRecord(value: unknown, label: string): ConfigResult<Record<string, unknown>> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return fail(`${label} must be a JSON object.`);
  }
  return { ok: true, value: value as Record<string, unknown> };
}

function textField(record: Record<string, unknown>, key: string, fallback: string, max: number): string {
  const value = record[key];
  if (typeof value !== "string") return fallback;
  return value.slice(0, max);
}

function copyTreeMissing(src: string, dest: string) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) copyTreeMissing(from, to);
    else if (!existsSync(to)) copyFileSync(from, to);
  }
}

/**
 * Copy the packaged seed into the data directory only when `network.json`
 * is absent. Existing files are never replaced, so an upgrade or a later
 * boot cannot clobber an admin's edits. Deleting one channel file does not
 * resurrect it while `network.json` remains.
 */
export function seedIfAbsent(dataDir: string, seedDir: string): { seeded: boolean } {
  if (existsSync(join(dataDir, "network.json"))) return { seeded: false };
  if (!existsSync(join(seedDir, "network.json"))) return { seeded: false };
  copyTreeMissing(seedDir, dataDir);
  return { seeded: true };
}

export function loadNetwork(dataDir: string): ConfigResult<NetworkConfig> {
  const label = "network.json";
  const text = readText(join(dataDir, "network.json"), label);
  if (!text.ok) return text;
  const json = parseJson(text.value, label);
  if (!json.ok) return json;
  const record = asRecord(json.value, label);
  if (!record.ok) return record;
  const stations = Array.isArray(record.value.stations)
    ? record.value.stations.map((item) => (typeof item === "string" ? normalizeSlug(item) : null)).filter((item): item is string => Boolean(item))
    : [];
  const aliases: Record<string, string> = {};
  const rawAliases = record.value.aliases;
  if (rawAliases && typeof rawAliases === "object" && !Array.isArray(rawAliases)) {
    for (const [key, value] of Object.entries(rawAliases)) {
      const from = normalizeSlug(key);
      const to = typeof value === "string" ? normalizeSlug(value) : null;
      if (from && to) aliases[from] = to;
    }
  }
  const defaultStation = normalizeSlug(textField(record.value, "defaultStation", stations[0] ?? "", 64)) ?? stations[0] ?? "";
  return {
    ok: true,
    value: {
      version: 1,
      name: textField(record.value, "name", "Sixteen", 80) || "Sixteen",
      defaultStation,
      stations,
      aliases,
    },
  };
}

export function loadStation(dataDir: string, slug: string): ConfigResult<StationConfig> {
  const safe = normalizeSlug(slug);
  if (!safe) return fail(`Station slug “${slug}” is not allowed.`);
  const label = `stations/${safe}.json`;
  const text = readText(join(dataDir, "stations", `${safe}.json`), label);
  if (!text.ok) return text;
  const json = parseJson(text.value, label);
  if (!json.ok) return json;
  const record = asRecord(json.value, label);
  if (!record.ok) return record;
  const channels = Array.isArray(record.value.channels)
    ? record.value.channels
        .map((item) => (typeof item === "string" ? normalizeSlug(item) : null))
        .filter((item): item is string => Boolean(item && !isReservedSlug(item)))
    : [];
  return {
    ok: true,
    value: {
      version: 1,
      slug: safe,
      title: textField(record.value, "title", safe, 80) || safe,
      subtitle: textField(record.value, "subtitle", "", 120),
      description: textField(record.value, "description", "", 400),
      theme: parseTheme(record.value.theme),
      channels,
    },
  };
}

export function loadChannel(dataDir: string, slug: string): ConfigResult<ChannelConfig> {
  const safe = normalizeSlug(slug);
  if (!safe) return fail(`Channel slug “${slug}” is not allowed.`);
  const label = `channels/${safe}.json`;
  const text = readText(join(dataDir, "channels", `${safe}.json`), label);
  if (!text.ok) return text;
  const json = parseJson(text.value, label);
  if (!json.ok) return json;
  const record = asRecord(json.value, label);
  if (!record.ok) return record;
  let cells: Record<ActiveCellId, CellConfig>;
  try {
    cells = normalizeCells(record.value.cells);
  } catch (error) {
    const message = error instanceof Error ? error.message : "invalid cells";
    return fail(`${label} has no usable wall (${message}).`);
  }
  const featuredRaw = Number(record.value.featured);
  const featured = isActiveCellId(featuredRaw) ? featuredRaw : 6;
  const preview = record.value.preview === "live" ? "live" : "poster";
  return {
    ok: true,
    value: {
      version: 1,
      slug: safe,
      title: textField(record.value, "title", textField(record.value, "name", safe, 80), 80) || safe,
      description: textField(record.value, "description", "", 400),
      theme: parseTheme(record.value.theme),
      featured,
      poster: textField(record.value, "poster", "", 2000),
      preview,
      cells,
    },
  };
}

export function routeIndex(network: NetworkConfig, dataDir: string): ConfigResult<NetworkRouteIndex> {
  const channels: Record<string, string[]> = {};
  for (const slug of network.stations) {
    const station = loadStation(dataDir, slug);
    if (!station.ok) return station;
    channels[slug] = station.value.channels;
  }
  return {
    ok: true,
    value: {
      stations: network.stations,
      aliases: network.aliases,
      channels,
    },
  };
}

function writeJsonAtomic(path: string, value: unknown) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, `${JSON.stringify(value, null, 2)}\n`);
  renameSync(tmp, path);
}

export function saveNetwork(dataDir: string, network: NetworkConfig) {
  writeJsonAtomic(join(dataDir, "network.json"), network);
}

export function saveStation(dataDir: string, station: StationConfig) {
  const slug = normalizeSlug(station.slug);
  if (!slug || isReservedSlug(slug)) throw new Error("That station address is reserved or invalid.");
  const channels = station.channels
    .map((item) => normalizeSlug(item))
    .filter((item): item is string => Boolean(item && !isReservedSlug(item)));
  const unique: string[] = [];
  for (const channel of channels) {
    if (!unique.includes(channel)) unique.push(channel);
  }
  if (unique.length > 24) throw new Error("A station can list at most 24 channels.");
  const next: StationConfig = {
    version: 1,
    slug,
    title: station.title.trim().slice(0, 80) || slug,
    subtitle: station.subtitle.trim().slice(0, 120),
    description: station.description.trim().slice(0, 400),
    theme: parseTheme(station.theme),
    channels: unique,
  };
  writeJsonAtomic(join(dataDir, "stations", `${slug}.json`), next);
  const network = loadNetwork(dataDir);
  if (network.ok && !network.value.stations.includes(slug)) {
    saveNetwork(dataDir, { ...network.value, stations: [...network.value.stations, slug] });
  }
  for (const channel of unique) {
    const existing = loadChannel(dataDir, channel);
    if (!existing.ok && existing.error.includes("is missing")) {
      const cells = normalizeCells({});
      saveChannel(dataDir, {
        version: 1,
        slug: channel,
        title: channel,
        description: "",
        theme: next.theme,
        featured: 6,
        poster: "",
        preview: "poster",
        cells,
      });
    }
  }
  return next;
}

export function saveChannel(dataDir: string, channel: ChannelConfig) {
  const slug = normalizeSlug(channel.slug);
  if (!slug || isReservedSlug(slug)) throw new Error("That channel address is reserved or invalid.");
  const cells = normalizeCells(channel.cells);
  const featured = isActiveCellId(channel.featured) ? channel.featured : 6;
  const next: ChannelConfig = {
    version: 1,
    slug,
    title: channel.title.trim().slice(0, 80) || slug,
    description: channel.description.trim().slice(0, 400),
    theme: parseTheme(channel.theme),
    featured,
    poster: channel.poster.trim().slice(0, 2000),
    preview: channel.preview === "live" ? "live" : "poster",
    cells,
  };
  const path = join(dataDir, "channels", `${slug}.json`);
  let base: Record<string, unknown> = {};
  if (existsSync(path)) {
    try {
      const parsed = JSON.parse(readFileSync(path, "utf8")) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) base = parsed as Record<string, unknown>;
    } catch {
      base = {};
    }
  }
  writeJsonAtomic(path, {
    ...base,
    version: 1,
    name: "sixteen",
    slug: next.slug,
    title: next.title,
    description: next.description,
    theme: next.theme,
    featured: next.featured,
    poster: next.poster,
    preview: next.preview,
    cells: next.cells,
  });
  return next;
}

export function themeForPath(dataDir: string, pathname: string): ThemeId {
  const parts = pathname.split("/").filter(Boolean);
  if (parts.length === 0 || parts.length > 2) return "default";
  const stationSlug = normalizeSlug(parts[0] ?? "");
  if (!stationSlug) return "default";
  const network = loadNetwork(dataDir);
  if (!network.ok) return "default";
  const canonical = network.value.aliases[stationSlug] ?? stationSlug;
  if (!network.value.stations.includes(canonical)) return "default";
  const station = loadStation(dataDir, canonical);
  if (!station.ok) return "default";
  if (parts.length === 1) return station.value.theme;
  const channelSlug = normalizeSlug(parts[1] ?? "");
  if (!channelSlug || !station.value.channels.includes(channelSlug)) return station.value.theme;
  const channel = loadChannel(dataDir, channelSlug);
  if (!channel.ok) return station.value.theme;
  return channel.value.theme === "default" ? station.value.theme : channel.value.theme;
}

export function ensureNetworkReady(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd()) {
  const dataDir = resolveDataDir(env, cwd);
  const seedDir = resolveSeedDir(env, cwd);
  seedIfAbsent(dataDir, seedDir);
  return dataDir;
}
