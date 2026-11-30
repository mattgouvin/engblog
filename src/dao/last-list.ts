import { join } from "path";
import { tmpdir } from "os";
import { mkdir } from "fs/promises";
import type { Article } from "../types";

const LAST_LIST_PATH = join(tmpdir(), "engblog-cache", "last-list.json");

/** Saves the most recent list-articles result so `open <n>` can resolve an index. */
export async function saveLastList(articles: Article[], path = LAST_LIST_PATH): Promise<void> {
  try {
    await mkdir(join(path, ".."), { recursive: true });
    await Bun.write(path, JSON.stringify(articles));
  } catch (err) {
    console.error(`Failed to save the article list: ${err}`);
  }
}

/** Returns the most recent list-articles result, or null if none is saved. */
export async function loadLastList(path = LAST_LIST_PATH): Promise<Article[] | null> {
  try {
    return await Bun.file(path).json();
  } catch {
    return null;
  }
}
