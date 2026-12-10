import { normalizeBirthDate as normalizeBirthDateCore } from "@seed-design/headless-core";

export { digitsOnly } from "@seed-design/headless-core";

/**
 * Normalizes a date string (e.g. `yyyy-MM-dd`, `yyyy. MM. dd.`, `yyyyMMdd`) to the segment length.
 * length 6 -> `yyMMdd`, 8 -> `yyyyMMdd`. Returns null if the input is not a recognized date.
 */
export function normalizeBirthDate(
  value: string,
  length: number,
  { allowCompact = true }: { allowCompact?: boolean } = {},
) {
  return normalizeBirthDateCore(value, length, { allowCompact });
}
