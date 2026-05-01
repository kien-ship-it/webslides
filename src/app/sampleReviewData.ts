import type { ElementInspection, InspectResult } from "../types";

const dimensions = { width: 1920, height: 1080 };

const elements: ElementInspection[] = [
  {
    id: "title",
    tagName: "h1",
    selector: '[data-slide-layer="title"]',
    text: "HTML-native slides with agent-grade alignment",
    slideLayer: "title",
    alignKey: "title-left",
    bounds: { x: 88, y: 302, width: 880, height: 212, top: 302, right: 968, bottom: 514, left: 88 },
    distancesToEdges: { top: 302, right: 952, bottom: 566, left: 88 },
  },
  {
    id: "media",
    tagName: "aside",
    selector: '[data-slide-layer="media"]',
    text: "Freeform HTML, SVG, canvas, video, and WebGL-ready content.",
    slideLayer: "media",
    alignKey: "media-right",
    bounds: { x: 1272, y: 88, width: 560, height: 904, top: 88, right: 1832, bottom: 992, left: 1272 },
    distancesToEdges: { top: 88, right: 88, bottom: 88, left: 1272 },
  },
];

export const sampleInspection: InspectResult = {
  deckId: "sample-showcase",
  slideId: "agent-first-canvas",
  dimensions,
  elements,
  alignmentWarnings: [
    {
      axis: "y",
      value: 88,
      elementIds: ["media"],
      message: "Media card respects the 88px slide margin.",
    },
  ],
  overflowWarnings: [],
};

export const sampleDeck = {
  id: "sample-showcase",
  title: "HTML Slide Maker",
  dimensions,
  slides: [
    {
      id: "agent-first-canvas",
      title: "Agent-first canvas",
      eyebrow: "CLI control surface",
      description: "Slides are full HTML pages with Playwright screenshots and selective geometry inspection.",
      status: "Ready",
    },
    {
      id: "inspection-loop",
      title: "Granular inspection loop",
      eyebrow: "Bounds, distances, styles",
      description: "Agents request only screenshots, bounds, alignment, overflow, styles, or DOM snippets as needed.",
      status: "Inspectable",
    },
    {
      id: "export-surfaces",
      title: "Image and video export",
      eyebrow: "PNG plus WebM",
      description: "Decks export as fixed PNGs, while animated slides can produce separate video artifacts.",
      status: "Exportable",
    },
  ],
};
