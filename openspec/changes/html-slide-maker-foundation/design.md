## Context

The repository currently contains OpenSpec scaffolding, `DESIGN.md`, and no application implementation. The platform is greenfield and must be built as an AI-agent-first slide maker where each slide is a fixed-dimension web page that can use arbitrary browser technology while still providing precise inspection, alignment feedback, and deterministic export.

The first foundation uses TypeScript, a Vite/React review UI, a Node-based CLI, and Playwright. The CLI is the primary agent interface. The implementation must keep command handlers thin and route all behavior through reusable services so a local MCP wrapper can be added later without redesigning core slide operations.

## Goals / Non-Goals

**Goals:**

- Establish OpenSpec-only governance for every feature and phase.
- Provide a CLI-first control surface for AI agents.
- Define file-based deck storage and managed slide folders.
- Render freeform slide HTML at `1920x1080` by default.
- Capture screenshots and selective layout data with Playwright.
- Export deterministic PNG slide images.
- Export separate video files for slides with animated or video content.
- Provide a human review UI that follows `DESIGN.md`.

**Non-Goals:**

- Editable PPTX or Google Slides export.
- Manual drag/drop slide editing.
- Collaboration or cloud persistence.
- A required structured scene graph for all slide content.
- Hosted agent execution.

## Decisions

### CLI-first agent interface

Use a Node CLI as the primary agent control surface. Alternatives considered were MCP-first and UI-only operation. CLI-first is lower-friction for local agents, easier to test in CI, and can expose stable JSON output for token-conscious model workflows. MCP remains a future wrapper around the same services.

### TypeScript, Vite/React, Node, and Playwright

Use TypeScript across the app, Vite/React for the review shell, Node for CLI/service code, and Playwright for browser rendering. Alternatives considered were Next.js and a custom browser automation layer. Vite keeps the app lightweight for a local authoring tool, while Playwright directly supports screenshots, browser context control, and DOM evaluation.

### File-based deck storage

Store decks under a local `decks/<deck-id>/` folder with a `deck.json` manifest and slide files/assets beside it. Alternatives considered were SQLite and project-wide app state. Files are easier for agents to inspect, edit, diff, and version.

### Managed slide folders with freeform HTML

Each slide lives in a managed folder but can contain freeform HTML, CSS, JavaScript, SVG, canvas, video, and WebGL. Alternatives considered were a mandatory scene graph or component-only slide model. Freeform HTML best matches the product goal of maximum web-technology freedom.

### Selective Playwright inspection

Inspection returns compact defaults and lets agents opt into screenshots, thumbnails, bounds, edge distances, peer distances, alignment warnings, overflow, computed styles, and DOM snippets. Alternatives considered were always returning the full DOM or only returning screenshots. Selective inspection conserves context while still enabling granular layout reasoning.

### Image-first and separate video export

PNG images are the canonical slide export. Animated/video content exports as separate per-slide video files that can be overlaid in another presentation tool. Alternatives considered were embedding video in PPTX or rasterizing animation into stills only. The separate-file approach keeps export predictable without overbuilding deck-format support.

### Review UI follows `DESIGN.md`

All UI specs and implementation must reference `DESIGN.md`, using the restrained Cohere-inspired system: white editorial surfaces, deep green/navy product bands, thin rules, rounded media cards, pill actions, and careful typography.

## Risks / Trade-offs

- Arbitrary HTML can be nondeterministic → use explicit viewport size, font readiness, slide readiness, and stable screenshot settings.
- Freeform web technology limits future editable deck export → treat editable PPTX/Google Slides as deferred and require optional semantic annotations later.
- CLI output can become too verbose for agents → make compact output the default and require explicit inspect flags for detailed data.
- Browser-native video capture/transcoding may vary by platform → start with a documented browser-native output path and isolate video export behind a service interface.
- Review UI can drift from design rules → require UI specs to cite `DESIGN.md` and verify visual implementation against those rules.

## Migration Plan

This is a greenfield implementation. Create the foundation change first, then implement in phases:

1. Foundation: OpenSpec governance, stack, storage, runtime, and CLI skeleton.
2. Inspection/export: Playwright screenshot, selective inspection, PNG export, and video export.
3. Review UI: gallery, scroll, focused slide view, rulers, guides, overlays, and export controls.
4. Agent editing loop: CLI workflows for creating, inspecting, revising, and validating slide HTML.

Rollback for any phase is file-based: revert the relevant OpenSpec change and implementation files for that phase.

## Open Questions

None blocking. Package manager, exact CLI command spelling, and video container details can be selected during implementation while preserving the requirements above.
