// 操作日志与统计模块
window.__dyAuto = window.__dyAuto || {};

const { Storage, STORAGE_KEYS } = window.__dyAuto;

const Logger = {
  async log(action, detail, status = 'success') {
    const logs = (await Storage.get(STORAGE_KEYS.LOGS)) || [];
    logs.unshift({
      time: Date.now(),
      action,
      detail,
      status
    });
    // 只保留最近500条
    if (logs.length > 500) logs.length = 500;
    await Storage.set(STORAGE_KEYS.LOGS, logs);

    await this.updateStats(action, status);

    // 通知background更新
    chrome.runtime.sendMessage({
      type: 'LOG',
      payload: { action, detail, status, time: Date.now() }
    }).catch(() => {});
  },

  async updateStats(action, status) {
    const stats = (await Storage.get(STORAGE_KEYS.STATS)) || {
      totalMessages: 0,
      totalComments: 0,
      totalFollows: 0,
      todayMessages: 0,
      todayComments: 0,
      todayFollows: 0,
      todayDate: new Date().toDateString(),
    };

    if (stats.todayDate !== new Date().toDateString()) {
      stats.todayMessages = 0;
      stats.todayComments = 0;
      stats.todayFollows = 0;
      stats.todayDate = new Date().toDateString();
    }

    if (status === 'success') {
      if (action === 'send_message') { stats.totalMessages++; stats.todayMessages++; }
      if (action === 'post_comment') { stats.totalComments++; stats.todayComments++; }
      if (action === 'follow') { stats.totalFollows++; stats.todayFollows++; }
    }

    await Storage.set(STORAGE_KEYS.STATS, stats);
  },

  async getLogs(limit = 50) {
    const logs = (await Storage.get(STORAGE_KEYS.LOGS)) || [];
    return logs.slice(0, limit);
  },

  async getStats() {
    return (await Storage.get(STORAGE_KEYS.STATS)) || {
      totalMessages: 0, totalComments: 0, totalFollows: 0,
      todayMessages: 0, todayComments: 0, todayFollows: 0,
      todayDate: new Date().toDateString(),
    };
  },

  async clearLogs() {
    await Storage.set(STORAGE_KEYS.LOGS, []);
  }
};

window.__dyAuto.Logger = Logger;
