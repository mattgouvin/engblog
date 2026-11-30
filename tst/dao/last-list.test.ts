import { describe, test, expect } from "bun:test";
import { join } from "path";
import { mkdtemp } from "fs/promises";
import { tmpdir } from "os";
import { loadLastList, saveLastList } from "../../src/dao/last-list";
import type { Article } from "../../src/types";

const articles: Article[] = [
  { title: "One", url: "https://example.com/1", publishedAt: "2026-03-05", source: "google", sourceType: "company" },
  { title: "Two", url: "https://example.com/2", publishedAt: "2026-03-04", source: "latentspace", sourceType: "independent" },
];

describe("last list", () => {
  test("round-trips the saved articles in order", async () => {
    const path = join(await mkdtemp(join(tmpdir(), "engblog-test-")), "nested", "last-list.json");
    await saveLastList(articles, path);
    expect(await loadLastList(path)).toEqual(articles);
  });

  test("returns null when nothing is saved", async () => {
    const path = join(await mkdtemp(join(tmpdir(), "engblog-test-")), "missing.json");
    expect(await loadLastList(path)).toBeNull();
  });
});
