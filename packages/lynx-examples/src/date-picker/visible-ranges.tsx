import * as React from "@lynx-js/react";
import { Box, VStack } from "@seed-design/lynx-react";

import { DatePicker, TwoWeekDatePicker, WeekDatePicker } from "@/components/ui/date-picker";
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control";

const today = { year: 2026, month: 7, day: 30 };

const layoutOptions = [
  { value: "month", label: "한 달" },
  { value: "week", label: "한 주" },
  { value: "twoWeeks", label: "두 주" },
] as const;

type DatePickerLayout = (typeof layoutOptions)[number]["value"];

export default function DatePickerVisibleRanges() {
  const [layout, setLayout] = React.useState<DatePickerLayout>("month");

  const picker = (() => {
    switch (layout) {
      case "week":
        return <WeekDatePicker today={today} />;
      case "twoWeeks":
        return <TwoWeekDatePicker today={today} />;
      default:
        return <DatePicker today={today} />;
    }
  })();

  return (
    <VStack width="full" gap="x6" align="center">
      <SegmentedControl
        accessibility-label="Date Picker 레이아웃"
        value={layout}
        onValueChange={(value) => setLayout(value as DatePickerLayout)}
      >
        {layoutOptions.map((option) => (
          <SegmentedControlItem key={option.value} value={option.value}>
            {option.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <Box width="full" maxWidth="358px">
        {picker}
      </Box>
    </VStack>
  );
}
