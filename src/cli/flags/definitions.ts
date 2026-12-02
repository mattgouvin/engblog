export class CliFlag {
  constructor(
    public readonly long: string,
    public readonly short?: string,
  ) {}

  isFlag(arg: string): boolean {
    return arg === this.long || arg === this.short;
  }

  static readonly Companies = new CliFlag("--companies", "-c");
  static readonly DaysBack = new CliFlag("--daysBack", "-d");
  static readonly Start = new CliFlag("--start", "-s");
  static readonly End = new CliFlag("--end", "-e");
  static readonly Include = new CliFlag("--include", "-i");
  static readonly Exclude = new CliFlag("--exclude", "-x");
  static readonly Format = new CliFlag("--format", "-f");
  static readonly Limit = new CliFlag("--limit", "-n");
  static readonly Help = new CliFlag("--help", "-h");
  static readonly Sources = new CliFlag("--sources");
  static readonly NoCache = new CliFlag("--no-cache");
  static readonly Search = new CliFlag("--search");
  static readonly StaleDays = new CliFlag("--staleDays");
}
