import { y } from "../../b/src/y";
import "../../b";
import type { T } from "../../b/src/types";
export { z } from "../../b/src/z";
export * from "../../b/src/all";
export const lazy = () => import("../../b/src/lazy");
export const required = require("../../b/src/required");
import legacy = require("../../b/src/legacy");

export { y, legacy };
export type { T };
