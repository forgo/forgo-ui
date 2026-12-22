/**
 * File type checks — what a file *is* (its first bytes), whether it matches
 * an `accept` list, and whether it passes size limits. Pure except sniff(),
 * which reads one 512-byte header per file.
 *
 *   await sniff(file)                        → 'image/png' | … | null (unknown)
 *   detect(bytes)                            → the same, from a Uint8Array header
 *   matchesAccept('image/*,.pdf', { name, type }) → boolean (HTML accept syntax)
 *   parseSize('5MB') → 5000000               (B, kB/KB, MB, GB; KiB/MiB/GiB)
 *   await checkFile(file, { accept, maxSize, sniff }) → { ok, type, reason? }
 *     reason: 'type' | 'size' | 'empty'
 *
 * Content beats claims: when the bytes identify a known format, that type
 * alone is checked against `accept` (so "photo.png" that is really a zip is
 * rejected). Unknown content (plain text, CSV, …) falls back to the browser's
 * type and the extension. Ported from ~/Code/ui FileDrop's detectors, reading
 * the header once instead of once per detector, and without the text
 * heuristics (CSS/CSV/Markdown guesses) that misfire on ordinary files.
 */

const HEADER = 512;
const ascii = (b, at, s) => [...s].every((c, i) => b[at + i] === c.charCodeAt(0));
const bytesAt = (b, at, sig) => sig.every((v, i) => v == null || b[at + i] === v);

/** Signatures: [type, extensions, test(bytes, text)]. Order matters only for overlaps. */
export const SIGNATURES = [
  ['image/png', ['png'], b => bytesAt(b, 0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
  ['image/jpeg', ['jpg', 'jpeg', 'jfif'], b => bytesAt(b, 0, [0xff, 0xd8, 0xff])],
  ['image/gif', ['gif'], b => ascii(b, 0, 'GIF87a') || ascii(b, 0, 'GIF89a')],
  ['image/webp', ['webp'], b => ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP')],
  ['image/avif', ['avif'], b => ascii(b, 4, 'ftypavif') || ascii(b, 4, 'ftypavis')],
  ['image/bmp', ['bmp'], b => ascii(b, 0, 'BM') && b.length > 14],
  ['image/vnd.microsoft.icon', ['ico'], b => bytesAt(b, 0, [0, 0, 1, 0])],
  ['image/tiff', ['tif', 'tiff'], b => bytesAt(b, 0, [0x49, 0x49, 0x2a, 0]) || bytesAt(b, 0, [0x4d, 0x4d, 0, 0x2a])],
  ['application/pdf', ['pdf'], b => ascii(b, 0, '%PDF-')],
  ['application/x-7z-compressed', ['7z'], b => bytesAt(b, 0, [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c])],
  ['application/gzip', ['gz', 'tgz'], b => bytesAt(b, 0, [0x1f, 0x8b])],
  ['application/vnd.rar', ['rar'], b => ascii(b, 0, 'Rar!\x1a\x07')],
  ['application/x-tar', ['tar'], b => ascii(b, 257, 'ustar')],
  ['application/zip', ['zip'], b => bytesAt(b, 0, [0x50, 0x4b]) && [3, 5, 7].includes(b[2])],
  ['audio/mpeg', ['mp3'], b => ascii(b, 0, 'ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)],
  ['audio/wav', ['wav'], b => ascii(b, 0, 'RIFF') && ascii(b, 8, 'WAVE')],
  ['audio/ogg', ['ogg', 'oga', 'opus'], b => ascii(b, 0, 'OggS')],
  ['audio/flac', ['flac'], b => ascii(b, 0, 'fLaC')],
  ['video/webm', ['webm', 'mkv'], b => bytesAt(b, 0, [0x1a, 0x45, 0xdf, 0xa3])],
  ['video/mp4', ['mp4', 'm4v', 'mov'], b => ascii(b, 4, 'ftyp')],
  ['font/woff', ['woff'], b => ascii(b, 0, 'wOFF')],
  ['font/woff2', ['woff2'], b => ascii(b, 0, 'wOF2')],
  ['font/otf', ['otf'], b => ascii(b, 0, 'OTTO')],
  ['font/ttf', ['ttf'], b => bytesAt(b, 0, [0, 1, 0, 0, 0])],
  ['image/svg+xml', ['svg'], (b, t) => /<svg[\s>]/i.test(t)],
  ['text/html', ['html', 'htm'], (b, t) => /^\s*(<!doctype\s+html|<html[\s>])/i.test(t)],
  ['application/xml', ['xml'], (b, t) => /^\s*<\?xml\s/.test(t)],
];

/* Different names for one type (browsers and OSes disagree). */
const ALIASES = {
  'image/jpg': 'image/jpeg', 'image/pjpeg': 'image/jpeg',
  'image/x-icon': 'image/vnd.microsoft.icon', 'image/ico': 'image/vnd.microsoft.icon',
  'application/x-zip-compressed': 'application/zip', 'application/x-zip': 'application/zip',
  'application/x-gzip': 'application/gzip', 'application/x-rar-compressed': 'application/vnd.rar',
  'audio/mp3': 'audio/mpeg', 'audio/x-wav': 'audio/wav', 'audio/wave': 'audio/wav', 'audio/x-flac': 'audio/flac',
  'text/xml': 'application/xml', 'application/x-font-woff': 'font/woff', 'application/font-woff': 'font/woff',
  'video/quicktime': 'video/mp4', 'video/x-matroska': 'video/webm',
};

export const normalizeType = t => {
  const base = String(t || '').split(';')[0].trim().toLowerCase();
  return ALIASES[base] || base;
};

const extOf = name => { const m = /\.([^./\\]+)$/.exec(String(name || '')); return m ? m[1].toLowerCase() : ''; };

/** The type a file's extension suggests, from SIGNATURES (else ''). */
export const typeForExtension = name => {
  const ext = extOf(name);
  return (ext && SIGNATURES.find(([, exts]) => exts.includes(ext))?.[0]) || '';
};

/**
 * @param {Uint8Array} bytes  the file's first bytes (512 is plenty)
 * @param {string} [name]     tried first: a signature matching the extension wins overlaps
 */
export function detect(bytes, name = '') {
  if (!bytes?.length) return null;
  const text = new TextDecoder().decode(bytes.subarray(0, HEADER));
  const ext = extOf(name);
  const order = ext ? [...SIGNATURES.filter(s => s[1].includes(ext)), ...SIGNATURES.filter(s => !s[1].includes(ext))] : SIGNATURES;
  for (const [type, , test] of order) if (test(bytes, text)) return type;
  return null;
}

export async function sniff(file) {
  const bytes = new Uint8Array(await file.slice(0, HEADER).arrayBuffer());
  return detect(bytes, file.name);
}

/** HTML `accept` semantics: ".ext", "type/sub", "type/*" (comma-separated, any match). Empty accepts all. */
export function matchesAccept(accept, { name = '', type = '' } = {}) {
  const tokens = String(accept || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!tokens.length) return true;
  const t = normalizeType(type), ext = extOf(name);
  return tokens.some(tok => {
    if (tok.startsWith('.')) return ext !== '' && tok.slice(1) === ext;
    const want = normalizeType(tok);
    if (want.endsWith('/*')) return t.startsWith(want.slice(0, -1));
    return t !== '' && want === t;
  });
}

const SIZE_UNITS = { b: 1, kb: 1e3, mb: 1e6, gb: 1e9, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3 };

/** '5MB' → 5000000, '1.5 GiB' → 1610612736, '2048' → 2048; unparseable → Infinity. */
export function parseSize(s) {
  if (s == null || s === '') return Infinity;
  const m = /^\s*([\d.]+)\s*([a-z]*)\s*$/i.exec(String(s));
  if (!m) return Infinity;
  const unit = SIZE_UNITS[(m[2] || 'b').toLowerCase()];
  return unit ? parseFloat(m[1]) * unit : Infinity;
}

/**
 * @param {File} file
 * @param {{ accept?: string, maxSize?: number, sniff?: boolean }} [opts]
 * @returns {Promise<{ ok: boolean, type: string, reason?: 'type'|'size'|'empty' }>}
 */
export async function checkFile(file, { accept = '', maxSize = Infinity, sniff: doSniff = true } = {}) {
  const extType = typeForExtension(file.name);
  const sniffed = doSniff && file.size ? await sniff(file) : null;
  /* Content is authoritative when the extension is one we know the bytes of
     (or absent). Unknown extensions over known containers — .docx / .xlsx
     are zips — keep the browser's type. */
  const authoritative = sniffed && (!extOf(file.name) || extType);
  const type = authoritative ? sniffed : normalizeType(file.type) || extType || sniffed || '';
  if (!file.size) return { ok: false, type, reason: 'empty' };
  if (file.size > maxSize) return { ok: false, type, reason: 'size' };
  /* an extension token only counts when the content agrees with it */
  const name = authoritative && extType !== sniffed ? '' : file.name;
  return matchesAccept(accept, { name, type }) ? { ok: true, type } : { ok: false, type, reason: 'type' };
}
