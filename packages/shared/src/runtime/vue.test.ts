import { describe, expect, it } from "vitest";
import { compileVue } from "./vue.js";

describe("compileVue", () => {
  it("exposes what an indented <script setup> declares to the template", () => {
    const out = compileVue(
      [
        "<script setup>",
        '  import { ref } from "vue";',
        "  const total = ref(0);",
        "  function add() {",
        "    const step = 10;",
        "    total.value += step;",
        "  }",
        "</script>",
        "<template><p>{{ total }}</p></template>",
      ].join("\n"),
    );
    expect(out).toContain("return { ref, total, add };");
    expect(out).not.toContain("step }");
  });

  it("exposes array-destructured bindings", () => {
    const out = compileVue(
      "<script setup>\nconst [open, toggle] = useToggle();\n</script>\n<template><p>{{ open }}</p></template>",
    );
    expect(out).toContain("open, toggle");
  });
});
