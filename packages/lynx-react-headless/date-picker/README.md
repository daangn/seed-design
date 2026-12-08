# @seed-design/lynx-react-date-picker

Headless hook built to implement [SEED Lynx Date Picker](https://seed-design.io/lynx/components/date-picker). This is an internal utility, not intended for public usage.

## Usage

`useDatePicker` computes the visible month or weeks, selection state for each date cell, previous and next navigation, and year and month wheel options. Render the cells with any Lynx elements and pass `cellProps` to the tappable element.

```tsx
import { useDatePicker } from "@seed-design/lynx-react-date-picker";

export function Calendar() {
  const api = useDatePicker({ defaultValue: { year: 2026, month: 12, day: 8 } });

  return (
    <view>
      {api.months[0].weeks.map((week) => (
        <view key={week.key} style={{ display: "flex", flexDirection: "row" }}>
          {week.cells.map((cell, index) =>
            cell ? (
              <view key={cell.key} {...cell.cellProps}>
                <text>{cell.formattedDay}</text>
              </view>
            ) : (
              <view key={index} />
            ),
          )}
        </view>
      ))}
    </view>
  );
}
```

## Localization

Lynx has no `Intl`, so `locale` only distinguishes the `ko`, `ja`, and `en` language subtags. Other locales use `en`. Weeks start on Sunday unless `weekStartsOn` is set.
