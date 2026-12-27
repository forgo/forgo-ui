/**
 * Option queries — one pipeline for suggestion lists (combobox, select
 * family): match, rank and cap local options, or ask a caller's source (sync
 * or async) with debouncing and stale results dropped.
 *
 *   normalizeOptions(list)                 strings / { value, label?, disabled? } → { value, label, disabled }
 *   fold(text)                             lower-case, accents stripped ("Zürich" → "zurich")
 *   matchRange(label, query) → [start, end] | null   where query matches label (for highlighting)
 *   matchRank(option, foldedQuery) → 0 | 1 | 2 | -1
 *   filterOptions(options, query, { limit = Infinity, sort = 'relevance' }) → { items, total }
 *     a match: the label or value contains the query (case- and accent-insensitive)
 *     sort: 'relevance'  label starts with it, then a word starts with it, then contains;
 *                        ties keep the given order (an empty query keeps it all)
 *           'label'      alphabetical by label (locale-aware)
 *           'none'       the given order
 *
 *   const q = new OptionQuery({
 *     options: () => current,            // local options (used when there's no source)
 *     source,                            // optional (query, { signal, limit }) → options | Promise<options>
 *     limit, sort, debounce = 200,       // debounce applies to a source, not to local filtering
 *     onResult({ query, items, total, loading, error }),
 *   });
 *   add: true                             both: the local ones at once, the source's after them when they come
 *   q.run(query, { immediate })          // local: synchronous; source: debounced, the previous request aborted
 *   q.cancel()
 */
export function normalizeOptions(list) {
  return (list || []).map(o => (typeof o === 'string' || typeof o === 'number'
    ? { value: String(o), label: String(o), disabled: false }
    : { ...o, value: String(o.value), label: o.label != null ? String(o.label) : String(o.value), disabled: !!o.disabled }));
}

const MARKS = /\p{Diacritic}/gu;
export const fold = text => String(text).normalize('NFD').replace(MARKS, '').toLowerCase();

export function matchRange(label, query) {
  const q = fold(query).trim();
  if (!q) return null;
  /* fold char by char, remembering where each folded char came from */
  let folded = '';
  const from = [];
  let at = 0;
  for (const ch of String(label)) {
    const f = fold(ch);
    folded += f;
    for (let k = 0; k < f.length; k++) from.push(at);        // per code unit: an emoji is two
    at += ch.length;
  }
  const hit = folded.indexOf(q);
  if (hit < 0) return null;
  const end = hit + q.length < from.length ? from[hit + q.length] : String(label).length;
  return [from[hit], end];
}

/** How strongly an option matches folded text: 0 starts with it, 1 a word does, 1.5 its words' first letters ("so": Ship orders),
    2 contains it, 3 its `keywords` do or every word typed starts one of its own, -1 not at all. */
export function matchRank(option, q) {
  const label = fold(option.label);
  if (label.startsWith(q)) return 0;
  if (new RegExp(`(^|[^\\p{L}\\p{N}])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'u').test(label)) return 1;
  const words = label.match(/[\p{L}\p{N}]+/gu) ?? [];
  if (q.length > 1 && words.length > 1 && words.map(w => w[0]).join('').startsWith(q)) return 1.5;
  if (label.includes(q) || fold(option.value).includes(q)) return 2;
  const more = option.keywords ? fold(option.keywords) : '';
  if (more && ` ${more.replace(/[\s,]+/g, ' ')}`.includes(` ${q}`)) return 3;
  if (!q.includes(' ')) return -1;
  const known = [...words, ...(more.match(/[\p{L}\p{N}]+/gu) ?? [])];
  return q.split(/\s+/).every(part => known.some(w => w.startsWith(part))) ? 3 : -1;
}

export function filterOptions(options, query, { limit = Infinity, sort = 'relevance' } = {}) {
  const q = fold(query || '').trim();
  let items = options.map((o, i) => ({ o, i, r: q ? matchRank(o, q) : 0 })).filter(x => x.r >= 0);
  if (sort === 'relevance' && q) items.sort((a, b) => a.r - b.r || a.i - b.i);
  else if (sort === 'label') items.sort((a, b) => a.o.label.localeCompare(b.o.label) || a.i - b.i);
  const total = items.length;
  return { items: items.slice(0, Math.max(0, limit)).map(x => x.o), total };
}

export class OptionQuery {
  constructor({ options = () => [], source = null, limit = Infinity, sort = 'relevance', debounce = 200, add = false, onResult }) {
    Object.assign(this, { options, source, limit, sort, debounce, add, onResult });
    this._timer = 0;
    this._ctl = null;
  }

  run(query = '', { immediate = false } = {}) {
    this.cancel();
    this._local = { items: [], total: 0 };
    if (!this.source || this.add) {
      this._local = filterOptions(this.options(), query, { limit: this.limit, sort: this.sort });
      this.onResult({ query, ...this._local, loading: !!this.source, error: null });
      if (!this.source) return;
    }
    const go = () => this._ask(query);
    if (immediate || !this.debounce) go();
    else this._timer = setTimeout(go, this.debounce);
  }

  cancel() {
    clearTimeout(this._timer);
    this._timer = 0;
    this._ctl?.abort();
    this._ctl = null;
  }

  async _ask(query) {
    const ctl = this._ctl = new AbortController();
    let result;
    try {
      result = this.source(query, { signal: ctl.signal, limit: this.limit });
      if (result && typeof result.then === 'function') {
        if (!this.add) this.onResult({ query, items: [], total: 0, loading: true, error: null });
        result = await result;
      }
    } catch (error) {
      if (ctl.signal.aborted || error?.name === 'AbortError') return;
      this.onResult({ query, ...this._local, loading: false, error });
      return;
    }
    if (ctl.signal.aborted) return;                                           // a newer query superseded this one
    this._ctl = null;
    const { items, total } = this._local, mine = new Set(items.map(o => o.value)), all = normalizeOptions(result).filter(o => !mine.has(o.value));
    this.onResult({ query, items: [...items, ...all].slice(0, Math.max(0, this.limit)), total: total + all.length, loading: false, error: null });
  }
}
