import { COUNTRIES, callingCode, examplePhone, formatPhone, groupPhone, placeCaret, readPhone } from '../../src/shared/phone.js';
import { suite } from '../harness/core.js';
import { EXAMPLES } from '../fixtures/phone-examples.js';

const e164 = (text, country) => readPhone(text, { country }).e164;
const typed = (text, country) => [...text].reduce((now, c) => groupPhone(now + c, { country }), '');

suite('shared/phone', ({ test, each }) => {
  test('every example number of every place is one, and survives being written and read again', async ({ expect }) => {
    const bad = [];
    for (const [place, code, kind, digits] of EXAMPLES) {
      const p = readPhone(`+${code}${digits}`, { country: place.length === 2 ? place : null });
      if (p.error && digits !== '3101234') bad.push(`${place} ${kind} ${digits}: ${p.error}`);             // Canada's 310-1234 has no area code
      if (p.country.length !== 2) continue;
      for (const how of ['national', 'international', 'e164', 'uri']) { const said = formatPhone(p, how); if (e164(said, p.country) !== p.e164) bad.push(`${place} ${kind} ${how}: ${said} is read as ${e164(said, p.country)}, not ${p.e164}`); }
      const split = formatPhone(p).replace(`+${p.code} `, '');
      if (e164(split, p.country) !== p.e164) bad.push(`${place} ${kind} without its code: ${split}`);
      const grouped = typed(digits, p.country);
      if (grouped.replace(/\D/g, '') !== digits) bad.push(`${place} ${kind} typed: ${grouped} lost some of ${digits}`);
    }
    await expect(bad.slice(0, 20)).toEqual([]);
  });

  each([
    ['020 7946 0958', 'GB', '+442079460958'], ['+44 (0)20 7946 0958', 'US', '+442079460958'], ['0044 20 7946 0958', 'FR', '+442079460958'],
    ['011 44 20 7946 0958', 'US', '+442079460958'], ['44 20 7946 0958', 'GB', '+442079460958'], ['1-800-FLOWERS', 'US', '+18003569377'],
    ['(415) 555-2671', 'US', '+14155552671'], ['415.555.2671', 'US', '+14155552671'], ['٠١٠٠١٢٣٤٥٦٧', 'EG', '+201001234567'], ['０９０ １２３４ ５６７８', 'JP', '+819012345678'],
    ['tel:+1-604-555-0100', 'GB', '+16045550100'], ['8 (912) 345-67-89', 'RU', '+79123456789'], ['06 6988 2019', 'IT', '+390669882019'],
    ['011 15 2345 6789', 'AR', '+5491123456789'], ['\u202a+44 20 7946 0958\u202c', null, '+442079460958'],
  ].map(([text, country, want]) => ({ text, country, want })), r => `reads ${r.text} (${r.country})`, async ({ expect }, r) => { await expect(e164(r.text, r.country)).toBe(r.want); });

  each([
    ['', 'GB', 'empty'], ['call me', 'GB', 'empty'], ['12', 'GB', 'too-short'], ['07400 12345', 'GB', 'too-short'], ['0891 234 5678', 'GB', null], ['07400 1234567', 'GB', 'too-long'], ['020 7946 09581234', 'GB', 'too-long'],
    ['+999 123 456', 'GB', 'unknown-code'], ['020 7946 0958', null, 'no-country'], ['0000000000', 'US', 'not-in-use'], ['020 7946 0958', 'GB', null],
  ].map(([text, country, want]) => ({ text, country, want })), r => `says what's wrong: "${r.text}" ${r.want}`, async ({ expect }, r) => { await expect(readPhone(r.text, { country: r.country }).error).toBe(r.want); });

  test('shared codes: how the number goes on says where, and yours stands where both fit', async ({ expect }) => {
    const where = (t, country) => readPhone(t, { country }).country;
    await expect(['+1 415 555 2671', '+1 604 555 0100', '+1 876 555 0123', '+7 912 345 67 89', '+7 701 234 5678', '+61 412 345 678', '+44 1481 256789', '+800 1234 5678'].map(t => where(t))).toEqual(['US', 'CA', 'JM', 'RU', 'KZ', 'AU', 'GG', '+800']);
    await expect([where('+358 412345678'), where('+358 412345678', 'AX'), where('0412345678', 'AX')]).toEqual(['FI', 'AX', 'AX']);
  });

  test('extensions, however they are written', async ({ expect }) => {
    for (const t of ['(415) 555-2671 ext. 12', '415 555 2671 x12', '415-555-2671 extension 12', '+14155552671;ext=12', '4155552671 #12']) await expect([t, readPhone(t, { country: 'US' }).e164, readPhone(t, { country: 'US' }).extension]).toEqual([t, '+14155552671', '12']);
    const p = readPhone('4155552671 x12', { country: 'US' });
    await expect([formatPhone(p), formatPhone(p, 'uri')]).toEqual(['+1 415-555-2671 ext. 12', 'tel:+14155552671;ext=12']);
  });

  each([
    ['4155552671', 'US', '(415) 555-2671'], ['02079460958', 'GB', '020 7946 0958'], ['0612345678', 'FR', '06 12 34 56 78'], ['+442079460958', 'US', '+44 20 7946 0958'],
    ['+4', 'US', '+4'], ['+', 'US', '+'], ['1-800-FLO', 'US', '1 800FLO'],
  ].map(([keys, country, want]) => ({ keys, country, want })), r => `groups while typing: ${r.keys} (${r.country})`, async ({ expect }, r) => { await expect(typed(r.keys, r.country)).toBe(r.want); });

  test('the caret stays behind the digit it was behind', async ({ expect }) => {
    await expect([placeCaret('4155552671', 5, '(415) 555-2671'), placeCaret('41', 2, '41'), placeCaret('020 7946', 0, '020 7946'), placeCaret('+4420', 3, '+44 20')]).toEqual([8, 2, 0, 3]);
  });

  test('countries, codes and examples', async ({ expect }) => {
    await expect([COUNTRIES.length > 240, callingCode('GB'), callingCode('XX'), examplePhone('GB'), examplePhone('US', 'international'), examplePhone('XX')]).toEqual([true, 44, null, '07400 123456', '+1 201-555-0123', '']);
  });

  test('nonsense never throws', async ({ expect }) => {
    for (const t of [null, undefined, 0, {}, '+', '++', '+0', '+1', '00', '0', '😀', '9'.repeat(500), '(((', '*#06#', 'ext. 5']) for (const country of ['US', 'GB', 'AR', 'XX', null]) { const p = readPhone(t, { country }); formatPhone(p, 'national'); formatPhone(p); groupPhone(t, { country }); }
    await expect(readPhone('+44').error).toBe('too-short');
  });
});
