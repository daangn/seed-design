import {
  createSelection,
  createToggle,
  type DismissDetails,
  type DismissReason,
} from "./behaviors";
import { primitive } from "./compose";

/**
 * `keyboard-close`: Enter or Space closed the list while no item was highlighted, without
 * selecting.
 * @internal
 */
export type SelectDismissReason = DismissReason | "keyboard-close";

/** @internal */
export interface SelectPrimitiveOptions {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Toggles values and keeps the list open on select. @default false */
  multiple?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: DismissDetails<SelectDismissReason>) => void;
  /** Blocks opening and selecting; an open list can still close. @default false */
  disabled?: boolean;
  /** Same as `disabled` for opening and selecting. @default false */
  readOnly?: boolean;
}

/** @internal */
export interface SelectPrimitiveState {
  value: string[];
  open: boolean;
}

/** @internal */
export interface SelectTriggerSlotState {
  open: boolean;
  disabled: boolean;
}

/** @internal */
export interface SelectContentSlotState {
  open: boolean;
}

/** @internal */
export interface SelectItemSlotState {
  selected: boolean;
  /** `true` while the root is `disabled` or `readOnly`. */
  disabled: boolean;
}

const isLocked = (options: SelectPrimitiveOptions) =>
  (options.disabled ?? false) || (options.readOnly ?? false);

const isMultiple = (options: SelectPrimitiveOptions) => options.multiple ?? false;

/** @internal */
export const selectPrimitive = /*#__PURE__*/ (() =>
  primitive<SelectPrimitiveOptions>("select")
    .use(
      createToggle("open", {
        guard: (next, _details, options) => !next || !isLocked(options),
        toggleDetails: { reason: "trigger" },
      }),
    )
    .use(
      createSelection("value", {
        multiple: isMultiple,
        // A single select keeps its value when the selected item is pressed again.
        deselectable: isMultiple,
        locked: isLocked,
      }),
    )
    .define({
      api: ({ open, value }, context) => ({
        /** Rejects opening while `disabled` or `readOnly`. */
        setOpen: open.set,
        /** Reports `{ reason: "trigger" }` unless `details` is given. */
        toggle: open.toggle,
        /**
         * Adds or removes `item` in a multiple select, or selects it in a single select and closes
         * with `details` (`{ reason: "item-select" }` by default) even when the value stays the same.
         * Does nothing while `disabled` or `readOnly`. Returns whether the value changed.
         */
        select: (item: string, details?: DismissDetails<SelectDismissReason>) => {
          const options = context.options();
          if (isLocked(options)) return false;
          const changed = value.toggle(item);
          if (!isMultiple(options)) open.set(false, details ?? { reason: "item-select" });
          return changed;
        },
      }),
      slots: {
        trigger: (state, options): SelectTriggerSlotState => ({
          open: state.open,
          disabled: isLocked(options),
        }),
        content: (state): SelectContentSlotState => ({ open: state.open }),
        item: (state, options, key): SelectItemSlotState => ({
          selected: state.value.includes(key),
          disabled: isLocked(options),
        }),
      },
    }))();
