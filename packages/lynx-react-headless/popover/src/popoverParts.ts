import { createContext, useContext, type Context } from "@lynx-js/react";
import type { UsePopoverReturn } from "./usePopover.js";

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
