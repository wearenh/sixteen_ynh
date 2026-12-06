import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/admin/walls")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { requireAdmin, readJson } = await import("@/lib/network/admin-http");
        const { adminInputFromHeaders } = await import("@/lib/network/admin");
        const auth = requireAdmin(request);
        if (!auth.ok) return auth.response;
        const body = await readJson(request);
        if (!body.ok) return body.response;
        const data = body.value;
        if (!data || typeof data !== "object" || Array.isArray(data)) {
          return Response.json({ error: "A wall needs its cells." }, { status: 400 });
        }
        const record = data as { cells?: unknown; hash?: unknown };
        try {
          const { saveWall } = await import("@/lib/store.server");
          const saved = saveWall(
            {
              cells: record.cells,
              hash: typeof record.hash === "string" ? record.hash : undefined,
            },
            adminInputFromHeaders(request.headers, { ssoScoped: true }),
          );
          const origin = new URL(request.url).origin;
          return Response.json({
            hash: saved.hash,
            created: saved.created,
            path: `/tv/${saved.hash}`,
            url: `${origin}/tv/${saved.hash}`,
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Could not save this wall.";
          const status = message.startsWith("Only an admin") ? 401 : 400;
          return Response.json({ error: message }, { status });
        }
      },
    },
  },
});
