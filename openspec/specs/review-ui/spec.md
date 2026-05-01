## Purpose
Defines the human review UI for inspecting browser-rendered decks.
## Requirements
### Requirement: DESIGN.md adherence
The review UI SHALL follow `DESIGN.md` for visual language, typography, color, spacing, radii, and interaction style.

#### Scenario: Implementing review UI
- **WHEN** review UI screens or components are implemented
- **THEN** the system MUST use the restrained Cohere-inspired design guidance from `DESIGN.md`

### Requirement: Gallery view
The review UI SHALL provide a gallery view showing the deck slides as thumbnails.

#### Scenario: Reviewing a deck gallery
- **WHEN** a user opens a deck in gallery view
- **THEN** the system MUST show slide thumbnails in deck order

### Requirement: Scroll view
The review UI SHALL provide a scroll view for reviewing multiple slides sequentially.

#### Scenario: Reviewing slides in scroll view
- **WHEN** a user switches to scroll view
- **THEN** the system MUST show slides in order in a vertically scrollable layout

### Requirement: Focused slide view
The review UI SHALL provide a focused single-slide view for inspecting one slide at a time.

#### Scenario: Opening one slide
- **WHEN** a user selects a slide
- **THEN** the system MUST show that slide in a focused view with slide metadata and export/inspection affordances

### Requirement: Alignment overlays
The review UI SHALL display rulers, guides, bounding boxes, and alignment overlays based on extracted slide geometry.

#### Scenario: Viewing alignment data
- **WHEN** inspection data is available for a slide
- **THEN** the system MUST render rulers, guides, bounding boxes, and alignment indicators that line up with the rendered slide content being displayed

#### Scenario: Toggling alignment overlays
- **WHEN** a user opens gallery, scroll, or focused review views
- **THEN** rulers, guides, and bounding boxes MUST be hidden by default and available through an explicit overlay control

### Requirement: Locked slide preview scaling
The review UI SHALL render slide previews from a locked slide coordinate space and scale the complete slide as one unit instead of allowing slide content to reflow responsively inside thumbnails or crop unexpectedly.

#### Scenario: Showing slide thumbnails
- **WHEN** a slide is shown in gallery, scroll, or focused review views
- **THEN** the system MUST fit the complete slide inside the preview frame while preserving the slide's internal layout, typography, spacing, and element relationships relative to the configured slide dimensions

#### Scenario: Narrow focused viewport
- **WHEN** the focused review viewport becomes narrower than the full slide plus inspector layout
- **THEN** the slide preview MUST shrink within the available viewport instead of forcing horizontal overflow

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

