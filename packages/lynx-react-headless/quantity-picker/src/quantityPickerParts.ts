import {
  quantityPickerPrimitive,
  type QuantityPickerButtonSlotState,
} from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { IntrinsicElements } from "@lynx-js/types";

type ViewProps = IntrinsicElements["view"];

// Internal module; not exported from the package entry point.

const buttonNative = (state: QuantityPickerButtonSlotState): Partial<ViewProps> => ({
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
      order: "primitive-first",
    },
    native: buttonNative,
  },
  increment: {
    press: {
      onPress: ({ api }) => {
        api.increment();
      },
      disabled: blocked,
      order: "primitive-first",
    },
    native: buttonNative,
  },
});
