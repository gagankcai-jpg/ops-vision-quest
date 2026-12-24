import type jsPDFType from "jspdf";
import autoTable from "jspdf-autotable";
import type { MarketData } from "@/data/marketData";
import { COPYRIGHT_YEAR, DATA_SOURCES, LAST_UPDATED, REPORT_PERIOD } from "@/data/lastUpdated";
import { COVER_MARKETS, marketSummaryRows, reportInsights, reportMarkets, topCompanies } from "@/utils/reportContent";

type RGB = [number, number, number];

const COLORS = {
  background: [13, 13, 14] as RGB,
  cardBg: [26, 26, 28] as RGB,
  headBg: [30, 30, 34] as RGB,
  primary: [14, 165, 233] as RGB,
  green: [34, 197, 94] as RGB,
  text: [255, 255, 255] as RGB,
  muted: [161, 161, 170] as RGB,
  border: [39, 39, 42] as RGB,
};

const MARGIN = 20;
/** Landscape A4 is 297mm wide. */
const CONTENT_W = 297 - MARGIN * 2;
const COL_GAP = 7;
const COL_W = (CONTENT_W - COL_GAP) / 2;

const hexToRgb = (hex: string): RGB => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;

/** The built-in PDF fonts only cover Latin-1 plus a few typographic marks. */
const pdfText = (s: string) => s.replace(/→/g, "to").replace(/₹/g, "INR ").replace(/[≥]/g, ">=").replace(/[≤]/g, "<=");

const lastTableY = (doc: jsPDFType) => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

const addDarkPage = (doc: jsPDFType) => {
  doc.addPage();
  addPageBackground(doc);
};

const addPageBackground = (doc: jsPDFType) => {
  doc.setFillColor(...COLORS.background);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), "F");
};

/** Page title, shrunk to fit one line — some market names are long. */
const addHeader = (doc: jsPDFType, title: string, color: RGB = COLORS.text) => {
  doc.setTextColor(...color);
  doc.setFont("helvetica", "bold");
  let size = 28;
  doc.setFontSize(size);
  while (doc.getTextWidth(title) > CONTENT_W && size > 14) doc.setFontSize(--size);
  doc.text(title, MARGIN, 30);
};

const addSectionTitle = (doc: jsPDFType, text: string, x: number, y: number, color: RGB = COLORS.text) => {
  doc.setTextColor(...color);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(text, x, y);
  return y + 5;
};

const addMetricBoxes = (doc: jsPDFType, metrics: { label: string; value: string }[], y: number, color: RGB) => {
  const gap = 5;
  const boxWidth = (CONTENT_W - gap * (metrics.length - 1)) / metrics.length;
  metrics.forEach((metric, idx) => {
    const x = MARGIN + idx * (boxWidth + gap);
    doc.setFillColor(...COLORS.cardBg);
    doc.setDrawColor(...COLORS.border);
    doc.roundedRect(x, y, boxWidth, 25, 2, 2, "FD");
    doc.setTextColor(...color);
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text(metric.value, x + boxWidth / 2, y + 12, { align: "center" });
    doc.setTextColor(...COLORS.muted);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text(metric.label, x + boxWidth / 2, y + 20, { align: "center" });
  });
  return y + 25;
};

const tableStyles = (color: RGB, fontSize: number, cellPadding: number) => ({
  theme: "grid" as const,
  styles: { fillColor: COLORS.cardBg, textColor: COLORS.text, fontSize, cellPadding, lineColor: COLORS.border },
  headStyles: { fillColor: COLORS.headBg, textColor: color, fontStyle: "bold" as const },
});

const addCompanyTable = (doc: jsPDFType, title: string, rows: ReturnType<typeof topCompanies>, x: number, color: RGB) => {
  const y = addSectionTitle(doc, title, x, 44);
  autoTable(doc, {
    startY: y,
    head: [["#", "Company", "Mkt cap / val", "Revenue", "Highlight"]],
    body: rows.map((r) => [r.rank, r.name, r.cap, r.revenue, r.highlight].map(pdfText)),
    ...tableStyles(color, 8, 2.4),
    columnStyles: { 0: { cellWidth: 8 }, 1: { cellWidth: 34, fontStyle: "bold" }, 2: { cellWidth: 26 }, 3: { cellWidth: 27 } },
    margin: { left: x, right: 297 - x - COL_W },
    tableWidth: COL_W,
  });
};

const addTopicColumn = (doc: jsPDFType, title: string, items: { title: string; description: string }[], x: number, color: RGB) => {
  let y = addSectionTitle(doc, title, x, 44, color) + 3;
  items.forEach((item) => {
    doc.setTextColor(...COLORS.text);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(pdfText(item.title), x, y);
    doc.setTextColor(...COLORS.muted);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    const lines = doc.splitTextToSize(pdfText(item.description), COL_W) as string[];
    doc.text(lines, x, y + 4.5);
    y += 4.5 + lines.length * 3.7 + 4.5;
  });
};

const createCategoryPages = (doc: jsPDFType, data: MarketData, color: RGB) => {
  // Page 1: sizing and opportunities
  addDarkPage(doc);
  addHeader(doc, data.title, color);
  doc.setTextColor(...COLORS.muted);
  doc.setFontSize(12);
  doc.setFont("helvetica", "normal");
  doc.text(pdfText(data.subtitle), MARGIN, 40);

  let y = addMetricBoxes(doc, [
    { label: "TAM 2025", value: data.tam2025 },
    { label: "TAM 2030", value: data.tam2030 },
    { label: "CAGR", value: data.cagr },
  ], 50, color);

  y = addSectionTitle(doc, "Market Growth Trajectory", MARGIN, y + 14);
  autoTable(doc, {
    startY: y,
    head: [data.chartData.map((d) => d.year)],
    body: [data.chartData.map((d) => `$${d.value}B`)],
    ...tableStyles(color, 10, 4),
    margin: { left: MARGIN, right: MARGIN },
  });

  y = addSectionTitle(doc, "Growth Opportunities", MARGIN, lastTableY(doc) + 14) + 3;
  data.opportunities.forEach((opp) => {
    doc.setTextColor(...COLORS.muted);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`•  ${pdfText(opp)}`, MARGIN + 2, y);
    y += 7;
  });

  // Page 2: companies
  addDarkPage(doc);
  addHeader(doc, `${data.title} — Companies`, color);
  addCompanyTable(doc, "Top 10 Established Vendors", topCompanies(data, "vendors"), MARGIN, color);
  addCompanyTable(doc, "Top 10 Startups", topCompanies(data, "startups"), MARGIN + COL_W + COL_GAP, color);

  // Page 3: use cases and trends
  addDarkPage(doc);
  addHeader(doc, `${data.title} — Insights`, color);
  addTopicColumn(doc, "Key Use Cases", data.useCases, MARGIN, color);
  addTopicColumn(doc, "Latest Trends", data.trends, MARGIN + COL_W + COL_GAP, color);
};

export const generatePDF = async () => {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

  // Title page
  addPageBackground(doc);
  doc.setTextColor(...COLORS.text);
  doc.setFontSize(40);
  doc.setFont("helvetica", "bold");
  doc.text("Autonomous IT", MARGIN, 60);
  doc.text("Market Intelligence", MARGIN, 78);

  doc.setTextColor(...COLORS.primary);
  doc.setFontSize(16);
  doc.text(COVER_MARKETS.join("  •  "), MARGIN, 100);

  doc.setTextColor(...COLORS.muted);
  doc.setFontSize(14);
  doc.setFont("helvetica", "normal");
  doc.text(`${REPORT_PERIOD} Strategic Analysis`, MARGIN, 115);
  doc.setFontSize(10);
  doc.text(`Data as of ${LAST_UPDATED}  •  aienterpriseit.com/market-intelligence`, MARGIN, 130);

  // Executive Summary page
  addDarkPage(doc);
  addHeader(doc, "Executive Summary");
  autoTable(doc, {
    startY: 42,
    head: [["Category", "TAM 2025", "TAM 2030", "CAGR"]],
    body: marketSummaryRows(),
    ...tableStyles(COLORS.primary, 10, 5),
    margin: { left: MARGIN, right: MARGIN },
    didParseCell: (hook) => {
      if (hook.section === "body" && hook.row.index === hook.table.body.length - 1) hook.cell.styles.fontStyle = "bold";
    },
  });

  let y = addSectionTitle(doc, "Key Strategic Insights", MARGIN, lastTableY(doc) + 14) + 4;
  reportInsights().forEach((insight) => {
    doc.setTextColor(...COLORS.muted);
    doc.setFontSize(11);
    doc.setFont("helvetica", "normal");
    doc.text(`•  ${insight}`, MARGIN + 2, y);
    y += 8;
  });

  // One section per market
  reportMarkets.forEach(({ data, accent }) => createCategoryPages(doc, data, hexToRgb(accent)));

  // Sources page
  addDarkPage(doc);
  addHeader(doc, "Data Sources & Methodology");
  y = 50;
  DATA_SOURCES.forEach((source) => {
    doc.setTextColor(...COLORS.muted);
    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");
    doc.text(`•  ${pdfText(source)}`, MARGIN + 2, y);
    y += 10;
  });
  doc.setFontSize(10);
  doc.text(`© ${COPYRIGHT_YEAR} AI Enterprise IT`, MARGIN, 170);

  // Page numbers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setTextColor(...COLORS.muted);
    doc.setFontSize(8);
    doc.text(`${i} / ${pageCount}`, doc.internal.pageSize.getWidth() - 20, doc.internal.pageSize.getHeight() - 8, { align: "right" });
  }

  doc.save("Market_Intelligence_Report_2025-2030.pdf");
};
