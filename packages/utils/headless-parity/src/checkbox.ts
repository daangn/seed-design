import type {
  CheckboxPrimitiveOptions,
  CheckboxSlotState,
  FieldStateInput,
} from "@seed-design/headless-core";
import { defineScenarios } from "./index";

const REACT_FIELD =
  "React headless Checkbox does not read Field; the styled Checkbox resolves it with useInheritedFieldState";

export const checkboxScenarios = defineScenarios<
  Pick<
    CheckboxPrimitiveOptions,
    "checked" | "defaultChecked" | "onCheckedChange" | "indeterminate" | "disabled"
  > & {
    /** 이 props로 만든 Field 안에 Checkbox를 렌더링합니다. */
    field?: Pick<FieldStateInput, "disabled">;
  },
  { root: CheckboxSlotState }
>("checkbox", {
  callbacks: { onCheckedChange: (checked: boolean) => [checked] },
  scenarios: [
    {
      name: "toggles uncontrolled state on press",
      steps: [
        { expect: { slots: { root: { checked: false, disabled: false } } } },
        { press: "root" },
        { expect: { calls: [["onCheckedChange", true]], slots: { root: { checked: true } } } },
        { press: "root" },
        { expect: { calls: [["onCheckedChange", false]], slots: { root: { checked: false } } } },
      ],
    },
    {
      name: "starts from defaultChecked",
      props: { defaultChecked: true },
      steps: [{ expect: { calls: [], slots: { root: { checked: true } } } }],
    },
    {
      name: "reports a controlled press without changing the value",
      props: { checked: false },
      steps: [
        { press: "root" },
        { expect: { calls: [["onCheckedChange", true]], slots: { root: { checked: false } } } },
        { setProps: { checked: true } },
        { expect: { calls: [], slots: { root: { checked: true } } } },
      ],
    },
    {
      name: "blocks presses while disabled",
      props: { disabled: true },
      steps: [
        { press: "root" },
        { expect: { calls: [], slots: { root: { checked: false, disabled: true } } } },
      ],
    },
    {
      name: "moves an indeterminate checkbox to !checked and leaves clearing indeterminate to the parent",
      props: { checked: true, indeterminate: true },
      steps: [
        { expect: { slots: { root: { indeterminate: true } } } },
        { press: "root" },
        {
          expect: {
            calls: [["onCheckedChange", false]],
            slots: { root: { checked: true, indeterminate: true } },
          },
        },
        { setProps: { checked: false, indeterminate: false } },
        { expect: { calls: [], slots: { root: { checked: false, indeterminate: false } } } },
      ],
    },
    {
      name: "inherits disabled from Field",
      props: { field: { disabled: true } },
      skip: { react: REACT_FIELD },
      steps: [
        { press: "root" },
        { expect: { calls: [], slots: { root: { checked: false, disabled: true } } } },
      ],
    },
    {
      name: "stays disabled inside a disabled Field when disabled={false}",
      props: { disabled: false, field: { disabled: true } },
      skip: { react: REACT_FIELD },
      steps: [{ expect: { calls: [], slots: { root: { disabled: true } } } }],
    },
  ],
});
