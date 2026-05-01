## Purpose
Defines local file-backed deck storage and browser runtime behavior for slide rendering.
## Requirements
### Requirement: File-based deck manifest
The system SHALL store each deck in a local folder containing a manifest file with deck dimensions, slide order, slide routes, export settings, and per-slide metadata.

#### Scenario: Creating a deck
- **WHEN** an agent creates a new deck
- **THEN** the system MUST create a deck folder with a manifest describing default `1920x1080` dimensions and an ordered slide list

### Requirement: Managed freeform slide folders
The system SHALL store each slide in a managed folder while allowing the slide content to use freeform web technology.

#### Scenario: Creating a slide
- **WHEN** an agent creates a new slide
- **THEN** the system MUST create slide files in the deck folder and register the slide in the deck manifest

### Requirement: Fixed slide viewport
The system SHALL render each slide inside a fixed viewport with default dimensions of `1920x1080`.

#### Scenario: Rendering a slide
- **WHEN** a slide route is opened for capture or review
- **THEN** the system MUST render the slide with the deck dimensions exposed to the slide runtime

### Requirement: Slide readiness contract
The system SHALL provide a readiness contract so export and inspection wait for stable slide rendering.

#### Scenario: Capturing a ready slide
- **WHEN** a slide exposes the configured readiness signal
- **THEN** the system MUST wait for that signal before capturing screenshots or inspection data

#### Scenario: Capturing a slide without custom readiness
- **WHEN** a slide does not expose a custom readiness signal
- **THEN** the system MUST at least wait for document load and font readiness before capture

### Requirement: HTML as source of truth
The system SHALL treat rendered HTML/web content as the source of truth for v1 slide output.

#### Scenario: Slide uses arbitrary web technology
- **WHEN** a slide includes HTML, CSS, JavaScript, SVG, canvas, video, or WebGL content
- **THEN** the system MUST allow it as long as the slide can render in the browser runtime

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

