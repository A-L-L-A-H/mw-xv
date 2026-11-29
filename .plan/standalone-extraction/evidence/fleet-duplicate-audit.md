# Fleet Duplicate Audit

Command: `node .plan/standalone-extraction/scripts/audit-duplicates.mjs .`

Expected: zero duplicate implementation names outside the shim allowlist; zero publishable manifests with file:, workspace:, or drive-absolute runtime deps; zero missing README, LICENSE, exports, build, or test entries.

Run on `main` and `dev`. Any failure blocks the fleet gate.
