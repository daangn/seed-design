# packages/utils/domain

React·Lynx(Main Thread `with { runtime: "shared" }` 포함)와 향후 웹 프레임워크가 공유하는 subpath 전용 순수 도메인 계산·전이 패키지(`@seed-design/domain`)다.

## 검증

- `bun test packages/utils/domain && bun --filter @seed-design/domain typecheck`
- `bun --filter @seed-design/domain build && bun --filter @seed-design/domain lint:publish`

## 규칙

- 루트 `"."` barrel export(`src/index.ts`, `main`, `types` 루트 필드)와 모듈 최상위 호출식을 두지 않는다 → 기능별 subpath(`./field`, `./calendar`, `./slider`, `./pull` 등)만 `package.json`의 `exports`에 추가해 Lynx `"main thread"` `with { runtime: "shared" }` import 시 미사용 코드 유입을 차단한다.
- 가변 스토어(`subscribe`), 마이크로태스크, DOM·React·Lynx 타입, 단일 boolean/string 제어 상태 래퍼(`Checkbox`, `Switch`, `Tooltip`, `Tabs` 등)를 넣지 않는다 → 호스트 상태는 각 프레임워크의 고유 상태(`useControllableState` 등)가 소유하고, 이 패키지에는 비자명한 순수 도메인 계산·제약 검증·`(state, input, config) => { state, effects }` 전이 함수만 둔다.
- 모든 공개 export 선언에 `/** @internal */` JSDoc을 붙인다 → 사용자 공개 API가 아닌 내부 전이 패키지임을 표시한다.
- 주석은 영어로만 쓴다(`seed/no-korean-comment`) → 코드만으로 드러나지 않는 불변 조건과 외부 제약만 간결히 적는다.
