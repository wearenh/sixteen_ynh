import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { loadChannel, loadNetwork, loadStation, saveChannel, seedIfAbsent, themeForPath } from "./config.ts";

const seed = join(process.cwd(), "config", "seed");

function tempDir() {
  return mkdtempSync(join(tmpdir(), "sixteen-cfg-"));
}

describe("server config", () => {
  it("seeds when network.json is absent and never overwrites it later", () => {
    const dir = tempDir();
    assert.equal(seedIfAbsent(dir, seed).seeded, true);
    const network = loadNetwork(dir);
    assert.equal(network.ok, true);
    if (!network.ok) return;
    assert.deepEqual(network.value.stations, ["1980"]);
    assert.equal(network.value.aliases["1980s"], "1980");
    writeFileSync(join(dir, "network.json"), JSON.stringify({ ...network.value, name: "Kept" }));
    assert.equal(seedIfAbsent(dir, seed).seeded, false);
    const again = loadNetwork(dir);
    assert.equal(again.ok && again.value.name, "Kept");
  });

  it("loads the 1980 station and Retro Flashback from the file, ignoring localStorage", () => {
    const dir = tempDir();
    seedIfAbsent(dir, seed);
    let reads = 0;
    (globalThis as unknown as { localStorage?: { getItem: (key: string) => string | null } }).localStorage = {
      getItem() {
        reads += 1;
        return JSON.stringify({ 6: { id: 6, type: "video", label: "FROM BROWSER", src: "https://example.com/nope.mp4" } });
      },
    };
    try {
      const station = loadStation(dir, "1980");
      const channel = loadChannel(dir, "retro-flashback");
      assert.equal(reads, 0);
      assert.equal(station.ok && station.value.title, "Sixteen Flashback");
      assert.equal(station.ok && station.value.theme, "retro-1980s");
      assert.deepEqual(station.ok && station.value.channels, ["retro-flashback"]);
      assert.equal(channel.ok && channel.value.title, "Retro Flashback");
      assert.equal(channel.ok && channel.value.featured, 6);
      assert.equal(channel.ok && channel.value.cells[6].label, "TV THEME SONGS");
      assert.match(channel.ok ? (channel.value.cells[6].src ?? "") : "", /PLlCHtWGk_ktWhKHRPPk5ywlNgzCw6ttZk/);
    } finally {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });

  it("reports invalid JSON as an error and does not throw", () => {
    const dir = tempDir();
    seedIfAbsent(dir, seed);
    writeFileSync(join(dir, "stations", "1980.json"), "{ not json");
    const station = loadStation(dir, "1980");
    assert.equal(station.ok, false);
    if (!station.ok) assert.match(station.error, /not valid JSON/);
  });

  it("keeps an edited channel when seed runs again", () => {
    const dir = tempDir();
    seedIfAbsent(dir, seed);
    const channel = loadChannel(dir, "retro-flashback");
    assert.equal(channel.ok, true);
    if (!channel.ok) return;
    const cells = {
      ...channel.value.cells,
      6: { ...channel.value.cells[6], label: "EDITED" },
    };
    saveChannel(dir, { ...channel.value, cells });
    seedIfAbsent(dir, seed);
    const again = loadChannel(dir, "retro-flashback");
    assert.equal(again.ok && again.value.cells[6].label, "EDITED");
  });

  it("selects the retro theme from the station and channel paths", () => {
    const dir = tempDir();
    seedIfAbsent(dir, seed);
    assert.equal(themeForPath(dir, "/1980"), "retro-1980s");
    assert.equal(themeForPath(dir, "/1980/retro-flashback"), "retro-1980s");
    assert.equal(themeForPath(dir, "/1980s"), "retro-1980s");
    assert.equal(themeForPath(dir, "/"), "default");
    assert.equal(themeForPath(dir, "/tv/abcdefghij"), "default");
  });
});
