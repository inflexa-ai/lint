# Tasks

## 1. The order of the checks

- [x] 1.1 In `oxlint/typecheck/src/test/tsc-output.test.ts`, add a project of independent pairs of files whose verdict depends on the order of the checks, in each order of the files of a pair. Compare 3 runs of the command with `tsc --checkers 1`, and the default `tsc` with each target. Make sure that the test fails before the change.
- [x] 1.2 In `oxlint/typecheck/src/diagnostics.ts`, get the semantic and the declaration diagnostics file by file, in the order of the program, and get the semantic diagnostics before the global diagnostics. Remove the second global request, which can add nothing. In `oxlint/typecheck/src/run.ts`, get the list of the files once. Make sure that the test passes.
- [x] 1.3 In `oxlint/typecheck/src/test/tsc-output.test.ts`, add the scenario of a global error that the check of a file finds. Make sure that the command prints the global error only, and that `tsc` also prints the type error. Add the case of a global error beside an option error.
- [x] 1.4 Run the command on a workspace of 10 projects, before and after the change, and compare the time and the output.

## 2. Release

- [x] 2.1 Bump the shared packages to 0.10.3, and update `oxlint/package-lock.json`.
- [x] 2.2 At `oxlint/`, run the format check, the type check, the tests and the lint.
