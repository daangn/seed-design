import { useMemo, useSyncExternalStore } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";
import { radioGroupParts } from "./radioGroupParts.js";
import { useRadioGroupItemDependencies } from "./useRadioGroupContext.js";

type ViewProps = IntrinsicElements["view"];

type ItemAccessibilityProps = Pick<
  ViewProps,
  | "accessibility-element"
  | "accessibility-role-description"
  | "accessibility-traits"
  | "accessibility-value"
>;

const subscribeNothing = () => () => {};

export interface UseRadioGroupItemProps
  extends
    ItemAccessibilityProps,
    Pick<
      ViewProps,
      | "main-thread:bindtouchstart"
      | "main-thread:bindtouchmove"
      | "main-thread:bindtouchend"
      | "main-thread:bindtouchcancel"
    > {
  value: string;

  /**
   * When `true`, blocks press, user tap handlers, and selection changes for this item. A disabled
   * root blocks them as well.
   * @default false
   */
  disabled?: boolean;

  /** User tap handler. Runs before the selection changes unless disabled. */
  bindtap?: ViewProps["bindtap"];

  /** Included in `itemProps` only when not disabled. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];

  /**
   * `pressed`를 정하는 Main Thread 눌림 판단에 반응하는 Main Thread 함수입니다. 예: Scale Feedback의
   * `mainThreadOnPressedChange`.
   */
  mainThreadOnPressedChange?: (pressed: boolean) => void;
}

export type RadioGroupItemNativeProps = Required<
  Pick<
    ViewProps,
    "accessibility-element" | "accessibility-role-description" | "accessibility-value"
  >
> &
  Required<Pick<ViewProps, "flatten">> &
  Pick<ViewProps, "accessibility-traits"> &
  Omit<UsePressTapReturn, "pressed">;

export interface UseRadioGroupItemReturn {
  value: string;
  checked: boolean;
  /** `true` when the root or the item is disabled. */
  disabled: boolean;
  /**
   * 눌린 동안 `true`입니다. 스크롤 컨테이너 안에서는 누름 지연 뒤에 켜지고 스크롤이 시작되면 꺼지며,
   * 짧은 탭은 잠깐 보여 줍니다. `disabled`이면 항상 `false`입니다.
   */
  pressed: boolean;
  /**
   * Spread onto the item native view. Default accessibility props do not override user-supplied
   * values. `accessibility-traits` defaults to `"disabled"` when disabled, and `accessibility-value`
   * defaults to `"selected"` or `"not selected"`.
   */
  itemProps: RadioGroupItemNativeProps;
}

/**
 * @platform Lynx
 *
 * Headless hook providing item selection, disabled, press, and default accessibility props inside
 * `RadioGroupRoot`. Pressing an already selected item does not deselect it.
 *
 * Unlike `getItemProps` in web `@seed-design/react-radio-group`, this is a hook because it holds
 * press state.
 */
export function useRadioGroupItem(props: UseRadioGroupItemProps): UseRadioGroupItemReturn {
  const {
    value,
    disabled: itemDisabled = false,
    mainThreadOnPressedChange,
    "accessibility-element": accessibilityElement = true,
    "accessibility-role-description": accessibilityRoleDescription = "radio",
    "accessibility-traits": accessibilityTraits,
    "accessibility-value": accessibilityValue,
    ...partProps
  } = props;

  const { valueStore, disabled: rootDisabled, instance, api } = useRadioGroupItemDependencies();
  const disabled = rootDisabled || itemDisabled;
  const slot = radioGroupParts.useSlotState("item", instance, value);

  const storeChecked = useSyncExternalStore(
    instance ? subscribeNothing : valueStore.subscribe,
    () => valueStore.getSnapshot() === value,
  );

  const checked = slot ? slot.checked : storeChecked;

  const {
    interaction: { pressed },
    props: pressProps,
  } = radioGroupParts.usePart(
    "item",
    {
      instance,
      api,
      state: { value: valueStore.getSnapshot() },
      options: { disabled: rootDisabled },
    },
    partProps,
    { key: value, disabled, mainThreadOnPressedChange },
  );

  const resolvedAccessibilityTraits = accessibilityTraits ?? (disabled ? "disabled" : undefined);
  const resolvedAccessibilityValue = accessibilityValue ?? (checked ? "selected" : "not selected");

  return useMemo<UseRadioGroupItemReturn>(
    () => ({
      value,
      checked,
      disabled,
      pressed,
      itemProps: {
        ...pressProps,
        flatten: false,
        "accessibility-element": accessibilityElement,
        "accessibility-role-description": accessibilityRoleDescription,
        "accessibility-traits": resolvedAccessibilityTraits,
        "accessibility-value": resolvedAccessibilityValue,
      },
    }),
    [
      value,
      checked,
      disabled,
      pressed,
      pressProps,
      accessibilityElement,
      accessibilityRoleDescription,
      resolvedAccessibilityTraits,
      resolvedAccessibilityValue,
    ],
  );
}
