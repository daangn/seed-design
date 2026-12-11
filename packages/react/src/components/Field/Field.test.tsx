import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import type * as React from "react";

import {
  AttachmentInputHiddenInput,
  AttachmentInputRoot,
} from "../AttachmentInput/AttachmentInput";
import { AttachmentInputTrigger } from "../AttachmentInput/AttachmentInputTrigger";
import { CheckboxControl, CheckboxHiddenInput, CheckboxRoot } from "../Checkbox/Checkbox";
import { QuantityPicker } from "../QuantityPicker";
import {
  SegmentedTextInputRoot,
  SegmentedTextInputSegment,
} from "../SegmentedTextInput/SegmentedTextInput";
import {
  SelectContent,
  SelectItem,
  SelectItemLabel,
  SelectPositioner,
  SelectRoot,
  SelectTrigger,
  SelectValue,
} from "../Select/Select";
import { SliderControl, SliderRoot, SliderThumb, SliderTrack } from "../Slider/Slider";
import { SwitchControl, SwitchHiddenInput, SwitchRoot } from "../Switch/Switch";
import { TextFieldInput, TextFieldRoot, TextFieldTextarea } from "../TextField/TextField";
import { FieldLabel, FieldRoot } from "./Field";

afterEach(() => {
  document.body.replaceChildren();
});

function renderInField(control: React.ReactNode) {
  const result = render(
    <FieldRoot data-testid="field">
      <FieldLabel>Label</FieldLabel>
      {control}
    </FieldRoot>,
  );

  return { ...result, field: result.getByTestId("field") };
}

function focus(element: HTMLElement) {
  act(() => element.focus());
}

function blur(element: HTMLElement) {
  act(() => element.blur());
}

const controls: [name: string, control: React.ReactNode, target: string][] = [
  [
    "TextFieldInput",
    <TextFieldRoot key="input">
      <TextFieldInput data-testid="target" />
    </TextFieldRoot>,
    "target",
  ],
  [
    "TextFieldTextarea",
    <TextFieldRoot key="textarea">
      <TextFieldTextarea data-testid="target" />
    </TextFieldRoot>,
    "target",
  ],
  [
    "SegmentedTextInput",
    <SegmentedTextInputRoot key="segmented">
      <SegmentedTextInputSegment data-testid="target" aria-label="First" length={3} />
      <SegmentedTextInputSegment aria-label="Second" length={3} />
    </SegmentedTextInputRoot>,
    "target",
  ],
  [
    "AttachmentInput",
    <AttachmentInputRoot key="attachment">
      <AttachmentInputTrigger data-testid="target" aria-label="Attach" />
      <AttachmentInputHiddenInput />
    </AttachmentInputRoot>,
    "target",
  ],
  [
    "SelectTrigger",
    <SelectRoot key="select">
      <SelectTrigger data-testid="target">
        <SelectValue />
      </SelectTrigger>
    </SelectRoot>,
    "target",
  ],
  [
    "Slider",
    <SliderRoot key="slider" defaultValues={[50]} min={0} max={100}>
      <SliderControl>
        <SliderTrack />
        <SliderThumb data-testid="target" thumbIndex={0} />
      </SliderControl>
    </SliderRoot>,
    "target",
  ],
  [
    "Checkbox",
    <CheckboxRoot key="checkbox">
      <CheckboxControl />
      <CheckboxHiddenInput data-testid="target" />
    </CheckboxRoot>,
    "target",
  ],
  [
    "Switch",
    <SwitchRoot key="switch">
      <SwitchControl />
      <SwitchHiddenInput data-testid="target" />
    </SwitchRoot>,
    "target",
  ],
  [
    "QuantityPicker",
    <QuantityPicker.Root key="quantity" defaultValue={1} min={0} max={5}>
      <QuantityPicker.DecrementButton data-testid="target" aria-label="Decrease" />
      <QuantityPicker.ValueDisplay />
      <QuantityPicker.IncrementButton aria-label="Increase" />
    </QuantityPicker.Root>,
    "target",
  ],
];

describe("Field focus state", () => {
  it.each(controls)("%s reports focus and blur to the Field", (_, control, target) => {
    const { field, getByTestId } = renderInField(control);
    const element = getByTestId(target);

    expect(field).not.toHaveAttribute("data-focus");

    focus(element);
    expect(field).toHaveAttribute("data-focus");

    blur(element);
    expect(field).not.toHaveAttribute("data-focus");
  });

  it("stays focused while focus moves between parts of one control", () => {
    const { field, getByLabelText } = renderInField(
      <QuantityPicker.Root defaultValue={1} min={0} max={5}>
        <QuantityPicker.DecrementButton aria-label="Decrease" />
        <QuantityPicker.ValueDisplay />
        <QuantityPicker.IncrementButton aria-label="Increase" />
      </QuantityPicker.Root>,
    );

    const decrement = getByLabelText("Decrease");

    focus(decrement);
    fireEvent.blur(decrement, { relatedTarget: getByLabelText("Increase") });
    expect(field).toHaveAttribute("data-focus");

    fireEvent.blur(decrement, { relatedTarget: null });
    expect(field).not.toHaveAttribute("data-focus");
  });

  it("stays focused while focus is in the open Select listbox", async () => {
    const { field, getByRole } = renderInField(
      <SelectRoot defaultOpen>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectPositioner>
          <SelectContent>
            <SelectItem value="apple" label="Apple">
              <SelectItemLabel>Apple</SelectItemLabel>
            </SelectItem>
          </SelectContent>
        </SelectPositioner>
      </SelectRoot>,
    );

    await act(async () => {});

    const trigger = getByRole("combobox");
    const listbox = getByRole("listbox");

    focus(trigger);
    focus(listbox);
    expect(field).toHaveAttribute("data-focus");

    blur(listbox);
    expect(field).not.toHaveAttribute("data-focus");
  });

  it("keeps the control's own focus handlers", () => {
    const calls: string[] = [];

    const { field, getByTestId } = renderInField(
      <TextFieldRoot
        onFocus={() => calls.push("root focus")}
        onBlur={() => calls.push("root blur")}
      >
        <TextFieldInput
          data-testid="target"
          onFocus={() => calls.push("input focus")}
          onBlur={() => calls.push("input blur")}
        />
      </TextFieldRoot>,
    );

    const input = getByTestId("target");

    focus(input);
    expect(field).toHaveAttribute("data-focus");

    blur(input);
    expect(field).not.toHaveAttribute("data-focus");
    expect(calls).toEqual(["input focus", "root focus", "input blur", "root blur"]);
  });
});
