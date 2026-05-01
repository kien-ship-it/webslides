# cli-contracts-and-errors Specification

## Purpose
TBD - created by archiving change product-readiness-and-distribution. Update Purpose after archive.
## Requirements
### Requirement: Versioned JSON success envelope
The CLI SHALL wrap machine-readable command success output in a stable versioned envelope.

#### Scenario: Command succeeds with JSON output
- **WHEN** an agent runs a successful command with `--json`
- **THEN** the CLI MUST print JSON containing `schemaVersion`, `ok: true`, and `data`

### Requirement: Versioned JSON error envelope
The CLI SHALL wrap machine-readable command failures in a stable versioned error envelope.

#### Scenario: Command fails with JSON output
- **WHEN** an agent runs a failing command with `--json`
- **THEN** the CLI MUST print JSON containing `schemaVersion`, `ok: false`, and an `error` object with `code`, `message`, and optional `details`

### Requirement: Actionable CLI errors
The CLI SHALL provide actionable error messages for common runtime failures.

#### Scenario: Missing deck
- **WHEN** an agent references a deck that does not exist
- **THEN** the CLI MUST report a stable missing-deck error code and include the deck id

#### Scenario: Missing browser dependency
- **WHEN** a browser-dependent command cannot run because Playwright Chromium is unavailable
- **THEN** the CLI MUST report a stable browser-setup error code and include a setup command or documentation hint

### Requirement: Stable exit semantics
The CLI SHALL use process exit status to distinguish success from failure.

#### Scenario: Command failure
- **WHEN** a CLI command fails validation, runtime execution, or packaging checks
- **THEN** the process MUST exit with a non-zero status

