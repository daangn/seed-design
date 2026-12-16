---
"@seed-design/headless-core": patch
---

`normalizePositioning` now takes `slide` and returns the `shift` rule both platforms use for popovers: slide along the placed side only, limited so the popover never detaches from its reference, and never across the reference. Add internal `listPositioning`, the rule of menu and select lists: flip only when another side fits the whole list, slide without a limit, and cap the height to the space left before flipping, keeping at least 200px.
