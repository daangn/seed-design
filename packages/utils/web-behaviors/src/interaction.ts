/** @internal */
export interface InteractionState {
  readonly hovered: boolean;
  readonly active: boolean;
  readonly focused: boolean;
  readonly focusVisible: boolean;
}

/** @internal */
export const INITIAL_INTERACTION_STATE: InteractionState = {
  hovered: false,
  active: false,
  focused: false,
  focusVisible: false,
};

/** @internal */
export type InteractionEvent =
  | { readonly type: "pointerMove" }
  | { readonly type: "pointerDown" }
  | { readonly type: "pointerUp" }
  | { readonly type: "pointerLeave" }
  | { readonly type: "focus"; readonly focusVisible?: boolean }
  | { readonly type: "blur"; readonly clearFocusVisible?: boolean }
  | { readonly type: "change"; readonly focusVisible?: boolean }
  | { readonly type: "keyDown"; readonly key: string }
  | { readonly type: "keyUp"; readonly key: string }
  | { readonly type: "setFocused"; readonly value: boolean }
  | { readonly type: "setFocusVisible"; readonly value: boolean };

/** @internal */
export interface StepInteractionOptions {
  readonly disabled?: boolean;
}

/** @internal */
export interface KeyedInteractionState {
  readonly hoveredValue: string | null;
  readonly activeValue: string | null;
  readonly focusedValue: string | null;
  readonly focusVisible: boolean;
}

/** @internal */
export const INITIAL_KEYED_INTERACTION_STATE: KeyedInteractionState = {
  hoveredValue: null,
  activeValue: null,
  focusedValue: null,
  focusVisible: false,
};

/** @internal */
export type KeyedInteractionEvent =
  | { readonly type: "pointerMove"; readonly value: string; readonly disabled?: boolean }
  | { readonly type: "pointerDown"; readonly value: string; readonly disabled?: boolean }
  | { readonly type: "pointerUp"; readonly disabled?: boolean }
  | { readonly type: "pointerLeave"; readonly disabled?: boolean }
  | { readonly type: "focus"; readonly value: string; readonly focusVisible?: boolean }
  | { readonly type: "blur"; readonly clearFocusVisible?: boolean }
  | { readonly type: "change"; readonly focusVisible?: boolean }
  | { readonly type: "keyDown"; readonly value: string; readonly key: string }
  | { readonly type: "keyUp"; readonly key: string }
  | { readonly type: "setFocusedValue"; readonly value: string | null }
  | { readonly type: "setFocusVisible"; readonly value: boolean };

/** @internal */
export function supportsCssSelector(selector: string): boolean {
  if (typeof CSS === "undefined" || typeof CSS.supports !== "function") return false;

  try {
    return CSS.supports(`selector(${selector})`);
  } catch {
    return false;
  }
}

/** @internal */
export function supportsFocusVisible(): boolean {
  return supportsCssSelector(":focus-visible");
}

function hasMatches(
  target: EventTarget,
): target is EventTarget & { matches(selector: string): boolean } {
  return "matches" in target && typeof target.matches === "function";
}

/** @internal */
export function resolveFocusVisible(
  element: EventTarget | null,
  options: { readonly isSupported?: boolean } = {},
): boolean {
  const isSupported = options.isSupported ?? supportsFocusVisible();
  if (!isSupported || element == null || !hasMatches(element)) return false;
  return element.matches(":focus-visible");
}

/** @internal */
export function shouldPreventPointerFocusLoss(focused: boolean, pointerType: string): boolean {
  return focused && pointerType === "mouse";
}

/** @internal */
export function stepInteractionState(
  state: InteractionState,
  event: InteractionEvent,
  options: StepInteractionOptions = {},
): InteractionState {
  if (
    options.disabled &&
    (event.type === "pointerMove" ||
      event.type === "pointerDown" ||
      event.type === "pointerUp" ||
      event.type === "pointerLeave")
  ) {
    return state;
  }

  let hovered = state.hovered;
  let active = state.active;
  let focused = state.focused;
  let focusVisible = state.focusVisible;

  switch (event.type) {
    case "pointerMove":
      hovered = true;
      break;
    case "pointerDown":
      active = true;
      break;
    case "pointerUp":
      active = false;
      break;
    case "pointerLeave":
      hovered = false;
      active = false;
      break;
    case "focus":
      focused = true;
      if (event.focusVisible !== undefined) focusVisible = event.focusVisible;
      break;
    case "blur":
      focused = false;
      if (event.clearFocusVisible !== false) focusVisible = false;
      break;
    case "change":
      if (event.focusVisible !== undefined) focusVisible = event.focusVisible;
      break;
    case "keyDown":
      if (event.key === " ") active = true;
      break;
    case "keyUp":
      if (event.key === " ") active = false;
      break;
    case "setFocused":
      focused = event.value;
      break;
    case "setFocusVisible":
      focusVisible = event.value;
      break;
  }

  if (
    hovered === state.hovered &&
    active === state.active &&
    focused === state.focused &&
    focusVisible === state.focusVisible
  ) {
    return state;
  }

  return { hovered, active, focused, focusVisible };
}

/** @internal */
export function stepKeyedInteractionState(
  state: KeyedInteractionState,
  event: KeyedInteractionEvent,
): KeyedInteractionState {
  let hoveredValue = state.hoveredValue;
  let activeValue = state.activeValue;
  let focusedValue = state.focusedValue;
  let focusVisible = state.focusVisible;

  switch (event.type) {
    case "pointerMove":
      if (event.disabled) return state;
      hoveredValue = event.value;
      break;
    case "pointerDown":
      if (event.disabled) return state;
      activeValue = event.value;
      break;
    case "pointerUp":
      if (event.disabled) return state;
      activeValue = null;
      break;
    case "pointerLeave":
      if (event.disabled) return state;
      hoveredValue = null;
      activeValue = null;
      break;
    case "focus":
      focusedValue = event.value;
      if (event.focusVisible !== undefined) focusVisible = event.focusVisible;
      break;
    case "blur":
      focusedValue = null;
      if (event.clearFocusVisible !== false) focusVisible = false;
      break;
    case "change":
      if (event.focusVisible !== undefined) focusVisible = event.focusVisible;
      break;
    case "keyDown":
      if (event.key === " ") activeValue = event.value;
      break;
    case "keyUp":
      if (event.key === " ") activeValue = null;
      break;
    case "setFocusedValue":
      focusedValue = event.value;
      break;
    case "setFocusVisible":
      focusVisible = event.value;
      break;
  }

  if (
    hoveredValue === state.hoveredValue &&
    activeValue === state.activeValue &&
    focusedValue === state.focusedValue &&
    focusVisible === state.focusVisible
  ) {
    return state;
  }

  return { hoveredValue, activeValue, focusedValue, focusVisible };
}

/** @internal */
export function isNativeInteractiveElement(element: Element | null): boolean {
  if (!element) return false;
  const tag = element.tagName.toLowerCase();

  if (tag === "button" || tag === "input" || tag === "select" || tag === "textarea") {
    return true;
  }

  if (tag === "a" || tag === "area") {
    return element.hasAttribute("href");
  }

  return tag === "summary";
}

/** @internal */
export interface PressKeyEventLike {
  readonly key: string;
  readonly repeat?: boolean;
  readonly defaultPrevented?: boolean;
  readonly target?: EventTarget | null;
  readonly currentTarget?: EventTarget | null;
}

/** @internal */
export interface PressKeyActionOptions {
  readonly disabled?: boolean;
  readonly nativeInteractive?: boolean;
  readonly activateOn?: "keydown" | "keyup";
}

/** @internal */
export interface PressKeyAction {
  readonly shouldPreventDefault: boolean;
  readonly shouldActivate: boolean;
}

/** @internal */
export function getPressKeyAction(
  event: PressKeyEventLike,
  options: PressKeyActionOptions = {},
): PressKeyAction {
  if (options.disabled || event.defaultPrevented || event.repeat) {
    return { shouldPreventDefault: false, shouldActivate: false };
  }

  const isNative =
    options.nativeInteractive ??
    (event.currentTarget instanceof Element && isNativeInteractiveElement(event.currentTarget));

  if (isNative) {
    return { shouldPreventDefault: false, shouldActivate: false };
  }

  const activateOn = options.activateOn ?? "keydown";

  if (event.key === "Enter") {
    return {
      shouldPreventDefault: true,
      shouldActivate: activateOn === "keydown",
    };
  }

  if (event.key === " " || event.key === "Spacebar") {
    return {
      shouldPreventDefault: true,
      shouldActivate: activateOn === "keyup",
    };
  }

  return { shouldPreventDefault: false, shouldActivate: false };
}
