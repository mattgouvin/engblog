import { mock, describe, test, expect, beforeEach, afterEach } from "bun:test";

mock.module("../../src/providers", () => ({
  providerRegistry: {
    google: {
      url: "https://google.com/feed",
      fetch: () =>
        Promise.resolve([
          { title: "Google Tech Post", url: "https://google.com/1", publishedAt: "2026-03-05" },
        ]),
    },
  },
  independentRegistry: {
    latentspace: {
      url: "https://latentspace.com/feed",
      fetch: () =>
        Promise.resolve([
          { title: "AI in 2026 — Latent Space", url: "https://latentspace.com/1", publishedAt: "2026-03-05" },
          { title: "No matching content here", url: "https://latentspace.com/2", publishedAt: "2026-03-05" },
          { title: "Old AI Article", url: "https://latentspace.com/3", publishedAt: "2026-01-01" },
        ]),
    },
  },
  ALL_INDEPENDENT_SOURCES: ["latentspace"],
  ALL_COMPANIES: ["google"],
}));

const cachedArticles = [{ title: "Cached Post", url: "https://cached.example/1", publishedAt: "2026-03-05" }];
let cacheEnabled = false;
const setCachedArticles = mock(() => Promise.resolve());

mock.module("../../src/providers/rss-provider", () => ({
  RssProvider: class {
    constructor(public feedUrl: string) {}
    fetch() {
      return Promise.resolve([
        { title: "Config feed post", url: `${this.feedUrl}/1`, publishedAt: "2026-03-05" },
      ]);
    }
  },
}));

mock.module("../../src/dao/cache", () => ({
  getCachedArticles: () => Promise.resolve(cacheEnabled ? cachedArticles : null),
  setCachedArticles,
}));

import { ProviderArticleRepository } from "../../src/dao/provider-article-repository";
import { ContentFilterIdentifier } from "../../src/constants/filters";
import { SourceType } from "../../src/constants/sources";

const repo = new ProviderArticleRepository();

const BASE_FILTERS = {
  companies: ["google"] as never[],
  includeFilters: [] as ContentFilterIdentifier[],
  excludeFilters: [] as ContentFilterIdentifier[],
};

describe("ProviderArticleRepository sources filtering", () => {
  // Scenario: Default behavior unchanged
  test("no sources returns both company and independent articles", async () => {
    const articles = await repo.list({ ...BASE_FILTERS });
    const types = articles.map((a) => a.sourceType);
    expect(types).toContain("company");
    expect(types).toContain("independent");
  });

  // Scenario: Community-only results
  test("sources: ['community'] returns only independent articles", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, sources: [SourceType.Independent] });
    expect(articles.length).toBeGreaterThan(0);
    expect(articles.every((a) => a.sourceType === "independent")).toBe(true);
    expect(articles.some((a) => a.sourceType === "company")).toBe(false);
  });

  // Scenario: Companies-only results
  test("sources: ['companies'] returns only company articles", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, sources: [SourceType.Companies] });
    expect(articles.length).toBeGreaterThan(0);
    expect(articles.every((a) => a.sourceType === "company")).toBe(true);
    expect(articles.some((a) => a.sourceType === "independent")).toBe(false);
  });

  // Scenario: Both sources (equivalent to default)
  test("sources: ['companies', 'community'] returns both company and independent articles", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, sources: [SourceType.Companies, SourceType.Independent] });
    const types = articles.map((a) => a.sourceType);
    expect(types).toContain("company");
    expect(types).toContain("independent");
  });

  // Scenario: Compatible with date and content filters
  test("sources: ['community'] + date range + include ai returns only matching independent articles", async () => {
    const startDate = new Date("2026-03-02T00:00:00Z");
    const endDate = new Date("2026-03-09T23:59:59Z");

    const articles = await repo.list({
      ...BASE_FILTERS,
      sources: [SourceType.Independent],
      startDate,
      endDate,
      includeFilters: [ContentFilterIdentifier.AI],
    });

    expect(articles.length).toBeGreaterThan(0);
    expect(articles.every((a) => a.sourceType === "independent")).toBe(true);
    expect(articles.every((a) => /\bai\b/i.test(a.title))).toBe(true);
    expect(articles.every((a) => a.publishedAt! >= "2026-03-02")).toBe(true);
  });
});

describe("ProviderArticleRepository search", () => {
  test("matches titles case-insensitively", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, search: "LATENT space" });
    expect(articles.map((a) => a.url)).toEqual(["https://latentspace.com/1"]);
  });

  test("matches substrings within words", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, search: "match" });
    expect(articles.map((a) => a.url)).toEqual(["https://latentspace.com/2"]);
  });

  test("returns nothing when no title matches", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, search: "kubernetes" });
    expect(articles).toEqual([]);
  });

  test("combines with include filters", async () => {
    const articles = await repo.list({
      ...BASE_FILTERS,
      search: "old",
      includeFilters: [ContentFilterIdentifier.AI],
    });
    expect(articles.map((a) => a.url)).toEqual(["https://latentspace.com/3"]);
  });
});

describe("ProviderArticleRepository limit", () => {
  test("no limit returns every matching article", async () => {
    const articles = await repo.list({ ...BASE_FILTERS });
    expect(articles).toHaveLength(4);
  });

  test("limit caps the result count after sorting newest first", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, limit: 3 });
    expect(articles).toHaveLength(3);
    expect(articles.every((a) => a.publishedAt === "2026-03-05")).toBe(true);
  });

  test("limit larger than the result count returns every article", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, limit: 100 });
    expect(articles).toHaveLength(4);
  });
});

describe("ProviderArticleRepository noCache", () => {
  beforeEach(() => {
    cacheEnabled = true;
    setCachedArticles.mockClear();
  });

  afterEach(() => {
    cacheEnabled = false;
  });

  test("serves cached articles by default", async () => {
    const articles = await repo.list({ ...BASE_FILTERS });
    expect(articles.every((a) => a.title === "Cached Post")).toBe(true);
    expect(setCachedArticles).not.toHaveBeenCalled();
  });

  test("noCache: true skips the cache, fetches fresh, and rewrites the cache", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, noCache: true });
    expect(articles.some((a) => a.title === "Cached Post")).toBe(false);
    expect(articles.map((a) => a.title)).toContain("Google Tech Post");
    expect(setCachedArticles).toHaveBeenCalledTimes(2);
  });
});

describe("ProviderArticleRepository config feeds", () => {
  const feeds = [{ name: "fowler", url: "https://martinfowler.com" }];

  test("config feeds are fetched as independent sources", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, feeds });
    const feedArticles = articles.filter((a) => a.source === "fowler");
    expect(feedArticles).toEqual([
      {
        title: "Config feed post",
        url: "https://martinfowler.com/1",
        publishedAt: "2026-03-05",
        source: "fowler",
        sourceType: "independent",
      },
    ]);
  });

  test("sources: ['companies'] skips config feeds", async () => {
    const articles = await repo.list({ ...BASE_FILTERS, feeds, sources: [SourceType.Companies] });
    expect(articles.some((a) => a.source === "fowler")).toBe(false);
  });
});
