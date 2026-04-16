// Shared constants and pure helpers — no server directive

export type RecapPeriod = "today" | "this-week" | "this-month";
export type RecapFormat =
  | "client-update"
  | "standup"
  | "release-notes"
  | "build-in-public";

export const FORMAT_META: Record<
  RecapFormat,
  { label: string; description: string }
> = {
  "client-update": {
    label: "Client Update",
    description: "Professional, outcome-focused prose",
  },
  standup: {
    label: "Standup",
    description: "Did / Doing / Blocked",
  },
  "release-notes": {
    label: "Release Notes",
    description: "Technical, changelog-style",
  },
  "build-in-public": {
    label: "Build in Public",
    description: "Narrative, social-media-friendly",
  },
};

export function getPeriodDates(period: RecapPeriod): {
  start: Date;
  end: Date;
  label: string;
} {
  const now = new Date();

  if (period === "today") {
    const start = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
    );
    return {
      start,
      end: now,
      label: now.toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
    };
  }

  if (period === "this-week") {
    const day = now.getUTCDay();
    const start = new Date(now);
    start.setUTCDate(now.getUTCDate() - ((day + 6) % 7));
    start.setUTCHours(0, 0, 0, 0);
    return {
      start,
      end: now,
      label: `Week of ${start.toLocaleDateString(undefined, {
        month: "long",
        day: "numeric",
      })}`,
    };
  }

  // this-month
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)
  );
  return {
    start,
    end: now,
    label: now.toLocaleDateString(undefined, {
      month: "long",
      year: "numeric",
    }),
  };
}
