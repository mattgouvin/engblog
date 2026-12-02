import { describe, test, expect, beforeEach, afterEach, spyOn } from "bun:test";
import type { Mock } from "bun:test";
import { parseCliArgs } from "../../src/cli/parser";
import { ContentFilterIdentifier } from "../../src/constants/filters";
import { SourceType } from "../../src/constants/sources";
import { Company } from "../../src/types";
import { ALL_COMPANIES } from "../../src/providers";
import type { ParsedArgs } from "../../src/types/cli";

// Narrows the ParsedArgs union to its list-articles form
const withFlags = (parsed: ParsedArgs) => {
  if (!("flags" in parsed)) throw new Error("expected flags");
  return parsed;
};
import { CliCommand } from "../../src/constants/commands";
import { Shell } from "../../src/cli/completions";
import { OutputFormat } from "../../src/constants/formats";

// argv structure: [node, script, command, ...flags]
const argv = (...flags: string[]) => ["bun", "engblog", "list-articles", ...flags];

function parseList(args: string[]) {
  const result = parseCliArgs(args);
  if (result.command !== CliCommand.ListArticles) throw new Error(`Expected list-articles, got ${result.command}`);
  return result;
}

describe("--sources flag", () => {
  let exitSpy: Mock<typeof process.exit>;
  let errorSpy: Mock<typeof console.error>;

  beforeEach(() => {
    exitSpy = spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as never);
    errorSpy = spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });

  // Scenario: Default behavior unchanged
  test("omitting --sources returns sources: undefined", () => {
    const result = parseList(argv());
    expect(result.flags.sources).toBeUndefined();
  });

  // Scenario: Companies-only flag parses correctly
  test("--sources companies sets sources: ['companies']", () => {
    const result = parseList(argv("--sources", "companies"));
    expect(result.flags.sources).toEqual([SourceType.Companies]);
  });

  // Scenario: Community-only flag parses correctly
  test("--sources independent sets sources: ['independent']", () => {
    const result = parseList(argv("--sources", "independent"));
    expect(result.flags.sources).toEqual([SourceType.Independent]);
  });

  // Scenario: Both values (equivalent to default)
  test("--sources companies independent sets sources: ['companies', 'independent']", () => {
    const result = parseList(argv("--sources", "companies", "independent"));
    expect(result.flags.sources).toEqual([SourceType.Companies, SourceType.Independent]);
  });

  // Scenario: Invalid source type
  test("--sources unknown exits 1 and lists valid values", () => {
    expect(() => parseList(argv("--sources", "unknown"))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("companies"));
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("independent"));
  });

  // Scenario: --sources with no values
  test("--sources with no values exits 1", () => {
    expect(() => parseList(argv("--sources"))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  // Scenario: Conflict with --companies when sources is independent-only
  test("--sources independent --companies google exits 1 with mutual exclusion error", () => {
    expect(() =>
      parseList(argv("--sources", "independent", "--companies", "google"))
    ).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("mutually exclusive"));
  });

  // Scenario: --sources companies + --companies is allowed
  test("--sources companies --companies google is valid", () => {
    const result = parseList(argv("--sources", "companies", "--companies", "google"));
    expect(result.flags.sources).toEqual([SourceType.Companies]);
    expect(result.flags.companies).toEqual([Company.Google]);
  });

  // Scenario: Compatible with other flags
  test("--sources independent --daysBack 7 parses correctly", () => {
    const result = parseList(argv("--sources", "independent", "--daysBack", "7"));
    expect(result.flags.sources).toEqual([SourceType.Independent]);
    expect(result.flags.startDate).toBeInstanceOf(Date);
    expect(result.flags.endDate).toBeInstanceOf(Date);
  });

  // Scenario: Compatible with date and content filters (full spec scenario)
  test("--sources independent --daysBack 7 --include ai parses correctly", () => {
    const result = parseList(argv("--sources", "independent", "--daysBack", "7", "--include", "ai"));
    expect(result.flags.sources).toEqual([SourceType.Independent]);
    expect(result.flags.startDate).toBeInstanceOf(Date);
    expect(result.flags.endDate).toBeInstanceOf(Date);
    expect(result.flags.includeFilters).toEqual([ContentFilterIdentifier.AI]);
  });
});

describe("--start and --end", () => {
  test("date-only values cover the whole UTC day", () => {
    const result = parseList(argv("--start", "2025-01-15", "--end", "2025-01-15"));
    expect(result.flags.startDate?.toISOString()).toBe("2025-01-15T00:00:00.000Z");
    expect(result.flags.endDate?.toISOString()).toBe("2025-01-15T23:59:59.999Z");
  });

  test("full datetimes are used as given", () => {
    const result = parseList(argv("--start", "2025-01-15T08:30:00Z", "--end", "2025-01-15T12:00:00Z"));
    expect(result.flags.startDate?.toISOString()).toBe("2025-01-15T08:30:00.000Z");
    expect(result.flags.endDate?.toISOString()).toBe("2025-01-15T12:00:00.000Z");
  });

  test("short flags -s and -e work", () => {
    const result = parseList(argv("-s", "2025-01-15", "-e", "2025-01-16"));
    expect(result.flags.startDate?.toISOString()).toBe("2025-01-15T00:00:00.000Z");
    expect(result.flags.endDate?.toISOString()).toBe("2025-01-16T23:59:59.999Z");
  });
});

describe("--format", () => {
  let exitSpy: Mock<typeof process.exit>;
  let errorSpy: Mock<typeof console.error>;

  beforeEach(() => {
    exitSpy = spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as never);
    errorSpy = spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });

  test("defaults to table", () => {
    expect(parseList(argv()).flags.format).toBe(OutputFormat.Table);
  });

  test.each(Object.values(OutputFormat))("--format %s parses", (format) => {
    expect(parseList(argv("--format", format)).flags.format).toBe(format);
  });

  test("short flag -f works", () => {
    expect(parseList(argv("-f", "csv")).flags.format).toBe(OutputFormat.Csv);
  });

  test("unknown format exits 1 and lists valid values", () => {
    expect(() => parseList(argv("--format", "xml"))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith("--format must be one of: table, markdown, json, csv");
  });

  test("missing value exits 1", () => {
    expect(() => parseList(argv("--format"))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
  });
});

describe("--search", () => {
  let exitSpy: Mock<typeof process.exit>;
  let errorSpy: Mock<typeof console.error>;

  beforeEach(() => {
    exitSpy = spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as never);
    errorSpy = spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });

  test("omitting --search returns search: undefined", () => {
    expect(parseList(argv()).flags.search).toBeUndefined();
  });

  test("--search takes the next argument, trimmed", () => {
    expect(parseList(argv("--search", "  Rate Limiting ")).flags.search).toBe("Rate Limiting");
  });

  test("--search combines with other flags", () => {
    const result = parseList(argv("--search", "kafka", "--include", "ai"));
    expect(result.flags.search).toBe("kafka");
    expect(result.flags.includeFilters).toEqual([ContentFilterIdentifier.AI]);
  });

  test("--search with no value exits 1", () => {
    expect(() => parseList(argv("--search"))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("--search"));
  });

  test("--search with blank value exits 1", () => {
    expect(() => parseList(argv("--search", "   "))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
  });
});

describe("--limit", () => {
  let exitSpy: Mock<typeof process.exit>;
  let errorSpy: Mock<typeof console.error>;

  beforeEach(() => {
    exitSpy = spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as never);
    errorSpy = spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });

  test("omitting --limit returns limit: undefined", () => {
    expect(parseList(argv()).flags.limit).toBeUndefined();
  });

  test("--limit 5 sets limit: 5", () => {
    expect(parseList(argv("--limit", "5")).flags.limit).toBe(5);
  });

  test("short flag -n works", () => {
    expect(parseList(argv("-n", "3")).flags.limit).toBe(3);
  });

  test.each(["0", "-1", "abc", "2.5", "5abc"])("--limit %s exits 1", (value) => {
    expect(() => parseList(argv("--limit", value))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("--limit must be a positive integer"));
  });

  test("--limit with no value exits 1", () => {
    expect(() => parseList(argv("--limit"))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
  });
});

describe("list-sources", () => {
  const sourcesArgv = (...rest: string[]) => ["bun", "engblog", "list-sources", ...rest];
  let exitSpy: Mock<typeof process.exit>;
  let errorSpy: Mock<typeof console.error>;
  let logSpy: Mock<typeof console.log>;

  beforeEach(() => {
    exitSpy = spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as never);
    errorSpy = spyOn(console, "error").mockImplementation(() => {});
    logSpy = spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    exitSpy.mockRestore();
    errorSpy.mockRestore();
    logSpy.mockRestore();
  });

  test("parses with no arguments", () => {
    expect(parseCliArgs(sourcesArgv()).command).toBe(CliCommand.ListSources);
  });

  test("--help prints list-sources usage and exits 0", () => {
    expect(() => parseCliArgs(sourcesArgv("--help"))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(0);
    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining("Usage: engblog list-sources"));
  });

  test("rejects list-articles flags", () => {
    expect(() => parseCliArgs(sourcesArgv("--companies", "google"))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("takes no arguments"));
  });
});

describe("open command", () => {
  let exitSpy: Mock<typeof process.exit>;
  let errorSpy: Mock<typeof console.error>;
  const openArgv = (...args: string[]) => ["bun", "engblog", "open", ...args];

  beforeEach(() => {
    exitSpy = spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as never);
    errorSpy = spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });

  test("open 3 parses index 3", () => {
    expect(parseCliArgs(openArgv("3"))).toEqual({ command: CliCommand.Open, index: 3 });
  });

  test.each([["0"], ["-1"], ["abc"], ["1.5"], ["2x"]])("open %s exits 1", (value) => {
    expect(() => parseCliArgs(openArgv(value))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
  });

  test("open with no index exits 1", () => {
    expect(() => parseCliArgs(openArgv())).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("requires an article number"));
  });

  test("open with extra arguments exits 1", () => {
    expect(() => parseCliArgs(openArgv("1", "2"))).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
  });
});

describe("completions command", () => {
  let exitSpy: Mock<typeof process.exit>;
  let errorSpy: Mock<typeof console.error>;

  beforeEach(() => {
    exitSpy = spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as never);
    errorSpy = spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });

  for (const shell of Object.values(Shell)) {
    test(`accepts ${shell}`, () => {
      const result = parseCliArgs(["bun", "engblog", CliCommand.Completions, shell]);

      expect(result.command).toBe(CliCommand.Completions);
      expect("shell" in result && result.shell).toBe(shell);
    });
  }

  test("requires one supported shell", () => {
    expect(() => parseCliArgs(["bun", "engblog", CliCommand.Completions, "powershell"])).toThrow();
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining("bash, zsh, fish"));
  });
});

describe("--no-cache flag", () => {
  test("omitting --no-cache sets noCache to false", () => {
    expect(parseList(argv()).flags.noCache).toBe(false);
  });

  test("--no-cache sets noCache to true alongside other flags", () => {
    const result = parseList(argv("-c", "google", "--no-cache", "-d", "7"));
    expect(result.flags.noCache).toBe(true);
    expect(result.flags.companies).toEqual([Company.Google]);
  });
});

describe("config defaults", () => {
  let exitSpy: Mock<typeof process.exit>;
  let errorSpy: Mock<typeof console.error>;

  beforeEach(() => {
    exitSpy = spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as never);
    errorSpy = spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });

  const feeds = [{ name: "fowler", url: "https://martinfowler.com/feed.atom" }];
  const config = {
    companies: [Company.Google, Company.Meta],
    include: [ContentFilterIdentifier.AI],
    feeds,
  };

  test("config supplies companies, filters, and feeds when flags are absent", () => {
    const { flags } = withFlags(parseCliArgs(argv(), config));
    expect(flags.companies).toEqual([Company.Google, Company.Meta]);
    expect(flags.includeFilters).toEqual([ContentFilterIdentifier.AI]);
    expect(flags.excludeFilters).toEqual([]);
    expect(flags.feeds).toEqual(feeds);
  });

  test("--companies replaces config companies", () => {
    const { flags } = withFlags(parseCliArgs(argv("--companies", "google"), config));
    expect(flags.companies).toEqual([Company.Google]);
  });

  test("--exclude replaces config include and exclude", () => {
    const { flags } = withFlags(parseCliArgs(argv("--exclude", "ai"), config));
    expect(flags.includeFilters).toEqual([]);
    expect(flags.excludeFilters).toEqual([ContentFilterIdentifier.AI]);
  });

  test("--sources independent works with config companies", () => {
    const { flags } = withFlags(parseCliArgs(argv("--sources", "independent"), config));
    expect(flags.sources).toEqual([SourceType.Independent]);
  });

  test("no config keeps built-in defaults", () => {
    const { flags } = withFlags(parseCliArgs(argv()));
    expect(flags.companies).toEqual(ALL_COMPANIES);
    expect(flags.feeds).toEqual([]);
  });
});

describe("config format", () => {
  test("config format sets the default output format", () => {
    const { flags } = withFlags(parseCliArgs(argv(), { format: OutputFormat.Json }));
    expect(flags.format).toBe(OutputFormat.Json);
  });

  test("--format replaces the config format", () => {
    const { flags } = withFlags(parseCliArgs(argv("--format", "csv"), { format: OutputFormat.Json }));
    expect(flags.format).toBe(OutputFormat.Csv);
  });
});
