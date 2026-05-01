## 1. OpenSpec Governance

- [x] 1.1 Update project context so future agents know the OpenSpec-only development rule, stack defaults, and `DESIGN.md` UI requirement.
- [x] 1.2 Add project documentation that explains the OpenSpec-first workflow for future feature work.

## 2. Project Foundation

- [x] 2.1 Create the TypeScript, Vite/React, Node CLI, and Playwright project structure.
- [x] 2.2 Add package scripts for development, build, typecheck, CLI execution, tests, and Playwright browser setup.
- [x] 2.3 Define shared TypeScript types for decks, slides, dimensions, inspection options, inspection results, and export results.

## 3. Deck Runtime

- [x] 3.1 Implement file-based deck services for creating decks, reading manifests, writing manifests, creating slides, and resolving slide paths.
- [x] 3.2 Implement managed slide template generation with freeform HTML, CSS, JavaScript, and readiness signaling.
- [x] 3.3 Implement a local slide runtime server that renders deck slides at fixed dimensions and exposes slide metadata.

## 4. Agent CLI

- [x] 4.1 Implement CLI commands for deck creation, slide creation, deck listing, slide listing, and route discovery with JSON output.
- [x] 4.2 Implement CLI commands for screenshot capture, selective inspection, PNG export, and separate video export.
- [x] 4.3 Keep CLI command handlers thin and route behavior through reusable services for future MCP compatibility.

## 5. Playwright Inspection And Export

- [x] 5.1 Implement the shared Playwright capture lifecycle: navigate, wait for document load, wait for fonts, wait for readiness, and capture.
- [x] 5.2 Implement screenshot capture and thumbnail generation for model/human review.
- [x] 5.3 Implement selective inspection for bounds, distances, alignment, overflow, computed styles, and explicit DOM snippets.
- [x] 5.4 Implement deterministic PNG export for all slides in a deck.
- [x] 5.5 Implement separate per-slide video export with a documented browser-native fallback or clear unsupported-state error.

## 6. Review UI

- [x] 6.1 Implement the Vite/React review shell following `DESIGN.md`.
- [x] 6.2 Implement gallery, scroll, and focused slide review views.
- [x] 6.3 Implement rulers, guides, bounding boxes, and alignment overlays from inspection data.
- [x] 6.4 Implement UI controls for refreshing screenshots and exporting deck images/videos.
- [x] 6.5 Render review previews from a locked slide coordinate space and scale the whole slide as one unit.
- [x] 6.6 Fit the complete locked slide into review thumbnails without cropping and improve gallery card description spacing.
- [x] 6.7 Ensure focused slide previews shrink within narrow viewports without causing horizontal overflow.
- [x] 6.8 Add an explicit overlay toggle so rulers, guides, and bounding boxes are hidden by default.
- [x] 6.9 Measure review overlay bounding boxes from the actual rendered preview elements instead of stale sample data.

## 7. Verification

- [x] 7.1 Add focused tests for deck services, manifest validation, and inspection geometry helpers.
- [x] 7.2 Add a sample deck that demonstrates HTML, SVG/vector, chart-like markup, video, and WebGL/canvas-ready slide content.
- [x] 7.3 Run typecheck, tests, and build successfully.
- [x] 7.4 Verify implementation against all specs in this OpenSpec change.
