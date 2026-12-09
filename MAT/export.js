// The filenames in the archive are ASCII. Images are already compressed.
const crcTable = Uint32Array.from({length: 256}, (_, value) => {
  for (let bit = 0; bit < 8; bit++) {
    value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  }
  return value >>> 0;
});

function createArchive(files) {
  const local = [], central = [];
  let offset = 0, centralSize = 0;
  for (const [path, bytes] of files) {
    const name = new TextEncoder().encode(path);
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
    const header = new Uint8Array(30 + name.length);
    const h = new DataView(header.buffer);
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(12, 33, true); // 1980-01-01
    h.setUint32(14, ~crc, true);
    h.setUint32(18, bytes.length, true);
    h.setUint32(22, bytes.length, true);
    h.setUint16(26, name.length, true);
    header.set(name, 30);
    local.push(header, bytes);

    const entry = new Uint8Array(46 + name.length);
    const e = new DataView(entry.buffer);
    e.setUint32(0, 0x02014b50, true);
    e.setUint16(4, 20, true);
    entry.set(header.subarray(4, 28), 6);
    e.setUint32(42, offset, true);
    entry.set(name, 46);
    central.push(entry);
    centralSize += entry.length;
    offset += header.length + bytes.length;
  }
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, files.size, true);
  e.setUint16(10, files.size, true);
  e.setUint32(12, centralSize, true);
  e.setUint32(16, offset, true);
  return new Blob([...local, ...central, end], {type: 'application/zip'});
}

async function exportTasks(published, drafts) {
  const files = new Map(), converted = new Map(), data = {};
  const existing = new Set(Object.values(published).flat().map(row => row.image));
  for (const [date, rows] of Object.entries({...published, ...drafts})) {
    data[date] = [];
    for (const row of rows) {
      const copy = {...row};
      if (copy.image?.startsWith('data:')) {
        const source = copy.image;
        if (!converted.has(source)) {
          const match = /^data:image\/(png|jpeg|webp);base64,/i.exec(source);
          if (!match) throw Error('Neznámý formát obrázku.');
          const bytes = Uint8Array.from(atob(source.slice(match[0].length)), c => c.charCodeAt(0));
          const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
          const hash = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
          const ext = match[1].toLowerCase().replace('jpeg', 'jpg');
          const path = 'obrazky/' + hash + '.' + ext;
          converted.set(source, path);
          if (!existing.has(path)) files.set(path, bytes);
        }
        copy.image = converted.get(source);
      }
      data[date].push(copy);
    }
  }
  files.set('ulohy.js', new TextEncoder().encode('window.ULOHY = ' + JSON.stringify(data, null, 2) + ';\n'));
  return createArchive(files);
}
