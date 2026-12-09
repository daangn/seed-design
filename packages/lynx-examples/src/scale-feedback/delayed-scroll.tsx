import "./styles";

import { Fragment, useState } from "@lynx-js/react";
import { SeedProvider } from "@seed-design/lynx-react";

import { List, ListButtonItem, ListDivider } from "@/components/ui/list";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";

const ITEMS = [
  "접이식 자전거",
  "원목 스탠드 조명",
  "휴대용 유모차",
  "에어프라이어",
  "5단 책장",
  "캠핑 의자 2개",
  "기계식 키보드",
  "전기밥솥",
  "겨울 롱패딩",
  "27인치 모니터",
];

export default function Example() {
  const [delay, setDelay] = useState("150");
  const [selected, setSelected] = useState<string | null>(null);

  // 지연은 scroll-view 안에서만 걸린다. 스크롤 밖의 SegmentedControl은 같은 값 아래에서도 즉시 축소된다.
  return (
    <SeedProvider scaleFeedbackDelay={Number(delay)}>
      <view className="scale-feedback-example scale-feedback-example--fill-width">
        <SegmentedControl
          value={delay}
          onValueChange={(value: string) => {
            "background only";
            setDelay(value);
          }}
          accessibility-label="Scale Feedback 지연 시간"
        >
          <SegmentedControlItem value="0">즉시</SegmentedControlItem>
          <SegmentedControlItem value="100">100ms</SegmentedControlItem>
          <SegmentedControlItem value="150">150ms</SegmentedControlItem>
          <SegmentedControlItem value="200">200ms</SegmentedControlItem>
        </SegmentedControl>
        <scroll-view className="scale-feedback-example__scroll" scroll-orientation="vertical">
          <List>
            {ITEMS.map((title, index) => (
              <Fragment key={title}>
                {index > 0 ? <ListDivider /> : null}
                <ListButtonItem
                  title={title}
                  bindtap={() => {
                    "background only";
                    setSelected(title);
                  }}
                />
              </Fragment>
            ))}
          </List>
        </scroll-view>
        <text className="scale-feedback-example__status">선택: {selected ?? "-"}</text>
      </view>
    </SeedProvider>
  );
}
