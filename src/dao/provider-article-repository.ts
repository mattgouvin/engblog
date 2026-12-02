import type { Article, Company } from "../types";
import type { ArticleRepository, ArticleListFilters } from "./article-repository";
import { providerRegistry, independentRegistry, ALL_INDEPENDENT_SOURCES } from "../providers";
import { filterRegistry } from "../filters";
import type { ContentFilterIdentifier } from "../constants/filters";
import { SourceType } from "../constants/sources";
import { getCachedArticles, setCachedArticles } from "./cache";
import { RssProvider } from "../providers/rss-provider";
import type { DataProvider } from "../providers";
import type { FeedConfig } from "../config";

interface FetchTarget {
  source: string;
  sourceType: Article["sourceType"];
  provider: DataProvider;
}

export class ProviderArticleRepository implements ArticleRepository {
  async list(filters: ArticleListFilters): Promise<Article[]> {
    const articles = await this.fetchArticles(filters.companies, filters.sources, filters.feeds ?? [], filters.noCache ?? false);
    const filtered = this.filterArticles(articles, filters);
    const sorted = this.sortArticles(filtered);
    return filters.limit === undefined ? sorted : sorted.slice(0, filters.limit);
  }

  private async fetchArticles(
    companies: Company[],
    sources: SourceType[] | undefined,
    feeds: FeedConfig[],
    noCache: boolean
  ): Promise<Article[]> {
    const includeCompanies = !sources || sources.includes(SourceType.Companies);
    const includeIndependent = !sources || sources.includes(SourceType.Independent);

    const targets: FetchTarget[] = [
      ...(includeCompanies ? companies : []).map((company) => ({
        source: company,
        sourceType: "company" as const,
        provider: providerRegistry[company],
      })),
      ...(includeIndependent ? ALL_INDEPENDENT_SOURCES : []).map((source) => ({
        source,
        sourceType: "independent" as const,
        provider: independentRegistry[source],
      })),
      ...(includeIndependent ? feeds : []).map((feed) => ({
        source: feed.name,
        sourceType: "independent" as const,
        provider: new RssProvider(feed.url),
      })),
    ];

    const results = await Promise.allSettled(
      targets.map((target) => this.fetchTarget(target, noCache))
    );

    return results.flatMap((result, i) => {
      if (result.status === "fulfilled") return result.value;
      console.error(`Failed to fetch ${targets[i]!.source}: ${result.reason}`);
      return [];
    });
  }

  private async fetchTarget({ source, sourceType, provider }: FetchTarget, noCache: boolean): Promise<Article[]> {
    let articles = noCache ? null : await getCachedArticles(source);
    if (!articles) {
      articles = await provider.fetch();
      await setCachedArticles(source, articles);
    }
    return articles.map((article) => ({ ...article, source, sourceType }));
  }

  private isWithinDateRange(
    publishedAt: string | null,
    startDate?: Date,
    endDate?: Date
  ): boolean {
    if (!publishedAt) return false;
    const date = new Date(publishedAt);
    if (startDate && date < startDate) return false;
    if (endDate && date > endDate) return false;
    return true;
  }

  private filterArticles(
    articles: Article[],
    filters: ArticleListFilters
  ): Article[] {
    let filtered = articles
      .filter((a) => a.publishedAt !== null)
      .filter((a) =>
        this.isWithinDateRange(a.publishedAt, filters.startDate, filters.endDate)
      );

    filtered = this.applyIncludeFilters(filtered, filters.includeFilters);
    filtered = this.applyExcludeFilters(filtered, filters.excludeFilters);
    filtered = this.applySearch(filtered, filters.search);

    return filtered;
  }

  private applyIncludeFilters(
    articles: Article[],
    filters: ContentFilterIdentifier[]
  ): Article[] {
    if (filters.length === 0) return articles;
    const impls = filters.map((f) => filterRegistry[f]).filter(Boolean);
    return articles.filter((article) => impls.some((f) => f.matches(article)));
  }

  private applyExcludeFilters(
    articles: Article[],
    filters: ContentFilterIdentifier[]
  ): Article[] {
    if (filters.length === 0) return articles;
    const impls = filters.map((f) => filterRegistry[f]).filter(Boolean);
    return articles.filter((article) => !impls.some((f) => f.matches(article)));
  }

  private applySearch(articles: Article[], search?: string): Article[] {
    if (!search) return articles;
    const needle = search.toLowerCase();
    return articles.filter((article) => article.title.toLowerCase().includes(needle));
  }

  private sortArticles(articles: Article[]): Article[] {
    return articles.sort((a, b) => {
      if (!a.publishedAt && !b.publishedAt) return 0;
      if (!a.publishedAt) return 1;
      if (!b.publishedAt) return -1;
      return b.publishedAt.localeCompare(a.publishedAt);
    });
  }
}
