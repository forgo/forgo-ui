/**
 * <option> children as data — the one parser for every component that takes
 * its choices from markup (select family, combobox, segmented, radio-group,
 * slider ticks, color palettes).
 *
 *   readOptions(host, { direct }) → [{ value, label, disabled, selected, description, keywords, intent, color, icon, group, el }]
 *     label: the `label` attribute, else the trimmed text, else the value
 *     selected: the `selected` attribute (authored default)
 *     keywords: other words it's found by, in a field that searches
 *     intent, color: for its pill, once chosen
 *     icon: the name of an icon to show with it
 *     group: its <optgroup>'s label ('' without one)
 *     direct: only child options (default: any descendant, e.g. in <optgroup>)
 *   observeOptions(host, onChange) → stop()   batched (one call per microtask)
 *   splitList('a, b, rgb(1, 2, 3)') → ['a', 'b', 'rgb(1, 2, 3)']
 *     comma lists for attributes like values / palette; commas inside
 *     parentheses don't split, blanks are dropped
 */
export function readOptions(host, { direct = false } = {}) {
  const list = host.querySelectorAll(direct ? ':scope > option' : 'option');
  return [...list].map(el => {
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    return {
      value: el.value,
      label: el.getAttribute('label') || text || el.value,
      disabled: el.disabled || (el.parentElement?.localName === 'optgroup' && el.parentElement.disabled),
      selected: el.hasAttribute('selected'),
      description: el.getAttribute('description') || '',
      keywords: el.getAttribute('keywords') || '',
      intent: el.getAttribute('intent') || '',
      color: el.getAttribute('color') || '',
      icon: el.getAttribute('icon') || '',
      group: el.parentElement?.localName === 'optgroup' ? el.parentElement.label : '',
      el,
    };
  });
}

export function observeOptions(host, onChange) {
  let queued = false;
  const mo = new MutationObserver(records => {
    const relevant = records.some(r => r.type !== 'attributes' || r.target.localName === 'option');
    if (!relevant || queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; onChange(); });
  });
  mo.observe(host, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ['value', 'label', 'disabled', 'selected', 'description', 'keywords', 'intent', 'color', 'icon', 'shortcut', 'list', 'href'],
  });
  return () => mo.disconnect();
}

export function splitList(s) {
  return String(s ?? '').split(/,(?![^(]*\))/).map(x => x.trim()).filter(Boolean);
}
