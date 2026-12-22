import type { HiringJourney } from "@witness/content";

/**
 * Where Witness practises a skill that has no course of its own: the mock interviews, the repo
 * round or the project interview. Null when nothing here practises it yet.
 */
export function practisedBy(skill: HiringJourney["skills"][number]): string | null {
  if (skill.course) return null;
  const name = `${skill.name} ${skill.why}`.toLowerCase();
  if (/codebase|repo|existing code/.test(name)) return "in the repo round";
  if (/project/.test(name)) return "in the project interview";
  if (/star|story|stories|communicat|behaviou|values|culture|leadership|teamwork/.test(name))
    return "in Witty's mock interviews";
  if (/system design|design basics|scal/.test(name)) return "in the design interview";
  return null;
}
