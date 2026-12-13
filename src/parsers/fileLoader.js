import { parseTxt, parseCsv } from "./textParser.js";
import { parsePdf } from "./pdfParser.js";
import { parseDocx } from "./docxParser.js";

const PARSERS = {
  txt: parseTxt,
  csv: parseCsv,
  pdf: parsePdf,
  docx: parseDocx
};

export function getFileExtension(filename) {
  const dotIndex = filename.lastIndexOf(".");
  if (dotIndex === -1) {
    return "";
  }
  return filename.slice(dotIndex + 1).toLowerCase();
}

export function isSupportedFile(filename) {
  return Object.hasOwn(PARSERS, getFileExtension(filename));
}

export async function loadDocumentFile(file, index) {
  const extension = getFileExtension(file.name);
  const parser = PARSERS[extension];

  if (!parser) {
    throw new Error(`Format file tidak didukung: ${file.name}`);
  }

  const content = await parser(file);
  return {
    id: `${file.name}-${file.size}-${index}`,
    name: file.name,
    size: file.size,
    extension,
    content
  };
}
