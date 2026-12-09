import type { Registry } from "../schema";

const lynxSeedPackageRanges = {
  "@seed-design/lynx-react": "^1.0.0",
  "@seed-design/lynx-css": "^1.0.0",
};

const lynxSeedIconPackageRanges = {
  ...lynxSeedPackageRanges,
  "@karrotmarket/lynx-monochrome-icon": ">=1.20.0 <2.0.0",
};

// `useTimePicker` and `TimePicker.ItemLabel` ship in @seed-design/lynx-react 1.4.0 and the time-picker recipe in @seed-design/lynx-css 1.4.0.
const timePickerPackageRanges = {
  "@seed-design/lynx-react": "^1.4.0",
  "@seed-design/lynx-css": "^1.4.0",
};

// `DatePicker` ships in @seed-design/lynx-react 1.7.0 and the date-picker recipes in @seed-design/lynx-css 1.7.0.
const datePickerPackageRanges = {
  ...lynxSeedIconPackageRanges,
  "@seed-design/lynx-react": "^1.7.0",
  "@seed-design/lynx-css": "^1.7.0",
};

// `AppBarTextButton` ships in @seed-design/lynx-react 1.1.0 and its recipe in @seed-design/lynx-css 1.1.0.
const appBarPackageRanges = {
  "@seed-design/lynx-react": "^1.1.0",
  "@seed-design/lynx-css": "^1.1.0",
};

// reorderable snippet은 @seed-design/lynx-react 1.2.0의 `useSeedContext().preferredMotion`을 읽는다.
const attachmentReorderablePackageRanges = {
  ...lynxSeedIconPackageRanges,
  "@seed-design/lynx-react": "^1.2.0",
  "@seed-design/lynx-react-sortable": "^1.0.0",
};

// `resolveFieldSlots` ships in @seed-design/lynx-react 1.7.0.
const fieldSlotsPackageRanges = {
  ...lynxSeedPackageRanges,
  "@seed-design/lynx-react": "^1.7.0",
};

const fieldSlotsIconPackageRanges = {
  ...lynxSeedIconPackageRanges,
  "@seed-design/lynx-react": "^1.7.0",
};

// Lynx UI registry. Each item must have a matching snippet file under
// `./ui/<id>.tsx` and a corresponding component implementation in
// `@seed-design/lynx-react`. See `docs/registry/react/registry-ui.ts`
// for the React-side registry that this list mirrors a subset of.
export const registryUI: Registry = {
  id: "ui",
  items: [
    {
      id: "accordion",
      snippets: [
        {
          path: "accordion.tsx",
          dependencies: lynxSeedIconPackageRanges,
        },
      ],
    },
    {
      id: "app-bar",
      snippets: [
        {
          path: "app-bar.tsx",
          dependencies: appBarPackageRanges,
        },
      ],
    },
    {
      id: "badge",
      snippets: [
        {
          path: "badge.tsx",
          dependencies: lynxSeedIconPackageRanges,
        },
      ],
    },
    {
      id: "bottom-sheet",
      snippets: [
        {
          path: "bottom-sheet.tsx",
          dependencies: lynxSeedIconPackageRanges,
        },
      ],
    },
    {
      id: "alert-dialog",
      snippets: [
        {
          path: "alert-dialog.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "date-picker",
      snippets: [
        {
          path: "date-picker.tsx",
          dependencies: datePickerPackageRanges,
        },
      ],
    },
    {
      id: "dialog",
      snippets: [
        {
          path: "dialog.tsx",
          dependencies: lynxSeedIconPackageRanges,
        },
      ],
    },
    {
      id: "callout",
      snippets: [
        {
          path: "callout.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "checkbox",
      snippets: [
        {
          path: "checkbox.tsx",
          dependencies: fieldSlotsPackageRanges,
        },
      ],
    },
    {
      id: "chip-tabs",
      snippets: [
        {
          path: "chip-tabs.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "field-button",
      snippets: [
        {
          path: "field-button.tsx",
          dependencies: fieldSlotsIconPackageRanges,
        },
      ],
    },
    {
      id: "floating-action-button",
      snippets: [
        {
          path: "floating-action-button.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "attachment-display-field",
      snippets: [
        {
          path: "attachment-display-field.tsx",
          dependencies: fieldSlotsIconPackageRanges,
        },
      ],
    },
    {
      id: "avatar",
      snippets: [{ path: "avatar.tsx", dependencies: lynxSeedPackageRanges }],
    },
    {
      id: "identity-placeholder",
      snippets: [
        {
          path: "identity-placeholder.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "attachment-field",
      snippets: [
        {
          path: "attachment-field.tsx",
          dependencies: fieldSlotsIconPackageRanges,
        },
      ],
    },
    {
      id: "attachment-display-field-reorderable",
      snippets: [
        {
          path: "attachment-display-field-reorderable.tsx",
          dependencies: attachmentReorderablePackageRanges,
        },
      ],
    },
    {
      id: "attachment-field-reorderable",
      snippets: [
        {
          path: "attachment-field-reorderable.tsx",
          dependencies: attachmentReorderablePackageRanges,
        },
      ],
    },
    {
      id: "list",
      snippets: [
        {
          path: "list.tsx",
          dependencies: lynxSeedIconPackageRanges,
        },
        {
          path: "list-header.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "manner-temp",
      snippets: [
        {
          path: "manner-temp.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "manner-temp-badge",
      snippets: [
        {
          path: "manner-temp-badge.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "menu",
      snippets: [
        {
          path: "menu.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "menu-sheet",
      snippets: [
        {
          path: "menu-sheet.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "help-bubble",
      snippets: [
        {
          path: "help-bubble.tsx",
          dependencies: lynxSeedIconPackageRanges,
        },
      ],
    },
    {
      id: "content-placeholder",
      snippets: [
        {
          path: "content-placeholder.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "progress-circle",
      snippets: [
        {
          path: "progress-circle.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "page-banner",
      snippets: [
        {
          path: "page-banner.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "quantity-picker",
      snippets: [
        {
          path: "quantity-picker.tsx",
          dependencies: lynxSeedIconPackageRanges,
        },
      ],
    },
    {
      id: "radio-group",
      snippets: [
        {
          path: "radio-group.tsx",
          dependencies: fieldSlotsPackageRanges,
        },
      ],
    },
    {
      id: "pull-to-refresh",
      snippets: [
        {
          path: "pull-to-refresh.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "result-section",
      snippets: [
        {
          path: "result-section.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "search-bar",
      snippets: [
        {
          path: "search-bar.tsx",
          dependencies: {
            "@seed-design/lynx-react": "^1.1.0",
            "@seed-design/lynx-css": "^1.1.0",
          },
        },
      ],
    },
    {
      id: "search-input",
      snippets: [
        {
          path: "search-input.tsx",
          dependencies: {
            "@seed-design/lynx-react": "^1.1.0",
            "@seed-design/lynx-css": "^1.1.0",
            "@karrotmarket/lynx-monochrome-icon": ">=1.20.0 <2.0.0",
          },
        },
      ],
    },
    {
      id: "segmented-control",
      snippets: [
        {
          path: "segmented-control.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "select",
      snippets: [
        {
          path: "select.tsx",
          dependencies: fieldSlotsIconPackageRanges,
        },
      ],
    },
    {
      id: "select-box",
      snippets: [
        {
          path: "select-box.tsx",
          dependencies: fieldSlotsIconPackageRanges,
        },
      ],
    },
    {
      id: "slider",
      snippets: [
        {
          path: "slider.tsx",
          dependencies: fieldSlotsPackageRanges,
        },
      ],
    },
    {
      id: "switch",
      snippets: [
        {
          path: "switch.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "tabs",
      snippets: [
        {
          path: "tabs.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "tag-group",
      snippets: [
        {
          path: "tag-group.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
    {
      id: "text-field",
      snippets: [
        {
          path: "text-field.tsx",
          dependencies: fieldSlotsPackageRanges,
        },
      ],
    },
    {
      id: "resident-number-field",
      snippets: [
        {
          path: "resident-number-field.tsx",
          dependencies: {
            "@seed-design/lynx-react": "^1.7.0",
            "@seed-design/lynx-css": "^1.1.0",
          },
        },
      ],
    },
    {
      id: "card-number-field",
      snippets: [
        {
          path: "card-number-field.tsx",
          dependencies: {
            "@seed-design/lynx-react": "^1.7.0",
            "@seed-design/lynx-css": "^1.1.0",
          },
        },
      ],
    },
    {
      id: "time-picker",
      snippets: [
        {
          path: "time-picker.tsx",
          dependencies: timePickerPackageRanges,
        },
      ],
    },
    {
      id: "wheel-picker",
      snippets: [
        {
          path: "wheel-picker.tsx",
          dependencies: lynxSeedPackageRanges,
        },
      ],
    },
  ],
};
