import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { youtubePlaylistEmbed } from "./media.ts";
import { embedOptionsForCell, playbackPolicy, youtubeCommand } from "./playback.ts";

describe("playback", () => {
  it("starts every player muted, with autoplay and the provider controls", () => {
    const policy = playbackPolicy();
    assert.equal(policy.startMuted, true);
    assert.equal(policy.autoplay, true);
    assert.equal(policy.controls, true);
    assert.equal(policy.jsapi, true);
  });

  it("builds a muted autoplaying playlist URL with the IFrame API enabled", () => {
    const src = youtubePlaylistEmbed(
      "PLlCHtWGk_ktWhKHRPPk5ywlNgzCw6ttZk",
      embedOptionsForCell({ loop: true }, "https://tv.unites.us"),
    );
    assert.match(src, /mute=1/);
    assert.match(src, /autoplay=1/);
    assert.match(src, /enablejsapi=1/);
    assert.match(src, /origin=https%3A%2F%2Ftv\.unites\.us/);
    assert.equal(src.includes("controls=0"), false);
  });

  it("names the YouTube commands the remote sends", () => {
    assert.match(youtubeCommand("mute"), /"func":"mute"/);
    assert.match(youtubeCommand("unMute"), /"func":"unMute"/);
    assert.match(youtubeCommand("playVideo"), /"func":"playVideo"/);
    assert.match(youtubeCommand("pauseVideo"), /"func":"pauseVideo"/);
  });
});
