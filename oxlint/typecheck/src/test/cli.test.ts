import { type ChildProcess, spawnSync } from 'node:child_process'
import { subscribe, unsubscribe } from 'node:diagnostics_channel'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { spawnedProcess } from '../api-process.ts'
import { runTypecheck } from '../run.ts'
import { writeProjects } from './projects.ts'

const cli = fileURLToPath(new URL('../cli.ts', import.meta.url))
const index = fileURLToPath(new URL('../index.ts', import.meta.url))

const TSCONFIG = JSON.stringify({ compilerOptions: { strict: true, target: 'es2023', module: 'nodenext', types: [] }, include: ['src'] })

let root = ''
let cleanup = async (): Promise<void> => {}

beforeAll(async () => {
  ;({ root, cleanup } = await writeProjects({
    app: {
      'tsconfig.json': TSCONFIG,
      'src/a.ts': `type Empty = Omit<{ a: string }, 'a'>\nexport const empty: Empty = {}\n`,
      'lint/off.config.ts': `import { typecheck } from ${JSON.stringify(index)}\nexport default typecheck({ overrides: [{ files: ['**'], rules: { 'no-generated-empty-object-type': 'off' } }] })\n`,
    },
    lib: { 'tsconfig.json': TSCONFIG, 'src/a.ts': `export const n: number = 's'\n` },
  }))
})

afterAll(async () => {
  await cleanup()
})

function run(cwd: string, ...args: string[]): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' })
}

describe('inflexa-typecheck', () => {
  it('checks tsconfig.json of the working folder without -p, and exits with 1 on a report', () => {
    expect(run(path.join(root, 'app'))).toMatchObject({
      status: 1,
      stdout: 'src/a.ts(1,14): error no-generated-empty-object-type: This type resolves to `{}`, the empty object type. This was likely not intentional.\n',
    })
  })

  it('takes the configuration of --config', () => {
    expect(run(path.join(root, 'app'), '--config', 'lint/off.config.ts')).toMatchObject({ status: 0, stdout: '', stderr: '' })
  })

  it('checks each project of -p in order', () => {
    const result = run(root, '-p', 'lib', '-p', 'app/tsconfig.json', '--config', 'app/lint/off.config.ts')
    expect(result).toMatchObject({ status: 1, stdout: `lib/src/a.ts(1,14): error TS2322: Type 'string' is not assignable to type 'number'.\n` })
  })

  it('names a project that does not exist, and exits with 1', () => {
    const result = run(root, '-p', 'missing/tsconfig.json')
    expect(result.status).toBe(1)
    expect(result.stdout).toBe('')
    expect(result.stderr).toContain('missing/tsconfig.json')
  })

  it('keeps an error of the TypeScript process on stderr, and exits with 1', () => {
    // The Go runtime of the process refuses a malformed GOMEMLIMIT, writes the error to stderr, and stops.
    const result = spawnSync(process.execPath, [cli, '--config', 'lint/off.config.ts'], {
      cwd: path.join(root, 'app'),
      encoding: 'utf8',
      env: { ...process.env, GOMEMLIMIT: 'bad' },
    })
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('malformed GOMEMLIMIT')
  })

  it('names an option that it does not know, and exits with 1', () => {
    const result = run(root, '--watch')
    expect(result.status).toBe(1)
    expect(result.stderr).toContain("Unknown option '--watch'")
  })
})

describe('runTypecheck', () => {
  // On Windows the API talks through a named pipe, and the command closes the API at once.
  it.skipIf(process.platform === 'win32')('stops the TypeScript process before the run returns', async () => {
    const children: ChildProcess[] = []
    const onSpawn = (message: unknown): void => {
      const child = spawnedProcess(message)
      if (child !== undefined) children.push(child)
    }
    subscribe('child_process', onSpawn)
    try {
      expect(await runTypecheck({ cwd: path.join(root, 'app'), projects: [], config: 'lint/off.config.ts' })).toEqual({ output: '', exitCode: 0 })
    } finally {
      unsubscribe('child_process', onSpawn)
    }
    // The process catches SIGTERM and can still exit with 0, thus only `killed` shows a signal.
    expect(children.map(({ exitCode, signalCode, killed }) => ({ exitCode, signalCode, killed }))).toEqual([{ exitCode: 0, signalCode: null, killed: false }])
  })
})
