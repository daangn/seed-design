import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { useState } from "react";

import {
  TabsCarousel,
  TabsCarouselCamera,
  TabsContent,
  TabsRoot,
  type TabsCarouselProps,
} from "./Tabs";

// Embla는 컨테이너에 offsetParent가 있을 때만 드래그 리스너를 붙이는데, happy-dom에는 offsetParent가 없다.
const offsetParentDescriptor = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "offsetParent",
);

beforeEach(() => {
  Object.defineProperty(HTMLElement.prototype, "offsetParent", {
    configurable: true,
    get() {
      return this.parentElement;
    },
  });
});

afterEach(() => {
  if (offsetParentDescriptor) {
    Object.defineProperty(HTMLElement.prototype, "offsetParent", offsetParentDescriptor);
  } else {
    Reflect.deleteProperty(HTMLElement.prototype, "offsetParent");
  }
});

function CarouselTabs(props: { carouselProps: TabsCarouselProps; tabCount: number }) {
  const tabs = Array.from({ length: props.tabCount }, (_, index) => String(index + 1));

  return (
    <TabsRoot defaultValue="1">
      <TabsCarousel {...props.carouselProps}>
        <TabsCarouselCamera>
          {tabs.map((tab) => (
            <TabsContent key={tab} value={tab} data-testid={`content-${tab}`}>
              Tab {tab}
            </TabsContent>
          ))}
        </TabsCarouselCamera>
      </TabsCarousel>
    </TabsRoot>
  );
}

// mouseup은 보내지 않는다: 손을 떼면 실제 레이아웃이 필요한 스냅 계산이 돈다.
function pressPointer(element: HTMLElement) {
  element.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, button: 0 }));
}

// MutationObserver 콜백과 그 뒤의 effect는 macrotask 하나가 지나야 끝난다.
const flush = () => act(() => new Promise((resolve) => setTimeout(resolve, 0)));

describe("TabsCarousel swipeable", () => {
  it("does not start a drag when swipeable is false", async () => {
    const onSwipeStart = mock();
    const { getByTestId } = render(
      <CarouselTabs carouselProps={{ swipeable: false, onSwipeStart }} tabCount={3} />,
    );
    await flush();

    pressPointer(getByTestId("content-1"));

    expect(onSwipeStart).not.toHaveBeenCalled();
  });

  it("starts a drag when swipeable is true", async () => {
    const onSwipeStart = mock();
    const { getByTestId } = render(
      <CarouselTabs carouselProps={{ swipeable: true, onSwipeStart }} tabCount={3} />,
    );
    await flush();

    pressPointer(getByTestId("content-1"));

    expect(onSwipeStart).toHaveBeenCalledTimes(1);
  });

  it("stays non-swipeable after the carousel reinitializes when a slide is added", async () => {
    const onSwipeStart = mock();
    let addTab = () => {};

    function Harness() {
      const [tabCount, setTabCount] = useState(3);
      addTab = () => setTabCount((count) => count + 1);
      return (
        <CarouselTabs carouselProps={{ swipeable: false, onSwipeStart }} tabCount={tabCount} />
      );
    }

    const { getByTestId } = render(<Harness />);
    await flush();

    act(() => addTab());
    await flush();

    pressPointer(getByTestId("content-1"));

    expect(onSwipeStart).not.toHaveBeenCalled();
  });

  it("follows swipeable when it toggles", async () => {
    const onSwipeStart = mock();
    const { getByTestId, rerender } = render(
      <CarouselTabs carouselProps={{ swipeable: false, onSwipeStart }} tabCount={3} />,
    );
    await flush();

    rerender(<CarouselTabs carouselProps={{ swipeable: true, onSwipeStart }} tabCount={3} />);
    await flush();
    pressPointer(getByTestId("content-1"));
    expect(onSwipeStart).toHaveBeenCalledTimes(1);

    rerender(<CarouselTabs carouselProps={{ swipeable: false, onSwipeStart }} tabCount={3} />);
    await flush();
    pressPointer(getByTestId("content-1"));
    expect(onSwipeStart).toHaveBeenCalledTimes(1);
  });
});
