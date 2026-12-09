import { normalizeBirthDate as normalizeBirthDateCore } from "@seed-design/headless-core";

export { digitsOnly } from "@seed-design/headless-core";

/**
 * OS 자동완성이 넣은 날짜(`yyyy-MM-dd`, `yyyy. MM. dd.`, `yyyyMMdd` 등)를 Segment 길이에 맞춘다.
 * length 6 → `yyMMdd`, 8 → `yyyyMMdd`. 날짜 형태가 아니면 null을 반환한다.
 */
export function normalizeBirthDate(
  value: string,
  length: number,
  { allowCompact = true }: { allowCompact?: boolean } = {},
) {
  return normalizeBirthDateCore(value, length, { allowCompact });
}
