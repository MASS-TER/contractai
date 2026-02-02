import { PDFParse, PasswordException, InvalidPDFException } from "pdf-parse";
import mammoth from "mammoth";

/** Structured result returned after parsing a document. */
export interface ParsedDocument {
  /** Extracted plain text with "[Page N]" markers for PDFs. */
  text: string;
  /** Number of pages (always 1 for DOCX). */
  pageCount: number;
  /** Approximate word count. */
  wordCount: number;
}

/**
 * Parse a PDF or DOCX buffer into plain text.
 *
 * - **PDF**: uses `pdf-parse` to extract text page-by-page, inserting
 *   `[Page N]` markers between pages and normalizing whitespace.
 * - **DOCX**: uses `mammoth` to extract raw text content.
 *
 * @throws {Error} If the document is corrupted, password-protected, or
 *   otherwise unreadable.
 */
export async function parseDocument(
  fileBuffer: Buffer,
  fileType: "pdf" | "docx",
): Promise<ParsedDocument> {
  switch (fileType) {
    case "pdf":
      return parsePdf(fileBuffer);
    case "docx":
      return parseDocx(fileBuffer);
    default:
      throw new Error(`Unsupported file type: ${fileType as string}`);
  }
}

// ── PDF parsing ──────────────────────────────────────────────────────

async function parsePdf(fileBuffer: Buffer): Promise<ParsedDocument> {
  let parser: PDFParse;

  try {
    parser = new PDFParse({ data: new Uint8Array(fileBuffer) });
  } catch (err: unknown) {
    throw wrapError(err, "Failed to initialise PDF parser");
  }

  try {
    const textResult = await parser.getText({
      pageJoiner: "",          // We build our own page markers.
    });

    const pageCount = textResult.total;
    const pages = textResult.pages;

    // Build text with "[Page N]" markers and normalised whitespace.
    const sections: string[] = [];

    for (const page of pages) {
      const marker = `[Page ${page.num}]`;
      const cleaned = normalizeWhitespace(page.text);
      sections.push(`${marker}\n${cleaned}`);
    }

    const fullText = sections.join("\n\n");
    const wordCount = countWords(fullText);

    await parser.destroy().catch(() => {/* best-effort cleanup */});

    return { text: fullText, pageCount, wordCount };
  } catch (err: unknown) {
    await parser.destroy().catch(() => {/* best-effort cleanup */});

    if (err instanceof PasswordException) {
      throw new Error("PDF is password-protected and cannot be parsed.");
    }
    if (err instanceof InvalidPDFException) {
      throw new Error("File is not a valid PDF document.");
    }
    throw wrapError(err, "Failed to parse PDF");
  }
}

// ── DOCX parsing ─────────────────────────────────────────────────────

async function parseDocx(fileBuffer: Buffer): Promise<ParsedDocument> {
  try {
    const result = await mammoth.extractRawText({ buffer: fileBuffer });

    if (result.messages.some((m) => m.type === "error")) {
      const errors = result.messages
        .filter((m) => m.type === "error")
        .map((m) => m.message)
        .join("; ");
      throw new Error(`DOCX extraction errors: ${errors}`);
    }

    const text = normalizeWhitespace(result.value);
    const wordCount = countWords(text);

    return { text, pageCount: 1, wordCount };
  } catch (err: unknown) {
    if (err instanceof Error && err.message.startsWith("DOCX extraction")) {
      throw err;
    }
    throw wrapError(err, "Failed to parse DOCX");
  }
}

// ── Shared helpers ───────────────────────────────────────────────────

/** Collapse excessive whitespace while preserving paragraph breaks. */
function normalizeWhitespace(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")                // Normalize line endings
    .replace(/[ \t]+/g, " ")               // Collapse horizontal whitespace
    .replace(/\n{3,}/g, "\n\n")            // Cap consecutive newlines at two
    .trim();
}

/** Count words by splitting on whitespace boundaries. */
function countWords(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}

/** Normalise an unknown thrown value into a proper Error. */
function wrapError(err: unknown, prefix: string): Error {
  if (err instanceof Error) {
    return new Error(`${prefix}: ${err.message}`, { cause: err });
  }
  return new Error(`${prefix}: ${String(err)}`);
}
