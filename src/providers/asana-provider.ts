import { parse } from "node-html-parser";
import type { ArticleData } from "../types";
import type { DataProvider, FeedCheck } from "./provider";
import { BaseProvider, FETCH_TIMEOUT_MS, HttpError, USER_AGENT } from "./base-provider";

const URL = "https://asana.com/inside-asana/engineering-spotlight";
const DATE_PATTERN = /[A-Z][a-z]+ \d{1,2}, \d{4}/;

// Each article card ends in an empty overlay link whose aria-labelledby points at the
// element holding the card's title (h5) and "Author · Month D, YYYY" byline.
export class AsanaProvider extends BaseProvider implements DataProvider {
  readonly url = URL;

  async check(): Promise<FeedCheck> {
    const res = await fetch(URL, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new HttpError(res.status, URL);
    return { status: res.status, articles: this.parseHtml(await res.text()) };
  }

  private parseHtml(html: string): ArticleData[] {
    const root = parse(html);

    const articles = new Map<string, ArticleData>();
    for (const link of root.querySelectorAll('a[href^="/inside-asana/"][aria-labelledby]')) {
      const href = link.getAttribute("href") ?? "";
      const labelId = link.getAttribute("aria-labelledby") ?? "";
      const label = root.getElementById(labelId);
      const title = label?.querySelector("h5")?.text.trim();
      if (!title || articles.has(href)) continue;

      const date = label?.text.match(DATE_PATTERN)?.[0];
      const parsed = date ? new Date(date) : null;
      articles.set(href, {
        title,
        url: this.resolveUrl(href, URL),
        publishedAt: parsed && !isNaN(parsed.getTime()) ? parsed.toISOString() : null,
      });
    }

    return Array.from(articles.values());
  }
}
