import type { Block } from "@witness/shared";
import { afterEach, describe, expect, it, vi } from "vitest";
import { blocksInHindi, canTranslate, inHindi } from "./translate";

const fake = { translate: (text: string) => Promise.resolve(`हि(${text})`) };
afterEach(() => vi.unstubAllGlobals());

describe("a chapter in Hindi", () => {
  it("keeps code and links exactly as they are", async () => {
    expect(await inHindi("Use **len** with `len(x)` and `x[1]` here", fake)).toBe(
      "हि(Use len with `len(x)` and `x[1]` here)",
    );
    const code: Block[] = [{ type: "p", text: "`a = 1`" }];
    expect(await blocksInHindi(code, fake)).toEqual(code);
  });
  it("stays in English when the translator loses a piece of code", async () => {
    const careless = { translate: () => Promise.resolve("कुछ और") };
    expect(await inHindi("Run `git add` first", careless)).toBe("Run `git add` first");
  });
  it("translates what explains, and leaves programs and questions alone", async () => {
    const blocks: Block[] = [
      { type: "p", text: "Hello there" },
      { type: "list", items: ["first one", "second one"] },
      { type: "code", language: "python", code: "print(1)" } as Block,
      { type: "check", id: "q", question: "What is it?", options: ["a", "b"], answer: 0, why: "x" },
    ];
    const hindi = await blocksInHindi(blocks, fake);
    expect(hindi[0]).toEqual({ type: "p", text: "हि(Hello there)" });
    expect(hindi[1]).toMatchObject({ items: ["हि(first one)", "हि(second one)"] });
    expect(hindi.slice(2)).toEqual(blocks.slice(2));
  });
  it("is offered only where the browser can", async () => {
    expect(await canTranslate()).toBe(false);
    vi.stubGlobal("Translator", { availability: () => Promise.resolve("downloadable") });
    expect(await canTranslate()).toBe(true);
    vi.stubGlobal("Translator", { availability: () => Promise.resolve("unavailable") });
    expect(await canTranslate()).toBe(false);
  });
});
