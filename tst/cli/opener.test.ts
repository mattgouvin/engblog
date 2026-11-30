import { describe, test, expect } from "bun:test";
import { browserCommand, isWebUrl } from "../../src/cli/opener";

describe("browserCommand", () => {
  const url = "https://example.com/a?b=1&c=2";

  test("uses open on macOS", () => {
    expect(browserCommand(url, "darwin")).toEqual(["open", url]);
  });

  test("uses rundll32 on Windows so & in the URL is not parsed by cmd", () => {
    expect(browserCommand(url, "win32")).toEqual(["rundll32", "url.dll,FileProtocolHandler", url]);
  });

  test("uses xdg-open elsewhere", () => {
    expect(browserCommand(url, "linux")).toEqual(["xdg-open", url]);
  });
});

describe("isWebUrl", () => {
  test.each([["https://example.com"], ["http://example.com/a"]])("accepts %s", (url) => {
    expect(isWebUrl(url)).toBe(true);
  });

  test.each([["file:///etc/passwd"], ["javascript:alert(1)"], ["not a url"], [""]])("rejects %s", (url) => {
    expect(isWebUrl(url)).toBe(false);
  });
});
