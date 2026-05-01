import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { sampleDeck, sampleInspection } from "./sampleReviewData";
import "./styles.css";

type ViewMode = "gallery" | "scroll" | "focus";
type OverlayBox = {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
};

function App() {
  const [viewMode, setViewMode] = useState<ViewMode>("gallery");
  const [selectedSlideId, setSelectedSlideId] = useState(sampleDeck.slides[0].id);
  const [showOverlays, setShowOverlays] = useState(false);
  const selectedSlide = useMemo(
    () => sampleDeck.slides.find((slide) => slide.id === selectedSlideId) ?? sampleDeck.slides[0],
    [selectedSlideId],
  );

  return (
    <main className="app-shell">
      <section className="hero-panel">
        <div>
          <p className="mono-label">Webslides Review</p>
          <h1>Inspect slide decks as browser-native compositions.</h1>
        </div>
        <div className="agent-card">
          <span>Agent loop</span>
          <code>npm run cli -- inspect sample-showcase agent-first-canvas --json</code>
        </div>
      </section>

      <section className="toolbar" aria-label="Review controls">
        <div>
          <p className="toolbar-label">Deck</p>
          <strong>{sampleDeck.title}</strong>
          <span>{sampleDeck.dimensions.width}x{sampleDeck.dimensions.height}</span>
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
        </div>
      </section>

      {viewMode === "gallery" && (
        <section className="gallery-grid" aria-label="Slide gallery">
          {sampleDeck.slides.map((slide, index) => (
            <button
              key={slide.id}
              className="slide-card"
              onClick={() => {
                setSelectedSlideId(slide.id);
                setViewMode("focus");
              }}
            >
              <SlidePreview title={slide.title} index={index + 1} />
              <div className="slide-card-body">
                <span className="mono-label">{slide.eyebrow}</span>
                <h2>{slide.title}</h2>
                <p>{slide.description}</p>
              </div>
            </button>
          ))}
        </section>
      )}

      {viewMode === "scroll" && (
        <section className="scroll-review" aria-label="Scrollable slide review">
          {sampleDeck.slides.map((slide, index) => (
            <article key={slide.id} className="scroll-slide">
              <SlidePreview title={slide.title} index={index + 1} showOverlay={showOverlays} />
              <div>
                <span className="mono-label">{slide.status}</span>
                <h2>{slide.title}</h2>
                <p>{slide.description}</p>
              </div>
            </article>
          ))}
        </section>
      )}

      {viewMode === "focus" && (
        <section className="focus-layout">
          <div className="focus-stage">
            <SlidePreview title={selectedSlide.title} index={1} showOverlay={showOverlays} />
          </div>
          <aside className="inspector-panel">
            <p className="mono-label">Focused Slide</p>
            <h2>{selectedSlide.title}</h2>
            <p>{selectedSlide.description}</p>
            <p className="overlay-note">
              Guides are inspection overlays. Blue boxes show detected DOM element bounds; red and blue
              rules show slide rulers, margins, and centerlines. They are not placement suggestions.
            </p>
            <dl>
              <div>
                <dt>Elements</dt>
                <dd>{sampleInspection.elements?.length ?? 0}</dd>
              </div>
              <div>
                <dt>Overflow</dt>
                <dd>{sampleInspection.overflowWarnings?.length ?? 0}</dd>
              </div>
              <div>
                <dt>Alignment warnings</dt>
                <dd>{sampleInspection.alignmentWarnings?.length ?? 0}</dd>
              </div>
            </dl>
            <div className="command-list">
              <code>npm run cli -- screenshot {sampleDeck.id} {selectedSlide.id} --thumbnail --json</code>
              <code>npm run cli -- export:images {sampleDeck.id} --json</code>
              <code>npm run cli -- export:video {sampleDeck.id} {selectedSlide.id} --json</code>
            </div>
          </aside>
        </section>
      )}
    </main>
  );
}

function SlidePreview({ title, index, showOverlay = false }: { title: string; index: number; showOverlay?: boolean }) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const slideRef = useRef<HTMLDivElement | null>(null);
  const scale = useLockedSlideScale(viewportRef);
  const overlayBoxes = useRenderedOverlayBoxes(slideRef, showOverlay);

  return (
    <div className="preview-frame">
      <div className="preview-viewport" ref={viewportRef}>
        <div className="preview-slide" ref={slideRef} style={{ "--preview-scale": scale } as React.CSSProperties}>
          <span className="preview-index">{String(index).padStart(2, "0")}</span>
          <div className="preview-copy" data-inspect="copy-block">
            <p className="mono-label">1920x1080 HTML</p>
            <h3 data-inspect="title">{title}</h3>
          </div>
          <div className="preview-media" data-inspect="media-card" />
          {showOverlay && <AlignmentOverlay boxes={overlayBoxes} />}
        </div>
      </div>
    </div>
  );
}

function useLockedSlideScale(viewportRef: React.RefObject<HTMLDivElement | null>) {
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) {
      return;
    }

    const updateScale = () => {
      const rect = viewport.getBoundingClientRect();
      setScale(Math.min(rect.width / sampleDeck.dimensions.width, rect.height / sampleDeck.dimensions.height));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [viewportRef]);

  return scale;
}

function useRenderedOverlayBoxes(slideRef: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  const [boxes, setBoxes] = useState<OverlayBox[]>([]);

  useLayoutEffect(() => {
    const slide = slideRef.current;
    if (!slide || !enabled) {
      setBoxes([]);
      return;
    }

    const updateBoxes = () => {
      const slideRect = slide.getBoundingClientRect();
      const scale = slideRect.width / sampleDeck.dimensions.width;
      const inspectedElements = Array.from(slide.querySelectorAll<HTMLElement>("[data-inspect]"));

      setBoxes(
        inspectedElements.map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            id: element.dataset.inspect ?? element.tagName.toLowerCase(),
            left: (rect.left - slideRect.left) / scale,
            top: (rect.top - slideRect.top) / scale,
            width: rect.width / scale,
            height: rect.height / scale,
          };
        }),
      );
    };

    updateBoxes();
    const observer = new ResizeObserver(updateBoxes);
    observer.observe(slide);
    for (const element of Array.from(slide.querySelectorAll("[data-inspect]"))) {
      observer.observe(element);
    }

    return () => observer.disconnect();
  }, [enabled, slideRef]);

  return boxes;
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

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
