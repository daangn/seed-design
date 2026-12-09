import { createContext, useContext, type Context } from "@lynx-js/react";
import type { CSSProperties, IntrinsicElements, NodesRef } from "@lynx-js/types";

type ViewProps = IntrinsicElements["view"];
type LayoutHandler = NonNullable<ViewProps["bindlayoutchange"]>;

/** Connection info that `SelectContent` passes to the list viewport. */
export interface SelectScrollAreaBinding {
  scrollAreaProps: {
    ref: (node: NodesRef | null) => void;
    /** id used to measure item positions in the list relative to the viewport. */
    id: string | undefined;
    "scroll-orientation": "vertical";
    /** `true` only when the list is taller than the computed height. */
    "enable-scroll": boolean;
    /** Viewport height after positioning. */
    style: CSSProperties | undefined;
  };
  /**
   * Spread onto the native `<view>` that wraps the whole list inside the viewport. Its size is used
   * for positioning.
   */
  contentProps: {
    ref: (node: NodesRef | null) => void;
    bindlayoutchange: LayoutHandler;
  };
}

export const SelectScrollAreaContext: Context<SelectScrollAreaBinding | null> =
  createContext<SelectScrollAreaBinding | null>(null);

/**
 * @platform Lynx
 *
 * Reads the props to spread onto the list viewport (`scroll-view`) and the list `<view>` inside it,
 * within `SelectContent`. `SelectContent` computes position from the list `<view>` size and, on
 * open, scrolls the viewport to show the selected item. Use this to render the viewport yourself
 * instead of using `SelectScrollArea`.
 */
export function useSelectScrollArea(): SelectScrollAreaBinding {
  const binding = useContext(SelectScrollAreaContext);
  if (!binding) throw new Error("useSelectScrollArea must be used within a SelectContent");
  return binding;
}
