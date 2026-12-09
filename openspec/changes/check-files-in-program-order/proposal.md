# Proposal

## Why

`inflexa-typecheck` gives different diagnostics for the same tree on different runs (issue #58). A consumer saw TS2322 in 2 of about 12 runs and no error in the others.

The command reads the diagnostics of a project from the TypeScript API (`@typescript/native` 7.0.2). Through the API, one checker of the project checks each file. A request with no file starts one goroutine for each file, and the goroutines wait for that checker. Thus the Go scheduler sets the order of the checks, and the order changes between runs. The request for the global diagnostics also checks each file that is not checked yet, and the command sends it before the semantic request, in the gate order of `tsc`.

The verdict of TypeScript can depend on the order of the checks in one checker. TypeScript 6.0.3 and 7.0.2 measure the variance of a type parameter of a generic type, and cache it. A measure that starts inside the measure of a type that refers to it gives a variance that is not correct, and the checker keeps it. Thus the same assignment gives TS2322 or no error, by the file that the checker checks first. A probe with 100 independent target and trigger file pairs gave 72, 81, 86, 77, 91 and 82 TS2322 on 6 runs of the command, and 100 on each run of `tsc`.

## What Changes

- The command gets the semantic diagnostics of a project file by file, in the order of the files of the program, before its first request for the global diagnostics. The declaration diagnostics also come file by file, in the same order, at the gates of `tsc`, as before. Thus one checker checks the files in the same order on each run, and the same tree gives the same output on each run. The probe gave 100 TS2322 on each of 6 runs, with 1 output.
- For code whose verdict depends on the order of the checks, the output is the output of `tsc --noEmit --checkers 1`. `tsc` with more than one checker gives each checker a part of the files, and the API has no such checkers. Thus the command can miss, on each run, an error that the default `tsc` reports. Before the change, it missed the error on some runs.
- The defect of the checker stays in TypeScript. It goes to an upstream report.
- A global error that the check of a file finds hides the semantic diagnostics, before and after the change, but `tsc` prints both. Beside an option error, the command also prints such a global error, and `tsc` does not. The global diagnostics of the API come only after a check of each file, thus the command cannot see the global errors that `tsc` finds before its semantic check. The spec names this exception.
- The shared packages go to 0.10.3, thus the merge publishes the fix.

## Capabilities

### New Capabilities

### Modified Capabilities

- `typecheck-command`: the same tree gives the same output on each run, and an order-dependent verdict is the verdict of `tsc --checkers 1`.

## Impact

- Code: `oxlint/typecheck/src/diagnostics.ts`, and `oxlint/typecheck/src/run.ts`, which gives the list of the files to `collectDiagnostics`, and uses the same list for the rules.
- Tests: `oxlint/typecheck/src/test/tsc-output.test.ts`, with a fixture project whose verdict depends on the order of the checks, in each order of its files. No test covers the declaration diagnostics file by file: no fixture was found whose declaration diagnostics depend on the order. The change requests them file by file because the declaration transform of a file can also start a check of types.
- Cost: one request for each file of a project, and a second one when the project emits declarations. Each request adds 45 to 65 microseconds to a cached check (5067 files, at a load average of 33 on 12 cores). The API has no request for a group of files. On a workspace of 10 projects, a run took 8.8 to 11.5 seconds before the change and 8.8 to 9.7 seconds after it.
- Packages: the shared packages of `oxlint/` go to 0.10.3, with `oxlint/package-lock.json`.
- Dependencies: none.
