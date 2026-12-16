import { useMemo } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";
import { quantityPickerParts } from "./quantityPickerParts.js";
import { useQuantityPickerContext } from "./useQuantityPickerContext.js";

type ViewProps = IntrinsicElements["view"];

type ButtonAccessibilityProps = Pick<
  ViewProps,
  | "accessibility-element"
  | "accessibility-label"
  | "accessibility-role-description"
  | "accessibility-traits"
  | "flatten"
>;

type MainThreadTouchProps = Pick<
  ViewProps,
  | "main-thread:bindtouchstart"
  | "main-thread:bindtouchmove"
  | "main-thread:bindtouchend"
  | "main-thread:bindtouchcancel"
>;

export interface UseQuantityPickerButtonProps
  extends ButtonAccessibilityProps, MainThreadTouchProps {
  /** 사용자 tap handler입니다. action이 막혀 있지 않을 때만 수량 변경 또는 Remove 전에 실행됩니다. */
  bindtap?: ViewProps["bindtap"];
  /** action이 막혀 있지 않을 때만 `buttonProps`에 포함됩니다. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];
}

export interface UseQuantityPickerButtonReturn {
  /** `disabled`, `readOnly` 또는 경계로 action을 실행할 수 없으면 `true`입니다. */
  disabled: boolean;
  /** 이 action이 loading 상태이면 `true`입니다. */
  loading: boolean;
  /** `disabled`와 `loading`이 모두 `false`일 때만 `true`입니다. */
  interactive: boolean;
  /** 누르고 있는 동안 `true`입니다. `interactive`가 아니면 항상 `false`입니다. */
  pressed: boolean;
  /**
   * 버튼 native view에 펼칩니다. 소비자의 `main-thread:bindtouch*`는 view가 아니라 이 훅에 넘겨야
   * 눌림 상태와 합성된 handler로 포함됩니다.
   */
  buttonProps: Required<
    Pick<
      ButtonAccessibilityProps,
      | "accessibility-element"
      | "accessibility-role-description"
      | "accessibility-traits"
      | "flatten"
    >
  > &
    Pick<ButtonAccessibilityProps, "accessibility-label"> &
    MainThreadTouchProps & {
      bindtap: UsePressTapReturn["bindtap"];
      bindtouchstart: UsePressTapReturn["bindtouchstart"];
      bindtouchend: UsePressTapReturn["bindtouchend"];
      bindtouchcancel: UsePressTapReturn["bindtouchcancel"];
      "main-thread:bindtap"?: UsePressTapReturn["main-thread:bindtap"];
    };
}

export interface UseQuantityPickerDecrementButtonReturn extends UseQuantityPickerButtonReturn {
  /** Remove 동작으로 전환되었으면 `true`입니다. 이때 `accessibility-label`은 사용자 값 대신 Root의 `removeAccessibilityLabel`입니다. */
  isRemoveButton: boolean;
}

function useQuantityPickerButton(
  slot: "decrement" | "increment",
  props: UseQuantityPickerButtonProps,
  accessibilityLabel: string | undefined,
): UseQuantityPickerDecrementButtonReturn {
  const context = useQuantityPickerContext();
  const instance = quantityPickerParts.getInstance(context.increment);

  if (!instance) {
    throw new Error("QuantityPicker buttons require a context value returned by useQuantityPicker");
  }

  const {
    state,
    interaction: { pressed },
    props: buttonProps,
  } = quantityPickerParts.usePart(
    slot,
    { instance, api: instance.api, options: instance.options(), state: instance.get() },
    { ...props, "accessibility-label": accessibilityLabel },
  );

  const { disabled, loading, isRemoveButton } = state;

  return useMemo<UseQuantityPickerDecrementButtonReturn>(
    () => ({
      disabled,
      loading,
      interactive: !disabled && !loading,
      pressed,
      isRemoveButton,
      buttonProps: buttonProps as UseQuantityPickerButtonReturn["buttonProps"],
    }),
    [disabled, loading, pressed, isRemoveButton, buttonProps],
  );
}

/**
 * @platform Lynx
 *
 * `QuantityPickerRoot` 안에서 Decrement 버튼의 tap·눌림 상태·접근성을 연결합니다.
 * 값이 `min`이고 `removable`이면 값을 바꾸지 않고 `onRemove`만 호출합니다.
 */
export function useQuantityPickerDecrementButton(
  props: UseQuantityPickerButtonProps = {},
): UseQuantityPickerDecrementButtonReturn {
  const context = useQuantityPickerContext();

  // As in React QuantityPicker, the Remove name takes precedence over the user label.
  return useQuantityPickerButton(
    "decrement",
    props,
    context.isRemoveButton ? context.removeAccessibilityLabel : props["accessibility-label"],
  );
}

/**
 * @platform Lynx
 *
 * `QuantityPickerRoot` 안에서 Increment 버튼의 tap·눌림 상태·접근성을 연결합니다.
 */
export function useQuantityPickerIncrementButton(
  props: UseQuantityPickerButtonProps = {},
): UseQuantityPickerButtonReturn {
  return useQuantityPickerButton("increment", props, props["accessibility-label"]);
}
