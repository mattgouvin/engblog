import type { ParsedFlags } from "../types/cli";
import { providerRegistry, independentRegistry, ALL_INDEPENDENT_SOURCES } from "../providers";
import { SourceType } from "../constants/sources";
import { DEFAULT_STALE_DAYS } from "../constants/commands";
import { checkFeed, formatReport, isHealthy, sortByStatus, type FeedTarget } from "../doctor/feed-health";

/** Fetches every selected feed live (bypassing the cache), prints a health table, and exits 1 if any feed is unhealthy. */
export async function doctor(flags: ParsedFlags): Promise<void> {
  const staleDays = flags.staleDays ?? DEFAULT_STALE_DAYS;
  const results = sortByStatus(
    await Promise.all(feedTargets(flags).map((target) => checkFeed(target, staleDays)))
  );

  console.log(formatReport(results, staleDays));
  if (!results.every(isHealthy)) process.exitCode = 1;
}

function feedTargets(flags: ParsedFlags): FeedTarget[] {
  const includeCompanies = !flags.sources || flags.sources.includes(SourceType.Companies);
  const includeIndependent = !flags.sources || flags.sources.includes(SourceType.Independent);

  return [
    ...(includeCompanies ? flags.companies : []).map((source) => ({
      source,
      sourceType: "company" as const,
      provider: providerRegistry[source],
    })),
    ...(includeIndependent ? ALL_INDEPENDENT_SOURCES : []).map((source) => ({
      source,
      sourceType: "independent" as const,
      provider: independentRegistry[source],
    })),
  ];
}
