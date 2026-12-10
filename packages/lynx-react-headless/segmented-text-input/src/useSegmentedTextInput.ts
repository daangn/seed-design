import { useCallback, useMemo, useReducer, useRef, useState, type RefObject } from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";
import { planDistribution } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/lynx-react-field";
import {
  useControllableState,
  useValueStore,
  type ValueStore,
} from "@seed-design/lynx-react-use-controllable-state";

export interface UseSegmentedTextInputProps {
  /**
   * Values in input segment order. Excludes static segments.
   */
  value?: string[];
  /**
   * @default []
   */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /**
   * Inherits from `FieldRoot` when omitted.
   * @default false
   */
  required?: boolean;
  /**
   * `FieldRoot`가 `disabled`이면 `false`를 줘도 `disabled`입니다.
   * @default false
   */
  disabled?: boolean;
  /**
   * `FieldRoot`가 `readOnly`이면 `false`를 줘도 `readOnly`입니다.
   * @default false
   */
  readOnly?: boolean;
  /**
   * Inherits from `FieldRoot` when omitted.
   * @default false
   */
  invalid?: boolean;
}

/** Per-segment registration metadata updated on render for paste distribution and focus movement. */
export interface SegmentedTextInputSegmentEntry {
  length: number;
  masked: boolean;
  readOnly: boolean;
  disabled?: boolean;
  focus: () => void;
}

export interface UseSegmentedTextInputReturn {
  /** Ref to the root native `<view>`, used by segments for keyboard-avoiding bounds. */
  rootRef: RefObject<NodesRef | null>;
  values: string[];
  /**
   * Store backing `values`. Consumers that only need a single segment value subscribe via
   * `useSyncExternalStore` so only the changed segment rerenders.
   */
  valuesStore: ValueStore<string[]>;
  /** Whether any input segment is focused. Also reported to `FieldRoot` when present. */
  focused: boolean;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  /** Assigns a value index to an input segment in first-render order. */
  claimSegment: (key: object) => number;
  releaseSegment: (key: object) => void;
  getSegmentIndex: (key: object) => number;
  updateSegment: (key: object, entry: SegmentedTextInputSegmentEntry) => void;
  /** Updates multiple segment values at once, keyed by input segment index. */
  setSegmentValues: (updates: Record<number, string>) => void;
  /** Distributes `text` starting at `startIndex` and moves focus past filled segments. */
  distribute: (startIndex: number, text: string) => void;
  focusSegment: (index: number) => void;
  setSegmentFocused: (key: object, focused: boolean) => void;
}

/**
 * @platform Lynx
 *
 * Manages SegmentedTextInput root values, state, and segment registry.
 * Values are ordered as `string[]` matching the segments' first-render order.
 */
export function useSegmentedTextInput(
  props: UseSegmentedTextInputProps,
): UseSegmentedTextInputReturn {
  const fieldContext = useFieldContext({ strict: false });
  const required = props.required ?? fieldContext?.required ?? false;
  const disabled = (props.disabled ?? false) || (fieldContext?.disabled ?? false);
  const readOnly = (props.readOnly ?? false) || (fieldContext?.readOnly ?? false);
  const invalid = props.invalid ?? fieldContext?.invalid ?? false;

  const [values, setValues] = useControllableState<string[]>({
    value: props.value,
    defaultValue: props.defaultValue ?? [],
    onChange: props.onValueChange,
  });

  const valuesStore = useValueStore(values);
  const valuesRef = useRef(values);
  valuesRef.current = values;

  const rootRef = useRef<NodesRef | null>(null);

  // Keep focused state from flickering when blur and focus fire separately between segments.
  const focusedKeysRef = useRef(new Set<object>());
  const [focused, setFocused] = useState(false);
  const fieldSetFocusedRef = useRef(fieldContext?.setFocused);
  fieldSetFocusedRef.current = fieldContext?.setFocused;

  const orderRef = useRef<object[]>([]);
  const entriesRef = useRef(new Map<object, SegmentedTextInputSegmentEntry>());
  const [, invalidateOrder] = useReducer((version: number) => version + 1, 0);

  const claimSegment = useCallback((key: object) => {
    const order = orderRef.current;
    if (!order.includes(key)) order.push(key);
    return order.indexOf(key);
  }, []);

  const releaseSegment = useCallback((key: object) => {
    orderRef.current = orderRef.current.filter((segmentKey) => segmentKey !== key);
    entriesRef.current.delete(key);

    // Unmounting a focused segment may not fire blur.
    if (focusedKeysRef.current.delete(key) && focusedKeysRef.current.size === 0) {
      setFocused(false);
      fieldSetFocusedRef.current?.(false);
    }

    invalidateOrder();
  }, []);

  const getSegmentIndex = useCallback((key: object) => orderRef.current.indexOf(key), []);

  const updateSegment = useCallback((key: object, entry: SegmentedTextInputSegmentEntry) => {
    entriesRef.current.set(key, entry);
  }, []);

  const setSegmentValues = useCallback(
    (updates: Record<number, string>) => {
      "background only";

      const current = valuesRef.current;
      const count = Math.max(orderRef.current.length, current.length);
      const next = Array.from({ length: count }, (_, i) => updates[i] ?? current[i] ?? "");
      if (next.every((segmentValue, i) => segmentValue === (current[i] ?? ""))) return;

      valuesRef.current = next;
      setValues(next);
    },
    [setValues],
  );

  const focusSegment = useCallback((index: number) => {
    "background only";

    const key = orderRef.current[index];
    if (key) entriesRef.current.get(key)?.focus();
  }, []);

  const distribute = useCallback(
    (startIndex: number, text: string) => {
      "background only";

      const order = orderRef.current;
      const lengths: number[] = [];
      const flags: { masked: boolean; readOnly: boolean; disabled?: boolean }[] = [];

      for (let i = 0; i < order.length; i++) {
        const entry = entriesRef.current.get(order[i] as object);
        if (!entry) break;
        lengths.push(entry.length);
        flags.push({ masked: entry.masked, readOnly: entry.readOnly, disabled: entry.disabled });
      }

      const plan = planDistribution({
        lengths,
        flags,
        startIndex,
        text,
      });

      setSegmentValues(plan.updates);
      if (plan.focusIndex !== startIndex) focusSegment(plan.focusIndex);
    },
    [focusSegment, setSegmentValues],
  );

  const setSegmentFocused = useCallback((key: object, segmentFocused: boolean) => {
    "background only";

    if (segmentFocused) {
      focusedKeysRef.current.add(key);
      setFocused(true);
      fieldSetFocusedRef.current?.(true);
      return;
    }

    focusedKeysRef.current.delete(key);

    setTimeout(() => {
      "background only";
      if (focusedKeysRef.current.size > 0) return;
      setFocused(false);
      fieldSetFocusedRef.current?.(false);
    }, 0);
  }, []);

  return useMemo<UseSegmentedTextInputReturn>(
    () => ({
      rootRef,
      values,
      valuesStore,
      focused,
      required,
      disabled,
      readOnly,
      invalid,
      claimSegment,
      releaseSegment,
      getSegmentIndex,
      updateSegment,
      setSegmentValues,
      distribute,
      focusSegment,
      setSegmentFocused,
    }),
    [
      values,
      valuesStore,
      focused,
      required,
      disabled,
      readOnly,
      invalid,
      claimSegment,
      releaseSegment,
      getSegmentIndex,
      updateSegment,
      setSegmentValues,
      distribute,
      focusSegment,
      setSegmentFocused,
    ],
  );
}
