export const USER_AGENT = "engblog/1.0";
export const FETCH_TIMEOUT_MS = 15_000;

export abstract class BaseProvider {
  protected resolveUrl(articleUrl: string, baseUrl: string): string {
    if (articleUrl && articleUrl.startsWith("/")) {
      const base = new URL(baseUrl);
      return `${base.origin}${articleUrl}`;
    }
    return articleUrl;
  }
}
