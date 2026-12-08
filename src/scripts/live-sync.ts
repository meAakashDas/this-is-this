/**
 * Lightweight Runtime Bootstrap
 *
 * 1. Hydrates SSR base64 PDF previews synchronously and binds the lightweight
 *    click-to-play YouTube poster facade handler (<0.5 KB, zero external iframe JS on load).
 * 2. Defers loading Firebase Firestore and live DOM sync until AFTER window load +
 *    idle callback so initial LCP and fonts suffer zero main-thread or network contention.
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

function bindYouTubeFacades() {
  if (typeof window === 'undefined') return;
  const win = window as unknown as { __ytFacadeBound?: boolean };
  if (win.__ytFacadeBound) return;
  win.__ytFacadeBound = true;

  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const btn = target?.closest<HTMLButtonElement>('[data-youtube-facade]');
    if (!btn) return;

    const embedUrl = btn.getAttribute('data-embed-url');
    if (!embedUrl || !embedUrl.startsWith('https://www.youtube-nocookie.com/embed/')) return;
    const title = btn.getAttribute('data-video-title') || 'Embedded YouTube Video';

    const iframe = document.createElement('iframe');
    iframe.src = embedUrl;
    iframe.title = title;
    iframe.allow =
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.className = 'absolute inset-0 w-full h-full border-0';
    iframe.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;';

    btn.replaceWith(iframe);
  });
}

function scheduleCoreSync() {
  if (typeof window === 'undefined') return;
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  bindYouTubeFacades();
  if (pathname.startsWith('/admin')) return;

  upgradeSsrPdfPreview();

  const loadCore = () => {
    void import('./live-sync-core.ts').then((m) => m.runLiveSync());
  };

  const triggerWhenIdle = () => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(loadCore, { timeout: 1200 });
    } else {
      window.setTimeout(loadCore, 300);
    }
  };

  if (document.readyState === 'complete') {
    triggerWhenIdle();
  } else {
    window.addEventListener('load', triggerWhenIdle, { once: true });
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', scheduleCoreSync, { once: true });
  } else {
    scheduleCoreSync();
  }
}
