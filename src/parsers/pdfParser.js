const PDFJS_URLS = [
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js",
  "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.min.js"
];
const PDFJS_WORKER_URLS = [
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js",
  "https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js"
];

let pdfjsPromise = null;

function loadScript(url) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Gagal mengunduh ${url}`));
    document.head.appendChild(script);
  });
}

async function createWorkerBlobUrl() {
  for (const url of PDFJS_WORKER_URLS) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        const code = await response.text();
        const blob = new Blob([code], { type: "application/javascript" });
        return URL.createObjectURL(blob);
      }
    } catch {
      // Try next CDN mirror
    }
  }
  return PDFJS_WORKER_URLS[0];
}

async function loadPdfJs() {
  if (window.pdfjsLib) {
    return window.pdfjsLib;
  }

  if (!pdfjsPromise) {
    pdfjsPromise = (async () => {
      let lastError = null;
      for (const url of PDFJS_URLS) {
        try {
          await loadScript(url);
          if (window.pdfjsLib) {
            window.pdfjsLib.GlobalWorkerOptions.workerSrc = await createWorkerBlobUrl();
            return window.pdfjsLib;
          }
        } catch (error) {
          lastError = error;
        }
      }
      pdfjsPromise = null;
      throw lastError || new Error("Gagal memuat pustaka pdf.js");
    })();
  }

  return pdfjsPromise;
}

export async function parsePdf(file) {
  const pdfjs = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;

  const pageTexts = [];
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const textContent = await page.getTextContent();
    const strings = textContent.items.map((item) => item.str);
    pageTexts.push(strings.join(" "));
  }

  return pageTexts.join("\n");
}
