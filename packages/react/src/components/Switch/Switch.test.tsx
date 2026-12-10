import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import type * as React from "react";

import { FieldRoot } from "../Field/Field";
import { SwitchControl, SwitchHiddenInput, SwitchRoot, type SwitchRootProps } from "./Switch";

afterEach(() => {
  document.body.replaceChildren();
});

function renderSwitch(props: SwitchRootProps, field?: React.ComponentProps<typeof FieldRoot>) {
  const control = (
    <SwitchRoot {...props}>
      <SwitchControl />
      <SwitchHiddenInput aria-label="Notify" />
    </SwitchRoot>
  );

  const { getByLabelText } = render(field ? <FieldRoot {...field}>{control}</FieldRoot> : control);
  const input = getByLabelText("Notify");
  const root = input.closest("label");
  if (!root) throw new Error("Switch root not rendered");

  return { input, root };
}

function expectState(
  { input, root }: ReturnType<typeof renderSwitch>,
  state: { disabled: boolean; invalid: boolean; required: boolean },
) {
  expect((input as HTMLInputElement).disabled).toBe(state.disabled);
  expect((input as HTMLInputElement).required).toBe(state.required);
  expect(input.getAttribute("aria-invalid") === "true").toBe(state.invalid);
  expect(root.hasAttribute("data-disabled")).toBe(state.disabled);
  expect(root.hasAttribute("data-invalid")).toBe(state.invalid);
  expect(root.hasAttribute("data-required")).toBe(state.required);
}

describe("Switch Field inheritance", () => {
  it("inherits disabled, invalid, and required from Field", () => {
    expectState(renderSwitch({}, { disabled: true, invalid: true, required: true }), {
      disabled: true,
      invalid: true,
      required: true,
    });
  });

  it("applies control-only states inside a default Field", () => {
    expectState(renderSwitch({ disabled: true, invalid: true, required: true }, {}), {
      disabled: true,
      invalid: true,
      required: true,
    });
  });

  it("combines disabled with OR and lets explicit invalid and required win", () => {
    expectState(
      renderSwitch(
        { disabled: false, invalid: false, required: false },
        { disabled: true, invalid: true, required: true },
      ),
      { disabled: true, invalid: false, required: false },
    );
  });

  it("ignores Field readOnly because Switch has no readOnly state", () => {
    expectState(renderSwitch({}, { readOnly: true }), {
      disabled: false,
      invalid: false,
      required: false,
    });
  });

  it("keeps its own states outside a Field", () => {
    expectState(renderSwitch({}), { disabled: false, invalid: false, required: false });
    document.body.replaceChildren();

    expectState(renderSwitch({ disabled: true, invalid: true, required: true }), {
      disabled: true,
      invalid: true,
      required: true,
    });
  });
});
