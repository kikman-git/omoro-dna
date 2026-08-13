// A one-page PDF wrapping the poster bitmap. Hand-written rather than pulled from a
// library: the page is a single image, so there is no text to lay out and no font to
// embed — which is the part that would otherwise need a real PDF toolchain, since the
// copy is Japanese and would want a subset CID font.
//
// The image goes in as DCTDecode, which is the JPEG bytes verbatim: canvas.toBlob emits
// baseline JPEG, and that is exactly what the filter expects.

const A4_WIDTH = 595.28;

const latin1 = (value) => {
  const out = new Uint8Array(value.length);
  for (let i = 0; i < value.length; i++) out[i] = value.charCodeAt(i) & 0xff;
  return out;
};

// PDF text strings are PDFDocEncoding unless they open with a UTF-16BE byte-order mark,
// which the Japanese title needs. Hex avoids escaping entirely.
function utf16Hex(value) {
  let hex = 'FEFF';
  for (const char of value) {
    const code = char.codePointAt(0);
    if (code > 0xffff) {
      const rest = code - 0x10000;
      hex += (0xd800 + (rest >> 10)).toString(16).padStart(4, '0');
      hex += (0xdc00 + (rest & 0x3ff)).toString(16).padStart(4, '0');
    } else {
      hex += code.toString(16).padStart(4, '0');
    }
  }
  return `<${hex.toUpperCase()}>`;
}

export async function canvasToPdf(canvas, { title = '', author = '' } = {}) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
  const jpeg = new Uint8Array(await blob.arrayBuffer());

  const pageWidth = A4_WIDTH;
  const pageHeight = Math.round((pageWidth * canvas.height) / canvas.width * 100) / 100;

  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (part) => {
    const data = typeof part === 'string' ? latin1(part) : part;
    chunks.push(data);
    length += data.length;
  };
  const startObject = (n) => { offsets[n] = length; };

  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  startObject(1);
  push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  startObject(2);
  push('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  startObject(3);
  push(
    '3 0 obj\n<< /Type /Page /Parent 2 0 R '
    + `/MediaBox [0 0 ${pageWidth} ${pageHeight}] `
    + '/Resources << /XObject << /Im0 4 0 R >> >> '
    + '/Contents 5 0 R >>\nendobj\n'
  );

  startObject(4);
  push(
    '4 0 obj\n<< /Type /XObject /Subtype /Image '
    + `/Width ${canvas.width} /Height ${canvas.height} `
    + `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`
  );
  push(jpeg);
  push('\nendstream\nendobj\n');

  // The image is drawn to fill the page: scale to the media box, origin bottom-left.
  const content = `q\n${pageWidth} 0 0 ${pageHeight} 0 0 cm\n/Im0 Do\nQ\n`;
  startObject(5);
  push(`5 0 obj\n<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

  startObject(6);
  push(`6 0 obj\n<< /Title ${utf16Hex(title)} /Creator ${utf16Hex(author)} >>\nendobj\n`);

  const xrefAt = length;
  const entry = (offset) => `${String(offset).padStart(10, '0')} 00000 n \n`;
  push(`xref\n0 7\n0000000000 65535 f \n${offsets.slice(1, 7).map(entry).join('')}`);
  push(`trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xrefAt}\n%%EOF\n`);

  return new Blob(chunks, { type: 'application/pdf' });
}
