## ADDED Requirements

### Requirement: Consistent export settings
Inspection, screenshot, and export operations SHALL honor deck export settings consistently where applicable.

#### Scenario: Capturing with deck export settings
- **WHEN** a deck defines export settings such as device scale factor or transparent background
- **THEN** screenshot, inspection screenshot artifacts, and image export MUST apply the relevant settings consistently

### Requirement: Artifact visibility for agents
Inspection and export operations SHALL return artifact paths and warnings needed by an agent to continue the revision loop.

#### Scenario: Agent inspects slide after revision
- **WHEN** an agent inspects a slide after editing source files
- **THEN** the result MUST include requested inspection categories, artifact paths, and any alignment or overflow warnings needed for revision
