import { describe, expect, it } from "vitest";
import type { ElementInspection } from "../src/types";
import { distancesToEdges, findAlignmentWarnings, findOverflowWarnings } from "../src/services/geometry";

describe("geometry helpers", () => {
  it("computes distances in slide-space pixels", () => {
    const distances = distancesToEdges(
      { x: 100, y: 80, top: 80, right: 500, bottom: 280, left: 100, width: 400, height: 200 },
      { width: 1920, height: 1080 },
    );

    expect(distances).toEqual({ top: 80, right: 1420, bottom: 800, left: 100 });
  });

  it("detects overflow outside slide bounds", () => {
    const warnings = findOverflowWarnings(
      [
        element("safe", { x: 0, y: 0, top: 0, right: 100, bottom: 100, left: 0, width: 100, height: 100 }),
        element("overflow", { x: 1880, y: 0, top: 0, right: 1940, bottom: 100, left: 1880, width: 60, height: 100 }),
      ],
      { width: 1920, height: 1080 },
    );

    expect(warnings).toHaveLength(1);
    expect(warnings[0].elementId).toBe("overflow");
  });

  it("flags near-miss alignment", () => {
    const warnings = findAlignmentWarnings([
      element("a", { x: 100, y: 100, top: 100, right: 300, bottom: 200, left: 100, width: 200, height: 100 }),
      element("b", { x: 103, y: 400, top: 400, right: 303, bottom: 500, left: 103, width: 200, height: 100 }),
    ]);

    expect(warnings.some((warning) => warning.axis === "x")).toBe(true);
  });
});

function element(id: string, bounds: ElementInspection["bounds"]): ElementInspection {
  return {
    id,
    tagName: "div",
    selector: `#${id}`,
    bounds,
  };
}
