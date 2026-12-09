export function run(flag: boolean) {
  const a = 1;
  if (flag) {
    return a;
  }
  const b = 2;
  return b;
}

export function withTrailingComment() {
  const a = {
    value: 1,
  }; /*
    multiline trailing comment
  */
  const b = a.value;

  return b;
}
