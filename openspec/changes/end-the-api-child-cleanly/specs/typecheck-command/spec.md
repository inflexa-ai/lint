# Spec Delta

## MODIFIED Requirements

### Requirement: The command exits with 1 on a problem

The command SHALL exit with status 1 when it prints a diagnostic, a rule report, or a directive problem, or when the configuration, a plugin, a rule option or a project cannot load. Otherwise it SHALL exit with status 0. A run that exits with status 0 SHALL write nothing to stderr.

#### Scenario: A clean run

- **WHEN** no project has a diagnostic and no rule reports anything
- **THEN** the command prints nothing, writes nothing to stderr, and exits with status 0

#### Scenario: A rule report only

- **WHEN** the diagnostics are clean and one rule reports one node
- **THEN** the command exits with status 1

## ADDED Requirements

### Requirement: The TypeScript process of a run stops before the run ends

After the last request of a run, the command SHALL end the input of its TypeScript process and SHALL wait until the process stops, before the run returns its result. The command SHALL send no signal to the process during this wait. The wait SHALL have a limit of 5 seconds. When the process does not stop within the limit, the command SHALL send SIGTERM to it and SHALL not wait for it. When the process stops with a status other than 0, or by a signal, the run SHALL fail with an error that names the status. Where the process has no input to end, as on Windows, where the API talks through a named pipe, the command SHALL stop the process at once, as before. The TypeScript process SHALL write to the stderr of the command, thus each error that it writes stays visible.

#### Scenario: The process stops before the run ends

- **WHEN** a run of `runTypecheck` on a system where the API talks to the process through its stdin returns its result
- **THEN** its TypeScript process already stopped with status 0, and the command sent no signal to it

#### Scenario: A process that does not stop

- **WHEN** the TypeScript process does not stop within the limit after the end of its input
- **THEN** the command stops the wait at the limit, sends SIGTERM to the process, and does not stay open for it

#### Scenario: A process that fails at the end of its input

- **WHEN** the TypeScript process stops with status 3 after the end of its input
- **THEN** the run fails with an error that names status 3

#### Scenario: An error of the TypeScript process

- **WHEN** the TypeScript process writes an error to stderr and stops, for example when its runtime refuses `GOMEMLIMIT=bad`
- **THEN** the stderr of the command holds that error, and the command exits with status 1
