import { createContext, useContext, type Provider } from "@lynx-js/react";

export interface UseDialogContext {
  /** Root의 `skipAnimation` 값입니다. `true`이면 하위 부품의 `transition`을 끕니다. */
  skipAnimation: boolean;
  /** Root의 `forceMount` 값입니다. */
  forceMount: boolean;
  /** 열림 상태를 바꾸고 `onOpenChange`를 호출합니다. `open`을 제어하면 `onOpenChange`만 호출합니다. */
  setOpen: (open: boolean) => void;
}

const DialogContext = createContext<UseDialogContext | null>(null);

export const DialogProvider: Provider<UseDialogContext | null> = DialogContext.Provider;

/**
 * DialogRoot가 내려준 `skipAnimation`·`forceMount`·`setOpen`을 하위 요소에서 읽습니다.
 * `strict: false`이면 Provider 밖에서 `null`을 반환합니다.
 */
export function useDialogContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseDialogContext | null : UseDialogContext {
  const context = useContext(DialogContext);
  if (!context && strict) {
    throw new Error("useDialogContext must be used within a DialogRoot");
  }
  return context as UseDialogContext;
}
