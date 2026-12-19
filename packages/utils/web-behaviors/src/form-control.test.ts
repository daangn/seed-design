import { describe, expect, it, mock } from "bun:test";
import {
  clearNativeInput,
  getHiddenInputAttrs,
  handleHiddenControlInvalid,
  HIDDEN_INPUT_STYLE,
  observeFormReset,
  setNativeInputValue,
  syncCheckboxIndeterminate,
} from "./form-control";

describe("form-control", () => {
  it("produces visually hidden input attributes", () => {
    expect(getHiddenInputAttrs({ name: "agree", disabled: true })).toEqual({
      "aria-hidden": "true",
      tabIndex: -1,
      disabled: true,
      required: undefined,
      readOnly: undefined,
      name: "agree",
      form: undefined,
      style: HIDDEN_INPUT_STYLE,
    });
  });

  it("observes form reset asynchronously and stops after cleanup", async () => {
    const form = document.createElement("form");
    const input = document.createElement("input");
    form.appendChild(input);
    document.body.appendChild(form);

    const onReset = mock();
    const cleanup = observeFormReset(input, onReset);

    form.reset();
    await Promise.resolve();
    expect(onReset).toHaveBeenCalledTimes(1);

    cleanup();
    form.reset();
    await Promise.resolve();
    expect(onReset).toHaveBeenCalledTimes(1);
    form.remove();
  });

  it("syncs checkbox indeterminate and sets/clears native input value with bubbling input event", () => {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    syncCheckboxIndeterminate(checkbox, true);
    expect(checkbox.indeterminate).toBe(true);

    const text = document.createElement("input");
    const onInput = mock();
    text.addEventListener("input", onInput);

    expect(setNativeInputValue(text, "hello")).toBe(true);
    expect(text.value).toBe("hello");
    expect(onInput).toHaveBeenCalledTimes(1);

    expect(clearNativeInput(text)).toBe(true);
    expect(text.value).toBe("");
    expect(onInput).toHaveBeenCalledTimes(2);
  });

  it("forwards invalid focus only for the first invalid form control", () => {
    const form = document.createElement("form");
    const first = document.createElement("input");
    first.required = true;
    const second = document.createElement("select");
    second.required = true;
    form.append(first, second);
    document.body.appendChild(form);

    const preventDefault = mock();
    const focusFallback = mock();

    handleHiddenControlInvalid({ currentTarget: second, preventDefault }, focusFallback);
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(focusFallback).not.toHaveBeenCalled();

    handleHiddenControlInvalid({ currentTarget: first, preventDefault }, focusFallback);
    expect(focusFallback).toHaveBeenCalledTimes(1);
    form.remove();
  });
});
