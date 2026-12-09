import { ChildProcess } from 'node:child_process'
import { subscribe, unsubscribe } from 'node:diagnostics_channel'
import { once } from 'node:events'
import { API } from '@typescript/native/unstable/sync'

/** The child process of a message of the `child_process` diagnostics channel, which Node publishes for each new child process. */
export function spawnedProcess(message: unknown): ChildProcess | undefined {
  return typeof message === 'object' && message !== null && 'process' in message && message.process instanceof ChildProcess ? message.process : undefined
}

/**
 * Starts the API, and gives the TypeScript process that it spawns in its
 * constructor. The `child_process` channel is experimental in Node. Without a
 * process from it, the caller closes the API as the API itself does.
 */
export function startApi(options: ConstructorParameters<typeof API>[0]): { api: API; child: ChildProcess | undefined } {
  let child: ChildProcess | undefined
  const onSpawn = (message: unknown): void => {
    child ??= spawnedProcess(message)
  }
  subscribe('child_process', onSpawn)
  let api: API
  try {
    api = new API(options)
  } finally {
    unsubscribe('child_process', onSpawn)
  }
  return { api, child }
}

/**
 * Ends the input of the TypeScript process, and waits until the process stops,
 * for `timeoutMs` at most. The close of the API sends SIGTERM, which the process
 * takes as a cancel. A cancel between two reads of its loop makes it write
 * `context canceled` to the stderr that it shares with the command. At the end
 * of its input the process stops with status 0 and writes nothing, and another
 * end throws an error. Call it before the event loop runs after the spawn: on a
 * process that already gave its `exit` event, it waits until the limit. After
 * it, the API can only close: the API keeps the descriptor of the stdin that
 * this function closes.
 */
export async function endProcess(child: ChildProcess, timeoutMs: number): Promise<void> {
  // On Windows the API talks through a named pipe, the process has no stdin, and Node ends the process with no signal that it can catch.
  if (child.stdin === null) return
  // The API unrefs the process, and without a ref the command can exit before the process stops.
  child.ref()
  const signal = AbortSignal.timeout(timeoutMs)
  const exited = once(child, 'exit', { signal })
  child.stdin.destroy()
  try {
    await exited
  } catch (error) {
    // At the limit, the close of the API sends SIGTERM to the process, and the command does not wait for it. Another rejection is the `error` event of a process that did not start.
    if (!signal.aborted) throw error
    return
  } finally {
    child.unref()
  }
  if (child.exitCode !== 0) throw new Error(`The TypeScript process stopped with ${child.signalCode ?? `status ${String(child.exitCode)}`}.`)
}
