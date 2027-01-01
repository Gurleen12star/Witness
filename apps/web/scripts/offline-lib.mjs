/** The pages where learning happens: the full stack dashboard and workspace, and the five desks. */
const PAGES = ["dashboard", "learn", "ai", "data", "fundamentals", "dsa", "hft"];
/** Parts of those pages that open on a click, and that a student reading a course needs. */
const PARTS =
  /src\/features\/(?:dashboard\/LearnTab|desk\/(?:LearnTab|LessonView)|reader\/|workspace\/blocks\/|workspace\/(?:local-source|desk-courses|desk-mode|course-text)|labs\/Lab|simulate\/|play\/Playground|python\/PyCell|offline\/mount)/;

/**
 * The files to keep for reading without internet, from Vite's manifest: what the pages load at
 * once, and the parts a lesson opens. Editors, rounds, problems and course texts aren't in it:
 * they're kept when a student opens them, and a saved course brings its own.
 */
export function offlineList(manifest) {
  const chunks = new Set();
  const take = (key) => {
    const chunk = manifest[key];
    if (!chunk || chunks.has(key)) return;
    chunks.add(key);
    for (const next of chunk.imports ?? []) take(next);
    for (const next of chunk.dynamicImports ?? []) if (PARTS.test(next)) take(next);
  };
  for (const page of PAGES) take(`${page}/index.html`);
  // Five desks with one program: Vite lists that program, not its pages.
  for (const key of Object.keys(manifest)) if (key.startsWith("_main-desk")) take(key);
  const files = new Set();
  for (const key of chunks) {
    const { file, css = [], assets = [] } = manifest[key];
    for (const name of [file, ...css, ...assets])
      if (/\.(?:js|css|woff2)$/.test(name)) files.add(`/${name}`);
  }
  return { pages: PAGES.map((page) => `/${page}/`), files: [...files].sort() };
}
