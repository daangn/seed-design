import { elementProps } from "@seed-design/dom-utils";
import { createToggle, primitive } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useCallback, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";

export interface UseSideNavigationProps {
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

const sideNavigationPrimitive = /*#__PURE__*/ (() =>
  primitive<UseSideNavigationProps>("side-navigation")
    .use(createToggle("collapsed"))
    .define({
      api: ({ collapsed }) => ({
        setCollapsed: collapsed.set,
        toggle: collapsed.toggle,
      }),
      slots: { root: (state) => ({ collapsed: state.collapsed }) },
    }))();

const sideNavigationParts = /*#__PURE__*/ (() =>
  createReactParts(sideNavigationPrimitive, {
    root: {
      attrs: (state) =>
        elementProps({
          "data-side-navigation-state": state.collapsed ? "collapsed" : "expanded",
        }),
    },
  }))();

export type UseSideNavigationReturn = ReturnType<typeof useSideNavigation>;

export function useSideNavigation(props: UseSideNavigationProps) {
  const options = useMemo(
    () => ({
      collapsed: props.collapsed,
      defaultCollapsed: props.defaultCollapsed,
      onCollapsedChange: props.onCollapsedChange,
    }),
    [props.collapsed, props.defaultCollapsed, props.onCollapsedChange],
  );

  const root = sideNavigationParts.useRoot(options);
  const { api, instance, state } = root;
  const { collapsed } = state;

  const setCollapsed = useCallback<Dispatch<SetStateAction<boolean>>>(
    (next) => {
      api.setCollapsed(typeof next === "function" ? next(instance.get().collapsed) : next);
    },
    [api, instance],
  );

  const [transitioning, setTransitioning] = useState(false);
  const prevCollapsedRef = useRef(collapsed);

  if (prevCollapsedRef.current !== collapsed) {
    prevCollapsedRef.current = collapsed;
    if (!transitioning) setTransitioning(true);
  }

  const stateProps = useMemo(
    () => elementProps({ ...sideNavigationParts.getPart("root", { api, options, state }).props }),
    [api, options, state],
  );

  const rootProps = useMemo(
    () =>
      elementProps({
        onTransitionEnd: (event: React.TransitionEvent) => {
          if (event.target !== event.currentTarget) return;
          setTransitioning(false);
        },
      }),
    [],
  );

  return useMemo(
    () => ({
      collapsed,
      setCollapsed,
      transitioning,

      stateProps,
      rootProps,

      triggerProps: elementProps({
        ...stateProps,

        onClick: (event) => {
          if (event.defaultPrevented) return;

          api.toggle();
        },
      }),
    }),
    [collapsed, setCollapsed, transitioning, stateProps, rootProps, api],
  );
}
