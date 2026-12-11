import type {
  RadioGroupItemSlotState,
  RadioGroupPrimitiveOptions,
  RadioGroupRootSlotState,
} from "@seed-design/headless-core";
import { defineScenarios } from "./index";

export const RADIO_GROUP_ITEMS = ["a", "b", "c"] as const;

export const radioGroupScenarios = defineScenarios<
  Pick<
    RadioGroupPrimitiveOptions,
    "value" | "defaultValue" | "onValueChange" | "disabled" | "invalid"
  > & {
    /** `disabled`로 렌더링할 Item 값입니다. 그룹은 `RADIO_GROUP_ITEMS`를 렌더링합니다. */
    disabledItems?: string[];
  },
  { root: RadioGroupRootSlotState; item: RadioGroupItemSlotState }
>("radio-group", {
  callbacks: { onValueChange: (value: string) => [value] },
  scenarios: [
    {
      name: "selects the pressed item",
      steps: [
        { expect: { slots: { root: { value: undefined, disabled: false, invalid: false } } } },
        { press: "item:b" },
        {
          expect: {
            calls: [["onValueChange", "b"]],
            slots: {
              root: { value: "b" },
              "item:a": { checked: false },
              "item:b": { checked: true },
            },
          },
        },
        { press: "item:c" },
        {
          expect: {
            calls: [["onValueChange", "c"]],
            slots: { "item:b": { checked: false }, "item:c": { checked: true } },
          },
        },
      ],
    },
    {
      name: "starts from defaultValue",
      props: { defaultValue: "a" },
      steps: [
        { expect: { calls: [], slots: { root: { value: "a" }, "item:a": { checked: true } } } },
      ],
    },
    {
      name: "keeps the selection when the selected item is pressed again",
      props: { defaultValue: "a" },
      steps: [
        { press: "item:a" },
        { expect: { calls: [], slots: { root: { value: "a" }, "item:a": { checked: true } } } },
      ],
    },
    {
      name: "reports a controlled selection without changing the value",
      props: { value: "a" },
      steps: [
        { press: "item:b" },
        {
          expect: {
            calls: [["onValueChange", "b"]],
            slots: { "item:a": { checked: true }, "item:b": { checked: false } },
          },
        },
        { setProps: { value: "b" } },
        { expect: { calls: [], slots: { root: { value: "b" }, "item:b": { checked: true } } } },
      ],
    },
    {
      name: "blocks every item while the group is disabled",
      props: { disabled: true },
      steps: [
        { press: "item:b" },
        {
          expect: {
            calls: [],
            slots: { root: { value: undefined, disabled: true }, "item:b": { checked: false } },
          },
        },
      ],
    },
    {
      name: "blocks only the disabled item",
      props: { disabledItems: ["b"] },
      steps: [
        { press: "item:b" },
        { expect: { calls: [], slots: { "item:b": { checked: false } } } },
        { press: "item:c" },
        { expect: { calls: [["onValueChange", "c"]], slots: { "item:c": { checked: true } } } },
      ],
    },
    {
      name: "exposes invalid on the root",
      props: { invalid: true },
      steps: [{ expect: { calls: [], slots: { root: { invalid: true } } } }],
    },
  ],
});
