# Standalone Package Extraction & Duplicate Elimination Plan

## Goal

Break the large `mw-*` repositories into small standalone GitHub repos, one publishable package per repo, so the fleet no longer depends on source code inside monorepos for reuse.

Every package gets exactly one canonical source repo. Duplicate package directories in other repos become thin re-export shims during migration, then are deleted after consumers are pinned to the published package. The end state is: small repos, no duplicate implementations, npm-publishable packages, CI green on both `main` and `dev`.

## User Review Required

Non-blocking review points:

- Canonical-source choices follow the recon findings: `mw-dock` wins for shared core libraries, `mw-design` for UI/design, `mw-corpus` for corpus, `mw-rid` for RID, and the `mw-pack-*` repos for pack families.
- `pack-ai`, `pack-cloud`, `pack-revenue`, and `pack-verticals` have no `.git`; they become GitHub repos before extraction.
- Owner-only external inputs remain: npm org/token for publish, Cloudflare secrets for `mw-docs`, and written owner approval if any protected release/governance surface must change. The plan avoids those surfaces.

## Open Questions

- npm scope/package ownership for `@moonwitness/*` and `@mw/*` publishing credentials. Treat as an owner-only external setup item, not a design blocker.
- Whether divergent duplicate copies need behavioral compatibility beyond API-shape preservation. Default: preserve the union of exported APIs in the canonical package, with adapters where signatures differ; no silent feature loss.
- Whether apps such as `ui-catalog`, `rid-server`, `corpus-server`, and the VS Code extension should be published as npm libraries. Default: publish only if they are reusable modules; otherwise keep them as deployable apps with their own small repos.

## Constraints

- No disabling, skipping, or bypassing CI checks.
- No changes to protected surfaces without explicit written owner approval: `.githooks/*`, `scripts/setup-git-hooks.mjs`, promotion/sync/release workflows, `scripts/release-*.mjs`, `scripts/sync-main-to-dev.mjs`, `.agents/rules/autonomous-git-release-lock.md`, `.github/CODEOWNERS`.
- Branch protection in several repos requires exact lowercase legacy statuses: `verify`, `commitlint`; `mw-xv` also requires `security`.
- Third-party GitHub Actions are blocked by org policy. Reuse inline CLI install patterns already proven in the fleet: `go install`, gitleaks binary + checksum, `gh release upload`, runner preinstalled Android SDK, official Bun installer.
- Windows PowerShell environment; no `rg`. Use `Get-ChildItem`/`Select-String`.
- Exclude generated artifacts from extraction: `node_modules`, `.bun-cache`, `.scratch-archive`, `.git`, `.next`, `dist`, `.eslintcache`, `.wrangler`, `test-results`, `tests/fixtures`.

## Recon Summary

Filtered manifests: 138 total. Distribution: `mw-xv` 69, `mw-dock` 32, `mw-mylove` 14, `mw-design` 5, `mw-pack-cloud` 4, `mw-core` 1, `mw-corpus` 3, `mw-dx` 3, `mw-rid` 3, `mw-pack-ai` 1, `mw-pack-revenue` 1, `mw-pack-verticals` 1.

Unique package names: 100. Duplicated names: 34 names across 72 records. Name-level dependency cycles: 0. Divergent source copies exist; cannot collapse by name alone.

High-risk duplicate names: `corpus`, `logger`, `types`, `client`, `knowledge`, `local-ai`, `ui`, `assets`, `orm`, `orm-base`, `jobs`, `auth`, `orm-cloud`, `orm-isp`, `orm-sales`, `orm-integration`, `orm-observability`, `mcp-moonwitness`.

Four names appear in three repos: `corpus`, `orm-cloud`, `orm-isp`, `orm-sales`.

## Approaches

### A — Staged `git subtree split` with canonical registry (selected)

Create one canonical registry, then extract package repos in dependency order. Old package directories become re-export shims, then are removed after consumers and CI are green on published packages.

Tradeoff: slower than a big-bang move, but each wave is independently verifiable and rollback is a version pin. This fits the goal of small repos without destabilizing currently green CI.

### B — Big-bang move

Move all 100 package names into standalone repos in one coordinated cutover.

Tradeoff: fastest to imagine, highest risk. 34 duplicate names and divergent implementations make a single cutover opaque; failures would mix extraction bugs with merge bugs.

### C — Publish-only mirrors

Keep source in monorepos and publish from generated mirrors.

Tradeoff: smallest code movement, but does not meet the stated goal. Consumers still need the monorepo source as the origin of truth, and duplicate implementations remain.

**Decision: A.**

## Success Criteria

- One GitHub repo per publishable package.
- One canonical source per package name.
- Zero duplicate implementation directories in consumer repos after migration.
- Every published package has `README`, `LICENSE`, `exports`, `build`, `test`, and dry-run publish verification.
- No runtime dependency on a path like `z:/repo/...` or a workspace-only package in published manifests.
- `main` and `dev` CI green in every affected repo.
- No protected governance surface modified.

## Proposed Changes

### Component 1 — Canonical registry and duplicate auditor

- `[NEW] mw-package-index` standalone repo
  - `registry.json`: package name → canonical repo, canonical path, deprecated copies, exported API fingerprint, version line, owner scope.
  - `scripts/audit-duplicates.mjs`: scans filtered `package.json` manifests, fails on duplicate names outside the shim allowlist, fails on path/workspace deps in publishable packages, fails on missing `README`/`LICENSE`/`exports`/`build`/`test`.
  - `scripts/check-api-surface.mjs`: compares pre/post extraction export keys for each package.
  - CI: `actionlint`, `bun install`, `bun test`, registry diff check.
- `[MODIFY]` every consumer repo adds a diff-scoped audit step that calls the published `mw-package-index` auditor, not a full-repo build.
- `[DELETE]` no source yet; this component only establishes the map and the gate.

### Component 2 — Wave 1: leaf packages with zero internal deps

- `[NEW] mw-contracts` ← `mw-core/packages/contracts`
  - Add `build` script and `README`; keep `v1` wire contracts, errors, redaction, path-safety.
- `[NEW] mw-epistemic-sdk` ← `mw-corpus/packages/epistemic-sdk`
  - Add `README`.
- `[NEW] mw-design-tokens` ← `mw-design/packages/tokens`
  - Add `README`; keep framework-agnostic CSS/W3C/Tailwind exporters.
- `[NEW] mw-assets` ← `mw-design/packages/assets`
  - Verify generated asset pipeline and licenses before publish; no source files currently present.
- `[NEW] mw-logger` ← `mw-dock/packages/logger`
  - Identical source in `mw-xv`; canonical is `mw-dock`.
- `[NEW] mw-rid-sdk` ← `mw-rid/packages/rid-sdk`
  - Add `README`; keep client/verifier SDK.
- `[NEW] mw-eslint-config` ← merge `@mw/eslint-config` from `mw-mylove` and `@moonwitness/eslint-config` from `mw-xv`
  - Canonical name: `@moonwitness/eslint-config`; deprecated name becomes shim.
- `[NEW] mw-tsconfig` ← `mw-mylove/packages/typescript-config`
  - Publish shared TS configs; replace dev-only local tsconfig coupling in `@mw/seo`.
- `[MODIFY] mw-core`, `mw-corpus`, `mw-design`, `mw-dock`, `mw-rid`, `mw-mylove`, `mw-xv`
  - Replace local package directories with thin shims or dependency pins after the new repo is green.
- `[DELETE]` duplicate leaf source directories after two green consumer releases.

### Component 3 — Wave 2: shared platform packages

- `[NEW] mw-types` ← `mw-dock/packages/types` + `mw-xv/packages/types`
  - Source diverges: 21 vs 19 files. Canonical is `mw-dock`; preserve union of exports; `mw-xv` becomes shim.
- `[NEW] mw-client` ← `mw-dock/packages/client` + `mw-xv/packages/client`
  - Depends on `types`; canonical is `mw-dock`; diff APIs before shim.
- `[NEW] mw-knowledge` ← `mw-dock/packages/knowledge` + `mw-xv/packages/knowledge`
  - Canonical is `mw-dock`; source differs.
- `[NEW] mw-local-ai` ← `mw-dock/packages/local-ai` + `mw-xv/packages/local-ai`
  - Identical; canonical is `mw-dock`.
- `[NEW] mw-ui` ← `mw-design/packages/ui` + `mw-xv/packages/ui`
  - Canonical is `mw-design` with 233 files; `mw-xv` has 164 files and depends on `types`. Export-diff required; no feature loss.
- `[MODIFY]` all consumers of `types`, `client`, `knowledge`, `local-ai`, `ui`.
- `[DELETE]` duplicate implementations in `mw-xv` after shim migration.

### Component 4 — Wave 3: ORM core and observability

- `[NEW] mw-orm` ← `mw-dock/packages/orm` + `mw-xv/packages/orm`
  - Identical; canonical is `mw-dock`.
- `[NEW] mw-orm-base` ← `mw-dock/packages/orm-base` + `mw-xv/packages/orm-base`
  - Identical; canonical is `mw-dock`.
- `[NEW] mw-jobs` ← `mw-dock/packages/jobs` + `mw-xv/packages/jobs`
  - Source differs; canonical is `mw-dock`.
- `[NEW] mw-auth` ← `mw-dock/packages/auth` + `mw-xv/packages/auth`
  - Source differs; canonical is `mw-dock`.
- `[NEW] mw-orm-integration` ← `mw-dock/packages/orm-integration` + `mw-xv/packages/orm-integration`
  - Source differs; canonical is `mw-dock`.
- `[NEW] mw-orm-observability` ← `mw-dock/packages/orm-observability` + `mw-xv/packages/orm-observability`
  - Canonical is `mw-dock`; it has fewer deps (`orm` only) than the `mw-xv` copy (`orm`, `orm-base`).
- `[MODIFY]` consumers pin published versions; `mw-xv` copies become shims.
- `[DELETE]` duplicate ORM core source after migration.

### Component 5 — Wave 4: AI and pack families

- `[NEW] mw-orm-ai` ← canonical from `mw-dock`/`mw-xv` identical copy.
- `[NEW] mw-orm-a2a` ← canonical from `mw-dock`/`mw-xv` identical copy.
- `[NEW] mw-pack-ai` GitHub repo ← existing `z:/repo/mw-pack-ai` source.
- `[NEW] mw-pack-cloud` GitHub repo ← existing `z:/repo/mw-pack-cloud` source.
- `[NEW] mw-orm-cloud` ← `mw-pack-cloud/packages/orm-cloud`; canonical over `mw-dock`/`mw-xv` divergent copies.
- `[NEW] mw-orm-isp` ← `mw-pack-cloud/packages/orm-isp`; canonical over `mw-dock`/`mw-xv` divergent copies.
- `[NEW] mw-paas-template-pack` ← `mw-pack-cloud/packages/paas-template-pack-moonwitness`; add `build`, `test`, `exports` before publish.
- `[NEW] mw-pack-revenue` GitHub repo ← existing `z:/repo/mw-pack-revenue` source.
- `[NEW] mw-orm-sales` ← `mw-pack-revenue/packages/orm-sales`; canonical over `mw-dock`/`mw-xv`.
- `[NEW] mw-pack-verticals` GitHub repo ← existing `z:/repo/mw-pack-verticals` source.
- `[NEW] mw-orm-*` vertical addon repos ← `orm-accounting`, `orm-automation-core`, `orm-bot-orchestrator`, `orm-catalog`, `orm-clinical`, `orm-compliance`, `orm-content-factory`, `orm-crm`, `orm-ecommerce-sync`, `orm-governance`, `orm-helpdesk`, `orm-hr`, `orm-income-ledger`, `orm-inventory`, `orm-project`, `orm-public-services`, `orm-rnd`, `orm-sensor`, `orm-signal`, `orm-sim` and the remaining scanned vertical addons.
- `[MODIFY]` pack roots consume published ORM package versions instead of local workspace paths.
- `[DELETE]` `mw-xv` copies of AI/cloud/revenue/vertical addons after packs and consumers are green.

### Component 6 — Wave 5: apps and tools

- `[NEW] mw-corpus-server` ← `mw-corpus/packages/corpus`
  - Rename before publish to avoid colliding with root `@moonwitness/corpus`.
- `[NEW] mw-ui-catalog` ← `mw-design/apps/ui-catalog`
  - Canonical over `mw-xv/apps/ui-catalog`; app, not npm library unless separately requested.
- `[NEW] mw-rid-server` ← `mw-rid/apps/id`
  - Standalone deployable app repo.
- `[NEW] mw-mcp-moonwitness` ← `mw-dx` copy; canonical over `mw-xv`.
- `[NEW] mw-vscode-extension` ← `mw-dx/apps/vscode-extension`
  - Publish as VS Code extension, not npm library.
- `[MODIFY]` `mw-xv`, `mw-dx`, `mw-rid`, `mw-corpus`, `mw-design` point to published packages/apps.
- `[DELETE]` duplicate app directories after cutover.

### Component 7 — CI, release, and publishing

- `[NEW]` shared reusable workflow template in `mw-package-index` for all package repos
  - `bun install --frozen-lockfile`
  - `bun run build`
  - `bun test`
  - `bunx publint`
  - `bunx attw --pack`
  - `npm pack --dry-run`
  - `actionlint`
  - gitleaks with checked-in `.gitleaks.toml`
  - CodeQL where supported
  - exact lowercase legacy commit statuses `verify` and `commitlint` where branch protection requires them
- `[NEW]` tag-triggered npm publish workflow per package repo
  - Uses scoped npm token from repo secrets.
  - Publishes with `npm publish --access public --provenance` where supported.
  - No source checkout from `mw-xv` or any monorepo at publish time.
- `[MODIFY]` consumer repo CI to install published versions from npm registry, not local paths.
- `[DELETE]` no CI checks; only redundant extraction-specific jobs after steady state.

## Dependency Order

```mermaid
flowchart TD
  A[contracts / types / tsconfig / eslint-config] --> B[logger / client / knowledge / local-ai]
  B --> C[design-tokens / assets / ui]
  A --> D[orm]
  D --> E[orm-base]
  E --> F[jobs / auth / orm-integration / orm-observability]
  F --> G[orm-ai / orm-a2a / orm-cloud / orm-isp / orm-sales]
  G --> H[pack-ai / pack-cloud / pack-revenue / pack-verticals]
  C --> I[ui-catalog]
  B --> J[mcp-moonwitness]
  A --> K[rid-sdk / epistemic-sdk / seo / storefront]
  K --> L[rid-server / corpus-server / vscode-extension]
```

## Extraction Workflow Per Package

```mermaid
flowchart LR
  S[Canonical source in monorepo] --> D[API + source diff against duplicates]
  D --> N[New standalone GitHub repo]
  N --> H[README / LICENSE / exports / build / test]
  H --> C[CI green on main and dev]
  C --> P[npm publish dry-run]
  P --> M[Consumers pin published version]
  M --> R[Old copy becomes shim]
  R --> X[Delete old copy after two green releases]
```

## Duplicate Policy

| Case | Action |
|---|---|
| Byte-identical source and manifest | Canonical repo wins; all other copies become shims, then delete. |
| Same name, divergent source | Diff exported API and behavior; merge union into canonical; add compatibility adapter if signatures differ; shim old copies. |
| Same name, different purpose | Rename the non-canonical package before publish; shim imports to the renamed package. |
| Pack root plus embedded package | Pack root repo is canonical for its family; monorepo copies become shims. |
| App name collides with library | App gets explicit `-server` or `-app` name before publish. |
| Generated asset package | Verify generation command and license manifest before publish; never publish caches. |

## Verification Plan

### Per-package gate

1. `bun install --frozen-lockfile`
2. `bun run build`
3. `bun test`
4. `bunx publint`
5. `bunx attw --pack`
6. `npm pack --dry-run`
7. `actionlint`
8. gitleaks scan
9. API-surface check against the pre-extraction export list
10. `gh api repos/A-L-L-A-H/<repo>/commits/<sha>/check-runs` shows no failures and no required pending checks on `main` and `dev`

### Per-consumer gate

1. Install from npm registry version, not path or workspace.
2. Run consumer typecheck, build, and tests.
3. Verify no import resolves to a deleted local source directory.
4. Verify branch protection required statuses are present and successful.
5. Verify `dev` converges to `main` after merge.

### Fleet gate

1. Run the canonical duplicate auditor across all repos.
2. Expect zero duplicate implementation names outside the shim allowlist.
3. Expect zero publishable manifests containing `file:`, `workspace:`, or absolute `z:/repo/...` runtime deps.
4. Re-run fleet CI audit on `main` and `dev`.
5. Confirm every extraction repo has a green publish dry-run.

## Rollback

- Keep the last green npm version pinned in consumers.
- Keep shim packages until two green release cycles after migration.
- If a canonical package fails verification, republish the prior version and restore the consumer pin; do not restore duplicate implementations except as a temporary shim.
- Do not delete GitHub repos during rollback.

## Execution Order

1. Establish `mw-package-index` and freeze the canonical map.
2. Create GitHub repos for the four pack sources with no `.git`.
3. Extract Wave 1 leaf packages.
4. Extract Wave 2 shared platform packages.
5. Extract Wave 3 ORM core.
6. Extract Wave 4 AI/pack families and vertical addons.
7. Extract Wave 5 apps/tools.
8. Run duplicate auditor and fleet CI audit.
9. Delete deprecated duplicate source directories only after the verification gates pass.

## Risk Register

| Risk | Mitigation |
|---|---|
| Divergent duplicates hide API loss | Export fingerprint check and compatibility adapter before shim. |
| Generated assets have unclear licensing | Block publish until generation command and license manifest are checked in. |
| Pack repos lack Git history | Create repos first, import source, verify, then cut over. |
| Protected governance surfaces pulled into extraction | Explicit exclusion list in every extraction checklist; no edits without owner approval. |
| npm package names unavailable | Canonical repo still goes green; publish name mapped in `registry.json`; shim points to resolved name. |
| CI policy blocks third-party actions | Reuse inline CLI install pattern from existing green workflows. |
| Apps mistaken for libraries | Explicit app/library classification in registry before publish. |
