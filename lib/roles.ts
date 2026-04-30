export type Role = "ADMIN" | "CANDIDATE" | "VOTER";
export type ElectionStatus = "DRAFT" | "OPEN" | "CLOSED";

export const ROLES: readonly Role[] = ["ADMIN", "CANDIDATE", "VOTER"] as const;
export const ELECTION_STATUSES: readonly ElectionStatus[] = ["DRAFT", "OPEN", "CLOSED"] as const;

export function isRole(v: unknown): v is Role {
  return typeof v === "string" && (ROLES as readonly string[]).includes(v);
}

export function isElectionStatus(v: unknown): v is ElectionStatus {
  return typeof v === "string" && (ELECTION_STATUSES as readonly string[]).includes(v);
}
