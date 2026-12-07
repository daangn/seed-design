import { act } from "@lynx-js/react/testing-library";
import { beforeEach, rs } from "@rstest/core";

interface UiMethodCall {
  method: string;
  params?: { value?: string };
}

/**
 * native `<input>`·`<textarea>`의 UI method(`focus`·`setValue` 등) 호출을 기록한다.
 * testing-library의 `NodesRef.invoke`는 구현되지 않아 throw하므로, 기기처럼 호출만 남기고 결과 callback은 부르지 않는다.
 * 테스트 파일 최상위에서 호출한다. 반환한 배열은 테스트마다 비운다.
 */
export function recordUiMethodCalls() {
  const calls: UiMethodCall[] = [];
  beforeEach(() => {
    calls.length = 0;
    const nodesRefPrototype = Object.getPrototypeOf(
      (
        lynx.createSelectorQuery() as unknown as { selectUniqueID(id: number): object }
      ).selectUniqueID(0),
    );
    rs.spyOn(nodesRefPrototype, "invoke").mockImplementation((call) => {
      calls.push(call as UiMethodCall);
      return { exec: () => {} };
    });
  });
  return calls;
}

/**
 * native 이벤트(`input`·`focus`·`blur`·`confirm`·`tap` 등)를 `detail`과 함께 보낸다.
 * testing-library의 `fireEvent`는 `<input>`·`<textarea>`(jsdom의 HTMLInputElement 등)를 받지 않아 직접 dispatch한다.
 */
export function fireNativeEvent(element: Element, eventName: string, detail: object = {}) {
  globalThis.lynxTestingEnv.switchToBackgroundThread();
  const event = new Event(`bindEvent:${eventName}`, { bubbles: true });
  Object.assign(event, { eventType: "bindEvent", eventName, detail });
  act(() => {
    element.dispatchEvent(event);
  });
}

/** 커서를 끝에 둔 채 입력 전체 값이 `value`가 된 `input` 이벤트를 보낸다. */
export function fireInput(element: Element, value: string) {
  fireNativeEvent(element, "input", {
    value,
    selectionStart: value.length,
    selectionEnd: value.length,
    isComposing: false,
  });
}
