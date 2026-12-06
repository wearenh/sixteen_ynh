import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/admin/session")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const { checkAdmin, adminInputFromHeaders, ADMIN_DENIED } = await import("@/lib/network/admin");
        const decision = checkAdmin(adminInputFromHeaders(request.headers, { ssoScoped: true }));
        if (!decision.ok) {
          if (!request.headers.get("authorization")) return Response.json({ admin: false });
          return Response.json({ error: ADMIN_DENIED }, { status: 401 });
        }
        return Response.json({ admin: true, via: decision.via });
      },
    },
  },
});
