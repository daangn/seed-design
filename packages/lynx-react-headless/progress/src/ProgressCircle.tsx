import * as React from "@lynx-js/react";
import type { IntrinsicElements } from "@lynx-js/types";
import { useProgress, type UseProgressProps } from "./useProgress.js";
import { ProgressCircleProvider, useProgressCircleContext } from "./useProgressCircleContext.js";

type ViewProps = IntrinsicElements["view"];

export interface ProgressCircleRootProps
  extends UseProgressProps, Omit<ViewProps, keyof UseProgressProps> {}

/**
 * Unstyled native `<view>` wiring progressbar accessibility.
 * Descendants read `indeterminate` and `percent` via `useProgressCircleContext` to draw the progress.
 */
export const ProgressCircleRoot = React.forwardRef<unknown, ProgressCircleRootProps>(
  (props, ref) => {
    const { children, value, minValue, maxValue, ...nativeProps } = props;
    const api = useProgress({ value, minValue, maxValue });

    return (
      <ProgressCircleProvider value={api}>
        <view
          {...(ref ? { ref: ref as ViewProps["ref"] } : {})}
          {...api.rootProps}
          {...nativeProps}
        >
          {children}
        </view>
      </ProgressCircleProvider>
    );
  },
);

ProgressCircleRoot.displayName = "ProgressCircleRoot";

export interface ProgressCircleTrackProps extends ViewProps {}

/** Unstyled native `<view>` drawing the full circle regardless of progress. */
export const ProgressCircleTrack = React.forwardRef<unknown, ProgressCircleTrackProps>(
  (props, ref) => {
    const { children, ...nativeProps } = props;
    useProgressCircleContext();

    return (
      <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
        {children}
      </view>
    );
  },
);

ProgressCircleTrack.displayName = "ProgressCircleTrack";

export interface ProgressCircleRangeProps extends ViewProps {}

/** Unstyled native `<view>` drawing the completed portion. */
export const ProgressCircleRange = React.forwardRef<unknown, ProgressCircleRangeProps>(
  (props, ref) => {
    const { children, ...nativeProps } = props;
    useProgressCircleContext();

    return (
      <view {...(ref ? { ref: ref as ViewProps["ref"] } : {})} {...nativeProps}>
        {children}
      </view>
    );
  },
);

ProgressCircleRange.displayName = "ProgressCircleRange";
