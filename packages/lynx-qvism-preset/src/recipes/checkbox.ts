import { checkmark as checkmarkVars, checkbox as vars } from "../vars/component";
import { defineSlotRecipe } from "../utils/define";

/**
 * Lynx checkbox wrapper recipe.
 *
 * Root stays top-aligned, and the mark and label are centered within each size's touch area by
 * margin, so a label that wraps to several lines does not pull the checkmark down to the middle of
 * the whole label.
 *
 * The checkmark's pressed colors are set here from the root's `pressed` variant, which follows the
 * Main Thread press decision.
 */
const checkboxRecipe = defineSlotRecipe({
  name: "checkbox",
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
          marginTop: `calc(${vars.sizeMedium.enabled.root.minHeight} / 2 - ${checkmarkVars.sizeMedium.enabled.root.size} / 2)`,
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
          marginTop: `calc(${vars.sizeLarge.enabled.root.minHeight} / 2 - ${checkmarkVars.sizeLarge.enabled.root.size} / 2)`,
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
    pressed: {
      true: {},
      false: {},
    },
  },
  compoundVariants: [
    {
      disabled: false,
      pressed: true,
      css: {
        // ghost shows only the overlay matching the current selection; each overlay has a fixed
        // color, so a selection change on release does not recolor the fading overlay.
        root: {
          "& .seed-checkmark__root": {
            backgroundColor: "var(--seed-checkmark-pressed-color)",
          },
          "& .seed-checkmark__background--checked_false.seed-checkmark__background--indeterminate_false":
            {
              opacity: 1,
            },
          "& .seed-checkmark__selectedBackground--checked_true": {
            opacity: 1,
          },
          "& .seed-checkmark__selectedBackground--indeterminate_true": {
            opacity: 1,
          },
        },
      },
    },
  ],
  defaultVariants: {
    weight: "regular",
    size: "medium",
    disabled: false,
    pressed: false,
  },
});

export default checkboxRecipe;
