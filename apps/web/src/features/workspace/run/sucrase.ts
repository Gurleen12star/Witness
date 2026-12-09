/**
 * The JSX compiler, behind a file of its own so the build names its chunk after it (and the bundle
 * budget can give it a limit). It loads only when a student first runs a React task.
 */
export { transform } from "sucrase";
