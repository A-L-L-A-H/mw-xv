# @moonwitness/local-ai

Opt-in loopback-only local AI runtime contract.

## Canonical source

This package is extracted from two **byte-identical** copies in the MoonWitness monorepo:

1. **mw-dock/packages/local-ai** — Canonical source
2. **mw-xv/packages/local-ai** — Byte-identical copy (no divergence detected)

## Divergence Handling

**No divergence detected.** Both copies are byte-identical across all source files (`index.ts`, `models.ts`, `provider-router.ts`, `retrieval.ts`, `runtime.types.ts`, `suggestion-generation.ts`, `model-registry.json`, `package.json`, `README.md`, configs). The term "divergent" is not applicable — both sources are identical.

The canonical package uses either source interchangeably.

## Dependencies

Runtime dependency on published package only:

- `@moonwitness/types` ^1.0.0 (no `file:`, `workspace:`, or drive-absolute paths)

All consumers must depend on the published npm packages.

## Usage

```json
{
  "dependencies": {
    "@moonwitness/local-ai": "^1.0.0",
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