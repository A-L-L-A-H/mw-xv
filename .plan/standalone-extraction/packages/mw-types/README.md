# @moonwitness/types

Canonical shared TypeScript definitions, DTOs, and interfaces for MoonWitness.

## Canonical source

This package is extracted from two divergent copies in the MoonWitness monorepo:

1. **mw-dock/packages/types** — Original canonical source (byte-identical to mw-xv at fork point)
2. **mw-xv/packages/types** — Divergent copy with additional types (`guards.ts` updated 2026-11-29, `index.ts` differs)

## Divergence Handling

The two copies diverged after the initial fork. The canonical package uses **mw-dock/packages/types** as the authoritative source because:

- It represents the original design intent
- It is byte-identical to the fork point
- mw-xv copy accumulated local modifications (guards, index) that should be contributed back via PR, not silently adopted

**Resolution rule:** Accept mw-dock as canonical. Any mw-xv-specific additions must be submitted as PRs to mw-dock and released through the normal publish flow. No silent feature absorption.

## Dependencies

This package has **zero runtime dependencies**. It is a pure type definition package.

- No `file:` dependencies
- No `workspace:` dependencies
- No drive-absolute paths (`z:/repo/...`)

All consumers must depend on the published npm package `@moonwitness/types@^1.0.0`.

## Usage

```json
{
  "dependencies": {
    "@moonwitness/types": "^1.0.0"
  }
}
```

## Publishing

```bash
npm publish --access public
```

Requires `NPM_TOKEN` repository secret.

## License

MIT