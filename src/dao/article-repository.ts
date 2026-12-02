import type { Article, Company } from "../types";
import type { ContentFilterIdentifier } from "../constants/filters";
import type { SourceType } from "../constants/sources";
import type { FeedConfig } from "../config";

export interface ArticleListFilters {
  companies: Company[];
  startDate?: Date;
  endDate?: Date;
  includeFilters: ContentFilterIdentifier[];
  excludeFilters: ContentFilterIdentifier[];
  sources?: SourceType[];
  feeds?: FeedConfig[];
  /** Skip cached results and fetch every source fresh */
  noCache?: boolean;
  /** Case-insensitive substring to match against article titles */
  search?: string;
  limit?: number;
}

export interface ArticleRepository {
  list(filters: ArticleListFilters): Promise<Article[]>;
}
