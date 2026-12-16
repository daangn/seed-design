import * as React from "@lynx-js/react";
import type { CSSProperties, IntrinsicElements } from "@lynx-js/types";
import {
  useCurrentSegmentedControlContext,
  useSegmentedControlRoot,
} from "./segmentedControlParts.js";
import type { UseSegmentedControlProps, UseSegmentedControlReturn } from "./useSegmentedControl.js";
import { SegmentedControlProvider } from "./useSegmentedControlContext.js";
import {
  useSegmentedControlItem,
  type UseSegmentedControlItemProps,
} from "./useSegmentedControlItem.js";
import { SegmentedControlItemProvider } from "./useSegmentedControlItemContext.js";

type ViewProps = IntrinsicElements["view"];

export interface SegmentedControlRootProps
  extends UseSegmentedControlProps, Omit<ViewProps, keyof UseSegmentedControlProps | "style"> {
  /** geometry 변수와 병합하므로 객체만 받습니다. */
  style?: CSSProperties;
}

/**
 * 스타일 없이 SegmentedControl의 선택 값·Item 등록·접근성과 `--segment-count`·`--segment-index`
 * style을 연결하는 native `<view>`입니다. 사용자 `style`은 geometry 변수 뒤에 병합됩니다.
 */
export const SegmentedControlRoot = React.forwardRef<unknown, SegmentedControlRootProps>(
  (props, ref) => {
    const {
      children,
      style,
      value,
      defaultValue,
      onValueChange,
      disabled,
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      ...nativeProps
    } = props;

    const api = useSegmentedControlRoot(
      {
        value,
        defaultValue,
        onValueChange,
        disabled,
        "accessibility-element": accessibilityElement,
        "accessibility-role-description": accessibilityRoleDescription,
      },
      false,
    );

    return (
      <SegmentedControlProvider value={api}>
        <SegmentedControlRootView api={api} nativeProps={nativeProps} viewRef={ref} style={style}>
          {children}
        </SegmentedControlRootView>
      </SegmentedControlProvider>
    );
  },
);

SegmentedControlRoot.displayName = "SegmentedControlRoot";

interface SegmentedControlRootViewProps {
  api: UseSegmentedControlReturn;
  nativeProps: ViewProps;
  viewRef: unknown;
  style: CSSProperties | undefined;
  children: React.ReactNode;
}

/**
 * Only this view subscribes to the selected value, so a selection change re-renders it for the
 * geometry style without re-rendering the root, the Provider, or the items.
 */
function SegmentedControlRootView({
  api,
  nativeProps,
  viewRef,
  style,
  children,
}: SegmentedControlRootViewProps) {
  const { rootProps } = useCurrentSegmentedControlContext(api);

  return (
    <view
      {...rootProps}
      {...nativeProps}
      {...(viewRef ? { ref: viewRef as ViewProps["ref"] } : {})}
      style={{ ...rootProps.style, ...style }}
    >
      {children}
    </view>
  );
}

export interface SegmentedControlItemProps
  extends UseSegmentedControlItemProps, Omit<ViewProps, keyof UseSegmentedControlItemProps> {}

/**
 * 스타일 없이 Item 등록·선택·press·접근성을 연결하는 native `<view>`입니다.
 * 하위 요소는 `useSegmentedControlItemContext`로 `checked`·`disabled`·`pressed`를 읽습니다.
 */
export const SegmentedControlItem = React.forwardRef<unknown, SegmentedControlItemProps>(
  (props, ref) => {
    const {
      children,
      value,
      disabled,
      bindtap,
      bindtouchstart,
      bindtouchend,
      bindtouchcancel,
      "main-thread:bindtap": mainThreadBindtap,
      "main-thread:bindtouchstart": mainThreadBindtouchstart,
      "main-thread:bindtouchmove": mainThreadBindtouchmove,
      "main-thread:bindtouchend": mainThreadBindtouchend,
      "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
      mainThreadOnPressedChange,
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      "accessibility-traits": accessibilityTraits,
      ...nativeProps
    } = props;

    const api = useSegmentedControlItem({
      value,
      disabled,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "main-thread:bindtouchstart": mainThreadBindtouchstart,
      "main-thread:bindtouchmove": mainThreadBindtouchmove,
      "main-thread:bindtouchend": mainThreadBindtouchend,
      "main-thread:bindtouchcancel": mainThreadBindtouchcancel,
      mainThreadOnPressedChange,
      "accessibility-element": accessibilityElement,
      "accessibility-role-description": accessibilityRoleDescription,
      "accessibility-traits": accessibilityTraits,
    });

    const {
      bindtouchstart: pressStart,
      bindtouchend: pressEnd,
      bindtouchcancel: pressCancel,
      ...itemProps
    } = api.itemProps;

    return (
      <SegmentedControlItemProvider value={api}>
        <view
          flatten={false}
          {...itemProps}
          {...nativeProps}
          {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
          bindtouchstart={(event) => {
            bindtouchstart?.(event);
            pressStart(event);
          }}
          bindtouchend={(event) => {
            bindtouchend?.(event);
            pressEnd(event);
          }}
          bindtouchcancel={(event) => {
            bindtouchcancel?.(event);
            pressCancel(event);
          }}
        >
          {children}
        </view>
      </SegmentedControlItemProvider>
    );
  },
);

SegmentedControlItem.displayName = "SegmentedControlItem";
