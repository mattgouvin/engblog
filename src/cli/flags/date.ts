import { ERROR_MESSAGES } from "../messages";
import type { FlagProcessor, FlagProcessorResult } from "../../types/cli";

/** Parses a positive integer, e.g. --staleDays 30. */
export class PositiveIntFlag implements FlagProcessor<number> {
  constructor(private errorMessage: string) {}

  parse(args: string[], index: number): FlagProcessorResult<number> {
    const raw = args[index + 1] ?? "";
    const value = Number(raw);

    if (!/^\d+$/.test(raw) || value < 1) {
      console.error(this.errorMessage);
      process.exit(1);
    }

    return { value, nextIndex: index + 2 };
  }
}

export class DaysBackFlag implements FlagProcessor<{ startDate: Date; endDate: Date }> {
  parse(args: string[], index: number): FlagProcessorResult<{ startDate: Date; endDate: Date }> {
    const value = parseInt(args[index + 1] ?? "", 10);

    if (isNaN(value) || value < 1) {
      console.error(ERROR_MESSAGES.daysBackInvalid);
      process.exit(1);
    }

    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - value);

    return {
      value: { startDate, endDate },
      nextIndex: index + 2,
    };
  }
}

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Parses a date or datetime. A date-only value (YYYY-MM-DD) resolves to the start of that UTC day. */
export class DateFlag implements FlagProcessor<Date> {
  constructor(private errorMessage: string) {}

  parse(args: string[], index: number): FlagProcessorResult<Date> {
    const dateStr = args[index + 1] ?? "";
    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
      console.error(this.errorMessage);
      process.exit(1);
    }

    return {
      value: date,
      nextIndex: index + 2,
    };
  }
}

/** Resolves a date-only value (YYYY-MM-DD) to the last millisecond of that UTC day. */
export class EndDateFlag extends DateFlag {
  override parse(args: string[], index: number): FlagProcessorResult<Date> {
    const result = super.parse(args, index);
    if (DATE_ONLY_PATTERN.test(args[index + 1] ?? "")) {
      result.value.setTime(result.value.getTime() + MS_PER_DAY - 1);
    }
    return result;
  }
}
