import { Box, HStack, Text, VStack } from "@seed-design/react";
import type { StaticActivityComponentType } from "@stackflow/react/future";
import { useState } from "react";
import { ActionButton } from "seed-design/ui/action-button";
import { AppBar, AppBarBackButton, AppBarLeft, AppBarMain } from "seed-design/ui/app-bar";
import { AppScreen, AppScreenContent } from "seed-design/ui/app-screen";
import {
  ChipTabsCarousel,
  ChipTabsContent,
  ChipTabsList,
  ChipTabsRoot,
  ChipTabsTrigger,
} from "seed-design/ui/chip-tabs";

declare module "@stackflow/config" {
  interface Register {
    ActivityChipTabsSwipeDisabled: {};
  }
}

const ActivityChipTabsSwipeDisabled: StaticActivityComponentType<
  "ActivityChipTabsSwipeDisabled"
> = () => {
  const [value, setValue] = useState("1");
  const [swipeable, setSwipeable] = useState(false);
  const [tall, setTall] = useState(false);
  const [tabCount, setTabCount] = useState(3);
  const tabs = Array.from({ length: tabCount }, (_, index) => String(index + 1));

  return (
    <AppScreen>
      <AppBar>
        <AppBarLeft>
          <AppBarBackButton />
        </AppBarLeft>
        <AppBarMain title="ChipTabs swipeable" />
      </AppBar>
      <AppScreenContent>
        <VStack gap="x3" p="x4">
          <VStack gap="x1">
            <Text color="fg.neutralMuted" textStyle="t4Regular">
              With swipeable off, dragging the colored box sideways never changes the tab, even
              after "Change height" or "Add tab".
            </Text>
            <Text color="fg.neutralMuted" textStyle="t4Regular">
              With swipeable on, each drag moves one tab.
            </Text>
          </VStack>
          <HStack gap="x2" wrap>
            <ActionButton
              size="small"
              variant="neutralWeak"
              onClick={() => setSwipeable((s) => !s)}
            >
              Swipeable: {swipeable ? "on" : "off"}
            </ActionButton>
            <ActionButton size="small" variant="neutralWeak" onClick={() => setTall((t) => !t)}>
              Change height
            </ActionButton>
            <ActionButton
              size="small"
              variant="neutralWeak"
              onClick={() => setTabCount((c) => c + 1)}
            >
              Add tab
            </ActionButton>
          </HStack>
          <Text textStyle="t5Bold">Selected tab: {value}</Text>
        </VStack>
        <ChipTabsRoot value={value} onValueChange={setValue} variant="neutralSolid">
          <ChipTabsList>
            {tabs.map((tab) => (
              <ChipTabsTrigger key={tab} value={tab}>
                Tab {tab}
              </ChipTabsTrigger>
            ))}
          </ChipTabsList>
          {/* Without autoHeight, a slide height change does not reinitialize the carousel. */}
          <ChipTabsCarousel autoHeight swipeable={swipeable}>
            {tabs.map((tab) => (
              <ChipTabsContent key={tab} value={tab}>
                <Box
                  bg={Number(tab) % 2 ? "bg.informativeSolid" : "bg.positiveSolid"}
                  color="fg.informativeContrast"
                  height={tall ? "400px" : "200px"}
                  p="x4"
                >
                  Tab {tab}
                </Box>
              </ChipTabsContent>
            ))}
          </ChipTabsCarousel>
        </ChipTabsRoot>
      </AppScreenContent>
    </AppScreen>
  );
};

export default ActivityChipTabsSwipeDisabled;
