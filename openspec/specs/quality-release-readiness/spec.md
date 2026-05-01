# quality-release-readiness Specification

## Purpose
TBD - created by archiving change product-readiness-and-distribution. Update Purpose after archive.
## Requirements
### Requirement: End-to-end agent workflow test
The project SHALL include an automated end-to-end check for the agent create/edit/inspect/revise/export workflow.

#### Scenario: Agent workflow test runs
- **WHEN** the readiness test suite runs
- **THEN** it MUST prove that an agent can create a deck, create a slide, discover files, inspect or status-check the slide, export artifacts, and verify the results

### Requirement: Runtime and review smoke tests
The project SHALL include automated checks that runtime endpoints and review UI data are backed by real deck files.

#### Scenario: Review data smoke test
- **WHEN** runtime review data is requested for a deck
- **THEN** the response MUST reflect the deck manifest and slide list from disk

### Requirement: Release documentation
The project SHALL document install, setup, agent workflow, review UI usage, export, troubleshooting, and known limitations.

#### Scenario: User follows quickstart
- **WHEN** a user follows the documented quickstart
- **THEN** they MUST be able to create and export a minimal local deck

### Requirement: Verification checklist
The project SHALL define a repeatable release verification checklist.

#### Scenario: Readiness verification
- **WHEN** the change is completed
- **THEN** typecheck, unit tests, integration tests, browser smoke checks, build, package smoke, and OpenSpec verification MUST be run or explicitly documented if unavailable

