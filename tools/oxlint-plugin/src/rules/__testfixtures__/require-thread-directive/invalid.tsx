import { useCallback, useLynxGlobalEventListener } from "@lynx-js/react";

function handleTap() {
  console.log("tap");
}

const onScrollMT = () => {
  console.log("scroll");
};

export function Invalid() {
  const handleLongPress = useCallback(() => {
    console.log("long press");
  }, []);

  useLynxGlobalEventListener("keyboardstatuschanged", () => {
    console.log("keyboard");
  });

  return (
    <view
      bindtap={handleTap}
      catchlongpress={handleLongPress}
      capture-bind:touchstart={() => {
        console.log("capture");
      }}
      main-thread:bindscroll={onScrollMT}
      main-thread:bindtouchmove={handleTap}
    />
  );
}
