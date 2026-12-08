import * as React from "@lynx-js/react";
import {
  Box,
  Text,
  VStack,
  type DatePickerDate,
  type TimePickerValue,
} from "@seed-design/lynx-react";

import { DatePicker } from "@/components/ui/date-picker";
import { TimePicker } from "@/components/ui/time-picker";

const TODAY: DatePickerDate = { year: 2026, month: 7, day: 30 };

export default function DatePickerDateAndTime() {
  const [date, setDate] = React.useState<DatePickerDate>(TODAY);
  const [time, setTime] = React.useState<TimePickerValue>({ hour: 14, minute: 30 });

  return (
    <VStack width="full" gap="x4" align="center">
      <Box width="full" maxWidth="358px">
        <DatePicker today={TODAY} value={date} onValueChange={setDate} />
      </Box>
      <Box width="full" maxWidth="358px">
        <TimePicker value={time} onValueChange={setTime} />
      </Box>
      <Text>
        {date.year}.{date.month}.{date.day}. {String(time.hour).padStart(2, "0")}:
        {String(time.minute).padStart(2, "0")}
      </Text>
    </VStack>
  );
}
