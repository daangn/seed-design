import { createToggle } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface SideNavigationPrimitiveOptions {
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

/** @internal */
export interface SideNavigationPrimitiveState {
  collapsed: boolean;
}

/** @internal */
export interface SideNavigationRootSlotState {
  collapsed: boolean;
}

/** @internal */
export const sideNavigationPrimitive = /*#__PURE__*/ (() =>
  primitive<SideNavigationPrimitiveOptions>("side-navigation")
    .use(createToggle("collapsed"))
    .define({
      api: ({ collapsed }) => ({
        setCollapsed: collapsed.set,
        toggle: collapsed.toggle,
      }),
      slots: {
        root: (state: SideNavigationPrimitiveState): SideNavigationRootSlotState => ({
          collapsed: state.collapsed,
        }),
      },
    }))();
