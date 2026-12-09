import * as React from "@lynx-js/react";
import { ActionButton, Box, VStack, type DatePickerDate } from "@seed-design/lynx-react";

import { DatePicker, type DatePickerActions } from "@/components/ui/date-picker";

const today: DatePickerDate = { year: 2026, month: 7, day: 30 };

export default function DatePickerNavigationActions() {
  const actionsRef = React.useRef<DatePickerActions>(null);

  return (
    <VStack width="full" maxWidth="358px" gap="x3" align="flex-start">
      <ActionButton
        variant="neutralWeak"
        size="small"
        bindtap={() => {
          "background only";
          actionsRef.current?.navigateToDate(today);
        }}
      >
        오늘로 이동
      </ActionButton>
      <Box width="full">
        <DatePicker
          actionsRef={actionsRef}
          today={today}
          defaultViewDate={{ year: 2026, month: 5, day: 1 }}
        />
      </Box>
    </VStack>
  );
}
