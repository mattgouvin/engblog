import type { Company } from "../types";
import type { ContentFilterIdentifier } from "../constants/filters";
import { VALID_FORMATS, DEFAULT_FORMAT, type OutputFormat } from "../constants/formats";

export const ERROR_MESSAGES = {
  unknownCommand: (cmd: string) => `Unknown command: ${cmd}`,
  shellInvalid: (validShells: string[]) => `completions requires a shell: ${validShells.join(", ")}`,
  companiesRequired: "--companies requires at least one company name",
  unknownCompanies: (invalid: string[]) => `Unknown companies: ${invalid.join(", ")}`,
  daysBackInvalid: "--daysBack must be a positive integer",
  startInvalid: "--start must be a valid date (e.g., 2025-01-15 or 2025-01-15T00:00:00Z)",
  endInvalid: "--end must be a valid date (e.g., 2025-01-15 or 2025-01-15T00:00:00Z)",
  includeInvalid: (validFilters: ContentFilterIdentifier[]) => `--include must be one of: ${validFilters.join(", ")}`,
  excludeInvalid: (validFilters: ContentFilterIdentifier[]) => `--exclude must be one of: ${validFilters.join(", ")}`,
  filterOverlap: (overlapping: ContentFilterIdentifier[]) => `Cannot use the same filter in both --include and --exclude: ${overlapping.join(", ")}`,
  limitInvalid: "--limit must be a positive integer",
  daysBackMutuallyExclusive: "--daysBack cannot be used together with --start or --end",
  dateRangeIncomplete: "Both --start and --end must be provided together",
  formatInvalid: (validFormats: OutputFormat[]) => `--format must be one of: ${validFormats.join(", ")}`,
  openIndexRequired: "open requires an article number, e.g. engblog open 3",
  openIndexInvalid: (value: string) => `open: "${value}" is not a positive integer`,
  noLastList: "No saved article list. Run engblog list-articles first.",
  openIndexOutOfRange: (index: number, count: number) =>
    `open: article ${index} does not exist; the last list has ${count} article${count === 1 ? "" : "s"}`,
  openFailed: (url: string) => `Failed to open ${url} in the browser`,
  unknownFlag: (flag: string) => `Unknown flag: ${flag}`,
  unexpectedArgs: (cmd: string, args: string[]) => `${cmd} takes no arguments: ${args.join(" ")}`,
  sourcesInvalid: `--sources values must be one or more of: companies, independent`,
  noFeed: (sources: string[]) => `Skipped sources without a feed: ${sources.join(", ")}`,
  searchRequired: "--search requires non-empty text",
  staleDaysInvalid: "--staleDays must be a positive integer",
  flagNotSupported: (flag: string, command: string) => `${flag} is not supported by ${command}`,
  sourcesIndependentCompaniesConflict: `--sources independent and --companies are mutually exclusive`,
} as const;

export const HELP_MESSAGES = {
  global: `Usage: engblog <command> [options]

Commands:
  list-articles    List articles from engineering blogs
  export-opml      Print every source's feed as OPML for import into a feed reader
  list-sources     List every source slug, its type, and feed URL
  open <n>         Open article n from the last list-articles result in the browser
  completions      Print a shell completion script (bash, zsh, fish)
  doctor           Check each feed's HTTP status, latest post date, and staleness

Global options:
  --help, -h       Show help`,

  listArticles: (validCompanies: Company[], validFilters: ContentFilterIdentifier[]) => `Usage: engblog list-articles [--companies|-c <slug> ...] [--daysBack|-d <n> | --start|-s <date> --end|-e <date>] [--include|-i <filter> ...] [--exclude|-x <filter> ...] [--no-cache] [--search <text>] [--limit|-n <n>] [--format|-f <format>]

  --companies, -c    Space-separated list of company slugs (default: all)
                     Valid: ${validCompanies.join(", ")}
  --daysBack, -d     Only return articles from last N days (mutually exclusive with --start/--end)
  --start, -s        Start (inclusive): YYYY-MM-DD for the start of that UTC day, or a full datetime
                     (mutually exclusive with --daysBack)
  --end, -e          End (inclusive): YYYY-MM-DD for the end of that UTC day, or a full datetime
                     (mutually exclusive with --daysBack)
  --include, -i      Include only articles matching filter (can be used multiple times)
                     Valid: ${validFilters.join(", ")}
  --exclude, -x      Exclude articles matching filter (can be used multiple times)
                     Valid: ${validFilters.join(", ")}
  --sources          Source types to include: companies, independent (default: both)
  --search           Only return articles whose title contains <text> (case-insensitive)
  --limit, -n        Return at most N articles, newest first
  --format, -f       Output format (default: ${DEFAULT_FORMAT})
                     Valid: ${VALID_FORMATS.join(", ")}

Defaults for --companies, --include, and --exclude, plus extra RSS feeds, come from
$XDG_CONFIG_HOME/engblog/config.json (default ~/.config/engblog/config.json).
A flag replaces the config value for that option. "format" sets the default --format.`,

  exportOpml: (validCompanies: Company[]) => `Usage: engblog export-opml [--companies|-c <slug> ...] [--sources <type> ...]

Prints OPML to stdout. Sources without a feed (e.g., asana) are skipped with a note on stderr.

  --companies, -c    Space-separated list of company slugs (default: all)
                     Valid: ${validCompanies.join(", ")}
  --sources          Source types to include: companies, independent (default: both)
  --no-cache         Skip cached results and fetch every source fresh (cache is still updated)`,

  listSources: `Usage: engblog list-sources

Print every source as JSON: slug, type (company or independent), and the feed URL it fetches.
Asana has no feed, so its URL is the page it scrapes.`,

  doctor: (validCompanies: Company[], defaultStaleDays: number) => `Usage: engblog doctor [--companies|-c <slug> ...] [--sources <type> ...] [--staleDays <n>]

Fetches each feed live, bypassing the cache, and reports its HTTP status, latest post date, and health.
Exits 1 if any feed errors, has no dated posts, or is stale.

  --companies, -c    Space-separated list of company slugs (default: all)
                     Valid: ${validCompanies.join(", ")}
  --sources          Source types to check: companies, independent (default: both)
  --staleDays        Flag a feed as stale when its latest post is older than N days (default: ${defaultStaleDays})`,

  open: `Usage: engblog open <n>

  Opens article n (1-based) from the last list-articles result in the default browser.`,

  completions: `Usage: engblog completions <bash|zsh|fish>

Print a completion script for engblog.

  bash    Add to ~/.bashrc:  source <(engblog completions bash)
  zsh     Add to ~/.zshrc:   source <(engblog completions zsh)
  fish    Run once:          engblog completions fish > ~/.config/fish/completions/engblog.fish`,
} as const;
