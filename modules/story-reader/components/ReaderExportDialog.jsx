import React from "react";
import { Download, X } from "lucide-react";

export function ReaderExportDialog({ ui, androidDownload = false, selectedCount, fileName, onFileNameChange, preface, onPrefaceChange, loading = false, error = "", onConfirm, onClose }) {
  return <div className="reader-export-dialog-layer" role="presentation">
    <button type="button" className="reader-export-dialog-backdrop" aria-label={ui.close} onClick={onClose} />
    <section className="reader-export-dialog" role="dialog" aria-modal="true" aria-labelledby="reader-export-title">
      <header className="reader-export-dialog-heading">
        <div><strong id="reader-export-title">{ui.exportTitle}</strong><small>{ui.exportSelectedCount.replace("{count}", String(selectedCount))}</small></div>
        <button type="button" onClick={onClose} aria-label={ui.close}><X size={20} /></button>
      </header>
      <label className="reader-export-field"><span>{ui.exportFileName}</span><input value={fileName} onChange={(event) => onFileNameChange(event.target.value)} maxLength={100} /></label>
      <label className="reader-export-field"><span>{ui.exportPreface}</span><textarea value={preface} onChange={(event) => onPrefaceChange(event.target.value)} rows={5} placeholder={ui.exportPrefaceHint} /></label>
      {error && <p className="reader-export-error" role="alert">{error}</p>}
      <footer className="reader-export-dialog-actions">
        <button type="button" className="reader-export-cancel" onClick={onClose} disabled={loading}>{ui.cancel}</button>
        <button type="button" className="reader-export-confirm" onClick={onConfirm} disabled={loading || selectedCount <= 0}><Download size={18} /><span>{loading ? ui.exporting : androidDownload ? ui.exportToDownloads : ui.exportSave}</span></button>
      </footer>
    </section>
  </div>;
}
