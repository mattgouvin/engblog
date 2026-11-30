export enum ContentFilterIdentifier {
  AI = "ai",
  Infra = "infra",
  Security = "security",
  Data = "data",
  Frontend = "frontend",
  Mobile = "mobile",
}

export const VALID_FILTERS = Object.values(ContentFilterIdentifier) as ContentFilterIdentifier[];
