## Purpose
Defines Playwright-backed screenshot, inspection, image export, and video export behavior.
## Requirements
### Requirement: Playwright screenshot capture
The system SHALL use Playwright to capture current slide designs as image files for model and human review.

#### Scenario: Capturing a slide screenshot
- **WHEN** an agent requests a screenshot for a slide
- **THEN** the system MUST render the slide at deck dimensions and write an image artifact path

### Requirement: Selective inspection retrieval
The system SHALL support selective retrieval of slide inspection data to conserve model context.

#### Scenario: Requesting selected inspection categories
- **WHEN** an agent requests specific categories such as bounds, distances, alignment, styles, overflow, or DOM snippets
- **THEN** the system MUST return only those selected categories

### Requirement: Geometry and alignment inspection
The system SHALL inspect slide layout geometry, including bounding boxes, distances to edges, distances to selected peers, alignment groups, near-miss alignment warnings, and overflow.

#### Scenario: Inspecting element layout
- **WHEN** an agent requests geometry for selected elements
- **THEN** the system MUST return coordinates and dimensions in slide-space pixels

### Requirement: Deterministic PNG export
The system SHALL export each slide as a deterministic PNG image at deck dimensions.

#### Scenario: Exporting a deck to images
- **WHEN** an agent exports a deck
- **THEN** the system MUST create one PNG image per slide using stable file names and manifest metadata

### Requirement: Separate video export
The system SHALL export animated or video slide content as separate per-slide video files instead of embedding video into slide images.

#### Scenario: Exporting slide video
- **WHEN** an agent requests video export for a slide
- **THEN** the system MUST produce a separate video artifact using the same slide dimensions as image export or report a clear unsupported-state error

### Requirement: Explicit export lifecycle
The system SHALL use a consistent capture lifecycle for inspection and export.

#### Scenario: Capturing slide output
- **WHEN** the system captures a slide
- **THEN** it MUST navigate to the slide route, wait for document load, wait for fonts, wait for readiness, and then capture output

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

