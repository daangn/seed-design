---
"@seed-design/lynx-react-image": minor
"@seed-design/lynx-react": patch
---

이미지의 `load`·`error` 이벤트가 화면에서 바뀌는 부분만 다시 렌더링합니다.

- `Image.Root`가 로딩 상태를 바뀔 때마다 하위 트리 전체를 다시 렌더링하지 않습니다. `Image.Fallback`처럼 상태를 읽는 slot만 다시 렌더링합니다.
- 로딩 완료 여부만 구독하는 `useImageLoaded()`를 추가합니다. `loading`과 `error` 사이의 전환에는 다시 렌더링하지 않습니다.
- `ImageFrame`, `Avatar`는 `useImageLoaded()`를 사용해 실패한 이미지의 `error` 이벤트로 commit을 만들지 않습니다.
