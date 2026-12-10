import * as React from "@lynx-js/react";
import clsx from "clsx";

import {
  selectBox,
  selectBoxSeedTagSpec,
  type SelectBoxVariantProps,
} from "@seed-design/lynx-css/recipes/select-box";
import {
  selectBoxCheckmark,
  selectBoxCheckmarkSeedTagSpec,
  type SelectBoxCheckmarkVariantProps,
} from "@seed-design/lynx-css/recipes/select-box-checkmark";
import {
  selectBoxGroup,
  selectBoxGroupSeedTagSpec,
} from "@seed-design/lynx-css/recipes/select-box-group";
import {
  CheckboxProvider,
  useCheckbox,
  type UseCheckboxProps,
} from "@seed-design/lynx-react-checkbox";
import {
  CollapsibleProvider,
  useCollapsible,
  useCollapsibleContext,
  type UseCollapsibleReturn,
} from "@seed-design/lynx-react-collapsible";
import {
  RadioGroupItemProvider,
  useRadioGroupItem,
  type UseRadioGroupItemProps,
} from "@seed-design/lynx-react-radio-group";
import { usePressFeedback } from "../../hooks/usePressFeedback";
import type { ScaleFeedbackTargetProps } from "../../hooks/useScaleFeedback";
import { useScaleFeedbackTarget } from "@seed-design/lynx-react-scale-feedback";
import { ScaleFeedbackContentContext } from "../../contexts";

import type { LynxHostProps, LynxTextRef, LynxViewRef } from "../../types";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { IconSlotProvider, InternalIcon, type InternalIconProps } from "../Icon/Icon";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import {
  AccessibilityElementScope,
  getAccessibleText,
  useInsideAccessibilityElement,
  useLabelTextAccessibilityProps,
} from "../../utils/accessibility";

/**
 * @platform Lynx
 *
 * Selection state, press, and accessibility come from `@seed-design/lynx-react-checkbox` and
 * `@seed-design/lynx-react-radio-group`; footer collapsing and height measurement come from
 * `@seed-design/lynx-react-collapsible`. This file composes the selection surface, content/footer
 * layout, SEED recipe, and Scale Feedback.
 *
 * Unsupported compared to web:
 * - HiddenInput / name / required / invalid: Lynx has no native form submission model
 * - focus / focusVisible: Lynx has no keyboard focus concept
 * - DOM field wrapper: the Lynx Registry provides no wrapper for label/error wiring
 */

type FooterVisibility = "when-selected" | "when-not-selected" | "always";

type PublicSelectBoxVariantProps = Omit<
  SelectBoxVariantProps,
  "selected" | "pressed" | "disabled" | "footerOpen"
>;

type SelectBoxAccessibilityStateProps = Pick<
  LynxHostProps<"view">,
  | "accessibility-element"
  | "accessibility-role-description"
  | "accessibility-traits"
  | "accessibility-value"
>;

interface SelectBoxStateContextValue {
  selected: boolean;
  pressed: boolean;
  disabled: boolean;
}

const SelectBoxStateContext = React.createContext<SelectBoxStateContextValue | null>(null);
const SelectBoxLayoutContext = React.createContext<PublicSelectBoxVariantProps>({});
const { ClassNamesProvider, useClassNames } = createSlotRecipeContext(selectBox);

function useSelectBoxStateContext(consumer: string): SelectBoxStateContextValue {
  const context = React.useContext(SelectBoxStateContext);

  if (!context) {
    throw new Error(`<${consumer}/> must be rendered inside a SelectBox root or item.`);
  }

  return context;
}

function useResolvedVariantProps(
  variantProps: PublicSelectBoxVariantProps,
): PublicSelectBoxVariantProps {
  const inheritedVariantProps = React.useContext(SelectBoxLayoutContext);
  return { ...variantProps, layout: variantProps.layout ?? inheritedVariantProps.layout };
}

/**
 * Unless `always`, returns a footer Collapsible that opens and closes with the selection state.
 */
function useFooterCollapsible(
  selected: boolean,
  footerVisibility: FooterVisibility,
): UseCollapsibleReturn | null {
  const collapsible = useCollapsible({
    open: footerVisibility === "when-not-selected" ? !selected : selected,
  });

  return footerVisibility === "always" ? null : collapsible;
}

interface SelectBoxSurfaceOptions extends LynxHostProps<"view"> {
  ref: React.ForwardedRef<unknown>;
  variantProps: PublicSelectBoxVariantProps;
  state: SelectBoxStateContextValue;
  /**
   * Tap and Scale Feedback trigger handlers. Attached to the interaction root that covers the whole
   * selectable area.
   */
  interactionProps: object;
  /** Headless accessibility defaults and user accessibility props for the selection surface. */
  accessibilityProps: SelectBoxAccessibilityStateProps;
  scaleFeedbackTargetProps: ScaleFeedbackTargetProps;
  footerCollapsible: UseCollapsibleReturn | null;
}

function renderSelectBoxSurface(options: SelectBoxSurfaceOptions) {
  const {
    ref,
    children,
    className,
    style,
    variantProps,
    state,
    footerCollapsible,
    accessibilityProps,
    interactionProps,
    scaleFeedbackTargetProps,
    ...nativeProps
  } = options;

  const classes = selectBox({
    ...variantProps,
    ...state,
    footerOpen: footerCollapsible ? footerCollapsible.open : true,
  });

  const content = (
    <ScaleFeedbackContentContext.Provider value={true}>
      {children}
    </ScaleFeedbackContentContext.Provider>
  );

  return (
    <SelectBoxStateContext.Provider value={state}>
      <ClassNamesProvider value={classes}>
        <IconSlotProvider
          value={{
            classNames: { prefixIcon: classes.prefixIcon },
            deps: [state.selected, state.pressed, state.disabled],
          }}
        >
          <view
            {...interactionProps}
            className={selectBox(variantProps).interactionRoot}
            accessibility-element={false}
          >
            <view
              {...mergeProps(
                accessibilityProps,
                { flatten: false, ...seedTagProps(seedTag(selectBoxSeedTagSpec, variantProps)) },
                nativeProps,
                ref ? { ref: ref as LynxViewRef } : {},
              )}
              className={clsx(classes.root, className)}
              style={style}
            >
              <view className={classes.scaleContent} {...scaleFeedbackTargetProps}>
                <AccessibilityElementScope>
                  {footerCollapsible ? (
                    <CollapsibleProvider value={footerCollapsible}>{content}</CollapsibleProvider>
                  ) : (
                    content
                  )}
                </AccessibilityElementScope>
              </view>
              <view className={classes.selectedStroke} accessibility-elements-hidden={true} />
            </view>
          </view>
        </IconSlotProvider>
      </ClassNamesProvider>
    </SelectBoxStateContext.Provider>
  );
}

////////////////////////////////////////////////////////////////////////////////////

export interface SelectBoxGroupProps extends LynxHostProps<"view"> {
  /**
   * Number of columns. At 2 or more, child Select Boxes default to the vertical layout.
   * @default 1
   */
  columns?: number;
}

const SelectBoxGroup = React.forwardRef<unknown, SelectBoxGroupProps>((props, ref) => {
  const { children, columns = 1, className, style, ...nativeProps } = props;
  const classes = selectBoxGroup({ multiColumn: columns > 1 });
  const layout: PublicSelectBoxVariantProps["layout"] = columns > 1 ? "vertical" : "horizontal";

  return (
    <SelectBoxLayoutContext.Provider value={{ layout }}>
      <view
        {...mergeProps(
          { "accessibility-element": false, ...seedTagProps(seedTag(selectBoxGroupSeedTagSpec)) },
          ref ? { ref: ref as LynxViewRef } : {},
          nativeProps,
        )}
        className={clsx(classes, className)}
        style={{ gridTemplateColumns: `repeat(${columns}, 1fr)`, ...style }}
      >
        {children}
      </view>
    </SelectBoxLayoutContext.Provider>
  );
});

SelectBoxGroup.displayName = "SelectBoxGroup";

export interface CheckSelectBoxGroupProps extends SelectBoxGroupProps {}
export const CheckSelectBoxGroup = SelectBoxGroup;

export interface RadioSelectBoxGroupProps extends SelectBoxGroupProps {}
export const RadioSelectBoxGroup = SelectBoxGroup;

////////////////////////////////////////////////////////////////////////////////////

export interface CheckSelectBoxRootProps
  extends
    PublicSelectBoxVariantProps,
    LynxHostProps<"view">,
    Pick<
      UseCheckboxProps,
      "checked" | "defaultChecked" | "indeterminate" | "disabled" | "onCheckedChange"
    > {
  /** @default "when-selected" */
  footerVisibility?: FooterVisibility;
}

/**
 * Select Box with Checkbox selection state. Descendants read the state with `useCheckboxContext`.
 */
export const CheckSelectBoxRoot = React.forwardRef<unknown, CheckSelectBoxRootProps>(
  (props, ref) => {
    const {
      children,
      className,
      style,
      checked,
      defaultChecked,
      indeterminate,
      disabled,
      onCheckedChange,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      footerVisibility = "when-selected",
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      "accessibility-traits": accessibilityTraits,
      "accessibility-value": accessibilityValue,
      ...restProps
    } = props;

    const [variantProps, nativeProps] = selectBox.splitVariantProps(restProps);

    const { scaleFeedbackTargetProps, mainThreadOnPressedChange } = useScaleFeedbackTarget({
      disabled,
    });

    const api = useCheckbox({
      checked,
      defaultChecked,
      indeterminate,
      disabled,
      onCheckedChange,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      mainThreadOnPressedChange,
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      "accessibility-traits": accessibilityTraits,
      "accessibility-value": accessibilityValue,
    });

    const insideAccessibilityElement = useInsideAccessibilityElement();
    const accessibilityLabel = nativeProps["accessibility-label"] ?? getAccessibleText(children);

    if (
      process.env.NODE_ENV !== "production" &&
      !insideAccessibilityElement &&
      api.rootProps["accessibility-element"] &&
      !accessibilityLabel
    ) {
      console.warn(
        "CheckSelectBoxRoot: `accessibility-label` is required when children have no text.",
      );
    }

    const {
      "accessibility-element": rootAccessibilityElement,
      "accessibility-role-description": rootAccessibilityRoleDescription,
      "accessibility-traits": rootAccessibilityTraits,
      "accessibility-value": rootAccessibilityValue,
      ...pressProps
    } = api.rootProps;

    const stateAccessibilityProps: SelectBoxAccessibilityStateProps = {
      "accessibility-element": rootAccessibilityElement,
      "accessibility-role-description": rootAccessibilityRoleDescription,
      "accessibility-traits": rootAccessibilityTraits,
      "accessibility-value": rootAccessibilityValue,
    };

    const state = React.useMemo(
      () => ({ selected: api.checked, pressed: api.pressed, disabled: api.disabled }),
      [api.checked, api.pressed, api.disabled],
    );

    const resolvedVariantProps = useResolvedVariantProps(variantProps);
    const footerCollapsible = useFooterCollapsible(api.checked, footerVisibility);

    return (
      <CheckboxProvider value={api}>
        {renderSelectBoxSurface({
          ref,
          children,
          className,
          style,
          variantProps: resolvedVariantProps,
          state,
          interactionProps: pressProps,
          accessibilityProps: stateAccessibilityProps,
          ...nativeProps,
          "accessibility-label": accessibilityLabel,
          scaleFeedbackTargetProps,
          footerCollapsible,
        })}
      </CheckboxProvider>
    );
  },
);

CheckSelectBoxRoot.displayName = "CheckSelectBoxRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface RadioSelectBoxItemProps
  extends
    PublicSelectBoxVariantProps,
    LynxHostProps<"view">,
    Pick<UseRadioGroupItemProps, "value" | "disabled"> {
  /** @default "when-selected" */
  footerVisibility?: FooterVisibility;
}

/**
 * Select Box with RadioGroup Item selection state. The selected value is owned by
 * `RadioGroupField.Root` or the headless `RadioGroup.Root`, and descendants read the state with
 * `useRadioGroupItemContext`.
 */
export const RadioSelectBoxItem = React.forwardRef<unknown, RadioSelectBoxItemProps>(
  (props, ref) => {
    const {
      children,
      className,
      style,
      value,
      disabled,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      footerVisibility = "when-selected",
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      "accessibility-traits": accessibilityTraits,
      "accessibility-value": accessibilityValue,
      ...restProps
    } = props;

    const [variantProps, nativeProps] = selectBox.splitVariantProps(restProps);

    const api = useRadioGroupItem({
      value,
      disabled,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      "accessibility-traits": accessibilityTraits,
      "accessibility-value": accessibilityValue,
    });

    const insideAccessibilityElement = useInsideAccessibilityElement();
    const accessibilityLabel = nativeProps["accessibility-label"] ?? getAccessibleText(children);

    if (
      process.env.NODE_ENV !== "production" &&
      !insideAccessibilityElement &&
      api.itemProps["accessibility-element"] &&
      !accessibilityLabel
    ) {
      console.warn(
        "RadioSelectBoxItem: `accessibility-label` is required when children have no text.",
      );
    }

    const {
      flatten: _flatten,
      "accessibility-element": itemAccessibilityElement,
      "accessibility-role-description": itemAccessibilityRoleDescription,
      "accessibility-traits": itemAccessibilityTraits,
      "accessibility-value": itemAccessibilityValue,
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
      ...tapProps
    } = api.itemProps;

    const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({
      disabled: api.disabled,
    });

    const itemContext = React.useMemo(() => ({ ...api, pressed }), [api, pressed]);

    const state = React.useMemo(
      () => ({ selected: api.checked, pressed, disabled: api.disabled }),
      [api.checked, pressed, api.disabled],
    );

    const resolvedVariantProps = useResolvedVariantProps(variantProps);
    const footerCollapsible = useFooterCollapsible(api.checked, footerVisibility);

    const stateAccessibilityProps: SelectBoxAccessibilityStateProps = {
      "accessibility-element": itemAccessibilityElement,
      "accessibility-role-description": itemAccessibilityRoleDescription,
      "accessibility-traits": itemAccessibilityTraits,
      "accessibility-value": itemAccessibilityValue,
    };

    return (
      <RadioGroupItemProvider value={itemContext}>
        {renderSelectBoxSurface({
          ref,
          children,
          className,
          style,
          variantProps: resolvedVariantProps,
          state,
          interactionProps: mergeProps(pressTriggerProps, tapProps),
          accessibilityProps: stateAccessibilityProps,
          ...nativeProps,
          "accessibility-label": accessibilityLabel,
          scaleFeedbackTargetProps,
          footerCollapsible,
        })}
      </RadioGroupItemProvider>
    );
  },
);

RadioSelectBoxItem.displayName = "RadioSelectBoxItem";

////////////////////////////////////////////////////////////////////////////////////

function createViewSlot(displayName: string, slot: keyof ReturnType<typeof selectBox>) {
  const Component = React.forwardRef<unknown, LynxHostProps<"view">>((props, ref) => {
    const { children, className, ...nativeProps } = props;
    const classes = useClassNames();

    return (
      <view
        {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
        className={clsx(classes[slot], className)}
      >
        {children}
      </view>
    );
  });

  Component.displayName = displayName;
  return Component;
}

function createTextSlot(displayName: string, slot: keyof ReturnType<typeof selectBox>) {
  const Component = React.forwardRef<unknown, LynxHostProps<"text">>((props, ref) => {
    const { children, className, ...nativeProps } = props;
    const classes = useClassNames();

    return (
      <text
        {...mergeProps(ref ? { ref: ref as LynxTextRef } : {}, nativeProps)}
        className={clsx(classes[slot], className)}
      >
        {children}
      </text>
    );
  });

  Component.displayName = displayName;
  return Component;
}

function createLabelSlot(displayName: string) {
  const Component = React.forwardRef<unknown, LynxHostProps<"view">>((props, ref) => {
    const { children, className, ...nativeProps } = props;
    const classes = useClassNames();
    const labelAccessibilityProps = useLabelTextAccessibilityProps();

    const labelChildren =
      typeof children === "string" || typeof children === "number" ? (
        <text>{children}</text>
      ) : (
        children
      );

    return (
      <view
        {...mergeProps(
          labelAccessibilityProps,
          ref ? { ref: ref as LynxViewRef } : {},
          nativeProps,
        )}
        className={clsx(classes.label, className)}
      >
        {labelChildren}
      </view>
    );
  });

  Component.displayName = displayName;
  return Component;
}

export interface CheckSelectBoxTriggerProps extends LynxHostProps<"view"> {}
export const CheckSelectBoxTrigger = createViewSlot("CheckSelectBoxTrigger", "trigger");
export interface CheckSelectBoxContentProps extends LynxHostProps<"view"> {}
export const CheckSelectBoxContent = createViewSlot("CheckSelectBoxContent", "content");
export interface CheckSelectBoxBodyProps extends LynxHostProps<"view"> {}
export const CheckSelectBoxBody = createViewSlot("CheckSelectBoxBody", "body");
export interface CheckSelectBoxLabelProps extends LynxHostProps<"view"> {}
export const CheckSelectBoxLabel = createLabelSlot("CheckSelectBoxLabel");
export interface CheckSelectBoxDescriptionProps extends LynxHostProps<"text"> {}
export const CheckSelectBoxDescription = createTextSlot("CheckSelectBoxDescription", "description");

export interface RadioSelectBoxTriggerProps extends LynxHostProps<"view"> {}
export const RadioSelectBoxTrigger = createViewSlot("RadioSelectBoxTrigger", "trigger");
export interface RadioSelectBoxContentProps extends LynxHostProps<"view"> {}
export const RadioSelectBoxContent = createViewSlot("RadioSelectBoxContent", "content");
export interface RadioSelectBoxBodyProps extends LynxHostProps<"view"> {}
export const RadioSelectBoxBody = createViewSlot("RadioSelectBoxBody", "body");
export interface RadioSelectBoxLabelProps extends LynxHostProps<"view"> {}
export const RadioSelectBoxLabel = createLabelSlot("RadioSelectBoxLabel");
export interface RadioSelectBoxDescriptionProps extends LynxHostProps<"text"> {}
export const RadioSelectBoxDescription = createTextSlot("RadioSelectBoxDescription", "description");

////////////////////////////////////////////////////////////////////////////////////

export interface SelectBoxFooterProps extends LynxHostProps<"view"> {}

const SelectBoxFooter = React.forwardRef<unknown, SelectBoxFooterProps>((props, ref) => {
  const {
    children,
    className,
    style,
    "accessibility-elements-hidden": accessibilityElementsHidden,
    ...nativeProps
  } = props;

  const classes = useClassNames();
  // With `footerVisibility="always"` there is no Collapsible. The recipe's default height is 0, so
  // open it with auto.
  const collapsible = useCollapsibleContext({ strict: false });

  return (
    <view
      {...mergeProps(
        {
          style: collapsible ? collapsible.contentProps.style : { height: "auto" },
          "accessibility-elements-hidden":
            collapsible?.contentProps["accessibility-elements-hidden"] ?? false,
        },
        { style, "accessibility-elements-hidden": accessibilityElementsHidden },
        nativeProps,
        ref ? { ref: ref as LynxViewRef } : {},
      )}
      className={clsx(classes.footer, className)}
    >
      <view className={classes.footerInner} {...collapsible?.contentInnerProps}>
        {children}
      </view>
    </view>
  );
});

SelectBoxFooter.displayName = "SelectBoxFooter";

export interface CheckSelectBoxFooterProps extends SelectBoxFooterProps {}
export const CheckSelectBoxFooter = SelectBoxFooter;
export interface RadioSelectBoxFooterProps extends SelectBoxFooterProps {}
export const RadioSelectBoxFooter = SelectBoxFooter;

////////////////////////////////////////////////////////////////////////////////////

interface SelectBoxCheckmarkContextValue {
  iconClassName: string;
  variantProps: SelectBoxCheckmarkVariantProps;
}

const SelectBoxCheckmarkContext = React.createContext<SelectBoxCheckmarkContextValue | null>(null);

export interface CheckSelectBoxCheckmarkControlProps extends LynxHostProps<"view"> {}

export const CheckSelectBoxCheckmarkControl = React.forwardRef<
  unknown,
  CheckSelectBoxCheckmarkControlProps
>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const context = useSelectBoxStateContext("CheckSelectBoxCheckmarkControl");

  const variantProps = {
    selected: context.selected,
    pressed: context.pressed,
    disabled: context.disabled,
  };

  const classes = selectBoxCheckmark(variantProps);

  return (
    <SelectBoxCheckmarkContext.Provider value={{ iconClassName: classes.icon, variantProps }}>
      <view
        {...mergeProps(
          {
            "accessibility-elements-hidden": true,
            ...seedTagProps(seedTag(selectBoxCheckmarkSeedTagSpec)),
          },
          nativeProps,
          ref ? { ref: ref as LynxViewRef } : {},
        )}
        className={clsx(classes.root, className)}
      >
        {children}
      </view>
    </SelectBoxCheckmarkContext.Provider>
  );
});

CheckSelectBoxCheckmarkControl.displayName = "CheckSelectBoxCheckmarkControl";

export interface CheckSelectBoxCheckmarkIconProps extends Omit<InternalIconProps, "deps"> {}

export const CheckSelectBoxCheckmarkIcon = React.forwardRef<
  unknown,
  CheckSelectBoxCheckmarkIconProps
>((props, ref) => {
  const { className, ...otherProps } = props;
  const context = React.useContext(SelectBoxCheckmarkContext);

  if (!context) {
    throw new Error(
      "<CheckSelectBoxCheckmarkIcon/> must be rendered inside <CheckSelectBoxCheckmarkControl/>.",
    );
  }

  return (
    <InternalIcon
      {...mergeProps(ref ? { ref } : {}, otherProps)}
      className={clsx(context.iconClassName, className)}
      deps={[
        context.variantProps.selected,
        context.variantProps.pressed,
        context.variantProps.disabled,
      ]}
    />
  );
});

CheckSelectBoxCheckmarkIcon.displayName = "CheckSelectBoxCheckmarkIcon";
