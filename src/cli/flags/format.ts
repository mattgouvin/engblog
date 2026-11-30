import { OutputFormat, VALID_FORMATS } from "../../constants/formats";
import type { FlagProcessor, FlagProcessorResult } from "../../types/cli";
import { ERROR_MESSAGES } from "../messages";

export class FormatFlag implements FlagProcessor<OutputFormat> {
  parse(args: string[], index: number): FlagProcessorResult<OutputFormat> {
    const format = args[index + 1] ?? "";

    if (!VALID_FORMATS.includes(format as OutputFormat)) {
      console.error(ERROR_MESSAGES.formatInvalid(VALID_FORMATS));
      process.exit(1);
    }

    return {
      value: format as OutputFormat,
      nextIndex: index + 2,
    };
  }
}
