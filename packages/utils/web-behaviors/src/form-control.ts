/** @internal */
export const HIDDEN_INPUT_STYLE: Readonly<Record<string, string | number>> = {
  border: 0,
  clip: "rect(0 0 0 0)",
  height: "1px",
  margin: "-1px",
  overflow: "hidden",
  padding: 0,
  position: "absolute",
  whiteSpace: "nowrap",
  width: "1px",
};

/** @internal */
export interface HiddenInputAttrsOptions {
  readonly disabled?: boolean;
  readonly required?: boolean;
  readonly readOnly?: boolean;
  readonly name?: string;
  readonly form?: string;
}

/** @internal */
export interface HiddenInputAttrs {
  readonly "aria-hidden": "true";
  readonly tabIndex: -1;
  readonly disabled?: boolean;
  readonly required?: boolean;
  readonly readOnly?: boolean;
  readonly name?: string;
  readonly form?: string;
  readonly style: Readonly<Record<string, string | number>>;
}

/** @internal */
export function getHiddenInputAttrs(options: HiddenInputAttrsOptions = {}): HiddenInputAttrs {
  return {
    "aria-hidden": "true",
    tabIndex: -1,
    disabled: options.disabled,
    required: options.required,
    readOnly: options.readOnly,
    name: options.name,
    form: options.form,
    style: HIDDEN_INPUT_STYLE,
  };
}

/** @internal */
export function observeFormReset(element: Element | null, onReset: () => void): () => void {
  if (!element) return () => {};

  const form =
    ("form" in element && element.form instanceof HTMLFormElement ? element.form : null) ??
    element.closest("form");

  if (!form) return () => {};

  let disposed = false;

  const handleReset = () => {
    queueMicrotask(() => {
      if (!disposed) onReset();
    });
  };

  form.addEventListener("reset", handleReset);

  return () => {
    disposed = true;
    form.removeEventListener("reset", handleReset);
  };
}

/** @internal */
export function syncCheckboxIndeterminate(
  input: HTMLInputElement | null,
  indeterminate: boolean,
): void {
  if (!input) return;
  input.indeterminate = indeterminate;
}

/** @internal */
export function setNativeInputValue(
  input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null,
  value: string,
): boolean {
  if (!input) return false;

  const prototype =
    input instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : input instanceof HTMLSelectElement
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;

  const descriptor = Object.getOwnPropertyDescriptor(prototype, "value");

  if (descriptor?.set) {
    descriptor.set.call(input, value);
  } else {
    input.value = value;
  }

  input.dispatchEvent(new Event("input", { bubbles: true }));
  return true;
}

/** @internal */
export function clearNativeInput(
  input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null,
): boolean {
  return setNativeInputValue(input, "");
}

/** @internal */
export function syncFileInputFiles(
  input: HTMLInputElement | null,
  files: readonly File[],
): boolean {
  if (!input || typeof DataTransfer === "undefined") return false;

  const dataTransfer = new DataTransfer();

  for (const file of files) {
    dataTransfer.items.add(file);
  }

  input.files = dataTransfer.files;
  return true;
}

/** @internal */
export interface InvalidFormControlEventLike {
  readonly currentTarget: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  preventDefault(): void;
}

/** @internal */
export function handleHiddenControlInvalid(
  event: InvalidFormControlEventLike,
  focusFallback: () => void,
): void {
  event.preventDefault();

  const control = event.currentTarget;

  const firstInvalid =
    Array.from(control.form?.elements ?? []).find(
      (element) =>
        (element instanceof HTMLInputElement ||
          element instanceof HTMLSelectElement ||
          element instanceof HTMLTextAreaElement) &&
        element.willValidate &&
        !element.validity.valid,
    ) ?? control;

  if (firstInvalid === control) {
    focusFallback();
  }
}
