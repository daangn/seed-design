import { checkmark as vars } from "../vars/component";
import { defineSlotRecipe } from "../utils/define";

/**
 * Lynx checkmark recipe.
 *
 * Takes `checked`, `disabled`, and `indeterminate` as boolean variants. square draws the box and
 * the icon; ghost only recolors the icon by state.
 *
 * Pressed colors come from the checkbox recipe's `pressed` selectors on the trigger, not from a
 * variant here. ghost fixes the unselected and selected pressed colors on the `background` and
 * `selectedBackground` overlays and toggles only the opacity of the one matching the current
 * state, so a selection change on release does not recolor the fading overlay.
 */
const checkmarkRecipe = defineSlotRecipe({
  name: "checkmark",
  slots: ["root", "background", "selectedBackground", "icon"],
  base: {
    root: {
      position: "relative",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flex: "none",
    },
    background: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      opacity: 0,
      transition: `opacity ${vars.base.enabled.root.colorDuration} ${vars.base.enabled.root.colorTimingFunction}`,
    },
    selectedBackground: {
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      opacity: 0,
      transition: `opacity ${vars.base.enabled.root.colorDuration} ${vars.base.enabled.root.colorTimingFunction}`,
    },
    icon: {
      position: "absolute",
    },
  },
  variants: {
    variant: {
      square: {
        root: {
          "--seed-checkmark-pressed-color": vars.variantSquare.pressed.root.color,
          borderWidth: vars.variantSquare.enabled.root.strokeWidth,
          borderStyle: "solid",
          borderColor: vars.variantSquare.enabled.root.strokeColor,
          transition: `background-color ${vars.base.enabled.root.colorDuration} ${vars.base.enabled.root.colorTimingFunction}`,
        },
      },
      ghost: {
        background: {
          backgroundColor: vars.variantGhost.pressed.root.color,
        },
        icon: {
          color: vars.variantGhost.enabled.icon.color,
        },
      },
    },
    tone: {
      brand: {},
      neutral: {},
    },
    size: {
      medium: {
        root: {
          width: vars.sizeMedium.enabled.root.size,
          height: vars.sizeMedium.enabled.root.size,
          borderRadius: vars.sizeMedium.enabled.root.cornerRadius,
        },
        background: {
          borderRadius: vars.sizeMedium.enabled.root.cornerRadius,
        },
        selectedBackground: {
          borderRadius: vars.sizeMedium.enabled.root.cornerRadius,
        },
      },
      large: {
        root: {
          width: vars.sizeLarge.enabled.root.size,
          height: vars.sizeLarge.enabled.root.size,
          borderRadius: vars.sizeLarge.enabled.root.cornerRadius,
        },
        background: {
          borderRadius: vars.sizeLarge.enabled.root.cornerRadius,
        },
        selectedBackground: {
          borderRadius: vars.sizeLarge.enabled.root.cornerRadius,
        },
      },
    },
    checked: {
      true: {},
      false: {},
    },
    disabled: {
      true: {},
      false: {},
    },
    indeterminate: {
      true: {},
      false: {},
    },
  },
  compoundVariants: [
    // ── icon size: variant × size ───────────────────────────────────────────
    {
      variant: "square",
      size: "medium",
      css: {
        icon: {
          width: vars.variantSquareSizeMedium.enabled.icon.size,
          height: vars.variantSquareSizeMedium.enabled.icon.size,
        },
      },
    },
    {
      variant: "square",
      size: "large",
      css: {
        icon: {
          width: vars.variantSquareSizeLarge.enabled.icon.size,
          height: vars.variantSquareSizeLarge.enabled.icon.size,
        },
      },
    },
    {
      variant: "ghost",
      size: "medium",
      css: {
        icon: {
          width: vars.variantGhostSizeMedium.enabled.icon.size,
          height: vars.variantGhostSizeMedium.enabled.icon.size,
        },
      },
    },
    {
      variant: "ghost",
      size: "large",
      css: {
        icon: {
          width: vars.variantGhostSizeLarge.enabled.icon.size,
          height: vars.variantGhostSizeLarge.enabled.icon.size,
        },
      },
    },

    // ── square: hide the icon when unchecked (ghost always shows it) ────────
    {
      variant: "square",
      checked: false,
      indeterminate: false,
      css: {
        icon: { opacity: 0 },
      },
    },

    // ── square: no border when enabled and selected ─────────────────────────
    {
      variant: "square",
      checked: true,
      disabled: false,
      css: {
        root: {
          borderWidth: vars.variantSquare.enabledSelected.root.strokeWidth,
          borderColor: vars.variantSquare.enabledSelected.root.strokeColor,
        },
      },
    },
    {
      variant: "square",
      indeterminate: true,
      disabled: false,
      css: {
        root: {
          borderWidth: vars.variantSquare.enabledSelected.root.strokeWidth,
          borderColor: vars.variantSquare.enabledSelected.root.strokeColor,
        },
      },
    },

    // ── square + tone: enabled, selected colors ─────────────────────────────
    {
      variant: "square",
      tone: "brand",
      checked: true,
      disabled: false,
      css: {
        root: {
          backgroundColor: vars.variantSquareToneBrand.enabledSelected.root.color,
          "--seed-checkmark-pressed-color": vars.variantSquareToneBrand.pressedSelected.root.color,
        },
        icon: { color: vars.variantSquareToneBrand.enabledSelected.icon.color },
      },
    },
    {
      variant: "square",
      tone: "neutral",
      checked: true,
      disabled: false,
      css: {
        root: {
          backgroundColor: vars.variantSquareToneNeutral.enabledSelected.root.color,
          "--seed-checkmark-pressed-color":
            vars.variantSquareToneNeutral.pressedSelected.root.color,
        },
        icon: { color: vars.variantSquareToneNeutral.enabledSelected.icon.color },
      },
    },
    {
      variant: "square",
      tone: "brand",
      indeterminate: true,
      disabled: false,
      css: {
        root: {
          backgroundColor: vars.variantSquareToneBrand.enabledSelected.root.color,
          "--seed-checkmark-pressed-color": vars.variantSquareToneBrand.pressedSelected.root.color,
        },
        icon: { color: vars.variantSquareToneBrand.enabledSelected.icon.color },
      },
    },
    {
      variant: "square",
      tone: "neutral",
      indeterminate: true,
      disabled: false,
      css: {
        root: {
          backgroundColor: vars.variantSquareToneNeutral.enabledSelected.root.color,
          "--seed-checkmark-pressed-color":
            vars.variantSquareToneNeutral.pressedSelected.root.color,
        },
        icon: { color: vars.variantSquareToneNeutral.enabledSelected.icon.color },
      },
    },

    // ── square: disabled ────────────────────────────────────────────────────
    {
      variant: "square",
      disabled: true,
      css: {
        root: {
          backgroundColor: vars.variantSquare.disabled.root.color,
          borderColor: vars.variantSquare.disabled.root.strokeColor,
        },
        icon: { color: vars.variantSquare.disabled.icon.color },
      },
    },
    {
      variant: "square",
      checked: true,
      disabled: true,
      css: {
        icon: { color: vars.variantSquare.disabledSelected.icon.color },
      },
    },
    {
      variant: "square",
      indeterminate: true,
      disabled: true,
      css: {
        icon: { color: vars.variantSquare.disabledSelected.icon.color },
      },
    },

    // ── ghost + tone: selected pressed background ───────────────────────────
    {
      variant: "ghost",
      tone: "brand",
      css: {
        selectedBackground: {
          backgroundColor: vars.variantGhostToneBrand.pressedSelected.root.color,
        },
      },
    },
    {
      variant: "ghost",
      tone: "neutral",
      css: {
        selectedBackground: {
          backgroundColor: vars.variantGhostToneNeutral.pressedSelected.root.color,
        },
      },
    },

    // ── ghost + tone: enabled, selected icon ────────────────────────────────
    {
      variant: "ghost",
      tone: "brand",
      checked: true,
      disabled: false,
      css: {
        icon: { color: vars.variantGhostToneBrand.enabledSelected.icon.color },
      },
    },
    {
      variant: "ghost",
      tone: "neutral",
      checked: true,
      disabled: false,
      css: {
        icon: { color: vars.variantGhostToneNeutral.enabledSelected.icon.color },
      },
    },
    {
      variant: "ghost",
      tone: "brand",
      indeterminate: true,
      disabled: false,
      css: {
        icon: { color: vars.variantGhostToneBrand.enabledSelected.icon.color },
      },
    },
    {
      variant: "ghost",
      tone: "neutral",
      indeterminate: true,
      disabled: false,
      css: {
        icon: { color: vars.variantGhostToneNeutral.enabledSelected.icon.color },
      },
    },

    // ── ghost: disabled ─────────────────────────────────────────────────────
    {
      variant: "ghost",
      disabled: true,
      css: {
        icon: { color: vars.variantGhost.disabled.icon.color },
      },
    },
    {
      variant: "ghost",
      checked: true,
      disabled: true,
      css: {
        icon: { color: vars.variantGhost.disabledSelected.icon.color },
      },
    },
    {
      variant: "ghost",
      indeterminate: true,
      disabled: true,
      css: {
        icon: { color: vars.variantGhost.disabledSelected.icon.color },
      },
    },
  ],
  defaultVariants: {
    variant: "square",
    tone: "brand",
    size: "medium",
    checked: false,
    disabled: false,
    indeterminate: false,
  },
});

export default checkmarkRecipe;
