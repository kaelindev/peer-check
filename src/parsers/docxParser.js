const MAMMOTH_SCRIPT_URL =
  "https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js";

let mammothPromise = null;

function loadMammoth() {
  if (window.mammoth) {
    return Promise.resolve(window.mammoth);
  }

  if (!mammothPromise) {
    mammothPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = MAMMOTH_SCRIPT_URL;
      script.async = true;
      script.onload = () => {
        if (window.mammoth) {
          resolve(window.mammoth);
        } else {
          reject(new Error("Gagal memuat pustaka mammoth.js"));
        }
      };
      script.onerror = () => reject(new Error("Gagal mengunduh mammoth.js dari CDN"));
      document.head.appendChild(script);
    });
  }

  return mammothPromise;
}

export async function parseDocx(file) {
  const mammoth = await loadMammoth();
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value || "";
}
