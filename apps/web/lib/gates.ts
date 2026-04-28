/** Minimal profile shape needed for gate checks. */
export interface GateProfile {
  ltd_tier?: string | null;
  subscription_status?: string | null;
}

export function isPaid(profile: GateProfile | null | undefined): boolean {
  if (!profile) return false;
  return (
    profile.ltd_tier === "ship" || profile.subscription_status === "active"
  );
}

export function getRecapLimit(profile: GateProfile | null | undefined): number {
  return isPaid(profile) ? 50 : 3;
}

export function getEnrichmentLimit(
  profile: GateProfile | null | undefined
): number {
  return isPaid(profile) ? 50 : 3;
}

export function getSourceLimit(
  profile: GateProfile | null | undefined
): number {
  return isPaid(profile) ? Infinity : 1;
}

export function getFocusLimit(
  profile: GateProfile | null | undefined
): number {
  return isPaid(profile) ? 20 : 3;
}
