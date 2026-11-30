import type { ParsedFlags } from "../types/cli";
import { ProviderArticleRepository } from "../dao";
import { providerRegistry, independentRegistry, ALL_INDEPENDENT_SOURCES } from "../providers";
import type { DataProvider } from "../providers";
import { SourceType } from "../constants/sources";
import { buildOpml } from "../export";
import type { OpmlFeed } from "../export";
import { ERROR_MESSAGES } from "./messages";

const articleRepository = new ProviderArticleRepository();

export async function listArticles(flags: ParsedFlags): Promise<void> {
  const articles = await articleRepository.list(flags);
  console.log(JSON.stringify(articles, null, 2));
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
