// Sunpatch Garden — mouse and keyboard. Clicking a plot applies the
// current tool; keys 1–4 pick a seed, Q/W/E pick a tool, Space waters
// the plot under the gardener, N ends the day. Key-up loss is handled
// by clearing held keys on blur, so the gardener never walks forever.

export function bindInput(canvas, handlers) {
  const held = new Set();

  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const y = (ev.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onCanvasClick(x, y);
  });

  canvas.addEventListener('mousemove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = (ev.clientX - rect.left) * (canvas.width / rect.width);
    const y = (ev.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onHover(x, y);
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const k = ev.key.toLowerCase();
    held.add(k);
    handlers.onKey(k, ev);
  });

  window.addEventListener('keyup', (ev) => {
    held.delete(ev.key.toLowerCase());
  });

  // A lost key-up (alt-tab, Cmd held) must never strand the gardener.
  window.addEventListener('blur', () => held.clear());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) held.clear();
  });

  return held;
}
