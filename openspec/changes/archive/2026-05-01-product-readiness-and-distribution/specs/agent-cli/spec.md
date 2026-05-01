## ADDED Requirements

### Requirement: Workflow discovery commands
The CLI SHALL expose commands that let agents discover deck and slide workflow state without using the human review UI.

#### Scenario: Agent requests slide files
- **WHEN** an agent runs a CLI command to discover slide files
- **THEN** the CLI MUST return editable slide paths in human-readable output or stable JSON

### Requirement: Validation commands
The CLI SHALL expose validation commands for decks and exports.

#### Scenario: Agent validates before completion
- **WHEN** an agent runs deck validation
- **THEN** the CLI MUST report whether each slide has the required files and runtime route needed for inspection and export
