import { defineSlotRecipe } from "../utils/define";
import * as duration from "../vars/duration";
import * as radius from "../vars/radius";
import * as timingFunction from "../vars/timing-function";
import { datePicker as vars } from "../vars/component";

// 7일 열은 SegmentedControl과 같은 auto grid로 나눈다. grid-template-columns의 repeat()는
// Lynx css-defines가 지원을 밝히지 않는다.
const SEVEN_COLUMNS = {
  display: "grid",
  gridAutoFlow: "column",
  gridAutoColumns: "1fr",
} as const;

export const datePicker = defineSlotRecipe({
  name: "date-picker",
  slots: [
    "root",
    "header",
    "headerLabel",
    "headerLabelText",
    "headerChevron",
    "navigation",
    "calendar",
    "weekdayRow",
    "weekday",
    "weekdayText",
    "weekRow",
    "emptyCell",
    "wheelContainer",
    "wheelPositioner",
    "wheelPopover",
  ],
  base: {
    root: {
      position: "relative",
      display: "flex",
      flexDirection: "column",
      width: "100%",
      backgroundColor: vars.base.enabled.root.color,
    },
    header: {
      display: "flex",
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      height: vars.base.enabled.header.height,
    },
    headerLabel: {
      display: "flex",
      flexDirection: "row",
      flexShrink: 1,
      alignItems: "center",
      height: "100%",
      paddingLeft: vars.base.enabled.headerLabel.paddingX,
      paddingRight: vars.base.enabled.headerLabel.paddingX,
      borderRadius: radius.r2,
    },
    headerLabelText: {
      flexShrink: 1,
      fontSize: vars.base.enabled.headerLabel.fontSize,
      lineHeight: vars.base.enabled.headerLabel.lineHeight,
      fontWeight: vars.base.enabled.headerLabel.fontWeight,
      color: vars.base.enabled.headerLabel.color,
      whiteSpace: "nowrap",
      textOverflow: "ellipsis",
      overflow: "hidden",
    },
    headerChevron: {
      display: "flex",
      flexShrink: 0,
      alignItems: "center",
      justifyContent: "center",
      width: vars.base.enabled.headerLabel.iconSize,
      height: vars.base.enabled.headerLabel.iconSize,
      marginLeft: vars.base.enabled.headerLabel.gap,
      color: vars.base.enabled.headerLabel.color,
    },
    navigation: {
      display: "flex",
      flexDirection: "row",
      flexShrink: 0,
      alignItems: "center",
    },
    calendar: {
      display: "flex",
      flexDirection: "column",
    },
    weekdayRow: SEVEN_COLUMNS,
    weekday: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      height: vars.base.enabled.weekday.height,
    },
    weekdayText: {
      fontSize: vars.base.enabled.weekday.fontSize,
      lineHeight: vars.base.enabled.weekday.lineHeight,
      fontWeight: vars.base.enabled.weekday.fontWeight,
      color: vars.base.enabled.weekday.color,
    },
    weekRow: SEVEN_COLUMNS,
    emptyCell: {
      minHeight: vars.base.enabled.dateCell.minHeight,
    },
    // Month에서 달력 자리(제목 아래 전체)를 덮습니다.
    wheelContainer: {
      position: "absolute",
      zIndex: 1,
      left: 0,
      right: 0,
      top: vars.base.enabled.header.height,
      bottom: 0,
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      overflow: "hidden",
      backgroundColor: vars.base.enabled.root.color,
    },
    wheelPositioner: {},
    wheelPopover: {
      width: vars.base.enabled.wheelPopover.width,
      overflow: "hidden",
      borderRadius: vars.base.enabled.wheelPopover.cornerRadius,
      backgroundColor: vars.base.enabled.wheelPopover.color,
      boxShadow: vars.base.enabled.wheelPopover.shadow,
    },
  },
  variants: {
    visibleRange: {
      month: {},
      week: {
        weekday: { height: "24px" },
      },
      twoWeeks: {
        weekday: { height: "24px" },
      },
    },
    wheelOpen: {
      true: {
        headerChevron: { transform: "rotate(180deg)" },
      },
      false: {},
    },
    // 이전·다음으로 이동하면 새 날짜 줄이 이동한 방향에서 20px 밀려 들어오며 나타납니다.
    // 날짜 줄은 표시 구간마다 key가 달라 새로 mount되므로 class만으로 애니메이션이 다시 재생됩니다.
    viewEnter: {
      none: {},
      next: {
        weekRow: {
          animationName: "seed-enter",
          animationDuration: duration.d6,
          animationTimingFunction: timingFunction.enter,
          "--seed-enter-opacity": "0",
          "--seed-enter-translate-x": "20px",
        },
      },
      previous: {
        weekRow: {
          animationName: "seed-enter",
          animationDuration: duration.d6,
          animationTimingFunction: timingFunction.enter,
          "--seed-enter-opacity": "0",
          "--seed-enter-translate-x": "-20px",
        },
      },
      fade: {
        weekRow: {
          animationName: "seed-enter",
          animationDuration: duration.d6,
          animationTimingFunction: timingFunction.enter,
          "--seed-enter-opacity": "0",
        },
      },
    },
    // Popover는 위치를 잰 뒤에 보입니다.
    wheelPositioned: {
      true: {},
      false: {
        wheelPositioner: { opacity: 0 },
      },
    },
  },
  compoundVariants: [
    {
      visibleRange: "month",
      wheelOpen: true,
      css: {
        // Wheel이 달력 자리를 덮는 동안 아래 날짜는 보이지 않게 합니다.
        // 높이는 바꾸지 않습니다. 열고 닫을 때 layout shift가 생기므로, 4·5주 달에서는 React처럼
        // Wheel을 가운데 정렬한 채 가장자리 항목만 잘리게 둡니다.
        calendar: { opacity: 0 },
      },
    },
  ],
  defaultVariants: {
    visibleRange: "month",
    wheelOpen: false,
    viewEnter: "none",
    wheelPositioned: false,
  },
});

const CELL_VISUAL_GEOMETRY = {
  position: "absolute",
  top: "3px",
  left: "50%",
  width: vars.base.enabled.dateVisual.size,
  height: vars.base.enabled.dateVisual.size,
  borderRadius: vars.base.enabled.dateVisual.cornerRadius,
  transform: "translateX(-50%)",
} as const;

// 셀마다 상태가 달라 variant로 class를 고르므로 레이아웃 Recipe와 나눕니다.
// Lynx Recipe는 attribute selector를 쓰지 않습니다.
export const datePickerCell = defineSlotRecipe({
  name: "date-picker-cell",
  slots: ["root", "rangeBackground", "visual", "pressedOverlay", "content", "day", "dayText"],
  base: {
    root: {
      position: "relative",
      display: "flex",
      flexDirection: "column",
      minHeight: vars.base.enabled.dateCell.minHeight,
    },
    rangeBackground: {
      position: "absolute",
      top: "3px",
      height: vars.base.enabled.dateVisual.size,
      backgroundColor: vars.base.enabled.rangeBackground.color,
    },
    visual: {
      ...CELL_VISUAL_GEOMETRY,
      backgroundColor: vars.base.enabled.dateVisual.color,
    },
    pressedOverlay: {
      ...CELL_VISUAL_GEOMETRY,
      backgroundColor: vars.base.pressed.dateVisual.color,
      opacity: 0,
    },
    content: {
      position: "relative",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      minHeight: vars.base.enabled.dateCell.minHeight,
      paddingTop: "3px",
      color: vars.base.enabled.dateContent.color,
      "& text": { color: vars.base.enabled.dateContent.color },
    },
    day: {
      display: "flex",
      flexShrink: 0,
      alignItems: "center",
      justifyContent: "center",
      height: vars.base.enabled.dateVisual.size,
      marginBottom: "3px",
    },
    dayText: {
      fontSize: vars.base.enabled.dateContent.fontSize,
      lineHeight: vars.base.enabled.dateContent.lineHeight,
      fontWeight: vars.base.enabled.dateContent.fontWeight,
      color: vars.base.enabled.dateContent.color,
    },
  },
  variants: {
    /** 완료된 Range에서 날짜 뒤에 깔리는 띠입니다. */
    rangeBackground: {
      none: {
        rangeBackground: { display: "none" },
      },
      full: {
        rangeBackground: { left: 0, right: 0 },
      },
      start: {
        rangeBackground: { left: "50%", right: 0 },
      },
      end: {
        rangeBackground: { left: 0, right: "50%" },
      },
    },
    /** 날짜 숫자 뒤 원의 색입니다. Range 사이 날짜는 `none`입니다. */
    visual: {
      none: {},
      today: {
        visual: { backgroundColor: vars.base.today.dateVisual.color },
      },
      selected: {
        visual: { backgroundColor: vars.base.selected.dateVisual.color },
      },
      readOnly: {
        visual: { backgroundColor: vars.base.readOnly.dateVisual.color },
      },
    },
    tone: {
      default: {},
      inverse: {
        content: {
          color: vars.base.selected.dateContent.color,
          "& text": { color: vars.base.selected.dateContent.color },
        },
        dayText: { color: vars.base.selected.dateContent.color },
      },
      disabled: {
        content: {
          color: vars.base.disabled.dateContent.color,
          "& text": { color: vars.base.disabled.dateContent.color },
        },
        dayText: { color: vars.base.disabled.dateContent.color },
      },
    },
    strikethrough: {
      true: {
        dayText: { textDecoration: "line-through" },
      },
      false: {},
    },
    interactive: {
      true: {},
      false: {},
    },
    pressed: {
      true: {},
      false: {},
    },
  },
  // The pressed color does not cover a solid circle (selected·readOnly).
  compoundVariants: [
    {
      interactive: true,
      pressed: true,
      visual: "none",
      css: { pressedOverlay: { opacity: 1 } },
    },
    {
      interactive: true,
      pressed: true,
      visual: "today",
      css: { pressedOverlay: { opacity: 1 } },
    },
  ],
  defaultVariants: {
    rangeBackground: "none",
    visual: "none",
    tone: "default",
    strikethrough: false,
    interactive: false,
    pressed: false,
  },
});
