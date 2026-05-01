# agent-slide-editing-loop Specification

## Purpose
TBD - created by archiving change product-readiness-and-distribution. Update Purpose after archive.
## Requirements
### Requirement: Agent workflow status
The system SHALL expose agent-readable workflow status for decks and slides, including file paths, runtime routes, readiness state, inspection artifacts, warnings, and export readiness.

#### Scenario: Agent checks slide status
- **WHEN** an agent requests status for a slide
- **THEN** the system MUST return deck identity, slide identity, editable file paths, runtime route, readiness signal state, latest screenshot path when available, and warnings relevant to the next action

### Requirement: Slide file discovery
The system SHALL let an agent discover the editable files and asset folder for a slide without hardcoding repository layout.

#### Scenario: Agent discovers slide files
- **WHEN** an agent requests files for a slide
- **THEN** the system MUST return the slide folder, HTML file, stylesheet file when present, script file when present, and asset directory path

### Requirement: Deck validation
The system SHALL validate a deck for agent production readiness before final export.

#### Scenario: Agent validates a deck
- **WHEN** an agent validates a deck
- **THEN** the system MUST report manifest validity, slide file presence, route availability, inspection warnings, and export readiness for each slide

### Requirement: Export verification
The system SHALL verify expected exported artifacts after image or video export.

#### Scenario: Agent verifies image export
- **WHEN** an agent verifies image export for a deck
- **THEN** the system MUST report whether each slide has an expected image artifact and include missing artifact details when verification fails

