import { createSelection, createToggle, dismissGuard, type DismissReason } from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export type SelectOpenChangeReason = "trigger" | "interactOutside" | "itemSelect" | "dismiss";

/**
 * Maps the public Lynx Select reasons onto core reasons.
 * @internal
 */
export const selectDismissReasons = {
  trigger: "trigger",
  interactOutside: "outside-press",
  itemSelect: "item-select",
  // Lynx reports the native overlay close request, such as Android back, as `dismiss`.
  dismiss: "back",
} as const satisfies Record<SelectOpenChangeReason, DismissReason>;

/** @internal */
export interface SelectOpenChangeDetails {
  reason?: SelectOpenChangeReason;
}

/** @internal */
export interface SelectPrimitiveOptions {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Toggles values and keeps the list open on select. @default false */
  multiple?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: SelectOpenChangeDetails) => void;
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
}

const isLocked = (options: SelectPrimitiveOptions) =>
  (options.disabled ?? false) || (options.readOnly ?? false);

const isMultiple = (options: SelectPrimitiveOptions) => options.multiple ?? false;
const allowDismiss = /*#__PURE__*/ dismissGuard(selectDismissReasons, {});

/** @internal */
export const selectPrimitive = /*#__PURE__*/ (() =>
  primitive<SelectPrimitiveOptions>("select")
    .use(
      createToggle("open", {
        guard: (next, details, options) =>
          next ? !isLocked(options) : allowDismiss(next, details, options),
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
         * with `details` (`{ reason: "itemSelect" }` by default) even when the value stays the same.
         * Does nothing while `disabled` or `readOnly`. Returns whether the value changed.
         */
        select: (item: string, details?: SelectOpenChangeDetails) => {
          const options = context.options();
          if (isLocked(options)) return false;
          const changed = value.toggle(item);
          if (!isMultiple(options)) open.set(false, details ?? { reason: "itemSelect" });
          return changed;
        },
      }),
      slots: {
        trigger: (state, options): SelectTriggerSlotState => ({
          open: state.open,
          disabled: isLocked(options),
        }),
        content: (state): SelectContentSlotState => ({ open: state.open }),
        item: (state, _options, key): SelectItemSlotState => ({
          selected: state.value.includes(key),
        }),
      },
    }))();
