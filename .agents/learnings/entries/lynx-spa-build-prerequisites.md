---
id: lynx-spa-build-prerequisites
description: 새 worktree에서 기기 검증용 `bun --filter lynx-spa build`(production bundle)를 처음 실행하거나, 이 build가 `@seed-design/rsbuild-plugin-lynx-icon/lib/index.js` 또는 `@seed-design/tailwind3-plugin/lib/index.cjs`의 `ERR_MODULE_NOT_FOUND`·`Cannot find module`로 멈출 때 읽는다. headless lib 선행 build에서 Ultra가 `No changes. Skipping build...`를 출력했는데도 소비 build가 headless 패키지 해석 실패나 TS2307로 멈출 때도 읽는다. `prepare-workspace.ts`가 준비하지 않는 두 plugin lib와 headless lib의 선행 build 순서와 Ultra cache를 무시하는 `--rebuild` 조건을 다룬다. ASSET_PREFIX·기기 URL 조건은 `examples/lynx-spa/AGENTS.md`에 있다.
scope: ["examples/lynx-spa/**", "packages/lynx-examples/src/**", "packages/lynx-react/**", "packages/lynx-react-headless/**"]
status: promoted
related: ["workspace-installation"]
promoted_to: ["examples/lynx-spa/AGENTS.md"]
---

# lynx-spa production build는 icon·tailwind plugin lib를 먼저 build해야 한다

## 교훈과 다음 행동

- 새 worktree에서 `examples/lynx-spa`를 build하기 전에 설치 상태를 맞추고(`workspace-installation`) 두 plugin을 먼저 build한다.
  - `bun --filter @seed-design/rsbuild-plugin-lynx-icon build`
  - `bun --filter @seed-design/tailwind3-plugin build`
- 그다음 `ASSET_PREFIX=<기기에서 접근 가능한 URL>/ bun --filter lynx-spa build`를 실행한다. `packages/lynx-examples/tooling/prepare-workspace.ts`(`ultra -r --build --filter @seed-design/lynx-react build`)는 `@seed-design/lynx-react`만 빌드한다. filter에 `+`가 없어 headless 등 의존 workspace lib는 빌드하지 않는다. 새 worktree에서는 `bun lynx-headless:build`(루트 `package.json`)로 먼저 준비한다.
- 두 오류는 순서대로 하나씩 드러난다. icon plugin 오류는 config 로드 단계, tailwind plugin 오류는 Rspack bundle 단계에서 난다. 첫 오류만 고치고 다시 실행하면 두 번째 오류가 나므로, 두 plugin을 함께 build한다.
- headless lib 선행 build(`ultra -r --build`)에서 일부 패키지가 `No changes. Skipping build...`로 넘어갔는데 그 패키지 lib을 소비하는 build가 해석 실패나 TS2307로 멈추면, 같은 filter에 `--rebuild`를 더해 cache를 무시하고 다시 build한다. 이 cache skip을 lib이 준비됐다는 증거로 보지 않는다.

## 발생 근거와 적용 조건

- 원인: `examples/lynx-spa/lynx.config.ts`가 `@seed-design/rsbuild-plugin-lynx-icon`을 import하고, `examples/lynx-spa/tailwind.config.ts`가 `@seed-design/tailwind3-plugin`을 import한다. 두 패키지는 `lib/` 산출물을 commit하지 않는다. `packages/lynx-examples/tooling/prepare-workspace.ts`는 `@seed-design/lynx-react`만 build한다(filter에 `+`가 없어 의존 lib는 포함되지 않는다). 루트 `lynx:generate`는 tailwind plugin만 build하고 icon plugin은 build하지 않는다.
- 상황: `bun install`과 `bun lynx-headless:build`만 마친 worktree에서 `bun --filter lynx-spa build`가 먼저 `Cannot find module '.../node_modules/@seed-design/rsbuild-plugin-lynx-icon/lib/index.js' imported from .../lynx.config.ts`로 멈췄다. 이 plugin을 build한 뒤에는 `Cannot find module '.../@seed-design/tailwind3-plugin/lib/index.cjs'`로 Rspack build가 실패했다. 두 plugin을 build한 뒤에는 build가 성공했다.
- 피할 패턴: 첫 `ERR_MODULE_NOT_FOUND`를 설치 누락으로 보고 `bun install`을 반복하는 것. `lynx:generate`로 모든 선행 build가 끝난다고 가정하는 것.
- 상황: 새 worktree에서 작업 중인 패키지를 제외한 기존 headless 33개를 이름 filter로 `ultra -r --build`했다. `floating`이 `No changes. Skipping build...`를 출력했고, 그 lib을 소비하는 `menu`가 TS2307로 실패했다. 이어진 lynx-spa build도 아직 없는 `toggle` lib 해석에서 실패했다. 같은 filter에 `--rebuild`를 더하자 headless build, scale-feedback build, lynx-spa production build가 모두 통과했다.
- 근거: Ultra 3.10.5 `node_modules/ultra-runner/lib/build.js`의 `needsBuild()`(75–97행)는 패키지의 `.ultra.cache.json`(gitignore 대상)에 기록한 Git 입력 hash·mtime과 의존 cache를 비교할 뿐, export 산출물이 있는지는 검사하지 않는다. lib 없이 cache만 남은 경위는 확인하지 못했다[추론: 이전 build 차수의 cache가 남은 상태].

## 변경 이력

- 2026-09-30: ReactionButton 기기 검증 중 확인한 선행 build 순서를 기록했다.
- 2026-10-06: PullToRefresh 환경 준비에서 Ultra cache skip과 `--rebuild` 조건을 추가했다.
- 2026-10-22: `prepare-workspace.ts`가 lynx-react의 의존 lib까지 빌드한다는 전제를 고치고 `bun lynx-headless:build` 선행 단계를 넣었다. 근거는 `prepare-workspace.ts`의 명령과 SEED-3 리뷰의 Ultra 3.10.5 fixture 결과(`--filter app`은 app만, `--filter +app`일 때만 lib까지 빌드)다. 이 항목에서 실행 재검증은 하지 않았다.
- 2026-11-18: `lynx-spa-dev-prerequisites`와 합쳐 `examples/lynx-spa/AGENTS.md`「workspace 준비」로 승격했다. 두 plugin·headless lib 선행 빌드와 `--rebuild` 조건이 lynx-spa를 처음 띄우는 모든 작업에 적용되기 때문이다. 실행 재검증은 하지 않았다.
- 2026-12-03: Lynx 예제 원천·layout 계약·workspace 준비 script가 `packages/lynx-examples`로 이동해 경로를 고쳤다. 실행 재검증은 하지 않았다.
