import * as React from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";
import { useScaleFeedback, type UseScaleFeedbackOptions } from "./useScaleFeedback.js";

export interface ScaleFeedbackProps extends UseScaleFeedbackOptions {
  /** Self Scale Feedback을 받는 네이티브 요소 안에 렌더링할 콘텐츠다. */
  children: React.ReactNode;
}

/**
 * 네이티브 Lynx view로 Self Scale Feedback을 적용한다.
 */
export const ScaleFeedback = React.forwardRef<unknown, ScaleFeedbackProps>(
  ({ children, ...options }, ref) => {
    const { scaleFeedbackTriggerProps, scaleFeedbackTargetProps } = useScaleFeedback(options);

    return (
      <view
        {...(ref ? { ref: ref as React.Ref<NodesRef> } : {})}
        {...scaleFeedbackTriggerProps}
        {...scaleFeedbackTargetProps}
      >
        {children}
      </view>
    );
  },
);

ScaleFeedback.displayName = "ScaleFeedback";
