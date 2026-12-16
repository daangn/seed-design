import {
  quantityPickerPrimitive,
  type QuantityPickerButtonSlotState,
} from "@seed-design/headless-core";
import { createLynxParts, type LynxPartAttrs } from "@seed-design/lynx-react-create-parts";

// Internal module; not exported from the package entry point.

const buttonAttrs = (state: QuantityPickerButtonSlotState): LynxPartAttrs => ({
  "accessibility-element": true,
  "accessibility-role-description": "button",
  "accessibility-traits": state.disabled || state.loading ? "disabled" : "button",
  flatten: false,
});

const blocked = (state: QuantityPickerButtonSlotState) => state.disabled || state.loading;

/** @internal */
export const quantityPickerParts = createLynxParts(quantityPickerPrimitive, {
  decrement: {
    press: {
      onPress: ({ api }) => {
        api.decrement();
      },
      disabled: blocked,
    },
    attrs: buttonAttrs,
  },
  increment: {
    press: {
      onPress: ({ api }) => {
        api.increment();
      },
      disabled: blocked,
    },
    attrs: buttonAttrs,
  },
});
