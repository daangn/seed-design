import { expectRenderSnapshot } from "@seed-design/lynx-vitest-config/renders";

function expectOther(_action: () => void) {}

export async function awaited(action: () => void) {
  await expectRenderSnapshot(action);
  expectOther(action);
}

export function returned(action: () => void) {
  return expectRenderSnapshot(action);
}

export const arrow = (action: () => void) => expectRenderSnapshot(action);
