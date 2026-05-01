export type SlideDimensions = {
  width: number;
  height: number;
};

export type ExportSettings = {
  imageFormat: "png";
  deviceScaleFactor: number;
  transparentBackground: boolean;
  videoDurationMs: number;
};

export type SlideManifestEntry = {
  id: string;
  title: string;
  route: string;
  folder: string;
  notes?: string;
  hasVideo?: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DeckManifest = {
  schemaVersion: 1;
  id: string;
  title: string;
  dimensions: SlideDimensions;
  slides: SlideManifestEntry[];
  export: ExportSettings;
  createdAt: string;
  updatedAt: string;
};

export type DeckSummary = {
  id: string;
  title: string;
  slideCount: number;
  dimensions: SlideDimensions;
  path: string;
};

export type RuntimeRoute = {
  deckId: string;
  slideId: string;
  url: string;
};

export type InspectCategory =
  | "screenshot"
  | "thumbnail"
  | "bounds"
  | "distances"
  | "alignment"
  | "overflow"
  | "styles"
  | "dom";

export type InspectRequest = {
  categories: InspectCategory[];
  selector?: string;
  text?: string;
  region?: Partial<DOMRectLike>;
  includeHidden?: boolean;
};

export type DOMRectLike = {
  x: number;
  y: number;
  width: number;
  height: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type ElementInspection = {
  id: string;
  tagName: string;
  selector: string;
  text?: string;
  role?: string;
  slideLayer?: string;
  alignKey?: string;
  bounds: DOMRectLike;
  distancesToEdges?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  styles?: Record<string, string>;
  domSnippet?: string;
};

export type AlignmentWarning = {
  axis: "x" | "y" | "centerX" | "centerY";
  value: number;
  elementIds: string[];
  message: string;
};

export type OverflowWarning = {
  elementId: string;
  bounds: DOMRectLike;
  message: string;
};

export type InspectResult = {
  deckId: string;
  slideId: string;
  dimensions: SlideDimensions;
  screenshotPath?: string;
  thumbnailPath?: string;
  elements?: ElementInspection[];
  alignmentWarnings?: AlignmentWarning[];
  overflowWarnings?: OverflowWarning[];
};

export type CaptureResult = {
  deckId: string;
  slideId: string;
  screenshotPath: string;
  thumbnailPath?: string;
};

export type ImageExportResult = {
  deckId: string;
  outputDir: string;
  images: Array<{
    slideId: string;
    path: string;
  }>;
};

export type VideoExportResult = {
  deckId: string;
  videos: Array<{
    slideId: string;
    path?: string;
    status: "exported" | "unsupported";
    message?: string;
  }>;
};
