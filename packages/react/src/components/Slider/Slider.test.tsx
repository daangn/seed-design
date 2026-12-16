import { fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import type * as React from "react";

import { FieldLabel, FieldRoot } from "../Field/Field";
import {
  SliderControl,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  type SliderRootProps,
} from "./Slider";

afterEach(() => {
  document.body.replaceChildren();
});

function renderSlider(
  props: Partial<SliderRootProps>,
  field?: React.ComponentProps<typeof FieldRoot>,
) {
  const slider = (
    <SliderRoot defaultValues={[50]} min={0} max={100} {...props}>
      <SliderControl>
        <SliderTrack>
          <SliderRange />
        </SliderTrack>
        <SliderThumb thumbIndex={0} aria-label="Volume" />
      </SliderControl>
    </SliderRoot>
  );

  const { getByRole } = render(field ? <FieldRoot {...field}>{slider}</FieldRoot> : slider);
  const thumb = getByRole("slider");
  const root = thumb.closest(".seed-slider__root");
  if (!root) throw new Error("Slider root not rendered");

  return { thumb, root };
}

function expectState(
  { thumb, root }: ReturnType<typeof renderSlider>,
  state: { disabled: boolean; readOnly: boolean; invalid: boolean },
) {
  expect(thumb.getAttribute("aria-disabled")).toBe(state.disabled ? "true" : null);
  expect(thumb.getAttribute("aria-readonly")).toBe(state.readOnly ? "true" : null);
  expect(thumb.getAttribute("aria-invalid")).toBe(state.invalid ? "true" : null);
  expect(root.hasAttribute("data-disabled")).toBe(state.disabled);
  expect(root.hasAttribute("data-readonly")).toBe(state.readOnly);
  expect(root.hasAttribute("data-invalid")).toBe(state.invalid);
}

describe("Slider Field inheritance", () => {
  it("inherits disabled, readOnly, and invalid from Field", () => {
    expectState(renderSlider({}, { disabled: true, readOnly: true, invalid: true }), {
      disabled: true,
      readOnly: true,
      invalid: true,
    });
  });

  it("applies control-only states inside a default Field", () => {
    expectState(renderSlider({ disabled: true, readOnly: true, invalid: true }, {}), {
      disabled: true,
      readOnly: true,
      invalid: true,
    });
  });

  it("combines disabled and readOnly with OR and lets explicit invalid win", () => {
    expectState(
      renderSlider(
        { disabled: false, readOnly: false, invalid: false },
        { disabled: true, readOnly: true, invalid: true },
      ),
      { disabled: true, readOnly: true, invalid: false },
    );
  });

  it("keeps its own states outside a Field", () => {
    expectState(renderSlider({}), { disabled: false, readOnly: false, invalid: false });
    document.body.replaceChildren();

    expectState(renderSlider({ disabled: true, readOnly: true, invalid: true }), {
      disabled: true,
      readOnly: true,
      invalid: true,
    });
  });

  it("does not change the value by keyboard when Field is disabled", () => {
    const { thumb } = renderSlider({}, { disabled: true });

    fireEvent.keyDown(thumb, { key: "ArrowRight" });

    expect(thumb).toHaveAttribute("aria-valuenow", "50");
  });

  it("still changes the value by keyboard inside an enabled Field", () => {
    const { thumb } = renderSlider({}, {});

    fireEvent.keyDown(thumb, { key: "ArrowRight" });

    expect(thumb).toHaveAttribute("aria-valuenow", "51");
  });

  it("labels the thumb with the Field label", () => {
    const { getByRole, getByText } = render(
      <FieldRoot>
        <FieldLabel>Volume</FieldLabel>
        <SliderRoot defaultValues={[50]} min={0} max={100}>
          <SliderControl>
            <SliderThumb thumbIndex={0} />
          </SliderControl>
        </SliderRoot>
      </FieldRoot>,
    );

    expect(getByRole("slider")).toHaveAttribute("aria-labelledby", getByText("Volume").id);
  });
});
