## ADDED Requirements

### Requirement: Runtime-backed review data
The review UI SHALL load deck and slide data from the local runtime instead of relying on static sample data.

#### Scenario: Opening real deck review
- **WHEN** a user opens the local review UI for a deck
- **THEN** the UI MUST show deck title, slide order, dimensions, and slide metadata from the file-backed deck manifest

### Requirement: Review actions for agent artifacts
The review UI SHALL expose human-facing actions for refreshing screenshots, refreshing inspection data, and triggering export operations for the active deck.

#### Scenario: Human refreshes inspection
- **WHEN** a user refreshes inspection for a slide
- **THEN** the UI MUST request current runtime inspection data and update overlays from the returned result

### Requirement: Transparent review states
The review UI SHALL display clear loading, stale, and error states for runtime-backed deck data and artifact actions.

#### Scenario: Runtime action fails
- **WHEN** a screenshot, inspection, or export request fails
- **THEN** the UI MUST show an actionable error message without replacing real deck data with static fallback content
