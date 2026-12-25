/** Small words stay small inside a title, as in "Linear Regression From Scratch in NumPy". */
const SMALL = new Set(
  "a an the and or but nor of in on to for with by at as vs via per than".split(" "),
);

/** Names that are written small by the people who made them. */
const OWN_CASE = new Set(["pgvector", "statsmodels", "dbt", "pytest", "vLLM"]);

/**
 * A title in Title Case. Words that carry their own capitals or symbols (`NumPy`, `k-means`,
 * `np.dot`, `R\u00b2`) are left exactly as written, and so is anything in backticks.
 */
export function titleCase(title: string): string {
  const words = title.split(" ");
  let first = true;
  return words
    .map((word, index) => {
      const opens = first;
      first = /[:?!.]$/.test(word);
      const plain = /^[("']*[a-z]+(?:'[a-z]+)?[)"',:;?!.]*$/.test(word);
      if (!plain) {
        // "well-known" and "from-scratch" are ordinary words too; "k-means" and "x-axis" aren't.
        if (/^[a-z]{2,}(?:-[a-z]{2,})+[,:;?!.]*$/.test(word))
          return word.replace(
            /(^|-)([a-z])/g,
            (_, dash: string, c: string) => dash + c.toUpperCase(),
          );
        return word;
      }
      const bare = word.replace(/[^a-z']/g, "");
      if (OWN_CASE.has(bare)) return word;
      if (SMALL.has(bare) && !opens && index !== words.length - 1) return word;
      return word.replace(/[a-z]/, (c) => c.toUpperCase());
    })
    .join(" ");
}
