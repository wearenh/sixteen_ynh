import { createFileRoute } from "@tanstack/react-router";
import { isActiveCellId } from "@/lib/wall-config";
import { parseTheme } from "@/lib/network/themes";

export const Route = createFileRoute("/api/admin/channels")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { requireAdmin, readJson } = await import("@/lib/network/admin-http");
        const auth = requireAdmin(request);
        if (!auth.ok) return auth.response;
        const body = await readJson(request);
        if (!body.ok) return body.response;
        const data = body.value;
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          return Response.json({ error: "A channel needs a slug and its cells." }, { status: 400 });
        }
        const record = data as Record<string, unknown>;
        const featured = Number(record.featured);
        try {
          const { ensureNetworkReady, saveChannel, loadChannel, loadStation, saveStation } = await import(
            "@/lib/network/config"
          );
          const dataDir = ensureNetworkReady();
          const slug = String(record.slug ?? "");
          const existing = loadChannel(dataDir, slug);
          const previous = existing.ok ? existing.value : null;
          const saved = saveChannel(dataDir, {
            version: 1,
            slug,
            title: typeof record.title === "string" ? record.title : (previous?.title ?? ""),
            description: typeof record.description === "string" ? record.description : (previous?.description ?? ""),
            theme: typeof record.theme === "string" ? parseTheme(record.theme) : (previous?.theme ?? "default"),
            featured: isActiveCellId(featured) ? featured : (previous?.featured ?? 6),
            poster: typeof record.poster === "string" ? record.poster : (previous?.poster ?? ""),
            preview: record.preview === "live" ? "live" : previous?.preview === "live" ? "live" : "poster",
            cells: (record.cells ?? previous?.cells ?? {}) as never,
          });
          const stationSlug = typeof record.station === "string" ? record.station : "";
          if (stationSlug) {
            const station = loadStation(dataDir, stationSlug);
            if (station.ok && !station.value.channels.includes(saved.slug)) {
              saveStation(dataDir, { ...station.value, channels: [...station.value.channels, saved.slug] });
            }
          }
          return Response.json({
            ok: true,
            channel: { slug: saved.slug, title: saved.title, theme: saved.theme, featured: saved.featured },
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Could not save this channel.";
          return Response.json({ error: message }, { status: 400 });
        }
      },
    },
  },
});
