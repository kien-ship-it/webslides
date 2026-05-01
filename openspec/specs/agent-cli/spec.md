## Purpose
Defines the CLI-first control surface used by AI agents to operate WebSlides decks.
## Requirements
### Requirement: CLI-first agent control surface
The system SHALL expose a local CLI that allows AI agents to create, inspect, revise, navigate, and export decks without using the human review UI.

#### Scenario: Agent lists available commands
- **WHEN** an agent runs the CLI help command
- **THEN** the system MUST describe deck, slide, inspection, image export, and video export commands

### Requirement: Machine-readable output
The CLI SHALL support machine-readable JSON output for commands used by agents.

#### Scenario: Agent requests JSON output
- **WHEN** an agent runs a CLI command with JSON output enabled
- **THEN** the system MUST return structured JSON suitable for model/tool consumption

### Requirement: Service boundary for future MCP
The CLI SHALL call reusable application services rather than embedding core behavior only inside command handlers.

#### Scenario: Adding MCP later
- **WHEN** a future MCP wrapper is added
- **THEN** the system MUST be able to reuse the same deck, slide, inspection, and export services used by the CLI

### Requirement: Token-conscious inspection commands
The CLI SHALL let agents request only selected inspection information.

#### Scenario: Agent requests screenshot only
- **WHEN** an agent requests only a screenshot for a slide
- **THEN** the system MUST return the screenshot artifact path without dumping geometry, DOM, or style data

#### Scenario: Agent requests detailed geometry
- **WHEN** an agent requests bounds, distances, alignment, or style information
- **THEN** the system MUST return only the selected data categories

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

