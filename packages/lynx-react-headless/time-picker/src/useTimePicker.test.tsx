import { act, renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { describe, expect, it, rs } from "@rstest/core";
import { useTimePicker, type UseTimePickerProps } from "./index.js";

function renderTimePicker(props: UseTimePickerProps = {}) {
  return renderHook((currentProps: UseTimePickerProps) => useTimePicker(currentProps), {
    initialProps: props,
  });
}

describe("useTimePicker", () => {
  it("값이 없으면 00:00을 사용한다", () => {
    const { result } = renderHook(() => useTimePicker());

    expect(result.current.value).toEqual({ hour: 0, minute: 0 });
    expect(result.current.columns.period.value).toBe("am");
    expect(result.current.columns.hour.value).toBe("12");
    expect(result.current.columns.minute.value).toBe("0");
  });

  it("defaultValue를 가장 가까운 minuteStep으로 반올림한다", () => {
    const { result: roundedUp } = renderTimePicker({
      defaultValue: { hour: 10, minute: 13 },
      minuteStep: 5,
    });

    const { result: wrapped } = renderTimePicker({
      defaultValue: { hour: 23, minute: 59 },
      minuteStep: 5,
    });

    expect(roundedUp.current.value).toEqual({ hour: 10, minute: 15 });
    expect(wrapped.current.value).toEqual({ hour: 0, minute: 0 });
  });

  it("controlled minute도 가장 가까운 minuteStep으로 반올림한다", () => {
    const { result } = renderTimePicker({
      value: { hour: 9, minute: 13 },
      minuteStep: 5,
    });

    expect(result.current.value).toEqual({ hour: 9, minute: 15 });
    expect(result.current.columns.minute.value).toBe("15");

    expect(result.current.columns.minute.options.some((option) => option.value === "13")).toBe(
      false,
    );
  });

  it("uncontrolled 상태에서 minuteStep이 변경되면 값을 다시 반올림한다", () => {
    const { result, rerender } = renderTimePicker({
      defaultValue: { hour: 10, minute: 15 },
      minuteStep: 5,
    });

    rerender({
      defaultValue: { hour: 10, minute: 15 },
      minuteStep: 30,
    });

    expect(result.current.value).toEqual({ hour: 10, minute: 30 });
    expect(result.current.columns.minute.value).toBe("30");
  });

  it("Period와 Hour 변경은 정규화된 minute 값을 보존한다", async () => {
    const onValueChange = rs.fn();

    const { result } = renderTimePicker({
      value: { hour: 10, minute: 13 },
      minuteStep: 10,
      onValueChange,
    });

    act(() => result.current.columns.hour.onValueChange("11"));
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 11, minute: 10 });
    await act(async () => {});

    act(() => result.current.columns.period.onValueChange("pm"));
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 22, minute: 10 });
    await act(async () => {});

    act(() => result.current.columns.minute.onValueChange("20"));
    expect(onValueChange).toHaveBeenLastCalledWith({ hour: 10, minute: 20 });
  });

  it("0시, 12시, 23시를 12시간제 값으로 변환한다", () => {
    const midnight = renderTimePicker({ value: { hour: 0, minute: 0 } });
    const noon = renderTimePicker({ value: { hour: 12, minute: 0 } });
    const lateNight = renderTimePicker({ value: { hour: 23, minute: 0 } });

    expect(midnight.result.current.columns.period.value).toBe("am");
    expect(midnight.result.current.columns.hour.value).toBe("12");
    expect(noon.result.current.columns.period.value).toBe("pm");
    expect(noon.result.current.columns.hour.value).toBe("12");
    expect(lateNight.result.current.columns.period.value).toBe("pm");
    expect(lateNight.result.current.columns.hour.value).toBe("11");
  });

  it("Hour 컬럼이 12시 경계를 지나면 Period를 함께 전환한다", () => {
    const noon = renderTimePicker({ defaultValue: { hour: 11, minute: 5 } });

    act(() => noon.result.current.columns.hour.onValueChange("12", { stepDelta: 1 }));

    expect(noon.result.current.value).toEqual({ hour: 12, minute: 5 });
    expect(noon.result.current.columns.period.value).toBe("pm");

    const midnight = renderTimePicker({ defaultValue: { hour: 23, minute: 5 } });

    act(() => midnight.result.current.columns.hour.onValueChange("12", { stepDelta: 1 }));

    expect(midnight.result.current.value).toEqual({ hour: 0, minute: 5 });
    expect(midnight.result.current.columns.period.value).toBe("am");
  });

  it("Hour 컬럼을 역방향으로 12시 경계 너머 이동하면 Period를 되돌린다", () => {
    const beforeNoon = renderTimePicker({ defaultValue: { hour: 12, minute: 5 } });

    act(() => beforeNoon.result.current.columns.hour.onValueChange("11", { stepDelta: -1 }));

    expect(beforeNoon.result.current.value).toEqual({ hour: 11, minute: 5 });
    expect(beforeNoon.result.current.columns.period.value).toBe("am");

    const previousDay = renderTimePicker({ defaultValue: { hour: 0, minute: 5 } });

    act(() => previousDay.result.current.columns.hour.onValueChange("11", { stepDelta: -1 }));

    expect(previousDay.result.current.value).toEqual({ hour: 23, minute: 5 });
    expect(previousDay.result.current.columns.period.value).toBe("pm");
  });

  it("Minute 컬럼의 순환은 시를 변경하지 않는다", () => {
    const forward = renderTimePicker({ defaultValue: { hour: 10, minute: 55 } });

    act(() => forward.result.current.columns.minute.onValueChange("0", { stepDelta: 1 }));

    expect(forward.result.current.value).toEqual({ hour: 10, minute: 0 });

    const backward = renderTimePicker({ defaultValue: { hour: 10, minute: 0 } });

    act(() => backward.result.current.columns.minute.onValueChange("55", { stepDelta: -1 }));

    expect(backward.result.current.value).toEqual({ hour: 10, minute: 55 });
  });

  it("locale에 따라 option label과 column 순서를 구성한다", () => {
    const ko = renderTimePicker({ locale: "ko-KR" });
    const en = renderTimePicker({ locale: "en-US" });

    expect(ko.result.current.columns.period.options.map((option) => option.label)).toEqual([
      "오전",
      "오후",
    ]);

    expect(ko.result.current.columnOrder).toEqual(["period", "hour", "minute"]);

    expect(en.result.current.columns.period.options.map((option) => option.label)).toEqual([
      "AM",
      "PM",
    ]);

    expect(en.result.current.columnOrder).toEqual(["hour", "minute", "period"]);
  });

  it("Intl 없이 언어 하위 태그로 locale을 고르고, 지원하지 않으면 en을 쓴다", () => {
    const ja = renderTimePicker({ locale: "ja-JP" });
    const fallbackList = renderTimePicker({ locale: ["fr-FR", "ko_KR"] });
    const unsupported = renderTimePicker({ locale: "fr-FR" });

    expect(ja.result.current.columns.period.options.map((option) => option.label)).toEqual([
      "午前",
      "午後",
    ]);

    expect(ja.result.current.columnOrder).toEqual(["period", "hour", "minute"]);
    expect(fallbackList.result.current.columns.period.options[0]?.label).toBe("오전");
    expect(unsupported.result.current.columns.period.options[1]?.label).toBe("PM");
    expect(unsupported.result.current.columnOrder).toEqual(["hour", "minute", "period"]);
  });

  it("시는 숫자 그대로, 분은 두 자리로 표시한다", () => {
    const { result } = renderTimePicker({ minuteStep: 15 });

    expect(result.current.columns.hour.options.map((option) => option.label)).toEqual(
      Array.from({ length: 12 }, (_, index) => String(index + 1)),
    );

    expect(result.current.columns.minute.options.map((option) => option.label)).toEqual([
      "00",
      "15",
      "30",
      "45",
    ]);
  });

  it("disabled에서는 변경하지 않는다", () => {
    const onValueChange = rs.fn();

    const disabled = renderTimePicker({
      defaultValue: { hour: 10, minute: 0 },
      onValueChange,
      disabled: true,
    });

    act(() => disabled.result.current.columns.hour.onValueChange("11"));

    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("범위를 벗어나거나 정수가 아닌 값이면 error를 throw한다", () => {
    expect(() => renderTimePicker({ value: { hour: 24, minute: 0 } })).toThrow(RangeError);
    expect(() => renderTimePicker({ defaultValue: { hour: 10, minute: -1 } })).toThrow(RangeError);
    expect(() => renderTimePicker({ value: { hour: 10.5, minute: 0 } })).toThrow(RangeError);
  });

  it("유효하지 않은 minuteStep이면 error를 throw한다", () => {
    expect(() =>
      renderTimePicker({
        minuteStep: 3 as UseTimePickerProps["minuteStep"],
      }),
    ).toThrow(RangeError);
  });
});

describe("useTimePicker render scenarios", () => {
  it("uncontrolled", async () => {
    const initialProps: UseTimePickerProps = { defaultValue: { hour: 10, minute: 15 } };
    let hook!: ReturnType<typeof renderTimePicker>;

    await expectRenderSnapshot(() => {
      hook = renderTimePicker(initialProps);
    }, "mount");

    await expectRenderSnapshot(() => hook.rerender(initialProps), "rerender");

    await expectRenderSnapshot(
      () => act(() => hook.result.current.columns.hour.onValueChange("11")),
      "change hour",
    );

    expect(hook.result.current.value).toEqual({ hour: 11, minute: 15 });

    await expectRenderSnapshot(
      () => act(() => hook.result.current.columns.minute.onValueChange("30")),
      "change minute",
    );

    expect(hook.result.current.value).toEqual({ hour: 11, minute: 30 });

    await expectRenderSnapshot(
      () => act(() => hook.result.current.columns.period.onValueChange("pm")),
      "change period",
    );

    expect(hook.result.current.value).toEqual({ hour: 23, minute: 30 });
  });

  it("controlled value prop change", async () => {
    const onValueChange = rs.fn();
    let hook!: ReturnType<typeof renderTimePicker>;

    await expectRenderSnapshot(() => {
      hook = renderTimePicker({ value: { hour: 9, minute: 0 }, onValueChange });
    }, "mount");

    await expectRenderSnapshot(
      () => act(() => hook.result.current.columns.hour.onValueChange("10")),
      "request change",
    );

    expect(onValueChange).toHaveBeenCalledWith({ hour: 10, minute: 0 });
    expect(hook.result.current.value).toEqual({ hour: 9, minute: 0 });

    await expectRenderSnapshot(
      () => hook.rerender({ value: { hour: 10, minute: 0 }, onValueChange }),
      "update value prop",
    );

    expect(hook.result.current.value).toEqual({ hour: 10, minute: 0 });
  });

  it("disabled", async () => {
    const onValueChange = rs.fn();
    let hook!: ReturnType<typeof renderTimePicker>;

    await expectRenderSnapshot(() => {
      hook = renderTimePicker({
        defaultValue: { hour: 10, minute: 0 },
        disabled: true,
        onValueChange,
      });
    }, "mount");

    await expectRenderSnapshot(
      () => act(() => hook.result.current.columns.hour.onValueChange("11")),
      "change disabled",
    );

    expect(onValueChange).not.toHaveBeenCalled();
    expect(hook.result.current.value).toEqual({ hour: 10, minute: 0 });
  });
});
