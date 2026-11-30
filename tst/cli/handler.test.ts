import { describe, test, expect, beforeEach, afterEach, spyOn } from "bun:test";
import type { Mock } from "bun:test";
import { mkdtemp, rm } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import type { Article } from "../../src/types";
import { listArticles } from "../../src/cli/handler";
import { ReadStateStore } from "../../src/dao/read-state";
import type { ParsedFlags } from "../../src/types/cli";

const ARTICLES: Article[] = [
  { title: "A", url: "https://example.com/a", publishedAt: "2026-11-02", source: "google", sourceType: "company" },
  { title: "B", url: "https://example.com/b", publishedAt: "2026-11-01", source: "google", sourceType: "company" },
];
let listed = ARTICLES;
const repository = { list: () => Promise.resolve(listed) };

const flags = (unseen: boolean): ParsedFlags => ({
  companies: [],
  includeFilters: [],
  excludeFilters: [],
  unseen,
});

describe("listArticles read state", () => {
  let dir: string;
  let readStateStore: ReadStateStore;
  let logSpy: Mock<typeof console.log>;

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "engblog-handler-"));
    readStateStore = new ReadStateStore(join(dir, "state.json"));
    listed = ARTICLES;
    logSpy = spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(async () => {
    logSpy.mockRestore();
    await rm(dir, { recursive: true, force: true });
  });

  test("a run without --unseen lists everything and records the URLs as seen", async () => {
    expect(await listArticles(flags(false), { repository, readStateStore })).toHaveLength(2);
    const state = await readStateStore.load();
    expect(state.seenUrls).toEqual(new Set(ARTICLES.map((a) => a.url)));
    expect(state.lastRunAt).not.toBeNull();
  });

  test("--unseen hides URLs listed by a previous run", async () => {
    listed = [ARTICLES[1]!];
    await listArticles(flags(false), { repository, readStateStore });
    listed = ARTICLES;
    const result = await listArticles(flags(true), { repository, readStateStore });
    expect(result.map((a) => a.url)).toEqual(["https://example.com/a"]);
  });

  test("--unseen returns nothing on a repeat run", async () => {
    await listArticles(flags(true), { repository, readStateStore });
    expect(await listArticles(flags(true), { repository, readStateStore })).toEqual([]);
  });

  test("--unseen on the first run lists everything", async () => {
    expect(await listArticles(flags(true), { repository, readStateStore })).toHaveLength(2);
  });
});
