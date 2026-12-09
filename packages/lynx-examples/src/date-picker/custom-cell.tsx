import { Box, Text } from "@seed-design/lynx-react";

import { DatePicker } from "@/components/ui/date-picker";

const prices = new Map([
  [10, "12만원"],
  [11, "9만원"],
  [12, "11만원"],
  [14, "8만원"],
]);

export default function DatePickerCustomCell() {
  return (
    <Box width="full" maxWidth="358px">
      <DatePicker
        today={{ year: 2026, month: 7, day: 1 }}
        renderDateCellSupplement={({ date, isUnavailable }) => (
          <Text textStyle="t1Regular" color="fg.neutralMuted" maxLines={1}>
            {isUnavailable ? "선택 불가" : (prices.get(date.day) ?? "예약 가능")}
          </Text>
        )}
        constraints={[(date) => date.day !== 13]}
      />
    </Box>
  );
}
