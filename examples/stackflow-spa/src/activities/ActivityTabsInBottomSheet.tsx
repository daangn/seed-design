import { Box, Text, VStack } from "@seed-design/react";
import { useActivityZIndexBase } from "@seed-design/stackflow";
import { useActivity, useFlow, type StaticActivityComponentType } from "@stackflow/react/future";
import type { ReactNode } from "react";
import { BottomSheetBody, BottomSheetContent, BottomSheetRoot } from "seed-design/ui/bottom-sheet";
import {
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger,
  type TabsRootProps,
} from "seed-design/ui/tabs";

declare module "@stackflow/config" {
  interface Register {
    ActivityTabsInBottomSheet: {};
  }
}

const ActivityTabsInBottomSheet: StaticActivityComponentType<"ActivityTabsInBottomSheet"> = () => {
  const { pop } = useFlow();
  const activity = useActivity();

  return (
    <BottomSheetRoot open={activity.isActive} onOpenChange={(open) => !open && pop()}>
      <BottomSheetContent title="Tabs in Bottom Sheet" layerIndex={useActivityZIndexBase()}>
        <BottomSheetBody>
          <VStack gap="x6">
            <TabsSample label='tone="layer" (기본값)' />
            <TabsSample label='tone="transparent"' tone="transparent" />
          </VStack>
        </BottomSheetBody>
      </BottomSheetContent>
    </BottomSheetRoot>
  );
};

function TabsSample({ label, tone }: { label: ReactNode; tone?: TabsRootProps["tone"] }) {
  return (
    <VStack gap="x2">
      <Text textStyle="t4Bold">{label}</Text>
      <TabsRoot defaultValue="1" tone={tone}>
        <TabsList>
          <TabsTrigger value="1">라벨 1</TabsTrigger>
          <TabsTrigger value="2">라벨 2</TabsTrigger>
          <TabsTrigger value="3">라벨 3</TabsTrigger>
        </TabsList>
        {["1", "2", "3"].map((value) => (
          <TabsContent key={value} value={value}>
            <Box py="x6">탭 {value} 콘텐츠</Box>
          </TabsContent>
        ))}
      </TabsRoot>
    </VStack>
  );
}

export default ActivityTabsInBottomSheet;
