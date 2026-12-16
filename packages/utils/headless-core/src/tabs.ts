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
    // option: platform adapters block presses on a disabled trigger, and a swipe picks its target
    // through `tabsContentValues`.
    .use(createChoice("value"))
    .define({
      api: ({ value }) => ({
        /** Selects `next`, even a disabled trigger's value. Returns `false` if already selected. */
        setValue: value.select,
      }),
      slots: { trigger: itemSlot, content: itemSlot },
    }))();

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
