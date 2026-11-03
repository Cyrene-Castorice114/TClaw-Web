/* touch-ripple.js —— 触摸设备点击水波纹 */
(function () {
  'use strict';

  const isTouch =
    window.matchMedia('(pointer: coarse)').matches ||
    ('ontouchstart' in window) ||
    navigator.maxTouchPoints > 0;

  if (!isTouch) return;

  const MAX_ALIVE = 5;
  const SIZE      = 96;
  const MIN_GAP   = 40;

  let alive    = 0;
  let lastTime = 0;
  let layerEl  = null;

  function ensureLayer() {
    if (layerEl && layerEl.isConnected) return layerEl;
    layerEl = document.createElement('div');
    layerEl.className = 'touch-ripple-layer';
    layerEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layerEl);
    return layerEl;
  }

  function spawn(x, y) {
    if (alive >= MAX_ALIVE) return;

    const now = performance.now();
    if (now - lastTime < MIN_GAP) return;
    lastTime = now;

    const layer = ensureLayer();

    const el = document.createElement('span');
    el.className = 'touch-ripple';
    el.style.left   = x + 'px';
    el.style.top    = y + 'px';
    el.style.width  = SIZE + 'px';
    el.style.height = SIZE + 'px';

    el.addEventListener('animationend', function onEnd() {
      el.removeEventListener('animationend', onEnd);
      el.remove();
      alive--;
    }, { once: true });

    layer.appendChild(el);
    alive++;
  }

  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    if (e.isPrimary === false) return;
    spawn(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('pagehide', () => {
    if (layerEl && layerEl.isConnected) layerEl.remove();
    layerEl = null;
    alive = 0;
  });
})();