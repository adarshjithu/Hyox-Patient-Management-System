import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { FORM_TEMPLATE_MAP } from "@/constants/forms";
import type { RevisionItem } from "@/components/forms/shared/FormSection";
import type { BatchExportPatientEntry } from "@/services/patient.service";
import type { WorkspaceFormOverview } from "@/services/record.service";
import type { FormSubmissionSummary, FormTemplateMeta } from "@/types";

export interface FormExportInput {
  template: FormTemplateMeta;
  patientId?: string | null;
  patientName?: string;
  statusLabel: string;
  revision: number;
  formData: Record<string, unknown>;
  revisions?: RevisionItem[];
}

export interface PatientExportDetails {
  patientId: string;
  externalRegistrationNumber?: string;
  fullName?: string;
  dateOfBirth?: string | null;
  age?: number | null;
  sex?: string;
  contactNumber?: string;
  email?: string;
  occupation?: string;
  emergencyContactNumber?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface PatientRecordExportInput {
  scope: "basic" | "whole";
  patient: PatientExportDetails;
  forms: WorkspaceFormOverview[];
  submissions?: FormSubmissionSummary[];
}

interface SignatureLike {
  dataUrl?: string;
  signerName?: string;
  signerRole?: string;
  signedAt?: string;
}

interface FlatRow {
  section: string;
  field: string;
  value: string;
}

interface SignatureBlock {
  label: string;
  dataUrl: string;
  signerName: string;
  signerRole: string;
  signedAt: string;
}

const ACRONYMS: Record<string, string> = {
  hbot: "HBOT",
  pema: "PEMA",
  hyox: "HYOX",
  uhid: "UHID",
  id: "ID",
  ata: "ATA",
  bmi: "BMI",
  ecg: "ECG",
  spo2: "SpO2",
  ent: "ENT",
  nps: "NPS",
  bp: "BP",
  "2d": "2D",
};

function formatLabel(rawKey: string): string {
  const spaced = rawKey
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();

  return spaced
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYMS[lower]) return ACRONYMS[lower];
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSignatureLike(value: unknown): value is SignatureLike {
  if (!isPlainObject(value)) return false;
  return (
    "dataUrl" in value &&
    ("signerName" in value || "signerRole" in value || "signedAt" in value)
  );
}

function isQuestionRow(
  value: unknown
): value is { answer?: unknown; details?: unknown } {
  if (!isPlainObject(value)) return false;
  return "answer" in value && "details" in value;
}

function isMonitoringRow(
  value: unknown
): value is { beforeSession?: unknown; afterSession?: unknown; comment?: unknown } {
  if (!isPlainObject(value)) return false;
  return (
    "beforeSession" in value &&
    "afterSession" in value &&
    "comment" in value
  );
}

function formatPrimitive(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value.trim();
  return JSON.stringify(value);
}

function flattenFormData(formData: Record<string, unknown>): {
  rows: FlatRow[];
  signatures: SignatureBlock[];
} {
  const rows: FlatRow[] = [];
  const signatures: SignatureBlock[] = [];

  for (const [key, value] of Object.entries(formData || {})) {
    const label = formatLabel(key);

    if (isSignatureLike(value)) {
      const signerName = formatPrimitive(value.signerName);
      const signerRole = formatPrimitive(value.signerRole);
      const signedAt = formatPrimitive(value.signedAt);
      const dataUrl = typeof value.dataUrl === "string" ? value.dataUrl : "";

      signatures.push({
        label,
        dataUrl,
        signerName,
        signerRole,
        signedAt,
      });

      const summaryParts = [
        signerName ? `Name: ${signerName}` : "",
        signerRole ? `Role: ${signerRole}` : "",
        signedAt ? `Signed At: ${signedAt}` : "",
      ].filter(Boolean);

      rows.push({
        section: "Signatures",
        field: label,
        value: summaryParts.length > 0 ? summaryParts.join(" | ") : "Not signed",
      });
      continue;
    }

    if (isPlainObject(value)) {
      for (const [childKey, childVal] of Object.entries(value)) {
        const childLabel = formatLabel(childKey);

        if (isQuestionRow(childVal)) {
          const ans = formatPrimitive(childVal.answer);
          const details = formatPrimitive(childVal.details);
          rows.push({
            section: label,
            field: childLabel,
            value: details ? `${ans || "-"} (${details})` : ans,
          });
        } else if (isMonitoringRow(childVal)) {
          const before = formatPrimitive(childVal.beforeSession);
          const after = formatPrimitive(childVal.afterSession);
          const comment = formatPrimitive(childVal.comment);
          const parts = [
            before ? `Before: ${before}` : "",
            after ? `After: ${after}` : "",
            comment ? `Comment: ${comment}` : "",
          ].filter(Boolean);
          rows.push({
            section: label,
            field: childLabel,
            value: parts.join(" | "),
          });
        } else if (isPlainObject(childVal)) {
          for (const [grandKey, grandVal] of Object.entries(childVal)) {
            rows.push({
              section: `${label} > ${childLabel}`,
              field: formatLabel(grandKey),
              value: formatPrimitive(grandVal),
            });
          }
        } else {
          rows.push({
            section: label,
            field: childLabel,
            value: formatPrimitive(childVal),
          });
        }
      }
      continue;
    }

    rows.push({
      section: "General Details",
      field: label,
      value: formatPrimitive(value),
    });
  }

  return { rows, signatures };
}

function buildFileBaseName(input: FormExportInput): string {
  const safePatient = (input.patientId || "Unlinked")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const safeCode = input.template.formCode.replace(/[^a-zA-Z0-9_-]+/g, "-");
  return `${safePatient}-${safeCode}-Rev${input.revision}`;
}

function escapeCsvCell(value: string): string {
  const normalized = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (/[",\n]/.test(normalized)) {
    return `"${normalized.replace(/"/g, '""')}"`;
  }
  return normalized;
}

function downloadCsvRows(fileName: string, csvRows: string[][]): void {
  const csvContent =
    "\uFEFF" +
    csvRows.map((line) => line.map(escapeCsvCell).join(",")).join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportFormAsCsv(input: FormExportInput): void {
  const { rows } = flattenFormData(input.formData);
  const exportedAt = new Date().toLocaleString();

  const csvRows: string[][] = [
    ["Document Metadata", "Form Title", input.template.formTitle],
    ["Document Metadata", "Form Code", input.template.formCode],
    ["Document Metadata", "Form Version", input.template.formVersion],
    ["Document Metadata", "Patient ID", input.patientId || "Unlinked"],
    [
      "Document Metadata",
      "Patient Name",
      input.patientName || "Unnamed Patient - Draft",
    ],
    ["Document Metadata", "Status", input.statusLabel],
    ["Document Metadata", "Revision", `Rev ${input.revision}`],
    ["Document Metadata", "Exported At", exportedAt],
    [],
    ["Section", "Field", "Value"],
    ...rows.map((r) => [r.section, r.field, r.value]),
  ];

  if (input.revisions && input.revisions.length > 0) {
    csvRows.push([]);
    csvRows.push(["Revision History", "Revision", "Details"]);
    for (const rev of input.revisions) {
      csvRows.push([
        "Revision History",
        `Rev ${rev.revision}`,
        `Amended by ${rev.amendedByName || "Authorized Staff"} on ${new Date(
          rev.amendedAt
        ).toLocaleString()} - Reason: ${rev.reasonForAmendment}`,
      ]);
    }
  }

  downloadCsvRows(`${buildFileBaseName(input)}.csv`, csvRows);
}

function sanitizePdfText(value: string): string {
  return value
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u00B7/g, "|")
    .replace(/\u00B2/g, "2")
    .replace(/\u00B0/g, " deg ")
    .replace(/\u2192/g, "->")
    .replace(/[^\x20-\x7E\n\r\t]/g, " ")
    .trim();
}

function isSafeImageDataUrl(url: string): boolean {
  return (
    url.startsWith("data:image/png;base64,") ||
    url.startsWith("data:image/jpeg;base64,") ||
    url.startsWith("data:image/svg+xml;base64,")
  );
}

function rasterizeToPngDataUrl(dataUrl: string): Promise<string | null> {
  if (!dataUrl || !isSafeImageDataUrl(dataUrl)) {
    return Promise.resolve(null);
  }
  if (dataUrl.startsWith("data:image/png;base64,")) {
    return Promise.resolve(dataUrl);
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 320;
        canvas.height = img.naturalHeight || 80;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function getLastTableFinalY(doc: jsPDF, fallbackY: number): number {
  const withTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return withTable.lastAutoTable?.finalY ?? fallbackY;
}

function addPageFooters(doc: jsPDF, footerTitle: string, marginX: number): void {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `HYOX PEMA Patient Record System - ${sanitizePdfText(footerTitle)}`,
      marginX,
      pageHeight - 8
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - marginX, pageHeight - 8, {
      align: "right",
    });
  }
}

async function appendSubmissionDetailsToPdf(
  doc: jsPDF,
  formData: Record<string, unknown>,
  startY: number,
  marginX: number,
  contentWidth: number
): Promise<number> {
  const pageHeight = doc.internal.pageSize.getHeight();
  const { rows, signatures } = flattenFormData(formData);
  let currentY = startY;

  const grouped = new Map<string, FlatRow[]>();
  for (const row of rows) {
    if (row.section === "Signatures") continue;
    const list = grouped.get(row.section) ?? [];
    list.push(row);
    grouped.set(row.section, list);
  }

  for (const [sectionName, sectionRows] of grouped.entries()) {
    autoTable(doc, {
      startY: currentY,
      margin: { left: marginX, right: marginX, top: 14, bottom: 16 },
      head: [[sanitizePdfText(sectionName.toUpperCase()), ""]],
      body: sectionRows.map((r) => [
        sanitizePdfText(r.field),
        sanitizePdfText(r.value || "-") || "-",
      ]),
      theme: "grid",
      headStyles: {
        fillColor: [15, 45, 70],
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: "bold",
        cellPadding: { top: 2.5, bottom: 2.5, left: 3.5, right: 3.5 },
      },
      styles: {
        font: "helvetica",
        fontSize: 8.5,
        textColor: [15, 41, 66],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
        cellPadding: { top: 2.2, bottom: 2.2, left: 3.5, right: 3.5 },
        overflow: "linebreak",
      },
      columnStyles: {
        0: {
          cellWidth: 64,
          fillColor: [248, 250, 252],
          fontStyle: "bold",
          textColor: [51, 65, 85],
        },
        1: {
          cellWidth: contentWidth - 64,
        },
      },
      didParseCell: (data) => {
        if (data.section === "head" && data.column.index === 0) {
          data.cell.colSpan = 2;
        }
      },
    });

    currentY = getLastTableFinalY(doc, currentY) + 5;
  }

  if (signatures.length > 0) {
    const resolvedSignatures = await Promise.all(
      signatures.map(async (sig) => ({
        ...sig,
        pngDataUrl: await rasterizeToPngDataUrl(sig.dataUrl),
      }))
    );

    if (currentY + 18 > pageHeight - 18) {
      doc.addPage();
      currentY = 16;
    }

    doc.setFillColor(15, 45, 70);
    doc.rect(marginX, currentY, contentWidth, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text("SIGNATURES & AUTHORISATIONS", marginX + 3.5, currentY + 4.8);
    currentY += 9;

    const cardWidth = (contentWidth - 4) / 2;
    const cardHeight = 36;

    for (let i = 0; i < resolvedSignatures.length; i += 2) {
      if (currentY + cardHeight > pageHeight - 16) {
        doc.addPage();
        currentY = 16;
      }

      const pair = resolvedSignatures.slice(i, i + 2);
      pair.forEach((sig, pairIdx) => {
        const cardX = marginX + pairIdx * (cardWidth + 4);
        doc.setDrawColor(203, 213, 225);
        doc.setFillColor(248, 250, 252);
        doc.roundedRect(cardX, currentY, cardWidth, cardHeight, 1.5, 1.5, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(15, 41, 66);
        doc.text(sanitizePdfText(sig.label), cardX + 3, currentY + 4.8);

        doc.setFillColor(255, 255, 255);
        doc.setDrawColor(226, 232, 240);
        doc.rect(cardX + 3, currentY + 7, cardWidth - 6, 14, "FD");

        if (sig.pngDataUrl) {
          try {
            doc.addImage(
              sig.pngDataUrl,
              "PNG",
              cardX + 5,
              currentY + 8,
              cardWidth - 10,
              12,
              undefined,
              "FAST"
            );
          } catch {
            doc.setFont("helvetica", "normal");
            doc.setFontSize(7.5);
            doc.setTextColor(148, 163, 184);
            doc.text("Signature recorded", cardX + 6, currentY + 15);
          }
        } else {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(7.5);
          doc.setTextColor(148, 163, 184);
          doc.text("No drawn signature", cardX + 6, currentY + 15);
        }

        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(51, 65, 85);
        doc.text(
          `Name: ${sanitizePdfText(sig.signerName || "-")}`,
          cardX + 3,
          currentY + 25.5
        );
        doc.text(
          `Role: ${sanitizePdfText(sig.signerRole || "-")}`,
          cardX + 3,
          currentY + 29.5
        );
        doc.text(
          `Date: ${sanitizePdfText(sig.signedAt || "-")}`,
          cardX + 3,
          currentY + 33.5
        );
      });

      currentY += cardHeight + 4;
    }
  }

  return currentY;
}

export async function exportFormAsPdf(input: FormExportInput): Promise<void> {
  const fileTitle = buildFileBaseName(input);
  const exportedAt = new Date().toLocaleString();

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  // Top Header Card
  doc.setFillColor(15, 45, 70);
  doc.rect(marginX, 12, contentWidth, 2, "F");

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.rect(marginX, 14, contentWidth, 34, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(14, 111, 133);
  doc.text(
    "HYPERBARIC OXYGEN AT PEMA | CLINICALLY ENABLED BY HYOX",
    marginX + 4,
    19.5
  );

  doc.setFontSize(13);
  doc.setTextColor(15, 41, 66);
  const titleLines = doc.splitTextToSize(
    sanitizePdfText(input.template.formTitle),
    contentWidth - 52
  );
  doc.text(titleLines, marginX + 4, 25.5);

  // Code & Version badge on right
  doc.setFillColor(225, 239, 251);
  doc.roundedRect(pageWidth - marginX - 46, 17, 42, 7, 1.5, 1.5, "F");
  doc.setFontSize(7.5);
  doc.setTextColor(15, 41, 66);
  doc.text(
    sanitizePdfText(input.template.formCode),
    pageWidth - marginX - 25,
    21.8,
    { align: "center" }
  );

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Version ${sanitizePdfText(input.template.formVersion)}`,
    pageWidth - marginX - 4,
    28.5,
    { align: "right" }
  );

  // Metadata strip inside header
  doc.setDrawColor(226, 232, 240);
  doc.line(marginX + 4, 34.5, pageWidth - marginX - 4, 34.5);

  const metaCols = [
    { label: "PATIENT ID", value: input.patientId || "Unlinked" },
    {
      label: "PATIENT NAME",
      value: input.patientName || "Unnamed Patient - Draft",
    },
    { label: "FORM STATUS", value: input.statusLabel },
    { label: "EXPORTED ON", value: exportedAt },
  ];

  const colW = (contentWidth - 8) / 4;
  metaCols.forEach((m, idx) => {
    const x = marginX + 4 + idx * colW;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(m.label, x, 39.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(15, 41, 66);
    const valLines = doc.splitTextToSize(sanitizePdfText(m.value), colW - 3);
    doc.text(valLines[0] || "-", x, 44);
  });

  const currentY = await appendSubmissionDetailsToPdf(
    doc,
    input.formData,
    53,
    marginX,
    contentWidth
  );

  // Revision History table
  if (input.revisions && input.revisions.length > 0) {
    autoTable(doc, {
      startY: currentY + 2,
      margin: { left: marginX, right: marginX, top: 14, bottom: 16 },
      head: [["VERSION & AMENDMENT HISTORY", ""]],
      body: input.revisions.map((rev) => [
        `Revision ${rev.revision}`,
        sanitizePdfText(
          `Amended by ${rev.amendedByName || "Authorized Staff"} (${new Date(
            rev.amendedAt
          ).toLocaleString()}) - Reason: ${rev.reasonForAmendment}`
        ),
      ]),
      theme: "grid",
      headStyles: {
        fillColor: [15, 45, 70],
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: "bold",
      },
      styles: {
        font: "helvetica",
        fontSize: 8.5,
        textColor: [15, 41, 66],
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
      },
      columnStyles: {
        0: {
          cellWidth: 40,
          fillColor: [248, 250, 252],
          fontStyle: "bold",
        },
        1: {
          cellWidth: contentWidth - 40,
        },
      },
      didParseCell: (data) => {
        if (data.section === "head" && data.column.index === 0) {
          data.cell.colSpan = 2;
        }
      },
    });
  }

  addPageFooters(doc, fileTitle, marginX);
  doc.save(`${fileTitle}.pdf`);
}

function buildBasicPatientRows(patient: PatientExportDetails): Array<[string, string]> {
  const formatDateValue = (raw?: string | null) => {
    if (!raw) return "-";
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? raw : d.toLocaleDateString();
  };

  return [
    ["Patient ID", patient.patientId],
    ["Full Name", patient.fullName || "Unnamed Patient - Draft"],
    ["PEMA Registration Number", patient.externalRegistrationNumber || "-"],
    ["Date of Birth", formatDateValue(patient.dateOfBirth)],
    ["Age", patient.age !== null && patient.age !== undefined ? `${patient.age} years` : "-"],
    ["Sex", patient.sex || "-"],
    ["Contact Number", patient.contactNumber || "-"],
    ["Email", patient.email || "-"],
    ["Occupation", patient.occupation || "-"],
    ["Emergency Contact Number", patient.emergencyContactNumber || "-"],
    ["Record Status", patient.status],
    ["Created On", formatDateValue(patient.createdAt)],
    ["Last Updated", formatDateValue(patient.updatedAt)],
  ];
}

function sortSubmissionsByTemplateOrder(
  submissions: FormSubmissionSummary[]
): FormSubmissionSummary[] {
  return [...submissions].sort((a, b) => {
    const orderA = FORM_TEMPLATE_MAP[a.formType]?.order ?? 99;
    const orderB = FORM_TEMPLATE_MAP[b.formType]?.order ?? 99;
    if (orderA !== orderB) return orderA - orderB;
    const sessA = a.sessionNumber ?? 0;
    const sessB = b.sessionNumber ?? 0;
    if (sessA !== sessB) return sessA - sessB;
    return a.createdAt.localeCompare(b.createdAt);
  });
}

function buildRecordFileBaseName(
  patientId: string,
  scope: "basic" | "whole"
): string {
  const safePatient = patientId
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${safePatient}-${scope === "whole" ? "Whole-Record" : "Basic-Details"}`;
}

export function exportPatientRecordAsCsv(input: PatientRecordExportInput): void {
  const exportedAt = new Date().toLocaleString();
  const basicRows = buildBasicPatientRows(input.patient);

  const csvRows: string[][] = [
    ["Record Export", "Scope", input.scope === "whole" ? "Whole Record" : "Basic Details"],
    ["Record Export", "Exported At", exportedAt],
    [],
    ["Patient Details", "Field", "Value"],
    ...basicRows.map(([field, value]) => ["Patient Details", field, value]),
    [],
    ["Forms Overview", "Form", "Status / Summary"],
    ...input.forms.map((f) => [
      `Form ${String(f.order).padStart(2, "0")}`,
      `${f.formTitle} (${f.formCode})`,
      f.lastUpdatedAt
        ? `${f.statusLabel} (Updated: ${new Date(f.lastUpdatedAt).toLocaleDateString()})`
        : f.statusLabel,
    ]),
  ];

  if (input.scope === "whole") {
    const orderedSubs = sortSubmissionsByTemplateOrder(input.submissions ?? []);
    if (orderedSubs.length === 0) {
      csvRows.push([]);
      csvRows.push(["Clinical Forms", "Notice", "No saved form submissions yet."]);
    } else {
      for (const sub of orderedSubs) {
        const orderNum = String(FORM_TEMPLATE_MAP[sub.formType]?.order ?? 0).padStart(2, "0");
        const sessionLabel = sub.sessionNumber
          ? `Session ${String(sub.sessionNumber).padStart(2, "0")}`
          : "Submission";
        const headerTag = `${orderNum}. ${sub.formTitle} (${sessionLabel})`;
        const { rows } = flattenFormData(
          (sub.formData as Record<string, unknown>) || {}
        );

        csvRows.push([]);
        csvRows.push([headerTag, "Form Code", sub.formCode]);
        csvRows.push([headerTag, "Status", `${sub.status} (Rev ${sub.revision})`]);
        csvRows.push([
          headerTag,
          "Last Updated",
          new Date(sub.updatedAt).toLocaleString(),
        ]);
        for (const r of rows) {
          csvRows.push([`${headerTag} - ${r.section}`, r.field, r.value]);
        }
      }
    }
  }

  downloadCsvRows(
    `${buildRecordFileBaseName(input.patient.patientId, input.scope)}.csv`,
    csvRows
  );
}

export async function exportPatientRecordAsPdf(
  input: PatientRecordExportInput
): Promise<void> {
  const fileTitle = buildRecordFileBaseName(input.patient.patientId, input.scope);
  const exportedAt = new Date().toLocaleString();

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  // Header Card
  doc.setFillColor(15, 45, 70);
  doc.rect(marginX, 12, contentWidth, 2, "F");

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.rect(marginX, 14, contentWidth, 32, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(14, 111, 133);
  doc.text(
    "HYPERBARIC OXYGEN AT PEMA | CLINICAL RECORD EXPORT",
    marginX + 4,
    19.5
  );

  doc.setFontSize(14);
  doc.setTextColor(15, 41, 66);
  doc.text(
    sanitizePdfText(input.patient.fullName || "Unnamed Patient - Draft"),
    marginX + 4,
    26.5
  );

  doc.setFillColor(225, 239, 251);
  doc.roundedRect(pageWidth - marginX - 46, 17, 42, 7, 1.5, 1.5, "F");
  doc.setFontSize(7.5);
  doc.setTextColor(15, 41, 66);
  doc.text(
    sanitizePdfText(input.patient.patientId),
    pageWidth - marginX - 25,
    21.8,
    { align: "center" }
  );

  doc.setDrawColor(226, 232, 240);
  doc.line(marginX + 4, 32.5, pageWidth - marginX - 4, 32.5);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Export Scope: ${input.scope === "whole" ? "Whole Record (Patient + All Saved Forms)" : "Basic Details"}`,
    marginX + 4,
    38.5
  );
  doc.text(
    `Exported On: ${sanitizePdfText(exportedAt)}`,
    marginX + 4,
    43
  );

  let currentY = 51;

  // Patient Basic Details Table
  autoTable(doc, {
    startY: currentY,
    margin: { left: marginX, right: marginX, top: 14, bottom: 16 },
    head: [["PATIENT BASIC DETAILS", ""]],
    body: buildBasicPatientRows(input.patient).map(([field, val]) => [
      sanitizePdfText(field),
      sanitizePdfText(val) || "-",
    ]),
    theme: "grid",
    headStyles: {
      fillColor: [15, 45, 70],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: "bold",
      cellPadding: { top: 2.5, bottom: 2.5, left: 3.5, right: 3.5 },
    },
    styles: {
      font: "helvetica",
      fontSize: 8.5,
      textColor: [15, 41, 66],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      cellPadding: { top: 2.2, bottom: 2.2, left: 3.5, right: 3.5 },
    },
    columnStyles: {
      0: {
        cellWidth: 64,
        fillColor: [248, 250, 252],
        fontStyle: "bold",
        textColor: [51, 65, 85],
      },
      1: {
        cellWidth: contentWidth - 64,
      },
    },
    didParseCell: (data) => {
      if (data.section === "head" && data.column.index === 0) {
        data.cell.colSpan = 2;
      }
    },
  });

  currentY = getLastTableFinalY(doc, currentY) + 6;

  // 7 Forms Overview Table
  autoTable(doc, {
    startY: currentY,
    margin: { left: marginX, right: marginX, top: 14, bottom: 16 },
    head: [["#", "CLINICAL HBOT FORM", "CODE", "STATUS", "UPDATED"]],
    body: input.forms.map((f) => [
      String(f.order).padStart(2, "0"),
      sanitizePdfText(f.formTitle),
      sanitizePdfText(f.formCode),
      sanitizePdfText(f.statusLabel),
      f.lastUpdatedAt
        ? sanitizePdfText(new Date(f.lastUpdatedAt).toLocaleDateString())
        : "-",
    ]),
    theme: "grid",
    headStyles: {
      fillColor: [15, 45, 70],
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: "bold",
    },
    styles: {
      font: "helvetica",
      fontSize: 8,
      textColor: [15, 41, 66],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      cellPadding: { top: 2.2, bottom: 2.2, left: 2.5, right: 2.5 },
    },
    columnStyles: {
      0: { cellWidth: 10, halign: "center" },
      1: { cellWidth: 74 },
      2: { cellWidth: 36 },
      3: { cellWidth: 40 },
      4: { cellWidth: contentWidth - 160 },
    },
  });

  currentY = getLastTableFinalY(doc, currentY) + 8;

  // Whole Record: append every saved form submission in full
  if (input.scope === "whole") {
    const orderedSubs = sortSubmissionsByTemplateOrder(input.submissions ?? []);
    for (const sub of orderedSubs) {
      doc.addPage();
      const orderNum = String(FORM_TEMPLATE_MAP[sub.formType]?.order ?? 0).padStart(2, "0");
      const sessionBadge = sub.sessionNumber
        ? `Session ${String(sub.sessionNumber).padStart(2, "0")}`
        : `Rev ${sub.revision}`;

      doc.setFillColor(14, 111, 133);
      doc.rect(marginX, 14, contentWidth, 12, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(10.5);
      doc.setTextColor(255, 255, 255);
      doc.text(
        sanitizePdfText(`${orderNum}. ${sub.formTitle}`),
        marginX + 3.5,
        19.5
      );
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(
        sanitizePdfText(
          `${sub.formCode} | ${sessionBadge} | Status: ${sub.status.toUpperCase()} | Updated: ${new Date(
            sub.updatedAt
          ).toLocaleDateString()}`
        ),
        marginX + 3.5,
        24
      );

      let subY = 30;
      if (subY > pageHeight - 20) {
        doc.addPage();
        subY = 16;
      }

      await appendSubmissionDetailsToPdf(
        doc,
        (sub.formData as Record<string, unknown>) || {},
        subY,
        marginX,
        contentWidth
      );
    }
  }

  addPageFooters(doc, fileTitle, marginX);
  doc.save(`${fileTitle}.pdf`);
}

export interface PatientsBatchExportInput {
  scope: "basic" | "whole";
  dateRangeLabel: string;
  fileTag: string;
  entries: BatchExportPatientEntry[];
}

export function exportPatientsBatchAsCsv(input: PatientsBatchExportInput): void {
  const exportedAt = new Date().toLocaleString();
  const formatDateValue = (raw?: string | null) => {
    if (!raw) return "-";
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? raw : d.toLocaleDateString();
  };

  const csvRows: string[][] = [
    ["Patients Export", "Scope", input.scope === "whole" ? "Whole Record" : "Basic Details"],
    ["Patients Export", "Date Range", input.dateRangeLabel],
    ["Patients Export", "Total Patients", String(input.entries.length)],
    ["Patients Export", "Exported At", exportedAt],
    [],
    [
      "Patient ID",
      "Full Name",
      "PEMA Reg No",
      "Date of Birth",
      "Age",
      "Sex",
      "Contact Number",
      "Email",
      "Occupation",
      "Emergency Contact",
      "Status",
      "Completed Forms (of 7)",
      "Total Saved Forms",
      "Created By",
      "Created Date",
      "Last Updated",
    ],
    ...input.entries.map(({ patient }) => [
      patient.patientId,
      patient.fullName || "Unnamed Patient - Draft",
      patient.externalRegistrationNumber || "-",
      formatDateValue(patient.dateOfBirth),
      patient.age !== null ? String(patient.age) : "-",
      patient.sex || "-",
      patient.contactNumber || "-",
      patient.email || "-",
      patient.occupation || "-",
      patient.emergencyContactNumber || "-",
      patient.status,
      String(patient.completedFormTypesCount),
      String(patient.totalSavedForms),
      patient.createdByName || "-",
      formatDateValue(patient.createdAt),
      formatDateValue(patient.updatedAt),
    ]),
  ];

  if (input.scope === "whole") {
    csvRows.push([]);
    csvRows.push([
      "Patient ID",
      "Patient Name",
      "Form",
      "Form Code",
      "Status",
      "Section",
      "Field",
      "Value",
    ]);

    for (const entry of input.entries) {
      const orderedSubs = sortSubmissionsByTemplateOrder(entry.submissions);
      for (const sub of orderedSubs) {
        const orderNum = String(FORM_TEMPLATE_MAP[sub.formType]?.order ?? 0).padStart(
          2,
          "0"
        );
        const sessionLabel = sub.sessionNumber
          ? `Session ${String(sub.sessionNumber).padStart(2, "0")}`
          : "Submission";
        const formLabel = `${orderNum}. ${sub.formTitle} (${sessionLabel})`;
        const { rows } = flattenFormData(
          (sub.formData as Record<string, unknown>) || {}
        );
        for (const r of rows) {
          csvRows.push([
            entry.patient.patientId,
            entry.patient.fullName || "Unnamed Patient - Draft",
            formLabel,
            sub.formCode,
            `${sub.status} (Rev ${sub.revision})`,
            r.section,
            r.field,
            r.value,
          ]);
        }
      }
    }
  }

  const fileName = `Patients-${input.scope === "whole" ? "Whole-Record" : "Basic-Details"}-${input.fileTag}.csv`;
  downloadCsvRows(fileName, csvRows);
}

export async function exportPatientsBatchAsPdf(
  input: PatientsBatchExportInput
): Promise<void> {
  const fileTitle = `Patients-${input.scope === "whole" ? "Whole-Record" : "Basic-Details"}-${input.fileTag}`;
  const exportedAt = new Date().toLocaleString();
  const formatDateValue = (raw?: string | null) => {
    if (!raw) return "-";
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? raw : d.toLocaleDateString();
  };

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;

  // Cover / Summary Header
  doc.setFillColor(15, 45, 70);
  doc.rect(marginX, 12, contentWidth, 2, "F");

  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.rect(marginX, 14, contentWidth, 30, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(14, 111, 133);
  doc.text(
    "HYPERBARIC OXYGEN AT PEMA | PATIENTS REPORT EXPORT",
    marginX + 4,
    19.5
  );

  doc.setFontSize(13.5);
  doc.setTextColor(15, 41, 66);
  doc.text(
    input.scope === "whole"
      ? "Patients Export - Whole Records"
      : "Patients Export - Basic Details",
    marginX + 4,
    26
  );

  doc.setDrawColor(226, 232, 240);
  doc.line(marginX + 4, 30, pageWidth - marginX - 4, 30);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Date Range: ${sanitizePdfText(input.dateRangeLabel)}`,
    marginX + 4,
    35.5
  );
  doc.text(
    `Total Patients: ${input.entries.length} | Exported On: ${sanitizePdfText(exportedAt)}`,
    marginX + 4,
    40
  );

  // Patients Summary Table
  autoTable(doc, {
    startY: 49,
    margin: { left: marginX, right: marginX, top: 14, bottom: 16 },
    head: [
      [
        "PATIENT ID",
        "PATIENT",
        "AGE / SEX",
        "CONTACT",
        "FORMS",
        "STATUS",
        "CREATED BY",
        "CREATED",
      ],
    ],
    body: input.entries.map(({ patient }) => {
      const demo = [
        patient.age !== null ? `${patient.age}y` : null,
        patient.sex || null,
      ]
        .filter(Boolean)
        .join(" / ");
      const contact = [patient.contactNumber, patient.email]
        .filter(Boolean)
        .join("\n");
      return [
        sanitizePdfText(patient.patientId),
        sanitizePdfText(patient.fullName || "Unnamed Patient - Draft"),
        sanitizePdfText(demo || "-"),
        sanitizePdfText(contact || "-"),
        `${patient.completedFormTypesCount}/7 (${patient.totalSavedForms})`,
        sanitizePdfText(patient.status),
        sanitizePdfText(patient.createdByName || "-"),
        sanitizePdfText(formatDateValue(patient.createdAt)),
      ];
    }),
    theme: "grid",
    headStyles: {
      fillColor: [15, 45, 70],
      textColor: [255, 255, 255],
      fontSize: 7.2,
      fontStyle: "bold",
      cellPadding: { top: 2.2, bottom: 2.2, left: 2, right: 2 },
    },
    styles: {
      font: "helvetica",
      fontSize: 7.2,
      textColor: [15, 41, 66],
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
      cellPadding: { top: 2, bottom: 2, left: 2, right: 2 },
      overflow: "linebreak",
    },
    columnStyles: {
      0: { cellWidth: 23, fontStyle: "bold" },
      1: { cellWidth: 28, fontStyle: "bold" },
      2: { cellWidth: 16 },
      3: { cellWidth: 38 },
      4: { cellWidth: 17 },
      5: { cellWidth: 18 },
      6: { cellWidth: 22 },
      7: { cellWidth: contentWidth - 162 },
    },
  });

  // Whole Record: append each patient's full profile + all 7 forms
  if (input.scope === "whole") {
    for (const entry of input.entries) {
      doc.addPage();

      doc.setFillColor(15, 45, 70);
      doc.rect(marginX, 14, contentWidth, 12, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(255, 255, 255);
      doc.text(
        sanitizePdfText(
          `${entry.patient.patientId} - ${entry.patient.fullName || "Unnamed Patient - Draft"}`
        ),
        marginX + 3.5,
        19.5
      );
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(
        sanitizePdfText(
          `Status: ${entry.patient.status.toUpperCase()} | Created By: ${
            entry.patient.createdByName || "-"
          } | Created: ${formatDateValue(entry.patient.createdAt)}`
        ),
        marginX + 3.5,
        24
      );

      autoTable(doc, {
        startY: 29,
        margin: { left: marginX, right: marginX, top: 14, bottom: 16 },
        head: [["PATIENT BASIC DETAILS", ""]],
        body: buildBasicPatientRows(entry.patient).map(([f, v]) => [
          sanitizePdfText(f),
          sanitizePdfText(v) || "-",
        ]),
        theme: "grid",
        headStyles: {
          fillColor: [14, 111, 133],
          textColor: [255, 255, 255],
          fontSize: 8,
          fontStyle: "bold",
        },
        styles: {
          font: "helvetica",
          fontSize: 8,
          textColor: [15, 41, 66],
          lineColor: [226, 232, 240],
          lineWidth: 0.2,
          cellPadding: { top: 2, bottom: 2, left: 3, right: 3 },
        },
        columnStyles: {
          0: {
            cellWidth: 60,
            fillColor: [248, 250, 252],
            fontStyle: "bold",
          },
          1: { cellWidth: contentWidth - 60 },
        },
        didParseCell: (data) => {
          if (data.section === "head" && data.column.index === 0) {
            data.cell.colSpan = 2;
          }
        },
      });

      const orderedSubs = sortSubmissionsByTemplateOrder(entry.submissions);
      for (const sub of orderedSubs) {
        let subY = getLastTableFinalY(doc, 40) + 6;
        if (subY + 28 > pageHeight - 16) {
          doc.addPage();
          subY = 16;
        }

        const orderNum = String(FORM_TEMPLATE_MAP[sub.formType]?.order ?? 0).padStart(
          2,
          "0"
        );
        const sessionBadge = sub.sessionNumber
          ? `Session ${String(sub.sessionNumber).padStart(2, "0")}`
          : `Rev ${sub.revision}`;

        doc.setFillColor(14, 111, 133);
        doc.rect(marginX, subY, contentWidth, 11, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(255, 255, 255);
        doc.text(
          sanitizePdfText(`${orderNum}. ${sub.formTitle}`),
          marginX + 3.5,
          subY + 5
        );
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.text(
          sanitizePdfText(
            `${sub.formCode} | ${sessionBadge} | Status: ${sub.status.toUpperCase()} | Updated: ${formatDateValue(
              sub.updatedAt
            )}`
          ),
          marginX + 3.5,
          subY + 9
        );

        await appendSubmissionDetailsToPdf(
          doc,
          (sub.formData as Record<string, unknown>) || {},
          subY + 13,
          marginX,
          contentWidth
        );
      }
    }
  }

  addPageFooters(doc, fileTitle, marginX);
  doc.save(`${fileTitle}.pdf`);
}

