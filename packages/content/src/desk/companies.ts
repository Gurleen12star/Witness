import type { DeskTrackId } from "@witness/shared";
import { COMPANY_SHEETS } from "./interview.js";

/** A company a student can aim for. Names only: no logos, and nothing about their real questions. */
export type TargetCompany = { id: string; name: string; group: CompanyGroup };
export type CompanyGroup = "product" | "bank" | "service" | "trading" | "data";

export const DSA_COMPANIES: readonly TargetCompany[] = [
  { id: "google", name: "Google", group: "product" },
  { id: "amazon", name: "Amazon", group: "product" },
  { id: "microsoft", name: "Microsoft", group: "product" },
  { id: "meta", name: "Meta", group: "product" },
  { id: "apple", name: "Apple", group: "product" },
  { id: "netflix", name: "Netflix", group: "product" },
  { id: "adobe", name: "Adobe", group: "product" },
  { id: "jpmorgan", name: "JPMorgan Chase", group: "bank" },
  { id: "goldman", name: "Goldman Sachs", group: "bank" },
  { id: "morgan-stanley", name: "Morgan Stanley", group: "bank" },
  { id: "deutsche", name: "Deutsche Bank", group: "bank" },
  { id: "barclays", name: "Barclays", group: "bank" },
  { id: "tcs", name: "TCS", group: "service" },
  { id: "infosys", name: "Infosys", group: "service" },
  { id: "wipro", name: "Wipro", group: "service" },
  { id: "accenture", name: "Accenture", group: "service" },
  { id: "cognizant", name: "Cognizant", group: "service" },
];

export const HFT_COMPANIES: readonly TargetCompany[] = [
  { id: "tower", name: "Tower Research Capital", group: "trading" },
  { id: "graviton", name: "Graviton Research Capital", group: "trading" },
  { id: "quadeye", name: "Quadeye", group: "trading" },
  { id: "alphagrep", name: "AlphaGrep", group: "trading" },
  { id: "nk-securities", name: "NK Securities Research", group: "trading" },
  { id: "optiver", name: "Optiver", group: "trading" },
  { id: "imc", name: "IMC Trading", group: "trading" },
  { id: "jane-street", name: "Jane Street", group: "trading" },
  { id: "hudson-river", name: "Hudson River Trading", group: "trading" },
  { id: "jump", name: "Jump Trading", group: "trading" },
  { id: "citadel-securities", name: "Citadel Securities", group: "trading" },
  { id: "de-shaw", name: "D. E. Shaw", group: "trading" },
];

const DATA_COMPANIES: readonly TargetCompany[] = COMPANY_SHEETS.map(({ id, name }) => ({
  id,
  name,
  group: "data",
}));

/** The companies offered on a track. Fundamentals is prepared by role, so it has none. */
export const companiesFor = (track: DeskTrackId): readonly TargetCompany[] =>
  track === "dsa"
    ? DSA_COMPANIES
    : track === "hft"
      ? HFT_COMPANIES
      : track === "fundamentals"
        ? []
        : DATA_COMPANIES;
const byId = new Map([...DATA_COMPANIES, ...DSA_COMPANIES, ...HFT_COMPANIES].map((c) => [c.id, c]));
export const targetCompany = (id: string): TargetCompany | undefined => byId.get(id);
