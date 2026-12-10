import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ForwardedRef,
} from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";
import { shouldClampMaskedCaret } from "@seed-design/headless-core";
import {
  useTextFieldInput,
  type TextFieldInputEvent,
  type TextFieldSelectionEvent,
  type UseTextFieldInputProps,
  type UseTextFieldInputReturn,
  type UseTextFieldReturn,
} from "@seed-design/lynx-react-text-field";
import type { ValueStore } from "@seed-design/lynx-react-use-controllable-state";
import { digitsOnly, normalizeBirthDate } from "./normalize.js";
import { useSegmentedTextInputSegmentDependencies } from "./useSegmentedTextInputContext.js";

const noop = () => {};
const identity = (value: string) => value;

// Matches the 32-bit unlimited `maxlength` sentinel used by `useTextFieldInput`.
const NATIVE_TEXT_MAX_LENGTH_UNLIMITED = 2_147_483_647;

/** Subscribes only to the value at `index` so this segment does not rerender when other segments change. */
function useSegmentValue(valuesStore: ValueStore<string[]>, index: number): string {
  return useSyncExternalStore(valuesStore.subscribe, () => valuesStore.getSnapshot()[index] ?? "");
}

export interface UseSegmentedTextInputSegmentProps {
  /** Character length. */
  length: number;
}

export interface UseSegmentedTextInputSegmentReturn {
  /** Registry key identifying this segment in Root, passed to `useSegmentedTextInputSegmentInput`. */
  segmentKey: object;
  /** TextField state for this segment's native input, provided via `TextFieldProvider`. */
  textField: UseTextFieldReturn;
}

/**
 * @platform Lynx
 *
 * Registers an input segment with Root and builds its controlled TextField state.
 */
export function useSegmentedTextInputSegment({
  length,
}: UseSegmentedTextInputSegmentProps): UseSegmentedTextInputSegmentReturn {
  const ctx = useSegmentedTextInputSegmentDependencies();
  const [segmentKey] = useState(() => ({}));
  const index = ctx.claimSegment(segmentKey);
  const value = useSegmentValue(ctx.valuesStore, index);

  const { releaseSegment, setSegmentFocused } = ctx;
  useEffect(() => () => releaseSegment(segmentKey), [releaseSegment, segmentKey]);

  const setFocused = useCallback(
    (segmentFocused: boolean) => setSegmentFocused(segmentKey, segmentFocused),
    [setSegmentFocused, segmentKey],
  );

  // Rejected edits are reverted by controlled sync. Native `maxlength` is only enforced when full
  // so pasted values are not truncated before reaching bindinput.
  const nativeInsertionMaxLength =
    value.length >= length ? value.length : NATIVE_TEXT_MAX_LENGTH_UNLIMITED;

  const textField = useMemo<UseTextFieldReturn>(
    () => ({
      rootRef: ctx.rootRef,
      value,
      controlled: true,
      nativeInsertionMaxLength,
      required: ctx.required,
      disabled: ctx.disabled,
      readOnly: ctx.readOnly,
      invalid: ctx.invalid,
      focused: ctx.focused,
      setValue: noop,
      setFocused,
    }),
    [
      ctx.rootRef,
      value,
      nativeInsertionMaxLength,
      ctx.required,
      ctx.disabled,
      ctx.readOnly,
      ctx.invalid,
      ctx.focused,
      setFocused,
    ],
  );

  return { segmentKey, textField };
}

export interface UseSegmentedTextInputSegmentInputProps extends Omit<
  UseTextFieldInputProps,
  "readonly" | "maxlength"
> {
  /** Key returned by `useSegmentedTextInputSegment`. */
  segmentKey: object;
  /**
   * Character length. Enforced via native `maxlength` only when full; otherwise enforced in JS so pasted values are not truncated.
   */
  length: number;
  /**
   * Masks the value and pins selection to the end. Visual masking of native characters is handled by the consumer.
   * @default false
   */
  masked?: boolean;
  /**
   * Inherits Root `readOnly` when omitted. When `true`, renders `<text>` instead of native `<input>` and stops paste distribution.
   */
  readOnly?: boolean;
  /**
   * Keyboard type for the native input.
   * @default "number"
   */
  type?: "number" | "digit" | "tel" | "text" | "email";
  /**
   * When `"bday"`, normalizes pasted dates to `length` (6 -> `yyMMdd`, 8 -> `yyyyMMdd`). Not forwarded to native input.
   */
  autoComplete?: string;
  /**
   * Normalizes input values. Defaults to stripping non-digits unless `type` is `"text"` or `"email"`.
   */
  normalize?: (value: string) => string;
}

type ManagedSegmentInputKey =
  | "segmentKey"
  | "length"
  | "masked"
  | "readOnly"
  | "autoComplete"
  | "normalize";

export interface UseSegmentedTextInputSegmentInputReturn<
  P extends UseSegmentedTextInputSegmentInputProps,
> extends UseTextFieldInputReturn<Omit<P, ManagedSegmentInputKey>> {
  /** Whether this segment's native input is focused. */
  focused: boolean;
}

interface InputSnapshot {
  start: number;
  end: number;
}

interface InputState extends InputSnapshot {
  value: string;
}

/**
 * @platform Lynx
 *
 * Connects a segment's native `<input>` inside a `TextFieldProvider`.
 * Without a native paste event, multi-character non-composed insertions are treated as paste/autofill.
 */
export function useSegmentedTextInputSegmentInput<P extends UseSegmentedTextInputSegmentInputProps>(
  props: P,
  forwardedRef?: ForwardedRef<NodesRef>,
): UseSegmentedTextInputSegmentInputReturn<P> {
  const {
    segmentKey,
    length,
    masked = false,
    readOnly,
    type = "number",
    autoComplete,
    normalize: normalizeProp,
    bindinput,
    bindselection,
    bindfocus,
    bindblur,
    ...otherProps
  } = props;

  const ctx = useSegmentedTextInputSegmentDependencies();
  const index = ctx.getSegmentIndex(segmentKey);
  const value = useSegmentValue(ctx.valuesStore, index);
  const normalize = normalizeProp ?? (type === "text" || type === "email" ? identity : digitsOnly);
  const isBirthDate = autoComplete?.split(/\s+/).includes("bday") ?? false;

  const latest = useRef({ index, value, length, normalize, isBirthDate, masked });
  latest.current = { index, value, length, normalize, isBirthDate, masked };
  const nativeRef = useRef<NodesRef | null>(null);

  const mergedRef = useMemo<ForwardedRef<NodesRef>>(() => {
    if (!forwardedRef) return nativeRef;

    return (node: NodesRef | null) => {
      "background only";
      nativeRef.current = node;

      if (typeof forwardedRef === "function") forwardedRef(node);
      else forwardedRef.current = node;
    };
  }, [forwardedRef]);

  // Expected native value length, used to pin the caret to the end of masked segments.
  const nativeLengthRef = useRef(value.length);
  nativeLengthRef.current = value.length;
  const [focused, setFocused] = useState(false);
  const selectionRef = useRef<InputSnapshot | null>(null);
  // Value and selection captured before composition started.
  const compositionRef = useRef<InputState | null>(null);

  const handleInput = useCallback(
    (event: TextFieldInputEvent) => {
      "background only";

      const { value: raw, selectionStart, selectionEnd, isComposing } = event.detail;
      const { index, value, length, normalize, isBirthDate } = latest.current;
      // iOS fires selection change before bindinput; clamp past-end positions to the previous length.
      const last = selectionRef.current;

      const selection = {
        start: Math.min(last?.start ?? value.length, value.length),
        end: Math.min(last?.end ?? value.length, value.length),
      };

      selectionRef.current = { start: selectionStart, end: selectionEnd };

      if (isComposing) {
        // During composition, only update the value; defer normalization and auto-advance until composition ends.
        compositionRef.current ??= { ...selection, value };
        ctx.setSegmentValues({ [index]: raw });
      } else {
        const composed = compositionRef.current !== null;
        const before = compositionRef.current ?? { ...selection, value };
        compositionRef.current = null;

        // Treat input as replacing the previous selection; normalize only the inserted slice when surroundings are intact.
        const prefix = before.value.slice(0, before.start);
        const suffix = before.value.slice(before.end);

        const keepsSurroundings =
          raw.length >= prefix.length + suffix.length &&
          raw.startsWith(prefix) &&
          raw.endsWith(suffix);

        const inserted = keepsSurroundings
          ? raw.slice(prefix.length, raw.length - suffix.length)
          : null;

        // Revert values exceeding the segment length; TextField controlled sync restores the native input.
        const revert = () => {
          nativeLengthRef.current = before.value.length;
          ctx.setSegmentValues({ [index]: before.value });
        };

        // Without a paste event, treat non-composed multi-character insertions as paste or autofill.
        const insertedLength =
          inserted?.length ?? raw.length - (before.value.length - (before.end - before.start));

        const isPaste = !composed && insertedLength > 1;

        const commit = (next: string) => {
          nativeLengthRef.current = next.length;
          ctx.setSegmentValues({ [index]: next });
        };

        if (isPaste) {
          const date = isBirthDate ? normalizeBirthDate(inserted ?? raw, length) : null;

          if (date) {
            ctx.distribute(index, date);
          } else if (suffix !== "") {
            // Keep paste within the current segment when unselected characters remain after the caret.
            const next = inserted === null ? normalize(raw) : prefix + normalize(inserted) + suffix;

            if (next.length > length) revert();
            else commit(next);
          } else {
            // Replace the whole segment when preceding characters also changed (e.g. autofill).
            ctx.distribute(
              index,
              inserted === null ? normalize(raw) : prefix + normalize(inserted),
            );
          }
        } else {
          const next = inserted === null ? normalize(raw) : prefix + normalize(inserted) + suffix;

          if (next.length > length) {
            revert();
          } else {
            commit(next);

            const typedAtEnd =
              before.start === before.end &&
              before.end === before.value.length &&
              next.length > before.value.length;

            if (typedAtEnd && next.length === length) ctx.focusSegment(index + 1);
          }
        }
      }

      bindinput?.(event);
    },
    [ctx.setSegmentValues, ctx.distribute, ctx.focusSegment, bindinput],
  );

  const handleSelection = useCallback(
    (event: TextFieldSelectionEvent) => {
      "background only";

      const { selectionStart: start, selectionEnd: end } = event.detail;
      const nativeLength = nativeLengthRef.current;

      // Pin caret to the end of masked segments; ignore past-end selection events that arrive before bindinput on iOS.
      if (
        latest.current.masked &&
        shouldClampMaskedCaret({
          start,
          end,
          length: nativeLength,
          allowSelectAll: false,
          allowPastEnd: true,
        })
      ) {
        selectionRef.current = { start: nativeLength, end: nativeLength };

        try {
          nativeRef.current
            ?.invoke({
              method: "setSelectionRange",
              params: { selectionStart: nativeLength, selectionEnd: nativeLength },
            })
            .exec();
        } catch {
          // Native input may not be committed yet, so no selection range exists.
        }
      } else {
        selectionRef.current = { start, end };
      }

      bindselection?.(event);
    },
    [bindselection],
  );

  const handleFocus = useCallback<NonNullable<UseTextFieldInputProps["bindfocus"]>>(
    (event) => {
      "background only";
      setFocused(true);
      bindfocus?.(event);
    },
    [bindfocus],
  );

  const handleBlur = useCallback<NonNullable<UseTextFieldInputProps["bindblur"]>>(
    (event) => {
      "background only";
      setFocused(false);
      bindblur?.(event);
    },
    [bindblur],
  );

  const api = useTextFieldInput(
    {
      ...otherProps,
      readonly: readOnly,
      type,
      bindinput: handleInput,
      bindselection: handleSelection,
      bindfocus: handleFocus,
      bindblur: handleBlur,
    },
    mergedRef,
  );

  ctx.updateSegment(segmentKey, {
    length,
    masked,
    readOnly: api.readOnly,
    disabled: api.disabled,
    focus: api.focus,
  });

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;

    if (!otherProps["accessibility-label"]) {
      console.warn(
        "SegmentedTextInputSegment: Please provide `accessibility-label` for each input segment so that assistive technologies can tell the segments apart.",
      );
    }
  }, []);

  // TypeScript cannot prove equivalence of generic Omit for the remaining `inputProps`.
  return { ...api, focused } as UseSegmentedTextInputSegmentInputReturn<P>;
}
