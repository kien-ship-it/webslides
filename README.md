# Webslides

AI-first HTML slide maker for building slide decks as fixed-dimension web pages.

## OpenSpec-First Workflow

This project is developed strictly through OpenSpec. Do not implement a feature,
phase, or behavior change until it is covered by one of the following:

- an active OpenSpec change,
- a new spec,
- or an explicit update to an existing spec.

Before moving to another feature or phase, update any affected specs. Before
calling work complete, verify the implementation against the active proposal,
design, specs, and tasks.

## Product Direction

- Slides are managed folders containing freeform HTML, CSS, JavaScript, SVG,
  canvas, video, and WebGL-capable content.
- Decks are file-based under `decks/<deck-id>/deck.json`.
- The default slide size is `1920x1080`.
- The agent interface is CLI-first, with reusable services kept ready for a
  future MCP wrapper.
- Playwright provides screenshots, selective geometry/style inspection, PNG
  export, and separate video export.
- Editable PPTX/Google Slides, manual editing, and collaboration are deferred.

## UI Design

All human-facing UI must follow `DESIGN.md`. The review shell should use the
documented Cohere-inspired system: white editorial surfaces, deep green/navy
product bands, thin rules, rounded media cards, pill actions, and restrained
typography.

## Development Commands

```bash
npm run dev
npm run cli -- --help
npm run typecheck
npm test
npm run build
```
