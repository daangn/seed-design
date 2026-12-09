import { createSelection, selectedKeys } from "./behaviors";
import { primitive } from "./compose";

export interface AccordionPrimitiveOptions {
  values?: string[];
  defaultValues?: string[];
  onValuesChange?: (values: string[]) => void;
  disabled?: boolean;
  multiple?: boolean;
}

export interface AccordionPrimitiveState {
  /** 받은 그대로의 값. single 모드에서는 첫 값만 열린 것으로 본다. */
  values: string[];
}

export interface AccordionRootSlotState {
  /** 열린 item 값. single 모드에서는 최대 한 개다. */
  values: string[];
  disabled: boolean;
  multiple: boolean;
}

export interface AccordionItemSlotState {
  open: boolean;
}

export const accordionPrimitive = primitive<AccordionPrimitiveOptions>("accordion")
  .use(
    createSelection("values", {
      multiple: (options) => options.multiple ?? false,
      // 사용자 입력 경로만 막는다. item disabled는 각 어댑터가 막는다.
      locked: (options) => options.disabled ?? false,
    }),
  )
  .define({
    api: ({ values }) => ({
      /** 프로그램 경로. disabled를 확인하지 않는다. 이미 열려 있으면 `false`를 반환한다. */
      open: values.select,
      /** 프로그램 경로. disabled를 확인하지 않는다. 이미 닫혀 있으면 `false`를 반환한다. */
      close: values.deselect,
      /** 사용자 입력 경로. root가 disabled이면 바꾸지 않는다. */
      toggle: values.toggle,
    }),
    slots: {
      root: (state, options): AccordionRootSlotState => ({
        values: selectedKeys(state.values, options.multiple ?? false),
        disabled: options.disabled ?? false,
        multiple: options.multiple ?? false,
      }),
      /** keyed slot. item은 이 값만 구독하면 다른 item의 열림 변경에 다시 렌더링되지 않는다. */
      item: (state, options, value): AccordionItemSlotState => ({
        open: selectedKeys(state.values, options.multiple ?? false).includes(value),
      }),
    },
  });
