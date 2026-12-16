import { inheritField, type FieldStateInput } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/react-field";

/**
 * Resolves `disabled`, `readOnly`, `invalid`, and `required` of a control against the enclosing
 * `Field` via `inheritField`. Outside a `Field`, returns `props` unchanged so the control renders
 * exactly as it does without Field support.
 * @internal
 */
export function useInheritedFieldState<T extends FieldStateInput>(props: T): T {
  const fieldContext = useFieldContext({ strict: false });

  if (!fieldContext) return props;

  const inherited = inheritField(
    {
      disabled: fieldContext.inputProps.disabled,
      readOnly: fieldContext.inputProps.readOnly,
      invalid: fieldContext.invalid,
      required: fieldContext.required,
    },
    props,
  );

  const resolved = { ...props };

  for (const key of Object.keys(props) as (keyof FieldStateInput)[]) {
    resolved[key] = inherited[key] as T[keyof FieldStateInput];
  }

  return resolved;
}
