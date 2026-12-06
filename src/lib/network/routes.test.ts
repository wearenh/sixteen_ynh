import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PERMANENT_REDIRECT, redirectForTrailingSlash, resolveStationRoute } from "./routes.ts";
import { assignStationSlots } from "./slots.ts";

const network = {
  stations: ["1980"],
  aliases: { "1980s": "1980" },
  channels: { "1980": ["retro-flashback"] },
};

describe("station routes", () => {
  it("serves /1980 and /1980/retro-flashback", () => {
    assert.deepEqual(resolveStationRoute("1980", undefined, network), { type: "station", slug: "1980" });
    assert.deepEqual(resolveStationRoute("1980", "retro-flashback", network), {
      type: "channel",
      station: "1980",
      channel: "retro-flashback",
    });
  });

  it("permanently redirects /1980s to /1980", () => {
    const decision = resolveStationRoute("1980s", undefined, network);
    assert.deepEqual(decision, { type: "redirect", to: "/1980", status: PERMANENT_REDIRECT });
    assert.equal(PERMANENT_REDIRECT, 301);
    const withChannel = resolveStationRoute("1980s", "retro-flashback", network);
    assert.equal(withChannel.type, "redirect");
    if (withChannel.type === "redirect") assert.equal(withChannel.to, "/1980/retro-flashback");
  });

  it("redirects upper case to the canonical slug", () => {
    const station = resolveStationRoute("1980S", undefined, network);
    assert.equal(station.type, "redirect");
    if (station.type === "redirect") assert.equal(station.to, "/1980");
    const channel = resolveStationRoute("1980", "Retro-Flashback", network);
    assert.equal(channel.type, "redirect");
    if (channel.type === "redirect") assert.equal(channel.to, "/1980/retro-flashback");
  });

  it("redirects a trailing slash to the canonical path", () => {
    assert.equal(redirectForTrailingSlash("/1980/"), "/1980");
    assert.equal(redirectForTrailingSlash("/1980/retro-flashback/"), "/1980/retro-flashback");
    assert.equal(redirectForTrailingSlash("/1980"), null);
    assert.equal(redirectForTrailingSlash("/"), null);
  });

  it("returns not found for unknown slugs and reserved paths", () => {
    assert.equal(resolveStationRoute("nope", undefined, network).type, "not-found");
    assert.equal(resolveStationRoute("1980", "missing", network).type, "not-found");
    assert.equal(resolveStationRoute("admin", undefined, network).type, "not-found");
    assert.equal(resolveStationRoute("tv", undefined, network).type, "not-found");
    assert.equal(resolveStationRoute("api", undefined, network).type, "not-found");
  });

  it("gives the first channel the center tile and keeps room for more", () => {
    const one = assignStationSlots(["retro-flashback"]);
    assert.equal(one.slots[6], "retro-flashback");
    assert.equal(one.overflow.length, 0);
    const many = assignStationSlots(Array.from({ length: 12 }, (_, index) => `ch-${index}`));
    assert.equal(Object.keys(many.slots).length, 11);
    assert.deepEqual(many.overflow, ["ch-11"]);
  });
});
