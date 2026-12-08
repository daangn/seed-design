import { Box } from "@seed-design/lynx-react";

import { DatePicker } from "@/components/ui/date-picker";

export default function DatePickerPreview() {
  return (
    <Box width="full" maxWidth="358px">
      <DatePicker
        today={{ year: 2026, month: 7, day: 30 }}
        defaultValue={{ year: 2026, month: 7, day: 30 }}
      />
    </Box>
  );
}
