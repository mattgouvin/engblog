import { describe, expect, test } from "bun:test";
import { filterRegistry } from "../../src/filters/registry";
import { ContentFilterIdentifier } from "../../src/constants/filters";
import type { Article } from "../../src/types";

const article = (title: string) => ({ title }) as Article;

const cases: Record<ContentFilterIdentifier, { match: string[]; noMatch: string[] }> = {
  [ContentFilterIdentifier.AI]: {
    match: ["Building agents with Claude", "Scaling machine learning at Uber"],
    noMatch: ["Migrating our CSS to Tailwind"],
  },
  [ContentFilterIdentifier.Infra]: {
    match: ["Running Kubernetes at scale", "Lessons from a database outage", "How we cut CDN costs"],
    noMatch: ["Designing a new onboarding flow"],
  },
  [ContentFilterIdentifier.Security]: {
    match: ["Rolling out passkeys", "Patching a critical vulnerability", "Our approach to zero trust"],
    noMatch: ["Rewriting the checkout page in React"],
  },
  [ContentFilterIdentifier.Data]: {
    match: ["Upgrading Postgres with zero downtime", "Building a data lake on S3", "Kafka consumer lag explained"],
    noMatch: ["Shipping a new iOS widget"],
  },
  [ContentFilterIdentifier.Frontend]: {
    match: ["Improving web performance with Next.js", "Our design system journey", "TypeScript at scale"],
    noMatch: ["Sharding Kafka topics"],
  },
  [ContentFilterIdentifier.Mobile]: {
    match: ["Migrating to Jetpack Compose", "Faster iOS builds with Xcode caching", "Android startup time"],
    noMatch: ["Querying BigQuery from dbt"],
  },
};

describe("filterRegistry", () => {
  for (const [id, { match, noMatch }] of Object.entries(cases)) {
    const filter = filterRegistry[id as ContentFilterIdentifier];
    for (const title of match) {
      test(`${id} matches "${title}"`, () => expect(filter.matches(article(title))).toBe(true));
    }
    for (const title of noMatch) {
      test(`${id} does not match "${title}"`, () => expect(filter.matches(article(title))).toBe(false));
    }
  }
});
