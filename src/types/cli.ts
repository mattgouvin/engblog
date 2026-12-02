import type { Company } from "./index";
import type { ContentFilterIdentifier } from "../constants/filters";
import type { SourceType } from "../constants/sources";
import type { CliCommand } from "../constants/commands";
import type { Shell } from "../cli/completions";
import type { OutputFormat } from "../constants/formats";
import type { FeedConfig } from "../config";

export type ParsedArgs =
  | { command: CliCommand.ListArticles | CliCommand.ExportOpml | CliCommand.ListSources | CliCommand.Doctor; flags: ParsedFlags }
  | { command: CliCommand.Open; index: number }
  | { command: CliCommand.Completions; shell: Shell };

export interface ParsedFlags {
  companies: Company[];
  startDate?: Date;
  endDate?: Date;
  includeFilters: ContentFilterIdentifier[];
  excludeFilters: ContentFilterIdentifier[];
  sources?: SourceType[];
  /** Extra RSS feeds from the config file, fetched as independent sources */
  feeds?: FeedConfig[];
  /** Skip cached results and fetch every source fresh */
  noCache?: boolean;
  /** Case-insensitive substring to match against article titles */
  search?: string;
  limit?: number;
  format: OutputFormat;
  /** doctor only: days without a new post before a feed counts as stale */
  staleDays?: number;
}

export interface FlagProcessor<T> {
  parse(args: string[], index: number): FlagProcessorResult<T>;
}

export interface FlagProcessorResult<T> {
  value: T;
  /** New index position after consuming arguments */
  nextIndex: number;
}
