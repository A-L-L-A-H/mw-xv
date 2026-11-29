# ADR-001 — Standalone Package Extraction & Duplicate Elimination

- **Status:** Accepted
- **Plan:** `standalone-extraction`
- **Scope:** `mw-xv` monorepo and the wider `mw-*` fleet

## 1. Decision

Adopt staged `git subtree split` with a canonical package registry. One GitHub repository becomes the single source of truth for each publishable package. Duplicate package directories in other repositories become thin re-export shims during migration, then are deleted after consumers are pinned to published versions and two green releases have passed.

This decision is immutable within `standalone-extraction`. Changes require a new ADR.

## 2. Consequences

- Every package name has exactly one canonical repository.
- Duplicate implementations are not deleted before the fleet gate passes.
- Consumers install published npm versions. No published manifest contains `file:`, `workspace:`, or an absolute `z:/repo/...` runtime dependency.
- Shims remain for two green releases after cutover.
- Rollback pins the last green npm version and republishes it if needed. GitHub repositories are never deleted during rollback.
- CI remains green on both `main` and `dev`.

## 3. Canonical Sources

| Family | Canonical source | Action for duplicates |
|---|---|---|
| Core shared libraries (`logger`, `types`, `client`, `knowledge`, `local-ai`, `orm`, `orm-base`, `jobs`, `auth`, `orm-integration`, `orm-observability`) | `mw-dock` | `mw-xv` copies become shims |
| UI and design (`ui`, `design-tokens`, `assets`, `ui-catalog`) | `mw-design` | `mw-xv` copies become shims |
| Contracts | `mw-core/packages/contracts` | no duplicate implementation survives |
| Corpus (`epistemic-sdk`, `corpus-server`) | `mw-corpus` | `@moonwitness/corpus` renamed to `corpus-server` |
| RID (`rid-sdk`, `rid-server`) | `mw-rid` | `apps/id` becomes `rid-server` |
| Developer tooling (`mcp-moonwitness`, `vscode-extension`) | `mw-dx` | `mw-xv` copies become shims |
| Pack families | `mw-pack-ai`, `mw-pack-cloud`, `mw-pack-revenue`, `mw-pack-verticals` | `mw-xv` copies become shims |
| Shared config | merged `@moonwitness/eslint-config`, `@moonwitness/tsconfig` | deprecated names become shims |

## 4. Duplicate Policy

| Case | Resolution |
|---|---|
| Byte-identical source and manifest | Canonical repo wins; others become shims, then delete. |
| Same name, divergent source | Compare exported API and behavior; merge union into canonical; add compatibility adapter; shim old copies. |
| Same name, different purpose | Rename the non-canonical package before publish; shim imports to the renamed package. |
| Pack root plus embedded package | Pack root repo is canonical for its family. |
| App name collides with library | App gets explicit `-server` or `-app` name before publish. |
| Generated asset package | Verify generation command and license manifest before publish; never publish caches. |

## 5. Wave Boundaries

| Wave | Scope | Gate |
|---|---|---|
| W1 | Registry, auditors, CI templates, leaf packages | Registry frozen; package hygiene proven |
| W2 | Shared platform packages | Export union proven; consumers pinned |
| W3 | ORM core and observability | ORM dependency order proven; observability deps narrowed |
| W4 | AI, pack families, pack repos, vertical addons | Four pack repos and 20 verticals green |
| W5 | Apps, tools, fleet audit, fleet CI | Zero duplicates outside shims; all CI green |

## 6. Invariants

| ID | Rule |
|---|---|
| INV-EXT-001 | Publishable manifests contain no `file:`, `workspace:`, or absolute `z:/repo/...` runtime dependencies. |
| INV-EXT-002 | Generated artifacts are never copied or published. |
| INV-EXT-003 | No task edits a protected governance surface. |
| INV-EXT-004 | Required lowercase commit statuses `verify` and `commitlint` are preserved; `mw-xv` additionally requires `security`. |
| INV-EXT-005 | No CI check is disabled, skipped, or bypassed; no third-party GitHub Action is introduced. |
| INV-EXT-006 | Secrets appear only as repository secret names. |
| INV-EXT-007 | Rollback pins the last green npm version and retains shims for two green releases; GitHub repos are never deleted. |
| INV-EXT-008 | On Windows PowerShell, chain with `; if ($?) { ... }`; never with `&&`. |

## 7. Protected Surfaces

No task in this plan edits:

- `.githooks/pre-commit`
- `.githooks/pre-push`
- `.githooks/commit-msg`
- `scripts/setup-git-hooks.mjs`
- `.github/workflows/promote.yml`
- `.github/workflows/sync-main-to-dev.yml`
- `.github/workflows/promotion-policy.yml`
- `scripts/sync-main-to-dev.mjs`
- `.github/workflows/release-orchestrate.yml`
- `.github/workflows/release-prepare.yml`
- `.github/workflows/release.yml`
- `scripts/release-orchestrator.mjs`
- `scripts/release-plan.mjs`
- `.agents/rules/autonomous-git-release-lock.md`
- `.github/CODEOWNERS`

Any change to these surfaces requires explicit written approval from the repository owner.

## 8. Owner-Only External Inputs

- npm organization and publish token (`NPM_TOKEN`)
- Cloudflare secrets for `mw-docs` (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`)
- GitHub repository creation under the `moonwitness` org

These are setup prerequisites, not design blockers. No task in this plan writes credentials into tracked files.

## 9. Verification Gate

Each package repo runs: `bun install --frozen-lockfile`, `bun run build`, `bun test`, `bunx publint`, `bunx attw --pack`, `npm pack --dry-run`, `actionlint`, gitleaks, CodeQL where supported, API-surface comparison, and required check verification on `main` and `dev`.

The fleet gate runs the duplicate auditor, expects zero duplicate implementations outside the shim allowlist, expects zero publishable manifests with path dependencies, and confirms every extraction repo has a green publish dry-run.
