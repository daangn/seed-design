import { useCallback } from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { togglePrimitive } from "@seed-design/headless-core";
import { createLynxParts } from "@seed-design/lynx-react-create-parts";
import type { UsePressTapReturn } from "@seed-design/lynx-react-use-press-tap";

export interface UseToggleStateProps {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
}

type ViewProps = IntrinsicElements["view"];
type MainThreadTouchProps = Pick<
  ViewProps,
  "main-thread:bindtouchstart" | "main-thread:bindtouchend" | "main-thread:bindtouchcancel"
>;

export interface UseToggleProps extends UseToggleStateProps, MainThreadTouchProps {
  /**
   * 토글의 비활성화 여부입니다. `true`이면 tap·`main-thread:bindtap`·눌림 상태가 막히고
   * `accessibility-traits`가 `"disabled"`가 됩니다.
   * @default false
   */
  disabled?: boolean;
  /** 사용자 tap handler입니다. disabled가 아니면 pressed 전이보다 먼저 실행됩니다. */
  bindtap?: ViewProps["bindtap"];
  /** 사용자 Main Thread tap handler입니다. disabled인 동안에는 연결된 채로 호출되지 않습니다. */
  "main-thread:bindtap"?: ViewProps["main-thread:bindtap"];
}

export type UseToggleReturn = ReturnType<typeof useToggle>;

const toggleParts = createLynxParts(togglePrimitive, {
  root: {
    press: {
      onPress: ({ api }) => {
        api.toggle();
      },
      disabled: (state) => state.disabled,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-traits": state.disabled ? ("disabled" as const) : ("button" as const),
      "accessibility-role-description": "toggle button",
      "accessibility-value": state.pressed ? "pressed" : "not pressed",
    }),
  },
});

/**
 * @platform Lynx
 *
 * Toggle(pressed) 상태 + tap 인터랙션을 묶는 headless 훅.
 *
 * 웹 `@seed-design/react-toggle`은 `onClick` + `data-pressed`/`aria-pressed`로 동작하지만,
 * Lynx는 click/attribute selector가 없으므로 `createLynxParts`로 tap/press 인터랙션과
 * `togglePrimitive` 상태를 조합한다. 시각 상태는 소비 측(`lynx-react`)이 `pressed`/`active`를
 * recipe variant로 전달한다.
 */
export function useToggle(props: UseToggleProps) {
  const { pressed, defaultPressed, onPressedChange, disabled, ...partProps } = props;

  const root = toggleParts.useRoot({
    pressed,
    defaultPressed,
    onPressedChange,
    disabled,
  });

  const {
    state,
    interaction: { pressed: active },
    props: rootProps,
  } = toggleParts.usePart("root", root, partProps);

  const toggle = useCallback(() => {
    "background only";
    root.api.setPressed(!root.instance.get().pressed);
  }, [root.api, root.instance]);

  return {
    /** 토글 on/off 상태 (예: 좋아요 채움) */
    pressed: state.pressed,
    /** 상태를 반전한다. (disabled 차단은 rootProps가 담당) */
    toggle,
    disabled: state.disabled,
    /** 손가락으로 누르고 있는 동안 true (눌림 시각 피드백용) */
    active,
    /**
     * Toggle root 요소(`<view>`)에 펼친다. disabled가 아니면 tap 시 사용자 `bindtap` 뒤에 toggle한다.
     * 소비자의 `main-thread:bindtouch*`는 누름 상태와 합성된 handler로 포함된다.
     * 접근성 기본값은 뒤에 펼친 props로 덮어쓸 수 있다.
     */
    rootProps: {
      ...(rootProps as Omit<UsePressTapReturn, "pressed">),
      "accessibility-element": true,
      "accessibility-traits": state.disabled ? ("disabled" as const) : ("button" as const),
      "accessibility-role-description": "toggle button",
      "accessibility-value": state.pressed ? "pressed" : "not pressed",
    },
  };
}
