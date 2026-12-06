import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { youtubePlaylistEmbed } from "./media.ts";
import { embedOptionsForCell, playbackPolicy } from "./playback.ts";

describe("playback", () => {
  it("starts every player muted and puts the unmute control only on the center", () => {
    for (const id of [1, 2, 3, 4, 5, 8, 13, 14, 15, 16]) {
      const policy = playbackPolicy(id);
      assert.equal(policy.startMuted, true);
      assert.equal(policy.unmuteControl, false);
      assert.equal(policy.controls, false);
    }
    const center = playbackPolicy(6);
    assert.equal(center.startMuted, true);
    assert.equal(center.unmuteControl, true);
    assert.equal(center.controls, true);
  });

  it("builds a muted playlist URL and hides side-cell controls", () => {
    const side = youtubePlaylistEmbed("PLexample0123456789", embedOptionsForCell(1, { loop: true, autoplay: true }));
    assert.match(side, /mute=1/);
    assert.match(side, /controls=0/);
    assert.equal(side.includes("enablejsapi=1"), false);
    const center = youtubePlaylistEmbed(
      "PLlCHtWGk_ktWhKHRPPk5ywlNgzCw6ttZk",
      embedOptionsForCell(6, { loop: true, autoplay: true }, "https://tv.unites.us"),
    );
    assert.match(center, /mute=1/);
    assert.match(center, /enablejsapi=1/);
    assert.equal(center.includes("controls=0"), false);
  });
});
