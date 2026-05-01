import type {
  AlignmentWarning,
  DOMRectLike,
  ElementInspection,
  OverflowWarning,
  SlideDimensions,
} from "../types";

export function distancesToEdges(bounds: DOMRectLike, dimensions: SlideDimensions) {
  return {
    top: round(bounds.top),
    right: round(dimensions.width - bounds.right),
    bottom: round(dimensions.height - bounds.bottom),
    left: round(bounds.left),
  };
}

export function findOverflowWarnings(
  elements: ElementInspection[],
  dimensions: SlideDimensions,
): OverflowWarning[] {
  return elements
    .filter((element) => {
      const { bounds } = element;
      return bounds.left < 0 || bounds.top < 0 || bounds.right > dimensions.width || bounds.bottom > dimensions.height;
    })
    .map((element) => ({
      elementId: element.id,
      bounds: element.bounds,
      message: `Element ${element.selector} overflows the slide bounds.`,
    }));
}

export function findAlignmentWarnings(elements: ElementInspection[], threshold = 4): AlignmentWarning[] {
  const warnings: AlignmentWarning[] = [];
  const axes = [
    ["x", (element: ElementInspection) => element.bounds.left],
    ["y", (element: ElementInspection) => element.bounds.top],
    ["centerX", (element: ElementInspection) => element.bounds.left + element.bounds.width / 2],
    ["centerY", (element: ElementInspection) => element.bounds.top + element.bounds.height / 2],
  ] as const;

  for (const [axis, getter] of axes) {
    const sorted = [...elements]
      .map((element) => ({ element, value: getter(element) }))
      .sort((a, b) => a.value - b.value);

    for (let index = 0; index < sorted.length - 1; index += 1) {
      const current = sorted[index];
      const next = sorted[index + 1];
      const delta = Math.abs(current.value - next.value);
      if (delta > 0 && delta <= threshold) {
        warnings.push({
          axis,
          value: round((current.value + next.value) / 2),
          elementIds: [current.element.id, next.element.id],
          message: `Elements are within ${round(delta)}px on ${axis}; consider exact alignment.`,
        });
      }
    }
  }

  return warnings;
}

export function round(value: number): number {
  return Math.round(value * 100) / 100;
}
