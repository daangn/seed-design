import "@testing-library/jest-dom";
import { act, fireEvent, render, waitSchedule } from "@lynx-js/react/testing-library";
import * as actualLynxUiCommon from "@lynx-js/lynx-ui-common" with { rstest: "importActual" };
import { type ReactElement, useState } from "@lynx-js/react";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { beforeEach, describe, expect, it, rs } from "@rstest/core";

import * as Slider from "./Slider.namespace.js";
import { useSliderContext } from "./useSliderContext.js";
import { FieldRoot, type FieldRootProps } from "@seed-design/lynx-react-field";

interface Rect {
  left: number;
  width: number;
}

const geometry = rs.hoisted(() => ({ getRectByRef: rs.fn() }));

rs.mock("@lynx-js/lynx-ui-common", () => ({
  ...actualLynxUiCommon,
  getRectByRef: geometry.getRectByRef,
}));

let rootRect: Rect;
let thumbRect: Rect;

function elementForRef(current: unknown): Element | null {
  if (!current || typeof current !== "object" || !("refAttr" in current)) return null;
  const refAttr = current.refAttr;
  if (!Array.isArray(refAttr)) return null;
  return elementTree.root?.querySelector(`[react-ref-${refAttr[0]}-${refAttr[1]}]`) ?? null;
}

beforeEach(() => {
  rootRect = { left: 10, width: 100 };
  thumbRect = { left: 0, width: 20 };
  geometry.getRectByRef.mockReset();

  geometry.getRectByRef.mockImplementation(async (ref: { current: unknown }) => {
    const element = elementForRef(ref.current);
    const rect = element?.classList.contains("thumb") ? thumbRect : rootRect;
    return { ...rect, top: 0, height: 20, right: rect.left + rect.width, bottom: 20 };
  });
});

function query(selector: string): Element {
  const element = elementTree.root?.querySelector(selector);
  if (!element) throw new Error(`Expected ${selector} to be rendered.`);
  return element;
}

function touch(type: "touchstart" | "touchmove" | "touchend", pageX: number) {
  const key = type === "touchend" ? "changedTouches" : "touches";
  fireEvent[type](query(".root"), { eventType: "catchEvent", [key]: [{ pageX }] });
}

function SingleThumb(props: Slider.RootProps) {
  return (
    <Slider.Root className="root" {...props}>
      <Slider.Range className="range" />
      <Slider.Thumb className="thumb" thumbIndex={0} />
    </Slider.Root>
  );
}

describe("Slider", () => {
  it("exposes adjustable thumb accessibility and indicator labels without styles", () => {
    render(
      <Slider.Root defaultValues={[40]} getAccessibilityLabel={(index) => `Price ${index + 1}`}>
        <Slider.Thumb className="thumb" thumbIndex={0} />
        <Slider.ValueIndicatorRoot thumbIndex={0}>
          <Slider.ValueIndicatorLabel thumbIndex={0} />
        </Slider.ValueIndicatorRoot>
      </Slider.Root>,
    );

    const thumb = query(".thumb");
    expect(thumb).toHaveAttribute("accessibility-role-description", "adjustable");
    expect(thumb).toHaveAttribute("accessibility-label", "Price 1");
    expect(thumb).toHaveAttribute("accessibility-value", "minimum 0, maximum 100, current 40");
    expect(query("text")).toHaveTextContent("40");
  });

  it("reports controlled touch updates and commits once at touch end", async () => {
    const onValuesChange = rs.fn();
    const onValuesCommit = rs.fn();

    render(
      <SingleThumb values={[20]} onValuesChange={onValuesChange} onValuesCommit={onValuesCommit} />,
    );

    await waitSchedule();
    touch("touchstart", 60);
    await waitSchedule();
    touch("touchmove", 80);
    touch("touchend", 80);
    await waitSchedule();
    expect(onValuesChange).toHaveBeenLastCalledWith([70]);
    expect(onValuesCommit).toHaveBeenCalledTimes(1);
    expect(onValuesCommit).toHaveBeenLastCalledWith([70]);

    expect(query(".thumb")).toHaveAttribute(
      "accessibility-value",
      "minimum 0, maximum 100, current 20",
    );
  });

  it("coalesces touch moves to the latest value once per frame", async () => {
    const onValuesChange = rs.fn();
    render(<SingleThumb defaultValues={[20]} onValuesChange={onValuesChange} />);
    await waitSchedule();
    fireEvent.touchstart(query(".thumb"), { touches: [{ pageX: 30 }] });
    touch("touchstart", 30);
    touch("touchmove", 40);
    touch("touchmove", 80);

    expect(onValuesChange).not.toHaveBeenCalled();
    await waitSchedule();
    expect(onValuesChange).toHaveBeenCalledTimes(1);
    expect(onValuesChange).toHaveBeenLastCalledWith([70]);
  });

  it("moves the nearest thumb and keeps the minimum distance between thumbs", async () => {
    const onValuesCommit = rs.fn();

    render(
      <Slider.Root
        className="root"
        defaultValues={[20, 60]}
        step={10}
        minStepsBetweenThumbs={2}
        onValuesCommit={onValuesCommit}
      >
        <Slider.Thumb className="thumb" thumbIndex={0} />
        <Slider.Thumb thumbIndex={1} />
      </Slider.Root>,
    );

    await waitSchedule();
    touch("touchstart", 85);
    touch("touchend", 85);
    await waitSchedule();
    expect(onValuesCommit).toHaveBeenLastCalledWith([20, 80]);

    touch("touchstart", 25);
    touch("touchend", 70);
    await waitSchedule();
    expect(onValuesCommit).toHaveBeenLastCalledWith([60, 80]);

    touch("touchstart", 75);
    touch("touchend", 85);
    await waitSchedule();
    expect(onValuesCommit).toHaveBeenCalledTimes(2);
  });

  it("commits a quick first tap after delayed measurement", async () => {
    const onValuesChange = rs.fn();
    const onValuesCommit = rs.fn();

    render(
      <SingleThumb
        defaultValues={[20]}
        onValuesChange={onValuesChange}
        onValuesCommit={onValuesCommit}
      />,
    );

    touch("touchstart", 80);
    touch("touchend", 80);
    await waitSchedule();
    expect(onValuesChange).toHaveBeenLastCalledWith([70]);
    expect(onValuesCommit).toHaveBeenCalledTimes(1);
    expect(onValuesCommit).toHaveBeenLastCalledWith([70]);
  });

  it("clears a finished interaction when measurement fails", async () => {
    const onValuesChange = rs.fn();
    const onValuesCommit = rs.fn();
    geometry.getRectByRef.mockRejectedValue(new Error("measurement failed"));

    const view = render(
      <SingleThumb values={[20]} onValuesChange={onValuesChange} onValuesCommit={onValuesCommit} />,
    );

    touch("touchstart", 80);
    touch("touchend", 80);
    await waitSchedule();

    geometry.getRectByRef.mockResolvedValue({ left: 10, top: 0, width: 100, height: 20 });

    view.rerender(
      <SingleThumb
        values={[20, 40]}
        onValuesChange={onValuesChange}
        onValuesCommit={onValuesCommit}
      />,
    );

    await waitSchedule();

    expect(onValuesChange).not.toHaveBeenCalled();
    expect(onValuesCommit).not.toHaveBeenCalled();
  });

  it("cancels an unmeasured interaction without committing delayed updates", async () => {
    const onValuesChange = rs.fn();
    const onValuesCommit = rs.fn();

    render(
      <SingleThumb
        defaultValues={[20]}
        onValuesChange={onValuesChange}
        onValuesCommit={onValuesCommit}
      />,
    );

    touch("touchstart", 80);
    fireEvent.touchcancel(query(".root"), { eventType: "catchEvent" });
    await waitSchedule();
    expect(onValuesChange).not.toHaveBeenCalled();
    expect(onValuesCommit).not.toHaveBeenCalled();
  });

  it("does not update or commit a disabled or read-only slider", async () => {
    const onValuesChange = rs.fn();
    const onValuesCommit = rs.fn();

    const view = render(
      <SingleThumb
        defaultValues={[20]}
        disabled
        onValuesChange={onValuesChange}
        onValuesCommit={onValuesCommit}
      />,
    );

    await waitSchedule();
    touch("touchstart", 80);
    touch("touchend", 80);
    expect(query(".thumb")).toHaveAttribute("accessibility-traits", "disabled");

    view.rerender(
      <SingleThumb
        defaultValues={[20]}
        readOnly
        onValuesChange={onValuesChange}
        onValuesCommit={onValuesCommit}
      />,
    );

    await waitSchedule();
    touch("touchstart", 80);
    touch("touchend", 80);
    await waitSchedule();
    expect(onValuesChange).not.toHaveBeenCalled();
    expect(onValuesCommit).not.toHaveBeenCalled();
  });

  it("re-measures the root after a resize before converting touches", async () => {
    const onValuesCommit = rs.fn();
    render(<SingleThumb defaultValues={[20]} onValuesCommit={onValuesCommit} />);
    await waitSchedule();

    rootRect = { left: 10, width: 200 };
    act(() => fireEvent.layoutchange(query(".root"), { detail: { width: 200 } }));
    await waitSchedule();
    touch("touchstart", 110);
    touch("touchend", 110);
    await waitSchedule();
    expect(onValuesCommit).toHaveBeenLastCalledWith([50]);
  });

  // jsdom drops CSS variables in inline styles, so check the position variables through the public getter.
  it("keeps thumb position independent of measurement and updates the indicator after resizes", async () => {
    const styles: Array<{ thumb: unknown; indicator: unknown }> = [];

    function Probe() {
      const { getThumbProps, getValueIndicatorProps } = useSliderContext();

      styles.push({
        thumb: getThumbProps(0).style,
        indicator: getValueIndicatorProps(0).rootProps.style,
      });

      return null;
    }

    render(
      <Slider.Root className="root" defaultValues={[100]}>
        <Slider.Thumb className="thumb" thumbIndex={0} />
        <Slider.ValueIndicatorRoot className="indicator" thumbIndex={0} />
        <Probe />
      </Slider.Root>,
    );

    const firstThumbStyle = { "--slider-thumb-left": "100%", "--slider-thumb-offset-ratio": -0.5 };
    expect(styles[0]?.thumb).toEqual(firstThumbStyle);
    await waitSchedule();

    rootRect = { left: 10, width: 200 };
    thumbRect = { left: 0, width: 30 };
    act(() => fireEvent.layoutchange(query(".root"), { detail: { width: 200 } }));
    await waitSchedule();
    act(() => fireEvent.layoutchange(query(".indicator"), { detail: { width: 60 } }));

    expect(styles.at(-1)).toMatchObject({
      thumb: firstThumbStyle,
      indicator: { "--slider-value-indicator-offset": "-30px", "--slider-thumb-offset": "-15px" },
    });
  });

  it("settles indicator width after a controlled minimum update despite one-pixel layout feedback", async () => {
    const onValuesChange = rs.fn();
    const styles: unknown[] = [];
    let indicatorWidth = 111 / 3;

    geometry.getRectByRef.mockImplementation(async (ref: { current: unknown }) => {
      // Query asynchronously like the real SelectorQuery. ReactLynx can request the first measurement before the element tree commits.
      await Promise.resolve();
      const element = elementForRef(ref.current);
      if (element?.classList.contains("indicator")) return { left: 0, width: indicatorWidth };
      return element?.classList.contains("thumb") ? thumbRect : rootRect;
    });

    function Probe() {
      styles.push(useSliderContext().getValueIndicatorProps(0).rootProps.style);
      return null;
    }

    function ControlledSlider({ value }: { value: number }) {
      return (
        <Slider.Root className="root" values={[value]} onValuesChange={onValuesChange}>
          <Slider.Thumb className="thumb" thumbIndex={0} />
          <Slider.ValueIndicatorRoot className="indicator" thumbIndex={0}>
            <Slider.ValueIndicatorLabel thumbIndex={0} />
          </Slider.ValueIndicatorRoot>
          <Probe />
        </Slider.Root>
      );
    }

    const view = render(<ControlledSlider value={50} />);
    await waitSchedule();
    // pixelRatio is 3 in the test environment. On a real device the min value label width alternated between 67px and 68px.
    indicatorWidth = 67 / 3;
    view.rerender(<ControlledSlider value={0} />);
    await waitSchedule();
    act(() => fireEvent.layoutchange(query(".indicator"), { detail: { width: 68 / 3 } }));
    await waitSchedule();

    expect(styles.at(-1)).toMatchObject({
      "--slider-value-indicator-left": "0%",
      "--slider-value-indicator-offset": `${34 / 3}px`,
    });

    const settledRenderCount = styles.length;

    for (const width of [67 / 3, 68 / 3, 67 / 3 - 1e-5, 68 / 3]) {
      act(() => fireEvent.layoutchange(query(".indicator"), { detail: { width } }));
      await waitSchedule();
    }

    expect(styles).toHaveLength(settledRenderCount);
    expect(onValuesChange).not.toHaveBeenCalled();

    // Shrinks larger than one device pixel apply. A label narrower than the thumb sticks to the thumb center, so check with a width wider than the thumb.
    act(() => fireEvent.layoutchange(query(".indicator"), { detail: { width: 63 / 3 } }));
    await waitSchedule();
    expect(styles.at(-1)).toMatchObject({ "--slider-value-indicator-offset": "10.5px" });
    act(() => fireEvent.layoutchange(query(".indicator"), { detail: { width: 90 / 3 } }));
    await waitSchedule();
    expect(styles.at(-1)).toMatchObject({ "--slider-value-indicator-offset": "15px" });

    view.rerender(<ControlledSlider value={100} />);
    await waitSchedule();

    expect(query(".thumb")).toHaveAttribute(
      "accessibility-value",
      "minimum 0, maximum 100, current 100",
    );

    expect(onValuesChange).not.toHaveBeenCalled();
  });

  it("keeps user handlers, styles and forwarded refs", async () => {
    const onThumbTouchStart = rs.fn();
    const onRootLayout = rs.fn();
    const thumbRef = rs.fn();

    render(
      <Slider.Root className="root" defaultValues={[40]} bindlayoutchange={onRootLayout}>
        <Slider.Thumb
          ref={thumbRef}
          className="thumb"
          thumbIndex={0}
          style={{ opacity: 0.5 }}
          accessibility-label="custom"
          bindtouchstart={onThumbTouchStart}
        />
      </Slider.Root>,
    );

    await waitSchedule();
    fireEvent.touchstart(query(".thumb"), { touches: [{ pageX: 30 }] });
    act(() => fireEvent.layoutchange(query(".root"), { detail: { width: 100 } }));

    const thumb = query(".thumb");
    expect(onThumbTouchStart).toHaveBeenCalledTimes(1);
    expect(onRootLayout).toHaveBeenCalledTimes(1);
    expect(thumbRef).toHaveBeenCalledWith(expect.anything());
    expect(thumb).toHaveAttribute("accessibility-label", "custom");
    expect(thumb.getAttribute("style")).toContain("opacity: 0.5");
  });
});

describe("Slider callback order", () => {
  function ControlledSlider(props: Slider.RootProps) {
    const [values, setValues] = useState([20]);

    return (
      <SingleThumb
        {...props}
        values={values}
        onValuesChange={(next) => {
          setValues(next);
          props.onValuesChange?.(next);
        }}
      />
    );
  }

  function setup(mode: "controlled" | "uncontrolled") {
    const calls: string[] = [];
    const onValuesChange = (values: number[]) => calls.push(`change ${values}`);
    const onValuesCommit = (values: number[]) => calls.push(`commit ${values}`);

    render(
      mode === "controlled" ? (
        <ControlledSlider onValuesChange={onValuesChange} onValuesCommit={onValuesCommit} />
      ) : (
        <SingleThumb
          defaultValues={[20]}
          onValuesChange={onValuesChange}
          onValuesCommit={onValuesCommit}
        />
      ),
    );

    return calls;
  }

  for (const mode of ["controlled", "uncontrolled"] as const) {
    it(`calls change before commit on a drag (${mode})`, async () => {
      const calls = setup(mode);
      await waitSchedule();
      touch("touchstart", 40);
      await waitSchedule();
      touch("touchmove", 60);
      await waitSchedule();
      touch("touchend", 60);
      await waitSchedule();
      expect(calls).toEqual(["change 30", "change 50", "commit 50"]);
    });

    it(`calls change before commit on a track tap (${mode})`, async () => {
      const calls = setup(mode);
      await waitSchedule();
      touch("touchstart", 80);
      touch("touchend", 80);
      await waitSchedule();
      expect(calls).toEqual(["change 70", "commit 70"]);
    });
  }
});

describe("Slider render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function Example(props: Slider.RootProps) {
    return (
      <Slider.Root className="root" {...props}>
        <Slider.Range className="range" />
        <Slider.Thumb className="thumb" thumbIndex={0} />
        <Slider.ValueIndicatorRoot className="indicator" thumbIndex={0}>
          <Slider.ValueIndicatorLabel thumbIndex={0} />
        </Slider.ValueIndicatorRoot>
      </Slider.Root>
    );
  }

  function current() {
    return query(".thumb").getAttribute("accessibility-value");
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it("uncontrolled", async () => {
    const view = await mount(<Example defaultValues={[20]} />);
    await expectRenderSnapshot(() => view.rerender(<Example defaultValues={[20]} />), "rerender");
    await expectRenderSnapshot(() => touch("touchstart", 40), "touch start");
    await expectRenderSnapshot(() => touch("touchmove", 60), "drag");
    await expectRenderSnapshot(() => touch("touchend", 60), "release");
    expect(current()).toBe("minimum 0, maximum 100, current 50");

    await expectRenderSnapshot(() => {
      touch("touchstart", 90);
      touch("touchend", 90);
    }, "tap track");

    expect(current()).toBe("minimum 0, maximum 100, current 80");
  });

  it("two thumbs", async () => {
    await mount(
      <Slider.Root className="root" defaultValues={[20, 60]}>
        <Slider.Range className="range" />
        <Slider.Thumb className="thumb" thumbIndex={0} />
        <Slider.Thumb thumbIndex={1} />
      </Slider.Root>,
    );

    await expectRenderSnapshot(() => {
      touch("touchstart", 85);
      touch("touchend", 85);
    }, "move nearest thumb");

    expect(query('[accessibility-value$="current 75"]')).toBeTruthy();
  });

  it("controlled by a parent state", async () => {
    function Parent() {
      const [values, setValues] = useState([20]);
      return <Example values={values} onValuesChange={setValues} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => touch("touchstart", 40), "touch start");
    await expectRenderSnapshot(() => touch("touchmove", 60), "drag");
    await expectRenderSnapshot(() => touch("touchend", 60), "release");
    expect(current()).toBe("minimum 0, maximum 100, current 50");
  });

  it("controlled values prop change", async () => {
    const view = await mount(<Example values={[20]} />);
    await expectRenderSnapshot(() => view.rerender(<Example values={[60]} />), "change value");
    expect(current()).toBe("minimum 0, maximum 100, current 60");
  });

  it("disabled", async () => {
    const view = await mount(<Example defaultValues={[20]} disabled />);

    await expectRenderSnapshot(() => {
      touch("touchstart", 80);
      touch("touchmove", 90);
      touch("touchend", 90);
    }, "drag disabled");

    expect(current()).toBe("minimum 0, maximum 100, current 20");
    await expectRenderSnapshot(() => view.rerender(<Example defaultValues={[20]} />), "enable");
  });

  it("layout", async () => {
    await mount(<Example defaultValues={[20]} />);
    rootRect = { left: 10, width: 200 };

    await expectRenderSnapshot(
      () => fireEvent.layoutchange(query(".root"), { detail: { width: 200 } }),
      "root resize",
    );

    await expectRenderSnapshot(
      () => fireEvent.layoutchange(query(".root"), { detail: { width: 200 } }),
      "same root layout",
    );

    await expectRenderSnapshot(
      () => fireEvent.layoutchange(query(".indicator"), { detail: { width: 60 } }),
      "indicator layout",
    );

    await expectRenderSnapshot(
      () => fireEvent.layoutchange(query(".indicator"), { detail: { width: 60 } }),
      "same indicator layout",
    );

    await expectRenderSnapshot(() => {
      touch("touchstart", 110);
      touch("touchend", 110);
    }, "tap after resize");

    expect(current()).toBe("minimum 0, maximum 100, current 50");
  });
});

describe("Slider Field inheritance", () => {
  function State() {
    const { disabled, readOnly, invalid } = useSliderContext();

    return (
      <text className="state">{`disabled=${disabled} readOnly=${readOnly} invalid=${invalid}`}</text>
    );
  }

  function renderInField(props: Slider.RootProps, field?: FieldRootProps) {
    const slider = (
      <Slider.Root className="root" defaultValues={[20]} {...props}>
        <Slider.Thumb className="thumb" thumbIndex={0} />
        <State />
      </Slider.Root>
    );

    render(field ? <FieldRoot {...field}>{slider}</FieldRoot> : slider);
  }

  it("inherits disabled, readOnly and invalid from Field", () => {
    renderInField({}, { disabled: true, readOnly: true, invalid: true });

    expect(query(".state")).toHaveTextContent("disabled=true readOnly=true invalid=true");
    expect(query(".thumb")).toHaveAttribute("accessibility-traits", "disabled");
  });

  it("applies control-only states inside a default Field", () => {
    renderInField({ disabled: true, readOnly: true, invalid: true }, {});

    expect(query(".state")).toHaveTextContent("disabled=true readOnly=true invalid=true");
  });

  it("combines disabled and readOnly with OR and lets explicit invalid win", () => {
    renderInField(
      { disabled: false, readOnly: false, invalid: false },
      { disabled: true, readOnly: true, invalid: true },
    );

    expect(query(".state")).toHaveTextContent("disabled=true readOnly=true invalid=false");
  });

  it("keeps its own states outside a Field", () => {
    renderInField({});

    expect(query(".state")).toHaveTextContent("disabled=false readOnly=false invalid=false");
  });

  it("does not update or commit when Field is disabled", async () => {
    const onValuesChange = rs.fn();
    const onValuesCommit = rs.fn();
    renderInField({ onValuesChange, onValuesCommit }, { disabled: true });
    await waitSchedule();

    touch("touchstart", 80);
    touch("touchend", 80);
    await waitSchedule();

    expect(onValuesChange).not.toHaveBeenCalled();
    expect(onValuesCommit).not.toHaveBeenCalled();
  });
});
