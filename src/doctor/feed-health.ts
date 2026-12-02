import type { DataProvider } from "../providers";
import { HttpError } from "../providers";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export enum FeedStatus {
  /** Fetch or parse failed */
  Error = "error",
  /** Feed returned no dated posts */
  Empty = "empty",
  /** Latest post is older than the stale threshold */
  Stale = "stale",
  Ok = "ok",
}

/** Worst first, so problems sort to the top of the report. */
const STATUS_ORDER: FeedStatus[] = [FeedStatus.Error, FeedStatus.Empty, FeedStatus.Stale, FeedStatus.Ok];

export interface FeedHealth {
  source: string;
  sourceType: "company" | "independent";
  status: FeedStatus;
  /** HTTP status of the response, or null when the request never got one (timeout, DNS, TLS) */
  httpStatus: number | null;
  /** ISO date of the newest post, or null when the feed has none */
  latestPost: string | null;
  /** Whole days since the newest post */
  ageDays: number | null;
  error?: string;
}

export interface FeedTarget {
  source: string;
  sourceType: FeedHealth["sourceType"];
  provider: DataProvider;
}

export async function checkFeed(target: FeedTarget, staleDays: number, now: Date = new Date()): Promise<FeedHealth> {
  const { source, sourceType, provider } = target;
  try {
    const { status, articles } = await provider.check();
    const times = articles
      .map((a) => (a.publishedAt ? new Date(a.publishedAt).getTime() : NaN))
      .filter((t) => !isNaN(t));

    if (times.length === 0) {
      return { source, sourceType, status: FeedStatus.Empty, httpStatus: status, latestPost: null, ageDays: null };
    }

    const latest = Math.max(...times);
    const ageDays = Math.max(0, Math.floor((now.getTime() - latest) / MS_PER_DAY));
    return {
      source,
      sourceType,
      status: ageDays > staleDays ? FeedStatus.Stale : FeedStatus.Ok,
      httpStatus: status,
      latestPost: new Date(latest).toISOString(),
      ageDays,
    };
  } catch (err) {
    return {
      source,
      sourceType,
      status: FeedStatus.Error,
      httpStatus: err instanceof HttpError ? err.status : null,
      latestPost: null,
      ageDays: null,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function sortByStatus(results: FeedHealth[]): FeedHealth[] {
  return [...results].sort(
    (a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.source.localeCompare(b.source)
  );
}

export function isHealthy(result: FeedHealth): boolean {
  return result.status === FeedStatus.Ok;
}

export function formatReport(results: FeedHealth[], staleDays: number): string {
  const header = ["SOURCE", "HTTP", "LATEST POST", "AGE", "STATUS"];
  const rows = results.map((r) => [
    r.source,
    r.httpStatus?.toString() ?? "-",
    r.latestPost?.slice(0, 10) ?? "-",
    r.ageDays === null ? "-" : `${r.ageDays}d`,
    r.error ? `${r.status}: ${r.error}` : r.status,
  ]);

  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((row) => row[i]!.length)));
  const line = (cells: string[]) =>
    cells
      .map((c, i) => (i === cells.length - 1 ? c : c.padEnd(widths[i]!)))
      .join("  ")
      .trimEnd();

  const counts = STATUS_ORDER.map((s) => [s, results.filter((r) => r.status === s).length] as const)
    .filter(([, n]) => n > 0)
    .map(([s, n]) => `${n} ${s}`);

  return [line(header), ...rows.map(line), "", `${counts.join(", ")} (stale after ${staleDays} days)`].join("\n");
}
