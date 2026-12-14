import { DOCUMENT, inject, Service } from '@angular/core';

/** Starts file downloads on the tablet through a temporary link (a seam for tests). */
@Service()
export class DownloadSink {
  private readonly document = inject(DOCUMENT);

  downloadUrl(url: string, fileName: string): void {
    const link = this.document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    this.document.body.appendChild(link);
    link.click();
    link.remove();
  }

  downloadBlob(blob: Blob, fileName: string): void {
    const url = URL.createObjectURL(blob);
    this.downloadUrl(url, fileName);
    // Keep the file available long enough for slow tablets to start the download.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}
