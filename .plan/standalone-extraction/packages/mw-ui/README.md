# @moonwitness/ui

MoonWitness design tokens, typed icons, accessible controls and composition primitives.

## Canonical source

This package is extracted from a **single source** in the MoonWitness monorepo:

1. **mw-xv/packages/ui** — Sole canonical source (no mw-dock counterpart exists)

## Divergence Handling

**No divergence applicable.** This package exists only in mw-xv. It is the authoritative source by default. The term "divergent" does not apply — single source only.

## Dependencies

Runtime dependencies on published packages only:

- `@moonwitness/types` ^1.0.0 (no `file:`, `workspace:`, or drive-absolute paths)
- Peer dependencies: `react` >=18, `react-dom` >=18, `radix-ui` >=1.6.7, `cmdk` >=1.1.1 (optional), `sonner` >=2 (optional)

All consumers must depend on the published npm packages.

## Usage

```json
{
  "dependencies": {
    "@moonwitness/ui": "^1.0.0",
    "@moonwitness/types": "^1.0.0",
    "react": "^18",
    "react-dom": "^18",
    "radix-ui": "^1.6.7"
  }
}
```

## Publishing

```bash
npm publish --access public
```

Requires `NPM_TOKEN` repository secret.

## License

ISC