## 1. OpenSpec Baseline And Contracts

- [x] 1.1 Sync/archive the completed foundation change and verify main specs exist.
- [x] 1.2 Create readiness proposal, design, scoped specs, and autonomous implementation checkpoints.
- [x] 1.3 Add shared CLI contract helpers for versioned success/error envelopes and stable error codes.

## 2. Agent Editing Loop

- [x] 2.1 Add service helpers for slide file discovery, slide status, deck validation, and export verification.
- [x] 2.2 Add CLI commands for `slide:files`, `slide:status`, `deck:validate`, and `export:verify`.
- [x] 2.3 Route existing JSON CLI output and errors through the shared contract helpers.

## 3. Live Review UI

- [x] 3.1 Add runtime endpoints for review deck data, screenshot refresh, inspection refresh, image export, and video export.
- [x] 3.2 Serve the built review UI from the local runtime and preserve slide routes.
- [x] 3.3 Replace static review UI data with runtime-backed loading, stale, and error states.

## 4. Distribution Packaging

- [x] 4.1 Add a compiled JavaScript CLI build and update the npm `bin` entry.
- [x] 4.2 Define package files and browser setup/check guidance for Playwright Chromium.
- [x] 4.3 Add an install-from-tarball smoke check for the packaged CLI.

## 5. Tests And Documentation

- [x] 5.1 Add unit tests for contract helpers, workflow helpers, and runtime review data behavior.
- [x] 5.2 Add CLI integration tests for the agent workflow and JSON error behavior.
- [x] 5.3 Add browser/package smoke checks for screenshot/export/review and tarball install.
- [x] 5.4 Update docs with quickstart, autonomous agent runbook, review UI usage, troubleshooting, and release checklist.

## 6. Verification

- [x] 6.1 Run typecheck, unit/integration tests, build, package smoke, and relevant browser smoke checks.
- [x] 6.2 Verify implementation against all readiness specs and mark completed tasks.
