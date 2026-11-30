import type { ParsedFlags } from "../types/cli";
import type { Article } from "../types";
import { ProviderArticleRepository, ReadStateStore } from "../dao";
import type { ArticleRepository } from "../dao";

export interface ListArticlesDeps {
  repository: ArticleRepository;
  readStateStore: ReadStateStore;
}

export async function listArticles(
  flags: ParsedFlags,
  { repository, readStateStore }: ListArticlesDeps = {
    repository: new ProviderArticleRepository(),
    readStateStore: new ReadStateStore(),
  },
): Promise<Article[]> {
  const listed = await repository.list(flags);
  const state = await readStateStore.load();
  const articles = flags.unseen ? listed.filter((a) => !state.seenUrls.has(a.url)) : listed;

  console.log(JSON.stringify(articles, null, 2));

  for (const article of articles) state.seenUrls.add(article.url);
  state.lastRunAt = new Date().toISOString();
  try {
    await readStateStore.save(state);
  } catch (err) {
    console.error(`Failed to save read state: ${err}`);
  }

  return articles;
}
