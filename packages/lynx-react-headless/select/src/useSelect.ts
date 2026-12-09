import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from "@lynx-js/react";
import type { BaseEvent, IntrinsicElements, NodesRef } from "@lynx-js/types";
import type {
  Placement,
  Position,
  Rect,
  SafeAreaProbeNodes,
} from "@seed-design/lynx-react-floating";
import {
  useControllableState,
  useValueStore,
  type ValueStore,
} from "@seed-design/lynx-react-use-controllable-state";

function isSameRect(previous: Rect | null, next: Rect | null): boolean {
  return (
    previous === next ||
    (previous !== null &&
      next !== null &&
      previous.left === next.left &&
      previous.top === next.top &&
      previous.right === next.right &&
      previous.bottom === next.bottom &&
      previous.width === next.width &&
      previous.height === next.height)
  );
}

type ViewProps = IntrinsicElements["view"];

const EMPTY_VALUE: string[] = [];

/**
 * The reason the open state changed.
 *
 * - `"trigger"`: The Trigger was tapped.
 * - `"interactOutside"`: The area outside the list (the backdrop) was tapped.
 * - `"itemSelect"`: An item was selected in single selection.
 * - `"dismiss"`: The native overlay with `container` set requested to close, such as on Android
 *   back.
 */
export type SelectOpenChangeReason = "trigger" | "interactOutside" | "itemSelect" | "dismiss";

export interface SelectOpenChangeDetails {
  reason: SelectOpenChangeReason;
  event: BaseEvent;
}

/** The selected value and the display info of the item with that value. */
export interface SelectSelectedItem {
  value: string;
  label: ReactNode;
  textValue: string;
  icon?: ReactNode;
  /**
   * `true` when an item for the value is registered. When `false`, `label` is `null` and
   * `textValue` is an empty string.
   */
  resolved: boolean;
}

/** Display info and native node ref that an item registers with Root. */
export interface SelectItemEntry {
  label: ReactNode;
  textValue: string;
  icon?: ReactNode;
  /** The item's native node. `current` is `null` until the node attaches. */
  nodeRef: RefObject<NodesRef | null>;
}

/**
 * Tap handler that the Trigger registers. While open, the Positioner connects it to the tap area at
 * the Trigger's position.
 */
export type SelectTriggerHandlers = Pick<ViewProps, "bindtap" | "main-thread:bindtap">;

export interface UseSelectProps {
  value?: string[];

  defaultValue?: string[];

  /** Called when the user selects an item and the value changes. Also called when controlled. */
  onValueChange?: (value: string[]) => void;

  /**
   * When `true`, each tap adds or removes the item's value and keeps the list open. @default false
   */
  multiple?: boolean;

  open?: boolean;

  defaultOpen?: boolean;

  /** Called when a user action changes the open state. Also called when controlled. */
  onOpenChange?: (open: boolean, details: SelectOpenChangeDetails) => void;

  /**
   * When `true`, the list cannot open and the value cannot change. An already open list can still
   * close. @default false
   */
  disabled?: boolean;

  /** When `true`, the list cannot open and the value cannot change. @default false */
  readOnly?: boolean;

  /** Passed through as state only. Does not change behavior. @default false */
  invalid?: boolean;

  /** Passed through as state only. Does not change behavior. @default false */
  required?: boolean;

  /** @default "bottom" */
  placement?: Placement;

  /** Gap (px) between the reference element and the list. @default 8 */
  gutter?: number;

  /** Minimum gap (px) to keep from the screen edges. @default 8 */
  overflowPadding?: number;

  /**
   * Builds the value shown in the Trigger. When omitted, joins the `textValue` of registered items
   * with `", "`. Also receives unregistered values (`resolved: false`).
   */
  formatValue?: (items: SelectSelectedItem[]) => ReactNode;
}

export interface UseSelectReturn {
  value: string[];
  /**
   * Store for the selected value. Elements that only need selection state, such as items, subscribe
   * to it with `useSyncExternalStore` so only elements whose selection changed re-render.
   */
  valueStore: ValueStore<string[]>;
  selectedItems: SelectSelectedItem[];
  /** The item, when there is exactly one value and it is registered. */
  selectedItem: SelectSelectedItem | undefined;
  /** Native node ref of `selectedItem`. On open, scrolls so this item is visible. */
  selectedItemNodeRef: RefObject<NodesRef | null> | null;
  /** `undefined` when `showPlaceholder`. */
  displayValue: ReactNode;
  /**
   * `true` when there is no value, or when every value is still unregistered after items register.
   */
  showPlaceholder: boolean;
  multiple: boolean;
  open: boolean;
  /** `true` while the Positioner is shown. Stays `true` until the close transition ends. */
  mounted: boolean;
  /**
   * `true` once positioning has finished for the current open. Until then, `SelectContent` hides
   * the content.
   */
  positioned: boolean;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  required: boolean;
  placement: Placement;
  gutter: number;
  overflowPadding: number;
  /**
   * Coordinates from `boundingClientRect` with `relativeTo: "screen"`. The rects below use the same
   * coordinate system.
   */
  position: Position | null;
  /**
   * Rect of the Positioner layer. Content is placed in layer coordinates by subtracting this rect.
   */
  layerRect: Rect | null;
  triggerRect: Rect | null;
  /** Increments by 1 on every open. Used to discard late measurements. */
  openEpoch: number;
  setOpen: (open: boolean, details: SelectOpenChangeDetails) => void;
  /**
   * Call when the close transition ends to hide the Positioner. If it is not called,
   * `SelectContent` calls it 200ms after closing. With `immediate`, hides immediately regardless of
   * the open state.
   */
  finishClose: (immediate?: boolean) => void;
  setPosition: (position: Position, layerRect: Rect, triggerRect: Rect) => void;
  resetPosition: () => void;
  /**
   * Selects an item. Ignored when `disabled` or `readOnly`. In single selection, closes with
   * `"itemSelect"`.
   */
  selectValue: (value: string, event: BaseEvent) => void;
  registerItem: (value: string, entry: SelectItemEntry) => void;
  unregisterItem: (value: string) => void;
  triggerHandlers: SelectTriggerHandlers;
  setTriggerHandlers: (handlers: SelectTriggerHandlers) => void;
  triggerRef: MutableRefObject<NodesRef | null>;
  layerRef: MutableRefObject<NodesRef | null>;
  /**
   * The `SafeAreaProbe` node that defines the positioning bounds. Used only when there is no
   * `SafeAreaProvider` (or `SeedProvider`).
   *
   * @deprecated Bounds are computed from the Provider's insets, so this will be removed in the next
   * major version.
   */
  safeAreaRef: MutableRefObject<SafeAreaProbeNodes>;
  isOpenRef: MutableRefObject<boolean>;
  openEpochRef: MutableRefObject<number>;
}

function isSameValue(a: string[], b: string[]) {
  return a.length === b.length && a.every((entry, index) => entry === b[index]);
}

/**
 * @platform Lynx
 *
 * Headless hook that manages the Select's value and open state, single and multiple selection, item
 * registration and display value resolution, visibility during the close transition, the per-open
 * measurement epoch, and the position result. It does not read Field state, so the caller decides
 * and passes `disabled`, `readOnly`, `invalid`, and `required`. `SelectContent` performs native
 * measurement and stores the result with `setPosition`.
 */
export function useSelect(props: UseSelectProps = {}): UseSelectReturn {
  const {
    value: valueProp,
    defaultValue = EMPTY_VALUE,
    onValueChange,
    multiple = false,
    open: openProp,
    defaultOpen = false,
    onOpenChange,
    disabled = false,
    readOnly = false,
    invalid = false,
    required = false,
    placement = "bottom",
    gutter = 8,
    overflowPadding = 8,
    formatValue,
  } = props;

  const [value, setValueState] = useControllableState({
    value: valueProp,
    defaultValue,
    onChange: onValueChange,
  });

  const valueStore = useValueStore(value);

  const [open, setOpenState] = useControllableState({
    value: openProp,
    defaultValue: defaultOpen,
  });

  const [registry, setRegistry] = useState<ReadonlyMap<string, SelectItemEntry>>(() => new Map());
  const [mounted, setMounted] = useState(open);
  const [positionedEpoch, setPositionedEpoch] = useState<number | null>(null);
  const [position, setPositionState] = useState<Position | null>(null);
  const [layerRect, setLayerRect] = useState<Rect | null>(null);
  const [triggerRect, setTriggerRect] = useState<Rect | null>(null);
  const [triggerHandlers, setTriggerHandlers] = useState<SelectTriggerHandlers>({});
  const isOpenRef = useRef(open);
  const openEpochRef = useRef(0);
  const triggerRef = useRef<NodesRef | null>(null);
  const layerRef = useRef<NodesRef | null>(null);
  const safeAreaRef = useRef<SafeAreaProbeNodes>({ start: null, end: null });

  if (open && !isOpenRef.current) openEpochRef.current += 1;
  isOpenRef.current = open;
  const openEpoch = openEpochRef.current;
  const positioned = positionedEpoch === openEpoch;

  const selectedItems = useMemo(
    () =>
      value.map((itemValue): SelectSelectedItem => {
        const entry = registry.get(itemValue);

        return entry
          ? {
              value: itemValue,
              label: entry.label,
              textValue: entry.textValue,
              icon: entry.icon,
              resolved: true,
            }
          : { value: itemValue, label: null, textValue: "", resolved: false };
      }),
    [registry, value],
  );

  const selectedEntry = value.length === 1 ? registry.get(value[0] ?? "") : undefined;
  const selectedItem = selectedEntry ? selectedItems[0] : undefined;
  const selectedItemNodeRef = selectedEntry?.nodeRef ?? null;

  const showPlaceholder =
    value.length === 0 || (registry.size > 0 && selectedItems.every((item) => !item.resolved));

  const displayValue = useMemo(() => {
    if (showPlaceholder) return undefined;
    if (formatValue) return formatValue(selectedItems);

    return selectedItems
      .filter((item) => item.resolved)
      .map((item) => item.textValue)
      .join(", ");
  }, [formatValue, selectedItems, showPlaceholder]);

  useEffect(() => {
    "background only";

    if (open) {
      setMounted(true);
      return;
    }

    if (!positioned) setMounted(false);
  }, [open, positioned]);

  const setOpen = useCallback(
    (nextOpen: boolean, details: SelectOpenChangeDetails) => {
      "background only";
      if (nextOpen && (disabled || readOnly)) return;
      if (nextOpen === open) return;
      setOpenState(nextOpen);
      onOpenChange?.(nextOpen, details);
    },
    [disabled, onOpenChange, open, readOnly, setOpenState],
  );

  const finishClose = useCallback((immediate = false) => {
    "background only";
    if (!immediate && isOpenRef.current) return;
    setMounted(false);
    setPositionedEpoch(null);
  }, []);

  const setPosition = useCallback(
    (nextPosition: Position, nextLayerRect: Rect, nextTriggerRect: Rect) => {
      setPositionState((previous) =>
        previous?.left === nextPosition.left &&
        previous.top === nextPosition.top &&
        previous.width === nextPosition.width &&
        previous.height === nextPosition.height &&
        previous.placement === nextPosition.placement
          ? previous
          : nextPosition,
      );

      setLayerRect((previous) => (isSameRect(previous, nextLayerRect) ? previous : nextLayerRect));

      setTriggerRect((previous) =>
        isSameRect(previous, nextTriggerRect) ? previous : nextTriggerRect,
      );

      setPositionedEpoch(openEpochRef.current);
    },
    [],
  );

  const resetPosition = useCallback(() => {
    setPositionState(null);
    setLayerRect(null);
    setTriggerRect(null);
    setPositionedEpoch(null);
  }, []);

  // Keep the item context stable across open and selection changes: selectValue reads the latest
  // setOpen through a ref and the current value through the store.
  const setOpenRef = useRef(setOpen);
  setOpenRef.current = setOpen;

  const selectValue = useCallback(
    (itemValue: string, event: BaseEvent) => {
      "background only";
      if (disabled || readOnly) return;
      const value = valueStore.getSnapshot();

      const next = multiple
        ? value.includes(itemValue)
          ? value.filter((entry) => entry !== itemValue)
          : [...value, itemValue]
        : [itemValue];

      if (!isSameValue(value, next)) setValueState(next);
      if (!multiple) setOpenRef.current(false, { reason: "itemSelect", event });
    },
    [disabled, multiple, readOnly, setValueState, valueStore],
  );

  const registerItem = useCallback((itemValue: string, entry: SelectItemEntry) => {
    setRegistry((current) => {
      const previous = current.get(itemValue);

      if (
        previous &&
        previous.label === entry.label &&
        previous.textValue === entry.textValue &&
        previous.icon === entry.icon &&
        previous.nodeRef === entry.nodeRef
      ) {
        return current;
      }

      return new Map(current).set(itemValue, entry);
    });
  }, []);

  const unregisterItem = useCallback((itemValue: string) => {
    setRegistry((current) => {
      if (!current.has(itemValue)) return current;
      const next = new Map(current);
      next.delete(itemValue);
      return next;
    });
  }, []);

  return useMemo(
    () => ({
      value,
      valueStore,
      selectedItems,
      selectedItem,
      selectedItemNodeRef,
      displayValue,
      showPlaceholder,
      multiple,
      open,
      mounted,
      positioned,
      disabled,
      readOnly,
      invalid,
      required,
      placement,
      gutter,
      overflowPadding,
      position,
      layerRect,
      triggerRect,
      openEpoch,
      setOpen,
      finishClose,
      setPosition,
      resetPosition,
      selectValue,
      registerItem,
      unregisterItem,
      triggerHandlers,
      setTriggerHandlers,
      triggerRef,
      layerRef,
      safeAreaRef,
      isOpenRef,
      openEpochRef,
    }),
    [
      value,
      valueStore,
      selectedItems,
      selectedItem,
      selectedItemNodeRef,
      displayValue,
      showPlaceholder,
      multiple,
      open,
      mounted,
      positioned,
      disabled,
      readOnly,
      invalid,
      required,
      placement,
      gutter,
      overflowPadding,
      position,
      layerRect,
      triggerRect,
      openEpoch,
      setOpen,
      finishClose,
      setPosition,
      resetPosition,
      selectValue,
      registerItem,
      unregisterItem,
      triggerHandlers,
    ],
  );
}
