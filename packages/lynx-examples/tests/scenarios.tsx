import type { ComponentType } from "@lynx-js/react";
import { render } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";
import { beforeEach, describe, expect, it } from "@rstest/core";

export type ScenarioView = ReturnType<typeof render>;

/** 상호작용이 없는 시나리오에 쓴다. harness가 mount·rerender만 잰다. */
export const mountOnly = Symbol("mountOnly");

/** mount·rerender 측정 뒤 실행할 상호작용. 동작마다 `await expectRenderSnapshot(action, hint)`로 잰다. */
export type ScenarioCase = ((view: ScenarioView) => Promise<void>) | typeof mountOnly;

/** `text` 요소. testing-library query의 반환 타입이 넓어 여기서 좁힌다. */
export function getByText(view: ScenarioView, text: string) {
  return view.getByText(text) as HTMLElement;
}

/** `accessibility-label`이 `label`인 요소. Lynx 컴포넌트는 접근성 이름을 이 속성으로 둔다. */
export function getByLabel(view: ScenarioView, label: string) {
  const element = view.container.querySelector(`[accessibility-label="${label}"]`);
  if (element === null) throw new Error(`Missing element labelled "${label}"`);
  return element;
}

function loadScenarios(component: string, modules: Record<string, unknown>) {
  return Object.entries(modules).map(([path, module]) => {
    const name = path.slice(path.lastIndexOf("/") + 1, -".tsx".length);
    const Example = (module as { default?: unknown }).default;
    if (typeof Example !== "function") {
      throw new Error(`${component}/${name}.tsx must default export a component.`);
    }
    return [name, Example as ComponentType] as const;
  });
}

/**
 * 컴포넌트의 시나리오(`import.meta.glob("../src/<component>/*.tsx", { eager: true })`)마다 테스트를 하나 만든다.
 * 각 테스트는 dual-thread로 mount(hydration 포함)와 같은 element rerender를 잰 뒤 `cases[<scenario>]`를 실행한다.
 * 케이스가 없는 시나리오나 시나리오가 없는 케이스가 있으면 `has a case for every scenario`가 실패한다.
 */
export function describeScenarios(
  component: string,
  modules: Record<string, unknown>,
  cases: Record<string, ScenarioCase>,
) {
  const scenarios = loadScenarios(component, modules);

  describe(component, () => {
    beforeEach(() => {
      // `useIconColor`(3.5+)·`useScaleFeedback`(3.6+)가 main thread와 rAF callback에서 `getComputedStyleProperty`를 부른다.
      for (const thread of [
        lynxTestingEnv.mainThread.globalThis,
        lynxTestingEnv.backgroundThread.globalThis,
      ] as Record<string, unknown>[]) {
        thread.SystemInfo = { ...(thread.SystemInfo as object), lynxSdkVersion: "3.6" };
        thread.__GetComputedStyleByKey = () => "rgb(0, 0, 0)";
      }
    });

    it("has a case for every scenario", () => {
      const names = scenarios.map(([name]) => name);
      expect({
        scenariosWithoutCase: names.filter((name) => !Object.hasOwn(cases, name)),
        casesWithoutScenario: Object.keys(cases).filter((name) => !names.includes(name)),
      }).toEqual({ scenariosWithoutCase: [], casesWithoutScenario: [] });
    });

    for (const [name, Example] of scenarios) {
      const scenarioCase = cases[name];
      if (scenarioCase === undefined) continue;

      it(name, async () => {
        let view!: ScenarioView;
        await expectRenderSnapshot(() => {
          view = render(<Example />, { enableMainThread: true, enableBackgroundThread: true });
        }, "mount");
        await expectRenderSnapshot(() => view.rerender(<Example />), "rerender");
        if (scenarioCase !== mountOnly) await scenarioCase(view);
      });
    }
  });
}
