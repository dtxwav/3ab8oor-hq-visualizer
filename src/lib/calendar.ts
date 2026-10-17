import type {
  CalendarConfig,
  CalendarDayChip,
  CalendarTimedEvent,
  PriorityQueueItem,
  VaultNote,
} from "@/lib/hq-types";
import {
  CALENDAR_TIMEZONE,
  GRID_HOUR_END,
  GRID_HOUR_START,
  timeToMinutes,
} from "@/lib/work-schedule";

export type { CalendarConfig, CalendarDayChip, CalendarTimedEvent, PriorityQueueItem };

const TZ = CALENDAR_TIMEZONE;

function partsInTz(
  date: Date,
  timeZone: string = TZ,
): {
  year: number;
  month: number;
  day: number;
  weekday: number;
  hour: number;
  minute: number;
} {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const map = Object.fromEntries(
    fmt.formatToParts(date).map((p) => [p.type, p.value]),
  ) as Record<string, string>;
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    weekday: weekdayMap[map.weekday] ?? 0,
    hour: Number(map.hour),
    minute: Number(map.minute),
  };
}

/** YYYY-MM-DD for a Date in the calendar timezone. */
export function dateKeyInTz(date: Date, timeZone: string = TZ): string {
  const p = partsInTz(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function todayKey(timeZone: string = TZ): string {
  return dateKeyInTz(new Date(), timeZone);
}

/** Parse YYYY-MM-DD as a noon UTC anchor (stable day arithmetic). */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
}

export function addDaysKey(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

export function weekdayIndexFromKey(key: string): number {
  return parseDateKey(key).getUTCDay();
}

/** Monday-start week containing the given date key. */
export function startOfWeekMonday(key: string): string {
  const idx = weekdayIndexFromKey(key);
  const back = idx === 0 ? 6 : idx - 1;
  return addDaysKey(key, -back);
}

export function weekKeys(weekStartMonday: string, weeks: number): string[] {
  const days = weeks * 7;
  const out: string[] = [];
  for (let i = 0; i < days; i++) out.push(addDaysKey(weekStartMonday, i));
  return out;
}

export function monthKeys(year: number, month1: number): string[] {
  const first = `${year}-${String(month1).padStart(2, "0")}-01`;
  const out: string[] = [];
  let cursor = first;
  while (true) {
    const [y, m] = cursor.split("-").map(Number);
    if (y !== year || m !== month1) break;
    out.push(cursor);
    cursor = addDaysKey(cursor, 1);
  }
  return out;
}

export function formatDayHeader(key: string): {
  weekday: string;
  day: string;
  full: string;
} {
  const d = parseDateKey(key);
  const weekday = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "UTC",
  }).format(d);
  const day = String(d.getUTCDate());
  const full = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(d);
  return { weekday, day, full };
}

export function formatWeekRange(weekStart: string, weeks: number): string {
  const end = addDaysKey(weekStart, weeks * 7 - 1);
  const a = parseDateKey(weekStart);
  const b = parseDateKey(end);
  const left = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(a);
  const right = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(b);
  return `${left} – ${right}`;
}

export function formatMonthTitle(year: number, month1: number): string {
  const d = new Date(Date.UTC(year, month1 - 1, 1, 12));
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(d);
}

/** Position a timed block inside the hour grid (percent of grid height). */
export function blockStyle(
  start: string,
  end: string,
): { top: string; height: string } {
  const gridStart = GRID_HOUR_START * 60;
  const gridEnd = GRID_HOUR_END * 60;
  const gridSpan = gridEnd - gridStart;
  const s = Math.max(timeToMinutes(start), gridStart);
  const e = Math.min(timeToMinutes(end), gridEnd);
  const top = ((s - gridStart) / gridSpan) * 100;
  const height = Math.max(((e - s) / gridSpan) * 100, 1.2);
  return { top: `${top}%`, height: `${height}%` };
}

export function hourLabels(): number[] {
  const out: number[] = [];
  for (let h = GRID_HOUR_START; h < GRID_HOUR_END; h++) out.push(h);
  return out;
}

export function emptyCalendarConfig(timezone: string = TZ): CalendarConfig {
  return { timezone, events: [], dayChips: [] };
}

export function normalizeCalendarConfig(raw: unknown): CalendarConfig {
  const base = emptyCalendarConfig();
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.timezone === "string" && obj.timezone.trim()) {
    base.timezone = obj.timezone.trim();
  }
  if (Array.isArray(obj.events)) {
    base.events = obj.events
      .map((e, i) => normalizeTimed(e, i))
      .filter((e): e is CalendarTimedEvent => Boolean(e));
  }
  if (Array.isArray(obj.dayChips)) {
    base.dayChips = obj.dayChips
      .map((e, i) => normalizeChip(e, i))
      .filter((e): e is CalendarDayChip => Boolean(e));
  }
  return base;
}

function normalizeTimed(raw: unknown, i: number): CalendarTimedEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const title = typeof o.title === "string" ? o.title.trim() : "";
  const date = typeof o.date === "string" ? o.date.trim() : "";
  const start = typeof o.start === "string" ? o.start.trim() : "";
  const end = typeof o.end === "string" ? o.end.trim() : "";
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !start || !end) return null;
  return {
    id: typeof o.id === "string" && o.id ? o.id : `event-${i}`,
    title,
    date,
    start,
    end,
    noteId: typeof o.noteId === "string" ? o.noteId : undefined,
    kind:
      o.kind === "priority" ||
      o.kind === "deadline" ||
      o.kind === "chip" ||
      o.kind === "event"
        ? o.kind
        : "event",
  };
}

function normalizeChip(raw: unknown, i: number): CalendarDayChip | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const title = typeof o.title === "string" ? o.title.trim() : "";
  const date = typeof o.date === "string" ? o.date.trim() : "";
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return {
    id: typeof o.id === "string" && o.id ? o.id : `chip-${i}`,
    title,
    date,
    noteId: typeof o.noteId === "string" ? o.noteId : undefined,
    kind:
      o.kind === "priority" ||
      o.kind === "deadline" ||
      o.kind === "chip" ||
      o.kind === "event"
        ? o.kind
        : "chip",
  };
}

/** Build priority queue from vault snapshot fields — no invented events. */
export function buildPriorityQueue(input: {
  nowPriorities: string[];
  notes: Pick<VaultNote, "id" | "path" | "title" | "excerpt" | "primaryArea">[];
}): PriorityQueueItem[] {
  const items: PriorityQueueItem[] = [];
  const seenNotes = new Set<string>();

  input.nowPriorities.forEach((text, i) => {
    const noteMatch = text.match(/\[\[([^\]]+)\]\]/);
    let noteId: string | undefined;
    if (noteMatch) {
      const raw = noteMatch[1].replace(/\\/g, "/");
      noteId = raw.endsWith(".md") ? raw : `${raw}.md`;
      seenNotes.add(noteId.toLowerCase());
    }
    items.push({
      id: `now-${i}`,
      title: text.replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/\*\*/g, ""),
      noteId,
      source: "now",
    });
  });

  for (const note of input.notes) {
    const path = note.path.toLowerCase();
    if (seenNotes.has(path) || seenNotes.has(note.id.toLowerCase())) continue;

    if (path === "projects/someday.md") {
      items.push({
        id: `note-${note.id}`,
        title: note.title,
        detail: note.excerpt.slice(0, 120) || undefined,
        noteId: note.id,
        source: "someday",
      });
      continue;
    }
    if (
      note.primaryArea === "projects" &&
      path.startsWith("projects/") &&
      path !== "projects/someday.md"
    ) {
      items.push({
        id: `note-${note.id}`,
        title: note.title,
        detail: note.excerpt.slice(0, 120) || undefined,
        noteId: note.id,
        source: "project",
      });
    }
  }

  return items.slice(0, 24);
}
