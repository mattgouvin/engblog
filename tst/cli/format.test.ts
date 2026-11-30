import { describe, test, expect } from "bun:test";
import { formatArticles } from "../../src/cli/format";
import { OutputFormat } from "../../src/constants/formats";
import type { Article } from "../../src/types";

const articles: Article[] = [
  {
    title: "Scaling Postgres",
    url: "https://example.com/pg",
    publishedAt: "2025-01-15T12:00:00.000Z",
    source: "stripe",
    sourceType: "company",
  },
  {
    title: 'Pipes | commas, and "quotes"',
    url: "https://example.com/a (b)",
    publishedAt: null,
    source: "danluu",
    sourceType: "independent",
  },
];

describe("formatArticles", () => {
  test("table aligns columns under a header and divider", () => {
    const lines = formatArticles(articles, OutputFormat.Table).split("\n");
    expect(lines[0]).toMatch(/^Date\s+Source\s+Title\s+URL$/);
    expect(lines[1]).toMatch(/^-+ {2}-+ {2}-+ {2}-+$/);
    expect(lines[2]).toStartWith("2025-01-15  stripe  Scaling Postgres");
    expect(lines[2]).toEndWith("https://example.com/pg");
    expect(lines[3]).toStartWith("            danluu  ");
    const urlColumn = lines[0]!.indexOf("URL");
    expect(lines[2]!.indexOf("https://")).toBe(urlColumn);
    expect(lines[3]!.indexOf("https://")).toBe(urlColumn);
  });

  test("table truncates long titles", () => {
    const long = { ...articles[0]!, title: "x".repeat(100) };
    const line = formatArticles([long], OutputFormat.Table).split("\n")[2]!;
    expect(line).toContain(`${"x".repeat(79)}…  https://`);
  });

  test("markdown links titles and escapes pipes, brackets, and URL parens", () => {
    const lines = formatArticles(articles, OutputFormat.Markdown).split("\n");
    expect(lines[0]).toBe("| Date | Source | Title |");
    expect(lines[2]).toBe("| 2025-01-15 | stripe | [Scaling Postgres](https://example.com/pg) |");
    expect(lines[3]).toBe(
      '|  | danluu | [Pipes \\| commas, and "quotes"](https://example.com/a%20%28b%29) |',
    );
  });

  test("csv quotes fields with commas and quotes", () => {
    expect(formatArticles(articles, OutputFormat.Csv)).toBe(
      [
        "Date,Source,Title,URL",
        "2025-01-15,stripe,Scaling Postgres,https://example.com/pg",
        ',danluu,"Pipes | commas, and ""quotes""",https://example.com/a (b)',
      ].join("\n"),
    );
  });

  test("json matches the previous output", () => {
    expect(formatArticles(articles, OutputFormat.Json)).toBe(JSON.stringify(articles, null, 2));
  });

  test("empty results", () => {
    expect(formatArticles([], OutputFormat.Table)).toBe("No articles found.");
    expect(formatArticles([], OutputFormat.Markdown)).toBe("No articles found.");
    expect(formatArticles([], OutputFormat.Csv)).toBe("Date,Source,Title,URL");
    expect(formatArticles([], OutputFormat.Json)).toBe("[]");
  });
});
