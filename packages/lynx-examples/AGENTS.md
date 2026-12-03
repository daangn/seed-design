# packages/lynx-examples

Lynx 문서 예제(`src/<component>/<scenario>.tsx`)와 discovery·ID 계약·호스트 배치 규칙, `examples/lynx-spa`가 쓰는 catalog Rsbuild 플러그인을 제공하는 private 소스 패키지다. 예제 작성 규칙은 `src/AGENTS.md`에 있다. 빌드 산출물 없이 docs와 lynx-spa가 `.ts`를 그대로 import한다. 사이트 게시 파이프라인은 `docs/scripts/lynx-examples`에 남는다.

## 검증

- 테스트 → `bun test packages/lynx-examples`
- 타입 → `bun --filter @seed-design/lynx-examples typecheck`(예제는 `tsconfig.json`, `tooling/`은 `tsconfig.tooling.json`)
- 소비자 → `bun --filter lynx-spa build`, `bun --filter @seed-design/docs build:lynx-examples`

## 규칙

- 저장소 경로는 `tooling/paths.ts`에서만 선언한다. 예제가 import하는 `@/components/ui`의 대상(`LYNX_REGISTRY_UI_DIRECTORY`)도 여기서 정하고, docs `lynx.config.ts`와 `pluginLynxExamples`가 함께 쓴다 → 소비자 config에 같은 alias 경로를 따로 쓰지 않는다.
- `LYNX_REGISTRY_UI_DIRECTORY`가 docs를 가리키는 것은 의도한 예외다. registry snippet은 CLI registry 원천이라 docs가 소유한다 → docs를 이 패키지의 의존성으로 추가하지 않는다. 순환 의존이 생긴다.
- `prepare-workspace` script는 docs의 `prepare:lynx-workspace`와 lynx-spa의 `dev`·`build`가 `bun --filter @seed-design/lynx-examples prepare-workspace`로 실행한다 → 동작을 바꾸면 두 `package.json`의 호출을 함께 확인한다.
- `src/catalog.ts`는 `pluginLynxExamples`가 만드는 가상 module 경로다 → 디스크에 같은 이름의 파일을 만들지 않는다.
- 예제 ID(`lynx/<component>/<scenario>`)는 docs manifest key, MDX `name`, Probelynx ID의 원천이다 → `discovery.ts`의 ID 규칙을 바꾸지 않는다.
