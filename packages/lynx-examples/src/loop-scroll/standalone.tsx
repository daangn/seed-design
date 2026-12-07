import { useState } from "@lynx-js/react";
import {
  LoopScroll,
  type LoopScrollIndexChangeDetails,
  type LoopScrollItem,
} from "@seed-design/lynx-react-loop-scroll";

const MONTHS = Array.from({ length: 12 }, (_, index) => `${index + 1}월`);

// Track은 render 함수가 바뀌면 모든 항목을 다시 렌더링하므로 모듈에서 한 번 만듭니다.
function renderMonth(color: string) {
  return (item: LoopScrollItem) => (
    <view
      style={{
        display: "flex",
        height: "100%",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <text style={{ color, fontSize: "18px" }}>{MONTHS[item.index]}</text>
    </view>
  );
}
const renderPlaceholderMonth = renderMonth("var(--seed-color-fg-placeholder)");
const renderHighlightedMonth = renderMonth("var(--seed-color-fg-neutral)");

export default function StandaloneLoopScrollExample() {
  const [index, setIndex] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [stepDelta, setStepDelta] = useState(0);
  const [changeCount, setChangeCount] = useState(0);

  function handleIndexChange(nextIndex: number, details: LoopScrollIndexChangeDetails) {
    "background only";
    setIndex(nextIndex);
    setStepDelta(details.stepDelta);
    setChangeCount((current) => current + 1);
  }

  function handleActiveIndexChange(nextIndex: number) {
    "background only";
    setActiveIndex(nextIndex);
  }

  function handleAdvance() {
    "background only";
    setIndex((current) => (current + 5) % MONTHS.length);
  }

  return (
    <view
      style={{
        display: "flex",
        width: "100%",
        flex: 1,
        minHeight: 0,
        flexDirection: "column",
      }}
    >
      <text
        style={{
          marginBottom: "6px",
          color: "var(--seed-color-fg-neutral)",
          fontSize: "16px",
          fontWeight: "700",
        }}
      >
        끝을 여러 번 넘겨서 끌어보세요
      </text>
      <text
        id="loop-scroll-status"
        style={{
          marginBottom: "16px",
          color: "var(--seed-color-fg-neutral-muted)",
          fontSize: "13px",
        }}
      >
        {`index=${index} active=${activeIndex} stepDelta=${stepDelta} changes=${changeCount}`}
      </text>
      <LoopScroll.Root
        id="loop-scroll-wheel"
        itemCount={MONTHS.length}
        itemSize={44}
        visibleItemCount={5}
        index={index}
        indexChangeBehavior="smooth"
        onIndexChange={handleIndexChange}
        onActiveIndexChange={handleActiveIndexChange}
        style={{
          width: "220px",
          borderRadius: "12px",
          backgroundColor: "var(--seed-color-bg-neutral-weak)",
        }}
      >
        <view
          style={{
            position: "absolute",
            top: "88px",
            right: "8px",
            left: "8px",
            height: "44px",
            borderRadius: "8px",
            backgroundColor: "var(--seed-color-bg-neutral-muted)",
          }}
        />
        <LoopScroll.Track>{renderPlaceholderMonth}</LoopScroll.Track>
        <LoopScroll.Highlight>
          <LoopScroll.Track>{renderHighlightedMonth}</LoopScroll.Track>
        </LoopScroll.Highlight>
      </LoopScroll.Root>
      <view
        accessibility-element
        accessibility-traits="button"
        accessibility-label="5개월 뒤로 이동"
        bindtap={handleAdvance}
        style={{
          marginTop: "16px",
          padding: "10px 16px",
          borderRadius: "8px",
          backgroundColor: "var(--seed-color-bg-neutral-solid)",
        }}
      >
        <text
          style={{
            color: "var(--seed-color-fg-on-neutral-solid)",
            fontSize: "14px",
            fontWeight: "700",
          }}
        >
          index + 5
        </text>
      </view>
    </view>
  );
}
