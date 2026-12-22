/** The rules module of each Monaco basic language: brackets, comments and auto-closing pairs. */
declare module "monaco-editor/esm/vs/basic-languages/*.js" {
  import type { languages } from "monaco-editor";
  export const conf: languages.LanguageConfiguration;
  export const language: languages.IMonarchLanguage;
}
