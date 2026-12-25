import type { SimCard, SimRoleId, SimRound, Task, TaskPrivate } from "@witness/shared";
import { agentLabRounds } from "./agent-rounds.private.js";
import { moreAgentLabRounds } from "./agent-rounds-more.private.js";
import { officeAgentRounds } from "./agent-rounds-office.private.js";
import { teamAgentRounds } from "./agent-rounds-teams.private.js";
import { agentRounds } from "./agents.private.js";
import { moreAgentRounds } from "./agents-more.private.js";
import { mlEngineerRounds } from "./ml-engineer.private.js";
import { mlopsRounds } from "./mlops.private.js";
import { dlEngineerRounds } from "./dl-engineer.private.js";
import { llmEngineerRounds } from "./llm-engineer.private.js";
import { dataScientistRounds } from "./data-scientist.private.js";
import { aiQualityRounds } from "./ai-quality.private.js";
import { dataAnalystRounds } from "./data-analyst.private.js";
import { dataEngineerRounds } from "./data-engineer.private.js";
import { researchRounds } from "./research.private.js";
import { aiProductRounds } from "./ai-product.private.js";
import { aiEngineerRounds } from "./ai-engineer.private.js";
import { getBankPrivate, getBankTask } from "../desk/bank/private.js";
import { repoRoom } from "../repo/room.js";
import { stackRoom, stackTask } from "../stack/index.js";
import { stackSecret } from "../stack/private.js";
import { buildFamilies } from "./families/build.private.js";
import { modelFamilies } from "./families/model.private.js";
import { deepFamilies } from "./families/deep.private.js";
import { judgeFamilies } from "./families/judge.private.js";
import { dataFamilies } from "./families/data.private.js";
import type { BuiltRound } from "./kit.js";

/** Server only: every simulation with its hidden tests and solution. */
export const SIM_BUILT: BuiltRound[] = [
  ...agentLabRounds,
  ...moreAgentLabRounds,
  ...officeAgentRounds,
  ...teamAgentRounds,
  ...aiEngineerRounds,
  ...agentRounds,
  ...moreAgentRounds,
  ...mlEngineerRounds,
  ...mlopsRounds,
  ...dlEngineerRounds,
  ...llmEngineerRounds,
  ...dataScientistRounds,
  ...aiQualityRounds,
  ...dataAnalystRounds,
  ...dataEngineerRounds,
  ...researchRounds,
  ...aiProductRounds,
  ...buildFamilies,
  ...modelFamilies,
  ...deepFamilies,
  ...judgeFamilies,
  ...dataFamilies,
];

const byId = new Map(SIM_BUILT.map((built) => [built.round.id, built]));

export const SIM_TASKS: Task[] = SIM_BUILT.flatMap((built) => (built.task ? [built.task] : []));
/**
 * Tasks that belong to no module: the simulations, the full-stack track's repo rounds, and the AI
 * tracks' problem bank.
 */
export const getSimTask = (id: string): Task | undefined =>
  byId.get(id)?.task ??
  (id.startsWith("fs-") ? stackTask(id) : id.startsWith("pb-") ? getBankTask(id) : undefined);
export const getSimPrivate = (id: string): TaskPrivate | undefined =>
  byId.get(id)?.secret ??
  (id.startsWith("fs-") ? stackSecret(id) : id.startsWith("pb-") ? getBankPrivate(id) : undefined);
export const getSimRound = (id: string): SimRound | undefined =>
  byId.get(id)?.round ??
  (id.startsWith("fs-") ? stackRoom(id) : id.startsWith("r-") ? repoRoom(id) : undefined)?.round;

export const cardOf = ({ round, task }: BuiltRound): SimCard => ({
  id: round.id,
  role: round.role as SimRoleId,
  difficulty: round.difficulty,
  minutes: round.minutes,
  title: round.title,
  company: round.company,
  hook: round.hook,
  skills: round.skills,
  code: task !== null,
  agent: Boolean(round.agent),
});

/** The public half of a role's rounds, as the website downloads it. */
const open = ({ round, task }: BuiltRound) => ({ round, task });
/** A role's rounds without their secrets. AI agent rounds aren't among them: see `publicSim`. */
export const publicRole = (role: SimRoleId) =>
  SIM_BUILT.filter(({ round }) => round.role === role && !round.agent).map(open);
export const publicSim = (id: string) => {
  const built = byId.get(id);
  if (!built) throw new Error(`No round called ${id}`);
  return open(built);
};
