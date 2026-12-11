"use client";

import { slider, type SliderVariantProps } from "@seed-design/css/recipes/slider";
import { sliderTick, type SliderTickVariantProps } from "@seed-design/css/recipes/slider-tick";
import {
  sliderMarker,
  type SliderMarkerVariantProps,
} from "@seed-design/css/recipes/slider-marker";
import { Primitive, type PrimitiveProps } from "@seed-design/react-primitive";
import { createSlotRecipeContext } from "../../utils/createSlotRecipeContext";
import { Slider, useSliderContext } from "@seed-design/react-slider";
import { forwardRef, useState, type HTMLAttributes } from "react";
import { createWithStateProps } from "../../utils/createWithStateProps";
import { createRecipeContext } from "../../utils/createRecipeContext";
import clsx from "clsx";
import { mergeProps } from "@seed-design/dom-utils";
import { useFieldContext } from "@seed-design/react-field";
import { composeRefs } from "@radix-ui/react-compose-refs";
import { useInheritedFieldState } from "../../utils/useInheritedFieldState";
import { useFieldInputHandlers } from "../../utils/useFieldInputHandlers";

const { withProvider, withContext, useClassNames } = createSlotRecipeContext(slider);
const { withContext: withTickContext } = createRecipeContext(sliderTick);
const { withContext: withMarkerContext } = createRecipeContext(sliderMarker);

const withStateProps = createWithStateProps([useSliderContext]);

export interface SliderRootProps extends SliderVariantProps, Slider.RootProps {}

const FieldAwareRoot = forwardRef<HTMLDivElement, Slider.RootProps>(
  ({ disabled, readOnly, invalid, ...otherProps }, ref) => {
    const fieldState = useInheritedFieldState({ disabled, readOnly, invalid });
    const fieldAwareProps = useFieldInputHandlers(otherProps);

    return (
      <Slider.Root
        ref={ref}
        disabled={fieldState.disabled}
        readOnly={fieldState.readOnly}
        invalid={fieldState.invalid}
        {...fieldAwareProps}
      />
    );
  },
);

FieldAwareRoot.displayName = "SliderRoot";

export const SliderRoot = withProvider<HTMLDivElement, SliderRootProps>(FieldAwareRoot, "root");

export interface SliderControlProps extends PrimitiveProps, HTMLAttributes<HTMLDivElement> {}

export const SliderControl = withContext<HTMLDivElement, SliderControlProps>(
  withStateProps(Primitive.div),
  "control",
);

export interface SliderTrackProps extends PrimitiveProps, HTMLAttributes<HTMLDivElement> {}

export const SliderTrack = withContext<HTMLDivElement, SliderTrackProps>(
  withStateProps(Primitive.div),
  "track",
);

export interface SliderRangeProps extends Slider.RangeProps {}

export const SliderRange = withContext<HTMLDivElement, SliderRangeProps>(Slider.Range, "range");

export interface SliderThumbProps extends Slider.ThumbProps {}

export const SliderThumb = forwardRef<HTMLDivElement, Slider.ThumbProps>(
  ({ thumbIndex, className, ...props }, ref) => {
    const classNames = useClassNames();

    const fieldContext = useFieldContext({ strict: false });

    // The thumb's own state aria attributes already reflect the inherited Field state.
    const mergedProps = mergeProps(
      fieldContext
        ? {
            "aria-labelledby": fieldContext.inputAriaAttributes["aria-labelledby"],
            "aria-describedby": fieldContext.inputAriaAttributes["aria-describedby"],
          }
        : {},
      props,
    );

    return (
      <Slider.Thumb
        ref={ref}
        className={clsx(classNames.thumb, className)}
        thumbIndex={thumbIndex}
        {...mergedProps}
      />
    );
  },
);

SliderThumb.displayName = "SliderThumb";

export interface SliderHiddenInputProps extends Slider.HiddenInputProps {}

export const SliderHiddenInput = Slider.HiddenInput;

export interface SliderTickProps extends SliderTickVariantProps, Slider.TickProps {}

export const SliderTick = withTickContext<HTMLDivElement, SliderTickProps>(Slider.Tick);

export interface SliderMarkersProps extends PrimitiveProps, HTMLAttributes<HTMLDivElement> {}

export const SliderMarkers = withContext<HTMLDivElement, SliderMarkersProps>(
  withStateProps(Primitive.div),
  "markers",
);

export interface SliderMarkerProps extends SliderMarkerVariantProps, Slider.MarkerProps {}

export const SliderMarker = withMarkerContext<HTMLDivElement, SliderMarkerProps>(Slider.Marker);

export interface SliderValueIndicatorRootProps extends Slider.ValueIndicatorRootProps {}

export const SliderValueIndicatorRoot = withContext<HTMLDivElement, SliderValueIndicatorRootProps>(
  Slider.ValueIndicatorRoot,
  "valueIndicatorRoot",
);

export interface SliderValueIndicatorLabelProps extends Slider.ValueIndicatorLabelProps {}

export const SliderValueIndicatorLabel = withStateProps(Slider.ValueIndicatorLabel);

export interface SliderValueIndicatorArrowProps
  extends PrimitiveProps, HTMLAttributes<HTMLDivElement> {}

export const SliderValueIndicatorArrow = withContext<
  HTMLDivElement,
  SliderValueIndicatorArrowProps
>(withStateProps(Primitive.div), "valueIndicatorArrow");

export interface SliderValueIndicatorArrowTipProps extends React.SVGProps<SVGSVGElement> {
  /**
   * 화살표 끝의 반지름입니다.
   * @default 2
   */
  tipRadius?: number;
}

export const SliderValueIndicatorArrowTip = forwardRef<
  SVGSVGElement,
  SliderValueIndicatorArrowTipProps
>(({ tipRadius = 2, className, ...otherProps }, ref) => {
  const [valueIndicatorArrowTip, setValueIndicatorArrowTip] = useState<SVGSVGElement | null>(null);

  const width = valueIndicatorArrowTip?.clientWidth ?? 0;
  const height = valueIndicatorArrowTip?.clientHeight ?? 0;

  const pathData = `M0,0
      H${width}
      L${width / 2 + tipRadius},${height - tipRadius}
      Q${width / 2},${height} ${width / 2 - tipRadius},${height - tipRadius}
      Z`;

  const classNames = useClassNames();

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      ref={composeRefs(setValueIndicatorArrowTip, ref)}
      className={clsx(classNames.valueIndicatorArrowTip, className)}
      {...otherProps}
    >
      <path stroke="none" d={pathData} />
    </svg>
  );
});

SliderValueIndicatorArrowTip.displayName = "SliderValueIndicatorArrowTip";
