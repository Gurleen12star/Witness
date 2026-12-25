/** Small words, and the words every question has, which say nothing about its topic. */
const STOP = new Set(
  "a an and are as at be between by can do does for from given has have how in into is it its of on or that the their this to using use used what when which why with without within your you we i explain define describe discuss write short note notes detail example examples suitable neat diagram compare differentiate difference list state give briefly various different types type concept concepts introduction basic basics overview study implement implementation program programs perform design develop create unit module chapter topic topics etc also about following any two three four working work".split(
    " ",
  ),
);
/** The same word in its other forms: `scheduling` and `schedule`, `queries` and `query`. */
export const stem = (word: string): string => {
  let w = word.replace(/iz(?=e|a|i|$)/, "is");
  if (w.length > 5) w = w.replace(/isation$/, "ise").replace(/(ations?|ating|ated)$/, "ate");
  if (w.length > 4) w = w.replace(/ies$/, "y").replace(/(sses)$/, "ss");
  if (w.length > 5) w = w.replace(/(ing|ed|er|ers|ment|ments|ly)$/, "");
  if (w.length > 3) w = w.replace(/([^s])s$/, "$1").replace(/e$/, "");
  return w;
};
export const wordsOf = (text: string): string[] =>
  (
    text
      .toLowerCase()
      .replace(/c\+\+/g, "cpp")
      .replace(/[’']s\b/g, "")
      .match(/[a-z0-9]+/g) ?? []
  )
    .filter((word) => !STOP.has(word) && (word.length > 1 || /\d/.test(word)))
    .map(stem);
