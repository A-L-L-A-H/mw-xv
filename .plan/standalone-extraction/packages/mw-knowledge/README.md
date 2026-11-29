# @moonwitness/knowledge

Offline typed core knowledge record contracts and validation.

## Canonical source

This package is extracted from two divergent copies in the MoonWitness monorepo:

1. **mw-dock/packages/knowledge** — Original canonical source (has `ontology/` directory with domain schemas, byte-identical to mw-xv at fork point for shared files)
2. **mw-xv/packages/knowledge** — Divergent copy missing `ontology/` directory, only has `schemas/`

## Divergence Handling

The two copies diverged after the initial fork. The canonical package uses **mw-dock/packages/knowledge** as the authoritative source because:

- It includes the complete `ontology/` directory with domain schemas (story-version.schema.json)
- It represents the full original design intent
- mw-xv copy lost the ontology layer and only retained JSON schemas

**Resolution rule:** Accept mw-dock as canonical. The `ontology/` directory and its exports are part of the canonical package. mw-xv must migrate to the published package.

## Dependencies

Runtime dependencies on published packages only:

- `@moonwitness/types` ^1.0.0
- `ajv` ^8.20.0
- `ajv-formats` ^3.0.1

No `file:`, `workspace:`, or drive-absolute paths.

All consumers must depend on the published npm packages.

## Usage

```json
{
  "dependencies": {
    "@moonwitness/knowledge": "^1.0.0",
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