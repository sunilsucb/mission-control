"use client";

import { useEffect, useState, useCallback } from "react";

/* ─── types ─── */
interface CronJob {
  id: string;
  name: string;
  enabled: boolean;
  schedule: { kind: string; expr: string; tz: string };
  delivery?: { channel: string };
  state?: { nextRunAtMs: number; lastRunAtMs: number; lastStatus: string };
}

type View = "month" | "week" | "day";

/* ─── helpers ─── */
function parseCronExpr(expr: string) {
  const parts = expr.split(" ");
  const minute = parseInt(parts[0]) || 0;
  const hour = parseInt(parts[1]) || 0;
  const hourField = parts[1] || "*";
  const dow = parts[4];
  let daysOfWeek: number[] | null = null;
  if (dow !== "*") daysOfWeek = dow.split(",").map(Number);

  // Parse hour ranges like "8-23"
  let hours: number[] = [hour];
  if (hourField.includes("-")) {
    const [start, end] = hourField.split("-").map(Number);
    hours = [];
    for (let h = start; h <= end; h++) hours.push(h);
  } else if (hourField.includes("/")) {
    const [range, step] = hourField.split("/");
    const s = parseInt(step);
    if (range === "*") {
      hours = [];
      for (let h = 0; h < 24; h += s) hours.push(h);
    }
  } else if (hourField === "*") {
    hours = Array.from({ length: 24 }, (_, i) => i);
  }

  return { hour, minute, daysOfWeek, hours };
}

function getDaysInMonth(y: number, m: number) { return new Date(y, m + 1, 0).getDate(); }
function getFirstDayOfMonth(y: number, m: number) { return new Date(y, m, 1).getDay(); }
function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function getWeekStart(d: Date) {
  const dt = new Date(d);
  dt.setDate(dt.getDate() - dt.getDay());
  dt.setHours(0, 0, 0, 0);
  return dt;
}
function addDays(d: Date, n: number) {
  const dt = new Date(d);
  dt.setDate(dt.getDate() + n);
  return dt;
}
function fmtTime(h: number, m: number) {
  const ampm = h >= 12 ? "PM" : "AM";
  const hr = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${hr}:${m.toString().padStart(2, "0")} ${ampm}`;
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_NAMES_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 6AM–11PM

const CHANNEL_COLORS: Record<string, string> = {
  discord: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
  telegram: "bg-sky-500/20 text-sky-300 border-sky-500/30",
  default: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
};

function jobColor(job: CronJob) {
  const ch = job.delivery?.channel || "default";
  return CHANNEL_COLORS[ch] || CHANNEL_COLORS.default;
}

/* ─── components ─── */
function ViewSwitcher({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  const views: View[] = ["day", "week", "month"];
  return (
    <div className="flex bg-bg rounded-lg border border-border p-0.5">
      {views.map((v) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          className={`px-3 py-1 text-xs font-medium rounded-md transition-all capitalize ${
            view === v ? "bg-accent text-white shadow-sm" : "text-text-muted hover:text-text"
          }`}
        >
          {v}
        </button>
      ))}
    </div>
  );
}

function TodayButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="px-3 py-1 text-xs font-medium text-text-muted hover:text-text hover:bg-bg-hover rounded-lg border border-border transition-colors">
      Today
    </button>
  );
}

function NavButtons({ onPrev, onNext, label }: { onPrev: () => void; onNext: () => void; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <button onClick={onPrev} className="p-1.5 hover:bg-bg-hover rounded-lg text-text-muted hover:text-text transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
      </button>
      <span className="text-sm font-semibold min-w-[200px] text-center">{label}</span>
      <button onClick={onNext} className="p-1.5 hover:bg-bg-hover rounded-lg text-text-muted hover:text-text transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>
  );
}

function JobPill({ job }: { job: CronJob; }) {
  const { hour, minute } = parseCronExpr(job.schedule.expr);
  return (
    <div className={`text-[10px] leading-tight px-1.5 py-0.5 rounded border truncate ${jobColor(job)}`}>
      {fmtTime(hour, minute)} {job.name}
    </div>
  );
}

/* ─── views ─── */
function getJobsForDate(jobs: CronJob[], date: Date) {
  const dow = date.getDay();
  return jobs.filter((job) => {
    if (!job.enabled) return false;
    const { daysOfWeek } = parseCronExpr(job.schedule.expr);
    if (daysOfWeek === null) return true;
    return daysOfWeek.includes(dow);
  });
}

function getJobsForHour(jobs: CronJob[], date: Date, hour: number) {
  const dayJobs = getJobsForDate(jobs, date);
  return dayJobs.filter((job) => {
    const parsed = parseCronExpr(job.schedule.expr);
    return parsed.hours.includes(hour);
  });
}

/* ── Month View ── */
function MonthView({ jobs, currentDate, today, onDayClick }: { jobs: CronJob[]; currentDate: Date; today: Date; onDayClick: (d: Date) => void }) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  // pad end
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
      <div className="grid grid-cols-7 border-b border-border">
        {DAY_NAMES.map((d) => (
          <div key={d} className="px-3 py-2 text-xs font-medium text-text-muted text-center">{d}</div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {cells.map((day, i) => {
          const date = day !== null ? new Date(year, month, day) : null;
          const isToday = date !== null && isSameDay(date, today);
          const dayJobs = date ? getJobsForDate(jobs, date) : [];
          return (
            <div
              key={i}
              onClick={() => date && onDayClick(date)}
              className={`min-h-[100px] p-2 border-b border-r border-border transition-colors ${
                day === null ? "bg-bg/50" : "hover:bg-bg-hover/50 cursor-pointer"
              }`}
            >
              {day !== null && (
                <>
                  <span className={`text-xs inline-flex items-center justify-center ${
                    isToday
                      ? "bg-accent text-white w-6 h-6 rounded-full font-bold"
                      : "text-text-dim w-6 h-6"
                  }`}>
                    {day}
                  </span>
                  <div className="mt-1 space-y-0.5">
                    {dayJobs.slice(0, 3).map((job) => (
                      <JobPill key={job.id} job={job} />
                    ))}
                    {dayJobs.length > 3 && (
                      <div className="text-[10px] text-text-muted px-1">+{dayJobs.length - 3} more</div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Week View ── */
function WeekView({ jobs, currentDate, today }: { jobs: CronJob[]; currentDate: Date; today: Date }) {
  const weekStart = getWeekStart(currentDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const now = new Date();
  const currentHour = now.getHours();

  return (
    <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-border">
        <div className="px-2 py-2 text-xs text-text-muted" />
        {weekDays.map((d, i) => {
          const isToday = isSameDay(d, today);
          return (
            <div key={i} className={`px-2 py-2 text-center border-l border-border ${isToday ? "bg-accent/10" : ""}`}>
              <div className="text-[10px] text-text-muted uppercase">{DAY_NAMES[i]}</div>
              <div className={`text-sm font-semibold ${isToday ? "text-accent" : "text-text"}`}>{d.getDate()}</div>
            </div>
          );
        })}
      </div>
      {/* Time grid */}
      <div className="max-h-[600px] overflow-y-auto">
        {HOURS.map((hour) => (
          <div key={hour} className="grid grid-cols-[60px_repeat(7,1fr)] border-b border-border/50">
            <div className="px-2 py-2 text-[10px] text-text-muted text-right pr-3 font-mono">
              {fmtTime(hour, 0)}
            </div>
            {weekDays.map((d, i) => {
              const isToday = isSameDay(d, today);
              const isNow = isToday && hour === currentHour;
              const hourJobs = getJobsForHour(jobs, d, hour);
              return (
                <div key={i} className={`min-h-[44px] px-1 py-0.5 border-l border-border/50 transition-colors ${
                  isNow ? "bg-accent/10 border-l-accent" : isToday ? "bg-accent/5" : "hover:bg-bg-hover/30"
                }`}>
                  {hourJobs.map((job) => (
                    <div key={job.id} className={`text-[9px] leading-tight px-1 py-0.5 rounded border truncate mb-0.5 ${jobColor(job)}`}>
                      {job.name}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Day View ── */
function DayView({ jobs, currentDate, today }: { jobs: CronJob[]; currentDate: Date; today: Date }) {
  const isToday = isSameDay(currentDate, today);
  const now = new Date();
  const currentHour = now.getHours();

  return (
    <div className="bg-bg-card border border-border rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-5 py-3 border-b border-border flex items-center gap-3">
        <span className={`text-2xl font-bold ${isToday ? "text-accent" : "text-text"}`}>{currentDate.getDate()}</span>
        <div>
          <div className="text-sm font-medium text-text">{DAY_NAMES_FULL[currentDate.getDay()]}</div>
          <div className="text-xs text-text-muted">{MONTH_NAMES[currentDate.getMonth()]} {currentDate.getFullYear()}</div>
        </div>
        {isToday && <span className="text-[10px] bg-accent/20 text-accent px-2 py-0.5 rounded-full font-medium ml-2">TODAY</span>}
      </div>
      {/* Time slots */}
      <div className="max-h-[600px] overflow-y-auto">
        {HOURS.map((hour) => {
          const isNow = isToday && hour === currentHour;
          const hourJobs = getJobsForHour(jobs, currentDate, hour);
          return (
            <div key={hour} className={`flex border-b border-border/50 ${isNow ? "bg-accent/10" : "hover:bg-bg-hover/30"}`}>
              <div className="w-[70px] shrink-0 px-3 py-3 text-xs text-text-muted text-right font-mono border-r border-border/50">
                {fmtTime(hour, 0)}
                {isNow && <div className="w-2 h-2 bg-accent rounded-full ml-auto mt-1 animate-pulse" />}
              </div>
              <div className="flex-1 px-3 py-2 space-y-1">
                {hourJobs.map((job) => {
                  const { minute } = parseCronExpr(job.schedule.expr);
                  const status = job.state?.lastStatus;
                  return (
                    <div key={job.id} className={`flex items-center gap-2 px-3 py-2 rounded-lg border ${jobColor(job)}`}>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-medium truncate">{job.name}</div>
                        <div className="text-[10px] opacity-70">{fmtTime(hour, minute)} · {job.delivery?.channel || "internal"}</div>
                      </div>
                      {status && (
                        <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${
                          status === "ok" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"
                        }`}>
                          {status}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ── Scheduled Jobs List ── */
function JobsList({ jobs }: { jobs: CronJob[] }) {
  if (!jobs.length) return null;
  return (
    <div className="mt-6 bg-bg-card border border-border rounded-xl p-5">
      <h3 className="text-xs font-medium text-text-muted uppercase tracking-wider mb-3">Scheduled Jobs</h3>
      <div className="space-y-2">
        {jobs.map((job) => (
          <div key={job.id} className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${job.enabled ? "bg-emerald-400" : "bg-text-muted"}`} />
              <span className="text-text">{job.name}</span>
            </div>
            <div className="flex items-center gap-4 text-text-muted text-xs">
              <span className="font-mono bg-bg px-2 py-0.5 rounded">{job.schedule.expr}</span>
              <span>{job.schedule.tz?.replace("America/", "")}</span>
              {job.delivery?.channel && (
                <span className="capitalize bg-bg px-2 py-0.5 rounded">{job.delivery.channel}</span>
              )}
              {job.state?.lastStatus && (
                <span className={`px-1.5 py-0.5 rounded text-[10px] ${
                  job.state.lastStatus === "ok" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"
                }`}>
                  {job.state.lastStatus}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── main ─── */
export default function CalendarPage() {
  const [jobs, setJobs] = useState<CronJob[]>([]);
  const [view, setView] = useState<View>("month");
  const [currentDate, setCurrentDate] = useState(new Date());
  const today = new Date();

  useEffect(() => {
    fetch("/api/calendar").then((r) => r.json()).then(setJobs);
  }, []);

  const goToday = useCallback(() => setCurrentDate(new Date()), []);

  const onDayClick = useCallback((d: Date) => {
    setCurrentDate(d);
    setView("day");
  }, []);

  /* Navigation */
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const prevWeek = () => setCurrentDate(addDays(currentDate, -7));
  const nextWeek = () => setCurrentDate(addDays(currentDate, 7));
  const prevDay = () => setCurrentDate(addDays(currentDate, -1));
  const nextDay = () => setCurrentDate(addDays(currentDate, 1));

  /* Nav label */
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  let navLabel = `${MONTH_NAMES[month]} ${year}`;
  let onPrev = prevMonth;
  let onNext = nextMonth;

  if (view === "week") {
    const ws = getWeekStart(currentDate);
    const we = addDays(ws, 6);
    navLabel = `${MONTH_NAMES[ws.getMonth()]} ${ws.getDate()} – ${ws.getMonth() !== we.getMonth() ? MONTH_NAMES[we.getMonth()] + " " : ""}${we.getDate()}, ${we.getFullYear()}`;
    onPrev = prevWeek;
    onNext = nextWeek;
  } else if (view === "day") {
    navLabel = `${DAY_NAMES_FULL[currentDate.getDay()]}, ${MONTH_NAMES[month]} ${currentDate.getDate()}, ${year}`;
    onPrev = prevDay;
    onNext = nextDay;
  }

  return (
    <div className="max-w-6xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-semibold">Calendar</h2>
          <TodayButton onClick={goToday} />
        </div>
        <div className="flex items-center gap-4">
          <NavButtons onPrev={onPrev} onNext={onNext} label={navLabel} />
          <ViewSwitcher view={view} onChange={setView} />
        </div>
      </div>

      {/* View */}
      {view === "month" && <MonthView jobs={jobs} currentDate={currentDate} today={today} onDayClick={onDayClick} />}
      {view === "week" && <WeekView jobs={jobs} currentDate={currentDate} today={today} />}
      {view === "day" && <DayView jobs={jobs} currentDate={currentDate} today={today} />}

      {/* Jobs list */}
      <JobsList jobs={jobs} />
    </div>
  );
}
