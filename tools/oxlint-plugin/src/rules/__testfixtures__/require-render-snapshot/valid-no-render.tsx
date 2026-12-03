import { fireEvent } from "@lynx-js/react/testing-library";

export function test(element: Element) {
  fireEvent.tap(element);
}
