/** Pure budget evaluation for scripts/check-bundle-size.mjs, kept separate for unit tests. */

/**
 * @param {{ name: string, gzip: number }[]} files Built assets with their gzipped sizes in bytes.
 * @param {{ label: string, match: RegExp, maxBytes: number, each?: boolean }[]} budgets
 */
export function evaluateBudgets(files, budgets) {
  return budgets.flatMap((budget) => {
    const matched = files.filter((file) => budget.match.test(file.name));
    const groups = budget.each
      ? matched.map((file) => ({ label: `${budget.label}: ${file.name}`, bytes: file.gzip }))
      : [{ label: budget.label, bytes: matched.reduce((sum, file) => sum + file.gzip, 0) }];
    return groups.map((group) => ({
      ...group,
      maxBytes: budget.maxBytes,
      ok: group.bytes <= budget.maxBytes,
    }));
  });
}
