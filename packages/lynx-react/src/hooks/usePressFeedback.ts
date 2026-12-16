import { useState } from "@lynx-js/react";
import {
  useScaleFeedbackTarget,
  type ScaleFeedbackTargetProps,
} from "@seed-design/lynx-react-scale-feedback";
import {
  useMainThreadPress,
  type MainThreadPressProps,
} from "@seed-design/lynx-react-use-press-tap";

/** @internal */
export interface UsePressFeedbackOptions {
  /** Ignores touches and releases an active press. */
  disabled?: boolean;
  /** Turns Scale Feedback off while keeping the pressed state. @default true */
  scaleFeedback?: boolean;
}

/** @internal */
export interface UsePressFeedbackReturn {
  /** Follows the Main Thread press decision; pass it to the recipe's `pressed` variant. */
  pressed: boolean;
  /** Spread onto the element that receives touch events. */
  pressTriggerProps: MainThreadPressProps;
  /** Spread onto the element that is scaled. */
  scaleFeedbackTargetProps: ScaleFeedbackTargetProps;
}

/**
 * Press state and Scale Feedback from one Main Thread decision, for components whose headless hook
 * does not decide the press on the Main Thread yet. Do not also bind the headless hook's
 * `bindtouchstart`·`bindtouchend`·`bindtouchcancel`; they would track a second, undelayed press.
 * @internal
 */
export function usePressFeedback(options: UsePressFeedbackOptions = {}): UsePressFeedbackReturn {
  const { disabled = false, scaleFeedback = true } = options;
  const [pressed, setPressed] = useState(false);

  const { scaleFeedbackTargetProps, mainThreadOnPressedChange } = useScaleFeedbackTarget({
    disabled: disabled || !scaleFeedback,
  });

  const pressTriggerProps = useMainThreadPress({
    disabled,
    onPressedChange: setPressed,
    mainThreadOnPressedChange,
  });

  return { pressed: pressed && !disabled, pressTriggerProps, scaleFeedbackTargetProps };
}
