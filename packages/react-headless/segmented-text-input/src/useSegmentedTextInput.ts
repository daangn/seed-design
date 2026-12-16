import { useLayoutEffect } from "@radix-ui/react-use-layout-effect";
import { elementProps } from "@seed-design/dom-utils";
import { useCallback, useId, useReducer, useRef, useState } from "react";
import { getRootId, getSegmentElements } from "./dom";
import { segmentedTextInputParts } from "./segmentedTextInputParts";

export interface UseSegmentedTextInputProps {
  /**
   * 입력 Segment 순서대로 나열한 값. 정적 Segment는 포함하지 않는다.
   */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /**
   * @default false
   */
  disabled?: boolean;
  /**
   * @default false
   */
  readOnly?: boolean;
  /**
   * @default false
   */
  invalid?: boolean;
  /**
   * @default false
   */
  required?: boolean;
}

interface SegmentConfig {
  length: number;
}

export type UseSegmentedTextInputReturn = ReturnType<typeof useSegmentedTextInput>;

export function useSegmentedTextInput(props: UseSegmentedTextInputProps) {
  const id = useId();
  const rootId = getRootId(id);

  const root = segmentedTextInputParts.useRoot({
    value: props.value,
    defaultValue: props.defaultValue,
    onValueChange: props.onValueChange,
    disabled: props.disabled,
    readOnly: props.readOnly,
    invalid: props.invalid,
    required: props.required,
  });

  const { api } = root;
  const rootPart = segmentedTextInputParts.getPart("root", root);
  const { focused, disabled, readOnly, invalid, required } = rootPart.state;
  const values = root.state.value;

  const rootRef = useRef<HTMLDivElement>(null);
  const segmentConfigs = useRef(new Map<string, SegmentConfig>());

  // Segment value positions follow DOM order.
  const [segmentIds, setSegmentIds] = useState<string[]>([]);
  const [segmentsVersion, invalidateSegments] = useReducer((version: number) => version + 1, 0);

  // segmentsVersion increments when segments mount, unmount, or reorder.
  useLayoutEffect(() => {
    const ids = getSegmentElements(rootRef.current, rootId).map((el) => el.dataset["segmentId"]);

    setSegmentIds((prev) =>
      prev.length === ids.length && prev.every((segmentId, i) => segmentId === ids[i])
        ? prev
        : (ids as string[]),
    );
  }, [rootId, segmentsVersion]);

  const registerSegment = useCallback((segmentId: string, config: SegmentConfig) => {
    segmentConfigs.current.set(segmentId, config);
    invalidateSegments();

    return () => {
      segmentConfigs.current.delete(segmentId);
      invalidateSegments();
    };
  }, []);

  const getSegmentLength = useCallback(
    (el: HTMLInputElement) =>
      segmentConfigs.current.get(el.dataset["segmentId"] ?? "")?.length ?? 0,
    [],
  );

  const getSegments = useCallback(() => getSegmentElements(rootRef.current, rootId), [rootId]);

  /**
   * Updates multiple segment values at once, keyed by input segment index.
   */
  const setSegmentValues = useCallback(
    (updates: Record<number, string>) => {
      api.setSegmentValues(updates, segmentIds.length);
    },
    [api, segmentIds.length],
  );

  const stateProps = rootPart.props as ReturnType<typeof elementProps>;

  return {
    /** @internal */
    root,
    rootId,
    rootRef,
    values,
    segmentIds,
    focused,
    disabled,
    readOnly,
    invalid,
    required,

    registerSegment,
    invalidateSegments,
    getSegments,
    getSegmentLength,
    setSegmentValues,

    stateProps,

    rootProps: elementProps({
      ...stateProps,
      role: "group",
      onFocus() {
        api.setFocused(true);
      },
      onBlur(event) {
        // Keep focused state while focus moves between segments.
        if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
        api.setFocused(false);
      },
    }),
  };
}
