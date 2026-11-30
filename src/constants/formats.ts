export enum OutputFormat {
  Table = "table",
  Markdown = "markdown",
  Json = "json",
  Csv = "csv",
}

export const VALID_FORMATS: OutputFormat[] = Object.values(OutputFormat);

export const DEFAULT_FORMAT = OutputFormat.Table;
