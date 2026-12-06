import { ADMIN_DENIED, adminInputFromHeaders, checkAdmin } from "@/lib/network/admin";

export function requireAdmin(request: Request) {
  const decision = checkAdmin(adminInputFromHeaders(request.headers, { ssoScoped: true }));
  if (!decision.ok) {
    return { ok: false as const, response: Response.json({ error: ADMIN_DENIED }, { status: 401 }) };
  }
  return { ok: true as const, via: decision.via };
}

export async function readJson(request: Request): Promise<{ ok: true; value: unknown } | { ok: false; response: Response }> {
  try {
    return { ok: true, value: (await request.json()) as unknown };
  } catch {
    return {
      ok: false,
      response: Response.json({ error: "The request body is not JSON." }, { status: 400 }),
    };
  }
}
