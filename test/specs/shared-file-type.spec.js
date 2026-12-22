import { detect, sniff, matchesAccept, parseSize, checkFile, normalizeType, typeForExtension } from '../../src/shared/file-type.js';
import { suite } from '../harness/core.js';

const b = (...xs) => new Uint8Array(xs.flatMap(x => (typeof x === 'string' ? [...x].map(c => c.charCodeAt(0)) : [x])));
const PNG = b(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13);
const ZIP = b(0x50, 0x4b, 3, 4, 20, 0);
const file = (bytes, name, type = '') => new File([bytes], name, { type });

suite('shared/file-type', ({ test }) => {
  test('detect: magic bytes for common formats', async ({ expect }) => {
    const tar = new Uint8Array(512); tar.set(b('ustar'), 257);
    await expect(() => [
      detect(PNG), detect(b(0xff, 0xd8, 0xff, 0xe0)), detect(b('GIF89a')), detect(b('RIFF', 0, 0, 0, 0, 'WEBP')),
      detect(b('%PDF-1.7')), detect(ZIP), detect(b(0x1f, 0x8b, 8)), detect(tar), detect(b('ID3', 4)),
      detect(b('RIFF', 0, 0, 0, 0, 'WAVE')), detect(b(0, 0, 0, 0x20, 'ftypisom')), detect(b('wOF2')),
      detect(b('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg">')), detect(b('<!DOCTYPE html><p>')),
    ]).toEqual([
      'image/png', 'image/jpeg', 'image/gif', 'image/webp', 'application/pdf', 'application/zip', 'application/gzip',
      'application/x-tar', 'audio/mpeg', 'audio/wav', 'video/mp4', 'font/woff2', 'image/svg+xml', 'text/html',
    ]);
  });

  test('detect: unknown or empty content is null; plain text is not guessed', async ({ expect }) => {
    await expect(() => [detect(b('name,age\nada,36\n')), detect(b('# Title\n- item')), detect(new Uint8Array())]).toEqual([null, null, null]);
  });

  test('sniff reads a File', async ({ expect }) => {
    let got;
    sniff(file(PNG, 'x.bin')).then(t => { got = t; });
    await expect(() => got).toBe('image/png');
  });

  test('matchesAccept: extensions, exact types, wildcards, aliases', async ({ expect }) => {
    const m = (accept, name, type) => matchesAccept(accept, { name, type });
    await expect(() => [
      m('', 'a.anything', ''), m('.png', 'A.PNG', ''), m('.png', 'a.jpg', 'image/png'),
      m('image/*', 'a', 'image/webp'), m('image/*', 'a', 'video/mp4'), m('image/jpeg', 'a', 'image/jpg'),
      m('application/pdf, .zip', 'x.zip', ''), m('text/plain', 'x', 'text/plain;charset=utf-8'),
    ]).toEqual([true, true, false, true, false, true, true, true]);
  });

  test('parseSize and helpers', async ({ expect }) => {
    await expect(() => [parseSize('5MB'), parseSize('1.5 kb'), parseSize('2KiB'), parseSize('2048'), parseSize(''), parseSize('lots')])
      .toEqual([5e6, 1500, 2048, 2048, Infinity, Infinity]);
    await expect(() => [normalizeType('Image/JPG'), typeForExtension('a.tar.gz'), typeForExtension('noext')]).toEqual(['image/jpeg', 'application/gzip', '']);
  });

  test('checkFile: content beats the name — a zip called .png is rejected', async ({ expect }) => {
    const out = {};
    checkFile(file(ZIP, 'photo.png', 'image/png'), { accept: 'image/png,.png' }).then(r => { out.fake = r; });
    checkFile(file(PNG, 'photo.png', ''), { accept: 'image/png' }).then(r => { out.real = r; });
    checkFile(file(ZIP, 'photo.png', 'image/png'), { accept: 'application/zip' }).then(r => { out.asZip = r; });
    await expect(() => out.fake).toEqual({ ok: false, type: 'application/zip', reason: 'type' });
    await expect(() => out.real).toEqual({ ok: true, type: 'image/png' });
    await expect(() => out.asZip?.ok).toBe(true);
  });

  test('checkFile: containers with their own extension keep the declared type (.docx is a zip)', async ({ expect }) => {
    const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    let r;
    checkFile(file(ZIP, 'report.docx', DOCX), { accept: `${DOCX},.docx` }).then(x => { r = x; });
    await expect(() => r).toEqual({ ok: true, type: DOCX });
  });

  test('checkFile: unknown content falls back to type and extension; size and empty', async ({ expect }) => {
    const out = {};
    checkFile(file(b('a,b\n1,2\n'), 'data.csv', 'text/csv'), { accept: '.csv' }).then(r => { out.csv = r; });
    checkFile(file(PNG, 'big.png'), { accept: 'image/*', maxSize: 4 }).then(r => { out.big = r; });
    checkFile(file(new Uint8Array(), 'empty.txt'), {}).then(r => { out.empty = r; });
    checkFile(file(ZIP, 'photo.png', 'image/png'), { accept: 'image/png', sniff: false }).then(r => { out.trusting = r; });
    await expect(() => out.csv).toEqual({ ok: true, type: 'text/csv' });
    await expect(() => out.big?.reason).toBe('size');
    await expect(() => out.empty?.reason).toBe('empty');
    await expect(() => out.trusting?.ok).toBe(true);
  });
});
