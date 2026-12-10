import * as React from "@lynx-js/react";
import clsx from "clsx";

import { menu, menuSeedTagSpec, type MenuVariantProps } from "@seed-design/lynx-css/recipes/menu";
import {
  menuItem,
  menuItemSeedTagSpec,
  type MenuItemVariantProps,
} from "@seed-design/lynx-css/recipes/menu-item";
import type { Placement as MenuPlacement } from "@seed-design/lynx-react-floating";
import {
  MenuAnchor as MenuAnchorPrimitive,
  MenuContent as MenuContentPrimitive,
  MenuGroup as MenuGroupPrimitive,
  MenuGroupLabel as MenuGroupLabelPrimitive,
  MenuPositioner as MenuPositionerPrimitive,
  MenuProvider,
  MenuTrigger as MenuTriggerPrimitive,
  useMenu,
  useMenuContext,
  useMenuItem,
  type MenuOpenChangeDetails,
  type MenuOpenChangeReason,
  type MenuPositionerProps as MenuPositionerPrimitiveProps,
  type UseMenuProps,
} from "@seed-design/lynx-react-menu";

import { usePressFeedback } from "../../hooks/usePressFeedback";
import { useViewport } from "../../hooks/useViewport";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import type { LynxHostProps, LynxTextRef, LynxViewProps, LynxViewRef } from "../../types";
import { toArray } from "../../utils/children";
import { IconSlotProvider, PrefixIcon, SuffixIcon } from "../Icon/Icon";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
} from "../../utils/accessibility";

type MenuClassNames = {
  positioner: string;
  content: string;
  scrollArea: string;
  scrollContent: string;
  group: string;
  groupLabel: string;
  separator: string;
};

type MenuItemClassNames = {
  root: string;
  scaleContent: string;
  pressedOverlay: string;
  body: string;
  label: string;
  description: string;
  prefixIcon: string;
  suffixIcon: string;
};

type MenuPublicVariantProps = Omit<MenuVariantProps, "open" | "positioned" | "size"> & {
  size?: "small" | "medium" | "responsive";
};

type MenuItemPublicVariantProps = Omit<MenuItemVariantProps, "size" | "disabled" | "pressed">;
type NativeTransitionHandler = NonNullable<LynxViewProps["bindtransitionend"]>;

interface MenuStyleContextValue {
  classes: MenuClassNames;
  size: "small" | "medium";
}

const MenuStyleContext = React.createContext<MenuStyleContextValue | null>(null);
// Items read only the size. Subscribing to `MenuStyleContext`, which changes with open state and position, would commit once per item.
const MenuSizeContext = React.createContext<MenuStyleContextValue["size"] | null>(null);
const MenuItemClassNamesContext = React.createContext<MenuItemClassNames | null>(null);
const MenuGroupPositionContext = React.createContext({ isFirst: true });

function useMenuStyle(consumer: string): MenuStyleContextValue {
  const context = React.useContext(MenuStyleContext);
  if (!context) throw new Error(`<${consumer}/> must be rendered inside <MenuRoot/>.`);
  return context;
}

function useMenuItemClassNames(consumer: string): MenuItemClassNames {
  const context = React.useContext(MenuItemClassNamesContext);
  if (!context) throw new Error(`<${consumer}/> must be rendered inside <MenuItem/>.`);
  return context;
}

function hasExitTransition(event: Parameters<NativeTransitionHandler>[0]): boolean {
  if (event.target.uid !== event.currentTarget.uid) return false;

  return (
    event.params.animation_type === "transition-opacity" ||
    event.params.animation_name === "opacity"
  );
}

////////////////////////////////////////////////////////////////////////////////////

export interface MenuRootProps
  extends MenuPublicVariantProps, LynxHostProps<"view">, Omit<UseMenuProps, "onOpenChange"> {
  onOpenChange?: (open: boolean, details: MenuOpenChangeDetails) => void;
}

/**
 * @platform Lynx
 *
 * `@seed-design/lynx-react-menu`에 menu recipe를 적용합니다. Root는 자식을 native `view`로 감쌉니다.
 * Lynx menu는 native tap과 접근성 의미를 지원합니다. 웹 DOM focus, 키보드 탐색, typeahead, `asChild`,
 * 중첩 submenu는 제공하지 않습니다.
 */
export const MenuRoot = React.forwardRef<unknown, MenuRootProps>((props, ref) => {
  const { size: sizeProp = "medium", open, ...restProps } = props;

  const [variantProps, otherProps] = menu.splitVariantProps({
    ...restProps,
    size: sizeProp === "responsive" ? undefined : sizeProp,
  });

  const {
    children,
    className,
    defaultOpen,
    onOpenChange,
    disabled,
    placement,
    gutter,
    overflowPadding,
    matchReferenceWidth,
    ...nativeProps
  } = otherProps;

  const api = useMenu({
    open,
    defaultOpen,
    onOpenChange,
    disabled,
    placement,
    gutter,
    overflowPadding,
    matchReferenceWidth,
  });

  const { width: screenWidth } = useViewport();

  const resolvedSize =
    sizeProp === "responsive" && screenWidth !== undefined && screenWidth >= 1280
      ? "small"
      : (variantProps.size ?? "medium");

  const classes = menu({ size: resolvedSize, open: api.open, positioned: api.positioned });

  const styleValue = React.useMemo<MenuStyleContextValue>(
    () => ({ classes, size: resolvedSize }),
    [
      classes.positioner,
      classes.content,
      classes.scrollArea,
      classes.scrollContent,
      classes.group,
      classes.groupLabel,
      classes.separator,
      resolvedSize,
    ],
  );

  return (
    <MenuProvider value={api}>
      <MenuStyleContext.Provider value={styleValue}>
        <MenuSizeContext.Provider value={resolvedSize}>
          <view
            {...(ref ? { ref: ref as LynxViewRef } : {})}
            className={className}
            {...nativeProps}
          >
            {children}
          </view>
        </MenuSizeContext.Provider>
      </MenuStyleContext.Provider>
    </MenuProvider>
  );
});

MenuRoot.displayName = "MenuRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface MenuAnchorProps extends LynxHostProps<"view"> {}

export const MenuAnchor: React.ForwardRefExoticComponent<
  MenuAnchorProps & React.RefAttributes<unknown>
> = MenuAnchorPrimitive;

////////////////////////////////////////////////////////////////////////////////////

export interface MenuTriggerProps extends LynxHostProps<"view"> {
  disabled?: boolean;
}

export const MenuTrigger: React.ForwardRefExoticComponent<
  MenuTriggerProps & React.RefAttributes<unknown>
> = React.forwardRef<unknown, MenuTriggerProps>((props, ref) => {
  const { children, "accessibility-label": accessibilityLabel, ...nativeProps } = props;
  const label = accessibilityLabel ?? getAccessibleText(children);
  const insideAccessibilityElement = useInsideAccessibilityElement();

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    (nativeProps["accessibility-element"] ?? true) &&
    !label
  ) {
    console.warn("MenuTrigger: `accessibility-label` is required when children have no text.");
  }

  return (
    <MenuTriggerPrimitive
      flatten={false}
      {...nativeProps}
      {...(ref ? { ref } : {})}
      accessibility-label={label || undefined}
    >
      {nativeProps["accessibility-element"] === false ? (
        children
      ) : (
        <AccessibilityElementScope>{children}</AccessibilityElementScope>
      )}
    </MenuTriggerPrimitive>
  );
});

MenuTrigger.displayName = "MenuTrigger";

////////////////////////////////////////////////////////////////////////////////////

export interface MenuPositionerProps
  extends
    LynxHostProps<"view">,
    Pick<MenuPositionerPrimitiveProps, "container" | "overlayLevel" | "overlayViewProps"> {}

/**
 * 화면 전체를 덮는 메뉴 레이어입니다. `container`가 없으면 Lynx view 안의 고정 native `view`로,
 * `container`를 지정하면 Lynx view 밖까지 덮는 native overlay로 렌더링합니다. `container`가 없을 때
 * 같은 화면의 형제 요소와의 순서는 recipe의 z-index `99`가 정합니다.
 */
export const MenuPositioner = React.forwardRef<unknown, MenuPositionerProps>((props, ref) => {
  const { className, ...positionerProps } = props;
  const { classes } = useMenuStyle("MenuPositioner");

  return (
    <MenuPositionerPrimitive
      {...(ref ? { ref } : {})}
      {...positionerProps}
      className={clsx(classes.positioner, className)}
    />
  );
});

MenuPositioner.displayName = "MenuPositioner";

////////////////////////////////////////////////////////////////////////////////////

export interface MenuContentProps extends LynxHostProps<"view"> {}

/**
 * 위치를 계산해 표시하는 메뉴 표면입니다. `MenuPositioner` 안에 두고, 항목은 `MenuScrollArea` 안에 둡니다.
 */
export const MenuContent = React.forwardRef<unknown, MenuContentProps>((props, ref) => {
  const { className, ...contentProps } = props;
  const { classes, size } = useMenuStyle("MenuContent");
  const { open, finishClose } = useMenuContext();

  const handleTransitionEnd = React.useCallback<NativeTransitionHandler>(
    (event) => {
      "background only";
      if (!open && hasExitTransition(event)) finishClose();
    },
    [finishClose, open],
  );

  return (
    <MenuContentPrimitive
      {...mergeProps(
        {
          bindtransitionend: handleTransitionEnd,
          ...seedTagProps(seedTag(menuSeedTagSpec, { size })),
        },
        contentProps,
        ref ? { ref } : {},
      )}
      className={clsx(classes.content, className)}
    />
  );
});

MenuContent.displayName = "MenuContent";

////////////////////////////////////////////////////////////////////////////////////

/** `MenuContent` 안에서 긴 목록을 세로로 스크롤하는 viewport입니다. 그룹 사이에 구분선을 넣습니다. */
export interface MenuScrollAreaProps extends LynxHostProps<"scroll-view"> {}

export const MenuScrollArea = React.forwardRef<unknown, MenuScrollAreaProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const { classes } = useMenuStyle("MenuScrollArea");
  const childNodes = toArray(children);

  return (
    <scroll-view
      {...(ref ? { ref: ref as LynxViewRef } : {})}
      className={clsx(classes.scrollArea, className)}
      scroll-orientation="vertical"
      {...nativeProps}
    >
      <view className={classes.scrollContent}>
        {childNodes.map((child, index) => (
          <MenuGroupPositionContext.Provider
            key={React.isValidElement(child) ? (child.key ?? index) : index}
            value={{ isFirst: index === 0 }}
          >
            {child}
          </MenuGroupPositionContext.Provider>
        ))}
      </view>
    </scroll-view>
  );
});

MenuScrollArea.displayName = "MenuScrollArea";

////////////////////////////////////////////////////////////////////////////////////

export interface MenuGroupProps extends LynxHostProps<"view"> {}

export const MenuGroup = React.forwardRef<unknown, MenuGroupProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const { classes } = useMenuStyle("MenuGroup");
  const position = React.useContext(MenuGroupPositionContext);

  return (
    <MenuGroupPrimitive
      {...(ref ? { ref } : {})}
      className={clsx(classes.group, className)}
      {...nativeProps}
    >
      {!position.isFirst ? (
        <view className={classes.separator} accessibility-elements-hidden={true} />
      ) : null}
      {children}
    </MenuGroupPrimitive>
  );
});

MenuGroup.displayName = "MenuGroup";

////////////////////////////////////////////////////////////////////////////////////

export interface MenuGroupLabelProps extends LynxHostProps<"text"> {}

export const MenuGroupLabel = React.forwardRef<unknown, MenuGroupLabelProps>((props, ref) => {
  const { className, ...labelProps } = props;
  const { classes } = useMenuStyle("MenuGroupLabel");

  return (
    <MenuGroupLabelPrimitive
      {...(ref ? { ref } : {})}
      className={clsx(classes.groupLabel, className)}
      {...labelProps}
    />
  );
});

MenuGroupLabel.displayName = "MenuGroupLabel";

////////////////////////////////////////////////////////////////////////////////////

export interface MenuItemProps extends MenuItemPublicVariantProps, LynxHostProps<"view"> {
  disabled?: boolean;
}

export const MenuItem = React.forwardRef<unknown, MenuItemProps>((props, ref) => {
  const [variantProps, otherProps] = menuItem.splitVariantProps(props);
  const { disabled, tone = "neutral" } = variantProps;

  const {
    children,
    className,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
    ...nativeProps
  } = otherProps;

  const size = React.useContext(MenuSizeContext);
  if (!size) throw new Error("<MenuItem/> must be rendered inside <MenuRoot/>.");

  const api = useMenuItem({
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
  });

  // usePressFeedback owns the press; the headless touch handlers would track an undelayed one.
  const { bindtouchstart, bindtouchend, bindtouchcancel, ...rootProps } = api.rootProps;

  const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({
    disabled: api.disabled,
  });

  // Body, Label, and Description subscribe to this, so keep the same object while the values are equal.
  const classes = React.useMemo(
    () => menuItem({ size, tone, disabled: api.disabled, pressed }),
    [size, tone, api.disabled, pressed],
  );

  const iconSlots = React.useMemo(
    () => ({
      classNames: { prefixIcon: classes.prefixIcon, suffixIcon: classes.suffixIcon },
      deps: [classes.prefixIcon, classes.suffixIcon],
    }),
    [classes.prefixIcon, classes.suffixIcon],
  );

  return (
    <MenuItemClassNamesContext.Provider value={classes}>
      <IconSlotProvider value={iconSlots}>
        <view
          {...(ref ? { ref: ref as LynxViewRef } : {})}
          className={clsx(classes.root, className)}
          {...mergeProps(
            { flatten: false, ...seedTagProps(seedTag(menuItemSeedTagSpec, { size, tone })) },
            pressTriggerProps,
            rootProps,
            nativeProps,
          )}
        >
          <view className={classes.pressedOverlay} accessibility-elements-hidden={true} />
          <view className={classes.scaleContent} {...scaleFeedbackTargetProps}>
            {children}
          </view>
        </view>
      </IconSlotProvider>
    </MenuItemClassNamesContext.Provider>
  );
});

MenuItem.displayName = "MenuItem";

////////////////////////////////////////////////////////////////////////////////////

export interface MenuItemBodyProps extends LynxHostProps<"view"> {}

export const MenuItemBody = React.forwardRef<unknown, MenuItemBodyProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classes = useMenuItemClassNames("MenuItemBody");

  return (
    <view
      {...(ref ? { ref: ref as LynxViewRef } : {})}
      className={clsx(classes.body, className)}
      {...nativeProps}
    >
      {children}
    </view>
  );
});

MenuItemBody.displayName = "MenuItemBody";

export interface MenuItemLabelProps extends LynxHostProps<"text"> {}

export const MenuItemLabel = React.forwardRef<unknown, MenuItemLabelProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classes = useMenuItemClassNames("MenuItemLabel");

  return (
    <text
      {...(ref ? { ref: ref as LynxTextRef } : {})}
      className={clsx(classes.label, className)}
      {...nativeProps}
    >
      {children}
    </text>
  );
});

MenuItemLabel.displayName = "MenuItemLabel";

export interface MenuItemDescriptionProps extends LynxHostProps<"text"> {}

export const MenuItemDescription = React.forwardRef<unknown, MenuItemDescriptionProps>(
  (props, ref) => {
    const { children, className, ...nativeProps } = props;
    const classes = useMenuItemClassNames("MenuItemDescription");

    return (
      <text
        {...(ref ? { ref: ref as LynxTextRef } : {})}
        className={clsx(classes.description, className)}
        {...nativeProps}
      >
        {children}
      </text>
    );
  },
);

MenuItemDescription.displayName = "MenuItemDescription";

export { PrefixIcon as MenuPrefixIcon, SuffixIcon as MenuSuffixIcon };
export type { MenuOpenChangeDetails, MenuOpenChangeReason, MenuPlacement };
