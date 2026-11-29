# Proof Envelope Evidence

This folder is append-only for task proof envelopes.

- Proof filenames: `<task-code>.proof.json`
- Proofs are sealed only by `plan-taskos complete <task-code> --commit`.
- Never hand-author, copy, or patch a proof envelope.
- Envelope integrity is verified by the CLI: parent proof hashes, command stdout/stderr hashes, redacted excerpts, and envelope SHA-256.
- Task evidence notes in `W1.md`–`W5.md` are human-readable gate records. They are not proof envelopes and do not replace a CLI-sealed proof.
