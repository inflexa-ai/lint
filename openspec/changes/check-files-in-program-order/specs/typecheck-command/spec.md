# Spec Delta

## MODIFIED Requirements

### Requirement: The command prints the diagnostics of tsc --noEmit

For each project, the command SHALL print the same lines, in the same order, as `tsc --noEmit --pretty false -p <project>` of the installed TypeScript prints, from the same working directory. The lines of a project SHALL come after the lines of the project before it. The same tree SHALL give the same output on each run. These exceptions hold. For a project with `references`, the command SHALL read the sources of the referenced projects, as the project service of an editor does, and not their built declarations, thus it prints no error for a referenced project that is not built. For a tsconfig that does not parse, an option that it inherits through `extends` and that depends on emit can add a line that `tsc --noEmit` does not print, and the command still exits with status 1. For code whose verdict in TypeScript depends on the order in which one checker checks the files, the command SHALL print the lines of `tsc --noEmit --pretty false --checkers 1 -p <project>`: one checker checks the files in the order of the program. Thus the command can miss an error that the default `tsc` reports. When the check of the files finds a global error that the checker did not find at its start, for example a missing global type that a file uses, the command SHALL print that global error and SHALL not print the semantic diagnostics, also where `tsc` prints the semantic diagnostics, or prints no global error beside an option error. The global diagnostics of the API come only after a check of each file, thus the command cannot see which global errors `tsc` finds before its semantic check.

#### Scenario: A type error

- **WHEN** a project holds `const n: number = 's'`
- **THEN** the command prints the line that `tsc --noEmit --pretty false` prints for it, for example `src/a.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'.`

#### Scenario: A tsconfig without noEmit

- **WHEN** a tsconfig sets `allowImportingTsExtensions: true` and does not set `noEmit`
- **THEN** the command prints no error for the option, as `tsc --noEmit` prints none

#### Scenario: A project with a syntax error, a declaration error and an option error

- **WHEN** the command checks a fixture project that `tsc --noEmit --pretty false` also checks
- **THEN** the output of the command and the output of `tsc` are the same text

#### Scenario: A project reference that is not built

- **WHEN** a project names a referenced project in `references`, the referenced project is not built, and a file imports it
- **THEN** the command checks the import against the source of the referenced project, and prints no TS6305

#### Scenario: A tsconfig that does not parse, or that conflicts with noEmit

- **WHEN** a tsconfig holds invalid JSON, or sets `emitDeclarationOnly: true`
- **THEN** the command prints the same text as `tsc --noEmit --pretty false`, with the path of the real tsconfig and never the path of a file that the command makes, and exits with status 1

#### Scenario: A global error that the check of a file finds

- **WHEN** a project with `lib: ["es5"]` holds a generator function and a type error
- **THEN** the command prints `error TS2318: Cannot find global type 'IterableIterator'.`, does not print the type error, and exits with status 1

#### Scenario: A global error beside an option error

- **WHEN** a project with `lib: ["es5"]` and `baseUrl: "."` holds a generator function and a type error
- **THEN** the command prints `error TS2318: Cannot find global type 'IterableIterator'.` beside the TS5102 of the option, where `tsc` prints only the TS5102

#### Scenario: A verdict that depends on the order of the checks

- **WHEN** a project holds independent pairs of files, and one checker reports the first file of a pair only when it checks that file before the second file
- **THEN** the command prints the same text as `tsc --noEmit --pretty false --checkers 1`, on each run, in each order of the files of the pairs

#### Scenario: A missed error of the default tsc

- **WHEN** the second file of each such pair comes first in the program
- **THEN** the command and `tsc --checkers 1` report none of the first files, and the default `tsc` can report them
