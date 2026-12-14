import { collapsiblePrimitive } from "@seed-design/headless-core";
import { type UseCollapsibleProps, useCollapsible } from "@seed-design/react-collapsible";
import { createReactParts } from "@seed-design/react-create-parts";
import { useEffect, useMemo, useState } from "react";
import { useSideNavigationContext } from "./useSideNavigationContext";

// Holds the user's open intent. The visible collapsible is controlled from it and stays closed
// while the side navigation is collapsed.
const intentParts = /*#__PURE__*/ (() => createReactParts(collapsiblePrimitive, {}))();

export type UseSideNavigationCollapsibleProps = UseCollapsibleProps;

export type UseSideNavigationCollapsibleReturn = ReturnType<typeof useSideNavigationCollapsible>;

export function useSideNavigationCollapsible(props: UseSideNavigationCollapsibleProps) {
  const { collapsed, transitioning } = useSideNavigationContext();

  const intentOptions = useMemo(
    () => ({
      open: props.open,
      defaultOpen: props.defaultOpen,
      onOpenChange: props.onOpenChange,
    }),
    [props.open, props.defaultOpen, props.onOpenChange],
  );

  const intent = intentParts.useRoot(intentOptions);

  // On initial mount: ready immediately (no animation needed).
  // On remount after expand (transitioning=true): start closed, then open after paint.
  const [mountReady, setMountReady] = useState(!collapsed && !transitioning);

  useEffect(() => {
    if (!collapsed) {
      setMountReady(true);
    } else {
      setMountReady(false);
    }
  }, [collapsed]);

  const effectiveOpen = collapsed ? false : mountReady ? intent.state.open : false;

  return useCollapsible({
    open: effectiveOpen,
    onOpenChange: intent.api.setOpen,
    disabled: props.disabled,
  });
}
