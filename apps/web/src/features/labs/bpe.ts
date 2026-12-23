type Merge = { pair: [string, string]; count: number };
/** Learns merges from the text itself, exactly as byte-pair encoding does, but on letters. */
export function learnMerges(text: string, limit: number) {
  const words = text.trim().split(/\s+/).filter(Boolean).slice(0, 40);
  let split = words.map((w) => [...w, "·"]);
  const frames: { words: string[][]; merge: Merge | null }[] = [{ words: split, merge: null }];
  for (let n = 0; n < limit; n++) {
    const counts = new Map<string, Merge>();
    for (const w of split)
      for (let i = 0; i + 1 < w.length; i++) {
        const pair: [string, string] = [w[i] ?? "", w[i + 1] ?? ""];
        const key = pair.join("\u0000");
        const seen = counts.get(key);
        if (seen) seen.count += 1;
        else counts.set(key, { pair, count: 1 });
      }
    let best: Merge | null = null;
    for (const m of counts.values()) if (!best || m.count > best.count) best = m;
    if (!best || best.count < 2) break;
    const [a, b] = best.pair;
    split = split.map((w) => {
      const out: string[] = [];
      for (let i = 0; i < w.length; i++)
        if (w[i] === a && w[i + 1] === b) {
          out.push(a + b);
          i++;
        } else out.push(w[i] ?? "");
      return out;
    });
    frames.push({ words: split, merge: best });
  }
  return frames;
}
