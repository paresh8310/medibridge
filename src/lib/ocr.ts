/**
 * Text reading for medical documents.
 *
 * Two paths:
 * - A PDF with a text layer (most reports from a hospital portal) is read
 *   directly. No OCR is needed and the text is exact.
 * - A scanned PDF, a photo or a screenshot is cleaned up (scale, gray,
 *   contrast, sharpening, threshold) and then read with Tesseract.
 *
 * Phone photos need the clean-up: shadows, a slight blur and small print make
 * plain OCR lose digits. The image is read twice when the first result is
 * weak: once as a binarized page and once as a sharpened gray page. The text
 * with the better confidence score is kept.
 *
 * OCR runs inside the browser, so the file bytes never leave the device.
 */
export interface OcrFile {
  name: string;
  file: File;
}

export interface OcrProgress {
  fileName: string;
  /** 0 to 1 for the file that is being read. */
  progress: number;
}

export interface OcrResult {
  name: string;
  text: string;
  pages: number;
}

/** English first. Hindi and Kannada are a fallback for regional documents. */
const LANGS = "eng";
const REGIONAL_LANGS = "hin+kan";
const MAX_PDF_PAGES = 20;
/** Wide enough to keep 8-9 pt print readable on a phone photo. */
const TARGET_WIDTH = 2400;
/**
 * Tesseract returns no text at all for a page that is too large (about four
 * megapixels in this browser). A tall page is read in strips instead, which
 * also keeps the small print at full size.
 */
const TILE_HEIGHT = 800;
const TILE_OVERLAP = 120;
const TEXT_LAYER_MIN_CHARS = 40;
/** Below this score the strip is read again from the black-and-white copy. */
const MIN_CONFIDENCE = 70;

export function isPdfFile(file: File) {
  return file.type === "application/pdf" || /\.pdf$/i.test(file.name);
}

export function isImageFile(file: File) {
  return file.type.startsWith("image/") || /\.(jpe?g|png|webp|bmp|gif|tiff?)$/i.test(file.name);
}

/** Gray + contrast stretch. Keeps soft pencil and faint digits visible. */
function grayAndStretch(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return canvas;
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;

  const histogram = new Uint32Array(256);
  for (let index = 0; index < data.length; index += 4) {
    const gray = (data[index] * 299 + data[index + 1] * 587 + data[index + 2] * 114) / 1000;
    data[index] = gray;
    histogram[gray | 0] += 1;
  }

  // Cut off the darkest and lightest 1%, then stretch what is left.
  const total = canvas.width * canvas.height;
  const lowCut = total * 0.01;
  const highCut = total * 0.99;
  let low = 0;
  let high = 255;
  let running = 0;
  for (let value = 0; value < 256; value += 1) {
    running += histogram[value];
    if (running >= lowCut) {
      low = value;
      break;
    }
  }
  running = 0;
  for (let value = 0; value < 256; value += 1) {
    running += histogram[value];
    if (running >= highCut) {
      high = value;
      break;
    }
  }
  const span = Math.max(1, high - low);

  for (let index = 0; index < data.length; index += 4) {
    const stretched = ((data[index] - low) / span) * 255;
    const value = stretched < 0 ? 0 : stretched > 255 ? 255 : stretched;
    data[index] = value;
    data[index + 1] = value;
    data[index + 2] = value;
  }

  context.putImageData(image, 0, 0);
  return canvas;
}

/**
 * A light unsharp mask. It puts back the edge contrast that a phone camera
 * loses, which is what makes small numbers (96, 7.2) readable.
 */
function sharpen(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return canvas;
  const { width, height } = canvas;
  const image = context.getImageData(0, 0, width, height);
  const source = image.data;
  const copy = new Uint8ClampedArray(source);

  for (let y = 1; y < height - 1; y += 1) {
    for (let x = 1; x < width - 1; x += 1) {
      const index = (y * width + x) * 4;
      const center = copy[index];
      const sum =
        copy[index - width * 4] +
        copy[index + width * 4] +
        copy[index - 4] +
        copy[index + 4];
      const value = center * 5 - sum;
      const clamped = value < 0 ? 0 : value > 255 ? 255 : value;
      source[index] = clamped;
      source[index + 1] = clamped;
      source[index + 2] = clamped;
    }
  }

  context.putImageData(image, 0, 0);
  return canvas;
}

/**
 * Local-mean threshold (Bradley style) with an integral image. It turns the
 * page black on white even when one side of a photo sits in shadow. This is
 * the variant that usually reads printed test tables best.
 */
function binarize(source: HTMLCanvasElement) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return source;
  context.drawImage(source, 0, 0);

  const { width, height } = canvas;
  const image = context.getImageData(0, 0, width, height);
  const data = image.data;
  const gray = new Uint8Array(width * height);
  for (let index = 0, pixel = 0; index < data.length; index += 4, pixel += 1) {
    gray[pixel] = (data[index] * 299 + data[index + 1] * 587 + data[index + 2] * 114) / 1000;
  }

  const integral = new Uint32Array((width + 1) * (height + 1));
  for (let y = 0; y < height; y += 1) {
    let rowSum = 0;
    for (let x = 0; x < width; x += 1) {
      rowSum += gray[y * width + x];
      integral[(y + 1) * (width + 1) + (x + 1)] = integral[y * (width + 1) + (x + 1)] + rowSum;
    }
  }

  const radius = Math.max(6, Math.round(Math.min(width, height) / 40));

  for (let y = 0; y < height; y += 1) {
    const top = Math.max(0, y - radius);
    const bottom = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x += 1) {
      const left = Math.max(0, x - radius);
      const right = Math.min(width - 1, x + radius);
      const total =
        integral[(bottom + 1) * (width + 1) + (right + 1)] -
        integral[top * (width + 1) + (right + 1)] -
        integral[(bottom + 1) * (width + 1) + left] +
        integral[top * (width + 1) + left];
      const area = (right - left + 1) * (bottom - top + 1);
      const mean = total / area;
      // Tesseract expects dark text on a white page.
      const value = gray[y * width + x] < mean * 0.86 ? 0 : 255;
      const index = (y * width + x) * 4;
      data[index] = value;
      data[index + 1] = value;
      data[index + 2] = value;
    }
  }

  context.putImageData(image, 0, 0);
  return canvas;
}

interface PageVariants {
  /** Black and white page: best for printed tables and small digits. */
  binary: HTMLCanvasElement;
  /** Sharpened gray page: best for faint print and handwriting. */
  gray: HTMLCanvasElement;
}

function preparePage(source: HTMLCanvasElement): PageVariants {
  const gray = grayAndStretch(source);
  sharpen(gray);
  const binary = binarize(gray);
  return { binary, gray };
}

function drawToCanvas(bitmap: ImageBitmap): HTMLCanvasElement {
  const scale = Math.min(3, Math.max(1, TARGET_WIDTH / bitmap.width));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not available in this browser.");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

interface PdfRead {
  text: string;
  pages: number;
  scans: PageVariants[];
}

async function readPdf(file: File): Promise<PdfRead> {
  const pdfjs = await import("pdfjs-dist");
  const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;

  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pageCount = Math.min(pdf.numPages, MAX_PDF_PAGES);
  const textParts: string[] = [];
  const scans: PageVariants[] = [];

  for (let number = 1; number <= pageCount; number += 1) {
    const page = await pdf.getPage(number);
    const content = await page.getTextContent();
    // Keep the line breaks of the page: hospital and doctor names are lines.
    let rawLayer = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      rawLayer += item.str;
      rawLayer += item.hasEOL ? "\n" : " ";
    }
    const layer = rawLayer
      .split("\n")
      .map((line) => line.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .join("\n");
    textParts.push(layer);

    // A page with almost no text is a scan. Draw it and read it as an image.
    if (layer.replace(/\s/g, "").length < TEXT_LAYER_MIN_CHARS) {
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(3.5, Math.max(1.4, TARGET_WIDTH / base.width));
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (context) {
        await page.render({ canvasContext: context, viewport, canvas }).promise;
        scans.push(preparePage(canvas));
      }
    }
  }

  return { text: textParts.filter(Boolean).join("\n\n"), pages: pdf.numPages, scans };
}

/**
 * Read one page in horizontal strips. Each strip is passed to Tesseract on its
 * own, so its size stays small and its layout stays simple. A weak strip is
 * read a second time from the black-and-white copy.
 */
async function readPage(
  worker: Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>,
  page: PageVariants,
  onTile?: (progress: number) => void,
) {
  const { width, height } = page.gray;
  const strips: string[] = [];
  const step = TILE_HEIGHT - TILE_OVERLAP;

  const strip = (source: HTMLCanvasElement, top: number, tileHeight: number) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = tileHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return canvas;
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, tileHeight);
    context.drawImage(source, 0, top, width, tileHeight, 0, 0, width, tileHeight);
    return canvas;
  };

  for (let top = 0; top < height; top += step) {
    const tileHeight = Math.min(TILE_HEIGHT, height - top);
    if (tileHeight < 40) break;

    // The sharpened strip is the better default. A strip that reads badly is
    // read again from the black-and-white copy, which recovers faint print.
    const first = await worker.recognize(strip(page.gray, top, tileHeight));
    let best = first.data;
    if ((best.confidence ?? 0) < MIN_CONFIDENCE) {
      const second = await worker.recognize(strip(page.binary, top, tileHeight));
      if ((second.data.confidence ?? 0) > (best.confidence ?? 0)) best = second.data;
    }
    const text = (best.text ?? "").trim();
    if (text) strips.push(text);
    onTile?.(Math.min(1, (top + tileHeight) / height));
  }

  return strips.join("\n");
}

export async function readDocumentsText(
  files: OcrFile[],
  onProgress: (state: OcrProgress) => void,
): Promise<OcrResult[]> {
  if (files.length === 0) return [];

  const { createWorker, PSM } = await import("tesseract.js");
  let current = files[0].name;

  const openWorker = async (languages: string) => {
    const worker = await createWorker(languages, 1, {
      logger: (message: { status: string; progress?: number }) => {
        if (message.status === "recognizing text") {
          onProgress({ fileName: current, progress: message.progress ?? 0 });
        }
      },
    });
    await worker.setParameters({
      // A strip holds one block of lines, not a full page with a layout.
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      preserve_interword_spaces: "1",
      user_defined_dpi: "300",
    });
    return worker;
  };

  // English is the default: a report in Latin script reads much better alone
  // than in a mixed model. Hindi and Kannada are loaded only for a page that
  // holds almost no Latin text.
  const worker = await openWorker(LANGS);
  let regional: typeof worker | null = null;

  const readFile = async (
    active: typeof worker,
    item: OcrFile,
    report: (progress: number) => void,
  ): Promise<OcrResult> => {
    if (isPdfFile(item.file)) {
      const pdf = await readPdf(item.file);
      let text = pdf.text;
      for (let index = 0; index < pdf.scans.length; index += 1) {
        report(index / Math.max(1, pdf.scans.length));
        const pageText = await readPage(active, pdf.scans[index], (progress) =>
          report((index + progress) / Math.max(1, pdf.scans.length)),
        );
        text = `${text}\n\n${pageText}`.trim();
      }
      return { name: item.name, text, pages: pdf.pages };
    }

    if (isImageFile(item.file)) {
      const bitmap = await createImageBitmap(item.file);
      const canvas = drawToCanvas(bitmap);
      bitmap.close?.();
      const page = preparePage(canvas);
      const text = await readPage(active, page, report);
      return { name: item.name, text, pages: 1 };
    }

    return { name: item.name, text: "", pages: 1 };
  };

  const results: OcrResult[] = [];
  try {
    for (const item of files) {
      current = item.name;
      onProgress({ fileName: item.name, progress: 0 });

      let result = await readFile(worker, item, (progress) =>
        onProgress({ fileName: item.name, progress }),
      );

      if (letterCount(result.text) < 20) {
        regional = regional ?? (await openWorker(REGIONAL_LANGS));
        const second = await readFile(regional, item, (progress) =>
          onProgress({ fileName: item.name, progress }),
        );
        if (letterCount(second.text) > letterCount(result.text)) result = second;
      }

      results.push(result);
    }
  } finally {
    await worker.terminate();
    await regional?.terminate();
  }

  return results;
}

/** How many letters any script the text holds. Used to compare two reads. */
function letterCount(text: string) {
  return (text.match(/[\p{L}]/gu) ?? []).length;
}
