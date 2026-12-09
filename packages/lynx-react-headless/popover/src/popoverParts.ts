import { createContext, useContext, type Context } from "@lynx-js/react";
import {
  createPresence,
  popoverPrimitive,
  type PopoverPrimitiveOptions,
} from "@seed-design/headless-core";
import { createLynxParts, type LynxPartRoot } from "@seed-design/lynx-react-create-parts";
import type { UsePopoverReturn } from "./usePopover.js";

// 공개 진입점(`index.ts`)이 내보내지 않는 내부 모듈이다.

/**
 * 공유 Popover 상태에 Lynx의 mount(닫힘 전환이 끝날 때까지 Positioner 유지)·측정 epoch를 덧붙인다.
 * 위치는 매 frame 바뀌므로 별도 store에 둔다.
 */
export const lynxPopoverPrimitive = popoverPrimitive
  .extend("lynx-popover")
  .use(createPresence("open"))
  .define({
    api: ({ presence }) => ({
      /** 닫혀 있을 때만 Positioner를 unmount한다. 열려 있으면 `false`를 반환한다. */
      unmount: presence.unmount,
    }),
  });

export type LynxPopoverInstance = ReturnType<typeof lynxPopoverPrimitive.create>;

export const popoverParts = createLynxParts(lynxPopoverPrimitive, {
  trigger: {
    // 열림 상태를 바꾼 뒤 사용자 `bindtap`을 실행한다. Trigger는 눌림 표시가 없어 touch로 다시 렌더링하지 않는다.
    press: {
      onPress: ({ api }) => {
        api.toggle();
      },
      order: "primitive-first",
      trackPressed: false,
    },
    native: (state) => ({
      "accessibility-element": true,
      "accessibility-role-description": "button",
      "accessibility-value": state.open ? "expanded" : "collapsed",
      "accessibility-traits": "button",
    }),
  },
});

// `usePopover` 결과(공개 타입)에 인스턴스를 넣지 않고, 결과마다 같은 `isOpenRef` 객체로 찾는다.
export function getPopoverInstance(
  value: Pick<UsePopoverReturn, "isOpenRef">,
): LynxPopoverInstance {
  const instance = popoverParts.getInstance(value.isOpenRef);
  if (!instance) {
    throw new Error("Popover parts must be rendered with a value returned by usePopover");
  }
  return instance;
}

/** Provider 값으로 `popoverParts.usePart`의 root를 만든다. 이번 렌더에서 Root가 넘긴 옵션을 읽는다. */
export function getPopoverPartRoot(
  instance: LynxPopoverInstance,
): LynxPartRoot<
  PopoverPrimitiveOptions,
  ReturnType<LynxPopoverInstance["get"]>,
  LynxPopoverInstance["api"]
> {
  return { api: instance.api, options: instance.options(), state: instance.get() };
}

export type PopoverParts = Pick<
  UsePopoverReturn,
  "side" | "arrowRef" | "requestPositionUpdate" | "positionStore" | "setOpen"
>;

// Arrow·CloseButton·위치 구독은 열림 상태를 쓰지 않는다. 전체 context를 구독하면 열고 닫을 때마다 따로 commit한다.
export const PopoverPartsContext: Context<PopoverParts | null> = createContext<PopoverParts | null>(
  null,
);

export function usePopoverParts(): PopoverParts {
  const parts = useContext(PopoverPartsContext);
  if (!parts) {
    throw new Error("usePopoverContext must be used within a PopoverRoot");
  }
  return parts;
}
