"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HqSnapshot, PriorityQueueItem } from "@/lib/hq-types";
import {
  addDaysKey,
  blockStyle,
  formatDayHeader,
  formatMonthTitle,
  formatWeekRange,
  hourLabels,
  monthKeys,
  parseDateKey,
  startOfWeekMonday,
  todayKey,
  weekKeys,
  weekdayIndexFromKey,
} from "@/lib/calendar";
import {
  CALENDAR_TIMEZONE,
  GRID_HOUR_END,
  GRID_HOUR_START,
  minutesToLabel,
  scheduleForDayIndex,
} from "@/lib/work-schedule";
import { cn } from "@/lib/utils";

type CalView = "week" | "fortnight" | "month" | "year";

type Props = {
  snapshot: HqSnapshot;
  onOpenNote: (noteId: string) => void;
};

export function CalendarPanel({ snapshot, onOpenNote }: Props) {
  const tz = snapshot.calendar.timezone || CALENDAR_TIMEZONE;
  const today = todayKey(tz);
  const [view, setView] = useState<CalView>("week");
  const [anchor, setAnchor] = useState(() => startOfWeekMonday(today));
  const [monthCursor, setMonthCursor] = useState(() => {
    const [y, m] = today.split("-").map(Number);
    return { year: y, month: m };
  });
  const [yearCursor, setYearCursor] = useState(() => Number(today.slice(0, 4)));

  const weekCount = view === "fortnight" ? 2 : 1;
  const days = useMemo(
    () => (view === "week" || view === "fortnight" ? weekKeys(anchor, weekCount) : []),
    [anchor, view, weekCount],
  );
  const hours = useMemo(() => hourLabels(), []);

  const goToday = () => {
    const t = todayKey(tz);
    setAnchor(startOfWeekMonday(t));
    const [y, m] = t.split("-").map(Number);
    setMonthCursor({ year: y, month: m });
    setYearCursor(y);
  };

  const goPrev = () => {
    if (view === "week") setAnchor((a) => addDaysKey(a, -7));
    else if (view === "fortnight") setAnchor((a) => addDaysKey(a, -14));
    else if (view === "month") {
      setMonthCursor((c) => {
        const month = c.month === 1 ? 12 : c.month - 1;
        const year = c.month === 1 ? c.year - 1 : c.year;
        return { year, month };
      });
    } else setYearCursor((y) => y - 1);
  };

  const goNext = () => {
    if (view === "week") setAnchor((a) => addDaysKey(a, 7));
    else if (view === "fortnight") setAnchor((a) => addDaysKey(a, 14));
    else if (view === "month") {
      setMonthCursor((c) => {
        const month = c.month === 12 ? 1 : c.month + 1;
        const year = c.month === 12 ? c.year + 1 : c.year;
        return { year, month };
      });
    } else setYearCursor((y) => y + 1);
  };

  const title =
    view === "week" || view === "fortnight"
      ? formatWeekRange(anchor, weekCount)
      : view === "month"
        ? formatMonthTitle(monthCursor.year, monthCursor.month)
        : String(yearCursor);

  if (snapshot.errors.length > 0 && snapshot.notes.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
        <p className="text-[var(--hq-warn)]">Could not load vault</p>
        <p className="max-w-md text-sm text-[var(--hq-muted)]">
          {snapshot.errors[0]}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 flex-wrap items-center gap-2 border-b border-[var(--hq-line)] px-3 py-2.5 sm:gap-3 sm:px-4">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous"
              className="rounded border border-[var(--hq-line)] p-1.5 text-[var(--hq-fog)] hover:border-[var(--hq-brass)] hover:text-[var(--hq-cream)]"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next"
              className="rounded border border-[var(--hq-line)] p-1.5 text-[var(--hq-fog)] hover:border-[var(--hq-brass)] hover:text-[var(--hq-cream)]"
            >
              <ChevronRight className="size-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="ml-1 rounded border border-[var(--hq-line)] px-2 py-1 text-xs text-[var(--hq-fog)] hover:border-[var(--hq-brass)] hover:text-[var(--hq-cream)]"
            >
              Today
            </button>
          </div>

          <h1 className="min-w-0 flex-1 font-[family-name:var(--font-hq-display)] text-base text-[var(--hq-cream)] sm:text-lg">
            {title}
          </h1>

          <div
            role="tablist"
            aria-label="Calendar view"
            className="flex flex-wrap items-center gap-0.5 rounded border border-[var(--hq-line)] p-0.5"
          >
            {(
              [
                ["week", "1 week"],
                ["fortnight", "2 weeks"],
                ["month", "Month"],
                ["year", "Year"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={view === id}
                onClick={() => {
                  setView(id);
                  if (id === "week" || id === "fortnight") {
                    setAnchor(startOfWeekMonday(todayKey(tz)));
                  }
                }}
                className={cn(
                  "px-2 py-1 text-[11px] sm:text-xs",
                  view === id
                    ? "bg-[var(--hq-brass)]/20 text-[var(--hq-brass)]"
                    : "text-[var(--hq-muted)] hover:text-[var(--hq-cream)]",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <p className="shrink-0 px-3 py-1.5 text-[10px] text-[var(--hq-muted)] sm:px-4">
          {tz} · work blocks from default schedule · free time empty · edit{" "}
          <span className="text-[var(--hq-fog)]">calendar-events.json</span>
        </p>

        <div className="min-h-0 flex-1 overflow-auto px-2 pb-3 sm:px-3">
          {(view === "week" || view === "fortnight") && (
            <WeekGrid
              days={days}
              hours={hours}
              today={today}
              events={snapshot.calendar.events}
              dayChips={snapshot.calendar.dayChips}
              onOpenNote={onOpenNote}
              weeks={weekCount}
            />
          )}
          {view === "month" && (
            <MonthGrid
              year={monthCursor.year}
              month={monthCursor.month}
              today={today}
              dayChips={snapshot.calendar.dayChips}
              events={snapshot.calendar.events}
              onSelectDay={(key) => {
                setAnchor(startOfWeekMonday(key));
                setView("week");
              }}
            />
          )}
          {view === "year" && (
            <YearOverview
              year={yearCursor}
              today={today}
              onSelectMonth={(year, month) => {
                setMonthCursor({ year, month });
                setView("month");
              }}
            />
          )}
        </div>
      </div>

      <PrioritySidebar
        items={snapshot.priorityQueue}
        onOpenNote={onOpenNote}
        emptyHint={
          snapshot.notes.length === 0
            ? "No vault notes loaded yet."
            : "No priorities parsed from State/now or Projects."
        }
      />
    </div>
  );
}

function WeekGrid({
  days,
  hours,
  today,
  events,
  dayChips,
  onOpenNote,
  weeks,
}: {
  days: string[];
  hours: number[];
  today: string;
  events: HqSnapshot["calendar"]["events"];
  dayChips: HqSnapshot["calendar"]["dayChips"];
  onOpenNote: (noteId: string) => void;
  weeks: number;
}) {
  const hourHeight = 44;
  const gridHeight = (GRID_HOUR_END - GRID_HOUR_START) * hourHeight;
  const weekChunks: string[][] = [];
  for (let w = 0; w < weeks; w++) {
    weekChunks.push(days.slice(w * 7, w * 7 + 7));
  }

  return (
    <div className="space-y-4">
      {weekChunks.map((chunk, wi) => (
        <div key={wi} className="min-w-[640px]">
          <div
            className="grid border-b border-[var(--hq-line)]"
            style={{ gridTemplateColumns: "3rem repeat(7, minmax(0, 1fr))" }}
          >
            <div />
            {chunk.map((key) => {
              const h = formatDayHeader(key);
              const isToday = key === today;
              const sched = scheduleForDayIndex(weekdayIndexFromKey(key));
              return (
                <div
                  key={key}
                  className={cn(
                    "px-1 py-2 text-center",
                    isToday && "bg-[var(--hq-brass)]/10",
                  )}
                >
                  <div
                    className={cn(
                      "text-[10px] uppercase tracking-wide",
                      isToday ? "text-[var(--hq-brass)]" : "text-[var(--hq-muted)]",
                    )}
                  >
                    {h.weekday}
                  </div>
                  <div
                    className={cn(
                      "mx-auto mt-0.5 flex size-7 items-center justify-center text-sm",
                      isToday
                        ? "rounded-full bg-[var(--hq-brass)] font-medium text-[var(--hq-ink)]"
                        : "text-[var(--hq-cream)]",
                    )}
                  >
                    {h.day}
                  </div>
                  <div className="mt-0.5 text-[9px] text-[var(--hq-muted)]">
                    {sched.status === "work" ? "work" : "off"}
                  </div>
                </div>
              );
            })}
          </div>

          {/* All-day chips row */}
          <div
            className="grid border-b border-[var(--hq-line)]"
            style={{ gridTemplateColumns: "3rem repeat(7, minmax(0, 1fr))" }}
          >
            <div className="py-1 pr-1 text-right text-[9px] text-[var(--hq-muted)]">
              all-day
            </div>
            {chunk.map((key) => {
              const chips = dayChips.filter((c) => c.date === key);
              return (
                <div
                  key={key}
                  className={cn(
                    "min-h-[1.75rem] space-y-0.5 border-l border-[var(--hq-line)] px-0.5 py-0.5",
                    key === today && "bg-[var(--hq-brass)]/5",
                  )}
                >
                  {chips.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => chip.noteId && onOpenNote(chip.noteId)}
                      className="block w-full truncate rounded px-1 py-0.5 text-left text-[10px] text-[var(--hq-cream)]"
                      style={{ background: "rgba(126, 184, 168, 0.25)" }}
                      title={chip.title}
                    >
                      {chip.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>

          <div
            className="grid"
            style={{ gridTemplateColumns: "3rem repeat(7, minmax(0, 1fr))" }}
          >
            <div className="relative" style={{ height: gridHeight }}>
              {hours.map((h) => (
                <div
                  key={h}
                  className="absolute right-1 -translate-y-1/2 text-[10px] tabular-nums text-[var(--hq-muted)]"
                  style={{ top: (h - GRID_HOUR_START) * hourHeight }}
                >
                  {minutesToLabel(h * 60)}
                </div>
              ))}
            </div>

            {chunk.map((key) => {
              const isToday = key === today;
              const sched = scheduleForDayIndex(weekdayIndexFromKey(key));
              const dayEvents = events.filter((e) => e.date === key);
              return (
                <div
                  key={key}
                  className={cn(
                    "relative border-l border-[var(--hq-line)]",
                    isToday && "bg-[var(--hq-brass)]/5",
                    sched.status === "off" && "bg-[var(--hq-ink)]/40",
                  )}
                  style={{ height: gridHeight }}
                >
                  {hours.map((h) => (
                    <div
                      key={h}
                      className="absolute inset-x-0 border-t border-[var(--hq-line)]/60"
                      style={{ top: (h - GRID_HOUR_START) * hourHeight }}
                    />
                  ))}

                  {sched.blocks.map((block) => {
                    const style = blockStyle(block.start, block.end);
                    return (
                      <div
                        key={`${block.start}-${block.end}`}
                        className="absolute inset-x-0.5 overflow-hidden rounded-sm border border-[var(--hq-brass)]/35 px-1 py-0.5"
                        style={{
                          top: style.top,
                          height: style.height,
                          background: "rgba(201, 164, 90, 0.18)",
                        }}
                        title={`Work ${block.start}–${block.end}`}
                      >
                        <div className="text-[10px] font-medium leading-tight text-[var(--hq-brass)]">
                          Work
                        </div>
                        <div className="text-[9px] text-[var(--hq-fog)]">
                          {block.start}–{block.end}
                        </div>
                      </div>
                    );
                  })}

                  {dayEvents.map((ev) => {
                    const style = blockStyle(ev.start, ev.end);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => ev.noteId && onOpenNote(ev.noteId)}
                        className="absolute inset-x-1 z-[1] overflow-hidden rounded-sm border border-[#7eb8a8]/40 px-1 py-0.5 text-left"
                        style={{
                          top: style.top,
                          height: style.height,
                          background: "rgba(126, 184, 168, 0.28)",
                        }}
                        title={`${ev.title} ${ev.start}–${ev.end}`}
                      >
                        <div className="truncate text-[10px] font-medium text-[var(--hq-cream)]">
                          {ev.title}
                        </div>
                        <div className="text-[9px] text-[var(--hq-fog)]">
                          {ev.start}–{ev.end}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function MonthGrid({
  year,
  month,
  today,
  dayChips,
  events,
  onSelectDay,
}: {
  year: number;
  month: number;
  today: string;
  dayChips: HqSnapshot["calendar"]["dayChips"];
  events: HqSnapshot["calendar"]["events"];
  onSelectDay: (key: string) => void;
}) {
  const keys = monthKeys(year, month);
  const startPad = (() => {
    const idx = weekdayIndexFromKey(keys[0]);
    return idx === 0 ? 6 : idx - 1; // Monday-first
  })();
  const cells: (string | null)[] = [
    ...Array.from({ length: startPad }, () => null),
    ...keys,
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  return (
    <div className="mx-auto max-w-4xl">
      <div className="grid grid-cols-7 gap-px border border-[var(--hq-line)] bg-[var(--hq-line)]">
        {labels.map((l) => (
          <div
            key={l}
            className="bg-[var(--hq-panel)] px-1 py-1.5 text-center text-[10px] uppercase tracking-wide text-[var(--hq-muted)]"
          >
            {l}
          </div>
        ))}
        {cells.map((key, i) => {
          if (!key) {
            return (
              <div key={`empty-${i}`} className="min-h-[5.5rem] bg-[var(--hq-ink)]/80" />
            );
          }
          const day = parseDateKey(key).getUTCDate();
          const isToday = key === today;
          const sched = scheduleForDayIndex(weekdayIndexFromKey(key));
          const chips = dayChips.filter((c) => c.date === key);
          const evCount = events.filter((e) => e.date === key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDay(key)}
              className={cn(
                "flex min-h-[5.5rem] flex-col items-stretch gap-0.5 bg-[var(--hq-panel)] p-1.5 text-left hover:bg-[var(--hq-panel)]/80",
                isToday && "ring-1 ring-inset ring-[var(--hq-brass)]",
              )}
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    "text-xs",
                    isToday ? "font-medium text-[var(--hq-brass)]" : "text-[var(--hq-cream)]",
                  )}
                >
                  {day}
                </span>
                {sched.status === "work" && (
                  <span className="text-[9px] text-[var(--hq-brass)]/80">work</span>
                )}
              </div>
              {sched.blocks[0] && (
                <div
                  className="truncate rounded px-1 text-[9px] text-[var(--hq-brass)]"
                  style={{ background: "rgba(201, 164, 90, 0.15)" }}
                >
                  {sched.blocks[0].start}–{sched.blocks[0].end}
                </div>
              )}
              {chips.slice(0, 2).map((c) => (
                <div
                  key={c.id}
                  className="truncate rounded px-1 text-[9px] text-[var(--hq-cream)]"
                  style={{ background: "rgba(126, 184, 168, 0.2)" }}
                >
                  {c.title}
                </div>
              ))}
              {evCount > 0 && (
                <div className="text-[9px] text-[var(--hq-muted)]">
                  {evCount} timed
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function YearOverview({
  year,
  today,
  onSelectMonth,
}: {
  year: number;
  today: string;
  onSelectMonth: (year: number, month: number) => void;
}) {
  const todayMonth = Number(today.slice(5, 7));
  const todayYear = Number(today.slice(0, 4));

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => {
        const keys = monthKeys(year, month);
        const workDays = keys.filter(
          (k) => scheduleForDayIndex(weekdayIndexFromKey(k)).status === "work",
        ).length;
        const isCurrent = year === todayYear && month === todayMonth;
        return (
          <button
            key={month}
            type="button"
            onClick={() => onSelectMonth(year, month)}
            className={cn(
              "rounded border border-[var(--hq-line)] px-3 py-3 text-left hover:border-[var(--hq-brass)]/50",
              isCurrent && "border-[var(--hq-brass)]/60 bg-[var(--hq-brass)]/8",
            )}
          >
            <div className="font-[family-name:var(--font-hq-display)] text-sm text-[var(--hq-cream)]">
              {formatMonthTitle(year, month).replace(` ${year}`, "")}
            </div>
            <div className="mt-2 flex gap-0.5">
              {keys.map((k) => {
                const work =
                  scheduleForDayIndex(weekdayIndexFromKey(k)).status === "work";
                const isToday = k === today;
                return (
                  <span
                    key={k}
                    className={cn(
                      "h-1.5 flex-1 rounded-[1px]",
                      isToday
                        ? "bg-[var(--hq-brass)]"
                        : work
                          ? "bg-[var(--hq-brass)]/45"
                          : "bg-[var(--hq-line)]",
                    )}
                  />
                );
              })}
            </div>
            <p className="mt-2 text-[10px] text-[var(--hq-muted)]">
              {workDays} work days
            </p>
          </button>
        );
      })}
    </div>
  );
}

function PrioritySidebar({
  items,
  onOpenNote,
  emptyHint,
}: {
  items: PriorityQueueItem[];
  onOpenNote: (noteId: string) => void;
  emptyHint: string;
}) {
  return (
    <aside className="flex max-h-[40vh] w-full shrink-0 flex-col border-t border-[var(--hq-line)] lg:max-h-none lg:w-72 lg:border-t-0 lg:border-l">
      <div className="shrink-0 border-b border-[var(--hq-line)] px-3 py-2.5">
        <p className="text-[10px] uppercase tracking-[0.18em] text-[var(--hq-brass)]">
          Priority queue
        </p>
        <p className="mt-0.5 text-xs text-[var(--hq-muted)]">
          From State/now + Projects — not timed unless you add events
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {items.length === 0 ? (
          <p className="px-1 py-4 text-sm text-[var(--hq-muted)]">{emptyHint}</p>
        ) : (
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={!item.noteId}
                  onClick={() => item.noteId && onOpenNote(item.noteId)}
                  className={cn(
                    "w-full rounded border border-transparent px-2 py-1.5 text-left",
                    item.noteId
                      ? "hover:border-[var(--hq-line)] hover:bg-[var(--hq-panel)]/60"
                      : "cursor-default opacity-90",
                  )}
                >
                  <div className="flex items-baseline gap-2">
                    <span className="min-w-0 flex-1 text-sm leading-snug text-[var(--hq-cream)]">
                      {item.title}
                    </span>
                    <span className="shrink-0 text-[9px] uppercase tracking-wide text-[var(--hq-muted)]">
                      {item.source}
                    </span>
                  </div>
                  {item.detail && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--hq-fog)]">
                      {item.detail}
                    </p>
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
