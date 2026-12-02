import { ALL_COMPANIES } from "../providers";
import { CliCommand } from "../constants/commands";
import { VALID_FILTERS } from "../constants/filters";
import { SourceType } from "../constants/sources";
import { CliFlag } from "./flags/definitions";
import { VALID_FORMATS } from "../constants/formats";

export enum Shell {
  Bash = "bash",
  Zsh = "zsh",
  Fish = "fish",
}

export const VALID_SHELLS = Object.values(Shell) as Shell[];

const BIN = "engblog";

interface CommandSpec {
  name: CliCommand;
  description: string;
}

/**
 * How a flag's values complete.
 * - `values`: the candidates to offer, or a hint for free-form input.
 * - `multiple`: the flag consumes every value until the next flag (e.g. --companies google meta).
 */
interface FlagSpec {
  flag: CliFlag;
  description: string;
  values?: string[] | { hint: string };
  multiple?: boolean;
}

export const COMMANDS: CommandSpec[] = [
  { name: CliCommand.ListArticles, description: "List articles from engineering blogs" },
  { name: CliCommand.ExportOpml, description: "Print source feeds as OPML" },
  { name: CliCommand.ListSources, description: "List source slugs, types, and URLs" },
  { name: CliCommand.Open, description: "Open an article from the last result" },
  { name: CliCommand.Completions, description: "Print a shell completion script" },
  { name: CliCommand.Doctor, description: "Check each feed's health" },
];

export const LIST_ARTICLES_FLAGS: FlagSpec[] = [
  { flag: CliFlag.Companies, description: "Company slugs (default: all)", values: ALL_COMPANIES, multiple: true },
  { flag: CliFlag.DaysBack, description: "Only articles from the last N days", values: { hint: "number of days" } },
  { flag: CliFlag.Start, description: "Start date, inclusive", values: { hint: "YYYY-MM-DD or ISO datetime" } },
  { flag: CliFlag.End, description: "End date, inclusive", values: { hint: "YYYY-MM-DD or ISO datetime" } },
  { flag: CliFlag.Include, description: "Include only articles matching filter", values: VALID_FILTERS },
  { flag: CliFlag.Exclude, description: "Exclude articles matching filter", values: VALID_FILTERS },
  { flag: CliFlag.Search, description: "Match article titles", values: { hint: "search text" } },
  { flag: CliFlag.Limit, description: "Maximum article count", values: { hint: "positive integer" } },
  { flag: CliFlag.Format, description: "Output format", values: VALID_FORMATS },
  { flag: CliFlag.Sources, description: "Source types (default: both)", values: Object.values(SourceType), multiple: true },
  { flag: CliFlag.Help, description: "Show help" },
];

const EXPORT_OPML_FLAGS = LIST_ARTICLES_FLAGS.filter(({ flag }) =>
  [CliFlag.Companies, CliFlag.Sources, CliFlag.Help].includes(flag)
);

const STALE_DAYS_FLAG: FlagSpec = {
  flag: CliFlag.StaleDays,
  description: "Days before a feed counts as stale",
  values: { hint: "number of days" },
};

const DOCTOR_FLAGS: FlagSpec[] = [
  ...EXPORT_OPML_FLAGS.filter(({ flag }) => flag !== CliFlag.Help),
  STALE_DAYS_FLAG,
  { flag: CliFlag.Help, description: "Show help" },
];

/** Every flag with completable values, across commands. */
const VALUE_FLAGS: FlagSpec[] = [...LIST_ARTICLES_FLAGS, STALE_DAYS_FLAG];

export function generateCompletion(shell: Shell): string {
  switch (shell) {
    case Shell.Bash:
      return bash();
    case Shell.Zsh:
      return zsh();
    case Shell.Fish:
      return fish();
  }
}

function names(flag: CliFlag): string[] {
  return flag.short ? [flag.long, flag.short] : [flag.long];
}

function allFlagNames(specs: FlagSpec[]): string[] {
  return specs.flatMap((s) => names(s.flag));
}

function candidates(spec: FlagSpec): string[] {
  return Array.isArray(spec.values) ? spec.values : [];
}

function hint(spec: FlagSpec): string | undefined {
  return spec.values && !Array.isArray(spec.values) ? spec.values.hint : undefined;
}

function bash(): string {
  const cases = VALUE_FLAGS.filter((s) => candidates(s).length > 0)
    .map((s) => {
      const guard = !s.multiple ? "[[ $dist -eq 1 ]] && " : "";
      return `    ${names(s.flag).join("|")}) ${guard}{ COMPREPLY=($(compgen -W "${candidates(s).join(" ")}" -- "$cur")); return; } ;;`;
    })
    .join("\n");
  const freeForm = VALUE_FLAGS.filter((s) => hint(s))
    .flatMap((s) => names(s.flag))
    .join("|");

  return `# ${BIN} bash completion. Load with: source <(${BIN} completions bash)
_${BIN}() {
  local cur="\${COMP_WORDS[COMP_CWORD]}"
  COMPREPLY=()

  if [[ $COMP_CWORD -eq 1 ]]; then
    COMPREPLY=($(compgen -W "${COMMANDS.map((c) => c.name).join(" ")} ${names(CliFlag.Help).join(" ")}" -- "$cur"))
    return
  fi

  case "\${COMP_WORDS[1]}" in
    ${CliCommand.Completions})
      [[ $COMP_CWORD -eq 2 ]] && COMPREPLY=($(compgen -W "${VALID_SHELLS.join(" ")}" -- "$cur"))
      return ;;
    ${CliCommand.ListArticles}) local flags="${allFlagNames(LIST_ARTICLES_FLAGS).join(" ")}" ;;
    ${CliCommand.ExportOpml}) local flags="${allFlagNames(EXPORT_OPML_FLAGS).join(" ")}" ;;
    ${CliCommand.Doctor}) local flags="${allFlagNames(DOCTOR_FLAGS).join(" ")}" ;;
    ${CliCommand.ListSources}|${CliCommand.Open}) local flags="${names(CliFlag.Help).join(" ")}" ;;
    *) return ;;
  esac

  if [[ "$cur" != -* ]]; then
    local i flag=""
    for ((i = COMP_CWORD - 1; i >= 2; i--)); do
      if [[ "\${COMP_WORDS[i]}" == -* ]]; then flag="\${COMP_WORDS[i]}"; break; fi
    done
    local dist=$((COMP_CWORD - i))
    case "$flag" in
${cases}
    ${freeForm}) [[ $dist -eq 1 ]] && return ;;
    esac
  fi

  COMPREPLY=($(compgen -W "$flags" -- "$cur"))
}
complete -F _${BIN} ${BIN}
`;
}

function zsh(): string {
  const describe = (name: string, description: string) => `'${name}:${description}'`;
  const commands = COMMANDS.map((c) => describe(c.name, c.description)).join(" ");
  const cases = VALUE_FLAGS.filter((s) => s.values)
    .map((s) => {
      const guard = !s.multiple ? "(( dist == 1 )) && " : "";
      const action = hint(s) ? `_message '${hint(s)}'` : `compadd -- ${candidates(s).join(" ")}`;
      return `    ${names(s.flag).join("|")}) ${guard}{ ${action}; return } ;;`;
    })
    .join("\n");

  return `#compdef ${BIN}
# ${BIN} zsh completion. Load with: source <(${BIN} completions zsh)
_${BIN}() {
  if (( CURRENT == 2 )); then
    local -a commands=(${commands})
    _describe -t commands '${BIN} command' commands
    return
  fi

  case $words[2] in
    ${CliCommand.Completions}) (( CURRENT == 3 )) && compadd -- ${VALID_SHELLS.join(" ")}; return ;;
    ${CliCommand.ListArticles}) local -a flags=(${LIST_ARTICLES_FLAGS.flatMap((s) => names(s.flag).map((n) => describe(n, s.description))).join(" ")}) ;;
    ${CliCommand.ExportOpml}) local -a flags=(${EXPORT_OPML_FLAGS.flatMap((s) => names(s.flag).map((n) => describe(n, s.description))).join(" ")}) ;;
    ${CliCommand.Doctor}) local -a flags=(${DOCTOR_FLAGS.flatMap((s) => names(s.flag).map((n) => describe(n, s.description))).join(" ")}) ;;
    ${CliCommand.ListSources}|${CliCommand.Open}) local -a flags=(${names(CliFlag.Help).map((n) => describe(n, "Show help")).join(" ")}) ;;
    *) return 1 ;;
  esac

  if [[ $words[CURRENT] != -* ]]; then
    local i flag=
    for (( i = CURRENT - 1; i > 2; i-- )); do
      if [[ $words[i] == -* ]]; then flag=$words[i]; break; fi
    done
    local dist=$(( CURRENT - i ))
    case $flag in
${cases}
    esac
  fi

  _describe -t flags 'flag' flags
}

if [[ $zsh_eval_context[-1] == loadautofunc ]]; then
  _${BIN} "$@"
else
  compdef _${BIN} ${BIN}
fi
`;
}

function fish(): string {
  const listCondition = `__fish_seen_subcommand_from ${CliCommand.ListArticles}`;
  const flagLines = LIST_ARTICLES_FLAGS.map((s) => {
    const short = s.flag.short ? ` -s ${s.flag.short.slice(1)}` : "";
    return `complete -c ${BIN} -n '${listCondition}' -l ${s.flag.long.slice(2)}${short} -d '${s.description}'`;
  });
  const exportCondition = `__fish_seen_subcommand_from ${CliCommand.ExportOpml}`;
  const exportFlagLines = EXPORT_OPML_FLAGS.map((s) => {
    const short = s.flag.short ? ` -s ${s.flag.short.slice(1)}` : "";
    return `complete -c ${BIN} -n '${exportCondition}' -l ${s.flag.long.slice(2)}${short} -d '${s.description}'`;
  });
  // fish has no hint for free-form values, so flags like --daysBack complete nothing.
  const doctorCondition = `__fish_seen_subcommand_from ${CliCommand.Doctor}`;
  const doctorFlagLines = DOCTOR_FLAGS.map((s) => {
    const short = s.flag.short ? ` -s ${s.flag.short.slice(1)}` : "";
    return `complete -c ${BIN} -n '${doctorCondition}' -l ${s.flag.long.slice(2)}${short} -d '${s.description}'`;
  });
  const valueLines = VALUE_FLAGS.filter((s) => candidates(s).length > 0).map((s) => {
    const max = s.multiple ? 0 : 1;
    const condition = `__${BIN}_after_flag ${max} ${names(s.flag).join(" ")}`;
    return `complete -c ${BIN} -n '${condition}' -a '${candidates(s).join(" ")}'`;
  });

  return `# ${BIN} fish completion. Install with: ${BIN} completions fish > ~/.config/fish/completions/${BIN}.fish

# Succeeds when the token under the cursor is a value of one of the given flags.
# Usage: __${BIN}_after_flag <max values, 0 for unlimited> <flag>...
function __${BIN}_after_flag
    set -l max $argv[1]
    set -l flags $argv[2..-1]
    set -l tokens (commandline -opc)
    set -l n (count $tokens)
    for i in (seq $n -1 3)
        if string match -q -- '-*' $tokens[$i]
            contains -- $tokens[$i] $flags; or return 1
            test $max -eq 0; or test (math $n - $i + 1) -le $max
            return
        end
    end
    return 1
end

complete -c ${BIN} -f
${COMMANDS.map((c) => `complete -c ${BIN} -n __fish_use_subcommand -a ${c.name} -d '${c.description}'`).join("\n")}
complete -c ${BIN} -n __fish_use_subcommand -l help -s h -d 'Show help'
complete -c ${BIN} -n '__fish_seen_subcommand_from ${CliCommand.Completions}; and not __fish_seen_subcommand_from ${VALID_SHELLS.join(" ")}' -a '${VALID_SHELLS.join(" ")}'
${flagLines.join("\n")}
${exportFlagLines.join("\n")}
${doctorFlagLines.join("\n")}
${valueLines.join("\n")}
`;
}
