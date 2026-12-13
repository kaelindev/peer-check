function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(
    units.length - 1,
    Math.floor(Math.log(bytes) / Math.log(1024))
  );
  const value = bytes / Math.pow(1024, index);
  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function renderFileList(container, documents, onRemove) {
  container.replaceChildren();

  if (documents.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-hint";
    empty.textContent = "Belum ada file yang dipilih.";
    container.appendChild(empty);
    return;
  }

  const list = document.createElement("ul");
  list.className = "file-list";

  documents.forEach((doc, index) => {
    const item = document.createElement("li");
    item.className = "file-item";

    const info = document.createElement("div");
    info.className = "file-info";

    const badge = document.createElement("span");
    badge.className = "file-badge";
    badge.textContent = doc.extension.toUpperCase();

    const name = document.createElement("span");
    name.className = "file-name";
    name.textContent = doc.name;
    name.title = doc.name;

    const size = document.createElement("span");
    size.className = "file-size";
    size.textContent = formatBytes(doc.size);

    info.append(badge, name, size);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn-icon";
    removeBtn.setAttribute("aria-label", `Hapus ${doc.name}`);
    removeBtn.innerHTML =
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    removeBtn.addEventListener("click", () => onRemove(index));

    item.append(info, removeBtn);
    list.appendChild(item);
  });

  container.appendChild(list);
}
