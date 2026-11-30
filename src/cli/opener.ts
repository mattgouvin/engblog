/** Returns the command that opens a URL in the default browser on this platform. */
export function browserCommand(url: string, platform: NodeJS.Platform = process.platform): string[] {
  switch (platform) {
    case "darwin":
      return ["open", url];
    case "win32":
      return ["rundll32", "url.dll,FileProtocolHandler", url];
    default:
      return ["xdg-open", url];
  }
}

/** Only web URLs go to the OS opener; feeds are untrusted and could carry file: or app schemes. */
export function isWebUrl(url: string): boolean {
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

export async function openInBrowser(url: string): Promise<boolean> {
  if (!isWebUrl(url)) return false;
  try {
    const proc = Bun.spawn(browserCommand(url), { stdout: "ignore", stderr: "ignore" });
    return (await proc.exited) === 0;
  } catch {
    return false;
  }
}
