import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { endProcess } from '../api-process.ts'

const apiProcess = new URL('../api-process.ts', import.meta.url).href

// A process that ignores the end of its input and SIGTERM, and stops by itself after 60 seconds.
const STUCK = `process.on('SIGTERM', () => {}); setTimeout(() => {}, 60000)`

// The parent unrefs the process as the API does, ends it with a limit of 100 ms, and then sends SIGTERM as the close of the API does.
const PARENT = `
import { spawn } from 'node:child_process'
import { endProcess } from ${JSON.stringify(apiProcess)}
const child = spawn(process.execPath, ['-e', ${JSON.stringify(STUCK)}], { stdio: ['pipe', 'ignore', 'ignore'] })
child.unref()
process.stdout.write(String(child.pid) + ' ')
await endProcess(child, 100)
child.kill()
process.stdout.write(String(child.exitCode))
`

describe('endProcess', () => {
  it('stops the wait at the limit, and does not keep the command for a process that does not stop', () => {
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', PARENT], { encoding: 'utf8', timeout: 4000 })
    const [pid, exitCode] = result.stdout.split(' ')
    try {
      expect(result.error).toBeUndefined()
      expect({ status: result.status, exitCode }).toEqual({ status: 0, exitCode: 'null' })
    } finally {
      if (Number(pid) > 0) process.kill(Number(pid), 'SIGKILL')
    }
  })

  it('gives the error of a process that does not start', async () => {
    const missing = fileURLToPath(new URL('missing-executable', import.meta.url))
    const child = spawn(missing, [], { stdio: ['pipe', 'ignore', 'ignore'] })
    await expect(endProcess(child, 5000)).rejects.toMatchObject({ code: 'ENOENT', syscall: `spawn ${missing}` })
  })

  it.each([
    ['status 3', 'process.exit(3)'],
    ['SIGKILL', "process.kill(process.pid, 'SIGKILL')"],
  ])('gives an error that names %s when the process stops so at the end of its input', async (end, code) => {
    const child = spawn(process.execPath, ['-e', `process.stdin.resume(); process.stdin.on('end', () => ${code})`], { stdio: ['pipe', 'ignore', 'ignore'] })
    await expect(endProcess(child, 5000)).rejects.toThrow(`The TypeScript process stopped with ${end}.`)
  })
})
