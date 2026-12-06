import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { injectGrokPwaHead } from "./grok-pwa-shared.mjs";

const root = join(import.meta.dirname, "..");

function read(path) {
  return readFileSync(join(root, path), "utf8");
}

test("install seeds network files only when they are absent", () => {
  const install = read("scripts/install");
  const common = read("scripts/_common.sh");
  assert.match(install, /seed_network_config/);
  assert.match(common, /network\.json/);
  assert.match(common, /if \[ -f "\$data_dir\/network\.json" \]/);
});

test("upgrade does not reseed or overwrite network config", () => {
  const upgrade = read("scripts/upgrade");
  assert.equal(upgrade.includes("seed_network_config"), false);
  assert.match(upgrade, /ensure_access_settings/);
});

test("backup includes the data directory that holds the network files", () => {
  const backup = read("scripts/backup");
  assert.match(backup, /ynh_backup "\$data_dir"/);
});

test("the YunoHost service turns off the Grok extensions script", () => {
  const service = read("conf/systemd.service");
  assert.match(service, /VITE_GROK_EXTENSIONS=0/);
  assert.match(service, /SIXTEEN_TRUST_SSO=1/);
  assert.match(service, /SIXTEEN_ADMIN_SECRET/);
  const previous = process.env.VITE_GROK_EXTENSIONS;
  process.env.VITE_GROK_EXTENSIONS = "0";
  try {
    const html = injectGrokPwaHead("<!doctype html><html><head><title>Sixteen</title></head><body></body></html>");
    assert.equal(html.includes("extensions.js"), false);
    assert.equal(html.includes("remix-eligibility"), false);
  } finally {
    if (previous === undefined) delete process.env.VITE_GROK_EXTENSIONS;
    else process.env.VITE_GROK_EXTENSIONS = previous;
  }
});

test("the manifest publishes an admin permission and a bumped version", () => {
  const manifest = read("manifest.toml");
  assert.match(manifest, /version = "1\.1~ynh1"/);
  assert.match(manifest, /admin\.url = "\/api\/admin"/);
  assert.match(manifest, /admin\.allowed = "admins"/);
  assert.match(manifest, /ram\.build = "1500M"/);
});
