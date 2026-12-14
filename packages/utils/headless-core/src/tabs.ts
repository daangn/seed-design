import { createChoice } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface TabsPrimitiveOptions {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

/** @internal */
export interface TabsPrimitiveState {
  value: string | undefined;
}

/** @internal */
export interface TabsItemSlotState {
  selected: boolean;
}

/** @internal */
export interface TabsTrigger {
  value: string;
  disabled?: boolean;
}

const itemSlot = (
  state: TabsPrimitiveState,
  _options: TabsPrimitiveOptions,
  value: string,
): TabsItemSlotState => ({ selected: state.value === value });

/** @internal */
export const tabsPrimitive = /*#__PURE__*/ (() =>
  primitive<TabsPrimitiveOptions>("tabs")
    // No api deselects, so `onValueChange` only receives strings. Trigger `disabled` is not a root
    // option: platform adapters block presses on a disabled trigger, and keyboard and swipe pick
    // their targets through `tabsEnabledValues` and `tabsContentValues`.
    .use(createChoice("value"))
    .define({
      api: ({ value }) => ({
        /** Selects `next`, even a disabled trigger's value. Returns `false` if already selected. */
        setValue: value.select,
      }),
      slots: { trigger: itemSlot, content: itemSlot },
    }))();

/**
 * Values of the triggers a user can select, in trigger order.
 * @internal
 */
export function tabsEnabledValues(triggers: readonly TabsTrigger[]): string[] {
  return triggers.filter((trigger) => !trigger.disabled).map((trigger) => trigger.value);
}

/**
 * The enabled value `step` places after `current`, wrapping around the ends. `undefined` when
 * `current` is not an enabled value.
 * @internal
 */
export function stepTabsValue(
  enabledValues: readonly string[],
  current: string | undefined,
  step: 1 | -1,
): string | undefined {
  const index = current === undefined ? -1 : enabledValues.indexOf(current);
  if (index < 0) return undefined;
  const { length } = enabledValues;
  return enabledValues[(index + step + length) % length];
}

/**
 * Values of the contents a swipe can land on, in content order: contents whose trigger is
 * disabled are left out, and a content index is an index into this list.
 * @internal
 */
export function tabsContentValues(
  contentValues: readonly string[],
  triggers: readonly TabsTrigger[],
): string[] {
  const disabled = new Set(
    triggers.filter((trigger) => trigger.disabled).map((trigger) => trigger.value),
  );

  return contentValues.filter((value) => !disabled.has(value));
}
