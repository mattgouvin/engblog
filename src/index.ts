#!/usr/bin/env bun
import { parseCliArgs } from "./cli/parser";
import { CliCommand } from "./constants/commands";
import { exportOpml, listArticles, listSources, openArticle } from "./cli/handler";

async function main(): Promise<void> {
  const args = parseCliArgs(process.argv);

  switch (args.command) {
    case CliCommand.ListArticles:
      await listArticles(args.flags);
      break;
    case CliCommand.Open:
      await openArticle(args.index);
      break;
    case CliCommand.ExportOpml:
      exportOpml(args.flags);
      break;
    case CliCommand.ListSources:
      listSources();
      break;
  }
}

main();
