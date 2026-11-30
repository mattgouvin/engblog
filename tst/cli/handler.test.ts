import { describe, test, expect } from "bun:test";
import { getSources } from "../../src/cli/handler";
import { ALL_COMPANIES, ALL_INDEPENDENT_SOURCES } from "../../src/providers";

describe("getSources", () => {
  const sources = getSources();

  test("lists every company and independent source once", () => {
    expect(sources.map((s) => s.slug).sort()).toEqual(
      [...ALL_COMPANIES, ...ALL_INDEPENDENT_SOURCES].sort()
    );
  });

  test("tags each source with its type", () => {
    for (const s of sources) {
      const expected = (ALL_COMPANIES as string[]).includes(s.slug) ? "company" : "independent";
      expect(s.type).toBe(expected);
    }
  });

  test("lists companies first, then independent sources, each sorted by slug", () => {
    const companies = sources.filter((s) => s.type === "company").map((s) => s.slug);
    const independent = sources.filter((s) => s.type === "independent").map((s) => s.slug);
    expect(sources.map((s) => s.slug)).toEqual([...companies, ...independent]);
    expect(companies).toEqual([...companies].sort());
    expect(independent).toEqual([...independent].sort());
  });

  test("gives every source an https URL", () => {
    for (const s of sources) {
      expect(new URL(s.url).protocol).toBe("https:");
    }
  });
});
