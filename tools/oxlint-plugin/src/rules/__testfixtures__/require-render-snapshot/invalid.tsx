import { render } from "@lynx-js/react/testing-library";
import { expectRenderSnapshot } from "./other-module";

export async function test() {
  await expectRenderSnapshot(() => render(<view />));
}
