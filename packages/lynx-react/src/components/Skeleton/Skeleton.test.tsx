import "@testing-library/jest-dom";
import { createRef } from "@lynx-js/react";
import { render } from "@lynx-js/react/testing-library";
import type { NodesRef } from "@lynx-js/types";
import { vars } from "@seed-design/lynx-css/vars";
import { describe, expect, it } from "@rstest/core";

import { Skeleton, type SkeletonProps } from "./Skeleton";

function getRenderedRoot() {
  const root = elementTree.root;

  if (!root) {
    throw new Error("Expected Lynx render root to exist.");
  }

  return root;
}

function getSkeletonRoot() {
  const root = getRenderedRoot().querySelector<HTMLElement>(".seed-skeleton__root");

  if (!root) {
    throw new Error("Expected Skeleton root to exist.");
  }

  return root;
}

describe("Skeleton", () => {
  it("applies radius and tone variants and preserves user className", () => {
    render(<Skeleton className="custom-skeleton" radius="full" tone="magic" />);

    const root = getSkeletonRoot();
    const shimmer = root.querySelector<HTMLElement>(".seed-skeleton__shimmer");

    expect(root).toHaveClass("custom-skeleton");
    expect(root).toHaveClass("seed-skeleton__root--radius_full");
    expect(root).toHaveClass("seed-skeleton__root--tone_magic");
    expect(shimmer).toHaveClass("seed-skeleton__shimmer--tone_magic");
  });

  it("preserves width, height, style, and decorative accessibility semantics", () => {
    render(<Skeleton width="48px" height="16px" style={{ opacity: 0.5 }} />);

    const root = getSkeletonRoot();
    const shimmer = root.querySelector<HTMLElement>(".seed-skeleton__shimmer");

    expect(root).toHaveStyle({ width: "48px", height: "16px", opacity: "0.5" });
    expect(root).toHaveAttribute("accessibility-elements-hidden", "true");
    expect(shimmer).toHaveAttribute("accessibility-elements-hidden", "true");
  });

  it.each(["t4", "t4Static"] as const)("resolves height lineHeight.%s", (token) => {
    render(<Skeleton height={`lineHeight.${token}`} />);

    expect(getSkeletonRoot().style.height).toBe(vars.$lineHeight[token]);
  });

  it.each([
    ["x4", vars.$dimension.x4],
    ["24px", "24px"],
  ])("preserves existing height %s", (height, expected) => {
    render(<Skeleton height={height} />);

    expect(getSkeletonRoot().style.height).toBe(expected);
  });

  it("lets user style override width and height props and forwards ref to the root", () => {
    const ref = createRef<NodesRef>();

    render(<Skeleton ref={ref} width="x8" height="lineHeight.t4" style={{ height: "32px" }} />);

    const { style } = getSkeletonRoot();
    expect(style.width).toBe(vars.$dimension.x8);
    expect(style.height).toBe("32px");
    expect(ref.current).not.toBeNull();
  });

  it("exposes native view props while keeping children unsupported", () => {
    type HasId = "id" extends keyof SkeletonProps ? true : false;
    type HasBindtap = "bindtap" extends keyof SkeletonProps ? true : false;
    type HasChildren = "children" extends keyof SkeletonProps ? true : false;
    const assertions: [HasId, HasBindtap, HasChildren] = [true, true, false];
    expect(assertions).toEqual([true, true, false]);
  });

  it("lets native props override decorative accessibility defaults", () => {
    render(<Skeleton accessibility-elements-hidden={false} />);

    expect(getSkeletonRoot()).toHaveAttribute("accessibility-elements-hidden", "false");
  });

  it("tags the root with the drawn Rootage variant axes", () => {
    render(<Skeleton />);
    expect(getSkeletonRoot()).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:Skeleton;radius=8;tone=neutral",
    );
  });
});
