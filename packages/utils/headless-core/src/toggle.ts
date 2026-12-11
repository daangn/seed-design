import { createToggle } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface TogglePrimitiveOptions {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  disabled?: boolean;
}

/** @internal */
export interface TogglePrimitiveState {
  pressed: boolean;
}

/** @internal */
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

/** @internal */
export const togglePrimitive = /*#__PURE__*/ (() =>
  primitive<TogglePrimitiveOptions>("toggle")
    .use(createToggle("pressed", { locked: (options) => options.disabled ?? false }))
    .define({
      api: ({ pressed }) => ({
        /** Programmatic path. Ignores `disabled`. */
        setPressed: pressed.set,
        /** User input path. No-op while `disabled`. */
        toggle: pressed.toggle,
      }),
      slots: { root: slotState },
    }))();
