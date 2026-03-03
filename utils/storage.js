// chrome.storage 封装模块
window.__dyAuto = window.__dyAuto || {};

const STORAGE_KEYS = {
  CONFIG: 'dy_config',
  TASK_STATE: 'dy_task',
  LOGS: 'dy_logs',
  STATS: 'dy_stats',
  SENT_USERS: 'dy_sent',
};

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

const Storage = {
  async get(key) {
    const result = await chrome.storage.local.get(key);
    return result[key];
  },

  async set(key, value) {
    await chrome.storage.local.set({ [key]: value });
  },

  async getConfig() {
    const config = await this.get(STORAGE_KEYS.CONFIG);
    return config ? { ...DEFAULT_CONFIG, ...config } : { ...DEFAULT_CONFIG };
  },

  async saveConfig(config) {
    await this.set(STORAGE_KEYS.CONFIG, config);
  },

  async addSentUser(userId) {
    const sent = (await this.get(STORAGE_KEYS.SENT_USERS)) || [];
    if (!sent.includes(userId)) {
      sent.push(userId);
      await this.set(STORAGE_KEYS.SENT_USERS, sent);
    }
  },

  async isSentUser(userId) {
    const sent = (await this.get(STORAGE_KEYS.SENT_USERS)) || [];
    return sent.includes(userId);
  },

  async clearSentUsers() {
    await this.set(STORAGE_KEYS.SENT_USERS, []);
  }
};

window.__dyAuto.STORAGE_KEYS = STORAGE_KEYS;
window.__dyAuto.DEFAULT_CONFIG = DEFAULT_CONFIG;
window.__dyAuto.Storage = Storage;
