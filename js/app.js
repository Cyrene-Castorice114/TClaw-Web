/* app.js —— 主入口 */

(function () {
  'use strict';

  if (typeof preloadAllIcons === 'function') {
    preloadAllIcons(iconQueue);
  }

  LoadState.phase = 'init';
  renderLoadingDetail();

  (async function loadAll() {

    await new Promise(r => setTimeout(r, 250));

    LoadState.phase = 'tasks';

    /* 背景图 */
    registerTask('__bg__', '加载背景图', {
      url: window.innerWidth < 1024 ? 'loliapi.com/acg/pe' : 'loliapi.com/acg/pc',
    });

    /* 图标 */
    iconQueue.forEach((item, i) => {
      let host = '';
      try {
        if (item.site.url && /^https?:\/\//i.test(item.site.url)) {
          host = new URL(item.site.url).hostname;
        }
      } catch (e) {}
      registerTask('icon_' + i, '图标 · ' + item.site.name, {
        url: host || item.site.url || '',
      });
    });

    const tasks = [];

    /* 背景图完成 */
    tasks.push((async () => {
      await Promise.race([
        window.__bgReady,
        new Promise(r => setTimeout(r, 3000)),
      ]);
      const ok = !!window.__bgUrl;
      LoadState.bgResult = ok ? 'success' : 'fail';
      completeTask('__bg__', { success: ok });
    })());

    /* 图标逐个完成 */
    iconQueue.forEach((item, i) => {
      tasks.push(
        loadIcon(item.site, item.img, item.initialEl, {
          noFaviconIm: item.noFaviconIm,
        }).then(() => {
          const ok = item.img.isConnected && item.img.style.display !== 'none';
          completeTask('icon_' + i, { success: ok });
        }).catch(() => {
          completeTask('icon_' + i, { success: false });
        })
      );
    });

    await Promise.allSettled(tasks);

    LoadState.phase = 'complete';
    renderLoadingDetail();

    setTimeout(hideLoading, 800);

  })();

  /* 硬超时兜底 */
  setTimeout(() => {
    const el = document.getElementById('loadingScreen');
    if (!el || el.classList.contains('hidden')) return;
    hideLoading();
  }, 12000);
})();