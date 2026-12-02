# Engineering Blog Discovery

CLI tool for discovering and filtering engineering blog articles from tech companies.

## Quick Start

```bash
make install
make run ARGS="--companies google meta --daysBack 7"
bun run src/index.ts list-sources   # every slug, its type, and feed URL
```

Export every source as OPML to subscribe in a feed reader:

```bash
bun run src/index.ts export-opml > engblog.opml
```

Asana has no feed, so the export skips it.

Add `--limit <n>` (or `-n <n>`) to return only the newest N articles, e.g. `make run ARGS="--daysBack 30 --limit 10"`.

Open an article from the last list in the browser by its 1-based position:

```bash
bun run src/index.ts open 3
```

Output is a table by default. Pass `--format markdown`, `--format json`, or `--format csv` for other formats.

Run `make` to list all targets. Run `make check` (lint, typecheck, and test) before opening a PR.

## Shell completions

Load completions from your shell configuration:

```bash
# Bash: ~/.bashrc
source <(engblog completions bash)

# Zsh: ~/.zshrc
source <(engblog completions zsh)
```

Install Fish completions once:

```fish
engblog completions fish > ~/.config/fish/completions/engblog.fish
```

Completions cover commands, flags, company slugs, source types, content filters, and shell names.


## Caching

The CLI caches each source's articles for one hour in `$TMPDIR/engblog-cache`. Pass `--no-cache` to skip cached results and fetch every source fresh; the fresh results replace the cache.

## Sources

Most providers read each company's official RSS or Atom feed. Asana has no working feed, so its provider fetches the engineering-spotlight page and parses the article cards from the HTML.

Anthropic and Cursor read community feeds from [[Olshansk/rss-feeds](https://github.com/Olshansk/rss-feeds)]:

- **Anthropic:** Anthropic publishes no engineering feed, and its engineering page loads the article list with JavaScript. The [[community feed](https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_anthropic_engineering.xml)] links to `/research/` URLs because Anthropic redirects `/engineering/<slug>` there.
- **Cursor:** The official `cursor.com/atom.xml` feed stopped updating in November 2024. The [[community feed](https://raw.githubusercontent.com/Olshansk/rss-feeds/main/feeds/feed_cursor.xml)] scrapes `cursor.com/blog` instead.

One maintainer runs both feeds. When their scraper breaks, the feed stops updating without an error, and the CLI returns no new posts for that company. Check the feed's `lastBuildDate` when a company goes quiet.
