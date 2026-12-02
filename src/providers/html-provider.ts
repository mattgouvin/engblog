import { parse, type HTMLElement } from "node-html-parser";
import type { ArticleData, HtmlSelectors } from "../types";
import type { DataProvider, FeedCheck } from "./provider";
import { BaseProvider, FETCH_TIMEOUT_MS, HttpError, USER_AGENT } from "./base-provider";

const HTML_HEADERS = {
  "User-Agent": USER_AGENT,
  Accept: "text/html",
} as const;

export class HtmlProvider extends BaseProvider implements DataProvider {
  constructor(
    readonly url: string,
    protected selectors: HtmlSelectors
  ) {
    super();
  }

  protected parseDate(rawDate: string | null): string | null {
    if (!rawDate) return null;
    try {
      return new Date(rawDate).toISOString();
    } catch {
      return rawDate;
    }
  }

  protected extractArticleFromHtmlElement(element: HTMLElement): ArticleData {
    const titleElement = element.querySelector(this.selectors.title);
    const title = titleElement?.text.trim() ?? "(no title)";

    let articleUrl;
    if (this.selectors.link === "self") {
      articleUrl = element.getAttribute("href") ?? "";
    } else {
      const linkElement = element.querySelector(this.selectors.link);
      articleUrl = linkElement?.getAttribute("href") ?? linkElement?.text.trim() ?? "";
    }
    articleUrl = this.resolveUrl(articleUrl, this.url);

    const dateElement = this.selectors.date ? element.querySelector(this.selectors.date) : null;
    const rawDate = dateElement?.getAttribute("datetime") ?? dateElement?.text.trim() ?? null;
    const publishedAt = this.parseDate(rawDate);

    return { title, url: articleUrl, publishedAt };
  }

  async check(): Promise<FeedCheck> {
    const res = await fetch(this.url, {
      headers: HTML_HEADERS,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) throw new HttpError(res.status, this.url);
    const root = parse(await res.text());

    const articles = root
      .querySelectorAll(this.selectors.item)
      .map((element) => this.extractArticleFromHtmlElement(element))
      .filter((a) => a.url);
    return { status: res.status, articles };
  }
}
