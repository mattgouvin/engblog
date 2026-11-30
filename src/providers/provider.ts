import type { ArticleData } from "../types";

/**
 * Data provider interface - knows how to fetch articles
 */
export interface DataProvider {
  /** Feed or page URL the provider fetches */
  readonly url: string;
  fetch(): Promise<ArticleData[]>;
}
