// Builds a self-contained, print-ready "Patient Health Summary" report (A4) from
// the generated summary plus the already-loaded patient profile, then opens the
// browser's print dialog (Save as PDF). Charts are inline SVG / plain HTML so the
// document needs no scripts and prints identically everywhere. Visual language
// matches the patient care invoice (lib/invoice.ts).
//
// Imported lazily from the patients page — it pulls in react-dom/server to turn
// the markdown narrative into static HTML.

import { format } from "date-fns";

import type { PatientSummary } from "@/lib/api";
import { printHtml } from "@/lib/print-html";
import {
  buildReportDocument,
  esc,
  hospitalPrefix,
  renderMarkdownHtml,
  renderRecommendedActionsSection,
  type ReportHospital,
  type StatusToken,
} from "@/lib/report-document";
import {
  computeSummaryMetrics,
  formatDelta,
  formatPct,
  type SummaryMetrics,
} from "@/lib/patient-summary-metrics";

function safeDate(value: unknown, pattern: string): string {
  if (!value) return "—";
  const d = new Date(value as string | number);
  return isNaN(d.getTime()) ? "—" : format(d, pattern);
}

function ageFromDob(dob: unknown): string {
  if (!dob) return "";
  const d = new Date(dob as string);
  if (isNaN(d.getTime())) return "";
  return `${Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 60 * 60 * 1000))} yrs`;
}

// Status / trend tokens: each pairs a glyph + label with colour so meaning
// never rests on colour alone (also survives greyscale printing).
const STATUS: Record<string, StatusToken> = {
  CRITICAL: { label: "Critical", glyph: "!", fg: "#b42318", bg: "#fef3f2", border: "#fecdca" },
  WATCH: { label: "Watch", glyph: "△", fg: "#b54708", bg: "#fffaeb", border: "#fedf89" },
  STABLE: { label: "Stable", glyph: "✓", fg: "#067647", bg: "#ecfdf3", border: "#abefc6" },
  RECOVERED: { label: "Recovered", glyph: "✓", fg: "#175cd3", bg: "#eff8ff", border: "#b2ddff" },
  UNKNOWN: { label: "Unknown", glyph: "?", fg: "#475467", bg: "#f2f4f7", border: "#d0d5dd" },
};
const TREND: Record<string, { label: string; glyph: string }> = {
  IMPROVING: { label: "Improving", glyph: "↗" },
  FLAT: { label: "Flat", glyph: "→" },
  DECLINING: { label: "Declining", glyph: "↘" },
  INSUFFICIENT_DATA: { label: "Insufficient data", glyph: "·" },
};

// ── Recovery trajectory as an inline SVG line chart ──
function trajectorySvg(m: SummaryMetrics): string {
  if (m.readings < 2) {
    return `<div class="empty">${m.readings === 1
      ? "Only one recovery reading recorded — not enough to plot a trend."
      : "No recovery percentages recorded yet."}</div>`;
  }
  const W = 700, H = 160;
  const pad = { l: 38, r: 46, t: 10, b: 24 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const times = m.series.flatMap((s) => s.points.map((p) => p.time));
  const t0 = Math.min(...times), t1 = Math.max(...times);
  const span = Math.max(1, t1 - t0);
  const x = (t: number) => pad.l + (t1 === t0 ? iw / 2 : ((t - t0) / span) * iw);
  const y = (v: number) => pad.t + ih - (v / 100) * ih;

  const grid = [0, 25, 50, 75, 100]
    .map((v) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(v)}" y2="${y(v)}" stroke="#e4e8ef" stroke-width="1"/>
      <text x="${pad.l - 6}" y="${y(v) + 3}" text-anchor="end" class="tick">${v}%</text>`)
    .join("");

  const tickCount = Math.min(5, new Set(times).size);
  const xTicks = Array.from({ length: tickCount }, (_, i) =>
    tickCount === 1 ? t0 : t0 + (span * i) / (tickCount - 1)
  )
    .map((t, i) => {
      const anchor = tickCount > 1 && i === 0 ? "start" : tickCount > 1 && i === tickCount - 1 ? "end" : "middle";
      return `<text x="${x(t)}" y="${H - 6}" text-anchor="${anchor}" class="tick">${format(new Date(t), "dd MMM")}</text>`;
    })
    .join("");

  // End labels: the latest value per series, nudged apart so they never overlap.
  const ends = m.series
    .filter((s) => s.points.length)
    .map((s) => ({ s, last: s.points[s.points.length - 1] }))
    .map((e) => ({ ...e, ly: y(e.last.recovery) }))
    .sort((a, b) => a.ly - b.ly);
  for (let i = 1; i < ends.length; i++) {
    if (ends[i].ly - ends[i - 1].ly < 11) ends[i].ly = ends[i - 1].ly + 11;
  }

  const lines = m.series
    .map((s) => {
      const pts = s.points.map((p) => `${x(p.time).toFixed(1)},${y(p.recovery).toFixed(1)}`);
      const path = pts.length > 1 ? `<polyline points="${pts.join(" ")}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` : "";
      const dots = s.points
        .map((p) => `<circle cx="${x(p.time).toFixed(1)}" cy="${y(p.recovery).toFixed(1)}" r="3.5" fill="${s.color}" stroke="#fff" stroke-width="1.5"><title>${esc(s.name)} · ${format(new Date(p.time), "dd MMM yyyy")} · ${Math.round(p.recovery)}%</title></circle>`)
        .join("");
      return path + dots;
    })
    .join("");

  const labels = ends
    .map((e) => `<text x="${x(e.last.time) + 7}" y="${e.ly + 3}" class="end-label">${Math.round(e.last.recovery)}%</text>`)
    .join("");

  const legend =
    m.series.length > 1
      ? `<div class="legend">${m.series
        .map((s) => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`)
        .join("")}</div>`
      : "";

  return `${legend}<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Recovery percentage over time by condition">${grid}${xTicks}${lines}${labels}</svg>`;
}

function latestBars(m: SummaryMetrics): string {
  const rows = m.series.filter((s) => s.latest !== null);
  if (!rows.length) return `<div class="empty">No recovery readings yet.</div>`;
  return `<div class="bars">${rows
    .map(
      (s) => `<div class="bar-row">
        <div class="bar-head"><span><i style="background:${s.color}"></i>${esc(s.name)}</span>
          <span><b>${formatPct(s.latest)}</b>${s.change !== null ? ` <em>${formatDelta(s.change)}</em>` : ""}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${s.latest}%;background:${s.color}"></div>${s.first !== null && s.change !== null ? `<span class="bar-first" style="left:calc(${s.first}% - 1px)"></span>` : ""
        }</div>
      </div>`
    )
    .join("")}<div class="chart-note"><span class="first-key"></span> first reading</div></div>`;
}

function timeline(m: SummaryMetrics): string {
  if (!m.timeline.length || m.timelineStart === null || m.timelineEnd === null) {
    return `<div class="empty">No conditions recorded under this hospital.</div>`;
  }
  const span = Math.max(1, m.timelineEnd - m.timelineStart);
  const pos = (t: number) => ((t - m.timelineStart!) / span) * 100;
  const today = pos(Math.min(m.today, m.timelineEnd));
  return `<div class="timeline">${m.timeline
    .map((r) => {
      const left = pos(r.start);
      const width = Math.max(1.5, pos(r.end) - left);
      const st = STATUS[r.status] ?? STATUS.UNKNOWN;
      return `<div class="tl-row">
        <div class="tl-label"><div>${esc(r.name)}</div><small>${st.label} · ${r.medicines} med${r.medicines === 1 ? "" : "s"} · ${r.checkIns} check-in${r.checkIns === 1 ? "" : "s"}</small></div>
        <div class="tl-track"><div class="tl-bar${r.ongoing ? " ongoing" : ""}" style="left:${left}%;width:${width}%;background-color:${r.color}"></div><span class="tl-today" style="left:${today}%"></span></div>
      </div>`;
    })
    .join("")}
    <div class="tl-row tl-axis"><div></div><div class="tl-scale"><span>${safeDate(m.timelineStart, "dd MMM yyyy")}</span><span>Today</span></div></div>
    <div class="chart-note">Striped = ongoing · vertical line = today</div>
  </div>`;
}

const PATIENT_EXTRA_CSS = `
  .facts { display:grid; grid-template-columns:1.6fr 1.2fr .9fr 1.1fr 1.1fr; border:1px solid var(--line); }
  .fact { padding:1.2mm 2.2mm; border-right:1px solid var(--line); }
  .fact:last-child { border-right:0; }
  .fact-label { font-size:6.6pt; color:var(--muted); font-weight:700; letter-spacing:.25px; }
  .fact-value { font-size:9pt; font-weight:700; color:#20394f; margin-top:.8mm; }
  .trend { font-size:8.5pt; font-weight:700; color:var(--navy); white-space:nowrap; }
  .two-col { display:grid; grid-template-columns:1fr 1fr; gap:3mm; }
  .chart { width:100%; height:auto; display:block; }
  .tick { font-size:9px; fill:#5b6577; }
  .end-label { font-size:9.5px; font-weight:700; fill:#263b4f; }
  .legend { display:flex; flex-wrap:wrap; gap:1mm 4mm; font-size:7.4pt; color:#344b5e; margin-bottom:1mm; }
  .legend i, .bar-head i, .key { display:inline-block; width:2.4mm; height:2.4mm; border-radius:.5mm; margin-right:1.2mm; vertical-align:-.2mm; }
  .bars { display:flex; flex-direction:column; gap:2.2mm; }
  .bar-head { display:flex; justify-content:space-between; gap:2mm; font-size:7.8pt; margin-bottom:.8mm; }
  .bar-head b { color:var(--navy); }
  .bar-head em { font-style:normal; color:var(--muted); font-size:7pt; margin-left:1mm; }
  .bar-track { position:relative; height:2.6mm; background:#eef2f5; border-radius:.8mm; overflow:hidden; }
  .bar-fill { height:100%; border-radius:.8mm; }
  .bar-first, .first-key { position:absolute; top:0; width:2px; height:100%; background:rgba(38,59,79,.65); }
  .first-key { position:static; display:inline-block; height:3mm; vertical-align:-.6mm; margin-right:1mm; }
  .chart-note { font-size:6.8pt; color:var(--muted); margin-top:1mm; }
  .timeline { display:flex; flex-direction:column; gap:1.8mm; }
  .tl-row { display:grid; grid-template-columns:36mm 1fr; gap:2.5mm; align-items:center; }
  .tl-label { font-size:7.8pt; min-width:0; }
  .tl-label div { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .tl-label small { display:block; font-size:6.4pt; color:var(--muted); }
  .tl-track { position:relative; height:4mm; background:#f5f7f9; border-radius:.8mm; }
  .tl-bar { position:absolute; top:.6mm; height:2.8mm; border-radius:.8mm; }
  .tl-bar.ongoing { border-top-right-radius:0; border-bottom-right-radius:0; background-image:repeating-linear-gradient(45deg, rgba(255,255,255,.4) 0 1mm, transparent 1mm 2.2mm); }
  .tl-today { position:absolute; top:-.6mm; width:1px; height:5.2mm; background:rgba(24,59,91,.75); }
  .tl-axis { margin-top:-.6mm; }
  .tl-scale { display:flex; justify-content:space-between; font-size:6.6pt; color:var(--muted); }
  .table.compact { margin-top:1.5mm; font-size:7.2pt; }
`;

export function buildPatientSummaryHtml(summary: PatientSummary, patient: any, hospital?: ReportHospital): string {
  const m = computeSummaryMetrics(summary, patient);
  const hosp: ReportHospital =
    hospital?.name ? hospital : patient?.conditions?.find((c: any) => c.hospital)?.hospital || {};
  const hospitalName = (hosp.name || "Hospital").trim();
  const issuedOn = new Date();
  const status = STATUS[summary.status] ?? STATUS.UNKNOWN;
  const trend = TREND[summary.trend] ?? TREND.INSUFFICIENT_DATA;
  const reportNo = `${hospitalPrefix(hospitalName)}/SUM/${String(patient?.id ?? 0).padStart(3, "0")}/${format(issuedOn, "yyyyMMdd")}`;
  const hospitalPatientId = patient?.conditions?.find((c: any) => c.HospitalPatientId)?.HospitalPatientId;

  const narrative = renderMarkdownHtml(summary.summaryMarkdown);

  const age = ageFromDob(patient?.dateOfBirth);
  const facts = [
    ["NAME", esc(patient?.name || "—")],
    ["AGE / GENDER", `${age || "—"} | ${esc(patient?.gender || "—")}`],
    ["BLOOD GROUP", esc(patient?.bloodGroup || "—")],
    ["MOBILE", esc(patient?.mobileNumber || "—")],
    ["PATIENT ID", esc(hospitalPatientId || "—")],
  ]
    .map(([l, v]) => `<div class="fact"><div class="fact-label">${l}</div><div class="fact-value">${v}</div></div>`)
    .join("");

  const tiles = [
    ["LATEST RECOVERY", formatPct(m.latestAverage), m.series.length > 1 ? "avg. across conditions" : "most recent reading"],
    ["CHANGE", formatDelta(m.changeAverage), "since first reading"],
    ["CONDITIONS", `${m.activeConditions}/${m.totalConditions}`, `active · ${m.medicines} medicine${m.medicines === 1 ? "" : "s"}`],
    ["ACTIONS", String(summary.recommendedActions.length), m.priorityCounts.URGENT ? `${m.priorityCounts.URGENT} urgent` : `${m.readings} reading${m.readings === 1 ? "" : "s"} logged`],
  ]
    .map(([l, v, h]) => `<div class="tile"><div class="tile-label">${l}</div><div class="tile-value">${esc(v)}</div><div class="tile-hint">${esc(h)}</div></div>`)
    .join("");

  const critical = summary.criticalInfo.length
    ? `<div class="critical"><div class="critical-title">! CRITICAL INFORMATION</div><ul>${summary.criticalInfo
      .map((c) => `<li>${esc(c)}</li>`)
      .join("")}</ul></div>`
    : "";

  const actions = renderRecommendedActionsSection(summary.recommendedActions);

  // Table view of the chart data (accessible + exact numbers on paper).
  const dataTable = m.series.length
    ? `<table class="table compact"><thead><tr><th>CONDITION</th><th class="right">FIRST</th><th class="right">LATEST</th><th class="right">CHANGE</th><th class="right">READINGS</th><th>LAST READING</th></tr></thead><tbody>${m.series
      .map(
        (s) => `<tr><td><i class="key" style="background:${s.color}"></i>${esc(s.name)}</td><td class="right">${formatPct(s.first)}</td><td class="right">${formatPct(s.latest)}</td><td class="right">${formatDelta(s.change)}</td><td class="right">${s.points.length}</td><td>${safeDate(s.points[s.points.length - 1]?.time, "dd MMM yyyy")}</td></tr>`
      )
      .join("")}</tbody></table>`
    : "";

  const bodyHtml = `
  <div class="facts">${facts}</div>

  <div class="status-band" style="border-color:${status.border};background:${status.bg}">
    <span class="status-chip" style="color:${status.fg};border-color:${status.border}">${status.glyph} ${status.label.toUpperCase()}</span>
    <span class="trend">${trend.glyph} ${trend.label}</span>
    ${summary.statusReason ? `<span class="status-reason">${esc(summary.statusReason)}</span>` : ""}
  </div>

  <div class="tiles">${tiles}</div>
  ${critical}

  <section class="section avoid-break">
    <div class="section-heading">RECOVERY TRAJECTORY <small>% recovered over time, by condition</small></div>
    <div class="panel">${trajectorySvg(m)}${dataTable}</div>
  </section>

  <section class="section avoid-break two-col">
    <div>
      <div class="section-heading">LATEST RECOVERY</div>
      <div class="panel">${latestBars(m)}</div>
    </div>
    <div>
      <div class="section-heading">TREATMENT TIMELINE</div>
      <div class="panel">${timeline(m)}</div>
    </div>
  </section>

  ${actions}

  ${narrative ? `<section class="section">
    <div class="section-heading">CLINICAL NARRATIVE</div>
    <div class="narrative">${narrative}</div>
  </section>` : ""}`;

  return buildReportDocument({
    documentTitle: `Patient Health Summary - ${patient?.name || "Patient"} - ${hospitalName}`,
    ariaLabel: "Patient health summary",
    reportTitle: "PATIENT HEALTH SUMMARY",
    reportSubtitle: "Recovery progress, conditions and recommended actions",
    reportNo,
    issuedOn,
    hospital: hosp,
    bodyHtml,
    extraCss: PATIENT_EXTRA_CSS,
    footerDisclaimer: "Auto-generated summary — to be reviewed by the treating clinician.",
    footerClassification: "CONFIDENTIAL | PATIENT HEALTH RECORD",
  });
}

// Renders the report and opens the browser's print dialog (Save as PDF).
export function downloadPatientSummary(summary: PatientSummary, patient: any, hospital?: ReportHospital): boolean {
  return printHtml(buildPatientSummaryHtml(summary, patient, hospital));
}
