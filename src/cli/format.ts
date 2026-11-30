import type { Article } from "../types";
import { OutputFormat } from "../constants/formats";

const NO_ARTICLES = "No articles found.";
const HEADERS = ["Date", "Source", "Title", "URL"] as const;
const TABLE_TITLE_MAX = 80;

function date(article: Article): string {
  return article.publishedAt?.slice(0, 10) ?? "";
}

function row(article: Article): string[] {
  return [date(article), article.source, article.title, article.url];
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function toTable(articles: Article[]): string {
  if (articles.length === 0) return NO_ARTICLES;
  const body = articles.map((a) => {
    const [date, source, title, url] = row(a);
    return [date!, source!, truncate(title!, TABLE_TITLE_MAX), url!];
  });
  const rows = [[...HEADERS], ...body];
  const widths = HEADERS.map((_, col) => Math.max(...rows.map((r) => r[col]!.length)));
  const render = (cells: string[]) =>
    cells
      .map((cell, col) => (col === cells.length - 1 ? cell : cell.padEnd(widths[col]!)))
      .join("  ");
  const divider = widths.map((w) => "-".repeat(w)).join("  ");
  return [render([...HEADERS]), divider, ...body.map(render)].join("\n");
}

function escapeMarkdown(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/[[\]]/g, "\\$&");
}

function escapeUrl(url: string): string {
  return url.replace(/[()\s]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase().padStart(2, "0")}`);
}

function toMarkdown(articles: Article[]): string {
  if (articles.length === 0) return NO_ARTICLES;
  const lines = [
    "| Date | Source | Title |",
    "| --- | --- | --- |",
    ...articles.map(
      (a) =>
        `| ${date(a)} | ${escapeMarkdown(a.source)} | [${escapeMarkdown(a.title)}](${escapeUrl(a.url)}) |`,
    ),
  ];
  return lines.join("\n");
}

function escapeCsv(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function toCsv(articles: Article[]): string {
  return [[...HEADERS], ...articles.map(row)].map((r) => r.map(escapeCsv).join(",")).join("\n");
}

export function formatArticles(articles: Article[], format: OutputFormat): string {
  switch (format) {
    case OutputFormat.Table:
      return toTable(articles);
    case OutputFormat.Markdown:
      return toMarkdown(articles);
    case OutputFormat.Csv:
      return toCsv(articles);
    case OutputFormat.Json:
      return JSON.stringify(articles, null, 2);
  }
}
