import {
  createSelection,
  createToggle,
  type DismissDetails,
  type DismissReason,
} from "./behaviors";
import { primitive } from "./compose";

/** @internal */
export interface SelectPrimitiveOptions<Reason extends string = DismissReason> {
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Toggles values and keeps the list open on select. @default false */
  multiple?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, details?: DismissDetails<Reason>) => void;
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

const isLocked = (options: Pick<SelectPrimitiveOptions, "disabled" | "readOnly">) =>
  (options.disabled ?? false) || (options.readOnly ?? false);

const isMultiple = (options: Pick<SelectPrimitiveOptions, "multiple">) => options.multiple ?? false;

/**
 * Builds a select primitive. A platform with a close reason only it reports passes it as
 * `ExtraReason` instead of joining `DismissReason`.
 * @internal
 */
export function createSelectPrimitive<ExtraReason extends string = never>() {
  type Reason = DismissReason | ExtraReason;

  return primitive<SelectPrimitiveOptions<Reason>>("select")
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
        select: (item: string, details?: DismissDetails<Reason>) => {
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
    });
}

/** @internal */
export const selectPrimitive = /*#__PURE__*/ createSelectPrimitive();
