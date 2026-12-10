import "@testing-library/jest-dom";
import { fireEvent, getQueriesForElement, render } from "@lynx-js/react/testing-library";
import { describe, expect, it, rs } from "@rstest/core";

import { ContextualFloatingButton } from "./ContextualFloatingButton";

function getRenderedRoot() {
  const root = elementTree.root;

  if (!root) {
    throw new Error("Expected Lynx render root to exist.");
  }

  return root;
}

function getContextualFloatingButtonRoot() {
  const root = getRenderedRoot();

  if (root.classList.contains("seed-contextual-floating-button__root")) return root;

  const button = root.querySelector<HTMLElement>(".seed-contextual-floating-button__root");

  if (!button) {
    throw new Error("Expected ContextualFloatingButton root to exist.");
  }

  return button;
}

describe("ContextualFloatingButton", () => {
  it("preserves its label under the loading indicator while blocking taps", () => {
    const onTap = rs.fn();

    render(
      <ContextualFloatingButton loading bindtap={onTap}>
        저장하기
      </ContextualFloatingButton>,
    );

    const root = getContextualFloatingButtonRoot();

    expect(getQueriesForElement(getRenderedRoot()).getByText("저장하기")).toBeInTheDocument();
    expect(root.querySelector(".seed-progress-circle__root")).toBeInTheDocument();

    fireEvent.tap(root);

    expect(onTap).not.toHaveBeenCalled();
  });

  it("taps normally again after loading ends", () => {
    const onTap = rs.fn();

    const { rerender } = render(
      <ContextualFloatingButton loading bindtap={onTap}>
        저장하기
      </ContextualFloatingButton>,
    );

    fireEvent.tap(getContextualFloatingButtonRoot());
    expect(onTap).not.toHaveBeenCalled();

    rerender(<ContextualFloatingButton bindtap={onTap}>저장하기</ContextualFloatingButton>);

    const root = getContextualFloatingButtonRoot();
    expect(root.querySelector(".seed-progress-circle__root")).not.toBeInTheDocument();
    fireEvent.tap(root);

    expect(onTap).toHaveBeenCalledTimes(1);
    expect(root).toHaveAttribute("accessibility-traits", "button");
  });

  it("blocks taps and exposes disabled accessibility state when disabled", () => {
    const onTap = rs.fn();

    render(
      <ContextualFloatingButton disabled bindtap={onTap}>
        저장하기
      </ContextualFloatingButton>,
    );

    const root = getContextualFloatingButtonRoot();
    fireEvent.tap(root);

    expect(onTap).not.toHaveBeenCalled();
    expect(root).toHaveAttribute("accessibility-traits", "disabled");
  });

  it("tags the root with the drawn variant axes and lets a consumer tag win", () => {
    const { rerender } = render(<ContextualFloatingButton>저장하기</ContextualFloatingButton>);

    expect(getContextualFloatingButtonRoot()).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:ContextualFloatingButton;variant=solid;layout=withText",
    );

    rerender(
      <ContextualFloatingButton ios-platform-accessibility-id="save-draft">
        저장하기
      </ContextualFloatingButton>,
    );

    expect(getContextualFloatingButtonRoot()).toHaveAttribute(
      "ios-platform-accessibility-id",
      "save-draft",
    );
  });
});
