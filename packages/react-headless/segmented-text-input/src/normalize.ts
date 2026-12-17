import { normalizeBirthDate as domainNormalizeBirthDate } from "@seed-design/domain/segmented-input";

/**
 * OS 자동완성이 넣은 날짜(`yyyy-MM-dd`, `yyyy. MM. dd.`, `yyyyMMdd` 등)를 Segment 길이에 맞춘다.
 * length 6 → `yyMMdd`, 8 → `yyyyMMdd`. 날짜 형태가 아니면 null을 반환한다.
 */
export function normalizeBirthDate(
  value: string,
  length: number,
  options?: { allowCompact?: boolean },
): string | null {
  return domainNormalizeBirthDate(value, length, options);
}
