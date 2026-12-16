import {
  contextualFloatingButton,
  contextualFloatingButtonSeedTagSpec,
  type ContextualFloatingButtonVariantProps,
} from "@seed-design/lynx-css/recipes/contextual-floating-button";
import { useActionButton, type UseActionButtonProps } from "@seed-design/lynx-react-action-button";
import clsx from "clsx";
import * as React from "@lynx-js/react";

import { usePressFeedback } from "../../hooks/usePressFeedback";
import type { LynxElementProps, LynxHostProps, LynxPressableProps, LynxViewRef } from "../../types";
import { toArray } from "../../utils/children";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { IconRequired, IconSlotProvider, getIconSlotName } from "../Icon/Icon";
import { ProgressCircleRange, ProgressCircleRoot, ProgressCircleTrack } from "../ProgressCircle";

const { ClassNamesProvider, useClassNames } = createSlotRecipeContext(contextualFloatingButton);

type ContextualFloatingButtonPublicVariantProps = Omit<
  ContextualFloatingButtonVariantProps,
  "pressed" | "disabled" | "loading"
>;

interface ContextualFloatingButtonRootProps
  extends ContextualFloatingButtonVariantProps, LynxHostProps<"view"> {}

const ContextualFloatingButtonRoot = React.forwardRef<unknown, ContextualFloatingButtonRootProps>(
  (innerProps, ref) => {
    const [variantProps, otherProps] = contextualFloatingButton.splitVariantProps(innerProps);
    const classNames = contextualFloatingButton(variantProps);
    const { children, className, ...nativeProps } = otherProps;

    const iconSlotContextValue = React.useMemo(
      () => ({
        classNames: {
          icon: classNames.icon,
          prefixIcon: classNames.prefixIcon,
        },
        deps: [
          variantProps.variant ?? null,
          variantProps.layout ?? null,
          variantProps.pressed ?? false,
          variantProps.disabled ?? false,
          variantProps.loading ?? false,
        ],
      }),
      [
        classNames.icon,
        classNames.prefixIcon,
        variantProps.variant,
        variantProps.layout,
        variantProps.pressed,
        variantProps.disabled,
        variantProps.loading,
      ],
    );

    return (
      <ClassNamesProvider value={classNames}>
        <IconSlotProvider value={iconSlotContextValue}>
          <view
            {...mergeProps(ref ? { ref: ref as LynxViewRef } : {}, nativeProps)}
            className={clsx(classNames.root, className)}
          >
            {children}
          </view>
        </IconSlotProvider>
      </ClassNamesProvider>
    );
  },
);

ContextualFloatingButtonRoot.displayName = "ContextualFloatingButtonRoot";

function ContextualFloatingButtonText({ children }: LynxElementProps) {
  const classNames = useClassNames();

  return <text className={classNames.text}>{children}</text>;
}

function ContextualFloatingButtonContent({
  children,
  isIconOnly,
}: {
  children: React.ReactNode;
  isIconOnly: boolean;
}) {
  const classNames = useClassNames();
  const prefixIconChildren: React.ReactNode[] = [];
  const iconChildren: React.ReactNode[] = [];
  const textChildren: React.ReactNode[] = [];

  for (const child of toArray(children)) {
    const slotName = getIconSlotName(child);

    if (slotName === "prefixIcon") {
      prefixIconChildren.push(child);
      continue;
    }

    if (slotName === "icon") {
      iconChildren.push(child);
      continue;
    }

    textChildren.push(child);
  }

  return (
    <view className={classNames.content}>
      {isIconOnly ? (
        <>{iconChildren}</>
      ) : (
        <>
          {prefixIconChildren}
          {textChildren.length > 0 ? (
            <ContextualFloatingButtonText>{textChildren}</ContextualFloatingButtonText>
          ) : null}
        </>
      )}
    </view>
  );
}

function ContextualFloatingButtonLoadingIndicator() {
  const classNames = useClassNames();

  return (
    <view className={classNames.loadingIndicator}>
      <ProgressCircleRoot size="16" tone="inherit">
        <ProgressCircleTrack />
        <ProgressCircleRange />
      </ProgressCircleRoot>
    </view>
  );
}

/**
 * @platform Lynx
 *
 * 웹 대비 차이:
 * - HTML button 이벤트, form props, `asChild` 대신 native `<view>`와 `bindtap` / `main-thread:bindtap`을
 *   사용합니다.
 * - `loading`은 두 native tap callback을 모두 막습니다. React 구현은 하위 button에 pending 상태만 노출합니다.
 * - `accessibility-traits`의 기본값은 `"button"`이고, disabled나 loading 동안에는 `"disabled"`입니다.
 */
export interface ContextualFloatingButtonProps
  extends
    ContextualFloatingButtonPublicVariantProps,
    Pick<UseActionButtonProps, "disabled" | "loading">,
    Omit<LynxHostProps<"view">, "bindtap" | "main-thread:bindtap">,
    LynxPressableProps {}

export const ContextualFloatingButton = React.forwardRef<unknown, ContextualFloatingButtonProps>(
  (props, ref) => {
    const [variantProps, otherProps] = contextualFloatingButton.splitVariantProps(props);

    const {
      children,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElement,
      "accessibility-label": accessibilityLabel,
      "accessibility-role-description": accessibilityRoleDescription = "button",
      "accessibility-traits": accessibilityTraits,
      ...nativeProps
    } = otherProps;

    const layout = variantProps.layout ?? "withText";

    const api = useActionButton({
      disabled: variantProps.disabled,
      loading: variantProps.loading,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElement,
      "accessibility-traits": accessibilityTraits,
    });

    // usePressFeedback owns the press; the headless touch handlers would track an undelayed one.
    const { bindtouchstart, bindtouchend, bindtouchcancel, ...rootProps } = api.rootProps;

    if (
      process.env.NODE_ENV !== "production" &&
      layout === "iconOnly" &&
      rootProps["accessibility-element"] &&
      !accessibilityLabel
    ) {
      console.warn(
        'ContextualFloatingButton: `layout="iconOnly"` requires `accessibility-label` for accessibility.',
      );
    }

    const { pressed, pressTriggerProps, scaleFeedbackTargetProps } = usePressFeedback({
      disabled: !api.interactive,
    });

    return (
      <IconRequired enabled={layout === "iconOnly"}>
        <ContextualFloatingButtonRoot
          {...mergeProps(
            {
              flatten: false,
              "accessibility-label": accessibilityLabel,
              "accessibility-role-description": accessibilityRoleDescription,
              ...seedTagProps(seedTag(contextualFloatingButtonSeedTagSpec, variantProps)),
            },
            ref ? { ref } : {},
            scaleFeedbackTargetProps,
            pressTriggerProps,
            rootProps,
            nativeProps,
          )}
          {...variantProps}
          pressed={pressed}
        >
          {api.loading ? <ContextualFloatingButtonLoadingIndicator /> : null}
          <ContextualFloatingButtonContent isIconOnly={layout === "iconOnly"}>
            {children}
          </ContextualFloatingButtonContent>
        </ContextualFloatingButtonRoot>
      </IconRequired>
    );
  },
);

ContextualFloatingButton.displayName = "ContextualFloatingButton";
