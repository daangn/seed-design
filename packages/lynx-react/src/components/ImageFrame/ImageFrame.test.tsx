import "@testing-library/jest-dom";
import * as React from "@lynx-js/react";
import type { MainThread } from "@lynx-js/types";
import type { LynxIconElementProps } from "../../types";
import { fireEvent, render } from "@lynx-js/react/testing-library";
import { describe, expect, it, vi } from "vitest";
import {
  ImageFrame,
  ImageFrameFloater,
  ImageFrameIndicator,
  ImageFrameIcon,
  ImageFrameReactionButton,
} from "./ImageFrame";
import { heartFillSource, heartLineSource } from "./heart-assets";
import { Float } from "../Float";

vi.mock("@lynx-js/react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@lynx-js/react")>();
  return { ...actual, runOnMainThread: () => () => undefined };
});

const TestIcon = React.forwardRef<MainThread.Element, LynxIconElementProps>((props, ref) => (
  <image {...props} {...(ref ? { "main-thread:ref": ref } : {})} />
));
TestIcon.displayName = "TestIcon";

function query(selector: string) {
  const root = elementTree.root;
  const element = root?.matches(selector) ? root : root?.querySelector(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element as HTMLElement;
}

function styleProperty(element: HTMLElement, property: string) {
  // The Lynx test environment uses __AddInlineStyle -> style[key], including CSS variables.
  return (
    element.style.getPropertyValue(property) ||
    (element.style as unknown as Record<string, string>)[property]
  );
}

function nativeEvent(element: HTMLElement, name: string) {
  fireEvent(element, new Event(`bindEvent:${name}`));
}

describe("ImageFrame", () => {
  it("composes Float on the same node and keeps generic Float independent of image insets", () => {
    render(
      <ImageFrame src="photo.png" alt="Photo" bleedX="safeArea">
        <ImageFrameFloater placement="bottom-end" data-testid="image-floater">
          <text>Badge</text>
        </ImageFrameFloater>
        <Float placement="bottom-end" data-testid="generic-float">
          <text>Content</text>
        </Float>
      </ImageFrame>,
    );
    const imageFloater = query('[data-testid="image-floater"]');
    const genericFloat = query('[data-testid="generic-float"]');
    expect(imageFloater).toHaveClass("seed-float", "seed-image-frame__floater");
    expect(imageFloater.querySelector(".seed-float")).toBeNull();
    expect(styleProperty(imageFloater, "--seed-image-frame-offset-x")).toBe(
      "var(--seed-dimension-x1_5)",
    );
    expect(styleProperty(imageFloater, "--seed-image-frame-offset-y")).toBe(
      "var(--seed-dimension-x1_5)",
    );
    expect(genericFloat).not.toHaveClass("seed-image-frame__floater");
    expect(styleProperty(genericFloat, "--seed-float-offset-x")).toBe("0px");
    expect(styleProperty(genericFloat, "--seed-float-offset-y")).toBe("0px");
  });
  it("tracks each safe-area bleed edge and resets inset inheritance for nested frames", () => {
    const { rerender } = render(
      <ImageFrame src="outer.png" alt="Outer" bleed="safeArea" bleedLeft={0} data-testid="outer">
        <ImageFrame src="inner.png" alt="Inner" data-testid="inner" />
      </ImageFrame>,
    );
    expect(styleProperty(query('[data-testid="outer"]'), "--seed-image-frame-safe-area-left")).toBe(
      "0px",
    );
    expect(
      styleProperty(query('[data-testid="outer"]'), "--seed-image-frame-safe-area-right"),
    ).toBe("var(--seed-safe-area-right)");
    expect(styleProperty(query('[data-testid="inner"]'), "--seed-image-frame-safe-area-left")).toBe(
      "0px",
    );
    expect(
      styleProperty(query('[data-testid="inner"]'), "--seed-image-frame-safe-area-right"),
    ).toBe("0px");

    rerender(<ImageFrame src="outer.png" alt="Outer" bleedX="12px" data-testid="outer" />);
    expect(styleProperty(query('[data-testid="outer"]'), "--seed-image-frame-safe-area-left")).toBe(
      "0px",
    );
    expect(
      styleProperty(query('[data-testid="outer"]'), "--seed-image-frame-safe-area-right"),
    ).toBe("0px");
  });

  it("preserves explicit caller margin overrides when bleeding into the safe area", () => {
    render(
      <ImageFrame src="photo.png" alt="Photo" bleedX="safeArea" style={{ marginLeft: "8px" }} />,
    );
    expect(query(".seed-image-frame__root").style.marginLeft).toBe("8px");
  });

  it("supports the shared Box margin and bleed contract", () => {
    const { rerender } = render(<ImageFrame src="photo.png" alt="Photo" mx="x2" ml="auto" />);
    expect(query(".seed-image-frame__root").style.marginRight).toBe("var(--seed-dimension-x2)");
    expect(query(".seed-image-frame__root").style.marginLeft).toBe("auto");
    expect(query(".seed-image-frame__root")).not.toHaveAttribute("mx");

    rerender(<ImageFrame src="photo.png" alt="Photo" bleedX="12px" />);
    expect(query(".seed-image-frame__root").style.marginLeft).toBe("calc(-12px)");
    expect(query(".seed-image-frame__root").style.marginRight).toBe("calc(-12px)");
    expect(query(".seed-image-frame__root")).not.toHaveAttribute("bleedX");

    // 타입 검사만 한다.
    // @ts-expect-error margin and bleed props both resolve to margin-*.
    void (<ImageFrame src="photo.png" alt="Photo" m="x2" bleed="12px" />);
  });
  it("hides decorative icons by default and accepts explicit accessibility semantics", () => {
    const { rerender } = render(<ImageFrameIcon svg={<TestIcon />} />);
    expect(query(".seed-image-frame-icon")).toHaveAttribute(
      "accessibility-elements-hidden",
      "true",
    );

    rerender(
      <ImageFrameIcon
        svg={<TestIcon />}
        accessibility-elements-hidden={false}
        accessibility-element
        accessibility-label="동영상"
      />,
    );
    const icon = query(".seed-image-frame-icon");
    expect(icon).toHaveAttribute("accessibility-elements-hidden", "false");
    expect(icon).toHaveAttribute("accessibility-element", "true");
    expect(icon).toHaveAttribute("accessibility-label", "동영상");
  });

  it("centers the default floater without adding edge inset, preserving explicit offsets", () => {
    const { rerender } = render(
      <ImageFrameFloater placement="middle-center">
        <text>+</text>
      </ImageFrameFloater>,
    );
    expect(styleProperty(query(".seed-image-frame__floater"), "--seed-image-frame-offset-x")).toBe(
      "0px",
    );
    expect(styleProperty(query(".seed-image-frame__floater"), "--seed-image-frame-offset-y")).toBe(
      "0px",
    );
    rerender(
      <ImageFrameFloater placement="top-center" offsetX="12px">
        <text>+</text>
      </ImageFrameFloater>,
    );
    expect(styleProperty(query(".seed-image-frame__floater"), "--seed-image-frame-offset-x")).toBe(
      "12px",
    );
    expect(styleProperty(query(".seed-image-frame__floater"), "--seed-image-frame-offset-y")).toBe(
      "var(--seed-dimension-x1_5)",
    );
  });

  it("keeps an image mounted under its fallback, then removes only fallback on load", () => {
    const onLoad = vi.fn();
    const onStatus = vi.fn();
    render(
      <ImageFrame
        src="a.jpg"
        alt="Landscape"
        width="120px"
        fallback={<text>Loading</text>}
        bindload={onLoad}
        onLoadingStatusChange={onStatus}
      >
        <ImageFrameFloater placement="bottom-end">
          <ImageFrameIndicator>+9</ImageFrameIndicator>
        </ImageFrameFloater>
      </ImageFrame>,
    );
    const image = query("image");
    expect(image).toHaveAttribute("src", "a.jpg");
    expect(image).toHaveAttribute("mode", "aspectFill");
    expect(image).toHaveAttribute("accessibility-label", "Landscape");
    expect(query(".seed-image-frame__fallback")).toHaveTextContent("Loading");
    expect(styleProperty(query(".seed-image-frame__root"), "--seed-image-frame-ratio")).toBe(
      String(4 / 3),
    );
    nativeEvent(image, "load");
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(onStatus).toHaveBeenLastCalledWith("loaded");
    expect(elementTree.root?.querySelector(".seed-image-frame__fallback")).toBeNull();
    expect(query(".seed-image-frame-indicator__label")).toHaveTextContent("+9");
  });

  it("restores fallback for a new src and ignores events from the previous native image", () => {
    const onError = vi.fn();
    const { rerender } = render(
      <ImageFrame src="a.jpg" alt="Photo" fallback={<text>Fallback</text>} />,
    );
    const previous = query("image");
    nativeEvent(previous, "load");
    rerender(
      <ImageFrame src="b.jpg" alt="Photo" fallback={<text>Fallback</text>} binderror={onError} />,
    );
    const current = query("image");
    expect(current).not.toBe(previous);
    nativeEvent(previous, "load");
    expect(query(".seed-image-frame__fallback")).toHaveTextContent("Fallback");
    nativeEvent(current, "error");
    expect(onError).toHaveBeenCalledTimes(1);
    expect(query(".seed-image-frame__fallback")).toHaveTextContent("Fallback");
  });

  it("supports decorative images, caller layout, radius and stroke without losing overlay children", () => {
    render(
      <ImageFrame
        src=""
        alt=""
        ratio={1}
        borderRadius="r1"
        stroke
        className="custom"
        style={{ width: "80px" }}
      >
        <text>Overlay</text>
      </ImageFrame>,
    );
    expect(query(".seed-image-frame__root")).toHaveClass("custom");
    expect(query(".seed-image-frame__root").style.width).toBe("80px");
    expect(styleProperty(query(".seed-image-frame__root"), "--seed-image-frame-ratio")).toBe("1");
    expect(styleProperty(query(".seed-image-frame__root"), "--seed-image-frame-radius")).toBe(
      "var(--seed-radius-r1)",
    );
    expect(query(".seed-image-frame__stroke")).toBeInTheDocument();
    expect(query("image")).toHaveAttribute("accessibility-element", "false");
    expect(query(".seed-image-frame__root")).toHaveTextContent("Overlay");
  });

  it("matches stroke corners to resolved caller overrides and resets them", () => {
    const { rerender } = render(
      <ImageFrame
        src=""
        alt=""
        stroke
        borderRadius="r1"
        borderTopLeftRadius="r4"
        borderTopRightRadius="20px"
        borderBottomRightRadius={0}
        style={{ borderBottomLeftRadius: "30px" }}
      />,
    );
    const stroke = query(".seed-image-frame__stroke");
    expect(stroke.style.borderTopLeftRadius).toBe("var(--seed-radius-r4)");
    expect(stroke.style.borderTopRightRadius).toBe("20px");
    expect(stroke.style.borderBottomRightRadius).toBe("0px");
    expect(stroke.style.borderBottomLeftRadius).toBe("30px");
    rerender(<ImageFrame src="" alt="" stroke style={{ borderRadius: 16 }} />);
    expect(styleProperty(query(".seed-image-frame__root"), "--seed-image-frame-radius")).toBe(
      "16px",
    );
    expect(query(".seed-image-frame__stroke").style.borderTopLeftRadius).toBe("");
    expect(query(".seed-image-frame__stroke").style.borderBottomLeftRadius).toBe("");
    rerender(<ImageFrame src="" alt="" stroke style={{ borderRadius: "4px 12px" }} />);
    expect(styleProperty(query(".seed-image-frame__root"), "--seed-image-frame-radius")).toBe(
      "4px 12px",
    );
  });

  it("preserves explicit zero offsets and places overlay in the requested corner", () => {
    render(
      <ImageFrameFloater placement="top-start" offsetX={0} offsetY={0}>
        <ImageFrameIndicator>NEW</ImageFrameIndicator>
      </ImageFrameFloater>,
    );
    const floater = query(".seed-image-frame__floater");
    expect(floater).toHaveClass("seed-image-frame__floater--placement_top-start");
    expect(styleProperty(floater, "--seed-image-frame-offset-x")).toBe("0px");
    expect(styleProperty(floater, "--seed-image-frame-offset-y")).toBe("0px");
  });

  it("tags the frame with its stroke axis and the indicator as its own component", () => {
    render(
      <ImageFrame src="" alt="">
        <ImageFrameIndicator>1/3</ImageFrameIndicator>
      </ImageFrame>,
    );
    expect(query(".seed-image-frame__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:ImageFrame;stroke=false",
    );
    expect(query(".seed-image-frame-indicator__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:ImageFrameIndicator",
    );

    render(<ImageFrame src="" alt="" stroke />);
    expect(query(".seed-image-frame__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:ImageFrame;stroke=true",
    );

    render(<ImageFrame src="" alt="" ios-platform-accessibility-id="listing-photo" />);
    expect(query(".seed-image-frame__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "listing-photo",
    );
  });
});

describe("ImageFrameReactionButton", () => {
  it("toggles uncontrolled selection and composes the caller tap handler", () => {
    const onChange = vi.fn();
    const onTap = vi.fn();
    render(
      <ImageFrameReactionButton
        accessibility-label="좋아요"
        onPressedChange={onChange}
        bindtap={onTap}
      />,
    );
    expect(query("image")).toHaveAttribute("src", heartLineSource);
    fireEvent.tap(query(".seed-image-frame-reaction-button__root"));
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(query("image")).toHaveAttribute("src", heartFillSource);
    expect(query(".seed-image-frame-reaction-button__root")).toHaveAttribute(
      "accessibility-value",
      "pressed",
    );
    fireEvent.tap(query(".seed-image-frame-reaction-button__root"));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("leaves controlled pressed state with the owner until rerender", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <ImageFrameReactionButton pressed={false} onPressedChange={onChange} />,
    );
    fireEvent.tap(query(".seed-image-frame-reaction-button__root"));
    expect(onChange).toHaveBeenCalledWith(true);
    expect(query("image")).toHaveAttribute("src", heartLineSource);
    rerender(<ImageFrameReactionButton pressed onPressedChange={onChange} />);
    expect(query("image")).toHaveAttribute("src", heartFillSource);
  });

  it("preserves selection while disabled and restores background taps when enabled", () => {
    const onChange = vi.fn();
    const onTap = vi.fn();
    const props = { onPressedChange: onChange, bindtap: onTap };
    const { rerender } = render(<ImageFrameReactionButton {...props} />);
    const button = query(".seed-image-frame-reaction-button__root");
    fireEvent.tap(button);
    expect(onChange).toHaveBeenLastCalledWith(true);
    expect(onTap).toHaveBeenCalledTimes(1);

    rerender(<ImageFrameReactionButton {...props} disabled />);
    fireEvent.tap(button);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute("accessibility-traits", "disabled");
    expect(button).toHaveAttribute("accessibility-value", "pressed");
    expect(button).toHaveAttribute("hit-slop", "8px");

    rerender(<ImageFrameReactionButton {...props} />);
    fireEvent.tap(button);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(onTap).toHaveBeenCalledTimes(2);
    expect(button).toHaveAttribute("accessibility-value", "not pressed");
  });

  it("tags the root and lets a consumer ios-platform-accessibility-id win", () => {
    render(<ImageFrameReactionButton />);
    expect(query(".seed-image-frame-reaction-button__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:ImageFrameReactionButton",
    );

    render(<ImageFrameReactionButton ios-platform-accessibility-id="listing-like" />);
    expect(query(".seed-image-frame-reaction-button__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "listing-like",
    );
  });
});
