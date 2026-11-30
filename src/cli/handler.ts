import type { ParsedFlags } from "../types/cli";
import type { SourceInfo, SourceKind } from "../types";
import { ProviderArticleRepository } from "../dao";
import { providerRegistry, independentRegistry, type DataProvider } from "../providers";

const articleRepository = new ProviderArticleRepository();

export async function listArticles(flags: ParsedFlags): Promise<void> {
  const articles = await articleRepository.list(flags);
  console.log(JSON.stringify(articles, null, 2));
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
