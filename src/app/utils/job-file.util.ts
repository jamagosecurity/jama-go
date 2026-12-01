/** Helpers for files attached to MOI jobs (admin editor and technician job view). */
/** Short type label shown on a file chip: PDF, DWG, XLSX, IMG… */
export function fileBadge(name: string): string {
  const ext = name.slice(name.lastIndexOf('.') + 1).toLowerCase();
  if (['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(ext)) return 'IMG';
  return ext.toUpperCase().slice(0, 4) || 'FILE';
}

export function fileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Shows a downloaded file: PDFs and photos open in the tab, anything else (DWG, Excel, Word) downloads with its name. */
export function openBlob(blob: Blob, doc: { fileName: string; contentType: string }, tab: Window | null): void {
  const typed = blob.type ? blob : new Blob([blob], { type: doc.contentType });
  const url = URL.createObjectURL(typed);
  const viewable = /^(application\/pdf|image\/)/.test(typed.type);
  if (viewable && tab) {
    tab.location.href = url;
  } else {
    tab?.close();
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
