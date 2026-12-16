import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "bun:test";
import type * as React from "react";

import { FieldRoot } from "../Field/Field";
import { QuantityPicker } from "./index";
import type { QuantityPickerRootProps } from "./QuantityPicker";

afterEach(() => {
  document.body.replaceChildren();
});

describe("QuantityPicker", () => {
  it("값 표시 슬롯 양옆에 divider DOM을 배치하고 action icon slot을 연결한다", () => {
    const { getByLabelText, getByText, container } = render(
      <QuantityPicker.Root defaultValue={1} min={0} max={5} aria-label="수량">
        <QuantityPicker.DecrementButton aria-label="줄이기" icon={<svg />} />
        <QuantityPicker.ValueDisplay />
        <QuantityPicker.IncrementButton aria-label="늘리기" icon={<svg />} />
        <QuantityPicker.HiddenInput name="quantity" />
      </QuantityPicker.Root>,
    );

    const valueDisplay = getByText("1").closest(".seed-quantity-picker__valueDisplay");
    if (!valueDisplay) throw new Error("값 표시를 찾을 수 없습니다.");
    const decrementButton = getByLabelText("줄이기");
    const incrementButton = getByLabelText("늘리기");

    expect(valueDisplay).toHaveClass("seed-quantity-picker__valueDisplay");
    expect(valueDisplay.previousElementSibling).toHaveClass("seed-quantity-picker__divider");
    expect(valueDisplay.nextElementSibling).toHaveClass("seed-quantity-picker__divider");
    expect(valueDisplay.previousElementSibling?.previousElementSibling).toBe(decrementButton);
    expect(valueDisplay.nextElementSibling?.nextElementSibling).toBe(incrementButton);

    expect(getByLabelText("줄이기").firstElementChild).toHaveClass(
      "seed-quantity-picker__decrementIcon",
    );

    expect(getByLabelText("줄이기").firstElementChild).toHaveAttribute("aria-hidden", "true");

    expect(getByLabelText("늘리기").firstElementChild).toHaveClass(
      "seed-quantity-picker__incrementIcon",
    );

    expect(container.querySelectorAll(".seed-quantity-picker__divider")).toHaveLength(2);
  });

  it("fallback children은 버튼의 접근 가능한 이름으로 유지한다", () => {
    const { getByRole } = render(
      <QuantityPicker.Root min={0} max={5} aria-label="수량">
        <QuantityPicker.DecrementButton>수량 줄이기</QuantityPicker.DecrementButton>
        <QuantityPicker.ValueDisplay />
        <QuantityPicker.IncrementButton>수량 늘리기</QuantityPicker.IncrementButton>
      </QuantityPicker.Root>,
    );

    expect(getByRole("button", { name: "수량 줄이기" })).toBeInTheDocument();
    expect(getByRole("button", { name: "수량 늘리기" })).toBeInTheDocument();
  });

  it("직접 인접한 action과 값 표시 사이에만 divider를 삽입한다", () => {
    const { container } = render(
      <QuantityPicker.Root min={0} max={5} aria-label="수량">
        <QuantityPicker.DecrementButton aria-label="줄이기" icon={<svg />} />
        <QuantityPicker.ValueDisplay />
        <QuantityPicker.HiddenInput name="quantity" />
      </QuantityPicker.Root>,
    );

    expect(container.querySelectorAll(".seed-quantity-picker__divider")).toHaveLength(1);
  });

  it("fill layout이면 부모 Flex 레이아웃의 여유 공간을 채우는 class를 적용한다", () => {
    const { getByLabelText } = render(
      <QuantityPicker.Root layout="fill" min={0} max={5} aria-label="수량">
        <QuantityPicker.ValueDisplay />
      </QuantityPicker.Root>,
    );

    expect(getByLabelText("수량")).toHaveClass("seed-quantity-picker__root--layout_fill");
  });

  it("최대값의 자릿수만큼 0으로 채운 숨김 요소로 값 표시 너비를 확보한다", () => {
    const { container } = render(
      <QuantityPicker.Root min={0} max={123} aria-label="수량">
        <QuantityPicker.DecrementButton aria-label="줄이기" icon={<svg />} />
        <QuantityPicker.ValueDisplay />
        <QuantityPicker.IncrementButton aria-label="늘리기" icon={<svg />} />
      </QuantityPicker.Root>,
    );

    const placeholder = container.querySelector(".seed-quantity-picker__valueDisplayPlaceholder");

    expect(placeholder).toHaveAttribute("aria-hidden", "true");
    expect(placeholder).toHaveTextContent("000");
  });

  it("숨김 요소에도 getValueText를 적용해 포매팅된 값의 너비를 확보한다", () => {
    const { container } = render(
      <QuantityPicker.Root
        min={0}
        max={123}
        getValueText={(valueText, value) => `${valueText}개(${value.toString()})`}
        aria-label="수량"
      >
        <QuantityPicker.ValueDisplay />
      </QuantityPicker.Root>,
    );

    const placeholder = container.querySelector(".seed-quantity-picker__valueDisplayPlaceholder");

    expect(placeholder).toHaveTextContent("000개(000)");
  });

  it("범위 끝에서는 해당 action icon에도 disabled state를 전달한다", () => {
    const { getByLabelText } = render(
      <QuantityPicker.Root min={0} max={1} value={1} aria-label="수량">
        <QuantityPicker.DecrementButton aria-label="줄이기" icon={<svg />} />
        <QuantityPicker.ValueDisplay />
        <QuantityPicker.IncrementButton aria-label="늘리기" icon={<svg />} />
      </QuantityPicker.Root>,
    );

    expect(getByLabelText("늘리기").firstElementChild).toHaveAttribute("data-disabled");
  });
});

type FieldState = { disabled: boolean; readOnly: boolean; invalid: boolean };

function renderInField(
  props: Partial<Pick<QuantityPickerRootProps, "disabled" | "readOnly" | "invalid">>,
  field?: React.ComponentProps<typeof FieldRoot>,
) {
  const picker = (
    <QuantityPicker.Root defaultValue={1} min={0} max={5} aria-label="Quantity" {...props}>
      <QuantityPicker.DecrementButton aria-label="Decrease" />
      <QuantityPicker.ValueDisplay />
      <QuantityPicker.IncrementButton aria-label="Increase" />
    </QuantityPicker.Root>
  );

  const { getByRole, getByLabelText } = render(
    field ? <FieldRoot {...field}>{picker}</FieldRoot> : picker,
  );

  return { root: getByRole("group"), increment: getByLabelText("Increase") };
}

function expectState({ root, increment }: ReturnType<typeof renderInField>, state: FieldState) {
  expect(root.hasAttribute("data-disabled")).toBe(state.disabled);
  expect(root.hasAttribute("data-readonly")).toBe(state.readOnly);
  expect(root.hasAttribute("data-invalid")).toBe(state.invalid);
  expect((increment as HTMLButtonElement).disabled).toBe(state.disabled);
  expect(increment.getAttribute("aria-disabled") === "true").toBe(state.disabled || state.readOnly);
}

describe("QuantityPicker Field inheritance", () => {
  it("inherits disabled, readOnly, and invalid from Field", () => {
    expectState(renderInField({}, { disabled: true, readOnly: true, invalid: true }), {
      disabled: true,
      readOnly: true,
      invalid: true,
    });
  });

  it("applies control-only states inside a default Field", () => {
    expectState(renderInField({ disabled: true, readOnly: true, invalid: true }, {}), {
      disabled: true,
      readOnly: true,
      invalid: true,
    });
  });

  it("combines disabled and readOnly with OR and lets explicit invalid win", () => {
    expectState(
      renderInField(
        { disabled: false, readOnly: false, invalid: false },
        { disabled: true, readOnly: true, invalid: true },
      ),
      { disabled: true, readOnly: true, invalid: false },
    );
  });

  it("does not change the value when Field is readOnly", () => {
    const { increment } = renderInField({}, { readOnly: true });

    fireEvent.click(increment);

    expect(screen.getByText("1")).toBeInTheDocument();
  });

  it("keeps its own states outside a Field", () => {
    expectState(renderInField({}), { disabled: false, readOnly: false, invalid: false });
    document.body.replaceChildren();

    expectState(renderInField({ disabled: true, readOnly: true, invalid: true }), {
      disabled: true,
      readOnly: true,
      invalid: true,
    });
  });
});
