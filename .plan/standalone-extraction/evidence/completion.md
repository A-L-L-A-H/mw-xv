# Extraction Completion Evidence

- One canonical source per package name; duplicate implementation directories are shims.
- Publishable manifests contain no file:, workspace:, or drive-absolute runtime deps.
- Every published package has README, LICENSE, exports, build, test, and dry-run publish verification.
- `main` and `dev` CI is green in every affected repo.
- Protected governance surfaces are unchanged.
- Rollback pins the last green npm version and retains shims for two green releases; GitHub repos are never deleted.
