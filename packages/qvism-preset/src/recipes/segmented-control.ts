import {
  segmentedControlItem as itemVars,
  segmentedControl as vars,
  segmentedControlIndicator as indicatorVars,
} from "../vars/component";
import { defineSlotRecipe } from "../utils/define";
import { active, engaged, checked, disabled, focusVisible, not, pseudo } from "../utils/pseudo";
import { createContentScaleStyles } from "../utils/scale-feedback";
import {
  createFocusRingRestStyles,
  createFocusRingStyles,
  FOCUS_RING_TRANSITION,
} from "../utils/focus-ring";

const segmentedControl = defineSlotRecipe({
  name: "segmented-control",
  slots: ["root", "indicator", "item"],
  base: {
    root: {
      display: "grid",
      boxSizing: "border-box",
      maxWidth: "100%",

      position: "relative",

      padding: vars.base.enabled.root.padding,

      borderRadius: vars.base.enabled.root.cornerRadius,

      backgroundColor: vars.base.enabled.root.color,

      // Holds the item min-width so the equal tracks shrink inside the root; the indicator's percentage geometry assumes they never overflow it.
      minWidth: `min(100%, calc(${itemVars.base.enabled.root.minWidth} * var(--segment-count) + ${vars.base.enabled.root.padding} * 2))`,

      gridAutoFlow: "column",
      gridAutoColumns: "minmax(0, 1fr)",
      gridAutoRows: "1fr",

      alignItems: "center",

      isolation: "isolate",
    },
    indicator: {
      position: "absolute",
      zIndex: -1,
      willChange: "transform",
      transform: "translateX(calc(var(--segment-index) * 100%))",

      insetBlock: vars.base.enabled.root.padding,
      left: vars.base.enabled.root.padding,
      width: `calc((100% - ${vars.base.enabled.root.padding} * 2) / var(--segment-count))`,

      borderRadius: indicatorVars.base.enabled.root.cornerRadius,
      backgroundColor: indicatorVars.base.enabled.root.color,

      boxShadow: `inset 0 0 0 ${indicatorVars.base.enabled.root.strokeWidth} ${indicatorVars.base.enabled.root.strokeColor}`,

      transition: `transform ${indicatorVars.base.enabled.root.transformDuration} ${indicatorVars.base.enabled.root.transformTimingFunction}`,

      "[data-ssr] > &": {
        display: "none",
      },
    },
    item: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      cursor: "pointer",
      userSelect: "none",
      boxSizing: "border-box",
      overflowWrap: "break-word",

      minWidth: 0,
      minHeight: itemVars.base.enabled.root.minHeight,

      gap: itemVars.base.enabled.root.gap,

      // ensures every item has the height of the tallest item (e.g. item with 2+ lines of label)
      height: "100%",

      paddingInline: itemVars.base.enabled.root.paddingX,
      paddingBlock: itemVars.base.enabled.root.paddingY,
      borderRadius: itemVars.base.enabled.root.cornerRadius,

      fontWeight: itemVars.base.enabled.label.fontWeight,
      fontSize: itemVars.base.enabled.label.fontSize,
      lineHeight: itemVars.base.enabled.label.lineHeight,
      color: itemVars.base.enabled.label.color,

      transition: `background-color ${itemVars.base.enabled.root.colorDuration} ${itemVars.base.enabled.root.colorTimingFunction}, color ${itemVars.base.enabled.label.colorDuration} ${itemVars.base.enabled.label.colorTimingFunction}, box-shadow ${itemVars.base.enabled.root.colorDuration} ${itemVars.base.enabled.root.colorTimingFunction}, ${FOCUS_RING_TRANSITION}`,

      [pseudo(checked)]: {
        color: itemVars.base.selected.label.color,
      },

      ...createFocusRingRestStyles(),
      [pseudo(focusVisible)]: createFocusRingStyles(),

      [pseudo(disabled)]: {
        cursor: "not-allowed",
        color: itemVars.base.disabled.label.color,
      },

      // `--segment-count` is 0 until mount, so the root's min-width can't hold the items yet
      "[data-ssr] > &": {
        minWidth: itemVars.base.enabled.root.minWidth,
      },

      // stands in for the indicator, which stays hidden until the selected segment is located after mount
      [`[data-ssr] > ${pseudo(checked)}`]: {
        backgroundColor: indicatorVars.base.enabled.root.color,
        boxShadow: `inset 0 0 0 ${indicatorVars.base.enabled.root.strokeWidth} ${indicatorVars.base.enabled.root.strokeColor}`,
      },

      [pseudo(disabled, checked)]: {
        // this covers the indicator
        backgroundColor: indicatorVars.base.disabled.root.color,

        // this is the same as the indicator stroke
        boxShadow: `inset 0 0 0 ${indicatorVars.base.enabled.root.strokeWidth} ${indicatorVars.base.enabled.root.strokeColor}`,
      },

      [pseudo(not(disabled), checked, engaged)]: {
        backgroundColor: indicatorVars.base.pressed.root.color,
        boxShadow: `inset 0 0 0 ${indicatorVars.base.enabled.root.strokeWidth} ${indicatorVars.base.enabled.root.strokeColor}`,
      },

      [pseudo(not(disabled), not(checked), engaged)]: {
        backgroundColor: itemVars.base.pressed.root.color,
        boxShadow: `inset 0 0 0 ${itemVars.base.pressed.root.strokeWidth} ${itemVars.base.pressed.root.strokeColor}`,
      },

      [pseudo(not(disabled), active)]: createContentScaleStyles(),
    },
  },
  variants: {},
  defaultVariants: {},
});

export default segmentedControl;
