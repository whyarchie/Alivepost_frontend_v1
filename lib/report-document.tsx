// Shared A4 print-ready report shell and HTML helpers used by both the
// per-patient health summary (lib/patient-summary-report.tsx) and the hospital
// AI population overview (lib/hospital-overview-report.tsx).

import { format } from "date-fns";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";

export interface ReportHospital {
  name?: string;
  address?: string;
  contactNumber?: string;
  helplineNumber?: string;
}

export interface StatusToken {
  label: string;
  glyph: string;
  fg: string;
  bg: string;
  border: string;
}

// Priority tokens pair a label/glyph token with colour so meaning never rests
// on colour alone (also survives greyscale printing).
export const PRIORITY_TOKENS: Record<string, StatusToken> = {
  URGENT: { label: "Urgent", glyph: "!", fg: "#b42318", bg: "#fef3f2", border: "#fecdca" },
  IMPORTANT: { label: "Important", glyph: "△", fg: "#b54708", bg: "#fffaeb", border: "#fedf89" },
  ROUTINE: { label: "Routine", glyph: "?", fg: "#475467", bg: "#f2f4f7", border: "#d0d5dd" },
};

export function esc(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderMarkdownHtml(markdown?: string | null): string {
  if (!markdown) return "";
  return renderToStaticMarkup(<ReactMarkdown>{markdown}</ReactMarkdown>);
}

export function hospitalPrefix(hospitalName: string): string {
  return hospitalName.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "RPT";
}

export function renderRecommendedActionsSection(
  actions: { priority: string; action: string }[],
  asideHtml = "",
): string {
  if (!actions.length) return "";
  const rows = actions
    .map((a) => {
      const p = PRIORITY_TOKENS[a.priority] ?? PRIORITY_TOKENS.ROUTINE;
      return `<tr><td><span class="chip" style="color:${p.fg};background:${p.bg};border-color:${p.border}">${esc(a.priority)}</span></td><td>${esc(a.action)}</td></tr>`;
    })
    .join("");
  return `<section class="section avoid-break">
    <div class="section-heading">RECOMMENDED ACTIONS${asideHtml ? ` <small>${asideHtml}</small>` : ""}</div>
    <table class="table"><thead><tr><th style="width:18%">PRIORITY</th><th>ACTION</th></tr></thead><tbody>${rows}</tbody></table>
  </section>`;
}

const REPORT_BASE_CSS = `
  :root { --navy:#183b5b; --teal:#15988f; --teal-dark:#087e78; --pale:#f2f6f8; --line:#c6d5df; --ink:#263b4f; --muted:#60758a; }
  * { box-sizing:border-box; }
  html, body { margin:0; padding:0; font-family:Arial, Helvetica, sans-serif; color:var(--ink); }
  body { background:#e9eef1; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  .sheet { width:210mm; min-height:297mm; margin:8mm auto 10mm; padding:7mm 12mm 5mm; background:#fff; box-shadow:0 3px 18px rgba(20,48,65,.16); display:flex; flex-direction:column; }
  .brand-row { display:flex; align-items:center; justify-content:space-between; padding:0 0 2mm; border-bottom:1.1mm solid var(--teal); min-height:18mm; }
  .hospital-brand { display:flex; align-items:center; gap:3mm; }
  .hospital-symbol { width:10mm; height:10mm; flex:0 0 10mm; border:1px solid var(--teal); border-radius:2.5mm; display:flex; align-items:center; justify-content:center; color:var(--teal); font-size:24pt; line-height:1; }
  .hospital-name { color:#243f56; font-size:16pt; font-weight:800; letter-spacing:.15px; }
  .hospital-address { color:var(--muted); font-size:7.5pt; margin-top:.6mm; }
  .alive-logo { width:34mm; height:auto; max-height:14mm; object-fit:contain; }
  .title-row { display:flex; justify-content:space-between; align-items:flex-end; gap:7mm; padding:2.5mm 0 1.8mm; }
  .title-row h1 { font-size:17pt; line-height:1; margin:0 0 1.5mm; color:var(--navy); letter-spacing:.3px; }
  .title-row p { margin:0; font-size:8.5pt; color:var(--muted); }
  .meta { min-width:72mm; border-left:1px solid var(--line); padding-left:5mm; }
  .meta-line { display:flex; justify-content:space-between; gap:4mm; padding:.9mm 0; }
  .meta-line + .meta-line { border-top:1px solid #e0e7eb; }
  .meta-label { color:var(--muted); font-size:7pt; font-weight:700; letter-spacing:.4px; }
  .meta-value { color:var(--navy); font-size:9pt; font-weight:700; white-space:nowrap; }
  .tile-label { font-size:6.6pt; color:var(--muted); font-weight:700; letter-spacing:.25px; }
  .status-band { display:flex; align-items:center; gap:3mm; margin-top:2mm; padding:2mm 3mm; border:1px solid; border-left-width:1.6mm; }
  .status-chip { display:inline-flex; align-items:center; gap:1.2mm; padding:.8mm 2.4mm; border-radius:10mm; background:#fff; border:1px solid; font-size:9pt; font-weight:800; white-space:nowrap; }
  .status-reason { font-size:8pt; color:#344b5e; line-height:1.35; }
  .tiles { display:grid; grid-template-columns:repeat(4,1fr); gap:2.5mm; margin-top:2mm; }
  .tile { border:1px solid var(--line); border-top:1mm solid var(--teal); padding:1.6mm 2.4mm; }
  .tile-value { font-size:14pt; font-weight:800; color:var(--navy); margin-top:.6mm; font-variant-numeric:tabular-nums; }
  .tile-hint { font-size:6.8pt; color:var(--muted); margin-top:.3mm; }
  .critical { margin-top:2mm; border:1px solid #fecdca; background:#fef3f2; padding:1.8mm 3mm; }
  .critical-title { color:#b42318; font-size:8pt; font-weight:800; letter-spacing:.3px; }
  .critical ul { margin:1mm 0 0; padding-left:4.5mm; font-size:7.8pt; color:#344b5e; line-height:1.4; }
  .section { margin-top:1.8mm; }
  .section-heading { padding:1.35mm 3mm; background:#f0f5f7; border:1px solid var(--line); border-left:1.6mm solid var(--teal); color:var(--navy); font-size:9.5pt; font-weight:800; letter-spacing:.25px; display:flex; justify-content:space-between; align-items:center; }
  .section-heading small { font-size:7pt; font-weight:400; color:var(--muted); letter-spacing:0; }
  .panel { border:1px solid var(--line); border-top:0; padding:2mm 3mm; }
  .table { width:100%; border-collapse:collapse; font-size:7.6pt; }
  .table th, .table td { border:1px solid var(--line); padding:.9mm 1.8mm; text-align:left; vertical-align:middle; }
  .table th { background:#edf4f5; color:#425a6e; font-size:6.6pt; font-weight:800; letter-spacing:.2px; }
  .table tbody tr:nth-child(even) { background:#f7f9fa; }
  .right { text-align:right !important; }
  .chip { display:inline-block; padding:.3mm 1.8mm; border:1px solid; border-radius:10mm; font-size:6.6pt; font-weight:800; letter-spacing:.2px; }
  .narrative { border:1px solid var(--line); border-top:0; padding:2mm 3.5mm; font-size:8pt; line-height:1.45; color:#344b5e; }
  .narrative h1, .narrative h2, .narrative h3 { color:var(--navy); margin:2.2mm 0 1mm; font-size:9.5pt; }
  .narrative h1:first-child, .narrative h2:first-child, .narrative h3:first-child { margin-top:0; }
  .narrative p { margin:0 0 1.4mm; }
  .narrative ul, .narrative ol { margin:0 0 1.4mm; padding-left:5mm; }
  .narrative table { border-collapse:collapse; width:100%; margin:1.5mm 0; }
  .narrative th, .narrative td { border:1px solid var(--line); padding:1mm 1.5mm; text-align:left; }
  .narrative th { background:#edf4f5; }
  .empty { padding:4mm; text-align:center; font-size:7.8pt; color:var(--muted); }
  .avoid-break { break-inside:avoid; }
  .footer { margin-top:auto; padding-top:2mm; break-inside:avoid; }
  .footer-inner { border-top:1px solid #d8e1e6; padding-top:1.2mm; display:flex; justify-content:space-between; flex-wrap:wrap; gap:1mm 4mm; font-size:6.8pt; color:var(--muted); }
  .footer-center { width:100%; text-align:center; color:#526a7d; font-weight:700; letter-spacing:.25px; margin-top:.6mm; }
  @page { size:A4; margin:0; }
  @media print {
    html, body { width:210mm; background:#fff; }
    .sheet { margin:0; box-shadow:none; min-height:296mm; }
    * { -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; }
  }
`;

export interface ReportDocumentOptions {
  documentTitle: string;
  ariaLabel: string;
  reportTitle: string;
  reportSubtitle: string;
  reportNo: string;
  issuedOn: Date;
  hospital?: ReportHospital;
  bodyHtml: string;
  extraCss?: string;
  footerDisclaimer: string;
  footerClassification: string;
}

export function buildReportDocument({
  documentTitle,
  ariaLabel,
  reportTitle,
  reportSubtitle,
  reportNo,
  issuedOn,
  hospital,
  bodyHtml,
  extraCss = "",
  footerDisclaimer,
  footerClassification,
}: ReportDocumentOptions): string {
  const hosp = hospital || {};
  const hospitalName = (hosp.name || "Hospital").trim();
  const helpline = hosp.helplineNumber || hosp.contactNumber || "";
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(documentTitle)}</title>
<style>
${REPORT_BASE_CSS}
${extraCss}
</style>
</head>
<body>
<main class="sheet" aria-label="${esc(ariaLabel)}">
  <header class="brand-row">
    <div class="hospital-brand">
      <div class="hospital-symbol" aria-hidden="true">+</div>
      <div>
        <div class="hospital-name">${esc(hospitalName.toUpperCase())}</div>
        ${hosp.address ? `<div class="hospital-address">${esc(hosp.address)}</div>` : ""}
      </div>
    </div>
    <img class="alive-logo" alt="AlivePost" src="${origin}/logo.png">
  </header>

  <section class="title-row">
    <div>
      <h1>${esc(reportTitle)}</h1>
      <p>${esc(reportSubtitle)}</p>
    </div>
    <div class="meta">
      <div class="meta-line"><span class="meta-label">REPORT NO.</span><span class="meta-value">${esc(reportNo)}</span></div>
      <div class="meta-line"><span class="meta-label">GENERATED</span><span class="meta-value">${format(issuedOn, "dd MMMM yyyy, HH:mm")}</span></div>
      ${helpline ? `<div class="meta-line"><span class="meta-label">24x7 HELPLINE</span><span class="meta-value">${esc(helpline)}</span></div>` : ""}
    </div>
  </section>

  ${bodyHtml}

  <footer class="footer">
    <div class="footer-inner">
      <span>Prepared by AlivePost | ${format(issuedOn, "dd MMMM yyyy")}</span>
      <span>${esc(footerDisclaimer)}</span>
      <span>alivepost.com</span>
      <div class="footer-center">${esc(footerClassification)}</div>
    </div>
  </footer>
</main>
</body>
</html>`;
}
