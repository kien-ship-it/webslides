## Context

The foundation change established TypeScript services, a Node CLI, a Vite/React review shell, file-based decks, and Playwright capture/export. The remaining gap is product readiness: agents need a transparent loop they can run end to end, humans need the review UI to reflect real local decks, and distribution needs a real JavaScript bin instead of a TypeScript source entrypoint.

The primary user is an AI agent operating in a local workspace. The secondary user is a human reviewer opening a local UI to inspect the same deck files and artifacts the agent is producing.

## Goals / Non-Goals

**Goals:**

- Preserve CLI-first operation for agents.
- Make the create/edit/inspect/revise/export loop explicit and testable.
- Serve a local review UI backed by real deck/runtime data.
- Return stable versioned JSON envelopes for all CLI commands when `--json` is used.
- Package the CLI as a compiled JavaScript npm bin and verify tarball installation.
- Add tests and docs that prove an agent can produce and export a deck from a clean environment.

**Non-Goals:**

- Public npm publishing automation.
- Standalone native binary generation.
- Hosted review service or cloud persistence.
- MCP wrapper implementation.
- Editable PPTX or Google Slides export.

## Decisions

### Use versioned CLI envelopes

All JSON CLI output uses `{ "schemaVersion": 1, "ok": true, "data": ... }` for success and `{ "schemaVersion": 1, "ok": false, "error": ... }` for failure. This is more stable for agents and future MCP wrappers than command-specific top-level payloads.

### Add workflow/status commands instead of hiding behavior in docs

Add commands such as `slide:files`, `slide:status`, `deck:validate`, and `export:verify` so agents can discover paths, readiness, runtime routes, warnings, and expected artifacts without hardcoding project layout details.

### Serve review data from the local runtime

The review UI should be available from the same local runtime that serves deck slides. It should call JSON endpoints for deck metadata, slides, screenshots, inspection, and export actions. This keeps the UI file-backed and avoids a second source of truth.

### Compile the CLI for npm distribution

Use a build step that emits JavaScript into `dist/` and point `package.json#bin.webslides` to the compiled CLI. The package should include only the runtime files needed for local operation, docs, and templates.

### Keep Playwright setup explicit

Browser installation remains an explicit documented setup/check step. Commands that need a browser should return actionable errors when Chromium is missing rather than silently attempting hidden setup.

### Keep MCP as a later wrapper

MCP will wrap stable services after this change. Stabilizing service and CLI contracts first avoids freezing accidental prototype behavior into tools.

## Risks / Trade-offs

- Local HTML can execute arbitrary slide code -> keep operation local, document trust boundaries, and avoid introducing remote hosting in this change.
- Browser capture can fail due to missing Chromium -> add setup checks, clear errors, and browser smoke tests.
- JSON envelopes are a breaking change for existing experimental callers -> acceptable because the project is not production/distributed yet.
- Review UI endpoints may overlap with CLI service behavior -> route both through reusable services to preserve MCP compatibility.
- Packaging can miss non-code assets -> add `npm pack` and install-from-tarball tests.

## Migration Plan

1. Baseline current specs by syncing/archive of the completed foundation.
2. Add this change's specs and task checklist.
3. Implement contract helpers and workflow/status services.
4. Wire CLI commands to the contracts.
5. Serve runtime-backed review UI data.
6. Add packaging build/bin support.
7. Add tests and docs.

Rollback is file-based: revert the active OpenSpec change and implementation files. Existing deck folders remain compatible because this change does not require a manifest schema migration.

## Confirmed Decisions

- Distribution target: npm package with compiled JavaScript CLI and tarball install verification.
- Review UI delivery: local-first UI served by the runtime/project for file-backed decks.
- Browser setup: explicit Playwright Chromium setup/check command and actionable errors.
- Contract shape: versioned success/error JSON envelopes.
- MCP: deferred until after this readiness change.
