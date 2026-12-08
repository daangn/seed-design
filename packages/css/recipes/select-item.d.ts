declare interface SelectItemVariant {
  /**
  * - `large`: 뷰포트 너비와 관계없이 사용할 수 있습니다.
  * - `medium`: Breakpoint `lg` 이상(데스크톱)에서만 사용하고, 모바일에서는 사용하지 않습니다. 정밀한 선택이 가능한 마우스 입력 환경에서 사이즈를 더 작게 만들고자 할 때 사용합니다.
  * - `responsive`: 뷰포트 너비에 따라 적용되는 사이즈가 달라집니다. Breakpoint `lg` 미만에서는 `large`, `lg` 이상에서는 `medium`으로 적용됩니다.
  *
  * @default "large"
  */
  size: "large" | "medium" | "responsive";
}

declare type SelectItemVariantMap = {
  [key in keyof SelectItemVariant]: Array<SelectItemVariant[key]>;
};

export declare type SelectItemVariantProps = Partial<SelectItemVariant>;

export declare type SelectItemSlotName = "root" | "prefixIcon" | "body" | "label" | "description" | "indicator";

export declare const selectItemVariantMap: SelectItemVariantMap;

export declare const selectItem: ((
  props?: SelectItemVariantProps,
) => Readonly<Record<SelectItemSlotName, string>>) & {
  splitVariantProps: <T extends SelectItemVariantProps>(
    props: T,
  ) => [SelectItemVariantProps, Omit<T, keyof SelectItemVariantProps>];
}