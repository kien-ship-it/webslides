import { createReadStream } from "node:fs";
import { access, readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AddressInfo } from "node:net";
import type { InspectCategory } from "../types";
import type { DeckManifest, RuntimeRoute } from "../types";
import { deckDir, safeId } from "./paths";
import { readDeckManifest, resolveSlidePath } from "./deckService";
import { getSlideStatus, validateDeck } from "./workflowService";

export type RuntimeServer = {
  deck: DeckManifest;
  baseUrl: string;
  routes: RuntimeRoute[];
  close: () => Promise<void>;
};

export async function startRuntimeServer(options: {
  deckId: string;
  rootDir?: string;
  port?: number;
}): Promise<RuntimeServer> {
  const initialDeck = await readDeckManifest(options.deckId, options.rootDir);
  const server = http.createServer(async (request, response) => {
    try {
      if (!request.url) {
        response.writeHead(400);
        response.end("Missing URL");
        return;
      }

      const url = new URL(request.url, "http://127.0.0.1");
      const deck = await readDeckManifest(options.deckId, options.rootDir);

      if (url.pathname === "/api/deck" || url.pathname === "/deck.json") {
        sendJson(response, deck);
        return;
      }

      if (url.pathname === "/api/review/deck") {
        sendJson(response, await reviewDeckPayload(deck, options.rootDir, baseUrlFromRequest(request)));
        return;
      }

      if (url.pathname === "/api/review/validate") {
        sendJson(response, await validateDeck(deck.id, options.rootDir));
        return;
      }

      if (url.pathname === "/api/review/export/images") {
        const { exportDeckImages } = await import("./captureService");
        sendJson(response, await exportDeckImages({ deckId: deck.id, rootDir: options.rootDir }));
        return;
      }

      if (url.pathname === "/api/review/export/videos") {
        const { exportSlideVideos } = await import("./captureService");
        sendJson(response, await exportSlideVideos({ deckId: deck.id, rootDir: options.rootDir }));
        return;
      }

      const screenshotMatch = /^\/api\/review\/slides\/([^/]+)\/screenshot$/.exec(url.pathname);
      if (screenshotMatch) {
        const { captureScreenshot } = await import("./captureService");
        sendJson(
          response,
          await captureScreenshot({
            deckId: deck.id,
            slideId: decodeURIComponent(screenshotMatch[1]),
            rootDir: options.rootDir,
            thumbnail: true,
          }),
        );
        return;
      }

      const inspectMatch = /^\/api\/review\/slides\/([^/]+)\/inspect$/.exec(url.pathname);
      if (inspectMatch) {
        const { inspectSlide } = await import("./captureService");
        sendJson(
          response,
          await inspectSlide({
            deckId: deck.id,
            slideId: decodeURIComponent(inspectMatch[1]),
            rootDir: options.rootDir,
            request: {
              categories: parseInspectCategories(url.searchParams.get("include")),
              selector: url.searchParams.get("selector") ?? undefined,
              text: url.searchParams.get("text") ?? undefined,
            },
          }),
        );
        return;
      }

      if (url.pathname === "/") {
        if (await serveReviewAsset("index.html", response)) {
          return;
        }
        sendJson(response, await reviewDeckPayload(deck, options.rootDir, baseUrlFromRequest(request)));
        return;
      }

      if (await serveReviewAsset(url.pathname.replace(/^\//, ""), response)) {
        return;
      }

      const match = /^\/slides\/([^/]+)\/?(.*)$/.exec(url.pathname);
      if (!match) {
        response.writeHead(404);
        response.end("Not found");
        return;
      }

      const slideId = safeId(decodeURIComponent(match[1]));
      const assetPath = decodeURIComponent(match[2] || "index.html");
      const slide = deck.slides.find((candidate) => candidate.id === slideId);
      if (!slide) {
        response.writeHead(404);
        response.end("Slide not found");
        return;
      }

      const slidePath = await resolveSlidePath(deck.id, slideId, options.rootDir);
      const filePath = path.normalize(path.join(slidePath, assetPath));
      if (!filePath.startsWith(slidePath)) {
        response.writeHead(403);
        response.end("Forbidden");
        return;
      }

      if (path.basename(filePath) === "index.html") {
        const html = await readFile(filePath, "utf8");
        response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        response.end(injectRuntime(html, deck, slideId));
        return;
      }

      response.writeHead(200, { "content-type": mimeType(filePath) });
      createReadStream(filePath).on("error", () => {
        response.writeHead(404);
        response.end("Asset not found");
      }).pipe(response);
    } catch (error) {
      response.writeHead(500, { "content-type": "application/json; charset=utf-8" });
      response.end(`${JSON.stringify({ error: error instanceof Error ? error.message : "Unknown runtime error" }, null, 2)}\n`);
    }
  });

  await new Promise<void>((resolve) => {
    server.listen(options.port ?? 0, "127.0.0.1", resolve);
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    deck: initialDeck,
    baseUrl,
    routes: initialDeck.slides.map((slide) => ({
      deckId: initialDeck.id,
      slideId: slide.id,
      url: `${baseUrl}/slides/${slide.id}/`,
    })),
    close: () =>
      new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

export async function routeForSlide(deckId: string, slideId: string, rootDir?: string): Promise<string> {
  const deck = await readDeckManifest(deckId, rootDir);
  const slide = deck.slides.find((candidate) => candidate.id === safeId(slideId));
  if (!slide) {
    throw new Error(`Slide '${slideId}' not found in deck '${deck.id}'.`);
  }
  return `runtime:/decks/${deck.id}${slide.route}`;
}

export function deckRootPath(deckId: string, rootDir?: string): string {
  return fileURLToPath(new URL(`file://${deckDir(deckId, rootDir)}/`));
}

function injectRuntime(html: string, deck: DeckManifest, slideId: string): string {
  const runtime = `<style>
html[data-webslides-fit="viewport"] {
  width: 100vw !important;
  height: 100vh !important;
  overflow: hidden !important;
  background: #ffffff;
}
html[data-webslides-fit="viewport"] body {
  position: fixed !important;
  top: var(--webslides-fit-top, 0px) !important;
  left: var(--webslides-fit-left, 0px) !important;
  transform: scale(var(--webslides-fit-scale, 1)) !important;
  transform-origin: top left !important;
}
</style>
<script>
window.__webslides = ${JSON.stringify({
    deckId: deck.id,
    slideId,
    dimensions: deck.dimensions,
  })};
document.documentElement.style.setProperty("--slide-width", "${deck.dimensions.width}px");
document.documentElement.style.setProperty("--slide-height", "${deck.dimensions.height}px");
(function fitSlideForHumanViewport() {
  var width = ${deck.dimensions.width};
  var height = ${deck.dimensions.height};
  function updateFit() {
    var scale = Math.min(window.innerWidth / width, window.innerHeight / height, 1);
    var left = Math.max((window.innerWidth - width * scale) / 2, 0);
    var top = Math.max((window.innerHeight - height * scale) / 2, 0);
    document.documentElement.dataset.webslidesFit = "viewport";
    document.documentElement.style.setProperty("--webslides-fit-scale", String(scale));
    document.documentElement.style.setProperty("--webslides-fit-left", left + "px");
    document.documentElement.style.setProperty("--webslides-fit-top", top + "px");
  }
  window.addEventListener("resize", updateFit);
  updateFit();
})();
</script>`;

  if (html.includes("</head>")) {
    return html.replace("</head>", `${runtime}\n</head>`);
  }
  return `${runtime}\n${html}`;
}

function sendJson(response: http.ServerResponse, value: unknown): void {
  response.writeHead(200, { "content-type": "application/json; charset=utf-8" });
  response.end(`${JSON.stringify(value, null, 2)}\n`);
}

async function reviewDeckPayload(deck: DeckManifest, rootDir: string | undefined, baseUrl: string) {
  const slideStatuses = await Promise.all(deck.slides.map((slide) => getSlideStatus(deck.id, slide.id, rootDir)));
  return {
    deck,
    baseUrl,
    slides: deck.slides.map((slide, index) => ({
      ...slide,
      index: index + 1,
      routeUrl: `${baseUrl}${slide.route}`,
      status: slideStatuses[index],
    })),
  };
}

function baseUrlFromRequest(request: http.IncomingMessage): string {
  const host = request.headers.host ?? "127.0.0.1";
  return `http://${host}`;
}

function parseInspectCategories(value: string | null): InspectCategory[] {
  if (!value) {
    return ["screenshot", "bounds", "alignment", "overflow"];
  }
  return value
    .split(",")
    .map((category) => category.trim())
    .filter(Boolean) as InspectCategory[];
}

async function serveReviewAsset(assetPath: string, response: http.ServerResponse): Promise<boolean> {
  const normalized = path.normalize(assetPath || "index.html");
  if (normalized.startsWith("..")) {
    response.writeHead(403);
    response.end("Forbidden");
    return true;
  }

  for (const dir of reviewDistCandidates()) {
    const filePath = path.join(dir, normalized);
    if (!(await exists(filePath))) {
      continue;
    }
    response.writeHead(200, { "content-type": mimeType(filePath) });
    createReadStream(filePath).pipe(response);
    return true;
  }

  return false;
}

function reviewDistCandidates(): string[] {
  const moduleDir = path.dirname(fileURLToPath(import.meta.url));
  return [
    path.join(process.cwd(), "dist"),
    path.resolve(moduleDir, "../../dist"),
    path.resolve(moduleDir, ".."),
  ];
}

async function exists(candidate: string): Promise<boolean> {
  try {
    await access(candidate);
    return true;
  } catch {
    return false;
  }
}

function mimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".html":
      return "text/html; charset=utf-8";
    case ".css":
      return "text/css; charset=utf-8";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".svg":
      return "image/svg+xml";
    case ".png":
      return "image/png";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".webm":
      return "video/webm";
    case ".mp4":
      return "video/mp4";
    default:
      return "application/octet-stream";
  }
}
