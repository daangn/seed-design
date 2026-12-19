/** @internal */
export interface FileLike {
  readonly name: string;
  readonly size: number;
  readonly type?: string;
}

/** @internal */
export type FileUploadError =
  | "MAX_FILES"
  | "FILE_TOO_LARGE"
  | "FILE_TOO_SMALL"
  | "FILE_INVALID_TYPE"
  | (string & {});

/** @internal */
export type FileAcceptType = "image" | undefined;

/** @internal */
export interface SplitFileNameResult {
  readonly basename: string;
  readonly extension: string;
}

/** @internal */
export interface FileValidationRejection<TFile extends FileLike = FileLike> {
  readonly file: TFile;
  readonly errors: readonly FileUploadError[];
}

/** @internal */
export interface ValidateFilesOptions<TFile extends FileLike = FileLike> {
  readonly accept?: string | readonly string[];
  readonly maxFiles?: number;
  readonly currentCount?: number;
  readonly maxFileSize?: number;
  readonly minFileSize?: number;
  readonly validate?: (file: TFile) => readonly FileUploadError[] | null | undefined;
}

/** @internal */
export interface ValidateFilesResult<TFile extends FileLike = FileLike> {
  readonly accepted: readonly TFile[];
  readonly rejected: readonly FileValidationRejection<TFile>[];
}

// Image extension map sourced from mime-db (MIT license).
const IMAGE_EXTENSIONS: Readonly<Record<string, true>> = {
  exr: true,
  apng: true,
  avci: true,
  avcs: true,
  avif: true,
  bmp: true,
  dib: true,
  cgm: true,
  drle: true,
  dpx: true,
  emf: true,
  fits: true,
  g3: true,
  gif: true,
  heic: true,
  heics: true,
  heif: true,
  heifs: true,
  hej2: true,
  ief: true,
  jaii: true,
  jais: true,
  jls: true,
  jp2: true,
  jpg2: true,
  jpg: true,
  jpeg: true,
  jpe: true,
  jph: true,
  jhc: true,
  jpm: true,
  jpgm: true,
  jpx: true,
  jpf: true,
  jxl: true,
  jxr: true,
  jxra: true,
  jxrs: true,
  jxs: true,
  jxsc: true,
  jxsi: true,
  jxss: true,
  ktx: true,
  ktx2: true,
  jfif: true,
  png: true,
  sgi: true,
  svg: true,
  svgz: true,
  t38: true,
  tif: true,
  tiff: true,
  tfx: true,
  webp: true,
  wmf: true,
};

/** @internal */
export function parseAccept(accept: string | readonly string[] | undefined): string[] {
  if (!accept) return [];

  const raw = typeof accept === "string" ? accept.split(",") : accept;
  const parsed: string[] = [];

  for (const entry of raw) {
    const trimmed = entry.trim();
    if (trimmed.length > 0) parsed.push(trimmed);
  }

  return parsed;
}

/** @internal */
export function isImageAccept(pattern: string): boolean {
  const normalized = pattern.trim().toLowerCase();
  if (normalized.startsWith("image/")) return true;
  if (normalized.startsWith(".")) return IMAGE_EXTENSIONS[normalized.slice(1)] === true;
  return false;
}

/** @internal */
export function getFileAcceptType(accept: string | readonly string[] | undefined): FileAcceptType {
  const patterns = parseAccept(accept);
  if (patterns.length === 0) return undefined;
  return patterns.every(isImageAccept) ? "image" : undefined;
}

/** @internal */
export function matchesAccept(
  file: Pick<FileLike, "name" | "type">,
  accept: string | readonly string[] | undefined,
): boolean {
  const patterns = parseAccept(accept);
  if (patterns.length === 0) return true;

  const fileName = file.name.toLowerCase();
  const fileType = (file.type ?? "").toLowerCase();

  return patterns.some((pattern) => {
    const normalized = pattern.toLowerCase();
    if (normalized === "*" || normalized === "*/*") return true;
    if (normalized.startsWith(".")) return fileName.endsWith(normalized);

    if (normalized.includes("*")) {
      const [typePrefix] = normalized.split("/");
      return fileType.startsWith(`${typePrefix}/`);
    }

    return fileType === normalized;
  });
}

/**
 * Splits a filename into basename and extension, preserving leading dotfiles
 * (e.g. `".gitignore"` has basename `".gitignore"` and empty extension).
 *
 * @internal
 */
export function splitFileName(name: string): SplitFileNameResult {
  if (!name) return { basename: "", extension: "" };

  const lastDot = name.lastIndexOf(".");
  if (lastDot <= 0) return { basename: name, extension: "" };

  return {
    basename: name.slice(0, lastDot),
    extension: name.slice(lastDot),
  };
}

/** @internal */
export function validateFiles<TFile extends FileLike>(
  files: readonly TFile[],
  options: ValidateFilesOptions<TFile> = {},
): ValidateFilesResult<TFile> {
  const {
    accept,
    maxFiles = 1,
    currentCount = 0,
    maxFileSize = Number.POSITIVE_INFINITY,
    minFileSize = 0,
    validate,
  } = options;

  const accepted: TFile[] = [];
  const rejected: FileValidationRejection<TFile>[] = [];

  const isSingleReplace = maxFiles === 1;
  let addedCount = 0;

  for (const file of files) {
    const errors: FileUploadError[] = [];

    if (isSingleReplace) {
      if (addedCount >= 1) {
        errors.push("MAX_FILES");
      }
    } else if (currentCount + addedCount >= maxFiles) {
      errors.push("MAX_FILES");
    }

    if (!matchesAccept(file, accept)) {
      errors.push("FILE_INVALID_TYPE");
    }

    if (file.size > maxFileSize) {
      errors.push("FILE_TOO_LARGE");
    }

    if (file.size < minFileSize) {
      errors.push("FILE_TOO_SMALL");
    }

    if (validate) {
      const customErrors = validate(file);

      if (customErrors && customErrors.length > 0) {
        errors.push(...customErrors);
      }
    }

    if (errors.length > 0) {
      rejected.push({ file, errors });
    } else {
      accepted.push(file);
      addedCount++;
    }
  }

  return { accepted, rejected };
}
