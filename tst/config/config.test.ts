import { describe, test, expect, beforeEach, afterEach, spyOn } from "bun:test";
import type { Mock } from "bun:test";
import { mkdtempSync, writeFileSync, rmSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { loadConfig, defaultConfigPath } from "../../src/config";
import { Company } from "../../src/types";
import { ContentFilterIdentifier } from "../../src/constants/filters";
import { OutputFormat } from "../../src/constants/formats";

describe("loadConfig", () => {
  let dir: string;
  let path: string;
  let exitSpy: Mock<typeof process.exit>;
  let errorSpy: Mock<typeof console.error>;

  const write = (value: unknown) =>
    writeFileSync(path, typeof value === "string" ? value : JSON.stringify(value));

  const expectExit = (message: string) => {
    expect(() => loadConfig(path)).toThrow("process.exit called");
    expect(exitSpy).toHaveBeenCalledWith(1);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining(message));
  };

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "engblog-config-"));
    path = join(dir, "config.json");
    exitSpy = spyOn(process, "exit").mockImplementation((() => {
      throw new Error("process.exit called");
    }) as never);
    errorSpy = spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    exitSpy.mockRestore();
    errorSpy.mockRestore();
  });

  test("missing file returns empty config", () => {
    expect(loadConfig(path)).toEqual({});
  });

  test("reads companies, filters, and feeds", () => {
    write({
      companies: ["Google", "meta"],
      include: ["ai"],
      exclude: [],
      feeds: [{ name: "fowler", url: "https://martinfowler.com/feed.atom" }],
    });
    expect(loadConfig(path)).toEqual({
      companies: [Company.Google, Company.Meta],
      include: [ContentFilterIdentifier.AI],
      exclude: [],
      feeds: [{ name: "fowler", url: "https://martinfowler.com/feed.atom" }],
    });
  });

  test("invalid JSON exits 1 and names the file", () => {
    write("{ nope");
    expectExit(path);
  });

  test("non-object exits 1", () => {
    write([]);
    expectExit("JSON object");
  });

  test("unknown key exits 1", () => {
    write({ theme: "dark" });
    expectExit('Unknown key "theme"');
  });

  test("reads format", () => {
    write({ format: "markdown" });
    expect(loadConfig(path)).toEqual({ format: OutputFormat.Markdown });
  });

  test("invalid format exits 1", () => {
    write({ format: "xml" });
    expectExit('"format" must be one of');
  });

  test("unknown company exits 1", () => {
    write({ companies: ["google", "acme"] });
    expectExit("acme");
  });

  test("empty companies list exits 1", () => {
    write({ companies: [] });
    expectExit("non-empty array");
  });

  test("unknown filter exits 1", () => {
    write({ include: ["crypto"] });
    expectExit("crypto");
  });

  test("feed name that shadows a built-in source exits 1", () => {
    write({ feeds: [{ name: "latentspace", url: "https://example.com/feed" }] });
    expectExit("already used");
  });

  test("duplicate feed names exit 1", () => {
    write({
      feeds: [
        { name: "blog", url: "https://a.example/feed" },
        { name: "blog", url: "https://b.example/feed" },
      ],
    });
    expectExit("already used");
  });

  test("feed name that is not a slug exits 1", () => {
    write({ feeds: [{ name: "My Blog", url: "https://example.com/feed" }] });
    expectExit("slug");
  });

  test("feed with a non-http url exits 1", () => {
    write({ feeds: [{ name: "local", url: "file:///etc/passwd" }] });
    expectExit("http or https");
  });
});

describe("defaultConfigPath", () => {
  const original = process.env.XDG_CONFIG_HOME;
  afterEach(() => {
    if (original === undefined) delete process.env.XDG_CONFIG_HOME;
    else process.env.XDG_CONFIG_HOME = original;
  });

  test("uses XDG_CONFIG_HOME when set", () => {
    process.env.XDG_CONFIG_HOME = "/tmp/xdg";
    expect(defaultConfigPath()).toBe("/tmp/xdg/engblog/config.json");
  });

  test("falls back to ~/.config", () => {
    delete process.env.XDG_CONFIG_HOME;
    expect(defaultConfigPath()).toMatch(/\.config\/engblog\/config\.json$/);
  });
});
