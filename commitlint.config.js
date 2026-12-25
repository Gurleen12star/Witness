export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-enum": [
      2,
      "always",
      [
        "repo",
        "web",
        "api",
        "db",
        "shared",
        "ui",
        "recorder",
        "extension",
        "ci",
        "deps",
        "docs",
        "content",
        "mini",
      ],
    ],
  },
};
