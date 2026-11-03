/* loading.js —— 加载页控制 */

const LoadState = {
  phase:    'init',
  tasks:    [],
  expanded: false,
  bgResult: null,
  startTime: Date.now(),
};

/* ---------- 图标 ---------- */
function loadingDots() {
  return '<span class="loading-dots"><span></span><span></span><span></span></span>';
}

function loadingCheck() {
  return (
    '<svg class="loading-check" viewBox="0 0 24 24" fill="none" ' +
         'stroke="#34d399" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="10"/>' +
      '<path d="m8 12 3 3 5-6"/>' +
    '</svg>'
  );
}

function loadingCross() {
  return (
    '<svg class="loading-cross" viewBox="0 0 24 24" fill="none" ' +
         'stroke="#f87171" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="10"/>' +
      '<path d="m9 9 6 6"/>' +
      '<path d="m15 9-6 6"/>' +
    '</svg>'
  );
}

/* ---------- 工具 ---------- */
function liteEscape(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function getStats() {
  const total = LoadState.tasks.length;
  let done = 0, fail = 0;
  LoadState.tasks.forEach(t => {
    if (t.status === 'done') done++;
    else if (t.status === 'fail') fail++;
  });
  return { total, done, fail };
}

/* ---------- 任务管理 ---------- */
function registerTask(id, name, opts) {
  opts = opts || {};
  LoadState.tasks.push({
    id:        id,
    name:      name,
    url:       opts.url || '',
    status:    'loading',
    startTime: Date.now(),
    endTime:   0,
    error:     '',
  });
  renderLoadingDetail();
}

function completeTask(id, result) {
  result = result || {};
  const t = LoadState.tasks.find(x => x.id === id);
  if (!t || t.status === 'done' || t.status === 'fail') return;

  t.status  = result.success === false ? 'fail' : 'done';
  t.endTime = Date.now();
  if (result.error) t.error = String(result.error);

  updateTaskRow(id);
  updateTaskCounter();
  updateProgressBar();
}

function toggleTasks() {
  LoadState.expanded = !LoadState.expanded;

  const list   = document.querySelector('.loading-task-list');
  const toggle = document.querySelector('.loading-toggle');

  if (list)   list.classList.toggle('open', LoadState.expanded);
  if (toggle) toggle.classList.toggle('open', LoadState.expanded);
}

/* ---------- 任务行 HTML ---------- */
function taskRowHTML(t) {
  let icon;
  if (t.status === 'done')      icon = loadingCheck();
  else if (t.status === 'fail') icon = loadingCross();
  else                          icon = loadingDots();

  const cls = t.status === 'done' ? 'task-done'
            : t.status === 'fail' ? 'task-fail'
            : 'task-loading';

  let timeText = '…';
  if (t.status === 'done' || t.status === 'fail') {
    timeText = ((t.endTime - t.startTime) / 1000).toFixed(2) + 's';
  }

  return `<div class="loading-task ${cls}" data-task-id="${liteEscape(t.id)}">
    <span class="loading-task-icon">${icon}</span>
    <div class="loading-task-info">
      <div class="loading-task-name">${liteEscape(t.name)}</div>
      ${t.url ? `<div class="loading-task-url">${liteEscape(t.url)}</div>` : ''}
    </div>
    <span class="loading-task-time">${timeText}</span>
  </div>`;
}

/* ---------- 全量渲染 ---------- */
function renderLoadingDetail() {
  const el = document.getElementById('loadingDetail');
  if (!el) return;

  const s = LoadState;
  const { total, done, fail } = getStats();
  const elapsed = ((Date.now() - s.startTime) / 1000).toFixed(1);

  let html = '';

  if (s.phase === 'init') {
    html = '<div class="loading-status">' + loadingDots() + '<span>正在初始化</span></div>';

  } else if (s.phase === 'tasks') {
    html += '<div class="loading-head">';
    html += '<div class="loading-head-main">' + loadingDots();
    html += `<span>正在加载 <b id="loadingDoneCount">${done}</b><span class="l-dim">/${total}</span></span>`;
    html += `<span class="loading-elapsed" id="loadingElapsed">${elapsed}s</span>`;
    html += `<span class="loading-fail-count${fail ? '' : ' hidden'}" id="loadingFailCount">${fail} 失败</span>`;
    html += '</div>';
    html += `<button class="loading-toggle${s.expanded ? ' open' : ''}" type="button" onclick="toggleTasks()" aria-label="展开/折叠任务列表">` +
            `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></button>`;
    html += '</div>';

    const pct = total ? Math.round(done / total * 100) : 0;
    html += `<div class="loading-progress"><div class="loading-progress-fill" id="loadingProgressFill" style="width:${pct}%"></div></div>`;

    html += `<div class="loading-task-list${s.expanded ? ' open' : ''}">`;
    s.tasks.forEach(t => { html += taskRowHTML(t); });
    html += '</div>';

  } else if (s.phase === 'complete') {
    const finalElapsed = ((Date.now() - s.startTime) / 1000).toFixed(1);
    html = '<div class="loading-status">' + loadingCheck() +
           '<span>加载完成</span>' +
           `<span class="loading-elapsed">${finalElapsed}s</span>` +
           '</div>';
  }

  el.style.opacity = 0;
  requestAnimationFrame(() => {
    el.innerHTML = html;
    el.style.opacity = 1;
  });
}

/* ---------- 局部更新 ---------- */
function updateTaskRow(id) {
  const row = document.querySelector(`.loading-task[data-task-id="${liteEscape(id)}"]`);
  if (!row) return;

  const t = LoadState.tasks.find(x => x.id === id);
  if (!t) return;

  row.classList.remove('task-loading', 'task-done', 'task-fail');
  row.classList.add(t.status === 'done' ? 'task-done'
                  : t.status === 'fail' ? 'task-fail'
                  : 'task-loading');

  const iconEl = row.querySelector('.loading-task-icon');
  if (iconEl) {
    iconEl.innerHTML = t.status === 'done' ? loadingCheck()
                    : t.status === 'fail' ? loadingCross()
                    : loadingDots();
  }

  const timeEl = row.querySelector('.loading-task-time');
  if (timeEl) {
    if (t.status === 'loading') timeEl.textContent = '…';
    else timeEl.textContent = ((t.endTime - t.startTime) / 1000).toFixed(2) + 's';
  }
}

function updateTaskCounter() {
  const { done, fail } = getStats();

  const cnt = document.getElementById('loadingDoneCount');
  if (cnt) cnt.textContent = done;

  const failEl = document.getElementById('loadingFailCount');
  if (failEl) {
    failEl.textContent = fail + ' 失败';
    failEl.classList.toggle('hidden', fail === 0);
  }

  const timeEl = document.getElementById('loadingElapsed');
  if (timeEl) {
    timeEl.textContent = ((Date.now() - LoadState.startTime) / 1000).toFixed(1) + 's';
  }
}

function updateProgressBar() {
  const { total, done } = getStats();
  const pct = total ? Math.round(done / total * 100) : 0;
  const fill = document.getElementById('loadingProgressFill');
  if (fill) fill.style.width = pct + '%';
}

function hideLoading() {
  const el = document.getElementById('loadingScreen');
  if (!el || el.classList.contains('hidden')) return;
  el.classList.add('hidden');
  setTimeout(() => el.remove(), 500);
}

/* ---------- 每 500ms 刷新耗时 ---------- */
setInterval(() => {
  if (LoadState.phase !== 'tasks') return;
  const timeEl = document.getElementById('loadingElapsed');
  if (timeEl) {
    timeEl.textContent = ((Date.now() - LoadState.startTime) / 1000).toFixed(1) + 's';
  }
}, 500);