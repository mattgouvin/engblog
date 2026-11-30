#!/usr/bin/env bun
import { parseCliArgs } from "./cli/parser";
import { CliCommand } from "./constants/commands";
import { exportOpml, listArticles, listSources } from "./cli/handler";

async function main(): Promise<void> {
  const { command, flags } = parseCliArgs(process.argv);

  switch (command) {
    case CliCommand.ListArticles:
      await listArticles(flags);
      break;
    case CliCommand.ExportOpml:
      exportOpml(flags);
      break;
    case CliCommand.ListSources:
      listSources();
      break;
    default:
      console.error(`Unknown command: ${command}`);
      process.exit(1);
  }
}

main();
