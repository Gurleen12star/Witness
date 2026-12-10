import { LESSONS, getTask } from "@witness/content";
import { TASKS_PRIVATE } from "@witness/content/private";
import type { Check, Files } from "@witness/shared";
import { describe, expect, it } from "vitest";
import { quickjsGrader } from "./grader.js";

const scenario = (
  label: string,
  steps: Extract<Check, { kind: "scenario" }>["steps"],
  expectations: Extract<Check, { kind: "scenario" }>["expect"],
  at?: string,
): Check => ({ kind: "scenario", label, steps, expect: expectations, ...(at ? { at } : {}) });

const grade = (files: Files, checks: Check[]) => quickjsGrader.grade(files, checks, "vue");

const vueTaskIds = Object.keys(TASKS_PRIVATE).filter((id) => id.startsWith("vue-"));

describe("the Vue engine", () => {
  it("runs <script setup>, v-model, v-for, v-if and child components", async () => {
    const files: Files = {
      "App.vue": `<script setup>
import { ref, computed } from "vue";
import Item from "./Item.vue";
const items = ref(["a", "b"]);
const text = ref("");
const empty = computed(() => items.value.length === 0);
function add() { if (text.value) items.value.push(text.value); text.value = ""; }
</script>
<template>
  <main>
    <input id="t" v-model="text" />
    <button id="add" @click="add">Add</button>
    <p v-if="empty" id="none">none</p>
    <ul><Item v-for="i in items" :key="i" :name="i" /></ul>
  </main>
</template>
<style>
main { color: red; }
</style>
`,
      "Item.vue": `<script>
export default { props: { name: String } };
</script>
<template><li>{{ name }}</li></template>
`,
    };
    const results = await grade(files, [
      scenario(
        "start",
        [],
        [
          { selector: "li", count: 2 },
          { selector: "#none", exists: false },
        ],
      ),
      scenario(
        "add",
        [{ type: "#t", text: "c" }, { click: "#add" }],
        [
          { selector: "li", count: 3 },
          { selector: "#t", value: "" },
        ],
      ),
    ]);
    expect(results.filter((r) => !r.passed)).toEqual([]);
  });

  it("starts from main.js with vue-router and pinia", async () => {
    const files: Files = {
      "main.js": `import { createApp } from "vue";
import { createPinia } from "pinia";
import { createRouter, createWebHistory } from "vue-router";
import App from "./App.vue";
import Home from "./Home.vue";
import Who from "./Who.vue";
const router = createRouter({ history: createWebHistory(), routes: [
  { path: "/", component: Home },
  { path: "/who/:name", component: Who },
  { path: "/old", redirect: "/" },
] });
createApp(App).use(createPinia()).use(router).mount("#app");`,
      "store.js": `import { defineStore } from "pinia";
export const useCount = defineStore("count", { state: () => ({ n: 0 }), getters: { double: (s) => s.n * 2 }, actions: { inc() { this.n++; } } });`,
      "App.vue": `<script setup>
import { useCount } from "./store.js";
const c = useCount();
</script>
<template><nav><RouterLink id="who" to="/who/bina">Who</RouterLink><button id="inc" @click="c.inc()">+</button><span id="d">{{ c.double }}</span></nav><RouterView /></template>`,
      "Home.vue": `<template><h1>Home</h1></template>`,
      "Who.vue": `<script setup>
import { useRoute } from "vue-router";
const route = useRoute();
</script>
<template><h1>{{ route.params.name }}</h1></template>`,
    };
    const results = await grade(files, [
      scenario("home", [], [{ selector: "h1", text: "Home" }]),
      scenario("store", [{ click: "#inc" }, { click: "#inc" }], [{ selector: "#d", text: "4" }]),
      scenario("link", [{ click: "#who" }], [{ selector: "h1", text: "bina" }]),
      scenario("deep link", [], [{ selector: "h1", text: "ravi" }], "/who/ravi"),
      scenario("redirect", [], [{ selector: "h1", text: "Home" }], "/old"),
    ]);
    expect(results.filter((r) => !r.passed)).toEqual([]);
  });

  it("reports a broken component instead of hanging", async () => {
    const results = await grade({ "App.vue": "<template><p>{{ missing.x }}</p></template>" }, [
      scenario("start", [], [{ selector: "p", exists: true }]),
    ]);
    expect(results.every((r) => !r.passed)).toBe(true);
  });
});

describe("the Vue course", () => {
  it.each(vueTaskIds)(
    "task %s: the starter does not pass every check",
    async (id) => {
      const task = getTask(id);
      const secret = TASKS_PRIVATE[id];
      if (!task || !secret) throw new Error(id);
      const results = await quickjsGrader.grade(
        task.starter,
        [...task.visibleChecks, ...secret.hiddenChecks],
        task.language,
      );
      expect(results.some((r) => !r.passed)).toBe(true);
    },
    30_000,
  );

  const tryits = LESSONS.flatMap((lesson) =>
    lesson.id.startsWith("vue-")
      ? lesson.blocks.flatMap((block) =>
          block.type === "tryit" && block.language === "vue"
            ? [[lesson.id, block.code] as const]
            : [],
        )
      : [],
  );

  it("has a runnable example in each of the 18 lessons", () => {
    expect(tryits).toHaveLength(18);
  });

  it.each(tryits)(
    "lesson %s: the example component renders",
    async (_id, code) => {
      const results = await grade({ "App.vue": code }, [
        scenario("renders", [], [{ selector: "body *", exists: true }]),
      ]);
      expect(results.filter((r) => !r.passed)).toEqual([]);
    },
    30_000,
  );
});
