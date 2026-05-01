import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AddressInfo } from "node:net";
import type { DeckManifest, RuntimeRoute } from "../types";
import { deckDir, safeId } from "./paths";
import { readDeckManifest, resolveSlidePath } from "./deckService";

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
  const deck = await readDeckManifest(options.deckId, options.rootDir);
  const server = http.createServer(async (request, response) => {
    try {
      if (!request.url) {
        response.writeHead(400);
        response.end("Missing URL");
        return;
      }

      const url = new URL(request.url, "http://127.0.0.1");

      if (url.pathname === "/api/deck" || url.pathname === "/deck.json") {
        sendJson(response, deck);
        return;
      }

      if (url.pathname === "/") {
        sendJson(response, {
          deckId: deck.id,
          slides: deck.slides.map((slide) => ({
            id: slide.id,
            title: slide.title,
            route: `/slides/${slide.id}/`,
          })),
        });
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
      response.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      response.end(error instanceof Error ? error.message : "Unknown runtime error");
    }
  });

  await new Promise<void>((resolve) => {
    server.listen(options.port ?? 0, "127.0.0.1", resolve);
  });

  const address = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    deck,
    baseUrl,
    routes: deck.slides.map((slide) => ({
      deckId: deck.id,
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
  const runtime = `<script>
window.__webslides = ${JSON.stringify({
    deckId: deck.id,
    slideId,
    dimensions: deck.dimensions,
  })};
document.documentElement.style.setProperty("--slide-width", "${deck.dimensions.width}px");
document.documentElement.style.setProperty("--slide-height", "${deck.dimensions.height}px");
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

function mimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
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
