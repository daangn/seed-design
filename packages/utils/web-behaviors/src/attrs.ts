/** @internal */
export type Booleanish = boolean | "true" | "false";

/** @internal */
export type DataAttrValue = "" | undefined;

/** @internal */
export const dataAttr = (guard: boolean | undefined): DataAttrValue => {
  return guard ? "" : undefined;
};

/** @internal */
export const ariaAttr = (guard: boolean | undefined): Booleanish | undefined => {
  return guard ? "true" : undefined;
};

/** @internal */
export function mergeAriaIds(
  ...ids: ReadonlyArray<string | false | null | undefined>
): string | undefined {
  const parts: string[] = [];

  for (const id of ids) {
    if (!id) continue;
    const trimmed = id.trim();
    if (trimmed.length > 0) parts.push(trimmed);
  }

  return parts.length > 0 ? parts.join(" ") : undefined;
}

/** @internal */
export interface InteractiveStateInput {
  readonly focused?: boolean;
  readonly focusVisible?: boolean;
  readonly hovered?: boolean;
  readonly active?: boolean;
  readonly disabled?: boolean;
  readonly readOnly?: boolean;
  readonly invalid?: boolean;
  readonly required?: boolean;
  readonly loading?: boolean;
  readonly pressed?: boolean;
}

/** @internal */
export interface InteractiveStateAttrs {
  "data-focus": DataAttrValue;
  "data-focus-visible": DataAttrValue;
  "data-hover": DataAttrValue;
  "data-active": DataAttrValue;
  "data-disabled": DataAttrValue;
  "data-readonly"?: DataAttrValue;
  "data-invalid"?: DataAttrValue;
  "data-required"?: DataAttrValue;
  "data-loading"?: DataAttrValue;
  "data-pressed"?: DataAttrValue;
}

/** @internal */
export function getInteractiveStateAttrs(state: InteractiveStateInput): InteractiveStateAttrs {
  const attrs: InteractiveStateAttrs = {
    "data-focus": dataAttr(state.focused),
    "data-focus-visible": dataAttr(state.focusVisible),
    "data-hover": dataAttr(state.hovered),
    "data-active": dataAttr(state.active),
    "data-disabled": dataAttr(state.disabled),
  };

  if ("readOnly" in state) attrs["data-readonly"] = dataAttr(state.readOnly);
  if ("invalid" in state) attrs["data-invalid"] = dataAttr(state.invalid);
  if ("required" in state) attrs["data-required"] = dataAttr(state.required);
  if ("loading" in state) attrs["data-loading"] = dataAttr(state.loading);
  if ("pressed" in state) attrs["data-pressed"] = dataAttr(state.pressed);

  return attrs;
}

/** @internal */
export interface CheckableStateInput extends InteractiveStateInput {
  readonly checked?: boolean;
  readonly indeterminate?: boolean;
}

/** @internal */
export interface CheckableStateAttrs extends InteractiveStateAttrs {
  "data-checked": DataAttrValue;
  "data-indeterminate"?: DataAttrValue;
}

/** @internal */
export function getCheckableStateAttrs(state: CheckableStateInput): CheckableStateAttrs {
  const attrs: CheckableStateAttrs = {
    "data-checked": dataAttr(state.checked),
    ...getInteractiveStateAttrs(state),
  };

  if ("indeterminate" in state) {
    attrs["data-indeterminate"] = dataAttr(state.indeterminate);
  }

  return attrs;
}

/** @internal */
export interface OptionStateInput {
  readonly selected?: boolean;
  readonly highlighted?: boolean;
  readonly disabled?: boolean;
  readonly focused?: boolean;
  readonly focusVisible?: boolean;
}

/** @internal */
export interface OptionStateAttrs {
  "data-selected"?: DataAttrValue;
  "data-highlighted"?: DataAttrValue;
  "data-disabled": DataAttrValue;
  "data-focus"?: DataAttrValue;
  "data-focus-visible"?: DataAttrValue;
}

/** @internal */
export function getOptionStateAttrs(state: OptionStateInput): OptionStateAttrs {
  const attrs: OptionStateAttrs = {
    "data-disabled": dataAttr(state.disabled),
  };

  if ("selected" in state) attrs["data-selected"] = dataAttr(state.selected);
  if ("highlighted" in state) attrs["data-highlighted"] = dataAttr(state.highlighted);
  if ("focused" in state) attrs["data-focus"] = dataAttr(state.focused);
  if ("focusVisible" in state) attrs["data-focus-visible"] = dataAttr(state.focusVisible);

  return attrs;
}

/** @internal */
export interface DisclosureStateInput {
  readonly open?: boolean;
  readonly hidden?: boolean;
  readonly disabled?: boolean;
  readonly invalid?: boolean;
  readonly readOnly?: boolean;
}

/** @internal */
export interface DisclosureStateAttrs {
  "data-open": DataAttrValue;
  "data-hidden"?: DataAttrValue;
  "data-disabled"?: DataAttrValue;
  "data-invalid"?: DataAttrValue;
  "data-readonly"?: DataAttrValue;
}

/** @internal */
export function getDisclosureStateAttrs(state: DisclosureStateInput): DisclosureStateAttrs {
  const attrs: DisclosureStateAttrs = {
    "data-open": dataAttr(state.open),
  };

  if ("hidden" in state) attrs["data-hidden"] = dataAttr(state.hidden);
  if ("disabled" in state) attrs["data-disabled"] = dataAttr(state.disabled);
  if ("invalid" in state) attrs["data-invalid"] = dataAttr(state.invalid);
  if ("readOnly" in state) attrs["data-readonly"] = dataAttr(state.readOnly);

  return attrs;
}

/** @internal */
export interface OverlayStateInput {
  readonly open?: boolean;
  readonly hidden?: boolean;
  readonly positioned?: boolean;
  readonly instant?: boolean;
  readonly side?: string;
  readonly alignment?: string;
}

/** @internal */
export interface OverlayStateAttrs {
  "data-open": DataAttrValue;
  "data-hidden"?: DataAttrValue;
  "data-positioned"?: DataAttrValue;
  "data-instant"?: DataAttrValue;
  "data-side"?: string;
  "data-alignment"?: string;
}

/** @internal */
export function getOverlayStateAttrs(state: OverlayStateInput): OverlayStateAttrs {
  const attrs: OverlayStateAttrs = {
    "data-open": dataAttr(state.open),
  };

  if ("hidden" in state) attrs["data-hidden"] = dataAttr(state.hidden);
  if ("positioned" in state) attrs["data-positioned"] = dataAttr(state.positioned);
  if ("instant" in state) attrs["data-instant"] = dataAttr(state.instant);
  if (state.side !== undefined) attrs["data-side"] = state.side;
  if (state.alignment !== undefined) attrs["data-alignment"] = state.alignment;

  return attrs;
}
