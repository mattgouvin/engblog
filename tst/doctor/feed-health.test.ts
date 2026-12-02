import { describe, test, expect } from "bun:test";
import { checkFeed, sortByStatus, formatReport, FeedStatus, type FeedHealth } from "../../src/doctor/feed-health";
import { HttpError } from "../../src/providers";
import type { DataProvider } from "../../src/providers";

const NOW = new Date("2026-12-01T00:00:00Z");
const target = (provider: DataProvider) => ({ source: "x", sourceType: "company" as const, provider });

describe("checkFeed", () => {
  test("ok when latest post is within the stale window", async () => {
    const provider = { url: "u", fetch: async () => [], check: async () => ({ status: 200, articles: [{ title: "a", url: "u", publishedAt: "2026-11-21T00:00:00Z" }] }) };
    const r = await checkFeed(target(provider), 30, NOW);
    expect(r).toMatchObject({ status: FeedStatus.Ok, httpStatus: 200, ageDays: 10 });
  });

  test("stale when latest post is older than staleDays", async () => {
    const provider = { url: "u", fetch: async () => [], check: async () => ({ status: 200, articles: [{ title: "a", url: "u", publishedAt: "2026-01-01T00:00:00Z" }] }) };
    expect((await checkFeed(target(provider), 30, NOW)).status).toBe(FeedStatus.Stale);
  });

  test("empty when no dated posts", async () => {
    const provider = { url: "u", fetch: async () => [], check: async () => ({ status: 200, articles: [{ title: "a", url: "u", publishedAt: null }] }) };
    expect((await checkFeed(target(provider), 30, NOW)).status).toBe(FeedStatus.Empty);
  });

  test("error keeps HTTP status from HttpError", async () => {
    const provider = { url: "u", fetch: async () => [], check: async () => { throw new HttpError(404, "u"); } };
    expect(await checkFeed(target(provider), 30, NOW)).toMatchObject({ status: FeedStatus.Error, httpStatus: 404 });
  });

  test("error without a response has null HTTP status", async () => {
    const provider = { url: "u", fetch: async () => [], check: async () => { throw new Error("timed out"); } };
    expect(await checkFeed(target(provider), 30, NOW)).toMatchObject({ status: FeedStatus.Error, httpStatus: null, error: "timed out" });
  });
});

describe("sortByStatus and formatReport", () => {
  const rows: FeedHealth[] = [
    { source: "b", sourceType: "company", status: FeedStatus.Ok, httpStatus: 200, latestPost: null, ageDays: 1 },
    { source: "a", sourceType: "company", status: FeedStatus.Error, httpStatus: null, latestPost: null, ageDays: null, error: "boom" },
  ];

  test("problems sort first", () => {
    expect(sortByStatus(rows).map((r) => r.source)).toEqual(["a", "b"]);
  });

  test("report includes error text and summary", () => {
    const out = formatReport(sortByStatus(rows), 30);
    expect(out).toContain("error: boom");
    expect(out).toContain("1 error, 1 ok (stale after 30 days)");
  });
});
