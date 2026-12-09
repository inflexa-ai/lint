import { typescript, vitest } from '@inflexa-ai/oxlint-plugin'

export default typescript({
  // A lint rule matches source text for a living, so the ban on a regular
  // expression is off for the source of the rules themselves.
  syntax: { regex: false },
  overrides: [
    {
      // The command reads a configuration in JavaScript, and the message of the
      // `child_process` diagnostics channel, which reach it unparsed. The
      // package has no dependency on a schema library, thus it checks the kind
      // of each value by hand.
      files: ['typecheck/src/config.ts', 'typecheck/src/api-process.ts'],
      rules: { '@inflexa-ai/no-typeof-object': 'off' },
    },
    {
      // The workspace tests with vitest, so its tests obey the vitest rules.
      files: ['**/*.test.{ts,tsx}', '**/vitest.config.ts'],
      ...vitest,
    },
  ],
})
