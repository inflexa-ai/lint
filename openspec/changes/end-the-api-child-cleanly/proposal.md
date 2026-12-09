# Proposal

## Why

`@inflexa-ai/typecheck` 0.10.1 sometimes writes `context canceled` to stderr at the end of a run that passed (issue #55). A consumer that expects an empty stderr from a passed run thus fails at random.

The TypeScript API (`@typescript/native` 7.0.2) starts `tsc --api` with the stderr of the parent. `API.close()` closes the input of the child and sends SIGTERM to it at the same time, and does not wait. The child catches SIGTERM as a cancel of its context. When the cancel arrives after the child answers the last request, and before its read loop reads again, the loop returns the cancel as an error, and the child writes `context canceled` to stderr. When the read loop gets the end of input first, the child stops with status 0 and writes nothing. A run of the command on a clean project wrote `context canceled` in 2 of 100 runs at 8 parallel runs, and in 6 of 200 runs at 32 parallel runs. With the change, it wrote nothing to stderr in 200 runs at 8 parallel runs, and in 400 runs at 32 parallel runs.

## What Changes

- At the end of a run, the command ends the input of the TypeScript child after the last request, and waits until the child stops by itself, before the run ends. Thus the command sends no signal to a child that runs, and the child stops through the end of its input, with status 0 and no output.
- The wait has a limit of 5 seconds. A child that does not stop within the limit gets the close of the API, which sends SIGTERM as before, and the command does not wait for it.
- On Windows the API talks to the child through a named pipe, and the child has no input to end. There the command closes the API at once, as before. Node stops a Windows process with no signal that the process can catch, thus the race does not occur there.
- The stderr of the child stays the stderr of the command. Each real error of the child stays visible.
- The shared packages go to 0.10.2, thus the merge publishes the fix.

## Capabilities

### New Capabilities

### Modified Capabilities

- `typecheck-command`: a passed run writes nothing to stderr, and the TypeScript process of a run stops before the run ends.

## Impact

- Code: `oxlint/typecheck/src/run.ts`, and the new module `oxlint/typecheck/src/api-process.ts`.
- Tests: `oxlint/typecheck/src/test/cli.test.ts` and `oxlint/typecheck/src/test/api-process.test.ts`. No test can make the Go process cancel between two reads. The test of `runTypecheck` thus makes sure that the command sends no signal: without a signal, the read loop cannot return a cancel.
- Packages: the shared packages of `oxlint/` go to 0.10.2, with `oxlint/package-lock.json`.
- Dependencies: none. The child comes from the `child_process` channel of `node:diagnostics_channel`. Node documents the channel, but marks it experimental. Without a child from the channel, the command closes the API as before.
