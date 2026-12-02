import {
  mannerTempBadge,
  mannerTempBadgeSeedTagSpec,
  type MannerTempBadgeVariantProps,
} from "@seed-design/lynx-css/recipes/manner-temp-badge";
import clsx from "clsx";
import * as React from "@lynx-js/react";

import type { LynxHostProps, LynxViewRef } from "../../types";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";

/**
 * @platform Lynx
 *
 * React와 같은 `level` variant를 제공하지만, HTML `<span>` 대신 native
 * `<view>` / `<text>`를 렌더링합니다.
 */
export interface MannerTempBadgeProps extends MannerTempBadgeVariantProps, LynxHostProps<"view"> {}

export const MannerTempBadge = React.forwardRef<unknown, MannerTempBadgeProps>((props, ref) => {
  const [variantProps, otherProps] = mannerTempBadge.splitVariantProps(props);
  const classes = mannerTempBadge(variantProps);
  const { children, className, ...nativeProps } = otherProps;

  return (
    <view
      {...mergeProps(
        ref ? { ref: ref as LynxViewRef } : {},
        seedTagProps(seedTag(mannerTempBadgeSeedTagSpec, variantProps)),
        nativeProps,
      )}
      className={clsx(classes.root, className)}
    >
      <text className={classes.label}>{children}</text>
    </view>
  );
});

MannerTempBadge.displayName = "MannerTempBadge";
