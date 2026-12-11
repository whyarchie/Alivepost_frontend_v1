// Builds a self-contained, print-ready patient care invoice from data already
// loaded on the patient profile (patient + this hospital's conditions, medicines
// and recommendation notes), opens it and triggers the browser's print dialog so
// the user can save it as a PDF. No PDF dependency required.
//
// Layout mirrors the "Patient Care Invoice" A4 template: brand row, invoice
// meta, helpline, patient details grid, condition-wise medicines, Do's/Don'ts,
// condition-wise billing (per-day rate × inclusive calendar days) and total.

import { format } from "date-fns";

// Escape user-supplied text before inlining it into the invoice HTML.
function esc(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function toDate(value: unknown): Date | null {
  if (!value) return null;
  const d = new Date(value as string);
  return isNaN(d.getTime()) ? null : d;
}

function safeDate(value: unknown, pattern: string): string {
  const d = toDate(value);
  return d ? format(d, pattern) : "—";
}

// A medicine timing is either a plain "HH:mm" string or a { timing } object
// holding a datetime — mirror how the profile page renders them.
function formatTiming(t: any): string {
  if (typeof t === "string") return t;
  if (t?.timing) {
    const d = new Date(t.timing);
    return isNaN(d.getTime()) ? "" : format(d, "HH:mm");
  }
  return "";
}

function ageFromDob(dob: unknown): string {
  const d = toDate(dob);
  if (!d) return "—";
  const years = Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  return `${years} yrs`;
}

// Inclusive calendar-day count on UTC date keys — matches backend billing.
const DAY_MS = 24 * 60 * 60 * 1000;
function utcDay(d: Date): number {
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}
function inclusiveDays(start: Date, end: Date): number {
  return Math.max(0, Math.round((utcDay(end) - utcDay(start)) / DAY_MS) + 1);
}

function rupees(amount: number): string {
  return `Rs. ${amount.toLocaleString("en-IN")}`;
}

// Indian financial year (Apr–Mar), e.g. "2026-27".
function financialYear(d: Date): string {
  const start = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

function doctorName(name: unknown): string {
  const n = String(name || "").trim();
  if (!n) return "";
  return /^dr\.?\s/i.test(n) ? n : `Dr. ${n}`;
}

// Mask an ID down to its last 4 characters, grouped like Aadhaar (XXXX XXXX 1234).
function maskId(id: unknown): string {
  const raw = String(id || "").replace(/\s+/g, "");
  if (!raw) return "";
  const last4 = raw.slice(-4);
  return raw.length === 12 ? `XXXX XXXX ${last4}` : `${"X".repeat(Math.max(0, raw.length - 4))}${last4}`;
}

interface InvoiceHospital {
  name?: string;
  address?: string;
  contactNumber?: string;
  helplineNumber?: string;
  email?: string;
  perDayPatientCost?: number;
}

// Prefer the authenticated hospital's own profile for the letterhead; fall back
// to the hospital attached to the patient's first condition.
function resolveHospital(patient: any, hospital?: InvoiceHospital): InvoiceHospital {
  if (hospital && hospital.name) return hospital;
  const fromCondition = patient?.conditions?.find((c: any) => c.hospital)?.hospital;
  return fromCondition || {};
}

const DEFAULT_RATE_PER_DAY = 100;
const WRITE_LINE = `<span class="write-line"></span>`;

export function buildInvoiceHtml(patient: any, hospital?: InvoiceHospital): string {
  const hosp = resolveHospital(patient, hospital);
  const conditions: any[] = patient?.conditions || [];
  const issuedOn = new Date();
  const issueDate = format(issuedOn, "dd MMMM yyyy");

  const hospitalName = (hosp.name || "Hospital").trim();
  const prefix = hospitalName.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "INV";
  const invoiceNo = `${prefix}/INV/${financialYear(issuedOn)}/${String(patient?.id ?? 0).padStart(3, "0")}`;

  const helpline = hosp.helplineNumber || hosp.contactNumber || "";
  const rate =
    typeof hosp.perDayPatientCost === "number" && hosp.perDayPatientCost > 0
      ? hosp.perDayPatientCost
      : DEFAULT_RATE_PER_DAY;

  // Alivepost wordmark, served from the app's own origin at the stable public
  // path. Absolute so it resolves in both the print iframe and Blob-URL fallback.
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const logoSrc = `${origin}/logo.png`;

  // ── Patient details ──
  const hospitalPatientId = conditions.find((c) => c.HospitalPatientId)?.HospitalPatientId;
  const idType = String(patient?.idType || "");
  const isAadhaar = /aadha?ar/i.test(idType);
  const isAbha = /abha/i.test(idType);
  const idCell = isAbha
    ? { label: "AADHAAR (MASKED)", value: WRITE_LINE }
    : {
      label: isAadhaar || !idType ? "AADHAAR (MASKED)" : `${esc(idType)} (MASKED)`,
      value: patient?.idNumber ? esc(maskId(patient.idNumber)) : WRITE_LINE,
    };
  const abhaValue = isAbha && patient?.idNumber ? esc(patient.idNumber) : WRITE_LINE;

  const cell = (label: string, value: string, small = false) =>
    `<div class="detail-cell"><div class="detail-label">${label}</div><div class="detail-value"${small ? ' style="font-size:8.2pt;font-weight:500"' : ""}>${value}</div></div>`;

  const dob = toDate(patient?.dateOfBirth);
  const detailsGrid = [
    cell("NAME", esc(patient?.name || "—")),
    cell("MOBILE", esc(patient?.mobileNumber || "—")),
    cell("DATE OF BIRTH / AGE", dob ? `${format(dob, "dd MMMM yyyy")} | ${ageFromDob(dob)}` : "—", true),
    cell("PATIENT ID", hospitalPatientId ? esc(hospitalPatientId) : WRITE_LINE),
    cell("GENDER", esc(patient?.gender || "—")),
    cell("BLOOD GROUP", esc(patient?.bloodGroup || "—")),
    cell("ABHA ID", abhaValue),
    cell(idCell.label, idCell.value, true),
  ].join("");

  // ── Conditions & medicines ──
  const conditionName = (c: any) => c.disease?.name || `Condition #${c.diseaseId}`;
  const conditionBlocks = conditions
    .map((c, idx) => {
      const meds: any[] = c.medicineAlloted || [];
      const doc = doctorName(c.doctor?.name);
      const period = `${safeDate(c.startDate, "dd MMM yyyy")} – ${c.endDate ? safeDate(c.endDate, "dd MMM yyyy") : "Present"}`;
      const medsHtml =
        meds.length === 0
          ? `<div class="no-meds">No medicines prescribed for this condition.</div>`
          : `<table class="med-table" aria-label="Prescribed medicines">
        <thead><tr><th>MEDICINE / STRENGTH</th><th>QTY</th><th>TIME</th><th>VALID TILL</th></tr></thead>
        <tbody>${meds
            .map((m) => {
              const brand = m.medicine?.brandName || `Medicine #${m.medicineId}`;
              const name = m.medicine?.genericName ? `${brand} (${m.medicine.genericName})` : brand;
              const strength = [m.medicine?.dosageStrength, m.medicine?.dosageForm].filter(Boolean).join(" ");
              const times = (m.timings || []).map(formatTiming).filter(Boolean).join(", ");
              return `<tr><td>${esc(name)}${strength ? ` | ${esc(strength)}` : ""}</td><td>${esc(m.quantity ?? "—")}</td><td>${times ? esc(times) : "—"}</td><td>${safeDate(m.tillDate, "dd MMM yyyy")}</td></tr>`;
            })
            .join("")}</tbody>
      </table>`;
      return `<div class="condition-block">
      <div class="condition-title-row">
        <div class="condition-title"><span class="condition-number">${String(idx + 1).padStart(2, "0")}</span>${esc(conditionName(c))}</div>
        ${doc ? `<div class="doctor">${esc(doc)}</div>` : ""}
      </div>
      <div class="care-period">Care period: ${period}</div>
      ${medsHtml}
    </div>`;
    })
    .join("");

  // ── Do's / Don'ts — collected from each condition's notes. When more than one
  // condition has notes, each is prefixed with its condition name. Empty boxes
  // keep the blank writing line so they can be filled by hand. ──
  const notesFor = (key: "DoctorReccommendation" | "invoiceRecommendation") => {
    const withNotes = conditions.filter((c) => String(c[key] || "").trim());
    if (withNotes.length === 0) return `<div class="writing-rule"></div>`;
    return withNotes
      .map(
        (c) =>
          `<p class="instruction-text">${withNotes.length > 1 ? `<strong>${esc(conditionName(c))}:</strong> ` : ""}${esc(String(c[key]).trim())}</p>`
      )
      .join("");
  };

  // ── Billing ──
  const billingRows = conditions.map((c) => {
    const start = toDate(c.startDate);
    const end = toDate(c.endDate) || issuedOn;
    const days = start ? inclusiveDays(start, end) : 0;
    return { c, days, amount: days * rate, ongoing: !c.endDate };
  });
  const totalDays = billingRows.reduce((s, r) => s + r.days, 0);
  const totalAmount = billingRows.reduce((s, r) => s + r.amount, 0);
  const daysBreakdown = billingRows.length > 1 ? ` (${billingRows.map((r) => r.days).join(" + ")})` : "";
  const anyOngoing = billingRows.some((r) => r.ongoing);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Patient Care Invoice - ${esc(patient?.name || "Patient")} - ${esc(hospitalName)}</title>
<style>
  :root {
    --navy:#183b5b; --teal:#15988f; --teal-dark:#087e78; --teal-pale:#eaf5f4;
    --pale:#f2f6f8; --line:#c6d5df; --ink:#263b4f; --muted:#60758a; --white:#fff;
  }
  * { box-sizing:border-box; }
  html, body { margin:0; padding:0; font-family:Arial, Helvetica, sans-serif; color:var(--ink); }
  body { background:#e9eef1; -webkit-print-color-adjust:exact; print-color-adjust:exact; }
  .sheet {
    width:210mm; min-height:297mm; margin:8mm auto 10mm; padding:7.5mm 12mm 6mm;
    background:#fff; box-shadow:0 3px 18px rgba(20,48,65,.16);
    display:flex; flex-direction:column; gap:0;
  }
  .brand-row { display:flex; align-items:center; justify-content:space-between; padding:0 0 2mm; border-bottom:1.1mm solid var(--teal); min-height:18mm; }
  .hospital-brand { display:flex; align-items:center; gap:3mm; min-width:0; }
  .hospital-symbol { width:10mm; height:10mm; flex:0 0 10mm; border:1px solid var(--teal); border-radius:2.5mm; display:flex; align-items:center; justify-content:center; color:var(--teal); font-size:24pt; font-weight:400; line-height:1; }
  .hospital-name { color:#243f56; font-size:16pt; font-weight:800; letter-spacing:.15px; }
  .hospital-address { color:var(--muted); font-size:7.5pt; margin-top:.6mm; }
  .alive-logo { width:34mm; height:auto; max-height:14mm; object-fit:contain; }
  .invoice-row { display:flex; justify-content:space-between; align-items:flex-end; gap:7mm; padding:2.5mm 0 1.8mm; }
  .invoice-title h1 { font-size:17pt; line-height:1; margin:0 0 1.5mm; color:var(--navy); letter-spacing:.3px; }
  .invoice-title p { margin:0; font-size:8.5pt; color:var(--muted); }
  .invoice-meta { min-width:72mm; border-left:1px solid var(--line); padding-left:5mm; font-size:8pt; }
  .meta-line { display:flex; justify-content:space-between; align-items:center; gap:4mm; padding:1.2mm 0; }
  .meta-line + .meta-line { border-top:1px solid #e0e7eb; }
  .meta-label { color:var(--muted); font-size:7pt; font-weight:700; letter-spacing:.4px; }
  .meta-value { color:var(--navy); font-size:9pt; font-weight:700; white-space:nowrap; }
  .helpline { display:flex; justify-content:space-between; align-items:center; background:var(--pale); border:1px solid var(--line); padding:1.5mm 3mm; margin-bottom:1.5mm; font-size:8.5pt; }
  .helpline strong { font-size:10pt; color:var(--navy); }
  .section { margin-top:1.3mm; }
  .section-heading { padding:1.35mm 3mm; background:#f0f5f7; border:1px solid var(--line); border-left:1.6mm solid var(--teal); color:var(--navy); font-size:9.5pt; font-weight:800; letter-spacing:.25px; }
  .details-grid { display:grid; grid-template-columns:repeat(4,1fr); border:1px solid var(--line); border-top:0; }
  .detail-cell { min-height:9.5mm; padding:1mm 2.2mm .8mm; border-right:1px solid var(--line); border-top:1px solid var(--line); }
  .detail-cell:nth-child(4n) { border-right:0; }
  .detail-label { font-size:6.6pt; color:var(--muted); font-weight:700; text-transform:uppercase; margin-bottom:1mm; letter-spacing:.25px; }
  .detail-value { font-size:9pt; color:#20394f; font-weight:700; min-height:4.3mm; word-break:break-word; }
  .write-line { display:inline-block; width:31mm; height:4.3mm; border-bottom:1px solid #8498a7; vertical-align:bottom; }
  .condition-block { padding:1.25mm 2.1mm 1.2mm; border:1px solid var(--line); border-top:0; break-inside:avoid; }
  .condition-title-row { display:flex; align-items:center; justify-content:space-between; gap:4mm; }
  .condition-title { display:flex; align-items:center; gap:2mm; color:var(--navy); font-weight:800; font-size:9.3pt; }
  .condition-number { display:inline-flex; align-items:center; justify-content:center; width:6mm; height:3.5mm; border-radius:1.3mm; background:var(--teal-pale); color:var(--teal-dark); font-size:8pt; font-weight:800; }
  .doctor { color:var(--muted); font-size:7.5pt; white-space:nowrap; }
  .care-period { margin:.6mm 0 0 8mm; font-size:7.5pt; color:#42596b; }
  .no-meds, .no-conditions { margin:1mm 0 0 8mm; font-size:7.5pt; color:#445b6d; background:#f2f7f7; padding:1mm 1.8mm; border-radius:1mm; }
  .no-conditions { margin:0; border:1px solid var(--line); border-top:0; border-radius:0; }
  .med-table, .billing-table { width:100%; border-collapse:collapse; table-layout:fixed; }
  .med-table { margin-top:1.4mm; font-size:6.9pt; }
  .med-table th, .med-table td, .billing-table th, .billing-table td { border:1px solid var(--line); padding:1mm 1.5mm; text-align:left; vertical-align:middle; }
  .med-table th, .billing-table th { background:#edf4f5; color:#425a6e; font-size:6.6pt; font-weight:800; text-transform:uppercase; letter-spacing:.2px; }
  .med-table tbody tr:nth-child(even), .billing-table tbody tr:nth-child(even) { background:#f7f9fa; }
  .med-table th:nth-child(1) { width:56%; }
  .med-table th:nth-child(2) { width:10%; }
  .med-table th:nth-child(3) { width:15%; }
  .med-table th:nth-child(4) { width:19%; }
  .instructions { display:grid; grid-template-columns:1fr 1fr; gap:3mm; border:1px solid var(--line); padding:1.5mm; }
  .instruction-box { min-height:11mm; padding:1.2mm 2mm; background:#f4f8f8; border-left:1.1mm solid var(--teal); }
  .instruction-box:last-child { background:#faf7f0; border-left-color:#bd852c; }
  .instruction-title { color:#287e7a; font-size:7.6pt; font-weight:800; margin-bottom:1.2mm; }
  .instruction-box:last-child .instruction-title { color:#946315; }
  .instruction-text { margin:0 0 .8mm; font-size:7.4pt; line-height:1.35; color:#344b5e; white-space:pre-wrap; }
  .writing-rule { height:3.5mm; margin-top:3.8mm; border-bottom:1px solid #b8c5cd; }
  .billing-note { margin:.8mm 0 1mm; font-size:7pt; color:var(--muted); }
  .billing-table { font-size:7.3pt; }
  .billing-table th:nth-child(1) { width:27%; }
  .billing-table th:nth-child(2) { width:17%; }
  .billing-table th:nth-child(3) { width:17%; }
  .billing-table th:nth-child(4) { width:9%; }
  .billing-table th:nth-child(5) { width:14%; }
  .billing-table th:nth-child(6) { width:16%; }
  .right { text-align:right !important; }
  .center { text-align:center !important; }
  .total-bar { margin-top:1.1mm; padding:1.7mm 3mm; background:var(--navy); color:#fff; border:1px solid var(--teal); display:flex; align-items:center; justify-content:space-between; gap:5mm; break-inside:avoid; }
  .total-days-label { font-size:7.3pt; opacity:.92; margin-bottom:1mm; }
  .total-days { font-size:10pt; font-weight:800; }
  .total-amount-wrap { text-align:right; }
  .total-amount-label { font-size:7pt; font-weight:700; text-transform:uppercase; letter-spacing:.3px; }
  .total-amount { font-size:17pt; font-weight:800; line-height:1.15; margin-top:.5mm; }
  .signature-row { display:flex; justify-content:flex-end; margin-top:1.2mm; break-inside:avoid; }
  .signature { width:70mm; text-align:center; color:#354d60; font-size:7.4pt; }
  .signature-name { font-weight:700; margin-bottom:5mm; }
  .signature-line { border-bottom:1px solid #667d8d; height:1px; margin-bottom:1.3mm; }
  .signature-caption { color:var(--muted); font-size:7pt; }
  .footer { margin-top:auto; border-top:1px solid #d8e1e6; padding-top:1.2mm; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1mm 4mm; font-size:6.8pt; color:var(--muted); }
  .footer-center { width:100%; text-align:center; color:#526a7d; font-weight:700; letter-spacing:.25px; margin-top:.6mm; }
  @page { size:A4; margin:0; }
  @media print {
    html, body { width:210mm; background:#fff; }
    .sheet { margin:0; box-shadow:none; }
    * { -webkit-print-color-adjust:exact !important; print-color-adjust:exact !important; }
  }
</style>
</head>
<body>
<main class="sheet" aria-label="${esc(hospitalName)} Patient Care Invoice">
  <header class="brand-row">
    <div class="hospital-brand">
      <div class="hospital-symbol" aria-hidden="true">+</div>
      <div>
        <div class="hospital-name">${esc(hospitalName.toUpperCase())}</div>
        ${hosp.address ? `<div class="hospital-address">${esc(hosp.address)}</div>` : ""}
      </div>
    </div>
    <img class="alive-logo" alt="AlivePost" src="${logoSrc}">
  </header>

  <section class="invoice-row">
    <div class="invoice-title">
      <h1>PATIENT CARE INVOICE</h1>
      <p>Patient registration and condition-wise care</p>
    </div>
    <div class="invoice-meta" aria-label="Invoice details">
      <div class="meta-line"><span class="meta-label">INVOICE NO.</span><span class="meta-value">${esc(invoiceNo)}</span></div>
      <div class="meta-line"><span class="meta-label">ISSUE DATE</span><span class="meta-value">${issueDate}</span></div>
    </div>
  </section>

  ${helpline ? `<div class="helpline"><span>EMERGENCY / 24x7 HELPLINE</span><strong>${esc(helpline)}</strong></div>` : ""}

  <section class="section">
    <div class="section-heading">PATIENT DETAILS</div>
    <div class="details-grid">${detailsGrid}</div>
  </section>

  <section class="section">
    <div class="section-heading">CONDITIONS &amp; PRESCRIBED MEDICINES</div>
    ${conditionBlocks || `<div class="no-conditions">No conditions recorded under this hospital.</div>`}
  </section>

  <section class="section">
    <div class="section-heading">PATIENT INSTRUCTIONS</div>
    <div class="instructions">
      <div class="instruction-box"><div class="instruction-title">DO'S</div>${notesFor("DoctorReccommendation")}</div>
      <div class="instruction-box"><div class="instruction-title">DON'TS</div>${notesFor("invoiceRecommendation")}</div>
    </div>
  </section>

  <section class="section">
    <div class="section-heading">CONDITION-WISE BILLING DETAILS</div>
    <div class="billing-note">Rate: ${rupees(rate)} per condition per calendar day. Date range is inclusive.${anyOngoing ? ` Ongoing care is billed up to the issue date.` : ""}</div>
    <table class="billing-table" aria-label="Condition-wise billing details">
      <thead><tr><th>CONDITION</th><th>FROM</th><th>TO</th><th class="center">DAYS</th><th class="right">RATE / DAY</th><th class="right">AMOUNT</th></tr></thead>
      <tbody>${billingRows.length === 0
      ? `<tr><td colspan="6" class="center">No billable conditions.</td></tr>`
      : billingRows
        .map(
          (r) =>
            `<tr><td>${esc(conditionName(r.c))}</td><td>${safeDate(r.c.startDate, "dd MMM yyyy")}</td><td>${r.ongoing ? `${format(issuedOn, "dd MMM yyyy")} (ongoing)` : safeDate(r.c.endDate, "dd MMM yyyy")}</td><td class="center">${r.days}</td><td class="right">${rupees(rate)}</td><td class="right">${rupees(r.amount)}</td></tr>`
        )
        .join("")
    }</tbody>
    </table>
    <div class="total-bar">
      <div><div class="total-days-label">TOTAL BILLABLE CONDITION-DAYS</div><div class="total-days">${totalDays} day${totalDays === 1 ? "" : "s"}${daysBreakdown}</div></div>
      <div class="total-amount-wrap"><div class="total-amount-label">TOTAL AMOUNT PAYABLE</div><div class="total-amount">${rupees(totalAmount)}</div></div>
    </div>
  </section>

  <div class="signature-row"><div class="signature"><div class="signature-name">For AlivePost Recovery &amp; Outcome Centres</div><div class="signature-line"></div><div class="signature-caption">Authorised Signatory</div></div></div>

  <footer class="footer">
    <span>Prepared by AlivePost | ${issueDate}</span>
    <span>alivepost.com</span>
    <div class="footer-center">PATIENT COPY | HOSPITAL RECORD</div>
  </footer>
</main>
</body>
</html>`;
}

// Renders the invoice and opens the browser's print dialog (Save as PDF).
// Primary path is a hidden iframe — no popup window, so it isn't affected by
// popup blockers and never leaves a stray blank tab. Falls back to opening a
// real tab (Blob URL) if the iframe can't be used. Returns false only if both
// paths fail (e.g. the fallback popup is blocked), so callers can hint.
export function downloadPatientInvoice(patient: any, hospital?: InvoiceHospital): boolean {
  const html = buildInvoiceHtml(patient, hospital);

  // ── Primary: print through a hidden same-document iframe ──
  try {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.cssText =
      "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";

    document.body.appendChild(iframe);

    const win = iframe.contentWindow;
    const doc = win?.document;
    if (!win || !doc) throw new Error("iframe document unavailable");

    doc.open();
    doc.write(html);
    doc.close();

    let printed = false;
    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      // Delay removal so we don't tear down the frame while the print dialog
      // is still reading from it.
      setTimeout(() => iframe.remove(), 1000);
    };
    const printOnce = () => {
      if (printed) return;
      printed = true;
      try {
        win.focus();
        win.print();
      } catch {
        /* ignore — cleanup still runs below */
      }
      win.addEventListener?.("afterprint", cleanup);
      // afterprint isn't guaranteed to fire; reclaim the node on a long timer.
      setTimeout(cleanup, 60000);
    };

    // Wait for the logo image to finish loading before printing, so it isn't
    // missing from the saved PDF. Prints immediately once all images are
    // complete; a safety timer prints anyway if an image stalls.
    const printWhenReady = () => {
      const imgs = Array.from(doc.images || []);
      const pending = imgs.filter((img) => !img.complete);
      if (pending.length === 0) {
        printOnce();
        return;
      }
      let remaining = pending.length;
      const oneLoaded = () => {
        if (--remaining <= 0) printOnce();
      };
      pending.forEach((img) => {
        img.addEventListener("load", oneLoaded);
        img.addEventListener("error", oneLoaded);
      });
      // Don't hang forever if the logo stalls — print without it after 4s.
      setTimeout(printOnce, 4000);
    };

    // The frame's document may already be laid out (synchronous write) or still
    // parsing; cover both, then wait on images.
    if (doc.readyState === "complete") {
      setTimeout(printWhenReady, 100);
    } else {
      win.onload = printWhenReady;
      setTimeout(printWhenReady, 800);
    }

    return true;
  } catch {
    // ── Fallback: open a real tab with a Blob URL (real, navigable content —
    // no document.write, no noopener so the tab actually renders). ──
    try {
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (!win) {
        URL.revokeObjectURL(url);
        return false;
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return true;
    } catch {
      return false;
    }
  }
}
