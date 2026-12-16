import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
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
import { digitsOnly, normalizeBirthDate } from "./normalize.js";
import {
  segmentedTextInputParts,
  type SegmentedTextInputInstance,
} from "./segmentedTextInputParts.js";
import { useSegmentedTextInputSegmentDependencies } from "./useSegmentedTextInputContext.js";

const noop = () => {};
const identity = (value: string) => value;

// Matches the 32-bit unlimited `maxlength` sentinel used by `useTextFieldInput`.
const NATIVE_TEXT_MAX_LENGTH_UNLIMITED = 2_147_483_647;

/** Subscribes only to the value at `index` so this segment does not rerender when other segments change. */
function useSegmentValue(instance: SegmentedTextInputInstance, index: number): string {
  return segmentedTextInputParts.useSelector(instance, (state) => state.value[index] ?? "") ?? "";
}

export interface UseSegmentedTextInputSegmentProps {
  /** 자리 수. */
  length: number;
}

export interface UseSegmentedTextInputSegmentReturn {
  /** Root 등록부에서 이 Segment를 가리키는 key입니다. `useSegmentedTextInputSegmentInput`에 넘깁니다. */
  segmentKey: object;
  /** Segment의 native 입력이 읽을 TextField 상태입니다. `TextFieldProvider`로 내려 줍니다. */
  textField: UseTextFieldReturn;
}

/**
 * @platform Lynx
 *
 * 입력 Segment를 Root에 등록하고, Segment의 native 입력이 쓸 TextField 상태를 만듭니다.
 * 값·focus는 Root가 소유하고 TextField 상태는 항상 controlled입니다.
 */
export function useSegmentedTextInputSegment({
  length,
}: UseSegmentedTextInputSegmentProps): UseSegmentedTextInputSegmentReturn {
  const ctx = useSegmentedTextInputSegmentDependencies();
  const [segmentKey] = useState(() => ({}));
  const index = ctx.claimSegment(segmentKey);
  const slot = segmentedTextInputParts.useSlotState("segment", ctx.instance, String(index));
  const value = slot?.value ?? "";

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
      required: slot?.required ?? false,
      disabled: slot?.disabled ?? false,
      readOnly: slot?.readOnly ?? false,
      invalid: slot?.invalid ?? false,
      focused: slot?.focused ?? false,
      setValue: noop,
      setFocused,
    }),
    [
      ctx.rootRef,
      value,
      nativeInsertionMaxLength,
      slot?.required,
      slot?.disabled,
      slot?.readOnly,
      slot?.invalid,
      slot?.focused,
      setFocused,
    ],
  );

  return { segmentKey, textField };
}

export interface UseSegmentedTextInputSegmentInputProps extends Omit<
  UseTextFieldInputProps,
  "readonly" | "maxlength"
> {
  /** `useSegmentedTextInputSegment`가 반환한 key입니다. */
  segmentKey: object;
  /**
   * 자리 수. 다 채운 Segment에서만 native `maxlength`로 추가 입력을 막고, 그 밖에는 붙여넣은 값이 잘리지 않도록 JS로 제한합니다.
   */
  length: number;
  /**
   * 값을 가립니다. 선택 영역을 항상 값 끝으로 되돌립니다. native 글자를 숨기는 표시는 소비자가 맡습니다.
   * @default false
   */
  masked?: boolean;
  /**
   * 생략하면 Root의 `readOnly`를 따릅니다. `true`이면 native 입력 대신 `<text>`로 렌더링하고,
   * 붙여넣기 분배가 이 Segment 앞에서 멈춥니다.
   */
  readOnly?: boolean;
  /**
   * native 입력의 키보드 종류.
   * @default "number"
   */
  type?: "number" | "digit" | "tel" | "text" | "email";
  /**
   * `"bday"`면 붙여넣은 날짜를 `length`에 맞춰 정규화합니다(6 → `yyMMdd`, 8 → `yyyyMMdd`).
   * Lynx native 입력에는 자동완성 속성이 없어 native에는 전달하지 않습니다.
   */
  autoComplete?: string;
  /**
   * 입력값을 정규화합니다. 기본값은 `type`이 `"text"`·`"email"`이 아니면 숫자 외 문자를 지우고, 그 밖에는 그대로 둡니다.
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
  /** 이 Segment의 native 입력이 focus되어 있는지 여부입니다. */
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
 * `TextFieldProvider` 안에서 Segment의 native `<input>` 연결을 만듭니다.
 * native 입력에 paste 이벤트가 없어, composition이 아닌 한 번의 입력으로 두 글자 이상 늘어나면 붙여넣기·자동완성으로 봅니다.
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
  const value = useSegmentValue(ctx.instance, index);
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
