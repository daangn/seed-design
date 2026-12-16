import "@testing-library/jest-dom";
import { createRef, type ReactElement, useState } from "@lynx-js/react";
import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import type { NodesRef } from "@lynx-js/types";
import { FieldRoot, useFieldContext } from "@seed-design/lynx-react-field";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";

import { SegmentedTextInput, useSegmentedTextInputContext } from "./index.js";

interface InvokeCall {
  method: string;
  params?: object;
}

function getRenderedRoot() {
  const root = elementTree.root;
  if (!root) throw new Error("Expected Lynx render root to exist.");
  return root;
}

function stubInvoke(ref: { current: NodesRef | null }) {
  const calls: InvokeCall[] = [];
  if (!ref.current) throw new Error("Expected native input ref to exist.");

  ref.current.invoke = ((call: InvokeCall) => {
    calls.push(call);
    return { exec: () => {} };
  }) as unknown as NodesRef["invoke"];

  return calls;
}

function fireNativeEvent(ref: { current: NodesRef | null }, eventName: string, detail: object) {
  const EventConstructor = getRenderedRoot().ownerDocument.defaultView?.CustomEvent;
  if (!EventConstructor || !ref.current) throw new Error("Expected native input to exist.");

  const event = new EventConstructor(`bindEvent:${eventName}`, { bubbles: true, detail });
  Object.assign(event, { eventType: "bindEvent", eventName });
  fireEvent(ref.current as unknown as Element, event);
}

function fireInput(ref: { current: NodesRef | null }, value: string) {
  fireNativeEvent(ref, "input", {
    value,
    selectionStart: value.length,
    selectionEnd: value.length,
    isComposing: false,
  });
}

function renderSegments(
  lengths: number[],
  {
    masked = [] as number[],
    disabled = [] as number[],
    autoComplete,
  }: { masked?: number[]; disabled?: number[]; autoComplete?: string } = {},
) {
  const onValueChange = rs.fn();
  const refs = lengths.map(() => createRef<NodesRef>());

  render(
    <SegmentedTextInput.Root onValueChange={onValueChange}>
      {lengths.map((length, i) => (
        <SegmentedTextInput.Segment
          key={i}
          ref={refs[i]}
          accessibility-label={`segment ${i + 1}`}
          length={length}
          masked={masked.includes(i)}
          disabled={disabled.includes(i)}
          autoComplete={autoComplete}
        />
      ))}
    </SegmentedTextInput.Root>,
  );

  return { refs, calls: refs.map(stubInvoke), onValueChange };
}

describe("SegmentedTextInput", () => {
  it("moves focus to the next segment when typing fills the segment", () => {
    const { refs, calls, onValueChange } = renderSegments([2, 2]);

    fireInput(refs[0]!, "1");
    expect(calls[1]).toEqual([]);

    fireInput(refs[0]!, "12");
    expect(onValueChange).toHaveBeenLastCalledWith(["12", ""]);
    expect(calls[1]).toEqual([{ method: "focus" }]);
  });

  it("splits a pasted value across segments and moves focus to the masked segment without filling it", async () => {
    const { refs, calls, onValueChange } = renderSegments([2, 2, 2], { masked: [2] });

    fireInput(refs[0]!, "123456");
    await Promise.resolve();
    await Promise.resolve();

    expect(onValueChange).toHaveBeenLastCalledWith(["12", "34", ""]);

    expect(calls[1]).toContainEqual(
      expect.objectContaining({ method: "setValue", params: { value: "34" } }),
    );

    expect(calls[2]).toEqual([{ method: "focus" }]);
  });

  it("stops paste distribution before a disabled segment without focusing it", async () => {
    const { refs, calls, onValueChange } = renderSegments([2, 2, 2], { disabled: [1] });

    fireInput(refs[0]!, "123456");
    await Promise.resolve();
    await Promise.resolve();

    expect(onValueChange).toHaveBeenLastCalledWith(["12", "", ""]);
    expect(calls[1]).toEqual([]);
    expect(calls[2]).toEqual([]);
  });

  it("renders read-only segments as text and masks their value", () => {
    render(
      <SegmentedTextInput.Root readOnly value={["12", "34", ""]}>
        <SegmentedTextInput.Segment accessibility-label="a" length={2} />
        <SegmentedTextInput.Segment accessibility-label="b" length={2} masked />
        <SegmentedTextInput.Segment accessibility-label="c" length={2} placeholder="00" />
      </SegmentedTextInput.Root>,
    );

    const root = getRenderedRoot();
    expect(root.querySelector("input")).toBeNull();

    expect(Array.from(root.querySelectorAll("text"), (text) => text.textContent)).toEqual([
      "12",
      "••",
      "00",
    ]);
  });

  it("stays disabled and read-only when the Field is, even if the control opts out", () => {
    let state: { disabled: boolean; readOnly: boolean } | undefined;

    function StateProbe() {
      const { disabled, readOnly } = useSegmentedTextInputContext();
      state = { disabled, readOnly };
      return null;
    }

    render(
      <FieldRoot disabled readOnly>
        <SegmentedTextInput.Root disabled={false} readOnly={false}>
          <SegmentedTextInput.Segment accessibility-label="a" length={2} />
          <StateProbe />
        </SegmentedTextInput.Root>
      </FieldRoot>,
    );

    expect(state).toEqual({ disabled: true, readOnly: true });
  });

  it("keeps the Field focused while focus moves between segments", () => {
    rs.useFakeTimers();
    const focusedStates: boolean[] = [];

    function FieldFocusProbe() {
      focusedStates.push(useFieldContext().focused);
      return null;
    }

    const refs = [createRef<NodesRef>(), createRef<NodesRef>()];

    render(
      <FieldRoot>
        <SegmentedTextInput.Root>
          <SegmentedTextInput.Segment ref={refs[0]} accessibility-label="a" length={2} />
          <SegmentedTextInput.Segment ref={refs[1]} accessibility-label="b" length={2} />
        </SegmentedTextInput.Root>
        <FieldFocusProbe />
      </FieldRoot>,
    );

    fireNativeEvent(refs[0]!, "focus", { value: "" });
    fireNativeEvent(refs[0]!, "blur", { value: "" });
    fireNativeEvent(refs[1]!, "focus", { value: "" });
    act(() => rs.runAllTimers());
    expect(focusedStates.slice(focusedStates.indexOf(true))).not.toContain(false);

    fireNativeEvent(refs[1]!, "blur", { value: "" });
    act(() => rs.runAllTimers());
    expect(focusedStates.at(-1)).toBe(false);
    rs.useRealTimers();
  });

  it("releases the Field focus when the focused segment unmounts without a blur", () => {
    const focusedStates: boolean[] = [];

    function FieldFocusProbe() {
      focusedStates.push(useFieldContext().focused);
      return null;
    }

    const ref = createRef<NodesRef>();

    const tree = (showSecond: boolean) => (
      <FieldRoot>
        <SegmentedTextInput.Root>
          <SegmentedTextInput.Segment accessibility-label="a" length={2} />
          {showSecond ? (
            <SegmentedTextInput.Segment ref={ref} accessibility-label="b" length={2} />
          ) : null}
        </SegmentedTextInput.Root>
        <FieldFocusProbe />
      </FieldRoot>
    );

    const { rerender } = render(tree(true));

    fireNativeEvent(ref, "focus", { value: "" });
    expect(focusedStates.at(-1)).toBe(true);

    rerender(tree(false));
    expect(focusedStates.at(-1)).toBe(false);
  });

  it("merges the Field state: disabled and readOnly with OR, invalid and required with the own value first", () => {
    let state: object | undefined;

    function StateProbe() {
      const { disabled, readOnly, invalid, required } = useSegmentedTextInputContext();
      state = { disabled, readOnly, invalid, required };
      return null;
    }

    render(
      <FieldRoot disabled readOnly invalid required>
        <SegmentedTextInput.Root disabled={false} readOnly={false} invalid={false}>
          <SegmentedTextInput.Segment accessibility-label="a" length={2} />
          <StateProbe />
        </SegmentedTextInput.Root>
      </FieldRoot>,
    );

    expect(state).toEqual({ disabled: true, readOnly: true, invalid: false, required: true });
  });

  it("reverts typing past the segment length", () => {
    const { refs, onValueChange } = renderSegments([2, 2]);

    fireInput(refs[0]!, "1");
    fireInput(refs[0]!, "12");
    fireInput(refs[0]!, "123");

    expect(onValueChange.mock.calls).toEqual([[["1", ""]], [["12", ""]]]);
  });

  it("drops non-digit characters from numeric segments", () => {
    const { refs, onValueChange } = renderSegments([2, 2]);

    fireInput(refs[0]!, "a");
    expect(onValueChange).not.toHaveBeenCalled();

    fireInput(refs[0]!, "3");
    expect(onValueChange).toHaveBeenLastCalledWith(["3", ""]);
  });

  it("normalizes a pasted birth date to the segment length", async () => {
    const { refs, onValueChange } = renderSegments([6, 1], { autoComplete: "bday" });

    fireInput(refs[0]!, "1990. 1. 2.");
    await Promise.resolve();

    expect(onValueChange).toHaveBeenLastCalledWith(["900102", ""]);
  });

  it("keeps the caret at the end of a masked segment", () => {
    const { refs, calls } = renderSegments([4], { masked: [0] });

    fireInput(refs[0]!, "1");
    fireNativeEvent(refs[0]!, "selection", { selectionStart: 0, selectionEnd: 0 });

    expect(calls[0]).toContainEqual(
      expect.objectContaining({
        method: "setSelectionRange",
        params: { selectionStart: 1, selectionEnd: 1 },
      }),
    );
  });
});

describe("SegmentedTextInput render scenarios", () => {
  const threads = { enableMainThread: true, enableBackgroundThread: true };

  function Example({ count, ...props }: SegmentedTextInput.RootProps & { count: number }) {
    return (
      <SegmentedTextInput.Root {...props}>
        {Array.from({ length: count }, (_, i) => (
          <SegmentedTextInput.Segment key={i} accessibility-label={`segment ${i + 1}`} length={2} />
        ))}
      </SegmentedTextInput.Root>
    );
  }

  // In dual-thread renders, testing-library fireEvent cannot locate `<input>` via ref, so dispatch directly on the element.
  function fire(index: number, eventName: string, detail: object) {
    const input = getRenderedRoot().querySelectorAll("input")[index];
    const EventConstructor = getRenderedRoot().ownerDocument.defaultView?.CustomEvent;
    if (!input || !EventConstructor) throw new Error(`Expected segment ${index} to exist.`);
    const event = new EventConstructor(`bindEvent:${eventName}`, { bubbles: true, detail });
    Object.assign(event, { eventType: "bindEvent", eventName });
    lynxTestingEnv.switchToBackgroundThread();
    input.dispatchEvent(event);
  }

  function type(index: number, value: string) {
    fire(index, "input", {
      value,
      selectionStart: value.length,
      selectionEnd: value.length,
      isComposing: false,
    });
  }

  function texts() {
    return Array.from(getRenderedRoot().querySelectorAll("text"), (text) => text.textContent);
  }

  async function mount(ui: ReactElement) {
    let view!: ReturnType<typeof render>;

    await expectRenderSnapshot(() => {
      view = render(ui, threads);
    }, "mount");

    return view;
  }

  it.each([3, 6])("uncontrolled with %i segments", async (count) => {
    const onValueChange = rs.fn();
    const view = await mount(<Example count={count} onValueChange={onValueChange} />);

    await expectRenderSnapshot(
      () => view.rerender(<Example count={count} onValueChange={onValueChange} />),
      "rerender",
    );

    await expectRenderSnapshot(() => fire(0, "focus", { value: "" }), "focus");
    await expectRenderSnapshot(() => type(0, "1"), "type one digit");
    await expectRenderSnapshot(() => type(0, "12"), "fill first segment");
    await expectRenderSnapshot(() => type(0, "123"), "type past length");
    await expectRenderSnapshot(() => type(1, "3456"), "paste across segments");
    await expectRenderSnapshot(() => fire(0, "blur", { value: "12" }), "blur");

    expect(onValueChange).toHaveBeenLastCalledWith(
      Array.from({ length: count }, (_, i) => ["12", "34", "56"][i] ?? ""),
    );
  });

  it("controlled by a parent state", async () => {
    let latest: string[] = [];

    function Parent() {
      const [value, setValue] = useState<string[]>([]);
      latest = value;
      return <Example count={3} value={value} onValueChange={setValue} />;
    }

    await mount(<Parent />);
    await expectRenderSnapshot(() => type(0, "1"), "type one digit");
    expect(latest).toEqual(["1", "", ""]);
  });

  it("controlled value prop change", async () => {
    const view = await mount(<Example count={3} readOnly value={["12", "", ""]} />);

    await expectRenderSnapshot(
      () => view.rerender(<Example count={3} readOnly value={["12", "34", ""]} />),
      "change value",
    );

    expect(texts()).toEqual(["12", "34", ""]);
  });

  it("disabled", async () => {
    const onValueChange = rs.fn();
    await mount(<Example count={3} disabled onValueChange={onValueChange} />);
    await expectRenderSnapshot(() => type(0, "1"), "type disabled");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("read-only", async () => {
    const view = await mount(<Example count={3} readOnly value={["12", "", ""]} />);

    await expectRenderSnapshot(
      () => view.rerender(<Example count={3} value={["12", "", ""]} />),
      "make editable",
    );

    expect(elementTree.root?.querySelectorAll("input")).toHaveLength(3);
  });
});
