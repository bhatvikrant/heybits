/** Writes a .zip without compressing: photos are already as small as they get, and the rest is small. */
const TABLE = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (const x of b) c = TABLE[(c ^ x) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function record(size: number, fields: [at: number, bytes: 2 | 4, value: number][]): DataView<ArrayBuffer> {
  const v = new DataView(new ArrayBuffer(size));
  for (const [at, bytes, value] of fields) if (bytes === 2) v.setUint16(at, value, true); else v.setUint32(at, value, true);
  return v;
}

export async function zip(files: { name: string; data: Blob }[], now = new Date()): Promise<Blob> {
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const parts: BlobPart[] = [];
  const index: BlobPart[] = [];
  let [at, indexSize] = [0, 0];
  for (const f of files) {
    const name = new TextEncoder().encode(f.name);
    const crc = crc32(new Uint8Array(await f.data.arrayBuffer()));
    const size = f.data.size;
    // 0x0800: names are UTF-8
    parts.push(record(30, [[0, 4, 0x04034b50], [4, 2, 20], [6, 2, 0x0800], [10, 2, time], [12, 2, date], [14, 4, crc], [18, 4, size], [22, 4, size], [26, 2, name.length]]), name, f.data);
    index.push(record(46, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], [8, 2, 0x0800], [12, 2, time], [14, 2, date], [16, 4, crc], [20, 4, size], [24, 4, size], [28, 2, name.length], [42, 4, at]]), name);
    at += 30 + name.length + size;
    indexSize += 46 + name.length;
  }
  const end = record(22, [[0, 4, 0x06054b50], [8, 2, files.length], [10, 2, files.length], [12, 4, indexSize], [16, 4, at]]);
  return new Blob([...parts, ...index, end], { type: "application/zip" });
}
