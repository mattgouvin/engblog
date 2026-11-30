import { describe, test, expect } from "bun:test";
import { XMLParser } from "fast-xml-parser";
import { buildOpml } from "../../src/export";
import { RssProvider } from "../../src/providers/rss-provider";
import { AsanaProvider } from "../../src/providers/asana-provider";
import type { DataProvider } from "../../src/providers/provider";

const parser = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_" });
const date = new Date("2026-11-29T00:00:00Z");

describe("buildOpml", () => {
  test("emits one outline group per non-empty group, with feeds as rss outlines", () => {
    const xml = buildOpml(
      [
        { title: "Companies", feeds: [{ name: "github", feedUrl: "https://github.blog/engineering/feed/" }] },
        { title: "Independent", feeds: [] },
      ],
      date,
    );
    const doc = parser.parse(xml);

    expect(doc.opml["@_version"]).toBe("2.0");
    expect(doc.opml.head.dateCreated).toBe("Sun, 29 Nov 2026 00:00:00 GMT");
    const group = doc.opml.body.outline;
    expect(group["@_text"]).toBe("Companies");
    expect(group.outline).toEqual({
      "@_type": "rss",
      "@_text": "github",
      "@_title": "github",
      "@_xmlUrl": "https://github.blog/engineering/feed/",
    });
  });

  test("escapes XML special characters in names and URLs", () => {
    const xml = buildOpml([{ title: "A & B", feeds: [{ name: `"<x>'`, feedUrl: "https://x.test/feed?a=1&b=2" }] }], date);

    expect(xml).toContain('text="A &amp; B"');
    expect(xml).toContain('text="&quot;&lt;x&gt;&apos;"');
    expect(xml).toContain('xmlUrl="https://x.test/feed?a=1&amp;b=2"');
    expect(parser.parse(xml).opml.body.outline.outline["@_xmlUrl"]).toBe("https://x.test/feed?a=1&b=2");
  });
});

describe("provider feedUrl", () => {
  test("RssProvider exposes its feed URL and AsanaProvider has none", () => {
    expect(new RssProvider("https://x.test/feed.xml").feedUrl).toBe("https://x.test/feed.xml");
    const asana: DataProvider = new AsanaProvider();
    expect(asana.feedUrl).toBeUndefined();
  });
});
