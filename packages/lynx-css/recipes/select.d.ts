declare interface SelectVariant {
  /**
  * @default "large"
  */
  size: "large" | "medium";
/**
  * @default false
  */
  open: boolean;
/**
  * @default false
  */
  positioned: boolean;
}

declare type SelectVariantMap = {
  [key in keyof SelectVariant]: Array<SelectVariant[key]>;
};

export declare type SelectVariantProps = Partial<SelectVariant>;

export declare type SelectSlotName = "positioner" | "content" | "scrollArea" | "scrollContent" | "group" | "groupLabel" | "separator";

export declare const selectVariantMap: SelectVariantMap;

export declare const select: ((
  props?: SelectVariantProps,
) => Readonly<Record<SelectSlotName, string>>) & {
  splitVariantProps: <T extends SelectVariantProps>(
    props: T,
  ) => [SelectVariantProps, Omit<T, keyof SelectVariantProps>];
}

// Generated from Rootage component specs and Lynx recipe defaults by scripts/generate-seed-tag.mjs. Do not edit directly.
// `lynx-test-tag` spec: Rootage component name, Rootage variant axes in order, and this recipe's defaults for them.
export declare const selectSeedTagSpec: {
  readonly name: "Select";
  readonly axes: readonly ["size"];
  readonly defaults: { readonly size: "large" };
};
