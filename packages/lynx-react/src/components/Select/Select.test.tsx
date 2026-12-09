import "@testing-library/jest-dom";
import { act, fireEvent, render, waitFor } from "@lynx-js/react/testing-library";
import * as React from "@lynx-js/react";
import * as actualLynxUiCommon from "@lynx-js/lynx-ui-common" with { rstest: "importActual" };
import * as actualFloating from "@seed-design/lynx-react-floating" with { rstest: "importActual" };

import { afterEach, describe, expect, it, rs } from "@rstest/core";

import { Field } from "@seed-design/lynx-react-field";
import { useSelectContext } from "@seed-design/lynx-react-select";
import { Select } from "./index";
import { SeedProvider } from "../../contexts/SeedContext";

const geometry = rs.hoisted(() => ({
  computePosition: rs.fn(),
  getRectByRef: rs.fn(),
}));

rs.mock("@lynx-js/lynx-ui-common", () => ({
  ...actualLynxUiCommon,
  getRectByRef: geometry.getRectByRef,
  // Reference element is measured directly via `boundingClientRect` in `measureReferenceRect`.
  invokeByRef: (ref: { current: unknown }) => geometry.getRectByRef(ref, true),
}));

rs.mock("@seed-design/lynx-react-floating", () => ({
  ...actualFloating,
  computePosition: geometry.computePosition,
}));

interface GeometryRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

function createRect(left: number, top: number, width: number, height: number): GeometryRect {
  return { left, top, right: left + width, bottom: top + height, width, height };
}

function deferred<T>() {
  let resolve!: (value: T) => void;

  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
}

function installRootSelectorQuery() {
  // `useViewport` root measurement is a no-op; floating measurement is handled by the `getRectByRef` mock.
  const createSelectorQuery = () => ({
    selectRoot: () => ({ invoke: () => ({ exec: () => {} }) }),
  });

  rs.stubGlobal("lynx", {
    ...globalThis.lynx,
    createSelectorQuery,
  });

  for (const testGlobal of [
    lynxTestingEnv.backgroundThread.globalThis,
    lynxTestingEnv.mainThread.globalThis,
  ]) {
    testGlobal["lynx"] = {
      ...testGlobal["lynx"],
      createSelectorQuery,
    };
  }
}

function FloatingSelect({
  contentRef,
  styleOrder = "normal",
}: {
  contentRef?: React.Ref<unknown>;
  styleOrder?: "normal" | "reversed";
}) {
  const style =
    styleOrder === "normal"
      ? { paddingTop: "4px", paddingBottom: "8px" }
      : { paddingBottom: "8px", paddingTop: "4px" };

  return (
    <Select.Root defaultOpen>
      <Select.Trigger accessibility-label="열기" />
      <Select.Positioner>
        <Select.Content ref={contentRef} style={style} accessibility-label="floating-content">
          <Select.ScrollArea>
            <Select.Group>
              <Select.Item value="apple" label="사과">
                <Select.ItemLabel />
              </Select.Item>
            </Select.Group>
          </Select.ScrollArea>
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  );
}

function getFloatingContent() {
  const content = getRenderedRoot().querySelector<HTMLElement>(
    '[accessibility-label="floating-content"]',
  );

  if (!content) throw new Error("Expected floating Select content to exist.");
  return content;
}

function getRenderedRoot() {
  const root = elementTree.root;

  if (!root) {
    throw new Error("Expected Lynx render root to exist.");
  }

  return root;
}

function TestSelect() {
  return (
    <Select.Root defaultValue={["apple"]}>
      <Select.Trigger className="select-trigger" accessibility-label="과일" />
      <Select.Positioner>
        <Select.Content>
          <Select.ScrollArea>
            <Select.Group>
              <Select.Item value="apple" label="사과">
                <Select.ItemLabel />
              </Select.Item>
              <Select.Item value="banana" label="바나나">
                <Select.ItemLabel />
              </Select.Item>
            </Select.Group>
          </Select.ScrollArea>
        </Select.Content>
      </Select.Positioner>
    </Select.Root>
  );
}

describe("Select", () => {
  afterEach(() => {
    geometry.computePosition.mockReset();
    geometry.getRectByRef.mockReset();
    rs.unstubAllGlobals();
  });

  it("shows the initially selected label and updates it after a single selection", () => {
    render(<TestSelect />);

    const root = getRenderedRoot();
    const trigger = root.querySelector<HTMLElement>(".select-trigger");

    const banana = Array.from(root.querySelectorAll<HTMLElement>("[accessibility-label]")).find(
      (element) => element.getAttribute("accessibility-label") === "바나나",
    );

    expect(trigger).toHaveTextContent("사과");

    fireEvent.tap(trigger as HTMLElement);
    expect(trigger).toHaveAttribute("accessibility-value", "expanded");

    fireEvent.tap(banana as HTMLElement);
    expect(trigger).toHaveTextContent("바나나");
    expect(trigger).toHaveAttribute("accessibility-value", "collapsed");
  });

  it("preserves controlled open state after splitting recipe variants", () => {
    const onOpenChange = rs.fn();

    const { rerender } = render(
      <Select.Root open onOpenChange={onOpenChange}>
        <Select.Trigger className="controlled-trigger" accessibility-label="과일" />
      </Select.Root>,
    );

    const trigger = getRenderedRoot().querySelector<HTMLElement>(".controlled-trigger");
    if (!trigger) throw new Error("Expected the controlled Select trigger.");

    expect(trigger).toHaveAttribute("accessibility-value", "expanded");
    fireEvent.tap(trigger);

    expect(onOpenChange).toHaveBeenCalledWith(
      false,
      expect.objectContaining({ reason: "trigger" }),
    );

    expect(trigger).toHaveAttribute("accessibility-value", "expanded");

    rerender(
      <Select.Root open={false} onOpenChange={onOpenChange}>
        <Select.Trigger className="controlled-trigger" accessibility-label="과일" />
      </Select.Root>,
    );

    expect(trigger).toHaveAttribute("accessibility-value", "collapsed");
  });

  it("scales trigger and item content without their pressed backgrounds", () => {
    render(<TestSelect />);
    const root = getRenderedRoot();

    for (const [rootClass, slot] of [
      [".select-trigger", "seed-select-trigger"],
      [".seed-select-item__root", "seed-select-item"],
    ] as const) {
      const surface = root.querySelector<HTMLElement>(rootClass)!;
      // Android drops flattened accessibility elements from the native tree.
      expect(surface).toHaveAttribute("flatten", "false");
      const target = surface.querySelector(`.${slot}__scaleContent`);
      expect(target).toHaveAttribute("flatten", "false");
      expect(target?.parentElement).toBe(surface);
      expect(target).toHaveTextContent(/\S/);
      expect(target).not.toContainElement(surface.querySelector(`.${slot}__pressedOverlay`));
    }
  });

  it("tags the root, trigger, and items with the resolved Rootage size", () => {
    render(<TestSelect />);
    const root = getRenderedRoot();

    expect(root.querySelector(".select-trigger")?.parentElement).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:Select;size=large",
    );

    expect(root.querySelector(".select-trigger")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:SelectTrigger;size=large",
    );

    expect(root.querySelector(".seed-select-item__root")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:SelectItem;size=large",
    );

    render(
      <Select.Root size="medium" defaultOpen>
        <Select.Trigger className="medium-trigger" accessibility-label="과일" />
        <Select.Positioner>
          <Select.Content>
            <Select.ScrollArea>
              <Select.Item className="medium-item" value="apple" label="사과" />
            </Select.ScrollArea>
          </Select.Content>
        </Select.Positioner>
      </Select.Root>,
    );

    expect(getRenderedRoot().querySelector(".medium-trigger")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:SelectTrigger;size=medium",
    );

    expect(getRenderedRoot().querySelector(".medium-item")).toHaveAttribute(
      "ios-platform-accessibility-id",
      "seed:SelectItem;size=medium",
    );
  });

  it("positions content after a public ref patch resolves deferred geometry", async () => {
    installRootSelectorQuery();
    const pendingGeometry = deferred<GeometryRect>();
    const intrinsic = createRect(0, 0, 240, 480);

    geometry.getRectByRef.mockImplementation(
      (_ref: unknown, _relative: boolean, scrollAreaId?: string) =>
        scrollAreaId ? Promise.resolve(intrinsic) : pendingGeometry.promise,
    );

    geometry.computePosition.mockImplementation(async ({ width }: { width: number }) => ({
      availableWidth: width,
      availableHeight: 480,
      left: 144,
      top: 284,
      width,
      height: 320,
      placement: "bottom",
      transformOrigin: "50% 0%",
    }));

    const initialRef = rs.fn();
    const patchedRef = rs.fn();
    const { rerender } = render(<FloatingSelect contentRef={initialRef} />);

    await waitFor(() => {
      expect(
        geometry.getRectByRef.mock.calls.some(([, , scrollAreaId]) => scrollAreaId === undefined),
      ).toBe(true);
    });

    rerender(<FloatingSelect contentRef={patchedRef} />);

    await act(async () => {
      pendingGeometry.resolve(createRect(72, 112, 240, 52));
      await pendingGeometry.promise;
    });

    await waitFor(() => {
      expect(getFloatingContent()).toHaveStyle({
        left: "72px",
        top: "172px",
        width: "240px",
      });
    });
  });

  it("keeps positioned content visible when an equivalent inline style is recreated", async () => {
    installRootSelectorQuery();
    const intrinsic = createRect(0, 0, 240, 480);
    const repeatedMeasurement = deferred<GeometryRect>();
    let blockIntrinsicMeasurement = false;

    geometry.getRectByRef.mockImplementation(
      (_ref: unknown, _relative: boolean, scrollAreaId?: string) =>
        scrollAreaId && blockIntrinsicMeasurement
          ? repeatedMeasurement.promise
          : Promise.resolve(scrollAreaId ? intrinsic : createRect(72, 112, 240, 52)),
    );

    geometry.computePosition.mockImplementation(async ({ width }: { width: number }) => ({
      availableWidth: width,
      availableHeight: 480,
      left: 144,
      top: 284,
      width,
      height: 320,
      placement: "bottom",
      transformOrigin: "50% 0%",
    }));

    const { rerender } = render(<FloatingSelect />);

    await waitFor(() => {
      expect(getFloatingContent()).toHaveStyle({
        left: "72px",
        top: "172px",
        width: "240px",
      });
    });

    blockIntrinsicMeasurement = true;

    rerender(<FloatingSelect styleOrder="reversed" />);

    await act(async () => {
      await Promise.resolve();
    });

    expect(getFloatingContent()).toHaveStyle({
      left: "72px",
      top: "172px",
      width: "240px",
    });
  });

  it("remeasures and positions after width clamping without another layout change", async () => {
    installRootSelectorQuery();
    const intrinsic = createRect(0, 0, 240, 480);

    geometry.getRectByRef.mockImplementation(
      (_ref: unknown, _relative: boolean, scrollAreaId?: string) =>
        Promise.resolve(scrollAreaId ? intrinsic : createRect(72, 112, 240, 52)),
    );

    geometry.computePosition.mockImplementation(async ({ width }: { width: number }) => ({
      availableWidth: width === 240 ? 180 : width,
      availableHeight: 480,
      left: 144,
      top: 284,
      width,
      height: 320,
      placement: "bottom",
      transformOrigin: "50% 0%",
    }));

    render(<FloatingSelect />);

    await waitFor(() => {
      expect(getFloatingContent()).toHaveStyle({
        left: "72px",
        top: "172px",
        width: "180px",
      });
    });
  });
});

describe("Select window safe area", () => {
  const viewInsets = { top: 0, right: 0, bottom: 0, left: 0 };
  const windowInsets = { top: 59, right: 0, bottom: 34, left: 0 };

  /** Returns the bottom edge of the positioning boundary after subtracting the Provider's numeric inset. */
  async function renderBoundaryBottom({
    container,
    windowSafeAreaInsets,
  }: {
    container?: string;
    windowSafeAreaInsets?: typeof windowInsets;
  }) {
    installRootSelectorQuery();
    geometry.computePosition.mockClear();
    const screen = createRect(0, 0, 390, 844);

    geometry.getRectByRef.mockImplementation(
      async (_ref: unknown, _relative: boolean, scrollAreaId?: string) =>
        scrollAreaId ? createRect(0, 0, 240, 100) : screen,
    );

    geometry.computePosition.mockImplementation(async ({ width }: { width: number }) => ({
      availableWidth: width,
      availableHeight: 480,
      left: 0,
      top: 0,
      width,
      height: 100,
      placement: "bottom",
      transformOrigin: "50% 0%",
    }));

    render(
      <SeedProvider safeAreaInsets={viewInsets} windowSafeAreaInsets={windowSafeAreaInsets}>
        <Select.Root defaultOpen>
          <Select.Trigger accessibility-label="열기" />
          <Select.Positioner container={container}>
            <Select.Content>
              <Select.ScrollArea>
                <Select.Group>
                  <Select.Item value="apple" label="사과">
                    <Select.ItemLabel />
                  </Select.Item>
                </Select.Group>
              </Select.ScrollArea>
            </Select.Content>
          </Select.Positioner>
        </Select.Root>
      </SeedProvider>,
    );

    await waitFor(() => expect(geometry.computePosition).toHaveBeenCalled());

    // With a Provider, compute directly from numeric insets without probing.
    expect(
      Array.from(getRenderedRoot().querySelectorAll<HTMLElement>("view")).some(
        (element) => element.style.width === "0px" && element.style.height === "0px",
      ),
    ).toBe(false);

    return geometry.computePosition.mock.calls.at(-1)?.[0].boundary.bottom;
  }

  it("bounds a native overlay list by the window inset", async () => {
    expect(
      await renderBoundaryBottom({ container: "window", windowSafeAreaInsets: windowInsets }),
    ).toBe(844 - 34);
  });

  it("keeps the view inset for a list inside the Lynx view", async () => {
    expect(await renderBoundaryBottom({ windowSafeAreaInsets: windowInsets })).toBe(844);
  });

  it("keeps the view inset for a native overlay list without window insets", async () => {
    expect(await renderBoundaryBottom({ container: "window" })).toBe(844);
  });
});

describe("Select Field inheritance", () => {
  function StateProbe({
    onState,
  }: {
    onState: (state: {
      disabled: boolean;
      readOnly: boolean;
      invalid: boolean;
      required: boolean;
    }) => void;
  }) {
    const ctx = useSelectContext();

    onState({
      disabled: ctx.disabled,
      readOnly: ctx.readOnly,
      invalid: ctx.invalid,
      required: ctx.required,
    });

    return null;
  }

  it("inherits Field-only states", () => {
    let observed = { disabled: false, readOnly: false, invalid: false, required: false };

    render(
      <Field.Root disabled readOnly invalid required>
        <Select.Root>
          <StateProbe onState={(s) => (observed = s)} />
        </Select.Root>
      </Field.Root>,
    );

    expect(observed).toEqual({ disabled: true, readOnly: true, invalid: true, required: true });
  });

  it("applies control-only states inside a default Field", () => {
    let observed = { disabled: false, readOnly: false, invalid: false, required: false };

    render(
      <Field.Root>
        <Select.Root disabled readOnly invalid required>
          <StateProbe onState={(s) => (observed = s)} />
        </Select.Root>
      </Field.Root>,
    );

    expect(observed).toEqual({ disabled: true, readOnly: true, invalid: true, required: true });
  });

  it("merges disabled/readOnly with OR and invalid/required with nullish coalescing", () => {
    let observed = { disabled: false, readOnly: false, invalid: false, required: false };

    render(
      <Field.Root disabled readOnly invalid required>
        <Select.Root disabled={false} readOnly={false} invalid={false} required={false}>
          <StateProbe onState={(s) => (observed = s)} />
        </Select.Root>
      </Field.Root>,
    );

    expect(observed).toEqual({ disabled: true, readOnly: true, invalid: false, required: false });
  });
});
