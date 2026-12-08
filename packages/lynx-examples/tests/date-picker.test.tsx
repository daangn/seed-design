import { fireEvent } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { expect } from "@rstest/core";

import { describeScenarios, getByLabel, getByText, type ScenarioView } from "./scenarios";

function tap(target: Element, hint: string) {
  return expectRenderSnapshot(() => fireEvent.tap(target), hint);
}

/** 접근성 이름이 `date`(예: "2026년 7월 15일 수요일")로 시작하는 날짜 셀. 오늘·선택 상태 문구가 뒤에 붙는다. */
function cells(view: ScenarioView, date: string) {
  return Array.from(
    view.container.querySelectorAll<HTMLElement>(`[accessibility-label^="${date}"]`),
  );
}

function cell(view: ScenarioView, date: string, index = 0) {
  const element = cells(view, date)[index];
  if (element === undefined) throw new Error(`Missing date cell "${date}"`);
  return element;
}

describeScenarios("date-picker", import.meta.glob("../src/date-picker/*.tsx", { eager: true }), {
  preview: async (view) => {
    await tap(cell(view, "2026년 7월 15일 수요일"), "select date");
    expect(cell(view, "2026년 7월 15일 수요일").getAttribute("accessibility-traits")).toBe(
      "selected",
    );

    await tap(getByLabel(view, "다음 달"), "next month");
    expect(getByLabel(view, "2026년 8월")).toBeTruthy();

    await tap(getByLabel(view, "2026년 8월"), "open wheel");
    expect(getByLabel(view, "2026년 8월").getAttribute("accessibility-value")).toBe("expanded");

    await tap(getByLabel(view, "2026년 8월"), "close wheel");
    expect(getByLabel(view, "2026년 8월").getAttribute("accessibility-value")).toBe("collapsed");
  },
  "visible-ranges": async (view) => {
    await tap(getByText(view, "한 주"), "week layout");
    expect(view.container.querySelectorAll(".seed-date-picker-cell__root")).toHaveLength(7);

    await tap(getByLabel(view, "다음 주"), "next week");
    expect(cells(view, "2026년 8월 2일 일요일")).toHaveLength(1);

    await tap(getByText(view, "두 주"), "two weeks layout");
    expect(view.container.querySelectorAll(".seed-date-picker-cell__root")).toHaveLength(14);
  },
  "selection-modes": async (view) => {
    await tap(cell(view, "2026년 7월 20일 월요일", 0), "select single");
    expect(cell(view, "2026년 7월 20일 월요일", 0).getAttribute("accessibility-traits")).toBe(
      "selected",
    );

    await tap(cell(view, "2026년 7월 20일 월요일", 1), "start range");
    expect(cell(view, "2026년 7월 10일 금요일", 1).getAttribute("accessibility-traits")).toBe(
      "button",
    );

    await tap(cell(view, "2026년 7월 20일 월요일", 2), "add multiple");
    expect(cell(view, "2026년 7월 20일 월요일", 2).getAttribute("accessibility-traits")).toBe(
      "selected",
    );
  },
  reservation: async (view) => {
    await tap(cell(view, "2026년 7월 14일 화요일"), "select check-out");
    expect(view.container.textContent).toContain("체크아웃 2026-07-14");

    await tap(cell(view, "2026년 7월 20일 월요일"), "start new range");
    expect(view.container.textContent).toContain("체크인 2026-07-20 · 체크아웃을 선택하세요");

    await tap(cell(view, "2026년 7월 26일 일요일"), "tap range across booked date");
    expect(view.container.textContent).toContain("체크아웃을 선택하세요");
  },
  "read-only-range-start": async (view) => {
    await tap(cell(view, "2026년 8월 20일 목요일"), "change end");
    expect(view.container.textContent).toContain("광고 기간 2026.8.7 ~ 2026.8.20");

    await tap(cell(view, "2026년 8월 7일 금요일"), "tap read-only start");
    expect(view.container.textContent).toContain("광고 기간 2026.8.7 ~ 2026.8.20");
  },
  "custom-cell": async (view) => {
    await tap(cell(view, "2026년 7월 11일 토요일"), "select priced date");
    expect(cell(view, "2026년 7월 11일 토요일").getAttribute("accessibility-traits")).toBe(
      "selected",
    );

    await tap(cell(view, "2026년 7월 13일 월요일"), "tap unavailable date");
    expect(cell(view, "2026년 7월 13일 월요일").getAttribute("accessibility-traits")).toBe(
      "disabled",
    );
  },
  "date-and-time": async (view) => {
    await tap(cell(view, "2026년 7월 15일 수요일"), "select date");
    expect(view.container.textContent).toContain("2026.7.15. 14:30");
  },
  "navigation-actions": async (view) => {
    expect(getByLabel(view, "2026년 5월")).toBeTruthy();

    await tap(getByText(view, "오늘로 이동"), "navigate to today");
    expect(getByLabel(view, "2026년 7월")).toBeTruthy();
  },
});
