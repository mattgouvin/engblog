export interface OpmlFeed {
  name: string;
  feedUrl: string;
}

export interface OpmlGroup {
  title: string;
  feeds: OpmlFeed[];
}

const XML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => XML_ESCAPES[c]!);
}

/** Builds an OPML 2.0 document with one top-level outline per non-empty group. */
export function buildOpml(groups: OpmlGroup[], dateCreated: Date = new Date()): string {
  const body = groups
    .filter((g) => g.feeds.length > 0)
    .map((g) => {
      const feeds = g.feeds
        .map((f) => {
          const name = escapeXml(f.name);
          return `      <outline type="rss" text="${name}" title="${name}" xmlUrl="${escapeXml(f.feedUrl)}"/>`;
        })
        .join("\n");
      const title = escapeXml(g.title);
      return `    <outline text="${title}" title="${title}">\n${feeds}\n    </outline>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>engblog sources</title>
    <dateCreated>${dateCreated.toUTCString()}</dateCreated>
  </head>
  <body>
${body}
  </body>
</opml>
`;
}
