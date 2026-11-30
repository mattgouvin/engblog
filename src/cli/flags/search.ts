import { ERROR_MESSAGES } from "../messages";
import type { FlagProcessor, FlagProcessorResult } from "../../types/cli";

export class SearchFlag implements FlagProcessor<string> {
  parse(args: string[], index: number): FlagProcessorResult<string> {
    const text = (args[index + 1] ?? "").trim();

    if (text === "") {
      console.error(ERROR_MESSAGES.searchRequired);
      process.exit(1);
    }

    return { value: text, nextIndex: index + 2 };
  }
}
