import {
  appBar,
  appBarSeedTagSpec,
  type AppBarVariantProps,
} from "@seed-design/lynx-css/recipes/app-bar";
import {
  appBarMain,
  type AppBarMainVariantProps,
} from "@seed-design/lynx-css/recipes/app-bar-main";
import * as React from "@lynx-js/react";
import {
  AppBarProvider,
  useAppBarIconButton,
  useAppBarSide,
} from "@seed-design/lynx-react-app-bar";
import clsx from "clsx";

import type {
  LynxHostProps,
  LynxIconElementProps,
  LynxTextRef,
  LynxViewProps,
  LynxViewRef,
} from "../../types";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { Icon } from "../Icon";
import { IconSlotProvider } from "../Icon/Icon";
import { getMainLayoutStyle, useStyledAppBar, useStyledAppBarContext } from "./useStyledAppBar";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { usePressFeedback } from "../../hooks/usePressFeedback";
import { getAccessibleText } from "../../utils/accessibility";

type AppBarClassNames = ReturnType<typeof appBar>;
type AppBarMainClassNames = ReturnType<typeof appBarMain>;

const ROOTAGE_THEME = { cupertino: "ios", android: "android" } as const;
const iconButtonSeedTagSpec = { name: "TopNavigationIconButton", axes: [], defaults: {} };
const textButtonSeedTagSpec = { name: "TopNavigationTextButton", axes: [], defaults: {} };

const { ClassNamesProvider: AppBarClassNamesProvider, useClassNames: useAppBarRecipeClassNames } =
  createSlotRecipeContext(appBar);

const {
  ClassNamesProvider: AppBarMainClassNamesProvider,
  useClassNames: useAppBarMainRecipeClassNames,
} = createSlotRecipeContext(appBarMain);

function useAppBarClassNames(consumer: string): AppBarClassNames {
  try {
    // oxlint-disable-next-line react/rules-of-hooks -- Wraps context hook to rethrow with component-specific provider guidance.
    return useAppBarRecipeClassNames();
  } catch {
    throw new Error(`<${consumer}/> must be rendered inside <AppBarRoot/>.`);
  }
}

function useAppBarMainClassNames(consumer: string): AppBarMainClassNames {
  try {
    // oxlint-disable-next-line react/rules-of-hooks -- Wraps context hook to rethrow with component-specific provider guidance.
    return useAppBarMainRecipeClassNames();
  } catch {
    throw new Error(`<${consumer}/> must be rendered inside <AppBarMain/>.`);
  }
}

/**
 * Side on which icon and text buttons compensate for bleed: `leading` is left, `trailing` is right, `both` is both sides.
 */
export type AppBarEdge = "leading" | "trailing" | "both";

const AppBarEdgeContext = React.createContext<AppBarEdge | undefined>(undefined);

/** Fragments and arrays do not create layout boxes; retain their keys and nesting. */
function countEdgeChildren(children: React.ReactNode): number {
  if (children == null || children === "" || typeof children === "boolean") return 0;

  if (Array.isArray(children))
    return children.reduce((count, child) => count + countEdgeChildren(child), 0);

  if (
    React.isValidElement<{ children?: React.ReactNode }>(children) &&
    children.type === React.Fragment
  ) {
    return countEdgeChildren(children.props.children);
  }

  return 1;
}

// Lynx lacks :first-child/:last-child; pass both slot edges through Context to match
// web spacing without shrinking the icon button's touch target.
function provideEdgeToChildren(children: React.ReactNode): React.ReactNode {
  const lastIndex = countEdgeChildren(children) - 1;
  let index = 0;

  function visit(child: React.ReactNode): React.ReactNode {
    if (child == null || child === "" || typeof child === "boolean") return child;
    if (Array.isArray(child)) return child.map(visit);

    if (
      React.isValidElement<{ children?: React.ReactNode }>(child) &&
      child.type === React.Fragment
    ) {
      return React.cloneElement(child, { children: visit(child.props.children) });
    }

    const childIndex = index++;

    const edge =
      childIndex === 0
        ? childIndex === lastIndex
          ? "both"
          : "leading"
        : childIndex === lastIndex
          ? "trailing"
          : undefined;

    if (!React.isValidElement(child)) return child;

    // Native boxes and custom slots own their layout; do not pass an automatic edge into them.
    const automaticEdge =
      typeof child.type !== "string" && child.type !== AppBarSlot ? edge : undefined;

    return (
      <AppBarEdgeContext.Provider key={child.key} value={automaticEdge}>
        {child}
      </AppBarEdgeContext.Provider>
    );
  }

  return visit(children);
}

////////////////////////////////////////////////////////////////////////////////////

export interface AppBarRootProps extends AppBarVariantProps, LynxHostProps<"view"> {}

export const AppBarRoot = React.forwardRef<unknown, AppBarRootProps>((props, ref) => {
  const [variantProps, otherProps] = appBar.splitVariantProps(props);
  const { children, className, ...nativeProps } = otherProps;
  const { contextValue, resolvedVariantProps, rootLayoutStyle } = useStyledAppBar(variantProps);
  const classNames = appBar(resolvedVariantProps);

  return (
    <AppBarProvider value={contextValue}>
      <AppBarClassNamesProvider value={classNames}>
        <view
          {...mergeProps(
            {
              style: {
                "--seed-safe-area-top": contextValue.safeAreaInsetTop,
                "--centered-title-padding-x": contextValue.centeredTitlePaddingX,
                ...rootLayoutStyle,
              } as LynxViewProps["style"],
            },
            {
              ...seedTagProps(
                seedTag(appBarSeedTagSpec, {
                  ...resolvedVariantProps,
                  theme: ROOTAGE_THEME[resolvedVariantProps.theme ?? "cupertino"],
                }),
              ),
            },
            nativeProps,
            ref ? { ref: ref as LynxViewRef } : {},
          )}
          className={clsx(classNames.root, className)}
        >
          <view accessibility-elements-hidden className={classNames.background} />
          {children}
        </view>
      </AppBarClassNamesProvider>
    </AppBarProvider>
  );
});

AppBarRoot.displayName = "AppBarRoot";

////////////////////////////////////////////////////////////////////////////////////

export interface AppBarLeftProps extends LynxHostProps<"view"> {}

export const AppBarLeft = React.forwardRef<unknown, AppBarLeftProps>((props, ref) => {
  const { children, className, bindlayoutchange, ...nativeProps } = props;
  const { sideProps } = useAppBarSide({ side: "left", bindlayoutchange });
  const classNames = useAppBarClassNames("AppBarLeft");

  return (
    <view
      {...mergeProps(sideProps, ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
      className={clsx(classNames.left, className)}
    >
      {provideEdgeToChildren(children)}
    </view>
  );
});

AppBarLeft.displayName = "AppBarLeft";

export interface AppBarRightProps extends LynxHostProps<"view"> {}

export const AppBarRight = React.forwardRef<unknown, AppBarRightProps>((props, ref) => {
  const { children, className, bindlayoutchange, ...nativeProps } = props;
  const { sideProps } = useAppBarSide({ side: "right", bindlayoutchange });
  const classNames = useAppBarClassNames("AppBarRight");

  return (
    <view
      {...mergeProps(sideProps, ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
      className={clsx(classNames.right, className)}
    >
      {provideEdgeToChildren(children)}
    </view>
  );
});

AppBarRight.displayName = "AppBarRight";

////////////////////////////////////////////////////////////////////////////////////

export interface AppBarMainProps extends AppBarMainVariantProps, LynxHostProps<"view"> {}

export const AppBarMain = React.forwardRef<unknown, AppBarMainProps>((props, ref) => {
  const context = useStyledAppBarContext("AppBarMain");
  const { sharedVariantProps } = context;

  const [variantProps, otherProps] = appBarMain.splitVariantProps({
    ...sharedVariantProps,
    ...props,
  });

  const resolvedTheme = variantProps.theme ?? "cupertino";
  const classNames = appBarMain(variantProps);
  const { children, className, ...nativeProps } = otherProps;

  return (
    <AppBarMainClassNamesProvider value={classNames}>
      <view
        {...mergeProps(
          { style: getMainLayoutStyle(resolvedTheme, context) },
          nativeProps,
          ref ? { ref: ref as LynxViewRef } : {},
        )}
        className={clsx(classNames.root, className)}
      >
        {children}
      </view>
    </AppBarMainClassNamesProvider>
  );
});

AppBarMain.displayName = "AppBarMain";

export interface AppBarTitleProps extends LynxHostProps<"text"> {}

export const AppBarTitle = React.forwardRef<unknown, AppBarTitleProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classNames = useAppBarMainClassNames("AppBarTitle");

  return (
    <text
      {...mergeProps(ref ? { ref: ref as LynxTextRef } : {}, nativeProps)}
      className={clsx(classNames.title, className)}
    >
      {children}
    </text>
  );
});

AppBarTitle.displayName = "AppBarTitle";

export interface AppBarSubtitleProps extends LynxHostProps<"text"> {}

export const AppBarSubtitle = React.forwardRef<unknown, AppBarSubtitleProps>((props, ref) => {
  const { children, className, ...nativeProps } = props;
  const classNames = useAppBarMainClassNames("AppBarSubtitle");

  return (
    <text
      {...mergeProps(ref ? { ref: ref as LynxTextRef } : {}, nativeProps)}
      className={clsx(classNames.subtitle, className)}
    >
      {children}
    </text>
  );
});

AppBarSubtitle.displayName = "AppBarSubtitle";

////////////////////////////////////////////////////////////////////////////////////

export interface AppBarIconButtonProps extends LynxHostProps<"view"> {
  icon?: React.ReactElement<LynxIconElementProps>;
  /**
   * Compensates automatically on the matching side when the button is the first or last child of its slot, and on both sides when it is the only child.
   * An explicit value overrides the side detected by `AppBarLeft` / `AppBarRight`.
   */
  edge?: AppBarEdge;
}

export const AppBarIconButton = React.forwardRef<unknown, AppBarIconButtonProps>((props, ref) => {
  const {
    children,
    className,
    icon,
    edge,
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
    ...nativeProps
  } = props;

  const classNames = useAppBarClassNames("AppBarIconButton");

  const { iconButtonProps } = useAppBarIconButton({
    "accessibility-element": accessibilityElement,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits,
  });

  const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback();
  const automaticEdge = React.useContext(AppBarEdgeContext);
  const resolvedEdge = edge ?? automaticEdge;

  return (
    <view
      {...mergeProps(
        iconButtonProps,
        pressTriggerProps,
        scaleFeedbackTargetProps,
        seedTagProps(seedTag(iconButtonSeedTagSpec)),
        nativeProps,
        ref ? { ref: ref as LynxViewRef } : {},
      )}
      className={clsx(
        classNames.iconButton,
        pressed && "seed-app-bar__icon-button-pressed",
        (resolvedEdge === "leading" || resolvedEdge === "both") &&
          "seed-app-bar__icon-button-edge-leading",
        (resolvedEdge === "trailing" || resolvedEdge === "both") &&
          "seed-app-bar__icon-button-edge-trailing",
        className,
      )}
    >
      <IconSlotProvider value={{ classNames: { icon: classNames.icon }, deps: [classNames.icon] }}>
        {icon ? <Icon icon={icon} /> : children}
      </IconSlotProvider>
    </view>
  );
});

AppBarIconButton.displayName = "AppBarIconButton";

export interface AppBarTextButtonProps extends LynxHostProps<"view"> {
  /**
   * Blocks tap handlers (`bindtap`, `catchtap`, and their capture and main-thread variants) and press feedback, and applies the disabled color.
   * Announces `"disabled"` unless `accessibility-traits` is given.
   * @default false
   */
  disabled?: boolean;
  /**
   * Compensates automatically on the matching side when the button is the first or last child of its slot, and on both sides when it is the only child.
   * An explicit value overrides the side detected by `AppBarLeft` / `AppBarRight`.
   */
  edge?: AppBarEdge;
}

const TAP_HANDLER_PATTERN = /^(main-thread:)?(capture-)?(bind|catch)tap$/;

function omitTapHandlers<T extends object>(props: T): T {
  return Object.fromEntries(
    Object.entries(props).filter(([key]) => !TAP_HANDLER_PATTERN.test(key)),
  ) as T;
}

export const AppBarTextButton = React.forwardRef<unknown, AppBarTextButtonProps>((props, ref) => {
  const {
    children,
    className,
    edge,
    disabled = false,
    "accessibility-element": accessibilityElement = true,
    "accessibility-label": accessibilityLabel,
    "accessibility-traits": accessibilityTraits = disabled ? "disabled" : "button",
    ...nativeProps
  } = props;

  const classNames = useAppBarClassNames("AppBarTextButton");
  const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({ disabled });
  const automaticEdge = React.useContext(AppBarEdgeContext);
  const resolvedEdge = edge ?? automaticEdge;

  return (
    <view
      {...mergeProps(
        {
          "accessibility-element": accessibilityElement,
          "accessibility-label": accessibilityLabel ?? getAccessibleText(children),
          "accessibility-traits": accessibilityTraits,
        },
        pressTriggerProps,
        scaleFeedbackTargetProps,
        seedTagProps(seedTag(textButtonSeedTagSpec)),
        disabled ? omitTapHandlers(nativeProps) : nativeProps,
        ref ? { ref: ref as LynxViewRef } : {},
      )}
      className={clsx(
        classNames.textButton,
        disabled && "seed-app-bar__text-button-disabled",
        pressed && "seed-app-bar__text-button-pressed",
        (resolvedEdge === "leading" || resolvedEdge === "both") &&
          "seed-app-bar__text-button-edge-leading",
        (resolvedEdge === "trailing" || resolvedEdge === "both") &&
          "seed-app-bar__text-button-edge-trailing",
        className,
      )}
    >
      <text
        className={clsx(
          classNames.textButtonLabel,
          disabled && "seed-app-bar__text-button-label-disabled",
        )}
      >
        {children}
      </text>
    </view>
  );
});

AppBarTextButton.displayName = "AppBarTextButton";

export interface AppBarSlotProps extends LynxHostProps<"view"> {
  /**
   * @internal Custom slots do not apply bleed compensation. The value is stripped from native attributes.
   */
  edge?: AppBarEdge;
}

export const AppBarSlot = React.forwardRef<unknown, AppBarSlotProps>((props, ref) => {
  const { children, className, edge: _edge, ...nativeProps } = props;
  const classNames = useAppBarClassNames("AppBarSlot");

  return (
    <AppBarEdgeContext.Provider value={undefined}>
      <view
        {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
        className={clsx(classNames.custom, className)}
      >
        {children}
      </view>
    </AppBarEdgeContext.Provider>
  );
});

AppBarSlot.displayName = "AppBarSlot";
