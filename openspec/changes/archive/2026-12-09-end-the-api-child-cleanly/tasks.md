# Tasks

## 1. The end of a run

- [x] 1.1 Add a test of `runTypecheck` that gets the TypeScript process from the `child_process` channel, and makes sure that the process stopped with status 0 and got no signal when the run returns. Make sure that it fails before the change.
- [x] 1.2 In `oxlint/typecheck/src/test/api-process.test.ts`, add the scenarios of a process that does not stop, and of a process that fails at the end of its input.
- [x] 1.3 In `oxlint/typecheck/src/test/cli.test.ts`, add the scenario of an error of the TypeScript process.
- [x] 1.4 In `oxlint/typecheck/src/api-process.ts` and `oxlint/typecheck/src/run.ts`, dispose the snapshot, end the input of the TypeScript process, wait until the process stops within a limit, and then close the API. Make sure that the tests pass.
- [x] 1.5 Run the CLI on a clean project in parallel, and count the runs with an output on stderr, before and after the change.

## 2. Release

- [x] 2.1 Bump the shared packages to 0.10.2, and update `oxlint/package-lock.json`.
- [x] 2.2 At `oxlint/`, run the format check, the type check, the tests and the lint.
