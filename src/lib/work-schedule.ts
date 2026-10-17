/**
 * Default work schedule — America/New_York.
 * Edit this file (or later overlay) when RAWI changes hours.
 * Source of truth mirrored in HQ docs/work-schedule.md.
 */

export type Weekday =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday";

export type WorkBlock = {
  start: string; // HH:mm
  end: string; // HH:mm
};

export type DaySchedule = {
  day: Weekday;
  /** JS getDay(): 0=Sun … 6=Sat */
  dayIndex: number;
  status: "work" | "off";
  blocks: WorkBlock[];
};

export const CALENDAR_TIMEZONE = "America/New_York";

/** Visible hour range for the timed week grid (inclusive start, exclusive end). */
export const GRID_HOUR_START = 6;
export const GRID_HOUR_END = 22;

export const DEFAULT_WORK_SCHEDULE: DaySchedule[] = [
  { day: "sunday", dayIndex: 0, status: "off", blocks: [] },
  {
    day: "monday",
    dayIndex: 1,
    status: "work",
    blocks: [{ start: "10:00", end: "20:00" }],
  },
  {
    day: "tuesday",
    dayIndex: 2,
    status: "work",
    blocks: [{ start: "10:00", end: "20:00" }],
  },
  { day: "wednesday", dayIndex: 3, status: "off", blocks: [] },
  { day: "thursday", dayIndex: 4, status: "off", blocks: [] },
  {
    day: "friday",
    dayIndex: 5,
    status: "work",
    blocks: [{ start: "10:00", end: "20:00" }],
  },
  {
    day: "saturday",
    dayIndex: 6,
    status: "work",
    blocks: [{ start: "12:00", end: "17:00" }],
  },
];

export function scheduleForDayIndex(dayIndex: number): DaySchedule {
  return (
    DEFAULT_WORK_SCHEDULE.find((d) => d.dayIndex === dayIndex) ??
    DEFAULT_WORK_SCHEDULE[0]
  );
}

/** Parse "HH:mm" → minutes from midnight. */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((n) => Number(n));
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 0;
  return h * 60 + m;
}

export function minutesToLabel(total: number): string {
  const h = Math.floor(total / 60);
  const m = total % 60;
  const am = h < 12;
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m === 0 ? `${h12}${am ? "am" : "pm"}` : `${h12}:${String(m).padStart(2, "0")}${am ? "am" : "pm"}`;
}
