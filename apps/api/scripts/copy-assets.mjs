// The build only compiles TypeScript; the bundled DOM that grades React tasks is plain
// JavaScript, so it is copied next to the compiled grader.
import { cpSync } from "node:fs";

cpSync("src/modules/grading/vendor", "dist/modules/grading/vendor", { recursive: true });

cpSync("src/modules/grading/native/harness", "dist/modules/grading/native/harness", {
  recursive: true,
});
