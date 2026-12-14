---
"@seed-design/headless-core": patch
---

Add internal `tabsPrimitive` and the disabled-trigger helpers `tabsEnabledValues`, `stepTabsValue`, and `tabsContentValues`. Programmatic selection may pick a disabled trigger's value. Keyboard steps move over enabled triggers and wrap around the ends, and swipe content indexes cover only the contents whose trigger is not disabled.
