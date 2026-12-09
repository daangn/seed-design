// headless-core의 React 어댑터. 상태만 연결하고 DOM 속성·이벤트는 각 컴포넌트 훅이 만든다.

import type { Primitive, PrimitiveInstance } from "@seed-design/headless-core";
import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";

// React 18은 서버 렌더링에서 useLayoutEffect를 경고한다.
const useIsomorphicLayoutEffect = typeof document === "undefined" ? useEffect : useLayoutEffect;

export interface UsePrimitiveReturn<Options, State, Api> {
  instance: PrimitiveInstance<Options, State, Api>;
  api: Api;
  /** controlled 값을 덮은 이번 렌더의 상태. */
  state: State;
}

export function usePrimitive<Options, State extends object, Api, Slots, Details>(
  primitive: Primitive<Options, State, Api, Slots, Details>,
  options: Options,
): UsePrimitiveReturn<Options, State, Api> {
  const [instance] = useState(() => primitive.create(options));
  useSyncExternalStore(instance.subscribe, instance.version, instance.version);

  // 렌더 중에는 인스턴스를 바꾸지 않는다. 버려지는 렌더가 핸들러의 옵션을 바꾸지 않게 commit 뒤에 넘긴다.
  useIsomorphicLayoutEffect(() => {
    instance.setOptions(options);
    instance.syncControlled();
  });

  return { instance, api: instance.api, state: instance.resolve(options) };
}
