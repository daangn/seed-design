import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import type * as React from "react";

import { FieldRoot } from "../Field/Field";
import {
  CheckboxControl,
  CheckboxHiddenInput,
  CheckboxRoot,
  type CheckboxRootProps,
} from "./Checkbox";

afterEach(() => {
  document.body.replaceChildren();
});

function renderCheckbox(props: CheckboxRootProps, field?: React.ComponentProps<typeof FieldRoot>) {
  const checkbox = (
    <CheckboxRoot {...props}>
      <CheckboxControl />
      <CheckboxHiddenInput aria-label="Agree" />
    </CheckboxRoot>
  );

  const { getByLabelText } = render(
    field ? <FieldRoot {...field}>{checkbox}</FieldRoot> : checkbox,
  );

  const input = getByLabelText("Agree");
  const root = input.closest("label");
  if (!root) throw new Error("Checkbox root not rendered");

  return { input, root };
}

function expectState(
  { input, root }: ReturnType<typeof renderCheckbox>,
  state: { disabled: boolean; invalid: boolean; required: boolean },
) {
  expect((input as HTMLInputElement).disabled).toBe(state.disabled);
  expect((input as HTMLInputElement).required).toBe(state.required);
  expect(input.getAttribute("aria-invalid") === "true").toBe(state.invalid);
  expect(root.hasAttribute("data-disabled")).toBe(state.disabled);
  expect(root.hasAttribute("data-invalid")).toBe(state.invalid);
  expect(root.hasAttribute("data-required")).toBe(state.required);
}

describe("Checkbox Field inheritance", () => {
  it("inherits disabled, invalid, and required from Field", () => {
    expectState(renderCheckbox({}, { disabled: true, invalid: true, required: true }), {
      disabled: true,
      invalid: true,
      required: true,
    });
  });

  it("applies control-only states inside a default Field", () => {
    expectState(renderCheckbox({ disabled: true, invalid: true, required: true }, {}), {
      disabled: true,
      invalid: true,
      required: true,
    });
  });

  it("combines disabled with OR and lets explicit invalid and required win", () => {
    expectState(
      renderCheckbox(
        { disabled: false, invalid: false, required: false },
        { disabled: true, invalid: true, required: true },
      ),
      { disabled: true, invalid: false, required: false },
    );
  });

  it("ignores Field readOnly because Checkbox has no readOnly state", () => {
    expectState(renderCheckbox({}, { readOnly: true }), {
      disabled: false,
      invalid: false,
      required: false,
    });
  });

  it("keeps its own states outside a Field", () => {
    expectState(renderCheckbox({}), { disabled: false, invalid: false, required: false });
    document.body.replaceChildren();

    expectState(renderCheckbox({ disabled: true, invalid: true, required: true }), {
      disabled: true,
      invalid: true,
      required: true,
    });
  });
});
