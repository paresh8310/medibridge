import type { TranslationKey } from "../i18n";
import type { DocumentCategory, FileKind } from "./types";

/**
 * The sections that the demo "AI" sorts a document into.
 * The order is also the column order on the sections board.
 */
export type SectionId =
  | "prescriptions"
  | "diagnosis"
  | "labs"
  | "ayushman"
  | "discharge"
  | "other";

export const SECTION_IDS: SectionId[] = [
  "prescriptions",
  "diagnosis",
  "labs",
  "ayushman",
  "discharge",
  "other",
];

export interface ExtractedDocument {
  id: string;
  fileName: string;
  fileKind: FileKind;
  section: SectionId;
  title: string;
  hospital: string;
  doctor: string;
  /** ISO date (yyyy-mm-dd) or an empty string when no date was found. */
  date: string;
  medicines: string[];
  tests: string[];
  diagnosis: string;
  insuranceId: string;
  /** Raw text that OCR read from the file. */
  text: string;
  /** 0 to 1. How many fields the demo AI could fill. */
  confidence: number;
  createdAt: string;
  fromUpload?: boolean;
}

const SECTION_KEYWORDS: Array<{ id: SectionId; words: string[] }> = [
  {
    id: "ayushman",
    words: [
      "ayushman",
      "pm-jay",
      "pmjay",
      "pm jay",
      "ab-pmjay",
      "beneficiary",
      "आयुष्मान",
      "ಆಯುಷ್ಮಾನ್",
    ],
  },
  {
    id: "discharge",
    words: ["discharge summary", "date of discharge", "discharge", "admitted on", "admission"],
  },
  {
    id: "prescriptions",
    words: [
      "prescription",
      "rx",
      "tablet",
      "capsule",
      "syrup",
      "twice daily",
      "once daily",
      "mg",
      "औषधि",
      "ದಿನಕ್ಕೆ",
    ],
  },
  {
    id: "labs",
    words: [
      "haemoglobin",
      "hemoglobin",
      "cbc",
      "lipid",
      "hba1c",
      "creatinine",
      "reference range",
      "mg/dl",
      "lab report",
    ],
  },
  {
    id: "diagnosis",
    words: ["diagnosis", "impression", "assessment", "findings", "advice"],
  },
];

const MONTHS = [
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
  "oct",
  "nov",
  "dec",
];

export function sectionLabelKey(section: SectionId): TranslationKey {
  return `sections.${section}` as TranslationKey;
}

export function sectionToCategory(section: SectionId): DocumentCategory {
  switch (section) {
    case "prescriptions":
      return "Prescriptions";
    case "diagnosis":
      return "Diagnosis Reports";
    case "labs":
      return "Blood Reports";
    default:
      return "Other Documents";
  }
}

function parseDate(text: string): string {
  const iso = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;

  const dmy = text.match(/\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})\b/);
  if (dmy) {
    const day = dmy[1].padStart(2, "0");
    const month = dmy[2].padStart(2, "0");
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${year}-${month}-${day}`;
  }

  const named = text.match(/\b(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(20\d{2})\b/);
  if (named) {
    const index = MONTHS.indexOf(named[2].slice(0, 3).toLowerCase());
    if (index >= 0) {
      return `${named[3]}-${String(index + 1).padStart(2, "0")}-${named[1].padStart(2, "0")}`;
    }
  }

  return "";
}

function pickSection(lower: string): { section: SectionId; score: number } {
  let section: SectionId = "other";
  let best = 0;

  for (const rule of SECTION_KEYWORDS) {
    const score = rule.words.reduce(
      (total, word) => total + (lower.includes(word) ? 1 : 0),
      0,
    );
    if (score > best) {
      best = score;
      section = rule.id;
    }
  }

  return { section, score: best };
}

/**
 * A small rule-based stand-in for an AI model. It reads OCR text and fills the
 * fields that the sections board shows. No network call and no API key.
 */
export function extractDocument(input: {
  text: string;
  fileName: string;
  fileKind: FileKind;
}): ExtractedDocument {
  const text = input.text.replace(/\r/g, "");
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const lower = text.toLowerCase();

  const { section, score } = pickSection(lower);

  const hospitalLine = lines.find(
    (line) =>
      /(hospital|clinic|diagnostics|medical cent|health cent|institute|laborator)/i.test(line) &&
      line.length <= 70,
  );
  const hospital = hospitalLine ?? "";

  const doctorMatch = text.match(/\bDr\.?\s*([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/);
  const doctor = doctorMatch ? `Dr. ${doctorMatch[1]}` : "";

  const date = parseDate(text);

  const medicines = lines
    .filter(
      (line) =>
        /\b(tablet|tab\.?|capsule|cap\.?|syrup|injection|inhaler|ointment|drops)\b/i.test(line) ||
        /\b\d+\s?(mg|ml|mcg)\b/i.test(line),
    )
    .map((line) =>
      line
        .replace(/^rx[:\s]*/i, "")
        .replace(/^\d+[.)]\s*/, "")
        .trim(),
    )
    .filter((line) => line.length > 2 && line.length <= 70)
    .slice(0, 6);

  const tests = lines
    .filter((line) => /^[A-Za-z][A-Za-z0-9 ()/%.,-]{2,40}\s*[:=]\s*[\d.]/.test(line))
    .filter(
      (line) =>
        !/^(date|time|age|name|patient|id|phone|mobile|reg|uhid|mrn|address|sex|gender|collected|reported|referred)\b/i.test(
          line,
        ),
    )
    .map((line) => line.split(/[:=]/)[0].trim())
    .filter((value, index, all) => all.indexOf(value) === index)
    .slice(0, 6);

  const diagnosisLine = lines.find((line) =>
    /^(diagnosis|impression|assessment|clinical diagnosis)\b/i.test(line),
  );
  let diagnosis = diagnosisLine ? diagnosisLine.replace(/^[^:]*:\s*/, "").trim() : "";
  if (!diagnosis && diagnosisLine) {
    const index = lines.indexOf(diagnosisLine);
    diagnosis = lines[index + 1] ?? "";
  }

  const insuranceMatch = text.match(
    /(?:pmjay|pm-jay|ab-pmjay|ayushman|beneficiary\s*id|abha)[^A-Za-z0-9]{0,12}([A-Z0-9][A-Z0-9-]{5,24})/i,
  );
  const insuranceId = insuranceMatch ? insuranceMatch[1] : "";

  // A title line must be mostly letters. OCR noise such as "= — r —" is not.
  const isWordy = (line: string) => {
    const letters = (line.match(/\p{L}/gu) ?? []).length;
    return letters >= 3 && letters / line.length >= 0.5;
  };

  const titleCandidates = lines.filter(
    (line) =>
      line.length >= 4 &&
      line.length <= 70 &&
      isWordy(line) &&
      line !== hospital &&
      line !== doctor &&
      !/^(patient|name|date|age|sex|gender|address|phone|mobile|reg|uhid|mrn|id|collected|reported|referred)\b/i.test(
        line,
      ) &&
      !/^\d/.test(line) &&
      parseDate(line) === "",
  );
  const titleLine =
    titleCandidates.find((line) =>
      /(prescription|report|summary|card|bill|invoice|discharge|scan|x-ray|profile|panel|count|note)/i.test(
        line,
      ),
    ) ?? titleCandidates[0];
  const title =
    titleLine && isWordy(titleLine)
      ? titleLine
      : input.fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");

  let confidence = 0.4;
  if (hospital) confidence += 0.15;
  if (doctor) confidence += 0.1;
  if (date) confidence += 0.1;
  if (score > 0) confidence += 0.15;
  if (medicines.length > 0 || tests.length > 0 || diagnosis) confidence += 0.1;

  return {
    id: `extract-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fileName: input.fileName,
    fileKind: input.fileKind,
    section,
    title,
    hospital,
    doctor,
    date,
    medicines,
    tests,
    diagnosis,
    insuranceId,
    text,
    confidence: Math.min(0.97, confidence),
    createdAt: new Date().toISOString(),
    fromUpload: true,
  };
}
