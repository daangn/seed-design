import type { CSSProperties, IntrinsicElements } from "@lynx-js/types";

/**
 * Applies user values after the base geometry for both native object and string styles.
 * @internal
 */
export function mergeStyle(
  defaults: CSSProperties,
  style: IntrinsicElements["view"]["style"],
): CSSProperties | string {
  if (typeof style === "string") {
    const defaultStyle = Object.entries(defaults)
      .map(
        ([key, value]) =>
          `${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}:${value}`,
      )
      .join(";");

    return `${defaultStyle};${style}`;
  }

  return { ...defaults, ...style };
}
