import { createToggle } from "./behaviors";
import { primitive } from "./compose";

export interface TogglePrimitiveOptions {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  disabled?: boolean;
}

export interface TogglePrimitiveState {
  pressed: boolean;
}

export interface ToggleSlotState {
  pressed: boolean;
  disabled: boolean;
}

const slotState = (
  state: TogglePrimitiveState,
  options: TogglePrimitiveOptions,
): ToggleSlotState => ({
  pressed: state.pressed,
  disabled: options.disabled ?? false,
});

export const togglePrimitive = primitive<TogglePrimitiveOptions>("toggle")
  .use(createToggle("pressed", { locked: (options) => options.disabled ?? false }))
  .define({
    api: ({ pressed }) => ({
      /** Programmatic path. Ignores `disabled`. */
      setPressed: pressed.set,
      /** User input path. No-op while `disabled`. */
      toggle: pressed.toggle,
    }),
    slots: { root: slotState },
  });
