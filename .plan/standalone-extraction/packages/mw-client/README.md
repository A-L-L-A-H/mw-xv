# @moonwitness/client

TypeScript SDK and browser/Node client for MoonWitness API with auth lifecycle and data-driven view support.

## Canonical source

This package is extracted from two divergent copies in the MoonWitness monorepo:

1. **mw-dock/packages/client** — Original canonical source (has `dock-realtime.ts`, byte-identical to mw-xv at fork point)
2. **mw-xv/packages/client** — Divergent copy missing `dock-realtime.ts`, has local modifications to `client.ts`, `index.ts`, `types.ts` (updated 2026-11-29)

## Divergence Handling

The two copies diverged after the initial fork. The canonical package uses **mw-dock/packages/client** as the authoritative source because:

- It represents the original design intent with realtime capabilities (`dock-realtime.ts`)
- It is byte-identical to the fork point for shared files
- mw-xv copy lost `dock-realtime.ts` and accumulated local modifications that should be contributed back via PR

**Resolution rule:** Accept mw-dock as canonical. Any mw-xv-specific additions must be submitted as PRs to mw-dock and released through the normal publish flow. No silent feature absorption.

## Dependencies

Runtime dependency on published package only:

- `@moonwitness/types` ^1.0.0 (no `file:`, `workspace:`, or drive-absolute paths)

All consumers must depend on the published npm packages.

## Usage

```json
{
  "dependencies": {
    "@moonwitness/client": "^1.0.0",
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