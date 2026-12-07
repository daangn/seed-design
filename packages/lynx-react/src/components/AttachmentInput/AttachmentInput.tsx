import * as React from "@lynx-js/react";
import type { NodesRef } from "@lynx-js/types";
import {
  attachmentInput,
  attachmentInputSeedTagSpec,
  type AttachmentInputVariantProps,
} from "@seed-design/lynx-css/recipes/attachment-input";
import {
  attachmentInputItem,
  attachmentInputItemSeedTagSpec,
  type AttachmentInputItemVariantProps,
} from "@seed-design/lynx-css/recipes/attachment-input-item";
import {
  attachmentInputTrigger,
  attachmentInputTriggerSeedTagSpec,
  type AttachmentInputTriggerVariantProps,
} from "@seed-design/lynx-css/recipes/attachment-input-trigger";
import { useFieldContext } from "@seed-design/lynx-react-field";
import {
  FileUploadContext,
  FileUploadItemBackdrop,
  FileUploadItemImage,
  FileUploadItemName,
  FileUploadItemProvider,
  FileUploadItemRemoveButton,
  FileUploadItemSize,
  FileUploadRoot,
  useFileUpload,
  useFileUploadDependencies,
  useFileUploadItem,
  useFileUploadTrigger,
  type FileEntry,
  type FileUploadContextProps,
  type UseFileUploadContext,
  type UseFileUploadProps,
  type UseFileUploadStateProps,
} from "@seed-design/lynx-react-file-upload";
import type { LynxHostProps, LynxIconElementProps, LynxPressableProps } from "../../types";
import { createSlotRecipeContext } from "../../utils/create-slot-recipe-context";
import { mergeProps } from "../../utils/merge-props";
import { seedTag, seedTagProps } from "../../utils/seed-tag";
import { usePressTap } from "../../hooks/usePressTap";
import { useScaleFeedback } from "../../hooks/useScaleFeedback";
import { useSafeAreaStyle } from "../../hooks/useSafeAreaStyle";
import { toArray } from "../../utils/children";
import clsx from "clsx";
import { IconSlotProvider, InternalIcon } from "../Icon/Icon";

export {
  useFileUploadContext as useAttachmentInputContext,
  useFileUploadItemContext as useAttachmentInputItemContext,
  type FileEntry as AttachmentFileEntry,
  type FileError as AttachmentFileError,
  type FileRejection as AttachmentFileRejection,
  type FileStatusDetails as AttachmentFileStatusDetails,
  type NativeFile,
} from "@seed-design/lynx-react-file-upload";

export type AttachmentInputStateProps = UseFileUploadStateProps;
export type AttachmentInputProps = UseFileUploadProps;
export type AttachmentInputContextValue = UseFileUploadContext;

const rootRecipe = createSlotRecipeContext(attachmentInput);
const triggerRecipe = createSlotRecipeContext(attachmentInputTrigger);
const itemRecipe = createSlotRecipeContext(attachmentInputItem);

/**
 * image item은 thumbnail·metadata를 렌더링하지 않는다. Lynx의 `display: none`은 레이아웃만 0으로 만들고
 * 노드를 남겨, 텍스트를 자르지 않는 환경에서는 파일 크기·이름이 이미지 위에 그려진다.
 */
const ItemTypeContext = React.createContext<"general" | "image">("general");

/** 명시한 상태 props를 먼저 쓰고, 생략한 값만 감싼 Field 상태를 사용합니다. */
function useFieldStateFallback(
  props: Pick<AttachmentInputProps, "disabled" | "required" | "invalid" | "readOnly">,
) {
  const fieldContext = useFieldContext({ strict: false });
  return {
    disabled: props.disabled ?? fieldContext?.disabled ?? false,
    required: props.required ?? fieldContext?.required ?? false,
    invalid: props.invalid ?? fieldContext?.invalid ?? false,
    readOnly: props.readOnly ?? fieldContext?.readOnly ?? false,
  };
}

/**
 * `@seed-design/lynx-react-file-upload`의 `useFileUpload`에 Field 상태 fallback을 더합니다.
 * 명시한 `disabled`·`required`·`invalid`·`readOnly`가 Field 값보다 우선합니다.
 */
export function useAttachmentInput(props: AttachmentInputProps = {}): AttachmentInputContextValue {
  return useFileUpload({ ...props, ...useFieldStateFallback(props) });
}

export interface AttachmentInputRootProps
  extends AttachmentInputProps, AttachmentInputVariantProps, LynxHostProps<"view"> {}

/**
 * `@seed-design/lynx-react-file-upload`의 `FileUploadRoot`에 SEED recipe를 조립합니다.
 * 명시한 `disabled`·`required`·`invalid`·`readOnly`가 감싼 Field 상태보다 우선합니다.
 */
export const AttachmentInputRoot = React.forwardRef<NodesRef, AttachmentInputRootProps>(
  (props, forwardedRef) => {
    const [variantProps, otherProps] = attachmentInput.splitVariantProps(props);
    const {
      children,
      className,
      style,
      acceptedFileEntries,
      defaultAcceptedFileEntries,
      onAcceptedFileEntriesChange,
      onFileReject,
      onFileAccept,
      accept,
      maxFiles,
      maxFileSize,
      minFileSize,
      validate,
      onSelectFiles,
      onSelectError,
      disabled: _disabled,
      required: _required,
      invalid: _invalid,
      readOnly: _readOnly,
      ...nativeProps
    } = otherProps;
    const fieldState = useFieldStateFallback(otherProps);
    const classes = attachmentInput(variantProps);
    const safeAreaStyle = useSafeAreaStyle();

    return (
      <rootRecipe.ClassNamesProvider value={classes}>
        <FileUploadRoot
          ref={forwardedRef}
          acceptedFileEntries={acceptedFileEntries}
          defaultAcceptedFileEntries={defaultAcceptedFileEntries}
          onAcceptedFileEntriesChange={onAcceptedFileEntriesChange}
          onFileReject={onFileReject}
          onFileAccept={onFileAccept}
          accept={accept}
          maxFiles={maxFiles}
          maxFileSize={maxFileSize}
          minFileSize={minFileSize}
          validate={validate}
          onSelectFiles={onSelectFiles}
          onSelectError={onSelectError}
          {...fieldState}
          {...mergeProps(
            seedTagProps(seedTag(attachmentInputSeedTagSpec, variantProps)),
            nativeProps,
          )}
          style={{ ...safeAreaStyle, ...style }}
          className={clsx(classes.root, className)}
        >
          {children}
        </FileUploadRoot>
      </rootRecipe.ClassNamesProvider>
    );
  },
);
AttachmentInputRoot.displayName = "AttachmentInputRoot";

export interface AttachmentInputContainerProps extends LynxHostProps<"scroll-view"> {}

export const AttachmentInputContainer = React.forwardRef<NodesRef, AttachmentInputContainerProps>(
  ({ children, className, ...nativeProps }, forwardedRef) => {
    const classes = rootRecipe.useClassNames();
    return (
      <scroll-view
        {...mergeProps(
          { "scroll-orientation": "horizontal" as const, "scroll-bar-enable": false },
          nativeProps,
          forwardedRef ? { ref: forwardedRef } : {},
        )}
        className={clsx(classes.container, className)}
      >
        <view className={classes.containerContent}>{children}</view>
      </scroll-view>
    );
  },
);
AttachmentInputContainer.displayName = "AttachmentInputContainer";

export interface AttachmentInputItemGroupProps extends LynxHostProps<"view"> {}

export const AttachmentInputItemGroup = React.forwardRef<NodesRef, AttachmentInputItemGroupProps>(
  ({ children, className, ...nativeProps }, forwardedRef) => {
    const classes = rootRecipe.useClassNames();
    return (
      <view
        {...mergeProps(forwardedRef ? { ref: forwardedRef } : {}, nativeProps)}
        className={clsx(classes.itemGroup, className)}
      >
        {children}
      </view>
    );
  },
);
AttachmentInputItemGroup.displayName = "AttachmentInputItemGroup";

export interface AttachmentInputTriggerProps
  extends
    AttachmentInputTriggerVariantProps,
    Omit<LynxHostProps<"view">, "bindtap" | "main-thread:bindtap">,
    LynxPressableProps {}

/**
 * `useFileUploadTrigger`의 파일 선택·눌림 상태·접근성 위에 SEED recipe를 조립합니다.
 */
export const AttachmentInputTrigger = React.forwardRef<NodesRef, AttachmentInputTriggerProps>(
  (props, forwardedRef) => {
    const [variantProps, restProps] = attachmentInputTrigger.splitVariantProps(props);
    const {
      children,
      className,
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElement,
      "accessibility-traits": accessibilityTraits,
      ...nativeProps
    } = restProps;
    const trigger = useFileUploadTrigger({
      bindtap,
      "main-thread:bindtap": mainThreadBindtap,
      "accessibility-element": accessibilityElement,
      "accessibility-traits": accessibilityTraits,
    });
    const { bindtouchstart, bindtouchend, bindtouchcancel, ...triggerProps } = trigger.triggerProps;
    const { scaleFeedbackTriggerProps, scaleFeedbackTargetProps } = useScaleFeedback({
      disabled: trigger.disabled,
      onTouchStart: bindtouchstart,
      onTouchEnd: bindtouchend,
      onTouchCancel: bindtouchcancel,
    });
    const classes = attachmentInputTrigger({
      ...variantProps,
      pressed: trigger.pressed,
      disabled: trigger.disabled,
    });

    return (
      <triggerRecipe.ClassNamesProvider value={classes}>
        <view
          {...mergeProps(
            forwardedRef ? { ref: forwardedRef } : {},
            seedTagProps(seedTag(attachmentInputTriggerSeedTagSpec, variantProps)),
            triggerProps,
            scaleFeedbackTriggerProps,
            nativeProps,
            scaleFeedbackTargetProps,
          )}
          className={clsx(classes.root, className)}
        >
          {children}
        </view>
      </triggerRecipe.ClassNamesProvider>
    );
  },
);
AttachmentInputTrigger.displayName = "AttachmentInputTrigger";

export interface AttachmentInputTriggerIconProps extends LynxHostProps<"view"> {
  image?: React.ReactNode;
  general?: React.ReactNode;
}

export const AttachmentInputTriggerIcon = React.forwardRef<
  NodesRef,
  AttachmentInputTriggerIconProps
>(({ image, general, children, className, ...nativeProps }, forwardedRef) => {
  const { acceptType, triggerDisabled } = useFileUploadDependencies();
  const classes = attachmentInputTrigger({ pressed: false, disabled: triggerDisabled });
  const icon = acceptType === "image" ? (image ?? children) : (general ?? children);
  if (!React.isValidElement<LynxIconElementProps>(icon)) return null;

  return (
    <triggerRecipe.ClassNamesProvider value={classes}>
      <InternalIcon
        icon={icon}
        {...mergeProps(
          { "accessibility-elements-hidden": true },
          forwardedRef ? { ref: forwardedRef } : {},
          nativeProps,
        )}
        className={clsx(classes.icon, className)}
      />
    </triggerRecipe.ClassNamesProvider>
  );
});
AttachmentInputTriggerIcon.displayName = "AttachmentInputTriggerIcon";

export interface AttachmentInputTriggerItemCountProps extends LynxHostProps<"view"> {}

export const AttachmentInputTriggerItemCount = React.forwardRef<
  NodesRef,
  AttachmentInputTriggerItemCountProps
>(({ children, className, ...nativeProps }, forwardedRef) => {
  const { acceptedFileEntriesStore, maxFiles, triggerDisabled } = useFileUploadDependencies();
  const count = React.useSyncExternalStore(
    acceptedFileEntriesStore.subscribe,
    () => acceptedFileEntriesStore.getSnapshot().length,
  );
  const classes = attachmentInputTrigger({ pressed: false, disabled: triggerDisabled });
  return (
    <triggerRecipe.ClassNamesProvider value={classes}>
      <view
        {...mergeProps(forwardedRef ? { ref: forwardedRef } : {}, nativeProps)}
        className={clsx(classes.itemCountArea, className)}
      >
        {/* 숫자 0을 그대로 넘기면 Preact text diff가 이전 값을 `{}`로 읽어 rerender마다 patch를 보낸다. */}
        <text className={classes.itemCount}>{String(count)}</text>
        <text className={classes.maxItemCount}>/{maxFiles}</text>
        {children}
      </view>
    </triggerRecipe.ClassNamesProvider>
  );
});
AttachmentInputTriggerItemCount.displayName = "AttachmentInputTriggerItemCount";

export interface AttachmentInputItemProps
  extends Omit<AttachmentInputItemVariantProps, "removePressed">, LynxHostProps<"view"> {
  fileEntry: FileEntry;
}

/**
 * `useFileUploadItem`으로 item 상태를 내려 주고 SEED recipe를 조립합니다.
 * `type`을 주지 않으면 Root의 `acceptType`을 따르며 `"image"`일 때만 미리보기를 만듭니다.
 */
export const AttachmentInputItem = React.forwardRef<NodesRef, AttachmentInputItemProps>(
  ({ fileEntry, children, className, ...props }, forwardedRef) => {
    const root = useFileUploadDependencies();
    const [variantProps, nativeProps] = attachmentInputItem.splitVariantProps(props);
    const type = variantProps.type ?? root.acceptType ?? "general";
    const classes = attachmentInputItem({
      ...variantProps,
      type,
      disabled: root.disabled,
      readOnly: root.readOnly,
      pressed: false,
      dragging: variantProps.dragging ?? false,
    });
    const item = useFileUploadItem(fileEntry, { imagePreview: type === "image" });

    return (
      <FileUploadItemProvider value={item}>
        <itemRecipe.ClassNamesProvider value={classes}>
          <ItemTypeContext.Provider value={type}>
            <view
              {...mergeProps(
                forwardedRef ? { ref: forwardedRef } : {},
                seedTagProps(seedTag(attachmentInputItemSeedTagSpec, { type })),
                root.stateProps,
                nativeProps,
              )}
              className={clsx(classes.root, className)}
            >
              {children}
            </view>
          </ItemTypeContext.Provider>
        </itemRecipe.ClassNamesProvider>
      </FileUploadItemProvider>
    );
  },
);
AttachmentInputItem.displayName = "AttachmentInputItem";

export interface AttachmentInputItemNameProps extends LynxHostProps<"text"> {}

export const AttachmentInputItemName = React.forwardRef<NodesRef, AttachmentInputItemNameProps>(
  ({ className, ...nativeProps }, forwardedRef) => {
    const classes = itemRecipe.useClassNames();
    return (
      <FileUploadItemName
        ref={forwardedRef}
        text-maxline="1"
        {...nativeProps}
        className={clsx(classes.name, className)}
      />
    );
  },
);
AttachmentInputItemName.displayName = "AttachmentInputItemName";

export interface AttachmentInputItemSizeProps extends LynxHostProps<"text"> {
  formatBytes?: (bytes: number) => string;
}

export const AttachmentInputItemSize = React.forwardRef<NodesRef, AttachmentInputItemSizeProps>(
  ({ className, ...nativeProps }, forwardedRef) => {
    const classes = itemRecipe.useClassNames();
    return (
      <FileUploadItemSize
        ref={forwardedRef}
        {...nativeProps}
        className={clsx(classes.size, className)}
      />
    );
  },
);
AttachmentInputItemSize.displayName = "AttachmentInputItemSize";

export interface AttachmentInputItemSurfaceProps extends LynxHostProps<"view"> {}

export const AttachmentInputItemSurface = React.forwardRef<
  NodesRef,
  AttachmentInputItemSurfaceProps
>(({ children, className, ...nativeProps }, forwardedRef) => {
  const classes = itemRecipe.useClassNames();
  return (
    <view
      {...mergeProps(forwardedRef ? { ref: forwardedRef } : {}, nativeProps)}
      className={clsx(classes.surface, className)}
    >
      {children}
    </view>
  );
});
AttachmentInputItemSurface.displayName = "AttachmentInputItemSurface";

export interface AttachmentInputItemImageProps extends LynxHostProps<"image"> {}

export const AttachmentInputItemImage = React.forwardRef<NodesRef, AttachmentInputItemImageProps>(
  ({ className, ...nativeProps }, forwardedRef) => {
    const classes = itemRecipe.useClassNames();
    return (
      <FileUploadItemImage
        ref={forwardedRef}
        {...nativeProps}
        className={clsx(classes.image, className)}
      />
    );
  },
);
AttachmentInputItemImage.displayName = "AttachmentInputItemImage";

export interface AttachmentInputItemThumbnailProps extends LynxHostProps<"view"> {}

export const AttachmentInputItemThumbnail = React.forwardRef<
  NodesRef,
  AttachmentInputItemThumbnailProps
>(({ children, className, ...nativeProps }, forwardedRef) => {
  const classes = itemRecipe.useClassNames();
  if (React.useContext(ItemTypeContext) === "image") return null;
  return (
    <view
      {...mergeProps(forwardedRef ? { ref: forwardedRef } : {}, nativeProps)}
      className={clsx(classes.thumbnail, className)}
    >
      <IconSlotProvider value={{ classNames: { icon: classes.thumbnailIcon } }}>
        {children}
      </IconSlotProvider>
    </view>
  );
});
AttachmentInputItemThumbnail.displayName = "AttachmentInputItemThumbnail";

export interface AttachmentInputItemMetadataProps extends LynxHostProps<"view"> {}

export const AttachmentInputItemMetadata = React.forwardRef<
  NodesRef,
  AttachmentInputItemMetadataProps
>(({ children, className, ...nativeProps }, forwardedRef) => {
  const classes = itemRecipe.useClassNames();
  if (React.useContext(ItemTypeContext) === "image") return null;
  return (
    <view
      {...mergeProps(forwardedRef ? { ref: forwardedRef } : {}, nativeProps)}
      className={clsx(classes.metadata, className)}
    >
      {children}
    </view>
  );
});
AttachmentInputItemMetadata.displayName = "AttachmentInputItemMetadata";

export interface AttachmentInputItemBadgeProps extends LynxHostProps<"view"> {}

export const AttachmentInputItemBadge = React.forwardRef<NodesRef, AttachmentInputItemBadgeProps>(
  ({ children, className, ...nativeProps }, forwardedRef) => {
    const classes = itemRecipe.useClassNames();
    return (
      <view
        {...mergeProps(forwardedRef ? { ref: forwardedRef } : {}, nativeProps)}
        className={clsx(classes.badge, className)}
      >
        <text className={classes.badgeLabel}>{children}</text>
      </view>
    );
  },
);
AttachmentInputItemBadge.displayName = "AttachmentInputItemBadge";

export interface AttachmentInputItemDurationBadgeProps extends LynxHostProps<"view"> {}

export const AttachmentInputItemDurationBadge = React.forwardRef<
  NodesRef,
  AttachmentInputItemDurationBadgeProps
>(({ children, className, ...nativeProps }, forwardedRef) => {
  const classes = itemRecipe.useClassNames();
  return (
    <view
      {...mergeProps(forwardedRef ? { ref: forwardedRef } : {}, nativeProps)}
      className={clsx(classes.durationBadge, className)}
    >
      <text className={classes.durationBadgeLabel}>{children}</text>
    </view>
  );
});
AttachmentInputItemDurationBadge.displayName = "AttachmentInputItemDurationBadge";

export interface AttachmentInputItemActionButtonProps
  extends Omit<LynxHostProps<"view">, "bindtap" | "main-thread:bindtap">, LynxPressableProps {}

export const AttachmentInputItemActionButton = React.forwardRef<
  NodesRef,
  AttachmentInputItemActionButtonProps
>(
  (
    { children, className, bindtap, "main-thread:bindtap": mainThreadBindtap, ...nativeProps },
    forwardedRef,
  ) => {
    const context = useFileUploadDependencies();
    const classes = itemRecipe.useClassNames();
    const {
      pressed: _pressed,
      bindtouchstart: _pressStart,
      bindtouchend: _pressEnd,
      bindtouchcancel: _pressCancel,
      ...pressHandlers
    } = usePressTap({
      disabled: context.disabled || context.readOnly,
      onTap: bindtap,
      mainThreadOnTap: mainThreadBindtap,
    });
    const { scaleFeedbackTriggerProps, scaleFeedbackTargetProps } = useScaleFeedback({
      disabled: context.disabled || context.readOnly,
    });
    const actionChildren = toArray(children).map((child: React.ReactNode, index) => {
      if (typeof child === "string" || typeof child === "number") {
        return (
          <text key={`__action-label-${index}`} className={classes.actionLabel}>
            {child}
          </text>
        );
      }
      return child;
    });

    return (
      <view
        {...mergeProps(
          forwardedRef ? { ref: forwardedRef } : {},
          pressHandlers,
          scaleFeedbackTriggerProps,
          nativeProps,
          scaleFeedbackTargetProps,
        )}
        className={clsx(classes.actionButton, className)}
      >
        <IconSlotProvider value={{ classNames: { icon: classes.actionIcon } }}>
          {actionChildren}
        </IconSlotProvider>
      </view>
    );
  },
);
AttachmentInputItemActionButton.displayName = "AttachmentInputItemActionButton";

export interface AttachmentInputItemBackdropProps extends Omit<LynxHostProps<"view">, "children"> {
  status: FileEntry["status"];
  children?: React.ReactNode | ((entry: FileEntry) => React.ReactNode);
}

export const AttachmentInputItemBackdrop = React.forwardRef<
  NodesRef,
  AttachmentInputItemBackdropProps
>(({ className, ...props }, forwardedRef) => {
  const classes = itemRecipe.useClassNames();
  return (
    <FileUploadItemBackdrop
      ref={forwardedRef}
      {...props}
      className={clsx(classes.backdrop, className)}
    />
  );
});
AttachmentInputItemBackdrop.displayName = "AttachmentInputItemBackdrop";

export interface AttachmentInputItemRemoveButtonProps
  extends Omit<LynxHostProps<"view">, "bindtap" | "main-thread:bindtap">, LynxPressableProps {}

/**
 * `FileUploadItemRemoveButton`의 삭제·`readOnly` 차단·접근성 위에 SEED recipe와 아이콘 slot을 조립합니다.
 */
export const AttachmentInputItemRemoveButton = React.forwardRef<
  NodesRef,
  AttachmentInputItemRemoveButtonProps
>(({ children, className, ...props }, forwardedRef) => {
  const classes = itemRecipe.useClassNames();
  const { readOnly } = useFileUploadDependencies();
  const { pressed, bindtouchstart, bindtouchend, bindtouchcancel } = usePressTap({
    disabled: readOnly,
  });
  const { scaleFeedbackTriggerProps, scaleFeedbackTargetProps } = useScaleFeedback({
    disabled: readOnly,
    onTouchStart: bindtouchstart,
    onTouchEnd: bindtouchend,
    onTouchCancel: bindtouchcancel,
  });
  const feedbackClasses = attachmentInputItem({ readOnly, removePressed: pressed });

  return (
    <FileUploadItemRemoveButton
      {...mergeProps(
        forwardedRef ? { ref: forwardedRef } : {},
        scaleFeedbackTargetProps,
        scaleFeedbackTriggerProps,
        props,
      )}
      flatten={false}
      className={clsx(classes.removeButton, feedbackClasses.removeButton, className)}
    >
      <IconSlotProvider value={{ classNames: { icon: classes.removeIcon } }}>
        {children}
      </IconSlotProvider>
    </FileUploadItemRemoveButton>
  );
});
AttachmentInputItemRemoveButton.displayName = "AttachmentInputItemRemoveButton";

export type AttachmentInputContextProps = FileUploadContextProps;

export const AttachmentInputContext = FileUploadContext;

export const AttachmentInput = {
  Root: AttachmentInputRoot,
  Container: AttachmentInputContainer,
  ItemGroup: AttachmentInputItemGroup,
  Trigger: AttachmentInputTrigger,
  TriggerIcon: AttachmentInputTriggerIcon,
  TriggerItemCount: AttachmentInputTriggerItemCount,
  Item: AttachmentInputItem,
  ItemName: AttachmentInputItemName,
  ItemSize: AttachmentInputItemSize,
  ItemImage: AttachmentInputItemImage,
  ItemThumbnail: AttachmentInputItemThumbnail,
  ItemMetadata: AttachmentInputItemMetadata,
  ItemBadge: AttachmentInputItemBadge,
  ItemDurationBadge: AttachmentInputItemDurationBadge,
  ItemActionButton: AttachmentInputItemActionButton,
  ItemBackdrop: AttachmentInputItemBackdrop,
  ItemRemoveButton: AttachmentInputItemRemoveButton,
  ItemSurface: AttachmentInputItemSurface,
  Context: AttachmentInputContext,
};
