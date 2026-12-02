export enum CliCommand {
  ListArticles = "list-articles",
  ExportOpml = "export-opml",
  ListSources = "list-sources",
  Open = "open",
  Completions = "completions",
  Doctor = "doctor",
}

/** Default --staleDays for doctor: a feed whose newest post is older than this is flagged stale. */
export const DEFAULT_STALE_DAYS = 30;
