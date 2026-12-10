import * as React from "@lynx-js/react";
import {
  Tabs as HeadlessTabs,
  TabsProvider,
  useTabs,
  useTabsContent,
  useTabsTrigger,
  type TabsListProps as HeadlessTabsListProps,
  type UseTabsCarouselCameraProps,
  type UseTabsCarouselProps,
  type UseTabsContentProps,
  type UseTabsProps,
  type UseTabsTriggerProps,
} from "@seed-design/lynx-react-tabs";
import clsx from "clsx";

import {
  chipTabs,
  chipTabsSeedTagSpec,
  type ChipTabsVariantProps,
} from "@seed-design/lynx-css/recipes/chip-tabs";

import { usePressFeedback } from "../../hooks/usePressFeedback";
import { useSafeAreaStyle } from "../../hooks/useSafeAreaStyle";
import type { LynxHostProps, LynxViewRef } from "../../types";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
  useLabelTextAccessibilityProps,
} from "../../utils/accessibility";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { HStack } from "../Stack";

/** Matches the chip-tablist `gap` token. Headless uses it to compute trigger rects. */
const CHIP_TABS_TRIGGER_GAP = 8;

type ChipTabsPublicVariantProps = Omit<
  ChipTabsVariantProps,
  "selected" | "pressed" | "disabled" | "inCarousel"
>;

const { PropsProvider, useProps } = createSlotRecipeContext(chipTabs);

const ViewportInsetsContext =
  React.createContext<HeadlessTabsListProps["viewportInsets"]>(undefined);

function useChipTabsVariantProps(consumer: string): ChipTabsVariantProps {
  const variantProps = useProps();
  if (!variantProps) throw new Error(`<${consumer}/> must be rendered inside <ChipTabsRoot/>.`);
  return variantProps;
}

////////////////////////////////////////////////////////////////////////////////////

/**
 * @platform Lynx
 *
 * Unsupported compared to web:
 * - `lazyMount`, `unmountOnExit`: the native viewpager must keep every page slot
 * - Keyboard focus and roving tabindex
 */
export interface ChipTabsRootProps
  extends
    LynxHostProps<"view">,
    ChipTabsPublicVariantProps,
    Pick<UseTabsProps, "value" | "defaultValue" | "onValueChange"> {}

/**
 * Combines the chip recipe with Tabs' controlled state, horizontal scrolling, and native pager behavior.
 */
export const ChipTabsRoot = React.forwardRef<unknown, ChipTabsRootProps>((props, ref) => {
  const [variantProps, rootProps] = chipTabs.splitVariantProps(props);

  const { children, className, style, value, defaultValue, onValueChange, ...nativeProps } =
    rootProps;

  const api = useTabs({ value, defaultValue, onValueChange, triggerGap: CHIP_TABS_TRIGGER_GAP });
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

  const classNames = chipTabs(variantProps);

  return (
    <TabsProvider value={api}>
      <ViewportInsetsContext.Provider value={viewportInsets}>
        <PropsProvider value={variantProps}>
          <view
            {...mergeProps(
              ref ? { ref: ref as LynxViewRef } : {},
              seedTagProps(seedTag(chipTabsSeedTagSpec, variantProps)),
              nativeProps,
            )}
            className={clsx(classNames.root, className)}
            style={{ ...safeAreaStyle, ...style }}
          >
            {children}
          </view>
        </PropsProvider>
      </ViewportInsetsContext.Provider>
    </TabsProvider>
  );
});

ChipTabsRoot.displayName = "ChipTabsRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface ChipTabsListProps
  extends LynxHostProps<"scroll-view">, Pick<HeadlessTabsListProps, "scrollAlign"> {
  /** How the selected chip is aligned within the list. @defaultValue "nearest" */
  scrollAlign?: HeadlessTabsListProps["scrollAlign"];
}

/**
 * ChipTabs defaults to `"nearest"` so an already visible selected chip does not move.
 */
export const ChipTabsList = React.forwardRef<unknown, ChipTabsListProps>((props, ref) => {
  const { children, className, scrollAlign = "nearest", ...nativeProps } = props;
  const classNames = chipTabs(useChipTabsVariantProps("ChipTabsList"));
  const viewportInsets = React.useContext(ViewportInsetsContext);

  return (
    <HeadlessTabs.List
      {...nativeProps}
      {...(ref ? { ref } : {})}
      scrollAlign={scrollAlign}
      viewportInsets={viewportInsets}
      className={clsx(classNames.list, className)}
      listContentProps={{ className: classNames.listContent }}
    >
      {children}
    </HeadlessTabs.List>
  );
});

ChipTabsList.displayName = "ChipTabsList";

////////////////////////////////////////////////////////////////////////////////////

/** Chip trigger with a native text label and an optional inline notification slot. */
export interface ChipTabsTriggerProps
  extends Omit<LynxHostProps<"view">, "children">, Pick<UseTabsTriggerProps, "value" | "disabled"> {
  children: string | number;
  notification?: React.ReactNode;
}

function ChipTabsTriggerLabel({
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

export const ChipTabsTrigger = React.forwardRef<unknown, ChipTabsTriggerProps>((props, ref) => {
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

  const variantProps = useChipTabsVariantProps("ChipTabsTrigger");
  const insideAccessibilityElement = useInsideAccessibilityElement();
  const accessibilityName = accessibilityLabel ?? getAccessibleText(children);

  const api = useTabsTrigger({
    value: triggerValue,
    disabled,
    bindtap,
    "main-thread:bindtap": mainThreadBindtap,
    children,
    "accessibility-label": accessibilityName,
  });

  const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({ disabled });

  const classNames = chipTabs({
    ...variantProps,
    selected: api.isVisuallySelected,
    disabled: api.isDisabled,
    pressed,
  });

  const label = (
    <ChipTabsTriggerLabel className={classNames.triggerLabel}>{children}</ChipTabsTriggerLabel>
  );

  const triggerProps = mergeProps(
    { flatten: false },
    api.triggerProps,
    ref ? { ref: ref as LynxViewRef } : {},
    scaleFeedbackTargetProps,
    pressTriggerProps,
    nativeProps,
  );

  if (
    process.env.NODE_ENV !== "production" &&
    !insideAccessibilityElement &&
    triggerProps["accessibility-element"] === true &&
    !accessibilityName
  ) {
    console.warn("ChipTabsTrigger: `accessibility-label` is required when children have no text.");
  }

  return (
    <view {...triggerProps} className={clsx(classNames.trigger, className)} style={style}>
      <AccessibilityElementScope>
        {notification ? (
          <HStack position="relative" gap="x1_5">
            {label}
            <view accessibility-elements-hidden={true}>{notification}</view>
          </HStack>
        ) : (
          label
        )}
      </AccessibilityElementScope>
    </view>
  );
});

ChipTabsTrigger.displayName = "ChipTabsTrigger";

////////////////////////////////////////////////////////////////////////////////////

export interface ChipTabsContentProps extends LynxHostProps<"view">, UseTabsContentProps {}

export const ChipTabsContent = React.forwardRef<unknown, ChipTabsContentProps>((props, ref) => {
  const { children, className, style, value: contentValue, ...nativeProps } = props;

  const variantProps = useChipTabsVariantProps("ChipTabsContent");
  const api = useTabsContent({ value: contentValue });

  const classNames = chipTabs({
    ...variantProps,
    selected: api.isSelected,
    inCarousel: api.inCarousel,
  });

  const content = (
    <view
      {...mergeProps(api.contentProps, nativeProps, ref ? { ref: ref as LynxViewRef } : {})}
      className={clsx(classNames.content, className)}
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

ChipTabsContent.displayName = "ChipTabsContent";

////////////////////////////////////////////////////////////////////////////////////

/**
 * @platform Lynx
 *
 * Uses the native viewpager, so the web `loop`, `autoHeight`, `dragThreshold`,
 * and `carouselPreventDrag` are not supported.
 */
export interface ChipTabsCarouselProps extends LynxHostProps<"view">, UseTabsCarouselProps {}

export const ChipTabsCarousel = React.forwardRef<unknown, ChipTabsCarouselProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classNames = chipTabs(useChipTabsVariantProps("ChipTabsCarousel"));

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

ChipTabsCarousel.displayName = "ChipTabsCarousel";

////////////////////////////////////////////////////////////////////////////////////

export interface ChipTabsCarouselCameraProps
  extends LynxHostProps<"viewpager">, UseTabsCarouselCameraProps {}

export const ChipTabsCarouselCamera = React.forwardRef<unknown, ChipTabsCarouselCameraProps>(
  (props, ref) => {
    const { children, className, ...nativeProps } = props;
    const classNames = chipTabs(useChipTabsVariantProps("ChipTabsCarouselCamera"));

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

ChipTabsCarouselCamera.displayName = "ChipTabsCarouselCamera";
