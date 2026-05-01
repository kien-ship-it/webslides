## ADDED Requirements

### Requirement: Review data endpoint
The runtime SHALL expose local JSON data for review UI deck loading.

#### Scenario: Review UI requests deck data
- **WHEN** the review UI requests runtime deck data
- **THEN** the runtime MUST return the deck manifest, slide list, slide dimensions, and slide routes from disk

### Requirement: Runtime action endpoints
The runtime SHALL expose local endpoints for review UI screenshot, inspection, image export, and video export actions.

#### Scenario: Review UI requests screenshot refresh
- **WHEN** the review UI requests a screenshot refresh for a slide
- **THEN** the runtime MUST run the same screenshot service used by the CLI and return the resulting artifact path
