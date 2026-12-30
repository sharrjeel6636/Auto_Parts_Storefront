// Reads the first sheet of an .xlsx file, or a .csv file, into rows of text. Nothing is uploaded.

async function unzip(buffer) {
  const view = new DataView(buffer);
  let end = buffer.byteLength - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error('This is not an Excel file. Save it as .xlsx or .csv and try again.');
  const files = new Map();
  let at = view.getUint32(end + 16, true);
  for (let i = view.getUint16(end + 10, true); i > 0; i--) {
    const [method, size, nameLength, extra, comment, start] = [view.getUint16(at + 10, true), view.getUint32(at + 20, true), view.getUint16(at + 28, true), view.getUint16(at + 30, true), view.getUint16(at + 32, true), view.getUint32(at + 42, true)];
    files.set(new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength)), { method, size, start });
    at += 46 + nameLength + extra + comment;
  }
  return async (name) => {
    const file = files.get(name);
    if (!file) return null;
    const from = file.start + 30 + view.getUint16(file.start + 26, true) + view.getUint16(file.start + 28, true);
    const bytes = new Uint8Array(buffer, from, file.size);
    const stream = file.method === 0 ? new Blob([bytes]).stream() : new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new DOMParser().parseFromString(await new Response(stream).text(), 'application/xml');
  };
}

const all = (node, tag) => [...node.getElementsByTagNameNS('*', tag)];
const textOf = (node) => all(node, 't').filter((t) => t.parentNode.localName !== 'rPh').map((t) => t.textContent).join('');

async function readXlsx(buffer) {
  const open = await unzip(buffer);
  const [book, links, shared] = [await open('xl/workbook.xml'), await open('xl/_rels/workbook.xml.rels'), await open('xl/sharedStrings.xml')];
  const first = book && all(book, 'sheet')[0];
  const link = first && links && all(links, 'Relationship').find((r) => r.getAttribute('Id') === first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id'));
  const target = link?.getAttribute('Target') || 'worksheets/sheet1.xml';
  const sheet = await open(target.startsWith('/') ? target.slice(1) : `xl/${target}`);
  if (!sheet) throw new Error('No sheet was found in this file.');
  const strings = shared ? all(shared, 'si').map(textOf) : [];
  return all(sheet, 'row').map((row) => {
    const cells = [];
    for (const c of all(row, 'c')) {
      const letters = /^[A-Z]+/.exec(c.getAttribute('r') || '')?.[0];
      const column = letters ? [...letters].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : cells.length;
      const type = c.getAttribute('t');
      const value = all(c, 'v')[0]?.textContent ?? '';
      cells[column] = type === 's' ? strings[Number(value)] ?? '' : type === 'inlineStr' ? textOf(c) : type === 'e' ? '' : value;
    }
    return Array.from(cells, (v) => v ?? '');
  });
}

export function readCsv(text) {
  const body = text.replace(/^\uFEFF/, '');
  const line = body.split(/\r?\n/, 1)[0];
  const split = [',', ';', '\t'].sort((a, b) => line.split(b).length - line.split(a).length)[0];
  const rows = [[]];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quoted) {
      if (ch === '"' && body[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === split) { rows.at(-1).push(cell); cell = ''; } else if (ch === '\n') { rows.at(-1).push(cell.replace(/\r$/, '')); cell = ''; rows.push([]); } else cell += ch;
  }
  rows.at(-1).push(cell.replace(/\r$/, ''));
  return rows;
}

export async function readSheet(file) {
  if (/\.xls$/i.test(file.name)) throw new Error('This is an old Excel file. Open it, choose “Save as”, pick .xlsx, and try again.');
  const rows = /\.xlsx$/i.test(file.name) ? await readXlsx(await file.arrayBuffer()) : readCsv(await file.text());
  return rows.filter((r) => r.some((v) => String(v).trim()));
}
