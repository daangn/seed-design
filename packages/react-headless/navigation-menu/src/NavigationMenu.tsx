"use client";

import { FloatingFocusManager, FloatingPortal, NextFloatingDelayGroup } from "@floating-ui/react";
import { composeRefs } from "@radix-ui/react-compose-refs";
import { FocusScope } from "@radix-ui/react-focus-scope";
import { mergeProps } from "@seed-design/dom-utils";
import { Primitive, type PrimitiveProps } from "@seed-design/react-primitive";
import type React from "react";
import { createContext, forwardRef, useContext } from "react";
import {
  DEFAULT_CLOSE_DELAY,
  DEFAULT_OPEN_DELAY,
  useNavigationMenu,
  useNavigationMenuGroup,
  useNavigationMenuRoot,
  type UseNavigationMenuGroupReturn,
  type UseNavigationMenuProps,
  type UseNavigationMenuRootProps,
} from "./useNavigationMenu";
import {
  NavigationMenuContextProvider,
  useNavigationMenuContext,
} from "./useNavigationMenuContext";
import { NavigationMenuItemProvider } from "./useNavigationMenuItemContext";
import {
  NavigationMenuRootProvider,
  useNavigationMenuRootContext,
} from "./useNavigationMenuRootContext";

export interface NavigationMenuProviderProps extends UseNavigationMenuProps {
  children?: React.ReactNode;
}

/**
 * hover로 펼치는 메뉴 여러 개를 조율합니다. 어떤 메뉴가 열려 있는지 추적하고 공유 hover 지연
 * 그룹으로 감싸므로, flyout 하나가 열린 뒤 포인터가 메뉴 사이를 이동하면 다른 메뉴(그리고 함께
 * 렌더링된 `HelpBubbleTooltip`)가 바로 열립니다. 자체 DOM은 렌더링하지 않습니다.
 */
export const NavigationMenuProvider = ({
  value,
  defaultValue,
  onValueChange,
  placement,
  openDelay,
  closeDelay,
  children,
}: NavigationMenuProviderProps) => {
  const api = useNavigationMenu({
    value,
    defaultValue,
    onValueChange,
    placement,
    openDelay,
    closeDelay,
  });

  return (
    <NextFloatingDelayGroup
      delay={{ open: openDelay ?? DEFAULT_OPEN_DELAY, close: closeDelay ?? DEFAULT_CLOSE_DELAY }}
    >
      <NavigationMenuContextProvider value={api}>{children}</NavigationMenuContextProvider>
    </NextFloatingDelayGroup>
  );
};

export interface NavigationMenuRootProps extends UseNavigationMenuRootProps {
  children?: React.ReactNode;
}

/**
 * `NavigationMenuProvider` 안의 메뉴 하나(트리거와 flyout)입니다. 자체 DOM은 렌더링하지 않습니다.
 */
export const NavigationMenuRoot = ({
  value,
  disabled,
  placement,
  gutter,
  overflowPadding,
  strategy,
  children,
}: NavigationMenuRootProps) => {
  const provider = useNavigationMenuContext();

  const api = useNavigationMenuRoot(provider, {
    value,
    disabled,
    placement,
    gutter,
    overflowPadding,
    strategy,
  });

  return <NavigationMenuRootProvider value={api}>{children}</NavigationMenuRootProvider>;
};

export interface NavigationMenuTriggerProps
  extends PrimitiveProps, React.ButtonHTMLAttributes<HTMLButtonElement> {}

export const NavigationMenuTrigger = forwardRef<HTMLButtonElement, NavigationMenuTriggerProps>(
  (props, ref) => {
    const api = useNavigationMenuRootContext();

    return (
      <Primitive.button
        ref={composeRefs(api.refs.trigger, ref)}
        {...mergeProps(api.triggerProps, props)}
      />
    );
  },
);

NavigationMenuTrigger.displayName = "NavigationMenuTrigger";

export interface NavigationMenuPositionerProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {
  /**
   * 포털을 렌더링할 컨테이너 요소입니다.
   * @default document.body
   */
  container?: React.RefObject<HTMLElement | null>;
}

export const NavigationMenuPositioner = forwardRef<HTMLDivElement, NavigationMenuPositionerProps>(
  ({ container, ...props }, ref) => {
    const api = useNavigationMenuRootContext();

    return (
      <FloatingPortal root={container ?? undefined}>
        <Primitive.div
          ref={composeRefs(api.refs.positioner, ref)}
          {...mergeProps(api.positionerProps, props)}
        />
      </FloatingPortal>
    );
  },
);

NavigationMenuPositioner.displayName = "NavigationMenuPositioner";

export interface NavigationMenuContentProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const NavigationMenuContent = forwardRef<HTMLDivElement, NavigationMenuContentProps>(
  (props, ref) => {
    const { floatingContext, contentProps, focusManaged } = useNavigationMenuRootContext();

    // FloatingFocusManager (non-modal) is enabled only when the flyout was
    // opened by keyboard (`focusManaged`). It then moves focus into the content,
    // keeps Tab order coherent across the portal, and returns focus to the
    // trigger on Esc/close. For mouse hover/click it stays disabled so opening
    // never steals focus off the page — the reported focus-on-hover bug.
    return (
      <>
        <FloatingFocusManager context={floatingContext} disabled={!focusManaged} modal={false}>
          <Primitive.div ref={ref} {...mergeProps(contentProps, props)} />
        </FloatingFocusManager>
        {/*
          While focus is managed, a FocusScope registration pauses trapped ancestors
          (Dialog, Drawer, AppScreen) so focus can reach this portalled content. It stays
          empty and hidden because Radix's focusScopesStack is keyed on mount, not on the
          element the scope wraps.
        */}
        {focusManaged && (
          <FocusScope
            hidden
            trapped={false}
            loop={false}
            onMountAutoFocus={(event) => event.preventDefault()}
            onUnmountAutoFocus={(event) => event.preventDefault()}
          />
        )}
      </>
    );
  },
);

NavigationMenuContent.displayName = "NavigationMenuContent";

////////////////////////////////////////////////////////////////////////////////////

const NavigationMenuGroupContext = createContext<UseNavigationMenuGroupReturn | null>(null);

export interface NavigationMenuGroupProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const NavigationMenuGroup = forwardRef<HTMLDivElement, NavigationMenuGroupProps>(
  (props, ref) => {
    const group = useNavigationMenuGroup();

    return (
      <NavigationMenuGroupContext.Provider value={group}>
        <Primitive.div ref={ref} {...mergeProps(group.rootProps, props)} />
      </NavigationMenuGroupContext.Provider>
    );
  },
);

NavigationMenuGroup.displayName = "NavigationMenuGroup";

////////////////////////////////////////////////////////////////////////////////////

export interface NavigationMenuGroupLabelProps
  extends PrimitiveProps, React.HTMLAttributes<HTMLDivElement> {}

export const NavigationMenuGroupLabel = forwardRef<HTMLDivElement, NavigationMenuGroupLabelProps>(
  (props, ref) => {
    const group = useContext(NavigationMenuGroupContext);

    if (!group) {
      throw new Error("NavigationMenuGroupLabel must be used within a NavigationMenuGroup");
    }

    return (
      <Primitive.div
        ref={composeRefs(group.refs.label, ref)}
        {...mergeProps(group.labelProps, props)}
      />
    );
  },
);

NavigationMenuGroupLabel.displayName = "NavigationMenuGroupLabel";

////////////////////////////////////////////////////////////////////////////////////

export interface NavigationMenuItemProps
  extends PrimitiveProps, React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * 이 항목을 현재 페이지로 표시합니다(aria-current="page"를 설정합니다).
   */
  current?: boolean;
}

export const NavigationMenuItem = forwardRef<HTMLButtonElement, NavigationMenuItemProps>(
  ({ current, disabled, ...props }, ref) => {
    const { getItemProps } = useNavigationMenuRootContext();
    const api = getItemProps({ current, disabled });

    return (
      <NavigationMenuItemProvider value={api}>
        <Primitive.button ref={ref} {...mergeProps(api.rootProps, props)} />
      </NavigationMenuItemProvider>
    );
  },
);

NavigationMenuItem.displayName = "NavigationMenuItem";
