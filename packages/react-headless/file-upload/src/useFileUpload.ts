import {
  ariaAttr,
  dataAttr,
  elementProps,
  inputProps,
  buttonProps,
  visuallyHidden,
} from "@seed-design/dom-utils";
import { createFileUploadPrimitive } from "@seed-design/headless-core";
import { createReactParts } from "@seed-design/react-create-parts";
import { useState, useCallback, useRef, useEffect } from "react";
import type { FileRejection, FileError, FileEntry, FileStatusDetails } from "./types";
import { useFileUploadContext } from "./useFileUploadContext";

const fileUploadParts = /*#__PURE__*/ (() =>
  createReactParts(createFileUploadPrimitive<File>(), {
    root: {
      attrs: ({ triggerDisabled, readOnly, invalid }) => ({
        "data-disabled": dataAttr(triggerDisabled),
        "data-readonly": dataAttr(readOnly),
        "data-invalid": dataAttr(invalid),
      }),
    },
    trigger: {
      slot: "root",
      attrs: ({ triggerDisabled }) => ({ type: "button", disabled: triggerDisabled }),
    },
  }))();

function syncInputFiles(inputEl: HTMLInputElement, files: File[]) {
  const dataTransfer = new DataTransfer();

  for (const file of files) {
    dataTransfer.items.add(file);
  }

  inputEl.files = dataTransfer.files;
}

interface UseFileUploadStateProps {
  acceptedFileEntries?: FileEntry[];
  defaultAcceptedFileEntries?: FileEntry[];
  onAcceptedFileEntriesChange?: (fileEntries: FileEntry[]) => void;
  onFileReject?: (rejections: FileRejection[]) => void;
  onFileAccept?: (
    acceptedEntries: FileEntry[],
    helpers: { updateFileEntryStatus: (id: string, details: FileStatusDetails) => void },
  ) => void;
}

export interface UseFileUploadProps extends UseFileUploadStateProps {
  /**
   * Accepted file types (e.g., "image/*", ".pdf", "image/png")
   */
  accept?: string | string[];

  /**
   * @default false
   */
  disabled?: boolean;
  /**
   * @default false
   */
  required?: boolean;
  /**
   * @default false
   */
  invalid?: boolean;

  /**
   * @default false
   */
  readOnly?: boolean;

  /**
   * Values below 1 count as 1. At 1, an accepted file replaces the held entry.
   * @default 1
   */
  maxFiles?: number;
  /**
   * @default Infinity
   */
  maxFileSize?: number;
  /**
   * @default 0
   */
  minFileSize?: number;

  name?: string;

  /**
   * Custom validation function.
   */
  validate?: (file: File) => FileError[] | null;

  /**
   * Whether to prevent the browser's default behavior when files are dropped
   * outside the dropzone (e.g., opening the file in a new tab).
   * @default true
   */
  preventDocumentDrop?: boolean;
}

export type UseFileUploadReturn = ReturnType<typeof useFileUpload>;

export function useFileUpload({
  accept,
  disabled = false,
  required = false,
  invalid = false,
  readOnly = false,
  maxFiles,
  maxFileSize,
  minFileSize,
  name,
  validate,
  preventDocumentDrop = true,
  onFileReject,
  onFileAccept,
  ...props
}: UseFileUploadProps = {}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const dropzoneRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const root = fileUploadParts.useRoot({
    acceptedFileEntries: props.acceptedFileEntries,
    defaultAcceptedFileEntries: props.defaultAcceptedFileEntries,
    onAcceptedFileEntriesChange: props.onAcceptedFileEntriesChange,
    onFileAccept,
    onFileReject,
    accept,
    maxFiles,
    maxFileSize,
    minFileSize,
    validate,
    disabled,
    invalid,
    readOnly,
    required,
  });
  const { api } = root;
  const { acceptedFileEntries } = root.state;
  const rootPart = fileUploadParts.getPart("root", root);
  const triggerPart = fileUploadParts.getPart("trigger", root);
  const { triggerDisabled, multiple, acceptType } = rootPart.state;

  const acceptString = Array.isArray(accept) ? accept.join(",") : accept;

  const openFilePicker = useCallback(() => {
    if (triggerDisabled) return;
    if (!inputRef.current) return;

    // Reset value before opening the picker so re-selecting the same file still fires a change event
    // see: https://github.com/chakra-ui/zag/blob/main/packages/machines/file-upload/src/file-upload.connect.ts
    inputRef.current.value = "";
    inputRef.current.click();
  }, [triggerDisabled]);

  const setFileEntries: (files: File[]) => void = api.addFiles;
  const reorderFileEntry: (fromIndex: number, toIndex: number) => void = api.reorderFileEntry;
  const updateFileEntryStatus: (id: string, details: FileStatusDetails) => void =
    api.updateFileEntryStatus;
  const removeFileEntry: (id: string) => void = api.removeFileEntry;
  const clearFileEntries: () => void = api.clearFileEntries;

  const createFileUrl = useCallback((file: File, callback: (url: string) => void) => {
    const url = URL.createObjectURL(file);
    callback(url);
    return () => URL.revokeObjectURL(url);
  }, []);

  const stateProps = elementProps({
    "data-dragging-over": dataAttr(isDragging),
    ...rootPart.props,
  });

  useEffect(() => {
    if (!inputRef.current) return;
    syncInputFiles(
      inputRef.current,
      acceptedFileEntries.map((e) => e.file),
    );
  }, [acceptedFileEntries]);

  useEffect(() => {
    if (!preventDocumentDrop) return;
    if (disabled) return;

    const onDragOver = (event: Event) => {
      if (!dropzoneRef.current) return;

      event.preventDefault();
    };

    const onDrop = (event: Event) => {
      if (!dropzoneRef.current) return;

      const target = event.target as Node | null;
      if (dropzoneRef.current.contains(target)) return;

      event.preventDefault();
    };

    document.addEventListener("dragover", onDragOver);
    document.addEventListener("drop", onDrop);

    return () => {
      document.removeEventListener("dragover", onDragOver);
      document.removeEventListener("drop", onDrop);
    };
  }, [preventDocumentDrop, disabled]);

  return {
    inputRef,
    dropzoneRef,

    acceptedFileEntries,
    dragging: isDragging,
    disabled,
    readOnly,
    invalid,
    required,
    maxFiles: rootPart.state.max,
    currentFileEntryCount: rootPart.state.count,
    acceptType,

    openFilePicker,
    setFileEntries,
    reorderFileEntry,
    createFileUrl,
    updateFileEntryStatus,
    removeFileEntry,
    clearFileEntries,

    stateProps,

    dropzoneProps: elementProps({
      ...stateProps,
      onDragOver: (event) => {
        if (triggerDisabled) return;

        event.preventDefault();
        event.stopPropagation();

        setIsDragging(true);
      },
      onDragEnter: (event) => {
        if (triggerDisabled) return;

        event.preventDefault();
        event.stopPropagation();

        setIsDragging(true);
      },
      onDragLeave: (event) => {
        if (triggerDisabled) return;

        event.preventDefault();
        event.stopPropagation();

        // Only set dragging to false if we're leaving the dropzone entirely
        const relatedTarget = event.relatedTarget as Node | null;
        if (!event.currentTarget.contains(relatedTarget)) {
          setIsDragging(false);
        }
      },
      onDrop: (event) => {
        if (disabled) return;

        event.preventDefault();
        event.stopPropagation();

        setIsDragging(false);

        const files = event.dataTransfer?.files;

        if (files && files.length > 0) {
          setFileEntries(Array.from(files));
        }
      },
    }),

    triggerProps: buttonProps({
      ...stateProps,
      ...triggerPart.props,
      onClick: openFilePicker,

      // escape hatch: triggerProps is meant to be spread on ActionButton,
      // but ActionButton overrides HTML `color` attribute for its fg color
    }) as Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color">,

    hiddenInputProps: inputProps({
      type: "file",
      name,

      accept: acceptString,
      multiple,

      disabled,
      "aria-required": ariaAttr(required),

      tabIndex: -1,
      style: visuallyHidden,
      // exclude from the a11y tree — the trigger/dropzone provides the accessible interface,
      // and tabIndex: -1 alone does not stop AT browse-mode cursors from reaching the input.
      // ref: https://github.com/chakra-ui/zag/commit/e847201a3d0b98d3b109d702f9942f0bfa25b97f
      "aria-hidden": true,

      onChange: (event) => {
        const files = event.target.files;

        if (files) {
          setFileEntries(Array.from(files));
        }

        event.target.value = "";
      },
    }),
  };
}

export type UseFileUploadItemReturn = ReturnType<typeof useFileUploadItem>;

export interface UseFileUploadItemOptions {
  /**
   * Whether to create the image preview (`imageProps`).
   * @default `true` when the Root's `acceptType` is `"image"`
   */
  imagePreview?: boolean;
}

export function useFileUploadItem(fileEntry: FileEntry, options: UseFileUploadItemOptions = {}) {
  const { createFileUrl, removeFileEntry, acceptType, readOnly } = useFileUploadContext();
  const imagePreview = options.imagePreview ?? acceptType === "image";

  // Image blob URL management
  const [imageSrc, setImageSrc] = useState<string>();

  useEffect(() => {
    if (!imagePreview) return;
    if (!fileEntry.file) return;

    return createFileUrl(fileEntry.file, setImageSrc);
  }, [fileEntry.file, createFileUrl, imagePreview]);

  return {
    ...fileEntry,

    ...(imagePreview &&
      imageSrc && {
        imageProps: {
          src: imageSrc,
          alt: fileEntry.file.name,
        } satisfies React.ImgHTMLAttributes<HTMLImageElement>,
      }),

    // Root `disabled` is intentionally NOT propagated here — disabled still allows pruning
    // already-accepted files. Root `readOnly` does block removal so the value is preserved.
    removeButtonProps: buttonProps({
      type: "button",
      disabled: readOnly,
      onClick: () => {
        if (readOnly) return;
        removeFileEntry(fileEntry.id);
      },
    }),
  };
}
