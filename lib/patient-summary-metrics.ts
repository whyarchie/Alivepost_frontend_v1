// Derives the chart-ready numbers behind the patient summary. Shared by the
// in-app dialog (components/patient-summary-view.tsx) and the printable report
// (lib/patient-summary-report.tsx) so both always show the same figures.

import type { PatientSummary } from "@/lib/api";

// Validated categorical palette (light surface): lightness band, chroma floor,
// CVD separation and normal-vision floor all pass. Assigned in fixed order to
// conditions — never by rank — so a condition keeps its colour everywhere.
export const SERIES_COLORS = [
  "#257de0", // blue
  "#f47230", // orange
  "#00b894", // aqua
  "#f2a600", // yellow
  "#ee7fac", // magenta
  "#008a17", // green
  "#6a4ce2", // violet
  "#ec4647", // red
] as const;
export const OTHER_COLOR = "#8a94a6";

export interface SeriesPoint {
  date: string;
  time: number;
  recovery: number;
}

export interface ConditionSeries {
  key: string;
  name: string;
  color: string;
  points: SeriesPoint[];
  first: number | null;
  latest: number | null;
  change: number | null;
}

export interface TimelineRow {
  key: string;
  name: string;
  color: string;
  status: string;
  start: number;
  end: number;
  ongoing: boolean;
  medicines: number;
  checkIns: number;
}

export interface SummaryMetrics {
  series: ConditionSeries[];
  colorOf: (name: string) => string;
  latestAverage: number | null;
  changeAverage: number | null;
  readings: number;
  activeConditions: number;
  totalConditions: number;
  medicines: number;
  priorityCounts: { URGENT: number; IMPORTANT: number; ROUTINE: number };
  timeline: TimelineRow[];
  timelineStart: number | null;
  timelineEnd: number | null;
  today: number;
}

function conditionName(c: any): string {
  return c?.disease?.name || `Condition #${c?.diseaseId ?? "?"}`;
}

function toTime(v: unknown): number | null {
  if (!v) return null;
  const t = new Date(v as string).getTime();
  return isNaN(t) ? null : t;
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

export function computeSummaryMetrics(summary: PatientSummary, patient?: any): SummaryMetrics {
  const conditions: any[] = patient?.conditions || [];
  const trajectory = (summary.recoveryTrajectory || []).filter(
    (p) => typeof p.recovery === "number" && toTime(p.date) !== null
  );

  // Colour assignment: profile conditions first (stable order), then any extra
  // series names that only appear in the trajectory.
  const names: string[] = [];
  for (const c of conditions) {
    const n = conditionName(c);
    if (!names.includes(n)) names.push(n);
  }
  for (const p of trajectory) {
    const n = p.condition || "Recovery";
    if (!names.includes(n)) names.push(n);
  }
  const colorMap = new Map(names.map((n, i) => [n, SERIES_COLORS[i] ?? OTHER_COLOR]));
  const colorOf = (name: string) => colorMap.get(name) ?? OTHER_COLOR;

  // ── Recovery series per condition ──
  const byName = new Map<string, SeriesPoint[]>();
  for (const p of trajectory) {
    const n = p.condition || "Recovery";
    const list = byName.get(n) ?? [];
    list.push({ date: p.date, time: toTime(p.date)!, recovery: Math.max(0, Math.min(100, p.recovery as number)) });
    byName.set(n, list);
  }
  const series: ConditionSeries[] = names
    .filter((n) => byName.has(n))
    .map((n, i) => {
      const points = byName.get(n)!.sort((a, b) => a.time - b.time);
      const first = points[0]?.recovery ?? null;
      const latest = points[points.length - 1]?.recovery ?? null;
      return {
        key: `s${i}`,
        name: n,
        color: colorOf(n),
        points,
        first,
        latest,
        change: points.length >= 2 && first !== null && latest !== null ? latest - first : null,
      };
    });

  const latestAverage = avg(series.map((s) => s.latest).filter((v): v is number => v !== null));
  const changes = series.map((s) => s.change).filter((v): v is number => v !== null);
  const changeAverage = avg(changes);

  // ── Treatment timeline ──
  const today = Date.now();
  const timeline: TimelineRow[] = conditions
    .map((c, i) => {
      const start = toTime(c.startDate);
      if (start === null) return null;
      const endRaw = toTime(c.endDate);
      const name = conditionName(c);
      return {
        key: `t${i}`,
        name,
        color: colorOf(name),
        status: String(c.status || "UNKNOWN"),
        start,
        end: Math.max(start, endRaw ?? today),
        ongoing: endRaw === null,
        medicines: c.medicineAlloted?.length || 0,
        checkIns: c.patientProgress?.length || 0,
      };
    })
    .filter((r): r is TimelineRow => r !== null);
  const timelineStart = timeline.length ? Math.min(...timeline.map((r) => r.start)) : null;
  const timelineEnd = timeline.length ? Math.max(today, ...timeline.map((r) => r.end)) : null;

  const priorityCounts = { URGENT: 0, IMPORTANT: 0, ROUTINE: 0 };
  for (const a of summary.recommendedActions || []) {
    if (a.priority in priorityCounts) priorityCounts[a.priority] += 1;
  }

  return {
    series,
    colorOf,
    latestAverage,
    changeAverage,
    readings: trajectory.length,
    activeConditions: conditions.filter((c) => {
      const end = toTime(c.endDate);
      return (end === null || end >= today) && c.status !== "RECOVERED";
    }).length,
    totalConditions: conditions.length,
    medicines: conditions.reduce((s, c) => s + (c.medicineAlloted?.length || 0), 0),
    priorityCounts,
    timeline,
    timelineStart,
    timelineEnd,
    today,
  };
}

export function formatPct(v: number | null): string {
  return v === null ? "—" : `${Math.round(v)}%`;
}

export function formatDelta(v: number | null): string {
  if (v === null) return "—";
  const r = Math.round(v);
  return `${r > 0 ? "+" : r < 0 ? "−" : "±"}${Math.abs(r)} pts`;
}
