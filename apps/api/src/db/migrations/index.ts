import type { Migration } from "kysely/migration";
import * as accounts from "./0001_accounts.js";
import * as pendingSignups from "./0002_pending_signups.js";
import * as pendingOAuthSignups from "./0003_pending_oauth_signups.js";
import * as profilesAndTerms from "./0004_profiles_and_terms.js";
import * as learnerRoles from "./0005_learner_roles_and_onboarding.js";
import * as learning from "./0006_learning.js";
import * as placements from "./0007_placements.js";
import * as github from "./0008_github.js";
import * as timeAndIntegrity from "./0009_time_and_integrity.js";
import * as dashboard from "./0010_dashboard.js";
import * as customRoadmaps from "./0011_custom_roadmaps.js";
import * as aiTracks from "./0012_ai_tracks.js";
import * as aiProjects from "./0013_ai_projects.js";
import * as taskNotes from "./0014_task_notes.js";
import * as roadmapTracks from "./0015_roadmap_tracks.js";
import * as deskPlans from "./0016_desk_plans.js";
import * as notebooks from "./0017_notebooks.js";
import * as campus from "./0018_campus.js";
import * as hindi from "./0019_hindi.js";

/**
 * Every migration, in order. Listed by hand rather than read from the folder, so the compiled
 * server can never miss or misorder one. Never edit a migration that has run in production; add a
 * new one.
 */
export const migrations: Record<string, Migration> = {
  "0001_accounts": accounts,
  "0002_pending_signups": pendingSignups,
  "0003_pending_oauth_signups": pendingOAuthSignups,
  "0004_profiles_and_terms": profilesAndTerms,
  "0005_learner_roles_and_onboarding": learnerRoles,
  "0006_learning": learning,
  "0007_placements": placements,
  "0008_github": github,
  "0009_time_and_integrity": timeAndIntegrity,
  "0010_dashboard": dashboard,
  "0011_custom_roadmaps": customRoadmaps,
  "0012_ai_tracks": aiTracks,
  "0013_ai_projects": aiProjects,
  "0014_task_notes": taskNotes,
  "0015_roadmap_tracks": roadmapTracks,
  "0016_desk_plans": deskPlans,
  "0017_notebooks": notebooks,
  "0018_campus": campus,
  "0019_hindi": hindi,
};
