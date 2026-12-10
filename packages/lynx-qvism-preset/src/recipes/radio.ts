import { radio as vars, radiomark as radiomarkVars } from "../vars/component";
import { defineSlotRecipe } from "../utils/define";

/**
 * Lynx radio wrapper recipe.
 *
 * Root stays top-aligned, and the mark and label are centered within each size's touch area by
 * margin, so a label that wraps to several lines does not pull the radiomark down to the middle of
 * the whole label.
 */
const radioRecipe = defineSlotRecipe({
  name: "radio",
  slots: ["root", "control", "label"],
  base: {
    root: {
      display: "flex",
      alignItems: "flex-start",
      position: "relative",
      gap: vars.base.enabled.root.gap,
    },
    label: {
      color: vars.base.enabled.label.color,
    },
  },
  variants: {
    weight: {
      regular: {
        label: { fontWeight: vars.weightRegular.enabled.label.fontWeight },
      },
      bold: {
        label: { fontWeight: vars.weightBold.enabled.label.fontWeight },
      },
    },
    size: {
      medium: {
        root: {
          minHeight: vars.sizeMedium.enabled.root.minHeight,
        },
        control: {
          marginTop: `calc(${vars.sizeMedium.enabled.root.minHeight} / 2 - ${radiomarkVars.sizeMedium.enabled.root.size} / 2)`,
        },
        label: {
          fontSize: vars.sizeMedium.enabled.label.fontSize,
          lineHeight: vars.sizeMedium.enabled.label.lineHeight,
          marginTop: `calc(${vars.sizeMedium.enabled.root.minHeight} / 2 - ${vars.sizeMedium.enabled.label.lineHeight} / 2)`,
        },
      },
      large: {
        root: {
          minHeight: vars.sizeLarge.enabled.root.minHeight,
        },
        control: {
          marginTop: `calc(${vars.sizeLarge.enabled.root.minHeight} / 2 - ${radiomarkVars.sizeLarge.enabled.root.size} / 2)`,
        },
        label: {
          fontSize: vars.sizeLarge.enabled.label.fontSize,
          lineHeight: vars.sizeLarge.enabled.label.lineHeight,
          marginTop: `calc(${vars.sizeLarge.enabled.root.minHeight} / 2 - ${vars.sizeLarge.enabled.label.lineHeight} / 2)`,
        },
      },
    },
    disabled: {
      true: {
        label: { color: vars.base.disabled.label.color },
      },
      false: {},
    },
  },
  defaultVariants: {
    weight: "regular",
    size: "medium",
    disabled: false,
  },
});

export default radioRecipe;
