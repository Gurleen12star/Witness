import type { CampusBatch, CampusInvite, CampusMembership, CampusReport } from "@witness/shared";
import type { AuthConfig } from "@/features/auth/auth";
import { call, post } from "@/features/workspace/call";

/** Placement batches, from the account's API or, in the preview, from this browser. */
export interface CampusSource {
  /** True in the preview, where nothing leaves this browser. */
  readonly local: boolean;
  batches(): Promise<CampusBatch[]>;
  make(batch: { name: string; college: string }): Promise<CampusBatch>;
  change(
    id: string,
    changes: { name?: string; open?: boolean; newCode?: boolean },
  ): Promise<CampusBatch>;
  remove(id: string): Promise<void>;
  report(id: string): Promise<CampusReport>;
  removeStudent(batch: string, student: string): Promise<void>;
  invite(code: string): Promise<CampusInvite>;
  memberships(): Promise<CampusMembership[]>;
  join(code: string, roll: string): Promise<CampusMembership[]>;
  leave(id: string): Promise<CampusMembership[]>;
}

const at = encodeURIComponent;
export const remoteCampus = (config: AuthConfig): CampusSource => ({
  local: false,
  batches: async () => (await call<{ batches: CampusBatch[] }>(config, "campus/batches")).batches,
  make: async (batch) =>
    (await call<{ batch: CampusBatch }>(config, "campus/batches", post(batch))).batch,
  change: async (id, changes) =>
    (
      await call<{ batch: CampusBatch }>(config, `campus/batches/${at(id)}`, {
        method: "PATCH",
        body: JSON.stringify(changes),
      })
    ).batch,
  remove: (id) => call(config, `campus/batches/${at(id)}`, { method: "DELETE" }),
  report: async (id) =>
    (await call<{ report: CampusReport }>(config, `campus/batches/${at(id)}`)).report,
  removeStudent: (batch, student) =>
    call(config, `campus/batches/${at(batch)}/students/${at(student)}`, { method: "DELETE" }),
  invite: async (code) =>
    (await call<{ invite: CampusInvite }>(config, `campus/invites/${at(code)}`)).invite,
  memberships: async () =>
    (await call<{ memberships: CampusMembership[] }>(config, "campus/memberships")).memberships,
  join: async (code, roll) =>
    (
      await call<{ memberships: CampusMembership[] }>(
        config,
        "campus/memberships",
        post({ code, roll, agree: true }),
      )
    ).memberships,
  leave: async (id) =>
    (
      await call<{ memberships: CampusMembership[] }>(config, `campus/memberships/${at(id)}`, {
        method: "DELETE",
      })
    ).memberships,
});

/** The preview's own, downloaded only there. */
export const localCampus = async (): Promise<CampusSource> => (await import("./demo")).demoCampus();
