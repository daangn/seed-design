// This code includes portions derived from radix-ui/primitives (https://github.com/radix-ui/primitives)
// Used under the MIT License: https://opensource.org/licenses/MIT

import {
  useCallback,
  useRef,
  useState,
  useMemo,
  type CSSProperties,
  useId,
  useEffect,
  type RefCallback,
} from "react";
import { dataAttr, elementProps, inputProps } from "@seed-design/dom-utils";
import {
  getStickyLabelOffset,
  getThumbInBoundsOffset,
  sliderPrimitive,
  type SliderPrimitiveOptions,
} from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useSupports } from "@seed-design/react-supports";
import { useRenderedSize } from "./useRenderedSize";
import { useIsSSR } from "./useIsSSR";
import { useElementSizesMap } from "./useElementSizesMap";

const sliderParts = /*#__PURE__*/ (() =>
  createReactParts(sliderPrimitive, {
    root: {
      attrs: (state) => ({
        "data-disabled": dataAttr(state.disabled),
        "data-readonly": dataAttr(state.readOnly),
        "data-invalid": dataAttr(state.invalid),
        "data-dragging": dataAttr(state.dragging),
      }),
    },
    thumb: {
      attrs: (state) => ({
        role: "slider",
        "aria-valuemin": state.min,
        "aria-valuenow": state.value,
        "aria-valuemax": state.max,
        ...(state.readOnly && { "aria-readonly": true }),
        ...(state.invalid && { "aria-invalid": true }),
        ...(state.disabled && { "aria-disabled": true }),
        "data-thumb-index": `${state.index}`,
        "data-thumb-dragging": dataAttr(state.dragging && state.active),
        tabIndex: state.disabled ? -1 : 0, // readonly thumbs should still be focusable
      }),
    },
    range: {
      attrs: (state) => ({
        style: {
          "--range-start": `${state.startPercent}%`,
          "--range-end": `${100 - state.endPercent}%`,
        } as CSSProperties,
      }),
    },
    hiddenInput: {
      slot: "thumb",
      attrs: (state) => ({
        type: "hidden",
        value: state.value,
        disabled: state.disabled,
        readOnly: true,
      }),
    },
    tick: { slot: "mark" },
    marker: { slot: "mark", attrs: () => ({ "aria-hidden": true }) },
    valueIndicator: {
      slot: "thumb",
      attrs: (state) => ({
        "aria-hidden": true,
        "data-thumb-dragging": dataAttr(state.dragging && state.active),
      }),
    },
  }))();

type SliderPart = Parameters<typeof sliderParts.getPart>[0];

interface UseSliderStateProps {
  min: number;
  max: number;

  /**
   * @default 1
   */
  step?: number;
  /**
   * Values that the slider thumbs can snap to. If not provided, the slider will snap to every step.
   * @default []
   */
  allowedValues?: number[];
  /**
   * @default 0
   */
  minStepsBetweenThumbs?: number;

  /** Snapped to the step grid or `allowedValues` and sorted. An empty array becomes `[(min + max) / 2]`. */
  values?: number[];
  /**
   * Snapped to the step grid or `allowedValues` and sorted.
   * @default [(min + max) / 2]
   */
  defaultValues?: number[];
  onValuesChange?: (value: number[]) => void;
  onValuesCommit?: (value: number[]) => void;

  /**
   * @default "ltr"
   */
  dir?: "ltr" | "rtl";
}

interface UseSliderStateOptions extends UseSliderStateProps {
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
}

function useSliderState({
  min,
  max,
  step = 1,
  allowedValues,
  minStepsBetweenThumbs = 0,
  values: propValues,
  defaultValues: propDefaultValues,
  onValuesCommit,
  onValuesChange,
  dir = "ltr",
  disabled,
  readOnly,
  invalid,
}: UseSliderStateOptions) {
  const valueIndexToChangeRef = useRef<number>(0);

  const [rootEl, rootRef] = useState<HTMLElement | null>(null);
  const rectRef = useRef<DOMRect | undefined>(undefined);

  const dragTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pointerDownPosition = useRef<number>(0);
  const thumbRefsMap = useRef<Map<number, HTMLElement | null>>(new Map());
  const valueIndicatorRootRefsMap = useRef<Map<number, HTMLElement | null>>(new Map());

  const firstThumbSize = useRenderedSize(thumbRefsMap.current.get(0) ?? null);
  const rootSize = useRenderedSize(rootEl);
  const valueIndicatorRootSizes = useElementSizesMap(valueIndicatorRootRefsMap);

  const options = useMemo<SliderPrimitiveOptions>(
    () => ({
      min,
      max,
      step,
      allowedValues,
      minStepsBetweenThumbs,
      dir,
      values: propValues,
      defaultValues: propDefaultValues,
      onValuesChange,
      onValuesCommit,
      disabled,
      readOnly,
      invalid,
    }),
    [
      min,
      max,
      step,
      allowedValues,
      minStepsBetweenThumbs,
      dir,
      propValues,
      propDefaultValues,
      onValuesChange,
      onValuesCommit,
      disabled,
      readOnly,
      invalid,
    ],
  );

  const root = sliderParts.useRoot(options);
  const { api: core, instance } = root;
  const { values, dragging: isDragging, activeThumbIndex } = root.state;

  const [isHovered, setIsHovered] = useState(false);
  const [isActive, setIsActive] = useState(false); // actual active state regardless of disabled/readOnly
  const [openThumbIndex, setOpenThumbIndex] = useState<number | null>(null);
  const [shownIndicators, setShownIndicators] = useState<Set<number>>(new Set());
  const [focusVisibleThumbIndex, setFocusVisibleThumbIndex] = useState<number | null>(null);
  const pointerInteractingRef = useRef(false);
  const pointerDownRef = useRef(false);

  /** Moves the keyboard target and the focus to the thumb whose value changed. */
  const followChange = useCallback(
    (index: number | null | undefined) => {
      if (index == null) return;
      valueIndexToChangeRef.current = index;

      // Only update openThumbIndex during actual drag — setting it on a
      // track click (pointer down but not dragging) causes hover-mode
      // indicator to flash because openThumbIndex triggers visibility.
      if (instance.get().dragging) {
        setOpenThumbIndex(index);
      }

      thumbRefsMap.current.get(index)?.focus({
        focusVisible: !pointerInteractingRef.current,
      } as FocusOptions);
    },
    [instance],
  );

  const movePress = useCallback(
    (ratio: number) => {
      if (core.movePress(ratio)) followChange(instance.get().activeThumbIndex);
    },
    [core, instance, followChange],
  );

  const updateValues = useCallback(
    (value: number, atIndex: number, options?: { commit?: boolean }) => {
      followChange(core.setValueAt(value, atIndex, options)?.index);
    },
    [core, followChange],
  );

  const getRatioFromPointer = useCallback(
    (pointerPosition: number) => {
      const rect = rectRef.current ?? rootEl?.getBoundingClientRect();
      if (!rect) return dir === "rtl" ? 1 : 0;

      rectRef.current = rect;

      return rect.width ? (pointerPosition - rect.left) / rect.width : 0;
    },
    [dir, rootEl],
  );

  const handleSlideEnd = useCallback(
    (canceled?: boolean) => {
      core.endPress(canceled);
      rectRef.current = undefined;
    },
    [core],
  );

  /**
   * Sets the first thumb to the start position (min or the lowest allowedValue)
   */
  const setToStart = useCallback(
    () => followChange(core.setToStart()?.index),
    [core, followChange],
  );

  /**
   * Sets the last thumb to the end position (max or the highest allowedValue)
   */
  const setToEnd = useCallback(() => followChange(core.setToEnd()?.index), [core, followChange]);

  /**
   * Adjusts the value at the given index by step * multiplier * direction
   * @param atIndex - The index of the value to adjust
   * @param direction - The direction to move (1 for forward, -1 for backward)
   * @param multiplier - The multiplier for the step (default: 1)
   */
  const adjustValueByStep = useCallback(
    (atIndex: number, direction: 1 | -1, multiplier = 1) =>
      followChange(core.stepBy(atIndex, direction, multiplier)?.index),
    [core, followChange],
  );

  useEffect(() => {
    return () => {
      if (dragTimerRef.current) clearTimeout(dragTimerRef.current);
    };
  }, []);

  return {
    refs: {
      root: rootRef,
    },

    root,
    core,

    firstThumbSize,
    rootSize,
    valueIndicatorRootRefsMap,
    valueIndicatorRootSizes,

    min,
    max,
    step,
    allowedValues,
    values,
    updateValues,
    movePress,
    valueIndexToChangeRef,
    dragTimerRef,
    pointerDownPosition,
    thumbRefsMap,
    dir,

    isHovered,
    setIsHovered,
    isActive,
    setIsActive,
    isDragging,
    openThumbIndex,
    setOpenThumbIndex,
    activeThumbIndex,
    shownIndicators,
    setShownIndicators,
    focusVisibleThumbIndex,
    setFocusVisibleThumbIndex,
    pointerInteractingRef,
    pointerDownRef,

    getRatioFromPointer,

    handleSlideEnd,

    setToStart,
    setToEnd,
    adjustValueByStep,
  };
}

export interface UseSliderProps extends UseSliderStateProps {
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

  name?: string;

  /**
   * @default 10
   */
  jumpMultiplier?: number;

  getAriaValuetext?: (value: number) => string;
  getAriaLabel?: (thumbIndex: number) => string;
  getAriaLabelledby?: (thumbIndex: number) => string;

  /**
   * @default (params) => params.value
   */
  getValueIndicatorLabel?: (params: { value: number; thumbIndex: number }) => React.ReactNode;

  /**
   * @default "auto"
   */
  valueIndicatorTrigger?: "active" | "hover" | "auto";

  /**
   * @default 150
   */
  dragStartDelayInMilliseconds?: number;
}

export type UseSliderReturn = ReturnType<typeof useSlider>;

export function useSlider({
  disabled,
  readOnly,
  invalid,
  name,

  jumpMultiplier = 10,
  getAriaValuetext,
  getAriaLabel,
  getAriaLabelledby,
  getValueIndicatorLabel = ({ value }) => value,
  valueIndicatorTrigger = "auto",
  dragStartDelayInMilliseconds = 150,

  ...props
}: UseSliderProps) {
  const api = useSliderState({ ...props, disabled, readOnly, invalid });
  const isSSR = useIsSSR();
  const id = useId();
  const isFocusVisibleSupported = useSupports("selector(:focus-visible)");

  const resolvedTrigger = useMemo((): "active" | "hover" => {
    if (valueIndicatorTrigger !== "auto") return valueIndicatorTrigger;
    if (typeof window === "undefined") return "active";
    return window.matchMedia("(hover: hover)").matches ? "hover" : "active";
  }, [valueIndicatorTrigger]);

  const isLtr = api.dir === "ltr";

  const visibleIndicatorIndices = useMemo(() => {
    const indices = new Set<number>();

    for (let i = 0; i < api.values.length; i++) {
      if (api.focusVisibleThumbIndex === i) {
        indices.add(i);
        continue;
      }

      switch (resolvedTrigger) {
        case "hover":
          if (api.openThumbIndex === i || (api.isDragging && api.activeThumbIndex === i)) {
            indices.add(i);
          }

          break;
        case "active":
          if (api.isDragging && api.activeThumbIndex === i) {
            indices.add(i);
          }

          break;
      }
    }

    return indices;
  }, [
    api.values.length,
    api.focusVisibleThumbIndex,
    api.openThumbIndex,
    api.isDragging,
    api.activeThumbIndex,
    resolvedTrigger,
  ]);

  useEffect(() => {
    if (visibleIndicatorIndices.size === 0) return;

    api.setShownIndicators((prev) => {
      const next = new Set(prev);

      for (const index of visibleIndicatorIndices) {
        next.add(index);
      }

      return next.size === prev.size ? prev : next;
    });
  }, [visibleIndicatorIndices, api.setShownIndicators]);

  const { state: coreState, options: coreOptions } = api.root;

  const getPart = useCallback(
    <Part extends SliderPart>(part: Part, key = "") =>
      sliderParts.getPart(part, { api: api.core, state: coreState, options: coreOptions }, { key }),
    [api.core, coreState, coreOptions],
  );

  const rootPartProps = useMemo(() => getPart("root").props, [getPart]);

  const stateProps = useMemo(
    () =>
      elementProps({
        "data-hover": dataAttr(api.isHovered),
        "data-active": dataAttr(api.isActive),
        ...rootPartProps,

        "data-ssr": dataAttr(isSSR),
        "data-dir": api.dir,
      }),
    [api.dir, api.isHovered, api.isActive, rootPartProps, isSSR],
  );

  const getHasEverBeenShown = useCallback(
    (index: number) => api.shownIndicators.has(index),
    [api.shownIndicators],
  );

  const cancelPointerInteraction = useCallback(
    (event?: React.PointerEvent) => {
      api.pointerDownRef.current = false;
      api.setIsActive(false);
      api.setOpenThumbIndex(null);

      if (api.dragTimerRef.current) {
        clearTimeout(api.dragTimerRef.current);
        api.dragTimerRef.current = null;
      }

      if (
        event &&
        event.target instanceof HTMLElement &&
        event.target.hasPointerCapture(event.pointerId)
      ) {
        event.target.releasePointerCapture(event.pointerId);
      }

      api.handleSlideEnd(true);
    },
    [
      api.dragTimerRef,
      api.handleSlideEnd,
      api.pointerDownRef,
      api.setIsActive,
      api.setOpenThumbIndex,
    ],
  );

  const rootProps = useMemo(
    () =>
      elementProps({
        ...stateProps,

        dir: api.dir,

        onPointerLeave: () => {
          api.setIsHovered(false);
          api.setIsActive(false);
          api.setOpenThumbIndex(null);
        },
        onPointerDown: (event) => {
          api.setIsActive(true);
          api.setFocusVisibleThumbIndex(null);
          api.pointerInteractingRef.current = true;

          if (disabled) return;
          if (event.target instanceof HTMLElement === false) return;

          api.pointerDownRef.current = true;

          event.target.setPointerCapture(event.pointerId);

          // Prevent browser focus behavior because we focus a thumb manually when values change.
          event.preventDefault();

          // Touch devices have a delay before focusing so won't focus if touch immediately moves
          // away from target (sliding). We want thumb to focus regardless.
          if (event.target.getAttribute("role") === "slider") {
            // target is thumb
            event.target.focus({ focusVisible: false } as FocusOptions);

            const ratio = api.getRatioFromPointer(event.clientX);
            const thumbIndex = api.core.thumbIndexAt(ratio);
            api.valueIndexToChangeRef.current = thumbIndex;

            if (readOnly) return;

            api.core.beginPress(ratio, thumbIndex);
            api.core.startDragging();
            return;
          }

          // target is track

          if (readOnly) {
            // focus closest thumb
            const closestIndex = api.core.thumbIndexAt(api.getRatioFromPointer(event.clientX));

            api.thumbRefsMap.current
              .get(closestIndex)
              ?.focus({ focusVisible: false } as FocusOptions);

            return;
          }

          // keep where the pointer was down
          api.pointerDownPosition.current = event.clientX;

          // Immediately determine which thumb will be affected
          const ratioAtPointer = api.getRatioFromPointer(event.clientX);
          const closestIndex = api.core.beginPress(ratioAtPointer) ?? 0;
          api.valueIndexToChangeRef.current = closestIndex;

          // defer drag start to see if it's a slide or a click
          api.dragTimerRef.current = setTimeout(() => {
            api.dragTimerRef.current = null;
            api.core.startDragging();
            api.movePress(ratioAtPointer);
          }, dragStartDelayInMilliseconds);
        },
        onPointerMove: (event) => {
          api.setIsHovered(true);

          if (disabled || readOnly) return;
          if (event.target instanceof HTMLElement === false) return;

          if (event.target.hasPointerCapture(event.pointerId) === false) return;

          if (api.dragTimerRef.current) {
            // if we had a drag timer running, clear it and start dragging immediately
            clearTimeout(api.dragTimerRef.current);
            api.dragTimerRef.current = null;
          }

          api.core.startDragging();

          // moves the thumb being dragged
          api.movePress(api.getRatioFromPointer(event.clientX));
        },
        onPointerUp: (event) => {
          api.pointerDownRef.current = false;
          api.setIsActive(false);

          if (event.target instanceof HTMLElement === false) return;
          if (event.target.hasPointerCapture(event.pointerId) === false) return;

          event.target.releasePointerCapture(event.pointerId);

          // Check if pointer is over the thumb that was being dragged
          // This prevents flicker when transitioning from drag to hover
          if (api.isDragging && event.clientX !== undefined && api.activeThumbIndex !== null) {
            const thumbElement = api.thumbRefsMap.current.get(api.activeThumbIndex);

            if (thumbElement) {
              const rect = thumbElement.getBoundingClientRect();

              const isOverThumb =
                event.clientX >= rect.left &&
                event.clientX <= rect.right &&
                event.clientY >= rect.top &&
                event.clientY <= rect.bottom;

              if (isOverThumb) {
                // Keep open state when transitioning from drag to hover
                api.setOpenThumbIndex(api.activeThumbIndex);
              } else {
                api.setOpenThumbIndex(null);
              }
            }
          }

          if (api.dragTimerRef.current) {
            clearTimeout(api.dragTimerRef.current);
            api.dragTimerRef.current = null;

            // update immediately to where pointer was down since slide didn't start
            api.movePress(api.getRatioFromPointer(api.pointerDownPosition.current));
          }

          api.handleSlideEnd();
        },
        onPointerCancel: (event) => {
          cancelPointerInteraction(event);
        },
        onLostPointerCapture: () => {
          if (!api.pointerDownRef.current && !api.core.isPressing() && !api.dragTimerRef.current) {
            return;
          }

          cancelPointerInteraction();
        },
        onKeyDown: (event) => {
          if (disabled || readOnly) return;

          const atIndex = api.valueIndexToChangeRef.current;

          const isSliderKey =
            event.key === "Home" ||
            event.key === "End" ||
            event.key === "PageUp" ||
            event.key === "PageDown" ||
            event.key === "ArrowUp" ||
            event.key === "ArrowDown" ||
            event.key === "ArrowLeft" ||
            event.key === "ArrowRight";

          if (isSliderKey) {
            // Re-focus to show focus ring when switching from pointer to keyboard.
            // .focus() on already-focused element is a no-op, so blur first (hacky).
            const thumb = api.thumbRefsMap.current.get(atIndex);
            thumb?.blur();
            thumb?.focus();

            // Set after blur/focus so this is the last queued update,
            // overriding onBlur's conditional setFocusVisibleThumbIndex(null).
            api.setFocusVisibleThumbIndex(atIndex);
          }

          switch (event.key) {
            case "Home": {
              api.setToStart();
              event.preventDefault();

              break;
            }
            case "End": {
              api.setToEnd();
              event.preventDefault();

              break;
            }

            case "PageUp": {
              api.adjustValueByStep(atIndex, 1, jumpMultiplier);
              event.preventDefault();

              break;
            }
            case "PageDown": {
              api.adjustValueByStep(atIndex, -1, jumpMultiplier);
              event.preventDefault();

              break;
            }

            case "ArrowUp":
            case "ArrowRight": {
              const direction = isLtr ? 1 : -1;
              const multiplier = event.shiftKey ? jumpMultiplier : 1;

              api.adjustValueByStep(atIndex, direction, multiplier);
              event.preventDefault();

              break;
            }

            case "ArrowLeft":
            case "ArrowDown": {
              const direction = isLtr ? -1 : 1;
              const multiplier = event.shiftKey ? jumpMultiplier : 1;

              api.adjustValueByStep(atIndex, direction, multiplier);
              event.preventDefault();

              break;
            }
          }
        },
      }),
    [
      api.activeThumbIndex,
      api.adjustValueByStep,
      api.core,
      api.dir,
      api.getRatioFromPointer,
      api.handleSlideEnd,
      api.isDragging,
      api.movePress,
      api.setFocusVisibleThumbIndex,
      api.setIsActive,
      api.setIsHovered,
      api.setOpenThumbIndex,
      api.setToEnd,
      api.setToStart,
      api.thumbRefsMap,
      cancelPointerInteraction,
      disabled,
      dragStartDelayInMilliseconds,
      isLtr,
      jumpMultiplier,
      readOnly,
      stateProps,
    ],
  );

  const rangeProps = useMemo(
    () => elementProps({ ...stateProps, ...getPart("range").props }),
    [getPart, stateProps],
  );

  const getThumbProps = useCallback(
    (index: number) => {
      if (api.values[index] === undefined) return elementProps({});
      const thumb = getPart("thumb", `${index}`);
      const { value, percent } = thumb.state;

      const thumbInBoundsOffset = getThumbInBoundsOffset(
        api.firstThumbSize?.width ?? 0,
        percent,
        isLtr ? 1 : -1,
      );

      const hasEverBeenShown = getHasEverBeenShown(index);

      return elementProps({
        ...stateProps,
        ...thumb.props,

        ...(getAriaValuetext && { "aria-valuetext": getAriaValuetext(value) }),
        ...(getAriaLabel && { "aria-label": getAriaLabel(index) }),
        ...(getAriaLabelledby && { "aria-labelledby": getAriaLabelledby(index) }),

        "data-value-indicator-shown": dataAttr(hasEverBeenShown),

        style: {
          "--thumb-position": percent,
          "--thumb-offset": `${thumbInBoundsOffset}px`,
        } as CSSProperties,
        onFocus: (event) => {
          api.valueIndexToChangeRef.current = index;
          // Use ref (synchronous) instead of state to reliably detect
          // pointer interactions — state updates are batched and may not
          // be flushed when focus fires synchronously from .focus() calls
          if (api.pointerInteractingRef.current) return;

          if (isFocusVisibleSupported && event.target.matches(":focus-visible")) {
            api.setFocusVisibleThumbIndex(index);
          }
        },
        onBlur: () => {
          api.pointerInteractingRef.current = false;

          if (api.focusVisibleThumbIndex === index) {
            api.setFocusVisibleThumbIndex(null);
          }
        },
        onMouseEnter: () => {
          if (disabled) return;

          api.setOpenThumbIndex(index);
        },
        onMouseLeave: () => {
          // Only close if this thumb is not actively being dragged
          if (!(api.isDragging && api.activeThumbIndex === index)) {
            api.setOpenThumbIndex(null);
          }
        },
      });
    },
    [
      api.activeThumbIndex,
      api.firstThumbSize,
      api.isDragging,
      api.focusVisibleThumbIndex,
      api.setFocusVisibleThumbIndex,
      api.setOpenThumbIndex,
      api.values,
      disabled,
      getAriaLabel,
      getAriaLabelledby,
      getAriaValuetext,
      getPart,
      isFocusVisibleSupported,
      isLtr,
      stateProps,
      getHasEverBeenShown,
    ],
  );

  const getHiddenInputProps = useCallback(
    (index: number) => {
      if (api.values[index] === undefined) return inputProps({});

      return inputProps({
        ...getPart("hiddenInput", `${index}`).props,
        name: name || id,
      });
    },
    [api.values, getPart, name, id],
  );

  const getThumbRef = useCallback(
    (index: number): RefCallback<HTMLElement> =>
      (element) => {
        if (!element) {
          api.thumbRefsMap.current.delete(index);

          return;
        }

        api.thumbRefsMap.current.set(index, element);
      },
    [],
  );

  const getTickProps = useCallback(
    (value: number) => {
      const tick = getPart("tick", `${value}`);
      const { percent } = tick.state;

      const thumbInBoundsOffset = getThumbInBoundsOffset(
        api.firstThumbSize?.width ?? 0,
        percent,
        1,
      );

      return elementProps({
        ...stateProps,
        ...tick.props,
        style: {
          "--tick-position": percent,
          "--tick-offset": `${thumbInBoundsOffset}px`,
        } as CSSProperties,
      });
    },
    [getPart, stateProps, api.firstThumbSize?.width],
  );

  const getMarkerProps = useCallback(
    (value: number) => {
      const marker = getPart("marker", `${value}`);
      const { percent } = marker.state;

      const isEnd = value === api.min ? "start" : value === api.max ? "end" : false;

      const thumbInBoundsOffset =
        isEnd === "start" || isEnd === "end"
          ? 0
          : getThumbInBoundsOffset(api.firstThumbSize?.width ?? 0, percent, 1);

      return elementProps({
        ...stateProps,
        ...marker.props,

        style: {
          "--marker-position": percent,
          "--marker-offset": `${thumbInBoundsOffset}px`,
        } as CSSProperties,
      });
    },
    [api.min, api.max, getPart, stateProps, api.firstThumbSize?.width],
  );

  const getValueIndicatorProps = useCallback(
    (index: number) => {
      if (api.values[index] === undefined)
        return {
          rootProps: elementProps({}),
          labelProps: elementProps({}),
          rootRef: () => {},
        };

      const indicator = getPart("valueIndicator", `${index}`);
      const { value, percent } = indicator.state;

      const indicatorWidth = api.valueIndicatorRootSizes.get(index)?.width ?? 0;
      const trackWidth = api.rootSize?.width ?? 0;
      const thumbWidth = api.firstThumbSize?.width ?? 0;

      // Calculate thumb offset for arrow (arrow should follow thumb position)
      const thumbInBoundsOffset = getThumbInBoundsOffset(thumbWidth, percent, 1);

      // Use sticky offset calculation for value indicator root (accounting for thumb offset)
      // Must use the same direction as thumbInBoundsOffset for correct arrow positioning
      const indicatorOffset = getStickyLabelOffset(
        indicatorWidth,
        percent,
        thumbWidth,
        trackWidth,
        1,
      );

      const isShown = visibleIndicatorIndices.has(index);
      const hasEverBeenShown = getHasEverBeenShown(index);

      return {
        rootProps: elementProps({
          ...stateProps,
          ...indicator.props,

          "data-value-indicator-shown": dataAttr(isShown),
          "data-indicator-ever-shown": dataAttr(hasEverBeenShown),

          style: {
            "--indicator-label-position": percent,
            "--indicator-label-offset": `${indicatorOffset}px`,
            "--thumb-offset": `${thumbInBoundsOffset}px`,
          } as CSSProperties,
        }),
        labelProps: elementProps({
          children: getValueIndicatorLabel({ value, thumbIndex: index }),
        }),
        rootRef: (node: HTMLElement | null) => {
          api.valueIndicatorRootRefsMap.current.set(index, node);
        },
      };
    },
    [
      api.values,
      api.valueIndicatorRootSizes,
      api.rootSize?.width,
      api.firstThumbSize?.width,
      visibleIndicatorIndices,
      getValueIndicatorLabel,
      getPart,
      stateProps,
      getHasEverBeenShown,
    ],
  );

  return {
    min: api.min,
    max: api.max,
    step: api.step,
    allowedValues: api.allowedValues,
    values: api.values,

    disabled,
    invalid,
    readOnly,

    refs: api.refs,

    isDragging: api.isDragging,

    rootProps,
    rangeProps,
    getThumbProps,
    getThumbRef,
    getHiddenInputProps,
    getTickProps,
    getMarkerProps,
    getValueIndicatorProps,

    // this is used to style the track
    stateProps,

    updateValues: api.updateValues,
  };
}
