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
   * `true`이면 이 Item의 press, 사용자 tap handler, 선택 변경이 막힙니다. Root가 disabled여도 막힙니다.
   * @default false
   */
  disabled?: boolean;

  /** 사용자 tap handler입니다. disabled가 아니면 선택 변경 전에 실행됩니다. */
  bindtap?: ViewProps["bindtap"];

  /** disabled가 아닐 때만 `itemProps`에 포함됩니다. */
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
  /** Root 또는 Item이 disabled이면 `true`입니다. */
  disabled: boolean;
  /**
   * 눌린 동안 `true`입니다. 스크롤 컨테이너 안에서는 누름 지연 뒤에 켜지고 스크롤이 시작되면 꺼지며,
   * 짧은 탭은 잠깐 보여 줍니다. `disabled`이면 항상 `false`입니다.
   */
  pressed: boolean;
  /**
   * Item native view에 펼칩니다. 접근성 기본값은 사용자가 전달한 값보다 우선하지 않습니다.
   * `accessibility-traits` 기본값은 disabled이면 `"disabled"`, `accessibility-value` 기본값은
   * `"selected"`·`"not selected"`입니다.
   */
  itemProps: RadioGroupItemNativeProps;
}

/**
 * @platform Lynx
 *
 * `RadioGroupRoot` 안에서 Item의 선택·disabled·press·접근성 기본값을 제공하는 headless 훅입니다.
 * 이미 선택된 Item을 다시 눌러도 선택을 해제하지 않습니다.
 *
 * 웹 `@seed-design/react-radio-group`의 `getItemProps`와 달리 press 상태를 위해 훅으로 제공합니다.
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
