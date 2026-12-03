import { useCallback, useLynxGlobalEventListener } from "@lynx-js/react";
import { Button } from "./button";

function handleTap() {
  "background only";
  console.log("tap");
}

function onScrollMT() {
  "main thread";
  console.log("scroll");
}

function useOtherListener(_name: string, _listener: () => void) {}

export function Valid() {
  const handleLongPress = useCallback(() => {
    "background only";
    console.log("long press");
  }, []);

  useLynxGlobalEventListener("keyboardstatuschanged", () => {
    "background only";
    console.log("keyboard");
  });
  useOtherListener("keyboardstatuschanged", () => {
    console.log("not a Lynx listener");
  });

  return (
    <view bindtap={handleTap} catchlongpress={handleLongPress} main-thread:bindscroll={onScrollMT}>
      <Button bindtap={() => console.log("component props are not intrinsic events")} />
    </view>
  );
}
