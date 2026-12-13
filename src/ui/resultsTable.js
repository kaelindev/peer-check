const HELP_ICON_SVG =
  '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';

const CHECK_CIRCLE_SVG =
  '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>';

function formatPercent(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function createTooltipButton(text) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tip";
  button.setAttribute("aria-label", "Penjelasan");
  button.setAttribute("data-tip", text);
  button.innerHTML = HELP_ICON_SVG;
  return button;
}

export function renderStats(container, stats) {
  container.replaceChildren();

  if (!stats) {
    return;
  }

  const metrics = [
    { label: "Total Dokumen", value: String(stats.totalDocuments) },
    {
      label: "Kandidat LSH",
      value: String(stats.candidatePairsCount),
      tip: "Pasangan yang dicurigai mirip oleh filter cepat."
    },
    { label: "Pasangan Mirip", value: String(stats.matchedPairsCount) },
    {
      label: "Perkiraan Duplikat",
      value: String(stats.duplicateDocumentCount),
      tip: "Jumlah dokumen yang isinya ganda atau mirip dokumen lain."
    },
    {
      label: "Pita LSH",
      value: `${stats.bands}b x ${stats.rows}r`,
      tip: "Pembagian fingerprint dokumen ke dalam band agar pencarian tetap cepat."
    }
  ];

  for (const metric of metrics) {
    const item = document.createElement("div");
    item.className = "metric-item";

    const head = document.createElement("div");
    head.className = "metric-head";

    const label = document.createElement("span");
    label.className = "metric-label";
    label.textContent = metric.label;
    head.appendChild(label);

    if (metric.tip) {
      head.appendChild(createTooltipButton(metric.tip));
    }

    const value = document.createElement("strong");
    value.className = "metric-value";
    value.textContent = metric.value;

    item.append(head, value);
    container.appendChild(item);
  }
}

export function renderResultsTable(container, pairs, selectedPairKey, onSelectPair) {
  container.replaceChildren();

  if (pairs.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state-ok";

    const icon = document.createElement("div");
    icon.className = "empty-state-icon";
    icon.innerHTML = CHECK_CIRCLE_SVG;

    const text = document.createElement("p");
    text.className = "empty-state-text";
    text.textContent =
      "Tidak ada pasangan dokumen yang mirip di atas threshold.";

    empty.append(icon, text);
    container.appendChild(empty);
    return;
  }

  const wrapper = document.createElement("div");
  wrapper.className = "table-wrapper";

  const table = document.createElement("table");
  table.className = "results-table";

  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");
  const headers = [
    { label: "Dokumen A" },
    { label: "Dokumen B" },
    {
      label: "Jaccard",
      tip: "Persentase kemiripan asli dari jumlah potongan teks yang sama."
    },
    {
      label: "MinHash",
      tip: "Tebakan cepat persentase kemiripan sebelum dihitung persis."
    },
    { label: "Kalimat Sama" },
    { label: "Irisan Shingle" }
  ];

  for (const header of headers) {
    const th = document.createElement("th");
    if (header.tip) {
      const wrap = document.createElement("span");
      wrap.className = "th-with-tip";
      wrap.append(document.createTextNode(header.label), createTooltipButton(header.tip));
      th.appendChild(wrap);
    } else {
      th.textContent = header.label;
    }
    headerRow.appendChild(th);
  }
  thead.appendChild(headerRow);

  const tbody = document.createElement("tbody");

  for (const pair of pairs) {
    const pairKey = `${pair.leftIndex}:${pair.rightIndex}`;
    const row = document.createElement("tr");
    row.className = getRowLevelClass(pair.jaccardSimilarity);
    if (pairKey === selectedPairKey) {
      row.classList.add("is-selected");
    }

    const cellLeft = document.createElement("td");
    const leftSpan = document.createElement("span");
    leftSpan.className = "doc-name-clamp";
    leftSpan.textContent = pair.leftName;
    cellLeft.title = pair.leftName;
    cellLeft.appendChild(leftSpan);

    const cellRight = document.createElement("td");
    const rightSpan = document.createElement("span");
    rightSpan.className = "doc-name-clamp";
    rightSpan.textContent = pair.rightName;
    cellRight.title = pair.rightName;
    cellRight.appendChild(rightSpan);

    const cellJaccard = document.createElement("td");
    const jaccardBadge = document.createElement("span");
    jaccardBadge.className = getSimilarityBadgeClass(pair.jaccardSimilarity);
    jaccardBadge.textContent = formatPercent(pair.jaccardSimilarity);
    cellJaccard.appendChild(jaccardBadge);

    const cellMinHash = document.createElement("td");
    cellMinHash.className = "num-cell";
    cellMinHash.textContent = formatPercent(pair.estimatedSimilarity);

    const cellSentences = document.createElement("td");
    cellSentences.className = "num-cell";
    cellSentences.textContent = String(pair.sharedSentenceCount ?? 0);

    const cellIntersection = document.createElement("td");
    cellIntersection.className = "num-cell";
    cellIntersection.textContent = `${pair.intersectionCount} / ${pair.unionCount}`;

    row.addEventListener("click", () => onSelectPair(pair));
    row.append(
      cellLeft,
      cellRight,
      cellJaccard,
      cellMinHash,
      cellSentences,
      cellIntersection
    );
    tbody.appendChild(row);
  }

  table.append(thead, tbody);
  wrapper.appendChild(table);
  container.appendChild(wrapper);
}

function getSimilarityBadgeClass(similarity) {
  if (similarity >= 0.8) {
    return "similarity-pill level-high";
  }
  if (similarity >= 0.5) {
    return "similarity-pill level-medium";
  }
  return "similarity-pill level-low";
}

function getRowLevelClass(similarity) {
  if (similarity >= 0.8) {
    return "row-high";
  }
  if (similarity >= 0.5) {
    return "row-medium";
  }
  return "row-low";
}
