import { homedir } from "os";
import { join } from "path";
import { readFileSync } from "fs";
import { Company, IndependentSource } from "../types";
import { VALID_FILTERS, ContentFilterIdentifier } from "../constants/filters";
import { VALID_FORMATS, OutputFormat } from "../constants/formats";

export interface FeedConfig {
  /** Slug shown as the article source and used as the cache key */
  name: string;
  /** RSS or Atom feed URL */
  url: string;
}

export interface EngblogConfig {
  companies?: Company[];
  include?: ContentFilterIdentifier[];
  exclude?: ContentFilterIdentifier[];
  feeds?: FeedConfig[];
  format?: OutputFormat;
}

const FEED_NAME_PATTERN = /^[a-z0-9][a-z0-9-]*$/;
const KNOWN_KEYS = new Set(["companies", "include", "exclude", "feeds", "format"]);
const BUILT_IN_SOURCES = new Set<string>([...Object.values(Company), ...Object.values(IndependentSource)]);

export function defaultConfigPath(): string {
  const base = process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
  return join(base, "engblog", "config.json");
}

/** Reads the config file. A missing file means no defaults; an unreadable or invalid one exits 1. */
export function loadConfig(path: string = defaultConfigPath()): EngblogConfig {
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return {};
    return fail(path, `Cannot read config: ${err}`);
  }

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (err) {
    return fail(path, `Config is not valid JSON: ${err}`);
  }

  return parseConfig(raw, path);
}

export function parseConfig(raw: unknown, path: string): EngblogConfig {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return fail(path, "Config must be a JSON object");
  }
  const obj = raw as Record<string, unknown>;

  for (const key of Object.keys(obj)) {
    if (!KNOWN_KEYS.has(key)) fail(path, `Unknown key "${key}". Valid keys: ${[...KNOWN_KEYS].join(", ")}`);
  }

  const config: EngblogConfig = {};
  if (obj.companies !== undefined) {
    config.companies = parseEnumList(obj.companies, Object.values(Company), "companies", path);
  }
  if (obj.include !== undefined) {
    config.include = parseEnumList(obj.include, VALID_FILTERS, "include", path, true);
  }
  if (obj.exclude !== undefined) {
    config.exclude = parseEnumList(obj.exclude, VALID_FILTERS, "exclude", path, true);
  }
  if (obj.feeds !== undefined) {
    config.feeds = parseFeeds(obj.feeds, path);
  }
  if (obj.format !== undefined) {
    config.format = parseFormat(obj.format, path);
  }
  return config;
}

function parseEnumList<T extends string>(value: unknown, valid: T[], key: string, path: string, allowEmpty = false): T[] {
  if (!Array.isArray(value) || (!allowEmpty && value.length === 0) || !value.every((v) => typeof v === "string")) {
    return fail(path, `"${key}" must be a non-empty array of: ${valid.join(", ")}`);
  }
  const validSet = new Set<string>(valid);
  const normalized = (value as string[]).map((v) => v.toLowerCase());
  const invalid = normalized.filter((v) => !validSet.has(v));
  if (invalid.length > 0) {
    return fail(path, `Unknown "${key}" values: ${invalid.join(", ")}. Valid: ${valid.join(", ")}`);
  }
  return normalized as T[];
}

function parseFormat(value: unknown, path: string): OutputFormat {
  if (typeof value !== "string" || !VALID_FORMATS.includes(value as OutputFormat)) {
    return fail(path, `"format" must be one of: ${VALID_FORMATS.join(", ")}`);
  }
  return value as OutputFormat;
}

function parseFeeds(value: unknown, path: string): FeedConfig[] {
  if (!Array.isArray(value)) return fail(path, `"feeds" must be an array of { "name", "url" } objects`);

  const seen = new Set<string>();
  return value.map((entry, i) => {
    if (typeof entry !== "object" || entry === null) return fail(path, `feeds[${i}] must be an object with "name" and "url"`);
    const { name, url } = entry as Record<string, unknown>;

    if (typeof name !== "string" || !FEED_NAME_PATTERN.test(name)) {
      return fail(path, `feeds[${i}].name must be a lowercase slug (letters, digits, and hyphens)`);
    }
    if (BUILT_IN_SOURCES.has(name) || seen.has(name)) {
      return fail(path, `Feed name "${name}" is already used by a built-in source or another feed`);
    }
    if (typeof url !== "string" || !isHttpUrl(url)) {
      return fail(path, `Feed "${name}" needs an http or https "url"`);
    }

    seen.add(name);
    return { name, url };
  });
}

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === "https:" || protocol === "http:";
  } catch {
    return false;
  }
}

function fail(path: string, message: string): never {
  console.error(`${path}: ${message}`);
  process.exit(1);
}
