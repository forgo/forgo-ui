/**
 * Link — a real <a> inside a component that can lead somewhere, as its host's attributes say.
 *
 *   syncLink(link, host, off)
 *       href, target and download come from the host. With target="_blank" the page it opens can't
 *       reach back. `off` (the host is disabled): it leads nowhere, and says that it's a link that's
 *       disabled, as <a> has no such state of its own.
 */
export function syncLink(link, host, off = false) {
  const set = (name, value) => (value == null ? link.removeAttribute(name) : link.setAttribute(name, value));
  const target = host.getAttribute('target');
  set('href', off ? null : host.getAttribute('href'));
  set('target', target);
  set('download', host.getAttribute('download'));
  set('rel', target === '_blank' ? 'noopener' : null);
  set('role', off ? 'link' : null);
  set('aria-disabled', off ? 'true' : null);
}
