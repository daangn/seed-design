import {
  skeleton,
  skeletonSeedTagSpec,
  type SkeletonVariantProps,
} from "@seed-design/lynx-css/recipes/skeleton";
import { vars, type LineHeight } from "@seed-design/lynx-css/vars";
import clsx from "clsx";
import * as React from "@lynx-js/react";

import type { LynxHostProps, LynxViewRef } from "../../types";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { useStyleProps, type StyleProps } from "../../utils/styled";

/**
 * @platform Lynx
 *
 * 웹 Skeleton의 정적 placeholder를 native `<view>` root와 shimmer child로
 * 렌더링합니다. 장식 요소이므로 기본적으로 접근성 트리에서 숨겨지며 children은
 * 지원하지 않습니다. Native host props로 접근성 기본값과 이벤트를 지정할 수 있습니다.
 */
export interface SkeletonProps
  extends
    SkeletonVariantProps,
    Omit<LynxHostProps<"view">, "children" | "width" | "height">,
    Pick<StyleProps, "width"> {
  /**
   * `lineHeight.t4`처럼 line-height 토큰을 지정하면 같은 텍스트 줄 높이로 렌더링합니다.
   */
  height?: StyleProps["height"] | `lineHeight.${LineHeight}`;
}

function handleHeight(height: string | undefined) {
  if (!height?.startsWith("lineHeight.")) return height;

  const value = vars.$lineHeight[height.slice("lineHeight.".length) as LineHeight];

  return typeof value === "string" ? value : height;
}

export const Skeleton = React.forwardRef<unknown, SkeletonProps>((props, ref) => {
  const [variantProps, { height, ...otherProps }] = skeleton.splitVariantProps(props);
  const { style, restProps } = useStyleProps({ ...otherProps, height: handleHeight(height) });
  const {
    children: _children,
    className,
    ...nativeProps
  } = restProps as typeof restProps & {
    children?: unknown;
  };
  const classes = skeleton(variantProps);

  return (
    <view
      {...mergeProps(
        {
          "accessibility-elements-hidden": true,
          ...seedTagProps(seedTag(skeletonSeedTagSpec, variantProps)),
        },
        ref ? { ref: ref as LynxViewRef } : {},
        nativeProps,
      )}
      className={clsx(classes.root, className)}
      style={style}
    >
      <view className={classes.shimmer} accessibility-elements-hidden={true} />
    </view>
  );
});

Skeleton.displayName = "Skeleton";
