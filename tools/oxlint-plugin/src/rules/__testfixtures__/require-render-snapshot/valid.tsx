import { render } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "@seed-design/lynx-rstest-config/renders";

export async function test() {
  await expectRenderSnapshot(() => render(<view />));
}
