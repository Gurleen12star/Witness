import type { HiringJourney } from "@witness/content";
import { useEffect, useState } from "react";
import { PASS_MARK, scoresOf, type Scores } from "@/features/hiring/hiring-scores";

/** The real interview rounds a student has passed, best first. */
export function passedRounds(all: Scores, journeys: readonly HiringJourney[]) {
  return journeys
    .flatMap((journey) =>
      Object.entries(all[journey.id] ?? {}).flatMap(([key, { score }]) => {
        const at = /^(\d+)-.*:mock$/.exec(key)?.[1];
        const round = at === undefined ? undefined : journey.rounds[Number(at)];
        return round && score >= PASS_MARK
          ? [{ title: `${journey.company}: ${round.title}`, score }]
          : [];
      }),
    )
    .sort((a, b) => b.score - a.score);
}

/** The same for a page: the journeys are fetched only when there's a result to name. */
export function usePassedRounds(store: string, load: () => Promise<readonly HiringJourney[]>) {
  const [rounds, setRounds] = useState<ReturnType<typeof passedRounds>>([]);
  useEffect(() => {
    const all = scoresOf(store);
    if (!Object.values(all).some((keys) => Object.keys(keys).some((key) => key.endsWith(":mock"))))
      return;
    let live = true;
    load().then(
      (journeys) => live && setRounds(passedRounds(all, journeys)),
      () => undefined,
    );
    return () => {
      live = false;
    };
    // The loader is written in place by the page; the store says what's asked for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);
  return rounds;
}
