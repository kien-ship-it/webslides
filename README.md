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

## Install And Browser Setup

The distribution target is an npm package with a compiled JavaScript `webslides`
binary. From this repository, verify the package path with:

```bash
npm run build
npm run package:smoke
```

Create an installable tarball:

```bash
npm pack
```

Attach Webslides to any slide repository:

```bash
cd /path/to/slide-repo
npm install /path/to/webslides-1.0.0.tgz
npx webslides init --json
```

`webslides init` creates `WEBSLIDES.md` and `decks/`. AI agents should read
`WEBSLIDES.md` before editing slides; it contains the repo-local workflow,
commands, and rules.

Capture, inspection, image export, and video export use Playwright Chromium. For
local development or a fresh install, run:

```bash
npx playwright install chromium
```

## Quickstart

```bash
npx webslides deck:create pitch-deck --title "Pitch Deck" --json
npx webslides slide:create pitch-deck intro --title "Opening" --json
npx webslides slide:files pitch-deck intro --json
```

Edit the returned `index.html`, `style.css`, `slide.js`, and asset paths
directly. Then inspect and revise:

```bash
npx webslides slide:status pitch-deck intro --json
npx webslides inspect pitch-deck intro --include screenshot,bounds,alignment,overflow --json
npx webslides deck:validate pitch-deck --json
```

Export final artifacts:

```bash
npx webslides export:images pitch-deck --json
npx webslides export:verify pitch-deck --json
```

## Local Review UI

Serve a file-backed deck through the local runtime:

```bash
npx webslides serve sample-showcase
```

Open the reported `baseUrl` in a browser. The review UI loads real deck data
from `/api/review/deck`, renders slide routes from disk, and exposes actions for
inspection refresh, screenshot refresh, and image/video export. Overlay guides
are hidden by default and can be toggled when inspection data is available.
Keep the server running and use the UI refresh action after CLI or file edits.

## Autonomous Agent Runbook

1. Create or open a deck with `deck:create`, `deck:list`, and `deck:show`.
2. Create or discover slides with `slide:create`, `slide:list`, and
   `slide:files`.
3. Edit the slide source files returned by `slide:files`.
4. Run `slide:status` and `inspect` to capture screenshots, bounds, alignment,
   overflow, styles, or DOM snippets.
5. Revise the source files and repeat inspection until warnings are acceptable.
6. Run `deck:validate`, export images/videos, then run `export:verify`.
7. Use `serve` for human review against the same file-backed deck.

## Troubleshooting

- If browser commands fail, run `npm run playwright:install`.
- Use `--json` for stable envelopes: successful commands return
  `{ "schemaVersion": 1, "ok": true, "data": ... }`; failures return
  `{ "schemaVersion": 1, "ok": false, "error": ... }`.
- Decks remain local files under `decks/<deck-id>/`; no hosted service or cloud
  persistence is required.

## Release Checklist

```bash
npm run typecheck
npm test
npm run build
npm run package:smoke
```

For visual/browser readiness, also verify `sample-showcase` with `inspect`,
`export:images`, `export:verify`, and the local review UI.
