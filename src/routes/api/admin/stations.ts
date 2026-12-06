import { createFileRoute } from "@tanstack/react-router";
import { parseTheme } from "@/lib/network/themes";

export const Route = createFileRoute("/api/admin/stations")({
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
          return Response.json({ error: "A station needs a slug." }, { status: 400 });
        }
        const record = data as Record<string, unknown>;
        const channels = Array.isArray(record.channels)
          ? record.channels.filter((item): item is string => typeof item === "string")
          : [];
        try {
          const { ensureNetworkReady, saveStation } = await import("@/lib/network/config");
          const saved = saveStation(ensureNetworkReady(), {
            version: 1,
            slug: String(record.slug ?? ""),
            title: typeof record.title === "string" ? record.title : "",
            subtitle: typeof record.subtitle === "string" ? record.subtitle : "",
            description: typeof record.description === "string" ? record.description : "",
            theme: parseTheme(record.theme),
            channels,
          });
          return Response.json({ ok: true, station: saved });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Could not save this station.";
          return Response.json({ error: message }, { status: 400 });
        }
      },
    },
  },
});
