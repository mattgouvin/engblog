import { ERROR_MESSAGES } from "../messages";
import type { FlagProcessor, FlagProcessorResult } from "../../types/cli";

const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;

export class LimitFlag implements FlagProcessor<number> {
  parse(args: string[], index: number): FlagProcessorResult<number> {
    const raw = args[index + 1] ?? "";

    if (!POSITIVE_INTEGER_PATTERN.test(raw)) {
      console.error(ERROR_MESSAGES.limitInvalid);
      process.exit(1);
    }

    return {
      value: Number(raw),
      nextIndex: index + 2,
    };
  }
}
