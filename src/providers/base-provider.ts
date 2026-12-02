export const USER_AGENT = "engblog/1.0";
export const FETCH_TIMEOUT_MS = 15_000;

import type { ArticleData } from "../types";
import type { DataProvider, FeedCheck } from "./provider";

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    url: string,
  ) {
    super(`HTTP ${status} fetching ${url}`);
    this.name = "HttpError";
  }
}

export abstract class BaseProvider implements DataProvider {
  abstract readonly url: string;

  /** Fetches and parses the feed, returning the HTTP status with the articles. Throws HttpError on non-2xx. */
  abstract check(): Promise<FeedCheck>;

  async fetch(): Promise<ArticleData[]> {
    return (await this.check()).articles;
  }

  protected resolveUrl(articleUrl: string, baseUrl: string): string {
    if (articleUrl && articleUrl.startsWith("/")) {
      const base = new URL(baseUrl);
      return `${base.origin}${articleUrl}`;
    }
    return articleUrl;
  }
}
