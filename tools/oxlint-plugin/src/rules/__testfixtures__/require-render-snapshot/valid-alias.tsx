import { renderHook } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot as measure } from "@seed-design/lynx-rstest-config/renders";

export async function test() {
  await measure(() => renderHook(() => 1));
}
