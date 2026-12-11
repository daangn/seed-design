import type { DatePickerAccessibilityLabels, DatePickerDate } from "./types";

// Lynx has no `Intl`, so month, weekday, and date strings come from per-language tables.

export type DatePickerLanguage = "ko" | "ja" | "en";

const DEFAULT_LOCALE = "ko-KR";

const EN_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

interface LocaleData {
  weekdayShort: readonly string[];
  weekdayLong: readonly string[];
  formatYear: (year: number) => string;
  formatMonthName: (month: number) => string;
  formatYearMonth: (year: number, month: number) => string;
  formatFullDate: (date: DatePickerDate, weekday: string) => string;
  accessibilityLabels: DatePickerAccessibilityLabels;
}

const LOCALE_DATA: Record<DatePickerLanguage, LocaleData> = {
  ko: {
    weekdayShort: ["일", "월", "화", "수", "목", "금", "토"],
    weekdayLong: ["일요일", "월요일", "화요일", "수요일", "목요일", "금요일", "토요일"],
    formatYear: (year) => `${year}년`,
    formatMonthName: (month) => `${month}월`,
    formatYearMonth: (year, month) => `${year}년 ${month}월`,
    formatFullDate: (date, weekday) => `${date.year}년 ${date.month}월 ${date.day}일 ${weekday}`,
    accessibilityLabels: {
      previousMonth: "이전 달",
      nextMonth: "다음 달",
      previousWeek: "이전 주",
      nextWeek: "다음 주",
      previousTwoWeeks: "이전 2주",
      nextTwoWeeks: "다음 2주",
      yearWheel: "연도",
      monthWheel: "월",
      readOnlyRangeStart: "읽기 전용 시작일",
      today: "오늘",
      selected: "선택됨",
      unavailable: "선택할 수 없음",
    },
  },
  ja: {
    weekdayShort: ["日", "月", "火", "水", "木", "金", "土"],
    weekdayLong: ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"],
    formatYear: (year) => `${year}年`,
    formatMonthName: (month) => `${month}月`,
    formatYearMonth: (year, month) => `${year}年${month}月`,
    formatFullDate: (date, weekday) => `${date.year}年${date.month}月${date.day}日${weekday}`,
    accessibilityLabels: {
      previousMonth: "前の月",
      nextMonth: "次の月",
      previousWeek: "前の週",
      nextWeek: "次の週",
      previousTwoWeeks: "前の2週間",
      nextTwoWeeks: "次の2週間",
      yearWheel: "年",
      monthWheel: "月",
      readOnlyRangeStart: "変更できない開始日",
      today: "今日",
      selected: "選択済み",
      unavailable: "選択できません",
    },
  },
  en: {
    weekdayShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    weekdayLong: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    formatYear: (year) => String(year),
    formatMonthName: (month) => EN_MONTHS[month - 1] ?? String(month),
    formatYearMonth: (year, month) => `${EN_MONTHS[month - 1]} ${year}`,
    formatFullDate: (date, weekday) =>
      `${weekday}, ${EN_MONTHS[date.month - 1]} ${date.day}, ${date.year}`,
    accessibilityLabels: {
      previousMonth: "Previous month",
      nextMonth: "Next month",
      previousWeek: "Previous week",
      nextWeek: "Next week",
      previousTwoWeeks: "Previous two weeks",
      nextTwoWeeks: "Next two weeks",
      yearWheel: "Year",
      monthWheel: "Month",
      readOnlyRangeStart: "read-only start date",
      today: "today",
      selected: "selected",
      unavailable: "unavailable",
    },
  },
};

/** locale의 언어 하위 태그만 비교합니다. 지원하지 않는 locale이면 `en`을 씁니다. */
export function resolveLanguage(locale: string | string[] = DEFAULT_LOCALE): DatePickerLanguage {
  for (const tag of Array.isArray(locale) ? locale : [locale]) {
    const language = tag.split(/[-_]/)[0]?.toLowerCase();
    if (language === "ko" || language === "ja" || language === "en") return language;
  }

  return "en";
}

export function getLocaleData(language: DatePickerLanguage) {
  return LOCALE_DATA[language];
}
