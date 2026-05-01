import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { DeckManifest, InspectResult } from "../types";
import "./styles.css";

type ViewMode = "gallery" | "scroll" | "focus";
type ReviewSlide = DeckManifest["slides"][number] & {
  index: number;
  routeUrl: string;
  status: {
    latestScreenshotPath?: string;
    warnings: string[];
  };
};
type ReviewPayload = {
  deck: DeckManifest;
  baseUrl: string;
  slides: ReviewSlide[];
};
type OverlayBox = {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

function App() {
  const [viewMode, setViewMode] = useState<ViewMode>("gallery");
  const [review, setReview] = useState<ReviewPayload | null>(null);
  const [selectedSlideId, setSelectedSlideId] = useState<string | null>(null);
  const [showOverlays, setShowOverlays] = useState(false);
  const [inspectionBySlide, setInspectionBySlide] = useState<Record<string, InspectResult>>({});
  const [statusMessage, setStatusMessage] = useState("Loading local deck runtime...");
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    refreshReviewData().catch((error: unknown) => setStatusMessage(errorMessage(error)));
  }, []);

  async function refreshReviewData() {
    const payload = await fetchJson<ReviewPayload>("/api/review/deck");
    setReview(payload);
    setSelectedSlideId((current) => current ?? payload.slides[0]?.id ?? null);
    setStatusMessage(`Loaded ${payload.deck.title} from local runtime data.`);
  }

  const selectedSlide = useMemo(
    () => review?.slides.find((slide) => slide.id === selectedSlideId) ?? review?.slides[0],
    [review, selectedSlideId],
  );
  const selectedSlideIndex =
    selectedSlide && review ? review.slides.findIndex((slide) => slide.id === selectedSlide.id) : 0;

  function selectSlideAt(index: number) {
    const nextSlide = review?.slides[index];
    if (!nextSlide) {
      return;
    }
    setSelectedSlideId(nextSlide.id);
    setViewMode("focus");
  }

  function selectRelativeSlide(offset: number) {
    if (!review?.slides.length) {
      return;
    }
    const nextIndex = Math.min(Math.max(selectedSlideIndex + offset, 0), review.slides.length - 1);
    selectSlideAt(nextIndex);
  }

  async function runAction(label: string, action: () => Promise<unknown>) {
    setIsBusy(true);
    setStatusMessage(`${label}...`);
    try {
      await action();
      await refreshReviewData();
      setStatusMessage(`${label} complete.`);
    } catch (error) {
      setStatusMessage(errorMessage(error));
    } finally {
      setIsBusy(false);
    }
  }

  async function refreshInspection(slideId: string) {
    await runAction("Refreshing inspection", async () => {
      const result = await fetchJson<InspectResult>(
        `/api/review/slides/${encodeURIComponent(slideId)}/inspect?include=screenshot,bounds,alignment,overflow`,
      );
      setInspectionBySlide((current) => ({ ...current, [slideId]: result }));
    });
  }

  if (!review || !selectedSlide) {
    return (
      <main className="app-shell">
        <section className="hero-panel">
          <div>
            <p className="mono-label">Webslides Review</p>
            <h1>Waiting for a local deck runtime.</h1>
          </div>
          <div className="agent-card">
            <span>Runtime status</span>
            <code>{statusMessage}</code>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div>
          <p className="mono-label">Webslides Review</p>
          <h1>Inspect slide decks as browser-native compositions.</h1>
        </div>
        <div className="agent-card">
          <span>Agent loop</span>
          <code>webslides inspect {review.deck.id} {selectedSlide.id} --include screenshot,bounds,alignment,overflow --json</code>
        </div>
      </section>

      <section className="toolbar" aria-label="Review controls">
        <div>
          <p className="toolbar-label">Deck</p>
          <strong>{review.deck.title}</strong>
          <span>{review.deck.dimensions.width}x{review.deck.dimensions.height}</span>
          <p className="runtime-status">{statusMessage}</p>
        </div>
        <div className="button-row">
          {(["gallery", "scroll", "focus"] as const).map((mode) => (
            <button
              key={mode}
              className={viewMode === mode ? "button-primary" : "button-outline"}
              onClick={() => setViewMode(mode)}
            >
              {mode}
            </button>
          ))}
          <button
            className={showOverlays ? "button-primary" : "button-outline"}
            onClick={() => setShowOverlays((current) => !current)}
            aria-pressed={showOverlays}
          >
            {showOverlays ? "hide guides" : "show guides"}
          </button>
          <button className="button-outline" disabled={isBusy} onClick={() => void refreshReviewData()}>
            refresh deck
          </button>
          <button
            className="button-outline"
            disabled={isBusy}
            onClick={() => void runAction("Exporting images", () => fetchJson("/api/review/export/images"))}
          >
            export images
          </button>
        </div>
      </section>

      {viewMode === "gallery" && (
        <section className="gallery-grid" aria-label="Slide gallery">
          {review.slides.map((slide) => (
            <button
              key={slide.id}
              className="slide-card"
              onClick={() => {
                setSelectedSlideId(slide.id);
                setViewMode("focus");
              }}
            >
              <SlidePreview
                slide={slide}
                dimensions={review.deck.dimensions}
                inspection={inspectionBySlide[slide.id]}
                showOverlay={showOverlays}
              />
              <div className="slide-card-body">
                <span className="mono-label">slide {String(slide.index).padStart(2, "0")}</span>
                <h2>{slide.title}</h2>
                <p>{slide.status.warnings[0] ?? "File-backed slide loaded from the local runtime."}</p>
              </div>
            </button>
          ))}
        </section>
      )}

      {viewMode === "scroll" && (
        <section className="scroll-review" aria-label="Scrollable slide review">
          {review.slides.map((slide) => (
            <article key={slide.id} className="scroll-slide">
              <SlidePreview
                slide={slide}
                dimensions={review.deck.dimensions}
                inspection={inspectionBySlide[slide.id]}
                showOverlay={showOverlays}
              />
              <div>
                <span className="mono-label">{slide.id}</span>
                <h2>{slide.title}</h2>
                <p>{slide.status.warnings[0] ?? "Ready for visual review."}</p>
                <button className="button-outline" disabled={isBusy} onClick={() => void refreshInspection(slide.id)}>
                  refresh inspection
                </button>
              </div>
            </article>
          ))}
        </section>
      )}

      {viewMode === "focus" && (
        <section className="focus-review" aria-label="Focused slide review">
          <div className="focus-layout">
            <div className="focus-stage">
              <div className="focus-stage-header">
                <div>
                  <p className="mono-label">Slide {String(selectedSlideIndex + 1).padStart(2, "0")}</p>
                  <h2>{selectedSlide.title}</h2>
                </div>
                <div className="button-row">
                  <button
                    className="button-outline"
                    disabled={selectedSlideIndex === 0}
                    onClick={() => selectRelativeSlide(-1)}
                  >
                    previous
                  </button>
                  <button
                    className="button-outline"
                    disabled={selectedSlideIndex === review.slides.length - 1}
                    onClick={() => selectRelativeSlide(1)}
                  >
                    next
                  </button>
                </div>
              </div>
              <SlidePreview
                slide={selectedSlide}
                dimensions={review.deck.dimensions}
                inspection={inspectionBySlide[selectedSlide.id]}
                showOverlay={showOverlays}
              />
            </div>
            <aside className="inspector-panel">
              <p className="mono-label">Focused Slide</p>
              <h2>{selectedSlide.title}</h2>
              <p>{selectedSlide.status.warnings[0] ?? "This slide is loaded from the local file-backed runtime."}</p>
              <p className="overlay-note">
                Guides are inspection overlays. Blue boxes show detected DOM element bounds; red and blue
                rules show slide rulers, margins, and centerlines. They are not placement suggestions.
              </p>
              <dl>
                <div>
                  <dt>Elements</dt>
                  <dd>{inspectionBySlide[selectedSlide.id]?.elements?.length ?? 0}</dd>
                </div>
                <div>
                  <dt>Overflow</dt>
                  <dd>{inspectionBySlide[selectedSlide.id]?.overflowWarnings?.length ?? 0}</dd>
                </div>
                <div>
                  <dt>Alignment warnings</dt>
                  <dd>{inspectionBySlide[selectedSlide.id]?.alignmentWarnings?.length ?? 0}</dd>
                </div>
              </dl>
              <div className="button-row inspector-actions">
                <button
                  className="button-primary"
                  disabled={isBusy}
                  onClick={() => void refreshInspection(selectedSlide.id)}
                >
                  refresh inspection
                </button>
                <button
                  className="button-outline"
                  disabled={isBusy}
                  onClick={() =>
                    void runAction("Refreshing screenshot", () =>
                      fetchJson(`/api/review/slides/${encodeURIComponent(selectedSlide.id)}/screenshot`),
                    )
                  }
                >
                  refresh screenshot
                </button>
                <button
                  className="button-outline"
                  disabled={isBusy}
                  onClick={() => void runAction("Exporting videos", () => fetchJson("/api/review/export/videos"))}
                >
                  export videos
                </button>
              </div>
              <div className="command-list">
                <code>webslides slide:status {review.deck.id} {selectedSlide.id} --json</code>
                <code>webslides inspect {review.deck.id} {selectedSlide.id} --include screenshot,bounds,alignment,overflow --json</code>
                <code>webslides export:images {review.deck.id} --json</code>
              </div>
            </aside>
          </div>
          <nav className="focus-filmstrip" aria-label="Slide stream">
            {review.slides.map((slide, index) => (
              <button
                key={slide.id}
                className={slide.id === selectedSlide.id ? "filmstrip-card filmstrip-card-active" : "filmstrip-card"}
                onClick={() => selectSlideAt(index)}
                aria-current={slide.id === selectedSlide.id ? "true" : undefined}
              >
                <SlidePreview
                  slide={slide}
                  dimensions={review.deck.dimensions}
                  inspection={inspectionBySlide[slide.id]}
                  showOverlay={false}
                />
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{slide.title}</strong>
              </button>
            ))}
          </nav>
        </section>
      )}
    </main>
  );
}

function SlidePreview({
  slide,
  dimensions,
  inspection,
  showOverlay = false,
}: {
  slide: ReviewSlide;
  dimensions: DeckManifest["dimensions"];
  inspection?: InspectResult;
  showOverlay?: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const scale = useLockedSlideScale(viewportRef, dimensions);
  const overlayBoxes = useInspectionOverlayBoxes(inspection, showOverlay);

  return (
    <div className="preview-frame">
      <div className="preview-viewport" ref={viewportRef}>
        <div
          className="preview-slide"
          style={
            {
              "--preview-scale": scale,
              width: `${dimensions.width}px`,
              height: `${dimensions.height}px`,
            } as React.CSSProperties
          }
        >
          <iframe title={slide.title} src={slide.routeUrl} />
          {showOverlay && <AlignmentOverlay boxes={overlayBoxes} />}
        </div>
      </div>
    </div>
  );
}

function useLockedSlideScale(viewportRef: React.RefObject<HTMLDivElement | null>, dimensions: DeckManifest["dimensions"]) {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }

    const updateScale = () => {
      const rect = viewport.getBoundingClientRect();
      setScale(Math.min(rect.width / dimensions.width, rect.height / dimensions.height));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [dimensions.height, dimensions.width, viewportRef]);

  return scale;
}

function useInspectionOverlayBoxes(inspection: InspectResult | undefined, enabled: boolean): OverlayBox[] {
  return useMemo(() => {
    if (!enabled) {
      return [];
    }
    return (
      inspection?.elements?.map((element) => ({
        id: element.id,
        left: element.bounds.left,
        top: element.bounds.top,
        width: element.bounds.width,
        height: element.bounds.height,
      })) ?? []
    );
  }, [enabled, inspection]);
}

function AlignmentOverlay({ boxes }: { boxes: OverlayBox[] }) {
  return (
    <div className="alignment-overlay" aria-hidden="true">
      <span className="guide guide-left" />
      <span className="guide guide-right" />
      <span className="guide guide-center" />
      <span className="ruler ruler-top" />
      <span className="ruler ruler-left" />
      {boxes.map((box) => (
        <span
          key={box.id}
          className="bounds-box"
          style={{
            left: `${box.left}px`,
            top: `${box.top}px`,
            width: `${box.width}px`,
            height: `${box.height}px`,
          }}
        />
      ))}
    </div>
  );
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const payload = (await response.json()) as T | { error?: string };
  if (!response.ok) {
    const message =
      typeof payload === "object" && payload && "error" in payload && payload.error
        ? payload.error
        : `Request failed: ${response.status}`;
    throw new Error(message);
  }
  return payload as T;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
