export async function parseTxt(file) {
  return file.text();
}

export async function parseCsv(file) {
  const raw = await file.text();
  return raw.replace(/["',;\t]+/g, " ");
}
