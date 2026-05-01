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
  const [viewMode, setViewMode] = useState<ViewMode>("focus");
  const [review, setReview] = useState<ReviewPayload | null>(null);
  const [selectedSlideId, setSelectedSlideId] = useState<string | null>(null);
  const [showOverlays, setShowOverlays] = useState(false);
  const [inspectionBySlide, setInspectionBySlide] = useState<Record<string, InspectResult>>({});
  const [statusMessage, setStatusMessage] = useState("Loading local deck runtime...");
  const [isBusy, setIsBusy] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    refreshReviewData().catch((error: unknown) => setStatusMessage(errorMessage(error)));
  }, []);

  async function refreshReviewData() {
    const payload = await fetchJson<ReviewPayload>("/api/review/deck");
    setReview(payload);
    setSelectedSlideId((current) => current ?? payload.slides[0]?.id ?? null);
    setRefreshToken((current) => current + 1);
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
        <section className="review-header">
          <div>
            <p className="mono-label">Webslides Review</p>
            <h1>Loading deck</h1>
            <p className="runtime-status">{statusMessage}</p>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="review-header" aria-label="Review controls">
        <div className="deck-summary">
          <p className="mono-label">Webslides Review</p>
          <h1>{review.deck.title}</h1>
          <span>{review.slides.length} slides / {review.deck.dimensions.width}x{review.deck.dimensions.height}</span>
        </div>
        <div className="view-switcher" aria-label="View mode">
          {(["focus", "scroll", "gallery"] as const).map((mode) => (
            <button
              key={mode}
              className={viewMode === mode ? "view-button view-button-active" : "view-button"}
              onClick={() => setViewMode(mode)}
              aria-pressed={viewMode === mode}
            >
              <Icon name={mode} />
              {mode}
            </button>
          ))}
        </div>
        <div className="header-actions">
          <button
            className={showOverlays ? "icon-button icon-button-active" : "icon-button"}
            onClick={() => setShowOverlays((current) => !current)}
            aria-pressed={showOverlays}
            aria-label={showOverlays ? "Hide guides" : "Show guides"}
            title={showOverlays ? "Hide guides" : "Show guides"}
          >
            <Icon name="guides" />
          </button>
          <button
            className="icon-button"
            disabled={isBusy}
            onClick={() => void refreshReviewData()}
            aria-label="Refresh deck"
            title="Refresh deck"
          >
            <Icon name="refresh" />
          </button>
          <button
            className="icon-button"
            disabled={isBusy}
            onClick={() => void runAction("Exporting images", () => fetchJson("/api/review/export/images"))}
            aria-label="Export images"
            title="Export images"
          >
            <Icon name="download" />
          </button>
        </div>
      </header>
      <p className="runtime-status review-status">{statusMessage}</p>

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
                refreshToken={refreshToken}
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
                refreshToken={refreshToken}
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
                    className="icon-button"
                    disabled={selectedSlideIndex === 0}
                    onClick={() => selectRelativeSlide(-1)}
                    aria-label="Previous slide"
                    title="Previous slide"
                  >
                    <Icon name="previous" />
                  </button>
                  <button
                    className="icon-button"
                    disabled={selectedSlideIndex === review.slides.length - 1}
                    onClick={() => selectRelativeSlide(1)}
                    aria-label="Next slide"
                    title="Next slide"
                  >
                    <Icon name="next" />
                  </button>
                </div>
              </div>
              <SlidePreview
                slide={selectedSlide}
                dimensions={review.deck.dimensions}
                inspection={inspectionBySlide[selectedSlide.id]}
                refreshToken={refreshToken}
                showOverlay={showOverlays}
              />
            </div>
            <aside className="inspector-panel">
              <div className="inspector-heading">
                <p className="mono-label">Focused Slide</p>
                <h2>{selectedSlide.title}</h2>
                <span>{selectedSlide.status.warnings[0] ?? "Ready"}</span>
              </div>
              <dl className="metric-list">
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
              <div className="inspector-actions">
                <button
                  className="action-tile"
                  disabled={isBusy}
                  onClick={() => void refreshInspection(selectedSlide.id)}
                  title="Refresh inspection"
                >
                  <Icon name="inspect" />
                  <span>Inspect</span>
                </button>
                <button
                  className="action-tile"
                  disabled={isBusy}
                  onClick={() =>
                    void runAction("Refreshing screenshot", () =>
                      fetchJson(`/api/review/slides/${encodeURIComponent(selectedSlide.id)}/screenshot`),
                    )
                  }
                  title="Refresh screenshot"
                >
                  <Icon name="capture" />
                  <span>Shot</span>
                </button>
                <button
                  className="action-tile"
                  disabled={isBusy}
                  onClick={() => void runAction("Exporting videos", () => fetchJson("/api/review/export/videos"))}
                  title="Export videos"
                >
                  <Icon name="video" />
                  <span>Video</span>
                </button>
              </div>
              <details className="agent-command-details">
                <summary>Agent commands</summary>
                <div className="command-list">
                  <code>webslides slide:status {review.deck.id} {selectedSlide.id} --json</code>
                  <code>webslides inspect {review.deck.id} {selectedSlide.id} --include screenshot,bounds,alignment,overflow --json</code>
                  <code>webslides export:images {review.deck.id} --json</code>
                </div>
              </details>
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
                  refreshToken={refreshToken}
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
  refreshToken,
  showOverlay = false,
}: {
  slide: ReviewSlide;
  dimensions: DeckManifest["dimensions"];
  inspection?: InspectResult;
  refreshToken: number;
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
          <iframe title={slide.title} src={`${slide.routeUrl}?review=${refreshToken}`} />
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

function Icon({
  name,
}: {
  name:
    | "capture"
    | "download"
    | "focus"
    | "gallery"
    | "guides"
    | "inspect"
    | "next"
    | "previous"
    | "refresh"
    | "scroll"
    | "video";
}) {
  const paths: Record<typeof name, React.ReactNode> = {
    capture: (
      <>
        <rect x="4" y="7" width="16" height="11" rx="2" />
        <path d="M8 7l1.5-2h5L16 7" />
        <circle cx="12" cy="12.5" r="2.5" />
      </>
    ),
    download: (
      <>
        <path d="M12 4v10" />
        <path d="M8 10l4 4 4-4" />
        <path d="M5 19h14" />
      </>
    ),
    focus: (
      <>
        <rect x="5" y="5" width="14" height="14" rx="2" />
        <path d="M9 12h6" />
      </>
    ),
    gallery: (
      <>
        <rect x="4" y="4" width="7" height="7" rx="1" />
        <rect x="13" y="4" width="7" height="7" rx="1" />
        <rect x="4" y="13" width="7" height="7" rx="1" />
        <rect x="13" y="13" width="7" height="7" rx="1" />
      </>
    ),
    guides: (
      <>
        <path d="M12 3v18" />
        <path d="M3 12h18" />
        <rect x="6" y="6" width="12" height="12" rx="1" />
      </>
    ),
    inspect: (
      <>
        <circle cx="11" cy="11" r="6" />
        <path d="M16 16l4 4" />
        <path d="M8.5 11h5" />
      </>
    ),
    next: <path d="M9 5l7 7-7 7" />,
    previous: <path d="M15 5l-7 7 7 7" />,
    refresh: (
      <>
        <path d="M19 8a7 7 0 0 0-12-3l-2 2" />
        <path d="M5 4v5h5" />
        <path d="M5 16a7 7 0 0 0 12 3l2-2" />
        <path d="M19 20v-5h-5" />
      </>
    ),
    scroll: (
      <>
        <rect x="6" y="4" width="12" height="16" rx="2" />
        <path d="M9 8h6" />
        <path d="M9 12h6" />
        <path d="M9 16h4" />
      </>
    ),
    video: (
      <>
        <rect x="4" y="7" width="12" height="10" rx="2" />
        <path d="M16 11l4-3v8l-4-3" />
      </>
    ),
  };

  return (
    <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true">
      {paths[name]}
    </svg>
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
