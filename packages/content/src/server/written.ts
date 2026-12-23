/** The modules' lessons and the level tests' questions of one server course, for its outline. */
export function serverWritten(prefix: string) {
  const test = (kind: string, from: number) =>
    [1, 2, 3].map((n) => `${prefix}-${kind}-${from + n}`);
  return {
    lessons: Array.from({ length: 9 }, (_, index) => [
      `${prefix}-${index + 1}-1`,
      `${prefix}-${index + 1}-2`,
    ]),
    tests: {
      foundation: [test("ft", 0), test("ft", 3)],
      intermediate: [test("it", 0), test("it", 3)],
      advanced: [test("at", 0), test("at", 3)],
    },
  };
}
