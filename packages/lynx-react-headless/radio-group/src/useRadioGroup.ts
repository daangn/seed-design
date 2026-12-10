import type { IntrinsicElements } from "@lynx-js/types";
import type { ValueStore } from "@seed-design/lynx-react-use-controllable-state";
import { useRadioGroupRoot } from "./radioGroupParts.js";

type ViewProps = IntrinsicElements["view"];

type RootAccessibilityProps = Pick<
  ViewProps,
  "accessibility-element" | "accessibility-role-description" | "accessibility-traits"
>;

export interface UseRadioGroupStateProps {
  /** Controlled selected value. When set, selecting an item only invokes `onValueChange`. */
  value?: string;

  /** Initial selected value for uncontrolled usage. */
  defaultValue?: string;

  onValueChange?: (value: string) => void;
}

export interface UseRadioGroupProps extends UseRadioGroupStateProps, RootAccessibilityProps {
  /**
   * When `true`, blocks press, user tap handlers, and selection changes on every item, and
   * defaults the root `accessibility-traits` to `"disabled"`.
   * @default false
   */
  disabled?: boolean;

  /**
   * Marks the selected value as invalid. Lynx has no matching accessibility attribute, so this is
   * provided through context only and not as a native prop.
   * @default false
   */
  invalid?: boolean;
}

export interface UseRadioGroupReturn {
  value: string | undefined;
  /**
   * Store of the selected value. Elements that only need to know whether they are selected, such
   * as items, subscribe with `useSyncExternalStore` so only the affected elements re-render.
   */
  valueStore: ValueStore<string | undefined>;
  /** Updates the selected value. When controlled, only invokes `onValueChange`. Ignores `disabled`. */
  setValue: (value: string) => void;
  disabled: boolean;
  invalid: boolean;
  /**
   * Spread onto the root native view. Default accessibility props do not override user-supplied
   * values. The root is not an accessibility element by default so it does not hide its items.
   * `accessibility-traits` defaults to `"disabled"` when disabled.
   */
  rootProps: Required<Pick<ViewProps, "accessibility-element" | "accessibility-role-description">> &
    Pick<ViewProps, "accessibility-traits">;
}

/**
 * @platform Lynx
 *
 * Headless hook providing the single selected value, disabled and invalid state, and default root
 * accessibility props for RadioGroup.
 *
 * Differences from web `@seed-design/react-radio-group`:
 * - There is no form submission model, so there is no `name`, `form`, or hidden input.
 * - There is no DOM id based label and description wiring, and no hover or focus state.
 */
export function useRadioGroup(props: UseRadioGroupProps = {}): UseRadioGroupReturn {
  return useRadioGroupRoot(props, true);
}
