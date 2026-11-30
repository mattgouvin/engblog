import type { ParsedFlags } from "../types/cli";
import type { SourceInfo, SourceKind } from "../types";
import { ProviderArticleRepository } from "../dao";
import { providerRegistry, independentRegistry, ALL_INDEPENDENT_SOURCES } from "../providers";
import type { DataProvider } from "../providers";
import { SourceType } from "../constants/sources";
import { buildOpml } from "../export";
import type { OpmlFeed } from "../export";
import { loadLastList, saveLastList } from "../dao/last-list";
import { openInBrowser } from "./opener";
import { ERROR_MESSAGES } from "./messages";
import { generateCompletion, type Shell } from "./completions";
import { formatArticles } from "./format";

const articleRepository = new ProviderArticleRepository();

export async function listArticles(flags: ParsedFlags): Promise<void> {
  const articles = await articleRepository.list(flags);
  await saveLastList(articles);
  console.log(formatArticles(articles, flags.format));
}

export function exportOpml(flags: ParsedFlags): void {
  const includeCompanies = !flags.sources || flags.sources.includes(SourceType.Companies);
  const includeIndependent = !flags.sources || flags.sources.includes(SourceType.Independent);
  const skipped: string[] = [];

  const toFeeds = (names: string[], registry: Record<string, DataProvider>): OpmlFeed[] =>
    names.flatMap((name) => {
      const feedUrl = registry[name]!.feedUrl;
      if (!feedUrl) {
        skipped.push(name);
        return [];
      }
      return [{ name, feedUrl }];
    });

  const groups = [
    { title: "Companies", feeds: includeCompanies ? toFeeds(flags.companies, providerRegistry) : [] },
    { title: "Independent", feeds: includeIndependent ? toFeeds(ALL_INDEPENDENT_SOURCES, independentRegistry) : [] },
  ];

  if (skipped.length > 0) console.error(ERROR_MESSAGES.noFeed(skipped));
  process.stdout.write(buildOpml(groups));
}

function toSourceInfo(registry: Record<string, DataProvider>, type: SourceKind): SourceInfo[] {
  return Object.entries(registry)
    .map(([slug, provider]) => ({ slug, type, url: provider.url }))
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

/** Companies first, then independent sources, each sorted by slug */
export function getSources(): SourceInfo[] {
  return [
    ...toSourceInfo(providerRegistry, "company"),
    ...toSourceInfo(independentRegistry, "independent"),
  ];
}

export function listSources(): void {
  console.log(JSON.stringify(getSources(), null, 2));
}

export async function openArticle(index: number): Promise<void> {
  const articles = await loadLastList();
  if (!articles) {
    console.error(ERROR_MESSAGES.noLastList);
    process.exit(1);
  }

  const article = articles[index - 1];
  if (!article) {
    console.error(ERROR_MESSAGES.openIndexOutOfRange(index, articles.length));
    process.exit(1);
  }

  if (!(await openInBrowser(article.url))) {
    console.error(ERROR_MESSAGES.openFailed(article.url));
    process.exit(1);
  }
  console.log(`Opened ${article.title}: ${article.url}`);
}

export function printCompletion(shell: Shell): void {
  process.stdout.write(generateCompletion(shell));
}
