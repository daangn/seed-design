import { createContext, useContext, type ReactElement, type ReactNode } from "@lynx-js/react";

import type { ColorMode } from "../utils/get-seed-class-name";

const ColorModeContext = createContext<ColorMode>("system");

export interface ColorModeProviderProps {
  /** Subtree color mode; must match the `seed-color-mode-*-only` className on the subtree view. */
  colorMode: ColorMode;
  children?: ReactNode;
}

/**
 * Overrides color mode for a subtree. Use `SeedProvider`'s `colorMode` for the whole app.
 *
 * CSS variables follow the className, while JS-resolved themes such as Liquid Glass tint read this
 * context. Wrap subtrees that use `seed-color-mode-light-only` or `seed-color-mode-dark-only`
 * className with the matching value.
 *
 * @example
 * ```tsx
 * <ColorModeProvider colorMode="dark-only">
 *   <view className="seed-color-mode-dark-only">
 *     <Chip.Button>Chip</Chip.Button>
 *   </view>
 * </ColorModeProvider>
 * ```
 */
export function ColorModeProvider({ colorMode, children }: ColorModeProviderProps): ReactElement {
  return <ColorModeContext.Provider value={colorMode}>{children}</ColorModeContext.Provider>;
}

/** Returns the nearest `ColorModeProvider` or `SeedProvider` color mode, defaulting to `"system"`. */
export function useColorMode(): ColorMode {
  return useContext(ColorModeContext);
}
