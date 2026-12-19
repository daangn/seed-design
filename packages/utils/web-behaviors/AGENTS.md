# packages/utils/web-behaviors

React·Solid·Effect UI 등 웹 프레임워크가 공유하는 subpath 전용 조립형 Web DOM 동작 패키지(`@seed-design/web-behaviors`)다.

## 검증

- `bun test packages/utils/web-behaviors && bun --filter @seed-design/web-behaviors typecheck`
- `bun --filter @seed-design/web-behaviors build && bun --filter @seed-design/web-behaviors lint:publish`

## 규칙

- 루트 `"."` barrel export(`src/index.ts`, `main`, `types` 루트 필드)를 두지 않는다 → 기능별 subpath만 `package.json`의 `exports`에 dual ESM/CJS로 선언한다.
- `react`, `react-dom`, `@types/react` 의존성과 프레임워크 전용 타입을 넣지 않는다 → 표준 Web DOM API와 최소 구조적 이벤트 인터페이스만 사용한다.
- 컴포넌트 상태를 소유하는 가변 전역 스토어를 두지 않는다 → 순수 상태 투영·전이 함수와 `(target, options) => cleanup` 형태의 DOM 컨트롤러만 둔다.
- 모든 공개 export 선언에 `/** @internal */` JSDoc을 붙인다.
