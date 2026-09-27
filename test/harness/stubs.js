/**
 * Test stubs for platform APIs that can't run for real in automation.
 *
 *   await withClipboard({ writeText, exec }, async () => { … })
 *     writeText: async (text) => void | throws   (navigator.clipboard.writeText)
 *                pass `null` to simulate a missing Clipboard API
 *     exec:      (cmd) => boolean                 (document.execCommand fallback)
 *   Returns fn's result; always restores the originals.
 *
 *   recordingClipboard() → { writeText, texts }  a writeText that records
 */
export async function withClipboard({ writeText, exec } = {}, fn) {
  const desc = Object.getOwnPropertyDescriptor(Navigator.prototype, 'clipboard');
  const origExec = document.execCommand;
  const clipboard = writeText === null ? undefined : { writeText: writeText || (async () => {}) };
  Object.defineProperty(navigator, 'clipboard', { configurable: true, get: () => clipboard });
  if (exec) document.execCommand = exec;
  try { return await fn(); } finally {
    delete navigator.clipboard;
    if (desc) Object.defineProperty(Navigator.prototype, 'clipboard', desc);
    document.execCommand = origExec;
  }
}

export function recordingClipboard() {
  const texts = [];
  return { texts, writeText: async t => { texts.push(t); } };
}
