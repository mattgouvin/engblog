#!/usr/bin/env bun
import { parseCliArgs } from "./cli/parser";
import { CliCommand } from "./constants/commands";
import { exportOpml, listArticles, listSources, openArticle, printCompletion } from "./cli/handler";
import { doctor } from "./cli/doctor";
import { loadConfig } from "./config";

async function main(): Promise<void> {
  const args = parseCliArgs(process.argv, loadConfig());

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
    case CliCommand.Completions:
      printCompletion(args.shell);
      break;
    case CliCommand.Doctor:
      await doctor(args.flags);
      break;
  }
}

main();
