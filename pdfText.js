// Reads the text out of a PDF with pdf.js, which runs in a hidden WebView (it needs a browser engine).
// Render <PdfHost /> once; readPdfText() hands it a file and resolves with the text, pages joined by newlines.
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { PDFJS, PDFJS_WORKER } from './pdfjsAssets';

const CHUNK = 512 * 1024; // base64 characters sent into the WebView per call

// Inside the page: collect the base64 chunks, then read page by page and post the text back in pieces.
const PAGE = `<!doctype html><meta charset="utf-8"><body>
<script>${PDFJS.replace(/<\/script/gi, '<\\/script')}</script>
<script id="worker" type="text/plain">${PDFJS_WORKER.replace(/<\/script/gi, '<\\/script')}</script>
<script>
  const lib = globalThis.pdfjsLib || globalThis['pdfjs-dist/build/pdf'];
  lib.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([document.getElementById('worker').textContent], { type: 'text/javascript' }));
  const send = (m) => window.ReactNativeWebView.postMessage(JSON.stringify(m));
  let parts = [];
  window.addChunk = (s) => { parts.push(s); };
  window.readPdf = async () => {
    try {
      const bin = atob(parts.join('')); parts = [];
      const data = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
      const doc = await lib.getDocument({ data, disableFontFace: true, isEvalSupported: false }).promise;
      let text = '';
      for (let p = 1; p <= doc.numPages; p++) {
        const content = await (await doc.getPage(p)).getTextContent();
        text += content.items.map((it) => it.str + (it.hasEOL ? '\\n' : ' ')).join('') + '\\f\\n';
        if (p % 25 === 0 || p === doc.numPages) { send({ type: 'text', text, page: p, pages: doc.numPages }); text = ''; }
      }
      send({ type: 'done' });
    } catch (e) {
      send({ type: 'error', message: String(e && e.message || e) });
    }
  };
  send({ type: 'ready' });
</script></body>`;

let open = null;

export function readPdfText(base64, onProgress) {
  if (!open) return Promise.reject(new Error('The PDF reader is not ready. Try again.'));
  return new Promise((resolve, reject) => open({ base64, onProgress, resolve, reject }));
}

export function PdfHost() {
  const [job, setJob] = useState(null);
  const web = useRef(null);
  const text = useRef([]);
  useEffect(() => { open = setJob; return () => { open = null; }; }, []);
  if (!job) return null;
  const end = (fn) => { setJob(null); fn(); };
  const onMessage = (e) => {
    const m = JSON.parse(e.nativeEvent.data);
    if (m.type === 'ready') {
      text.current = [];
      for (let i = 0; i < job.base64.length; i += CHUNK) web.current?.injectJavaScript(`addChunk(${JSON.stringify(job.base64.slice(i, i + CHUNK))});true;`);
      web.current?.injectJavaScript('readPdf();true;');
    } else if (m.type === 'text') {
      text.current.push(m.text);
      job.onProgress?.(m.page, m.pages);
    } else if (m.type === 'done') end(() => job.resolve(text.current.join('')));
    else if (m.type === 'error') end(() => job.reject(new Error(`This PDF could not be read: ${m.message}`)));
  };
  return (
    <View style={{ width: 0, height: 0, overflow: 'hidden' }}>
      <WebView ref={web} source={{ html: PAGE }} originWhitelist={['*']} javaScriptEnabled onMessage={onMessage}
        onError={() => end(() => job.reject(new Error('The PDF reader could not start.')))} />
    </View>
  );
}
