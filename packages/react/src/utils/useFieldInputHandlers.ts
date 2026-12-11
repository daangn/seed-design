import { mergeProps } from "@seed-design/dom-utils";
import { useFieldContext } from "@seed-design/react-field";

/**
 * Chains the enclosing `Field`'s focus-tracking handlers (`onFocus`, `onBlur`, `onChange`) after
 * the handlers in `props`, so the control reports focus and focus-visible to the `Field`. Pass the
 * props of an element that contains every focusable part of the control; React focus and change
 * events bubble, so one element covers them all. Outside a `Field`, returns `props` unchanged.
 * @internal
 */
export function useFieldInputHandlers<T extends object>(props: T): T {
  const fieldContext = useFieldContext({ strict: false });

  if (!fieldContext) return props;

  const { onFocus, onBlur, onChange } = fieldContext.inputHandlers;

  return mergeProps<object>({ onFocus, onBlur, onChange }, props) as T;
}
