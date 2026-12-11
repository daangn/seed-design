import {
  RADIO_GROUP_ITEMS,
  radioGroupScenarios,
  runScenarios,
  type SuiteProps,
} from "@seed-design/headless-parity";
import { act, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "bun:test";

import {
  RadioGroupItem,
  RadioGroupItemControl,
  RadioGroupItemHiddenInput,
  RadioGroupRoot,
} from "./RadioGroup";
import { useRadioGroupContext } from "./useRadioGroupContext";

type Props = SuiteProps<typeof radioGroupScenarios>;

function State() {
  const { value } = useRadioGroupContext();
  return <span data-testid="state">{JSON.stringify({ value: value ?? null })}</span>;
}

function RadioGroup({ disabledItems = [], ...props }: Props) {
  return (
    <RadioGroupRoot data-testid="root" {...props}>
      <State />
      {RADIO_GROUP_ITEMS.map((value) => (
        <RadioGroupItem
          key={value}
          value={value}
          disabled={disabledItems.includes(value)}
          data-testid={`item-${value}`}
        >
          <RadioGroupItemControl />
          <RadioGroupItemHiddenInput aria-label={value} />
        </RadioGroupItem>
      ))}
    </RadioGroupRoot>
  );
}

runScenarios(
  radioGroupScenarios,
  {
    platform: "react",
    render(props) {
      const user = userEvent.setup();
      const { getByTestId, getByLabelText, rerender } = render(<RadioGroup {...props} />);

      return {
        async setProps(next) {
          await act(async () => rerender(<RadioGroup {...next} />));
        },
        async press(_part, key) {
          await user.click(getByLabelText(`${key}`));
        },
        readSlot(part, key) {
          if (part === "item") {
            return { checked: getByTestId(`item-${key}`).hasAttribute("data-checked") };
          }

          const root = getByTestId("root");
          const { value } = JSON.parse(getByTestId("state").textContent ?? "");

          return {
            value: value ?? undefined,
            disabled: root.hasAttribute("data-disabled"),
            invalid: root.hasAttribute("data-invalid"),
          };
        },
      };
    },
  },
  { describe, it, expect },
);
