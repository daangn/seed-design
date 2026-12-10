import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import {
  ProgressCircleRange,
  ProgressCircleRoot,
  ProgressCircleTrack,
  type ProgressCircleRootProps,
} from "./ProgressCircle";

afterEach(() => {
  document.body.replaceChildren();
});

function renderProgress(props: ProgressCircleRootProps) {
  const { getByRole } = render(
    <ProgressCircleRoot {...props}>
      <ProgressCircleTrack />
      <ProgressCircleRange data-testid="range" />
    </ProgressCircleRoot>,
  );

  return getByRole("progressbar");
}

describe("ProgressCircle", () => {
  it("uses the default 0–100 range", () => {
    const root = renderProgress({ value: 40 });

    expect(root).toHaveAttribute("aria-valuemin", "0");
    expect(root).toHaveAttribute("aria-valuemax", "100");
    expect(root).toHaveAttribute("aria-valuenow", "40");
    expect(root).toHaveAttribute("aria-valuetext", "40 percent");
  });

  it("follows custom minValue and maxValue", () => {
    const root = renderProgress({ value: 15, minValue: 10, maxValue: 20 });

    expect(root).toHaveAttribute("aria-valuemin", "10");
    expect(root).toHaveAttribute("aria-valuemax", "20");
    expect(root).toHaveAttribute("aria-valuenow", "15");
    expect(root).toHaveAttribute("aria-valuetext", "50 percent");
    expect(document.querySelector("[data-testid='range']")).toHaveStyle({ "--percent": "50" });
  });

  it("is complete at a custom maxValue", () => {
    const root = renderProgress({ value: 20, minValue: 10, maxValue: 20 });

    expect(root).toHaveAttribute("data-progress-state", "complete");
    expect(root).toHaveAttribute("aria-valuetext", "100 percent");
  });

  it("is indeterminate without a value", () => {
    const root = renderProgress({ minValue: 10, maxValue: 20 });

    expect(root).not.toHaveAttribute("aria-valuenow");
    expect(root).toHaveAttribute("aria-valuetext", "loading...");
    expect(root).toHaveAttribute("data-progress-state", "indeterminate");
  });
});
