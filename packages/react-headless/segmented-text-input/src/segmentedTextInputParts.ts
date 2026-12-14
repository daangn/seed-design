import { ariaAttr, dataAttr } from "@seed-design/dom-utils";
import {
  segmentedTextInputPrimitive,
  type SegmentedTextInputRootSlotState,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";

// Internal module; not exported from the package entry point.

const stateAttrs = (state: SegmentedTextInputRootSlotState) => ({
  "data-disabled": dataAttr(state.disabled),
  "data-readonly": dataAttr(state.readOnly),
  "data-invalid": dataAttr(state.invalid),
});

/** @internal */
export const segmentedTextInputParts = /*#__PURE__*/ (() =>
  createReactParts(segmentedTextInputPrimitive, {
    root: {
      attrs: (state) => ({ "data-focus": dataAttr(state.focused), ...stateAttrs(state) }),
    },
    segment: {
      attrs: (state) => ({
        "data-empty": dataAttr(state.empty),
        ...stateAttrs(state),
        value: state.value,
        disabled: state.disabled,
        readOnly: state.readOnly,
        "aria-invalid": ariaAttr(state.invalid),
        "aria-required": ariaAttr(state.required),
      }),
    },
  }))();
