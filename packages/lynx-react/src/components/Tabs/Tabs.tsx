import {
  tabs,
  tabsSeedTagSpec,
  type TabsSlotName,
  type TabsVariantProps,
} from "@seed-design/lynx-css/recipes/tabs";
import * as React from "@lynx-js/react";
import {
  Tabs as HeadlessTabs,
  TabsProvider,
  useTabs,
  useTabsTrigger,
  useTabsIndicator,
  useTabsContent,
  type TabsListProps as HeadlessTabsListProps,
} from "@seed-design/lynx-react-tabs";
import clsx from "clsx";
import { useScaleFeedback } from "../../hooks/useScaleFeedback";
import { useSafeAreaStyle } from "../../hooks/useSafeAreaStyle";
import type { LynxHostProps, LynxViewRef } from "../../types";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
  useLabelTextAccessibilityProps,
} from "../../utils/accessibility";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { useShallowMemo } from "../../utils/use-shallow-memo";
import { Box } from "../Box";

// Rootage tablist names the recipe's `triggerLayout` axis `layout`.
const tablistSeedTagSpec = {
  ...tabsSeedTagSpec,
  defaults: { ...tabsSeedTagSpec.defaults, layout: "fill" },
};

const tabSeedTagSpec = {
  name: "Tab",
  axes: ["size"],
  defaults: { size: "small" },
};

type TabsRecipeState = Pick<
  TabsVariantProps,
  "selected" | "disabled" | "inCarousel" | "transitionEnabled" | "indicatorMeasured"
>;

type TabsPublicVariantProps = Omit<TabsVariantProps, keyof TabsRecipeState>;
type TabsClassNames = Record<TabsSlotName, string>;

interface TabsStyleContextValue {
  classNames: TabsClassNames;
  getClassNames: (state?: TabsRecipeState) => TabsClassNames;
  transitionsEnabled: boolean;
  viewportInsets: HeadlessTabsListProps["viewportInsets"];
  tabSeedTag: string;
}

const TabsStyleContext = React.createContext<TabsStyleContextValue | null>(null);

function useTabsStyleContext() {
  const context = React.useContext(TabsStyleContext);
  if (!context) throw new Error("Tabs must be rendered inside a styled TabsRoot");
  return context;
}

/**
 * @platform Lynx
 *
 * Unsupported compared to web:
 * - `orientation`: Lynx Tabs are horizontal only
 * - `lazyMount`, `unmountOnExit`: the native viewpager must keep every page slot
 * - Keyboard focus and roving tabindex
 */
export interface TabsRootProps extends TabsPublicVariantProps, LynxHostProps<"view"> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

export const TabsRoot = React.forwardRef<unknown, TabsRootProps>((props, ref) => {
  const [variantPropsInput, rootProps] = tabs.splitVariantProps(props);
  const variantProps = useShallowMemo(variantPropsInput);

  const getClassNames = React.useCallback(
    (state: TabsRecipeState = {}) =>
      tabs({
        ...variantProps,
        selected: state.selected,
        disabled: state.disabled,
        inCarousel: state.inCarousel,
        transitionEnabled: state.transitionEnabled,
        indicatorMeasured: state.indicatorMeasured,
      }),
    [variantProps],
  );

  const { children, className, style, value, defaultValue, onValueChange, ...nativeProps } =
    rootProps;

  const api = useTabs({ value, defaultValue, onValueChange });
  const safeAreaStyle = useSafeAreaStyle();

  const safeAreaOverrides = style as
    | (NonNullable<typeof style> & Partial<ReturnType<typeof useSafeAreaStyle>>)
    | undefined;

  const safeAreaLeft =
    safeAreaOverrides?.["--seed-safe-area-left"] ?? safeAreaStyle["--seed-safe-area-left"];

  const safeAreaRight =
    safeAreaOverrides?.["--seed-safe-area-right"] ?? safeAreaStyle["--seed-safe-area-right"];

  const viewportInsets = React.useMemo(
    () =>
      variantProps.extendSafeAreaX
        ? {
            start: `var(--seed-safe-area-left, ${safeAreaLeft})`,
            end: `var(--seed-safe-area-right, ${safeAreaRight})`,
          }
        : undefined,
    [variantProps.extendSafeAreaX, safeAreaLeft, safeAreaRight],
  );

  const { transitionsEnabled } = api;

  const classNames = React.useMemo(
    () => getClassNames({ transitionEnabled: transitionsEnabled }),
    [getClassNames, transitionsEnabled],
  );

  const tabSeedTag = seedTag(tabSeedTagSpec, { size: variantProps.size });

  const styleContext = React.useMemo(
    () => ({
      classNames,
      getClassNames,
      transitionsEnabled,
      viewportInsets,
      tabSeedTag,
    }),
    [classNames, getClassNames, transitionsEnabled, viewportInsets, tabSeedTag],
  );

  return (
    <TabsProvider value={api}>
      <TabsStyleContext.Provider value={styleContext}>
        <view
          {...mergeProps(
            ref ? { ref: ref as LynxViewRef } : {},
            {
              ...seedTagProps(
                seedTag(tablistSeedTagSpec, {
                  layout: variantProps.triggerLayout,
                  size: variantProps.size,
                }),
              ),
            },
            nativeProps,
          )}
          className={clsx(classNames.root, className)}
          style={{ ...safeAreaStyle, ...style }}
        >
          {children}
        </view>
      </TabsStyleContext.Provider>
    </TabsProvider>
  );
});

TabsRoot.displayName = "TabsRoot";

export interface TabsListProps extends LynxHostProps<"scroll-view"> {
  /** How the selected tab is aligned within the list. @defaultValue "start" */
  scrollAlign?: "nearest" | "start" | "center" | "end";
}

export const TabsList = React.forwardRef<unknown, TabsListProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const { classNames, viewportInsets } = useTabsStyleContext();

  return (
    <HeadlessTabs.List
      {...nativeProps}
      {...(ref ? { ref } : {})}
      viewportInsets={viewportInsets}
      className={clsx(classNames.list, className)}
      listContentProps={{ className: classNames.listContent }}
    >
      {children}
    </HeadlessTabs.List>
  );
});

TabsList.displayName = "TabsList";

export interface TabsTriggerProps extends Omit<LynxHostProps<"view">, "children"> {
  children: string | number;
  value: string;
  disabled?: boolean;
  notification?: React.ReactNode;
}

function TabsTriggerLabel({
  children,
  className,
}: Pick<LynxHostProps<"text">, "children" | "className">) {
  const accessibilityProps = useLabelTextAccessibilityProps();

  return (
    <text {...accessibilityProps} className={className}>
      {children}
    </text>
  );
}

export const TabsTrigger = React.forwardRef<unknown, TabsTriggerProps>((props, ref) => {
  const {
    children,
    notification,
    className,
    style,
    value: triggerValue,
    disabled = false,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    "accessibility-label": accessibilityLabel,
    ...nativeProps
  } = props;

  const context = useTabsStyleContext();
  const insideAccessibilityElement = useInsideAccessibilityElement();
  const label = accessibilityLabel ?? getAccessibleText(children);

  const api = useTabsTrigger({
    value: triggerValue,
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    children,
    "accessibility-label": label,
  });

  const { scaleFeedbackTriggerProps, scaleFeedbackTargetProps } = useScaleFeedback({
    disabled,
  });

  const triggerClasses = context.getClassNames({
    selected: api.isVisuallySelected,
    disabled: api.isDisabled,
    transitionEnabled: context.transitionsEnabled,
  });

  const triggerProps = mergeProps(
    { flatten: false, ...seedTagProps(context.tabSeedTag) },
    api.triggerProps,
    ref ? { ref: ref as LynxViewRef } : {},
    scaleFeedbackTargetProps,
    scaleFeedbackTriggerProps,
    nativeProps,
  );

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    triggerProps["accessibility-element"] === true &&
    !label
  ) {
    console.warn("TabsTrigger: `accessibility-label` is required when children have no text.");
  }

  return (
    <view {...triggerProps} className={clsx(triggerClasses.trigger, className)} style={style}>
      <AccessibilityElementScope>
        {notification ? (
          <Box position="relative">
            <TabsTriggerLabel className={triggerClasses.triggerLabel}>{children}</TabsTriggerLabel>
            {notification}
          </Box>
        ) : (
          <TabsTriggerLabel className={triggerClasses.triggerLabel}>{children}</TabsTriggerLabel>
        )}
      </AccessibilityElementScope>
    </view>
  );
});

TabsTrigger.displayName = "TabsTrigger";
export interface TabsIndicatorProps extends LynxHostProps<"view"> {}

export const TabsIndicator = React.forwardRef<unknown, TabsIndicatorProps>((props, ref) => {
  const { children, className, style, ...nativeProps } = props;
  const { getClassNames } = useTabsStyleContext();
  const api = useTabsIndicator();

  return (
    <view
      {...mergeProps(
        { "accessibility-elements-hidden": true },
        api.indicatorProps,
        ref ? { ref: ref as LynxViewRef } : {},
        nativeProps,
      )}
      className={clsx(
        getClassNames({
          transitionEnabled: api.transitionsEnabled,
          indicatorMeasured: api.isMeasured,
        }).indicator,
        className,
      )}
      style={{ ...api.indicatorProps.style, ...style }}
    >
      {children}
    </view>
  );
});

TabsIndicator.displayName = "TabsIndicator";

export interface TabsContentProps extends LynxHostProps<"view"> {
  value: string;
}

export const TabsContent = React.forwardRef<unknown, TabsContentProps>((props, ref) => {
  const { children, className, style, value: contentValue, ...nativeProps } = props;

  const context = useTabsStyleContext();
  const api = useTabsContent({ value: contentValue });

  const contentClasses = context.getClassNames({
    selected: api.isSelected,
    inCarousel: api.inCarousel,
  });

  const content = (
    <view
      {...mergeProps(api.contentProps, nativeProps, ref ? { ref: ref as LynxViewRef } : {})}
      className={clsx(contentClasses.content, className)}
      style={style}
    >
      {children}
    </view>
  );

  if (api.inCarousel) {
    if (api.isDisabled) return null;
    return <viewpager-item>{content}</viewpager-item>;
  }

  return content;
});

TabsContent.displayName = "TabsContent";

/**
 * @platform Lynx
 *
 * Uses the native viewpager, so the web `loop`, `autoHeight`, `dragThreshold`,
 * and `carouselPreventDrag` are not supported.
 */
export interface TabsCarouselProps extends LynxHostProps<"view"> {
  swipeable?: boolean;
  /** Width of the left screen edge where the iOS back gesture takes priority. */
  iosBackGestureEdgeWidth?: number;
  onSettle?: () => void;
  /** Called when the native pager detects a drag. */
  onSwipeStart?: () => void;
  /** Called when a started swipe ends or is cancelled. */
  onSwipeEnd?: () => void;
}

export const TabsCarousel = React.forwardRef<unknown, TabsCarouselProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const { classNames } = useTabsStyleContext();

  return (
    <HeadlessTabs.Carousel
      {...nativeProps}
      {...(ref ? { ref } : {})}
      className={clsx(classNames.carousel, className)}
    >
      {children}
    </HeadlessTabs.Carousel>
  );
});

TabsCarousel.displayName = "TabsCarousel";
export interface TabsCarouselCameraProps extends LynxHostProps<"viewpager"> {}

export const TabsCarouselCamera = React.forwardRef<unknown, TabsCarouselCameraProps>(
  (props, ref) => {
    const { children, className, ...nativeProps } = props;
    const { classNames } = useTabsStyleContext();

    return (
      <HeadlessTabs.CarouselCamera
        {...nativeProps}
        {...(ref ? { ref } : {})}
        className={clsx(classNames.carouselCamera, className)}
      >
        {children}
      </HeadlessTabs.CarouselCamera>
    );
  },
);

TabsCarouselCamera.displayName = "TabsCarouselCamera";
