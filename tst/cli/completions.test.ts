import { describe, expect, test } from "bun:test";
import { generateCompletion, Shell } from "../../src/cli/completions";
import { CliCommand } from "../../src/constants/commands";
import { VALID_FILTERS } from "../../src/constants/filters";
import { ALL_COMPANIES } from "../../src/providers";

describe("shell completions", () => {
  for (const shell of Object.values(Shell)) {
    test(`${shell} includes commands, flags, slugs, and filters`, () => {
      const completion = generateCompletion(shell);

      for (const command of Object.values(CliCommand)) {
        expect(completion).toContain(command);
      }
      expect(completion).toContain("--companies");
      expect(completion).toContain("--include");

      for (const company of ALL_COMPANIES) {
        expect(completion).toContain(company);
      }
      for (const filter of VALID_FILTERS) {
        expect(completion).toContain(filter);
      }
    });
  }
});
