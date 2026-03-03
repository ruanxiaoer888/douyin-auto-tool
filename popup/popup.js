// Popup 控制逻辑
document.addEventListener('DOMContentLoaded', async () => {
  // ===== Tab切换 =====
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
    });
  });

  // ===== 加载配置 =====
  const config = await loadConfig();
  fillForm(config);

  // ===== 检查任务状态 =====
  updateStatus();

  // ===== 启动任务按钮 =====
  document.querySelectorAll('.btn-start').forEach(btn => {
    btn.addEventListener('click', () => startTask(btn.dataset.task));
  });

  // ===== 停止任务 =====
  document.getElementById('btn-stop').addEventListener('click', stopTask);

  // ===== 日志操作 =====
  document.getElementById('btn-refresh-logs').addEventListener('click', loadLogs);
  document.getElementById('btn-clear-logs').addEventListener('click', clearLogs);

  // ===== 统计刷新 =====
  document.getElementById('btn-refresh-stats').addEventListener('click', loadStats);
});

// ===== 配置读写 =====
const STORAGE_KEYS = { CONFIG: 'dy_config', LOGS: 'dy_logs', STATS: 'dy_stats' };

const DEFAULT_CONFIG = {
  smartMessage: {
    keywords: ['多少钱', '怎么收费', '价格', '求推荐', '怎么联系', '地址在哪'],
    searchTerms: [],
    messageTemplate: '你好，看到你对{keyword}感兴趣，我们这边可以提供专业服务，方便的话可以聊聊~',
    maxPerSession: 20,
  },
  smartComment: {
    searchTerms: [],
    commentTemplate: '内容很棒，关注了！同行交流可以看看我主页~',
    maxPerSession: 15,
  },
  smartInteract: {
    messageText: '你也是在苏州创业的吗',
    maxPerSession: 30,
  },
  delay: { min: 3000, max: 8000 },
};

async function loadConfig() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.CONFIG);
  return result[STORAGE_KEYS.CONFIG]
    ? { ...DEFAULT_CONFIG, ...result[STORAGE_KEYS.CONFIG] }
    : { ...DEFAULT_CONFIG };
}

function fillForm(config) {
  document.getElementById('msg-search-terms').value = config.smartMessage.searchTerms.join('\n');
  document.getElementById('msg-keywords').value = config.smartMessage.keywords.join('\n');
  document.getElementById('msg-template').value = config.smartMessage.messageTemplate;
  document.getElementById('msg-max').value = config.smartMessage.maxPerSession;

  document.getElementById('cmt-search-terms').value = config.smartComment.searchTerms.join('\n');
  document.getElementById('cmt-template').value = config.smartComment.commentTemplate;
  document.getElementById('cmt-max').value = config.smartComment.maxPerSession;

  document.getElementById('interact-text').value = config.smartInteract.messageText;
  document.getElementById('interact-max').value = config.smartInteract.maxPerSession;

  document.getElementById('delay-min').value = config.delay.min;
  document.getElementById('delay-max').value = config.delay.max;
}

function readForm() {
  const parseLines = (id) => document.getElementById(id).value.split('\n').map(s => s.trim()).filter(Boolean);
  return {
    smartMessage: {
      searchTerms: parseLines('msg-search-terms'),
      keywords: parseLines('msg-keywords'),
      messageTemplate: document.getElementById('msg-template').value.trim(),
      maxPerSession: parseInt(document.getElementById('msg-max').value) || 20,
    },
    smartComment: {
      searchTerms: parseLines('cmt-search-terms'),
      commentTemplate: document.getElementById('cmt-template').value.trim(),
      maxPerSession: parseInt(document.getElementById('cmt-max').value) || 15,
    },
    smartInteract: {
      messageText: document.getElementById('interact-text').value.trim(),
      maxPerSession: parseInt(document.getElementById('interact-max').value) || 30,
    },
    delay: {
      min: parseInt(document.getElementById('delay-min').value) || 3000,
      max: parseInt(document.getElementById('delay-max').value) || 8000,
    },
  };
}

async function saveConfig(config) {
  await chrome.storage.local.set({ [STORAGE_KEYS.CONFIG]: config });
}

// ===== 任务控制 =====
const TASK_NAMES = {
  smart_message: '智能私信',
  smart_comment: '留痕引流',
  smart_interact: '消息互动',
};

async function startTask(taskName) {
  const config = readForm();
  await saveConfig(config);

  // 根据任务类型取对应配置
  let payload;
  switch (taskName) {
    case 'smart_message':
      payload = config.smartMessage;
      break;
    case 'smart_comment':
      payload = config.smartComment;
      break;
    case 'smart_interact':
      payload = config.smartInteract;
      break;
  }

  // 注入延迟配置
  payload.delay = config.delay;

  chrome.runtime.sendMessage({
    type: 'TASK_START',
    task: taskName,
    payload: payload
  });

  setRunningUI(taskName);
}

function stopTask() {
  chrome.runtime.sendMessage({ type: 'TASK_STOP' });
  setIdleUI();
}

function updateStatus() {
  chrome.runtime.sendMessage({ type: 'TASK_STATUS' }, (response) => {
    if (response && response.isRunning) {
      setRunningUI(response.currentTask);
    } else {
      setIdleUI();
    }
  });
}

function setRunningUI(taskName) {
  const statusEl = document.getElementById('status');
  statusEl.textContent = `运行中: ${TASK_NAMES[taskName] || taskName}`;
  statusEl.className = 'status running';

  document.querySelectorAll('.btn-start').forEach(b => b.disabled = true);
  document.getElementById('btn-stop').style.display = 'block';
}

function setIdleUI() {
  const statusEl = document.getElementById('status');
  statusEl.textContent = '待机中';
  statusEl.className = 'status idle';

  document.querySelectorAll('.btn-start').forEach(b => b.disabled = false);
  document.getElementById('btn-stop').style.display = 'none';
}

// ===== 日志 =====
async function loadLogs() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.LOGS);
  const logs = (result[STORAGE_KEYS.LOGS] || []).slice(0, 100);
  const container = document.getElementById('log-list');

  if (logs.length === 0) {
    container.innerHTML = '<div class="log-item" style="color:#999;text-align:center;">暂无日志</div>';
    return;
  }

  container.innerHTML = logs.map(log => {
    const time = new Date(log.time).toLocaleTimeString('zh-CN');
    const actionMap = {
      send_message: '私信',
      post_comment: '评论',
      follow: '关注',
      scan_comment: '扫描',
    };
    const actionText = actionMap[log.action] || log.action;
    return `<div class="log-item ${log.status}">
      <span class="log-time">${time}</span>
      <span class="log-action">[${actionText}]</span>
      <span>${log.detail}</span>
    </div>`;
  }).join('');
}

async function clearLogs() {
  await chrome.storage.local.set({ [STORAGE_KEYS.LOGS]: [] });
  document.getElementById('log-list').innerHTML =
    '<div class="log-item" style="color:#999;text-align:center;">暂无日志</div>';
}

// ===== 统计 =====
async function loadStats() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.STATS);
  const stats = result[STORAGE_KEYS.STATS] || {};

  // 日期切换检查
  const today = new Date().toDateString();
  const isToday = stats.todayDate === today;

  document.getElementById('stat-today-msg').textContent = isToday ? (stats.todayMessages || 0) : 0;
  document.getElementById('stat-today-cmt').textContent = isToday ? (stats.todayComments || 0) : 0;
  document.getElementById('stat-today-follow').textContent = isToday ? (stats.todayFollows || 0) : 0;
  document.getElementById('stat-total-msg').textContent = stats.totalMessages || 0;
  document.getElementById('stat-total-cmt').textContent = stats.totalComments || 0;
  document.getElementById('stat-total-follow').textContent = stats.totalFollows || 0;
}
