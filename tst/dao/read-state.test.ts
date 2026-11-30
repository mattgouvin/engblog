import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdtemp, rm, writeFile, readdir } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import { ReadStateStore, defaultReadStatePath } from "../../src/dao/read-state";

describe("ReadStateStore", () => {
  let dir: string;
  let path: string;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "engblog-read-state-"));
    path = join(dir, "engblog", "state.json");
  });

  afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
  });

  test("load returns empty state when the file is missing", async () => {
    const state = await new ReadStateStore(path).load();
    expect(state.lastRunAt).toBeNull();
    expect(state.seenUrls.size).toBe(0);
  });

  test("load returns empty state when the file is corrupt", async () => {
    const store = new ReadStateStore(path);
    await store.save({ lastRunAt: null, seenUrls: new Set() });
    await writeFile(path, "{not json");
    const state = await store.load();
    expect(state.seenUrls.size).toBe(0);
  });

  test("save creates the directory and round-trips state", async () => {
    const store = new ReadStateStore(path);
    await store.save({ lastRunAt: "2026-11-29T00:00:00.000Z", seenUrls: new Set(["https://a", "https://b"]) });
    const state = await store.load();
    expect(state.lastRunAt).toBe("2026-11-29T00:00:00.000Z");
    expect([...state.seenUrls].sort()).toEqual(["https://a", "https://b"]);
  });

  test("save leaves no temp file behind", async () => {
    await new ReadStateStore(path).save({ lastRunAt: null, seenUrls: new Set() });
    expect(await readdir(join(dir, "engblog"))).toEqual(["state.json"]);
  });
});

describe("defaultReadStatePath", () => {
  const original = process.env.XDG_CONFIG_HOME;

  afterEach(() => {
    if (original === undefined) delete process.env.XDG_CONFIG_HOME;
    else process.env.XDG_CONFIG_HOME = original;
  });

  test("uses XDG_CONFIG_HOME when set", () => {
    process.env.XDG_CONFIG_HOME = "/tmp/xdg";
    expect(defaultReadStatePath()).toBe("/tmp/xdg/engblog/state.json");
  });

  test("falls back to ~/.config", () => {
    delete process.env.XDG_CONFIG_HOME;
    expect(defaultReadStatePath()).toEndWith("/.config/engblog/state.json");
  });
});
