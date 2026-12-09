import {
  a,
  b,
} from "./a";
import { c } from "./c";

const x = a;
const y = b;

function run() {
  const first = x;
  const second = y;

  if (first > 0) {
    return second;
  }

  // Leading comment after a blank line.
  const obj = {
    c,
  };

  return obj;
}

export { run };
