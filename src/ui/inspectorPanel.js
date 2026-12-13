const INITIAL_SHINGLE_LIMIT = 150;

export function renderInspectorPanel(container, pair) {
  container.replaceChildren();

  if (!pair) {
    const empty = document.createElement("p");
    empty.className = "empty-hint";
    empty.textContent =
      "Klik salah satu hasil di atas untuk melihat bagian teks yang sama.";
    container.appendChild(empty);
    return;
  }

  const header = document.createElement("div");
  header.className = "inspector-header";

  const title = document.createElement("h3");
  title.className = "inspector-title";
  title.textContent = `${pair.leftName} vs ${pair.rightName}`;

  const summary = document.createElement("div");
  summary.className = "inspector-meta";
  summary.textContent =
    `Jaccard: ${(pair.jaccardSimilarity * 100).toFixed(2)}% | ` +
    `MinHash: ${(pair.estimatedSimilarity * 100).toFixed(2)}% | ` +
    `Kalimat Sama: ${pair.sharedSentenceCount ?? 0} | ` +
    `Shingle A: ${pair.leftShingleCount} | ` +
    `Shingle B: ${pair.rightShingleCount} | ` +
    `Irisan: ${pair.intersectionCount}`;

  header.append(title, summary);

  const sentencesSection = document.createElement("div");
  sentencesSection.className = "inspector-section";

  const sentencesTitle = document.createElement("h4");
  sentencesTitle.className = "inspector-subtitle";
  sentencesTitle.textContent = `Kalimat Sama (${pair.sharedSentenceCount ?? 0})`;
  sentencesSection.appendChild(sentencesTitle);

  if (pair.sharedSentences && pair.sharedSentences.length > 0) {
    const sentenceList = document.createElement("ul");
    sentenceList.className = "sentence-list";
    const previewBox = document.createElement("div");
    previewBox.className = "sentence-preview is-hidden";

    let activeSentence = null;

    function renderHighlightedText(containerEl, rawText, targetNormalized) {
      containerEl.replaceChildren();
      if (!rawText) {
        containerEl.textContent = "-";
        return;
      }

      const words = targetNormalized.split(" ").filter(Boolean);
      const pattern = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[\\s\\p{P}\\p{S}]+");
      const regex = new RegExp(`(${pattern})`, "iu");
      const match = rawText.match(regex);

      if (!match || match.index === undefined) {
        containerEl.textContent = rawText;
        return;
      }

      const contextRadius = 50;
      const start = Math.max(0, match.index - contextRadius);
      const end = Math.min(rawText.length, match.index + match[0].length + contextRadius);

      const prefix = start > 0 ? "..." : "";
      const suffix = end < rawText.length ? "..." : "";
      const before = prefix + rawText.slice(start, match.index);
      const matched = rawText.slice(match.index, match.index + match[0].length);
      const after = rawText.slice(match.index + match[0].length, end) + suffix;

      const mark = document.createElement("mark");
      mark.className = "highlight-match";
      mark.textContent = matched;

      containerEl.append(
        document.createTextNode(before),
        mark,
        document.createTextNode(after)
      );
    }

    function updatePreview(sentenceEntry, itemEl) {
      sentenceList.querySelectorAll(".sentence-item").forEach((el) => {
        el.classList.remove("is-active");
      });

      if (activeSentence === sentenceEntry) {
        activeSentence = null;
        previewBox.classList.add("is-hidden");
        previewBox.replaceChildren();
        return;
      }

      activeSentence = sentenceEntry;
      itemEl.classList.add("is-active");

      const [leftTarget, rightTarget] = sentenceEntry.includes(" ≈ ")
        ? sentenceEntry.split(" ≈ ")
        : [sentenceEntry, sentenceEntry];

      previewBox.replaceChildren();
      previewBox.classList.remove("is-hidden");

      const colA = document.createElement("div");
      colA.className = "preview-col";
      const labelA = document.createElement("div");
      labelA.className = "preview-label";
      labelA.textContent = pair.leftName;
      const bodyA = document.createElement("div");
      bodyA.className = "preview-body";
      renderHighlightedText(bodyA, pair.leftContent, leftTarget);
      colA.append(labelA, bodyA);

      const colB = document.createElement("div");
      colB.className = "preview-col";
      const labelB = document.createElement("div");
      labelB.className = "preview-label";
      labelB.textContent = pair.rightName;
      const bodyB = document.createElement("div");
      bodyB.className = "preview-body";
      renderHighlightedText(bodyB, pair.rightContent, rightTarget);
      colB.append(labelB, bodyB);

      previewBox.append(colA, colB);
    }

    for (const sentence of pair.sharedSentences) {
      const li = document.createElement("li");
      li.className = "sentence-item is-clickable";
      li.textContent = sentence;
      li.title = "Klik untuk melihat perbandingan pada kedua dokumen";
      li.addEventListener("click", () => updatePreview(sentence, li));
      sentenceList.appendChild(li);
    }
    sentencesSection.append(sentenceList, previewBox);
  } else {
    const noSentence = document.createElement("p");
    noSentence.className = "empty-hint";
    noSentence.textContent = "Tidak ada kalimat utuh yang persis sama.";
    sentencesSection.appendChild(noSentence);
  }

  const shinglesTitle = document.createElement("h4");
  shinglesTitle.className = "inspector-subtitle";
  shinglesTitle.textContent = `Potongan Teks Beririsan (${pair.intersectionCount})`;

  const filterRow = document.createElement("div");
  filterRow.className = "inspector-filter";

  const filterInput = document.createElement("input");
  filterInput.type = "search";
  filterInput.className = "input";
  filterInput.placeholder = "Saring potongan teks (shingles) yang beririsan...";
  filterRow.appendChild(filterInput);

  const shingleContainer = document.createElement("div");
  shingleContainer.className = "shingle-list";

  let showAll = false;

  function updateShingleList() {
    const query = filterInput.value.trim().toLowerCase();
    const filtered = query
      ? pair.sharedShingles.filter((item) => item.includes(query))
      : pair.sharedShingles;

    shingleContainer.replaceChildren();

    if (filtered.length === 0) {
      const noMatch = document.createElement("p");
      noMatch.className = "empty-hint";
      noMatch.textContent = "Tidak ada shingle beririsan yang cocok dengan pencarian.";
      shingleContainer.appendChild(noMatch);
      return;
    }

    const visibleItems = showAll ? filtered : filtered.slice(0, INITIAL_SHINGLE_LIMIT);

    for (const shingle of visibleItems) {
      const tag = document.createElement("span");
      tag.className = "shingle-chip";
      tag.textContent = shingle;
      shingleContainer.appendChild(tag);
    }

    if (!showAll && filtered.length > INITIAL_SHINGLE_LIMIT) {
      const showMoreBtn = document.createElement("button");
      showMoreBtn.type = "button";
      showMoreBtn.className = "btn btn-secondary btn-small";
      showMoreBtn.textContent = `Tampilkan semua (${filtered.length} shingles)`;
      showMoreBtn.addEventListener("click", () => {
        showAll = true;
        updateShingleList();
      });
      shingleContainer.appendChild(showMoreBtn);
    }
  }

  filterInput.addEventListener("input", () => {
    showAll = false;
    updateShingleList();
  });

  updateShingleList();
  container.append(header, sentencesSection, shinglesTitle, filterRow, shingleContainer);
}
