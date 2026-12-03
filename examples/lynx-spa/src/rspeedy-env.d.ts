/// <reference types="@lynx-js/rspeedy/client" />

declare module "@karrotmarket/icon-data/*.json" {
  interface RawIconData {
    name: string;
  }

  const data: Record<string, RawIconData>;
  export default data;
}

declare module "lynx-examples-catalog" {
  import type { LynxPlaygroundExample } from "@seed-design/lynx-examples/contract";

  export const examples: readonly LynxPlaygroundExample[];
}
