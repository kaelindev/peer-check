import { analyzeDocuments } from "./core/similarity.js";
import { loadDocumentFile } from "./parsers/fileLoader.js";
import { renderFileList } from "./ui/fileList.js";
import { renderStats, renderResultsTable } from "./ui/resultsTable.js";
import { renderInspectorPanel } from "./ui/inspectorPanel.js";

const state = {
  documents: [],
  analysisResult: null,
  selectedPair: null
};

const elements = {
  dropZone: document.getElementById("drop-zone"),
  fileInput: document.getElementById("file-input"),
  fileListContainer: document.getElementById("file-list-container"),
  loadSampleBtn: document.getElementById("load-sample-btn"),
  clearFilesBtn: document.getElementById("clear-files-btn"),
  analyzeBtn: document.getElementById("analyze-btn"),
  exportCsvBtn: document.getElementById("export-csv-btn"),
  statusBanner: document.getElementById("status-banner"),
  kInput: document.getElementById("param-k"),
  modeSelect: document.getElementById("param-mode"),
  hashesInput: document.getElementById("param-hashes"),
  thresholdInput: document.getElementById("param-threshold"),
  thresholdOutput: document.getElementById("threshold-output"),
  statsContainer: document.getElementById("stats-container"),
  resultsContainer: document.getElementById("results-container"),
  inspectorContainer: document.getElementById("inspector-container"),
  howItWorksBtn: document.getElementById("how-it-works-btn"),
  howItWorksModal: document.getElementById("how-it-works-modal"),
  closeModalBtn: document.getElementById("close-modal-btn")
};

const STATUS_ICONS = {
  success:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>',
  error:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>'
};

function setStatus(message, type = "info") {
  if (!message) {
    elements.statusBanner.replaceChildren();
    elements.statusBanner.className = "status-banner is-hidden";
    return;
  }

  elements.statusBanner.replaceChildren();
  if (STATUS_ICONS[type]) {
    const iconWrap = document.createElement("span");
    iconWrap.className = "status-icon";
    iconWrap.innerHTML = STATUS_ICONS[type];
    elements.statusBanner.appendChild(iconWrap);
  }

  const text = document.createElement("span");
  text.textContent = message;
  elements.statusBanner.appendChild(text);
  elements.statusBanner.className = `status-banner status-${type}`;
}

function updateActionStates() {
  const hasDocs = state.documents.length > 0;
  const canAnalyze = state.documents.length >= 2;
  const hasPairs = Boolean(state.analysisResult && state.analysisResult.pairs.length > 0);

  elements.clearFilesBtn.disabled = !hasDocs;
  elements.analyzeBtn.disabled = !canAnalyze;
  elements.exportCsvBtn.disabled = !hasPairs;
}

function renderAll() {
  renderFileList(elements.fileListContainer, state.documents, handleRemoveFile);

  if (state.analysisResult) {
    renderStats(elements.statsContainer, state.analysisResult.stats);
    const selectedKey = state.selectedPair
      ? `${state.selectedPair.leftIndex}:${state.selectedPair.rightIndex}`
      : null;
    renderResultsTable(
      elements.resultsContainer,
      state.analysisResult.pairs,
      selectedKey,
      handleSelectPair
    );
  } else {
    elements.statsContainer.replaceChildren();
    elements.resultsContainer.replaceChildren();
    const empty = document.createElement("p");
    empty.className = "empty-hint";
    empty.textContent = "Upload minimal 2 dokumen dulu untuk mulai ngecek.";
    elements.resultsContainer.appendChild(empty);
  }

  renderInspectorPanel(elements.inspectorContainer, state.selectedPair);
  updateActionStates();
}

function handleRemoveFile(index) {
  state.documents.splice(index, 1);
  state.analysisResult = null;
  state.selectedPair = null;
  setStatus("");
  renderAll();
}

function handleSelectPair(pair) {
  state.selectedPair = pair;
  renderAll();
  const inspectorPanel = elements.inspectorContainer.closest(".panel");
  if (inspectorPanel) {
    inspectorPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

async function handleFiles(fileList) {
  const files = Array.from(fileList || []);
  if (files.length === 0) {
    return;
  }

  setStatus(`Memproses ${files.length} file...`, "info");
  const errors = [];
  const loaded = [];

  for (let i = 0; i < files.length; i += 1) {
    try {
      const doc = await loadDocumentFile(files[i], state.documents.length + i);
      loaded.push(doc);
    } catch (error) {
      errors.push(error.message || `Gagal membaca ${files[i].name}`);
    }
  }

  state.documents.push(...loaded);
  state.analysisResult = null;
  state.selectedPair = null;

  if (errors.length > 0) {
    setStatus(errors.join(" | "), "error");
  } else {
    setStatus(`Berhasil memuat ${loaded.length} dokumen.`, "success");
  }

  renderAll();
}

function handleRunAnalysis() {
  if (state.documents.length < 2) {
    setStatus("Minimal dua dokumen diperlukan untuk perbandingan.", "error");
    return;
  }

  const k = Math.max(1, Number(elements.kInput.value) || 3);
  const mode = elements.modeSelect.value === "char" ? "char" : "word";
  const numHashes = Math.max(10, Number(elements.hashesInput.value) || 120);
  const thresholdPercent = Math.min(100, Math.max(0, Number(elements.thresholdInput.value) || 0));
  const threshold = thresholdPercent / 100;

  const result = analyzeDocuments(state.documents, {
    k,
    mode,
    numHashes,
    threshold
  });

  state.analysisResult = result;
  state.selectedPair = result.pairs.length > 0 ? result.pairs[0] : null;
  setStatus(
    `Analisis selesai: ${result.stats.matchedPairsCount} pasangan memenuhi threshold dari ${result.stats.candidatePairsCount} kandidat LSH.`,
    "success"
  );
  renderAll();
}

function handleLoadSamples() {
  const samples = [
    {
      id: "sample-1",
      name: "laporan_tim_a.txt",
      size: 268,
      extension: "txt",
      content:
        "Implementasi algoritma MinHash dan Locality Sensitive Hashing memungkinkan deteksi kemiripan dokumen dalam jumlah besar secara efisien tanpa membandingkan seluruh pasangan secara langsung."
    },
    {
      id: "sample-2",
      name: "laporan_tim_b.txt",
      size: 279,
      extension: "txt",
      content:
        "Implementasi algoritma MinHash dan Locality Sensitive Hashing memungkinkan deteksi kemiripan dokumen dalam jumlah besar secara efisien pada peramban tanpa mengirim data ke peladen."
    },
    {
      id: "sample-3",
      name: "ringkasan_riset.txt",
      size: 224,
      extension: "txt",
      content:
        "Deteksi kemiripan dokumen dalam jumlah besar menggunakan teknik k-shingling untuk memecah teks menjadi potongan token sebelum dihitung nilai Jaccard."
    },
    {
      id: "sample-4",
      name: "catatan_keuangan.txt",
      size: 162,
      extension: "txt",
      content:
        "Rekapitulasi anggaran operasional kuartal ketiga mencakup pengadaan perangkat keras, biaya lisensi perangkat lunak, dan pelatihan staf teknis."
    }
  ];

  state.documents = samples;
  state.analysisResult = null;
  state.selectedPair = null;
  setStatus("Empat dokumen contoh berhasil dimuat.", "success");
  renderAll();
}

function handleClearFiles() {
  state.documents = [];
  state.analysisResult = null;
  state.selectedPair = null;
  elements.fileInput.value = "";
  setStatus("");
  renderAll();
}

function escapeCsvCell(value) {
  const text = String(value);
  if (text.includes(",") || text.includes('"') || text.includes("\n")) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

function handleExportCsv() {
  if (!state.analysisResult || state.analysisResult.pairs.length === 0) {
    return;
  }

  const header = [
    "Dokumen A",
    "Dokumen B",
    "Jaccard Similarity (%)",
    "Estimasi MinHash (%)",
    "Shingles Beririsan",
    "Total Union Shingles"
  ];

  const rows = state.analysisResult.pairs.map((pair) => [
    escapeCsvCell(pair.leftName),
    escapeCsvCell(pair.rightName),
    (pair.jaccardSimilarity * 100).toFixed(2),
    (pair.estimatedSimilarity * 100).toFixed(2),
    pair.intersectionCount,
    pair.unionCount
  ]);

  const csvContent = [header.join(","), ...rows.map((row) => row.join(","))].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = "peercheck-hasil-kemiripan.csv";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function setupEventListeners() {
  elements.fileInput.addEventListener("change", (event) => {
    handleFiles(event.target.files);
  });

  elements.dropZone.addEventListener("dragover", (event) => {
    event.preventDefault();
    elements.dropZone.classList.add("is-dragover");
  });

  elements.dropZone.addEventListener("dragleave", () => {
    elements.dropZone.classList.remove("is-dragover");
  });

  elements.dropZone.addEventListener("drop", (event) => {
    event.preventDefault();
    elements.dropZone.classList.remove("is-dragover");
    handleFiles(event.dataTransfer.files);
  });

  const modeDropdown = document.getElementById("mode-dropdown");
  const modeTrigger = document.getElementById("mode-trigger");
  const modeMenu = document.getElementById("mode-menu");
  const modeLabel = document.getElementById("mode-label");
  const modeOptions = modeMenu.querySelectorAll(".custom-select-option");

  modeTrigger.addEventListener("click", () => {
    const isOpen = !modeMenu.classList.contains("is-hidden");
    modeMenu.classList.toggle("is-hidden", isOpen);
    modeTrigger.setAttribute("aria-expanded", String(!isOpen));
  });

  modeOptions.forEach((option) => {
    option.addEventListener("click", () => {
      elements.modeSelect.value = option.dataset.value;
      modeLabel.textContent = option.textContent;
      modeOptions.forEach((opt) => {
        const selected = opt === option;
        opt.classList.toggle("is-selected", selected);
        opt.setAttribute("aria-selected", String(selected));
      });
      modeMenu.classList.add("is-hidden");
      modeTrigger.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("click", (event) => {
    if (!modeDropdown.contains(event.target)) {
      modeMenu.classList.add("is-hidden");
      modeTrigger.setAttribute("aria-expanded", "false");
    }
  });

  const presetButtons = document.querySelectorAll(".preset-btn");

  function syncPresetButtons(value) {
    presetButtons.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.threshold === String(value));
    });
  }

  function setThresholdValue(rawValue) {
    const clamped = Math.min(100, Math.max(0, Math.round(Number(rawValue) || 0)));
    elements.thresholdInput.value = String(clamped);
    elements.thresholdOutput.value = String(clamped);
    syncPresetButtons(clamped);
  }

  elements.thresholdInput.addEventListener("input", () => {
    setThresholdValue(elements.thresholdInput.value);
  });

  elements.thresholdOutput.addEventListener("input", () => {
    const raw = elements.thresholdOutput.value;
    if (raw === "") {
      return;
    }
    const clamped = Math.min(100, Math.max(0, Math.round(Number(raw) || 0)));
    elements.thresholdInput.value = String(clamped);
    syncPresetButtons(clamped);
  });

  elements.thresholdOutput.addEventListener("blur", () => {
    setThresholdValue(elements.thresholdOutput.value);
  });

  presetButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setThresholdValue(btn.dataset.threshold);
    });
  });

  elements.loadSampleBtn.addEventListener("click", handleLoadSamples);
  elements.clearFilesBtn.addEventListener("click", handleClearFiles);
  elements.analyzeBtn.addEventListener("click", handleRunAnalysis);
  elements.exportCsvBtn.addEventListener("click", handleExportCsv);

  elements.howItWorksBtn.addEventListener("click", () => {
    elements.howItWorksModal.classList.remove("is-hidden");
  });

  elements.closeModalBtn.addEventListener("click", () => {
    elements.howItWorksModal.classList.add("is-hidden");
  });

  elements.howItWorksModal.addEventListener("click", (event) => {
    if (event.target === elements.howItWorksModal) {
      elements.howItWorksModal.classList.add("is-hidden");
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !elements.howItWorksModal.classList.contains("is-hidden")) {
      elements.howItWorksModal.classList.add("is-hidden");
    }
  });
}

setupEventListeners();
renderAll();
