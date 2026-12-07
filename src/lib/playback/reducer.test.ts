import { describe, expect, it } from "vitest";
import { PAUSE_CONFIRM_MS, type PlaybackEvent, type PlaybackState } from "./types";
import { commandsFor, elapsedMs, initialState, reduce, shouldClearStartTimer } from "./reducer";

const ALBUM = { slug: "a", declaredMode: "album" as const, uri: "spotify:album:A", trackUris: ["spotify:track:1", "spotify:track:2"] };
const SILENT = { slug: "s", declaredMode: "silent" as const, uri: null, trackUris: [] };
const run = (s: PlaybackState, ...events: PlaybackEvent[]) => events.reduce(reduce, s);
const ready = run(initialState, { type: "engine-ready" });
const update = (o: Partial<Extract<PlaybackEvent, { type: "spotify-update" }>>): PlaybackEvent => ({
  type: "spotify-update", isPaused: false, isBuffering: false, positionMs: 0, durationMs: 20000, playingUri: "spotify:track:1", now: 1000, ...o,
});

describe("select", () => {
  it("starts an album release through Spotify", () => {
    const e: PlaybackEvent = { type: "select", ...ALBUM, now: 0 };
    expect(commandsFor(ready, e)).toEqual([{ type: "load-and-play", uri: "spotify:album:A" }]);
    const s = reduce(ready, e);
    expect(s).toMatchObject({ view: "player", slug: "a", status: "starting", loaded: true });
  });
  it("turns a release without Spotify silently, with no current track", () => {
    const e: PlaybackEvent = { type: "select", ...SILENT, now: 500 };
    expect(commandsFor(ready, e)).toEqual([]);
    expect(reduce(ready, e)).toMatchObject({ status: "playing", trackIndex: null, positionMs: 0, positionAt: 500 });
  });
  it("treats every release as silent when Spotify is unavailable", () => {
    const down = run(initialState, { type: "engine-unavailable" });
    const e: PlaybackEvent = { type: "select", ...ALBUM, now: 0 };
    expect(commandsFor(down, e)).toEqual([]);
    expect(reduce(down, e).status).toBe("playing");
  });
  it("waits when the engine is still loading, then starts by itself once it is ready", () => {
    const s = run(initialState, { type: "select", ...ALBUM, now: 0 });
    expect(s).toMatchObject({ status: "blocked", loaded: false });
    const ev: PlaybackEvent = { type: "engine-ready" };
    expect(commandsFor(s, ev)).toEqual([{ type: "load-and-play", uri: "spotify:album:A" }]);
    const s2 = reduce(s, ev);
    expect(s2).toMatchObject({ engine: "ready", status: "starting", loaded: true });
    // If the browser blocks the start, the timeout asks for a press, which sends play().
    const blocked = reduce(s2, { type: "start-timeout" });
    expect(blocked.status).toBe("blocked");
    const press: PlaybackEvent = { type: "play-pressed", now: 10 };
    expect(commandsFor(blocked, press)).toEqual([{ type: "play" }]);
    // The record turns with the press; the embed's report confirms it.
    expect(reduce(blocked, press)).toMatchObject({ status: "playing", loaded: true, playPressedAt: 10 });
  });
  it("follows a genuine playing update after the automatic start", () => {
    const s = run(initialState, { type: "select", ...ALBUM, now: 0 }, { type: "engine-ready" });
    const playing = reduce(s, update({ now: 3000 }));
    expect(playing).toMatchObject({ status: "playing", started: true, trackIndex: 0 });
    expect(shouldClearStartTimer(s, playing)).toBe(true);
  });
  it("selecting a silent record while a Spotify record plays pauses Spotify", () => {
    const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({}));
    const e: PlaybackEvent = { type: "select", ...SILENT, now: 2000 };
    expect(commandsFor(playing, e)).toEqual([{ type: "pause" }]);
    expect(reduce(playing, e)).toMatchObject({ slug: "s", status: "playing", trackIndex: null });
  });
});

describe("engine", () => {
  it("ignores a late ready once the engine is unavailable", () => {
    const down = run(initialState, { type: "engine-unavailable" });
    expect(reduce(down, { type: "engine-ready" })).toEqual(down);
    const silentPlaying = run(down, { type: "select", ...ALBUM, now: 0 });
    expect(reduce(silentPlaying, { type: "engine-ready" })).toEqual(silentPlaying);
    expect(commandsFor(silentPlaying, { type: "engine-ready" })).toEqual([]);
  });
  it("starts a record picked during loading once the engine is ready, and only once", () => {
    const waiting = run(initialState, { type: "select", ...ALBUM, now: 0 });
    expect(commandsFor(waiting, { type: "engine-ready" })).toEqual([{ type: "load-and-play", uri: "spotify:album:A" }]);
    const started = reduce(waiting, { type: "engine-ready" });
    expect(started).toMatchObject({ engine: "ready", loaded: true, status: "starting" });
    // The embed fires ready again after every loadUri.
    expect(commandsFor(started, { type: "engine-ready" })).toEqual([]);
    expect(reduce(started, { type: "engine-ready" })).toEqual(started);
  });
  it("turns a record that never started silent and paused, with no current track, when the engine gives up", () => {
    const waiting = run(initialState, { type: "select", ...ALBUM, now: 0 });
    expect(reduce(waiting, { type: "engine-unavailable" })).toMatchObject({
      engine: "unavailable",
      status: "paused",
      trackIndex: null,
      positionMs: 0,
    });
  });
  it("does not load anything for the shelf or a silent record", () => {
    expect(commandsFor(initialState, { type: "engine-ready" })).toEqual([]);
    const silent = run(initialState, { type: "select", ...SILENT, now: 0 });
    expect(commandsFor(silent, { type: "engine-ready" })).toEqual([]);
  });
});

describe("spotify updates", () => {
  const starting = run(ready, { type: "select", ...ALBUM, now: 0 });
  it("becomes playing and resolves the track index", () => {
    const s = reduce(starting, update({ playingUri: "spotify:track:2", positionMs: 1500, now: 2000 }));
    expect(s).toMatchObject({ status: "playing", trackIndex: 1, positionMs: 1500, positionAt: 2000, durationMs: 20000 });
  });
  it("hides the track number for a URI outside the album", () => {
    expect(reduce(starting, update({ playingUri: "spotify:track:zzz" })).trackIndex).toBeNull();
  });
  it("ignores a stale paused update while starting", () => {
    expect(reduce(starting, update({ isPaused: true })).status).toBe("starting");
  });
  it("keeps the status while buffering", () => {
    expect(reduce(starting, update({ isBuffering: true })).status).toBe("starting");
  });
  it("follows playback started inside the embed", () => {
    // The embed confirms a pause from the key before it reports playing again.
    const paused = run(starting, update({}), { type: "play-pressed", now: 3000 }, update({ isPaused: true, now: 3100 }));
    expect(paused.status).toBe("paused");
    expect(reduce(paused, update({ now: 4000 })).status).toBe("playing");
    const blocked = run(starting, { type: "start-timeout" });
    expect(reduce(blocked, update({})).status).toBe("playing");
  });
  it("keeps a pause from the key while the embed still reports playing", () => {
    // The embed sends a playing report every second; one sent before it took the pause arrives after the press.
    const playing = run(starting, update({ positionMs: 1000, now: 2000 }));
    const pressed = reduce(playing, { type: "play-pressed", now: 3000 });
    expect(pressed).toMatchObject({ status: "paused", positionMs: 2000 });
    const late = reduce(pressed, update({ positionMs: 1990, now: 3050 }));
    expect(late).toMatchObject({ status: "paused", positionMs: 2000 });
    const confirmed = reduce(late, update({ isPaused: true, positionMs: 2010, now: 3100 }));
    expect(confirmed).toMatchObject({ status: "paused", positionMs: 2010, pausePressedAt: null });
  });
  it("trusts the embed again when a pause from the key is never confirmed", () => {
    const pressed = run(starting, update({ now: 2000 }), { type: "play-pressed", now: 3000 });
    expect(reduce(pressed, update({ now: 3000 + PAUSE_CONFIRM_MS })).status).toBe("playing");
  });
  it("forgets a pending pause once the record is resumed, changed or put back", () => {
    const pressed = run(starting, update({ now: 2000 }), { type: "play-pressed", now: 3000 });
    expect(reduce(pressed, { type: "play-pressed", now: 3200 }).pausePressedAt).toBeNull();
    expect(reduce(pressed, { type: "back", now: 3200 }).pausePressedAt).toBeNull();
    expect(reduce(pressed, { type: "select", ...ALBUM, now: 3200 }).pausePressedAt).toBeNull();
  });
  it("turns at once when play is pressed on a pause, before the embed reports", () => {
    const paused = run(starting, update({ positionMs: 1000, now: 2000 }), { type: "play-pressed", now: 3000 });
    const press: PlaybackEvent = { type: "play-pressed", now: 5000 };
    expect(commandsFor(paused, press)).toEqual([{ type: "resume" }]);
    expect(reduce(paused, press)).toMatchObject({ status: "playing", positionMs: 2000, positionAt: 5000, playPressedAt: 5000 });
  });
  it("keeps a resume from the key while the embed still reports being paused", () => {
    // A paused report sent before the embed took the resume arrives after the press.
    const resumed = run(starting, update({ now: 2000 }), { type: "play-pressed", now: 3000 }, { type: "play-pressed", now: 5000 });
    expect(reduce(resumed, update({ isPaused: true, now: 5100 })).status).toBe("playing");
    const confirmed = reduce(resumed, update({ positionMs: 2100, now: 5200 }));
    expect(confirmed).toMatchObject({ status: "playing", positionMs: 2100, playPressedAt: null });
    // Confirmed: a later pause inside the embed counts again.
    expect(reduce(confirmed, update({ isPaused: true, now: 9000 })).status).toBe("paused");
  });
  it("turns a resume the embed never takes into blocked on the start timeout", () => {
    const resumed = run(starting, update({ now: 2000 }), { type: "play-pressed", now: 3000 }, { type: "play-pressed", now: 5000 });
    expect(reduce(resumed, { type: "start-timeout" })).toMatchObject({ status: "blocked", playPressedAt: null });
    const confirmed = reduce(resumed, update({ now: 5200 }));
    expect(reduce(confirmed, { type: "start-timeout" }).status).toBe("playing");
  });
  it("forgets a pending resume once the record is paused, changed or put back", () => {
    const resumed = run(starting, update({ now: 2000 }), { type: "play-pressed", now: 3000 }, { type: "play-pressed", now: 5000 });
    expect(reduce(resumed, { type: "play-pressed", now: 5100 })).toMatchObject({ status: "paused", playPressedAt: null });
    expect(reduce(resumed, { type: "back", now: 5100 }).playPressedAt).toBeNull();
    expect(reduce(resumed, { type: "select", ...ALBUM, now: 5100 }).playPressedAt).toBeNull();
  });
  it("keeps blocked when the embed only reports being paused", () => {
    const blocked = run(starting, { type: "start-timeout" });
    expect(reduce(blocked, update({ isPaused: true })).status).toBe("blocked");
  });
  it("ignores updates on the shelf and in silent mode", () => {
    expect(reduce(ready, update({}))).toEqual(ready);
    const silent = run(ready, { type: "select", ...SILENT, now: 0 });
    expect(reduce(silent, update({}))).toEqual(silent);
  });
});

describe("autoplay block", () => {
  it("turns starting into blocked after the timeout, and turns at once on the next press", () => {
    const blocked = run(ready, { type: "select", ...ALBUM, now: 0 }, { type: "start-timeout" });
    expect(blocked.status).toBe("blocked");
    const press: PlaybackEvent = { type: "play-pressed", now: 5000 };
    // The autoplay-blocked record never played, so the press calls play() inside the click.
    expect(commandsFor(blocked, press)).toEqual([{ type: "play" }]);
    // On a phone the music starts with the press: the record turns with it, not a report later.
    expect(reduce(blocked, press)).toMatchObject({ status: "playing", positionMs: 0, positionAt: 5000, playPressedAt: 5000 });
  });
  it("blocks again when the embed never takes a press on a blocked record", () => {
    const pressed = run(ready, { type: "select", ...ALBUM, now: 0 }, { type: "start-timeout" }, { type: "play-pressed", now: 5000 });
    expect(reduce(pressed, update({ isPaused: true, now: 5100 })).status).toBe("playing");
    expect(reduce(pressed, { type: "start-timeout" })).toMatchObject({ status: "blocked", playPressedAt: null });
    expect(reduce(pressed, update({ now: 5300 }))).toMatchObject({ status: "playing", started: true, playPressedAt: null });
  });
  it("does not take a report of the previous record as the confirmation of a press", () => {
    const B = { ...ALBUM, slug: "b", uri: "spotify:album:B", trackUris: ["spotify:track:9"] };
    const pressed = run(ready,
      { type: "select", ...ALBUM, now: 0 }, update({}),
      { type: "back", now: 100 },
      { type: "select", ...B, now: 200 },
      { type: "start-timeout" },
      { type: "play-pressed", now: 3000 });
    const stale = reduce(pressed, update({ playingUri: "spotify:track:1", now: 3100 }));
    expect(stale).toMatchObject({ status: "playing", playPressedAt: 3000, started: false });
  });
  it("uses resume for a record that has already played", () => {
    const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({}));
    expect(playing.started).toBe(true);
    const paused = reduce(playing, { type: "play-pressed", now: 2000 });
    expect(commandsFor(paused, { type: "play-pressed", now: 3000 })).toEqual([{ type: "resume" }]);
    const idle = reduce(playing, { type: "back", now: 2500 });
    expect(commandsFor(idle, { type: "play-pressed", now: 3000 })).toEqual([{ type: "resume" }]);
  });
  it("starts a new selection as not started, and a stale update does not count", () => {
    const B = { ...ALBUM, slug: "b", uri: "spotify:album:B", trackUris: ["spotify:track:9"] };
    const s = run(ready,
      { type: "select", ...ALBUM, now: 0 }, update({}),
      { type: "back", now: 100 },
      { type: "select", ...B, now: 200 },
      update({ playingUri: "spotify:track:1", now: 250 }));
    expect(s.started).toBe(false);
  });
  it("leaves a playing state alone when the timeout fires late", () => {
    const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({}));
    expect(reduce(playing, { type: "start-timeout" }).status).toBe("playing");
  });
});

describe("keys", () => {
  const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({ positionMs: 4000, now: 1000 }));
  it("pauses optimistically and freezes the clock", () => {
    const press: PlaybackEvent = { type: "play-pressed", now: 3000 };
    expect(commandsFor(playing, press)).toEqual([{ type: "pause" }]);
    const s = reduce(playing, press);
    expect(s).toMatchObject({ status: "paused", positionMs: 6000 });
    expect(elapsedMs(s, 9000)).toBe(6000);
  });
  it("maps next and prev to seek-end and restart", () => {
    expect(commandsFor(playing, { type: "next-pressed", now: 0 })).toEqual([{ type: "seek-end" }]);
    expect(commandsFor(playing, { type: "prev-pressed", now: 0 })).toEqual([{ type: "restart" }]);
  });
  it("ignores the skip keys in silent mode: there is no current track to move from", () => {
    const s = run(ready, { type: "select", ...SILENT, now: 0 });
    for (const type of ["next-pressed", "prev-pressed"] as const) {
      expect(reduce(s, { type, now: 5000 })).toEqual(s);
      expect(commandsFor(s, { type, now: 5000 })).toEqual([]);
    }
  });
});

describe("back and quick switching", () => {
  it("pauses Spotify and returns to the shelf", () => {
    const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({}));
    const e: PlaybackEvent = { type: "back", now: 2000 };
    expect(commandsFor(playing, e)).toEqual([{ type: "pause" }]);
    expect(reduce(playing, e)).toMatchObject({ view: "shelf", status: "idle", slug: "a", playingUri: null, trackIndex: null, positionMs: 0 });
  });
  it("does not let a late update from the previous record leak into the next one", () => {
    const B = { ...ALBUM, slug: "b", uri: "spotify:album:B", trackUris: ["spotify:track:9"] };
    const s = run(ready,
      { type: "select", ...ALBUM, now: 0 }, update({}),
      { type: "back", now: 100 },
      { type: "select", ...B, now: 200 },
      update({ isPaused: true, playingUri: "spotify:track:1", now: 250 }));
    expect(s).toMatchObject({ slug: "b", status: "starting", trackIndex: null });
  });
});

describe("stale updates from the previous record", () => {
  const B = { ...ALBUM, slug: "b", uri: "spotify:album:B", trackUris: ["spotify:track:9", "spotify:track:10"] };
  const second = run(ready,
    { type: "select", ...ALBUM, now: 0 }, update({}),
    { type: "back", now: 100 },
    { type: "select", ...B, now: 200 });
  it("ignores a playing update carrying the previous record's track while starting", () => {
    const s = reduce(second, update({ playingUri: "spotify:track:1", positionMs: 7000, now: 250 }));
    expect(s).toMatchObject({ slug: "b", status: "starting", trackIndex: null, positionMs: 0 });
  });
  it("accepts the new record's own track and stops treating the old one as stale", () => {
    const s = run(second,
      update({ playingUri: "spotify:track:1", now: 250 }),
      update({ playingUri: "spotify:track:9", now: 300 }));
    expect(s).toMatchObject({ status: "playing", trackIndex: 0, staleUri: null });
  });
  it("also works when switching records without going back", () => {
    const s = run(ready,
      { type: "select", ...ALBUM, now: 0 }, update({}),
      { type: "select", ...B, now: 200 },
      update({ playingUri: "spotify:track:1", now: 250 }));
    expect(s).toMatchObject({ slug: "b", status: "starting", trackIndex: null });
  });
  it("does not stall when the same record is picked again", () => {
    const s = run(ready,
      { type: "select", ...ALBUM, now: 0 }, update({}),
      { type: "back", now: 100 },
      { type: "select", ...ALBUM, now: 200 },
      update({ playingUri: "spotify:track:1", now: 300 }));
    expect(s).toMatchObject({ status: "playing", trackIndex: 0 });
  });
});

describe("shouldClearStartTimer", () => {
  const B = { ...ALBUM, slug: "b", uri: "spotify:album:B", trackUris: ["spotify:track:9"] };
  const clears = (before: PlaybackState, e: PlaybackEvent) => shouldClearStartTimer(before, reduce(before, e));
  it("keeps the timer for a stale playing update after select", () => {
    const second = run(ready, { type: "select", ...ALBUM, now: 0 }, update({}), { type: "back", now: 100 }, { type: "select", ...B, now: 200 });
    expect(clears(second, update({ playingUri: "spotify:track:1", now: 250 }))).toBe(false);
    expect(clears(second, update({ isBuffering: true, playingUri: "spotify:track:9" }))).toBe(false);
  });
  it("clears it for a genuine playing update", () => {
    const starting = run(ready, { type: "select", ...ALBUM, now: 0 });
    expect(clears(starting, update({}))).toBe(true);
  });
  it("clears it once the embed confirms a resume from the key", () => {
    const resumed = run(ready, { type: "select", ...ALBUM, now: 0 }, update({ now: 1000 }), { type: "play-pressed", now: 2000 }, { type: "play-pressed", now: 3000 });
    expect(shouldClearStartTimer(resumed, reduce(resumed, update({ now: 3200 })))).toBe(true);
    expect(shouldClearStartTimer(resumed, reduce(resumed, update({ isPaused: true, now: 3100 })))).toBe(false);
  });
  it("clears it on back and on start-timeout while starting", () => {
    const starting = run(ready, { type: "select", ...ALBUM, now: 0 });
    expect(clears(starting, { type: "back", now: 10 })).toBe(true);
    expect(clears(starting, { type: "start-timeout" })).toBe(true);
  });
  it("has nothing to clear when the record was not starting", () => {
    const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({}));
    expect(clears(playing, update({ now: 2000 }))).toBe(false);
  });
});

describe("elapsedMs", () => {
  const playing = run(ready, { type: "select", ...ALBUM, now: 0 }, update({ positionMs: 1000, durationMs: 20000, now: 1000 }));
  it("interpolates while playing and never passes the duration", () => {
    expect(elapsedMs(playing, 3500)).toBe(3500);
    expect(elapsedMs(playing, 999999)).toBe(20000);
    expect(elapsedMs(playing, 0)).toBe(0);
  });
  it("counts up without a cap in silent mode", () => {
    const s = run(ready, { type: "select", ...SILENT, now: 0 });
    expect(elapsedMs(s, 125000)).toBe(125000);
  });
});
