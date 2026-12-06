import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ADMIN_DENIED, checkAdmin, type AdminCheckInput } from "./admin.ts";
import { cloneDefaults } from "../wall-config.ts";

const secret = "test-secret-value";

function input(patch: Partial<AdminCheckInput> = {}): AdminCheckInput {
  return {
    authorization: null,
    ynhUser: null,
    adminSecret: secret,
    trustSso: false,
    ssoScoped: false,
    ...patch,
  };
}

describe("admin lock", () => {
  it("rejects a visitor", () => {
    assert.equal(checkAdmin(input()).ok, false);
  });

  it("accepts the shared admin secret", () => {
    const decision = checkAdmin(input({ authorization: `Bearer ${secret}` }));
    assert.equal(decision.ok, true);
    if (decision.ok) assert.equal(decision.via, "secret");
  });

  it("rejects a wrong secret and an empty secret", () => {
    assert.equal(checkAdmin(input({ authorization: "Bearer nope" })).ok, false);
    assert.equal(checkAdmin(input({ adminSecret: "", authorization: "Bearer " })).ok, false);
  });

  it("does not trust Ynh-User on a public route, even when SSO is on", () => {
    assert.equal(checkAdmin(input({ ynhUser: "admin", trustSso: true, ssoScoped: false })).ok, false);
  });

  it("trusts Ynh-User only for an admin-scoped route when the service opts in", () => {
    const decision = checkAdmin(input({ ynhUser: "admin", trustSso: true, ssoScoped: true }));
    assert.equal(decision.ok, true);
    if (decision.ok) assert.equal(decision.via, "sso");
    assert.equal(checkAdmin(input({ ynhUser: "admin", trustSso: false, ssoScoped: true })).ok, false);
    assert.equal(checkAdmin(input({ ynhUser: "  ", trustSso: true, ssoScoped: true })).ok, false);
  });
});

describe("saveWall admin lock", () => {
  it("refuses to create or update a /tv wall without admin, including with the old edit key", async () => {
    const dir = mkdtempSync(join(tmpdir(), "sixteen-admin-"));
    process.env.SIXTEEN_DATA_DIR = dir;
    process.env.SIXTEEN_ADMIN_SECRET = secret;
    process.env.SIXTEEN_TRUST_SSO = "0";
    const { saveWall } = await import("../store.server.ts");
    const visitor = input({ ynhUser: "admin", trustSso: true, ssoScoped: false });
    assert.throws(() => saveWall({ cells: cloneDefaults() }, visitor), new RegExp(ADMIN_DENIED));
    const created = saveWall({ cells: cloneDefaults() }, input({ authorization: `Bearer ${secret}` }));
    assert.match(created.hash, /^[a-z0-9]+$/);
    assert.throws(
      () =>
        saveWall(
          { cells: cloneDefaults(), hash: created.hash, editToken: created.editToken },
          visitor,
        ),
      new RegExp(ADMIN_DENIED),
    );
  });
});
