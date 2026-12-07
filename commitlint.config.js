export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      ["repo", "web", "api", "db", "ui", "recorder", "extension", "ci", "deps", "docs"],
    ],
  },
};
