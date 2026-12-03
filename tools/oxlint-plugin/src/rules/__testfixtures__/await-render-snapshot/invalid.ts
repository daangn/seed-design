import { expectRenderSnapshot, expectRenderSnapshot as measure } from "@seed-design/lynx-vitest-config/renders";

export function test(action: () => void) {
  expectRenderSnapshot(action);
  void measure(action);
  const pending = expectRenderSnapshot(action);
  return pending;
}
