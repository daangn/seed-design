import {
  segmentedControl,
  segmentedControlSeedTagSpec,
} from "@seed-design/lynx-css/recipes/segmented-control";
import * as React from "@lynx-js/react";
import clsx from "clsx";
import {
  SegmentedControlProvider,
  useSegmentedControl,
  useSegmentedControlContext,
  useSegmentedControlItem,
  type UseSegmentedControlProps,
} from "@seed-design/lynx-react-segmented-control";

import { usePressFeedback } from "../../hooks/usePressFeedback";
import type { LynxHostProps, LynxViewRef } from "../../types";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
  useLabelTextAccessibilityProps,
} from "../../utils/accessibility";
import { HStack } from "../Stack";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";

const segmentedControlItemSeedTagSpec = { name: "SegmentedControlItem", axes: [], defaults: {} };

/**
 * @platform Lynx
 *
 * Assembles the SEED recipe, Scale Feedback, and label/notification/Indicator presentation on top of the selected value,
 * Item registration, and `--segment-count`/`--segment-index` inputs of `@seed-design/lynx-react-segmented-control`.
 *
 * Unsupported compared to web:
 * - HiddenInput, name, form: Lynx has no HTML form submission model
 * - focus, focusVisible: Lynx has no keyboard focus model
 * - raw DOM change event: selection changes are exposed through onValueChange
 */
export interface SegmentedControlRootProps
  extends
    Pick<UseSegmentedControlProps, "value" | "defaultValue" | "disabled" | "onValueChange">,
    LynxHostProps<"view"> {}

export const SegmentedControlRoot = React.forwardRef<unknown, SegmentedControlRootProps>(
  (props, ref) => {
    const {
      children,
      className,
      style,
      value,
      defaultValue,
      disabled,
      onValueChange,
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      ...nativeProps
    } = props;

    const api = useSegmentedControl({
      value,
      defaultValue,
      disabled,
      onValueChange,
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
    });

    const rootClassName = segmentedControl({ hasSelection: api.segmentIndex >= 0 }).root;

    return (
      <SegmentedControlProvider value={api}>
        <view
          {...mergeProps(
            seedTagProps(seedTag(segmentedControlSeedTagSpec)),
            api.rootProps,
            nativeProps,
            ref ? { ref: ref as LynxViewRef } : {},
            style ? { style } : {},
          )}
          className={clsx(rootClassName, className)}
        >
          {children}
        </view>
      </SegmentedControlProvider>
    );
  },
);

SegmentedControlRoot.displayName = "SegmentedControlRoot";

export interface SegmentedControlItemProps extends Omit<LynxHostProps<"view">, "children"> {
  children: string | number;
  notification?: React.ReactNode;
  value: string;
  disabled?: boolean;
}

function SegmentedControlItemLabel({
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

export const SegmentedControlItem = React.forwardRef<unknown, SegmentedControlItemProps>(
  (props, ref) => {
    const {
      children,
      notification,
      className,
      style,
      value,
      disabled,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElement,
      "accessibility-label": accessibilityLabel,
      "accessibility-role-description": accessibilityRoleDescription,
      "accessibility-traits": accessibilityTraits,
      ...nativeProps
    } = props;

    const insideAccessibilityElement = useInsideAccessibilityElement();

    const api = useSegmentedControlItem({
      value,
      disabled,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      "accessibility-traits": accessibilityTraits,
    });

    // usePressFeedback owns the press; the headless touch handlers would track an undelayed one.
    const { bindtouchstart, bindtouchend, bindtouchcancel, ...itemProps } = api.itemProps;

    const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({
      disabled: api.disabled,
    });

    const classes = segmentedControl({ selected: api.checked, disabled: api.disabled, pressed });
    const label = accessibilityLabel ?? getAccessibleText(children);

    if (
      process.env.NODE_ENV !== "production" &&
      !insideAccessibilityElement &&
      itemProps["accessibility-element"] === true &&
      !label
    ) {
      console.warn(
        "SegmentedControlItem: `accessibility-label` is required when children have no text.",
      );
    }

    return (
      <view
        {...mergeProps(
          { flatten: false, ...seedTagProps(seedTag(segmentedControlItemSeedTagSpec)) },
          itemProps,
          ref ? { ref: ref as LynxViewRef } : {},
          pressTriggerProps,
          nativeProps,
        )}
        accessibility-label={label}
        className={clsx(classes.item, className)}
        style={style}
      >
        <AccessibilityElementScope>
          <view accessibility-elements-hidden={true} className={classes.itemBackground} />
          <view accessibility-elements-hidden={true} className={classes.itemSelectedBackground} />
          <view accessibility-elements-hidden={true} className={classes.itemMinWidth} />
          <view className={classes.itemContent} {...scaleFeedbackTargetProps}>
            {notification ? (
              <HStack position="relative" align="flex-start">
                <SegmentedControlItemLabel className={classes.label}>
                  {children}
                </SegmentedControlItemLabel>
                <view accessibility-elements-hidden={true}>{notification}</view>
              </HStack>
            ) : (
              <SegmentedControlItemLabel className={classes.label}>
                {children}
              </SegmentedControlItemLabel>
            )}
          </view>
        </AccessibilityElementScope>
      </view>
    );
  },
);

SegmentedControlItem.displayName = "SegmentedControlItem";

export interface SegmentedControlIndicatorProps extends LynxHostProps<"view"> {}

export const SegmentedControlIndicator = React.forwardRef<unknown, SegmentedControlIndicatorProps>(
  (props, ref) => {
    const { children, className, style, ...nativeProps } = props;
    const { segmentCount, segmentIndex } = useSegmentedControlContext();
    const registered = segmentCount > 0;
    // Items register after the first render. Lynx animates a property change that lands in the
    // same update as the transition enable, so enable transitions one update after registration.
    const [transitionEnabled, setTransitionEnabled] = React.useState(false);

    React.useEffect(() => {
      "background only";
      setTransitionEnabled(registered);
    }, [registered]);

    const indicatorClassName = segmentedControl({
      hasSelection: segmentIndex >= 0,
      transitionEnabled: transitionEnabled && registered,
    }).indicator;

    return (
      <view
        {...mergeProps(
          { "accessibility-elements-hidden": true },
          nativeProps,
          ref ? { ref: ref as LynxViewRef } : {},
        )}
        className={clsx(indicatorClassName, className)}
        style={style}
      >
        {children}
      </view>
    );
  },
);

SegmentedControlIndicator.displayName = "SegmentedControlIndicator";
