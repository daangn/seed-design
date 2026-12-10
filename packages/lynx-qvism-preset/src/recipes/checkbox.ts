import { checkmark as checkmarkVars, checkbox as vars } from "../vars/component";
import { defineSlotRecipe } from "../utils/define";

/**
 * Lynx-전용 checkbox wrapper recipe.
 *
 * Root 는 위쪽 정렬을 유지하고, mark 와 label 은 각 size 의 터치 영역 안에서 margin 으로
 * 수직 보정한다. 긴 label 이 2줄 이상으로 래핑되어도 checkmark 가 전체 label
 * 높이의 가운데로 내려가지 않도록 하기 위함이다.
 *
 * checkmark의 눌림 색은 여기서 root의 `pressed` variant로 적용한다. `pressed`는 Main Thread
 * 눌림 판정을 따른다.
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
