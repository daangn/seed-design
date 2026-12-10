// 한국어 한 줄 주석
const a = 1;

/* 블록 주석에 한글이 포함됨 */
export const b = a + 1;

/** 내보내지 않은 선언의 JSDoc */
const c = 2;

/**
 * 내부 선언
 * @internal
 */
export const d = c;
