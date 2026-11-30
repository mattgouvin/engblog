import { join, dirname } from "path";
import { homedir } from "os";
import { mkdir, rename } from "fs/promises";

export interface ReadState {
  /** ISO timestamp of the last list-articles run, or null before the first run */
  lastRunAt: string | null;
  seenUrls: Set<string>;
}

interface ReadStateFile {
  lastRunAt: string | null;
  seenUrls: string[];
}

/** Resolves `$XDG_CONFIG_HOME/engblog/state.json`, falling back to `~/.config/engblog/state.json`. */
export function defaultReadStatePath(): string {
  const configHome = process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
  return join(configHome, "engblog", "state.json");
}

export class ReadStateStore {
  constructor(private readonly path: string = defaultReadStatePath()) {}

  /** Returns empty state when the file is missing or unreadable. */
  async load(): Promise<ReadState> {
    try {
      const file: ReadStateFile = await Bun.file(this.path).json();
      return {
        lastRunAt: typeof file.lastRunAt === "string" ? file.lastRunAt : null,
        seenUrls: new Set(Array.isArray(file.seenUrls) ? file.seenUrls : []),
      };
    } catch {
      return { lastRunAt: null, seenUrls: new Set() };
    }
  }

  /** Writes to a temp file, then renames, so an interrupted run never leaves a truncated state file. */
  async save(state: ReadState): Promise<void> {
    const file: ReadStateFile = {
      lastRunAt: state.lastRunAt,
      seenUrls: [...state.seenUrls],
    };
    const tmpPath = `${this.path}.${process.pid}.tmp`;
    await mkdir(dirname(this.path), { recursive: true });
    await Bun.write(tmpPath, JSON.stringify(file));
    await rename(tmpPath, this.path);
  }
}
