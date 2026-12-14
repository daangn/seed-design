import { useCallback, useMemo, useRef, type RefObject } from "@lynx-js/react";
import type { IntrinsicElements, NodesRef } from "@lynx-js/types";
import { textFieldPrimitive } from "@seed-design/headless-core";
import { useFieldContext } from "@seed-design/lynx-react-field";
import { textFieldParts } from "./textFieldParts.js";

type ViewProps = IntrinsicElements["view"];

export interface UseTextFieldProps {
  value?: string;

  /**
   * @default ""
   */
  defaultValue?: string;

  /**
   * native 입력으로 값이 바뀌면 호출됩니다. 현재 값과 같으면 호출하지 않습니다.
   * controlled에서는 부모가 다른 값으로 바꿔 commit하면 native 입력도 그 값으로 되돌립니다.
   */
  onValueChange?: (value: string) => void;

  /**
   * `FieldRoot` 안에서 생략하면 Field 값을 따릅니다.
   * @default false
   */
  required?: boolean;

  /**
   * `FieldRoot` 안에서 생략하면 Field 값을 따릅니다. 값 변경과 키보드 회피 등록을 막습니다.
   * @default false
   */
  disabled?: boolean;

  /**
   * `FieldRoot` 안에서 생략하면 Field 값을 따릅니다.
   * 입력 파트가 native 입력 대신 `<text>`를 렌더링해 focus·selection·편집 메뉴를 없앱니다.
   * @default false
   */
  readOnly?: boolean;

  /**
   * `FieldRoot` 안에서 생략하면 Field 값을 따릅니다.
   * @default false
   */
  invalid?: boolean;

  /** 입력 파트의 native `name`으로 전달됩니다. */
  name?: string;

  /**
   * native 입력이 받을 UTF-16 길이 상한입니다. `useTextFieldWithGraphemes`가 grapheme 최대 개수에
   * 도달한 값에서 계산해 넘기며, 범위 선택 교체·composition 중에는 적용하지 않습니다.
   * 입력 파트의 `maxlength`를 함께 지정하면 더 작은 값을 씁니다.
   */
  nativeInsertionMaxLength?: number;
}

export interface UseTextFieldReturn {
  /** `TextFieldRoot`가 렌더링한 native `<view>`의 ref입니다. 키보드 회피의 입력 영역으로 측정됩니다. */
  rootRef: RefObject<NodesRef | null>;
  value: string;
  /** `value`를 받았는지 여부입니다. 입력 파트가 부모의 commit 값으로 native 값을 되돌릴지 판단합니다. */
  controlled: boolean;
  nativeInsertionMaxLength?: number;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
  invalid: boolean;
  name?: string;
  /** 입력 파트가 알린 focus 상태입니다. 같은 `FieldRoot` 안의 다른 입력이 가진 focus는 포함하지 않습니다. */
  focused: boolean;
  /** uncontrolled 값을 갱신하고 값이 바뀌었으면 `onValueChange`를 호출합니다. 같은 함수가 유지됩니다. */
  setValue: (value: string) => void;
  /** focus 상태를 갱신하고 `FieldRoot`에도 알립니다. 같은 함수가 유지됩니다. */
  setFocused: (focused: boolean) => void;
  /**
   * 입력 파트가 Root 탭에서 호출할 focus 함수를 등록하고, 등록을 해제하는 함수를 받습니다.
   * `useTextField` 밖에서 직접 만든 상태에서는 생략할 수 있으며, 이때 Root 탭은 입력을 focus하지 않습니다.
   */
  registerInputFocus?: (focus: () => void) => () => void;
}

/** `TextFieldRoot`의 native `<view>`에 펼치는 props입니다. */
export interface TextFieldRootNativeProps {
  /**
   * Root를 탭해도 다른 입력의 focus를 해제하지 않습니다. 자식에게 상속되므로 입력 파트는 `false`를 명시합니다.
   */
  "ignore-focus": boolean;
  /** disabled·readOnly가 아니고 focus되지 않았으면 등록된 입력 파트를 focus합니다. */
  bindtap: NonNullable<ViewProps["bindtap"]>;
}

/**
 * @platform Lynx
 *
 * TextField의 값·상태와 Root native ref를 만듭니다. native 입력 연결은 `useTextFieldInput`이 맡습니다.
 *
 * React `@seed-design/react-text-field`와의 차이:
 * - `FieldRoot` 안에서는 생략한 `required`·`disabled`·`readOnly`·`invalid`를 `inheritField`로 Field에서 읽고
 *   focus 상태를 Field에 알립니다.
 * - `stateProps`·`rootProps` 같은 DOM data/aria 속성과 hover·active·focus-visible 상태가 없습니다.
 * - Lynx native 입력은 value attribute가 없으므로 controlled 값은 `setValue` UI method로 맞춥니다.
 * - Root 어디를 탭해도 입력이 focus되도록 `rootProps`를 Root native view에 펼칩니다.
 */
export function useTextField(props: UseTextFieldProps = {}): UseTextFieldReturn & {
  /** Root native `<view>`에 펼칩니다. 소비자의 `bindtap`과 합성하고, 소비자의 `ignore-focus`가 우선합니다. */
  rootProps: TextFieldRootNativeProps;
} {
  const { nativeInsertionMaxLength, name } = props;

  const fieldContext = useFieldContext({ strict: false });
  const rootRef = useRef<NodesRef | null>(null);

  const { api, state, options } = textFieldParts.useRoot({
    value: props.value,
    defaultValue: props.defaultValue,
    onValueChange: props.onValueChange,
    required: props.required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    invalid: props.invalid,
    field: fieldContext,
  });

  const { value, focused, required, disabled, readOnly, invalid } =
    textFieldPrimitive.definition.slots.root(state, options);

  const controlled = props.value !== undefined;
  const fieldContextRef = useRef(fieldContext);
  fieldContextRef.current = fieldContext;

  const setFocused = useCallback(
    (nextFocused: boolean) => {
      "background only";

      api.setFocused(nextFocused);
      fieldContextRef.current?.setFocused(nextFocused);
    },
    [api],
  );

  const setValue = useCallback(
    (nextValue: string) => {
      "background only";

      api.setValue(nextValue);
    },
    [api],
  );

  const inputFocusRef = useRef<(() => void) | null>(null);

  const registerInputFocus = useCallback((focus: () => void) => {
    inputFocusRef.current = focus;

    return () => {
      if (inputFocusRef.current === focus) inputFocusRef.current = null;
    };
  }, []);

  // Taps on the input bubble to Root, providing fallback focus on devices where native tap does not focus.
  const handleRootTap = useCallback(() => {
    "background only";

    if (disabled || readOnly || focused) return;
    inputFocusRef.current?.();
  }, [disabled, readOnly, focused]);

  const rootProps = useMemo<TextFieldRootNativeProps>(
    () => ({ "ignore-focus": true, bindtap: handleRootTap }),
    [handleRootTap],
  );

  return useMemo(
    () => ({
      rootRef,
      value,
      controlled,
      nativeInsertionMaxLength,
      required,
      disabled,
      readOnly,
      invalid,
      name,
      focused,
      setValue,
      setFocused,
      registerInputFocus,
      rootProps,
    }),
    [
      value,
      controlled,
      nativeInsertionMaxLength,
      required,
      disabled,
      readOnly,
      invalid,
      name,
      focused,
      setValue,
      setFocused,
      registerInputFocus,
      rootProps,
    ],
  );
}
