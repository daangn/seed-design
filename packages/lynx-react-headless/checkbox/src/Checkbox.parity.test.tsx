import { act, fireEvent, render } from "@lynx-js/react/testing-library";
import { checkboxScenarios, runScenarios, type SuiteProps } from "@seed-design/headless-parity";
import { FieldRoot } from "@seed-design/lynx-react-field";
import { describe, expect, it } from "@rstest/core";

import { Checkbox, useCheckboxContext } from "./index.js";

type Props = SuiteProps<typeof checkboxScenarios>;

function query(selector: string) {
  const element = elementTree.root?.querySelector(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

function State() {
  const { checked } = useCheckboxContext();
  return <text className="state">{JSON.stringify({ checked })}</text>;
}

function Harness({ field, ...props }: Props) {
  const checkbox = (
    <Checkbox.Root className="root" {...props}>
      <State />
    </Checkbox.Root>
  );

  return field ? <FieldRoot {...field}>{checkbox}</FieldRoot> : checkbox;
}

runScenarios(
  checkboxScenarios,
  {
    platform: "lynx",
    render(props) {
      const { rerender } = render(<Harness {...props} />);

      return {
        setProps(next) {
          rerender(<Harness {...next} />);
        },
        async press() {
          await act(async () => {
            fireEvent.tap(query(".root"));
          });
        },
        readSlot() {
          const root = query(".root");

          return {
            ...JSON.parse(query(".state").textContent ?? ""),
            indeterminate: root.getAttribute("accessibility-value") === "mixed",
            disabled: root.getAttribute("accessibility-traits") === "disabled",
          };
        },
      };
    },
  },
  { describe, it, expect },
);
