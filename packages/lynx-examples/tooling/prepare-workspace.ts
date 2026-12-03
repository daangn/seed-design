import { PACKAGE_DIRECTORY, REPOSITORY_DIRECTORY } from "./paths.js";
import { verifyLynxWorkspace } from "./workspace.js";

const build = Bun.spawnSync(
  ["bun", "ultra", "-r", "--build", "--filter", "@seed-design/lynx-react", "build"],
  { cwd: REPOSITORY_DIRECTORY, stdout: "inherit", stderr: "inherit", env: process.env },
);
if (build.exitCode !== 0) process.exit(build.exitCode);
await verifyLynxWorkspace();
console.log(`Lynx workspace 준비를 확인했습니다: ${PACKAGE_DIRECTORY}`);
