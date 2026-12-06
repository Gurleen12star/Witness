/** Pure helpers for scripts/check-bundle-size.mjs, kept separate for unit tests. */

/**
 * What a page loads before it is interactive: its entry chunk, every chunk that imports
 * statically (recursively) and their CSS. Lazy sections are left out; they have their own budget.
 *
 * @param {Record<string, { file: string, imports?: string[], css?: string[] }>} manifest Vite's
 *   build manifest.
 * @param {string} entry The page's key in the manifest, for example "index.html".
 */
export function pageAssets(manifest, entry) {
  const js = new Set();
  const css = new Set();
  const visit = (key) => {
    const chunk = manifest[key];
    if (!chunk || js.has(chunk.file)) return;
    js.add(chunk.file);
    for (const file of chunk.css ?? []) css.add(file);
    for (const next of chunk.imports ?? []) visit(next);
  };
  if (!manifest[entry]) throw new Error(`The build manifest has no entry for ${entry}`);
  visit(entry);
  return { js: [...js], css: [...css] };
}

/**
 * Chunks that only load later, through a dynamic import, and not as part of any page's first load.
 *
 * @param {Record<string, { file: string, imports?: string[], dynamicImports?: string[] }>} manifest
 * @param {string[]} entries Every page's key in the manifest.
 */
export function lazyChunks(manifest, entries) {
  const eager = new Set(entries.flatMap((entry) => pageAssets(manifest, entry).js));
  const lazy = new Set();
  for (const chunk of Object.values(manifest)) {
    for (const key of chunk.dynamicImports ?? []) {
      for (const file of pageAssets(manifest, key).js) {
        if (!eager.has(file)) lazy.add(file);
      }
    }
  }
  return [...lazy];
}

/**
 * @param {Record<string, number>} sizes Gzipped size of each built file in bytes, by file name.
 * @param {{ label: string, files: string[], maxBytes: number, each?: boolean }[]} budgets
 */
export function evaluateBudgets(sizes, budgets) {
  return budgets.flatMap((budget) => {
    const size = (file) => {
      if (!(file in sizes)) throw new Error(`No size for ${file}`);
      return sizes[file];
    };
    const groups = budget.each
      ? budget.files.map((file) => ({ label: `${budget.label}: ${file}`, bytes: size(file) }))
      : [{ label: budget.label, bytes: budget.files.reduce((sum, file) => sum + size(file), 0) }];
    return groups.map((group) => ({
      ...group,
      maxBytes: budget.maxBytes,
      ok: group.bytes <= budget.maxBytes,
    }));
  });
}
