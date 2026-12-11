import {
  createContext,
  createElement,
  memo,
  useContext,
  type Provider,
  type ProviderProps,
} from "@lynx-js/react";
import type { FileUploadDependencies, UseFileUploadReturn } from "./useFileUpload.js";
import type { UseFileUploadItemReturn } from "./useFileUploadItem.js";

export interface UseFileUploadContext extends UseFileUploadReturn {}

const FileUploadContext = createContext<UseFileUploadContext | null>(null);
const DependenciesContext = createContext<FileUploadDependencies | null>(null);

/** `useFileUpload` 결과와 그 `dependencies`를 하위 요소에 제공합니다. */
export const FileUploadProvider: Provider<UseFileUploadContext | null> = memo(
  function FileUploadProvider({ value, children }: ProviderProps<UseFileUploadContext | null>) {
    return createElement(
      FileUploadContext.Provider,
      { value },
      createElement(DependenciesContext.Provider, { value: value?.dependencies ?? null }, children),
    );
  },
);

/**
 * `useFileUpload`의 `dependencies`를 읽습니다. 첨부 항목 상태가 바뀌어도 렌더링되지 않으므로
 * 첨부 목록 전체가 필요하지 않은 요소는 `useFileUploadContext` 대신 이 훅을 씁니다.
 * `FileUploadRoot` 안에서 호출합니다.
 */
export function useFileUploadDependencies(): FileUploadDependencies {
  const context = useContext(DependenciesContext);
  if (!context) throw new Error("useFileUploadDependencies must be used within a FileUploadRoot");
  return context;
}

/**
 * `FileUploadRoot`가 내려준 `useFileUpload` 결과를 하위 요소에서 읽습니다.
 * 첨부 항목 상태가 바뀔 때마다 렌더링되므로 목록 전체가 필요하지 않으면 `useFileUploadDependencies`를 씁니다.
 * `strict: false`이면 Provider 밖에서 `null`을 반환합니다.
 */
export function useFileUploadContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? UseFileUploadContext | null : UseFileUploadContext {
  const context = useContext(FileUploadContext);

  if (!context && strict) {
    throw new Error("useFileUploadContext must be used within a FileUploadRoot");
  }

  return context as UseFileUploadContext;
}

export type FileUploadItemContext = UseFileUploadItemReturn;

const ItemContext = createContext<FileUploadItemContext | null>(null);

/** item 파트(`ItemName`·`ItemImage` 등)에 `useFileUploadItem` 결과를 제공합니다. */
export const FileUploadItemProvider: Provider<FileUploadItemContext | null> = ItemContext.Provider;

/**
 * `FileUploadItemProvider`가 내려준 item 상태를 읽습니다.
 * `strict: false`이면 Provider 밖에서 `null`을 반환합니다.
 */
export function useFileUploadItemContext<T extends boolean | undefined = true>({
  strict = true,
}: {
  strict?: T;
} = {}): T extends false ? FileUploadItemContext | null : FileUploadItemContext {
  const context = useContext(ItemContext);

  if (!context && strict) {
    throw new Error("useFileUploadItemContext must be used within a FileUploadItemProvider");
  }

  return context as FileUploadItemContext;
}
