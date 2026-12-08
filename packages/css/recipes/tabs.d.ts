declare interface TabsVariant {
  /**
  * @default "fill"
  */
  triggerLayout: "fill" | "hug";
/**
  * @default "hug"
  */
  contentLayout: "fill" | "hug";
/**
  * @default "small"
  */
  size: "small" | "medium";
/**
  * @default "layer"
  */
  tone: "layer" | "transparent";
/**
  * @default false
  */
  stickyList: boolean;
/**
  * @default false
  */
  extendSafeAreaX: boolean;
}

declare type TabsVariantMap = {
  [key in keyof TabsVariant]: Array<TabsVariant[key]>;
};

export declare type TabsVariantProps = Partial<TabsVariant>;

export declare type TabsSlotName = "root" | "list" | "carousel" | "carouselCamera" | "content" | "indicator" | "trigger";

export declare const tabsVariantMap: TabsVariantMap;

export declare const tabs: ((
  props?: TabsVariantProps,
) => Readonly<Record<TabsSlotName, string>>) & {
  splitVariantProps: <T extends TabsVariantProps>(
    props: T,
  ) => [TabsVariantProps, Omit<T, keyof TabsVariantProps>];
}