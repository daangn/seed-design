import { useLayoutEffect } from "@radix-ui/react-use-layout-effect";
import { ariaAttr, dataAttr, inputProps } from "@seed-design/dom-utils";
import {
  digitsOnly,
  normalizeBirthDate,
  planDistribution,
  shouldClampMaskedCaret,
} from "@seed-design/headless-core";
import type * as React from "react";
import { useEffect, useId, useRef } from "react";
import { flushSync } from "react-dom";
import { focusSegment, getSegmentElements, isMasked } from "./dom";
import { useSegmentedTextInputContext } from "./useSegmentedTextInputContext";

export interface UseSegmentedTextInputSegmentProps {
  /**
   * Character length. Enforced in JS rather than native `maxLength` so autofill values are not truncated.
   */
  length: number;
  /**
   * Masks the value. Renders as `type="password"` and keeps the caret at the end.
   * @default false
   */
  masked?: boolean;
  /**
   * @default "numeric"
   */
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  /**
   * When `"bday"`, normalizes autofilled or pasted dates to `length` (6 -> `yyMMdd`, 8 -> `yyyyMMdd`).
   * Defaults to `"off"` for masked segments.
   */
  autoComplete?: string;
  /**
   * Normalizes input values. Defaults to stripping non-digits when `inputMode` is `"numeric"`, otherwise identity.
   */
  normalize?: (value: string) => string;
}

interface InputSnapshot {
  start: number;
  end: number;
  value: string;
}

const identity = (value: string) => value;

export type UseSegmentedTextInputSegmentReturn = ReturnType<typeof useSegmentedTextInputSegment>;

export function useSegmentedTextInputSegment(props: UseSegmentedTextInputSegmentProps) {
  const { length, masked = false, inputMode = "numeric", autoComplete } = props;
  const normalize = props.normalize ?? (inputMode === "numeric" ? digitsOnly : identity);
  const isBirthDate = autoComplete?.split(/\s+/).includes("bday") ?? false;

  const ctx = useSegmentedTextInputContext();
  const segmentId = useId();
  const index = ctx.segmentIds.indexOf(segmentId);
  const value = index === -1 ? "" : (ctx.values[index] ?? "");

  const inputRef = useRef<HTMLInputElement>(null);
  const snapshotRef = useRef<InputSnapshot | null>(null);
  const composingRef = useRef(false);
  const compositionSnapshotRef = useRef<InputSnapshot | null>(null);
  const composedValueRef = useRef<string | null>(null);

  const { registerSegment, invalidateSegments } = ctx;

  useLayoutEffect(
    () => registerSegment(segmentId, { length }),
    [registerSegment, segmentId, length],
  );

  // Recompute value positions if a segment moves without mounting or unmounting.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    // Root ref may attach after child layout effects, so query from the input's root node.
    const segments = getSegmentElements(el.getRootNode() as ParentNode, ctx.rootId);
    if (segments.indexOf(el) !== index) invalidateSegments();
  });

  const latest = useRef({ value, length, normalize });
  latest.current = { value, length, normalize };

  // Block single-character edits before the browser applies them so the caret and value stay intact.
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    const onBeforeInput = (event: InputEvent) => {
      const { value, length, normalize } = latest.current;
      const start = el.selectionStart ?? value.length;
      const end = el.selectionEnd ?? value.length;
      snapshotRef.current = { start, end, value };

      if (event.isComposing || event.inputType !== "insertText" || event.data == null) return;

      const data = normalize(event.data);

      if (data === "" || value.length - (end - start) + data.length > length) {
        event.preventDefault();
      }
    };

    el.addEventListener("beforeinput", onBeforeInput);
    return () => el.removeEventListener("beforeinput", onBeforeInput);
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const el = inputRef.current;

    if (el && !el.hasAttribute("aria-label") && !el.hasAttribute("aria-labelledby")) {
      console.warn(
        "SegmentedTextInputSegment: Please provide `aria-label` or `aria-labelledby` for each input segment so that assistive technologies can tell the segments apart.",
      );
    }
  }, []);

  /**
   * Distributes `text` across segments starting from `startEl`, stopping before masked, readOnly, or disabled segments.
   */
  const distribute = (startEl: HTMLInputElement, text: string) => {
    const segments = ctx.getSegments();
    const startIndex = segments.indexOf(startEl);
    if (startIndex === -1) return;

    const plan = planDistribution({
      lengths: segments.map((el) => ctx.getSegmentLength(el)),
      flags: segments.map((el) => ({
        masked: isMasked(el),
        readOnly: el.readOnly,
        disabled: el.disabled,
      })),
      startIndex,
      text,
      stopOnDisabled: true,
    });

    flushSync(() => ctx.setSegmentValues(plan.updates));
    focusSegment(segments[plan.focusIndex] ?? startEl, plan.focusCaret);
  };

  const commitTyping = (el: HTMLInputElement, raw: string, snapshot: InputSnapshot | null) => {
    const next = normalize(raw);

    if (next.length > length) {
      // Revert inputs that bypassed beforeinput (e.g. IME) to the previous value and caret.
      el.value = value;
      if (snapshot) el.setSelectionRange(snapshot.start, snapshot.end);
      return;
    }

    ctx.setSegmentValues({ [index]: next });

    const typedAtEnd =
      snapshot !== null &&
      snapshot.start === snapshot.end &&
      snapshot.end === snapshot.value.length &&
      next.length > snapshot.value.length;

    if (typedAtEnd && next.length === length) {
      const segments = ctx.getSegments();
      const nextEl = segments[segments.indexOf(el) + 1];
      if (nextEl && !nextEl.disabled) focusSegment(nextEl, 0);
    }
  };

  const normalizePasted = (text: string) => {
    if (isBirthDate) {
      const date = normalizeBirthDate(text, length, { allowCompact: false });
      if (date) return { text: date, replaceAll: true };
    }

    return { text: normalize(text), replaceAll: false };
  };

  return {
    index,
    value,
    inputRef,

    inputProps: inputProps({
      "data-ownedby": ctx.rootId,
      "data-segment-id": segmentId,
      "data-masked": dataAttr(masked),
      "data-empty": dataAttr(value === ""),
      "data-disabled": dataAttr(ctx.disabled),
      "data-readonly": dataAttr(ctx.readOnly),
      "data-invalid": dataAttr(ctx.invalid),
      type: masked ? "password" : "text",
      inputMode,
      autoComplete: autoComplete ?? (masked ? "off" : undefined),
      spellCheck: false,
      value,
      disabled: ctx.disabled,
      readOnly: ctx.readOnly,
      "aria-invalid": ariaAttr(ctx.invalid),
      "aria-required": ariaAttr(ctx.required),

      onChange(event) {
        const el = event.currentTarget;
        const raw = el.value;

        if (composingRef.current || (event.nativeEvent as InputEvent).isComposing) {
          // During composition, only update the value; defer validation and auto-advance until compositionend.
          ctx.setSegmentValues({ [index]: raw });
          return;
        }

        // Ignore duplicate input events fired after compositionend (e.g. Safari).
        const composedValue = composedValueRef.current;
        composedValueRef.current = null;
        if (composedValue !== null && raw === composedValue) return;

        const snapshot = snapshotRef.current;
        snapshotRef.current = null;
        const inputType = (event.nativeEvent as InputEvent).inputType;

        const insertedLength = snapshot
          ? raw.length - (snapshot.value.length - (snapshot.end - snapshot.start))
          : raw.length - value.length;

        // Treat inputs without beforeinput, replacements, or multi-char insertions as autofill.
        const isAutofill = !snapshot || inputType === "insertReplacementText" || insertedLength > 1;

        // If unselected characters remain after the selection, apply only within the current segment.
        const keepsSuffix = snapshot !== null && snapshot.end < snapshot.value.length;

        if (isAutofill && !keepsSuffix) {
          const text = (isBirthDate && normalizeBirthDate(raw, length)) || normalize(raw);
          distribute(el, text);
          return;
        }

        commitTyping(el, raw, snapshot);
      },

      onCompositionStart(event) {
        composingRef.current = true;
        const el = event.currentTarget;

        compositionSnapshotRef.current = {
          start: el.selectionStart ?? value.length,
          end: el.selectionEnd ?? value.length,
          value,
        };
      },

      onCompositionEnd(event) {
        composingRef.current = false;
        const el = event.currentTarget;
        const raw = el.value;

        const snapshot = compositionSnapshotRef.current ?? {
          start: value.length,
          end: value.length,
          value,
        };

        compositionSnapshotRef.current = null;

        // Treat composition as replacing the selection from compositionstart, normalizing only the composed text.
        const prefix = snapshot.value.slice(0, snapshot.start);
        const suffix = snapshot.value.slice(snapshot.end);

        const keepsSurroundings =
          raw.length >= prefix.length + suffix.length &&
          raw.startsWith(prefix) &&
          raw.endsWith(suffix);

        const inserted = keepsSurroundings
          ? normalize(raw.slice(prefix.length, raw.length - suffix.length))
          : null;

        const next = inserted !== null ? prefix + inserted + suffix : normalize(raw);

        if (next.length > length) {
          // Revert compositions that exceed the segment length.
          composedValueRef.current = snapshot.value;
          flushSync(() => ctx.setSegmentValues({ [index]: snapshot.value }));
          el.value = snapshot.value;
          el.setSelectionRange(snapshot.start, snapshot.end);
          return;
        }

        composedValueRef.current = next;
        flushSync(() => ctx.setSegmentValues({ [index]: next }));

        const typedAtEnd =
          snapshot.start === snapshot.end &&
          snapshot.end === snapshot.value.length &&
          next.length > snapshot.value.length;

        const segments = ctx.getSegments();
        const nextEl = segments[segments.indexOf(el) + 1];

        if (typedAtEnd && next.length === length && nextEl && !nextEl.disabled) {
          focusSegment(nextEl, 0);
        } else {
          focusSegment(el, inserted !== null ? prefix.length + inserted.length : "end");
        }
      },

      onSelect(event) {
        if (!masked) return;
        // Keep caret at the end of masked values while allowing full selection for replacement.
        const el = event.currentTarget;
        const end = el.value.length;

        if (
          shouldClampMaskedCaret({
            start: el.selectionStart,
            end: el.selectionEnd,
            length: end,
            allowSelectAll: true,
            allowPastEnd: false,
          })
        ) {
          el.setSelectionRange(end, end);
        }
      },

      onPaste(event) {
        const el = event.currentTarget;
        if (el.readOnly || el.disabled) return;

        event.preventDefault();
        const pasted = normalizePasted(event.clipboardData.getData("text"));
        if (pasted.text === "") return;

        const start = pasted.replaceAll ? 0 : (el.selectionStart ?? value.length);
        const end = pasted.replaceAll ? value.length : (el.selectionEnd ?? value.length);

        if (end < value.length) {
          // Keep paste within the current segment when unselected characters remain after the caret.
          const next = value.slice(0, start) + pasted.text + value.slice(end);
          if (next.length > length) return;

          flushSync(() => ctx.setSegmentValues({ [index]: next }));
          focusSegment(el, start + pasted.text.length);
          return;
        }

        distribute(el, value.slice(0, start) + pasted.text);
      },

      onKeyDown(event) {
        if (event.nativeEvent.isComposing || event.keyCode === 229) return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

        const el = event.currentTarget;
        const segments = ctx.getSegments();
        const position = segments.indexOf(el);
        const prev = segments[position - 1];
        const next = segments[position + 1];
        const collapsed = el.selectionStart === el.selectionEnd;

        switch (event.key) {
          case "Backspace": {
            // On Backspace in an empty segment, move to the previous segment and delete its last character.
            if (el.value !== "" || el.readOnly || !prev || prev.disabled) return;
            event.preventDefault();

            if (!prev.readOnly) {
              flushSync(() =>
                ctx.setSegmentValues({
                  [position - 1]: (ctx.values[position - 1] ?? "").slice(0, -1),
                }),
              );
            }

            focusSegment(prev, "end");
            return;
          }
          // Masked segments pin the caret to the end, so arrow keys move directly to adjacent segments.
          case "ArrowRight": {
            if (!next || next.disabled) return;
            if (!masked && (!collapsed || el.selectionEnd !== el.value.length)) return;
            event.preventDefault();
            focusSegment(next, 0);
            return;
          }
          case "ArrowLeft": {
            if (!prev || prev.disabled) return;
            if (!masked && (!collapsed || el.selectionStart !== 0)) return;
            event.preventDefault();
            focusSegment(prev, "end");
            return;
          }
        }
      },
    }) as React.InputHTMLAttributes<HTMLInputElement>,
  };
}
