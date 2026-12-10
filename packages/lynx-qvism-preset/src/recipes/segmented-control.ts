import {
  segmentedControlItem as itemVars,
  segmentedControl as vars,
  segmentedControlIndicator as indicatorVars,
} from "../vars/component";
import { defineSlotRecipe } from "../utils/define";

/**
 * The unselected and selected pressed colors are fixed on the `itemBackground` and
 * `itemSelectedBackground` overlays, and the item's `pressed` variant toggles only the opacity of
 * the one matching the current selection, so a selection change on release does not recolor the
 * fading overlay.
 */
const segmentedControl = defineSlotRecipe({
  name: "segmented-control",
  slots: [
    "root",
    "indicator",
    "item",
    "itemContent",
    "itemBackground",
    "itemSelectedBackground",
    "label",
  ],
  base: {
    root: {
      display: "grid",
      gridAutoFlow: "column",
      gridAutoColumns: "1fr",
      gridAutoRows: "1fr",
      position: "relative",
      alignItems: "stretch",
      width: "max-content",
      maxWidth: "100%",
      padding: vars.base.enabled.root.padding,
      borderRadius: vars.base.enabled.root.cornerRadius,
      backgroundColor: vars.base.enabled.root.color,
      // Item and Indicator share this minimum width. Override it in the Root style for narrower
      // items.
      "--segment-min-width": itemVars.base.enabled.root.minWidth,
    },
    indicator: {
      position: "absolute",
      top: vars.base.enabled.root.padding,
      bottom: vars.base.enabled.root.padding,
      left: vars.base.enabled.root.padding,
      zIndex: 0,
      width: `calc((100% - ${vars.base.enabled.root.padding} * 2) / var(--segment-count, 1))`,
      // Moves the Indicator by the same width when grid tracks keep their minimum width in a
      // narrow root.
      minWidth: "var(--segment-min-width)",
      borderRadius: indicatorVars.base.enabled.root.cornerRadius,
      backgroundColor: indicatorVars.base.enabled.root.color,
      // iOS Lynx blurs inset box-shadow. The size comes from the position, so draw a border
      // instead.
      borderStyle: "solid",
      borderWidth: indicatorVars.base.enabled.root.strokeWidth,
      borderColor: indicatorVars.base.enabled.root.strokeColor,
      transform: "translateX(calc(var(--segment-index, 0) * 100%))",
      transitionProperty: "transform, opacity",
      transitionDuration: indicatorVars.base.enabled.root.transformDuration,
      transitionTimingFunction: indicatorVars.base.enabled.root.transformTimingFunction,
    },
    item: {
      display: "flex",
      flexDirection: "row",
      position: "relative",
      zIndex: 1,
      alignItems: "center",
      justifyContent: "center",
      minWidth: "var(--segment-min-width)",
      minHeight: itemVars.base.enabled.root.minHeight,
      height: "100%",
      borderRadius: itemVars.base.enabled.root.cornerRadius,
    },
    itemContent: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
      height: "100%",
      gap: itemVars.base.enabled.root.gap,
      paddingLeft: itemVars.base.enabled.root.paddingX,
      paddingRight: itemVars.base.enabled.root.paddingX,
      paddingTop: itemVars.base.enabled.root.paddingY,
      paddingBottom: itemVars.base.enabled.root.paddingY,
    },
    itemBackground: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      borderRadius: itemVars.base.enabled.root.cornerRadius,
      backgroundColor: itemVars.base.pressed.root.color,
      borderStyle: "solid",
      borderWidth: itemVars.base.pressed.root.strokeWidth,
      borderColor: itemVars.base.pressed.root.strokeColor,
      opacity: 0,
      transitionProperty: "opacity",
      transitionDuration: itemVars.base.enabled.root.colorDuration,
      transitionTimingFunction: itemVars.base.enabled.root.colorTimingFunction,
    },
    itemSelectedBackground: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      borderRadius: itemVars.base.enabled.root.cornerRadius,
      backgroundColor: indicatorVars.base.pressed.root.color,
      borderStyle: "solid",
      borderWidth: indicatorVars.base.enabled.root.strokeWidth,
      borderColor: indicatorVars.base.enabled.root.strokeColor,
      opacity: 0,
      transitionProperty: "opacity",
      transitionDuration: itemVars.base.enabled.root.colorDuration,
      transitionTimingFunction: itemVars.base.enabled.root.colorTimingFunction,
    },
    label: {
      color: itemVars.base.enabled.label.color,
      fontWeight: itemVars.base.enabled.label.fontWeight,
      fontSize: itemVars.base.enabled.label.fontSize,
      lineHeight: itemVars.base.enabled.label.lineHeight,
      textAlign: "center",
      transitionProperty: "color",
      transitionDuration: itemVars.base.enabled.label.colorDuration,
      transitionTimingFunction: itemVars.base.enabled.label.colorTimingFunction,
    },
  },
  variants: {
    selected: {
      true: {
        label: {
          color: itemVars.base.selected.label.color,
        },
      },
      false: {},
    },
    disabled: {
      true: {
        label: {
          color: itemVars.base.disabled.label.color,
        },
      },
      false: {},
    },
    pressed: {
      true: {},
      false: {},
    },
    hasSelection: {
      true: {},
      false: {
        indicator: {
          opacity: 0,
        },
      },
    },
    transitionEnabled: {
      true: {},
      false: {
        indicator: {
          transitionDuration: "0s",
        },
      },
    },
  },
  compoundVariants: [
    {
      disabled: false,
      pressed: true,
      css: {
        item: {
          "& .seed-segmented-control__itemBackground--selected_false": {
            opacity: 1,
          },
          "& .seed-segmented-control__itemSelectedBackground--selected_true": {
            opacity: 1,
          },
        },
      },
    },
    {
      selected: true,
      disabled: true,
      css: {
        // A selected disabled item shows the itemSelectedBackground overlay, which has the same
        // stroke, in the disabled color.
        itemSelectedBackground: {
          backgroundColor: indicatorVars.base.disabled.root.color,
          opacity: 1,
        },
      },
    },
  ],
  defaultVariants: {
    selected: false,
    disabled: false,
    pressed: false,
    hasSelection: true,
    transitionEnabled: true,
  },
});

export default segmentedControl;
