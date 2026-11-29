# Fleet CI Gate

For every affected repo, `main` and `dev` show no failing or pending required check.

Required statuses: verify, commitlint. mw-xv additionally requires security.

Checks preserved: bun install --frozen-lockfile, bun run build, bun test, bunx publint, bunx attw --pack, npm pack --dry-run, actionlint, gitleaks, CodeQL where supported.

No check is disabled, skipped, or bypassed. No protected governance surface changed.
