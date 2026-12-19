/** @internal */
export interface DragEventLike {
  readonly dataTransfer?: DataTransfer | null;
  preventDefault(): void;
  stopPropagation?(): void;
}

/** @internal */
export interface DropzoneDragTracker {
  readonly isDragging: () => boolean;
  onDragEnter(event: DragEventLike): boolean;
  onDragOver(event: DragEventLike): boolean;
  onDragLeave(event: DragEventLike): boolean;
  onDrop(event: DragEventLike): { readonly dragging: boolean; readonly files: File[] };
  reset(): boolean;
}

/** @internal */
export function extractFilesFromDataTransfer(
  dataTransfer: DataTransfer | null | undefined,
): File[] {
  if (!dataTransfer?.files) return [];
  return Array.from(dataTransfer.files);
}

/**
 * Tracks nested `dragenter` / `dragleave` depth so moving across child nodes
 * inside a dropzone never flickers `isDragging` off.
 *
 * @internal
 */
export function createDropzoneDragTracker(
  options: { readonly isDisabled?: () => boolean } = {},
): DropzoneDragTracker {
  let depth = 0;

  const isDisabled = () => Boolean(options.isDisabled?.());

  return {
    isDragging() {
      return depth > 0;
    },

    onDragEnter(event) {
      event.preventDefault();
      if (isDisabled()) return false;
      depth++;
      return depth > 0;
    },

    onDragOver(event) {
      event.preventDefault();
      if (isDisabled()) return false;
      return depth > 0;
    },

    onDragLeave(event) {
      event.preventDefault();

      if (isDisabled()) {
        depth = 0;
        return false;
      }

      depth = Math.max(0, depth - 1);
      return depth > 0;
    },

    onDrop(event) {
      event.preventDefault();
      depth = 0;

      if (isDisabled()) {
        return { dragging: false, files: [] };
      }

      return {
        dragging: false,
        files: extractFilesFromDataTransfer(event.dataTransfer),
      };
    },

    reset() {
      depth = 0;
      return false;
    },
  };
}

/**
 * Clears the input value before opening the native picker so selecting the
 * exact same file still fires a `change` event.
 *
 * @internal
 */
export function openFileInputPicker(input: HTMLInputElement | null): boolean {
  if (!input || input.disabled) return false;
  input.value = "";
  input.click();
  return true;
}
