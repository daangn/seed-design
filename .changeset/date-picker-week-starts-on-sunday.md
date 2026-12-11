---
"@seed-design/react-date-picker": minor
"@seed-design/react": minor
---

`DatePicker`에서 `weekStartsOn`을 생략하면 `locale`과 관계없이 일요일로 시작합니다. Lynx `DatePicker`와 같은 기본값입니다.

이전에는 `locale`의 지역에서 주 시작 요일을 정했습니다. `en-GB`·`de-DE`·`fr-FR`처럼 월요일로 시작하던 locale도 이제 일요일로 시작합니다. 월요일 시작을 유지하려면 `weekStartsOn={1}`을 넘기세요.

```tsx
<DatePicker locale="en-GB" weekStartsOn={1} />
```
