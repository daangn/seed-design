import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import {
  RADIO_GROUP_ITEMS,
  radioGroupScenarios,
  runScenarios,
  type SuiteProps,
} from "@seed-design/headless-parity";
import { describe, expect, it } from "@rstest/core";

import { RadioGroup, useRadioGroupContext } from "./index.js";

type Props = SuiteProps<typeof radioGroupScenarios>;

function query(selector: string) {
  const element = elementTree.root?.querySelector(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

function State() {
  const { value, invalid } = useRadioGroupContext();
  return <text className="state">{JSON.stringify({ value: value ?? null, invalid })}</text>;
}

function Harness({ disabledItems = [], ...props }: Props) {
  return (
    <RadioGroup.Root className="root" {...props}>
      <State />
      {RADIO_GROUP_ITEMS.map((value) => (
        <RadioGroup.Item
          key={value}
          className={`item-${value}`}
          value={value}
          disabled={disabledItems.includes(value)}
        />
      ))}
    </RadioGroup.Root>
  );
}

runScenarios(
  radioGroupScenarios,
  {
    platform: "lynx",
    render(props) {
      const { rerender } = render(<Harness {...props} />);

      return {
        setProps(next) {
          rerender(<Harness {...next} />);
        },
        async press(_part, key) {
          await act(async () => {
            fireEvent.tap(query(`.item-${key}`));
          });
        },
        readSlot(part, key) {
          if (part === "item") {
            return {
              checked: query(`.item-${key}`).getAttribute("accessibility-value") === "selected",
            };
          }

          const { value, invalid } = JSON.parse(query(".state").textContent ?? "");

          return {
            value: value ?? undefined,
            invalid,
            disabled: query(".root").getAttribute("accessibility-traits") === "disabled",
          };
        },
      };
    },
  },
  { describe, it, expect },
);
