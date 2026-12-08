/**
 * Lightweight LiveSync Bootstrap
 *
 * Immediately hydrates any SSR base64 PDF <object> previews synchronously, then
 * defers importing Firebase Firestore and live DOM sync until the main thread is idle
 * so static public routes achieve zero critical-path Firebase JS overhead.
 */

function dataPdfUriToBlobUrl(dataUri: string): string {
  if (!dataUri.startsWith('data:application/pdf')) return dataUri;
  try {
    const commaIdx = dataUri.indexOf(',');
    if (commaIdx === -1) return dataUri;
    const base64Part = dataUri.slice(commaIdx + 1).replace(/\s+/g, '');
    if (!base64Part) return dataUri;
    const byteChars = atob(base64Part);
    const byteNumbers = new Array(byteChars.length);
    for (let i = 0; i < byteChars.length; i++) {
      byteNumbers[i] = byteChars.charCodeAt(i);
    }
    return URL.createObjectURL(new Blob([new Uint8Array(byteNumbers)], { type: 'application/pdf' }));
  } catch {
    return dataUri;
  }
}

function upgradeSsrPdfPreview() {
  const pdfSection = document.querySelector<HTMLElement>('.pdf-preview-section');
  const obj = pdfSection?.querySelector<HTMLObjectElement>('object.pdf-object');
  const objData = obj?.getAttribute('data') || '';
  if (!pdfSection || !obj || !objData.startsWith('data:application/pdf')) return;
  if (obj.getAttribute('data-raw-pdf') === objData) return;

  obj.setAttribute('data-raw-pdf', objData);
  const blobUrl = dataPdfUriToBlobUrl(objData);
  if (blobUrl.startsWith('blob:')) {
    obj.setAttribute('data-blob-url', blobUrl);
  }
  const iframe = pdfSection.querySelector<HTMLIFrameElement>('iframe.pdf-iframe');
  obj.setAttribute('data', blobUrl);
  if (iframe) iframe.setAttribute('src', blobUrl);
}

function scheduleCoreSync() {
  if (typeof window === 'undefined') return;
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  if (pathname.startsWith('/admin')) return;

  upgradeSsrPdfPreview();

  const loadCore = () => {
    void import('./live-sync-core.ts').then((m) => m.runLiveSync());
  };

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(loadCore, { timeout: 250 });
  } else {
    window.setTimeout(loadCore, 30);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleCoreSync, { once: true });
  } else {
    scheduleCoreSync();
  }
}
