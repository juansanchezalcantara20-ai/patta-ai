/**
 * Extracts the text layer of a PDF entirely in the browser (pdf.js, self-hosted worker).
 * Scanned PDFs (images without a text layer) yield little or no text: there is no OCR.
 */
export async function extractPdfText(file: Blob, maxPages = 30): Promise<{ text: string; pages: number }> {
  const pdfjs = await import('pdfjs-dist');
  const worker = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), useSystemFonts: true });
  const doc = await task.promise;
  const parts: string[] = [];
  const n = Math.min(doc.numPages, maxPages);
  for (let i = 1; i <= n; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    let line = '';
    for (const it of content.items) {
      if (!('str' in it)) continue;
      line += it.str + (it.hasEOL ? '\n' : ' ');
    }
    parts.push(line);
  }
  const pages = doc.numPages;
  await task.destroy();
  return { text: parts.join('\n'), pages };
}
