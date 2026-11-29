# Standalone Package Extraction & Duplicate Elimination — Master Checklist

- **Plan ID:** `standalone-extraction`
- **ADR:** `.plan/standalone-extraction/ADR-001-standalone-extraction.md`
- **Total Micro-Tasks:** `56` — atomic, disjoint, zero overlap
- **Target Branch:** `dev`
- **Merkle Root:** `0000000000000000...`

---

## 1. Disjoint File Ownership & Dependency DAG (Zero Overlap Guarantee)

| Wave | Playbook | Tasks | Exclusive File Ownership | Depends On |
|---|---|---|---|---|
| **W1** | `.plan/standalone-extraction/waves/W1.json` + `.plan/standalone-extraction/specs/W1.md` | `W1T01`, `W1T02`, `W1T03`, `W1T04`, `W1T05`, `W1T06`, `W1T07`, `W1T08`, `W1T09`, `W1T10`, `W1T11`, `W1T12`, `W1T13`, `W1T14` | `.plan/standalone-extraction/evidence/W1.md`, `.plan/standalone-extraction/packages/mw-assets/LICENSE`, `.plan/standalone-extraction/packages/mw-assets/README.md`, `.plan/standalone-extraction/packages/mw-assets/package.json`, `.plan/standalone-extraction/packages/mw-contracts/LICENSE`, `.plan/standalone-extraction/packages/mw-contracts/README.md`, `.plan/standalone-extraction/packages/mw-contracts/package.json`, `.plan/standalone-extraction/packages/mw-design-tokens/LICENSE`, `.plan/standalone-extraction/packages/mw-design-tokens/README.md`, `.plan/standalone-extraction/packages/mw-design-tokens/package.json`, `.plan/standalone-extraction/packages/mw-epistemic-sdk/LICENSE`, `.plan/standalone-extraction/packages/mw-epistemic-sdk/README.md`, `.plan/standalone-extraction/packages/mw-epistemic-sdk/package.json`, `.plan/standalone-extraction/packages/mw-eslint-config/LICENSE`, `.plan/standalone-extraction/packages/mw-eslint-config/README.md`, `.plan/standalone-extraction/packages/mw-eslint-config/package.json`, `.plan/standalone-extraction/packages/mw-logger/LICENSE`, `.plan/standalone-extraction/packages/mw-logger/README.md`, `.plan/standalone-extraction/packages/mw-logger/package.json`, `.plan/standalone-extraction/packages/mw-rid-sdk/LICENSE`, `.plan/standalone-extraction/packages/mw-rid-sdk/README.md`, `.plan/standalone-extraction/packages/mw-rid-sdk/package.json`, `.plan/standalone-extraction/packages/mw-tsconfig/LICENSE`, `.plan/standalone-extraction/packages/mw-tsconfig/README.md`, `.plan/standalone-extraction/packages/mw-tsconfig/package.json`, `.plan/standalone-extraction/registry.json`, `.plan/standalone-extraction/scripts/audit-duplicates.mjs`, `.plan/standalone-extraction/scripts/check-api-surface.mjs`, `.plan/standalone-extraction/templates/package-ci.yml`, `.plan/standalone-extraction/templates/registry-ci.yml` | None |
| **W2** | `.plan/standalone-extraction/waves/W2.json` + `.plan/standalone-extraction/specs/W2.md` | `W2T01`, `W2T02`, `W2T03`, `W2T04`, `W2T05`, `W2T06`, `W2T07`, `W2T08`, `W2T09` | `.plan/standalone-extraction/consumers/W2.md`, `.plan/standalone-extraction/diffs/W2.md`, `.plan/standalone-extraction/evidence/W2.md`, `.plan/standalone-extraction/packages/mw-client/LICENSE`, `.plan/standalone-extraction/packages/mw-client/README.md`, `.plan/standalone-extraction/packages/mw-client/package.json`, `.plan/standalone-extraction/packages/mw-knowledge/LICENSE`, `.plan/standalone-extraction/packages/mw-knowledge/README.md`, `.plan/standalone-extraction/packages/mw-knowledge/package.json`, `.plan/standalone-extraction/packages/mw-local-ai/LICENSE`, `.plan/standalone-extraction/packages/mw-local-ai/README.md`, `.plan/standalone-extraction/packages/mw-local-ai/package.json`, `.plan/standalone-extraction/packages/mw-types/LICENSE`, `.plan/standalone-extraction/packages/mw-types/README.md`, `.plan/standalone-extraction/packages/mw-types/package.json`, `.plan/standalone-extraction/packages/mw-ui/LICENSE`, `.plan/standalone-extraction/packages/mw-ui/README.md`, `.plan/standalone-extraction/packages/mw-ui/package.json`, `.plan/standalone-extraction/shims/W2.md` | `W1` |
| **W3** | `.plan/standalone-extraction/waves/W3.json` + `.plan/standalone-extraction/specs/W3.md` | `W3T01`, `W3T02`, `W3T03`, `W3T04`, `W3T05`, `W3T06`, `W3T07`, `W3T08`, `W3T09`, `W3T10` | `.plan/standalone-extraction/consumers/W3.md`, `.plan/standalone-extraction/diffs/W3.md`, `.plan/standalone-extraction/evidence/W3.md`, `.plan/standalone-extraction/packages/mw-auth/LICENSE`, `.plan/standalone-extraction/packages/mw-auth/README.md`, `.plan/standalone-extraction/packages/mw-auth/package.json`, `.plan/standalone-extraction/packages/mw-jobs/LICENSE`, `.plan/standalone-extraction/packages/mw-jobs/README.md`, `.plan/standalone-extraction/packages/mw-jobs/package.json`, `.plan/standalone-extraction/packages/mw-orm-base/LICENSE`, `.plan/standalone-extraction/packages/mw-orm-base/README.md`, `.plan/standalone-extraction/packages/mw-orm-base/package.json`, `.plan/standalone-extraction/packages/mw-orm-integration/LICENSE`, `.plan/standalone-extraction/packages/mw-orm-integration/README.md`, `.plan/standalone-extraction/packages/mw-orm-integration/package.json`, `.plan/standalone-extraction/packages/mw-orm-observability/LICENSE`, `.plan/standalone-extraction/packages/mw-orm-observability/README.md`, `.plan/standalone-extraction/packages/mw-orm-observability/package.json`, `.plan/standalone-extraction/packages/mw-orm/LICENSE`, `.plan/standalone-extraction/packages/mw-orm/README.md`, `.plan/standalone-extraction/packages/mw-orm/package.json`, `.plan/standalone-extraction/shims/W3.md` | `W2` |
| **W4** | `.plan/standalone-extraction/waves/W4.json` + `.plan/standalone-extraction/specs/W4.md` | `W4T01`, `W4T02`, `W4T03`, `W4T04`, `W4T05`, `W4T06`, `W4T07`, `W4T08`, `W4T09`, `W4T10`, `W4T11`, `W4T12`, `W4T13` | `.plan/standalone-extraction/consumers/W4.md`, `.plan/standalone-extraction/evidence/W4.md`, `.plan/standalone-extraction/pack-repos/mw-pack-ai.md`, `.plan/standalone-extraction/pack-repos/mw-pack-cloud.md`, `.plan/standalone-extraction/pack-repos/mw-pack-revenue.md`, `.plan/standalone-extraction/pack-repos/mw-pack-verticals.md`, `.plan/standalone-extraction/pack-repos/vertical-addons.md`, `.plan/standalone-extraction/packages/mw-orm-a2a/LICENSE`, `.plan/standalone-extraction/packages/mw-orm-a2a/README.md`, `.plan/standalone-extraction/packages/mw-orm-a2a/package.json`, `.plan/standalone-extraction/packages/mw-orm-ai/LICENSE`, `.plan/standalone-extraction/packages/mw-orm-ai/README.md`, `.plan/standalone-extraction/packages/mw-orm-ai/package.json`, `.plan/standalone-extraction/packages/mw-orm-cloud/LICENSE`, `.plan/standalone-extraction/packages/mw-orm-cloud/README.md`, `.plan/standalone-extraction/packages/mw-orm-cloud/package.json`, `.plan/standalone-extraction/packages/mw-orm-isp/LICENSE`, `.plan/standalone-extraction/packages/mw-orm-isp/README.md`, `.plan/standalone-extraction/packages/mw-orm-isp/package.json`, `.plan/standalone-extraction/packages/mw-orm-sales/LICENSE`, `.plan/standalone-extraction/packages/mw-orm-sales/README.md`, `.plan/standalone-extraction/packages/mw-orm-sales/package.json`, `.plan/standalone-extraction/packages/mw-paas-template-pack/LICENSE`, `.plan/standalone-extraction/packages/mw-paas-template-pack/README.md`, `.plan/standalone-extraction/packages/mw-paas-template-pack/package.json` | `W3` |
| **W5** | `.plan/standalone-extraction/waves/W5.json` + `.plan/standalone-extraction/specs/W5.md` | `W5T01`, `W5T02`, `W5T03`, `W5T04`, `W5T05`, `W5T06`, `W5T07`, `W5T08`, `W5T09`, `W5T10` | `.plan/standalone-extraction/apps/mw-corpus-server/LICENSE`, `.plan/standalone-extraction/apps/mw-corpus-server/README.md`, `.plan/standalone-extraction/apps/mw-corpus-server/package.json`, `.plan/standalone-extraction/apps/mw-mcp-moonwitness/LICENSE`, `.plan/standalone-extraction/apps/mw-mcp-moonwitness/README.md`, `.plan/standalone-extraction/apps/mw-mcp-moonwitness/package.json`, `.plan/standalone-extraction/apps/mw-rid-server/LICENSE`, `.plan/standalone-extraction/apps/mw-rid-server/README.md`, `.plan/standalone-extraction/apps/mw-rid-server/package.json`, `.plan/standalone-extraction/apps/mw-ui-catalog/LICENSE`, `.plan/standalone-extraction/apps/mw-ui-catalog/README.md`, `.plan/standalone-extraction/apps/mw-ui-catalog/package.json`, `.plan/standalone-extraction/apps/mw-vscode-extension/LICENSE`, `.plan/standalone-extraction/apps/mw-vscode-extension/README.md`, `.plan/standalone-extraction/apps/mw-vscode-extension/package.json`, `.plan/standalone-extraction/consumers/W5.md`, `.plan/standalone-extraction/evidence/completion.md`, `.plan/standalone-extraction/evidence/fleet-ci-gate.md`, `.plan/standalone-extraction/evidence/fleet-duplicate-audit.md`, `.plan/standalone-extraction/shims/W5.md` | `W4` |

## 2. Global Micro-Task Checklist

### Wave 1 — Registry, Auditors, and Leaf Packages (`.plan/standalone-extraction/waves/W1.json`)

- [ ] **W1T01** — Freeze canonical package registry
- [ ] **W1T02** — Implement duplicate and manifest auditor
- [ ] **W1T03** — Implement API surface comparer
- [ ] **W1T04** — Add registry CI template
- [ ] **W1T05** — Add package CI template
- [ ] **W1T06** — Extract mw-contracts leaf package
- [ ] **W1T07** — Extract mw-epistemic-sdk leaf package
- [ ] **W1T08** — Extract mw-design-tokens leaf package
- [ ] **W1T09** — Extract mw-assets with license gate
- [ ] **W1T10** — Extract mw-logger leaf package
- [ ] **W1T11** — Extract mw-rid-sdk leaf package
- [ ] **W1T12** — Merge ESLint configs into canonical package
- [ ] **W1T13** — Extract shared tsconfig package
- [ ] **W1T14** — Seal Wave 1 gate evidence

### Wave 2 — Shared Platform Packages (`.plan/standalone-extraction/waves/W2.json`)

- [ ] **W2T01** — Extract mw-types canonical package
- [ ] **W2T02** — Extract mw-client canonical package
- [ ] **W2T03** — Extract mw-knowledge canonical package
- [ ] **W2T04** — Extract mw-local-ai canonical package
- [ ] **W2T05** — Extract mw-ui canonical package
- [ ] **W2T06** — Pin Wave 2 consumers to published versions
- [ ] **W2T07** — Record Wave 2 divergence diffs
- [ ] **W2T08** — Install Wave 2 deprecation shims
- [ ] **W2T09** — Seal Wave 2 gate evidence

### Wave 3 — ORM Core and Observability (`.plan/standalone-extraction/waves/W3.json`)

- [ ] **W3T01** — Extract mw-orm canonical package
- [ ] **W3T02** — Extract mw-orm-base canonical package
- [ ] **W3T03** — Extract mw-jobs canonical package
- [ ] **W3T04** — Extract mw-auth canonical package
- [ ] **W3T05** — Extract mw-orm-integration canonical package
- [ ] **W3T06** — Extract mw-orm-observability canonical package
- [ ] **W3T07** — Pin Wave 3 consumers to published versions
- [ ] **W3T08** — Record Wave 3 divergence diffs
- [ ] **W3T09** — Install Wave 3 deprecation shims
- [ ] **W3T10** — Seal Wave 3 gate evidence

### Wave 4 — AI, Pack Families, and Vertical Addons (`.plan/standalone-extraction/waves/W4.json`)

- [ ] **W4T01** — Extract mw-orm-ai canonical package
- [ ] **W4T02** — Extract mw-orm-a2a canonical package
- [ ] **W4T03** — Bootstrap mw-pack-ai GitHub repo
- [ ] **W4T04** — Bootstrap mw-pack-cloud GitHub repo
- [ ] **W4T05** — Bootstrap mw-pack-revenue GitHub repo
- [ ] **W4T06** — Bootstrap mw-pack-verticals GitHub repo
- [ ] **W4T07** — Extract mw-orm-cloud canonical package
- [ ] **W4T08** — Extract mw-orm-isp canonical package
- [ ] **W4T09** — Extract mw-paas-template-pack package
- [ ] **W4T10** — Extract mw-orm-sales canonical package
- [ ] **W4T11** — Bootstrap 20 vertical addon repos
- [ ] **W4T12** — Pin pack consumers to published versions
- [ ] **W4T13** — Seal Wave 4 gate evidence

### Wave 5 — Apps, Tools, and Fleet Cutover (`.plan/standalone-extraction/waves/W5.json`)

- [ ] **W5T01** — Extract mw-corpus-server standalone app
- [ ] **W5T02** — Extract mw-ui-catalog standalone app
- [ ] **W5T03** — Extract mw-rid-server standalone app
- [ ] **W5T04** — Extract mw-mcp-moonwitness standalone app
- [ ] **W5T05** — Extract mw-vscode-extension standalone app
- [ ] **W5T06** — Pin app consumers to published versions
- [ ] **W5T07** — Install Wave 5 deprecation shims
- [ ] **W5T08** — Run fleet duplicate audit
- [ ] **W5T09** — Run fleet CI gate
- [ ] **W5T10** — Seal completion evidence

---

## 3. Execution Progress Ledger

| Wave | Task Range | Completed Tasks | Last Commit SHA | Latest Verification Evidence |
|---|---|---|---|---|
| W1 | `W1T01`–`W1T14` | `0 / 14` | — | — |
| W2 | `W2T01`–`W2T09` | `0 / 9` | — | — |
| W3 | `W3T01`–`W3T10` | `0 / 10` | — | — |
| W4 | `W4T01`–`W4T13` | `0 / 13` | — | — |
| W5 | `W5T01`–`W5T10` | `0 / 10` | — | — |

## 4. Execution Gates

1. Never edit outside one task's `owner_files`.
2. Run the single verify command; fix at root cause until exit 0.
3. Seal proof with `plan-taskos complete <code> --commit`; never hand-author proofs.
4. Preserve required statuses `verify`, `commitlint`, and `security` on `mw-xv`.
5. Keep `dev` converging to `main`; never modify protected governance surfaces.

## 5. Rollback

- Pin the last green npm version in every consumer.
- Retain shims for two green releases after migration.
- Republish the prior version on canonical failure; never delete a GitHub repo.
