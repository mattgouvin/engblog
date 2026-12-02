import type { Company } from "../types";
import { ALL_COMPANIES } from "../providers";
import { CliCommand, DEFAULT_STALE_DAYS } from "../constants/commands";
import { CliFlag } from "./flags/definitions";
import { ERROR_MESSAGES, HELP_MESSAGES } from "./messages";
import { VALID_FILTERS, ContentFilterIdentifier } from "../constants/filters";
import type { ParsedArgs, ParsedFlags } from "../types/cli";
import { SourceType } from "../constants/sources";
import { CompaniesFlag } from "./flags/companies";
import { DaysBackFlag, DateFlag, EndDateFlag, PositiveIntFlag } from "./flags/date";
import { FilterFlag } from "./flags/filter";
import { SearchFlag } from "./flags/search";
import { LimitFlag } from "./flags/limit";
import { Shell, VALID_SHELLS } from "./completions";
import { FormatFlag } from "./flags/format";
import { DEFAULT_FORMAT, type OutputFormat } from "../constants/formats";
import type { EngblogConfig } from "../config";

/** Parses argv. Config values are defaults; a flag replaces the config value for its option. */
export function parseCliArgs(argv: string[], config: EngblogConfig = {}): ParsedArgs {
  const args = argv.slice(2);

  if (args.length === 0 || CliFlag.Help.isFlag(args[0]!)) {
    console.log(HELP_MESSAGES.global);
    process.exit(0);
  }

  const command = args[0]! as CliCommand;
  if (!Object.values(CliCommand).includes(command)) {
    console.error(ERROR_MESSAGES.unknownCommand(command));
    process.exit(1);
  }

  if (command === CliCommand.ListSources) {
    parseListSourcesFlags(args.slice(1));
  }

  if (command === CliCommand.Open) {
    return { command, index: parseOpenIndex(args.slice(1)) };
  }

  if (command === CliCommand.Completions) {
    return { command, shell: parseShell(args.slice(1)) };
  }

  const flags = parseFlags(args.slice(1), command, config);

  return { command, flags };
}

function parseOpenIndex(args: string[]): number {
  if (args.some((arg) => CliFlag.Help.isFlag(arg))) {
    console.log(HELP_MESSAGES.open);
    process.exit(0);
  }

  const value = args[0];
  if (value === undefined) {
    console.error(ERROR_MESSAGES.openIndexRequired);
    process.exit(1);
  }
  if (args.length > 1) {
    console.error(ERROR_MESSAGES.unknownFlag(args[1]!));
    process.exit(1);
  }
  if (!/^[1-9]\d*$/.test(value)) {
    console.error(ERROR_MESSAGES.openIndexInvalid(value));
    process.exit(1);
  }
  return Number(value);
}

function parseListSourcesFlags(args: string[]): void {
  for (const arg of args) {
    if (CliFlag.Help.isFlag(arg)) {
      console.log(HELP_MESSAGES.listSources);
      process.exit(0);
    }
  }
  if (args.length > 0) {
    console.error(ERROR_MESSAGES.unexpectedArgs(CliCommand.ListSources, args));
    process.exit(1);
  }
}

function parseShell(args: string[]): Shell {
  const [shell, ...rest] = args;
  if (shell !== undefined && CliFlag.Help.isFlag(shell)) {
    console.log(HELP_MESSAGES.completions);
    process.exit(0);
  }
  if (!VALID_SHELLS.includes(shell as Shell) || rest.length > 0) {
    console.error(ERROR_MESSAGES.shellInvalid(VALID_SHELLS));
    process.exit(1);
  }
  return shell as Shell;
}
/** Flags doctor accepts. Any other known flag is rejected for doctor, and --staleDays is rejected elsewhere. */
const DOCTOR_FLAGS = [CliFlag.Companies, CliFlag.Sources, CliFlag.StaleDays];
const KNOWN_FLAGS = [
  CliFlag.Companies, CliFlag.DaysBack, CliFlag.Start, CliFlag.End, CliFlag.Include,
  CliFlag.Exclude, CliFlag.Search, CliFlag.Limit, CliFlag.Format, CliFlag.Sources, CliFlag.StaleDays,
];

function parseFlags(args: string[], command: string, config: EngblogConfig): ParsedFlags {
  const companiesProcessor = new CompaniesFlag();
  const daysBackProcessor = new DaysBackFlag();
  const startDateProcessor = new DateFlag(ERROR_MESSAGES.startInvalid);
  const endDateProcessor = new EndDateFlag(ERROR_MESSAGES.endInvalid);
  const includeProcessor = new FilterFlag(ERROR_MESSAGES.includeInvalid);
  const excludeProcessor = new FilterFlag(ERROR_MESSAGES.excludeInvalid);
  const searchProcessor = new SearchFlag();
  const limitProcessor = new LimitFlag();
  const formatProcessor = new FormatFlag();
  const staleDaysProcessor = new PositiveIntFlag(ERROR_MESSAGES.staleDaysInvalid);

  let companies: Company[] | undefined;
  let daysBack: { startDate: Date; endDate: Date } | undefined;
  let startDate: Date | undefined;
  let endDate: Date | undefined;
  const includeFilters: ContentFilterIdentifier[] = [];
  const excludeFilters: ContentFilterIdentifier[] = [];
  let sources: SourceType[] | undefined;
  let noCache = false;
  let search: string | undefined;
  let limit: number | undefined;
  let format: OutputFormat | undefined;
  let staleDays: number | undefined;

  let i = 0;
  while (i < args.length) {
    const arg = args[i]!;

    const known = KNOWN_FLAGS.find((flag) => flag.isFlag(arg));
    if (command === CliCommand.Doctor && known && !DOCTOR_FLAGS.includes(known)) {
      console.error(ERROR_MESSAGES.flagNotSupported(arg, command));
      process.exit(1);
    }
    if (known === CliFlag.StaleDays && command !== CliCommand.Doctor) {
      console.error(ERROR_MESSAGES.flagNotSupported(arg, command));
      process.exit(1);
    }

    if (CliFlag.Companies.isFlag(arg)) {
      const result = companiesProcessor.parse(args, i);
      companies = result.value;
      i = result.nextIndex;
    } else if (CliFlag.DaysBack.isFlag(arg)) {
      const result = daysBackProcessor.parse(args, i);
      daysBack = result.value;
      i = result.nextIndex;
    } else if (CliFlag.Start.isFlag(arg)) {
      const result = startDateProcessor.parse(args, i);
      startDate = result.value;
      i = result.nextIndex;
    } else if (CliFlag.End.isFlag(arg)) {
      const result = endDateProcessor.parse(args, i);
      endDate = result.value;
      i = result.nextIndex;
    } else if (CliFlag.Include.isFlag(arg)) {
      const result = includeProcessor.parse(args, i);
      includeFilters.push(result.value);
      i = result.nextIndex;
    } else if (CliFlag.Exclude.isFlag(arg)) {
      const result = excludeProcessor.parse(args, i);
      excludeFilters.push(result.value);
      i = result.nextIndex;
    } else if (CliFlag.Search.isFlag(arg)) {
      const result = searchProcessor.parse(args, i);
      search = result.value;
      i = result.nextIndex;
    } else if (CliFlag.Limit.isFlag(arg)) {
      const result = limitProcessor.parse(args, i);
      limit = result.value;
      i = result.nextIndex;
    } else if (CliFlag.Format.isFlag(arg)) {
      const result = formatProcessor.parse(args, i);
      format = result.value;
      i = result.nextIndex;
    } else if (CliFlag.StaleDays.isFlag(arg)) {
      const result = staleDaysProcessor.parse(args, i);
      staleDays = result.value;
      i = result.nextIndex;
    } else if (CliFlag.Sources.isFlag(arg)) {
      const values: SourceType[] = [];
      let j = i + 1;
      while (j < args.length && !args[j]!.startsWith("-")) {
        const val = args[j]!;
        if (val !== SourceType.Companies && val !== SourceType.Independent) {
          console.error(ERROR_MESSAGES.sourcesInvalid);
          process.exit(1);
        }
        values.push(val as SourceType);
        j++;
      }
      if (values.length === 0) {
        console.error(ERROR_MESSAGES.sourcesInvalid);
        process.exit(1);
      }
      sources = values;
      i = j;
    } else if (CliFlag.NoCache.isFlag(arg)) {
      noCache = true;
      i++;
    } else if (CliFlag.Help.isFlag(arg)) {
      if (command === CliCommand.ListArticles) {
        console.log(HELP_MESSAGES.listArticles(ALL_COMPANIES, VALID_FILTERS));
      } else if (command === CliCommand.Doctor) {
        console.log(HELP_MESSAGES.doctor(ALL_COMPANIES, DEFAULT_STALE_DAYS));
      } else if (command === CliCommand.ExportOpml) {
        console.log(HELP_MESSAGES.exportOpml(ALL_COMPANIES));
      } else {
        console.log(HELP_MESSAGES.global);
      }
      process.exit(0);
    } else if (arg.startsWith("-")) {
      console.error(ERROR_MESSAGES.unknownFlag(arg));
      process.exit(1);
    } else {
      i++;
    }
  }

  validateFlags({
    daysBack,
    startDate,
    endDate,
    includeFilters,
    excludeFilters,
    sources,
    companies,
  });

  // A flag that sets --include or --exclude replaces both config filter lists
  const filtersFromCli = includeFilters.length > 0 || excludeFilters.length > 0;

  // Apply daysBack transformation if provided
  if (daysBack) {
    startDate = daysBack.startDate;
    endDate = daysBack.endDate;
  }

  return {
    companies: companies ?? config.companies ?? ALL_COMPANIES,
    startDate,
    endDate,
    includeFilters: filtersFromCli ? includeFilters : (config.include ?? []),
    excludeFilters: filtersFromCli ? excludeFilters : (config.exclude ?? []),
    sources,
    feeds: config.feeds ?? [],
    noCache,
    search,
    limit,
    format: format ?? config.format ?? DEFAULT_FORMAT,
    staleDays,
  };
}

function validateFlags(flags: {
  daysBack?: { startDate: Date; endDate: Date };
  startDate?: Date;
  endDate?: Date;
  includeFilters: ContentFilterIdentifier[];
  excludeFilters: ContentFilterIdentifier[];
  sources?: SourceType[];
  companies?: Company[];
}): void {
  // Validate --sources community + --companies conflict
  if (
    flags.sources &&
    flags.sources.length === 1 &&
    flags.sources[0] === SourceType.Independent &&
    flags.companies
  ) {
    console.error(ERROR_MESSAGES.sourcesIndependentCompaniesConflict);
    process.exit(1);
  }

  // Validate mutually exclusive date options
  if (flags.daysBack && (flags.startDate || flags.endDate)) {
    console.error(ERROR_MESSAGES.daysBackMutuallyExclusive);
    process.exit(1);
  }

  if ((flags.startDate || flags.endDate) && !(flags.startDate && flags.endDate)) {
    console.error(ERROR_MESSAGES.dateRangeIncomplete);
    process.exit(1);
  }

  // Validate filter overlap
  const excludeSet = new Set(flags.excludeFilters);
  const overlap = flags.includeFilters.filter((f) => excludeSet.has(f));
  if (overlap.length > 0) {
    console.error(ERROR_MESSAGES.filterOverlap(overlap));
    process.exit(1);
  }
}
