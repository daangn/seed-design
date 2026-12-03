import { LYNX_CACHE_SCHEMA_VERSION } from "./constants.js";
import type { LynxExampleEntry } from "@seed-design/lynx-examples/discovery";

export function createLynxCacheDigest(entries: LynxExampleEntry[]) {
  return [
    `schema:${LYNX_CACHE_SCHEMA_VERSION}`,
    ...entries
      .toSorted((a, b) => a.id.localeCompare(b.id))
      .flatMap(({ id, entryKey }) => [id, entryKey]),
    "environments:web,lynx",
  ];
}
