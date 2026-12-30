import type PptxGenJS from "pptxgenjs";
import type { MarketData } from "@/data/marketData";
import { COPYRIGHT_YEAR, DATA_SOURCES, LAST_UPDATED, REPORT_PERIOD } from "@/data/lastUpdated";
import { COVER_MARKETS, marketSummaryRows, reportInsights, reportMarkets, topCompanies } from "@/utils/reportContent";

const COLORS = {
  background: "0D0D0E",
  cardBg: "1A1A1C",
  headBg: "1E1E22",
  primary: "0EA5E9",
  green: "22C55E",
  text: "FFFFFF",
  muted: "A1A1AA",
  border: "27272A",
};

const FONT = "Arial";
const MASTER = "EXECUTIVE_MASTER";
type Cell = PptxGenJS.TableCell;

export const generatePPTX = async () => {
  const { default: pptxgen } = await import("pptxgenjs");
  const pptx = new pptxgen();

  pptx.author = "AI Enterprise IT";
  pptx.title = `Autonomous IT Market Intelligence ${REPORT_PERIOD}`;
  pptx.subject = "Executive Market Intelligence Report";
  pptx.company = "AI Enterprise IT";
  // Slides are 10in × 5.625in.
  pptx.defineSlideMaster({ title: MASTER, background: { color: COLORS.background } });

  const newSlide = (title: string, color = COLORS.text) => {
    const slide = pptx.addSlide({ masterName: MASTER });
    // Long market names must stay on one line.
    const fontSize = Math.min(28, Math.floor(1150 / title.length));
    slide.addText(title, { x: 0.5, y: 0.25, w: 9, h: 0.55, fontSize, bold: true, color, fontFace: FONT, margin: 0 });
    return slide;
  };

  const heading = (slide: PptxGenJS.Slide, text: string, x: number, y: number, color = COLORS.text) =>
    slide.addText(text, { x, y, w: 4.4, h: 0.3, fontSize: 14, bold: true, color, fontFace: FONT, margin: 0 });

  const headerRow = (cells: string[], color: string): Cell[] =>
    cells.map((text) => ({ text, options: { bold: true, color, fill: { color: COLORS.headBg } } }));

  const tableBase = {
    fontFace: FONT,
    color: COLORS.text,
    fill: { color: COLORS.cardBg },
    border: { type: "solid" as const, color: COLORS.border, pt: 1 },
    valign: "middle" as const,
  };

  // Title slide
  const titleSlide = pptx.addSlide({ masterName: MASTER });
  titleSlide.addText("Autonomous IT\nMarket Intelligence", { x: 0.5, y: 1.2, w: 9, h: 1.6, fontSize: 44, bold: true, color: COLORS.text, fontFace: FONT, margin: 0 });
  titleSlide.addText(COVER_MARKETS.join("  •  "), { x: 0.5, y: 3.1, w: 9, h: 0.4, fontSize: 15, color: COLORS.primary, fontFace: FONT, margin: 0 });
  titleSlide.addText(`${REPORT_PERIOD} Strategic Analysis`, { x: 0.5, y: 3.6, w: 9, h: 0.4, fontSize: 18, color: COLORS.muted, fontFace: FONT, margin: 0 });
  titleSlide.addText(`Data as of ${LAST_UPDATED}  •  aienterpriseit.com/market-intelligence`, { x: 0.5, y: 4.6, w: 9, h: 0.3, fontSize: 12, color: COLORS.muted, fontFace: FONT, margin: 0 });

  // Executive summary
  const summarySlide = newSlide("Executive Summary");
  const summaryRows = marketSummaryRows();
  summarySlide.addTable(
    [
      headerRow(["Category", "TAM 2025", "TAM 2030", "CAGR"], COLORS.primary),
      ...summaryRows.map((row, i): Cell[] => row.map((text) => ({ text, options: { bold: i === summaryRows.length - 1 } }))),
    ],
    { ...tableBase, x: 0.5, y: 0.95, w: 9, colW: [4.8, 1.4, 1.4, 1.4], fontSize: 12, rowH: 0.36 },
  );
  reportInsights().forEach((insight, idx) => {
    summarySlide.addText(`•  ${insight}`, { x: 0.5, y: 3.75 + idx * 0.36, w: 9, h: 0.34, fontSize: 13, color: COLORS.muted, fontFace: FONT, margin: 0 });
  });

  const addCompanies = (data: MarketData, list: "vendors" | "startups", label: string, color: string) => {
    const slide = newSlide(`${data.title} — ${label}`, color);
    slide.addTable(
      [
        headerRow(["#", "Company", "Mkt cap / val", "Highlight", "Description"], color),
        ...topCompanies(data, list).map((c): Cell[] => [
          { text: c.rank },
          { text: c.name, options: { bold: true } },
          { text: c.cap },
          { text: c.highlight },
          { text: c.description, options: { color: COLORS.muted } },
        ]),
      ],
      { ...tableBase, x: 0.5, y: 0.95, w: 9, colW: [0.35, 1.9, 1.35, 1.4, 4], fontSize: 8, rowH: 0.36, margin: [0.03, 0.07, 0.03, 0.07] },
    );
  };

  /** One column of title + description pairs, as a table so rows grow with their text. */
  const addTopics = (slide: PptxGenJS.Slide, title: string, items: { title: string; description: string }[], x: number, color: string) => {
    heading(slide, title, x, 0.9, color);
    slide.addTable(
      items.map((item): Cell[] => [
        {
          text: [
            { text: item.title, options: { bold: true, fontSize: 10, color: COLORS.text, breakLine: true } },
            { text: item.description, options: { fontSize: 8, color: COLORS.muted } },
          ] as unknown as string,
        },
      ]),
      { ...tableBase, x, y: 1.25, w: 4.4, colW: [4.4], margin: [0.05, 0.08, 0.05, 0.08] },
    );
  };

  const createCategorySlides = (data: MarketData, color: string) => {
    // Overview
    const overview = newSlide(data.title, color);
    overview.addText(data.subtitle, { x: 0.5, y: 0.8, w: 9, h: 0.35, fontSize: 14, color: COLORS.muted, fontFace: FONT, margin: 0 });
    [
      { label: "TAM 2025", value: data.tam2025 },
      { label: "TAM 2030", value: data.tam2030 },
      { label: "CAGR", value: data.cagr },
    ].forEach((metric, idx) => {
      const x = 0.5 + idx * 3.1;
      overview.addShape("rect", { x, y: 1.3, w: 2.8, h: 0.95, fill: { color: COLORS.cardBg }, line: { color: COLORS.border, width: 1 } });
      overview.addText(metric.value, { x, y: 1.36, w: 2.8, h: 0.5, fontSize: 24, bold: true, color, fontFace: FONT, align: "center" });
      overview.addText(metric.label, { x, y: 1.86, w: 2.8, h: 0.3, fontSize: 12, color: COLORS.muted, fontFace: FONT, align: "center" });
    });
    heading(overview, "Market Growth Trajectory", 0.5, 2.45);
    overview.addTable(
      [headerRow(data.chartData.map((d) => d.year), color), data.chartData.map((d): Cell => ({ text: `$${d.value}B` }))],
      { ...tableBase, x: 0.5, y: 2.8, w: 9, h: 0.6, fontSize: 11, rowH: 0.3, margin: [0.03, 0.08, 0.03, 0.08] },
    );
    heading(overview, "Growth Opportunities", 0.5, 3.75, COLORS.green);
    data.opportunities.forEach((opp, idx) => {
      overview.addText(`✓  ${opp}`, {
        x: 0.5 + (idx % 2) * 4.55, y: 4.08 + Math.floor(idx / 2) * 0.37, w: 4.4, h: 0.36, fontSize: 10, color: COLORS.muted, fontFace: FONT, margin: 0,
      });
    });

    addCompanies(data, "vendors", "Top 10 Established", color);
    addCompanies(data, "startups", "Top 10 Startups", color);

    const insights = newSlide(`${data.title} — Use Cases & Trends`, color);
    addTopics(insights, "Key Use Cases", data.useCases, 0.5, color);
    addTopics(insights, "Latest Trends", data.trends, 5.1, color);
  };

  reportMarkets.forEach(({ data, accent }) => createCategorySlides(data, accent));

  // Sources
  const sourcesSlide = newSlide("Data Sources & Methodology");
  DATA_SOURCES.forEach((source, idx) => {
    sourcesSlide.addText(`•  ${source}`, { x: 0.5, y: 1.05 + idx * 0.34, w: 9, h: 0.34, fontSize: 13, color: COLORS.muted, fontFace: FONT, margin: 0 });
  });
  sourcesSlide.addText(`© ${COPYRIGHT_YEAR} AI Enterprise IT`, { x: 0.5, y: 4.9, w: 9, h: 0.3, fontSize: 12, color: COLORS.muted, fontFace: FONT, margin: 0 });

  await pptx.writeFile({ fileName: "Market_Intelligence_Report_2025-2030.pptx" });
};
