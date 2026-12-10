import { createContext, type ReactNode, useContext } from "react";
import type { GetItemPropsReturn } from "./useSelect";

export interface UseSelectItemContext extends GetItemPropsReturn {
  /**
   * 항목의 표시 라벨입니다. `SelectItem`이 자신의 props에서 루트 레지스트리를 거치지 않고
   * 바로 전달하므로, 스타일 레이어의 `ItemLabel`이 기본 children으로 렌더링할 수 있습니다.
   */
  label?: ReactNode;
  /**
   * 항목의 아이콘입니다. `label`과 같은 방식으로 바로 전달되며, 스타일 레이어의
   * `ItemPrefixIcon`은 아이콘을 따로 받지 않고 여기에서 읽습니다.
   */
  icon?: ReactNode;
}

const SelectItemContext = createContext<UseSelectItemContext | null>(null);

/** @internal */
export const SelectItemProvider = SelectItemContext.Provider;

export function useSelectItemContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseSelectItemContext | null : UseSelectItemContext {
  const context = useContext(SelectItemContext);

  if (!context && strict) {
    throw new Error("useSelectItemContext must be used within a SelectItem");
  }

  return context as UseSelectItemContext;
}
