## Why

WebSlides has a working OpenSpec-governed foundation, but it is still a prototype-oriented local project rather than a product an AI agent or human can install, run, review, and distribute with confidence. The next change makes the intended create/edit/inspect/revise/export workflow explicit, observable, testable, and shippable.

## What Changes

- Make the CLI-first agent workflow a first-class product loop: create or open a deck, discover slide files, edit slide source, inspect rendered output, revise, validate, review, and export.
- Replace the review UI's static sample data dependency with runtime-backed data for real file-based decks.
- Introduce stable versioned JSON success/error envelopes and actionable CLI errors for agent consumers.
- Package the CLI as a compiled JavaScript npm bin with tarball install verification.
- Add robust unit, integration, browser, packaging, and documentation checkpoints for autonomous implementation.
- Keep MCP out of scope until the CLI and service contracts are stable.

## Capabilities

### New Capabilities

- `agent-slide-editing-loop`: Workflow and status primitives that let an AI agent produce, inspect, revise, validate, and export a deck from local files.
- `cli-contracts-and-errors`: Stable JSON output, error envelopes, exit semantics, and agent-readable failure details.
- `distribution-packaging`: npm package distribution with a compiled CLI bin, package file boundaries, browser setup guidance, and install smoke checks.
- `quality-release-readiness`: End-to-end verification, clean-environment checks, and release/install documentation.

### Modified Capabilities

- `review-ui`: The review UI must load real deck/runtime data and expose review actions for the same file-backed deck the agent edits.
- `agent-cli`: The CLI must expose explicit workflow/status commands and stable agent-readable contracts.
- `deck-runtime`: The runtime must provide local review data endpoints and safe access to deck/slide metadata.
- `slide-inspection-export`: Inspection and export must participate in the verified agent loop with consistent settings and artifact visibility.

## Impact

- Affected code: `src/cli`, `src/services`, `src/app`, `tests`, `package.json`, package/build configuration, `README.md`, and OpenSpec specs/tasks.
- UI work must continue to follow `DESIGN.md`.
- Packaging targets a compiled JavaScript npm CLI and tarball verification, not a standalone native binary.
- Runtime/review delivery remains local-first and file-backed.
- Future MCP can wrap the same services once this change stabilizes the contracts.
