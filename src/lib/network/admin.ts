import { timingSafeEqual } from "node:crypto";

export const ADMIN_DENIED = "Only an admin can create or edit walls, stations, and channels.";

export type AdminCheckInput = {
  authorization: string | null;
  /** YunoHost SSOwat username header. Trusted only on admin-scoped URLs. */
  ynhUser: string | null;
  adminSecret: string;
  /** Set on the YunoHost service. Dev and tests leave this off so a spoofed header fails. */
  trustSso: boolean;
  /**
   * True only for handlers mounted under `/api/admin`, which the YunoHost
   * `admin` permission limits to the admins group before the request arrives.
   */
  ssoScoped: boolean;
};

export type AdminDecision = { ok: true; via: "secret" | "sso" } | { ok: false };

export function bearerMatches(authorization: string | null, secret: string): boolean {
  if (!secret || !authorization) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(authorization);
  if (actual.length !== expected.length) {
    timingSafeEqual(expected, expected);
    return false;
  }
  return timingSafeEqual(actual, expected);
}

/**
 * Writes are allowed for the shared admin secret, or for a YunoHost admin
 * whose request already passed the admin permission (SSOwat sets Ynh-User
 * and strips client-supplied copies). A Ynh-User header on a public URL is
 * not enough: any signed-in user would have one.
 */
export function checkAdmin(input: AdminCheckInput): AdminDecision {
  if (bearerMatches(input.authorization, input.adminSecret)) {
    return { ok: true, via: "secret" };
  }
  const user = input.ynhUser?.trim() ?? "";
  if (input.ssoScoped && input.trustSso && user) {
    return { ok: true, via: "sso" };
  }
  return { ok: false };
}

export function adminEnv(env: NodeJS.ProcessEnv = process.env): {
  adminSecret: string;
  trustSso: boolean;
} {
  return {
    adminSecret: env.SIXTEEN_ADMIN_SECRET ?? "",
    trustSso: env.SIXTEEN_TRUST_SSO === "1",
  };
}

export function adminInputFromHeaders(
  headers: { get(name: string): string | null },
  opts: { ssoScoped: boolean; env?: NodeJS.ProcessEnv },
): AdminCheckInput {
  const env = adminEnv(opts.env);
  return {
    authorization: headers.get("authorization"),
    ynhUser: headers.get("ynh-user") || headers.get("ynh_user"),
    adminSecret: env.adminSecret,
    trustSso: env.trustSso,
    ssoScoped: opts.ssoScoped,
  };
}

export function assertAdmin(input: AdminCheckInput): AdminDecision & { ok: true } {
  const decision = checkAdmin(input);
  if (!decision.ok) throw new Error(ADMIN_DENIED);
  return decision;
}
