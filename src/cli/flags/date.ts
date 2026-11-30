import { ERROR_MESSAGES } from "../messages";
import type { FlagProcessor, FlagProcessorResult } from "../../types/cli";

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

export class DateFlag implements FlagProcessor<Date> {
  /**
   * @param endOfDay When true, a date-only value (YYYY-MM-DD) resolves to the last
   *   millisecond of that UTC day so the range includes the whole day.
   */
  constructor(
    private errorMessage: string,
    private endOfDay = false,
  ) {}

  parse(args: string[], index: number): FlagProcessorResult<Date> {
    const dateStr = args[index + 1] ?? "";
    const date = new Date(dateStr);

    if (isNaN(date.getTime())) {
      console.error(this.errorMessage);
      process.exit(1);
    }

    if (this.endOfDay && DATE_ONLY_PATTERN.test(dateStr)) {
      date.setTime(date.getTime() + MS_PER_DAY - 1);
    }

    return {
      value: date,
      nextIndex: index + 2,
    };
  }
}
