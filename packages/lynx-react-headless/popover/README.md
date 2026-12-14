# @seed-design/lynx-react-popover

Headless component built to implement [SEED Lynx Help Bubble](https://seed-design.io/lynx/components/help-bubble). This is an internal utility, not intended for public usage.

For left and right placements, content wider than the space beside its trigger is constrained and remeasured instead of shifting over the trigger. Top and bottom placements retain vertical edge shifting.

While open, the position is measured again when the reference or content layout changes, when the Lynx view is resized, when the page is touched or scrolled with a wheel, and when `requestPositionUpdate()` is called. Measuring stops once the position stays the same. Lynx cannot observe an ancestor scroll, so a reference that moves without user input (`scrollTo`, an auto-advancing carousel, an animation) is not followed. Call `requestPositionUpdate()` after moving it, or pass `positionTracking="always"` to `Popover.Root` to measure on every frame.

## Usage

```tsx
import { Popover } from "@seed-design/lynx-react-popover";

export function DeliveryHelp() {
  return (
    <Popover.Root placement="top">
      <Popover.Trigger accessibility-label="Show delivery information">
        <text>Delivery information</text>
      </Popover.Trigger>
      <Popover.Positioner>
        <Popover.Content>
          <text>Delivery usually takes two business days.</text>
          <Popover.CloseButton accessibility-label="Close delivery information">
            <text>Close</text>
          </Popover.CloseButton>
        </Popover.Content>
      </Popover.Positioner>
    </Popover.Root>
  );
}
```
