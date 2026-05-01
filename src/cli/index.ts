#!/usr/bin/env node
import { Command } from "commander";
import {
  captureScreenshot,
  exportDeckImages,
  exportSlideVideos,
  inspectSlide,
} from "../services/captureService";
import { errorEnvelope, successEnvelope } from "../services/contracts";
import { createDeck, createSlide, listDecks, listSlides, readDeckManifest } from "../services/deckService";
import { routeForSlide, startRuntimeServer } from "../services/runtimeServer";
import { getSlideFiles, getSlideStatus, validateDeck, verifyExportArtifacts } from "../services/workflowService";
import type { InspectCategory } from "../types";

const program = new Command();

program
  .name("webslides")
  .description("AI-first HTML slide maker CLI")
  .option("--root <path>", "workspace root", process.cwd())
  .option("--json", "emit machine-readable JSON output");

program
  .command("deck:create")
  .description("Create a new deck")
  .argument("<deckId>")
  .option("--title <title>", "deck title")
  .option("--width <px>", "slide width", numberOption)
  .option("--height <px>", "slide height", numberOption)
  .action(async (deckId, options) => {
    await run(async () =>
      createDeck({
        id: deckId,
        title: options.title,
        width: options.width,
        height: options.height,
        rootDir: rootDir(),
      }),
    );
  });

program
  .command("deck:list")
  .description("List local decks")
  .action(async () => {
    await run(async () => listDecks(rootDir()));
  });

program
  .command("deck:show")
  .description("Show a deck manifest")
  .argument("<deckId>")
  .action(async (deckId) => {
    await run(async () => readDeckManifest(deckId, rootDir()));
  });

program
  .command("slide:create")
  .description("Create a slide inside a deck")
  .argument("<deckId>")
  .argument("<slideId>")
  .option("--title <title>", "slide title")
  .option("--video", "mark slide as video-capable")
  .action(async (deckId, slideId, options) => {
    await run(async () =>
      createSlide({
        deckId,
        id: slideId,
        title: options.title,
        hasVideo: options.video,
        rootDir: rootDir(),
      }),
    );
  });

program
  .command("slide:list")
  .description("List slides in a deck")
  .argument("<deckId>")
  .action(async (deckId) => {
    await run(async () => listSlides(deckId, rootDir()));
  });

program
  .command("slide:files")
  .description("Show editable files for a slide")
  .argument("<deckId>")
  .argument("<slideId>")
  .action(async (deckId, slideId) => {
    await run(async () => getSlideFiles(deckId, slideId, rootDir()));
  });

program
  .command("slide:status")
  .description("Show agent workflow status for a slide")
  .argument("<deckId>")
  .argument("<slideId>")
  .action(async (deckId, slideId) => {
    await run(async () => getSlideStatus(deckId, slideId, rootDir()));
  });

program
  .command("deck:validate")
  .description("Validate a deck for agent production readiness")
  .argument("<deckId>")
  .action(async (deckId) => {
    await run(async () => validateDeck(deckId, rootDir()));
  });

program
  .command("route")
  .description("Return the logical runtime route for a slide")
  .argument("<deckId>")
  .argument("<slideId>")
  .action(async (deckId, slideId) => {
    await run(async () => ({ deckId, slideId, route: await routeForSlide(deckId, slideId, rootDir()) }));
  });

program
  .command("serve")
  .description("Serve a deck runtime locally")
  .argument("<deckId>")
  .option("--port <port>", "port to bind", numberOption)
  .action(async (deckId, options) => {
    const server = await startRuntimeServer({ deckId, rootDir: rootDir(), port: options.port });
    output({
      deckId: server.deck.id,
      baseUrl: server.baseUrl,
      routes: server.routes,
    });
    process.on("SIGINT", async () => {
      await server.close();
      process.exit(0);
    });
  });

program
  .command("screenshot")
  .description("Capture a screenshot for model or human review")
  .argument("<deckId>")
  .argument("<slideId>")
  .option("--thumbnail", "also generate a thumbnail")
  .action(async (deckId, slideId, options) => {
    await run(async () =>
      captureScreenshot({
        deckId,
        slideId,
        thumbnail: options.thumbnail,
        rootDir: rootDir(),
      }),
    );
  });

program
  .command("inspect")
  .description("Inspect a slide with selective token-conscious output")
  .argument("<deckId>")
  .argument("<slideId>")
  .option(
    "--include <categories>",
    "comma-separated categories: screenshot,thumbnail,bounds,distances,alignment,overflow,styles,dom",
    "screenshot",
  )
  .option("--selector <selector>", "CSS selector to inspect")
  .option("--text <text>", "filter elements by visible text")
  .option("--include-hidden", "include hidden or zero-size elements")
  .action(async (deckId, slideId, options) => {
    await run(async () =>
      inspectSlide({
        deckId,
        slideId,
        rootDir: rootDir(),
        request: {
          categories: parseCategories(options.include),
          selector: options.selector,
          text: options.text,
          includeHidden: options.includeHidden,
        },
      }),
    );
  });

program
  .command("export:images")
  .description("Export every slide as a deterministic PNG image")
  .argument("<deckId>")
  .action(async (deckId) => {
    await run(async () => exportDeckImages({ deckId, rootDir: rootDir() }));
  });

program
  .command("export:video")
  .description("Export separate browser-native video files for video slides")
  .argument("<deckId>")
  .argument("[slideId]")
  .option("--duration <ms>", "recording duration", numberOption)
  .action(async (deckId, slideId, options) => {
    await run(async () =>
      exportSlideVideos({
        deckId,
        slideId,
        durationMs: options.duration,
        rootDir: rootDir(),
      }),
    );
  });

program
  .command("export:verify")
  .description("Verify expected export artifacts exist")
  .argument("<deckId>")
  .option("--kind <kind>", "artifact kind: images or videos", "images")
  .action(async (deckId, options) => {
    await run(async () => verifyExportArtifacts(deckId, parseExportKind(options.kind), rootDir()));
  });

program.parseAsync(process.argv).catch((error: unknown) => {
  printError(error);
  process.exitCode = 1;
});

async function run<T>(handler: () => Promise<T>): Promise<void> {
  try {
    output(await handler());
  } catch (error) {
    printError(error);
    process.exitCode = 1;
  }
}

function output(value: unknown): void {
  if (program.opts().json) {
    console.log(JSON.stringify(successEnvelope(value), null, 2));
    return;
  }
  console.log(formatHuman(value));
}

function formatHuman(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  return JSON.stringify(value, null, 2);
}

function printError(error: unknown): void {
  if (program.opts().json) {
    console.error(JSON.stringify(errorEnvelope(error), null, 2));
    return;
  }
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Error: ${message}`);
}

function rootDir(): string {
  return program.opts().root;
}

function numberOption(value: string): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    throw new Error(`Expected number, received '${value}'.`);
  }
  return parsed;
}

function parseCategories(value: string): InspectCategory[] {
  const categories = value
    .split(",")
    .map((category) => category.trim())
    .filter(Boolean);
  const allowed = new Set<InspectCategory>([
    "screenshot",
    "thumbnail",
    "bounds",
    "distances",
    "alignment",
    "overflow",
    "styles",
    "dom",
  ]);

  for (const category of categories) {
    if (!allowed.has(category as InspectCategory)) {
      throw new Error(`Unknown inspect category '${category}'.`);
    }
  }

  return categories as InspectCategory[];
}

function parseExportKind(value: string): "images" | "videos" {
  if (value === "images" || value === "videos") {
    return value;
  }
  throw new Error(`Unknown export artifact kind '${value}'.`);
}
