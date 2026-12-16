import "./styles";

import { useState } from "@lynx-js/react";

import { List, ListButtonItem, ListDivider } from "@/components/ui/list";

export default function Example() {
  const [status, setStatus] = useState("항목을 탭하거나 길게 눌러보세요");

  return (
    <view className="list-preview">
      <List>
        <ListButtonItem
          title="첫 번째 항목"
          detail="길게 누르면 탭 대신 메뉴를 여는 동작을 실행해요"
          bindtap={() => {
            "background only";
            setStatus("첫 번째 항목 탭함");
          }}
          onLongPress={() => {
            "background only";
            setStatus("첫 번째 항목 길게 누름");
          }}
        />
        <ListDivider />
        <ListButtonItem
          title="두 번째 항목"
          detail="길게 누르면 탭 대신 메뉴를 여는 동작을 실행해요"
          bindtap={() => {
            "background only";
            setStatus("두 번째 항목 탭함");
          }}
          onLongPress={() => {
            "background only";
            setStatus("두 번째 항목 길게 누름");
          }}
        />
      </List>
      <text className="list-preview__status">{status}</text>
    </view>
  );
}
