## Purpose
Defines the OpenSpec-first governance rules for project changes.

## Requirements

### Requirement: OpenSpec-first development
The project SHALL require every feature, phase, and behavior change to be represented by an OpenSpec change, new spec, or explicit update to an existing spec before implementation begins.

#### Scenario: Implementing a new feature
- **WHEN** an agent is asked to implement a new feature
- **THEN** the agent MUST create or update OpenSpec artifacts before editing application code

#### Scenario: Continuing to another phase
- **WHEN** an implementation phase is complete and another phase is about to begin
- **THEN** the agent MUST update affected specs before starting the next phase

### Requirement: Spec verification before completion
The project SHALL verify implementation work against the relevant OpenSpec artifacts before a change is considered complete.

#### Scenario: Completing a change
- **WHEN** all implementation tasks for a change are done
- **THEN** the agent MUST confirm that implemented behavior matches the proposal, design, specs, and tasks

### Requirement: Design guide enforcement
The project SHALL require all application UI design work to follow `DESIGN.md`.

#### Scenario: Designing application UI
- **WHEN** a change includes human-facing application UI
- **THEN** the OpenSpec artifacts MUST reference the relevant `DESIGN.md` rules before implementation begins
