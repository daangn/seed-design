// The image extension set is sourced from mime-db (https://github.com/jshttp/mime-db).
// Used under the MIT License: https://opensource.org/licenses/MIT

import {
  attachmentItemRemoveButtonSlotState,
  attachmentListApi,
  attachmentRootSlotState,
  isAttachmentAddLocked,
  resolveAttachmentMax,
  type AttachmentRootSlotState,
  type AttachmentStatusDetails,
} from "./attachment";
import { createValue } from "./behaviors";
import { primitive } from "./compose";
import type { FieldStateInput } from "./field";

/**
 * What core reads from a platform file. The platform keeps its own file type, such as a DOM `File`
 * or a native file, and core passes it through.
 * @internal
 */
export interface FileLike {
  name: string;
  /** MIME type. Empty when unknown. */
  type: string;
  /** Bytes. */
  size: number;
}

/** @internal */
export type FileUploadError =
  | "FILE_TOO_LARGE"
  | "FILE_TOO_SMALL"
  | "TOO_MANY_FILES"
  | "INVALID_TYPE"
  | (string & {});

/** @internal */
export interface FileUploadRejection<F extends FileLike = FileLike> {
  file: F;
  errors: FileUploadError[];
}

/** @internal */
export type FileUploadEntry<F extends FileLike = FileLike> = {
  id: string;
  file: F;
} & AttachmentStatusDetails;

/** @internal */
export type FileAcceptType = "image" | undefined;

/** @internal */
export interface FileValidationOptions<F extends FileLike = FileLike> {
  /** MIME types (`image/png`, `image/*`) or extensions (`.pdf`), comma-separated or as an array. */
  accept?: string | readonly string[];
  /** Clamped to at least 1. @default 1 */
  maxFiles?: number;
  /** @default Infinity */
  maxFileSize?: number;
  /** @default 0 */
  minFileSize?: number;
  /** Extra errors for a file, or `null` when it passes. */
  validate?: (file: F) => FileUploadError[] | null;
}

/** @internal */
export interface FileValidationResult<F extends FileLike = FileLike> {
  accepted: F[];
  rejected: FileUploadRejection<F>[];
}

const IMAGE_EXTENSIONS = /*#__PURE__*/ new Set([
  "exr",
  "apng",
  "avci",
  "avcs",
  "avif",
  "bmp",
  "dib",
  "cgm",
  "drle",
  "dpx",
  "emf",
  "fits",
  "g3",
  "gif",
  "heic",
  "heics",
  "heif",
  "heifs",
  "hej2",
  "ief",
  "jaii",
  "jais",
  "jls",
  "jp2",
  "jpg2",
  "jpg",
  "jpeg",
  "jpe",
  "jph",
  "jhc",
  "jpm",
  "jpgm",
  "jpx",
  "jpf",
  "jxl",
  "jxr",
  "jxra",
  "jxrs",
  "jxs",
  "jxsc",
  "jxsi",
  "jxss",
  "ktx",
  "ktx2",
  "jfif",
  "png",
  "sgi",
  "svg",
  "svgz",
  "t38",
  "tif",
  "tiff",
  "tfx",
  "webp",
  "wmf",
]);

function parseAccept(accept: string | readonly string[] | undefined): string[] {
  if (accept === undefined) return [];

  return (typeof accept === "string" ? accept.split(",") : accept)
    .map((pattern) => pattern.trim().toLowerCase())
    .filter((pattern) => pattern !== "");
}

function matchesPattern(file: Pick<FileLike, "name" | "type">, pattern: string): boolean {
  if (pattern.startsWith(".")) return file.name.toLowerCase().endsWith(pattern);
  const type = file.type.toLowerCase();
  if (pattern.includes("*")) return type.startsWith(`${pattern.split("/")[0]}/`);
  return type === pattern;
}

/**
 * Whether `file` matches one of the `accept` patterns, ignoring case. Empty patterns are ignored,
 * and no pattern accepts every file.
 * @internal
 */
export function matchesAccept(
  file: Pick<FileLike, "name" | "type">,
  accept: string | readonly string[] | undefined,
): boolean {
  const patterns = parseAccept(accept);
  return patterns.length === 0 || patterns.some((pattern) => matchesPattern(file, pattern));
}

/**
 * `"image"` when `accept` has a pattern and every pattern is an image MIME type or extension.
 * @internal
 */
export function getFileAcceptType(accept: string | readonly string[] | undefined): FileAcceptType {
  const patterns = parseAccept(accept);

  const isImage = (pattern: string) =>
    pattern.startsWith("image/") ||
    (pattern.startsWith(".") && IMAGE_EXTENSIONS.has(pattern.slice(1)));

  return patterns.length > 0 && patterns.every(isImage) ? "image" : undefined;
}

/**
 * Checks `files` in order. A file collects every error that applies to it, and only accepted files
 * take the room left under `maxFiles`, so `TOO_MANY_FILES` starts at the first file past it.
 * `count` is how many held entries the files join: pass 0 when they replace the held entries.
 * @internal
 */
export function validateFiles<F extends FileLike>(
  files: readonly F[],
  options: FileValidationOptions<F>,
  count: number,
): FileValidationResult<F> {
  const maxFiles = resolveAttachmentMax(options.maxFiles);
  const maxFileSize = options.maxFileSize ?? Number.POSITIVE_INFINITY;
  const minFileSize = options.minFileSize ?? 0;
  const accepted: F[] = [];
  const rejected: FileUploadRejection<F>[] = [];

  for (const file of files) {
    const errors: FileUploadError[] = [];
    if (count + accepted.length >= maxFiles) errors.push("TOO_MANY_FILES");

    if (!matchesAccept(file, options.accept)) errors.push("INVALID_TYPE");
    if (file.size > maxFileSize) errors.push("FILE_TOO_LARGE");
    if (file.size < minFileSize) errors.push("FILE_TOO_SMALL");
    const custom = options.validate?.(file);
    if (custom) errors.push(...custom);

    if (errors.length > 0) rejected.push({ file, errors });
    else accepted.push(file);
  }

  return { accepted, rejected };
}

/** @internal */
export interface FileUploadPrimitiveOptions<F extends FileLike = FileLike>
  extends FieldStateInput, FileValidationOptions<F> {
  acceptedFileEntries?: FileUploadEntry<F>[];
  defaultAcceptedFileEntries?: FileUploadEntry<F>[];
  onAcceptedFileEntriesChange?: (entries: FileUploadEntry<F>[]) => void;
  /** Called after the list changes, with the new entries. */
  onFileAccept?: (
    entries: FileUploadEntry<F>[],
    helpers: { updateFileEntryStatus: (id: string, details: AttachmentStatusDetails) => void },
  ) => void;
  /** Called after `onFileAccept`. */
  onFileReject?: (rejections: FileUploadRejection<F>[]) => void;
}

/** @internal */
export interface FileUploadPrimitiveState<F extends FileLike = FileLike> {
  acceptedFileEntries: FileUploadEntry<F>[];
}

/** @internal */
export interface FileUploadRootSlotState extends AttachmentRootSlotState {
  /** `max` is over 1. */
  multiple: boolean;
  acceptType: FileAcceptType;
}

/**
 * Builds a file upload primitive over the platform's file type.
 * @internal
 */
export function createFileUploadPrimitive<F extends FileLike = FileLike>() {
  type Options = FileUploadPrimitiveOptions<F>;
  const maxOf = (options: Options) => resolveAttachmentMax(options.maxFiles);

  return primitive<Options>("file-upload")
    .use(createValue("acceptedFileEntries", { fallback: [] as FileUploadEntry<F>[] }))
    .define({
      api: ({ acceptedFileEntries: entries }, context) => {
        const list = attachmentListApi(entries, context.options);
        let sequence = 0;

        return {
          /**
           * Blocked by `disabled` and `readOnly`. Validates `files` and adds the accepted ones as
           * `"pending"` entries; in single mode the accepted file replaces the held entry. Returns
           * whether a file was accepted.
           */
          addFiles: (files: readonly F[]) => {
            const options = context.options();
            if (isAttachmentAddLocked(options)) return false;
            const single = maxOf(options) === 1;
            const current = entries.get();
            const result = validateFiles(files, options, single ? 0 : current.length);

            const added = result.accepted.map((file): FileUploadEntry<F> => ({
              id: `file-${Date.now()}-${++sequence}`,
              file,
              status: "pending",
            }));

            if (added.length > 0) {
              entries.set(single ? added : [...current, ...added]);
              options.onFileAccept?.(added, { updateFileEntryStatus: list.updateStatus });
            }

            if (result.rejected.length > 0) options.onFileReject?.(result.rejected);
            return added.length > 0;
          },
          removeFileEntry: list.remove,
          clearFileEntries: list.clear,
          reorderFileEntry: list.move,
          updateFileEntryStatus: list.updateStatus,
        };
      },
      slots: {
        root: (state, options): FileUploadRootSlotState => {
          const max = maxOf(options);

          return {
            ...attachmentRootSlotState(options, state.acceptedFileEntries.length, max),
            multiple: max > 1,
            acceptType: getFileAcceptType(options.accept),
          };
        },
        itemRemoveButton: (_state, options) => attachmentItemRemoveButtonSlotState(options),
      },
    });
}

/** @internal */
export const fileUploadPrimitive = /*#__PURE__*/ createFileUploadPrimitive();
