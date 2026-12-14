import { createValue } from "./behaviors";
import { primitive } from "./compose";
import { createFocused, inheritField, type FieldStateInput } from "./field";

/**
 * Splits a value into graphemes, the units a user sees as one character.
 * @internal
 */
export type GraphemeSplitter = (value: string) => string[];

/**
 * Wraps `splitGraphemes` so it returns the same array while the value stays the same. Create one per
 * text field: a shared one would hand one array to every field that holds the same value.
 * @internal
 */
export function cacheGraphemes(splitGraphemes: GraphemeSplitter): GraphemeSplitter {
  let cachedValue: string | undefined;
  let cachedGraphemes: string[] = [];

  return (value) => {
    if (value !== cachedValue) {
      cachedValue = value;
      cachedGraphemes = splitGraphemes(value);
    }

    return cachedGraphemes;
  };
}

/** @internal */
export interface GraphemeCount {
  count: number;
  /** `count` is over the max. Always `false` without a max. */
  exceeded: boolean;
  /** Graphemes left until the max, never negative. `Infinity` without a max. */
  remaining: number;
}

/** @internal */
export interface ResolvedGraphemes extends GraphemeCount {
  graphemes: string[];
  /** The first `maxGraphemeCount` graphemes; `graphemes` itself without a max. */
  slicedGraphemes: string[];
  slicedValue: string;
}

function countGraphemes(count: number, max: number | undefined): GraphemeCount {
  if (max === undefined) return { count, exceeded: false, remaining: Number.POSITIVE_INFINITY };
  return { count, exceeded: count > max, remaining: Math.max(0, max - count) };
}

/** @internal */
export function resolveGraphemes(
  value: string,
  splitGraphemes: GraphemeSplitter,
  maxGraphemeCount?: number,
): ResolvedGraphemes {
  const graphemes = splitGraphemes(value);

  const slicedGraphemes =
    maxGraphemeCount === undefined ? graphemes : graphemes.slice(0, maxGraphemeCount);

  return {
    ...countGraphemes(graphemes.length, maxGraphemeCount),
    graphemes,
    slicedGraphemes,
    slicedValue: slicedGraphemes.join(""),
  };
}

/** @internal */
export interface TextFieldPrimitiveOptions extends FieldStateInput {
  value?: string;
  /** @default "" */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The enclosing Field, merged with the own flags through `inheritField`. Pass a stable object. */
  field?: FieldStateInput | null;
  /** The max the `characterCount` slot measures against. */
  maxGraphemeCount?: number;
  /** Required to read the `characterCount` slot, which calls it on every read. */
  splitGraphemes?: GraphemeSplitter;
}

/** @internal */
export interface TextFieldPrimitiveState {
  value: string;
  /** Whether the own input holds focus. Focus elsewhere in the Field does not count. */
  focused: boolean;
}

/** @internal */
export interface TextFieldSlotState extends Required<FieldStateInput> {
  value: string;
  empty: boolean;
  focused: boolean;
}

/** @internal */
export interface TextFieldClearButtonSlotState {
  /** `true` while `disabled` or `readOnly`. */
  disabled: boolean;
}

const slotState = (
  state: TextFieldPrimitiveState,
  options: TextFieldPrimitiveOptions,
): TextFieldSlotState => ({
  ...inheritField(options.field, options),
  value: state.value,
  empty: state.value === "",
  focused: state.focused,
});

/** @internal */
export const textFieldPrimitive = /*#__PURE__*/ (() =>
  primitive<TextFieldPrimitiveOptions>("text-field")
    .use(createValue("value", { fallback: "" }))
    .use(createFocused<TextFieldPrimitiveOptions>())
    .define({
      api: ({ value, focused }) => ({
        /**
         * Native input path. Skips a value equal to the current one and ignores `disabled` and
         * `readOnly`, which the platform input enforces.
         */
        setValue: value.set,
        setFocused: focused.set,
      }),
      slots: {
        root: slotState,
        input: slotState,
        clearButton: (state, options): TextFieldClearButtonSlotState => {
          const { disabled, readOnly } = slotState(state, options);
          return { disabled: disabled || readOnly };
        },
        /**
         * Whether the native input stops insertion at the max is platform input handling; both
         * platforms read `remaining` and `exceeded` from here.
         */
        characterCount: (state, options): GraphemeCount => {
          const { splitGraphemes, maxGraphemeCount } = options;

          if (!splitGraphemes) {
            throw new Error("TextField: splitGraphemes is required to count graphemes.");
          }

          return countGraphemes(splitGraphemes(state.value).length, maxGraphemeCount);
        },
      },
    }))();
