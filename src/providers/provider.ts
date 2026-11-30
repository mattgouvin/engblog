import type { ArticleData } from "../types";

/**
 * Data provider interface - knows how to fetch articles
 */
export interface DataProvider {
  /** Feed or page URL the provider fetches */
  readonly url: string;
  fetch(): Promise<ArticleData[]>;
  /** RSS or Atom feed URL a feed reader can subscribe to. Undefined for providers that scrape HTML. */
  readonly feedUrl?: string;
}
