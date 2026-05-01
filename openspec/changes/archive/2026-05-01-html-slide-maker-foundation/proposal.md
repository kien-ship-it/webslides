## Why

AI agents need a zero-friction way to author spatially precise slide decks using normal web technology while staying inside slide-sized constraints. This foundation establishes the governed OpenSpec workflow, CLI-first agent interface, deck storage model, slide runtime contract, and export/inspection requirements needed before any implementation.

## What Changes

- Introduce an OpenSpec-only governance rule: features, phases, and spec updates must be captured in OpenSpec before implementation.
- Establish a CLI-first agent workflow for creating decks, managing slides, inspecting rendered output, and exporting assets.
- Define a TypeScript, Vite/React, Node CLI, and Playwright foundation for the application.
- Define file-based deck storage with managed slide folders and freeform HTML/web technology inside each slide.
- Define a fixed slide runtime contract with `1920x1080` default dimensions, readiness signaling, and deterministic rendering.
- Define selective Playwright inspection so agents can request screenshots, geometry, alignment, style, or DOM details only when needed.
- Define PNG image export and separate per-slide video export as the initial export surfaces.
- Defer editable PPTX/Google Slides export, manual drag/drop editing, collaboration, and advanced semantic scene graphs.

## Capabilities

### New Capabilities

- `openspec-governance`: Requirements for strict OpenSpec-first development and phase boundaries.
- `agent-cli`: Requirements for the CLI-first agent control surface.
- `deck-runtime`: Requirements for deck manifests, slide folders, dimensions, slide routing, and runtime readiness.
- `slide-inspection-export`: Requirements for Playwright screenshot inspection, selective data retrieval, PNG export, and separate video export.
- `review-ui`: Requirements for the human review interface and design-system adherence.

### Modified Capabilities

- None.

## Impact

- Adds the first formal OpenSpec change under `openspec/changes/html-slide-maker-foundation/`.
- Establishes future application dependencies: TypeScript, Vite/React, Node CLI tooling, and Playwright.
- Establishes future project areas for deck storage, CLI commands, browser rendering, inspection, export, and review UI.
- Requires UI work to follow `DESIGN.md`.
- Requires subsequent features to be split into OpenSpec changes or explicit spec updates before implementation.
