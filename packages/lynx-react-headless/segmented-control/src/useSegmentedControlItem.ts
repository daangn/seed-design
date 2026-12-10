import { useEffect, useMemo, useSyncExternalStore } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";
import { segmentedControlParts } from "./segmentedControlParts.js";
import { useSegmentedControlItemDependencies } from "./useSegmentedControlContext.js";

type ViewProps = IntrinsicElements["view"];

type ItemAccessibilityProps = Pick<
  ViewProps,
  "accessibility-element" | "accessibility-role-description" | "accessibility-traits"
>;

const subscribeNothing = () => () => {};

export interface UseSegmentedControlItemProps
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

  /** 사용자 tap handler입니다. disabled가 아니면 선택 변경 다음에 실행됩니다. */
  bindtap?: ViewProps["bindtap"];

  /** disabled가 아닐 때만 `itemProps`에 포함됩니다. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];

  /**
   * `pressed`를 정하는 Main Thread 눌림 판단에 반응하는 Main Thread 함수입니다. 예: Scale Feedback의
   * `mainThreadOnPressedChange`.
   */
  mainThreadOnPressedChange?: (pressed: boolean) => void;
}

export type SegmentedControlItemNativeProps = Required<
  Pick<ViewProps, "accessibility-element" | "accessibility-role-description">
> &
  Pick<ViewProps, "accessibility-traits" | "accessibility-value"> &
  Omit<UsePressTapReturn, "pressed">;

export interface UseSegmentedControlItemReturn {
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
   * Item native view에 펼칩니다. `accessibility-traits`는 disabled이면 `"disabled"`, 선택되면
   * `"selected"`이고, 그 밖에는 전달한 값(기본 `"button"`)입니다. `accessibility-value`는
   * `"selected"`·`"not selected"`입니다. 소비자의 `main-thread:bindtouch*`는 이 훅에 넘겨야
   * 눌림 상태와 합성된 handler로 포함됩니다.
   */
  itemProps: SegmentedControlItemNativeProps;
}

/**
 * @platform Lynx
 *
 * `SegmentedControlRoot` 안에서 Item을 등록하고 선택·disabled·press·접근성 기본값을 제공하는 headless 훅입니다.
 * 마운트할 때 값을 Root에 등록하고 언마운트할 때 해제합니다.
 */
export function useSegmentedControlItem(
  props: UseSegmentedControlItemProps,
): UseSegmentedControlItemReturn {
  const {
    value,
    disabled: itemDisabled = false,
    mainThreadOnPressedChange,
    "accessibility-element": accessibilityElement = true,
    "accessibility-role-description": accessibilityRoleDescription = "radio",
    "accessibility-traits": accessibilityTraits,
    ...partProps
  } = props;

  const {
    valueStore,
    disabled: rootDisabled,
    registerItem,
    instance,
    api,
  } = useSegmentedControlItemDependencies();

  const disabled = rootDisabled || itemDisabled;
  const slot = segmentedControlParts.useSlotState("item", instance, value);

  const storeChecked = useSyncExternalStore(
    instance ? subscribeNothing : valueStore.subscribe,
    () => valueStore.getSnapshot() === value,
  );

  const checked = slot ? slot.checked : storeChecked;

  useEffect(() => {
    "background only";
    return registerItem(value);
  }, [registerItem, value]);

  const {
    interaction: { pressed },
    props: pressProps,
  } = segmentedControlParts.usePart(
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

  const resolvedAccessibilityTraits = disabled
    ? "disabled"
    : checked
      ? "selected"
      : (accessibilityTraits ?? "button");

  return useMemo<UseSegmentedControlItemReturn>(
    () => ({
      value,
      checked,
      disabled,
      pressed,
      itemProps: {
        ...pressProps,
        "accessibility-element": accessibilityElement,
        "accessibility-role-description": accessibilityRoleDescription,
        "accessibility-traits": resolvedAccessibilityTraits,
        "accessibility-value": checked ? "selected" : "not selected",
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
    ],
  );
}
