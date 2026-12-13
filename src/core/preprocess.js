export function normalizeText(text) {
  if (typeof text !== "string" || text.length === 0) {
    return "";
  }

  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeWords(normalizedText) {
  if (!normalizedText) {
    return [];
  }

  return normalizedText.split(" ");
}
