// Builds a self-contained, print-ready "AI Patient Population Overview" report
// (A4) from the hospital-wide overview data, then opens the browser's print
// dialog (Save as PDF). Shares the A4 letterhead/layout shell with the
// per-patient summary report (lib/patient-summary-report.tsx).
//
// Imported lazily from HospitalOverviewCard — it pulls in react-dom/server to
// turn the markdown briefing into static HTML.

import { format } from "date-fns";

import type { HospitalOverview, PopulationStatus } from "@/lib/api";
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

const STATUS: Record<PopulationStatus, StatusToken> = {
  CRITICAL: { label: "Critical", glyph: "!", fg: "#b42318", bg: "#fef3f2", border: "#fecdca" },
  NEEDS_ATTENTION: { label: "Needs attention", glyph: "△", fg: "#b54708", bg: "#fffaeb", border: "#fedf89" },
  STABLE: { label: "Stable", glyph: "✓", fg: "#067647", bg: "#ecfdf3", border: "#abefc6" },
  HEALTHY: { label: "Healthy", glyph: "✓", fg: "#175cd3", bg: "#eff8ff", border: "#b2ddff" },
  UNKNOWN: { label: "Unknown", glyph: "?", fg: "#475467", bg: "#f2f4f7", border: "#d0d5dd" },
};

const OVERVIEW_EXTRA_CSS = `
  .status-headline { font-size:9.2pt; font-weight:700; color:var(--navy); line-height:1.35; }
  .insights { margin:0; padding-left:4.5mm; font-size:8.2pt; line-height:1.48; color:#344b5e; }
  .insights li + li { margin-top:1.1mm; }
`;

export function buildHospitalOverviewHtml(overview: HospitalOverview, hospital?: ReportHospital): string {
  const hosp = hospital || {};
  const hospitalName = (hosp.name || "Hospital").trim();
  const issuedOn = new Date();
  const status = STATUS[overview.status] ?? STATUS.UNKNOWN;
  const reportNo = `${hospitalPrefix(hospitalName)}/OVR/${format(issuedOn, "yyyyMMdd")}`;

  const stats = overview.stats ?? {
    totalPatients: 0,
    activePatients: 0,
    criticalAlerts: 0,
    highRiskPatients: 0,
  };

  const tiles = [
    ["TOTAL PATIENTS", String(stats.totalPatients), "registered in system"],
    ["ACTIVE PATIENTS", String(stats.activePatients), "with ongoing conditions"],
    ["CRITICAL ALERTS", String(stats.criticalAlerts), stats.criticalAlerts > 0 ? "requiring urgent care" : "none right now"],
    ["HIGH-RISK PATIENTS", String(stats.highRiskPatients), stats.highRiskPatients > 0 ? "need close follow-up" : "none right now"],
  ]
    .map(([l, v, h]) => `<div class="tile"><div class="tile-label">${l}</div><div class="tile-value">${esc(v)}</div><div class="tile-hint">${esc(h)}</div></div>`)
    .join("");

  const concerns = overview.concerns?.length
    ? `<div class="critical"><div class="critical-title">! CONCERNS</div><ul>${overview.concerns
      .map((item) => `<li>${esc(item)}</li>`)
      .join("")}</ul></div>`
    : "";

  const insights = overview.keyInsights?.length
    ? `<section class="section avoid-break">
      <div class="section-heading">KEY INSIGHTS</div>
      <div class="panel"><ul class="insights">${overview.keyInsights
        .map((item) => `<li>${esc(item)}</li>`)
        .join("")}</ul></div>
    </section>`
    : "";

  const priorityCounts = { URGENT: 0, IMPORTANT: 0, ROUTINE: 0 };
  for (const a of overview.recommendedActions || []) {
    if (a.priority in priorityCounts) priorityCounts[a.priority] += 1;
  }
  const prioritySummary = (["URGENT", "IMPORTANT", "ROUTINE"] as const)
    .filter((p) => priorityCounts[p] > 0)
    .map((p) => `${priorityCounts[p]} ${p.toLowerCase()}`)
    .join(" · ");

  const actions = renderRecommendedActionsSection(overview.recommendedActions || [], prioritySummary);
  const narrative = renderMarkdownHtml(overview.summaryMarkdown);

  const bodyHtml = `
  <div class="status-band" style="border-color:${status.border};background:${status.bg}">
    <span class="status-chip" style="color:${status.fg};border-color:${status.border}">${status.glyph} ${status.label.toUpperCase()}</span>
    ${overview.headline ? `<span class="status-headline">${esc(overview.headline)}</span>` : ""}
  </div>

  <div class="tiles">${tiles}</div>
  ${concerns}
  ${insights}
  ${actions}

  ${narrative ? `<section class="section">
    <div class="section-heading">FULL BRIEFING</div>
    <div class="narrative">${narrative}</div>
  </section>` : ""}`;

  return buildReportDocument({
    documentTitle: `AI Patient Overview - ${hospitalName}`,
    ariaLabel: "Hospital patient population overview",
    reportTitle: "PATIENT POPULATION OVERVIEW",
    reportSubtitle: "Auto-generated AI summary of your entire patient population",
    reportNo,
    issuedOn,
    hospital: hosp,
    bodyHtml,
    extraCss: OVERVIEW_EXTRA_CSS,
    footerDisclaimer: "Auto-generated overview — to be reviewed by the clinical team.",
    footerClassification: "CONFIDENTIAL | HOSPITAL POPULATION OVERVIEW",
  });
}

// Renders the report and opens the browser's print dialog (Save as PDF).
export function downloadHospitalOverview(overview: HospitalOverview, hospital?: ReportHospital): boolean {
  return printHtml(buildHospitalOverviewHtml(overview, hospital));
}
